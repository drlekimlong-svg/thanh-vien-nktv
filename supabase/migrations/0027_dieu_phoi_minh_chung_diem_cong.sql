-- Điều chỉnh Phân công (anh Long yêu cầu 30/11/2026, sau khi 0026 lên trang thật). Anh duyệt "Áp và đẩy", áp cùng ngày.
-- Chạy thử trước khi áp trên cơ sở dữ liệu thật trong giao dịch đã hoàn tác (scratchpad thu_0027_ca.sql, 22 ca đạt).
--   1. Người điều phối do quản trị (vai_tro = 'quan_tri') chọn, kể cả Ban cố vấn: Ban cố vấn không còn tự động là điều phối.
--      Danh sách chuyển từ cai_dat.dieu_phoi (Ban cố vấn sửa được mọi khóa cai_dat) sang bảng dieu_phoi chỉ quản trị ghi.
--      Lúc viết, cai_dat.dieu_phoi chưa có giá trị nên không cần chép dữ liệu cũ.
--   2. Việc được nghiệm thu (thao tác 'duyet') thì mỗi người làm tự có một dòng minh chứng trong hoat_dong_ghi_nhan
--      (loai 'viec', trạng thái đạt, gắn viec_id), hiện ở Hồ sơ năng lực để xét năng lực và xét hoàn thành.
--      Mở lại việc thì gỡ các dòng này; nghiệm thu lại thì ghi lại.
--   3. Điểm cộng cá nhân: quản trị và Ban cố vấn cho (từ 0,5 đến 20, bước 0,5, có lý do; gắn một việc đã nghiệm thu hoặc
--      không). Không tự cho mình. Điểm ghi kèm nhà của người nhận lúc cho (không ghi nhà nếu chưa có nhà hoặc là Ban cố vấn,
--      cùng quy tắc với diem_nhom), và cộng vào điểm nhà: điểm nhà năm học = trung bình các buổi + tổng điểm cộng của nhà.
--      diem_nhom giữ nguyên; tổng điểm cộng theo nhà lấy qua hàm diem_cong_nha.

/* ---------- 1. Người điều phối ---------- */
create table public.dieu_phoi (
  thanh_vien_id uuid primary key references public.thanh_vien(id) on delete cascade,
  dat_boi uuid references public.thanh_vien(id) on delete set null,
  dat_luc timestamptz not null default now()
);
alter table public.dieu_phoi enable row level security;
revoke all on public.dieu_phoi from anon, authenticated;

create or replace function noi_bo.dieu_phoi() returns boolean language sql stable security definer set search_path = '' as $$
  select noi_bo.la_tv_clb() and (noi_bo.la_admin() or exists (select 1 from public.dieu_phoi d where d.thanh_vien_id = noi_bo.toi()))
$$;

create function public.ds_dieu_phoi() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when noi_bo.la_admin() then coalesce((select array_agg(d.thanh_vien_id) from public.dieu_phoi d), '{}') end
$$;

