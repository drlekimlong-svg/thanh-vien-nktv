-- CLB NKTV · 16/12/2026
-- Giới hạn quyền kỹ thuật, đọc học viên, chuyên cần và phân vai theo đợt.
-- Trình quản lý migration thực hiện toàn bộ tệp trong một giao dịch.
set local lock_timeout = '2s';
set local statement_timeout = '10s';

REVOKE MAINTAIN, TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.dot,
  public.dot_ban_to_chuc,
  public.dot_hoc_vien,
  public.dot_nhat_ky,
  public.hv_ho_so,
  public.thu_da_gui,
  public.tq_danh_gia,
  public.tq_ghi_chu,
  public.tq_thi_sinh
FROM anon;

REVOKE MAINTAIN, TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.bai_test,
  public.buoi,
  public.buoi_diem_danh,
  public.cai_dat,
  public.cau_hoi,
  public.dap_an,
  public.diem_danh,
  public.dot,
  public.dot_ban_to_chuc,
  public.dot_hoc_vien,
  public.dot_nhat_ky,
  public.hoat_dong_ghi_nhan,
  public.hv_ho_so,
  public.lam_bai,
  public.lich,
  public.lich_muc,
  public.nang_luc,
  public.nang_luc_ghi_nhan,
  public.phan_cong_lich,
  public.thanh_vien,
  public.thong_bao,
  public.thong_bao_da_doc,
  public.thu_da_gui,
  public.tq_danh_gia,
  public.tq_ghi_chu,
  public.tq_thi_sinh,
  public.xin_nghi
FROM authenticated;

-- Chạy dưới vai chủ lược đồ, giống các helper quyền hiện hành.
-- Lấy một tập ID cho mỗi truy vấn, tránh đọc đệ quy thanh_vien qua RLS.
create function noi_bo.hoc_vien_cung_dot_btc() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct hv.thanh_vien_id
  from public.dot_ban_to_chuc btc
  join public.dot_hoc_vien hv on hv.dot_id = btc.dot_id
  where (select noi_bo.la_tv_clb())
    and btc.thanh_vien_id = (select noi_bo.toi())
    and hv.trang_thai = 'ghi_danh'
$$;
revoke all on function noi_bo.hoc_vien_cung_dot_btc() from public, anon;
grant execute on function noi_bo.hoc_vien_cung_dot_btc() to authenticated;

alter policy doc on public.thanh_vien using (
  user_id = (select auth.uid())
  or (loai = 'thanh_vien' and (select noi_bo.xem_duoc_ten()))
  or (loai = 'hoc_vien' and (
    (select noi_bo.la_quan_tri())
    or id in (select noi_bo.hoc_vien_cung_dot_btc())
  ))
);

create or replace function public.chuyen_can(p_tv uuid, p_tu timestamptz, p_den timestamptz) returns json
language plpgsql stable security definer set search_path = '' as $$
declare kq json; la_hv boolean; dot_duoc_xem uuid[];
begin
  select loai = 'hoc_vien' into la_hv from public.thanh_vien where id = p_tv;
  if p_tv is distinct from noi_bo.toi() then
    if coalesce(la_hv, false) then
      if not noi_bo.xem_duoc_hoc_vien() then raise exception 'Không có quyền xem chuyên cần của người này'; end if;
      if not noi_bo.la_quan_tri() then
        -- Chỉ tính buổi ở đợt chung, kể cả khi người này tham gia nhiều lớp.
        dot_duoc_xem := array(
          select distinct h.dot_id
          from public.dot_hoc_vien h
          join public.dot_ban_to_chuc g on g.dot_id = h.dot_id
          where h.thanh_vien_id = p_tv and h.trang_thai = 'ghi_danh'
            and g.thanh_vien_id = (select noi_bo.toi())
        );
        if cardinality(dot_duoc_xem) = 0 then raise exception 'Không có quyền xem chuyên cần của người này'; end if;
      end if;
    elsif not noi_bo.xem_duoc_ten() then raise exception 'Không có quyền xem chuyên cần của người này'; end if;
  end if;
  select json_build_object(
    'tong', count(*), 'dung', count(*) filter (where d.trang_thai = 'dung'), 'tre', count(*) filter (where d.trang_thai = 'tre'),
    'phep', count(*) filter (where d.trang_thai = 'phep'), 'vang', count(*) filter (where d.trang_thai = 'vang'))
  into kq
  from noi_bo.dong_diem_danh(p_tu, least(p_den, now())) d
  join public.buoi b on b.id = d.buoi_id
  where d.thanh_vien_id = p_tv and b.tinh_chuyen_can and b.dong
    and (dot_duoc_xem is null or b.dot_id = any(dot_duoc_xem));
  return kq;
