# IDM Lite - Trình quản lý tải xuống siêu tốc (Multi-threaded Download Manager)

**IDM Lite** (Internet Download Manager Lite) là một ứng dụng quản lý tải xuống hiệu năng cao dành cho Windows, được phát triển nhằm tối ưu hóa tốc độ tải file thông qua công nghệ tải đa luồng phân đoạn tự động (lên đến 32 luồng đồng thời). 

Ứng dụng đi kèm mô-đun tích hợp trình duyệt (Chrome Extension) giúp tự động bắt các liên kết tải xuống từ trình duyệt Chrome, Cốc Cốc, Edge... và chuyển thẳng về IDM Lite để tải với tốc độ tối đa.

*Developed by **HuyTran1002***

---

## ✨ Tính năng nổi bật

* ⚡ **Tải xuống đa luồng động chuẩn IDM (Dynamic Work-Stealing):** Tự động chia nhỏ động lên đến 32 luồng và cắt tiếp đoạn chậm cho luồng rảnh, ghi trực tiếp vào file đích không cần chờ ghép file (0s merge).
* 🌐 **Tự động bắt link (Browser Intercept):** Tích hợp sâu vào trình duyệt Chrome để chặn và bắt các tệp tải xuống tự động.
* 📦 **Hỗ trợ đầy đủ định dạng:** Cho phép tùy chỉnh danh sách đuôi file được phép bắt link (zip, rar, exe, mp4, pdf, iso...).
* 🛑 **Tạm dừng và tiếp tục:** Hỗ trợ tạm dừng và tiếp tục tải xuống bất kỳ lúc nào mà không sợ hỏng tệp tin.
* 📥 **Tự động lưu phân loại:** Tự động phân nhóm tệp tin vào các thư mục tương ứng (Video, Music, Documents, Programs...).
* 🖥️ **Khởi chạy cùng hệ thống:** Chạy ẩn dưới khay hệ thống (System Tray), sẵn sàng bắt link bất cứ khi nào bạn mở máy.

---

## 💾 Hướng dẫn cài đặt ứng dụng IDM Lite

1. Tải về file cài đặt mới nhất: **`IDMLite Setup 1.2.0.exe`** (ở phần Releases).
2. Nhấp đúp vào file cài đặt.
3. Chọn ngôn ngữ hiển thị (Tiếng Việt/Tiếng Anh).
4. Chọn thư mục cài đặt mong muốn (mặc định sẽ cài đặt vào thư mục cá nhân của người dùng để tránh đòi hỏi quyền Admin gây chậm máy).
5. Nhấn **Cài đặt** -> Ứng dụng sẽ được khởi chạy ngay lập tức và thu nhỏ dưới khay hệ thống (System Tray).

---

## 🔌 Hướng dẫn cài đặt Chrome Extension (Tích hợp trình duyệt)

Để IDM Lite tự động bắt link và bắt video khi bạn duyệt web trên Chrome, Cốc Cốc, Edge hoặc Brave:

### Cách 1: Cài đặt tự động / 1-click từ Chrome Web Store (Khuyên dùng)
1. Khi bạn cài đặt **IDM Lite** bằng bộ cài Windows (`IDMLite Setup 1.2.0.exe`), bộ cài sẽ tự động đăng ký tiện ích với trình duyệt. Khi mở trình duyệt lên, chỉ cần bấm **Bật tiện ích (Enable extension)** khi được hỏi.
2. Hoặc cài trực tiếp bằng 1 cú nhấp chuột tại Chrome Web Store:
   👉 **https://chromewebstore.google.com/detail/hgpcjlbbcjkjanibokjllpdnajnlkedo**

### Cách 2: Cài đặt thủ công / Offline (Load unpacked)
Nếu dùng trình duyệt không hỗ trợ Store hoặc cài offline:
1. Mở **IDM Lite → Cài đặt → Chrome Extension**, mở mục **Cài đặt thủ công / Offline (Load Unpacked)** và bấm **Tải Thư Mục Extension Về Máy**.
2. Truy cập `chrome://extensions/`, bật **Developer mode**, chọn **Load unpacked** và trỏ tới thư mục `idmlite-extension` vừa xuất.

Bây giờ bạn có thể truy cập bất kỳ trang web nào, bấm vào link tải xuống hoặc phát video, IDM Lite sẽ tự động bắt link và mở cửa sổ tải siêu tốc!

---

## 🛠️ Công nghệ sử dụng
* **Core:** Electron, Node.js (Main Process)
* **Frontend:** React, Vite, Lucide Icons, Custom Premium CSS
* **Extension:** Manifest V3 Chrome Extension API
* **Installer:** NSIS (Nullsoft Scriptable Install System) với cấu hình tối ưu hóa tốc độ tải và tùy chọn ngôn ngữ.
