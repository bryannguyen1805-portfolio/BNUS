# BNUS — Phase 01 Approved Design Document

**Dự án:** `bnus.` — *Just us, always.*  
**Thương hiệu chủ quản:** Bryan Nguyen (BN)  
**Ngày chốt Phase 01:** 05/12/2026  
**Đơn vị thực thi:** BStudio (8 Agents: `bs_director`, `bs_uiux`, `bs_content_seo`, `bs_frontend`, `bs_mobile`, `bs_backend`, `bs_qa_devops`, `bs_sec_privacy`)  
**Cơ sở:** [`specs.md`](../../../specs.md) (v1.0) & Interactive UX Prototype [`prototypes/phase01-ux-prototype.html`](../../../prototypes/phase01-ux-prototype.html)

---

## 1. Mục tiêu & Nguyên tắc Cốt lõi
- **Nguyên tắc sản phẩm:** *Ưu tiên Couple trước — mở rộng Friends sau.*
- **Mục tiêu MVP:** Không gian riêng tư ấm áp, hiện đại, đáng tin cậy cho hai người (khởi đầu với Quang Trí / Bryan & Minh Thư / Krystal và nhóm bạn thân), đồng bộ dữ liệu đa nền tảng (**Web PWA trước trong 3–6 tháng đầu → đóng gói đồng bộ Android + iOS sau 3–6 tháng**).
- **Non-goals trong MVP:** Không làm tính năng mạng xã hội/nhóm bạn đông người, không lưu lịch sử di chuyển chi tiết, không gắn cổng thanh toán IAP ở MVP, không dùng AI vẽ lại biểu tượng monogram BN gốc.

---

## 2. Toàn bộ 12 Quyết định đã được Chủ dự án Chốt (Mục 14 `specs.md`)

| # | Hạng mục | Quyết định chính thức |
| :-: | :--- | :--- |
| 1 | **Xác thực** | **1B** — Email + Mật khẩu (bắt buộc xác minh email + quên mật khẩu). Thiết kế Auth chuẩn `user_id` hỗ trợ Account Linking để mở thêm Google Sign-In & Sign in with Apple khi lên iOS. |
| 2 | **Ngày bắt đầu yêu** | **2A** — Cả hai đều có thể đề xuất thiết lập/chỉnh sửa, nhưng cần đối phương xác nhận 2 chiều (Đồng ý / Từ chối) mới cập nhật chính thức. |
| 3 | **Độ chính xác vị trí** | **3A** — Mỗi người tự kiểm soát 3 mức cá nhân: `Tắt (mặc định)` / `Gần đúng (~500m–1km)` / `Chính xác (GPS)`. |
| 4 | **Cơ chế cập nhật vị trí** | **4A** — Web App: cập nhật khi đang mở app + nút *"Cập nhật ngay"*; Mobile (Android/iOS sau này): hỗ trợ thêm cập nhật nền tiết kiệm pin khi di chuyển >100–200m khi được cấp quyền. Sau 30 phút không có tín hiệu mới tự chuyển nhãn *"Vị trí gần nhất"*. |
| 5 | **Lưu trữ vị trí** | **5A** — Không lưu lịch sử vị trí; chỉ giữ 1 bản ghi `last_known_location` + `updated_at`, ghi đè khi cập nhật mới, ẩn/xóa ngay khi tắt chia sẻ. |
| 6 | **Nhà cung cấp bản đồ** | **6A** — **MapLibre GL + OpenFreeMap/MapTiler** (\$0, hỗ trợ Light/Dark, Zoom/Pan/Full Map). Tích hợp ngay **Ghim quán ngon, lọc quán đã lưu gần vị trí hiện tại (Haversine/PostGIS) & Deeplink chỉ đường sang Google Maps** trong Phase 06. |
| 7 | **Lưu trữ hình ảnh** | **7C-BYO** — **BYO Google Drive** qua Storage Adapter tách rời, quyền tối thiểu `drive.file` (chỉ thấy file do BNUS tạo). Tự động nén WebP (~400–600 KB), giới hạn 10 MB/ảnh gốc, tối đa 5 ảnh/kỷ niệm. |
| 8 | **Thông báo** | **8A+** — **Web Push (VAPID)** + **Expo Push/FCM** (khi lên Mobile) **kết hợp Email nhắc ngày kỷ niệm** (7 ngày, 1 ngày, đúng ngày). Màn hình khóa mặc định ẩn nội dung nhạy cảm. |
| 9 | **Vòng đời tài khoản** | **9A** — Rời Couple Space: ngắt chia sẻ vị trí ngay, chuyển `Archived (Chỉ đọc)` 30 ngày để sao lưu, sau đó xóa metadata (ảnh gốc trên BYO Drive thuộc chính chủ Drive). Xóa tài khoản: ẩn ngay + chờ khôi phục 14 ngày rồi xóa cứng. |
| 10 | **Mô hình thu phí** | **10A** — Miễn phí 100% ở MVP, đặt sẵn trường `plan_tier` trong Database để sẵn sàng mở Freemium sau này. |
| 11 | **Phát hành** | **11B** — Tập trung **Responsive Web App (PWA)** hoàn chỉnh cho 3–6 tháng đầu; sau 3–6 tháng đóng gói đồng bộ **Android + iOS** một lượt. |
| 12 | **Pháp lý & Tuân thủ** | **12A** — Soạn bộ Privacy Policy + Terms song ngữ VI/EN (chuẩn Nghị định 13/2023/NĐ-CP & Google Drive OAuth) kèm Just-in-time Consent ngay từ MVP; bổ sung hồ sơ App Store/Play khi lên Store. |

