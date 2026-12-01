-- Lịch 24 ô tính sao (anh Long yêu cầu 01/12/2026, chốt thiết kế cùng ngày):
--   1. Mở ô thì máy chủ mới trả câu hỏi và bắt đầu tính 30 giây (đóng ra mở lại không tính giờ lại).
--      Trả lời lần đầu mới tính: đúng là một sao (ô vàng có ngôi sao), sai hoặc hết giờ là cây thông (ô xanh).
--      Đáp án và giải thích chỉ trả về sau khi đã ghi lần trả lời.
--   2. Chỉ tính đúng ngày: ô mở từ l24_cau.ngay, nhận trả lời tới hết l24_cau.han (mặc định cùng ngày, giờ Việt Nam).
--      Qua hạn chưa trả lời thì mất sao; mở ra chỉ xem đáp án. Ô 1: lần đầu được ghi sau khi lên bản này vẫn tính.
--   3. Sau ô cuối, quản trị bấm chốt (bấm lại không cộng hai lần). Mỗi người từ 21 sao có một dòng diem_cong (0027):
--      Senior có nhà: +1 cho nhà, nhà Byakko +2 (ít thành viên). Junior: +1 điểm riêng (nha NULL), không tính cho nhà,
--      kể cả sau khi xếp nhà. Ban cố vấn chơi, có sao, không có điểm.
--   Câu hỏi và đáp án nạp bằng SQL ngoài kho công khai (tools/lich_24_o.py ghi private/lich_24_o.sql).

create table public.l24_cau (
  o smallint primary key check (o between 1 and 24),
  ngay date not null,
  han date not null,
  cau_hoi text not null,
  lua_chon jsonb not null check (jsonb_typeof(lua_chon) = 'array' and jsonb_array_length(lua_chon) between 2 and 6),
  dung smallint not null,
  giai_thich text not null default '',
  nguon text not null default '',
  check (han >= ngay),
  check (dung >= 0 and dung < jsonb_array_length(lua_chon))
);
comment on column public.l24_cau.han is 'Ngày cuối còn nhận trả lời tính sao (giờ Việt Nam).';

create table public.l24_tra_loi (
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  o smallint not null references public.l24_cau(o),
  mo_luc timestamptz not null default now(),
  chon smallint,
  dung boolean,
  tra_loi_luc timestamptz,
  primary key (thanh_vien_id, o)
);
comment on column public.l24_tra_loi.chon is 'Phương án đã chọn; -1 là hết giờ; NULL là đã mở, chưa trả lời.';

alter table public.l24_cau enable row level security;
alter table public.l24_tra_loi enable row level security;
revoke all on public.l24_cau, public.l24_tra_loi from anon, authenticated;

-- Còn 5 giây ân hạn cho đường truyền: quá 35 giây kể từ lúc mở mà chưa trả lời thì là hết giờ.
create function noi_bo.l24_het_gio(r public.l24_tra_loi) returns boolean language sql stable set search_path = '' as
$$ select r.chon is null and now() - r.mo_luc > interval '35 seconds' $$;

-- Câu kèm đáp án. r NULL: chưa trả lời mà đã qua hạn (chỉ xem).
create function noi_bo.l24_dap_an(c public.l24_cau, r public.l24_tra_loi) returns json language sql stable set search_path = '' as $$
  select json_build_object('o', c.o, 'cau_hoi', c.cau_hoi, 'lua_chon', c.lua_chon, 'dap_an', c.dung,
    'giai_thich', c.giai_thich, 'nguon', c.nguon, 'chon', r.chon, 'dung', r.dung, 'qua_han', r.o is null)
$$;

-- Luật điểm (một chỗ duy nhất): mọi thành viên CLB đang sinh hoạt, kèm số sao, số cây thông và điểm sẽ cộng.
create function noi_bo.l24_bang()
returns table (thanh_vien_id uuid, ma text, ho_ten text, gen int, cap text, nha text, sao int, cay int,
  diem numeric, nha_cong text, da_chot boolean, ly_do text)
