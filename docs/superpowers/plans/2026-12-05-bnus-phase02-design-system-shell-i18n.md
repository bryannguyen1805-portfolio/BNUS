# BNUS Phase 02 — Brand Integration, Design System, Responsive App Shell & i18n Implementation Plan (v1.1 — Reviewed)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode — đã thống nhất với Chủ dự án) kết hợp bắt buộc **UI/UX Pro Max Skill** (`.agent/skills/ui-ux-pro-max/SKILL.md`) cho toàn bộ phần Design System & UI Shell. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Status:** `READY — WAITING FOR OFFICIAL BN LOGO` *(Chủ dự án đã duyệt Plan v1.1; tạm dừng trước khi viết code để chờ file **Logo BNUS / monogram BN gốc**).*

**Goal:** Dựng hoàn chỉnh nền móng Monorepo (`Kiến trúc A`), hệ thống Design System đạt chuẩn sản phẩm thật nhờ **`ui-ux-pro-max-skill`** (Light/Dark + Cyan–Blue kế thừa Bryan Nguyen + điểm nhấn ấm tinh tế), tích hợp **Logo BN gốc**, nền tảng song ngữ VI/EN và khung ứng dụng Responsive Web/PWA (tối ưu riêng cho cả iPhone Safari PWA lẫn Desktop/Laptop full-viewport) sẵn sàng cho Phase 03.

**Architecture:** **npm workspaces** thuần (tương thích 100% với `Node v26.13.0` & `npm 11.20.0`, sẵn sàng gắn `turbo` khi cần remote cache) gồm 3 shared packages (`@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`) và 1 ứng dụng web (`apps/web` — Next.js App Router + TypeScript + Tailwind CSS + Lucide Icons + PWA Manifest chuẩn iPhone Safari).

**Tech Stack:** npm workspaces, TypeScript 5, Next.js (App Router), Tailwind CSS 4, Lucide Icons, Vitest, React Testing Library, **UI/UX Pro Max Skill (`.agent/skills/ui-ux-pro-max`)**.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md) & [`specs.md`](../../../specs.md)

## Global Constraints
- **Brand Integrity (`specs.md` 2.3):** Tuyệt đối không dùng AI vẽ lại monogram BN. `BrandLogo` đọc trực tiếp bộ asset gốc từ `apps/web/public/brand/` (`bn-logo-light.*`, `bn-logo-dark.*`, `app-icon.*`, `favicon.*`).
- **UI/UX Pro Max Craft (`Phase 02 Review #1`):** Bắt buộc đọc `.agent/skills/ui-ux-pro-max/SKILL.md` và chạy Design System generator cho BNUS trước khi viết CSS/UI; bỏ hoàn toàn emoji ở thanh điều hướng, dùng **Lucide Icons** mảnh đồng bộ, bề mặt kính mờ nhẹ (`backdrop-blur`), khoảng thở chuẩn sản phẩm thật.
- **iPhone Safari PWA Ready (`Phase 02 Review #2`):** Bắt buộc có `manifest.ts`, `appleWebApp` metadata (`capable: true`, `statusBarStyle: 'black-translucent'`), `viewport-fit=cover` và `env(safe-area-inset-bottom)` cho Bottom Nav.
- **Node 26 Clean Stack (`Phase 02 Review #3`):** Dùng npm workspaces thuần (`engines: ">=20"`), không cài binary native dư thừa dễ xung đột với `Node v26.13.0`.
- **Security & Legal Baseline (`Phase 02 Review #4`):** Cấu hình sẵn Security Headers trong `next.config.ts` (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) và trang tĩnh song ngữ `/privacy`, `/terms` (bản nháp v0.9 theo Nghị định 13/2023) làm tiền đề cho Google Drive OAuth (7C-BYO).
- **Bilingual Parity (`specs.md` 6):** 100% key dịch giữa `vi.ts` và `en.ts` phải khớp tuyệt đối (unit test fail nếu thiếu key).
- **True Responsive (`Phase 01 Feedback`):** Mobile (`< 768px`) dùng Bottom Tab Navigation + layout 1 cột; Desktop/Laptop (`>= 1024px`) dùng **Full-Viewport (`100vw × 100vh`)** + Fixed Left Sidebar tinh gọn + layout đa cột chuyên biệt.
- **Immutable Baseline (`specs.md` 15):** Sau khi nghiệm thu Phase 02, commit sạch và tạo tag bất biến `phase-02-baseline`.

