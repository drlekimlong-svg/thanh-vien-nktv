# Thành viên NKTV · CLB Ngoại khoa Trưng Vương

Webapp nội bộ của CLB Ngoại Khoa Trưng Vương - Trường ĐH Y Khoa Phạm Ngọc Thạch: quản lý thành viên, điểm danh bằng mã QR, lịch sinh hoạt và thông báo, hồ sơ năng lực, post-test hằng tuần, xin nghỉ và vắng có phép.

Kho này chỉ chứa giao diện và lược đồ cơ sở dữ liệu. Danh sách thành viên, điểm danh, điểm số nằm trong Supabase, được bảo vệ bằng quy tắc theo từng dòng dữ liệu; không có dữ liệu cá nhân nào trong kho.

## Ai làm được gì

| Vai trò | Quyền |
|---|---|
| Không đăng nhập, quét mã trên thẻ | Thẻ của đúng người đó: họ tên, Generation, nhà, cấp, tình trạng |
| Senior, Junior | Lịch, kho lịch, điểm nhóm, thông báo, xin nghỉ, làm post-test, hồ sơ và chuyên cần của chính mình |
| Nhóm trưởng, nhóm phó | Thêm soạn và gửi lịch cho nhà mình |
| Người được phân công soạn lịch | Thêm soạn và gửi lịch cho nhà được phân công, tới ngày hết hạn nếu có |
| Phụ trách điểm danh | Thêm danh sách có tên, tạo buổi, quét mã, ghi tay, duyệt đơn xin nghỉ, soạn lịch cho mọi nhà |
| Ban cố vấn | Gần đủ quyền quản trị: thêm thông báo, post-test, xác nhận năng lực; không phân quyền, không sửa danh sách, không cấp mã |
| Quản trị | Toàn quyền, kể cả phân quyền, sửa danh sách thành viên, cấp mã kích hoạt |

Quản trị phân quyền ở **Công cụ → Phân quyền** cho tài khoản đã kích hoạt. Cấp (Junior, Senior, Ban cố vấn) và chức vụ trong nhà (nhóm trưởng, nhóm phó) là hai ô riêng. App luôn giữ ít nhất một quản trị đã kích hoạt.

## Theo dõi sinh hoạt và duyệt đơn

Trong **Công cụ → Đơn xin nghỉ**, người có quyền duyệt chọn một đơn để xem chuyên cần và lý do của các đơn trước. Số buổi nghỉ gồm vắng có phép và không phép, chỉ tính các buổi đã đóng có tính chuyên cần từ 01/09 của năm học chứa buổi đang xét đến trước buổi đó. Thành viên đã điểm danh được tính có mặt, kể cả khi đã xin phép nghỉ.

Danh sách lý do tính theo ngày sinh hoạt, gồm cả năm cũ và đơn ghi hộ. Mỗi buổi chỉ còn đơn mới nhất được lưu. Các đơn đã hủy và phiên bản trước khi gửi lại không còn trong dữ liệu. Ứng dụng đọc theo từng thành viên khi mở đơn. Danh sách chung hiển thị toàn bộ đơn chờ và các đơn đã xử lý nằm trong 200 đơn gần nhất.

**Công cụ → Dashboard CLB** dành cho quản trị và Ban cố vấn. Mặc định là năm học hiện tại, có thể đổi tháng, chọn 30 ngày gần nhất hoặc lọc theo nhà.

- Tỷ lệ có mặt bằng tổng lượt đúng giờ và đi trễ chia cho tổng lượt tính chuyên cần của các buổi CLB đã đóng, bao gồm lượt vắng có phép. Thành viên dự được đếm một lần nếu có mặt ít nhất một buổi trong kỳ.
- Lượt dự tập huấn, workshop được tính riêng. Một việc có nhiều người cùng thực hiện có thể tạo nhiều lượt đóng góp đã xác nhận.
- Gợi ý tuyên dương là đề xuất để người phụ trách xem xét. Thành viên được gợi ý nếu đúng giờ toàn bộ các buổi được tính (ít nhất 2), dự ít nhất 2 buổi chương trình, hoặc có đóng góp đã xác nhận thuộc nhóm chuyên đề, tổ chức, hướng dẫn, việc CLB đã nghiệm thu. Chọn tên để xem căn cứ. Ứng dụng không tự trao danh hiệu, cộng điểm hoặc công bố danh sách.
- Chờ xử lý luôn tính trên toàn CLB ở thời điểm tải, độc lập với bộ lọc. Bấm **Làm mới** để cập nhật.

