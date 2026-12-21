# Hướng dẫn Triển khai Công khai (Public Deployment Guide) — Triết Học Master

Ứng dụng **Triết Học Master** được thiết kế hoàn toàn độc lập, đóng gói thành một máy chủ hợp nhất (Express phục vụ cả `/api/*` và bản build tĩnh React `client/dist`), không phụ thuộc vào môi trường phát triển cục bộ.

---

## 1. Biến môi trường cần cấu hình

Tham khảo tệp mẫu [`.env.example`](../.env.example):

| Biến môi trường | Bắt buộc | Mặc định | Mô tả |
|---|---|---|---|
| `PORT` | Không | `4000` | Cổng lắng nghe HTTP của ứng dụng |
| `NODE_ENV` | Có | `production` | Chế độ vận hành (`production` khi triển khai công khai) |
| `JWT_SECRET` | **Bắt buộc** | — | Chuỗi bí mật ngẫu nhiên dài tối thiểu 64 ký tự dùng để ký phiên đăng nhập JWT |
| `JWT_EXPIRES_IN` | Không | `7d` | Thời hạn phiên đăng nhập |
| `DATABASE_PATH` | Không | `./data/philosophy_master.db` | Đường dẫn lưu file SQLite (nên trỏ tới ổ đĩa bền vững / Persistent Disk) |
| `CLIENT_ORIGIN` | Không | — | Domain công khai (ví dụ `https://triethocmaster.vn`) khi frontend tách riêng |
| `ADMIN_EMAIL` | Không | `admin@triethocmaster.vn` | Email tài khoản quản trị mặc định khởi tạo lần đầu |
| `ADMIN_PASSWORD` | Khuyến nghị | `Admin@123456` | Mật khẩu tài khoản quản trị khởi tạo lần đầu (nên đổi mạnh khi deploy) |
| `GEMINI_API_KEY` | **Tùy chọn** | *(trống)* | Khóa Google Gemini API để bật AI phân tích chuyên sâu. **Nếu bỏ trống, toàn bộ website vẫn hoạt động bình thường với Trợ lý Tra cứu Nội bộ.** |
| `GEMINI_MODEL` | Không | `gemini-2.5-flash` | Tên mô hình Gemini sử dụng khi có `GEMINI_API_KEY` |

### Nguyên tắc bảo mật API Key & Bí mật
1. **Không bao giờ commit** file `.env` hoặc `server/.env` lên Git (đã được chặn sẵn trong `.gitignore`).
2. `GEMINI_API_KEY` chỉ được đọc ở phía **Backend (`server/src/services/aiTutor.ts`)**, tuyệt đối không lộ ra trình duyệt người dùng.
3. Tạo `JWT_SECRET` mạnh bằng lệnh:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

---

## 2. Cách 1: Triển khai bằng Docker & Docker Compose (Khuyên dùng)

Yêu cầu: Máy chủ đã cài Docker và Docker Compose.

```bash
# 1. Tạo file .env ở thư mục gốc
cp .env.example .env
# Chỉnh sửa JWT_SECRET, ADMIN_PASSWORD và GEMINI_API_KEY (tùy chọn) trong .env

# 2. Build và khởi chạy container kèm Persistent Volume cho SQLite
docker compose up -d --build

# 3. Kiểm tra trạng thái hoạt động
docker compose ps
curl http://localhost:4000/api/health
```

Dữ liệu người dùng, lịch sử học tập và ngân hàng câu hỏi được lưu bền vững trong Docker Volume `philosophy_master_data` (`/app/data/philosophy_master.db`), không bị mất khi cập nhật hoặc khởi động lại container.

---

## 3. Cách 2: Triển khai miễn phí / nhanh trên Render.com

Thư mục dự án đã bao gồm sẵn tệp cấu hình tự động [`render.yaml`](../render.yaml):

1. Đẩy mã nguồn dự án lên kho GitHub (bao gồm thư mục `server/data/*.json` và `server/data/philosophy_master.db` nếu muốn giữ nguyên 1.308 câu hỏi đã nhập sẵn).
2. Đăng nhập [Render.com](https://render.com) → chọn **New +** → **Blueprint**.
3. Kết nối kho GitHub chứa dự án `philosophy-master`.
4. Render sẽ tự động nhận diện `render.yaml`, dựng Docker image, gắn ổ đĩa lưu trữ bền vững `/app/data`, và tạo sẵn `JWT_SECRET` ngẫu nhiên.
5. Nhập `ADMIN_PASSWORD` và (tùy chọn) `GEMINI_API_KEY` trong mục Environment Variables rồi bấm **Apply**.

---

## 4. Cách 3: Triển khai trên Railway hoặc Fly.io

- **Railway**: Tạo New Project → Deploy from GitHub Repo → Railway tự động nhận diện `Dockerfile`. Gắn thêm 1 **Volume** mount tại `/app/data`, đặt `DATABASE_PATH=/app/data/philosophy_master.db` và `JWT_SECRET`.
- **Fly.io**: Chạy `fly launch`, tạo volume `fly volumes create triet_data --size 1`, mount vào `/app/data`, sau đó đặt bí mật bằng `fly secrets set JWT_SECRET=... GEMINI_API_KEY=...`.

---

## 5. Cách 4: Triển khai trên VPS Ubuntu + PM2 + Nginx + HTTPS

```bash
# 1. Cài Node.js 24 LTS
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs nginx

# 2. Cài đặt và build ứng dụng
npm run install:all
cp .env.example server/.env
# Chỉnh sửa server/.env với JWT_SECRET mạnh
npm --prefix server run migrate
npm --prefix server run seed
npm run build

# 3. Chạy bền vững với PM2
sudo npm install -g pm2
pm2 start server/dist/index.js --name triet-hoc-master --cwd $(pwd)/server
pm2 save && pm2 startup
```

Cấu hình Nginx Reverse Proxy (`/etc/nginx/sites-available/triethocmaster`):
```nginx
server {
    listen 80;
    server_name triethocmaster.yourdomain.vn;

    client_max_body_size 30M;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Kích hoạt HTTPS miễn phí bằng Let's Encrypt:
```bash
sudo ln -s /etc/nginx/sites-available/triethocmaster /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d triethocmaster.yourdomain.vn
```

---

## 6. Sao lưu Cơ sở dữ liệu & Migration

- **Chạy migration an toàn**: `npm --prefix server run migrate` (chỉ chạy các file `.sql` chưa có trong bảng `schema_migrations`, hỗ trợ nâng cấp phiên bản không mất dữ liệu).
- **Sao lưu định kỳ**: Sao chép tệp `philosophy_master.db` hàng ngày (khuyến nghị dùng `sqlite3 philosophy_master.db ".backup backup_$(date +%F).db"`).
