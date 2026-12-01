-- Lịch ô nhiều đợt: dùng lại Lịch 24 ô (0029) cho "Lịch Tết 10 ô" (anh Long chọn 01/12/2026):
--   ô mở từ 23 tháng Chạp đến Mùng 3 (30/01–08/02/2027), giữ ngưỡng 8/10 và luật điểm như Giáng sinh;
--   nhà có tổng điểm cộng Lịch Tết cao nhất được rút thêm một phong bao lì xì ở buổi sinh hoạt đầu tiên sau Tết;
--   hòa thì các nhà đồng hạng cùng được rút (anh Long chốt cùng ngày).
-- Việc làm (giữ nguyên dữ liệu và việc chốt điểm Giáng sinh 2026):
--   1. Bảng l24_dot: mã đợt, tên (đầu ly_do của dòng điểm cộng), ngưỡng sao, Junior đã vào nhà có tính cho nhà không.
--      giang-sinh-2026 tên "Lịch 24 ô Giáng sinh 2026", ngưỡng 21: ly_do y như 0029, nên dòng đã chốt vẫn được nhận ra.
--      tet-2027 tên "Lịch Tết Đinh Mùi 2027", ngưỡng 8; Junior đã vào nhà (xếp nhà ở tiệc Tất niên) được tính cho nhà
--      như Senior (anh Long chốt 01/12/2026: "Tính cho nhà"); Junior chưa vào nhà vẫn +1 điểm riêng.
--   2. Cột dot trong l24_cau, l24_tra_loi; mọi dòng hiện có thuộc giang-sinh-2026. Khóa thành (dot, o).
--   3. Các hàm nhận thêm p_dot, mặc định là đợt đang chạy (đợt có ô đầu tiên đã mở gần nhất), nên app đang chạy
--      gọi không truyền đợt vẫn đúng như trước. Luật điểm vẫn ở một chỗ (noi_bo.l24_bang), lấy ngưỡng và tên từ l24_dot.
--   4. bang_sao_24 trả thêm tên đợt, ngưỡng, junior_cho_nha và tổng điểm theo nhà (để hiện nhà dẫn đầu).
-- Câu hỏi và đáp án vẫn nạp bằng SQL ngoài kho công khai (tools/lich_24_o.py --dot … ghi private/).

/* ---------- Đợt ---------- */
create table public.l24_dot (
  ma text primary key check (ma ~ '^[a-z0-9-]+$'),
  ten text not null unique check (ten !~ '[%_:]'),
  nguong smallint not null check (nguong > 0),
  junior_cho_nha boolean not null default false
);
comment on table public.l24_dot is 'Mỗi đợt Lịch ô (Giáng sinh, Tết…): tên là đầu ly_do điểm cộng "<ten>: n/so_o sao", không đổi sau khi đã chốt.';
comment on column public.l24_dot.junior_cho_nha is 'true: Junior đã vào nhà được tính cho nhà như Senior; false: Junior +1 điểm riêng (luật Giáng sinh 2026).';
alter table public.l24_dot enable row level security;
revoke all on public.l24_dot from anon, authenticated;
insert into public.l24_dot (ma, ten, nguong, junior_cho_nha) values
  ('giang-sinh-2026', 'Lịch 24 ô Giáng sinh 2026', 21, false),
  ('tet-2027', 'Lịch Tết Đinh Mùi 2027', 8, true);

/* ---------- Cột đợt, khóa mới ---------- */
alter table public.l24_tra_loi drop constraint l24_tra_loi_o_fkey;
alter table public.l24_tra_loi drop constraint l24_tra_loi_pkey;
alter table public.l24_cau drop constraint l24_cau_pkey;
alter table public.l24_cau add column dot text not null default 'giang-sinh-2026' references public.l24_dot(ma);
alter table public.l24_tra_loi add column dot text not null default 'giang-sinh-2026';
-- Bỏ mặc định sau khi đã gán cho dòng cũ: từ nay mỗi câu, mỗi lượt trả lời phải ghi rõ đợt.
alter table public.l24_cau alter column dot drop default;
alter table public.l24_tra_loi alter column dot drop default;
alter table public.l24_cau add primary key (dot, o);
alter table public.l24_tra_loi add primary key (thanh_vien_id, dot, o);
alter table public.l24_tra_loi add foreign key (dot, o) references public.l24_cau (dot, o);