Có thể kiểm tra với dữ liệu giả tại `?demo=admin#quan-ly/dashboard` và `?demo=admin#quan-ly/don`. Chọn đơn “Trùng lịch thi” để xem ví dụ.

## Đăng nhập

Thành viên không cần email. Ban nhân sự cấp mã kích hoạt trong app (dùng một lần, hết hạn sau 30 ngày); thành viên nhập mã thành viên và mã kích hoạt, tự đặt mật khẩu. Quên mật khẩu thì xin mã mới và làm lại đúng bước đó.

## Điểm danh

- **Mã của thành viên:** Hôm nay → Mã điểm danh. Mã đổi sau mỗi 20 giây, ký bằng khóa riêng của từng người (`js/ma-dong.js`, hàm `ghi_diem_danh`), kèm đồng hồ chạy từng giây. Ảnh chụp mã chỉ còn dùng được khoảng một phút.
- **Cài đặt “Chỉ nhận mã đang chạy trên app”** (Công cụ → Buổi sinh hoạt, mặc định bật): mã cố định trên thẻ in và ảnh chụp mã không quét được; ai quên điện thoại thì người quét nhìn mặt rồi ghi tay.
- **Người quét:** quản trị, Ban cố vấn, phụ trách điểm danh, và người được giao cho từng buổi (trang của buổi → Người điểm danh buổi này). Quyền được giao hết khi buổi đóng.
- **Báo hiệu khi quét:** kết quả phủ lên khung camera (xanh: đúng giờ, vàng: trễ, xanh dương: đã điểm danh trước đó, đỏ: lỗi), kèm hai nốt nhạc, rung và giọng đọc “Đã điểm danh” nếu máy có giọng tiếng Việt. Cùng một mã đưa lại trong 8 giây thì bỏ qua.

## Soạn lịch sinh hoạt

Ngoài nhóm trưởng, nhóm phó, quản trị và Ban cố vấn phân công thêm người soạn lịch cho từng nhà ở **Công cụ → Phân công soạn lịch** (bảng `phan_cong_lich`, hàm `dat_phan_cong_lich`). Phân công có thể kèm ngày hết hạn; qua ngày đó quyền tự gỡ.

Nhóm trưởng, nhóm phó soạn lịch tuần hoặc chương trình đặc biệt cho nhà mình, xem trước ảnh theo mascot nhóm trực, tải PNG hoặc Excel. Bản nháp tự lưu và nhóm trưởng, nhóm phó cùng nhà soạn tiếp được. Khi gửi, lịch vào kho, tạo buổi ở tab Lịch để điểm danh và đăng một thông báo. Ảnh không lưu thành tệp: dữ liệu được giữ nguyên nên vẽ lại được bất cứ lúc nào.

`js/lich-ve.js` là bộ vẽ ảnh trích nguyên văn từ app soạn lịch cũ bằng `tools/tao_lich_ve.py`, không sửa tay.

## Post-test

Quản trị tải đề PDF có chữ (dạng “Câu 1.” và “A. … B. …”) hoặc dán chữ, xem lại từng câu, chọn đáp án rồi đăng. Đáp án nằm ở bảng riêng và không gửi về máy người làm bài trước khi được phép xem. Máy chủ giữ đồng hồ và chấm điểm. Bài được lưu tự động; hết giờ, bài tự gửi.

Mỗi câu có thể kèm một hình (Thêm hình ở màn soạn đề; hình được thu về JPEG rộng 1100 px). Hình chỉ gửi về máy khi người làm đã mở được bài.

