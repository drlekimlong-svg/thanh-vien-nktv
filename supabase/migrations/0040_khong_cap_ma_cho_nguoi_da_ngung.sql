-- 0040: không cấp mã kích hoạt cho người đã ngừng hoạt động, và chốt giữ quản
-- trị phải đếm quản trị còn hoạt động.
--
-- Hai lỗ nhỏ, cùng một nguyên nhân: view noi_bo.thanh_vien_clb chỉ lọc
-- loai = 'thanh_vien', không lọc hoat_dong, nên mọi chỗ đọc view mà quên điều
-- kiện đó đều nhận cả người đã rời CLB.
--
-- 1. public.cap_ma_kich_hoat duyệt thẳng view nên cấp được mã cho người đã ngừng.
--    Đã xảy ra thật: bảng public.kich_hoat có 2 bản ghi cấp cho người đã ngừng
--    trong tháng 11/2026; cả hai chưa kích hoạt và mã đã hết hạn, nên chưa ai
--    vào được. Chỗ nguy là nếu người đã ngừng thuộc cấp có quyền thì kích hoạt
--    xong có lại nguyên quyền cũ: la_quan_tri, la_phu_trach và xem_duoc_ten
--    chỉ xét vai_tro và cap, không xét hoat_dong.
--    Màn cấp mã hàng loạt có lọc sẵn; chỗ hở là ô cấp mã trong hồ sơ từng người.
--    Chặn ở đây chứ không chặn trong view: danh sách thành viên cần thấy người
--    đã ngừng (có chip "Đã ngừng"), chỉ việc cấp mã là không được.
--
-- 2. noi_bo.giu_quan_tri đếm "còn quản trị nào khác không" mà không xét
--    hoat_dong, nên một tài khoản quản trị đã tắt hoạt động vẫn được tính là
--    hợp lệ. Khi nào quyền quản trị gắn với hoat_dong (bản vá 0041) thì chỗ này
--    thành hai quản trị trên giấy mà không quản trị nào dùng được.

create or replace function public.cap_ma_kich_hoat(p_ids uuid[])
  returns table(id uuid, ma text, ho_ten text, ma_kich_hoat text)
  language plpgsql security definer set search_path = '' as $$
declare
  bang constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  t record; m text; b bytea;
begin
  if not noi_bo.la_admin() then raise exception 'Chỉ quản trị được cấp mã kích hoạt'; end if;
  if exists (select 1 from noi_bo.thanh_vien_clb x where x.id = any(p_ids) and not x.hoat_dong) then
    raise exception 'Người đã ngừng hoạt động thì không cấp mã kích hoạt. Bật lại "Còn hoạt động" trước đã.';
  end if;
  for t in select x.id, x.ma, x.ho_ten from noi_bo.thanh_vien_clb x where x.id = any(p_ids) order by x.ma loop
    b := extensions.gen_random_bytes(8); m := '';
    for i in 0..7 loop m := m || substr(bang, 1 + (get_byte(b, i) % length(bang)), 1); end loop;
    insert into public.kich_hoat (thanh_vien_id, ma_bam, het_han, tao_boi)
    values (t.id, extensions.crypt(m, extensions.gen_salt('bf', 8)), now() + interval '30 days', noi_bo.toi())
    on conflict (thanh_vien_id) do update set ma_bam = excluded.ma_bam, het_han = excluded.het_han, lan_sai = 0, khoa_den = null, tao_boi = excluded.tao_boi, tao_luc = now();
    id := t.id; ma := t.ma; ho_ten := t.ho_ten; ma_kich_hoat := m;
    return next;
  end loop;
end $$;

create or replace function noi_bo.giu_quan_tri() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if old.vai_tro = 'quan_tri' and old.user_id is not null
     and (tg_op = 'DELETE' or new.vai_tro <> 'quan_tri' or new.user_id is null or not new.hoat_dong)
     and not exists (select 1 from noi_bo.thanh_vien_clb x
       where x.vai_tro = 'quan_tri' and x.user_id is not null and x.hoat_dong and x.id <> old.id) then
    raise exception 'Cần giữ ít nhất một tài khoản quản trị đã kích hoạt và còn hoạt động';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
