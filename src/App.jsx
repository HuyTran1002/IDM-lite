import { useState, useEffect } from 'react'
import {
  Download,
  Play,
  Pause,
  Trash2,
  Plus,
  Search,
  FileText,
  Video,
  Music,
  Cpu,
  File,
  X,
  RefreshCw,
  FolderOpen,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileArchive,
  Settings,
  Folder,
  Globe
} from 'lucide-react'

const CHROME_WEBSTORE_URL = 'https://chromewebstore.google.com/detail/hgpcjlbbcjkjanibokjllpdnajnlkedo';

// Initial mock data
const INITIAL_DOWNLOADS = [
  {
    id: '1',
    name: 'Windows_11_English_x64v1.iso',
    url: 'https://software.download.prss.microsoft.com/db/Win11_23H2_English_x64v1.iso',
    size: 6228308480, // 5.8 GB
    downloaded: 2200000000,
    status: 'paused',
    speed: 0,
    category: 'program',
    savePath: 'C:\\Downloads\\Programs',
    addedAt: Date.now() - 3600000
  },
  {
    id: '2',
    name: 'avengers_endgame_4k_hdr.mp4',
    url: 'https://media.yts.mx/movies/avengers_endgame_2019/avengers_endgame_2019_4k.mp4',
    size: 13743895347, // 12.8 GB
    downloaded: 9345000000,
    status: 'paused',
    speed: 0,
    category: 'video',
    savePath: 'C:\\Downloads\\Videos',
    addedAt: Date.now() - 7200000
  },
  {
    id: '3',
    name: 'taylor_swift_folklore_album.zip',
    url: 'https://musicfiles.co/albums/taylor_swift_folklore.zip',
    size: 152043520, // 145 MB
    downloaded: 152043520,
    status: 'completed',
    speed: 0,
    category: 'music',
    savePath: 'C:\\Downloads\\Music',
    addedAt: Date.now() - 86400000
  },
  {
    id: '4',
    name: 'react_documentation_guide_2026.pdf',
    url: 'https://react.dev/assets/docs/react-docs-2026.pdf',
    size: 4404019, // 4.2 MB
    downloaded: 4404019,
    status: 'completed',
    speed: 0,
    category: 'document',
    savePath: 'C:\\Downloads\\Documents',
    addedAt: Date.now() - 400000
  }
];

const detectCategory = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  const docExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'epub', 'md'];
  const videoExtensions = ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', '3gp', 'm3u8', 'ts', 'm4v'];
  const musicExtensions = ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'wma'];
  const programExtensions = ['exe', 'msi', 'dmg', 'pkg', 'deb', 'sh', 'apk', 'iso', 'bin'];
  const zipExtensions = ['zip', 'rar', '7z', 'tar', 'gz', 'bz2'];

  if (docExtensions.includes(ext)) return 'document';
  if (videoExtensions.includes(ext)) return 'video';
  if (musicExtensions.includes(ext)) return 'music';
  if (programExtensions.includes(ext) || zipExtensions.includes(ext)) return 'program';
  return 'other';
};

const isVideoStreamOrPlatform = (urlStr) => {
  if (!urlStr || typeof urlStr !== 'string') return false;
  const lower = urlStr.toLowerCase();
  if (/\.(m3u8|mpd|mp4|webm|mkv|mov|flv)(\?|$|#)/i.test(lower) || lower.startsWith('blob:')) {
    return true;
  }
  const hosts = [
    'youtube.com', 'youtu.be', 'tiktok.com', 'facebook.com', 'fb.watch',
    'instagram.com', 'twitter.com', 'x.com', 'vimeo.com', 'bilibili.com',
    'dailymotion.com', 'twitch.tv', 'reddit.com', 'soundcloud.com', 'threads.net', 'douyin.com'
  ];
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    return hosts.some((d) => host === d || host.endsWith('.' + d));
  } catch {
    return false;
  }
};

const formatBytes = (bytes, decimals = 1) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const formatSpeed = (bytesPerSec) => {
  if (!bytesPerSec || bytesPerSec === 0) return '0 KB/s';
  return `${formatBytes(bytesPerSec, 1)}/s`;
};