/* ---------- Hàm nội bộ ---------- */
-- Đợt đang chạy: trong các đợt đã có ô mở (ngày mở sớm nhất <= hôm nay), lấy đợt bắt đầu gần nhất.
create function noi_bo.l24_dot_nay() returns text language sql stable set search_path = '' as $$
  select c.dot from public.l24_cau c group by c.dot having min(c.ngay) <= noi_bo.hom_nay() order by min(c.ngay) desc limit 1
$$;
create function noi_bo.l24_dot_chon(p_dot text) returns text language plpgsql stable set search_path = '' as $$
begin
  if p_dot is not null and not exists (select 1 from public.l24_dot where ma = p_dot) then raise exception 'Không có đợt %', p_dot; end if;
  return coalesce(p_dot, noi_bo.l24_dot_nay());
end $$;

drop function noi_bo.l24_bang();
-- Luật điểm (một chỗ duy nhất): mọi thành viên CLB đang sinh hoạt, kèm số sao, số cây thông (ô sai) và điểm sẽ cộng.
-- Đủ ngưỡng: người đã vào nhà và được tính cho nhà (Senior; Junior khi đợt cho phép) +1 cho nhà, nhà Byakko +2 (ít thành viên);
-- Junior còn lại +1 điểm riêng; Ban cố vấn không tính điểm.
create function noi_bo.l24_bang(p_dot text)
returns table (thanh_vien_id uuid, ma text, ho_ten text, gen int, cap text, nha text, sao int, cay int,
  diem numeric, nha_cong text, da_chot boolean, ly_do text)
language sql stable security definer set search_path = '' as $$
  with n as (
    select t.ten, t.nguong, t.junior_cho_nha, (select count(*)::int from public.l24_cau c where c.dot = t.ma) as so_o
    from public.l24_dot t where t.ma = p_dot
  ),
  d as (
    select r.thanh_vien_id, count(*) filter (where r.dung)::int as sao,
      count(*) filter (where r.dung = false or noi_bo.l24_het_gio(r))::int as cay
    from public.l24_tra_loi r where r.dot = p_dot group by r.thanh_vien_id
  ),
  b as (
    select t.id, t.ma, t.ho_ten, t.gen, t.cap, t.nha, coalesce(d.sao, 0) as sao, coalesce(d.cay, 0) as cay,
      (t.nha is not null and (t.vao_nha_tu is null or t.vao_nha_tu <= noi_bo.hom_nay())
        and (t.cap = 'Senior' or (t.cap = 'Junior' and n.junior_cho_nha))) as cho_nha
    from public.thanh_vien t cross join n left join d on d.thanh_vien_id = t.id
    where t.loai = 'thanh_vien' and t.hoat_dong
  )
  select b.id, b.ma, b.ho_ten, b.gen, b.cap, b.nha, b.sao, b.cay,
    (case when b.sao < n.nguong then 0
          when b.cho_nha then case when b.nha = 'Byakko' then 2 else 1 end
          when b.cap = 'Junior' then 1 else 0 end)::numeric,
    case when b.sao >= n.nguong and b.cho_nha then b.nha end,
    exists (select 1 from public.diem_cong k where k.thanh_vien_id = b.id and k.ly_do like n.ten || ':%'),
    n.ten || ': ' || b.sao || '/' || n.so_o || ' sao'
  from b cross join n
$$;

/* ---------- Thành viên ---------- */
drop function public.lich_24_cua_toi();
drop function public.mo_o_24(int);
drop function public.tra_loi_o_24(int, int);

