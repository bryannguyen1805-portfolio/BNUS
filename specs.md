# BNUS --- TÀI LIỆU ĐẶC TẢ SẢN PHẨM VÀ YÊU CẦU ỨNG DỤNG

**Dự án:** BNUS  
**Thương hiệu chủ quản:** Bryan Nguyen (BN)  
**Loại sản phẩm:** Ứng dụng kết nối cặp đôi, chia sẻ vị trí và lưu giữ kỷ niệm  
**Slogan dự kiến:** *Just us, always.*  
**Tên tài liệu:** Đặc tả sản phẩm (`specs.md`)  
**Phiên bản:** 1.0  
**Trạng thái:** Bản yêu cầu sản phẩm ban đầu --- sẵn sàng cho giai đoạn phân tích UX và kỹ thuật  
**Ngày:** 04/12/2026

---

## 1. Tổng quan sản phẩm

BNUS là ứng dụng riêng tư, ưu tiên trải nghiệm dành cho các cặp đôi. Ứng dụng giúp hai người duy trì kết nối, chủ động chia sẻ vị trí khi có sự đồng ý, kỷ niệm các cột mốc tình yêu, đăng tải hình ảnh và lưu giữ những khoảnh khắc chung trong một không gian riêng.

Đối tượng sử dụng ban đầu là chủ dự án cùng người yêu và nhóm bạn thân. Tuy nhiên, sản phẩm cần được thiết kế với trọng tâm là hai người trong một mối quan hệ; về sau có thể mở rộng cho bạn bè hoặc nhóm nhỏ đáng tin cậy mà không phải thay đổi thương hiệu cốt lõi.

BNUS cần được phát triển trên ba nền tảng:

- **Web App:** Ứng dụng web có giao diện tương thích điện thoại và máy tính.
- **iOS:** Ứng dụng dành cho iPhone và các thiết bị iOS phù hợp.
- **Android:** Ứng dụng dành cho điện thoại Android.

Cả ba nền tảng phải sử dụng chung hệ thống tài khoản và Backend để thông tin hồ sơ, Couple Space, cài đặt và nội dung được phép chia sẻ luôn đồng bộ giữa các thiết bị.

### Nguyên tắc sản phẩm

**Ưu tiên Couple trước --- mở rộng Friends sau.**

Phiên bản đầu tiên phải tập trung giải quyết tốt nhu cầu của hai người. Các tính năng dành cho bạn bè và nhóm chỉ nên triển khai ở giai đoạn mở rộng, không làm loãng trải nghiệm cặp đôi trong MVP.

### Giá trị cốt lõi

BNUS tạo ra một không gian chung, riêng tư để hai người có thể:

- Biết vị trí của nhau khi cả hai chủ động cho phép chia sẻ.
- Theo dõi số ngày yêu nhau và những cột mốc quan trọng.
- Đăng tải, sắp xếp và xem lại hình ảnh, kỷ niệm.
- Tương tác trong không gian Couple Space riêng của hai người.

---

## 2. Thương hiệu và nhận diện

### 2.1. Cấu trúc thương hiệu

- **Thương hiệu chủ quản:** Bryan Nguyen.
- **Biểu tượng thương hiệu mẹ:** Logo monogram BN gốc.
- **Tên sản phẩm:** BNUS.
- **Cách trình bày tên ưu tiên:** `bnus.`
- **Dòng định danh:** Couple.
- **Slogan:** *Just us, always.*

BNUS là một sản phẩm độc lập trong hệ sinh thái Bryan Nguyen. Tên sản phẩm có thể đứng độc lập, nhưng hệ thống nhận diện phải kế thừa biểu tượng BN gốc.

### 2.2. Định hướng thương hiệu

Tính cách thương hiệu cần thể hiện:

- Hiện đại.
- Ấm áp, riêng tư và giàu cảm xúc.
- Cao cấp nhưng thân thiện, dễ tiếp cận.
- Trẻ trung, gần gũi.
- Có yếu tố công nghệ nhưng không lạnh lẽo hoặc quá thiên về phong cách doanh nghiệp.

### 2.3. Yêu cầu nhận diện