---

## 3. Kiến trúc Kỹ thuật đã Chốt — Kiến trúc A (Turborepo Monorepo)

### Các phương án đã cân nhắc
- **Kiến trúc A (Đã chọn):** Monorepo Turborepo (`apps/web` Next.js PWA cho 3–6 tháng đầu + Shared Packages `@bnus/core`, `@bnus/i18n`, `@bnus/storage-adapter`, `@bnus/api` + Supabase Auth/PostgreSQL RLS/Realtime + MapLibre GL). Sau 3–6 tháng gắn thêm `apps/mobile` (Expo React Native) tái sử dụng 100% Backend & Shared Packages. Chi phí vận hành MVP: **\$0/tháng**.
- **Kiến trúc B (Loại):** Expo Universal App — web bundle nặng và kém mượt trên Safari PWA trong 3–6 tháng đầu.
- **Kiến trúc C (Loại):** Flutter + Firebase — Flutter Web kém tự nhiên trên trình duyệt di động/desktop và khó kiểm soát quan hệ phức tạp hơn PostgreSQL RLS.

### Cấu trúc Monorepo Chuẩn
```text
BNUS/
├── apps/
│   └── web/                    # Next.js App Router + PWA (Phase 02–07)
├── packages/
│   ├── core/                   # Domain types, date/distance helpers, validators
│   ├── i18n/                   # Từ điển song ngữ VI / EN & formatter
│   ├── design-tokens/          # Brand tokens (Cyan–Blue + Light/Dark themes)
│   └── storage-adapter/        # Giao diện lưu ảnh tách rời (Phase 05: BYO Google Drive)
├── docs/superpowers/
│   ├── specs/                  # Design Docs theo từng Phase
│   └── plans/                  # Implementation Plans theo từng Phase
└── prototypes/                 # UX Prototype tham khảo Phase 01
```

---

## 4. Information Architecture & Trải nghiệm Đa thiết bị
- **5 Tab chính:** `Together` (Home), `Map`, `Days`, `Memories`, `Settings`.
- **Thiết kế tối ưu riêng cho từng kích thước màn hình (không kéo giãn Mobile thành Desktop):**
  - **Mobile (`< 768px`):** Bottom Tab Navigation, bố cục 1 cột chạm ngón tay thuận tiện, bottom sheet cho chi tiết quán/modal.
  - **Desktop / Laptop (`>= 1024px`):** Sidebar trái cố định kèm Couple Mini Status, bố cục đa cột chuyên biệt (*Together Bento Dashboard 7/5*, *Map Split-Screen 380px + Full-height MapLibre + Floating Detail Card*, *Days 2 cột*, *Memories Gallery 3 cột*, *Settings 2 cột*).
- **Trạng thái bắt buộc:** Empty/Unpaired, Pending Invite, Location Off/Live/Stale/No-GPS, Upload Error + Retry, Destructive Confirmations.
- **Yêu cầu Brand Phase 02:** Chờ Chủ dự án cung cấp file **Logo monogram BN gốc** (PNG nền trong suốt / SVG) để tích hợp chuẩn vào `apps/web/public/brand/`.
