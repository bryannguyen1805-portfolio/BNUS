# BNUS Phase 07 — Notifications (8A+ Web Push & Anniversary Email), Privacy/Terms v1.0 (12A), Cross-Viewport Audit & Production Release Readiness Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn thiện chặng cuối **MVP BNUS** gồm hệ thống thông báo an toàn **8A+ (Web Push VAPID + Email nhắc ngày kỷ niệm 7d/1d/0d + ẩn chi tiết nhạy cảm trên màn hình khóa)**, bộ tài liệu pháp lý **Privacy Policy & Terms v1.0 song ngữ VI/EN chuẩn Nghị định 13/2023 (12A)**, kiểm chứng toàn bộ tiêu chí nghiệm thu Mục 13 & 16 `specs.md` bằng test tự động + **Chrome DevTools Live Audit (Mobile 390px & Desktop 1440px)**, và bộ hướng dẫn **Deploy Production (\$0/tháng)** kèm baseline **`phase-07-mvp-rc1`**.

**Architecture:** Mở rộng `@bnus/core` với Notification Safe-Payload formatter & Anniversary Reminder scheduler (`7d / 1d / 0d`). Tạo migration `supabase/migrations/0005_phase07_notifications_prefs.sql` (RLS 100%), Service Worker `apps/web/public/sw.js`, API route `/api/notifications/anniversary-digest` (sẵn sàng Resend Free 3.000 mail/tháng), và Notification Center Drawer trên `AppShell`.

**Tech Stack:** Web Push API (VAPID), Service Worker (`public/sw.js`), Resend Email API hook, PostgreSQL RLS, Next.js 15 App Router, Chrome DevTools Live Audit, Vitest.

**Spec:** [`specs.md`](../../../specs.md) (Mục 8, 9, 13, 15, 16) · [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md)

## Global Constraints
- **Lock-Screen Privacy (`specs.md` 9 & 8A+):** Khi `hideLockscreenDetails = true` (mặc định BẬT), payload thông báo ngoài màn hình khóa **tuyệt đối không chứa tọa độ, tên quán hay nội dung caption riêng tư**.
- **Anniversary Reminders (`8A+`):** Tự động phát hiện mốc sắp tới đúng **7 ngày**, **1 ngày** và **đúng ngày (0 ngày)** để gửi cả Push và Email.
- **Legal v1.0 (`12A`):** Phản ánh chính xác 100% hành vi thực tế của sản phẩm (Email Auth 1B, Vị trí 3A/4A/5A không lưu lịch sử, BYO Google Drive `drive.file` giữ ảnh gốc, Vòng đời 9A 30 ngày / 14 ngày, quyền rút lại sự đồng ý theo Nghị định 13/2023/NĐ-CP).
- **Zero-Cost Production Deploy (`10A / 11B`):** Hướng dẫn deploy hoàn chỉnh lên **Vercel Free + Supabase Free + MapLibre OpenFreeMap + BYO Google Drive** với chi phí **\$0/tháng**.

---

### Task 1: Safe Notification Payload & Anniversary Reminder Engine trong `@bnus/core` + SQL Migration `0005`

**Files:**
- Create: `packages/core/src/notifications.ts` (`formatNotificationPayload`, `getDueAnniversaryReminders`)
- Modify: `packages/core/src/index.ts`
- Test: `packages/core/src/__tests__/notifications.test.ts`
- Create: `supabase/migrations/0005_phase07_notifications_prefs.sql`
- Modify: `packages/api/src/__tests__/migration.test.ts`

- [ ] **Step 1:** Viết failing tests cho `formatNotificationPayload` (xác minh khi `hideLockscreenDetails: true` thì không lộ tọa độ/caption) và `getDueAnniversaryReminders` (chỉ khớp đúng `daysLeft` thuộc `[7, 1, 0]`).
- [ ] **Step 2:** Chạy `vitest run packages/core` xác nhận FAIL → Implement `notifications.ts` + migration `0005` → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(phase07): add lock-screen safe notification engine, 7d/1d/0d reminder scheduler, and SQL 0005`).

---

### Task 2: Service Worker (`public/sw.js`), Email Digest API Route (`/api/notifications/anniversary-digest`), `NotificationsProvider` & Notification Center Drawer trên `AppShell`

**Files:**
- Create: `apps/web/public/sw.js`
- Create: `apps/web/src/app/api/notifications/anniversary-digest/route.ts`
- Create: `apps/web/src/providers/NotificationsProvider.tsx`
- Modify: `apps/web/src/app/layout.tsx` (bọc `NotificationsProvider`)
- Modify: `apps/web/src/components/layout/AppShell.tsx` (thêm nút Chuông Thông báo có badge chưa đọc + Drawer xem thông báo & xem trước màn hình khóa an toàn)
- Modify: `apps/web/src/app/settings/page.tsx` (nối 3 công tắc thông báo thật vào `NotificationsProvider` + nút Gửi thông báo thử nghiệm)
- Modify: `apps/web/.env.local.example` (thêm `NEXT_PUBLIC_VAPID_PUBLIC_KEY` & `RESEND_API_KEY`)

- [ ] **Step 1:** Tạo `public/sw.js`, `/api/notifications/anniversary-digest/route.ts`, `NotificationsProvider.tsx`.
- [ ] **Step 2:** Gắn Notification Bell Drawer vào `AppShell.tsx` và đồng bộ công tắc thật trong `settings/page.tsx`.
- [ ] **Step 3:** Chạy `npm test` xác nhận PASS → Commit (`feat(notifications): add Service Worker, NotificationsProvider, Bell Drawer, and anniversary email hook`).

---

### Task 3: Hoàn thiện Privacy Policy v1.0 (`/privacy`), Terms of Service v1.0 (`/terms`) & Hướng dẫn Deploy Production (`docs/DEPLOY_GUIDE.md`)

**Files:**
- Modify: `apps/web/src/app/privacy/page.tsx` (v1.0 hoàn chỉnh song ngữ VI/EN chuẩn Nghị định 13/2023/NĐ-CP & Google Drive OAuth)
- Modify: `apps/web/src/app/terms/page.tsx` (v1.0 hoàn chỉnh song ngữ VI/EN)
- Create: `docs/DEPLOY_GUIDE.md` (hướng dẫn 5 phút deploy production miễn phí \$0 lên Vercel + gắn subdomain `bnus.bryanportfolio.io.vn` + Supabase + Google Drive OAuth + Resend)

- [ ] **Step 1:** Hoàn thiện nội dung `/privacy`, `/terms` và `docs/DEPLOY_GUIDE.md`.
- [ ] **Step 2:** Commit (`docs(legal): finalize Privacy Policy v1.0, Terms v1.0, and zero-cost Production Deploy Guide`).

---

### Task 4: Full MVP Verification, Live Audit (Mobile + Desktop) & Khóa Release Candidate `phase-07-mvp-rc1`

**Files:**
- Create: `docs/superpowers/reports/phase07-mvp-release-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run typecheck && npm run build` xác nhận 100% PASS.
- [ ] **Step 2:** Khởi chạy production server `http://localhost:3050`, kiểm tra live toàn bộ routes & **Chrome DevTools Audit** trên cả Mobile (`390×844`) và Desktop (`1440×900`) — xác nhận 0 console errors, 0 horizontal overflow, Light/Dark & VI/EN mượt mà.
- [ ] **Step 3:** Xuất báo cáo nghiệm thu MVP `docs/superpowers/reports/phase07-mvp-release-report.md`, commit sạch, tạo git tag bất biến **`phase-07-mvp-rc1`** và đồng bộ hoàn tất lên Văn phòng 3D!
