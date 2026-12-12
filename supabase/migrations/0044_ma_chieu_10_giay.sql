/* ============================================================================
   Migration 0044 — Mã chiếu đổi sau 10 giây (Gói 5, điểm danh hai chiều)
   ĐÃ ÁP 12/12/2026 khoảng 15:09 (anh duyệt "Đổi ngay"); md5 thân hàm sau khi áp 93aba033c6a1570f3c3e22a8108e4bc1 khớp; chạy thử hoàn tác 6/6 ca trước khi áp.
   Viết 12/12/2026 theo câu hỏi của anh Long "vòng lặp có thể giảm còn 10 giây không", anh duyệt "Đổi ngay".
   Chỉ đổi hai dòng của public.tu_diem_danh (0043):
     - w tính theo khung 10 giây: lech = giây Unix - w * 10 (trước: w * 20);
     - cửa sổ nhận lệch -15…+25 giây so với đầu khung (trước: -30…+40), nên ảnh chụp mã gửi đi
       chỉ dùng được khoảng nửa phút.
   Mọi phần khác giữ nguyên 0043. Phía học viên không đổi; trang chiếu (js/chieu-ma.js) dùng BUOC = 10.
   Máy chiếu còn bản cũ (20 giây) sẽ bị từ chối "Mã đã hết hạn" cho tới khi tải lại app.
   ============================================================================ */

create or replace function public.tu_diem_danh(p_buoi uuid, p_ma text) returns json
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
  -- Mã chiếu đổi sau 10 giây (0044, anh Long 12/12/2026): w = floor(giây / 10), nhận lệch -15…+25 giây.
  lech := extract(epoch from l) - phan[3]::numeric * 10;
  if lech < -15 or lech > 25 then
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

revoke all on function public.tu_diem_danh(uuid, text) from public, anon;
grant execute on function public.tu_diem_danh(uuid, text) to authenticated;

notify pgrst, 'reload schema';
