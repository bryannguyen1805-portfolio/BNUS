# BNUS — Hướng dẫn Deploy Production (\$0/tháng)

**Kiến trúc:** Next.js 15 PWA (`apps/web`) trên **Vercel Free** + **Supabase Free** (PostgreSQL RLS + Auth 1B) + **MapLibre OpenFreeMap** (\$0) + **BYO Google Drive** (\$0) + **Resend Free** (3.000 email nhắc kỷ niệm/tháng).

---

## Bước 1 — Khởi tạo Supabase (2 phút)
1. Tạo project mới tại [supabase.com](https://supabase.com) (region **Singapore**).
2. Vào **SQL Editor**, chạy lần lượt 5 file migration trong `supabase/migrations/`:
   - `0001_phase03_auth_couple_space.sql`
   - `0002_phase04_days_milestones_mood.sql`
   - `0003_phase05_memories_drive.sql`
   - `0004_phase06_map_location_places.sql`
   - `0005_phase07_notifications_prefs.sql`
3. Vào **Authentication → Providers → Email** → bật **Confirm email**.
4. Lấy `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong **Settings → API**.

## Bước 2 — Tạo Google OAuth Client ID cho BYO Google Drive (tùy chọn)
1. Vào [Google Cloud Console](https://console.cloud.google.com) → bật **Google Drive API**.
2. Cấu hình OAuth Consent Screen với đúng 1 scope tối thiểu: `https://www.googleapis.com/auth/drive.file`, gắn link `/privacy` và `/terms` của BNUS.
3. Lấy `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

## Bước 3 — Deploy lên Vercel Free (2 phút)
1. Push repo `BNUS` lên GitHub → Import vào [vercel.com](https://vercel.com).
2. Thiết lập **Root Directory:** `apps/web` (Vercel tự nhận npm workspaces monorepo).
3. Dán các biến môi trường trong `.env.local.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` *(tùy chọn)*
   - `RESEND_API_KEY` *(tùy chọn — nhắc ngày kỷ niệm qua Email)*
4. Gắn custom domain (ví dụ `bnus.bryanportfolio.io.vn`) → **Deploy**!

## Bước 4 — Cài lên iPhone & Android như App thật (PWA)
- **iPhone (Safari):** Mở domain BNUS → bấm nút **Chia sẻ (Share)** → **Thêm vào Màn hình chính (Add to Home Screen)**.
- **Android (Chrome):** Mở domain BNUS → bấm **Cài đặt ứng dụng (Install app)**.