-- Đặt lại cả danh sách. Chỉ giữ thành viên CLB đang sinh hoạt; quản trị luôn là điều phối nên không cần có tên ở đây.
create function public.dat_dieu_phoi(p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not noi_bo.la_admin() then raise exception 'Chỉ quản trị chọn người điều phối'; end if;
  delete from public.dieu_phoi where thanh_vien_id <> all (coalesce(p_ids, '{}'));
  insert into public.dieu_phoi (thanh_vien_id, dat_boi)
  select distinct t.id, noi_bo.toi() from public.thanh_vien t
  where t.id = any (coalesce(p_ids, '{}')) and t.loai = 'thanh_vien' and t.hoat_dong
  on conflict do nothing;
end $$;

/* ---------- 2. Minh chứng khi nghiệm thu ---------- */
alter table public.hoat_dong_ghi_nhan add column viec_id uuid references public.viec(id);
alter table public.hoat_dong_ghi_nhan drop constraint hoat_dong_ghi_nhan_loai_check;
alter table public.hoat_dong_ghi_nhan add constraint hoat_dong_ghi_nhan_loai_check
  check (loai in ('chuyen_de', 'chuong_trinh', 'trao_lai', 'khac', 'viec'));
-- Dòng loại 'viec' chỉ do nghiệm thu tạo ra (thành viên tự gửi không có viec_id nên bị chặn).
alter table public.hoat_dong_ghi_nhan add constraint hoat_dong_ghi_nhan_viec_check check (loai <> 'viec' or viec_id is not null);
create unique index hoat_dong_ghi_nhan_viec_mot_lan on public.hoat_dong_ghi_nhan (viec_id, thanh_vien_id) where loai = 'viec';

/* ---------- 3. Điểm cộng ---------- */
create table public.diem_cong (
  id uuid primary key default gen_random_uuid(),
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  diem numeric(4,1) not null check (diem > 0 and diem <= 20),
  ly_do text not null check (length(btrim(ly_do)) between 1 and 300),
  viec_id uuid references public.viec(id) on delete set null,
  nha text,
  cho_boi uuid references public.thanh_vien(id) on delete set null,
  luc timestamptz not null default now()
);
create index on public.diem_cong (thanh_vien_id);
create index on public.diem_cong (nha, luc);
comment on column public.diem_cong.nha is 'Nhà của người nhận lúc cho điểm; NULL: không cộng vào nhà (chưa có nhà hoặc Ban cố vấn).';
alter table public.diem_cong enable row level security;
revoke all on public.diem_cong from anon, authenticated;

create function public.cho_diem_cong(p_tv uuid, p_diem numeric, p_ly_do text, p_viec uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.thanh_vien; v_id uuid;
begin
  if not noi_bo.la_quan_tri() then raise exception 'Chỉ quản trị và Ban cố vấn cho điểm cộng'; end if;
  if p_tv = noi_bo.toi() then raise exception 'Không tự cho điểm cộng cho mình'; end if;
  select * into t from public.thanh_vien where id = p_tv and loai = 'thanh_vien';
  if t.id is null then raise exception 'Không tìm thấy thành viên'; end if;
  if p_diem is null or p_diem <= 0 or p_diem > 20 or p_diem * 2 <> trunc(p_diem * 2) then raise exception 'Điểm cộng từ 0,5 đến 20, bước 0,5'; end if;
  if nullif(btrim(p_ly_do), '') is null then raise exception 'Ghi lý do cho điểm'; end if;
  if p_viec is not null and not exists (select 1 from public.viec_nguoi n join public.viec v on v.id = n.viec_id
      where n.viec_id = p_viec and n.thanh_vien_id = p_tv and v.trang_thai = 'xong')
  then raise exception 'Điểm theo việc chỉ cho người làm, sau khi việc đã nghiệm thu'; end if;
  insert into public.diem_cong (thanh_vien_id, diem, ly_do, viec_id, nha, cho_boi)
  values (p_tv, p_diem, left(btrim(p_ly_do), 300), p_viec,
    case when t.cap is distinct from 'Ban cố vấn' and t.nha is not null
          and (t.vao_nha_tu is null or t.vao_nha_tu <= noi_bo.hom_nay()) then t.nha end,
    noi_bo.toi())
  returning id into v_id;
  return v_id;
end $$;

create function public.xoa_diem_cong(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not noi_bo.la_quan_tri() then raise exception 'Chỉ quản trị và Ban cố vấn sửa điểm cộng'; end if;
  delete from public.diem_cong where id = p_id;
  if not found then raise exception 'Không tìm thấy điểm cộng'; end if;
end $$;

-- Điểm cộng của một người: chính người đó, quản trị và Ban cố vấn xem được (cùng quyền với Hồ sơ năng lực).
create function public.diem_cong_cua(p_tv uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', d.id, 'diem', d.diem, 'ly_do', d.ly_do, 'viec_id', d.viec_id, 'nha', d.nha,
      'luc', d.luc, 'cho_boi_ten', (select t.ho_ten from public.thanh_vien t where t.id = d.cho_boi),
      'xoa_duoc', noi_bo.la_quan_tri()) order by d.luc desc), '[]')
  from public.diem_cong d
  where d.thanh_vien_id = p_tv and (p_tv = noi_bo.toi() or noi_bo.la_quan_tri())
$$;

-- Tổng điểm cộng theo nhà trong một khoảng (màn Điểm nhóm). Ai đã đăng nhập cũng xem được, như diem_nhom.
create function public.diem_cong_nha(p_tu timestamptz, p_den timestamptz)
returns table (nha text, tong numeric, so_luot int)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if noi_bo.toi() is null then raise exception 'Chưa đăng nhập'; end if;
  return query
  select d.nha, sum(d.diem), count(*)::int from public.diem_cong d
  where d.nha is not null and d.luc >= p_tu and d.luc <= p_den
  group by d.nha order by d.nha;
end $$;

/* ---------- Thay hai hàm của 0026 ---------- */
-- xem_viec: thêm điểm cộng của việc và quyền cho điểm (quản trị, Ban cố vấn).
create or replace function public.xem_viec(p_id uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v public.viec; v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi(); v_lam boolean; v_duyet boolean;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into v from public.viec where id = p_id;
  if v.id is null then raise exception 'Không tìm thấy việc'; end if;
  v_lam := exists (select 1 from public.viec_nguoi n where n.viec_id = p_id and n.thanh_vien_id = v_toi);
  v_duyet := coalesce(v.nguoi_duyet, v.tao_boi) = v_toi or v_dp;
  return (noi_bo.viec_json(v, v_dp)::jsonb || jsonb_build_object('mo_ta', v.mo_ta, 'tao_luc', v.tao_luc, 'xong_luc', v.xong_luc,
    'nguoi_duyet_rieng', v.nguoi_duyet,
    'la_nguoi_lam', v_lam, 'la_nguoi_duyet', v_duyet, 'dieu_phoi', v_dp, 'cho_diem_duoc', noi_bo.la_quan_tri(),
    'cap_nhat', case when v_lam or v_duyet then coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'loai', c.loai,
        'noi_dung', c.noi_dung, 'tien_do', c.tien_do, 'luc', c.luc, 'nguoi', c.nguoi,
        'nguoi_ten', (select t.ho_ten from public.thanh_vien t where t.id = c.nguoi)) order by c.luc desc)
      from public.viec_cap_nhat c where c.viec_id = p_id), '[]') end,
    'diem_cong', case when v_lam or v_duyet or noi_bo.la_quan_tri() then coalesce((select jsonb_agg(jsonb_build_object('id', d.id,
        'thanh_vien_id', d.thanh_vien_id, 'ho_ten', (select t.ho_ten from public.thanh_vien t where t.id = d.thanh_vien_id),
        'diem', d.diem, 'ly_do', d.ly_do, 'luc', d.luc) order by d.luc)
      from public.diem_cong d where d.viec_id = p_id), '[]') end))::json;
