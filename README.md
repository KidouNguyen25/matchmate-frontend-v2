# Giao diện MatchMate

Kho mã nguồn giao diện cho nền tảng tìm sân và ghép người chơi cầu lông MatchMate (React 19, Vite 6, TypeScript, Tailwind CSS 4, Leaflet). REST API backend được phát triển riêng tại [matchmate-backend-v2](https://github.com/KidouNguyen25/matchmate-backend-v2).

## Cài đặt & Chạy phát triển

Yêu cầu Node.js 22+:

```bash
npm ci
cp .env.example .env
npm run dev
```

Mặc định dev server chạy tại `http://localhost:5173` và proxy `/api/*` tới `http://127.0.0.1:8000`.

## Kiểm tra chất lượng & Đóng gói

```bash
npm run lint           # ESLint
npm run typecheck      # TypeScript strict check
npm run test           # Vitest unit & smoke tests
npm run test:coverage  # Kiểm thử kèm độ phủ
npm run build          # Build production vào dist/
npm run check          # Chạy toàn bộ cổng kiểm tra trước khi commit
```

## Chạy bằng Docker

```bash
docker compose up --build -d
```

Ứng dụng chạy bằng Nginx non-root tại `http://localhost:8080`, hỗ trợ SPA routing, healthcheck tại `/healthz`, và reverse proxy `/api/` tới `API_UPSTREAM` (mặc định `127.0.0.1:8000`).

## Backend API

Backend cung cấp REST API cho đăng ký, đăng nhập, tìm sân, tìm kèo, xin tham gia và gợi ý ghép nhóm. Xem [tài liệu API](https://github.com/KidouNguyen25/matchmate-backend-v2/blob/main/docs/openapi.json) hoặc giao diện Swagger tại `/docs` khi backend đang chạy.

Không commit thông tin xác thực, tệp môi trường riêng tư hoặc bí mật triển khai.

## CI/CD

Repository sử dụng GitHub Actions cho kiểm thử tự động (`ESLint`, `tsc`, `Vitest + coverage`, `Vite build`, `npm audit`, Trivy, Docker Nginx smoke test) và phát hành container lên GHCR kèm GitHub Release / Deploy tùy chọn. Chi tiết ở [docs/ci-cd.md](docs/ci-cd.md).