- Sử dụng chính xác biểu tượng BN gốc do chủ dự án cung cấp.
- Không tự vẽ lại, diễn giải lại hoặc thay thế biểu tượng BN bằng hình AI tái tạo.
- Kế thừa đặc trưng màu Cyan -- Blue của hệ nhận diện Bryan Nguyen.
- Phát triển kiểu chữ và màu phụ riêng cho BNUS nhưng vẫn đồng bộ với thương hiệu mẹ.
- Có phiên bản Light và Dark.

### 2.4. Bộ tài sản thương hiệu cần có

1. Logo ngang phiên bản Light.
2. Logo ngang phiên bản Dark.
3. App Icon cho iOS và Android.
4. Favicon / biểu tượng BN phiên bản nhỏ.
5. Logo PNG nền trong suốt.
6. Các định dạng ảnh phù hợp để sử dụng trên Web và ứng dụng.
7. File SVG khi artwork gốc có thể được chuyển thành vector chính xác.

**Yêu cầu production:** File BN gốc là nguồn chuẩn duy nhất để kế thừa biểu tượng. Các hình ảnh do AI tạo chỉ được xem là concept tham khảo cho đến khi biểu tượng BN gốc được đưa vào file cuối cùng và đối chiếu để bảo đảm chính xác.

---

## 3. Nền tảng và chiến lược trải nghiệm

### 3.1. Các nền tảng mục tiêu

| Nền tảng | Yêu cầu |
| :--- | :--- |
| Web | Responsive Web App, tối ưu cho trình duyệt điện thoại và máy tính |
| iOS | Trải nghiệm ứng dụng trên iPhone và thiết bị iOS phù hợp |
| Android | Trải nghiệm ứng dụng trên điện thoại Android |

### 3.2. Hệ thống dùng chung

Web, iOS và Android cần dùng chung:

- Danh tính và hệ thống xác thực tài khoản.
- Thông tin hồ sơ người dùng.
- Thành viên Couple Space.
- Ngày bắt đầu mối quan hệ và các cột mốc.
- Memories và album dùng chung.
- Quyền chia sẻ vị trí và trạng thái chia sẻ hiện tại.
- Ngôn ngữ và cài đặt quyền riêng tư.

Người dùng có thể đăng nhập trên thiết bị được hỗ trợ khác và truy cập cùng dữ liệu BNUS mà họ được cấp quyền.

### 3.3. Thiết kế ưu tiên thiết bị di động

Nhu cầu chính là tương tác cá nhân, thường xuyên giữa hai người trên điện thoại. Vì vậy, cần thiết kế theo hướng Mobile-first trước, sau đó mở rộng bố cục cho màn hình máy tính.

Các tính năng quan trọng phải dễ tiếp cận, không yêu cầu người dùng thao tác qua quá nhiều lớp menu.

---

## 4. Người dùng và mô hình kết nối

### 4.1. Mô hình người dùng ban đầu

- Mỗi người có một tài khoản BNUS riêng.
- Hai tài khoản có thể kết nối trong một Couple Space.
- Couple Space là không gian riêng được chia sẻ giữa hai thành viên đã xác nhận kết nối.

### 4.2. Couple Space

Couple Space là không gian chung riêng tư được tạo sau khi hai người hoàn tất và chấp nhận quy trình kết nối.

Không gian này cần chứa hoặc liên kết đến:

- Hồ sơ / danh tính chung của cặp đôi.
- Ngày bắt đầu yêu nhau.
- Số ngày bên nhau.
- Ngày kỷ niệm và các mốc quan trọng.
- Memories và album chung.
- Bản đồ và cài đặt chia sẻ vị trí.
- Các tương tác và cài đặt riêng của cặp đôi.

### 4.3. Hai phương thức kết nối

**A. Tìm kiếm bằng Username**

1. Người dùng tìm tài khoản BNUS của đối phương bằng username.
2. Người dùng gửi yêu cầu kết nối.
3. Người nhận có thể chấp nhận hoặc từ chối.
4. Couple Space chỉ được tạo sau khi hoàn tất quy trình xác nhận cần thiết.

**B. Invitation Link / Code**

1. Người dùng tạo link hoặc mã mời tham gia Couple Space.
2. Người dùng gửi link hoặc mã cho người yêu.
3. Người nhận mở link hoặc nhập mã.
4. Người nhận xem thông tin lời mời và chủ động chấp nhận.
5. Couple Space được kích hoạt sau khi hoàn tất xác nhận.

