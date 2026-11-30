-- Lịch cố định của CLB, ngày kỷ niệm, ngày lễ và sinh nhật thành viên trên Lịch tuần (anh Long yêu cầu 30/11/2026).
-- Anh duyệt "Áp và đẩy hết" 01/12/2026, áp cùng ngày. Chạy thử trước khi áp: scratchpad thu_0028_ca.sql, 19 ca đạt.
--   * ngay_clb: ngày của CLB không phân công ai. Một lần, lặp hằng tuần (các thứ, có hoặc không có ngày cuối) hoặc
--     lặp hằng năm (cùng ngày, tháng). Lịch lặp có danh sách buổi nghỉ kèm lý do (nghỉ lễ…). ca null là cả ngày.
--     Điều phối thêm, sửa, xóa, đánh dấu nghỉ; mọi thành viên CLB xem.
--   * Sinh nhật: chỉ lưu ngày và tháng (sinh_ngay, sinh_thang), KHÔNG lưu năm sinh dù danh sách gửi lên có năm — đủ để hiện
--     bánh sinh nhật, ít dữ liệu cá nhân hơn. Thành viên tự sửa hoặc ẩn sinh nhật của mình (an_sinh_nhat); quản trị nạp
--     cả danh sách. Thành viên CLB đang sinh hoạt thấy họ tên người có sinh nhật trong khoảng đang xem.
--     29/02 hiện vào 28/02 ở năm không nhuận.
--   * Thay tong_quan (thêm ngay_clb, sinh_nhat) và phan_cong_cua_toi (thêm sinh nhật của mình); phần còn lại giữ nguyên 0026.
--   * Nạp sẵn: sinh hoạt CLB chiều Chủ nhật hằng tuần; tập huấn Junior thứ Tư hằng tuần tới 20/01/2027 (anh viết
--     20/01/2026, agent hiểu là 2027 vì đang là 11/2026; chưa có giờ nên để cả ngày); sinh nhật CLB 06/08 (thành lập
--     06/08/2015) và ngày CLB trực thuộc Hội Sinh viên 05/09 (2018) theo HO_SO_CLB_NKTV.md; mười ngày lễ, kỷ niệm dương lịch
--     của cả nước; Mùng 1 Tết Đinh Mùi 06/02/2027 (âm lịch, năm sau phải thêm tay).

/* ---------- Sinh nhật ---------- */
alter table public.thanh_vien add column sinh_ngay smallint check (sinh_ngay between 1 and 31);
alter table public.thanh_vien add column sinh_thang smallint check (sinh_thang between 1 and 12);
alter table public.thanh_vien add column an_sinh_nhat boolean not null default false;
alter table public.thanh_vien add constraint thanh_vien_sinh_nhat_check check (
  (sinh_ngay is null) = (sinh_thang is null)
  and (sinh_ngay is null or sinh_ngay <= case sinh_thang when 2 then 29 when 4 then 30 when 6 then 30 when 9 then 30 when 11 then 30 else 31 end));
comment on column public.thanh_vien.sinh_ngay is 'Ngày sinh nhật (không lưu năm sinh). Dùng hiện bánh sinh nhật trên Lịch tuần.';

