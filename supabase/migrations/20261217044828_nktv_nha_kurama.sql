-- Kurama chỉ dùng cho trang Hôm nay. Giữ nguyên nhà sinh hoạt, quyền, ngày vào nhà và lịch trực.
-- RLS của thanh_vien đã giới hạn INSERT/UPDATE cho quản trị đang hoạt động.
set local lock_timeout = '4s';

alter table public.thanh_vien
  add column kurama boolean not null default false
  constraint kurama_chi_thanh_vien check (not kurama or loai = 'thanh_vien');

comment on column public.thanh_vien.kurama is
  'Quản trị chọn hiện Kurama ở Hôm nay. Không dùng để xác định nhà sinh hoạt hoặc quyền.';

-- Giữ nguyên quyền gọi và các điều kiện của toi_la_ai phiên bản 16/12/2026.
-- Chỉ trả thêm cờ của chính thành viên trong phản hồi đăng nhập hiện có.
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
      'gen', t.gen, 'nha', t.nha, 'kurama', t.kurama, 'cap', t.cap, 'hoat_dong', t.hoat_dong,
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
