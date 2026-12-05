# BNUS Phase 05 — BNUS Memories, BYO Google Drive Adapter (7C-BYO), Client WebP Compression & Vertical Timeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh **BNUS Memories** với kiến trúc tách biệt **Storage Adapter (`@bnus/storage-adapter`)** hỗ trợ **BYO Google Drive (`drive.file` scope — \$0 lưu trữ)**, tự động nén ảnh WebP phía client (~400 KB), kiểm soát giới hạn tải lên (10 MB/ảnh gốc, tối đa 5 ảnh/kỷ niệm), xử lý lỗi + nút **Thử lại (Retry)** giữ nguyên caption, phân biệt rõ kỷ niệm **Chung (Shared)** vs **Riêng tư (Private)**, và giao diện chuẩn ảnh mẫu (*Where memories live*: bộ lọc `Tất cả / Của Trí / Của Thư`, chuyển đổi `Timeline đường kẻ dọc` ↔ `Lưới Grid`).

**Architecture:** Tạo shared package `packages/storage-adapter` (`@bnus/storage-adapter`) chứa validator file, bộ nén ảnh WebP client-side, `ByoGoogleDriveAdapter` (Google Identity Services + Drive v3 `drive.file` scope) và `LocalSandboxStorageAdapter` (cho phép chọn ảnh thật từ máy tính/điện thoại và lưu cục bộ trong trình duyệt khi chưa gắn `NEXT_PUBLIC_GOOGLE_CLIENT_ID`). Tạo migration `supabase/migrations/0003_phase05_memories_drive.sql` tách `memories`, `memory_media`, `space_storage_configs` với **RLS 100%**.

**Tech Stack:** `@bnus/storage-adapter`, Google Drive API v3 (`drive.file` scope), Canvas WebP Compression, PostgreSQL RLS, Next.js 15 App Router, TypeScript 5, Vitest, React Testing Library.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-05-12) · [`design-system/bnus/REFERENCE_DIRECTION.md`](../../../design-system/bnus/REFERENCE_DIRECTION.md) · [`specs.md`](../../../specs.md) (Mục 5.3, 10, 12, 13)

## Global Constraints
- **Minimal Drive Scope (`7C-BYO`):** Chỉ xin quyền `https://www.googleapis.com/auth/drive.file` — BNUS chỉ tạo và đọc đúng các file ảnh trong thư mục `BNUS Memories`, tuyệt đối không yêu cầu quyền đọc toàn bộ Drive cá nhân.
- **Upload Limits (`7C-BYO`):** Định dạng hợp lệ: `JPEG / PNG / WebP / HEIC`; tối đa **10 MB/ảnh gốc**; tối đa **5 ảnh/kỷ niệm**.
- **Shared vs Private (`specs.md` 5.3):** Mỗi kỷ niệm có nhãn & RLS rõ ràng: `shared` (cả 2 thành viên Couple Space xem được) hoặc `private` (chỉ chính tác giả xem được).
- **Resilient Upload UX (`specs.md` 12 & 13):** Có trạng thái tải lên, thông báo lỗi rõ ràng và nút **Thử lại (Retry)** mà **không làm mất tiêu đề/caption đã gõ**.
- **Media/Metadata Separation (`specs.md` 10):** File ảnh lưu trên BYO Google Drive; Database chỉ lưu metadata và `drive_file_id`.

## Review Focus
1. **Rò rỉ kỷ niệm `private` sang đối phương:** Policy RLS bảng `memories` phải kiểm tra `(visibility = 'shared' AND is_active_member) OR (visibility = 'private' AND author_id = auth.uid())` → ghim test trong Task 1.
2. **Upload quá dung lượng (>10 MB) hoặc quá 5 ảnh hoặc sai định dạng (`.exe`, `.pdf`):** Validator chặn ngay phía client trước khi nén/gọi Drive API → ghim unit test trong Task 2.
3. **Mất caption khi mạng rớt lúc tải ảnh:** Khi upload gặp lỗi, form giữ nguyên `title`, `caption`, `files` và hiện nút **Thử lại (Retry)** → ghim component test trong Task 4.
4. **Quota `localStorage` ở Sandbox Mode:** Nếu người dùng up ảnh thật nhiều MB ở chế độ Local Sandbox, phải thu nhỏ thumbnail hợp lý và bắt lỗi `QuotaExceededError` êm ái không crash app → xử lý trong Task 3.

---

### Task 1: SQL Migration `0003_phase05_memories_drive.sql` (`memories`, `memory_media`, `space_storage_configs` + RLS 100%)

**Files:**
- Create: `supabase/migrations/0003_phase05_memories_drive.sql`
- Modify: `packages/api/src/__tests__/migration.test.ts` (thêm test xác minh RLS cho 3 bảng Phase 05 & tách riêng quyền đọc `private` chỉ cho `author_id = auth.uid()`)

