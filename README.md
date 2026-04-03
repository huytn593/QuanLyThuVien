# Quản Lý Thư Viện (Library Management System)

Dự án Hệ thống Quản Lý Thư Viện - ứng dụng full-stack hỗ trợ quản lý sách, độc giả và mượn trả sách trong thư viện. 

## Cấu trúc dự án

Dự án được chia thành hai phần chính:

*   **`backend/`**: Mã nguồn phía máy chủ (Server-side).
    *   Được xây dựng bằng **Node.js** và các framework đi kèm (như Express).
    *   Cung cấp các API RESTful để xử lý nghiệp vụ, quản lý dữ liệu, kết nối và tương tác với cơ sở dữ liệu.
*   **`frontend/`**: Mã nguồn phía giao diện người dùng (Client-side).
    *   Được xây dựng thuần với **HTML, CSS và JavaScript (Vanilla JS)**.
    *   Bao gồm các trang, thư mục giao diện (`css`), kịch bản xử lý (`js`) và các thành phần tĩnh (`pages`).

## Yêu cầu hệ thống

*   Node.js và npm.
*   Trình duyệt web hiện đại.

## Cài đặt và Chạy thử nghiệm

### 1. Backend

1.  Di chuyển vào thư mục backend:
    ```bash
    cd backend
    ```
2.  Cài đặt các gói phụ thuộc:
    ```bash
    npm install
    ```
3.  Cấu hình biến môi trường nếu cần (kết nối Database, Port,...).
4.  Khởi chạy server:
    ```bash
    npm start
    ```
    (Hoặc theo script chạy trong `package.json`).

### 2. Frontend

1. Di chuyển vào thư mục `frontend/pages`.
2. Mở các file HTML trực tiếp bằng trình duyệt Web hoặc sử dụng công cụ như Live Server trên VSCode.

## Các chức năng chính

*   Quản lý thông tin sách (thêm, sửa, xóa, tìm kiếm).
*   Quản lý thẻ độc giả, thành viên.
*   Quản lý quá trình mượn - trả sách.

*(Các thông tin chi tiết về chức năng và cấu trúc API xem thêm trong mã nguồn cụ thể hoặc tài liệu bổ sung nếu có).*
