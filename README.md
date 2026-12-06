# Giao diện MatchMate

Kho mã nguồn giao diện cho nền tảng tìm sân và ghép người chơi cầu lông MatchMate. REST API backend được phát triển riêng tại [matchmate-backend-v2](https://github.com/KidouNguyen25/matchmate-backend-v2).

## Trạng thái

Đây là điểm khởi đầu cho ứng dụng frontend.

## Backend API

Backend cung cấp REST API cho đăng ký, đăng nhập, tìm sân, tìm kèo, xin tham gia và gợi ý ghép nhóm. Xem [tài liệu API](https://github.com/KidouNguyen25/matchmate-backend-v2/blob/main/docs/openapi.json) hoặc giao diện Swagger tại `/docs` khi backend đang chạy.

Cấu hình frontend sử dụng URL gốc của backend khi bắt đầu phát triển ứng dụng. Không commit thông tin xác thực, tệp môi trường riêng tư hoặc bí mật triển khai.
