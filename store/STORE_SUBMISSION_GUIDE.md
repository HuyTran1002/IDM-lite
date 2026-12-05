# Hướng dẫn & Nội dung nộp Extension lên Chrome Web Store & Microsoft Edge Add-ons

Tài liệu này chứa sẵn toàn bộ file đóng gói, hình ảnh và nội dung tiếng Anh chuẩn để bạn copy-paste khi đăng ký **IDM Lite Integration Module** (`v1.1.1`) lên **Chrome Web Store** và **Microsoft Edge Add-ons**.

---

## 1. Tài nguyên đã chuẩn bị sẵn

| Thành phần | Đường dẫn | Ghi chú |
| :--- | :--- | :--- |
| **File ZIP nộp Store** | `store/idmlite-extension-1.1.1.zip` | Đã nén chuẩn MV3 (chứa `manifest.json` ở thư mục gốc, bỏ quyền thừa `downloads.shelf` và `storage`) |
| **Icon Store (128×128)** | `extension/icons/icon128.png` | Dùng cho mục **Store Icon** |
| **Small Promo Tile (440×280)** | `store/promo_small_440x280.png` | Dùng cho mục **Small promo tile** trên Chrome Web Store |
| **Chính sách bảo mật** | `PRIVACY_POLICY.md` | Sau khi push lên GitHub `main`, link công khai là:<br>`https://github.com/HuyTran1002/IDM-lite/blob/main/PRIVACY_POLICY.md` |

> **Lưu ý về Ảnh chụp màn hình (Screenshots - bắt buộc tối thiểu 1 ảnh kích thước `1280×800` hoặc `640×400`)**:  
> Store yêu cầu ít nhất 1 ảnh chụp màn hình thực tế kích thước `1280×800` (hoặc `640×400`), định dạng PNG/JPEG không alpha. Bạn chỉ cần chụp 1–2 ảnh khi đang mở nút *"Tải video này"* hoặc popup của extension rồi crop/resize về `1280×800` để tải lên cùng lúc nộp.

---

## 2. Thông tin điền mục Store Listing (Trang hiển thị)

- **Name**: `IDM Lite Integration Module` *(tự đọc từ manifest)*
- **Summary / Short description** *(≤ 132 ký tự — copy nguyên văn)*:
  ```
  Forward browser downloads and sniff HLS/MP4 video streams directly to the IDM Lite desktop download manager.
  ```
  *(Hoặc giữ tiếng Việt ngắn gọn: `Chuyển tiếp lượt tải xuống & bắt link video HLS/MP4 trên trình duyệt sang ứng dụng IDM Lite.`)*

- **Category**:
  - Chrome Web Store: `Productivity` (hoặc `Tools`)
  - Edge Add-ons: `Productivity`

- **Detailed Description** *(copy nguyên văn)*:
  ```
  IDM Lite Integration Module connects your browser seamlessly with the IDM Lite desktop download manager (Windows).

  Key Features:
  • Automatic File Download Interception: Automatically captures browser downloads (archives, installers, documents, media) and forwards them to IDM Lite's 16-thread downloader.
  • Smart Video & Stream Sniffer: Detects HLS (.m3u8), DASH (.mpd), and direct MP4/WebM streams on web pages and embedded players.
  • Non-Intrusive Floating Download Button: Displays a clean floating "Download this video" bar outside the video frame when hovering over playable videos, with a quality/stream selector dropdown.
  • Authenticated Session Handoff: Forwards required cookies, referrer, and CDN headers locally to your IDM Lite desktop app (127.0.0.1:9091) so protected streams download reliably.
  • Privacy-First & 100% Local: Zero telemetry, zero analytics, and zero external servers. All communication happens strictly on your local machine.

  Note: Requires the IDM Lite desktop application running on Windows (https://github.com/HuyTran1002/IDM-lite).
  ```

- **Homepage URL / Official URL**: `https://github.com/HuyTran1002/IDM-lite`
- **Support URL**: `https://github.com/HuyTran1002/IDM-lite/issues`
- **Privacy Policy URL**: `https://github.com/HuyTran1002/IDM-lite/blob/main/PRIVACY_POLICY.md`

---

## 3. Thông tin điền mục Privacy Practices (Quan trọng nhất để duyệt nhanh)

### Single Purpose Description
```
This extension's single purpose is to integrate the browser with the user's locally installed IDM Lite desktop download manager by intercepting file downloads and detecting playable video/audio streams for 1-click transfer to localhost (127.0.0.1:9091).
```

### Permission Justifications (Giải trình từng quyền)

- **`downloads` justification**:
  ```
  Used to intercept native browser file downloads (chrome.downloads.onDeterminingFilename), cancel the duplicate native browser download, and hand off the download URL and filename to the local IDM Lite desktop application.
  ```

- **`cookies` justification**:
  ```
  Used solely when the user initiates a download to read session cookies for the target media/download URL and its page origin so the local IDM Lite desktop app can authenticate and download files behind login or CDN checks. Cookies are never stored or sent to any remote server.
  ```