## Review Focus
1. **Lệch key song ngữ VI/EN:** Ghim unit test kiểm tra `Object.keys` đệ quy trong Task 1.
2. **Chớp sai theme (FOUC) khi reload:** Ghim inline theme-init script + unit test persist `localStorage` trong Task 3.
3. **Mất lựa chọn ngôn ngữ/theme khi F5:** Ghim unit test khôi phục `localStorage` trong Task 3 & Task 4.
4. **Tràn ngang hoặc Bottom Nav bị thanh Home iPhone che mất:** Kiểm chứng safe-area padding & 0 horizontal overflow trên Chrome DevTools ở cả `390x844` (Mobile) và `1440x900` (Laptop/Desktop) trong Task 6.
5. **Logo BN gốc bị méo tỷ lệ hoặc vỡ ảnh ở Light/Dark mode:** Ghim unit test kiểm tra `aspect-ratio` & `src` theo theme trong Task 3.

---

### Task 1: Khởi tạo npm Workspaces Monorepo & Shared Packages (`@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`)

**Files:**
- Create: `package.json` (root npm workspaces), `tsconfig.base.json`
- Create: `packages/design-tokens/package.json`, `packages/design-tokens/src/tokens.ts`, `packages/design-tokens/src/index.ts`
- Create: `packages/i18n/package.json`, `packages/i18n/src/locales/vi.ts`, `packages/i18n/src/locales/en.ts`, `packages/i18n/src/index.ts`
- Create: `packages/core/package.json`, `packages/core/src/types.ts`, `packages/core/src/date.ts`, `packages/core/src/geo.ts`, `packages/core/src/index.ts`
- Test: `packages/i18n/src/__tests__/parity.test.ts`
- Test: `packages/core/src/__tests__/core.test.ts`

**Interfaces:**
- Produces:
  - `@bnus/design-tokens`: `brandTokens`, `lightTheme`, `darkTheme`, `ThemeMode` *(sinh từ `ui-ux-pro-max-skill` + khóa cứng bảng màu Cyan–Blue của Bryan Nguyen)*
  - `@bnus/i18n`: `Locale = 'vi' | 'en'`, `getDictionary(locale)`, `formatDateByLocale(isoDate, locale)`
  - `@bnus/core`: Domain types (`UserProfile`, `CoupleSpace`, `LocationShareState`, `SavedPlace`, `MemoryItem`, `StorageAdapter`), `calculateDaysTogether(startIso, refIso?)`, `haversineMeters(a, b)`

- [ ] **Step 1:** Chạy `ui-ux-pro-max-skill` (`.agent/skills/ui-ux-pro-max/SKILL.md`) để sinh Design System chuẩn cho BNUS (Couple App — Modern, Warm, Premium, Cyan–Blue, Light & Dark) và khóa vào `@bnus/design-tokens`.
- [ ] **Step 2:** Tạo cấu hình root npm workspaces (`package.json`, `tsconfig.base.json`) và 3 shared packages.
- [ ] **Step 3:** Viết failing tests cho key parity `vi`/`en`, `calculateDaysTogether('2022-08-02', '2026-12-05') === 1586`, và `haversineMeters`.
- [ ] **Step 4:** Chạy `npm test` xác nhận FAIL → Implement đầy đủ → Chạy `npm test` xác nhận PASS.
- [ ] **Step 5:** Commit (`feat(monorepo): bootstrap npm workspaces and shared tokens, i18n, core domain types`).

---

### Task 2: Khởi tạo `apps/web` (Next.js App Router + Tailwind CSS 4 + iPhone Safari PWA + Security Headers)

**Files:**
- Create: `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/tsconfig.json`, `apps/web/postcss.config.mjs`
- Create: `apps/web/src/app/globals.css`, `apps/web/src/app/manifest.ts`
- Create: `apps/web/vitest.config.ts`, `apps/web/src/test/setup.ts`
- Create: `apps/web/public/brand/` *(chứa bộ file **Logo BN gốc** từ Chủ dự án: Light, Dark, App Icon, Favicon)*

**Interfaces:**
- Consumes: `@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`
- Produces: Next.js App Router runtime + Security Headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) + iOS Safari PWA metadata (`appleWebApp`, `viewport-fit=cover`).

- [ ] **Step 1:** Tạo `apps/web` và cài dependencies (`next`, `react`, `react-dom`, `tailwindcss`, `lucide-react`, `vitest`, `@testing-library/react`, `jsdom`).
- [ ] **Step 2:** Nạp file **Logo BN gốc** của Chủ dự án vào `apps/web/public/brand/` và tạo `manifest.ts` + `next.config.ts` (kèm Security Headers).
- [ ] **Step 3:** Cấu hình `globals.css` ánh xạ CSS variables từ `@bnus/design-tokens` cho Light/Dark và safe-area insets.
- [ ] **Step 4:** Chạy `npm run typecheck --workspace=@bnus/web` xác nhận PASS.
- [ ] **Step 5:** Commit (`feat(web): initialize Next.js PWA shell, official brand assets, and security headers`).

