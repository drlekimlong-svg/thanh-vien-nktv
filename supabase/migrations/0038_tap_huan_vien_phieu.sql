/* ============================================================================
   Migration 0038 — Tập huấn viên, pretest, phiếu theo phần và công nhận buổi
   CHƯA ÁP DỤNG. Chạy thử trên máy chủ thật tối 10/12/2026 trong một giao dịch rồi hoàn tác
   (kịch bản 52 bước, dùng đợt DIENTAP, học viên HV90001/HV90002 và hai thành viên thật đóng vai
   tập huấn viên): đạt 52/52, số dòng thanh_vien không đổi, không còn dữ liệu thử.
   Viết ngày 10/12/2026 theo kế hoạch
   APP HỌC VIÊN NKTV/KE_HOACH_TAP_HUAN_VIEN_VA_PHIEU_HOC_VIEN_v0.1.md (gói A),
   anh Long duyệt hướng làm cùng ngày ("đồng ý với các ý bạn đề xuất") và đổi hai điểm:
     1. Không có danh sách tập huấn viên "cứng": thành viên CLB nào đang sinh hoạt cũng làm
        tập huấn viên được, vì hôm đó ai rảnh sẽ ghé vào phụ. Học viên quét mã ai thì người đó
        thành tập huấn viên của mình trong buổi đó. Tự đăng ký trước chỉ để Ban tổ chức biết.
     2. Pretest: trước khi hướng dẫn, tập huấn viên bấm tên học viên và chấm theo checklist
        của đợt. Kết quả giữ làm pretest để sau so với lượng giá.
   Anh đồng ý thêm các gợi ý của kế hoạch; trong migration này có G10 (tập huấn viên nhận xét
   riêng từng học viên) và G3 (tập huấn viên tự phản tư sau buổi).

   Nguyên tắc giữ nguyên từ các lần trước:
   - Bảng mới bật RLS, không policy: trình duyệt chỉ đi qua các hàm security definer bên dưới.
   - Buổi sinh hoạt CLB (buoi.dot_id is null) không đổi gì. Không đụng ghi_diem_danh, diem_nhom,
     chuyên cần, điểm danh của CLB.
   - Phiếu ẩn danh: ai đã gửi ghi ở dot_phieu_da_gui (có tên); câu trả lời ghi không tên,
     giờ làm tròn theo ngày. Phiếu đánh giá tập huấn viên ghi thêm tập huấn viên được đánh giá.
     Nhóm chỉ khoảng 3 học viên nên người biết danh sách nhóm vẫn có thể đoán; giao diện phải
     nói đúng như vậy.

   Công nhận buổi (anh chốt theo kế hoạch, Q3): một buổi của đợt được công nhận cho học viên
   khi có điểm danh vào VÀ đã gửi mọi phiếu "bắt buộc để công nhận" của phần đó (lý thuyết,
   thực hành, lượng giá). Tiêu chí "có mặt buổi", "có mặt đủ số buổi của phần" và mức
   "tham dự" của giấy chứng nhận tính theo nghĩa này. Phần nào không có phiếu bắt buộc thì
   như cũ: có điểm danh là đủ.
   ============================================================================ */

/* ============================================================ 1. Bảng mới */

-- Tập huấn viên của đợt. Không phải vai Ban tổ chức, không kèm quyền sửa gì của đợt.
-- nguon: tu_chon (tự bấm trong Công cụ), quet (học viên quét mã), btc (Ban tổ chức ghép tay).
create table public.dot_tap_huan_vien (
  dot_id uuid not null references public.dot(id) on delete cascade,
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  nguon text not null default 'tu_chon' check (nguon in ('tu_chon', 'quet', 'btc')),
  luc timestamptz not null default now(),
  primary key (dot_id, thanh_vien_id)
);
create index on public.dot_tap_huan_vien (thanh_vien_id);

-- Học viên nào do tập huấn viên nào hướng dẫn trong một buổi. Mỗi học viên một người mỗi buổi.
create table public.ghep_tap_huan_vien (
  buoi_id uuid not null references public.buoi(id) on delete cascade,
  hoc_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  thv_id uuid not null references public.thanh_vien(id) on delete cascade,
  luc timestamptz not null default now(),
  cach text not null check (cach in ('quet', 'btc')),
  ghi_boi uuid references public.thanh_vien(id) on delete set null,
  primary key (buoi_id, hoc_vien_id),
  check (hoc_vien_id <> thv_id)
);
create index on public.ghep_tap_huan_vien (thv_id);

-- Pretest: tập huấn viên chấm học viên theo checklist trước khi hướng dẫn. Mỗi học viên một lần mỗi đợt.
-- muc: bản chụp các nhóm được chấm lúc tạo, để Ban tổ chức sửa checklist sau đó cũng không lệch chỉ số.
-- ket_qua: {"<nhóm>.<mục>": "dung" | "sai" | "bo"}, chỉ số đếm từ 0 trong bản chụp; mục thiếu tính "bo".
create table public.pretest_hv (
  id uuid primary key default gen_random_uuid(),
  dot_id uuid not null references public.dot(id) on delete cascade,
  hoc_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  buoi_id uuid references public.buoi(id) on delete set null,
  thv_id uuid references public.thanh_vien(id) on delete set null,
  checklist_id uuid references public.dot_checklist(id) on delete set null,
  muc jsonb not null check (jsonb_typeof(muc) = 'array'),
  ket_qua jsonb not null default '{}'::jsonb check (jsonb_typeof(ket_qua) = 'object'),
  phim text check (length(phim) <= 120),
  ghi_chu text check (length(ghi_chu) <= 1000),
  tao_luc timestamptz not null default now(),
  sua_luc timestamptz not null default now(),
  unique (dot_id, hoc_vien_id)
);

-- Lời gửi gắm cho tập huấn viên. Không có cột người gửi; ky_ten chỉ có khi học viên tự chọn ký tên.
-- an: Ban tổ chức ẩn lời không phù hợp. Tập huấn viên đọc được khi dot.cai_dat.mo_loi_gui_thv = true.
create table public.loi_gui_thv (
  id uuid primary key default gen_random_uuid(),
  dot_id uuid not null references public.dot(id) on delete cascade,
  thv_id uuid not null references public.thanh_vien(id) on delete cascade,
  noi_dung text not null check (length(btrim(noi_dung)) between 1 and 1000),
  ky_ten uuid references public.thanh_vien(id) on delete set null,
  an boolean not null default false,
  luc timestamptz not null default now()
);
create index on public.loi_gui_thv (dot_id, thv_id);

-- Gợi ý G10 (anh đồng ý 10/12): tập huấn viên gửi một dòng nhận xét riêng cho từng học viên sau buổi;
-- học viên đọc được, có tên người viết.
alter table public.ghep_tap_huan_vien
  add column nhan_xet text check (length(nhan_xet) <= 1000),
  add column nhan_xet_luc timestamptz;

-- Gợi ý G3 (anh đồng ý 10/12): tập huấn viên tự phản tư ba câu sau mỗi buổi đứng nhóm.
-- Chỉ chính người viết và Ban tổ chức của đợt đọc.
create table public.phan_tu_thv (
  buoi_id uuid not null references public.buoi(id) on delete cascade,
  thv_id uuid not null references public.thanh_vien(id) on delete cascade,
  lam_tot text check (length(lam_tot) <= 1000),
  se_doi text check (length(se_doi) <= 1000),
  can_de_y text check (length(can_de_y) <= 1000),
  luc timestamptz not null default now(),
  primary key (buoi_id, thv_id)
);

alter table public.dot_tap_huan_vien enable row level security;
alter table public.ghep_tap_huan_vien enable row level security;
alter table public.pretest_hv enable row level security;
alter table public.loi_gui_thv enable row level security;
alter table public.phan_tu_thv enable row level security;
revoke all on public.dot_tap_huan_vien from anon, authenticated;
revoke all on public.ghep_tap_huan_vien from anon, authenticated;
revoke all on public.pretest_hv from anon, authenticated;
revoke all on public.loi_gui_thv from anon, authenticated;
revoke all on public.phan_tu_thv from anon, authenticated;

/* ============================================================ 2. Cột mới của phiếu */

alter table public.dot_phieu
  add column phan text check (phan in ('ly_thuyet', 'thuc_hanh', 'luong_gia', 'khac')),
  add column cong_nhan boolean not null default false,
  add column danh_gia_thv boolean not null default false,
  add column mo_sau_buoi boolean not null default false,
  add column han_sau_buoi int check (han_sau_buoi is null or han_sau_buoi between 0 and 30),
  add constraint dot_phieu_phan_check2 check ((not cong_nhan and not danh_gia_thv and not mo_sau_buoi and han_sau_buoi is null) or phan is not null);
