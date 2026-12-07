-- 0032: Quét ra không chặn cứng nữa, chỉ báo chưa đủ giờ.
--
-- Anh Long chốt 07/12/2026: học viên về lúc nào thì cứ quét lúc đó, máy quét ghi nhận
-- bình thường. Quét lại lần nữa thì lấy giờ muộn hơn. App chỉ hiện một dòng báo là chưa
-- đủ thời gian để tính hoàn thành buổi, chứ không từ chối ghi.
--
-- Trước đây hàm từ chối ghi giờ ra khi chưa ở đủ buoi.ra_sau_phut phút, trả về con_phut
-- để máy quét bảo "quét lại sau N phút nữa". Người về sớm vì vậy không có giờ ra nào cả,
-- Ban tổ chức phải vào sửa tay.
--
-- Đổi lại: nhánh buổi có giờ ra luôn ghi ra_luc, lấy giờ muộn nhất giữa giờ đã có và giờ
-- vừa quét (phòng lượt quét cũ trong hàng chờ về muộn thì không kéo giờ ra lùi lại).
-- Thêm ô du_gio trong kết quả trả về: đúng là đã ở đủ giờ, sai là chưa đủ. Khi chưa đủ,
-- con_phut đổi nghĩa thành "còn thiếu bấy nhiêu phút", để máy quét nói đúng chuyện.
--
-- Nhánh buoi.ra_sau_phut để trống giữ nguyên: buổi đó vốn không tính giờ ra, quét lại chỉ
-- là quét trùng. Không đụng tới để buổi sinh hoạt CLB chạy y như cũ.
--
-- Đã soát trước khi sửa: ra_luc chỉ dùng để hiện giờ ra, đếm "Đã điểm danh ra", xuất CSV
-- và ô toi_ra của màn hình học viên. Không có báo cáo nào xét hoàn thành buổi dựa vào
-- ra_luc, nên việc ra_luc giờ có cả khi chưa đủ giờ không làm sai con số nào đang chạy.
-- Hàm dat_gio_ra (quản trị bấm "Ghi giờ ra bây giờ") vốn đã ghi thẳng không kiểm giờ.

create or replace function public.ghi_diem_danh(p_buoi uuid, p_khoa text, p_tv uuid, p_luc timestamptz, p_cach text)
returns json language plpgsql security definer set search_path = '' as $$
declare b public.buoi; t public.thanh_vien; c text := coalesce(p_cach, 'qr'); l timestamptz := coalesce(p_luc, now());
  cu public.diem_danh; moi boolean; la_ra boolean := false; con_phut int; trong_ds boolean;
  du_gio boolean; phan text[]; bm text; lech numeric;
begin
  select * into b from public.buoi where id = p_buoi;
  if b.id is null then raise exception 'Không tìm thấy buổi'; end if;
  if not noi_bo.duoc_diem_danh(p_buoi) then raise exception 'Bạn chưa được giao điểm danh buổi này'; end if;
  if b.dong and not noi_bo.la_quan_tri() then raise exception 'Buổi đã đóng. Nhờ quản trị mở lại nếu cần sửa.'; end if;
  if l > now() + interval '5 minutes' then l := now(); end if;
  if p_khoa like 'NKTV1.%' then
    phan := string_to_array(p_khoa, '.');
    if coalesce(array_length(phan, 1), 0) <> 4 or phan[3] !~ '^\d{1,12}$' then return json_build_object('ok', false, 'loi', 'Mã không đọc được. Thử quét lại.'); end if;
    select * into t from public.thanh_vien where ma = phan[2];
    select k.bi_mat into bm from public.khoa_dong k where k.thanh_vien_id = t.id;
    if t.id is null or bm is null or lower(phan[4]) <> left(encode(extensions.hmac(phan[2] || '.' || phan[3], bm, 'sha256'), 'hex'), 12) then
      return json_build_object('ok', false, 'loi', 'Mã không hợp lệ.');
    end if;
    lech := extract(epoch from l) - phan[3]::numeric * 20;
    if lech < -30 or lech > 60 then
      return json_build_object('ok', false, 'het_han', true, 'id', t.id, 'ho_ten', t.ho_ten, 'loi', 'Mã đã hết hạn, có thể là ảnh chụp. Nhờ bạn mở lại mã trên app.');
    end if;
    c := 'ma_dong';
  elsif p_khoa is not null then
    select * into t from public.thanh_vien where khoa_qr = p_khoa;
    if t.id is not null and c in ('qr', 'anh') and coalesce((select gia_tri = 'true'::jsonb from public.cai_dat where khoa = 'chi_nhan_ma_dong'), false) then
      return json_build_object('ok', false, 'ma_cu', true, 'id', t.id, 'ho_ten', t.ho_ten, 'loi', 'Mã cố định trên thẻ hoặc ảnh chụp không dùng để điểm danh. Nhờ bạn mở app → Mã điểm danh của tôi.');
    end if;
  else
    select * into t from public.thanh_vien where id = p_tv;
  end if;
  if t.id is null then return json_build_object('ok', false, 'loi', 'Mã này không thuộc thành viên nào.'); end if;

  -- Người quét phải thuộc danh sách của đúng buổi này.
  if b.dot_id is null then
    trong_ds := t.loai = 'thanh_vien';
    if not trong_ds then
      return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten,
        'loi', 'Đây là mã của học viên tập huấn, không thuộc buổi sinh hoạt CLB.');
    end if;
  else
    trong_ds := exists (select 1 from public.dot_hoc_vien g
      where g.dot_id = b.dot_id and g.thanh_vien_id = t.id and g.trang_thai = 'ghi_danh');
    if trong_ds and b.can_dang_ky then
      trong_ds := exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = t.id);
      if not trong_ds then
        return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten,
          'loi', t.ho_ten || ' chưa đăng ký ca này. Xếp vào ca rồi điểm danh lại.');
      end if;
    end if;
    if not trong_ds then
      return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten,
        'loi', 'Người này không có tên trong đợt tập huấn này.');
    end if;
  end if;

  -- Ghi tay sau buổi hơn 8 giờ thì không lấy giờ bấm làm giờ đến.
  if c = 'tay' and l > b.bat_dau + interval '8 hours' then c := 'bo_sung'; l := b.bat_dau; end if;
  select * into cu from public.diem_danh where buoi_id = b.id and thanh_vien_id = t.id;
  moi := cu.buoi_id is null;
  if moi then
    insert into public.diem_danh (buoi_id, thanh_vien_id, luc, cach, ghi_boi) values (b.id, t.id, l, c, noi_bo.toi())
    on conflict (buoi_id, thanh_vien_id) do update set luc = least(public.diem_danh.luc, excluded.luc)
    returning * into cu;
  elsif b.ra_sau_phut is null then
    update public.diem_danh set luc = least(luc, l) where buoi_id = b.id and thanh_vien_id = t.id returning * into cu;
  else
    -- Quét lại luôn ghi giờ ra, lấy giờ muộn nhất. Không chặn vì chưa đủ giờ.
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
