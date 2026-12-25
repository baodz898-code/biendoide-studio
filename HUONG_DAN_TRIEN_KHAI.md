# Hướng dẫn đưa BiếnĐổiĐề Studio lên mạng công khai (ai cũng dùng được)

Bộ mã nguồn này giúp bạn chạy **BiếnĐổiĐề Studio** công khai trên Internet với:
- **Không cần học sinh/giáo viên tự nhập API Key** (bạn chỉ gắn key 1 lần trên máy chủ Vercel).
- **Quét ảnh đề thi bằng AI & tự cắt hình minh họa riêng** qua `/api/scan`.
- **Ngân hàng câu hỏi chung cho mọi máy tính & điện thoại** qua Supabase (`/api/questions`).

---

## Bước 1 — Tạo kho dữ liệu miễn phí trên Supabase (3 phút)
1. Vào **https://supabase.com** → đăng nhập bằng GitHub/Google → bấm **New project**.
2. Chọn tên dự án (vd: `biendoide-studio`), đặt mật khẩu database, chọn vùng gần Việt Nam (**Singapore**) → bấm **Create new project**.
3. Sau khi dự án sẵn sàng, mở **SQL Editor** ở menu trái → **New query** → dán toàn bộ nội dung file `supabase_schema.sql` → bấm **Run**.
4. Vào **Project Settings → API** và copy lại 2 giá trị:
   - **Project URL** (dạng `https://xxxx.supabase.co`) → dùng làm `SUPABASE_URL`.
   - **service_role secret key** → dùng làm `SUPABASE_SERVICE_ROLE_KEY`. *(Giữ bí mật, chỉ dán vào Vercel, không gửi cho ai!)*

## Bước 2 — Đưa mã nguồn lên GitHub (2 phút)
1. Vào **https://github.com** → bấm **New repository** (đặt tên `biendoide-studio`, có thể chọn Public hoặc Private).
2. Tải toàn bộ các file/thư mục trong gói zip này lên repository (`public/`, `api/`, `vercel.json`, `package.json`, `supabase_schema.sql`, `HUONG_DAN_TRIEN_KHAI.md`).

## Bước 3 — Triển khai công khai lên Vercel (3 phút)
1. Vào **https://vercel.com** → đăng nhập bằng GitHub → bấm **Add New → Project**.
2. Chọn repository `biendoide-studio` → bấm **Import**.
3. Mở mục **Environment Variables**, thêm 4 biến:
   - `GEMINI_API_KEY`: mã khóa từ Google AI Studio (`aistudio.google.com/apikey`).
   - `SUPABASE_URL`: Project URL lấy ở Bước 1.
   - `SUPABASE_SERVICE_ROLE_KEY`: service_role key lấy ở Bước 1.
   - `ADMIN_TOKEN`: tự đặt 1 mật khẩu để chỉ bạn mới xóa được câu hỏi công khai.
4. Bấm **Deploy** → chờ khoảng 30 giây là Vercel cấp cho bạn một đường link công khai dạng **`https://biendoide-studio.vercel.app`**.

## Xong!
Từ lúc này, bất kỳ ai mở link Vercel của bạn trên điện thoại hay máy tính đều:
- Xem chung một ngân hàng câu hỏi Toán · Hóa · Sinh (kèm đầy đủ hình vẽ, bảng số liệu, phả hệ).
- Thả ảnh đề thi vào bấm **Quét & Giải tự động** (không cần tự nhập key).
- Biến đổi đề sang Đúng/Sai 4 ý, Trả lời ngắn, Tự luận, tạo đề thi in PDF và luyện tập trực tiếp.
