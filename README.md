# Triết Học Master — Nền tảng Ôn thi Triết học Mác - Lênin Tích hợp AI

**Triết Học Master** là ứng dụng web độc lập, mã nguồn mở, hoàn chỉnh từ cơ sở dữ liệu đến giao diện người dùng bằng **tiếng Việt**, được xây dựng chuyên biệt để học tập, luyện trắc nghiệm và thi thử môn **Triết học Mác - Lênin** dựa trực tiếp trên **Ngân hàng câu hỏi chính thức do bạn cung cấp**.

---

## 1. Dữ liệu Ngân hàng Câu hỏi đã được nhập sẵn

Hệ thống đã xử lý, chuyển mã chuẩn Unicode UTF-8 (từ cả font VNI-Windows, TCVN3 và tài liệu PDF scan), giữ nguyên vẹn nội dung gốc, nguồn trích dẫn và tuyệt đối **không tự ý đoán đáp án bị thiếu**:

| Tài liệu gốc | Nguồn trích xuất | Tổng câu | Đã xác minh đáp án | Hàng đợi cần xác minh | Phân loại |
|---|---|---:|---:|---:|---|
| `Trắc_nghiệm_thêm.pdf` | 18 trang (VNI-Windows, đáp án in đậm nghiêng) | 141 | **141** | 0 | Chính thức (`official`) |
| `Phần_1.pdf` | 50 trang scan (Câu 1 – Câu 174, đáp án gạch chân) | 174 | **174** | 0 | Chính thức (`official`) |
| `Phần_2.pdf` | 50 trang scan (Câu 175 – Câu 302, bỏ 1 câu trùng Q291=Q210) | 127 | **126** | 1 (Câu 287 không gạch chân) | Chính thức (`official`) |
| `Luyện_tập_(Ko_đáp_án).pdf` | 133 trang (TCVN3, phần lớn chưa có đáp án) | 866 | **3** | **863** | Chính thức (`official`) |
| **Tổng Ngân hàng Chính thức** | **4 tệp PDF gốc của người dùng** | **1.308** | **444** | **864** | `origin_type = 'official'` |
| Bộ câu hỏi mẫu kiểm thử | Tách biệt hoàn toàn để kiểm thử hệ thống | 6 | 6 | 0 | `origin_type = 'sample'` |

- **74 Thẻ ghi nhớ (Flashcards)**: 14 khái niệm triết học cốt lõi + 60 thẻ tự động biên soạn từ các câu hỏi chính thức đã xác minh.
- **3 Chương & 16 Chủ đề**: Tự động phân loại toàn bộ 1.308 câu hỏi vào 3 chương trọng tâm của giáo trình Triết học Mác - Lênin.

---

## 2. Tính năng chính (10 phân hệ đầy đủ)

1. **Tổng quan (Dashboard)**: Tiến độ học tập, chuỗi ngày học (streak), điểm XP, huy hiệu, mục tiêu hàng ngày, tóm tắt ngân hàng câu hỏi và gợi ý ôn tập cá nhân hóa.
2. **Học theo Chương**: 3 Chương và 16 Chủ đề kèm số câu đã xác minh, độ chính xác từng chủ đề và nút luyện nhanh theo từng chuyên đề.
3. **Luyện tập Câu hỏi & Thử thách Ngẫu nhiên**:
   - *Luyện tập từng câu*: Chấm điểm tức thì, hiển thị đáp án đúng, lời giải chi tiết, lưu câu hỏi khó, lưu lịch sử luyện tập.
   - *Thử thách Ngẫu nhiên (Random Challenge)*: Đếm ngược từng câu, thưởng điểm XP theo chuỗi combo, mở khóa huy hiệu thành tích.
