-- 0041: quyền đi theo cờ "Còn hoạt động".
--
-- Anh Long duyệt "áp luôn 0041 và đẩy lên", ĐÃ ÁP ngày 11/12/2026.
--
-- A. Lỗ cần vá
--
-- Chín hàm quyền trong noi_bo không hề xét cột thanh_vien.hoat_dong, nên tắt
-- "Còn hoạt động" của một người chỉ bỏ họ khỏi điểm nhà và vài danh sách, còn
-- quyền thì giữ nguyên hết. Ai đã rời CLB mà tài khoản chưa xóa vẫn cho điểm
-- nhà, viết biên bản, điểm danh, xem tên được như cũ.
--
-- Đo ngày 11/12/2026: hiện đúng 1 hồ sơ thanh_vien có user_id mà hoat_dong =
-- false (một Senior, vai_tro = 'thanh_vien', không chức vụ, không phân công
-- lịch, không Ban tổ chức đợt nào, chưa dùng tài khoản lần nào), nên bản vá này
-- hôm nay không chặn oan ai. Giá trị của nó là về sau.
--
-- B. Vì sao KHÔNG vá noi_bo.toi()
--
-- Bản rà đầu tiên định thêm "and hoat_dong" vào cả noi_bo.toi(). Sai. toi() là
-- DANH TÍNH, không phải cổng quyền:
--   - 21 chính sách RLS gọi nó, gồm cả public.cai_dat.doc = "toi() is not null";
--   - public.tq_ghi_chu.thanh_vien_id lấy DEFAULT noi_bo.toi();
--   - noi_bo.o_trong_dot gọi nó, và o_trong_dot nằm trong thay_duoc_dot, nên
--     MỌI đường học viên thấy đợt, buổi, lịch ca, thông báo đều treo vào toi();
--   - public.gui_yeu_cau_du_lieu, public.ghi_dong_y, public.dong_y_cua_toi gọi
--     nó, tức là quyền yêu cầu dữ liệu và rút đồng ý theo Luật 91/2025 — đúng
--     những quyền mà người đã rời CLB cần dùng nhất.
-- Vá toi() là biến một cột sổ sách thành công tắc chặn đường học viên và cắt
-- quyền dữ liệu cá nhân của người đã rời. Vậy toi() giữ nguyên.
--
-- Bốn hàm theo đợt vì thế không có chỗ nhét "and hoat_dong" (chúng không đọc
-- bảng thanh_vien lần nào), nên bọc nhánh Ban tổ chức bằng noi_bo.la_tv_clb() —
-- hàm này vốn đã kiểm loai = 'thanh_vien' and hoat_dong từ trước.
--
-- C. Cột hoat_dong mang hai nghĩa — đã cân nhắc và chọn đường (1)
--
-- Trong noi_bo.dong_diem_danh, hoat_dong chỉ quyết một buổi KHÔNG có bản ghi
-- điểm danh có bị tính vắng hay không — đúng cách dùng của đợt rà soát điểm nhà
-- ngày 08/12/2026. Sau bản vá này, cùng cái tick đó thành khóa quyền.
--
-- Đã đo 151 người đang tắt hoat_dong (11/12/2026): 83 Senior, 64 chưa có cấp,
-- 2 Junior, 2 Ban cố vấn — và KHÔNG ai trong số đó có bản ghi điểm danh nào từ
-- 01/08/2026. Tức trên thực tế cái tick này chỉ dùng cho người đã rời CLB, mà
-- với họ thì mất quyền đúng là điều mình muốn. Hai nghĩa trùng nhau trong cách
-- dùng thật, nên không tách cột riêng (đường 2) — thêm một ô nữa chỉ tạo chỗ
-- nhớ nhầm. Thay vào đó sửa lời ô "Còn hoạt động" trong js/v-quanly.js cho nói
-- rõ là tắt thì mất quyền.
--
-- Migration 0040 đã chặn việc cấp mã cho người đã ngừng và đã sửa chốt
-- giu_quan_tri, nên áp bản này không còn khóa được chính tài khoản quản trị.

-- A1. Năm hàm đọc thẳng bảng thanh_vien.

create or replace function noi_bo.la_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.thanh_vien
    where user_id = auth.uid() and hoat_dong and vai_tro = 'quan_tri')
$$;

create or replace function noi_bo.la_quan_tri() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.thanh_vien
    where user_id = auth.uid() and hoat_dong and (vai_tro = 'quan_tri' or cap = 'Ban cố vấn'))
$$;

