-- 0035: hai nút App sinh hoạt, Đấu trường ở màn hình Hôm nay (anh Long 10/12/2026).
-- Mã phòng do trang Máy chủ trên laptop Ban cố vấn tạo, nằm ở cau_noi.phong (sân sinh hoạt online, kho san-sinh-hoat-nktv).
-- Hàm chỉ đọc mã phòng, cho thành viên CLB đang sinh hoạt; học viên và người ngoài nhận null.
-- Lấy từ cơ sở dữ liệu để mã phòng Đấu trường (vào là chọn được máy nhà, không cần mã nào khác) không nằm trong kho công khai,
-- và nút tự theo khi laptop mở phòng mới. Phòng thật luôn bắt đầu bằng tên app (sh..., dt...); phòng thử thu... bị bỏ qua.
create function public.phong_san_sinh_hoat() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when noi_bo.la_tv_clb() then jsonb_build_object(
    'sh', (select p.ma from cau_noi.phong p where p.app = 'sh' and p.ma like 'sh%' order by p.song_luc desc limit 1),
    'dt', (select p.ma from cau_noi.phong p where p.app = 'dt' and p.ma like 'dt%' order by p.song_luc desc limit 1)) end
$$;
revoke all on function public.phong_san_sinh_hoat() from public, anon;
grant execute on function public.phong_san_sinh_hoat() to authenticated, service_role;
