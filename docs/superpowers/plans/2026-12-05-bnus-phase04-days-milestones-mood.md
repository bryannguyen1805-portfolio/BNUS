# BNUS Phase 04 — BNUS Days (2A Two-Way Start Date, Clean Duration Counter, Milestones) & Together Mood/Stats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (Native mode) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hoàn chỉnh **BNUS Days** (bộ đếm chuyển đổi mượt `Tổng số ngày` ↔ `Năm : Tháng : Tuần : Ngày` tối giản sang trọng, quy tắc **2A đề xuất & xác nhận 2 chiều** cho ngày bắt đầu yêu, thêm/sửa/xóa cột mốc & đếm ngược nhất quán theo múi giờ) và nâng cấp **BNUS Together** với **Couple Mood** + **Couple Stats Bento** theo đúng [`REFERENCE_DIRECTION.md`](../../../design-system/bnus/REFERENCE_DIRECTION.md).

**Architecture:** Mở rộng `@bnus/core` với hàm tính khoảng thời gian `calculateRelationshipBreakdown(startIso, refIso)` (`years`, `months`, `weeks`, `days`, `totalDays`) và `daysUntilNextOccurrence(isoDate, recurring, refIso)`. Tạo migration `supabase/migrations/0002_phase04_days_milestones_mood.sql` (bảng `milestones`, `start_date_proposals`, `couple_moods` bật **RLS 100%**) và `CoupleDataProvider` hỗ trợ song song **Live Supabase Mode** & **Interactive Local Sandbox Mode**.

**Tech Stack:** PostgreSQL RLS (Supabase), TypeScript 5, Next.js 15 App Router, Tailwind CSS 4, Lucide Icons, Vitest, React Testing Library.

**Spec:** [`docs/superpowers/specs/2026-12-05-bnus-phase01-design.md`](../specs/2026-12-05-bnus-phase01-design.md) & [`design-system/bnus/REFERENCE_DIRECTION.md`](../../../design-system/bnus/REFERENCE_DIRECTION.md)

## Global Constraints
- **No Cheesy UI (`Phase 02 Feedback`):** Tuyệt đối không dùng nền hoa, font thư pháp hay thanh cầu vồng lòe loẹt ở `BNUS Days`. Giữ 100% bảng màu BNUS (`#08C9E8`, `#075BEE`, `#FF7FA3`, `#152C49`, `#F5F7FC`, `#0B2E50`) + Lucide Icons.
- **Two-Way Confirmation (`2A`):** Mọi thay đổi `relationship_start_date` sau lần thiết lập đầu phải tạo `start_date_proposals` ở trạng thái `pending` và chỉ cập nhật khi đối phương bấm **Đồng ý (Accept)**; người gửi có thể **Hủy đề xuất**, đối phương có thể **Từ chối (Decline)**.
- **Timezone Consistency (`specs.md` 5.2):** Tính số ngày & đếm ngược cột mốc theo ngày lịch chuẩn (`YYYY-MM-DD`, UTC midnight calendar diff) để hai người ở bất kỳ múi giờ nào vẫn thấy cùng một con số.
- **RLS 100%:** Chỉ thành viên `active` trong cùng `Couple Space` mới được đọc/ghi `milestones`, `start_date_proposals` và `couple_moods`.

## Review Focus
1. **Năm nhuận (29/02) & ngày kỷ niệm lặp lại hằng năm:** `daysUntilNextOccurrence` phải tính đúng khi ngày đã qua trong năm hiện tại (tự nhảy sang năm sau) và không bị âm → ghim unit test trong Task 1.
2. **Tự duyệt đề xuất đổi ngày của chính mình:** RLS / RPC `respond_start_date_proposal` phải chặn `proposed_by = auth.uid()` tự bấm Accept (trừ nút giả lập đối phương chỉ hiện ở Local Sandbox Mode) → ghim test trong Task 2.
3. **Ngày bắt đầu ở tương lai:** Validator chặn đề xuất ngày bắt đầu yêu nhau ở tương lai → ghim test trong Task 1.
4. **Hành động xóa cột mốc:** Yêu cầu xác nhận nhanh hoặc undo rõ ràng, không xóa nhầm → kiểm tra trong Task 4.

---

### Task 1: Pure Date Breakdown & Milestone Countdown Engine trong `@bnus/core`

**Files:**
- Modify: `packages/core/src/date.ts` (`calculateRelationshipBreakdown`, `daysUntilNextOccurrence`, `isValidStartDate`)
- Modify: `packages/core/src/types.ts` (`Milestone`, `StartDateProposal`, `CoupleMood`, `MoodOption`)
- Modify: `packages/core/src/index.ts`
- Test: `packages/core/src/__tests__/core.test.ts`

