# BNUS Phase 06 — BNUS Map (MapLibre GL, 3-Level Consent Location 3A/4A/5A, Distance Line & Saved Food Pins 6A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh **BNUS Map** chạy **MapLibre GL + OpenFreeMap thật (\$0)** hỗ trợ Zoom/Pan/Full Map/Light–Dark, **chia sẻ vị trí tự nguyện 3 mức (`Tắt` mặc định / `Gần đúng ~500m` / `Chính xác GPS`) có Just-in-time Consent & không lưu lịch sử (5A)**, **đường nối nét đứt kèm khoảng cách trực tiếp giữa 2 avatar** (theo ảnh mẫu), và tính năng **Ghim quán ngon, lọc quán đã lưu gần vị trí hiện tại + Deeplink chỉ đường Google Maps (6A)**.

**Architecture:** Mở rộng `@bnus/core` với các hàm pure geo/privacy (`obfuscateCoordinates`, `isLocationStale`, `parseGoogleMapsCoords`, `buildGoogleMapsDirectionsUrl`). Tạo migration `supabase/migrations/0004_phase06_map_location_places.sql` (bảng `location_shares` 1 dòng/user không lưu lịch sử + `saved_places`, bật **RLS 100%**). Tạo `MapProvider` (Live + Sandbox + Real Browser Geolocation API) và component `BnusMapCanvas` dùng `maplibre-gl` (load dynamic client-side không lỗi SSR).

**Tech Stack:** `maplibre-gl`, OpenFreeMap vector tiles (Light Positron / Dark), Browser Geolocation API, PostgreSQL RLS, Next.js 15 App Router, TypeScript 5, Vitest, React Testing Library.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md) · [`design-system/bnus/REFERENCE_DIRECTION.md`](../../../design-system/bnus/REFERENCE_DIRECTION.md) · [`specs.md`](../../../specs.md) (Mục 5.1, 8, 12, 13)

## Global Constraints
- **Consent-First Privacy (`3A / 5A / specs.md` 5.1):** Chia sẻ vị trí **mặc định TẮT**; lần đầu bật phải qua **Just-in-time Consent Modal** giải thích rõ ai xem được & quyền tắt đơn phương bất kỳ lúc nào; tắt là **xóa `lat/lng` ngay lập tức**, không lưu lịch sử di chuyển.
- **Approximate Precision Privacy (`3A`):** Khi chọn `Gần đúng (~500m)`, tọa độ phải được làm mờ (`obfuscateCoordinates`) **trước khi gửi lên server**, không lưu tọa độ GPS chính xác.
- **Live vs Stale Distinction (`4A / specs.md` 5.1):** Quá **30 phút** không có cập nhật mới phải chuyển nhãn sang *"Vị trí gần nhất"* (tuyệt đối không hiển thị dữ liệu cũ như vị trí trực tiếp).
- **Zero-Cost Map & Directions (`6A`):** Dùng **MapLibre GL + OpenFreeMap** (\$0, không cần thẻ visa) và **Google Maps Universal Deeplink** (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`).

## Review Focus
1. **Rò rỉ tọa độ chính xác khi chọn chế độ `Gần đúng`:** `obfuscateCoordinates` phải dịch chuyển tọa độ ngẫu nhiên trong bán kính ~300–600m trước khi lưu → ghim unit test trong Task 1.
2. **Hiển thị nhầm vị trí cũ là "Trực tiếp":** `isLocationStale` phải trả `true` sau 30 phút và UI đổi badge từ `Trực tiếp` sang `Vị trí gần nhất` → ghim unit test trong Task 1 & Task 4.
3. **Crash SSR của `maplibre-gl` trên Next.js build:** `BnusMapCanvas` phải import `maplibre-gl` trong `useEffect` (hoặc `next/dynamic` với `ssr: false`) để `next build` không đụng `window` → xác minh bằng `npm run build` trong Task 5.
4. **Từ chối quyền GPS trình duyệt (`PERMISSION_DENIED`):** Hiển thị thông báo lỗi thân thiện kèm hướng dẫn mở quyền & nút thử lại, không crash bản đồ → xử lý trong Task 3 & Task 4.

---

### Task 1: Geo Privacy, Stale Check & Google Maps URL Helpers trong `@bnus/core`

**Files:**
- Modify: `packages/core/src/geo.ts` (`obfuscateCoordinates`, `isLocationStale`, `parseGoogleMapsCoords`, `buildGoogleMapsDirectionsUrl`)
- Modify: `packages/core/src/index.ts`
- Test: `packages/core/src/__tests__/core.test.ts`

- [ ] **Step 1:** Viết failing unit tests cho `obfuscateCoordinates` (dịch chuyển 150m–800m so với gốc), `isLocationStale` (`< 30p` là `false`, `>= 30p` là `true`), `parseGoogleMapsCoords` (đọc `@10.7289,106.7186` và `q=10.7541,106.6634`), và `buildGoogleMapsDirectionsUrl`.
- [ ] **Step 2:** Chạy `vitest run packages/core` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(core): add approximate coordinate obfuscation, stale check, and Google Maps URL helpers`).

