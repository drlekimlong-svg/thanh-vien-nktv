/* ============================================================================
   Migration 0039 — Buổi của chương trình hiện với thành viên CLB và có điểm danh
   CHƯA ÁP DỤNG. Chạy thử trên máy chủ thật tối 10/12/2026 trong giao dịch rồi hoàn tác (17 bước):
   đạt 17/17; chuyên cần, điểm nhóm, lịch sử điểm danh của thành viên không đổi; không còn dữ liệu thử.
   Không phụ thuộc 0038 (áp trước hay sau đều được).
   Viết tối 10/12/2026 theo yêu cầu của anh Long cùng tối:
     "Các buổi tập huấn, workshop vẫn hiện lịch trên tab Hôm nay của CLB, và vẫn có chức năng
      điểm danh. Vắng không trừ điểm của nhóm, không tính vào điểm nhóm giống như các buổi sinh
      hoạt cuối tuần vào CN, nhưng sẽ ghi nhận để cuối năm xét danh hiệu. Người điểm danh sẽ là
      trưởng ban của chương trình và thư ký của chương trình."

   "Chương trình" ở đây là đợt (bảng dot): đợt tập huấn, workshop. Buổi của chương trình là buổi
   có dot_id.

   Đã soát trước khi viết (đọc bản đang chạy trên máy chủ 10/12):
   - diem_nhom và bao_cao_chuyen_can đã lọc b.dot_id is null: buổi của chương trình không bao giờ
     vào điểm nhóm hay báo cáo chuyên cần của CLB.
   - noi_bo.dong_diem_danh với buổi có dot_id chỉ liệt kê học viên (ghi danh, hoặc đã đăng ký ca),
     nên chuyen_can và lich_su_cua_toi của thành viên không đổi khi thành viên có dòng điểm danh ở
     buổi của chương trình. Migration này KHÔNG sửa dong_diem_danh, diem_nhom, chuyen_can.
   - noi_bo.duoc_diem_danh với buổi có dot_id đã cho quản trị, trưởng ban, thư ký, người điểm danh
     của đợt: đúng ý anh, không sửa.
   - Thành viên CLB đọc bảng buoi qua REST chỉ thấy buổi không có dot_id (policy doc, 0014), và
     api.js dsBuoi lọc dot_id=is.null. Giữ nguyên; thêm hàm riêng buoi_chuong_trinh để Hôm nay,
     Lịch của CLB đọc buổi của chương trình.

   Đổi gì:
   1. ghi_diem_danh: buổi có dot_id nhận thêm thành viên CLB (loai = 'thanh_vien'), không cần ghi
      danh hay đăng ký ca. Học viên giữ đúng luật cũ. Buổi CLB (dot_id null) không đổi một chữ.
      Thân hàm chép từ bản đang chạy (0032), chỉ sửa nhánh else của "Người quét phải thuộc danh sách".
   2. bang_diem_danh, so_tong_buoi: buổi có dot_id cộng thêm thành viên CLB đã điểm danh (không liệt
      kê thành viên vắng: không ai bị coi là vắng ở buổi của chương trình).
   3. buoi_chuong_trinh(p_tu, p_den): buổi của chương trình cho thành viên CLB xem trên Hôm nay, Lịch.
   4. tham_gia_chuong_trinh(p_tv), bao_cao_tham_gia_ct(p_tu, p_den): ghi nhận để xét danh hiệu.
   ============================================================================ */

/* ============================================================ 1. Điểm danh */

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

  if b.dot_id is null then
    trong_ds := t.loai = 'thanh_vien';
    if not trong_ds then
      return json_build_object('ok', false, 'id', t.id, 'ho_ten', t.ho_ten,
        'loi', 'Đây là mã của học viên tập huấn, không thuộc buổi sinh hoạt CLB.');
    end if;
  elsif t.loai = 'thanh_vien' then
    -- Thành viên CLB dự buổi của chương trình (0039): ghi nhận, không cần ghi danh hay đăng ký ca.
    trong_ds := true;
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