4. **Thi thử Mô phỏng**: Tạo đề ngẫu nhiên (5/10/20/30/40/60 câu), đồng hồ đếm ngược, xáo trộn thứ tự câu hỏi và phương án (tự động giữ nguyên vị trí các phương án tổng hợp như *"Cả A, B và C"*), đánh dấu câu cần xem lại, chấm điểm thang 10 và phần trăm kèm giải thích chi tiết sau khi nộp bài.
5. **Ôn lại Câu sai**: Tự động thu thập các câu làm sai (từ cả Luyện tập lẫn Thi thử), sắp xếp ưu tiên theo số lần sai, và **tự động loại khỏi danh sách điểm yếu khi trả lời đúng 2 lần liên tiếp**.
6. **Thẻ ghi nhớ (Flashcards)**: Lật thẻ 2 mặt, áp dụng thuật toán lặp lại ngắt quãng **SM-2** (Quên / Khó / Tốt / Dễ), hỗ trợ tạo thẻ ghi nhớ mới.
7. **Trợ lý AI Triết học**: Giải thích khái niệm dễ hiểu bằng tiếng Việt, phân tích câu hỏi, so sánh cặp phạm trù, tóm tắt chương, mẹo ghi nhớ, tạo câu hỏi bổ sung. **Luôn đối chiếu ngân hàng gốc, tách biệt rõ ràng câu hỏi AI tạo ra khỏi câu hỏi chính thức**, và hoạt động ổn định qua **Trợ lý Tra cứu Nội bộ** kể cả khi chưa cấu hình `GEMINI_API_KEY`.
8. **Phân tích Học tập (Analytics)**: Biểu đồ Recharts tương tác 14 ngày gần nhất, tỷ lệ Đúng/Sai, điểm mạnh/điểm yếu theo từng chủ đề, tiến độ theo chương và khuyến nghị ôn tập tiếp theo.
9. **Quản lý Ngân hàng Câu hỏi (Dành cho Quản trị viên)**: Nhập file đa định dạng (**PDF, DOCX, XLSX, CSV, TXT, JSON**) có xem trước (Preview), tự phát hiện trùng lặp, kiểm tra hợp lệ đáp án, hàng đợi xác minh đáp án thủ công, thêm/sửa/xóa câu hỏi và phân loại chủ đề.
10. **Cài đặt & Tài khoản**: Đăng ký, đăng nhập, đăng xuất, phân quyền Sinh viên / Quản trị viên, đổi mật khẩu, mục tiêu học hàng ngày, chế độ **Giao diện Sáng / Tối** và quản lý danh sách người dùng.

---

## 3. Tài khoản mặc định (Khởi tạo sẵn)

| Vai trò | Email | Mật khẩu | Quyền hạn |
|---|---|---|---|
| **Quản trị viên (Admin)** | `admin@triethocmaster.vn` | `Admin@123456` | Toàn quyền học tập + Quản lý ngân hàng câu hỏi, nhập file, xác minh đáp án, quản lý người dùng |
| **Sinh viên (Student)** | `sinhvien@triethocmaster.vn` | `SinhVien@123` | Sử dụng toàn bộ tính năng học tập, thi thử, thẻ ghi nhớ, trợ lý AI và thống kê cá nhân |

> **Lưu ý bảo mật**: Đổi mật khẩu tài khoản Quản trị viên và đặt chuỗi `JWT_SECRET` ngẫu nhiên trước khi triển khai công khai.

---

## 4. Kiến trúc & Công nghệ

- **Backend**: Node.js 24, Express 4, TypeScript, JWT (`bcryptjs` + HTTP-only Cookie & Bearer Token), Zod validation, Multer, `pdfjs-dist`, `mammoth` (DOCX), `xlsx` (Excel), `csv-parse`, `@google/genai`.
- **Database**: SQLite tích hợp sẵn của Node.js 24 (`node:sqlite` `DatabaseSync`, chế độ WAL, bật Foreign Keys) với 15 bảng chuẩn hóa và hệ thống migration tuần tự (`server/src/db/migrations/001_initial_schema.sql`).
- **Frontend**: React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router 7, Recharts, Lucide React.
- **Kiểm thử**: Vitest + Supertest (`server/src/app.test.ts`).

---

## 5. Hướng dẫn Cài đặt & Chạy trên máy cục bộ

### Yêu cầu
- **Node.js >= 24.0.0** (hỗ trợ sẵn `node:sqlite`, không cần cài C++ Build Tools).

### Cài đặt và khởi chạy nhanh
```bash
# 1. Cài đặt toàn bộ gói phụ thuộc
npm run install:all

# 2. Tạo file biến môi trường từ mẫu
cp .env.example server/.env

# 3. Chạy migration & nạp dữ liệu ngân hàng câu hỏi (nếu chưa có DB)
npm --prefix server run migrate
npm --prefix server run seed

# 4. Build giao diện React & máy chủ TypeScript
npm run build

# 5. Khởi chạy ứng dụng hoàn chỉnh (phục vụ cả API + Web tại cổng 4000)
npm start
```

Mở trình duyệt tại: **http://localhost:4000**

### Chạy kiểm thử tự động
```bash
npm test
```

---

## 6. Triển khai công khai (Public Deployment)

Xem hướng dẫn chi tiết từng bước triển khai bằng **Docker / Docker Compose**, **Render (`render.yaml`)**, **Railway**, và **VPS Ubuntu + Nginx + SSL** tại:
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)
- [docs/TESTING_REPORT.md](./docs/TESTING_REPORT.md)
- [.env.example](./.env.example)