- **`webRequest` justification**:
  ```
  Used to inspect media network responses (HLS .m3u8, DASH .mpd, MP4/WebM) and capture temporary CDN authorization headers required to play/download the detected video stream in the user's local IDM Lite desktop app.
  ```

- **`tabs` justification**:
  ```
  Used to track tab navigation (clearing stale detected streams when a tab changes URL), update the per-tab stream count badge, and re-inject content scripts into open HTTP/HTTPS tabs upon extension install or update.
  ```

- **`scripting` justification**:
  ```
  Used in chrome.runtime.onInstalled to inject content.js and page_hook.js into already-open HTTP/HTTPS tabs so users do not have to manually reload every tab immediately after installing or updating the extension.
  ```

- **`host_permissions` (`<all_urls>`, `http://127.0.0.1:9091/*`, `http://localhost:9091/*`) justification**:
  ```
  <all_urls> is required because users may download files or watch embedded videos on any website they visit, and the extension needs to detect media streams and show the floating download button on demand. http://127.0.0.1:9091/* and http://localhost:9091/* are used exclusively to communicate with the user's local IDM Lite desktop application.
  ```

- **Are you using remote code?**: Chọn **`No, I am not using remote code`**

### Data Usage Disclosures (Khai báo dữ liệu người dùng)
Trong mục **What user data do you plan to collect from users now or in the future?**:
- Nếu reviewer hỏi có đọc Web History / Authentication info khi tải file không, nên khai báo trung thực hoặc không lưu:
  - Chọn **NO** cho tất cả nếu bạn muốn nhấn mạnh không thu thập/gửi về máy chủ nào, **HOẶC** (an toàn nhất theo chính sách CWS đối với `cookies` + `webRequest` + `downloads`) tích **Authentication information** & **Web history** (chỉ ghi chú ở dưới rằng mọi xử lý đều diễn ra 100% cục bộ gửi tới `127.0.0.1:9091` và **không** truyền ra ngoài thiết bị) và tích cả 3 cam kết ở cuối:
    1. `[x]` I do not sell or transfer user data to third parties, outside of the approved use cases
    2. `[x]` I do not use or transfer user data for purposes that are unrelated to my item's single purpose
    3. `[x]` I do not use or transfer user data to determine creditworthiness or for lending purposes

### Testing Instructions for Reviewer (Ghi chú cho người kiểm duyệt Store)
Điền vào ô *Reviewer Notes / Testing Instructions*:
```
1. This extension is a companion module for the open-source IDM Lite Windows desktop app (https://github.com/HuyTran1002/IDM-lite), which listens locally on http://127.0.0.1:9091.
2. Even without the desktop app running, you can test the popup UI (shows local connection status and detected streams) and hover over any HTML5 <video> element on a webpage to see the floating "Tải video này" (Download this video) bar and stream dropdown menu.
3. All intercepted URLs, cookies, and headers are only forwarded locally to http://127.0.0.1:9091 when the user clicks Download or when a matching file extension download is triggered.
```

---

## 4. Quy trình nộp từng bước

### A. Trước khi nộp
1. Push commit có `PRIVACY_POLICY.md` và `extension/manifest.json` mới lên GitHub `main` để link `PRIVACY_POLICY.md` truy cập được công khai.
2. Chụp 1–2 ảnh màn hình extension (`1280×800`).

### B. Nộp lên Microsoft Edge Add-ons (Miễn phí \$0 — duyệt nhanh cho Edge)
1. Truy cập https://partner.microsoft.com/dashboard/microsoftedge/overview và đăng ký tài khoản Microsoft Partner (miễn phí).
2. Chọn **Create new extension** → tải lên `store/idmlite-extension-1.1.1.zip`.
3. Điền các mục Listing, Privacy Policy URL và Notes ở mục 2 & 3 phía trên → **Submit**.

### C. Nộp lên Chrome Web Store (Phí \$5 một lần — dùng chung cho Chrome, Cốc Cốc, Brave)
1. Truy cập https://chrome.google.com/webstore/devconsole và thanh toán phí đăng ký developer \$5 (1 lần duy nhất).
2. Chọn **+ New Item** → tải lên `store/idmlite-extension-1.1.1.zip`.
3. Điền **Store listing** (ảnh icon `extension/icons/icon128.png`, promo `store/promo_small_440x280.png`, screenshots `1280×800`).
4. Điền **Privacy practices** (Single Purpose, giải trình từng quyền, Privacy Policy URL).
5. Bấm **Submit for review** (thường duyệt trong 1–3 ngày).

### D. Bước cuối: Tự động cài vào trình duyệt khi cài IDM Lite
Sau khi Store duyệt xong, bạn sẽ nhận được **Extension ID** (dạng 32 ký tự `abcdef...`). Hãy gửi Extension ID đó lại cho mình, mình sẽ gắn vào `build/installer.nsh` để bộ cài đặt IDM Lite tự động đăng ký Registry cho Chrome, Edge, Cốc Cốc và Brave — người dùng cài app xong mở trình duyệt là tự động có extension ngay!