-- Các ô có câu (ngày mở, hạn) của đợt, ngưỡng của đợt và kết quả của tôi: dung true/false; NULL là đang mở, còn giờ.
create function public.lich_24_cua_toi(p_dot text default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_dot text;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  v_dot := noi_bo.l24_dot_chon(p_dot);
  return json_build_object('dot', v_dot,
    'nguong', (select t.nguong from public.l24_dot t where t.ma = v_dot),
    'junior_cho_nha', (select t.junior_cho_nha from public.l24_dot t where t.ma = v_dot),
    'cau', coalesce((select json_agg(json_build_object('o', c.o, 'ngay', c.ngay, 'han', c.han) order by c.o)
      from public.l24_cau c where c.dot = v_dot), '[]'),
    'tra_loi', coalesce((select json_agg(json_build_object('o', r.o,
        'dung', case when noi_bo.l24_het_gio(r) then false else r.dung end) order by r.o)
      from public.l24_tra_loi r where r.thanh_vien_id = noi_bo.toi() and r.dot = v_dot), '[]'));
end $$;

-- Mở ô: lần đầu (còn hạn) thì ghi giờ mở và trả câu không kèm đáp án; đã trả lời, hết giờ hoặc qua hạn thì trả kèm đáp án.
create function public.mo_o_24(p_o int, p_dot text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); v_dot text; c public.l24_cau; r public.l24_tra_loi;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  v_dot := noi_bo.l24_dot_chon(p_dot);
  select * into c from public.l24_cau where dot = v_dot and o = p_o;
  if c.o is null then raise exception 'Ô này chưa có câu hỏi'; end if;
  if noi_bo.hom_nay() < c.ngay then raise exception 'Ô % mở ngày %', p_o, to_char(c.ngay, 'DD/MM'); end if;
  insert into public.l24_tra_loi (thanh_vien_id, dot, o) select v_toi, c.dot, c.o where noi_bo.hom_nay() <= c.han on conflict do nothing;
  select * into r from public.l24_tra_loi where thanh_vien_id = v_toi and dot = c.dot and o = c.o for update;
  if r.o is null then return noi_bo.l24_dap_an(c, null); end if;
  if noi_bo.l24_het_gio(r) then
    update public.l24_tra_loi set chon = -1, dung = false, tra_loi_luc = r.mo_luc + interval '30 seconds'
    where thanh_vien_id = v_toi and dot = c.dot and o = c.o returning * into r;
  end if;
  if r.chon is not null then return noi_bo.l24_dap_an(c, r); end if;
  return json_build_object('o', c.o, 'cau_hoi', c.cau_hoi, 'lua_chon', c.lua_chon,
    'con_giay', greatest(0, 30 - floor(extract(epoch from now() - r.mo_luc)))::int);
end $$;

-- Trả lời: chỉ lần đầu được ghi; p_chon = -1 là hết giờ. Gọi lại sau khi đã ghi thì trả nguyên kết quả cũ.
create function public.tra_loi_o_24(p_o int, p_chon int, p_dot text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); v_dot text; c public.l24_cau; r public.l24_tra_loi;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'; end if;
  v_dot := noi_bo.l24_dot_chon(p_dot);
  select * into c from public.l24_cau where dot = v_dot and o = p_o;
  if c.o is null then raise exception 'Ô này chưa có câu hỏi'; end if;
  select * into r from public.l24_tra_loi where thanh_vien_id = v_toi and dot = c.dot and o = c.o for update;
  if r.o is null then raise exception 'Mở ô trước khi trả lời'; end if;
  if r.chon is null then
    if p_chon is null or p_chon < -1 or p_chon >= jsonb_array_length(c.lua_chon) then raise exception 'Lựa chọn không hợp lệ'; end if;
    if p_chon = -1 or noi_bo.l24_het_gio(r) then
      update public.l24_tra_loi set chon = -1, dung = false, tra_loi_luc = least(now(), r.mo_luc + interval '30 seconds')
      where thanh_vien_id = v_toi and dot = c.dot and o = c.o returning * into r;
    else
      update public.l24_tra_loi set chon = p_chon, dung = (p_chon = c.dung), tra_loi_luc = now()
      where thanh_vien_id = v_toi and dot = c.dot and o = c.o returning * into r;
    end if;
  end if;
  return noi_bo.l24_dap_an(c, r);
end $$;

/* ---------- Quản trị ---------- */
drop function public.bang_sao_24();
drop function public.chot_diem_24();

-- Bảng sao của một đợt cho quản trị và Ban cố vấn; chot_duoc khi ô cuối của đợt đã hết hạn.
-- nha_diem: tổng điểm sẽ cộng theo nhà (đã nhân Byakko), để hiện nhà dẫn đầu; hòa thì các nhà đồng hạng cùng được rút lì xì.
create function public.bang_sao_24(p_dot text default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_dot text;
begin
  if not noi_bo.la_quan_tri() then raise exception 'Chỉ quản trị và Ban cố vấn xem bảng sao'; end if;
  v_dot := noi_bo.l24_dot_chon(p_dot);
  return (select json_build_object('dot', v_dot, 'ten', t.ten, 'nguong', t.nguong, 'junior_cho_nha', t.junior_cho_nha,
    'so_o', (select count(*) from public.l24_cau where dot = v_dot),
    'chot_duoc', coalesce(noi_bo.hom_nay() > (select max(han) from public.l24_cau where dot = v_dot), false),
    'nha_diem', coalesce((select json_agg(json_build_object('nha', x.nha, 'diem', x.diem, 'so_nguoi', x.so) order by x.diem desc, x.nha)
      from (select b.nha_cong as nha, sum(b.diem) as diem, count(*) as so from noi_bo.l24_bang(v_dot) b
            where b.nha_cong is not null group by b.nha_cong) x), '[]'),
    'ds', coalesce((select json_agg(json_build_object('id', b.thanh_vien_id, 'ma', b.ma, 'ho_ten', b.ho_ten, 'gen', b.gen,
        'cap', b.cap, 'nha', b.nha, 'sao', b.sao, 'cay', b.cay, 'diem', b.diem, 'nha_cong', b.nha_cong, 'da_chot', b.da_chot)
      order by b.sao desc, b.cay, b.ho_ten) from noi_bo.l24_bang(v_dot) b), '[]'))
    from public.l24_dot t where t.ma = v_dot);
end $$;

-- Chốt một đợt: ghi điểm cộng cho người đạt mà chưa có dòng của đợt này. Trả về số dòng đã ghi.
create function public.chot_diem_24(p_dot text default null) returns int
language plpgsql security definer set search_path = '' as $$
declare v_dot text; v_so int;
begin
  if not noi_bo.la_admin() then raise exception 'Chỉ quản trị chốt điểm Lịch 24 ô'; end if;
  v_dot := noi_bo.l24_dot_chon(p_dot);
  if not coalesce(noi_bo.hom_nay() > (select max(han) from public.l24_cau where dot = v_dot), false) then
    raise exception 'Chốt được sau khi ô cuối hết hạn'; end if;
  perform pg_advisory_xact_lock(hashtext('chot_diem_24'));
  insert into public.diem_cong (thanh_vien_id, diem, ly_do, nha, cho_boi)
  select b.thanh_vien_id, b.diem, b.ly_do, b.nha_cong, noi_bo.toi() from noi_bo.l24_bang(v_dot) b where b.diem > 0 and not b.da_chot;
  get diagnostics v_so = row_count;
  return v_so;
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function public.lich_24_cua_toi(text), public.mo_o_24(int, text), public.tra_loi_o_24(int, int, text),
  public.bang_sao_24(text), public.chot_diem_24(text) from public, anon;
grant execute on function public.lich_24_cua_toi(text), public.mo_o_24(int, text), public.tra_loi_o_24(int, int, text),
  public.bang_sao_24(text), public.chot_diem_24(text) to authenticated;
revoke all on function noi_bo.l24_bang(text), noi_bo.l24_dot_nay(), noi_bo.l24_dot_chon(text) from public, anon, authenticated;

notify pgrst, 'reload schema';
