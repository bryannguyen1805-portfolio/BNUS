# BNUS — MVP Release Candidate 1 (`phase-07-mvp-rc1`) Acceptance Report

**Dự án:** `bnus.` — *Just us, always.*  
**Ngày hoàn tất MVP (7/7 Phases):** 05/12/2026  
**Đội ngũ thực thi:** BGroup-CEO (`00_dieu_phoi`) + 8 Agents BStudio (`bs_director`, `bs_uiux`, `bs_content_seo`, `bs_frontend`, `bs_mobile`, `bs_backend`, `bs_qa_devops`, `bs_sec_privacy`)

---

## 1. Tổng kết Kiểm thử & Build (100% PASS)
- **Shared Packages Unit Tests (`packages/*`):** **8/8 suites, 37/37 tests PASS** (`@bnus/design-tokens`, `@bnus/i18n`, `@bnus/core`, `@bnus/api`, `@bnus/storage-adapter` + SQL RLS security invariants cho toàn bộ 5 migrations `0001` → `0005`).
- **Web App Component Tests (`apps/web`):** **9/9 suites, 16/16 tests PASS** (Tổng toàn dự án: **17/17 suites, 53/53 tests PASS**).
- **TypeScript Strict Typecheck:** **0 errors**.
- **Next.js Production Build:** **20/20 routes built** (~103–189 kB First Load JS).
- **Security Headers & Live HTTP Audit:** 100% routes trả về `HTTP 200 OK`, kèm `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy`.

---

## 2. Đối chiếu 100% Tiêu chí Nghiệm thu MVP (`specs.md` Mục 13 & 16)
- [x] **Tài khoản & Kết nối (Phase 03):** Email + Mật khẩu xác minh email (1B), Quên/Đặt lại mật khẩu, Tìm chính xác Username (Anti-Enumeration, không lộ email), Mã mời 8 ký tự 24h (`BNUS-XXXX-XXXX`), xác nhận 2 chiều & RLS 100%, Vòng đời 9A (30d archive + 14d deletion recovery).
- [x] **BNUS Together & BNUS Days (Phase 04):** Bộ đếm ngày yêu chuẩn `Asia/Ho_Chi_Minh` (`Tổng ngày` ↔ `Năm · Tháng · Tuần · Ngày` tối giản không sến), Auto Milestones 100-ngày & kỷ niệm năm, Đề xuất đổi ngày 2 chiều 2A, Couple Mood 6 trạng thái Lucide, Avatar ảnh mặt thật đồng bộ `Together / Days / Map`.
- [x] **BNUS Memories (Phase 05):** Album chứa nhiều ảnh xếp theo dòng thời gian, Thêm ảnh vào Album, Lightbox Trước/Sau, Bộ lọc `Tất cả / Của Trí / Của Thư / Riêng tư`, Upload giữ nguyên ảnh gốc trên BYO Google Drive (`drive.file`, chia sẻ riêng tư 1–1), Retry giữ nguyên caption, Author-only Delete.
- [x] **BNUS Map (Phase 06):** MapLibre GL + OpenFreeMap thật (\$0, Zoom/Pan/Full Map/Light–Dark), mặc định TẮT + Just-in-time Consent, 3 mức `Tắt / Gần đúng ~500m / Chính xác GPS`, không lưu lịch sử 5A, phân biệt Live vs Stale (>30p), Toggle tùy chọn Đường nối khoảng cách khi cả 2 bật, Ghim quán ngon gần đây + Click bản đồ thả ghim + `/api/places/resolve-link` chống SSRF + Deeplink Google Maps.
- [x] **Thông báo 8A+, Pháp lý 12A & PWA (Phase 07):** Lock-screen safe payload, nhắc kỷ niệm 7d/1d/0d (Push + Email Resend hook), Service Worker `/sw.js`, Privacy Policy & Terms v1.0 song ngữ VI/EN (Nghị định 13/2023), hướng dẫn Deploy Production \$0/tháng (`docs/DEPLOY_GUIDE.md`).

---

## 3. Chuỗi Backup Bất biến (Mục 15 `specs.md`)
`phase-01-baseline` → `phase-02-baseline` → `phase-03-baseline` → `phase-04-baseline` → `phase-05-baseline` → `phase-06-baseline` → **`phase-07-mvp-rc1`**