- [ ] **Step 1:** Viết migration SQL `0003_phase05_memories_drive.sql` với RLS chặt chẽ cho `shared` vs `private` và tách `memory_media` khỏi `memories`.
- [ ] **Step 2:** Chạy `vitest run packages/api` xác nhận PASS → Commit (`feat(db): add Phase 05 migration for memories, memory_media, and BYO Drive config with RLS`).

---

### Task 2: Tạo Package Dùng chung `@bnus/storage-adapter` (Validators, WebP Compression & BYO Google Drive Adapter)

**Files:**
- Create: `packages/storage-adapter/package.json`
- Create: `packages/storage-adapter/src/validators.ts` (`validateImageBatch`, `ALLOWED_IMAGE_MIMES`, `MAX_FILE_BYTES`, `MAX_FILES_PER_MEMORY`)
- Create: `packages/storage-adapter/src/googleDrive.ts` (`DRIVE_MINIMAL_SCOPE`, `ByoGoogleDriveAdapter`, `buildDriveMultipartBody`)
- Create: `packages/storage-adapter/src/index.ts`
- Test: `packages/storage-adapter/src/__tests__/storage.test.ts`

- [ ] **Step 1:** Viết failing tests cho `validateImageBatch` (chấp nhận JPEG/PNG/WebP/HEIC <= 10 MB, <= 5 ảnh; chặn > 10 MB, > 5 ảnh, chặn PDF/EXE) và xác minh `DRIVE_MINIMAL_SCOPE === 'https://www.googleapis.com/auth/drive.file'`.
- [ ] **Step 2:** Chạy `vitest run packages/storage-adapter` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(storage): create @bnus/storage-adapter with upload validation and BYO Google Drive drive.file adapter`).

---

### Task 3: `MemoriesProvider` (Live BYO Drive + Local Sandbox) & Bổ sung i18n VI/EN

**Files:**
- Modify: `packages/i18n/src/locales/vi.ts` & `en.ts` (bổ sung key cho filter `Tất cả / Của Trí / Của Thư / Riêng tư`, `Lưới / Dòng thời gian`, upload/retry, xóa kỷ niệm, kết nối BYO Drive)
- Modify: `apps/web/.env.local.example` (thêm `NEXT_PUBLIC_GOOGLE_CLIENT_ID=`)
- Create: `apps/web/src/providers/MemoriesProvider.tsx` (hỗ trợ upload ảnh thật từ máy, giả lập lỗi mạng + retry, xóa kỷ niệm, filter theo tác giả/visibility, đồng bộ số đếm sang `Together`)
- Modify: `apps/web/src/app/layout.tsx` (bọc `MemoriesProvider`)

- [ ] **Step 1:** Cập nhật từ điển VI/EN & chạy `vitest run packages/i18n` xác nhận 100% key parity PASS.
- [ ] **Step 2:** Implement `MemoriesProvider` & gắn vào `layout.tsx`.
- [ ] **Step 3:** Commit (`feat(web): add MemoriesProvider with BYO Drive state, upload retry, and VI/EN keys`).

---

### Task 4: Giao diện `/memories` chuẩn *Where memories live* (Filter Tác giả + Vertical Timeline + Grid + Upload Modal + Lightbox) & Cập nhật Stats trên `/`

**Files:**
- Modify: `apps/web/src/app/memories/page.tsx` (Header + Bộ lọc `Tất cả / Của Trí / Của Thư / Riêng tư`, Toggle `Dòng thời gian dọc` ↔ `Lưới 3 cột`, Modal đăng kỷ niệm với chọn file thật + Shared/Private toggle + Retry khi lỗi, Lightbox xem ảnh lớn & xóa có xác nhận)
- Modify: `apps/web/src/app/page.tsx` (đồng bộ số lượng kỷ niệm & 2 kỷ niệm mới nhất từ `MemoriesProvider`)
- Test: `apps/web/src/app/memories/__tests__/MemoriesPage.test.tsx`

- [ ] **Step 1:** Viết failing component tests cho `/memories` (lọc theo tác giả `Của Minh Thư`, chuyển `Timeline` ↔ `Grid`, đăng kỷ niệm mới thành công, và thử lỗi upload → giữ nguyên caption + bấm `Thử lại`).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement `/memories` & cập nhật `/` → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(memories): build vertical timeline, author filters, BYO Drive upload/retry, and lightbox`).

---

### Task 5: Full Verification, Live Server Reload & Khóa `phase-05-baseline`

**Files:**
- Create: `docs/superpowers/reports/phase05-qa-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run typecheck && npm run build` xác nhận 0 lỗi.
- [ ] **Step 2:** Khởi động lại live server `http://localhost:3050`, xác minh HTTP 200 trên `/memories`, lưu `phase05-qa-report.md`, commit & tạo tag bất biến **`phase-05-baseline`**.
