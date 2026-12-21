# Quy trình CI/CD — MatchMate Frontend

Tài liệu mô tả cấu hình đóng gói Docker (Nginx unprivileged) và quy trình CI/CD trên GitHub Actions cho `matchmate-frontend-v2`.

## Tổng quan kiến trúc pipeline

```mermaid
flowchart LR
    PR["Push / Pull Request"] --> CI1["CI: ESLint + TypeScript + Vitest Coverage + Vite Build"]
    PR --> CI2["CI: npm audit Security Scan"]
    CI1 --> CI3["CI: Docker Build + Trivy + Nginx & /api Proxy Smoke Test"]
    MAIN["Push main / Tag v*.*.* / Manual"] --> CD1["CD: Verify (npm run check)"]
    CD1 --> CD2["CD: Build & Push Image -> GHCR"]
    CD2 --> CD3["CD: GitHub Release (khi gắn tag v*.*.*)"]
    CD2 --> CD4["CD: Deploy (Webhook hoặc SSH)"]
```

## 1. Docker & Nginx Reverse Proxy

Frontend sử dụng multi-stage `Dockerfile`:
1. **Stage `builder` (`node:22-alpine`)**: chạy `npm ci` và `npm run build` (`tsc --noEmit && vite build`).
2. **Stage `runtime` (`nginxinc/nginx-unprivileged:1.27-alpine`)**: phục vụ ứng dụng SPA trên cổng `8080` bằng user non-root:
   - Hỗ trợ SPA deep-link (`try_files $uri $uri/ /index.html`) cho React Router.
   - Proxy ngược `/api/` → `http://${API_UPSTREAM}/` (mặc định `127.0.0.1:8000`, tự cắt tiền tố `/api/`) để ghép liền mạch với backend mà không cần cấu hình CORS.
   - Endpoint kiểm tra sức khỏe `GET /healthz` trả về `{"status":"ok"}`.
   - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) và cache immutable cho `/assets/`.

Chạy cục bộ bằng Docker Compose:

```bash
docker compose up --build -d
# Mở http://localhost:8080 (healthcheck tại http://localhost:8080/healthz)
```

## 2. Continuous Integration (`.github/workflows/ci.yml`)

Kích hoạt khi `push` (`main`, `feature/**`, `fix/**`, `ci/**`), `pull_request` (`main`), hoặc chạy tay (`workflow_dispatch`).

| Job | Nhiệm vụ | Kết quả đầu ra |
|---|---|---|
| `quality-and-build` | `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build` | Bảng coverage & kích thước bundle trên Summary + artifact `frontend-build-and-coverage` |
| `security-audit` | Chạy `npm audit --omit=dev --audit-level=high` (chặn nếu có lỗ hổng HIGH/CRITICAL ở runtime) và `npm audit` toàn bộ | Bảng tổng hợp trên Summary + artifact `frontend-npm-audit-reports` |
| `docker-smoke-and-scan` | Build Docker image với Buildx cache, quét Trivy (`CRITICAL`, `HIGH`), khởi chạy container kèm mock API để kiểm chứng `/healthz`, security headers, SPA fallback `/venues`, và reverse proxy `/api/health` | Báo cáo Trivy (`frontend-trivy-report`) + kiểm chứng runtime |

## 3. Continuous Delivery & Deployment (`.github/workflows/cd.yml`)

Kích hoạt khi `push` lên `main`, gắn tag `v*.*.*`, hoặc chạy thủ công qua `workflow_dispatch`:

- **Publish GHCR**: đẩy image lên `ghcr.io/<owner>/matchmate-frontend-v2` với các tag `main`, `latest`, `sha-<commit>` và semver (`v1.0.0`, `1.0`), kèm SBOM & provenance.
- **Biến build tùy chọn**: Repository Variable `VITE_API_BASE_URL` (để trống mặc định sẽ dùng `/api` qua Nginx reverse proxy).
- **GitHub Release**: tự động tạo khi đẩy tag `v*.*.*` (`git tag -a v1.0.0 -m "Release v1.0.0" && git push origin v1.0.0`).
- **Deploy tự động (tùy chọn)**: hỗ trợ cả **Webhook** (`DEPLOY_WEBHOOK_URL`, `DEPLOY_WEBHOOK_TOKEN`) và **SSH + Docker Compose** (`DEPLOY_SSH_HOST`, `DEPLOY_SSH_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_SSH_PORT`, `DEPLOY_SSH_KNOWN_HOSTS`, biến `DEPLOY_APP_DIR`) kèm kiểm tra `DEPLOY_HEALTHCHECK_URL`. Khi chưa cấu hình secret, workflow hoàn tất phần Continuous Delivery lên GHCR mà không báo lỗi.

## 4. Tự động cập nhật phụ thuộc (`.github/dependabot.yml`)

Dependabot tự động kiểm tra và tạo PR cập nhật hàng tuần cho `npm`, `Dockerfile`, và `github-actions`.

## 5. Kiểm tra cục bộ trước khi đẩy code

```bash
npm run check          # lint + typecheck + vitest + vite build
npm run test:coverage  # kiểm thử kèm báo cáo coverage
npm audit --omit=dev   # kiểm tra lỗ hổng phụ thuộc runtime
```