- [ ] **Step 1:** Viết failing unit tests cho `calculateRelationshipBreakdown('2022-08-02', '2026-12-05')` (ra `totalDays: 1586`, `years: 4`, `months: 4`, `weeks: 0`, `days: 3`), `daysUntilNextOccurrence` (recurring annual vs one-time), và `isValidStartDate` (chặn ngày tương lai).
- [ ] **Step 2:** Chạy `vitest run packages/core` xác nhận FAIL → Implement → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(core): add relationship breakdown, recurring milestone countdown, and Phase 04 types`).

---

### Task 2: SQL Migration 0002 (`milestones`, `start_date_proposals`, `couple_moods` + RLS + 2A RPCs)

**Files:**
- Create: `supabase/migrations/0002_phase04_days_milestones_mood.sql`
- Modify: `packages/api/src/__tests__/migration.test.ts` (thêm test xác minh RLS 100% cho 3 bảng mới & ràng buộc `proposed_by <> auth.uid()` khi approve)

- [ ] **Step 1:** Tạo migration `0002_phase04_days_milestones_mood.sql` với RLS đầy đủ và RPC `propose_start_date(space_id, new_date)` + `respond_start_date_proposal(proposal_id, decision)`.
- [ ] **Step 2:** Chạy `vitest run packages/api` xác nhận PASS → Commit (`feat(db): add Phase 04 migration for milestones, 2A date proposals, and couple moods`).

---

### Task 3: `CoupleDataProvider` (Live Supabase + Interactive Local Sandbox) & Bổ sung i18n VI/EN

**Files:**
- Modify: `packages/i18n/src/locales/vi.ts` & `en.ts` (thêm key cho `Năm/Tháng/Tuần/Ngày`, đề xuất 2A, thêm/xóa cột mốc, Couple Mood & Stats)
- Create: `apps/web/src/providers/CoupleDataProvider.tsx`
- Modify: `apps/web/src/app/layout.tsx` (bọc `CoupleDataProvider`)

- [ ] **Step 1:** Cập nhật từ điển VI/EN & chạy `vitest run packages/i18n` xác nhận 100% key parity PASS.
- [ ] **Step 2:** Implement `CoupleDataProvider` (persist `localStorage` ở Sandbox Mode, đồng bộ Supabase ở Live Mode).
- [ ] **Step 3:** Commit (`feat(web): add CoupleDataProvider and Phase 04 bilingual keys`).

---

### Task 4: Nâng cấp UI `BNUS Days` (`/days`) & `BNUS Together` (`/`) theo `REFERENCE_DIRECTION.md`

**Files:**
- Modify: `apps/web/src/app/days/page.tsx` (Toggle `Tổng ngày` ↔ `Năm : Tháng : Tuần : Ngày` tối giản sang trọng, Form đề xuất đổi ngày 2 chiều `2A` + Pending banner, Form thêm/xóa cột mốc lặp lại hằng năm hoặc 1 lần)
- Modify: `apps/web/src/app/page.tsx` (Nâng cấp `Together` với **Couple Mood 1 chạm** cho Quang Trí & Minh Thư + **Couple Stats Bento 2×2** sống động theo dữ liệu thật từ `CoupleDataProvider`)
- Test: `apps/web/src/app/days/__tests__/DaysPage.test.tsx`

- [ ] **Step 1:** Viết failing component tests cho `/days` (chuyển đổi hiển thị `1,586` ↔ `4 Năm / 4 Tháng`, gửi đề xuất đổi ngày 2A, thêm cột mốc mới).
- [ ] **Step 2:** Chạy `npm test --workspace=@bnus/web` xác nhận FAIL → Implement `/days` & nâng cấp `/` → Chạy lại xác nhận PASS.
- [ ] **Step 3:** Commit (`feat(days): implement clean BNUS Days counter, 2A date confirmation, milestones, and Together Mood/Stats`).

---

### Task 5: Full Verification, Live Server Reload & Khóa `phase-04-baseline`

**Files:**
- Create: `docs/superpowers/reports/phase04-qa-report.md`

- [ ] **Step 1:** Chạy `npm test && npm run typecheck && npm run build` xác nhận 0 lỗi.
- [ ] **Step 2:** Khởi chạy lại live server `http://localhost:3050`, xác minh HTTP 200 trên `/` và `/days`, lưu `phase04-qa-report.md`, commit & tạo tag bất biến **`phase-04-baseline`**.