**Test đầu giờ:** gắn bài với một buổi ở ô “Test đầu giờ của buổi”. Chỉ người đã điểm danh buổi đó mới mở được bài, và điểm bài tính vào điểm nhóm.

## Điểm nhóm

Tab Lịch → Điểm nhóm. Mỗi buổi đã đóng và tính chuyên cần, mỗi nhà tối đa 100 điểm: chuyên cần 60 điểm (đúng giờ 1, trễ 0,5, vắng 0, vắng có phép không tính vào số người), test đầu giờ 40 điểm (trung bình của người có mặt, không làm tính 0). Buổi không có test thì chuyên cần quy về thang 100. Ban cố vấn không tính. Xếp hạng theo trung bình các buổi trong năm học. Cách tính nằm ở hàm `diem_nhom`.

## Tuyển quân: đánh giá thí sinh

Tab **Tuyển quân** hiện khi cài đặt `tuyen_quan` có `mo: true`. Quản trị bật, tắt ở cuối màn Tuyển quân và luôn thấy tab này.

- **Danh sách thí sinh:** bảng `tq_thi_sinh` (mã thí sinh, họ tên, lớp, năm học), nhập bằng SQL riêng vì chứa họ tên. Không lưu SĐT, email, ngày sinh, MSSV của thí sinh.
- **Ghi chú chuẩn bị:** mỗi người một ghi chú cho mỗi thí sinh, tự lưu khi ngừng gõ. Chỉ người viết đọc được, kể cả quản trị cũng không đọc được (bảng `tq_ghi_chu`).
- **Phiếu đánh giá:** theo form Google “[TQ2026] ĐÁNH GIÁ VÒNG 3”, gồm phần A (thuyết trình), phần B (tác phong, phẩm chất) và phần C (nhận xét, kết luận). Tên người đánh giá lấy từ tài khoản; nhà được điền sẵn theo hồ sơ và đổi được. Mỗi người một phiếu cho mỗi thí sinh và sửa được. Phiếu đang soạn được lưu tạm trên máy. Gửi qua hàm `luu_danh_gia_tq`, hàm này kiểm tra đủ mục.
- **Xem kết quả:** quản trị, Ban cố vấn, và những người có id trong cài đặt `tq_xem_ket_qua` (mảng) đọc được mọi phiếu và mở được **Tổng hợp**. Trang Tổng hợp có điểm trung bình phần A, phần B, số phiếu Phù hợp, Cân nhắc, Không phù hợp, và tải được CSV. Tệp CSV từng phiếu có cùng cột với bảng trả lời của form Google. Người khác chỉ thấy phiếu của chính mình.

## Khảo sát thành viên

Dùng lần đầu cho BM01, khảo sát trước workshop Quản lý thời gian (anh Long yêu cầu 23/11/2026). Bảng và hàm ở migration `0021_khao_sat.sql`, tách hẳn khỏi phiếu của đợt tập huấn.

- **Ai làm:** thành viên CLB còn hoạt động có cấp nằm trong đối tượng của khảo sát (BM01: Junior, Senior). Khảo sát đang mở mà chưa gửi hiện ở màn Hôm nay; trang làm bài là `#khao-sat/<id>`. Câu đã chọn được giữ trên máy cho tới khi gửi; gửi rồi không sửa được.
- **Câu có điều kiện:** câu chỉ hiện khi một câu trước đó được trả lời đúng điều kiện. BM01: chọn "Không tham gia" ở câu 1 thì chỉ trả lời câu 1 rồi gửi. Máy chủ xét lại điều kiện, bỏ phần trả lời của câu không hiện và kiểm từng lựa chọn.
- **Ẩn danh:** app ghi ai đã gửi, còn dòng trả lời không gắn tên, giờ gửi làm tròn theo ngày, danh sách người đã gửi không kèm giờ.
- **Kết quả:** quản trị và Ban cố vấn mở `#khao-sat/<id>/ket-qua` (có lối vào ở màn Hôm nay khi khảo sát đang mở): số đã gửi, chưa gửi, chưa kích hoạt app; câu 1 đưa lên đầu thành ô số; biểu đồ từng câu; mở, đóng, đặt hạn; tải CSV câu trả lời và danh sách đã gửi, chưa gửi.
- **Nội dung khảo sát** nằm trong tệp JSON ở `supabase/du_lieu/`; `tools/tao_khao_sat.py` kiểm tệp rồi tạo lệnh SQL nạp lên. Chưa có màn soạn khảo sát trên app.