create or replace function noi_bo.la_phu_trach() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.thanh_vien
    where user_id = auth.uid() and hoat_dong
      and (vai_tro in ('quan_tri', 'diem_danh') or cap = 'Ban cố vấn'))
$$;

create or replace function noi_bo.xem_duoc_ten() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.thanh_vien
    where user_id = auth.uid() and hoat_dong
      and (vai_tro in ('quan_tri','diem_danh') or cap = 'Ban cố vấn'))
$$;

create or replace function noi_bo.tao_duoc_lich(p_nhom text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.thanh_vien t where t.user_id = auth.uid() and t.hoat_dong
    and (t.vai_tro in ('quan_tri', 'diem_danh') or t.cap = 'Ban cố vấn'
      or (t.chuc_vu is not null and t.nha = noi_bo.ten_nha(p_nhom))
      or exists (select 1 from public.phan_cong_lich p where p.thanh_vien_id = t.id
        and p.nha = noi_bo.ten_nha(p_nhom)
        and (p.den_ngay is null or p.den_ngay >= noi_bo.hom_nay()))))
$$;

-- A2. Bốn hàm theo đợt: bọc nhánh Ban tổ chức và nhánh người được giao điểm
-- danh bằng la_tv_clb(), vì chúng tra người bằng toi() chứ không đọc bảng.

create or replace function noi_bo.la_btc_dot(p_dot uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select noi_bo.la_quan_tri() or (noi_bo.la_tv_clb() and exists (
     select 1 from public.dot_ban_to_chuc b
     where b.dot_id = p_dot and b.thanh_vien_id = noi_bo.toi() and b.vai in ('truong_ban', 'thu_ky')))
$$;

create or replace function noi_bo.co_vai_dot(p_dot uuid, p_vai text[]) returns boolean
  language sql stable security definer set search_path = '' as $$
  select p_dot is not null and (noi_bo.la_quan_tri() or (noi_bo.la_tv_clb() and exists (
     select 1 from public.dot_ban_to_chuc b
     where b.dot_id = p_dot and b.thanh_vien_id = noi_bo.toi() and b.vai = any(p_vai))))
$$;

create or replace function noi_bo.xem_duoc_hoc_vien() returns boolean
  language sql stable security definer set search_path = '' as $$
  select noi_bo.la_quan_tri() or (noi_bo.la_tv_clb() and exists (
     select 1 from public.dot_ban_to_chuc b where b.thanh_vien_id = noi_bo.toi()))
$$;

create or replace function noi_bo.duoc_diem_danh(p_buoi uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select case when b.dot_id is null then
      noi_bo.la_phu_trach() or (noi_bo.la_tv_clb() and exists (select 1 from public.buoi_diem_danh g
        where g.buoi_id = b.id and g.thanh_vien_id = noi_bo.toi() and not b.dong))
    else
      noi_bo.la_quan_tri()
      or (not b.dong and noi_bo.co_vai_dot(b.dot_id, array['truong_ban', 'thu_ky', 'diem_danh']))
    end
  from public.buoi b where b.id = p_buoi
$$;

-- A3. public.toi_la_ai dựng cờ quyền cho giao diện mà không gọi helper nào, nên
-- phải vá cùng lúc. Bỏ hàm này thì người đã ngừng vẫn thấy đủ nút Công cụ, Quét
-- điểm danh, Soạn lịch, bấm cái nào cũng bị máy chủ từ chối, không một dòng
-- giải thích. Nhánh học viên không đổi.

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
      'lich_nha', case when t.chuc_vu is not null then t.nha end,
      'lich_duoc_giao', coalesce((select json_agg(json_build_object('nha', p.nha, 'den_ngay', p.den_ngay) order by p.nha) from public.phan_cong_lich p
        where p.thanh_vien_id = t.id and (p.den_ngay is null or p.den_ngay >= noi_bo.hom_nay())), '[]'),
      'buoi_diem_danh', coalesce((select json_agg(g.buoi_id) from public.buoi_diem_danh g join public.buoi b on b.id = g.buoi_id where g.thanh_vien_id = t.id and not b.dong), '[]'),
      'btc_dot', coalesce((select json_agg(json_build_object('dot_id', b.dot_id, 'vai', b.vai)) from public.dot_ban_to_chuc b where b.thanh_vien_id = t.id), '[]'),
      'bay_gio', now())
  end
  from public.thanh_vien t left join public.hv_ho_so h on h.thanh_vien_id = t.id
  where t.user_id = auth.uid()
$$;
