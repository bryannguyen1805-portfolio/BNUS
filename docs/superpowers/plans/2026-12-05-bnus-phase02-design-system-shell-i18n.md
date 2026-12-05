# BNUS Phase 02 — Brand Integration, Design System, Responsive App Shell & i18n Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng hoàn chỉnh nền móng Monorepo (`Kiến trúc A`), hệ thống Design System (Light/Dark + Cyan–Blue ấm áp), tích hợp khung Brand BN gốc, nền tảng song ngữ VI/EN và khung ứng dụng Responsive Web/PWA (tối ưu riêng cho cả Mobile và Desktop/Laptop) sẵn sàng cho Phase 03 (Auth & Couple Space).

**Architecture:** Turborepo Monorepo sử dụng npm workspaces gồm 3 shared packages (`@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`) và 1 ứng dụng web (`apps/web` — Next.js 15 App Router + TypeScript + Tailwind CSS + PWA Manifest). Tách biệt hoàn toàn Design Tokens, từ điển VI/EN và UI Shell khỏi tầng dữ liệu backend để sau này gắn `apps/mobile` (Expo React Native) tái sử dụng toàn bộ packages lõi.

**Tech Stack:** Turborepo, npm workspaces, TypeScript 5, Next.js 15 (App Router), Tailwind CSS 4, Vitest, React Testing Library, Lucide Icons.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md) & [`specs.md`](../../../specs.md)

## Global Constraints
- **Brand Integrity (`specs.md` 2.3):** Tuyệt đối không dùng AI vẽ lại monogram BN. `BrandLogo` đọc asset từ `apps/web/public/brand/` (`bn-logo-light.*`, `bn-logo-dark.*`) và hiển thị slot chuẩn chờ file gốc của Chủ dự án nếu file chưa được nạp.
- **Bilingual Parity (`specs.md` 6):** 100% khóa dịch của điều hướng chính, nút bấm, onboarding, giải thích quyền vị trí và Settings phải tồn tại đầy đủ ở cả `vi` và `en` (khóa kiểm thử tự động fail nếu lệch key).
- **True Responsive (`Phase 01 Feedback`):** Mobile (`< 768px`) dùng Bottom Tab Navigation + layout 1 cột; Desktop/Laptop (`>= 1024px`) dùng Fixed Left Sidebar + layout đa cột thực thụ (không kéo giãn giao diện mobile).
- **Zero Cost MVP (`Phase 01` 10A/11B):** Không thêm dependency trả phí; cấu hình PWA đầy đủ (`manifest.webmanifest`, metadata cho iOS Safari "Add to Home Screen").
- **Immutable Baseline (`specs.md` 15):** Mọi phase sau khi nghiệm thu phải commit sạch và tạo git tag bất biến (`phase-02-baseline`).

## Review Focus
1. **Lệch key song ngữ VI/EN:** Thêm text mới ở tiếng Việt nhưng quên tiếng Anh gây hiển thị raw key trên giao diện → ghim test tự động kiểm tra `Object.keys` đệ quy trong Task 1.
2. **Flash giao diện sai theme (FOUC) khi reload trang:** Đọc `localStorage` chậm làm chớp trắng khi đang ở Dark Mode → ghim test & inline init script trong Task 3.
3. **Mất lựa chọn ngôn ngữ/theme khi F5 hoặc mở tab mới:** `LocaleProvider` & `ThemeProvider` phải persist vào `localStorage` và khôi phục đúng trạng thái → ghim test trong Task 3 & Task 4.
4. **Tràn ngang (horizontal overflow) hoặc che Bottom Nav trên Mobile 375px / Desktop 1280px:** Layout shell phải có safe-area padding (`pb-24` trên mobile, `lg:pb-8` trên desktop) → kiểm chứng bằng test & Chrome DevTools audit ở Task 5 & Task 6.
5. **Thiếu file Logo BN gốc gây vỡ ảnh (`broken <img>`):** `BrandLogo` phải xử lý graceful fallback sang wordmark `bnus.` sạch đẹp nếu chưa đặt file gốc vào `public/brand/` → ghim unit test trong Task 3.

---

### Task 1: Khởi tạo Turborepo Monorepo & Shared Packages (`@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`)

**Files:**
- Create: `package.json` (root workspace)
- Create: `turbo.json`
- Create: `tsconfig.base.json`
- Create: `packages/design-tokens/package.json`
- Create: `packages/design-tokens/src/tokens.ts`
- Create: `packages/design-tokens/src/index.ts`
- Create: `packages/i18n/package.json`
- Create: `packages/i18n/src/locales/vi.ts`
- Create: `packages/i18n/src/locales/en.ts`
- Create: `packages/i18n/src/index.ts`
- Create: `packages/core/package.json`
- Create: `packages/core/src/date.ts`
- Create: `packages/core/src/index.ts`
- Test: `packages/i18n/src/__tests__/parity.test.ts`
- Test: `packages/core/src/__tests__/date.test.ts`