## Lịch tuần khả thi

Công cụ nằm ở kho `lich-tuan` (web `/lich-tuan/`), app nhúng bằng iframe ở `#lich-tuan` với tham số `?nhung=1` (ẩn đầu trang, chân trang, bỏ trang mở đầu). Địa chỉ `../lich-tuan/` viết thẳng trong `js/v-lichtuan.js`. Chỉ thành viên CLB còn sinh hoạt (`loai = 'thanh_vien'` và `hoat_dong`) thấy dòng Lịch tuần khả thi ở tab Công cụ và mở được trang; học viên gõ thẳng `#lich-tuan` vẫn không thấy công cụ. Dữ liệu nằm trên máy người dùng (localStorage của công cụ), app thành viên không lưu gì và không gọi máy chủ. Lúc chạy trên máy, đặt hai thư mục cạnh nhau dưới cùng một gốc.

## Thông tin học viên app thu thập

App chỉ lưu **họ tên, email, MSSV và lớp** (anh Long chốt 18/11/2026). Bảng thư ký dán vào có thêm cột nào — số điện thoại, ngày sinh, giới tính, trường, ngành, năm học — app đọc qua rồi bỏ, không ghi vào cơ sở dữ liệu. Thu ít thì hồ sơ bảo vệ dữ liệu cá nhân nhẹ đi và rủi ro cũng nhẹ đi.

## Nhóm Zalo của đợt

Thư ký hoặc điều hành tạo nhóm Zalo **trước khi nạp danh sách**, rồi vào **Tập huấn › đợt › Nhóm Zalo** dán link và ảnh mã QR. Sau đó link và QR tự đi theo: trong thư báo mã kích hoạt (link trong thân thư, ảnh QR gửi kèm vì phần lớn hộp thư chặn ảnh nhúng), trên màn Hôm nay của học viên, và trên phiếu in. Đổi link thì các thư đã gửi vẫn mang link cũ.

## Gửi mã kích hoạt qua email

App gửi được mã kích hoạt cho học viên qua email, thay cho việc thư ký chép bảng gửi tay. Thành viên CLB không có email trong danh sách nên không gửi thư cho thành viên.

**Nối dịch vụ gửi thư** (làm một lần, quản trị): tạo tài khoản Mailjet (gói miễn phí 200 thư mỗi ngày) → xác minh một địa chỉ gửi ở *Account › Sender domains & addresses* → vào *Account › API Key Management*, bấm **Generate Secret Key** và chép cả API Key lẫn Secret Key → đặt hai secret `MAILJET_API_KEY` và `MAILJET_SECRET_KEY` cho dự án Supabase → vào **Công cụ › Gửi thư**, điền tên và địa chỉ người gửi, gửi một thư thử, rồi bật công tắc. Khóa API không nằm trong kho mã nguồn và không nằm trong cơ sở dữ liệu.

Edge Function `gui-thu` chạy được với Brevo (`BREVO_API_KEY`) lẫn Mailjet (`MAILJET_API_KEY` + `MAILJET_SECRET_KEY`); đủ cặp khóa Mailjet thì nó dùng Mailjet, không thì quay về Brevo. Màn *Công cụ › Gửi thư* hiện tên dịch vụ đang nối.

**Cách dùng:** Ban tổ chức cấp mã ở *Danh sách học viên* → bảng mã hiện ra kèm nút **Gửi email**. App gửi theo từng lượt 40 người, xong thì báo ai nhận được, ai không. Người không nhận được vẫn gửi tay bằng bảng CSV, mã vẫn dùng được.

**Những điều đã cố ý làm như vậy:**

