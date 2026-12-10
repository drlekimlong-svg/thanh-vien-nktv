-- 0037: Kho ảnh nhận thêm con dấu riêng của buổi.
--
-- Migration 0036 cho mỗi buổi một con dấu, ảnh để ở <đợt>/buoi/<buổi>-<mã>.webp. Nhưng luật
-- ghi của kho anh-dot chỉ cho đúng một khuôn tên là <đợt>/<ô>-<mã>.<đuôi>, nên lượt tải lên
-- bị trả về "Bạn không có quyền ghi vào mục này".
--
-- Thêm khuôn thứ hai cho thư mục con buoi/. **Không nới điều kiện quyền**: vẫn phải là Ban tổ
-- chức của chính đợt ghi trong đoạn đầu đường dẫn, y như khuôn cũ. Chỉ hình dạng tên tệp được
-- phép rộng thêm, còn ai được ghi thì không đổi.
--
-- Vì sao không nhét con dấu buổi vào khuôn cũ cho đỡ việc: hàm luuNhanDienDot dọn mọi tệp nằm
-- thẳng trong <đợt>/ mà không nằm trong bộ ảnh nhận diện. Để chung là thư ký lưu ảnh đợt một
-- lần sẽ xóa sạch con dấu của các buổi.

create or replace function noi_bo.ghi_duoc_anh_dot(p_ten text)
returns boolean language sql stable set search_path = '' as $$
  select case
    -- Ảnh nhận diện của đợt: <đợt>/<ô>-<mã>.<đuôi>
    when p_ten ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(the|dau|bieu_tuong|ve|moc)-[0-9a-z]{4,12}\.(webp|png|jpg)$'
      then noi_bo.la_btc_dot(split_part(p_ten, '/', 1)::uuid)
    -- Con dấu riêng của buổi (0036): <đợt>/buoi/<buổi>-<mã>.<đuôi>
    when p_ten ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/buoi/[0-9a-z-]{3,40}-[0-9a-z]{4,12}\.(webp|png|jpg)$'
      then noi_bo.la_btc_dot(split_part(p_ten, '/', 1)::uuid)
    else false end
$$;