end $$;

-- thao_tac_viec: nghiệm thu ghi minh chứng cho từng người làm; mở lại thì gỡ minh chứng.
create or replace function public.thao_tac_viec(p_id uuid, p_viec text, p_noi_dung text, p_tien_do int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.viec; v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi();
  v_lam boolean; v_duyet boolean; v_nd text := nullif(left(btrim(p_noi_dung), 1000), '');
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into v from public.viec where id = p_id for update;
  if v.id is null then raise exception 'Không tìm thấy việc'; end if;
  v_lam := exists (select 1 from public.viec_nguoi n where n.viec_id = p_id and n.thanh_vien_id = v_toi);
  v_duyet := coalesce(v.nguoi_duyet, v.tao_boi) = v_toi or v_dp;
  if p_tien_do is not null and (p_tien_do < 0 or p_tien_do > 100) then raise exception 'Tiến độ từ 0 đến 100'; end if;

  if p_viec = 'nhan' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec_nguoi set nhan_luc = now(), bao_ban = null where viec_id = p_id and thanh_vien_id = v_toi;
    update public.viec set trang_thai = 'dang' where id = p_id and trang_thai = 'chua';
  elsif p_viec = 'bao_ban' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v_nd is null then raise exception 'Ghi ngắn lý do bận để người giao sắp xếp lại'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec_nguoi set bao_ban = left(v_nd, 300), nhan_luc = null where viec_id = p_id and thanh_vien_id = v_toi;
  elsif p_viec = 'cap_nhat' then
    if not (v_lam or v_duyet) then raise exception 'Bạn không ở trong việc này'; end if;
    if v_nd is null and p_tien_do is null then raise exception 'Nhập nội dung cập nhật'; end if;
    if v.trang_thai in ('xong', 'huy') then raise exception 'Việc đã đóng'; end if;
    if v_lam then
      update public.viec set tien_do = coalesce(p_tien_do, tien_do), trang_thai = case when trang_thai = 'chua' then 'dang' else trang_thai end where id = p_id;
      update public.viec_nguoi set nhan_luc = coalesce(nhan_luc, now()), bao_ban = null where viec_id = p_id and thanh_vien_id = v_toi;
    end if;
  elsif p_viec = 'gui_duyet' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec set trang_thai = 'duyet', tien_do = 100 where id = p_id;
  elsif p_viec = 'duyet' then
    if not v_duyet then raise exception 'Bạn không phải người duyệt việc này'; end if;
    if v.trang_thai <> 'duyet' then raise exception 'Việc chưa gửi duyệt'; end if;
    update public.viec set trang_thai = 'xong', xong_luc = now() where id = p_id;
    -- Minh chứng cho Hồ sơ năng lực: mỗi người làm một dòng, đã xác nhận bởi người nghiệm thu.
    insert into public.hoat_dong_ghi_nhan (thanh_vien_id, loai, ten, ngay, trang_thai, xu_ly_boi, xu_ly_luc, viec_id)
    select n.thanh_vien_id, 'viec',
      left(v.tieu_de || coalesce(' · ' || (select c.ten from public.chuong_trinh c where c.id = v.chuong_trinh_id), ''), 200),
      noi_bo.hom_nay(), 'dat', v_toi, now(), p_id
    from public.viec_nguoi n where n.viec_id = p_id
    on conflict do nothing;
  elsif p_viec = 'tra_lai' then
    if not v_duyet then raise exception 'Bạn không phải người duyệt việc này'; end if;
    if v.trang_thai <> 'duyet' then raise exception 'Việc chưa gửi duyệt'; end if;
    if v_nd is null then raise exception 'Ghi điều cần sửa'; end if;
    update public.viec set trang_thai = 'dang' where id = p_id;
  elsif p_viec = 'huy' then
    if not v_dp then raise exception 'Chỉ người điều phối hủy việc'; end if;
    if v.trang_thai = 'huy' then raise exception 'Việc đã hủy'; end if;
    update public.viec set trang_thai = 'huy' where id = p_id;
    delete from public.hoat_dong_ghi_nhan where viec_id = p_id and loai = 'viec';
  elsif p_viec = 'mo_lai' then
    if not v_dp then raise exception 'Chỉ người điều phối mở lại việc'; end if;
    if v.trang_thai not in ('xong', 'huy') then raise exception 'Việc đang mở'; end if;
    update public.viec set trang_thai = 'dang', xong_luc = null where id = p_id;
    delete from public.hoat_dong_ghi_nhan where viec_id = p_id and loai = 'viec';
  else
    raise exception 'Thao tác không hợp lệ';
  end if;
  insert into public.viec_cap_nhat (viec_id, nguoi, loai, noi_dung, tien_do) values (p_id, v_toi, p_viec, v_nd, p_tien_do);
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function public.ds_dieu_phoi(), public.dat_dieu_phoi(uuid[]), public.cho_diem_cong(uuid, numeric, text, uuid),
  public.xoa_diem_cong(uuid), public.diem_cong_cua(uuid), public.diem_cong_nha(timestamptz, timestamptz) from public, anon;
grant execute on function public.ds_dieu_phoi(), public.dat_dieu_phoi(uuid[]), public.cho_diem_cong(uuid, numeric, text, uuid),
  public.xoa_diem_cong(uuid), public.diem_cong_cua(uuid), public.diem_cong_nha(timestamptz, timestamptz) to authenticated;