- Địa chỉ nhận do máy chủ tra trong hồ sơ, trình duyệt chỉ gửi lên id học viên và mã. Thư vì thế không thể đi tới địa chỉ lạ.
- Mã kích hoạt bản rõ không lưu ở đâu cả; nhật ký `thu_da_gui` chỉ ghi gửi được hay lỗi. Muốn gửi lại thì phải cấp mã mới — có nút làm liền hai việc đó cho những người chưa nhận thư.
- Tài khoản có email đuôi `@dientap.test` thì app không gửi thật, để gói diễn tập khỏi tốn hạn mức.
- Gửi từ địa chỉ `@gmail.com` qua dịch vụ ngoài thì một phần thư rơi vào Spam. Có tên miền riêng thì hết.

## Các tệp

| Đường dẫn | Nội dung |
|---|---|
| `index.html`, `css/`, `js/` | Giao diện, không cần bước build |
| `js/api.js` | Gọi Supabase |
| `js/demo.js` | Bản chạy thử với dữ liệu giả, chỉ bật trên máy (`localhost`, thêm `?demo=admin`, `?demo=diem` hoặc `?demo=tv`) |
| `config.js` | Địa chỉ dự án và khóa công khai của Supabase |
| `lib/` | qrcode-generator của Kazuhiko Arase (MIT), jsQR của Cosmo Wolfe (Apache-2.0, tệp `LICENSE-jsQR.txt`) |
| `supabase/migrations/` | Lược đồ, quyền, các hàm phía máy chủ |
| `supabase/functions/kich-hoat/` | Hàm kích hoạt tài khoản |
| `supabase/functions/gui-thu/` | Hàm gửi thư cho học viên; giữ khóa API của dịch vụ gửi thư |
| `tools/nhap_thanh_vien.py` | Tạo lệnh SQL nhập danh sách từ CSV; tệp SQL tạo ra chứa họ tên nên không đưa lên kho |
| `supabase/du_lieu/khao_sat_*.json`, `tools/tao_khao_sat.py` | Nội dung từng khảo sát thành viên và công cụ tạo lệnh SQL nạp lên (migration 0021) |

## Chạy thử trên máy

```bash
python -m http.server 8765
```

Mở `http://localhost:8765/?demo=admin`.

## Tab Công cụ, điểm danh theo cấp, gọi ngẫu nhiên (24/11/2026)

Tab **Công cụ** thay tab Quản lý và tab Tập huấn, đường dẫn vẫn là `#quan-ly`. Mọi thành viên có tab này vì Lịch tuần khả thi nằm ở đây; ai xem được tên thấy thêm các nhóm quản lý như cũ (`js/v-congcu.js`).

Trang một buổi có bảng đếm theo cấp (Junior, Senior, Ban cố vấn) × trạng thái; chạm một ô để lọc danh sách. Xem mọi cấp thì danh sách gom theo cấp, từng khối gập được. Đơn xin nghỉ chia theo buổi.

**Gọi ngẫu nhiên** (`#quan-ly/goi`, hoặc `#quan-ly/goi/<id buổi>` từ trang một buổi; chỉ quản trị và Ban cố vấn): gọi một Junior, một Senior hoặc một nhà trong số người đã điểm danh có mặt. Trong một buổi không gọi lặp cho tới khi hết một vòng; danh sách đã gọi giữ trong `sessionStorage` của máy đang dùng, không lên máy chủ.

## Giao diện mùa lễ cuối năm (25/11/2026)

Anh Long duyệt kế hoạch 0.2 (`TAI_LIEU_APP_THANH_VIEN/GIAO_DIEN_GIANG_SINH_2026-11-25/`). Tự bật theo ngày giờ Việt Nam, năm nào cũng chạy lại:

- **01/12–27/12 Giáng sinh:** chữ đèn "Cozy Christmas" thay chữ hạt cạnh logo, dây đèn, sọc kẹo gậy, tuyết rơi khoảng 24 giây rồi đứng, dòng đếm ngược, lời chào mùa lễ, mascot đội mũ, quàng khăn, ném tuyết (`img/le/`), thẻ **Lịch 24 ô** (01–24/12, mỗi ngày một câu hỏi về CLB).
- **28/12–03/01 Năm mới:** chữ đèn "Happy New Year", đếm ngược tới năm mới, mascot tư thế Năm mới.
- Ngày có buổi, lời chào vẫn báo giờ, nơi. Chỉ thành viên CLB thấy; học viên các đợt không đổi.

