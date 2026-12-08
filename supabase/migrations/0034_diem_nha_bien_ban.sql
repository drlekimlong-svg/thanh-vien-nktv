-- 0034: Ban cố vấn cộng điểm thẳng cho nhà; biên bản sau mỗi buổi sinh hoạt (anh Long chốt 08/12/2026).
-- "Quản trị" trong tệp này là noi_bo.la_quan_tri(): quản trị và Ban cố vấn (0009). Cộng cho từng bạn đã có từ 0027 (cho_diem_cong).

/* ---------- 1. Điểm cộng thẳng cho cả nhà ---------- */
alter table public.diem_cong alter column thanh_vien_id drop not null;
alter table public.diem_cong add constraint diem_cong_nguoi_hoac_nha check (thanh_vien_id is not null or nha is not null);
comment on column public.diem_cong.thanh_vien_id is 'Null (0034): điểm cộng thẳng cho cả nhà ở cột nha, không gắn với ai.';

create function public.cho_diem_nha(p_nha text, p_diem numeric, p_ly_do text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not noi_bo.la_quan_tri() then raise exception 'Chỉ quản trị và Ban cố vấn cộng điểm cho nhà'; end if;
  if p_nha is null or not exists (select 1 from public.thanh_vien where nha = p_nha and loai = 'thanh_vien') then raise exception 'Không tìm thấy nhà'; end if;
  if p_diem is null or p_diem <= 0 or p_diem > 20 or p_diem * 2 <> trunc(p_diem * 2) then raise exception 'Điểm cộng từ 0,5 đến 20, bước 0,5'; end if;
  if nullif(btrim(p_ly_do), '') is null then raise exception 'Ghi lý do cho điểm'; end if;
  insert into public.diem_cong (thanh_vien_id, diem, ly_do, nha, cho_boi)
  values (null, p_diem, left(btrim(p_ly_do), 300), p_nha, noi_bo.toi())
  returning id into v_id;
  return v_id;
end $$;

-- Các lần cộng thẳng cho nhà trong một khoảng (Điểm nhóm). Ai đăng nhập cũng xem, như điểm nhóm;
-- tên người cho chỉ hiện với người xem được tên (quản trị, điểm danh, Ban cố vấn). Xóa bằng xoa_diem_cong của 0027.
create function public.ds_diem_cong_nha(p_tu timestamptz, p_den timestamptz) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if noi_bo.toi() is null then raise exception 'Chưa đăng nhập'; end if;
  return (select coalesce(json_agg(json_build_object('id', d.id, 'nha', d.nha, 'diem', d.diem, 'ly_do', d.ly_do, 'luc', d.luc,
      'cho_boi_ten', case when noi_bo.xem_duoc_ten() then (select t.ho_ten from public.thanh_vien t where t.id = d.cho_boi) end,
      'xoa_duoc', noi_bo.la_quan_tri()) order by d.luc desc), '[]')
    from public.diem_cong d
    where d.thanh_vien_id is null and d.luc >= p_tu and d.luc <= p_den);
end $$;

/* ---------- 2. Biên bản sau buổi sinh hoạt ---------- */
create table public.bien_ban (
  buoi_id uuid primary key references public.buoi(id) on delete cascade,
  noi_dung text not null default '' check (length(noi_dung) <= 8000),
  ket_luan text not null default '' check (length(ket_luan) <= 4000),
  viec_tiep text not null default '' check (length(viec_tiep) <= 4000),
  da_chot boolean not null default false,
  sua_boi uuid references public.thanh_vien(id) on delete set null,
  sua_luc timestamptz not null default now(),
  chot_boi uuid references public.thanh_vien(id) on delete set null,
  chot_luc timestamptz
);
comment on table public.bien_ban is 'Biên bản sau buổi sinh hoạt CLB (0034): nhà trực viết, quản trị và Ban cố vấn sửa được; cả CLB đọc sau khi chốt. Thời gian, sĩ số, điểm cộng không lưu ở đây mà tính lúc đọc.';
alter table public.bien_ban enable row level security;
revoke all on public.bien_ban from anon, authenticated;

-- Viết được biên bản buổi này: quản trị, Ban cố vấn, hoặc thành viên đang sinh hoạt của nhà trực buổi đó (đã vào nhà).
create function noi_bo.viet_bien_ban(p_buoi uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.buoi b where b.id = p_buoi and b.dot_id is null)
    and (noi_bo.la_quan_tri() or exists (
      select 1 from public.buoi b join public.thanh_vien t on t.nha = b.nhom_truc
      where b.id = p_buoi and t.user_id = auth.uid() and t.loai = 'thanh_vien' and t.hoat_dong
        and (t.vao_nha_tu is null or t.vao_nha_tu <= noi_bo.hom_nay())))
$$;

-- Một biên bản: phần tự điền (buổi, sĩ số theo cùng cách đếm với bang_diem_danh, điểm cộng trong ngày của buổi) và phần người viết điền.
-- Bản nháp chỉ người viết được thấy; đã chốt thì cả CLB đọc.
create function public.bien_ban(p_buoi uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare b public.buoi; v_viet boolean; v_bb public.bien_ban; v_ngay date;
begin
  if not (noi_bo.la_tv_clb() or noi_bo.la_quan_tri()) then raise exception 'Biên bản dành cho thành viên CLB'; end if;
  select * into b from public.buoi where id = p_buoi and dot_id is null;
  if b.id is null then raise exception 'Không tìm thấy buổi sinh hoạt'; end if;
  v_viet := noi_bo.viet_bien_ban(p_buoi);
  select * into v_bb from public.bien_ban where buoi_id = p_buoi;
  v_ngay := (b.bat_dau at time zone 'Asia/Ho_Chi_Minh')::date;
  return json_build_object(
    'buoi', json_build_object('id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc, 'dia_diem', b.dia_diem,
      'nhom_truc', b.nhom_truc, 'chu_tri', b.chu_tri, 'noi_dung', b.noi_dung, 'dong', b.dong),
    'si_so', (select json_build_object('dung', count(*) filter (where d.trang_thai = 'dung'), 'tre', count(*) filter (where d.trang_thai = 'tre'),
        'phep', count(*) filter (where d.trang_thai = 'phep'), 'vang', count(*) filter (where d.trang_thai = 'vang'), 'tong', count(*))
      from noi_bo.dong_diem_danh(b.bat_dau, b.bat_dau) d where d.buoi_id = p_buoi),
    'diem_cong', (select coalesce(json_agg(json_build_object('nha', c.nha, 'diem', c.diem, 'ly_do', c.ly_do, 'cho_ca_nha', c.thanh_vien_id is null)
        order by c.luc), '[]')
      from public.diem_cong c where c.nha is not null and (c.luc at time zone 'Asia/Ho_Chi_Minh')::date = v_ngay),
    'bien_ban', case when v_bb.buoi_id is not null and (v_bb.da_chot or v_viet) then json_build_object(
        'noi_dung', v_bb.noi_dung, 'ket_luan', v_bb.ket_luan, 'viec_tiep', v_bb.viec_tiep, 'da_chot', v_bb.da_chot,
        'sua_luc', v_bb.sua_luc, 'chot_luc', v_bb.chot_luc,
        'sua_boi_ten', (select t.ho_ten from public.thanh_vien t where t.id = v_bb.sua_boi),
        'chot_boi_ten', (select t.ho_ten from public.thanh_vien t where t.id = v_bb.chot_boi)) end,
    'viet_duoc', v_viet);
end $$;

-- Lưu nháp (p_chot false) hoặc chốt (true). Đã chốt thì sửa vẫn giữ là đã chốt; người và giờ chốt đầu tiên giữ nguyên.
create function public.luu_bien_ban(p_buoi uuid, p jsonb, p_chot boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.buoi;
begin
  select * into b from public.buoi where id = p_buoi and dot_id is null;
  if b.id is null then raise exception 'Không tìm thấy buổi sinh hoạt'; end if;
  if not noi_bo.viet_bien_ban(p_buoi) then raise exception 'Chỉ nhà trực buổi này, quản trị và Ban cố vấn viết biên bản'; end if;
  if b.bat_dau > now() then raise exception 'Buổi chưa bắt đầu, chưa viết biên bản được'; end if;
  if coalesce(p_chot, false) and nullif(btrim(coalesce(p ->> 'noi_dung', '')), '') is null then raise exception 'Ghi nội dung chính trước khi chốt'; end if;
  insert into public.bien_ban as x (buoi_id, noi_dung, ket_luan, viec_tiep, da_chot, sua_boi, sua_luc, chot_boi, chot_luc)
  values (p_buoi, coalesce(btrim(p ->> 'noi_dung'), ''), coalesce(btrim(p ->> 'ket_luan'), ''), coalesce(btrim(p ->> 'viec_tiep'), ''),
    coalesce(p_chot, false), noi_bo.toi(), now(),
    case when p_chot then noi_bo.toi() end, case when p_chot then now() end)
  on conflict (buoi_id) do update set noi_dung = excluded.noi_dung, ket_luan = excluded.ket_luan, viec_tiep = excluded.viec_tiep,
    da_chot = x.da_chot or excluded.da_chot, sua_boi = excluded.sua_boi, sua_luc = now(),
    chot_boi = case when x.da_chot then x.chot_boi else excluded.chot_boi end,
    chot_luc = case when x.da_chot then x.chot_luc else excluded.chot_luc end;
exception when check_violation then raise exception 'Biên bản quá dài (nội dung chính tối đa 8000 ký tự, kết luận và việc tiếp theo 4000)';
end $$;

-- Danh sách buổi sinh hoạt đã bắt đầu trong một khoảng, kèm trạng thái biên bản (chua, nhap, chot) và quyền viết của người hỏi.
create function public.ds_bien_ban(p_tu timestamptz, p_den timestamptz) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (noi_bo.la_tv_clb() or noi_bo.la_quan_tri()) then raise exception 'Biên bản dành cho thành viên CLB'; end if;
  return (select coalesce(json_agg(json_build_object('buoi_id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'nhom_truc', b.nhom_truc,
      'trang_thai', case when x.da_chot then 'chot' when x.buoi_id is not null then 'nhap' else 'chua' end,
      'viet_duoc', noi_bo.viet_bien_ban(b.id)) order by b.bat_dau desc), '[]')
    from public.buoi b left join public.bien_ban x on x.buoi_id = b.id
    where b.dot_id is null and b.bat_dau >= p_tu and b.bat_dau <= p_den and b.bat_dau <= now());
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function noi_bo.viet_bien_ban(uuid) from public, anon;
grant execute on function noi_bo.viet_bien_ban(uuid) to authenticated, service_role;
revoke all on function public.cho_diem_nha(text, numeric, text), public.ds_diem_cong_nha(timestamptz, timestamptz),
  public.bien_ban(uuid), public.luu_bien_ban(uuid, jsonb, boolean), public.ds_bien_ban(timestamptz, timestamptz) from public, anon;
grant execute on function public.cho_diem_nha(text, numeric, text), public.ds_diem_cong_nha(timestamptz, timestamptz),
  public.bien_ban(uuid), public.luu_bien_ban(uuid, jsonb, boolean), public.ds_bien_ban(timestamptz, timestamptz) to authenticated;