language sql stable security definer set search_path = '' as $$
  with n as (select extract(year from max(ngay))::int as nam, count(*)::int as so_o from public.l24_cau),
  d as (
    select r.thanh_vien_id, count(*) filter (where r.dung)::int as sao,
      count(*) filter (where r.dung = false or noi_bo.l24_het_gio(r))::int as cay
    from public.l24_tra_loi r group by r.thanh_vien_id
  ),
  b as (
    select t.id, t.ma, t.ho_ten, t.gen, t.cap, t.nha, coalesce(d.sao, 0) as sao, coalesce(d.cay, 0) as cay,
      case when coalesce(d.sao, 0) < 21 then 0
           when t.cap = 'Senior' and t.nha is not null and (t.vao_nha_tu is null or t.vao_nha_tu <= noi_bo.hom_nay())
             then case when t.nha = 'Byakko' then 2 else 1 end
           when t.cap = 'Junior' then 1
           else 0 end as diem,
      case when coalesce(d.sao, 0) >= 21 and t.cap = 'Senior' and (t.vao_nha_tu is null or t.vao_nha_tu <= noi_bo.hom_nay())
        then t.nha end as nha_cong
    from public.thanh_vien t left join d on d.thanh_vien_id = t.id
    where t.loai = 'thanh_vien' and t.hoat_dong
  )
  select b.id, b.ma, b.ho_ten, b.gen, b.cap, b.nha, b.sao, b.cay, b.diem::numeric, b.nha_cong,
    exists (select 1 from public.diem_cong k where k.thanh_vien_id = b.id and k.ly_do like 'Lịch 24 ô Giáng sinh ' || n.nam || ':%'),
    'Lịch 24 ô Giáng sinh ' || n.nam || ': ' || b.sao || '/' || n.so_o || ' sao'
  from b cross join n
$$;

/* ---------- Thành viên ---------- */
-- Các ô có câu (ngày mở, hạn) và kết quả của tôi: dung true/false; NULL là đang mở, còn giờ.
create function public.lich_24_cua_toi() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  return json_build_object(
    'cau', coalesce((select json_agg(json_build_object('o', c.o, 'ngay', c.ngay, 'han', c.han) order by c.o) from public.l24_cau c), '[]'),
    'tra_loi', coalesce((select json_agg(json_build_object('o', r.o,
        'dung', case when noi_bo.l24_het_gio(r) then false else r.dung end) order by r.o)
      from public.l24_tra_loi r where r.thanh_vien_id = noi_bo.toi()), '[]'));
end $$;

-- Mở ô: lần đầu (còn hạn) thì ghi giờ mở và trả câu không kèm đáp án; đã trả lời, hết giờ hoặc qua hạn thì trả kèm đáp án.
create function public.mo_o_24(p_o int) returns json
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); c public.l24_cau; r public.l24_tra_loi;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into c from public.l24_cau where o = p_o;
  if c.o is null then raise exception 'Ô này chưa có câu hỏi'; end if;
  if noi_bo.hom_nay() < c.ngay then raise exception 'Ô % mở ngày %', p_o, to_char(c.ngay, 'DD/MM'); end if;
  insert into public.l24_tra_loi (thanh_vien_id, o) select v_toi, c.o where noi_bo.hom_nay() <= c.han on conflict do nothing;
  select * into r from public.l24_tra_loi where thanh_vien_id = v_toi and o = c.o for update;
  if r.o is null then return noi_bo.l24_dap_an(c, null); end if;
  if noi_bo.l24_het_gio(r) then
    update public.l24_tra_loi set chon = -1, dung = false, tra_loi_luc = r.mo_luc + interval '30 seconds'
    where thanh_vien_id = v_toi and o = c.o returning * into r;
  end if;
  if r.chon is not null then return noi_bo.l24_dap_an(c, r); end if;
  return json_build_object('o', c.o, 'cau_hoi', c.cau_hoi, 'lua_chon', c.lua_chon,
    'con_giay', greatest(0, 30 - floor(extract(epoch from now() - r.mo_luc)))::int);