**Bật, tắt:** quản trị chọn Tự động theo ngày / Bật ngay / Tắt ở tab Công cụ (khóa `giang_sinh` trong `cai_dat`, không cần migration). Thành viên tắt trên máy mình ở cùng chỗ (`localStorage['nktv-mua-le']`). Tắt thì không nạp `css/giang-sinh.css`, không gắn `data-mua`: app y như cũ.

**Chạy thử:** `?demo=tv&mua=giang-sinh&ngay=2026-12-10`, `?demo=bcv&mua=nam-moi&ngay=2026-12-29` (chỉ trên máy; dòng ngày trên dải xanh vẫn là ngày thật). Tự kiểm các hàm: mở `tools/kiem_mua_le.html` qua máy chủ chạy thử.

**Câu Lịch 24 ô:** 24 câu hỏi về CLB (anh Long đổi từ câu lâm sàng ngày 25/11/2026), soạn trong `LICH_24_O/MAU_24_CAU.csv` (thư mục kế hoạch). Muốn sửa thì điền `LICH_24_O/MAU_24_CAU.csv` (trong thư mục kế hoạch), rồi chạy `python -I tools/lich_24_o.py` để ghi `private/lich_24_o.sql` và chạy tệp đó trên Supabase (`--kiem` để tự kiểm công cụ). Từ 01/12/2026 câu hỏi và đáp án nằm ở bảng `l24_cau` trên máy chủ, không còn JSON công khai: tệp SQL có đáp án, không đưa vào kho. Bảng chưa có câu thì thẻ 24 ô tự ẩn. Bản chạy thử đọc `du-lieu/lich-24-o.demo.json` (câu mẫu, thiếu ô 12).

**Tính sao (migration 0029, anh Long 01/12/2026):** mở ô thì máy chủ mới trả câu và bắt đầu tính 30 giây; trả lời lần đầu đúng là ô vàng có ngôi sao, sai hoặc hết giờ là ô xanh có cây thông. Chỉ tính trong ngày của ô (`l24_cau.han`, mặc định cùng ngày); qua ngày chưa trả lời thì mở ra chỉ xem đáp án. Sau ô cuối, quản trị vào Công cụ › Lịch 24 ô · bảng sao để chốt: mỗi người từ 21 sao có một dòng điểm cộng (0027), Senior +1 cho nhà, nhà Byakko +2, Junior +1 điểm riêng không tính cho nhà, Ban cố vấn không tính. Bấm chốt lại chỉ ghi thêm người chưa có. Tự kiểm máy chủ: `supabase/kiem/0029_lich_24_o.sql` (chạy trong giao dịch, tự hoàn tác); phía app: `tools/kiem_mua_le.html`. Thử chốt trong bản chạy thử: `?demo=admin&mua=giang-sinh&ngay=2026-12-25#quan-ly/sao-24`.

Tệp: `js/mua-le.js`, `js/lich-24-o.js`, `css/giang-sinh.css`, `img/le/`, sửa nhỏ ở `js/app.js`, `js/v-homnay.js`, `js/v-congcu.js`.

### Nhà Kurama trên trang Hôm nay

Quản trị vào **Công cụ → Thành viên**, mở một người, bật **Nhà Kurama** rồi bấm **Lưu**. Dùng bộ lọc **Kurama** để xem những người đã chọn. Thành viên đang mở app cần tải lại trang để nhận thay đổi. Tắt công tắc để trở về mascot cũ.

Lựa chọn này mặc định tắt ở mọi cấp, kể cả Ban cố vấn. App giữ nguyên nhà sinh hoạt, chức vụ, điểm, lịch trực và quyền soạn lịch. Người chưa xếp nhà vẫn chỉ luân phiên giữa sáu mascot cũ, trừ khi được quản trị chọn vào Kurama.

