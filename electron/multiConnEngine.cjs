const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const MIN_MULTICONN_SIZE = 1024 * 1024; // 1 MB
const MIN_SPLIT_BYTES = 256 * 1024; // 256 KB minimum remaining to split
const FLUSH_THRESHOLD = 256 * 1024; // 256 KB write coalescing per segment
const STALL_TIMEOUT_MS = 10000; // 10s no-data watchdog
const MAX_SEGMENT_RETRIES = 6;
const MAX_REDIRECTS = 10;

function computeInitialThreadCount(totalSize, maxConn) {
  const cap = Math.max(1, Math.min(32, maxConn || 16));
  if (totalSize <= 2 * 1024 * 1024) return Math.min(4, cap);
  if (totalSize <= 16 * 1024 * 1024) return Math.min(8, cap);
  return cap;
}

class MultiConnEngine {
  constructor(options) {
    this.url = options.url;
    this.filePath = options.filePath;
    this.partPath = `${this.filePath}.idmlite`;
    this.metaPath = `${this.filePath}.idmlite.meta.json`;

    this.maxConnections = Math.max(1, Math.min(32, Number(options.maxConnections) || 16));
    this.maxAllowedConnections = this.maxConnections;
    this.minMultiConnSize = options.minMultiConnSize || MIN_MULTICONN_SIZE;
    this.minSplitBytes = options.minSplitBytes || MIN_SPLIT_BYTES;
    this.flushThreshold = options.flushThreshold || FLUSH_THRESHOLD;
    this.stallTimeoutMs = options.stallTimeoutMs || STALL_TIMEOUT_MS;
    this.maxRetries = options.maxRetries || MAX_SEGMENT_RETRIES;

    this.httpAgent = options.httpAgent;
    this.httpsAgent = options.httpsAgent;
    this.buildHeaders = options.buildHeaders;

    this.onRedirectName = options.onRedirectName || (() => {});
    this.onHeaders = options.onHeaders || (() => 'continue');
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});

    this.total = 0;
    this.downloaded = 0;
    this.acceptsRanges = false;
    this.isSingleStream = false;
    this.segments = [];
    this.fd = null;
    this.pendingWrites = new Set();
    this.activeRequests = new Set();
    this.retryTimers = new Set();

    this.aborted = false;
    this.paused = false;
    this.finalizing = false;
    this.closed = false;
    this.lastMetaWriteAt = 0;
    this.fallbackAttempted = false;
  }

  setFilePath(newFilePath) {
    if (!newFilePath || this.fd) return;
    this.filePath = newFilePath;
    this.partPath = `${newFilePath}.idmlite`;
    this.metaPath = `${newFilePath}.idmlite.meta.json`;
  }

  async start() {
    this.aborted = false;
    this.paused = false;
    this.finalizing = false;
    this.closed = false;
    this.maxAllowedConnections = this.maxConnections;

    try {
      const resumed = await this.tryResumeFromDisk();
      if (resumed) return;
      this.openStreamZero(this.url, 0, true);
    } catch (err) {
      this.fail(err);
    }
  }

  async tryResumeFromDisk() {
    if (!fs.existsSync(this.metaPath) || !fs.existsSync(this.partPath)) {
      return false;
    }
    let meta = null;
    try {
      meta = JSON.parse(fs.readFileSync(this.metaPath, 'utf8'));
    } catch {
      return false;
    }
    if (!meta || !meta.total || !Array.isArray(meta.segments) || meta.segments.length === 0) {
      return false;
    }

    if (meta.url) {
      this.url = meta.url;
    }
    this.total = Number(meta.total);
    this.acceptsRanges = true;
    this.isSingleStream = false;
    this.fd = await fs.promises.open(this.partPath, 'r+');

    this.segments = meta.segments.map((s, idx) => {
      const startPos = Number(s.startPos);
      const endPos = Number(s.endPos);
      const current = Math.max(startPos, Math.min(endPos + 1, Number(s.current)));
      const completed = Boolean(s.completed) || current > endPos;
      return {
        index: typeof s.index === 'number' ? s.index : idx,
        startPos,
        endPos,
        current,
        flushedPos: current,
        bufChunks: [],
        bufBytes: 0,
        active: false,
        queued: !completed,
        completed,
        retryCount: 0,
        lastDataAt: Date.now(),
        req: null,
        res: null,
        streamAttempt: 0,
        inFlightWrites: 0,
        resPaused: false
      };
    });

    this.recomputeDownloaded();
    this.emitProgress();

    if (this.segments.every((s) => s.completed)) {
      await this.finalize();
      return true;
    }

    this.launchQueuedSegments();
    return true;
  }

  openStreamZero(targetUrl, redirectCount = 0, useRange = true) {
    if (this.aborted || this.paused) return;

    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch (err) {
      this.fail(err);
      return;
    }

    const isHttps = parsedUrl.protocol === 'https:';
    const client = isHttps ? https : http;
    const agent = isHttps ? this.httpsAgent : this.httpAgent;
    const headers = this.buildHeaders(useRange ? 'bytes=0-' : undefined, targetUrl);

    const req = client.get(targetUrl, { agent, headers }, async (res) => {
      this.activeRequests.delete(req);

      if (this.aborted || this.paused) {
        req.destroy();
        return;
      }

      if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
        const location = res.headers.location;
        res.resume();
        if (location && redirectCount < MAX_REDIRECTS) {
          let nextUrl = location;
          try {
            nextUrl = new URL(location, targetUrl).href;
          } catch {}
          this.onRedirectName(nextUrl);
          this.openStreamZero(nextUrl, redirectCount + 1, useRange);
          return;
        }
        this.fail(new Error('Quá nhiều chuyển hướng (redirect) khi tải tệp.'));
        return;
      }

      // Some picky servers return 416/400 when Range: bytes=0- is sent (e.g. 0-byte or non-range gateway)
      if ((res.statusCode === 416 || res.statusCode === 400) && useRange) {
        res.resume();
        this.openStreamZero(targetUrl, redirectCount, false);
        return;
      }

      if (res.statusCode >= 400) {
        res.resume();
        this.fail(new Error(`Server trả về mã lỗi HTTP: ${res.statusCode} (${res.statusMessage || 'Lỗi kết nối'})`));
        return;
      }

      this.url = targetUrl;

      let headerAction = 'continue';
      try {
        headerAction = await Promise.resolve(this.onHeaders({
          url: targetUrl,
          statusCode: res.statusCode,
          headers: res.headers,
          req,
          res
        }));
      } catch (err) {
        req.destroy();
        this.fail(err);
        return;
      }

      if (headerAction === 'handled' || this.aborted || this.paused) {
        return;
      }

      res.pause();

      const contentRange = res.headers['content-range'];
      const acceptRangesHdr = String(res.headers['accept-ranges'] || '').toLowerCase();
      const acceptsRanges = res.statusCode === 206 || acceptRangesHdr === 'bytes';

      let totalSize = 0;
      if (contentRange) {
        const match = String(contentRange).match(/\/(\d+)$/);
        if (match) totalSize = parseInt(match[1], 10);
      }
      if (!totalSize && res.statusCode === 200 && res.headers['content-length']) {
        totalSize = parseInt(res.headers['content-length'], 10) || 0;
      }

      this.acceptsRanges = acceptsRanges;
      this.total = totalSize;

      try {
        this.fd = await fs.promises.open(this.partPath, 'w+');
      } catch (err) {
        req.destroy();
        this.fail(err);
        return;
      }

      if (this.aborted || this.paused) {
        req.destroy();
        await this.closeFd();
        return;
      }

      if (acceptsRanges && totalSize > this.minMultiConnSize) {
        this.isSingleStream = false;
        const numConnections = computeInitialThreadCount(totalSize, this.maxAllowedConnections);
        const chunkSize = Math.ceil(totalSize / numConnections);

        this.segments = [];
        for (let i = 0; i < numConnections; i++) {
          const startPos = i * chunkSize;
          const endPos = Math.min((i + 1) * chunkSize - 1, totalSize - 1);
          if (startPos > endPos) break;
          this.segments.push({
            index: i,
            startPos,
            endPos,
            current: startPos,
            flushedPos: startPos,
            bufChunks: [],
            bufBytes: 0,
            active: i === 0,
            queued: i > 0,
            completed: false,
            retryCount: 0,
            lastDataAt: Date.now(),
            req: null,
            res: null,
            inFlightWrites: 0,
            resPaused: false
          });
        }

        this.emitProgress();

        // Keep Stream 0 alive for Segment 0 (zero wasted socket) and open N-1 parallel workers
        this.attachResponseToSegment(req, res, this.segments[0], true);
        res.resume();
        this.launchQueuedSegments();
      } else {
        // Non-range / small file / one-time token: keep Stream 0 running cleanly to completion
        this.isSingleStream = true;
        const singleSeg = {
          index: 0,
          startPos: 0,
          endPos: totalSize > 0 ? totalSize - 1 : Number.MAX_SAFE_INTEGER,
          current: 0,
          flushedPos: 0,
          bufChunks: [],
          bufBytes: 0,
          active: true,
          queued: false,
          completed: false,
          retryCount: 0,
          lastDataAt: Date.now(),
          req: null,
          res: null,
          inFlightWrites: 0,
          resPaused: false
        };
        this.segments = [singleSeg];
        this.emitProgress();
        this.attachResponseToSegment(req, res, singleSeg, false);
        res.resume();
      }
    });

    req.on('socket', (socket) => {
      socket.setNoDelay(true);
      socket.setKeepAlive(true, 10000);
    });

    req.on('error', (err) => {
      this.activeRequests.delete(req);
      if (this.aborted || this.paused) return;
      this.fail(err);
    });

    this.activeRequests.add(req);
  }

  getActiveCount() {
    let count = 0;
    for (const s of this.segments) {
      if (s.active) count++;
    }
    return count;
  }

  launchQueuedSegments() {
    if (this.aborted || this.paused) return;
    let activeCount = this.getActiveCount();
    for (const seg of this.segments) {
      if (activeCount >= this.maxAllowedConnections) break;
      if (!seg.completed && !seg.active && seg.queued) {
        seg.queued = false;
        activeCount++;
        this.downloadSegment(this.url, seg, 0);
      }
    }
  }

  downloadSegment(targetUrl, seg, redirectCount = 0) {
    if (this.aborted || this.paused || seg.completed) return;

    const start = seg.current;
    const end = seg.endPos;
    if (start > end) {
      seg.completed = true;
      seg.active = false;
      seg.queued = false;
      this.onSegmentFinished(seg);
      return;
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch (err) {
      this.fail(err);
      return;
    }

    seg.active = true;
    seg.queued = false;
    seg.lastDataAt = Date.now();
    seg.streamAttempt = (seg.streamAttempt || 0) + 1;
    const myAttempt = seg.streamAttempt;

    const isHttps = parsedUrl.protocol === 'https:';
    const client = isHttps ? https : http;
    const agent = isHttps ? this.httpsAgent : this.httpAgent;
    const rangeHdr = this.isSingleStream && !this.acceptsRanges
      ? undefined
      : (this.isSingleStream && this.total === 0 ? `bytes=${start}-` : `bytes=${start}-${end}`);
    const headers = this.buildHeaders(rangeHdr, targetUrl);

    let streamClosed = false;

    const req = client.get(targetUrl, { agent, headers }, (res) => {
      this.activeRequests.delete(req);
      if (this.aborted || this.paused || seg.completed || streamClosed || seg.streamAttempt !== myAttempt) {
        streamClosed = true;
        res.resume();
        req.destroy();
        return;
      }

      if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
        const location = res.headers.location;
        res.resume();
        streamClosed = true;
        seg.active = false;
        seg.req = null;
        if (location && redirectCount < MAX_REDIRECTS) {
          let nextUrl = location;
          try {
            nextUrl = new URL(location, targetUrl).href;
          } catch {}
          this.downloadSegment(nextUrl, seg, redirectCount + 1);
          return;
        }
        this.scheduleSegmentRetry(seg, new Error('Too many segment redirects'));
        return;
      }

      // Server rejected Range on a non-zero offset (returned 200 OK full file): safely collapse to single stream
      if (res.statusCode === 200 && seg.startPos > 0) {
        streamClosed = true;
        res.resume();
        req.destroy();
        if (!this.fallbackAttempted) {
          this.fallbackToSingleStream(targetUrl);
        }
        return;
      }

      // Server rate-limited or temporarily overloaded: shed thread gracefully if other workers are alive
      if (res.statusCode === 429 || res.statusCode === 503) {
        streamClosed = true;
        res.resume();
        req.destroy();
        seg.active = false;
        seg.req = null;
        const otherActive = this.getActiveCount();
        if (otherActive >= 1) {
          this.maxAllowedConnections = Math.max(1, otherActive);
          seg.queued = true;
          return;
        }
        this.scheduleSegmentRetry(seg, new Error(`HTTP ${res.statusCode}`));
        return;
      }

      if (res.statusCode !== 206 && res.statusCode !== 200) {
        streamClosed = true;
        res.resume();
        req.destroy();
        seg.active = false;
        seg.req = null;
        this.scheduleSegmentRetry(seg, new Error(`Server trả về mã lỗi HTTP: ${res.statusCode}`));
        return;
      }

      this.attachResponseToSegment(req, res, seg, !this.isSingleStream, myAttempt);
    });

    req.on('socket', (socket) => {
      socket.setNoDelay(true);
      socket.setKeepAlive(true, 10000);
    });

    req.on('error', (err) => {
      this.activeRequests.delete(req);
      if (streamClosed || this.aborted || this.paused || seg.completed || seg.streamAttempt !== myAttempt) return;
      streamClosed = true;
      seg.active = false;
      seg.req = null;
      this.scheduleSegmentRetry(seg, err);
    });

    this.activeRequests.add(req);
  }

  fallbackToSingleStream(targetUrl) {
    this.fallbackAttempted = true;
    this.abortAllRequests();
    this.flushAllSegments();
    this.isSingleStream = true;
    this.acceptsRanges = false;
    this.maxAllowedConnections = 1;

    Promise.all([...this.pendingWrites]).then(async () => {
      if (this.aborted || this.paused) return;
      await this.closeFd();
      this.openStreamZero(targetUrl, 0, false);
    }).catch((err) => this.fail(err));
  }

  attachResponseToSegment(req, res, seg, enforceEndBoundary, attemptOverride = null) {
    let streamDone = false;
    if (attemptOverride === null) {
      seg.streamAttempt = (seg.streamAttempt || 0) + 1;
    }
    const myAttempt = attemptOverride !== null ? attemptOverride : seg.streamAttempt;
    seg.req = req;
    seg.res = res;
    seg.active = true;
    seg.lastDataAt = Date.now();

    const finishStream = (action, err) => {
      if (streamDone || seg.streamAttempt !== myAttempt) return;
      streamDone = true;
      seg.active = false;
      seg.req = null;
      seg.res = null;
      seg.resPaused = false;
      this.activeRequests.delete(req);

      if (action === 'destroy') {
        try { req.destroy(); } catch {}
      }

      if (this.aborted || this.paused) return;

      if (action === 'complete' || action === 'destroy') {
        this.flushSegmentBuffer(seg);
        seg.completed = true;
        this.recomputeDownloaded();
        this.onSegmentFinished(seg);
      } else if (action === 'retry') {
        this.flushSegmentBuffer(seg);
        this.recomputeDownloaded();
        this.scheduleSegmentRetry(seg, err);
      }
    };

    req.removeAllListeners('error');
    req.on('error', (err) => {
      this.activeRequests.delete(req);
      if (streamDone || this.aborted || this.paused || seg.completed || seg.streamAttempt !== myAttempt) return;
      finishStream('retry', err);
    });

    res.on('data', (chunk) => {
      if (streamDone || this.aborted || this.paused || seg.streamAttempt !== myAttempt) {
        try { req.destroy(); } catch {}
        return;
      }

      seg.lastDataAt = Date.now();
      seg.retryCount = 0;

      let toWrite = chunk;
      let reachedBoundary = false;

      if (enforceEndBoundary || (this.isSingleStream && this.total > 0)) {
        const remainingAllowed = seg.endPos - seg.current + 1;
        if (remainingAllowed <= 0) {
          finishStream('destroy');
          return;
        }
        if (chunk.length >= remainingAllowed) {
          toWrite = chunk.subarray(0, remainingAllowed);
          reachedBoundary = true;
        }
      }

      if (toWrite.length > 0) {
        seg.bufChunks.push(toWrite);
        seg.bufBytes += toWrite.length;
        seg.current += toWrite.length;

        if (seg.bufBytes >= this.flushThreshold) {
          this.flushSegmentBuffer(seg);
        }
      }

      this.recomputeDownloaded();
      this.emitProgress();

      if (reachedBoundary) {
        finishStream('destroy');
      }
    });

    res.on('end', () => {
      if (streamDone || this.aborted || this.paused) return;

      // Single stream without known Content-Length completes on EOF
      if (this.isSingleStream && this.total === 0) {
        this.total = seg.current;
        seg.endPos = seg.current - 1;
        finishStream('complete');
        return;
      }

      if (seg.current > seg.endPos) {
        finishStream('complete');
      } else if (!this.isSingleStream || this.acceptsRanges) {
        finishStream('retry', new Error(`Stream ended early at ${seg.current}/${seg.endPos + 1}`));
      } else {
        streamDone = true;
        seg.active = false;
        this.fail(new Error(`Server ngắt kết nối sớm (${seg.current}/${seg.endPos + 1} bytes)`));
      }
    });

    res.on('close', () => {
      if (streamDone || this.aborted || this.paused) return;
      if (this.isSingleStream && this.total === 0 && res.complete) {
        this.total = seg.current;
        seg.endPos = seg.current - 1;
        finishStream('complete');
      } else if (seg.current > seg.endPos) {
        finishStream('complete');
      } else if (!this.isSingleStream || this.acceptsRanges) {
        finishStream('retry', new Error('Socket closed prematurely'));
      }
    });

    res.on('error', (err) => {
      if (streamDone || this.aborted || this.paused) return;
      finishStream('retry', err);
    });
  }

  flushSegmentBuffer(seg) {
    if (!this.fd || this.closed || seg.bufBytes === 0) return;

    const data = seg.bufChunks.length === 1
      ? seg.bufChunks[0]
      : Buffer.concat(seg.bufChunks, seg.bufBytes);
    const writeOffset = seg.flushedPos;

    seg.flushedPos += data.length;
    seg.bufChunks = [];
    seg.bufBytes = 0;

    seg.inFlightWrites = (seg.inFlightWrites || 0) + 1;
    if (seg.inFlightWrites >= 4 && seg.res && !seg.res.destroyed && !seg.resPaused) {
      seg.resPaused = true;
      try { seg.res.pause(); } catch {}
    }

    const writePromise = this.fd.write(data, 0, data.length, writeOffset)
      .catch((err) => {
        if (!this.aborted && !this.paused) {
          this.fail(err);
        }
      })
      .finally(() => {
        this.pendingWrites.delete(writePromise);
        seg.inFlightWrites = Math.max(0, (seg.inFlightWrites || 1) - 1);
        if (seg.resPaused && seg.inFlightWrites < 2 && seg.res && !seg.res.destroyed && !this.aborted && !this.paused) {
          seg.resPaused = false;
          try { seg.res.resume(); } catch {}
        }
      });

    this.pendingWrites.add(writePromise);
  }

  flushAllSegments() {
    for (const seg of this.segments) {
      this.flushSegmentBuffer(seg);
    }
  }

  scheduleSegmentRetry(seg, err) {
    if (this.aborted || this.paused || seg.completed) return;

    seg.retryCount = (seg.retryCount || 0) + 1;
    if (seg.retryCount > this.maxRetries) {
      this.fail(new Error(`Segment ${seg.index} mất kết nối liên tục: ${err ? (err.message || err) : 'Lỗi đường truyền'}`));
      return;
    }

    const delay = Math.min(400 * Math.pow(1.5, seg.retryCount - 1), 4000);
    const timer = setTimeout(() => {
      this.retryTimers.delete(timer);
      if (this.aborted || this.paused || seg.completed) return;
      this.downloadSegment(this.url, seg, 0);
    }, delay);
    this.retryTimers.add(timer);
  }

  onSegmentFinished() {
    if (this.aborted || this.paused || this.finalizing) return;

    if (this.segments.every((s) => s.completed)) {
      this.finalize().catch((err) => this.fail(err));
      return;
    }

    // First pick up any queued segment (e.g. from resume or 429 shedding)
    this.launchQueuedSegments();

    // Dynamic Work-Stealing: while we have spare worker slots, split slowest active/remaining segments
    while (this.getActiveCount() < this.maxAllowedConnections) {
      if (!this.tryStealWork()) break;
    }
  }

  tryStealWork() {
    if (this.isSingleStream || !this.acceptsRanges || this.aborted || this.paused) return false;

    let victim = null;
    let maxRemaining = 0;
    for (const s of this.segments) {
      if (s.completed) continue;
      const rem = s.endPos - s.current + 1;
      if (rem > maxRemaining) {
        maxRemaining = rem;
        victim = s;
      }
    }

    if (!victim || maxRemaining < this.minSplitBytes) {
      return false;
    }

    const mid = victim.current + Math.floor(maxRemaining / 2);
    if (mid < victim.current || mid >= victim.endPos) {
      return false;
    }

    const oldEnd = victim.endPos;
    victim.endPos = mid;

    const newSeg = {
      index: this.segments.length,
      startPos: mid + 1,
      endPos: oldEnd,
      current: mid + 1,
      flushedPos: mid + 1,
      bufChunks: [],
      bufBytes: 0,
      active: false,
      queued: false,
      completed: false,
      retryCount: 0,
      lastDataAt: Date.now(),
      req: null,
      res: null,
      inFlightWrites: 0,
      resPaused: false
    };

    this.segments.push(newSeg);
    this.downloadSegment(this.url, newSeg, 0);
    return true;
  }

  checkStalls() {
    if (this.aborted || this.paused || this.finalizing) return;

    const now = Date.now();
    for (const seg of this.segments) {
      if (!seg.active || seg.completed) continue;
      if (now - seg.lastDataAt > this.stallTimeoutMs) {
        console.warn(`[Watchdog] Segment ${seg.index} stalled > ${this.stallTimeoutMs}ms at offset ${seg.current}. Reconnecting...`);
        seg.streamAttempt = (seg.streamAttempt || 0) + 1;
        const req = seg.req;
        seg.active = false;
        seg.req = null;
        seg.res = null;
        if (req) {
          this.activeRequests.delete(req);
          try { req.destroy(); } catch {}
        }
        this.flushSegmentBuffer(seg);
        if (!this.isSingleStream || this.acceptsRanges) {
          this.downloadSegment(this.url, seg, 0);
        } else {
          this.fail(new Error('Kết nối bị treo quá lâu và máy chủ không hỗ trợ tiếp tục (Resume).'));
          return;
        }
      }
    }

    // Periodically persist resume state (~every 3s) for crash recovery
    if (this.acceptsRanges && this.total > this.minMultiConnSize && now - this.lastMetaWriteAt > 3000) {
      this.lastMetaWriteAt = now;
      this.writeMetaFile(false);
    }
  }

  recomputeDownloaded() {
    let sum = 0;
    for (const s of this.segments) {
      const doneInSeg = Math.max(0, Math.min(s.current, s.endPos + 1) - s.startPos);
      sum += doneInSeg;
    }
    this.downloaded = this.total > 0 ? Math.min(sum, this.total) : sum;
  }

  emitProgress() {
    this.onProgress({
      downloaded: this.downloaded,
      total: this.total,
      segments: this.segments.map((s) => ({
        index: s.index,
        startPos: s.startPos,
        endPos: s.endPos,
        downloaded: Math.max(0, Math.min(s.current, s.endPos + 1) - s.startPos),
        completed: s.completed
      }))
    });
  }

  writeMetaFile(useFlushed = true) {
    if (!this.acceptsRanges || this.total <= 0) return;
    try {
      const data = {
        url: this.url,
        total: this.total,
        segments: this.segments.map((s) => ({
          index: s.index,
          startPos: s.startPos,
          endPos: s.endPos,
          current: useFlushed ? s.flushedPos : s.current,
          completed: s.completed
        }))
      };
      fs.writeFileSync(this.metaPath, JSON.stringify(data), 'utf8');
    } catch {
      // Ignore metadata write failure
    }
  }

  async finalize() {
    if (this.finalizing || this.aborted || this.paused) return;
    this.finalizing = true;

    this.flushAllSegments();
    await Promise.all([...this.pendingWrites]);
    await this.closeFd();

    if (this.aborted || this.paused) return;

    let attempts = 0;
    while (attempts < 5) {
      attempts++;
      try {
        if (fs.existsSync(this.filePath)) {
          fs.unlinkSync(this.filePath);
        }
        fs.renameSync(this.partPath, this.filePath);
        break;
      } catch (err) {
        if ((err.code === 'EBUSY' || err.code === 'EPERM') && attempts < 5) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        throw err;
      }
    }

    try {
      if (fs.existsSync(this.metaPath)) fs.unlinkSync(this.metaPath);
    } catch {}

    this.onComplete(this.filePath);
  }

  abortAllRequests() {
    for (const timer of this.retryTimers) {
      clearTimeout(timer);
    }
    this.retryTimers.clear();

    for (const req of this.activeRequests) {
      try { req.destroy(); } catch {}
    }
    this.activeRequests.clear();

    for (const seg of this.segments) {
      seg.streamAttempt = (seg.streamAttempt || 0) + 1;
      seg.active = false;
      if (seg.req) {
        try { seg.req.destroy(); } catch {}
        seg.req = null;
      }
      seg.res = null;
    }
  }

  async closeFd() {
    if (this.fd && !this.closed) {
      this.closed = true;
      try {
        await this.fd.close();
      } catch {}
      this.fd = null;
    }
  }

  async pause() {
    if (this.paused || this.aborted || this.finalizing) return;
    this.paused = true;
    this.abortAllRequests();
    this.flushAllSegments();
    await Promise.all([...this.pendingWrites]);
    this.writeMetaFile(true);
    await this.closeFd();
  }

  async cancel() {
    this.aborted = true;
    this.abortAllRequests();
    await Promise.all([...this.pendingWrites]);
    await this.closeFd();
    for (const p of [this.partPath, this.metaPath]) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {}
    }
  }

  fail(err) {
    if (this.aborted || this.paused) return;
    this.aborted = true;
    this.abortAllRequests();
    Promise.all([...this.pendingWrites])
      .catch(() => {})
      .finally(() => this.closeFd())
      .finally(() => {
        this.onError(err);
      });
  }
}

module.exports = {
  MultiConnEngine,
  MIN_MULTICONN_SIZE,
  MIN_SPLIT_BYTES,
  FLUSH_THRESHOLD,
  STALL_TIMEOUT_MS
};