-- Thành viên CLB đã điểm danh ở một buổi của chương trình (không ai bị coi là vắng).
create function noi_bo.tv_clb_o_buoi_ct(p_buoi uuid)
returns table (thanh_vien_id uuid, trang_thai text, luc timestamptz, tre_phut int, cach text, ra_luc timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.id,
    case when d.cach = 'bo_sung' or d.luc <= b.bat_dau + make_interval(mins => b.tre_sau_phut) then 'dung' else 'tre' end,
    d.luc,
    case when d.cach <> 'bo_sung' and d.luc > b.bat_dau + make_interval(mins => b.tre_sau_phut)
         then ceil(extract(epoch from d.luc - b.bat_dau) / 60)::int end,
    d.cach, d.ra_luc
  from public.buoi b
  join public.diem_danh d on d.buoi_id = b.id
  join public.thanh_vien t on t.id = d.thanh_vien_id and t.loai = 'thanh_vien'
  where b.id = p_buoi and b.dot_id is not null
$$;

-- Bản 0014 cộng thêm thành viên CLB đã điểm danh ở buổi của chương trình. Buổi CLB như cũ.
create or replace function public.bang_diem_danh(p_buoi uuid)
returns table (thanh_vien_id uuid, ma text, ho_ten text, gen int, nha text, cap text, trang_thai text,
               luc timestamptz, tre_phut int, cach text, ly_do text, ra_luc timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from (
    select t.id, t.ma, t.ho_ten, t.gen, t.nha, t.cap, d.trang_thai, d.luc, d.tre_phut, d.cach, d.ly_do, d.ra_luc
    from public.buoi b
    cross join lateral noi_bo.dong_diem_danh(b.bat_dau, b.bat_dau) d
    join public.thanh_vien t on t.id = d.thanh_vien_id
    where b.id = p_buoi and d.buoi_id = p_buoi
      and case when b.dot_id is null then noi_bo.xem_duoc_ten() or noi_bo.duoc_diem_danh(p_buoi)
               else noi_bo.co_vai_dot(b.dot_id, array['truong_ban', 'thu_ky', 'giang_vien', 'diem_danh']) end
    union all
    select t.id, t.ma, t.ho_ten, t.gen, t.nha, t.cap, x.trang_thai, x.luc, x.tre_phut, x.cach, null::text, x.ra_luc
    from public.buoi b
    cross join lateral noi_bo.tv_clb_o_buoi_ct(b.id) x
    join public.thanh_vien t on t.id = x.thanh_vien_id
    where b.id = p_buoi and b.dot_id is not null
      and noi_bo.co_vai_dot(b.dot_id, array['truong_ban', 'thu_ky', 'giang_vien', 'diem_danh'])
  ) z order by z.ho_ten
$$;

-- Bản đang chạy cộng thêm thành viên CLB đã điểm danh ở buổi của chương trình. Buổi CLB như cũ.
create or replace function public.so_tong_buoi(p_buoi uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'tong', count(*),
    'dung', count(*) filter (where d.trang_thai = 'dung'),
    'tre', count(*) filter (where d.trang_thai = 'tre'),
    'phep', count(*) filter (where d.trang_thai = 'phep'),
    'vang', count(*) filter (where d.trang_thai = 'vang'),
    'da_ra', count(*) filter (where d.ra_luc is not null))
  from (
    select d.trang_thai, d.ra_luc
    from public.buoi b
    cross join lateral noi_bo.dong_diem_danh(b.bat_dau, b.bat_dau) d
    where b.id = p_buoi and d.buoi_id = p_buoi
    union all
    select x.trang_thai, x.ra_luc from noi_bo.tv_clb_o_buoi_ct(p_buoi) x
  ) d
  where noi_bo.thuoc_buoi(p_buoi)
$$;

/* ============================================================ 2. Hôm nay, Lịch của CLB */

-- Buổi của chương trình cho thành viên CLB: đợt đang mở, và buổi của đợt đã kết thúc mà mình có điểm danh.
-- Không hiện đợt đang soạn. Kèm giờ vào, giờ ra của mình và vai của mình trong Ban tổ chức đợt.
create function public.buoi_chuong_trinh(p_tu timestamptz, p_den timestamptz) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', b.id, 'dot_id', d.id, 'dot_ma', d.ma, 'dot_ten', d.ten, 'nhan_dien', d.nhan_dien,
    'ten', b.ten, 'phan', b.phan, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc,
    'dia_diem', b.dia_diem, 'noi_dung', b.noi_dung, 'dong', b.dong, 'nhom_chon', b.nhom_chon,
    'ra_sau_phut', b.ra_sau_phut,
    'toi_vao', x.luc, 'toi_ra', x.ra_luc,
    'toi_vai', (select json_agg(v.vai order by v.vai) from public.dot_ban_to_chuc v
      where v.dot_id = d.id and v.thanh_vien_id = noi_bo.toi()))
    order by b.bat_dau), '[]')
  from public.buoi b
  join public.dot d on d.id = b.dot_id
  left join public.diem_danh x on x.buoi_id = b.id and x.thanh_vien_id = noi_bo.toi()
  where (noi_bo.la_tv_clb() or noi_bo.la_quan_tri())
    and b.bat_dau >= p_tu and b.bat_dau <= p_den
    and (d.trang_thai = 'mo' or (d.trang_thai = 'ket_thuc' and x.luc is not null))
