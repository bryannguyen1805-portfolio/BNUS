# BNUS Phase 03 — Authentication (1B), Profiles, Username/Invite Pairing & Couple Space Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode) or `superpowers:subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh hệ thống xác thực tài khoản **Email + Mật khẩu có xác minh email (1B)**, hồ sơ người dùng & `username`, **2 luồng ghép đôi bắt buộc đồng thuận 2 chiều** (Tìm kiếm Username + Invitation Link/Code 24h), **Couple Space** dùng chung trên **Supabase (PostgreSQL + Row-Level Security)** và luồng **Rời Couple Space an toàn (9A)**.

**Architecture:** Tách toàn bộ lớp giao tiếp Supabase & SQL Migrations thành package dùng chung `packages/api` (`@bnus/api`) + thư mục `supabase/migrations/` để sau này cả `apps/web` lẫn `apps/mobile` (Expo React Native) dùng chung 1 nguồn dữ liệu chuẩn (Single Source of Truth). Toàn bộ phân quyền Couple Space được cưỡng chế tại tầng Database bằng **PostgreSQL RLS** và **SQL RPC functions (`SECURITY DEFINER` có kiểm tra `auth.uid()`)** — không tin cậy phía client.

**Tech Stack:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL Row-Level Security (RLS), Next.js 15 App Router, TypeScript 5, Vitest, React Testing Library.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md) & [`specs.md`](../../../specs.md) (Mục 4, 7, 8, 10, 13)

## Global Constraints
- **Auth Policy (`1B`):** Email + Mật khẩu bắt buộc xác minh email + quy trình quên/đặt lại mật khẩu; dùng `auth.users.id` duy nhất sẵn sàng Account Linking cho Google & Sign in with Apple sau này.
- **Mutual Consent Pairing (`specs.md` 4.4):** Tuyệt đối không tự động tạo Couple Space khi chưa có sự chấp thuận của người nhận; chỉ biết `username` không được phép đọc email, vị trí hay dữ liệu Couple Space của người đó.
- **Expiring & Revocable Invites:** Invitation Link/Code có thời hạn **24 giờ**, chỉ dùng 1 lần và người tạo có thể **Thu hồi (Revoke)** bất kỳ lúc nào trước khi được chấp nhận.
- **Backend-Enforced ACL (`specs.md` 10):** Bắt buộc bật `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` trên mọi bảng; chống IDOR 100%.
- **Lifecycle Policy (`9A`):** Rời Couple Space chuyển `spaces.status = 'archived'`, lưu `archived_at = now()` (vùng đệm chỉ đọc 30 ngày) và ngắt chia sẻ vị trí ngay lập tức.
- **Zero Secrets in Repo:** Không commit `.env.local` hay Supabase keys thật; cung cấp `.env.local.example` và hướng dẫn cấu hình 3 phút.

## Review Focus
1. **Rò rỉ PII khi tìm kiếm Username:** API tìm username chỉ được trả về `{ id, username, display_name, avatar_url }` — tuyệt đối không trả về `email`, `space_id` hay trạng thái vị trí → ghim unit test + SQL projection check trong Task 1 & Task 2.
2. **Race condition khi 2 người chấp nhận cùng 1 mã mời hoặc 1 người đã ở trong Couple Space khác:** SQL RPC `accept_invitation` phải kiểm tra trong transaction rằng mã chưa hết hạn (`expires_at > now()`), chưa bị thu hồi, chưa dùng, và cả 2 người chưa thuộc Couple Space `active` nào khác → ghim test trong Task 1 & Task 2.
3. **Tự mời chính mình (`self-invite`):** Không cho phép gửi yêu cầu kết nối hoặc nhập mã mời của chính mình → ghim unit test trong Task 2.
4. **Hết phiên đăng nhập / truy cập trang bảo vệ khi chưa login:** Middleware bảo vệ route và điều hướng mượt về `/auth/login` (giữ `next=/pair?code=...` để sau khi đăng nhập mở lại đúng lời mời!) → ghim test trong Task 3 & Task 4.
5. **Thiếu biến môi trường Supabase lúc chạy local/CI:** Ứng dụng không crash trắng trang mà hiển thị banner cấu hình rõ ràng khi thiếu `NEXT_PUBLIC_SUPABASE_URL` → ghim test trong Task 2.

---

### Task 1: Thiết kế Database Schema, RLS Policies & SQL RPCs (`supabase/migrations/0001_phase03_auth_couple_space.sql`)

**Files:**
- Create: `supabase/migrations/0001_phase03_auth_couple_space.sql`
- Create: `supabase/README.md` (hướng dẫn chạy migration trên Supabase Free \$0 trong 2 phút)

**Interfaces:**
- Produces PostgreSQL tables & RPCs:
  - Tables: `profiles`, `spaces`, `space_members`, `invitations` (tất cả bật RLS)
  - Triggers: `handle_new_user()` tự tạo row `profiles` khi user đăng ký
  - RPCs: `search_profile_by_username(q text)`, `create_username_request(target_user_id uuid)`, `create_invite_code()`, `revoke_invitation(inv_id uuid)`, `accept_invitation(inv_id_or_code text)`, `decline_invitation(inv_id uuid)`, `leave_couple_space(target_space_id uuid)`