comment on column public.dot_phieu.phan is 'Phiếu của phần nào. Có phần thì chỉ người đã điểm danh một buổi của phần đó mới gửi được.';
comment on column public.dot_phieu.cong_nhan is 'True: phải gửi phiếu này thì buổi của phần đó mới được công nhận.';
comment on column public.dot_phieu.danh_gia_thv is 'True: câu trả lời ghi kèm tập huấn viên đã ghép với học viên trong buổi; có ô lời gửi gắm.';
comment on column public.dot_phieu.mo_sau_buoi is 'True: phiếu chỉ hiện sau giờ kết thúc buổi học viên đã điểm danh (phiếu sau lượng giá).';
comment on column public.dot_phieu.han_sau_buoi is 'Hạn riêng: hết ngày thứ N sau ngày của buổi học viên điểm danh (giờ Việt Nam). Null: chỉ theo han.';

alter table public.dot_phieu_cau drop constraint dot_phieu_cau_loai_check;
alter table public.dot_phieu_cau add constraint dot_phieu_cau_loai_check check (loai in ('thang5', 'chon', 'chu', 'nhieu'));
alter table public.dot_phieu_cau
  add column nhan_thang jsonb check (nhan_thang is null or (jsonb_typeof(nhan_thang) = 'array' and jsonb_array_length(nhan_thang) = 2));
comment on column public.dot_phieu_cau.nhan_thang is 'Nghĩa của mức 1 và mức 5 trên thang: ["Rất mơ hồ", "Rất rõ"].';

alter table public.dot_phieu_tra_loi add column thv_id uuid references public.thanh_vien(id) on delete set null;
create index on public.dot_phieu_tra_loi (phieu_id, thv_id);
comment on column public.dot_phieu_tra_loi.thv_id is 'Tập huấn viên được đánh giá (phiếu danh_gia_thv). Không phải người gửi.';

/* ============================================================ 3. Hàm phụ trợ */

-- Buổi gần nhất của một phần mà người này đã điểm danh trong đợt.
create function noi_bo.buoi_phan_da_den(p_dot uuid, p_phan text, p_tv uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select b.id from public.buoi b join public.diem_danh d on d.buoi_id = b.id and d.thanh_vien_id = p_tv
  where b.dot_id = p_dot and b.phan = p_phan
  order by b.bat_dau desc limit 1
$$;

-- Hết ngày thứ p_ngay sau ngày của buổi, theo giờ Việt Nam.
create function noi_bo.het_ngay_sau(p_luc timestamptz, p_ngay int) returns timestamptz
language sql immutable set search_path = '' as $$
  select ((((p_luc at time zone 'Asia/Ho_Chi_Minh')::date + p_ngay + 1)::timestamp) at time zone 'Asia/Ho_Chi_Minh') - interval '1 second'
$$;

-- Buổi được công nhận: có điểm danh và đã gửi mọi phiếu bắt buộc của phần đó.
create function noi_bo.cong_nhan_buoi(p_buoi uuid, p_tv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.diem_danh d where d.buoi_id = p_buoi and d.thanh_vien_id = p_tv)
    and not exists (
      select 1 from public.buoi b join public.dot_phieu f on f.dot_id = b.dot_id and f.phan = b.phan and f.cong_nhan
      where b.id = p_buoi and b.dot_id is not null
        and not exists (select 1 from public.dot_phieu_da_gui g where g.phieu_id = f.id and g.thanh_vien_id = p_tv))
$$;

-- Người dẫn nhóm hoặc người quản lý buổi được xem và chấm pretest của học viên trong buổi đó.
create function noi_bo.la_thv_cua(p_buoi uuid, p_hv uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ghep_tap_huan_vien g
    where g.buoi_id = p_buoi and g.hoc_vien_id = p_hv and g.thv_id = noi_bo.toi())
$$;

-- Ban tổ chức quản lý ghép nhóm: trưởng ban, thư ký, người điểm danh của đợt, quản trị.
create function noi_bo.quan_ly_ghep(p_dot uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select noi_bo.la_btc_dot(p_dot) or noi_bo.co_vai_dot(p_dot, array['diem_danh'])
$$;

/* ============================================================ 4. Tập huấn viên trong Công cụ */

-- Chương trình hiện trong Công cụ › Tập huấn viên: đợt đang mở, và đợt đã kết thúc mà mình đã làm.
create function public.ds_chuong_trinh_thv() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', d.id, 'ma', d.ma, 'ten', d.ten, 'bat_dau', d.bat_dau, 'ket_thuc', d.ket_thuc,
    'trang_thai', d.trang_thai, 'nhan_dien', d.nhan_dien,
    'toi_tham_gia', exists (select 1 from public.dot_tap_huan_vien x where x.dot_id = d.id and x.thanh_vien_id = noi_bo.toi()),
    'so_hv_cua_toi', (select count(distinct g.hoc_vien_id) from public.ghep_tap_huan_vien g join public.buoi b on b.id = g.buoi_id
       where b.dot_id = d.id and g.thv_id = noi_bo.toi()),
    'so_buoi_thuc_hanh', (select count(*) from public.buoi b where b.dot_id = d.id and b.phan = 'thuc_hanh'))
    order by d.bat_dau desc nulls last, d.tao_luc desc), '[]')
  from public.dot d
  where noi_bo.la_tv_clb()
    and (d.trang_thai = 'mo'
      or (d.trang_thai = 'ket_thuc' and exists (select 1 from public.dot_tap_huan_vien x where x.dot_id = d.id and x.thanh_vien_id = noi_bo.toi())))
$$;

-- Tự đăng ký hoặc rút khỏi danh sách tập huấn viên của một đợt đang mở.
create function public.dk_tap_huan_vien(p_dot uuid, p_bat boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := noi_bo.toi();
begin
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ thành viên CLB đang sinh hoạt làm tập huấn viên được'; end if;
  if not noi_bo.dot_dang_mo(p_dot) then raise exception 'Chương trình này không còn mở'; end if;
  if coalesce(p_bat, true) then
    insert into public.dot_tap_huan_vien (dot_id, thanh_vien_id, nguon) values (p_dot, me, 'tu_chon')
    on conflict (dot_id, thanh_vien_id) do nothing;
  else
    if exists (select 1 from public.ghep_tap_huan_vien g join public.buoi b on b.id = g.buoi_id
      where b.dot_id = p_dot and g.thv_id = me)
    then raise exception 'Bạn đã có học viên trong chương trình này nên không rút tên được'; end if;
    delete from public.dot_tap_huan_vien where dot_id = p_dot and thanh_vien_id = me;
  end if;
  return json_build_object('toi_tham_gia', coalesce(p_bat, true));
end $$;

/* Học viên quét mã điểm danh động của tập huấn viên. Trả {ok:false, loi} cho mọi lỗi người dùng
   gặp được, để máy quét đọc lên; chỉ raise khi chưa đăng nhập. Kiểm mã y như ghi_diem_danh (0032). */
create function public.quet_tap_huan_vien(p_buoi uuid, p_khoa text) returns json
language plpgsql security definer set search_path = '' as $$
declare me uuid := noi_bo.toi(); b public.buoi; t public.thanh_vien; phan text[]; bm text; lech numeric;
  cu uuid; ten_cu text; so int;
begin
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  select * into b from public.buoi where id = p_buoi;
  if b.id is null or b.dot_id is null then return json_build_object('ok', false, 'loi', 'Không tìm thấy buổi của khóa học.'); end if;
  if b.phan is distinct from 'thuc_hanh' then return json_build_object('ok', false, 'loi', 'Chỉ buổi thực hành mới ghép với tập huấn viên.'); end if;
  if not noi_bo.o_trong_dot(b.dot_id) then return json_build_object('ok', false, 'loi', 'Bạn không có tên trong khóa học này.'); end if;
  if not noi_bo.dot_dang_mo(b.dot_id) or b.dong then return json_build_object('ok', false, 'loi', 'Buổi đã đóng.'); end if;
  if not exists (select 1 from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = me) then
    return json_build_object('ok', false, 'loi', 'Bạn cần điểm danh buổi này trước, rồi mới quét mã tập huấn viên.');
  end if;
  if exists (select 1 from public.dot_phieu f join public.dot_phieu_da_gui g on g.phieu_id = f.id and g.thanh_vien_id = me
    where f.dot_id = b.dot_id and f.phan = 'thuc_hanh' and f.danh_gia_thv) then
    return json_build_object('ok', false, 'loi', 'Bạn đã gửi phiếu cuối buổi nên không đổi tập huấn viên được nữa. Nhờ Ban tổ chức nếu cần.');
  end if;

  phan := string_to_array(btrim(coalesce(p_khoa, '')), '.');
  if coalesce(array_length(phan, 1), 0) <> 4 or phan[1] <> 'NKTV1' or phan[3] !~ '^\d{1,12}$' then
    return json_build_object('ok', false, 'loi', 'Đây không phải mã điểm danh của thành viên CLB. Nhờ tập huấn viên mở "Mã điểm danh của tôi".');
  end if;
  select * into t from public.thanh_vien where ma = upper(phan[2]);
  select k.bi_mat into bm from public.khoa_dong k where k.thanh_vien_id = t.id;
  if t.id is null or bm is null or lower(phan[4]) <> left(encode(extensions.hmac(t.ma || '.' || phan[3], bm, 'sha256'), 'hex'), 12) then
    return json_build_object('ok', false, 'loi', 'Mã không hợp lệ.');
  end if;
  lech := extract(epoch from now()) - phan[3]::numeric * 20;
  if lech < -30 or lech > 60 then
    return json_build_object('ok', false, 'loi', 'Mã đã hết hạn, có thể là ảnh chụp. Nhờ tập huấn viên mở lại mã trên app.');
  end if;
  if t.loai <> 'thanh_vien' or not t.hoat_dong then
    return json_build_object('ok', false, 'loi', 'Mã này không phải của thành viên CLB đang sinh hoạt.');
  end if;

  select g.thv_id into cu from public.ghep_tap_huan_vien g where g.buoi_id = b.id and g.hoc_vien_id = me;
  insert into public.ghep_tap_huan_vien (buoi_id, hoc_vien_id, thv_id, cach, ghi_boi)
  values (b.id, me, t.id, 'quet', me)
  on conflict (buoi_id, hoc_vien_id) do update set thv_id = excluded.thv_id, luc = now(), cach = 'quet', ghi_boi = me;
  insert into public.dot_tap_huan_vien (dot_id, thanh_vien_id, nguon) values (b.dot_id, t.id, 'quet')
  on conflict (dot_id, thanh_vien_id) do nothing;
  if cu is not null and cu <> t.id then
    select ho_ten into ten_cu from public.thanh_vien where id = cu;
    perform noi_bo.ghi_nhat_ky_dot(b.dot_id, 'Đổi tập huấn viên',
      (select ma from public.thanh_vien where id = me) || ': ' || ten_cu || ' → ' || t.ho_ten || ' (' || b.ten || ')');
  end if;
  select count(*) into so from public.ghep_tap_huan_vien g where g.buoi_id = b.id and g.thv_id = t.id;
  return json_build_object('ok', true, 'moi', cu is null, 'doi', cu is not null and cu <> t.id, 'ten_cu', ten_cu,
    'thv', json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'nha', t.nha, 'gen', t.gen, 'cap', t.cap),
    'so_hv_cung_nhom', so);
