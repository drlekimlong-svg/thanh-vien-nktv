-- 0031: Trưởng ban của đợt đọc được tên thành viên để phân vai.
--
-- Ban tổ chức phản ánh 07/12/2026: trưởng ban mở được màn Tập huấn > đợt > Phân vai
-- nhưng không phân được vai cho ai, giao diện báo "Cần quyền xem danh sách thành viên
-- để phân vai".
--
-- Nguyên nhân: chiều ghi vốn đã mở (dat_btc_dot cho quản trị hoặc trưởng ban của đợt
-- lưu phân vai), chỉ chiều đọc là tắc. Danh sách thành viên lấy thẳng từ bảng
-- thanh_vien qua REST nên đi qua RLS, mà policy doc của bảng đó mở theo
-- noi_bo.xem_duoc_ten(). Trưởng ban là thành viên thường nên đọc về 0 dòng.
--
-- Cách KHÔNG làm: nới noi_bo.xem_duoc_ten(). Hàm đó còn gác chuyên cần của người
-- khác, danh sách điểm danh, phân công lịch và vài chỗ nữa; nới ở đó là mở cho trưởng
-- ban cả đống thứ họ không cần, mà lại mở im lặng ở những màn hình không ai nghĩ tới.
--
-- Cách làm: thêm một hàm đọc riêng cho đúng màn Phân vai. Nó trả đúng các ô màn đó
-- hiển thị — họ tên, mã, Gen, nhà, cấp, còn hoạt động hay không — và bỏ những ô bảng
-- thanh_vien có mà màn này không dùng (ghi chú, khóa QR, vai trò, ngày tham gia).
-- Điều kiện quyền chép nguyên từ dat_btc_dot để quyền đọc và quyền ghi không lệch
-- nhau: ai lưu được phân vai thì đọc được danh sách, không hơn.

create or replace function public.ds_thanh_vien_phan_vai(p_dot uuid)
returns table (id uuid, ma text, ho_ten text, gen integer, nha text, cap text, hoat_dong boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.ma, t.ho_ten, t.gen, t.nha, t.cap, t.hoat_dong
  from noi_bo.thanh_vien_clb t
  where noi_bo.la_quan_tri() or exists (
    select 1 from public.dot_ban_to_chuc b
    where b.dot_id = p_dot and b.thanh_vien_id = noi_bo.toi() and b.vai = 'truong_ban')
  order by t.ho_ten
$$;

revoke all on function public.ds_thanh_vien_phan_vai(uuid) from public, anon;
grant execute on function public.ds_thanh_vien_phan_vai(uuid) to authenticated;
