-- 0036: Con dấu điểm danh riêng cho từng buổi.
--
-- Anh Long 10/12/2026: mỗi buổi một ngày khác nhau nên con dấu phải in đúng ngày buổi đó.
-- Trước đây app chỉ có một con dấu cho cả đợt (dot.nhan_dien.moc), nên buổi thực hành 15/12
-- và 17/12 đều đóng con dấu ghi ngày buổi lý thuyết.
--
-- Thêm cột buoi.moc giữ đường dẫn ảnh trong kho anh-dot, giống cách dot.nhan_dien giữ đường
-- dẫn. Trống thì vé dùng con dấu chung của đợt, nên các đợt cũ không đổi gì.
--
-- Ảnh con dấu của buổi để ở thư mục con <dot>/buoi/ chứ không để thẳng trong <dot>/, vì hàm
-- lưu ảnh nhận diện đợt dọn mọi tệp lạ nằm thẳng trong <dot>/ — để chung là lưu ảnh đợt một
-- lần là xóa sạch con dấu các buổi.
--
-- luu_buoi_dot chỉ ghi đè moc khi lời gọi có gửi khóa 'moc'. Lời gọi cũ không có khóa đó thì
-- giữ nguyên con dấu, nên nút Đóng buổi hay chỗ nào lưu thiếu ô cũng không làm mất ảnh.

alter table public.buoi add column if not exists moc text;
comment on column public.buoi.moc is
  'Đường dẫn con dấu điểm danh riêng của buổi trong kho anh-dot. Trống thì vé dùng con dấu chung của đợt.';

create or replace function public.ds_buoi_dot(p_dot uuid)
returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc,
    'dia_diem', b.dia_diem, 'noi_dung', b.noi_dung, 'phan', b.phan, 'nhom_chon', b.nhom_chon,
    'can_dang_ky', b.can_dang_ky, 'suc_chua', b.suc_chua,
    'mo_dang_ky_tu', b.mo_dang_ky_tu, 'han_dang_ky', b.han_dang_ky,
    'tre_sau_phut', b.tre_sau_phut, 'ra_sau_phut', b.ra_sau_phut,
    'tinh_chuyen_can', b.tinh_chuyen_can, 'dong', b.dong, 'moc', b.moc,
    'so_dang_ky', (select count(*) from public.dang_ky_buoi k where k.buoi_id = b.id),
    'so_diem_danh', (select count(*) from public.diem_danh d where d.buoi_id = b.id),
    'toi_dang_ky', exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = noi_bo.toi()),
    'toi_vao', (select d.luc from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = noi_bo.toi()),
    'toi_ra', (select d.ra_luc from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = noi_bo.toi())
    ) order by b.bat_dau), '[]')
  from public.buoi b where b.dot_id = p_dot and noi_bo.thay_duoc_dot(p_dot)
$$;

create or replace function public.luu_buoi_dot(p_id uuid, p jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id; v_dot uuid; v_ten text := btrim(coalesce(p ->> 'ten', ''));
begin
  if v_ten = '' then raise exception 'Buổi phải có tên'; end if;
  if nullif(btrim(coalesce(p ->> 'bat_dau', '')), '') is null then raise exception 'Buổi phải có giờ bắt đầu'; end if;
  if v_id is null then
    v_dot := nullif(btrim(coalesce(p ->> 'dot_id', '')), '')::uuid;
  else
    select dot_id into v_dot from public.buoi where id = v_id;
    if v_dot is null then raise exception 'Buổi này không thuộc đợt tập huấn nào'; end if;
  end if;
  if not noi_bo.la_btc_dot(v_dot) then raise exception 'Chỉ trưởng ban, thư ký của đợt và quản trị được sửa buổi'; end if;

  if v_id is null then
    insert into public.buoi (dot_id, ten, bat_dau, ket_thuc, dia_diem, noi_dung, phan, nhom_chon,
      can_dang_ky, suc_chua, mo_dang_ky_tu, han_dang_ky, tre_sau_phut, ra_sau_phut, tinh_chuyen_can, moc, tao_boi)
    values (v_dot, v_ten,
      (p ->> 'bat_dau')::timestamptz,
      nullif(btrim(coalesce(p ->> 'ket_thuc', '')), '')::timestamptz,
      nullif(btrim(coalesce(p ->> 'dia_diem', '')), ''),
      nullif(btrim(coalesce(p ->> 'noi_dung', '')), ''),
      nullif(btrim(coalesce(p ->> 'phan', '')), ''),
      nullif(btrim(coalesce(p ->> 'nhom_chon', '')), ''),
      coalesce((p ->> 'can_dang_ky')::boolean, false),
      nullif(btrim(coalesce(p ->> 'suc_chua', '')), '')::int,
      nullif(btrim(coalesce(p ->> 'mo_dang_ky_tu', '')), '')::timestamptz,
      nullif(btrim(coalesce(p ->> 'han_dang_ky', '')), '')::timestamptz,
      coalesce(nullif(btrim(coalesce(p ->> 'tre_sau_phut', '')), '')::int, 10),
      nullif(btrim(coalesce(p ->> 'ra_sau_phut', '')), '')::int,
      coalesce((p ->> 'tinh_chuyen_can')::boolean, true),
      nullif(btrim(coalesce(p ->> 'moc', '')), ''),
      noi_bo.toi())
    returning id into v_id;
  else
    update public.buoi set
      ten = v_ten,
      bat_dau = (p ->> 'bat_dau')::timestamptz,
      ket_thuc = nullif(btrim(coalesce(p ->> 'ket_thuc', '')), '')::timestamptz,
      dia_diem = nullif(btrim(coalesce(p ->> 'dia_diem', '')), ''),
      noi_dung = nullif(btrim(coalesce(p ->> 'noi_dung', '')), ''),
      phan = nullif(btrim(coalesce(p ->> 'phan', '')), ''),
      nhom_chon = nullif(btrim(coalesce(p ->> 'nhom_chon', '')), ''),
      can_dang_ky = coalesce((p ->> 'can_dang_ky')::boolean, false),
      suc_chua = nullif(btrim(coalesce(p ->> 'suc_chua', '')), '')::int,
      mo_dang_ky_tu = nullif(btrim(coalesce(p ->> 'mo_dang_ky_tu', '')), '')::timestamptz,
      han_dang_ky = nullif(btrim(coalesce(p ->> 'han_dang_ky', '')), '')::timestamptz,
      tre_sau_phut = coalesce(nullif(btrim(coalesce(p ->> 'tre_sau_phut', '')), '')::int, 10),
      ra_sau_phut = nullif(btrim(coalesce(p ->> 'ra_sau_phut', '')), '')::int,
      tinh_chuyen_can = coalesce((p ->> 'tinh_chuyen_can')::boolean, true),
      -- Chỉ đổi con dấu khi lời gọi có gửi khóa 'moc'; gửi chuỗi rỗng là bỏ con dấu riêng.
      moc = case when p ? 'moc' then nullif(btrim(coalesce(p ->> 'moc', '')), '') else moc end,
      dong = coalesce((p ->> 'dong')::boolean, dong)
    where id = v_id;
  end if;
  perform noi_bo.ghi_nhat_ky_dot(v_dot, case when p_id is null then 'Thêm buổi' else 'Sửa buổi' end, v_ten);
  return v_id;
end $$;