### 4.4. Biện pháp bảo vệ kết nối

- Không được tự động kết nối hai người khi chưa có sự chấp thuận.
- Người nhận phải chủ động chấp nhận lời mời.
- Link hoặc mã mời cần có khả năng hết hạn hoặc bị thu hồi.
- Người dùng phải xem được tài khoản đang kết nối với mình.
- Cần có quy trình an toàn để rời Couple Space hoặc ngắt kết nối.
- Chỉ biết username không đồng nghĩa với việc được quyền truy cập dữ liệu riêng tư của người khác.

---

## 5. Bốn phân hệ chức năng cốt lõi

### 5.1. BNUS Map

**Mục đích:** Cho phép hai người chia sẻ vị trí và các địa điểm có ý nghĩa khi họ chủ động đồng ý.

Yêu cầu chức năng:

- Hiển thị vị trí đã chia sẻ của đối phương trên bản đồ khi tính năng được bật và quyền thiết bị đã được cấp.
- Có nút điều khiển rõ ràng để bắt đầu, tạm dừng và dừng chia sẻ vị trí.
- Giải thích dữ liệu vị trí nào sẽ được chia sẻ và chia sẻ với ai trước khi bật tính năng.
- Hiển thị trạng thái chia sẻ dễ hiểu cho cả hai người.
- Hỗ trợ lưu hoặc xem các địa điểm có ý nghĩa, tùy phạm vi MVP được duyệt.
- Xử lý phù hợp khi người dùng từ chối quyền vị trí, tắt định vị thiết bị hoặc dữ liệu vị trí đã cũ.
- Không hiển thị dữ liệu cũ như thể đó là vị trí trực tiếp.

Yêu cầu về quyền riêng tư và an toàn:

- Chia sẻ vị trí phải là tính năng tự nguyện, mặc định tắt.
- Mỗi người tự kiểm soát quyền chia sẻ vị trí của mình.
- Người dùng có thể dừng chia sẻ mà không cần sự chấp thuận của đối phương.
- Không được theo dõi ẩn hoặc tiếp tục chia sẻ sau khi người dùng đã tắt.
- Phải phân biệt rõ vị trí hiện tại và vị trí được ghi nhận gần nhất.
- Chỉ yêu cầu các quyền thiết bị thực sự cần thiết.
- Không để người ngoài Couple Space truy cập vị trí đã chia sẻ.

### 5.2. BNUS Days

**Mục đích:** Kỷ niệm thời gian bên nhau và những cột mốc quan trọng.

Yêu cầu chức năng:

- Cho phép cặp đôi thiết lập hoặc xác nhận ngày bắt đầu yêu nhau.
- Hiển thị số ngày đã bên nhau.
- Hiển thị ngày bắt đầu mối quan hệ.
- Hỗ trợ các ngày quan trọng như ngày kỷ niệm và sinh nhật theo thông tin người dùng cung cấp.
- Hiển thị các cột mốc sắp tới.
- Xử lý ngày tháng và múi giờ nhất quán để hai người nhìn thấy cùng một mốc thời gian.

Quyền chỉnh sửa ngày bắt đầu mối quan hệ phải được quy định rõ. Có thể yêu cầu cả hai cùng xác nhận khi thay đổi; quy tắc cuối cùng sẽ được chốt trong giai đoạn UX.

### 5.3. BNUS Memories

**Mục đích:** Giúp hai người tạo, lưu trữ và xem lại những khoảnh khắc chung.

Yêu cầu chức năng:

- Cho phép đăng tải hình ảnh kỷ niệm.
- Cho phép viết caption hoặc ghi chú ngắn cho mỗi kỷ niệm.
- Hiển thị Memories theo dòng thời gian.
- Hỗ trợ album hoặc bộ sưu tập chung.
- Cả hai người có thể xem nội dung được chia sẻ trong Couple Space.
- Có trạng thái tải lên, thông báo lỗi và khả năng thử tải lên lại.
- Phân biệt rõ nội dung được chia sẻ với đối phương và nội dung chỉ lưu riêng.

Yêu cầu về quyền riêng tư và nội dung:

