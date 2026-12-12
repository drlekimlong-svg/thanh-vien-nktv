/* ============================================================================
   Migration 0043 — Học viên tự điểm danh bằng mã chiếu (Gói 5, điểm danh hai chiều)
   ĐÃ ÁP 12/12/2026 khoảng 12:08 (anh Long duyệt "Duyệt áp 0043" trong khung chat, giữ G1, G6, G8 theo đề xuất).
   Kiểm sau khi áp: md5 thân hàm 2969b4a08f97e810758e66db216009ce khớp; security definer; ràng buộc cach có
   'tu_quet'; anon không gọi được, authenticated gọi được; diem_danh vẫn 366 dòng, 0 dòng tu_quet.
   (Dòng dưới là ghi chú lúc viết, trước khi áp.)
   CHƯA ÁP. Viết ngày 12/12/2026, sửa cùng ngày theo bản soát (2 lỗi Cao, 2 Vừa, 5 nhỏ).
   Chờ anh Long chốt câu G1, G6, G8 rồi duyệt áp trong khung chat.
   Đặc tả: TAI_LIEU_APP_THANH_VIEN/SAP_XEP_GIAO_DIEN_HOC_VIEN_2026-12-12/DAC_TA/GOI_5_DIEM_DANH_HAI_CHIEU.md

   KẾT QUẢ CHẠY THỬ (bản sau soát, 12/12/2026 khoảng 11:32, máy chủ thật, một lần execute_sql, khối do
   kết thúc bằng raise exception nên hoàn tác toàn bộ): 49/49 ca đạt (danh sách ở đặc tả, mục E; khối thử
   đủ ca ở Phụ lục của đặc tả). md5 thân hàm 2969b4a08f97e810758e66db216009ce, khớp tệp này.
     - Người gọi: học viên thật HV00054 của XQ2627_DOT1 (đã có tài khoản và khóa).
     - Người chiếu thật: NKTV-224 (trưởng ban), NKTV-215 (thư ký), NKTV-001 (quản trị), NKTV-102 (Ban cố vấn
       không có vai trong đợt), NKTV-068 (chưa có khóa). Vai tạm trong giao dịch: NKTV-134 người điểm danh,
       NKTV-144 tập huấn viên. Thành viên gọi thử: NKTV-224 (đang hoạt động), NKTV-146 (đã ngừng).
     - Buổi tạm "G5 B…" tạo trong XQ2627_DOT1, hai đợt phụ G5_THU_2/G5_THU_3; đổi tạm NKTV-102 hoat_dong,
       NKTV-134 user_id, trạng thái ghi danh của HV00054. Khóa bí mật chỉ đọc vào biến, không in ra.
     - Kiểm sau khi hoàn tác (11:33): không có hàm tu_diem_danh; ràng buộc cach vẫn 5 giá trị; diem_danh vẫn
       366 dòng, 0 dòng tu_quet, HV00054 0 dòng; không còn đợt G5_THU%, buổi "G5 B%"; Ban tổ chức
       XQ2627_DOT1 vẫn 6 dòng; NKTV-102 còn hoạt động, NKTV-134 còn tài khoản, HV00054 vẫn ghi_danh;
       migration mới nhất vẫn 20261212030436 (0042).
   Bản trước soát (md5 6e293a8d…) đạt 27/27 nhưng thiếu các chặn ở mục "Đổi gì" bên dưới.

   Ý anh Long (12/12/2026), "điểm danh hai chiều":
     1. Giữ nguyên: Ban tổ chức quét Mã điểm danh động của từng học viên (ghi_diem_danh, không sửa).
     2. Thêm: người được giao điểm danh chiếu một mã QR lên màn hình chiếu; học viên dùng app của mình
        quét mã đó để tự điểm danh vào, cuối buổi quét lại để ra.

   Mã chiếu: NKTV2.<mã người chiếu>.<w>.<12 hex>
     w     = floor(giây Unix / 20), mã đổi sau mỗi 20 giây như mã cá nhân.
     12 hex = 12 ký tự đầu của HMAC-SHA256(khoa_dong.bi_mat của người chiếu, 'chieu.' || buoi_id || '.' || w).
   Tách miền với mã cá nhân NKTV1 (HMAC của '<mã>.<w>'): khác tiền tố, khác chuỗi được ký, và chuỗi
   ký gắn đúng một buổi. Mã chiếu đưa vào máy quét của Ban tổ chức thì ghi_diem_danh trả "Mã này không
   thuộc thành viên nào"; mã cá nhân đưa vào hàm này thì bị từ chối ngay.
   Cửa sổ nhận: lệch -30…+40 giây so với đầu khung (mã cá nhân là -30…+60).

   Đổi gì:
   1. diem_danh.cach nhận thêm 'tu_quet'.
   2. public.tu_diem_danh(p_buoi, p_ma): kiểm người gọi, buổi, mã, giờ, quyền người chiếu, rồi ghi điểm
      danh cho CHÍNH người gọi. Phần danh sách học viên (ghi danh, đăng ký ca) và phần ghi vào/ra/du_gio/
      trễ chép từ ghi_diem_danh bản đang chạy (0039, md5 thân hàm 301554de…, khớp máy chủ 12/12).
      Khác ghi_diem_danh ở các chỗ sau, có lý do ghi ngay trong thân hàm:
        - chỉ học viên gọi được; thành viên CLB nhờ Ban tổ chức quét (câu G6);
        - không dùng cho ca lượng giá (câu G1);
        - giờ ghi là now() của máy chủ, không nhận giờ từ máy học viên;
        - khung giờ: từ 30 phút trước giờ bắt đầu tới 2 giờ sau giờ kết thúc;
        - vào lần đầu chỉ tới 30 phút sau giờ bắt đầu; người đã vào thì quét ra lúc nào cũng được (câu G8);
        - ghi_boi là người chiếu (để lần lại mã của ai đã được dùng), cach = 'tu_quet';
        - quét lại trong 10 phút sau giờ vào coi là quét trùng, không ghi giờ ra.
      Người chiếu phải còn hoạt động, còn tài khoản (user_id), và điểm danh được buổi đó.
      Mọi lỗi trả {ok:false, loi} và không ghi gì; chỉ raise khi chưa đăng nhập.
   Trang chiếu đếm số đã điểm danh bằng so_tong_buoi có sẵn (người chiếu hợp lệ luôn qua thuoc_buoi),
   nên không thêm hàm phụ.
   Buổi sinh hoạt CLB (dot_id null) không đổi gì: hàm mới từ chối buổi CLB.
   Khi áp: dán NGUYÊN VĂN tệp vào apply_migration, rồi so md5(prosrc) với số ở phần kết quả chạy thử.
   ============================================================================ */

