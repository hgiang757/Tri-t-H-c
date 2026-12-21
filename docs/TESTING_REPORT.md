# Báo cáo Kiểm thử & Đảm bảo Chất lượng — Triết Học Master

**Ngày kiểm thử**: 21/12/2026  
**Môi trường**: Windows 11, Node.js `v24.22.3` (SQLite tích hợp `node:sqlite`), Express 4, React 19 + Vite 6  
**Địa chỉ vận hành trực tiếp**: `http://localhost:4000`

---

## 1. Kết quả Kiểm thử Tự động (Vitest + Supertest)

Lệnh chạy: `npm --prefix server run test` (file [`server/src/app.test.ts`](../server/src/app.test.ts))

**Tổng kết: 9/9 bài kiểm thử ĐẠT (100% PASS — 998ms)**

| # | Hạng mục kiểm thử | Nội dung đã xác minh | Trạng thái |
|---|---|---|---|
| 1 | `GET /api/health` | Máy chủ phản hồi trạng thái `ok`, đúng tên ứng dụng | **ĐẠT** |
| 2 | Xác thực & Phân quyền (Auth + RBAC) | Đăng ký Sinh viên mới, từ chối trùng email (`409`), đăng nhập Admin & Sinh viên, cập nhật hồ sơ/chủ đề tối/mục tiêu, đổi mật khẩu, chặn Sinh viên truy cập API Quản trị (`403`) | **ĐẠT** |
| 3 | Nhập ngân hàng câu hỏi đa định dạng | Nhập thành công **JSON, CSV, TXT, XLSX**, bảo toàn dấu tiếng Việt, tự động phát hiện 100% câu trùng lặp, tách biệt `official` vs `sample`, **không đoán đáp án bị thiếu** (`correct_answer = null`, `needs_verification = true`), chặn đáp án sai cú pháp (`400`) | **ĐẠT** |
| 4 | Luyện tập & Ôn câu sai tự động | Chặn chấm tự động câu chưa xác minh (`400`), ghi nhận câu sai vào danh sách điểm yếu (`wrong_count = 1`), đúng 1 lần giữ lại (`consecutive_correct = 1`), **đúng 2 lần liên tiếp tự động loại khỏi danh sách câu sai** (`graduated_from_weak = true`), lưu câu hỏi yêu thích | **ĐẠT** |
| 5 | Thi thử Mô phỏng | Tạo đề ngẫu nhiên, đồng hồ đếm ngược, xáo trộn phương án, đánh dấu câu xem lại (`flagged`), nộp bài tự động chấm điểm & phần trăm, lưu lịch sử thi và trả về lời giải chi tiết | **ĐẠT** |
| 6 | Thẻ ghi nhớ (Flashcards SM-2) | Tạo thẻ ghi nhớ mới, thuật toán lặp lại ngắt quãng SM-2 cập nhật chính xác số lần ôn và chu kỳ ôn tiếp theo (`1 ngày → 3 ngày`) | **ĐẠT** |
| 7 | Trợ lý AI Triết học (Fallback) | Hoạt động trơn tru khi không có `GEMINI_API_KEY` (`local_knowledge`), trích dẫn nguồn chính thức từ DB, gắn nhãn `is_ai_generated_questions = true` và cảnh báo không thay thế đáp án chính thức khi tạo câu hỏi bổ sung | **ĐẠT** |
| 8 | Phân tích Học tập (Analytics) | Tổng hợp chính xác thống kê ngân hàng câu hỏi, số lượt luyện tập, điểm thi thử, chuỗi 14 ngày hoạt động, tiến độ 3 chương và khuyến nghị cá nhân hóa | **ĐẠT** |
| 9 | Lưu trữ bền vững & Toàn vẹn DB thật | Kiểm chứng SQLite ghi xuống đĩa giữ nguyên dữ liệu sau khi đóng/mở lại kết nối; kiểm chứng DB sản phẩm chứa **1.308 câu chính thức (444 đã xác minh, 864 chờ xác minh), 6 câu mẫu tách biệt, và 0 câu chờ xác minh bị tự ý điền đáp án** | **ĐẠT** |

---

## 2. Kết quả Biên dịch Production (TypeScript + Vite)

- **Backend (`tsc`)**: Thành công — **0 lỗi biên dịch**.
- **Frontend (`tsc -b && vite build`)**: Thành công — biên dịch 2.031 modules thành gói sản phẩm (`client/dist`), **0 lỗi TypeScript / CSS**.

---

## 3. Kết quả Kiểm thử Giao diện Thực tế trên Trình duyệt (End-to-End Browser QA)

