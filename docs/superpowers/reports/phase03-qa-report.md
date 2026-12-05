# BNUS Phase 03 — QA & Security Verification Report

**Ngày nghiệm thu:** 05/12/2026  
**Phạm vi:** Auth Email + Mật khẩu (1B + Email Verification + Forgot/Reset Password), Hồ sơ & Username, 2 Luồng Ghép đôi 2 chiều (Exact-Match Username Search & 8-Char 24h Invite Code), Couple Space RLS, Interactive Local Sandbox Mode & Chính sách Vòng đời 9A (Leave 30d Archive + Account Deletion 14d Recovery).  
**Thực hiện:** `bs_backend`, `bs_sec_privacy`, `bs_frontend`, `bs_qa_devops`

---

## 1. Kết quả Kiểm thử Tự động (Automated Verification)

| Hạng mục | Lệnh chạy | Kết quả |
| :--- | :--- | :--- |
| Shared Packages (`@bnus/api`, `@bnus/core`, `@bnus/i18n`, `@bnus/design-tokens`) | `vitest run packages` | **PASS — 6 suites, 18/18 tests** (gồm SQL RLS security invariants, Anti-Enumeration, 8-char invite code, PII masking, VI/EN parity) |
| Web App Component Tests (`AuthForms`, `PairPage`, `BrandLogo`, `ThemeProvider`, `LocaleProvider`, `AppShell`) | `npm test --workspace=@bnus/web` | **PASS — 6 suites, 8/8 tests** |
| TypeScript Strict Typecheck | `npm run typecheck` | **PASS — 0 errors** |
| Next.js Production Build | `npm run build` | **PASS — 18/18 routes built** |

---

## 2. Xác minh Bảo mật (`bs_sec_privacy`)
- **Row-Level Security (RLS):** Bật 100% trên cả 4 bảng `profiles`, `spaces`, `space_members`, `invitations` trong `supabase/migrations/0001_phase03_auth_couple_space.sql`.
- **Anti-Enumeration & PII Protection:** `search_profile_by_username` chỉ tìm khớp chính xác (`p.username = normalized`), tối thiểu 3 ký tự, không `ILIKE`, không trả `email`.
- **Safe Redirect (`/auth/callback`):** Chỉ cho phép relative path bắt đầu bằng `/` (chặn open redirect `//evil.com`).
- **Lifecycle 9A:** Đủ `leave_couple_space` (30 ngày archived), `request_account_deletion` & `cancel_account_deletion` (14 ngày khôi phục) kèm hộp thoại xác nhận phá hủy rõ hậu quả.
- **Zero Secrets:** Chỉ commit `.env.local.example` trống; không chứa bất kỳ API key hay mật khẩu thật nào.

---

## 3. Baseline Bất biến
- `phase-01-baseline` → `phase-02-baseline` → **`phase-03-baseline`**