end $$;

-- Trả lời: chỉ lần đầu được ghi; p_chon = -1 là hết giờ. Gọi lại sau khi đã ghi thì trả nguyên kết quả cũ.
create function public.tra_loi_o_24(p_o int, p_chon int) returns json
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); c public.l24_cau; r public.l24_tra_loi;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into c from public.l24_cau where o = p_o;
  if c.o is null then raise exception 'Ô này chưa có câu hỏi'; end if;
  select * into r from public.l24_tra_loi where thanh_vien_id = v_toi and o = c.o for update;
  if r.o is null then raise exception 'Mở ô trước khi trả lời'; end if;
  if r.chon is null then
    if p_chon is null or p_chon < -1 or p_chon >= jsonb_array_length(c.lua_chon) then raise exception 'Lựa chọn không hợp lệ'; end if;
    if p_chon = -1 or noi_bo.l24_het_gio(r) then
      update public.l24_tra_loi set chon = -1, dung = false, tra_loi_luc = least(now(), r.mo_luc + interval '30 seconds')
      where thanh_vien_id = v_toi and o = c.o returning * into r;
    else
      update public.l24_tra_loi set chon = p_chon, dung = (p_chon = c.dung), tra_loi_luc = now()
      where thanh_vien_id = v_toi and o = c.o returning * into r;
    end if;
  end if;
  return noi_bo.l24_dap_an(c, r);
end $$;

/* ---------- Quản trị ---------- */
-- Bảng sao cho quản trị và Ban cố vấn; chot_duoc khi ô cuối đã hết hạn.
create function public.bang_sao_24() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not noi_bo.la_quan_tri() then raise exception 'Chỉ quản trị và Ban cố vấn xem bảng sao'; end if;
  return json_build_object(
    'so_o', (select count(*) from public.l24_cau),
    'chot_duoc', coalesce(noi_bo.hom_nay() > (select max(han) from public.l24_cau), false),
    'ds', coalesce((select json_agg(json_build_object('id', b.thanh_vien_id, 'ma', b.ma, 'ho_ten', b.ho_ten, 'gen', b.gen,
        'cap', b.cap, 'nha', b.nha, 'sao', b.sao, 'cay', b.cay, 'diem', b.diem, 'nha_cong', b.nha_cong, 'da_chot', b.da_chot)
      order by b.sao desc, b.cay, b.ho_ten) from noi_bo.l24_bang() b), '[]'));
end $$;

-- Chốt: ghi điểm cộng cho người đạt mà chưa có dòng của năm này. Trả về số dòng đã ghi.
create function public.chot_diem_24() returns int
language plpgsql security definer set search_path = '' as $$
declare v_so int;
begin
  if not noi_bo.la_admin() then raise exception 'Chỉ quản trị chốt điểm Lịch 24 ô'; end if;
  if not coalesce(noi_bo.hom_nay() > (select max(han) from public.l24_cau), false) then
    raise exception 'Chốt được sau khi ô cuối hết hạn'; end if;
  perform pg_advisory_xact_lock(hashtext('chot_diem_24'));
  insert into public.diem_cong (thanh_vien_id, diem, ly_do, nha, cho_boi)
  select b.thanh_vien_id, b.diem, b.ly_do, b.nha_cong, noi_bo.toi() from noi_bo.l24_bang() b where b.diem > 0 and not b.da_chot;
  get diagnostics v_so = row_count;
  return v_so;
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function public.lich_24_cua_toi(), public.mo_o_24(int), public.tra_loi_o_24(int, int),
  public.bang_sao_24(), public.chot_diem_24() from public, anon;
grant execute on function public.lich_24_cua_toi(), public.mo_o_24(int), public.tra_loi_o_24(int, int),
  public.bang_sao_24(), public.chot_diem_24() to authenticated;
revoke all on function noi_bo.l24_het_gio(public.l24_tra_loi), noi_bo.l24_dap_an(public.l24_cau, public.l24_tra_loi),
  noi_bo.l24_bang() from public, anon, authenticated;