- [ ] **Step 1:** Viết migration SQL chuẩn PostgreSQL với đầy đủ ràng buộc (`UNIQUE` username, `CHECK` constraints, `expires_at = now() + interval '24 hours'`, RLS policies chỉ cho thành viên `active` đọc `spaces` và `space_members`).
- [ ] **Step 2:** Viết unit test kiểm tra cấu trúc file migration (xác nhận 100% bảng đều có `ENABLE ROW LEVEL SECURITY`, có policy chống self-invite và không select `email` trong `search_profile_by_username`).
- [ ] **Step 3:** Chạy test xác nhận PASS và commit (`feat(db): add Phase 03 PostgreSQL schema, RLS policies, and pairing RPCs`).

---

### Task 2: Tạo Package Dùng chung `@bnus/api` (Validators, Auth & Pairing Service Layer)

**Files:**
- Create: `packages/api/package.json`
- Create: `packages/api/src/validators.ts` (`validateUsername`, `validatePassword`, `normalizeInviteCode`)
- Create: `packages/api/src/pairing.ts` (`canAcceptInvitation`, `buildInviteUrl`, `maskPublicProfile`)
- Create: `packages/api/src/supabase.ts` (`createBrowserSupabaseClient`, `isSupabaseConfigured`)
- Create: `packages/api/src/index.ts`
- Test: `packages/api/src/__tests__/validators.test.ts`
- Test: `packages/api/src/__tests__/pairing.test.ts`

**Interfaces:**
- Consumes: `@bnus/core`
- Produces: Pure domain validators + typed Supabase client factory dùng chung cho cả `apps/web` và `apps/mobile` sau này.

- [ ] **Step 1:** Viết failing tests cho `validateUsername`, `validatePassword`, `normalizeInviteCode`, `canAcceptInvitation` (reject self-invite, expired, revoked, already paired) và `maskPublicProfile` (strip `email`).
- [ ] **Step 2:** Chạy `npm test` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(api): create shared @bnus/api package with auth/pairing validators and Supabase client`).

---

### Task 3: Luồng Xác thực 1B trên `apps/web` (`/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/callback`, `AuthProvider`)

**Files:**
- Create: `apps/web/.env.local.example`
- Create: `apps/web/src/providers/AuthProvider.tsx`
- Create: `apps/web/src/app/auth/login/page.tsx`
- Create: `apps/web/src/app/auth/register/page.tsx`
- Create: `apps/web/src/app/auth/forgot-password/page.tsx`
- Create: `apps/web/src/app/auth/callback/route.ts`
- Test: `apps/web/src/app/auth/__tests__/AuthForms.test.tsx`

**Interfaces:**
- Consumes: `@bnus/api`, `@bnus/i18n` (cập nhật bổ sung key song ngữ VI/EN cho toàn bộ form Auth & lỗi xác thực)
- Produces: `AuthProvider`, `useAuth()`, các màn hình đăng nhập/đăng ký/xác minh email/quên mật khẩu chuẩn UI/UX Pro Max Light/Dark & VI/EN.

- [ ] **Step 1:** Bổ sung key dịch song ngữ VI/EN cho Auth & Pairing vào `@bnus/i18n` (chạy test key parity đảm bảo 100% khớp).
- [ ] **Step 2:** Viết failing component tests cho form Đăng ký (kiểm tra validation email, mật khẩu, username) và Đăng nhập.
- [ ] **Step 3:** Implement `AuthProvider` & 4 routes `/auth/*` → Chạy `npm test` xác nhận PASS.
- [ ] **Step 4:** Commit (`feat(auth): implement Email+Password 1B auth flows with email verification and recovery`).

---

### Task 4: Hồ sơ Cá nhân & 2 Luồng Kết nối Couple Space (`/pair` hoàn chỉnh + `/settings` Account & Leave Space 9A)

**Files:**
- Modify: `apps/web/src/app/pair/page.tsx` (hoàn thiện Cách A: Tìm Username + Gửi/Chấp nhận/Từ chối/Thu hồi & Cách B: Tạo/Copy/Nhập Invitation Link & Code 24h)
- Modify: `apps/web/src/app/settings/page.tsx` (chỉnh sửa `display_name`/`username`, hiển thị đối phương đang kết nối, nút Đăng xuất & hộp thoại xác nhận **Rời Couple Space 9A**)
- Modify: `apps/web/src/components/layout/AppShell.tsx` (đồng bộ trạng thái đăng nhập & Couple Space thực tế)
- Test: `apps/web/src/app/pair/__tests__/PairPage.test.tsx`

- [ ] **Step 1:** Viết failing tests cho `/pair` (tìm username, hiển thị trạng thái pending/thu hồi, tạo & nhập mã mời `BNUS-XXXX`, chặn self-invite).
- [ ] **Step 2:** Implement hoàn chỉnh `/pair`, `/settings` (hồ sơ + hộp thoại xác nhận phá hủy rời Couple Space 9A) và cập nhật `AppShell`.
- [ ] **Step 3:** Chạy `npm test` xác nhận PASS.
- [ ] **Step 4:** Commit (`feat(pairing): implement username search, 24h invite code, Couple Space activation, and 9A leave flow`).

---

### Task 5: Kiểm thử Tổng thể, Security Audit (IDOR/PII) & Khóa `phase-03-baseline`

**Files:**
- Create: `docs/superpowers/reports/phase03-qa-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run typecheck && npm run build` xác nhận 0 lỗi.
- [ ] **Step 2:** Kiểm tra bảo mật `bs_sec_privacy` (RLS coverage, zero leaked secrets, PII redaction trong search username, redirect preservation `?next=/pair?code=...`).
- [ ] **Step 3:** Lưu `docs/superpowers/reports/phase03-qa-report.md`, commit sạch và tạo git tag bất biến `phase-03-baseline`.