const formatEta = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--';
  const s = Math.ceil(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return `${m}m ${remS}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
};

const formatETA = (item) => {
  if (item.status === 'completed') return 'Completed';
  if (item.status === 'paused') return 'Paused';
  if (item.status === 'failed') return 'Failed';
  if (!item.speed || item.speed === 0) return 'Unknown';

  const remainingBytes = item.size - item.downloaded;
  const secondsLeft = Math.ceil(remainingBytes / item.speed);

  if (secondsLeft <= 0) return '0s';
  if (secondsLeft < 60) return `${secondsLeft}s`;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  if (minutes < 60) return `${minutes}m ${seconds}s`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
};

const getFileIcon = (fileName, category) => {
  const ext = fileName.split('.').pop().toLowerCase();
  const zipExtensions = ['zip', 'rar', '7z', 'tar', 'gz'];
  
  if (zipExtensions.includes(ext)) {
    return (
      <div className="file-icon icon-zip">
        <FileArchive size={16} />
      </div>
    );
  }

  switch (category) {
    case 'document':
      return (
        <div className="file-icon icon-doc">
          <FileText size={16} />
        </div>
      );
    case 'video':
      return (
        <div className="file-icon icon-video">
          <Video size={16} />
        </div>
      );
    case 'music':
      return (
        <div className="file-icon icon-music">
          <Music size={16} />
        </div>
      );
    case 'program':
      return (
        <div className="file-icon icon-program">
          <Cpu size={16} />
        </div>
      );
    default:
      return (
        <div className="file-icon icon-other">
          <File size={16} />
        </div>
      );
  }
};

function App() {
  const isDesktop = typeof window.api !== 'undefined';

  // Detect routing mode from query params
  const isPromptMode = window.location.hash.startsWith('#prompt');

  // Parse prompt parameters from hash URL if present
  const getPromptParams = () => {
    try {
      const hash = window.location.hash;
      const questionIndex = hash.indexOf('?');
      if (questionIndex !== -1) {
        const searchParams = new URLSearchParams(hash.slice(questionIndex));
        return {
          url: searchParams.get('url') || '',
          fileName: searchParams.get('fileName') || '',
          cookies: searchParams.get('cookies') || '',
          referrer: searchParams.get('referrer') || '',
          userAgent: searchParams.get('userAgent') || '',
          isVideo: searchParams.get('isVideo') === '1'
        };
      }
    } catch (e) {
      console.error('Error parsing prompt parameters from hash', e);
    }
    return { url: '', fileName: '', cookies: '', referrer: '', userAgent: '', isVideo: false };
  };

  const initialParams = getPromptParams();

  // PROMPT MODE STATE
  const [promptUrl, setPromptUrl] = useState(initialParams.url);
  const [promptPageUrl, setPromptPageUrl] = useState('');
  const [promptName, setPromptName] = useState(initialParams.fileName);
  const [promptCookies, setPromptCookies] = useState(initialParams.cookies);
  const [promptCookieList, setPromptCookieList] = useState([]);
  const [promptReferrer, setPromptReferrer] = useState(initialParams.referrer);
  const [promptUserAgent, setPromptUserAgent] = useState(initialParams.userAgent || '');
  const [promptIsVideo, setPromptIsVideo] = useState(initialParams.isVideo);
  const [promptVideoType, setPromptVideoType] = useState('auto');
  const [promptQuality, setPromptQuality] = useState('best');
  const [promptBackupUrls, setPromptBackupUrls] = useState([]);
  const [promptCustomHeaders, setPromptCustomHeaders] = useState({});
  const [promptSavePath, setPromptSavePath] = useState(() => {
    return localStorage.getItem('idm_default_save_path') || 'C:\\Downloads';
  });

  // MAIN MODE STATE
  const [downloads, setDownloads] = useState(() => {
    const saved = localStorage.getItem('idm_downloads');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map(item => {
          if (item.status === 'downloading' || item.status === 'merging') {
            return { ...item, status: 'paused', speed: 0 };
          }
          return item;
        });
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_DOWNLOADS;
  });

  const [defaultSavePath, setDefaultSavePath] = useState(() => {
    return localStorage.getItem('idm_default_save_path') || 'C:\\Downloads';
  });

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('addedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('general');

  // App Config Settings State
  const [isInterceptionEnabled, setIsInterceptionEnabled] = useState(true);
  const [startWithWindows, setStartWithWindows] = useState(false);
  const [maxConnections, setMaxConnections] = useState(16);
  const [extensionsString, setExtensionsString] = useState('');
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  // Update notification state
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateState, setUpdateState] = useState('idle'); // 'idle' | 'available' | 'downloading' | 'installing' | 'error'
  const [updateProgress, setUpdateProgress] = useState({ percent: 0, transferred: 0, total: 0, speed: 0 });
  const [updateError, setUpdateError] = useState('');
  const [updateFeedback, setUpdateFeedback] = useState(null);
  const [appVersion, setAppVersion] = useState('1.2.0');
  const [extensionStatus, setExtensionStatus] = useState({
    bundledVersion: '1.1.1',
    installedVersion: 'Chưa nhận diện',
    detectedPath: '',
    source: '',
    health: 'ok',
    browsers: [],
    legacyBrowsers: [],
    legacyBrowser: '',
    legacyPath: '',
    legacyId: '',
    legacyProfile: '',
    disabledBrowsers: [],
    disabledBrowser: '',
    disabledProfile: '',
    needsUpdate: false
  });
  const [extensionExportMsg, setExtensionExportMsg] = useState(null);
  const [extensionNoticeDismissed, setExtensionNoticeDismissed] = useState(false);
  const [extActionGuide, setExtActionGuide] = useState(null);
  const [isRecheckingExt, setIsRecheckingExt] = useState(false);
  const [extRecheckLabel, setExtRecheckLabel] = useState('');

  const openChromeWebStore = (browserName) => {
    if (typeof browserName === 'string' && browserName && window.api?.openBrowserExtensionPage) {
      window.api.openBrowserExtensionPage({ browser: browserName, url: CHROME_WEBSTORE_URL });
      return;
    }
    if (window.api?.openReleaseUrl) {
      window.api.openReleaseUrl(CHROME_WEBSTORE_URL);
    } else {
      window.open(CHROME_WEBSTORE_URL, '_blank');
    }
  };

  const handleOpenExtPage = async (browser, profile, extId, mode = 'remove') => {
    if (!window.api?.openBrowserExtensionPage) return;
    const res = await window.api.openBrowserExtensionPage({ browser, profile, extId });
    if (res?.url) {
      setExtActionGuide({ url: res.url, browser: res.browser || browser, mode });
    }
  };

  const renderExtActionGuideBox = () => {
    if (!extActionGuide) return null;
    const isEnable = extActionGuide.mode === 'enable';
    return (
      <div style={{
        marginTop: '6px',
        padding: '8px 10px',
        borderRadius: '6px',
        background: 'rgba(0, 230, 118, 0.08)',
        border: '1px solid rgba(0, 230, 118, 0.35)',
        fontSize: '11px',
        lineHeight: 1.45,
        color: '#d1fae5'
      }}>
        <div style={{ fontWeight: 700, color: '#00e676', marginBottom: '3px' }}>
          ✓ Đã copy link vào clipboard!
        </div>
        <div style={{ marginBottom: '4px', wordBreak: 'break-all' }}>
          <code style={{ color: '#fff', background: 'rgba(0,0,0,0.35)', padding: '2px 5px', borderRadius: '4px' }}>
            {extActionGuide.url}
          </code>
        </div>
        <div>
          {isEnable
            ? `Mở ${extActionGuide.browser} → bấm thanh địa chỉ → Ctrl+V → Enter → gạt công tắc Bật ở đầu trang.`
            : `Mở ${extActionGuide.browser} → bấm thanh địa chỉ → Ctrl+V → Enter → bấm nút Xóa tiện ích ở cuối trang (chỉ mở đúng bản cũ, không sợ xóa nhầm bản Store).`}
        </div>
      </div>
    );
  };

  const applyExtensionStatus = (status) => {
    if (!status) return;
    setExtensionStatus(status);
    if (status.health === 'ok' && !status.needsUpdate) {
      setExtensionNoticeDismissed(false);
      setExtActionGuide(null);
    }
  };

  const handleRecheckExtension = async () => {
    if (isRecheckingExt || !isDesktop || !window.api?.getExtensionStatus) return;
    setIsRecheckingExt(true);
    setExtRecheckLabel('');
    try {
      const [status] = await Promise.all([
        window.api.getExtensionStatus(),
        new Promise((r) => setTimeout(r, 420))
      ]);
      applyExtensionStatus(status);
      setExtRecheckLabel('✓ Đã kiểm tra');
      setTimeout(() => setExtRecheckLabel(''), 1600);
    } finally {
      setIsRecheckingExt(false);
    }
  };

  // Fetch app version and extension status on mount
  useEffect(() => {
    if (isDesktop) {
      if (window.api.getVersion) {
        window.api.getVersion().then((ver) => {
          setAppVersion(ver);
        });
      }
      if (window.api.getExtensionStatus) {
        window.api.getExtensionStatus().then((status) => {
          applyExtensionStatus(status);
        });
      }
    }
  }, [isDesktop]);

  // Listen for extension status updates from backend
  useEffect(() => {
    if (isDesktop && window.api.onExtensionStatusUpdate) {
      const unsubscribe = window.api.onExtensionStatusUpdate((event, status) => {
        applyExtensionStatus(status);
      });
      return () => unsubscribe();
    }
  }, [isDesktop]);
  
  // New download form state
  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');
  const [newSize, setNewSize] = useState('150'); // MB
  const [newSizeUnit, setNewSizeUnit] = useState('MB');
  const [customSavePath, setCustomSavePath] = useState('');

  // Fetch configs from Electron when settings modal is opened
  useEffect(() => {
    if (isDesktop && isSettingsOpen) {
      window.api.getAppConfig().then((config) => {
        setIsInterceptionEnabled(config.isInterceptionEnabled);
        setStartWithWindows(config.startWithWindows);
        if (config.maxConnections) setMaxConnections(Number(config.maxConnections));
        setExtensionsString(config.extensions.join(', '));
      });
    }
  }, [isSettingsOpen, isDesktop]);

  // Synchronize changes when they happen in Tray
  useEffect(() => {
    if (isDesktop && window.api.onConfigChanged) {
      const unsubscribe = window.api.onConfigChanged((event, data) => {
        setIsInterceptionEnabled(data.isInterceptionEnabled);
        if (data.extensions) {
          setExtensionsString(data.extensions.join(', '));
        }
      });
      return () => unsubscribe();
    }
  }, [isDesktop]);

  // Listen for update notifications from main process
  useEffect(() => {
    if (!isDesktop) return;

    const unsubs = [];
    if (window.api.onUpdateAvailable) {
      unsubs.push(window.api.onUpdateAvailable((event, data) => {
        setUpdateInfo(data);
        setUpdateState('available');
        setIsCheckingUpdate(false);
      }));
    }
    if (window.api.onUpdateNotAvailable) {
      unsubs.push(window.api.onUpdateNotAvailable((event, data) => {
        setIsCheckingUpdate(false);
        setUpdateFeedback({ type: 'latest', message: `Bạn đang dùng phiên bản mới nhất (v${data.currentVersion}).` });
        setTimeout(() => setUpdateFeedback(null), 4000);
      }));
    }
    if (window.api.onUpdateDownloadProgress) {
      unsubs.push(window.api.onUpdateDownloadProgress((event, data) => {
        setUpdateProgress(data);
        setUpdateState('downloading');
      }));
    }
    if (window.api.onUpdateDownloadComplete) {
      unsubs.push(window.api.onUpdateDownloadComplete(() => {
        setUpdateState('installing');
      }));
    }
    if (window.api.onUpdateError) {
      unsubs.push(window.api.onUpdateError((_event, errMsg) => {
        setUpdateError(errMsg);
        setUpdateState('error');
        setIsCheckingUpdate(false);
      }));
    }

    return () => unsubs.forEach(u => u());
  }, [isDesktop]);

  // Save config to localStorage
  useEffect(() => {
    if (isPromptMode) return;
    localStorage.setItem('idm_downloads', JSON.stringify(downloads));
  }, [downloads, isPromptMode]);

  useEffect(() => {
    localStorage.setItem('idm_default_save_path', defaultSavePath);
  }, [defaultSavePath]);


  // ELECTRON IPC PROGRESS LISTENER
  useEffect(() => {
    if (isPromptMode) return;

    if (isDesktop && window.api.onDownloadProgress) {
      const unsubscribe = window.api.onDownloadProgress((event, data) => {
        setDownloads((prev) =>
          prev.map((item) => {
            if (item.id === data.id) {
              return {
                ...item,
                downloaded: data.downloaded,
                size: data.total || item.size,
                speed: data.speed,
                status: data.status,
                statusNote: data.statusNote || '',
                savePath: data.savePath || item.savePath,
                name: data.name || item.name,
                category: data.category || item.category,
                segments: data.segments || item.segments || [],
                errorMsg: data.errorMsg || ''
              };
            }
            return item;
          })
        );
      });
      return () => unsubscribe();
    }
  }, [isDesktop, isPromptMode]);

  // ELECTRON IPC BROWSER LINK INTERCEPTOR LISTENER
  useEffect(() => {
    if (isPromptMode) return;

    if (isDesktop && window.api.onCaptureDownload) {
      const unsubscribe = window.api.onCaptureDownload((event, data) => {
        const name = data.fileName || 'download_' + Date.now();
        const category = detectCategory(name);
        const saveFolder = data.savePath || defaultSavePath;
        const url = data.url;
        const pageUrl = data.pageUrl || '';
        const cookies = data.cookies || '';
        const cookieList = Array.isArray(data.cookieList) ? data.cookieList : [];
        const referrer = data.referrer || '';
        const userAgent = data.userAgent || '';
        const isVideo = Boolean(data.isVideo);
        const videoType = data.videoType || 'auto';
        const quality = data.quality || 'best';
        const backupUrls = Array.isArray(data.backupUrls) ? data.backupUrls : [];
        const customHeaders = (data.customHeaders && typeof data.customHeaders === 'object') ? data.customHeaders : {};

        // Create item and start downloading immediately without opening another modal
        const newItem = {
          id: Date.now().toString(),
          name,
          url,
          pageUrl,
          backupUrls,
          customHeaders,
          size: 0,
          downloaded: 0,
          status: 'downloading',
          statusNote: '',
          speed: 0,
          category,
          savePath: saveFolder,
          addedAt: Date.now(),
          cookies,
          cookieList,
          referrer,
          userAgent,
          isVideo,
          videoType,
          quality
        };

        setDownloads((prev) => [newItem, ...prev]);

        if (window.api.startDownload) {
          window.api.startDownload(newItem.id, newItem.url, saveFolder, name, cookies, referrer, userAgent, {
            pageUrl,
            backupUrls,
            customHeaders,
            cookieList,
            isVideo,
            videoType,
            quality
          });
        }
      });
      return () => unsubscribe();
    }
  }, [isDesktop, isPromptMode, defaultSavePath]);

  // LISTEN FOR DOWNLOAD RESTART REQUEST FROM MAIN PROCESS
  useEffect(() => {
    if (isDesktop && window.api.onDownloadNeedsRestart) {
      const unsubscribe = window.api.onDownloadNeedsRestart((event, id) => {
        const item = downloads.find((d) => d.id === id);
        if (item && window.api.startDownload) {
          window.api.startDownload(item.id, item.url, item.savePath, item.name, item.cookies, item.referrer, item.userAgent, {
            pageUrl: item.pageUrl || '',
            backupUrls: Array.isArray(item.backupUrls) ? item.backupUrls : [],
            customHeaders: (item.customHeaders && typeof item.customHeaders === 'object') ? item.customHeaders : {},
            cookieList: item.cookieList || [],
            isVideo: Boolean(item.isVideo),
            videoType: item.videoType || 'auto',
            quality: item.quality || 'best'
          });
        }
      });
      return () => unsubscribe();
    }
  }, [isDesktop, downloads]);

  // LISTEN FOR PROMPT WINDOW INITIALIZATION DATA
  useEffect(() => {
    if (!isPromptMode || !isDesktop) return;

    const applyPromptData = (data) => {
      if (!data) return;
      if (data.url) setPromptUrl(data.url);
      if (data.pageUrl !== undefined) setPromptPageUrl(data.pageUrl || '');
      if (Array.isArray(data.backupUrls)) setPromptBackupUrls(data.backupUrls);
      if (data.customHeaders && typeof data.customHeaders === 'object') setPromptCustomHeaders(data.customHeaders);
      if (data.fileName) setPromptName(data.fileName);
      if (data.cookies !== undefined) setPromptCookies(data.cookies || '');
      if (Array.isArray(data.cookieList)) setPromptCookieList(data.cookieList);
      if (data.referrer !== undefined) setPromptReferrer(data.referrer || '');
      if (data.userAgent !== undefined) setPromptUserAgent(data.userAgent || '');
      if (data.isVideo !== undefined) setPromptIsVideo(Boolean(data.isVideo));
      if (data.videoType) setPromptVideoType(data.videoType);
      if (data.quality) setPromptQuality(data.quality);
    };

    if (window.api.getPendingPrompt) {
      window.api.getPendingPrompt().then(applyPromptData).catch(() => {});
    }

    if (window.api.onInitPrompt) {
      const unsubscribe = window.api.onInitPrompt((event, data) => {
        applyPromptData(data);
      });
      return () => unsubscribe();
    }
  }, [isPromptMode, isDesktop]);

  // BROWSER BACKEND SIMULATION LOOP
  useEffect(() => {
    if (isDesktop || isPromptMode) return;

    const timer = setInterval(() => {
      setDownloads((prevDownloads) =>
        prevDownloads.map((item) => {
          if (item.status !== 'downloading') return item;

          const baseSpeed = item.speed || 1024 * 1024 * 2;
          const randomFactor = 0.85 + Math.random() * 0.3;
          let currentSpeed = Math.floor(baseSpeed * randomFactor);

          if (item.category === 'document' && currentSpeed > 1024 * 1024 * 3) {
            currentSpeed = Math.floor(1024 * 500 + Math.random() * 1024 * 500);
          } else if (currentSpeed < 1024 * 50) {
            currentSpeed = 1024 * 100;
          }

          const increment = currentSpeed;
          const nextDownloaded = Math.min(item.downloaded + increment, item.size);
          const isFinished = nextDownloaded >= item.size;

          return {
            ...item,
            downloaded: nextDownloaded,
            status: isFinished ? 'completed' : 'downloading',
            speed: isFinished ? 0 : currentSpeed
          };
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [isDesktop, isPromptMode]);

  const handleUrlChange = (e) => {
    const url = e.target.value;
    setNewUrl(url);
    try {
      const parsedUrl = new URL(url);
      const pathname = parsedUrl.pathname;
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1);
      if (filename && filename.includes('.') && !/\.m3u8$/i.test(filename)) {
        setNewName(decodeURIComponent(filename));
      } else if (isVideoStreamOrPlatform(url)) {
        setNewName('video_' + Math.floor(Math.random() * 10000) + '.mp4');
      } else {
        setNewName('download_file_' + Math.floor(Math.random() * 1000));
      }
    } catch {
      const parts = url.split('/');
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart.includes('.')) {
        setNewName(lastPart);
      }
    }
  };

  const handleAddDownload = (e) => {
    e.preventDefault();
    if (!newUrl) return;

    let sizeInBytes = parseFloat(newSize) || 1024 * 1024 * 10;
    const multiplier = newSizeUnit === 'GB' ? 1024 * 1024 * 1024 : 1024 * 1024;
    sizeInBytes = Math.floor(sizeInBytes * multiplier);

    const isVideo = isVideoStreamOrPlatform(newUrl);
    let name = newName.trim() || (isVideo ? `video_${Date.now()}.mp4` : 'untitled_download_' + Date.now());
    if (isVideo && !name.includes('.')) {
      name += '.mp4';
    }
    const category = detectCategory(name);
    const saveFolder = customSavePath.trim() || defaultSavePath;

    const newItem = {
      id: Date.now().toString(),
      name,
      url: newUrl,
      size: isDesktop ? 0 : sizeInBytes,
      downloaded: 0,
      status: 'downloading',
      statusNote: '',
      speed: 0,
      category,
      savePath: saveFolder,
      addedAt: Date.now(),
      isVideo
    };

    setDownloads([newItem, ...downloads]);
    setIsAddModalOpen(false);

    if (isDesktop && window.api.startDownload) {
      window.api.startDownload(newItem.id, newItem.url, saveFolder, name, '', '', '', {
        isVideo
      });
    } else {
      newItem.speed = Math.floor(1024 * 1024 * (2 + Math.random() * 8));
    }

    setNewUrl('');
    setNewName('');
    setNewSize('150');
    setNewSizeUnit('MB');
    setCustomSavePath('');
  };

  // Trigger from prompt popup confirmation
  const handlePromptConfirm = (e) => {
    e.preventDefault();
    if (isDesktop && window.api.confirmPromptDownload) {
      window.api.confirmPromptDownload({
        url: promptUrl,
        pageUrl: promptPageUrl,
        backupUrls: promptBackupUrls,
        customHeaders: promptCustomHeaders,
        name: promptName,
        savePath: promptSavePath,
        cookies: promptCookies,
        cookieList: promptCookieList,
        referrer: promptReferrer,
        userAgent: promptUserAgent,
        isVideo: promptIsVideo || isVideoStreamOrPlatform(promptUrl),
        videoType: promptVideoType,
        quality: promptQuality
      });
    }
  };

  const handleSaveSettings = () => {
    localStorage.setItem('idm_default_save_path', defaultSavePath);
    if (isDesktop && window.api.saveAppConfig) {
      const extensions = extensionsString
        .split(',')
        .map(ext => ext.trim().toLowerCase())
        .filter(ext => ext !== '');

      window.api.saveAppConfig({
        isInterceptionEnabled,
        startWithWindows,
        maxConnections,
        extensions
      });
    }
    setIsSettingsOpen(false);
  };

  const handleCheckForUpdates = async () => {
    if (!isDesktop || !window.api.checkForUpdates) return;
    setIsCheckingUpdate(true);
    setUpdateFeedback(null);
    await window.api.checkForUpdates();
    setTimeout(() => setIsCheckingUpdate(false), 5000);
  };

  const handleStartUpdate = () => {
    if (!updateInfo || !window.api?.startAppUpdate) return;
    setUpdateState('downloading');
    setUpdateProgress({ percent: 0, transferred: 0, total: updateInfo.assetSize || 0, speed: 0 });
    setUpdateError('');
    window.api.startAppUpdate(updateInfo);
  };

  const handleCancelUpdate = () => {
    if (window.api?.cancelAppUpdate) {
      window.api.cancelAppUpdate();
    }
    setUpdateState('available');
    setUpdateProgress({ percent: 0, transferred: 0, total: 0, speed: 0 });
  };

  const handleOpenFolder = (item) => {
    if (isDesktop && window.api.openFolder) {
      window.api.openFolder(item.savePath);
    } else {
      alert(`Opening Save Directory:\n${item.savePath}\n\nSelected File:\n${item.name}`);
    }
  };

  const handlePause = (id) => {
    if (isDesktop && window.api.pauseDownload) {
      window.api.pauseDownload(id);
    } else {
      setDownloads((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'paused', speed: 0 } : item))
      );
    }
  };

  const handleResume = (id) => {
    const item = downloads.find((d) => d.id === id);
    if (!item) return;

    if (isDesktop) {
      if (item.status === 'failed' && window.api.startDownload) {
        // If task failed earlier, restart with existing file/temp data
        window.api.startDownload(item.id, item.url, item.savePath, item.name, item.cookies, item.referrer, item.userAgent, {
          pageUrl: item.pageUrl || '',
          backupUrls: Array.isArray(item.backupUrls) ? item.backupUrls : [],
          customHeaders: (item.customHeaders && typeof item.customHeaders === 'object') ? item.customHeaders : {},
          cookieList: item.cookieList || [],
          isVideo: Boolean(item.isVideo),
          videoType: item.videoType || 'auto',
          quality: item.quality || 'best'
        });
      } else if (window.api.resumeDownload) {
        window.api.resumeDownload(id);
      }
    } else {
      setDownloads((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                status: 'downloading',
                speed: Math.floor(1024 * 1024 * (1 + Math.random() * 5))
              }
            : i
        )
      );
    }
  };

  const handleStop = (id) => {
    if (isDesktop && window.api.cancelDownload) {
      window.api.cancelDownload(id);
    } else {
      setDownloads((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'failed', speed: 0 } : item))
      );
    }
  };

  const handleDelete = (id) => {
    if (isDesktop && window.api.cancelDownload) {
      window.api.cancelDownload(id);
    }
    setDownloads((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePauseAll = () => {
    downloads.forEach((item) => {
      if (item.status === 'downloading') {
        handlePause(item.id);
      }
    });
  };

  const handleResumeAll = () => {
    downloads.forEach((item) => {
      if (item.status === 'paused' || item.status === 'failed') {
        handleResume(item.id);
      }
    });
  };

  const handleDeleteCompleted = () => {
    setDownloads((prev) => prev.filter((item) => item.status !== 'completed'));
  };

  const requestSort = (field) => {
    let order = 'asc';
    if (sortField === field && sortOrder === 'asc') {
      order = 'desc';
    }
    setSortField(field);
    setSortOrder(order);
  };

  const getCategoryCount = (category) => {
    if (category === 'all') return downloads.length;
    if (category === 'downloading') return downloads.filter((d) => d.status === 'downloading').length;
    if (category === 'completed') return downloads.filter((d) => d.status === 'completed').length;
    return downloads.filter((d) => d.category === category).length;
  };

  const filteredDownloads = downloads.filter((item) => {
    if (activeCategory === 'downloading' && item.status !== 'downloading') return false;
    if (activeCategory === 'completed' && item.status !== 'completed') return false;
    if (
      activeCategory !== 'all' &&
      activeCategory !== 'downloading' &&
      activeCategory !== 'completed' &&
      item.category !== activeCategory
    ) {
      return false;
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return item.name.toLowerCase().includes(query) || item.url.toLowerCase().includes(query) || item.savePath.toLowerCase().includes(query);
    }

    return true;
  });

  const sortedDownloads = [...filteredDownloads].sort((a, b) => {
    let aValue = a[sortField];
    let bValue = b[sortField];

    if (sortField === 'progress') {
      aValue = a.downloaded / a.size;
      bValue = b.downloaded / b.size;
    } else if (sortField === 'eta') {
      if (a.status === 'completed') aValue = 0;
      else if (a.status === 'paused' || a.status === 'failed') aValue = 999999999;
      else aValue = (a.size - a.downloaded) / (a.speed || 1);

      if (b.status === 'completed') bValue = 0;
      else if (b.status === 'paused' || b.status === 'failed') bValue = 999999999;
      else bValue = (b.size - b.downloaded) / (b.speed || 1);
    }

    if (typeof aValue === 'string') {
      return sortOrder === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    } else {
      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
    }
  });

  const totalFiles = downloads.length;
  const downloadingCount = downloads.filter((d) => d.status === 'downloading').length;
  const completedCount = downloads.filter((d) => d.status === 'completed').length;
  const totalSpeed = downloads.reduce((acc, curr) => acc + (curr.status === 'downloading' ? curr.speed : 0), 0);

  const getSortIcon = (field) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? <ChevronUp size={14} className="sort-indicator" /> : <ChevronDown size={14} className="sort-indicator" />;
  };


  // RENDER DEDICATED POPUP PROMPT WINDOW
  if (isPromptMode) {
    const showVideoQuality = promptIsVideo || isVideoStreamOrPlatform(promptUrl);
    const handlePromptQualityChange = (e) => {
      const nextQuality = e.target.value;
      setPromptQuality(nextQuality);
      if (promptName) {
        if (nextQuality === 'audio' && /\.(mp4|mkv|webm|mov|flv)$/i.test(promptName)) {
          setPromptName(promptName.replace(/\.(mp4|mkv|webm|mov|flv)$/i, '.m4a'));
        } else if (nextQuality !== 'audio' && /\.(m4a|mp3|aac|ogg)$/i.test(promptName)) {
          setPromptName(promptName.replace(/\.(m4a|mp3|aac|ogg)$/i, '.mp4'));
        }
      }
    };

    return (
      <div className="idm-window" style={{ height: '100vh', backgroundColor: '#14161f' }}>
        <form onSubmit={handlePromptConfirm} style={{ display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' }}>
          <header className="modal-header" style={{ padding: '12px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '14px' }}>{showVideoQuality ? 'Download Video' : 'Start New Download'}</h3>
              {showVideoQuality && (
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: '#000',
                  background: 'var(--idm-green)',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}>
                  VIDEO
                </span>
              )}
            </div>
            <button type="button" className="close-btn" onClick={() => window.close()}>
              <X size={16} />
            </button>
          </header>
          <div className="modal-body" style={{ flex: 1, padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
            <div className="form-group">
              <label htmlFor="prompt-url-input" style={{ fontSize: '11px', marginBottom: '2px' }}>Address (URL)</label>
              <input
                id="prompt-url-input"
                className="form-input"
                type="url"
                value={promptUrl}
                onChange={(e) => setPromptUrl(e.target.value)}
                required
                autoFocus
                style={{ padding: '8px 10px', fontSize: '12px' }}
              />
            </div>
            <div className="form-group">
              <label htmlFor="prompt-name-input" style={{ fontSize: '11px', marginBottom: '2px' }}>Save As (File Name)</label>
              <input
                id="prompt-name-input"
                className="form-input"
                type="text"
                value={promptName}
                onChange={(e) => setPromptName(e.target.value)}
                required
                style={{ padding: '8px 10px', fontSize: '12px' }}
              />
            </div>
            {showVideoQuality && (
              <div className="form-group">
                <label htmlFor="prompt-quality-select" style={{ fontSize: '11px', marginBottom: '2px' }}>Chất lượng / Định dạng Video</label>
                <select
                  id="prompt-quality-select"
                  className="form-input"
                  value={promptQuality}
                  onChange={handlePromptQualityChange}
                  style={{ padding: '8px 10px', fontSize: '12px', background: 'var(--bg-app)', color: '#fff' }}
                >
                  <option value="best">Chất lượng cao nhất (1080p+ / 4K)</option>
                  <option value="720p">720p HD (MP4)</option>
                  <option value="480p">480p (Tiết kiệm dung lượng)</option>
                  <option value="audio">Chỉ tải âm thanh (M4A / MP3)</option>
                </select>
              </div>
            )}
            <div className="form-group">
              <label htmlFor="prompt-save-path-input" style={{ fontSize: '11px', marginBottom: '2px' }}>Save To (Folder Path)</label>
              <input
                id="prompt-save-path-input"
                className="form-input"
                type="text"
                value={promptSavePath}
                onChange={(e) => setPromptSavePath(e.target.value)}
                required
                style={{ padding: '8px 10px', fontSize: '12px' }}
              />
            </div>
          </div>
          <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '12px 16px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => window.close()} style={{ padding: '6px 14px', fontSize: '12px' }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '12px' }}>
              OK (Start Download)
            </button>
          </div>
        </form>
      </div>
    );
  }

  // RENDER MAIN APPLICATION LAYOUT
  return (
    <div className="idm-window">
      {/* Title bar */}
      <header className="idm-titlebar">
        <div className="idm-logo-group">
          <div className="idm-logo-icon">↓</div>
          <span className="idm-title">Internet Download Manager Lite v{appVersion}</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', background: 'var(--bg-app)', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
            {isDesktop ? 'Desktop Native Mode' : 'Web Browser Simulation Mode'}
          </span>
        </div>
      </header>

      {/* Bottom-right corner floating notifications: App Update available & Extension Health / Version */}
      {((updateInfo && updateState === 'available') || (!extensionNoticeDismissed && (extensionStatus.health !== 'ok' || extensionStatus.needsUpdate)) || Boolean(extensionExportMsg)) && (
        <div style={{
          position: 'fixed',
          right: '20px',
          bottom: '20px',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          width: '360px',
          maxWidth: 'calc(100vw - 32px)'
        }}>
          {updateInfo && updateState === 'available' && (
            <div style={{
              background: 'linear-gradient(145deg, rgba(22, 26, 36, 0.98), rgba(14, 17, 24, 0.98))',
              border: '1px solid rgba(0, 230, 118, 0.48)',
              borderRadius: '12px',
              padding: '14px 16px',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65), 0 0 18px rgba(0, 230, 118, 0.16)',
              backdropFilter: 'blur(12px)'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    background: 'var(--idm-green)',
                    boxShadow: '0 0 10px var(--idm-green)',
                    flexShrink: 0
                  }} />
                  <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#ffffff' }}>
                    🎉 Có bản cập nhật mới v{updateInfo.latestVersion}
                  </span>
                </div>
                <button
                  onClick={() => setUpdateState('idle')}
                  title="Đóng thông báo"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                    fontSize: '17px',
                    lineHeight: 1,
                    padding: '0 2px'
                  }}
                >
                  ×
                </button>
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', marginTop: '5px' }}>
                Phiên bản hiện tại: <strong style={{ color: '#e5e7eb' }}>v{updateInfo.currentVersion}</strong>
                {updateInfo.assetSize ? ` • Dung lượng: ${formatBytes(updateInfo.assetSize)}` : ''}
              </div>
              {updateInfo.releaseNotes && (
                <div style={{
                  fontSize: '11.5px',
                  color: 'var(--color-text-secondary)',
                  marginTop: '6px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {updateInfo.releaseNotes.split('\n')[0]}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '12px' }}>
                <button
                  onClick={() => window.api?.openReleaseUrl(updateInfo.releaseUrl)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-muted)',
                    fontSize: '11.5px',
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline'
                  }}
                >
                  Xem ghi chú phát hành
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    onClick={() => setUpdateState('idle')}
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      color: 'var(--color-text-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '7px',
                      padding: '6px 14px',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleStartUpdate}
                    style={{
                      background: 'linear-gradient(135deg, var(--idm-green), #00b4ff)',
                      color: '#000000',
                      border: 'none',
                      borderRadius: '7px',
                      padding: '6px 16px',
                      fontWeight: 800,
                      fontSize: '12px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 12px rgba(0, 230, 118, 0.35)'
                    }}
                  >
                    Update
                  </button>
                </div>
              </div>
            </div>
          )}

          {((!extensionNoticeDismissed && (extensionStatus.health !== 'ok' || extensionStatus.needsUpdate)) || Boolean(extensionExportMsg)) && (() => {
            const isSuccessExport = extensionExportMsg?.type === 'success';
            const health = extensionStatus.health || 'ok';
            const noticeByHealth = {
              duplicate: {
                title: '⚠️ Phát hiện 2 bản Extension bị trùng!',
                color: '#ff9800',
                body: `Đã có cả bản Store lẫn bản thủ công cũ trên ${extensionStatus.legacyBrowsers?.join(', ') || 'trình duyệt'}. Bấm nút bên dưới để copy link mở thẳng RIÊNG bản cũ → dán vào thanh địa chỉ để Xóa.`,
                primaryLabel: 'Copy link Xóa bản cũ',
                onPrimary: () => handleOpenExtPage(
                  extensionStatus.legacyBrowser || extensionStatus.legacyBrowsers?.[0],
                  extensionStatus.legacyProfile,
                  extensionStatus.legacyId,
                  'remove'
                )
              },
              disabled: {
                title: '⚠️ Extension đã cài nhưng đang bị Tắt!',
                color: '#fbbf24',
                body: `Extension đã tự cài trên ${extensionStatus.disabledBrowsers?.join(', ') || 'trình duyệt'} nhưng đang bị Tắt. Bấm nút bên dưới để copy link → dán vào thanh địa chỉ để Bật.`,
                primaryLabel: 'Copy link Bật Extension',
                onPrimary: () => handleOpenExtPage(
                  extensionStatus.disabledBrowser || extensionStatus.disabledBrowsers?.[0],
                  extensionStatus.disabledProfile,
                  'hgpcjlbbcjkjanibokjllpdnajnlkedo',
                  'enable'
                )
              },
              missing: {
                title: '⚠️ Chưa phát hiện Extension trên trình duyệt',
                color: '#ff5252',
                body: 'Nếu bạn chưa cài hoặc đã lỡ tay xóa extension, bấm nút bên dưới để cài lại bằng 1 click từ Chrome Web Store (sẽ tự bật ngay).',
                primaryLabel: 'Mở Chrome Web Store',
                onPrimary: openChromeWebStore
              },
              legacy_only: {
                title: '⚠️ Đang dùng Extension thủ công bản cũ',
                color: '#fbbf24',
                body: 'Khuyên dùng bản chính thức trên Chrome Web Store để tự cập nhật 1-click, sau đó xóa bản Load unpacked cũ tại chrome://extensions/.',
                primaryLabel: 'Mở Chrome Web Store',
                onPrimary: openChromeWebStore
              }
            };
            const activeNotice = noticeByHealth[health] || {
              title: '⚠️ Phiên bản Extension chưa khớp!',
              color: '#fbbf24',
              body: `Extension trên máy: v${extensionStatus.installedVersion} khác với bản tích hợp mới trong app: v${extensionStatus.bundledVersion}.`,
              primaryLabel: extensionStatus.source === 'store' ? 'Mở Chrome Web Store' : `⬇ Tải Extension mới (v${extensionStatus.bundledVersion})`,
              onPrimary: async () => {
                if (extensionStatus.source === 'store') {
                  openChromeWebStore();
                  return;
                }
                if (!window.api?.exportExtensionFolder) {
                  setIsSettingsOpen(true);
                  setSettingsTab('browser');
                  return;
                }
                const res = await window.api.exportExtensionFolder();
                if (res && res.success) {
                  setExtensionExportMsg({ type: 'success', path: res.path });
                } else if (res && res.error && !res.error.includes('hủy')) {
                  setExtensionExportMsg({ type: 'error', message: res.error });
                }
              }
            };

            return (
              <div style={{
                background: 'linear-gradient(145deg, rgba(26, 23, 18, 0.98), rgba(16, 15, 18, 0.98))',
                border: isSuccessExport
                  ? '1px solid rgba(0, 230, 118, 0.5)'
                  : `1px solid ${activeNotice.color}80`,
                borderRadius: '12px',
                padding: '13px 15px',
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
                backdropFilter: 'blur(12px)'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff' }}>
                    {isSuccessExport ? '✓ Đã xuất Extension mới tích hợp sẵn!' : activeNotice.title}
                  </div>
                  <button
                    onClick={() => {
                      setExtensionNoticeDismissed(true);
                      setExtensionExportMsg(null);
                    }}
                    title="Bỏ qua"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--color-text-muted)',
                      cursor: 'pointer',
                      fontSize: '17px',
                      lineHeight: 1,
                      padding: '0 2px'
                    }}
                  >
                    ×
                  </button>
                </div>
                {isSuccessExport ? (
                  <div style={{ fontSize: '11.5px', color: '#a7f3d0', marginTop: '6px', lineHeight: 1.45 }}>
                    Đã lưu tại: <code style={{ color: '#fff' }}>{extensionExportMsg.path}</code>. Hãy mở <strong style={{ color: '#fff' }}>chrome://extensions/</strong> và bấm <strong style={{ color: '#fff' }}>Reload (Tải lại)</strong> hoặc nạp thư mục này.
                  </div>
                ) : (
                  <>
                    <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '5px', lineHeight: 1.45, wordBreak: 'break-word' }}>
                      {activeNotice.body}
                    </div>
                    {extensionExportMsg?.type === 'error' && (
                      <div style={{ fontSize: '11px', color: '#ff8a80', marginTop: '4px' }}>
                        {extensionExportMsg.message}
                      </div>
                    )}
                    {renderExtActionGuideBox()}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                      <button
                        onClick={() => setExtensionNoticeDismissed(true)}
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          color: 'var(--color-text-secondary)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '7px',
                          padding: '6px 12px',
                          fontWeight: 600,
                          fontSize: '11.5px',
                          cursor: 'pointer'
                        }}
                      >
                        Để sau
                      </button>
                      <button
                        onClick={activeNotice.onPrimary}
                        style={{
                          background: `linear-gradient(135deg, ${activeNotice.color}, #ff8f00)`,
                          color: '#000000',
                          border: 'none',
                          borderRadius: '7px',
                          padding: '6px 14px',
                          fontWeight: 800,
                          fontSize: '11.5px',
                          cursor: 'pointer',
                          boxShadow: `0 2px 12px ${activeNotice.color}55`
                        }}
                      >
                        {activeNotice.primaryLabel}
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Centered Update Download Progress / Installing / Error Modal */}
      {updateInfo && (updateState === 'downloading' || updateState === 'installing' || updateState === 'error') && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.68)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            width: '460px',
            maxWidth: '100%',
            background: '#131620',
            border: updateState === 'error'
              ? '1px solid rgba(255, 82, 82, 0.45)'
              : '1px solid rgba(0, 230, 118, 0.45)',
            borderRadius: '14px',
            padding: '20px 22px',
            boxShadow: '0 22px 55px rgba(0, 0, 0, 0.75)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff' }}>
                {updateState === 'downloading' && `⬇ Đang tải bản cập nhật v${updateInfo.latestVersion}`}
                {updateState === 'installing' && `🚀 Đang khởi chạy trình cài đặt v${updateInfo.latestVersion}`}
                {updateState === 'error' && `❌ Cập nhật v${updateInfo.latestVersion} thất bại`}
              </div>
              {updateState !== 'installing' && (
                <div style={{ fontSize: '20px', fontWeight: 900, color: updateState === 'error' ? '#ff5252' : 'var(--idm-green)' }}>
                  {updateState === 'downloading' ? `${updateProgress.percent}%` : '!'}
                </div>
              )}
            </div>

            {updateState === 'downloading' && (
              <>
                <div style={{
                  width: '100%',
                  height: '10px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '999px',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${updateProgress.percent}%`,
                    background: 'linear-gradient(90deg, var(--idm-green), #00b4ff)',
                    transition: 'width 0.25s ease',
                    boxShadow: '0 0 10px rgba(0, 230, 118, 0.55)'
                  }} />
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '10px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  fontSize: '12px'
                }}>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>Đã tải</div>
                    <div style={{ color: '#fff', fontWeight: 700, marginTop: '2px' }}>
                      {formatBytes(updateProgress.transferred)} / {updateProgress.total > 0 ? formatBytes(updateProgress.total) : '--'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>Tốc độ</div>
                    <div style={{ color: 'var(--idm-green)', fontWeight: 700, marginTop: '2px' }}>
                      {formatSpeed(updateProgress.speed)}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '11px' }}>Còn lại</div>
                    <div style={{ color: '#00b4ff', fontWeight: 700, marginTop: '2px' }}>
                      {updateProgress.speed > 0 && updateProgress.total > updateProgress.transferred
                        ? formatEta((updateProgress.total - updateProgress.transferred) / updateProgress.speed)
                        : '--'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    onClick={handleCancelUpdate}
                    style={{
                      background: 'rgba(255, 82, 82, 0.14)',
                      color: '#ff5252',
                      border: '1px solid rgba(255, 82, 82, 0.35)',
                      borderRadius: '7px',
                      padding: '7px 16px',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Hủy tải
                  </button>
                </div>
              </>
            )}

            {updateState === 'installing' && (
              <div style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                Tải xong 100%! Ứng dụng sẽ tự đóng bản cũ ngay bây giờ và chạy trình cài đặt mới để cập nhật.
              </div>
            )}

            {updateState === 'error' && (
              <>
                <div style={{ fontSize: '12.5px', color: '#ff8a80', lineHeight: 1.45 }}>
                  {updateError || 'Không thể tải tệp cài đặt từ GitHub.'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button
                    onClick={() => setUpdateState('idle')}
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      color: 'var(--color-text-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '7px',
                      padding: '7px 14px',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Đóng
                  </button>
                  <button
                    onClick={() => window.api?.openReleaseUrl(updateInfo.releaseUrl)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: '#fff',
                      border: '1px solid var(--border-color)',
                      borderRadius: '7px',
                      padding: '7px 14px',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Tải thủ công
                  </button>
                  <button
                    onClick={handleStartUpdate}
                    style={{
                      background: 'linear-gradient(135deg, var(--idm-green), #00b4ff)',
                      color: '#000',
                      border: 'none',
                      borderRadius: '7px',
                      padding: '7px 16px',
                      fontWeight: 800,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    Thử lại
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <section className="idm-toolbar">
        <div className="toolbar-actions">
          <button className="toolbar-btn" onClick={() => {
            setCustomSavePath(defaultSavePath);
            setIsAddModalOpen(true);
          }}>
            <Plus />
            <span>Add URL</span>
          </button>
          <div className="toolbar-divider" />
          <button className="toolbar-btn" onClick={handleResumeAll} disabled={downloads.filter(d => d.status === 'paused' || d.status === 'failed').length === 0}>
            <Play />
            <span>Resume All</span>
          </button>
          <button className="toolbar-btn" onClick={handlePauseAll} disabled={downloadingCount === 0}>
            <Pause />
            <span>Pause All</span>
          </button>
          <div className="toolbar-divider" />
          <button className="toolbar-btn" onClick={() => setIsSettingsOpen(true)}>
            <Settings />
            <span>Settings</span>
          </button>
          <button className="toolbar-btn btn-danger" onClick={handleDeleteCompleted} disabled={completedCount === 0}>
            <Trash2 />
            <span>Clear Done</span>
          </button>
        </div>

        {/* Extension Health Status Pill & Search filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {isDesktop && (() => {
            const pillMap = {
              ok: { dot: '#00e676', text: 'Extension OK', bg: 'rgba(0, 230, 118, 0.1)', border: 'rgba(0, 230, 118, 0.25)' },
              disabled: { dot: '#fbbf24', text: 'Bật Extension', bg: 'rgba(251, 191, 36, 0.12)', border: 'rgba(251, 191, 36, 0.35)' },
              duplicate: { dot: '#ff9800', text: 'Trùng Extension', bg: 'rgba(255, 152, 0, 0.14)', border: 'rgba(255, 152, 0, 0.4)' },
              legacy_only: { dot: '#fbbf24', text: 'Nâng cấp Ext', bg: 'rgba(251, 191, 36, 0.12)', border: 'rgba(251, 191, 36, 0.35)' },
              missing: { dot: '#ff5252', text: 'Cài Extension', bg: 'rgba(255, 82, 82, 0.12)', border: 'rgba(255, 82, 82, 0.35)' }
            };
            const pill = pillMap[extensionStatus.health] || pillMap.ok;
            return (
              <button
                onClick={() => {
                  setSettingsTab('browser');
                  setIsSettingsOpen(true);
                }}
                title="Kiểm tra & cài đặt Browser Extension"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  background: pill.bg,
                  border: `1px solid ${pill.border}`,
                  color: '#fff',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: pill.dot, display: 'inline-block' }} />
                <span>{pill.text}</span>
              </button>
            );
          })()}

          <div className="search-box">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search name, URL or path..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* App Body */}
      <div className="idm-body">
        {/* Sidebar */}
        <aside className="idm-sidebar">
          <div className="sidebar-section-title">Categories</div>
          <ul className="sidebar-menu">
            <li
              className={`sidebar-item ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              <div className="sidebar-item-content">
                <FolderOpen size={16} />
                <span>All Downloads</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('all')}</span>
            </li>
            <li
              className={`sidebar-item ${activeCategory === 'downloading' ? 'active' : ''}`}
              onClick={() => setActiveCategory('downloading')}
            >
              <div className="sidebar-item-content">
                <RefreshCw size={16} />
                <span>Downloading</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('downloading')}</span>
            </li>
            <li
              className={`sidebar-item ${activeCategory === 'completed' ? 'active' : ''}`}
              onClick={() => setActiveCategory('completed')}
            >
              <div className="sidebar-item-content">
                <CheckCircle size={16} />
                <span>Completed</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('completed')}</span>
            </li>
          </ul>

          <div className="sidebar-section-title">File Types</div>
          <ul className="sidebar-menu">
            <li
              className={`sidebar-item ${activeCategory === 'document' ? 'active' : ''}`}
              onClick={() => setActiveCategory('document')}
            >
              <div className="sidebar-item-content">
                <FileText size={16} />
                <span>Documents</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('document')}</span>
            </li>
            <li
              className={`sidebar-item ${activeCategory === 'video' ? 'active' : ''}`}
              onClick={() => setActiveCategory('video')}
            >
              <div className="sidebar-item-content">
                <Video size={16} />
                <span>Videos</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('video')}</span>
            </li>
            <li
              className={`sidebar-item ${activeCategory === 'music' ? 'active' : ''}`}
              onClick={() => setActiveCategory('music')}
            >
              <div className="sidebar-item-content">
                <Music size={16} />
                <span>Music</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('music')}</span>
            </li>
            <li
              className={`sidebar-item ${activeCategory === 'program' ? 'active' : ''}`}
              onClick={() => setActiveCategory('program')}
            >
              <div className="sidebar-item-content">
                <Cpu size={16} />
                <span>Programs</span>
              </div>
              <span className="sidebar-badge">{getCategoryCount('program')}</span>
            </li>
          </ul>
        </aside>

        {/* Table list */}
        <main className="idm-main">
          <div className="table-container">
            {sortedDownloads.length === 0 ? (
              <div className="empty-placeholder">
                <Download size={48} />
                <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  No downloads found
                </p>
                <p style={{ fontSize: '13px', maxWidth: '300px' }}>
                  {searchQuery ? 'Try matching another name, URL or path.' : 'Click "Add URL" to start a new download.'}
                </p>
              </div>
            ) : (
              <table className="idm-table">
                <thead>
                  <tr>
                    <th style={{ width: '30%' }} onClick={() => requestSort('name')}>
                      File Name {getSortIcon('name')}
                    </th>
                    <th style={{ width: '10%' }} onClick={() => requestSort('size')}>
                      Size {getSortIcon('size')}
                    </th>
                    <th style={{ width: '18%' }} onClick={() => requestSort('progress')}>
                      Progress {getSortIcon('progress')}
                    </th>
                    <th style={{ width: '14%' }} onClick={() => requestSort('status')}>
                      Status {getSortIcon('status')}
                    </th>
                    <th style={{ width: '10%' }} onClick={() => requestSort('speed')}>
                      Speed {getSortIcon('speed')}
                    </th>
                    <th style={{ width: '10%' }} onClick={() => requestSort('eta')}>
                      Time Left {getSortIcon('eta')}
                    </th>
                    <th style={{ width: '8%', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDownloads.map((item) => {
                    const percent = item.size > 0 ? Math.floor((item.downloaded / item.size) * 100) : 0;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="file-name-cell">
                            {getFileIcon(item.name, item.category)}
                            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, flex: 1 }}>
                              <span style={{ fontWeight: '600', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', display: 'block' }} title={item.name}>
                                {item.name}
                              </span>
                              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', display: 'block' }} title={`Save path: ${item.savePath}`}>
                                Path: {item.savePath}
                              </span>
                              {item.status === 'failed' && item.errorMsg && (
                                <span style={{ fontSize: '11px', color: '#ff4d4d', fontWeight: 'bold', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', display: 'block' }} title={item.errorMsg}>
                                  Lỗi: {item.errorMsg}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>{item.size > 0 ? formatBytes(item.size) : 'Unknown'}</td>
                        <td>
                          <div className="progress-bar-wrapper">
                            {item.segments && item.segments.length > 0 && item.status === 'downloading' ? (
                              <div className="segments-track">
                                {item.segments.map((seg) => {
                                  const segSize = seg.endPos - seg.startPos + 1;
                                  const segPercent = segSize > 0 ? Math.min(100, Math.floor((seg.downloaded / segSize) * 100)) : 0;
                                  return (
                                    <div
                                      key={seg.index}
                                      style={{
                                        flex: 1,
                                        height: '100%',
                                        backgroundColor: seg.completed ? 'var(--idm-green)' : '#5cff9c',
                                        opacity: seg.completed ? 1 : 0.15 + (segPercent / 100) * 0.85,
                                        borderRadius: '1px',
                                        transition: 'all 0.1s ease',
                                        boxShadow: segPercent > 0 && !seg.completed ? '0 0 4px var(--idm-green-glow)' : 'none'
                                      }}
                                      title={`Segment ${seg.index + 1}: ${segPercent}%`}
                                    />
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="progress-track">
                                <div
                                  className={`progress-fill ${
                                    item.status === 'downloading' || item.status === 'merging' ? 'active' : ''
                                  } ${
                                    item.status === 'paused' ? 'paused' : ''
                                  } ${
                                    item.status === 'failed' ? 'failed' : ''
                                  } ${
                                    item.status === 'merging' ? 'merging' : ''
                                  }`}
                                  style={{ width: `${item.status === 'merging' ? 100 : percent}%` }}
                                />
                              </div>
                            )}
                            <span className="progress-percent">
                              {item.statusNote
                                ? item.statusNote
                                : item.status === 'merging'
                                  ? 'Merging segments...'
                                  : `${percent}% (${formatBytes(item.downloaded)} done)`}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`status-tag ${item.status}`}>
                            {(item.status === 'downloading' || item.status === 'merging') && <RefreshCw size={10} style={{ animation: 'spin 2s linear infinite' }} />}
                            {item.status === 'completed' && <CheckCircle size={10} />}
                            {item.status === 'failed' && <AlertCircle size={10} />}
                            {item.status}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: item.status === 'downloading' ? 'var(--idm-green)' : 'inherit', fontWeight: item.status === 'downloading' ? 600 : 'normal' }}>
                            {item.status === 'downloading' ? formatSpeed(item.speed) : '0 KB/s'}
                          </span>
                        </td>
                        <td>{formatETA(item)}</td>
                        <td>
                          <div className="row-actions">
                            {item.status === 'downloading' && (
                              <button
                                className="action-icon-btn pause"
                                onClick={() => handlePause(item.id)}
                                title="Pause"
                              >
                                <Pause size={14} />
                              </button>
                            )}
                            {(item.status === 'paused' || item.status === 'failed') && (
                              <button
                                className="action-icon-btn play"
                                onClick={() => handleResume(item.id)}
                                title="Resume/Start"
                              >
                                <Play size={14} />
                              </button>
                            )}
                            {item.status === 'downloading' && (
                              <button
                                className="action-icon-btn"
                                onClick={() => handleStop(item.id)}
                                title="Stop/Cancel"
                              >
                                <X size={14} />
                              </button>
                            )}
                            {item.status === 'completed' && (
                              <button
                                className="action-icon-btn"
                                onClick={() => handleOpenFolder(item)}
                                title="Open Folder location"
                                style={{ color: '#ffb300' }}
                              >
                                <Folder size={14} />
                              </button>
                            )}
                            <button
                              className="action-icon-btn delete"
                              onClick={() => handleDelete(item.id)}
                              title="Delete from list"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {/* Footer / Status bar */}
      <footer className="idm-statusbar">
        <div className="stats-left">
          <div className="stats-item">
            <span>Files:</span>
            <strong style={{ color: '#fff' }}>{totalFiles}</strong>
          </div>
          <div className="stats-item">
            <span>Downloading:</span>
            <strong style={{ color: 'var(--status-downloading)' }}>{downloadingCount}</strong>
          </div>
          <div className="stats-item">
            <span>Completed:</span>
            <strong style={{ color: 'var(--status-completed)' }}>{completedCount}</strong>
          </div>
        </div>
        <div style={{ flex: 1, textAlign: 'center', fontSize: '11px', color: 'var(--color-text-muted)', opacity: 0.8 }}>
          Developed by <strong style={{ color: 'var(--idm-green)' }}>HuyTran1002</strong>
        </div>
        <div className="stats-right">
          {totalSpeed > 0 ? (
            <>
              <span className="stats-speed-pulse" />
              <span>Total Speed:</span>
              <span style={{ color: 'var(--idm-green)' }}>{formatSpeed(totalSpeed)}</span>
            </>
          ) : (
            <span style={{ color: 'var(--color-text-muted)' }}>Idle</span>
          )}
        </div>
      </footer>

      {/* Add URL Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Enter new address to download</h3>
              <button className="close-btn" onClick={() => setIsAddModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddDownload}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="url-input">Address (URL)</label>
                  <input
                    id="url-input"
                    className="form-input"
                    type="url"
                    placeholder="https://example.com/file.zip"
                    value={newUrl}
                    onChange={handleUrlChange}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="name-input">Save As (File Name)</label>
                  <input
                    id="name-input"
                    className="form-input"
                    type="text"
                    placeholder="filename.zip"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="save-path-input">Save To (Folder Path)</label>
                  <input
                    id="save-path-input"
                    className="form-input"
                    type="text"
                    value={customSavePath}
                    onChange={(e) => setCustomSavePath(e.target.value)}
                    placeholder="C:\Downloads"
                    required
                  />
                </div>
                {!isDesktop && (
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                    <div className="form-group">
                      <label htmlFor="size-input">Simulated File Size</label>
                      <input
                        id="size-input"
                        className="form-input"
                        type="number"
                        min="1"
                        step="any"
                        value={newSize}
                        onChange={(e) => setNewSize(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="unit-input">Unit</label>
                      <select
                        id="unit-input"
                        className="form-input"
                        value={newSizeUnit}
                        onChange={(e) => setNewSizeUnit(e.target.value)}
                        style={{ background: 'var(--bg-app)', color: '#fff' }}
                      >
                        <option value="MB">MB</option>
                        <option value="GB">GB</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  OK (Start Download)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Settings Modal */}
      {isSettingsOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>IDM Configuration Options</h3>
              <button className="close-btn" onClick={() => setIsSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: '#1a1c29' }}>
              <button
                className={`btn`}
                style={{
                  borderRadius: 0,
                  borderBottom: settingsTab === 'general' ? '2px solid var(--idm-green)' : 'none',
                  color: settingsTab === 'general' ? '#fff' : 'var(--color-text-muted)',
                  background: 'transparent',
                  padding: '12px 20px',
                  fontWeight: 600
                }}
                onClick={() => setSettingsTab('general')}
              >
                General Settings
              </button>
              <button
                className={`btn`}
                style={{
                  borderRadius: 0,
                  borderBottom: settingsTab === 'browser' ? '2px solid var(--idm-green)' : 'none',
                  color: settingsTab === 'browser' ? '#fff' : 'var(--color-text-muted)',
                  background: 'transparent',
                  padding: '12px 20px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onClick={() => setSettingsTab('browser')}
              >
                <Globe size={14} />
                Browser Intercept
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              {settingsTab === 'general' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="form-group">
                    <label htmlFor="default-path-input">Default Download Directory</label>
                    <input
                      id="default-path-input"
                      className="form-input"
                      type="text"
                      value={defaultSavePath}
                      onChange={(e) => setDefaultSavePath(e.target.value)}
                      placeholder="e.g. C:\Downloads"
                    />
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                      All new downloads will use this path as the default location.
                    </span>
                  </div>

                  {isDesktop && (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '8px 0' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                          <input
                            type="checkbox"
                            checked={startWithWindows}
                            onChange={(e) => setStartWithWindows(e.target.checked)}
                            style={{ accentColor: 'var(--idm-green)' }}
                          />
                          Launch IDM Lite automatically when Windows starts
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                          <input
                            type="checkbox"
                            checked={isInterceptionEnabled}
                            onChange={(e) => setIsInterceptionEnabled(e.target.checked)}
                            style={{ accentColor: 'var(--idm-green)' }}
                          />
                          Enable automatic link capture from browser downloads
                        </label>
                      </div>

                      <div className="form-group">
                        <label htmlFor="max-connections-select">Số luồng tải tối đa (Max Connections)</label>
                        <select
                          id="max-connections-select"
                          className="form-input"
                          value={maxConnections}
                          onChange={(e) => setMaxConnections(Number(e.target.value))}
                          style={{ background: 'var(--bg-app)', color: '#fff' }}
                        >
                          <option value={4}>4 luồng (Tiết kiệm băng thông / Server giới hạn)</option>
                          <option value={8}>8 luồng (Cân bằng)</option>
                          <option value={16}>16 luồng (Khuyên dùng - Chuẩn IDM)</option>
                          <option value={32}>32 luồng (Tối đa - Mạng cáp quang mạnh)</option>
                        </select>
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                          Tự động chia nhỏ động (Work-Stealing) và ghi trực tiếp vào tệp đích không cần chờ ghép file.
                        </span>
                      </div>

                      <div className="form-group">
                        <label htmlFor="extensions-input">Capture Link Extensions (comma separated)</label>
                        <textarea
                          id="extensions-input"
                          className="form-input"
                          rows="3"
                          value={extensionsString}
                          onChange={(e) => setExtensionsString(e.target.value)}
                          style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: '12px' }}
                          placeholder="zip, rar, exe, msi, dmg, iso, mp4, mp3, pdf"
                        />
                        <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                          Chrome extension will intercept files ending with these extensions and load them into IDM Lite.
                        </span>
                      </div>
                    </>
                  )}

                  {/* Check for Updates */}
                  {isDesktop && (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      padding: '12px 14px',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: '600', color: '#fff' }}>Kiểm tra cập nhật</div>
                          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                            Phiên bản hiện tại: <span style={{ color: 'var(--idm-green)', fontWeight: '700' }}>v{appVersion}</span>
                          </div>
                        </div>
                        <button
                          className="btn btn-secondary"
                          style={{
                            fontSize: '12px',
                            padding: '6px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            opacity: isCheckingUpdate ? 0.6 : 1,
                            cursor: isCheckingUpdate ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onClick={handleCheckForUpdates}
                          disabled={isCheckingUpdate}
                        >
                          {isCheckingUpdate ? '⏳ Đang kiểm tra...' : '🔄 Kiểm tra ngay'}
                        </button>
                      </div>

                      {updateFeedback && (
                        <div style={{
                          fontSize: '12px',
                          color: updateFeedback.type === 'latest' ? 'var(--idm-green)' : '#ff5252',
                          fontWeight: 600,
                          padding: '6px 10px',
                          background: updateFeedback.type === 'latest' ? 'rgba(0,230,118,0.08)' : 'rgba(255,82,82,0.08)',
                          borderRadius: '6px',
                          border: updateFeedback.type === 'latest' ? '1px solid rgba(0,230,118,0.2)' : '1px solid rgba(255,82,82,0.2)'
                        }}>
                          {updateFeedback.message}
                        </div>
                      )}

                      {updateInfo && updateState === 'available' && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          background: 'rgba(0,230,118,0.08)',
                          borderRadius: '6px',
                          border: '1px solid rgba(0,230,118,0.25)',
                          marginTop: '4px'
                        }}>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#fff' }}>
                              Có bản mới v{updateInfo.latestVersion}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                              {updateInfo.assetSize ? formatBytes(updateInfo.assetSize) : 'Sẵn sàng cập nhật'}
                            </div>
                          </div>
                          <button
                            onClick={handleStartUpdate}
                            style={{
                              background: 'linear-gradient(135deg, var(--idm-green), #00b4ff)',
                              color: '#000', border: 'none', borderRadius: '6px',
                              padding: '5px 14px', fontWeight: 800, fontSize: '11px',
                              cursor: 'pointer'
                            }}
                          >
                            ⚡ Cập nhật ngay
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Header */}
                  <div style={{
                    background: 'linear-gradient(135deg, rgba(0,230,118,0.08), rgba(0,230,118,0.03))',
                    border: '1px solid rgba(0,230,118,0.2)',
                    borderRadius: '8px',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <div style={{
                      background: 'var(--idm-green)',
                      color: '#000',
                      width: '36px', height: '36px',
                      borderRadius: '8px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '18px', fontWeight: 'bold', flexShrink: 0
                    }}>↓</div>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        IDM Lite Chrome Extension
                        <span style={{
                          fontSize: '9px',
                          background: 'rgba(255,255,255,0.06)',
                          color: 'var(--color-text-secondary)',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          border: '1px solid var(--border-color)'
                        }}>
                          Bản đi kèm: v{extensionStatus.bundledVersion}
                        </span>
                        <span style={{
                          fontSize: '9px',
                          background: extensionStatus.needsUpdate ? 'rgba(255,179,0,0.12)' : 'rgba(0,230,118,0.08)',
                          color: extensionStatus.needsUpdate ? 'var(--status-paused)' : 'var(--idm-green)',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          border: extensionStatus.needsUpdate ? '1px solid rgba(255,179,0,0.25)' : '1px solid rgba(0,230,118,0.2)',
                          fontWeight: '600'
                        }}>
                          Đang chạy: v{extensionStatus.installedVersion}
                        </span>
                        {extensionStatus.needsUpdate && (
                          <span style={{
                            fontSize: '9px',
                            background: 'rgba(255,82,82,0.12)',
                            color: '#ff5252',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            border: '1px solid rgba(255,82,82,0.25)',
                            fontWeight: 'bold'
                          }}>
                            Yêu cầu cập nhật!
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                        Tự động bắt link tải từ trình duyệt và chuyển thẳng về IDM Lite • Developed by HuyTran1002
                      </div>
                    </div>
                  </div>

                  {/* Per-browser Extension Health Diagnostics */}
                  {isDesktop && (
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '12px 14px',
                      background: 'rgba(255,255,255,0.02)',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff' }}>
                          Trạng thái trên trình duyệt
                        </div>
                        <button
                          className="btn btn-secondary"
                          disabled={isRecheckingExt}
                          style={{
                            fontSize: '11px',
                            padding: '4px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            opacity: isRecheckingExt ? 0.75 : 1,
                            color: extRecheckLabel ? 'var(--idm-green)' : undefined
                          }}
                          onClick={handleRecheckExtension}
                        >
                          <RefreshCw size={12} style={isRecheckingExt ? { animation: 'spin 0.65s linear infinite' } : undefined} />
                          {isRecheckingExt ? 'Đang kiểm tra...' : (extRecheckLabel || 'Kiểm tra lại')}
                        </button>
                      </div>
                      {extensionStatus.browsers?.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {extensionStatus.browsers.map((b) => {
                            const statusMeta = {
                              ok: { label: `Đang bật (Store v${b.storeVersion || extensionStatus.bundledVersion})`, color: '#00e676', bg: 'rgba(0,230,118,0.1)' },
                              disabled: { label: 'Đã cài nhưng đang Tắt', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', actionLabel: 'Copy link bật', actionBg: '#fbbf24', actionColor: '#000', onAction: () => handleOpenExtPage(b.browser, b.storeProfile, 'hgpcjlbbcjkjanibokjllpdnajnlkedo', 'enable') },
                              duplicate: { label: 'Trùng 2 bản', color: '#ff9800', bg: 'rgba(255,152,0,0.14)', actionLabel: 'Copy link xóa', actionBg: '#ff9800', actionColor: '#000', onAction: () => handleOpenExtPage(b.browser, b.legacyProfile, b.legacyId, 'remove') },
                              legacy_only: { label: `Bản cũ (v${b.legacyVersion || '?'})`, color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', actionLabel: 'Copy link xóa', actionBg: 'rgba(255,255,255,0.12)', actionColor: '#fff', onAction: () => handleOpenExtPage(b.browser, b.legacyProfile, b.legacyId, 'remove') },
                              missing: { label: 'Chưa cài đặt', color: '#ff5252', bg: 'rgba(255,82,82,0.1)', actionLabel: 'Cài 1-click', actionBg: 'var(--idm-green)', actionColor: '#000', onAction: () => openChromeWebStore(b.browser) }
                            }[b.status] || { label: b.status, color: '#fff', bg: 'rgba(255,255,255,0.06)' };

                            return (
                              <div key={b.browser} style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                padding: '6px 8px',
                                borderRadius: '6px',
                                background: 'rgba(0,0,0,0.2)',
                                fontSize: '11.5px'
                              }}>
                                <span style={{ fontWeight: 600, color: '#fff' }}>{b.browser}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{
                                    color: statusMeta.color,
                                    background: statusMeta.bg,
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    fontWeight: 600
                                  }}>
                                    {statusMeta.label}
                                  </span>
                                  {statusMeta.actionLabel && (
                                    <button
                                      onClick={statusMeta.onAction}
                                      style={{
                                        background: statusMeta.actionBg,
                                        color: statusMeta.actionColor,
                                        border: 'none',
                                        borderRadius: '4px',
                                        padding: '3px 8px',
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      {statusMeta.actionLabel}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                          Không tìm thấy thư mục dữ liệu Chrome / Edge / Cốc Cốc / Brave trên máy.
                        </div>
                      )}
                      {extensionStatus.health === 'duplicate' && extensionStatus.legacyPath && (
                        <div style={{ fontSize: '11px', color: '#ffcc80', wordBreak: 'break-all' }}>
                          Đường dẫn bản cũ cần xóa: <code>{extensionStatus.legacyPath}</code>
                        </div>
                      )}
                      {renderExtActionGuideBox()}
                    </div>
                  )}

                  {/* Install from Chrome Web Store (Recommended) */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    padding: '14px',
                    background: 'rgba(255,255,255,0.02)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>
                      Cài đặt từ Chrome Web Store (Khuyên dùng)
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                      Cài đặt nhanh chỉ với 1 lần bấm cho Chrome, Cốc Cốc, Edge, Brave — tự động cập nhật và không cần bật Developer Mode. Bộ cài Windows của IDM Lite cũng tự động đăng ký tiện ích để trình duyệt gợi ý bật ngay khi mở.
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{
                        fontSize: '12px',
                        padding: '8px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        width: 'fit-content'
                      }}
                      onClick={() => {
                        if (window.api?.openReleaseUrl) {
                          window.api.openReleaseUrl(CHROME_WEBSTORE_URL);
                        } else {
                          window.open(CHROME_WEBSTORE_URL, '_blank');
                        }
                      }}
                    >
                      <Globe size={14} />
                      Mở Chrome Web Store
                    </button>
                  </div>

                  {/* Manual / Offline Fallback */}
                  <details style={{
                    padding: '12px 14px',
                    background: 'rgba(255,255,255,0.015)',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <summary style={{
                      fontSize: '12.5px',
                      fontWeight: '600',
                      color: 'var(--color-text-secondary)',
                      cursor: 'pointer',
                      userSelect: 'none'
                    }}>
                      Cài đặt thủ công / Offline (Load Unpacked)
                    </summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', lineHeight: 1.55 }}>
                        1. Xuất thư mục <code style={{ color: '#fff' }}>idmlite-extension</code> về máy.<br />
                        2. Mở <code style={{ color: 'var(--idm-green)' }}>chrome://extensions/</code>, bật <strong>Developer mode</strong>.<br />
                        3. Bấm <strong>Load unpacked</strong> và chọn thư mục vừa xuất.
                      </div>
                      {isDesktop && (
                        <button
                          className="btn btn-secondary"
                          style={{
                            fontSize: '12px',
                            padding: '7px 14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            width: 'fit-content'
                          }}
                          onClick={async () => {
                            if (window.api.exportExtensionFolder) {
                              const res = await window.api.exportExtensionFolder();
                              if (res.success) {
                                alert(`Đã tải và lưu thư mục extension thành công tại: ${res.path}`);
                              } else if (res.error && res.error !== 'Đã hủy chọn thư mục.') {
                                alert(`Lỗi: ${res.error}`);
                              }
                            }
                          }}
                        >
                          <Download size={14} />
                          Tải Thư Mục Extension Về Máy
                        </button>
                      )}
                    </div>
                  </details>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handleSaveSettings}>
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
