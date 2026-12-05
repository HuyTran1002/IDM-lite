# Privacy Policy — IDM Lite Integration Module

**Last updated:** December 5, 2026  
**Developer:** HuyTran1002  
**Repository:** https://github.com/HuyTran1002/IDM-lite

---

## 1. Overview

**IDM Lite Integration Module** is a browser companion extension for the **IDM Lite** desktop download manager. Its sole purpose is to intercept supported file downloads and detect playable media streams on webpages so the user can transfer them to their locally installed IDM Lite desktop application.

## 2. Data Collection & Usage

We **do not** collect, store, sell, rent, or transmit any user data to remote servers or third parties.

Specifically:
- **No analytics or telemetry:** The extension does not contain tracking scripts, analytics SDKs, or advertising identifiers.
- **No external servers:** The extension communicates **exclusively** with the user's own local IDM Lite desktop application running on `http://127.0.0.1:9091` / `http://localhost:9091`.
- **Transient local processing only:**
  - When a file download is intercepted or when the user explicitly clicks to download a detected video/stream, the extension reads the target download URL, page URL (`Referer`), file name, and required session cookies/request headers (`cookies`, `customHeaders`, `User-Agent`) solely to forward that download request to the local IDM Lite desktop app so authenticated downloads can succeed.
  - Detected media stream metadata per tab is kept transiently in memory inside the browser service worker and automatically cleared when the tab navigates or closes.

## 3. Permissions Justification

- `downloads`: Intercepts browser file downloads and cancels duplicate native browser downloads when handed off to IDM Lite.
- `webRequest`: Detects downloadable video/audio streams (HLS `.m3u8`, DASH `.mpd`, MP4/WebM) and captures required CDN headers during playback.
- `cookies`: Reads cookies for the active download URL and page origin solely to pass authenticated sessions to the user's local IDM Lite app.
- `tabs`: Tracks tab navigation to clear stale detected streams and update the extension badge count per tab.
- `scripting`: Re-attaches content scripts into open tabs right after extension installation or update without requiring manual page reloads.
- `host_permissions` (`<all_urls>`, `http://127.0.0.1:9091/*`, `http://localhost:9091/*`): Required so download interception and the floating video download button work on user-visited websites and communicate with the local IDM Lite desktop listener.

## 4. Third-Party Sharing

**None.** No personal data, browsing history, cookies, or download metadata ever leave the user's device.

## 5. Contact

If you have questions about this Privacy Policy, please open an issue at:  
https://github.com/HuyTran1002/IDM-lite/issues

---

## Tóm tắt tiếng Việt

**IDM Lite Integration Module** chỉ hoạt động cục bộ trên máy người dùng:
- **Không** thu thập, lưu trữ hay gửi dữ liệu lên bất kỳ máy chủ bên thứ ba nào.
- **Chỉ** gửi URL tải xuống, tiêu đề trang, cookie/header cần thiết sang ứng dụng IDM Lite chạy cục bộ trên chính máy tính của bạn (`http://127.0.0.1:9091`) khi có lượt tải xuống hoặc khi bạn bấm nút tải video.