- Nội dung chia sẻ chỉ được truy cập bởi thành viên Couple Space có quyền.
- Phân biệt rõ bản nháp/nội dung riêng tư với Memories đã chia sẻ.
- Người dùng có thể xóa nội dung của mình theo chính sách xóa dữ liệu được công bố rõ ràng.
- Cần xác định giới hạn dung lượng, định dạng ảnh và kích thước file trước khi phát hành.

### 5.4. BNUS Together

**Mục đích:** Là không gian trung tâm dành riêng cho cặp đôi.

Yêu cầu chức năng:

- Hiển thị Couple Space như màn hình chính của hai người.
- Hiển thị danh tính chung và thông tin mối quan hệ cần thiết.
- Điều hướng rõ ràng đến Map, Days và Memories.
- Có thể hỗ trợ các tương tác nhẹ như cập nhật chung hoặc reaction nếu được đưa vào phạm vi MVP.
- Cung cấp lối truy cập đến cài đặt kết nối và quyền riêng tư.

Phiên bản đầu tiên cần ưu tiên một không gian chung đơn giản, ổn định và dễ sử dụng thay vì quá nhiều tính năng mạng xã hội.

---

## 6. Ngôn ngữ và bản địa hóa

BNUS phải hỗ trợ hai ngôn ngữ giao diện:

- Tiếng Việt.
- Tiếng Anh.

Yêu cầu:

- Người dùng có thể chuyển đổi ngôn ngữ trong Settings.
- Ngôn ngữ đã chọn được lưu cho các phiên sử dụng tiếp theo và đồng bộ theo mô hình tài khoản/cài đặt.
- Toàn bộ điều hướng chính, nút bấm, thông báo xác thực, onboarding, giải thích quyền truy cập và Settings phải được bản địa hóa.
- Định dạng ngày, giờ và số liệu cần phù hợp với ngôn ngữ/khu vực khi cần thiết.
- Nội dung do người dùng tự viết không tự động dịch, trừ khi có tính năng dịch riêng được phê duyệt.

---

## 7. Tài khoản, Onboarding và Settings

### 7.1. Onboarding

Quy trình giới thiệu ban đầu cần giải thích:

- BNUS là ứng dụng gì.
- Sản phẩm ưu tiên trải nghiệm dành cho cặp đôi.
- Cách tạo tài khoản.
- Cách kết nối với người yêu bằng username hoặc Invitation Link/Code.
- Cách hoạt động của chia sẻ vị trí và việc đây là tính năng tự nguyện.

### 7.2. Tài khoản và hồ sơ

MVP cần có:

- Đăng ký và đăng nhập.
- Username.
- Thông tin hồ sơ cơ bản.
- Cài đặt tài khoản.
- Đăng xuất.
- Quy trình khôi phục tài khoản rõ ràng.

Phương thức xác thực cụ thể (email, số điện thoại, Apple, Google hoặc kết hợp) sẽ được lựa chọn trong giai đoạn thiết kế kỹ thuật.

### 7.3. Settings

Tối thiểu cần có:

- Ngôn ngữ: Tiếng Việt / English.
- Hồ sơ và tài khoản.
- Điều khiển chia sẻ vị trí.
- Cài đặt Couple Space và kết nối.
- Tùy chọn thông báo.
- Thông tin quyền riêng tư.
- Đăng xuất.

---

## 8. Quyền riêng tư, bảo mật và độ tin cậy

Quyền riêng tư là yêu cầu cốt lõi ngay từ đầu, không phải tính năng bổ sung sau khi phát triển.

1. **Đồng ý rõ ràng:** Chia sẻ vị trí mặc định tắt cho đến khi người dùng chủ động bật.
2. **Quyền kiểm soát cá nhân:** Mỗi người tự quyết định việc chia sẻ vị trí của mình.
3. **Minh bạch:** Hiển thị dữ liệu nào đang được chia sẻ, chia sẻ với ai và trạng thái hiện tại.
4. **Kiểm soát truy cập:** Chỉ thành viên Couple Space đã được xác nhận mới được xem nội dung chung.
5. **Tối thiểu hóa dữ liệu:** Chỉ thu thập dữ liệu cần thiết cho chức năng sản phẩm.
6. **Bảo vệ dữ liệu:** Bảo vệ dữ liệu tài khoản, vị trí và hình ảnh bằng các biện pháp bảo mật phù hợp.
7. **Vòng đời tài khoản và quan hệ:** Quy định cách xử lý dữ liệu khi người dùng rời hoặc xóa Couple Space, hoặc xóa tài khoản.
8. **Không theo dõi bí mật:** BNUS không được cung cấp tính năng theo dõi vị trí ẩn hoặc không có sự đồng ý.