Triển khai migration `20261217044828_nktv_nha_kurama.sql` trước giao diện. Cột `thanh_vien.kurama` được trả về qua `toi_la_ai()` cho thành viên CLB. Ảnh thường dùng `img/kurama.webp`, ba ảnh Giáng sinh và một ảnh Năm mới ở `img/le/`, bốn ảnh Tết ở `img/le/tet/`. Lịch và công tắc mùa lễ vẫn áp dụng như các nhà khác.

## Mùa Tết (anh Long duyệt 01/12/2026, phương án "Mai vàng")

Kế hoạch ở `TAI_LIEU_APP_THANH_VIEN/GIAO_DIEN_TET_2026-12-01/`. Tết theo âm lịch nên mỗi năm thêm một dòng vào `TET` trong `js/mua-le.js` (Mùng 1 và 23 tháng Chạp); năm chưa có dòng thì mùa Tết không bật.

- **Khung ngày:** Mùng 1 trừ 19 ngày đến Mùng 1 cộng 15 ngày (2027: 18/01–21/02). `mua-le.js` đổi giữa `css/giang-sinh.css` và `css/tet.css`, gắn `<html data-mua="tet">`.
- **Giao diện:** chữ "Xuân Đinh Mùi" (ba ngày Tết: "Chúc Mừng Năm Mới") cạnh logo, cành mai sau mascot, cánh mai rơi nửa phải, dải mép trái vàng, dòng đếm ngược theo âm lịch, lời chúc Tết, mascot Tết (`img/le/tet/`).
- **Lịch Tết 10 ô** (thẻ "Cây mai ngày Tết", `js/lich-24-o.js`): từ 23 tháng Chạp đến Mùng 3 (30/01–08/02/2027), mỗi ngày một câu đố vui ngày Tết (anh Long đổi từ câu sơ cứu: ngày Tết tránh chuyện xui rủi), 30 giây, chỉ tính trong ngày. Đúng là bông mai nở, sai hoặc hết giờ là nụ xanh. Ngưỡng 8/10, luật điểm như Giáng sinh nhưng Junior đã xếp nhà ở Tất niên tính cho nhà (`l24_dot.junior_cho_nha`). Nhà có tổng điểm cộng cao nhất được rút thêm một phong bao lì xì ở buổi sinh hoạt đầu tiên sau Tết; hòa thì các nhà đồng hạng cùng được rút (bảng mai ghi rõ).
- **Chạy thử:** `?demo=tv&mua=tet&ngay=2027-01-30#hom-nay` (thêm `ngay=2027-02-06` cho Mùng 1, `ngay=2027-02-13` cho đầu xuân; `?demo=admin&mua=tet&ngay=2027-02-10#quan-ly/sao-24` thử bảng mai và chốt điểm). Bản chạy thử đọc `du-lieu/lich-tet.demo.json` (10 câu giả, không phải câu thật).
- **Nạp câu Tết:** điền CSV như Lịch 24 ô (cột `o_ngay` 1–10), rồi `python -I tools/lich_24_o.py <csv> --dot tet-2027 --bat-dau 2027-01-30` ghi `private/lich_tet-2027.sql` (ô k mở và nhận trả lời ngày bat_dau + k − 1). Tệp SQL có đáp án, không đưa vào kho.
- **Máy chủ:** migration `0030_lich_o_nhieu_dot.sql` (bảng đợt `l24_dot`, hàm nhận thêm `p_dot`, `bang_sao_24` trả tổng điểm theo nhà). Chưa áp khi viết mục này; giữa chừng app cũ gọi không truyền đợt vẫn đúng như trước.
- **Bật, tắt:** cùng công tắc với mùa lễ cuối năm (Công cụ › Giao diện mùa lễ); nhãn "Tự động" ghi cả hai khung ngày.

Tệp Tết: `css/tet.css`, `js/mua-le.js` (lõi), `js/lich-24-o.js`, `js/v-homnay.js`, `js/demo-lich24.js`, `du-lieu/lich-tet.demo.json`, `img/le/tet/`, `tools/lich_24_o.py`.