-- Đặt sinh nhật một người: chính mình, hoặc quản trị. p_ngay, p_thang null là xóa; p_an null là giữ nguyên.
create function public.dat_sinh_nhat(p_tv uuid, p_ngay int, p_thang int, p_an boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tv uuid := coalesce(p_tv, noi_bo.toi());
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  if v_tv <> noi_bo.toi() and not noi_bo.la_admin() then raise exception 'Chỉ quản trị sửa sinh nhật của người khác'; end if;
  if (p_ngay is null) <> (p_thang is null) then raise exception 'Chọn cả ngày và tháng'; end if;
  update public.thanh_vien set sinh_ngay = p_ngay, sinh_thang = p_thang, an_sinh_nhat = coalesce(p_an, an_sinh_nhat)
  where id = v_tv and loai = 'thanh_vien';
  if not found then raise exception 'Không tìm thấy thành viên'; end if;
exception when check_violation then raise exception 'Ngày sinh nhật không hợp lệ';
end $$;

-- Quản trị nạp danh sách: [{id, ngay, thang}]. Trình duyệt đã khớp tên/mã và tách ngày, tháng; năm sinh không gửi lên.
create function public.dat_sinh_nhat_nhieu(p_ds jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare x jsonb; v_so int := 0;
begin
  if not noi_bo.la_admin() then raise exception 'Chỉ quản trị nạp danh sách sinh nhật'; end if;
  if jsonb_typeof(coalesce(p_ds, 'null')) <> 'array' or jsonb_array_length(p_ds) > 400 then raise exception 'Danh sách không hợp lệ'; end if;
  for x in select * from jsonb_array_elements(p_ds) loop
    begin
      update public.thanh_vien set sinh_ngay = (x ->> 'ngay')::smallint, sinh_thang = (x ->> 'thang')::smallint
      where id = (x ->> 'id')::uuid and loai = 'thanh_vien';
      if found then v_so := v_so + 1; end if;
    exception when check_violation then raise exception 'Ngày sinh nhật không hợp lệ ở dòng có id %', x ->> 'id';
    end;
  end loop;
  return v_so;
end $$;

/* ---------- Lịch cố định của CLB ---------- */
create table public.ngay_clb (
  id uuid primary key default gen_random_uuid(),
  loai text not null check (loai in ('sinh_hoat', 'tap_huan', 'ky_niem', 'le', 'khac')),
  ten text not null check (length(btrim(ten)) between 1 and 80),
  ghi_chu text check (length(ghi_chu) <= 300),
  ngay date not null,
  lap text not null default 'khong' check (lap in ('khong', 'tuan', 'nam')),
  lap_thu smallint[],
  lap_den date,
  ca smallint[],
  gio text check (length(gio) <= 20),
  nghi jsonb not null default '[]' check (jsonb_typeof(nghi) = 'array'),
  tao_boi uuid references public.thanh_vien(id) on delete set null,
  tao_luc timestamptz not null default now(),
  check (lap <> 'tuan' or (lap_thu is not null and cardinality(lap_thu) between 1 and 7 and lap_thu <@ '{1,2,3,4,5,6,7}'::smallint[])),
  check (lap = 'tuan' or (lap_thu is null and lap_den is null)),
  check (lap_den is null or lap_den >= ngay),
  check (ca is null or (cardinality(ca) between 1 and 3 and ca <@ '{0,1,2}'::smallint[]))
);
comment on table public.ngay_clb is 'Ngày cố định của CLB không phân công ai: sinh hoạt, tập huấn định kỳ, kỷ niệm, ngày lễ. nghi: [{ngay, ly_do}] các buổi nghỉ của lịch lặp.';
alter table public.ngay_clb enable row level security;
revoke all on public.ngay_clb from anon, authenticated;

-- Danh sách gốc (màn quản lý). Mọi thành viên CLB đọc được: không có dữ liệu cá nhân.
create function public.ds_ngay_clb() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'loai', c.loai, 'ten', c.ten, 'ghi_chu', c.ghi_chu, 'ngay', c.ngay, 'lap', c.lap,
      'lap_thu', c.lap_thu, 'lap_den', c.lap_den, 'ca', c.ca, 'gio', c.gio, 'nghi', c.nghi) order by c.loai, c.ngay), '[]')
  from public.ngay_clb c where noi_bo.la_tv_clb()
$$;