/* ============================================================ 1. Cách điểm danh mới */

alter table public.diem_danh drop constraint diem_danh_cach_check;
alter table public.diem_danh add constraint diem_danh_cach_check
  check (cach in ('qr', 'anh', 'tay', 'bo_sung', 'ma_dong', 'tu_quet'));

/* ============================================================ 2. Tự điểm danh bằng mã chiếu */

create function public.tu_diem_danh(p_buoi uuid, p_ma text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := noi_bo.toi(); b public.buoi; t public.thanh_vien; nc public.thanh_vien;
  c text := 'tu_quet'; l timestamptz := now();
  cu public.diem_danh; moi boolean; la_ra boolean := false; con_phut int;
  du_gio boolean; phan text[]; bm text; lech numeric;
begin
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  select * into t from public.thanh_vien where id = me;
  -- Thành viên CLB chưa có lối vào trong app (câu G6), nên máy chủ cũng chưa nhận.
  if t.loai <> 'hoc_vien' then
    return json_build_object('ok', false, 'loi', 'Mã chiếu chỉ dành cho học viên. Thành viên CLB nhờ Ban tổ chức quét Mã điểm danh của mình.');
  end if;

  -- Buổi của đợt, và người gọi có tên trong đợt: xét trước mọi câu báo có tên buổi.
  select * into b from public.buoi where id = p_buoi;
  if b.id is null then return json_build_object('ok', false, 'loi', 'Không tìm thấy buổi này.'); end if;
  if b.dot_id is null then
    return json_build_object('ok', false, 'loi', 'Buổi sinh hoạt CLB không dùng mã chiếu. Nhờ người điểm danh quét mã của bạn.');
  end if;
  if not exists (select 1 from public.dot_hoc_vien g
      where g.dot_id = b.dot_id and g.thanh_vien_id = t.id and g.trang_thai = 'ghi_danh') then
    return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten, 'loi', 'Bạn không có tên trong khóa học của buổi này.');
  end if;
  -- Ca lượng giá: Ban tổ chức nhìn mặt và quét ở cửa (câu G1), kể cả khi lỡ bấm nút chiếu.
  if b.phan = 'luong_gia' then
    return json_build_object('ok', false, 'loi', 'Ca lượng giá điểm danh ở cửa. Đưa Mã điểm danh của bạn cho Ban tổ chức quét.');
  end if;
  if b.can_dang_ky and not exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = t.id) then
    return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten,
      'loi', 'Bạn chưa đăng ký ca “' || b.ten || '”. Báo Ban tổ chức để được xếp vào ca này.');
  end if;
  if not noi_bo.dot_dang_mo(b.dot_id) then return json_build_object('ok', false, 'loi', 'Khóa học này không còn mở.'); end if;
  if b.dong then return json_build_object('ok', false, 'loi', 'Buổi đã đóng. Nhờ Ban tổ chức nếu cần sửa.'); end if;
  -- Mở mã chiếu nhầm buổi (ví dụ ca ngày mai) thì không ghi giờ hôm nay vào buổi đó.
  -- Đầu khung chỉ 30 phút: đủ giờ tính từ giờ vào (0032), vào quá sớm thì về sớm vẫn đủ giờ.
  if l < b.bat_dau - interval '30 minutes' or l > coalesce(b.ket_thuc, b.bat_dau + interval '4 hours') + interval '2 hours' then
    return json_build_object('ok', false, 'loi', 'Chưa tới giờ hoặc đã quá giờ điểm danh của buổi “' || b.ten || '”.');
  end if;

  -- Mã: NKTV2.<mã người chiếu>.<w>.<12 hex>
  phan := string_to_array(btrim(coalesce(p_ma, '')), '.');
  if coalesce(array_length(phan, 1), 0) = 4 and upper(phan[1]) = 'NKTV1' then
    return json_build_object('ok', false, 'loi', 'Đây là mã điểm danh của một người, không phải mã Ban tổ chức chiếu. Hãy quét mã trên màn hình chiếu.');
  end if;
  if coalesce(array_length(phan, 1), 0) <> 4 or upper(phan[1]) <> 'NKTV2' or phan[3] !~ '^\d{1,12}$' or phan[4] !~* '^[0-9a-f]{12}$' then
    return json_build_object('ok', false, 'loi', 'Mã không đọc được. Hướng camera vào mã trên màn hình chiếu rồi quét lại.');
  end if;
  select * into nc from public.thanh_vien where ma = upper(phan[2]);
  select k.bi_mat into bm from public.khoa_dong k where k.thanh_vien_id = nc.id;
  -- Chữ ký gắn buổi: mã của buổi (ca) khác cũng rơi vào đây.
  if nc.id is null or bm is null
     or lower(phan[4]) <> left(encode(extensions.hmac('chieu.' || b.id::text || '.' || phan[3], bm, 'sha256'), 'hex'), 12) then
    return json_build_object('ok', false, 'loi', 'Mã đang chiếu không phải của buổi “' || b.ten || '”. Kiểm tra màn hình chiếu đúng ca của bạn, hoặc báo Ban tổ chức.');
  end if;
  lech := extract(epoch from l) - phan[3]::numeric * 20;
  if lech < -30 or lech > 40 then
    return json_build_object('ok', false, 'het_han', true, 'loi', 'Mã đã hết hạn, có thể là ảnh chụp. Quét mã đang chiếu trên màn hình.');
  end if;
  -- Người chiếu phải điểm danh được buổi này: điều kiện của noi_bo.duoc_diem_danh (0041) cho buổi của đợt,
  -- viết cho người chiếu thay vì người gọi (buổi đóng đã bị chặn ở trên). Bị gỡ tài khoản thì khóa cũ hết dùng.
  -- coalesce bắt buộc: cap NULL làm cả biểu thức NULL, và "if not NULL" không chặn (bản nháp đầu lọt đúng lỗi này).
  if not coalesce(nc.hoat_dong and nc.user_id is not null and (nc.vai_tro = 'quan_tri' or nc.cap = 'Ban cố vấn'
      or (nc.loai = 'thanh_vien' and exists (select 1 from public.dot_ban_to_chuc v
        where v.dot_id = b.dot_id and v.thanh_vien_id = nc.id and v.vai in ('truong_ban', 'thu_ky', 'diem_danh')))), false) then
    return json_build_object('ok', false, 'loi', 'Mã này không do người được giao điểm danh buổi này chiếu. Báo Ban tổ chức.');
  end if;

  select * into cu from public.diem_danh where buoi_id = b.id and thanh_vien_id = t.id;
  moi := cu.buoi_id is null;
  -- Vào lần đầu chỉ tới 30 phút sau giờ bắt đầu (câu G8): người tới muộn hơn gặp Ban tổ chức để được nhìn mặt.
  -- Không có mốc này thì người vắng cả buổi quét một lần lúc tan là có tên, và buổi được công nhận (0038).
  if moi and l > b.bat_dau + interval '30 minutes' then
    return json_build_object('ok', false, 'loi', 'Đã quá giờ tự điểm danh vào buổi “' || b.ten || '”. Gặp Ban tổ chức để được quét Mã điểm danh của bạn.');
  end if;

  -- Ghi: chép từ ghi_diem_danh 0039. Hai cách song song thì giữ giờ vào sớm nhất.
  if moi then
    insert into public.diem_danh (buoi_id, thanh_vien_id, luc, cach, ghi_boi) values (b.id, t.id, l, c, nc.id)
    on conflict (buoi_id, thanh_vien_id) do update set luc = least(public.diem_danh.luc, excluded.luc)
    returning * into cu;
  elsif b.ra_sau_phut is null or l < cu.luc + interval '10 minutes' then
    -- Camera đọc lại mã, hoặc vừa được Ban tổ chức quét ở cửa: quét trùng, không phải điểm danh ra.
    update public.diem_danh set luc = least(luc, l) where buoi_id = b.id and thanh_vien_id = t.id returning * into cu;
  else
    update public.diem_danh set ra_luc = greatest(coalesce(ra_luc, l), l)
      where buoi_id = b.id and thanh_vien_id = t.id returning * into cu;
    la_ra := true;
    du_gio := cu.ra_luc >= cu.luc + make_interval(mins => b.ra_sau_phut);
    if not du_gio then
      con_phut := greatest(ceil(extract(epoch from cu.luc + make_interval(mins => b.ra_sau_phut) - cu.ra_luc) / 60)::int, 1);
    end if;
  end if;

  return json_build_object('ok', true, 'moi', moi, 'ra', la_ra, 'du_gio', du_gio, 'con_phut', con_phut,
    'id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'gen', t.gen, 'nha', t.nha, 'cap', t.cap, 'loai', t.loai,
    'hoat_dong', t.hoat_dong, 'luc', cu.luc, 'ra_luc', cu.ra_luc, 'cach', cu.cach,
    'tre_phut', case when cu.cach <> 'bo_sung' and cu.luc > b.bat_dau + make_interval(mins => b.tre_sau_phut) then ceil(extract(epoch from cu.luc - b.bat_dau) / 60)::int end);
end $$;

/* ============================================================ 3. Quyền gọi hàm */

revoke all on function public.tu_diem_danh(uuid, text) from public, anon;
grant execute on function public.tu_diem_danh(uuid, text) to authenticated;

notify pgrst, 'reload schema';