Trước khi phát hành cần xác định chính sách lưu trữ, sao lưu, xóa dữ liệu, khôi phục tài khoản, báo cáo hành vi lạm dụng và xử lý sự cố.

---

## 9. Thông báo

Cần chuẩn bị hệ thống thông báo cho các sự kiện:

- Có yêu cầu kết nối bằng username mới.
- Có lời mời tham gia Couple Space.
- Lời mời được chấp nhận hoặc từ chối.
- Có Memories hoặc tương tác mới được chia sẻ.
- Sắp đến ngày kỷ niệm hoặc cột mốc quan trọng.
- Thay đổi trạng thái chia sẻ vị trí khi phù hợp.

Người dùng có thể điều chỉnh tùy chọn thông báo. Nội dung thông báo trên màn hình khóa không được để lộ thông tin nhạy cảm không cần thiết.

Nhà cung cấp Push Notification và cách triển khai riêng cho từng nền tảng sẽ được quyết định trong giai đoạn kỹ thuật.

---

## 10. Định hướng kiến trúc kỹ thuật

BNUS cần một Backend dùng chung cho Web, iOS và Android.

Hệ thống cần có các năng lực:

- Xác thực và quản lý tài khoản.
- Hồ sơ người dùng và tìm kiếm username.
- Tạo Couple Space và quản lý thành viên.
- Invitation Link và Code.
- Phân quyền truy cập dữ liệu.
- Database lưu hồ sơ, quan hệ, ngày quan trọng và metadata của Memories.
- Media Storage an toàn cho hình ảnh tải lên.
- Realtime khi cần đồng bộ tức thời.
- Dịch vụ bản đồ và vị trí.
- Push Notification.
- Bản địa hóa và lưu tùy chọn người dùng.

### Nguyên tắc kiến trúc

- Sử dụng một nguồn dữ liệu chuẩn cho tài khoản và Couple Space.
- Kiểm tra quyền truy cập tại Backend, không chỉ dựa vào giao diện phía người dùng.
- Trạng thái chia sẻ vị trí phải rõ ràng và có thể kiểm tra.
- Tách file hình ảnh khỏi metadata.
- Thiết kế API và mô hình dữ liệu có khả năng mở rộng cho bạn bè/nhóm đáng tin cậy trong tương lai, nhưng không làm suy yếu mô hình riêng tư của Couple.
- Chưa cố định nhà cung cấp Cloud, Database, Map hoặc Mobile Framework trước khi đánh giá kỹ thuật và chi phí.

---

## 11. Phạm vi MVP và mức độ ưu tiên

### P0 --- Bắt buộc trong MVP đầu tiên

- Responsive Web App.
- Trải nghiệm ứng dụng iOS và Android.
- Hệ thống tài khoản dùng chung.
- Hồ sơ người dùng và username cơ bản.
- Tìm kiếm username và gửi yêu cầu kết nối.
- Kết nối bằng Invitation Link/Code.
- Tạo và quản lý Couple Space.
- Chuyển đổi Tiếng Việt và Tiếng Anh.
- Màn hình chính BNUS Together.
- BNUS Days với ngày bắt đầu yêu nhau và bộ đếm số ngày.
- BNUS Memories với tải ảnh và dòng thời gian chung.
- BNUS Map với chia sẻ vị trí tự nguyện và nút bật/tắt rõ ràng.
- Cài đặt tài khoản và quyền riêng tư cơ bản.

### P1 --- Sau khi MVP cốt lõi ổn định

- Lưu địa điểm.
- Album chung và tổ chức Memories nâng cao.
- Nhắc ngày kỷ niệm và hệ thống thông báo phong phú hơn.
- Reaction hoặc tương tác nhẹ.
- Lịch sử vị trí chi tiết hơn, chỉ khi được phê duyệt riêng và có quy định rõ về đồng ý, thời hạn lưu trữ.
- Cá nhân hóa và widget màn hình chính.

### Giai đoạn mở rộng sau này