$$;

/* ============================================================ 3. Ghi nhận để xét danh hiệu */

-- Buổi chương trình một thành viên đã dự. Chính người đó, hoặc người xem được tên (quản trị, Ban cố vấn,
-- người phụ trách) mới đọc được.
create function public.tham_gia_chuong_trinh(p_tv uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare kq json;
begin
  if p_tv is distinct from noi_bo.toi() and not noi_bo.xem_duoc_ten() then
    raise exception 'Không có quyền xem việc tham gia chương trình của người này'; end if;
  select coalesce(json_agg(json_build_object(
    'dot_id', d.id, 'dot_ma', d.ma, 'dot_ten', d.ten, 'buoi_id', b.id, 'buoi_ten', b.ten, 'phan', b.phan,
    'bat_dau', b.bat_dau, 'luc', x.luc, 'ra_luc', x.ra_luc,
    'vai', (select json_agg(v.vai order by v.vai) from public.dot_ban_to_chuc v where v.dot_id = d.id and v.thanh_vien_id = p_tv))
    order by b.bat_dau desc), '[]')
  into kq
  from public.diem_danh x
  join public.buoi b on b.id = x.buoi_id and b.dot_id is not null
  join public.dot d on d.id = b.dot_id
  join public.thanh_vien t on t.id = x.thanh_vien_id and t.loai = 'thanh_vien'
  where x.thanh_vien_id = p_tv;
  return kq;
end $$;

-- Bảng tổng cho cả CLB: mỗi thành viên số buổi chương trình đã dự và số chương trình.
create function public.bao_cao_tham_gia_ct(p_tu timestamptz, p_den timestamptz)
returns table (thanh_vien_id uuid, ma text, ho_ten text, gen int, nha text, cap text, so_buoi bigint, so_chuong_trinh bigint, chuong_trinh text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.ma, t.ho_ten, t.gen, t.nha, t.cap, count(*), count(distinct d.id),
    string_agg(distinct d.ma, ', ')
  from public.diem_danh x
  join public.buoi b on b.id = x.buoi_id and b.dot_id is not null
  join public.dot d on d.id = b.dot_id
  join public.thanh_vien t on t.id = x.thanh_vien_id and t.loai = 'thanh_vien'
  where b.bat_dau >= p_tu and b.bat_dau <= p_den and noi_bo.xem_duoc_ten()
  group by t.id
  order by t.nha nulls last, t.ho_ten
$$;

/* ============================================================ 4. Quyền gọi hàm */

revoke all on function public.ghi_diem_danh(uuid, text, uuid, timestamptz, text) from public, anon;
revoke all on function public.bang_diem_danh(uuid) from public, anon;
revoke all on function public.so_tong_buoi(uuid) from public, anon;
revoke all on function public.buoi_chuong_trinh(timestamptz, timestamptz) from public, anon;
revoke all on function public.tham_gia_chuong_trinh(uuid) from public, anon;
revoke all on function public.bao_cao_tham_gia_ct(timestamptz, timestamptz) from public, anon;
grant execute on function public.ghi_diem_danh(uuid, text, uuid, timestamptz, text) to authenticated;
grant execute on function public.bang_diem_danh(uuid) to authenticated;
grant execute on function public.so_tong_buoi(uuid) to authenticated;
grant execute on function public.buoi_chuong_trinh(timestamptz, timestamptz) to authenticated;
grant execute on function public.tham_gia_chuong_trinh(uuid) to authenticated;
grant execute on function public.bao_cao_tham_gia_ct(timestamptz, timestamptz) to authenticated;

revoke all on all functions in schema noi_bo from public, anon;
grant execute on all functions in schema noi_bo to authenticated, service_role;

notify pgrst, 'reload schema';
