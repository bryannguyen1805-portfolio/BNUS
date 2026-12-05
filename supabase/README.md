# BNUS Supabase Setup (Free Tier — \$0/tháng)

1. Tạo 1 dự án miễn phí trên [supabase.com](https://supabase.com) (chọn region Singapore cho tốc độ nhanh tại Việt Nam).
2. Vào **SQL Editor** → dán toàn bộ nội dung file [`migrations/0001_phase03_auth_couple_space.sql`](./migrations/0001_phase03_auth_couple_space.sql) → bấm **Run**.
3. Vào **Authentication → Providers → Email** → đảm bảo bật **Confirm email** (theo chính sách 1B).
4. Vào **Settings → API** → copy `Project URL` và `anon public key` vào `apps/web/.env.local` (xem mẫu `apps/web/.env.local.example`).
5. Khởi chạy lại `npm run dev` — BNUS tự động chuyển từ **Local Sandbox Mode** sang **Live Supabase Mode**!