end $$;

create or replace function public.ds_thanh_vien_phan_vai(p_dot uuid)
returns table (id uuid, ma text, ho_ten text, gen integer, nha text, cap text, hoat_dong boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.ma, t.ho_ten, t.gen, t.nha, t.cap, t.hoat_dong
  from noi_bo.thanh_vien_clb t
  where noi_bo.la_quan_tri() or (noi_bo.la_tv_clb() and exists (
    select 1 from public.dot_ban_to_chuc b
    where b.dot_id = p_dot and b.thanh_vien_id = noi_bo.toi() and b.vai = 'truong_ban'))
  order by t.ho_ten
$$;

create or replace function public.dat_btc_dot(p_dot uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (noi_bo.la_quan_tri() or (noi_bo.la_tv_clb() and exists (
      select 1 from public.dot_ban_to_chuc b where b.dot_id = p_dot and b.thanh_vien_id = noi_bo.toi() and b.vai = 'truong_ban')))
  then raise exception 'Chỉ quản trị hoặc trưởng ban của đợt được phân vai'; end if;
  delete from public.dot_ban_to_chuc where dot_id = p_dot;
  insert into public.dot_ban_to_chuc (dot_id, thanh_vien_id, vai)
  select p_dot, (x ->> 'thanh_vien_id')::uuid, x ->> 'vai'
  from jsonb_array_elements(p) x
  where exists (select 1 from noi_bo.thanh_vien_clb t where t.id = (x ->> 'thanh_vien_id')::uuid)
  on conflict do nothing;
end $$;

create or replace function public.toi_la_ai() returns json
  language sql stable security definer set search_path = '' as $$
  select case when t.loai = 'hoc_vien' then
    json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'loai', 'hoc_vien',
      'hoat_dong', t.hoat_dong, 'khoa_qr', t.khoa_qr, 'email', h.email,
      'lop', h.lop, 'mssv', h.mssv,
      'dot', coalesce((select json_agg(json_build_object('id', d.id, 'ma', d.ma, 'ten', d.ten,
          'bat_dau', d.bat_dau, 'ket_thuc', d.ket_thuc, 'trang_thai', d.trang_thai, 'nhan_dien', d.nhan_dien) order by d.bat_dau desc nulls last)
        from public.dot_hoc_vien g join public.dot d on d.id = g.dot_id
        where g.thanh_vien_id = t.id and g.trang_thai = 'ghi_danh'), '[]'),
      'chi_doc', not exists (select 1 from noi_bo.dot_mo_cua_toi()),
      'bay_gio', now())
  else
    json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'loai', 'thanh_vien',
      'gen', t.gen, 'nha', t.nha, 'cap', t.cap, 'hoat_dong', t.hoat_dong,
      'khoa_qr', t.khoa_qr, 'vai_tro', t.vai_tro, 'chuc_vu', t.chuc_vu,
      'la_admin', t.hoat_dong and t.vai_tro = 'quan_tri',
      'la_quan_tri', t.hoat_dong and (t.vai_tro = 'quan_tri' or t.cap = 'Ban cố vấn'),
      'la_phu_trach', t.hoat_dong and (t.vai_tro in ('quan_tri', 'diem_danh') or t.cap = 'Ban cố vấn'),
      'xem_duoc_ten', t.hoat_dong and (t.vai_tro in ('quan_tri', 'diem_danh') or t.cap = 'Ban cố vấn'),
      'lich_moi_nha', t.hoat_dong and (t.vai_tro in ('quan_tri', 'diem_danh') or t.cap = 'Ban cố vấn'),
      'lich_nha', case when t.hoat_dong and t.chuc_vu is not null then t.nha end,
      'lich_duoc_giao', coalesce((select json_agg(json_build_object('nha', p.nha, 'den_ngay', p.den_ngay) order by p.nha) from public.phan_cong_lich p
        where t.hoat_dong and p.thanh_vien_id = t.id and (p.den_ngay is null or p.den_ngay >= noi_bo.hom_nay())), '[]'),
      'buoi_diem_danh', coalesce((select json_agg(g.buoi_id) from public.buoi_diem_danh g join public.buoi b on b.id = g.buoi_id where t.hoat_dong and g.thanh_vien_id = t.id and not b.dong), '[]'),
      'btc_dot', coalesce((select json_agg(json_build_object('dot_id', b.dot_id, 'vai', b.vai)) from public.dot_ban_to_chuc b where t.hoat_dong and b.thanh_vien_id = t.id), '[]'),
      'bay_gio', now())
  end
  from public.thanh_vien t left join public.hv_ho_so h on h.thanh_vien_id = t.id
  where t.user_id = auth.uid()
$$;