create function public.luu_ngay_clb(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_lap text := coalesce(p ->> 'lap', 'khong'); v_thu smallint[]; v_ca smallint[];
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối sửa lịch cố định của CLB'; end if;
  if nullif(btrim(p ->> 'ten'), '') is null then raise exception 'Nhập tên'; end if;
  if (p ->> 'ngay') is null then raise exception 'Chọn ngày'; end if;
  select array_agg(distinct x::smallint order by x::smallint) into v_thu from jsonb_array_elements_text(coalesce(p -> 'lap_thu', '[]')) x;
  select array_agg(distinct x::smallint order by x::smallint) into v_ca from jsonb_array_elements_text(coalesce(p -> 'ca', '[]')) x;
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

create function public.xoa_ngay_clb(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối sửa lịch cố định của CLB'; end if;
  delete from public.ngay_clb where id = p_id;
  if not found then raise exception 'Không tìm thấy mục này'; end if;
end $$;

-- Đánh dấu (p_nghi = true) hoặc bỏ đánh dấu một buổi nghỉ của lịch lặp.
create function public.nghi_ngay_clb(p_id uuid, p_ngay date, p_ly_do text, p_nghi boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.ngay_clb;
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối sửa lịch cố định của CLB'; end if;
  select * into c from public.ngay_clb where id = p_id;
  if c.id is null then raise exception 'Không tìm thấy mục này'; end if;
  if c.lap = 'khong' then raise exception 'Chỉ đánh dấu nghỉ cho lịch lặp; lịch một lần thì xóa'; end if;
  update public.ngay_clb set nghi = (select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(c.nghi) e where e ->> 'ngay' <> p_ngay::text)
    || case when p_nghi then jsonb_build_array(jsonb_build_object('ngay', p_ngay, 'ly_do', nullif(left(btrim(p_ly_do), 120), ''))) else '[]'::jsonb end
  where id = p_id;
end $$;

/* ---------- Thay hai hàm của 0026 ---------- */
create or replace function public.phan_cong_cua_toi() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('khoi', noi_bo.khoi(t.nam_y1, t.khoi_rieng), 'nam_y1', t.nam_y1, 'khoi_rieng', t.khoi_rieng,
    'dieu_phoi', noi_bo.dieu_phoi(),
    'sinh_ngay', t.sinh_ngay, 'sinh_thang', t.sinh_thang, 'an_sinh_nhat', t.an_sinh_nhat,
    'viec', coalesce((select json_agg(json_build_object('vai', x.vai, 'viec', noi_bo.viec_json(v, noi_bo.dieu_phoi())) order by v.han, v.tao_luc)
      from public.viec v
      cross join lateral (select case when exists (select 1 from public.viec_nguoi n where n.viec_id = v.id and n.thanh_vien_id = t.id)
                                        and v.trang_thai in ('chua', 'dang', 'duyet') then 'lam'
                                      when coalesce(v.nguoi_duyet, v.tao_boi) = t.id and v.trang_thai = 'duyet' then 'duyet' end as vai) x
      where x.vai is not null), '[]'))
  from public.thanh_vien t
  where t.user_id = auth.uid() and t.loai = 'thanh_vien' and t.hoat_dong
$$;

create or replace function public.tong_quan(p_tu date, p_den date) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_dp boolean := noi_bo.dieu_phoi();
  v_toi uuid := noi_bo.toi();
  v_muoi text := encode(extensions.gen_random_bytes(8), 'hex');
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  if p_tu is null or p_den is null or p_den < p_tu or p_den - p_tu > 62 then raise exception 'Khoảng ngày không hợp lệ (tối đa 63 ngày)'; end if;
  return json_build_object(
    'dieu_phoi', v_dp, 'toi', v_toi, 'tu', p_tu, 'den', p_den,
    'nguoi', coalesce((select json_agg(json_build_object(
        'id', case when v_dp or t.id = v_toi then t.id::text else left(md5(t.id::text || v_muoi), 12) end,
        'khoi', noi_bo.khoi(t.nam_y1, t.khoi_rieng), 'la_toi', t.id = v_toi,
        'ho_ten', case when v_dp then t.ho_ten end, 'ma', case when v_dp then t.ma end,
        'nha', case when v_dp then t.nha end, 'cap', case when v_dp then t.cap end,
        'so_viec', case when v_dp then (select count(*) from public.viec_nguoi n join public.viec v on v.id = n.viec_id
                                         where n.thanh_vien_id = t.id and v.trang_thai in ('chua', 'dang')) end)
        order by t.ma)
      from public.thanh_vien t where t.loai = 'thanh_vien' and t.hoat_dong), '[]'),
    'lich', coalesce((select json_agg(json_build_object(
        'id', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.id end,
        'pham_vi', l.pham_vi, 'khoi', l.khoi, 'chuong_trinh_id', l.chuong_trinh_id,
        'nguoi', case when l.pham_vi <> 'ca_nhan' then null
                      when v_dp or l.thanh_vien_id = v_toi then l.thanh_vien_id::text
                      else left(md5(l.thanh_vien_id::text || v_muoi), 12) end,
        'loai', case when l.pham_vi = 'ca_nhan' and not v_dp and l.thanh_vien_id <> v_toi then 'ban' else l.loai end,
        'tieu_de', case when l.pham_vi <> 'ca_nhan' or l.thanh_vien_id = v_toi then l.tieu_de end,
        'ghi_chu', case when l.pham_vi <> 'ca_nhan' or l.thanh_vien_id = v_toi then l.ghi_chu end,
        'nguoi_nhap', case when l.pham_vi = 'khoi' then (select t.ho_ten from public.thanh_vien t where t.id = l.tao_boi) end,
        'ngay', d.ngay, 'ca', l.ca, 'lap', l.lap_den is not null,
        'ngay_bd', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.ngay end,
        'lap_den', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.lap_den end,
        'lap_thu', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.lap_thu end,
        'sua_duoc', (l.pham_vi = 'ca_nhan' and l.thanh_vien_id = v_toi) or (l.pham_vi = 'khoi' and (v_dp or l.tao_boi = v_toi))
                    or (l.pham_vi = 'chuong_trinh' and v_dp))
        order by d.ngay, l.pham_vi)
      from public.lich_ban l
      cross join lateral (select g::date as ngay from generate_series(greatest(l.ngay, p_tu)::timestamp, least(coalesce(l.lap_den, l.ngay), p_den)::timestamp, interval '1 day') g) d
      where l.ngay <= p_den and coalesce(l.lap_den, l.ngay) >= p_tu
        and (l.lap_den is null or extract(isodow from d.ngay)::smallint = any (l.lap_thu))
        and (l.pham_vi <> 'ca_nhan' or exists (select 1 from public.thanh_vien t where t.id = l.thanh_vien_id and t.hoat_dong))), '[]'),
    'bo_qua', coalesce((select json_agg(json_build_object('lich_ban_id', b.lich_ban_id,
        'nguoi', case when v_dp or b.thanh_vien_id = v_toi then b.thanh_vien_id::text else left(md5(b.thanh_vien_id::text || v_muoi), 12) end))
      from public.lich_ban_bo_qua b), '[]'),
    'buoi', coalesce((select json_agg(json_build_object('id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc, 'dia_diem', b.dia_diem)
        order by b.bat_dau)
      from public.buoi b where b.dot_id is null and (b.bat_dau at time zone 'Asia/Ho_Chi_Minh')::date between p_tu and p_den), '[]'),
    'chuong_trinh', coalesce((select json_agg(json_build_object('id', c.id, 'ten', c.ten, 'mau', c.mau, 'tu_ngay', c.tu_ngay,
        'den_ngay', c.den_ngay, 'an', c.an) order by c.tu_ngay)
      from public.chuong_trinh c where (not c.an or v_dp) and c.tu_ngay <= greatest(p_den, noi_bo.hom_nay() + 60)
        and c.den_ngay >= least(p_tu, noi_bo.hom_nay())), '[]'),
    'viec', coalesce((select json_agg(noi_bo.viec_json(v, v_dp) order by v.han, v.tao_luc)
      from public.viec v where v.trang_thai in ('chua', 'dang', 'duyet') or (v.trang_thai = 'xong' and v.han between p_tu and p_den)), '[]'),
    -- 0028: lịch cố định của CLB đã trải theo ngày; so_nam: số năm kể từ ngày gốc (kỷ niệm lặp năm).
    'ngay_clb', coalesce((select json_agg(json_build_object('id', c.id, 'loai', c.loai, 'ten', c.ten, 'ghi_chu', c.ghi_chu, 'ngay', d.ngay,
        'ca', c.ca, 'gio', c.gio, 'lap', c.lap,
        'so_nam', case when c.lap = 'nam' then extract(year from d.ngay)::int - extract(year from c.ngay)::int end,
        'nghi', exists (select 1 from jsonb_array_elements(c.nghi) e where e ->> 'ngay' = d.ngay::text),
        'ly_do_nghi', (select e ->> 'ly_do' from jsonb_array_elements(c.nghi) e where e ->> 'ngay' = d.ngay::text limit 1))
        order by d.ngay, c.loai)
      from public.ngay_clb c
      cross join lateral (
        select g::date as ngay from generate_series(greatest(c.ngay, p_tu)::timestamp, least(coalesce(c.lap_den, p_den), p_den)::timestamp, interval '1 day') g
        where c.lap = 'tuan' and extract(isodow from g)::smallint = any (c.lap_thu)
        union all
        select c.ngay where c.lap = 'khong' and c.ngay between p_tu and p_den
        union all
        select x.ngay from (
          select make_date(y, extract(month from c.ngay)::int,
            case when extract(month from c.ngay) = 2 and extract(day from c.ngay) = 29 and not (y % 4 = 0 and (y % 100 <> 0 or y % 400 = 0))
                 then 28 else extract(day from c.ngay)::int end) as ngay
          from generate_series(extract(year from p_tu)::int, extract(year from p_den)::int) y where c.lap = 'nam') x
        where x.ngay between greatest(p_tu, c.ngay) and p_den) d), '[]'),
    -- 0028: sinh nhật trong khoảng (họ tên, nhà), bỏ người đã ẩn sinh nhật.
    'sinh_nhat', coalesce((select json_agg(json_build_object('ngay', d.ngay, 'ten', t.ho_ten, 'nha', t.nha, 'la_toi', t.id = v_toi) order by d.ngay, t.ho_ten)
      from public.thanh_vien t
      cross join lateral (
        select make_date(y, t.sinh_thang, case when t.sinh_thang = 2 and t.sinh_ngay = 29 and not (y % 4 = 0 and (y % 100 <> 0 or y % 400 = 0))
                                               then 28 else t.sinh_ngay end) as ngay
        from generate_series(extract(year from p_tu)::int, extract(year from p_den)::int) y) d
      where t.loai = 'thanh_vien' and t.hoat_dong and t.sinh_ngay is not null and not t.an_sinh_nhat and d.ngay between p_tu and p_den), '[]'));
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function public.dat_sinh_nhat(uuid, int, int, boolean), public.dat_sinh_nhat_nhieu(jsonb), public.ds_ngay_clb(),
  public.luu_ngay_clb(uuid, jsonb), public.xoa_ngay_clb(uuid), public.nghi_ngay_clb(uuid, date, text, boolean) from public, anon;
grant execute on function public.dat_sinh_nhat(uuid, int, int, boolean), public.dat_sinh_nhat_nhieu(jsonb), public.ds_ngay_clb(),
  public.luu_ngay_clb(uuid, jsonb), public.xoa_ngay_clb(uuid), public.nghi_ngay_clb(uuid, date, text, boolean) to authenticated;

/* ---------- Nạp sẵn ---------- */
insert into public.ngay_clb (loai, ten, ghi_chu, ngay, lap, lap_thu, lap_den, ca, gio) values
  ('sinh_hoat', 'Sinh hoạt CLB', 'Chủ nhật hằng tuần. Đánh dấu nghỉ các Chủ nhật trùng lễ, Tết.', '2026-11-29', 'tuan', '{7}', null, '{1}', '15:00–18:00'),
  ('tap_huan', 'Tập huấn Junior', 'Thứ Tư hằng tuần tới 20/01/2027. Chưa nhập giờ.', '2026-12-02', 'tuan', '{3}', '2027-01-20', null, null),
  ('ky_niem', 'Sinh nhật CLB', 'Thành lập 06/08/2015.', '2015-08-06', 'nam', null, null, null, null),
  ('ky_niem', 'Ngày CLB trực thuộc Hội Sinh viên Trường', 'Mốc 05/09/2018.', '2018-09-05', 'nam', null, null, null, null),
  ('le', 'Tết Dương lịch', 'Nghỉ lễ.', '2026-01-01', 'nam', null, null, null, null),
  ('le', 'Ngày Học sinh – Sinh viên Việt Nam', null, '2026-01-09', 'nam', null, null, null, null),
  ('le', 'Ngày Thầy thuốc Việt Nam', null, '2026-02-27', 'nam', null, null, null, null),
  ('le', 'Ngày Quốc tế Phụ nữ', null, '2026-03-08', 'nam', null, null, null, null),
  ('le', 'Ngày thành lập Đoàn TNCS Hồ Chí Minh', null, '2026-03-26', 'nam', null, null, null, null),
  ('le', 'Ngày Giải phóng miền Nam, thống nhất đất nước', 'Nghỉ lễ.', '2026-04-30', 'nam', null, null, null, null),
  ('le', 'Ngày Quốc tế Lao động', 'Nghỉ lễ.', '2026-05-01', 'nam', null, null, null, null),
  ('le', 'Quốc khánh', 'Nghỉ lễ.', '2026-09-02', 'nam', null, null, null, null),
  ('le', 'Ngày Phụ nữ Việt Nam', null, '2026-10-20', 'nam', null, null, null, null),
  ('le', 'Ngày Nhà giáo Việt Nam', null, '2026-11-20', 'nam', null, null, null, null),
  ('le', 'Mùng 1 Tết Đinh Mùi', 'Tết Nguyên đán theo âm lịch: năm sau thêm ngày mới.', '2027-02-06', 'khong', null, null, null, null);
