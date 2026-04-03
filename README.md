# 📚 Hệ Thống Quản Lý Thư Viện (Library Management System)

Chào mừng bạn đến với dự án **Hệ Thống Quản Lý Thư Viện**! Đây là một ứng dụng full-stack hoàn hảo giúp các thư viện số hóa quy trình quản lý sách, độc giả, quá trình mượn/trả và thậm chí hỗ trợ thanh toán online tiện lợi qua VNPay.

---

## 🛠️ Công Nghệ Sử Dụng

Dự án được chia thành hai phần riêng biệt hoạt động nhịp nhàng với nhau:

### 1. Backend (Máy chủ & API)
Được xây dựng trên nền tảng **Node.js** với kiến trúc MVC gọn nhẹ:
- **Framework:** Express.js 
- **Cơ sở dữ liệu:** MySQL (Giao tiếp thông qua ORM `Sequelize`)
- **Bảo mật & Xác thực:** `jsonwebtoken` (JWT), `bcrypt` (Mã hóa mật khẩu)
- **Tải lên tệp tin:** `multer` (Xử lý upload ảnh bìa sách/avatar)
- **Gửi Email:** `nodemailer` (Hỗ trợ cấp lại mật khẩu cho độc giả)
- **Thanh toán trực tuyến:** Tích hợp cổng thanh toán **VNPay**

### 2. Frontend (Giao diện người dùng)
Giao diện được thiết kế đơn giản, dễ tùy chỉnh và thân thiện:
- Cấu trúc thuần bằng **HTML5, CSS3, JavaScript (Vanilla JS)**.
- Không sử dụng các framework nặng nề, phù hợp cho việc nắm bắt luồng dữ liệu (Fetch API) trực tiếp từ DOM.

---

## 🚀 Các Tính Năng Chính

* **Quản trị Tài Khoản & Phân Quyền:** Đăng nhập, Đăng ký, Quên mật khẩu, Quản lý Profile cá nhân.
* **Quản lý Kho Sách:** 
  * Xem danh sách sách, thêm/sửa/xóa thông tin sách.
  * Quản lý Danh mục (Categories), Tác giả (Authors), Nhà xuất bản (Publishers).
* **Quản lý Mượn & Trả Sách:** Tạo phiếu mượn, theo dõi chi tiết tình trạng trả sách và quá hạn.
* **Thanh Toán Phạt/Phí Mượn Sách:** Tích hợp thanh toán online thông qua VNPay một cách cực kì nhanh chóng và bảo mật.

---

## ⚙️ Yêu Cầu Hệ Thống

Để chạy được dự án này trên máy local của bạn, bạn cần cài đặt:
1. **Node.js** (Phiên bản 16.x hoặc mới hơn) và npm.
2. Hệ quản trị CSDL **MySQL** (Bạn có thể sử dụng các công cụ như XAMPP, WAMP, hoặc MySQL Workbench).
3. Một trình duyệt web hiện đại (Chrome, Edge, Firefox...).

---

## 📖 Hướng Dẫn Cài Đặt Và Chạy Thử Nghiệm

### Bước 1: Khởi tạo Cơ sở dữ liệu (MySQL)
1. Bật dịch vụ MySQL của bạn (Nếu dùng XAMPP thì nhấn nút `Start` ở hàng MySQL).
2. Mở trình quản lý MySQL (ví dụ: phpMyAdmin tại `http://localhost/phpmyadmin`).
3. Tạo một Database mới với tên là **`QLTV`**. (Chú ý: phải tạo db trước khi chạy backend để Sequelize tự động đồng bộ bảng).

### Bước 2: Cài đặt và Chạy Backend
1. Mở terminal/cmd và di chuyển vào thư mục backend:
   ```bash
   cd backend
   ```
2. Cài đặt các gói thư viện cần thiết:
   ```bash
   npm install
   ```
3. *(Tùy chọn)* Cấu hình biến môi trường:
   Bạn có thể xem hoặc thay đổi thông số kết nối Database tại `backend/config/database.js` (Mặc định: User là `root`, Password là `root@123`, DB Name là `QLTV`, Port `3306`).
   ```javascript
   const sequelize = new Sequelize(
     process.env.DB_NAME || 'QLTV',
     process.env.DB_USER || 'root',
     process.env.DB_PASS || 'root@123', // Đổi mật khẩu này cho khớp với MySQL ở máy bạn nếu cần
     // ...
   );
   ```
4. Khởi chạy server:
   ```bash
   npm start
   ```
   *Lưu ý: Nếu thành công, terminal sẽ thông báo server đang chạy trên cổng được chỉ định (thường là 3000 hoặc 5000).*

### Bước 3: Khởi chạy Frontend
1. Di chuyển vào thư mục `frontend/pages`.
2. Mở file `login.html` (hoặc `dashboard.html`) bằng trình duyệt Web.
3. Để có trải nghiệm tốt nhất (tránh lỗi CORS cục bộ), nên sử dụng tiện ích **Live Server** trên VSCode để mở các file HTML này.

---

## 🐛 Khắc phục lỗi thường gặp (Troubleshooting)

**1. Lỗi kết nối CSDL khi khởi chạy backend:**
```text
Error connecting to MySQL: ConnectionRefusedError [SequelizeConnectionRefusedError]
```
👉 **Nguyên nhân:** NodeJS không thể kết nối tới MySQL ở cổng 3306.
👉 **Cách xử lý:** 
- Đảm bảo rằng dịch vụ MySQL trên máy tính của bạn **đã được bật** (Start MySQL trên XAMPP).
- Đảm bảo rằng tên đăng nhập (`root`) và mật khẩu của MySQL khớp với cấu hình trong file `backend/config/database.js`. (Mặc định của máy tính thường không có mật khẩu, hãy thử đổi `root@123` thành chuỗi rỗng `''`).

---

*Chúc các bạn phát triển dự án thành công! Mọi đóng góp xin vui lòng gửi Pull Request hoặc mở Issues trên kho lưu trữ này.*