- Kết nối bạn bè đáng tin cậy.
- Nhóm riêng quy mô nhỏ.
- Bản đồ hoặc Memories dùng chung theo nhóm.
- Các tính năng mạng xã hội bổ sung.

Tính năng bạn bè/nhóm không phải mục tiêu chính của MVP.

---

## 12. Yêu cầu UX và điều hướng

Cấu trúc điều hướng chính dự kiến:

1. **Home / Together:** Tổng quan Couple Space.
2. **Map:** Chia sẻ vị trí và địa điểm đã lưu.
3. **Days:** Thời gian bên nhau và các ngày quan trọng.
4. **Memories:** Dòng thời gian và album chung.
5. **Settings:** Ngôn ngữ, hồ sơ, quyền riêng tư, thông báo và kết nối.

Cấu trúc điều hướng cuối cùng cần được kiểm chứng qua prototype có thể tương tác trước khi triển khai đầy đủ.

### Tiêu chuẩn chất lượng UX

- Có trạng thái trống rõ ràng khi người dùng chưa kết nối người yêu.
- Có trạng thái chờ xử lý cho lời mời và yêu cầu kết nối.
- Có trạng thái lỗi và thử lại cho bản đồ, vị trí và tải ảnh.
- Tương phản màu và kiểu chữ dễ đọc.
- Quy tắc tương tác nhất quán trên Web, iOS và Android.
- Không để hành động quan trọng phụ thuộc hoàn toàn vào một biểu tượng khó hiểu.
- Các hành động có tính phá hủy dữ liệu phải yêu cầu xác nhận và giải thích hậu quả.

---

## 13. Tiêu chí nghiệm thu

MVP chỉ được xem là sẵn sàng khi có thể chứng minh các tiêu chí sau.

### Tài khoản và kết nối

- Người dùng có thể tạo tài khoản và đăng nhập.
- Người dùng có thể tìm tài khoản bằng username và gửi yêu cầu.
- Người nhận có thể chấp nhận hoặc từ chối.
- Người dùng có thể tạo Invitation Link/Code.
- Người nhận có thể chấp nhận lời mời.
- Couple Space không được kích hoạt khi chưa hoàn tất xác nhận cần thiết.
- Người không có quyền không thể truy cập Couple Space.

### Trải nghiệm dùng chung

- Hai thành viên đã kết nối nhìn thấy cùng một Couple Space.
- Cả hai xem được ngày bắt đầu mối quan hệ và bộ đếm số ngày theo quy tắc đã thống nhất.
- Cả hai xem được Memories đã được cấp quyền.
- Thay đổi trên một nền tảng được đồng bộ sang các nền tảng khác theo yêu cầu.

### Bản đồ và sự đồng ý

- Chia sẻ vị trí mặc định tắt.
- Người dùng có thể chủ động bật và tắt quyền chia sẻ của chính mình.
- Ứng dụng hiển thị rõ trạng thái chia sẻ.
- Ứng dụng phân biệt vị trí hiện tại và vị trí gần nhất.
- Người ngoài Couple Space không thể truy cập vị trí đã chia sẻ.

### Ngôn ngữ và nền tảng

- Người dùng có thể chuyển Tiếng Việt và Tiếng Anh trong Settings.
- Lựa chọn ngôn ngữ được lưu theo thiết kế.
- Các luồng chức năng cốt lõi hoạt động trên Web, iOS và Android.
- Web App hiển thị phù hợp trên màn hình điện thoại và máy tính.

### Hình ảnh

- Người dùng có thể tải lên hình ảnh thuộc định dạng được hỗ trợ.
- Lỗi tải ảnh được thông báo và có thể xử lý lại.
- Memories đã chia sẻ chỉ được truy cập bởi thành viên Couple Space có quyền.

---

## 14. Các quyết định còn cần chủ dự án xác nhận

Những nội dung dưới đây chưa được chốt trong yêu cầu ban đầu và cần được quyết định trước khi triển khai production.