**Interfaces:**
- Produces:
  - `@bnus/design-tokens`: `brandTokens`, `lightTheme`, `darkTheme`, `ThemeMode = 'light' | 'dark' | 'system'`
  - `@bnus/i18n`: `Locale = 'vi' | 'en'`, `dictionaries`, `getDictionary(locale: Locale)`, `formatDateByLocale(isoDate: string, locale: Locale): string`
  - `@bnus/core`: `calculateDaysTogether(startIsoDate: string, referenceIsoDate?: string): number`

- [ ] **Step 1: Tạo cấu hình root workspace (`package.json`, `turbo.json`, `tsconfig.base.json`) và `package.json` cho 3 packages**
- [ ] **Step 2: Viết failing tests cho `@bnus/i18n` (kiểm tra 100% key parity giữa `vi` và `en` + format ngày) và `@bnus/core` (`calculateDaysTogether('2022-08-02', '2026-12-05') === 1586`)**
- [ ] **Step 3: Chạy `npm test` để xác nhận tests FAIL trước khi implement**
- [ ] **Step 4: Implement `tokens.ts`, `vi.ts`, `en.ts`, `i18n/src/index.ts`, và `core/src/date.ts`**
- [ ] **Step 5: Chạy `npm test` xác nhận toàn bộ tests PASS**
- [ ] **Step 6: Commit (`feat(monorepo): bootstrap workspace and shared tokens, i18n, core packages`)**

---

### Task 2: Khởi tạo `apps/web` (Next.js 15 App Router + TypeScript + Tailwind CSS + PWA Manifest)

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/next.config.ts`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/postcss.config.mjs`
- Create: `apps/web/src/app/globals.css`
- Create: `apps/web/src/app/manifest.ts`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/src/test/setup.ts`
- Create: `apps/web/public/brand/README.md` (hướng dẫn đặt file Logo BN gốc của Chủ dự án)

**Interfaces:**
- Consumes: `@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`
- Produces: Next.js App Router runtime + CSS variables cho Light/Dark + PWA manifest (`bnus.` — *Just us, always.*)

- [ ] **Step 1: Khởi tạo cấu trúc `apps/web` và cài đặt dependencies (`next`, `react`, `react-dom`, `tailwindcss`, `lucide-react`, `vitest`, `@testing-library/react`, `jsdom`)**
- [ ] **Step 2: Cấu hình `globals.css` ánh xạ CSS variables từ `@bnus/design-tokens` cho `:root` (Light) và `[data-theme="dark"]` (Dark)**
- [ ] **Step 3: Tạo `apps/web/src/app/manifest.ts` chuẩn PWA (display: `standalone`, theme_color Cyan–Blue, start_url `/`)**
- [ ] **Step 4: Chạy `npm run typecheck --workspace=@bnus/web` xác nhận PASS**
- [ ] **Step 5: Commit (`feat(web): initialize Next.js App Router PWA shell and Tailwind setup`)**

---

### Task 3: Brand Logo System (`BrandLogo`) & Light/Dark Theme Provider (`ThemeProvider`)

**Files:**
- Create: `apps/web/src/components/brand/BrandLogo.tsx`
- Create: `apps/web/src/providers/ThemeProvider.tsx`
- Test: `apps/web/src/components/brand/__tests__/BrandLogo.test.tsx`
- Test: `apps/web/src/providers/__tests__/ThemeProvider.test.tsx`

**Interfaces:**
- Consumes: `ThemeMode` từ `@bnus/design-tokens`
- Produces:
  - `BrandLogo({ variant?: 'horizontal' | 'mark', hasOfficialAsset?: boolean })`
  - `ThemeProvider`, `useTheme(): { theme: ThemeMode; resolvedTheme: 'light' | 'dark'; setTheme: (t: ThemeMode) => void; toggleTheme: () => void }`

- [ ] **Step 1: Viết failing tests cho `BrandLogo` (hiển thị wordmark `bnus.`, không vỡ ảnh khi chưa có file gốc, dùng đúng path `/brand/bn-logo-light.svg` / `dark` khi có asset) và `ThemeProvider` (persist `localStorage`, cập nhật `document.documentElement.dataset.theme`)**
- [ ] **Step 2: Chạy `npm test --workspace=@bnus/web` xác nhận FAIL**
- [ ] **Step 3: Implement `BrandLogo.tsx` và `ThemeProvider.tsx`**
- [ ] **Step 4: Chạy `npm test --workspace=@bnus/web` xác nhận PASS**
- [ ] **Step 5: Commit (`feat(web): add BrandLogo slot for official BN assets and Light/Dark ThemeProvider`)**

---

### Task 4: Nền tảng Song ngữ VI/EN (`LocaleProvider` & `useI18n`)

**Files:**
- Create: `apps/web/src/providers/LocaleProvider.tsx`
- Test: `apps/web/src/providers/__tests__/LocaleProvider.test.tsx`

**Interfaces:**
- Consumes: `Locale`, `getDictionary`, `formatDateByLocale` từ `@bnus/i18n`
- Produces: `LocaleProvider`, `useI18n(): { locale: Locale; t: Dictionary; setLocale: (l: Locale) => void; toggleLocale: () => void; formatDate: (iso: string) => string }`

- [ ] **Step 1: Viết failing tests cho `LocaleProvider` (mặc định `vi`, chuyển sang `en` cập nhật `document.documentElement.lang` và `localStorage`, khôi phục lại đúng sau remount)**
- [ ] **Step 2: Chạy `npm test --workspace=@bnus/web` xác nhận FAIL**
- [ ] **Step 3: Implement `LocaleProvider.tsx`**
- [ ] **Step 4: Chạy `npm test --workspace=@bnus/web` xác nhận PASS**
- [ ] **Step 5: Commit (`feat(web): implement bilingual VI/EN LocaleProvider with persistence`)**

---

### Task 5: Design System Primitives & True Responsive App Shell (Mobile Bottom Nav + Desktop Sidebar + 5 Routes)

**Files:**
- Create: `apps/web/src/components/ui/Button.tsx`
- Create: `apps/web/src/components/ui/Card.tsx`
- Create: `apps/web/src/components/ui/Badge.tsx`
- Create: `apps/web/src/components/ui/StateBanner.tsx` (Empty / Pending / Error+Retry)
- Create: `apps/web/src/components/layout/AppShell.tsx`
- Create: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/app/page.tsx` (`Together` — Desktop Bento 7/5 + Mobile stack)
- Create: `apps/web/src/app/map/page.tsx` (`Map` — Desktop Split-Screen 380px + Full-height stage)
- Create: `apps/web/src/app/days/page.tsx` (`Days` — Desktop 2-col 5/7)
- Create: `apps/web/src/app/memories/page.tsx` (`Memories` — Desktop 3-col gallery shell)
- Create: `apps/web/src/app/settings/page.tsx` (`Settings` — Desktop 2-col, live VI/EN & Light/Dark switchers)
- Test: `apps/web/src/components/layout/__tests__/AppShell.test.tsx`