---

### Task 3: Brand Logo System (`BrandLogo`) & Light/Dark Theme Provider (`ThemeProvider`)

**Files:**
- Create: `apps/web/src/components/brand/BrandLogo.tsx`
- Create: `apps/web/src/providers/ThemeProvider.tsx`
- Test: `apps/web/src/components/brand/__tests__/BrandLogo.test.tsx`
- Test: `apps/web/src/providers/__tests__/ThemeProvider.test.tsx`

- [ ] **Step 1:** Viết failing tests cho `BrandLogo` (render đúng asset gốc Light/Dark, giữ đúng tỷ lệ gốc, kèm wordmark `bnus.`) và `ThemeProvider` (persist `localStorage`, đồng bộ `data-theme`, không FOUC).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(web): add official BrandLogo component and Light/Dark ThemeProvider`).

---

### Task 4: Nền tảng Song ngữ VI/EN (`LocaleProvider` & `useI18n`)

**Files:**
- Create: `apps/web/src/providers/LocaleProvider.tsx`
- Test: `apps/web/src/providers/__tests__/LocaleProvider.test.tsx`

- [ ] **Step 1:** Viết failing tests cho `LocaleProvider` (mặc định `vi`, chuyển `en` cập nhật `document.documentElement.lang` & `localStorage`, khôi phục chuẩn sau remount).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(web): implement bilingual VI/EN LocaleProvider with persistence`).

---

### Task 5: UI Primitives (UI/UX Pro Max), True Responsive App Shell & Toàn bộ Routes MVP

**Files:**
- Create: `apps/web/src/components/ui/Button.tsx`, `Card.tsx`, `Badge.tsx`, `Switch.tsx`, `StateBanner.tsx`
- Create: `apps/web/src/components/layout/AppShell.tsx` (Mobile Bottom Nav safe-area + Desktop Full-Viewport Fixed Sidebar dùng Lucide Icons)
- Create: `apps/web/src/app/layout.tsx` (kèm no-FOUC theme script & `appleWebApp` metadata)
- Create: `apps/web/src/app/page.tsx` (`Together` — Desktop Bento 7/5 + Mobile stack)
- Create: `apps/web/src/app/map/page.tsx` (`Map` — Desktop Split-Screen 380px + Full-height stage)
- Create: `apps/web/src/app/days/page.tsx` (`Days` — Desktop 2-col 5/7)
- Create: `apps/web/src/app/memories/page.tsx` (`Memories` — Desktop 3-col gallery shell + BYO Drive status)
- Create: `apps/web/src/app/settings/page.tsx` (`Settings` — Desktop 2-col, live VI/EN & Light/Dark switchers)
- Create: `apps/web/src/app/onboarding/page.tsx` & `apps/web/src/app/pair/page.tsx` (Onboarding + Empty/Unpaired state)
- Create: `apps/web/src/app/privacy/page.tsx` & `apps/web/src/app/terms/page.tsx` (Bản nháp song ngữ v0.9 theo Nghị định 13/2023)
- Test: `apps/web/src/components/layout/__tests__/AppShell.test.tsx`

- [ ] **Step 1:** Viết failing tests cho `AppShell` (render đủ 5 tab bằng Lucide icons + label VI, chuyển EN cập nhật tức thì, đổi Light/Dark hoạt động chuẩn).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement UI Primitives, `AppShell` và toàn bộ routes theo tiêu chuẩn thẩm mỹ `ui-ux-pro-max-skill`.
- [ ] **Step 3:** Chạy `npm test --workspace=@bnus/web` xác nhận PASS.
- [ ] **Step 4:** Commit (`feat(web): build UI/UX Pro Max Design System, full responsive App Shell, onboarding, and legal routes`).

---

### Task 6: Verification, Live Chrome DevTools Audit (Mobile + Desktop) & Phase 02 Immutable Baseline

**Files:**
- Create: `docs/superpowers/reports/phase02-qa-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run build` xác nhận 0 lỗi TypeScript, 0 lỗi test, build production thành công.
- [ ] **Step 2:** Mở dev server kiểm chứng live bằng **Chrome DevTools** trên cả `390x844` (Mobile) và `1440x900` (Laptop/Desktop): kiểm tra Light/Dark, VI/EN, 0 console errors, 0 horizontal overflow, kiểm tra Brand Logo gốc hiển thị sắc nét.
- [ ] **Step 3:** Xuất báo cáo `docs/superpowers/reports/phase02-qa-report.md`, commit sạch và tạo git tag bất biến `phase-02-baseline`.