Đã kiểm tra trực tiếp ứng dụng đang chạy tại `http://localhost:4000` qua toàn bộ 10 mục điều hướng và luồng xác thực với **0 lỗi Console / Runtime**:

| # | Trang / Chức năng | Kết quả kiểm thử thực tế | Trạng thái |
|---|---|---|---|
| 1 | Đăng nhập / Đăng ký (`/auth`) | Giao diện tiếng Việt rõ ràng, đăng nhập thành công tài khoản Quản trị viên | **ĐẠT** |
| 2 | Tổng quan (`/`) | Đủ 10 mục menu tiếng Việt; hiển thị chính xác `1.308` câu chính thức (`444` đã xác minh, `864` chờ xác minh), cập nhật live XP, độ chính xác, thời gian học và huy hiệu | **ĐẠT** |
| 3 | Học theo Chương (`/chapters`) | Hiển thị đầy đủ 3 Chương (`CH1: 82/506`, `CH2: 229/488`, `CH3: 133/314`) và 16 Chủ đề | **ĐẠT** |
| 4 | Luyện tập & Thử thách nhanh (`/practice`) | Hiển thị câu hỏi gốc tiếng Việt chuẩn dấu, chấm điểm tức thì kèm giải thích, chuyển đổi mượt sang chế độ Thử thách nhanh | **ĐẠT** |
| 5 | Thi thử Mô phỏng (`/exam`) | Bộ đếm ngược chạy mượt từng giây (`05:00 → 04:59 → 04:58`), chọn đáp án, đánh dấu xem lại, nộp bài hiển thị điểm và giải thích | **ĐẠT** |
| 6 | Ôn lại Câu sai (`/review-mistakes`) | Tự động hiển thị câu làm sai kèm số lần sai và tiến độ `0/2` đúng liên tiếp | **ĐẠT** |
| 7 | Thẻ ghi nhớ (`/flashcards`) | Tải đủ 74 thẻ, lật thẻ 2 mặt mượt mà, đánh giá SM-2 chuyển sang thẻ tiếp theo | **ĐẠT** |
| 8 | Trợ lý AI Triết học (`/ai-tutor`) | Hiển thị trạng thái Trợ lý Tra cứu Nội bộ, phản hồi câu hỏi *"Giải thích vật chất và ý thức"* kèm 6 nguồn trích dẫn câu hỏi chính thức | **ĐẠT** |
| 9 | Phân tích Học tập (`/analytics`) | Biểu đồ Recharts 14 ngày gần nhất, biểu đồ tròn Đúng/Sai và danh sách chủ đề mạnh/yếu hiển thị sắc nét | **ĐẠT** |
| 10 | Ngân hàng Câu hỏi (`/question-bank`) | Tách biệt rõ 1.308 câu chính thức và 6 câu mẫu; tab `Hàng đợi cần xác minh (864)` hiển thị rõ trạng thái chưa có đáp án mà không tô sáng đáp án giả | **ĐẠT** |
| 11 | Cài đặt, Giao diện Tối & Mobile (`390×844`) | Chuyển đổi Sáng/Tối mượt mà; trên màn hình điện thoại `390×844` không tràn ngang (0px overflow), thanh menu trượt (drawer) mở đầy đủ 10 mục | **ĐẠT** |

---

## 4. Các lỗi nhỏ phát hiện trong quá trình QA & Đã khắc phục triệt để

1. **Đường dẫn file Migration khi chạy bản build `server/dist/index.js`**: Bổ sung cơ chế fallback tự tìm `src/db/migrations` trong `server/src/db/db.ts` và copy sẵn thư mục `migrations` trong `Dockerfile`.
2. **Chữ cái đáp án trong lời giải sau khi xáo trộn đề thi thử**: Cập nhật hàm `buildExamExplanation` trong `server/src/routes/exams.ts` để hiển thị chính xác chữ cái đáp án theo thứ tự đã xáo trộn trên đề thi (kèm ghi chú đáp án gốc), tránh gây nhầm lẫn cho sinh viên.
3. **Hiển thị định dạng Markdown trong Trợ lý AI**: Bổ sung bộ render Markdown an toàn (`FormattedMarkdown`) trong `client/src/pages/AiTutorPage.tsx` giúp các tiêu đề, chữ in đậm, trích dẫn và danh sách hiển thị đẹp mắt thay vì ký tự thô `**`/`###`.
4. **Tùy chọn đề thi nhanh 5 câu**: Bổ sung mốc `5` câu vào cấu hình đề thi thử (`5 / 10 / 20 / 30 / 40 / 60` câu) trong `client/src/pages/ExamPage.tsx`.