**Interfaces:**
- Consumes: `BrandLogo`, `useTheme`, `useI18n`, `@bnus/core`
- Produces: Full 5-route responsive web application shell with instant VI/EN and Light/Dark switching.

- [ ] **Step 1: Viết failing tests cho `AppShell` (render đủ 5 tab điều hướng bằng tiếng Việt, đổi ngôn ngữ sang EN cập nhật toàn bộ 5 label, đổi Light/Dark cập nhật theme)**
- [ ] **Step 2: Chạy `npm test --workspace=@bnus/web` xác nhận FAIL**
- [ ] **Step 3: Implement UI primitives (`Button`, `Card`, `Badge`, `StateBanner`) và `AppShell.tsx` (Mobile Bottom Nav + Desktop Fixed Sidebar + Top Bar)**
- [ ] **Step 4: Implement `layout.tsx` (với no-FOUC theme init script) và 5 trang (`/`, `/map`, `/days`, `/memories`, `/settings`) tối ưu riêng cho Laptop/Desktop lẫn Mobile**
- [ ] **Step 5: Chạy `npm test --workspace=@bnus/web` xác nhận PASS**
- [ ] **Step 6: Commit (`feat(web): build Design System primitives and true responsive 5-tab App Shell`)**

---

### Task 6: Verification, Live Browser Audit (Mobile + Desktop) & Phase 02 Immutable Baseline

**Files:**
- Create: `docs/superpowers/reports/phase02-qa-report.md`

- [ ] **Step 1: Chạy toàn bộ unit tests & production build (`npm test && npm run build`) — xác nhận 0 lỗi**
- [ ] **Step 2: Khởi chạy dev server và kiểm chứng trực tiếp bằng Chrome DevTools trên cả 2 viewport (`390x844` Mobile và `1440x900` Desktop), kiểm tra Light/Dark, VI/EN, 0 console errors, 0 horizontal overflow**
- [ ] **Step 3: Lưu báo cáo kiểm thử `docs/superpowers/reports/phase02-qa-report.md`, commit sạch và tạo git tag bất biến `phase-02-baseline` (theo Mục 15 `specs.md`)**
