# BNUS — Approved Visual & UX Reference Direction (From Project Owner)

**Ngày ghi nhận:** 05/12/2026  
**Nguồn:** 4 ảnh tham khảo do Chủ dự án cung cấp kèm phản hồi trực tiếp sau Phase 02.  
**Nguyên tắc tuyệt đối:** Mọi màn hình đều khoác **100% bảng màu BNUS chính thức** (`#08C9E8` BN Cyan, `#075BEE` BN Blue, `#FF7FA3` Soft Rose, `#152C49` Ink Navy, `#F5F7FC` Cloud, `#0B2E50` Dark Surface), dùng **Lucide Icons**, tối giản hiện đại, **tuyệt đối không sến súa**.

---

## 1. BNUS Together (`Private Space for Love` — Áp dụng vào Home/Together)
- **Avatar cặp đôi** gọn gàng ở đầu trang kèm chỉ số streak/gắn kết tinh tế.
- **Couple Mood (Tâm trạng hiện tại):** 2 thẻ ngang cạnh nhau hiển thị tâm trạng + thời gian cập nhật gần nhất của **Quang Trí (Bryan)** & **Minh Thư (Krystal)** (1 chạm để cập nhật).
- **Couple Stats Bento Grid:**
  - Thẻ lớn: **Số ngày bên nhau (`1.586`)** bấm vào mở `BNUS Days`.
  - Lưới 2×2 bên dưới: **Kỷ niệm đã lưu**, **Quán ngon đã ghim**, **Ghi chú yêu (Love Notes — P1)**, **Nhịp chạm (Love Taps — P1)**.

## 2. BNUS Map (`Phase 06`)
- **Đường nối nét đứt giữa 2 avatar trên bản đồ + huy hiệu khoảng cách trực tiếp** (ví dụ `1.34 km`) tính bằng Haversine.
- **Floating Couple Header** mảnh phía trên bản đồ (tên 2 người + số ngày yêu).
- **Nút nổi góc phải:** Chuyển lớp bản đồ (Light / Dark / Satellite) + Recenter GPS + Full Map.
- **Ghim quán ngon & lọc quán gần vị trí hiện tại + Deeplink Google Maps** (đã chốt ở 6A).
- *(P1 tùy chọn)* Nút gửi tương tác nhẹ (*"Nhớ bạn / Miss you"*) tinh tế, không rối mắt.

## 3. BNUS Days (`Phase 04` — Cải tiến mạnh, LOẠI BỎ kiểu sến súa)
- **KHÔNG áp dụng từ ảnh mẫu:** Không nền hoa, không font thư pháp, không thanh gradient cầu vồng lòe loẹt.
- **CHỈ lấy cấu trúc hữu ích & làm lại tối giản cao cấp theo BNUS Design System:**
  - Chuyển đổi mượt giữa **Tổng số ngày (`1.586 ngày`)** và **Chi tiết (`Năm : Tháng : Tuần : Ngày`)** bằng 4 ô số tinh gọn.
  - **Danh sách Cột mốc (Milestones)** sạch sẽ, đồng bộ 1 tông màu Cyan–Blue–Rose tinh tế, có đếm ngược số ngày + huy hiệu nhắc Push & Email + quy tắc sửa ngày 2 chiều (2A).

## 4. BNUS Memories (`Phase 05`)
- **Bộ lọc người đăng ngay dưới tiêu đề:** `Tất cả` | `Của Trí (Bryan)` | `Của Thư (Krystal)`.
- **Nút chuyển bố cục `Lưới (Grid)` ↔ `Dòng thời gian (Timeline)`** + nút **`+`** nổi bật ở góc phải.
- **Timeline có đường kẻ dọc mảnh nối từng mốc ngày** (`Hôm nay`, `2 ngày trước`...) với ảnh lớn bo góc rộng, caption sạch sẽ phía dưới — lưu trực tiếp qua **BYO Google Drive (`drive.file`)**.