| Hạng mục | Nội dung cần quyết định |
| :--- | :--- |
| Xác thực | Email, số điện thoại, Apple, Google hoặc kết hợp |
| Ngày bắt đầu yêu nhau | Ai được thiết lập/chỉnh sửa; có cần cả hai xác nhận không |
| Độ chính xác vị trí | Vị trí chính xác, gần đúng hoặc cho phép người dùng chọn |
| Cơ chế cập nhật vị trí | Tần suất cập nhật, chạy nền và ảnh hưởng pin |
| Lưu trữ vị trí | Có lưu lịch sử vị trí không và lưu trong bao lâu |
| Nhà cung cấp bản đồ | Nhà cung cấp, giấy phép và chi phí vận hành |
| Lưu trữ hình ảnh | Nhà cung cấp, giới hạn tải lên và thời hạn lưu |
| Thông báo | Nhà cung cấp Push và thiết lập mặc định |
| Vòng đời tài khoản | Xóa tài khoản, rời Couple Space, chuyển giao hoặc xóa nội dung chung |
| Mô hình thu phí | Miễn phí, trả phí hay Freemium |
| Phát hành | Kênh phát hành ban đầu và kế hoạch lên App Store/Google Play |
| Pháp lý | Chính sách quyền riêng tư, điều khoản sử dụng, nội dung xin đồng ý và rà soát tuân thủ |

Không tự ý giả định hoặc tự quyết định thay chủ dự án. Cần đưa ra phương án và xin phê duyệt đối với các nội dung còn mở.

---

## 15. Quy trình phát triển và bàn giao

BNUS phải được phát triển theo từng phase có kiểm soát.

Với mỗi phase:

1. Thống nhất phạm vi và tiêu chí nghiệm thu.
2. Tạo mới hoặc cập nhật tài liệu yêu cầu và tài liệu kỹ thuật.
3. Triển khai phase.
4. Chạy kiểm thử chức năng, responsive, các hạng mục bảo mật liên quan và regression phù hợp với phạm vi.
5. Báo cáo lỗi và phân loại mức độ nghiêm trọng.
6. Sửa các lỗi nghiêm trọng và lỗi ảnh hưởng lớn trước khi nghiệm thu.
7. Tạo Release Candidate và các báo cáo liên quan.
8. Lưu bản backup bất biến của phase đã được chấp nhận.
9. Sử dụng bản đã nghiệm thu làm baseline cho phase tiếp theo.

Không ghi đè bản phát hành đã được chấp nhận gần nhất. Mỗi phase mới phải giữ lại bản sao có thể khôi phục của phase trước.

### Các phase dự kiến

- **Phase 01:** Khám phá sản phẩm, xác nhận yêu cầu, Information Architecture và UX Prototype.
- **Phase 02:** Tích hợp thương hiệu, Design System, khung ứng dụng responsive và nền tảng song ngữ.
- **Phase 03:** Authentication, hồ sơ, tìm kiếm username, lời mời và Couple Space.
- **Phase 04:** BNUS Days và các cột mốc mối quan hệ.
- **Phase 05:** BNUS Memories, lưu trữ hình ảnh và dòng thời gian chung.
- **Phase 06:** BNUS Map và chia sẻ vị trí có sự đồng ý.
- **Phase 07:** Notifications, hoàn thiện quyền riêng tư, kiểm thử đa nền tảng và chuẩn bị phát hành.

Thứ tự phase có thể điều chỉnh sau khi đánh giá kỹ thuật, nhưng phạm vi, tiêu chí nghiệm thu và backup phải luôn được xác định rõ.

---

## 16. Định nghĩa thành công

MVP BNUS được xem là đạt mục tiêu khi hai người có thể:

1. Tạo tài khoản riêng.
2. Kết nối qua tìm kiếm username hoặc Invitation Link/Code.
3. Truy cập Couple Space riêng tư.
4. Theo dõi và kỷ niệm thời gian bên nhau.
5. Chia sẻ và xem lại hình ảnh, kỷ niệm.
6. Chủ động lựa chọn có chia sẻ vị trí hay không và tự kiểm soát việc chia sẻ.
7. Sử dụng cùng tài khoản và dữ liệu chung trên Web, iOS và Android.
8. Chuyển đổi giao diện giữa Tiếng Việt và Tiếng Anh.

Trải nghiệm phải mang lại cảm giác cá nhân, đáng tin cậy, đơn giản và đủ dễ chịu để trở thành một phần trong sinh hoạt hằng ngày của hai người.

---

**Hết tài liệu đặc tả**  
**Sản phẩm:** BNUS · **Hệ sinh thái thương hiệu:** Bryan Nguyen · **Slogan:** *Just us, always.*