---

### Task 2: SQL Migration `0004_phase06_map_location_places.sql` (`location_shares` 5A + `saved_places` 6A + RLS 100%)

**Files:**
- Create: `supabase/migrations/0004_phase06_map_location_places.sql`
- Modify: `packages/api/src/__tests__/migration.test.ts` (thêm test xác minh RLS 100% cho `location_shares` & `saved_places`, xóa `lat/lng` khi tắt chia sẻ, và không có bảng history)

- [ ] **Step 1:** Viết migration `0004_phase06_map_location_places.sql` với RLS chặt chẽ và RPC `set_location_sharing(target_space_id, precision, lat, lng)` (khi `precision = 'off'` tự set `lat = null, lng = null`).
- [ ] **Step 2:** Chạy `vitest run packages/api` xác nhận PASS → Commit (`feat(db): add Phase 06 migration for 5A location_shares and 6A saved_places with RLS`).

---

### Task 3: `MapProvider`, Cài đặt `maplibre-gl`, `BnusMapCanvas` & Bổ sung i18n VI/EN

**Files:**
- Modify: `apps/web/package.json` (thêm `maplibre-gl`)
- Modify: `packages/i18n/src/locales/vi.ts` & `en.ts` (key cho Just-in-time Consent, Full Map, Recenter GPS, Ghim quán mới, lọc Muốn thử / Đã ăn, lỗi GPS)
- Create: `apps/web/src/providers/MapProvider.tsx` (quản lý 3 mức vị trí, Consent, Browser Geolocation, danh sách `saved_places`, khoảng cách Haversine 2 người)
- Create: `apps/web/src/components/map/BnusMapCanvas.tsx` (bản đồ MapLibre GL thật, Zoom/Pan/Full Map/Light–Dark, **đường nối nét đứt + huy hiệu khoảng cách giữa 2 avatar**, ghim quán ngon có thể bấm)
- Modify: `apps/web/src/app/layout.tsx` (bọc `MapProvider`)

- [ ] **Step 1:** Cài `maplibre-gl` vào `apps/web`, cập nhật từ điển VI/EN & xác nhận key parity PASS.
- [ ] **Step 2:** Implement `MapProvider.tsx` và `BnusMapCanvas.tsx` → Commit (`feat(map): integrate MapLibre GL canvas, partner distance line, and MapProvider`).

---

### Task 4: Hoàn thiện Trang `/map` (Desktop Split-Screen + Consent Modal + Ghim quán mới + Deeplink Google Maps) & Đồng bộ Stats lên `/`

**Files:**
- Modify: `apps/web/src/app/map/page.tsx` (Split-Screen Desktop 380px + Full-height MapLibre Canvas, Consent Modal trước khi bật lần đầu, nút Cập nhật GPS thật, Bộ lọc & Form **"+ Ghim quán mới"** hỗ trợ dán link Google Maps, Floating Detail Card + Deeplink Google Maps)
- Modify: `apps/web/src/app/page.tsx` (đồng bộ trạng thái chia sẻ vị trí & số lượng quán đã ghim từ `MapProvider`)
- Test: `apps/web/src/app/map/__tests__/MapPage.test.tsx`

- [ ] **Step 1:** Viết failing component tests cho `/map` (mặc định `Tắt`, bấm `Gần đúng` mở Consent Modal, xác nhận Consent chuyển sang `Gần đúng`, thêm quán ngon mới và kiểm tra link chỉ đường Google Maps đúng tọa độ).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement `/map` & cập nhật `/` → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(map): complete BNUS Map page with 3-level consent, food pinning, nearby Haversine filter, and Google Maps deeplink`).

---

### Task 5: Full Verification, Live Server Reload & Khóa `phase-06-baseline`

**Files:**
- Create: `docs/superpowers/reports/phase06-qa-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run typecheck && npm run build` xác nhận 0 lỗi (đặc biệt xác nhận `maplibre-gl` build SSR sạch sẽ).
- [ ] **Step 2:** Khởi chạy lại live server `http://localhost:3050`, xác minh HTTP 200 trên `/map`, lưu `phase06-qa-report.md`, commit & tạo tag bất biến **`phase-06-baseline`**.
