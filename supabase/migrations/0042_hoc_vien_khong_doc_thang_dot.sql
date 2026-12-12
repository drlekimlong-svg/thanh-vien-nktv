-- 0042: học viên không đọc thẳng bảng dot qua REST nữa (rà giao diện học viên 12/12/2026).
-- 0023 cho học viên đọc mọi cột dòng đợt mình học, kể cả cai_dat.pretest (danh sách phim pretest,
-- hướng dẫn cho tập huấn viên). App không dùng đường này: học viên lấy đợt qua toi_la_ai, hv_trang_chu,
-- zalo_cua_dot, ds_buoi_dot... đều là security definer; js/ không có chỗ nào đọc thẳng hay nhúng bảng dot;
-- không hàm thường (không security definer), khung nhìn hay quy tắc RLS nào khác đọc bảng này.
-- co_vai_dot chỉ trả true cho thành viên CLB (hoặc quản trị), nên với học viên nhánh thay_duoc_dot(id)
-- của 0023 chỉ còn nghĩa "đang học đợt này"; bỏ nhánh đó là học viên đọc thẳng được 0 dòng.
-- Quản trị, Ban tổ chức và thành viên CLB giữ nguyên như sau 0023.
--
-- Chạy thử 12/12/2026 trên cơ sở dữ liệu thật, trong một khối do giả JWT rồi raise exception để hoàn tác
-- (kiểm lại sau đó: policy vẫn là bản 0023, migration mới nhất vẫn 0041). Đo trước và sau trong cùng giao dịch:
--   * Học viên HV00054 (XQ2627_DOT1): đọc thẳng dot từ 1 dòng còn 0; dòng có cai_dat.pretest từ 1 còn 0.
--     toi_la_ai, hv_trang_chu, zalo_cua_dot, ds_buoi_dot, ds_tai_lieu_dot, ket_qua_cua_toi, ds_dot: md5 kết quả y hệt.
--   * Quản trị NKTV-001, trưởng ban NKTV-224, một thành viên thường: vẫn 3 dòng, vẫn thấy pretest;
--     toi_la_ai, ds_dot, ds_buoi_dot, ds_hoc_vien_dot, zalo_cua_dot: md5 y hệt.
--   * Không thành viên CLB nào đang ghi danh học viên (dot_hoc_vien), nên không ai vừa là thành viên vừa là học viên.
--
-- Anh Long duyệt trong khung chat ("Áp 0042"), đã áp 12/12/2026 (version 20261212030436).
-- Kiểm lại sau khi áp: học viên HV00054 đọc thẳng dot 0 dòng, 0 pretest; quản trị, trưởng ban, thành viên vẫn 3 dòng,
-- vẫn thấy pretest; mọi hàm trên chạy không lỗi; zalo_cua_dot, ds_dot, ket_qua_cua_toi, ds_hoc_vien_dot khớp md5 lúc chạy thử.
-- (toi_la_ai, hv_trang_chu dùng giờ hiện tại nên md5 tự đổi; ds_buoi_dot đổi giống nhau cho cả bốn người, do dữ liệu buổi.)
drop policy doc on public.dot;
create policy doc on public.dot for select to authenticated using (
  (select noi_bo.toi()) is not null and not (select noi_bo.la_hoc_vien()));