end $$;

-- Ban tổ chức ghép tay (quét hỏng, quên quét). p_thv null là gỡ ghép.
create function public.ghep_tay_thv(p_buoi uuid, p_hv uuid, p_thv uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.buoi; t public.thanh_vien;
begin
  select * into b from public.buoi where id = p_buoi;
  if b.id is null or b.dot_id is null then raise exception 'Không tìm thấy buổi của đợt'; end if;
  if not noi_bo.quan_ly_ghep(b.dot_id) then raise exception 'Chỉ Ban tổ chức của đợt được ghép tay'; end if;
  if not exists (select 1 from public.dot_hoc_vien g where g.dot_id = b.dot_id and g.thanh_vien_id = p_hv and g.trang_thai = 'ghi_danh')
  then raise exception 'Học viên không có tên trong đợt này'; end if;
  if p_thv is null then
    delete from public.ghep_tap_huan_vien where buoi_id = p_buoi and hoc_vien_id = p_hv;
    perform noi_bo.ghi_nhat_ky_dot(b.dot_id, 'Gỡ ghép tập huấn viên', (select ma from public.thanh_vien where id = p_hv) || ' (' || b.ten || ')');
    return;
  end if;
  select * into t from public.thanh_vien where id = p_thv;
  if t.id is null or t.loai <> 'thanh_vien' then raise exception 'Tập huấn viên phải là thành viên CLB'; end if;
  insert into public.ghep_tap_huan_vien (buoi_id, hoc_vien_id, thv_id, cach, ghi_boi)
  values (p_buoi, p_hv, p_thv, 'btc', noi_bo.toi())
  on conflict (buoi_id, hoc_vien_id) do update set thv_id = excluded.thv_id, luc = now(), cach = 'btc', ghi_boi = excluded.ghi_boi;
  insert into public.dot_tap_huan_vien (dot_id, thanh_vien_id, nguon) values (b.dot_id, p_thv, 'btc')
  on conflict (dot_id, thanh_vien_id) do nothing;
  perform noi_bo.ghi_nhat_ky_dot(b.dot_id, 'Ghép tay tập huấn viên',
    (select ma from public.thanh_vien where id = p_hv) || ' → ' || t.ho_ten || ' (' || b.ten || ')');
end $$;

/* Học viên của tôi trong một chương trình (tập huấn viên xem). Chỉ họ tên, mã HV; không email, MSSV.
   Kèm: buổi lý thuyết có mặt và số phút (từ giờ vào, giờ ra), giờ vào buổi thực hành, pretest. */
create function public.hv_cua_toi_thv(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  with g as (
    select g.*, b.ten as buoi_ten, b.bat_dau, b.ket_thuc
    from public.ghep_tap_huan_vien g join public.buoi b on b.id = g.buoi_id
    where b.dot_id = p_dot and g.thv_id = noi_bo.toi()
  )
  select json_build_object(
    'pretest_cai_dat', (select d.cai_dat -> 'pretest' from public.dot d where d.id = p_dot),
    'buoi', coalesce((select json_agg(json_build_object(
      'id', x.buoi_id, 'ten', x.buoi_ten, 'bat_dau', x.bat_dau, 'ket_thuc', x.ket_thuc,
      'phan_tu', (select json_build_object('lam_tot', p.lam_tot, 'se_doi', p.se_doi, 'can_de_y', p.can_de_y, 'luc', p.luc)
        from public.phan_tu_thv p where p.buoi_id = x.buoi_id and p.thv_id = noi_bo.toi()),
      'hoc_vien', (select json_agg(json_build_object(
          'id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'ghep_luc', y.luc, 'cach', y.cach,
          'nhan_xet', y.nhan_xet, 'nhan_xet_luc', y.nhan_xet_luc,
          'vao', (select d.luc from public.diem_danh d where d.buoi_id = y.buoi_id and d.thanh_vien_id = t.id),
          'ra', (select d.ra_luc from public.diem_danh d where d.buoi_id = y.buoi_id and d.thanh_vien_id = t.id),
          'ly_thuyet', (select json_agg(json_build_object('ten', lb.ten, 'vao', ld.luc, 'ra', ld.ra_luc,
              'phut', case when ld.ra_luc is not null then floor(extract(epoch from ld.ra_luc - ld.luc) / 60)::int end) order by lb.bat_dau)
            from public.buoi lb join public.diem_danh ld on ld.buoi_id = lb.id and ld.thanh_vien_id = t.id
            where lb.dot_id = p_dot and lb.phan = 'ly_thuyet'),
          'pretest', (select json_build_object('id', p.id, 'la_cua_toi', p.thv_id = noi_bo.toi(), 'buoi_id', p.buoi_id,
              'dung', (select count(*) from jsonb_each_text(p.ket_qua) k where k.value = 'dung'),
              'tong', (select coalesce(sum(jsonb_array_length(n -> 'muc')), 0) from jsonb_array_elements(p.muc) n),
              'sua_luc', p.sua_luc)
            from public.pretest_hv p where p.dot_id = p_dot and p.hoc_vien_id = t.id))
        order by t.ho_ten)
        from g y join public.thanh_vien t on t.id = y.hoc_vien_id where y.buoi_id = x.buoi_id))
      order by x.bat_dau)
      from (select distinct buoi_id, buoi_ten, bat_dau, ket_thuc from g) x), '[]'))
  where noi_bo.la_tv_clb() or noi_bo.la_quan_tri()
$$;

-- G10: nhận xét riêng cho một học viên của mình trong buổi. Chuỗi rỗng là xóa.
create function public.luu_nhan_xet_hv(p_buoi uuid, p_hv uuid, p_nhan_xet text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_dot uuid; nd text := nullif(btrim(coalesce(p_nhan_xet, '')), '');
begin
  select dot_id into v_dot from public.buoi where id = p_buoi;
  if v_dot is null then raise exception 'Không tìm thấy buổi của đợt'; end if;
  if not noi_bo.la_thv_cua(p_buoi, p_hv) then raise exception 'Chỉ tập huấn viên của học viên này trong buổi mới viết được nhận xét'; end if;
  if nd is not null and length(nd) > 1000 then raise exception 'Nhận xét dài quá 1000 chữ'; end if;
  update public.ghep_tap_huan_vien set nhan_xet = nd, nhan_xet_luc = case when nd is null then null else now() end
  where buoi_id = p_buoi and hoc_vien_id = p_hv;
end $$;

-- G3: tự phản tư sau buổi. p = {lam_tot, se_doi, can_de_y}. Phải có ít nhất một học viên trong buổi đó.
create function public.luu_phan_tu_thv(p_buoi uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := noi_bo.toi();
begin
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  if not exists (select 1 from public.ghep_tap_huan_vien g where g.buoi_id = p_buoi and g.thv_id = me)
  then raise exception 'Bạn chưa có học viên nào trong buổi này'; end if;
  insert into public.phan_tu_thv (buoi_id, thv_id, lam_tot, se_doi, can_de_y)
  values (p_buoi, me, nullif(btrim(coalesce(p ->> 'lam_tot', '')), ''), nullif(btrim(coalesce(p ->> 'se_doi', '')), ''),
    nullif(btrim(coalesce(p ->> 'can_de_y', '')), ''))
  on conflict (buoi_id, thv_id) do update set lam_tot = excluded.lam_tot, se_doi = excluded.se_doi,
    can_de_y = excluded.can_de_y, luc = now();
end $$;

-- G3: Ban tổ chức đọc phản tư của cả đợt.
create function public.ds_phan_tu_dot(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'buoi', json_build_object('id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau),
    'thv', json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten),
    'lam_tot', p.lam_tot, 'se_doi', p.se_doi, 'can_de_y', p.can_de_y, 'luc', p.luc)
    order by b.bat_dau, t.ho_ten), '[]')
  from public.phan_tu_thv p join public.buoi b on b.id = p.buoi_id join public.thanh_vien t on t.id = p.thv_id
  where b.dot_id = p_dot and noi_bo.la_btc_dot(p_dot)
$$;

/* ============================================================ 5. Pretest */

-- Bản chụp checklist dùng để chấm: theo dot.cai_dat.pretest {checklist_id, bo_nhom: [tên nhóm không chấm]}.
-- Chưa đặt checklist_id thì lấy checklist đầu tiên của đợt.
create function noi_bo.muc_pretest(p_dot uuid) returns table (checklist_id uuid, ten text, muc jsonb)
language sql stable security definer set search_path = '' as $$
  with cd as (select coalesce(d.cai_dat -> 'pretest', '{}'::jsonb) as p from public.dot d where d.id = p_dot),
  c as (
    select x.* from public.dot_checklist x, cd
    where x.dot_id = p_dot and (nullif(cd.p ->> 'checklist_id', '') is null or x.id = (cd.p ->> 'checklist_id')::uuid)
    order by x.thu_tu, x.tao_luc limit 1)
  select c.id, c.ten, coalesce((select jsonb_agg(n order by o) from jsonb_array_elements(c.muc) with ordinality as e(n, o), cd
      where not coalesce(cd.p -> 'bo_nhom', '[]'::jsonb) ? (n ->> 'ten')), '[]'::jsonb)
  from c
$$;

-- Mở pretest của một học viên: tập huấn viên đã ghép với học viên trong buổi này, hoặc Ban tổ chức.
create function public.mo_pretest(p_buoi uuid, p_hv uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare b public.buoi; p public.pretest_hv; m record; t public.thanh_vien;
begin
  select * into b from public.buoi where id = p_buoi;
  if b.id is null or b.dot_id is null then raise exception 'Không tìm thấy buổi của đợt'; end if;
  if not (noi_bo.la_thv_cua(p_buoi, p_hv) or noi_bo.quan_ly_ghep(b.dot_id)) then
    raise exception 'Chỉ tập huấn viên của học viên này trong buổi, hoặc Ban tổ chức, mới mở được pretest'; end if;
  select * into t from public.thanh_vien where id = p_hv;
  select * into p from public.pretest_hv where dot_id = b.dot_id and hoc_vien_id = p_hv;
  select * into m from noi_bo.muc_pretest(b.dot_id);
  return json_build_object(
    'hoc_vien', json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten),
    'cai_dat', (select d.cai_dat -> 'pretest' from public.dot d where d.id = b.dot_id),
    'checklist', case when p.id is not null then json_build_object('id', p.checklist_id, 'muc', p.muc)
                      when m.checklist_id is not null then json_build_object('id', m.checklist_id, 'ten', m.ten, 'muc', m.muc) end,
    'pretest', case when p.id is null then null else json_build_object('id', p.id, 'ket_qua', p.ket_qua, 'phim', p.phim,
      'ghi_chu', p.ghi_chu, 'buoi_id', p.buoi_id, 'la_cua_toi', p.thv_id = noi_bo.toi(),
      'thv', (select ho_ten from public.thanh_vien where id = p.thv_id), 'tao_luc', p.tao_luc, 'sua_luc', p.sua_luc) end,
    'sua_duoc', p.id is null or noi_bo.quan_ly_ghep(b.dot_id)
      or (p.thv_id = noi_bo.toi() and p.buoi_id = p_buoi and now() < b.ket_thuc + interval '6 hours'));
end $$;

-- Lưu pretest. p = {ket_qua: {"0.1": "dung"}, phim, ghi_chu}. Tạo lần đầu thì chụp checklist.
-- Sửa: người chấm trong buổi đó tới 6 giờ sau giờ kết thúc buổi; Ban tổ chức lúc nào cũng được.
create function public.luu_pretest(p_buoi uuid, p_hv uuid, p jsonb) returns json
language plpgsql security definer set search_path = '' as $$
declare b public.buoi; cu public.pretest_hv; m record; v_muc jsonb; kq jsonb := '{}'::jsonb; k text; v text;
  g int; i int; ql boolean;
begin
  select * into b from public.buoi where id = p_buoi;
  if b.id is null or b.dot_id is null then raise exception 'Không tìm thấy buổi của đợt'; end if;
  ql := noi_bo.quan_ly_ghep(b.dot_id);
  if not (noi_bo.la_thv_cua(p_buoi, p_hv) or ql) then
    raise exception 'Chỉ tập huấn viên của học viên này trong buổi, hoặc Ban tổ chức, mới chấm được pretest'; end if;
  if not ql and not noi_bo.dot_dang_mo(b.dot_id) then raise exception 'Đợt đã kết thúc'; end if;
  if jsonb_typeof(coalesce(p -> 'ket_qua', '{}'::jsonb)) <> 'object' then raise exception 'Kết quả không hợp lệ'; end if;
  select * into cu from public.pretest_hv where dot_id = b.dot_id and hoc_vien_id = p_hv;
  if cu.id is not null and not ql and not (cu.thv_id = noi_bo.toi() and cu.buoi_id = p_buoi and now() < b.ket_thuc + interval '6 hours') then
    raise exception 'Học viên này đã có pretest; chỉ người chấm sửa được trong ngày, sau đó nhờ Ban tổ chức'; end if;
  if cu.id is null then
    select * into m from noi_bo.muc_pretest(b.dot_id);
    if m.checklist_id is null or jsonb_array_length(m.muc) = 0 then raise exception 'Đợt chưa có checklist để chấm pretest'; end if;
    v_muc := m.muc;
  else
    v_muc := cu.muc;
  end if;
  for k, v in select key, value from jsonb_each_text(coalesce(p -> 'ket_qua', '{}'::jsonb)) loop
    if k !~ '^\d{1,3}\.\d{1,3}$' then raise exception 'Mã mục không hợp lệ: %', k; end if;
    g := split_part(k, '.', 1)::int; i := split_part(k, '.', 2)::int;
    if g >= jsonb_array_length(v_muc) or i >= jsonb_array_length(v_muc -> g -> 'muc') then raise exception 'Mục % không có trong checklist', k; end if;
    if v not in ('dung', 'sai', 'bo') then raise exception 'Mức chấm không hợp lệ ở mục %', k; end if;
    if v <> 'bo' then kq := kq || jsonb_build_object(k, v); end if;
  end loop;
  if cu.id is null then
    insert into public.pretest_hv (dot_id, hoc_vien_id, buoi_id, thv_id, checklist_id, muc, ket_qua, phim, ghi_chu)
    values (b.dot_id, p_hv, p_buoi, noi_bo.toi(), m.checklist_id, v_muc, kq,
      nullif(btrim(coalesce(p ->> 'phim', '')), ''), nullif(btrim(coalesce(p ->> 'ghi_chu', '')), ''))
    returning * into cu;
  else
    update public.pretest_hv set ket_qua = kq, sua_luc = now(),
      phim = nullif(btrim(coalesce(p ->> 'phim', '')), ''), ghi_chu = nullif(btrim(coalesce(p ->> 'ghi_chu', '')), '')
    where id = cu.id returning * into cu;
  end if;
  return json_build_object('id', cu.id,
    'dung', (select count(*) from jsonb_each_text(cu.ket_qua) x where x.value = 'dung'),
    'sai', (select count(*) from jsonb_each_text(cu.ket_qua) x where x.value = 'sai'),
    'tong', (select coalesce(sum(jsonb_array_length(n -> 'muc')), 0) from jsonb_array_elements(cu.muc) n));
end $$;

create function public.xoa_pretest(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_dot uuid; v_ma text;
begin
  select p.dot_id, t.ma into v_dot, v_ma from public.pretest_hv p join public.thanh_vien t on t.id = p.hoc_vien_id where p.id = p_id;
  if v_dot is null then raise exception 'Không tìm thấy pretest'; end if;
  if not noi_bo.la_btc_dot(v_dot) then raise exception 'Chỉ trưởng ban, thư ký của đợt và quản trị được xóa pretest'; end if;
  delete from public.pretest_hv where id = p_id;
  perform noi_bo.ghi_nhat_ky_dot(v_dot, 'Xóa pretest', v_ma);
end $$;

/* ============================================================ 6. Màn hình Ban tổ chức */

-- Ghép nhóm của một buổi: mọi học viên đã điểm danh (và người đã ghép dù chưa điểm danh), tập huấn viên, pretest.
create function public.ds_ghep_buoi(p_buoi uuid) returns json
language sql stable security definer set search_path = '' as $$
  with b as (select * from public.buoi where id = p_buoi),
  hv as (
    select d.thanh_vien_id as id from public.diem_danh d, b where d.buoi_id = b.id
    union select g.hoc_vien_id from public.ghep_tap_huan_vien g, b where g.buoi_id = b.id)
  select json_build_object(
    'hoc_vien', coalesce((select json_agg(json_build_object(
        'id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten,
        'vao', (select d.luc from public.diem_danh d where d.buoi_id = p_buoi and d.thanh_vien_id = t.id),
        'thv', (select json_build_object('id', x.id, 'ho_ten', x.ho_ten, 'ma', x.ma, 'cach', g.cach, 'luc', g.luc)
          from public.ghep_tap_huan_vien g join public.thanh_vien x on x.id = g.thv_id
          where g.buoi_id = p_buoi and g.hoc_vien_id = t.id),
        'co_pretest', exists (select 1 from public.pretest_hv p, b where p.dot_id = b.dot_id and p.hoc_vien_id = t.id))
      order by t.ho_ten) from hv join public.thanh_vien t on t.id = hv.id where t.loai = 'hoc_vien'), '[]'),
    'thv', coalesce((select json_agg(json_build_object('id', x.id, 'ma', x.ma, 'ho_ten', x.ho_ten, 'so_hv', n.so) order by n.so desc, x.ho_ten)
      from (select g.thv_id, count(*) as so from public.ghep_tap_huan_vien g where g.buoi_id = p_buoi group by g.thv_id) n
      join public.thanh_vien x on x.id = n.thv_id), '[]'))
  from b where b.dot_id is not null and noi_bo.quan_ly_ghep(b.dot_id)
$$;

-- Tập huấn viên của đợt: ai, nguồn, số buổi đứng nhóm, số học viên, số pretest đã chấm.
create function public.ds_tap_huan_vien_dot(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'nha', t.nha, 'gen', t.gen, 'cap', t.cap,
    'nguon', x.nguon, 'luc', x.luc,
    'so_buoi', (select count(distinct g.buoi_id) from public.ghep_tap_huan_vien g join public.buoi b on b.id = g.buoi_id
       where b.dot_id = p_dot and g.thv_id = t.id),
    'so_hv', (select count(distinct g.hoc_vien_id) from public.ghep_tap_huan_vien g join public.buoi b on b.id = g.buoi_id
       where b.dot_id = p_dot and g.thv_id = t.id),
    'so_pretest', (select count(*) from public.pretest_hv p where p.dot_id = p_dot and p.thv_id = t.id))
    order by t.ho_ten), '[]')
  from public.dot_tap_huan_vien x join public.thanh_vien t on t.id = x.thanh_vien_id
  where x.dot_id = p_dot and noi_bo.quan_ly_ghep(p_dot)
$$;

-- Pretest cả đợt, để xem và xuất CSV. Chỉ trưởng ban, thư ký, quản trị.
create function public.ds_pretest_dot(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', p.id, 'hoc_vien', json_build_object('id', h.id, 'ma', h.ma, 'ho_ten', h.ho_ten),
    'thv', (select json_build_object('id', x.id, 'ma', x.ma, 'ho_ten', x.ho_ten) from public.thanh_vien x where x.id = p.thv_id),
    'buoi', (select json_build_object('id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau) from public.buoi b where b.id = p.buoi_id),
    'muc', p.muc, 'ket_qua', p.ket_qua, 'phim', p.phim, 'ghi_chu', p.ghi_chu, 'tao_luc', p.tao_luc, 'sua_luc', p.sua_luc,
    'dung', (select count(*) from jsonb_each_text(p.ket_qua) k where k.value = 'dung'),
    'tong', (select coalesce(sum(jsonb_array_length(n -> 'muc')), 0) from jsonb_array_elements(p.muc) n))
    order by h.ho_ten), '[]')
  from public.pretest_hv p join public.thanh_vien h on h.id = p.hoc_vien_id
  where p.dot_id = p_dot and noi_bo.la_btc_dot(p_dot)
$$;

/* ============================================================ 7. Phiếu: soạn, liệt kê, gửi, tổng hợp */

-- Bản 0015 cộng các cột mới của phiếu và của câu. Phần còn lại giữ nguyên.
create or replace function public.luu_phieu_dot(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id; v_dot uuid; v_ten text := btrim(coalesce(p ->> 'ten', '')); c jsonb; i int := 0;
  v_phan text := nullif(btrim(coalesce(p ->> 'phan', '')), ''); v_loai text;
begin
  if v_ten = '' then raise exception 'Phiếu phải có tên'; end if;
  if v_id is null then v_dot := nullif(btrim(coalesce(p ->> 'dot_id', '')), '')::uuid;
  else select dot_id into v_dot from public.dot_phieu where id = v_id; end if;
  if not noi_bo.la_btc_dot(v_dot) then raise exception 'Chỉ trưởng ban, thư ký của đợt và quản trị được soạn phiếu'; end if;
  if v_phan is null and (coalesce((p ->> 'cong_nhan')::boolean, false) or coalesce((p ->> 'danh_gia_thv')::boolean, false)
      or coalesce((p ->> 'mo_sau_buoi')::boolean, false) or nullif(btrim(coalesce(p ->> 'han_sau_buoi', '')), '') is not null)
  then raise exception 'Chọn phần (lý thuyết, thực hành, lượng giá) trước khi bật công nhận, đánh giá tập huấn viên hay hạn theo buổi'; end if;
  if v_id is null then
    insert into public.dot_phieu (dot_id, ten, mo_ta, an_danh, mo, han, tao_boi, phan, cong_nhan, danh_gia_thv, mo_sau_buoi, han_sau_buoi)
    values (v_dot, v_ten, nullif(btrim(coalesce(p ->> 'mo_ta', '')), ''),
      coalesce((p ->> 'an_danh')::boolean, true), coalesce((p ->> 'mo')::boolean, false),
      nullif(btrim(coalesce(p ->> 'han', '')), '')::timestamptz, noi_bo.toi(),
      v_phan, coalesce((p ->> 'cong_nhan')::boolean, false), coalesce((p ->> 'danh_gia_thv')::boolean, false),
      coalesce((p ->> 'mo_sau_buoi')::boolean, false), nullif(btrim(coalesce(p ->> 'han_sau_buoi', '')), '')::int)
    returning id into v_id;
  else
    if exists (select 1 from public.dot_phieu_tra_loi where phieu_id = v_id)
       and coalesce((p ->> 'an_danh')::boolean, (select an_danh from public.dot_phieu where id = v_id))
           is distinct from (select an_danh from public.dot_phieu where id = v_id)
    then raise exception 'Phiếu đã có người gửi nên không đổi được chế độ ẩn danh'; end if;
    if exists (select 1 from public.dot_phieu_tra_loi where phieu_id = v_id)
       and coalesce((p ->> 'danh_gia_thv')::boolean, (select danh_gia_thv from public.dot_phieu where id = v_id))
           is distinct from (select danh_gia_thv from public.dot_phieu where id = v_id)
    then raise exception 'Phiếu đã có người gửi nên không đổi được chế độ đánh giá tập huấn viên'; end if;
    update public.dot_phieu set ten = v_ten, mo_ta = nullif(btrim(coalesce(p ->> 'mo_ta', '')), ''),
      an_danh = coalesce((p ->> 'an_danh')::boolean, an_danh),
      mo = coalesce((p ->> 'mo')::boolean, false),
      han = nullif(btrim(coalesce(p ->> 'han', '')), '')::timestamptz,
      phan = case when p ? 'phan' then v_phan else phan end,
      cong_nhan = coalesce((p ->> 'cong_nhan')::boolean, cong_nhan),
      danh_gia_thv = coalesce((p ->> 'danh_gia_thv')::boolean, danh_gia_thv),
      mo_sau_buoi = coalesce((p ->> 'mo_sau_buoi')::boolean, mo_sau_buoi),
      han_sau_buoi = case when p ? 'han_sau_buoi' then nullif(btrim(coalesce(p ->> 'han_sau_buoi', '')), '')::int else han_sau_buoi end
    where id = v_id;
  end if;

  if p ? 'cau' then
    if jsonb_typeof(p -> 'cau') <> 'array' then raise exception 'Danh sách câu phải là một mảng'; end if;
    if exists (select 1 from public.dot_phieu_tra_loi where phieu_id = v_id)
    then raise exception 'Phiếu đã có người gửi nên không sửa được câu hỏi'; end if;
    delete from public.dot_phieu_cau where phieu_id = v_id;
    for c in select * from jsonb_array_elements(p -> 'cau') loop
      i := i + 1;
      if btrim(coalesce(c ->> 'noi_dung', '')) = '' then continue; end if;
      v_loai := coalesce(nullif(btrim(coalesce(c ->> 'loai', '')), ''), 'thang5');
      if v_loai in ('chon', 'nhieu') and (jsonb_typeof(c -> 'lua_chon') is distinct from 'array' or jsonb_array_length(c -> 'lua_chon') < 2)
      then raise exception 'Câu % cần ít nhất hai lựa chọn', i; end if;
      insert into public.dot_phieu_cau (phieu_id, thu_tu, noi_dung, loai, lua_chon, bat_buoc, nhan_thang)
      values (v_id, i, btrim(c ->> 'noi_dung'), v_loai,
        case when jsonb_typeof(c -> 'lua_chon') = 'array' then c -> 'lua_chon' end,
        coalesce((c ->> 'bat_buoc')::boolean, true),
        case when v_loai = 'thang5' and jsonb_typeof(c -> 'nhan_thang') = 'array' and jsonb_array_length(c -> 'nhan_thang') = 2
          then c -> 'nhan_thang' end);
    end loop;
  end if;
  perform noi_bo.ghi_nhat_ky_dot(v_dot, case when p_id is null then 'Thêm phiếu' else 'Sửa phiếu' end, v_ten);
  return v_id;
end $$;

/* Danh sách phiếu. Bản 0015 cộng: cột mới; nhãn thang của câu; và với học viên:
   duoc_gui (gửi được chưa), ly_do (vì sao chưa), han_rieng (hạn của mình), thv (tập huấn viên
   phiếu này sẽ đánh giá), buoi (buổi của phần mà mình đã điểm danh). Phiếu có mo_sau_buoi chỉ
   trả về cho học viên khi đã qua giờ kết thúc buổi họ điểm danh, để không hiện giữa giờ thi. */
create or replace function public.ds_phieu_dot(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  with me as (select noi_bo.toi() as id, noi_bo.la_btc_dot(p_dot) as ql),
  f as (
    select f.*, case when f.phan is not null then noi_bo.buoi_phan_da_den(p_dot, f.phan, me.id) end as buoi_id
    from public.dot_phieu f, me where f.dot_id = p_dot),
  f2 as (
    select f.*, b.ten as buoi_ten, b.bat_dau as buoi_bat_dau, b.ket_thuc as buoi_ket_thuc,
      least(f.han, case when f.han_sau_buoi is not null and b.id is not null then noi_bo.het_ngay_sau(b.bat_dau, f.han_sau_buoi) end) as han_rieng
    from f left join public.buoi b on b.id = f.buoi_id)
  select coalesce(json_agg(json_build_object(
    'id', f.id, 'ten', f.ten, 'mo_ta', f.mo_ta, 'an_danh', f.an_danh, 'mo', f.mo, 'han', f.han,
    'phan', f.phan, 'cong_nhan', f.cong_nhan, 'danh_gia_thv', f.danh_gia_thv,
    'mo_sau_buoi', f.mo_sau_buoi, 'han_sau_buoi', f.han_sau_buoi,
    'so_cau', (select count(*) from public.dot_phieu_cau c where c.phieu_id = f.id),
    'so_gui', (select count(*) from public.dot_phieu_da_gui g where g.phieu_id = f.id),
    'toi_da_gui', exists (select 1 from public.dot_phieu_da_gui g where g.phieu_id = f.id and g.thanh_vien_id = me.id),
    'buoi', case when f.buoi_id is not null then json_build_object('id', f.buoi_id, 'ten', f.buoi_ten, 'bat_dau', f.buoi_bat_dau, 'ket_thuc', f.buoi_ket_thuc) end,
    'han_rieng', f.han_rieng,
    'thv', case when f.danh_gia_thv and f.buoi_id is not null then (select json_build_object('id', x.id, 'ma', x.ma, 'ho_ten', x.ho_ten, 'nha', x.nha)
        from public.ghep_tap_huan_vien g join public.thanh_vien x on x.id = g.thv_id where g.buoi_id = f.buoi_id and g.hoc_vien_id = me.id) end,
    'duoc_gui', f.mo and (f.han_rieng is null or now() <= f.han_rieng) and (f.phan is null or f.buoi_id is not null)
       and (not f.mo_sau_buoi or now() >= f.buoi_ket_thuc),
    'ly_do', case when not f.mo then 'Phiếu chưa mở'
       when f.phan is not null and f.buoi_id is null then 'Bạn chưa điểm danh buổi nào của phần này'
       when f.mo_sau_buoi and now() < f.buoi_ket_thuc then 'Phiếu mở sau khi buổi kết thúc'
       when f.han_rieng is not null and now() > f.han_rieng then 'Đã quá hạn gửi' end,
    'cau', coalesce((select json_agg(json_build_object('id', c.id, 'thu_tu', c.thu_tu, 'noi_dung', c.noi_dung,
        'loai', c.loai, 'lua_chon', c.lua_chon, 'bat_buoc', c.bat_buoc, 'nhan_thang', c.nhan_thang) order by c.thu_tu)
      from public.dot_phieu_cau c where c.phieu_id = f.id), '[]')
    ) order by f.tao_luc), '[]')
  from f2 f, me
  where noi_bo.thay_duoc_dot(p_dot)
    and (me.ql or not f.mo_sau_buoi or (f.buoi_ket_thuc is not null and now() >= f.buoi_ket_thuc))
$$;

/* Gửi phiếu, kèm lời gửi gắm khi phiếu đánh giá tập huấn viên. Ghi trong một giao dịch:
   dòng "đã gửi" có tên; dòng trả lời không tên nếu ẩn danh (giờ làm tròn theo ngày), kèm
   tập huấn viên được đánh giá; lời gửi gắm ở bảng riêng, không tên trừ khi học viên chọn ký tên. */
create function public.gui_phieu_kem_loi(p_phieu uuid, p_tra_loi jsonb, p_loi_gui text, p_ky_ten boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare f public.dot_phieu; me uuid := noi_bo.toi(); v_buoi uuid; b public.buoi; v_han timestamptz;
  v_thv uuid; c public.dot_phieu_cau; v jsonb; loi text := nullif(btrim(coalesce(p_loi_gui, '')), '');
  luc_ghi timestamptz;
begin
  if me is null then raise exception 'Chưa đăng nhập'; end if;
  select * into f from public.dot_phieu where id = p_phieu;
  if f.id is null then raise exception 'Không tìm thấy phiếu'; end if;
  if not noi_bo.o_trong_dot(f.dot_id) then raise exception 'Bạn không có tên trong đợt này'; end if;
  if not f.mo then raise exception 'Phiếu chưa mở'; end if;
  if f.han is not null and now() > f.han then raise exception 'Phiếu đã hết hạn'; end if;
  if f.phan is not null then
    v_buoi := noi_bo.buoi_phan_da_den(f.dot_id, f.phan, me);
    if v_buoi is null then raise exception 'Bạn chưa điểm danh buổi nào của phần này nên chưa gửi được phiếu'; end if;
    select * into b from public.buoi where id = v_buoi;
    if f.mo_sau_buoi and now() < b.ket_thuc then raise exception 'Phiếu mở sau khi buổi kết thúc'; end if;
    if f.han_sau_buoi is not null then
      v_han := noi_bo.het_ngay_sau(b.bat_dau, f.han_sau_buoi);
      if now() > v_han then raise exception 'Đã quá hạn gửi phiếu của buổi này'; end if;
    end if;
    if f.danh_gia_thv then
      select g.thv_id into v_thv from public.ghep_tap_huan_vien g where g.buoi_id = v_buoi and g.hoc_vien_id = me;
    end if;
  end if;
  if exists (select 1 from public.dot_phieu_da_gui g where g.phieu_id = p_phieu and g.thanh_vien_id = me)
  then raise exception 'Bạn đã gửi phiếu này rồi'; end if;
  if jsonb_typeof(coalesce(p_tra_loi, 'null'::jsonb)) <> 'object' then raise exception 'Câu trả lời không hợp lệ'; end if;

  for c in select * from public.dot_phieu_cau where phieu_id = p_phieu order by thu_tu loop
    v := p_tra_loi -> c.id::text;
    if v is null or v = 'null'::jsonb or (jsonb_typeof(v) = 'string' and btrim(v #>> '{}') = '')
       or (jsonb_typeof(v) = 'array' and jsonb_array_length(v) = 0) then
      if c.bat_buoc then raise exception 'Còn câu bắt buộc chưa trả lời'; end if;
      continue;
    end if;
    if c.loai = 'thang5' and (v #>> '{}') not in ('1', '2', '3', '4', '5') then raise exception 'Câu % chỉ nhận mức 1 đến 5', c.thu_tu; end if;
    if c.loai = 'chon' and not coalesce(c.lua_chon, '[]'::jsonb) ? (v #>> '{}') then raise exception 'Câu % có lựa chọn lạ', c.thu_tu; end if;
    if c.loai = 'nhieu' and (jsonb_typeof(v) <> 'array' or exists (select 1 from jsonb_array_elements_text(v) x
        where not coalesce(c.lua_chon, '[]'::jsonb) ? x)) then raise exception 'Câu % có lựa chọn lạ', c.thu_tu; end if;
    if c.loai = 'chu' and length(v #>> '{}') > 4000 then raise exception 'Câu % dài quá 4000 chữ', c.thu_tu; end if;
  end loop;
  if loi is not null and length(loi) > 1000 then raise exception 'Lời gửi gắm dài quá 1000 chữ'; end if;

  luc_ghi := case when f.an_danh then date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' else now() end;
  insert into public.dot_phieu_da_gui (phieu_id, thanh_vien_id) values (p_phieu, me);
  insert into public.dot_phieu_tra_loi (phieu_id, nguoi, tra_loi, luc, thv_id)
  values (p_phieu, case when f.an_danh then null else me end, p_tra_loi, luc_ghi, v_thv);
  if f.danh_gia_thv and v_thv is not null and loi is not null then
    insert into public.loi_gui_thv (dot_id, thv_id, noi_dung, ky_ten, luc)
    values (f.dot_id, v_thv, loi, case when coalesce(p_ky_ten, false) then me end, luc_ghi);
  end if;
  return json_build_object('ok', true, 'co_thv', v_thv is not null, 'da_ghi_loi_gui', f.danh_gia_thv and v_thv is not null and loi is not null);
end $$;

-- Tên cũ giữ cho bản app đang chạy trên điện thoại chưa tải lại.
create or replace function public.gui_phieu_dot(p_phieu uuid, p_tra_loi jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gui_phieu_kem_loi(p_phieu, p_tra_loi, null, false);
end $$;

/* Tổng hợp cho Ban tổ chức. Bản 0015 cộng: nhãn thang, chọn nhiều, và với phiếu đánh giá
   tập huấn viên, phần 'theo_thv' (số phiếu và điểm trung bình từng câu thang theo người). */
create or replace function public.tong_hop_phieu_dot(p_phieu uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'so_gui', (select count(*) from public.dot_phieu_da_gui g where g.phieu_id = p_phieu),
    'an_danh', f.an_danh, 'danh_gia_thv', f.danh_gia_thv,
    'cau', coalesce((select json_agg(json_build_object(
        'id', c.id, 'noi_dung', c.noi_dung, 'loai', c.loai, 'lua_chon', c.lua_chon, 'nhan_thang', c.nhan_thang,
        'tra_loi', coalesce((select json_agg(case when jsonb_typeof(x.tra_loi -> c.id::text) = 'array'
              then to_json(x.tra_loi -> c.id::text) else to_json(x.tra_loi ->> c.id::text) end)
          from public.dot_phieu_tra_loi x where x.phieu_id = p_phieu
            and coalesce(btrim(x.tra_loi ->> c.id::text), '') not in ('', '[]')), '[]')
      ) order by c.thu_tu) from public.dot_phieu_cau c where c.phieu_id = p_phieu), '[]'),
    'theo_thv', case when f.danh_gia_thv then coalesce((
      select json_agg(json_build_object('thv', json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten),
        'so_phieu', n.so,
        'trung_binh', (select json_object_agg(c.id, (select round(avg((x.tra_loi ->> c.id::text)::numeric), 2)
              from public.dot_phieu_tra_loi x where x.phieu_id = p_phieu and x.thv_id = t.id
                and (x.tra_loi ->> c.id::text) in ('1', '2', '3', '4', '5')))
            from public.dot_phieu_cau c where c.phieu_id = p_phieu and c.loai = 'thang5'))
        order by t.ho_ten)
      from (select x.thv_id, count(*) as so from public.dot_phieu_tra_loi x where x.phieu_id = p_phieu and x.thv_id is not null group by x.thv_id) n
      join public.thanh_vien t on t.id = n.thv_id), '[]') end,
    'khong_thv', case when f.danh_gia_thv then (select count(*) from public.dot_phieu_tra_loi x where x.phieu_id = p_phieu and x.thv_id is null) end,
    'ds', case when f.an_danh then null else coalesce((
      select json_agg(json_build_object('ho_ten', t.ho_ten, 'ma', t.ma, 'luc', x.luc, 'tra_loi', x.tra_loi) order by x.luc)
      from public.dot_phieu_tra_loi x left join public.thanh_vien t on t.id = x.nguoi
      where x.phieu_id = p_phieu), '[]') end)
  from public.dot_phieu f
  where f.id = p_phieu and noi_bo.la_btc_dot(f.dot_id)
$$;

/* ============================================================ 8. Công nhận buổi trong tiêu chí và kết quả */

-- Bản 0015, đổi hai loại "có mặt" sang buổi được công nhận. Hai loại còn lại giữ nguyên.
create or replace function noi_bo.dat_tieu_chi(p_tc public.dot_tieu_chi, p_tv uuid, p_diem numeric) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_tc.loai
    when 'co_mat_buoi' then noi_bo.cong_nhan_buoi(p_tc.buoi_id, p_tv)
    when 'co_mat_phan' then (select count(*) from public.buoi b
      where b.dot_id = p_tc.dot_id and b.phan = p_tc.phan and noi_bo.cong_nhan_buoi(b.id, p_tv)) >= coalesce(p_tc.so_buoi, 1)
    when 'diem_tong' then p_diem is not null and p_diem >= coalesce(p_tc.nguong, 0)
    when 'gui_phieu' then exists (select 1 from public.dot_phieu_da_gui g
      where g.phieu_id = p_tc.phieu_id and g.thanh_vien_id = p_tv)
    else false end
$$;

-- Bản 0015, đếm số buổi được công nhận thay cho số buổi có điểm danh (mức "tham dự").
create or replace function noi_bo.xet_mot_hv(p_dot uuid, p_tv uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare tc public.dot_tieu_chi; v_diem numeric; thieu_cot text[] := '{}'; thieu_bo text[] := '{}';
  v_muc text; v_so_buoi int; v_nguong numeric;
begin
  v_diem := noi_bo.diem_tong_hv(p_dot, p_tv);
  for tc in select * from public.dot_tieu_chi where dot_id = p_dot order by thu_tu loop
    if not noi_bo.dat_tieu_chi(tc, p_tv, v_diem) then
      if tc.cot_loi then thieu_cot := thieu_cot || tc.ten; else thieu_bo := thieu_bo || tc.ten; end if;
    end if;
  end loop;
  select count(*) into v_so_buoi from public.buoi b where b.dot_id = p_dot and noi_bo.cong_nhan_buoi(b.id, p_tv);
  select nullif(btrim(coalesce(cai_dat ->> 'nguong_xuat_sac', '')), '')::numeric into v_nguong
  from public.dot where id = p_dot;

  if array_length(thieu_cot, 1) is not null then
    v_muc := case when v_so_buoi > 0 then 'tham_du' else 'chua_hoan_thanh' end;
  elsif array_length(thieu_bo, 1) is not null then
    v_muc := 'hoan_thanh_ghi_chu';
  elsif v_nguong is not null and v_diem is not null and v_diem >= v_nguong then
    v_muc := 'xuat_sac';
  else
    v_muc := 'hoan_thanh';
  end if;

  return json_build_object('muc', v_muc, 'diem_tong', v_diem, 'so_buoi_co_mat', v_so_buoi,
    'thieu_cot_loi', to_json(thieu_cot), 'thieu_bo_sung', to_json(thieu_bo),
    'ghi_chu', case when array_length(thieu_bo, 1) is not null and array_length(thieu_cot, 1) is null
      then 'Chưa có: ' || array_to_string(thieu_bo, ', ') end);
end $$;

/* ============================================================ 9. Trang chủ học viên và lịch của đợt */

-- Bản đang chạy cộng: tập huấn viên đã ghép (buổi thực hành) và cờ công nhận, chờ phiếu.
create or replace function public.hv_trang_chu() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'bay_gio', now(),
    'buoi_gan', coalesce((
      select json_agg(json_build_object(
        'id', b.id, 'dot_id', b.dot_id, 'dot_ma', d.ma, 'ten', b.ten,
        'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc, 'dia_diem', b.dia_diem,
        'phan', b.phan, 'ra_sau_phut', b.ra_sau_phut, 'dong', b.dong,
        'can_dang_ky', b.can_dang_ky,
        'toi_dang_ky', exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = noi_bo.toi()),
        'toi_vao', (select x.luc from public.diem_danh x where x.buoi_id = b.id and x.thanh_vien_id = noi_bo.toi()),
        'toi_ra', (select x.ra_luc from public.diem_danh x where x.buoi_id = b.id and x.thanh_vien_id = noi_bo.toi()),
        'thv', (select json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'nha', t.nha,
            'nhan_xet', g.nhan_xet, 'nhan_xet_luc', g.nhan_xet_luc)
          from public.ghep_tap_huan_vien g join public.thanh_vien t on t.id = g.thv_id
          where g.buoi_id = b.id and g.hoc_vien_id = noi_bo.toi()),
        'toi_cong_nhan', noi_bo.cong_nhan_buoi(b.id, noi_bo.toi()),
        'toi_cho_phieu', exists (select 1 from public.diem_danh x where x.buoi_id = b.id and x.thanh_vien_id = noi_bo.toi())
          and not noi_bo.cong_nhan_buoi(b.id, noi_bo.toi())
        ) order by b.bat_dau)
      from public.buoi b join public.dot d on d.id = b.dot_id
      where b.dot_id in (select noi_bo.dot_mo_cua_toi())
        and b.bat_dau between now() - interval '6 hours' and now() + interval '30 hours'), '[]'),
    'can_chon', coalesce((
      select json_agg(json_build_object(
        'id', b.id, 'dot_id', b.dot_id, 'dot_ma', d.ma, 'ten', b.ten, 'bat_dau', b.bat_dau,
        'phan', b.phan, 'nhom_chon', b.nhom_chon, 'han_dang_ky', b.han_dang_ky,
        'suc_chua', b.suc_chua,
        'con_lai', case when b.suc_chua is not null then
          b.suc_chua - (select count(*) from public.dang_ky_buoi k where k.buoi_id = b.id) end
        ) order by b.han_dang_ky nulls last, b.bat_dau)
      from public.buoi b join public.dot d on d.id = b.dot_id
      where b.dot_id in (select noi_bo.dot_mo_cua_toi())
        and b.can_dang_ky and not b.dong
        and (b.mo_dang_ky_tu is null or now() >= b.mo_dang_ky_tu)
        and (b.han_dang_ky is null or now() <= b.han_dang_ky)
        and not exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = noi_bo.toi())
        and not exists (select 1 from public.dang_ky_buoi k join public.buoi x on x.id = k.buoi_id
          where k.thanh_vien_id = noi_bo.toi() and b.nhom_chon is not null
            and x.dot_id = b.dot_id and x.nhom_chon = b.nhom_chon)), '[]'),
    'thong_bao_moi', (
      select count(*) from public.thong_bao n
      where n.dot_id in (select g.dot_id from public.dot_hoc_vien g where g.thanh_vien_id = noi_bo.toi() and g.trang_thai = 'ghi_danh')
        and not exists (select 1 from public.thong_bao_da_doc z where z.thong_bao_id = n.id and z.thanh_vien_id = noi_bo.toi()))
  )
  where noi_bo.toi() is not null
$$;

-- Bản 0036 cộng hai cờ cho vé điểm danh: buổi được công nhận, buổi đang chờ phiếu.
create or replace function public.ds_buoi_dot(p_dot uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object(
    'id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc,
    'dia_diem', b.dia_diem, 'noi_dung', b.noi_dung, 'phan', b.phan, 'nhom_chon', b.nhom_chon,
    'can_dang_ky', b.can_dang_ky, 'suc_chua', b.suc_chua,
    'mo_dang_ky_tu', b.mo_dang_ky_tu, 'han_dang_ky', b.han_dang_ky,
    'tre_sau_phut', b.tre_sau_phut, 'ra_sau_phut', b.ra_sau_phut,
    'tinh_chuyen_can', b.tinh_chuyen_can, 'dong', b.dong, 'moc', b.moc,
    'so_dang_ky', (select count(*) from public.dang_ky_buoi k where k.buoi_id = b.id),
    'so_diem_danh', (select count(*) from public.diem_danh d where d.buoi_id = b.id),
    'toi_dang_ky', exists (select 1 from public.dang_ky_buoi k where k.buoi_id = b.id and k.thanh_vien_id = noi_bo.toi()),
    'toi_vao', (select d.luc from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = noi_bo.toi()),
    'toi_ra', (select d.ra_luc from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = noi_bo.toi()),
    'toi_cong_nhan', noi_bo.cong_nhan_buoi(b.id, noi_bo.toi()),
    'toi_cho_phieu', exists (select 1 from public.diem_danh d where d.buoi_id = b.id and d.thanh_vien_id = noi_bo.toi())
      and not noi_bo.cong_nhan_buoi(b.id, noi_bo.toi()),
    'toi_thv', (select json_build_object('id', t.id, 'ma', t.ma, 'ho_ten', t.ho_ten, 'nha', t.nha,
        'nhan_xet', g.nhan_xet, 'nhan_xet_luc', g.nhan_xet_luc)
      from public.ghep_tap_huan_vien g join public.thanh_vien t on t.id = g.thv_id
      where g.buoi_id = b.id and g.hoc_vien_id = noi_bo.toi())
    ) order by b.bat_dau), '[]')
  from public.buoi b where b.dot_id = p_dot and noi_bo.thay_duoc_dot(p_dot)
$$;

/* ============================================================ 10. Quyền gọi hàm */

revoke all on function public.ds_chuong_trinh_thv() from public, anon;
revoke all on function public.dk_tap_huan_vien(uuid, boolean) from public, anon;
revoke all on function public.quet_tap_huan_vien(uuid, text) from public, anon;
revoke all on function public.ghep_tay_thv(uuid, uuid, uuid) from public, anon;
revoke all on function public.hv_cua_toi_thv(uuid) from public, anon;
revoke all on function public.mo_pretest(uuid, uuid) from public, anon;
revoke all on function public.luu_pretest(uuid, uuid, jsonb) from public, anon;
revoke all on function public.xoa_pretest(uuid) from public, anon;
revoke all on function public.ds_ghep_buoi(uuid) from public, anon;
revoke all on function public.ds_tap_huan_vien_dot(uuid) from public, anon;
revoke all on function public.ds_pretest_dot(uuid) from public, anon;
revoke all on function public.gui_phieu_kem_loi(uuid, jsonb, text, boolean) from public, anon;
revoke all on function public.luu_phieu_dot(uuid, jsonb) from public, anon;
revoke all on function public.ds_phieu_dot(uuid) from public, anon;
revoke all on function public.gui_phieu_dot(uuid, jsonb) from public, anon;
revoke all on function public.tong_hop_phieu_dot(uuid) from public, anon;
revoke all on function public.hv_trang_chu() from public, anon;
revoke all on function public.ds_buoi_dot(uuid) from public, anon;
revoke all on function public.luu_nhan_xet_hv(uuid, uuid, text) from public, anon;
revoke all on function public.luu_phan_tu_thv(uuid, jsonb) from public, anon;
revoke all on function public.ds_phan_tu_dot(uuid) from public, anon;

grant execute on function public.ds_chuong_trinh_thv() to authenticated;
grant execute on function public.dk_tap_huan_vien(uuid, boolean) to authenticated;
grant execute on function public.quet_tap_huan_vien(uuid, text) to authenticated;
grant execute on function public.ghep_tay_thv(uuid, uuid, uuid) to authenticated;
grant execute on function public.hv_cua_toi_thv(uuid) to authenticated;
grant execute on function public.mo_pretest(uuid, uuid) to authenticated;
grant execute on function public.luu_pretest(uuid, uuid, jsonb) to authenticated;
grant execute on function public.xoa_pretest(uuid) to authenticated;
grant execute on function public.ds_ghep_buoi(uuid) to authenticated;
grant execute on function public.ds_tap_huan_vien_dot(uuid) to authenticated;
grant execute on function public.ds_pretest_dot(uuid) to authenticated;
grant execute on function public.gui_phieu_kem_loi(uuid, jsonb, text, boolean) to authenticated;
grant execute on function public.luu_phieu_dot(uuid, jsonb) to authenticated;
grant execute on function public.ds_phieu_dot(uuid) to authenticated;
grant execute on function public.gui_phieu_dot(uuid, jsonb) to authenticated;
grant execute on function public.tong_hop_phieu_dot(uuid) to authenticated;
grant execute on function public.hv_trang_chu() to authenticated;
grant execute on function public.ds_buoi_dot(uuid) to authenticated;
grant execute on function public.luu_nhan_xet_hv(uuid, uuid, text) to authenticated;
grant execute on function public.luu_phan_tu_thv(uuid, jsonb) to authenticated;
grant execute on function public.ds_phan_tu_dot(uuid) to authenticated;

revoke all on all functions in schema noi_bo from public, anon;
grant execute on all functions in schema noi_bo to authenticated, service_role;

notify pgrst, 'reload schema';
