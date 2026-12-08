-- 0033: lưu lịch bận, lịch khối, lịch cố định CLB không còn báo "cannot extract elements from a scalar" (08/12/2026).
-- App gửi null kiểu JSON cho mảng không dùng (lap_thu khi không lặp, ca khi cả ngày). coalesce(p -> 'x', '[]') không bắt được
-- null kiểu JSON nên jsonb_array_elements_text báo lỗi: mọi lịch bận và lịch khối không lặp đều không lưu được từ 0026.
-- Chỉ thay coalesce(p -> 'x', '[]') bằng coalesce(nullif(p -> 'x', 'null'::jsonb), '[]'); phần còn lại giữ nguyên thân hàm của 0026, 0028.
-- create or replace giữ nguyên quyền thực thi đã cấp.

create or replace function public.luu_lich_ban(p_id uuid, p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi(); v_cu public.lich_ban;
  v_pv text := coalesce(p ->> 'pham_vi', 'ca_nhan'); v_loai text := p ->> 'loai';
  v_khoi text := p ->> 'khoi'; v_ct uuid := (p ->> 'chuong_trinh_id')::uuid;
  v_tieu text := nullif(btrim(p ->> 'tieu_de'), ''); v_ghi text := nullif(btrim(p ->> 'ghi_chu'), '');
  v_ca smallint[]; v_ngay date[]; v_lap_den date := (p ->> 'lap_den')::date; v_lap_thu smallint[]; v_d date; v_so int := 0;
  v_khoi_toi text;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select array_agg(distinct x::smallint order by x::smallint) into v_ca from jsonb_array_elements_text(coalesce(nullif(p -> 'ca', 'null'::jsonb), '[]')) x;
  select array_agg(distinct x::date order by x::date) into v_ngay from jsonb_array_elements_text(coalesce(nullif(p -> 'ngay_ds', 'null'::jsonb), '[]')) x;
  select array_agg(distinct x::smallint order by x::smallint) into v_lap_thu from jsonb_array_elements_text(coalesce(nullif(p -> 'lap_thu', 'null'::jsonb), '[]')) x;
  if v_ca is null then raise exception 'Chọn ít nhất một ca'; end if;
  if v_ngay is null then raise exception 'Chọn ít nhất một ngày'; end if;
  if cardinality(v_ngay) > 31 then raise exception 'Chọn tối đa 31 ngày một lần'; end if;
  -- Thêm mới không lùi quá 60 ngày; sửa thì giữ được ngày bắt đầu cũ của lịch lặp dài (ví dụ lâm sàng cả học kỳ).
  if (p_id is null and v_ngay[1] < noi_bo.hom_nay() - 60) or v_ngay[cardinality(v_ngay)] > noi_bo.hom_nay() + 400 then raise exception 'Ngày nằm ngoài khoảng cho phép'; end if;
  if v_lap_den is not null and (cardinality(v_ngay) > 1 or v_lap_thu is null) then raise exception 'Lặp hằng tuần: chọn một ngày bắt đầu và các thứ lặp'; end if;
  if v_lap_den is null then v_lap_thu := null; end if;

  if p_id is not null then
    select * into v_cu from public.lich_ban where id = p_id;
    if v_cu.id is null then raise exception 'Không tìm thấy lịch'; end if;
    v_pv := v_cu.pham_vi; v_khoi := v_cu.khoi; v_ct := v_cu.chuong_trinh_id;
    if not ((v_pv = 'ca_nhan' and v_cu.thanh_vien_id = v_toi) or (v_pv = 'khoi' and (v_dp or v_cu.tao_boi = v_toi)) or (v_pv = 'chuong_trinh' and v_dp))
    then raise exception 'Bạn không sửa được lịch này'; end if;
    if v_pv = 'chuong_trinh' then v_loai := 'moc'; end if;
    update public.lich_ban set loai = coalesce(v_loai, loai), tieu_de = v_tieu, ghi_chu = v_ghi, ngay = v_ngay[1], ca = v_ca,
      lap_den = v_lap_den, lap_thu = v_lap_thu where id = p_id;
    return 1;
  end if;

  if v_pv = 'ca_nhan' then
    if v_loai not in ('thi', 'lam_sang', 'truc', 'rieng') then raise exception 'Loại bận không hợp lệ'; end if;
    v_khoi := null; v_ct := null;
  elsif v_pv = 'khoi' then
    select noi_bo.khoi(t.nam_y1, t.khoi_rieng) into v_khoi_toi from public.thanh_vien t where t.id = v_toi;
    if v_khoi is null or (v_khoi is distinct from v_khoi_toi and not v_dp) then raise exception 'Bạn chỉ thêm được lịch của khối mình'; end if;
    if v_loai not in ('thi', 'lam_sang') then raise exception 'Lịch khối chỉ gồm thi và lâm sàng'; end if;
    if v_tieu is null then raise exception 'Nhập tên môn thi hoặc đợt lâm sàng'; end if;
    v_ct := null;
  elsif v_pv = 'chuong_trinh' then
    if not v_dp then raise exception 'Chỉ người điều phối thêm mốc chương trình'; end if;
    if v_ct is null or not exists (select 1 from public.chuong_trinh c where c.id = v_ct) then raise exception 'Không tìm thấy chương trình'; end if;
    if v_tieu is null then raise exception 'Nhập tên mốc'; end if;
    v_loai := 'moc'; v_khoi := null;
  else
    raise exception 'Phạm vi không hợp lệ';
  end if;

  foreach v_d in array v_ngay loop
    insert into public.lich_ban (pham_vi, thanh_vien_id, khoi, chuong_trinh_id, loai, tieu_de, ghi_chu, ngay, ca, lap_den, lap_thu, tao_boi)
    values (v_pv, case when v_pv = 'ca_nhan' then v_toi end, v_khoi, v_ct, v_loai, v_tieu, v_ghi, v_d, v_ca, v_lap_den, v_lap_thu, v_toi);
    v_so := v_so + 1;
  end loop;
  return v_so;
end $$;

create or replace function public.luu_ngay_clb(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_lap text := coalesce(p ->> 'lap', 'khong'); v_thu smallint[]; v_ca smallint[];
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối sửa lịch cố định của CLB'; end if;
  if nullif(btrim(p ->> 'ten'), '') is null then raise exception 'Nhập tên'; end if;
  if (p ->> 'ngay') is null then raise exception 'Chọn ngày'; end if;
  select array_agg(distinct x::smallint order by x::smallint) into v_thu from jsonb_array_elements_text(coalesce(nullif(p -> 'lap_thu', 'null'::jsonb), '[]')) x;
  select array_agg(distinct x::smallint order by x::smallint) into v_ca from jsonb_array_elements_text(coalesce(nullif(p -> 'ca', 'null'::jsonb), '[]')) x;
  if v_lap = 'tuan' and v_thu is null then raise exception 'Chọn các thứ lặp trong tuần'; end if;
  if v_lap <> 'tuan' then v_thu := null; end if;
  if p_id is null then
    insert into public.ngay_clb (loai, ten, ghi_chu, ngay, lap, lap_thu, lap_den, ca, gio, tao_boi)
    values (coalesce(p ->> 'loai', 'khac'), btrim(p ->> 'ten'), nullif(btrim(p ->> 'ghi_chu'), ''), (p ->> 'ngay')::date, v_lap, v_thu,
      case when v_lap = 'tuan' then (p ->> 'lap_den')::date end, v_ca, nullif(btrim(p ->> 'gio'), ''), noi_bo.toi())
    returning id into v_id;
  else
    update public.ngay_clb set loai = coalesce(p ->> 'loai', loai), ten = btrim(p ->> 'ten'), ghi_chu = nullif(btrim(p ->> 'ghi_chu'), ''),
      ngay = (p ->> 'ngay')::date, lap = v_lap, lap_thu = v_thu, lap_den = case when v_lap = 'tuan' then (p ->> 'lap_den')::date end,
      ca = v_ca, gio = nullif(btrim(p ->> 'gio'), '')
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Không tìm thấy mục này'; end if;
  end if;
  return v_id;
exception when check_violation then raise exception 'Thông tin chưa hợp lệ (ngày cuối phải sau ngày đầu, ca và thứ phải đúng)';
end $$;
