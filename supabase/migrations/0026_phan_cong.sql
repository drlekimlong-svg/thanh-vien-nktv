-- Phân công việc, lịch bận, lịch khối (anh Long yêu cầu 30/11/2026: Ban cố vấn, Ban chủ nhiệm cần biết ai bận lúc nào,
-- ai đang giữ việc gì, CLB đang chạy chương trình nào; xem tổng thể một tuần, lọc theo khối Y1–Y6 và chương trình).
-- Kế hoạch, bản giả lập: TAI_LIEU_APP_THANH_VIEN/THIET_KE_PHAN_CONG_2026-11-30/. Anh Long duyệt 30/11/2026 ("Áp và đẩy"), áp cùng ngày.
-- Chạy thử 30/11/2026 trên cơ sở dữ liệu thật trong một giao dịch đã hoàn tác (scratchpad thu_0026_ca.sql, 25 ca): thành viên
-- thường không giao việc, không tạo chương trình, không sửa khối người khác, không thêm lịch khối khác, không xóa lịch
-- người khác, không tự duyệt; người khác thấy bận dạng loai='ban', không id, không ghi chú, mã băm 12 ký tự; điều phối thấy
-- loại nhưng không thấy tiêu đề, ghi chú; dòng cập nhật chỉ người trong cuộc đọc; anon bị từ chối; dat_khoi chạy 7 lần
-- liên tiếp dưới vai authenticated không lỗi. Sau đó kiểm lại: không còn cột, bảng, hàm nào.
--
-- Thiết kế (agent đề xuất, các mặc định ghi ở DAC_TA_0.1.md mục 1):
--   * Không sửa bảng hay hàm nào đang chạy, trừ thêm hai cột vào thanh_vien (nam_y1, khoi_rieng). toi_la_ai giữ nguyên:
--     giao diện lấy khối và quyền điều phối từ phan_cong_cua_toi().
--   * Khối tự lên lớp: lưu năm học vào Y1, khối = năm học hiện tại − nam_y1 + 1 (năm học đổi ngày 01/09); quá Y6 thành BS.
--   * Người điều phối = quản trị, Ban cố vấn, và các id trong cai_dat.dieu_phoi (mảng JSON, quản trị sửa được như
--     mọi khóa cai_dat). Điều phối giao việc, quản lý chương trình, sửa khối của người khác, xem bận của từng người.
--   * Lịch bận một bảng, ba phạm vi: cá nhân (chỉ chính mình thêm, sửa), khối (ai thuộc khối đó cũng thêm được lịch thi,
--     lâm sàng của khối; người nhập hoặc điều phối sửa, xóa), chương trình (mốc của chương trình, điều phối).
--     Ngày chia ba ca: 0 sáng, 1 chiều, 2 tối. Lặp hằng tuần bằng lap_den + lap_thu (thứ ISO 1–7).
--   * Riêng tư: người khác chỉ thấy "bận" (loai = 'ban'), không thấy loại, tiêu đề, ghi chú; điều phối thấy loại và người,
--     không thấy tiêu đề, ghi chú. Với thành viên thường, id người trong lịch bận được thay bằng mã băm có muối ngẫu nhiên
--     mỗi lần gọi: đủ để đếm "còn rảnh bao nhiêu người" mà không ghép được bận với tên.
--   * Việc của CLB công khai trong CLB (tên việc, chương trình, người làm, hạn, trạng thái); dòng cập nhật chỉ người trong
--     cuộc (người làm, người duyệt, điều phối) đọc. Trạng thái: chua → dang → duyet → xong; huy do điều phối.
--   * Mọi bảng bật RLS không policy; trình duyệt chỉ đi qua các hàm security definer bên dưới.

/* ---------- Khối học ---------- */
alter table public.thanh_vien add column nam_y1 int check (nam_y1 between 2000 and 2100);
alter table public.thanh_vien add column khoi_rieng text check (khoi_rieng in ('BS', 'SĐH'));
comment on column public.thanh_vien.nam_y1 is 'Năm học bắt đầu Y1 (2024 = năm học 2024–2025). Khối hiện tại tính bằng noi_bo.khoi().';
comment on column public.thanh_vien.khoi_rieng is 'BS (bác sĩ) hoặc SĐH (sau đại học); có giá trị thì bỏ qua nam_y1.';

create function noi_bo.nam_hoc() returns int language sql stable set search_path = '' as
$$ select extract(year from noi_bo.hom_nay())::int - case when extract(month from noi_bo.hom_nay()) < 9 then 1 else 0 end $$;

create function noi_bo.khoi(p_nam_y1 int, p_rieng text) returns text language sql stable set search_path = '' as $$
  select case when p_rieng is not null then p_rieng
              when p_nam_y1 is null then null
              when noi_bo.nam_hoc() - p_nam_y1 + 1 > 6 then 'BS'
              else 'Y' || greatest(1, noi_bo.nam_hoc() - p_nam_y1 + 1) end
$$;

create function noi_bo.la_tv_clb() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.thanh_vien where user_id = auth.uid() and loai = 'thanh_vien' and hoat_dong) $$;

create function noi_bo.dieu_phoi() returns boolean language sql stable security definer set search_path = '' as $$
  select noi_bo.la_tv_clb() and (noi_bo.la_quan_tri() or exists (select 1 from public.cai_dat c
    where c.khoa = 'dieu_phoi' and jsonb_typeof(c.gia_tri) = 'array' and c.gia_tri ? (noi_bo.toi())::text))
$$;

/* ---------- Bảng ---------- */
create table public.chuong_trinh (
  id uuid primary key default gen_random_uuid(),
  ten text not null check (length(btrim(ten)) between 1 and 80),
  mau text not null default 'xanh' check (mau in ('xanh', 'lam', 'tim', 'cam', 'hong', 'xam')),
  tu_ngay date not null,
  den_ngay date not null,
  an boolean not null default false,
  tao_boi uuid references public.thanh_vien(id) on delete set null,
  tao_luc timestamptz not null default now(),
  check (den_ngay >= tu_ngay and den_ngay - tu_ngay <= 400)
);
comment on table public.chuong_trinh is 'Chương trình của CLB (XQ bụng, combo sinh hoạt, Tất niên…) để gắn việc và mốc, lọc ở tổng quan tuần.';

create table public.lich_ban (
  id uuid primary key default gen_random_uuid(),
  pham_vi text not null check (pham_vi in ('ca_nhan', 'khoi', 'chuong_trinh')),
  thanh_vien_id uuid references public.thanh_vien(id) on delete cascade,
  khoi text check (khoi in ('Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'BS', 'SĐH')),
  chuong_trinh_id uuid references public.chuong_trinh(id) on delete cascade,
  loai text not null check (loai in ('thi', 'lam_sang', 'truc', 'rieng', 'moc')),
  tieu_de text check (length(tieu_de) <= 80),
  ghi_chu text check (length(ghi_chu) <= 300),
  ngay date not null,
  ca smallint[] not null check (cardinality(ca) between 1 and 3 and ca <@ '{0,1,2}'::smallint[]),
  lap_den date,
  lap_thu smallint[],
  tao_boi uuid references public.thanh_vien(id) on delete set null,
  tao_luc timestamptz not null default now(),
  check ((pham_vi = 'ca_nhan') = (thanh_vien_id is not null)),
  check ((pham_vi = 'khoi') = (khoi is not null)),
  check ((pham_vi = 'chuong_trinh') = (chuong_trinh_id is not null)),
  check ((pham_vi = 'chuong_trinh') = (loai = 'moc')),
  check (pham_vi <> 'khoi' or loai in ('thi', 'lam_sang')),
  check ((lap_den is null) = (lap_thu is null)),
  check (lap_den is null or (lap_den >= ngay and lap_den - ngay <= 200
    and cardinality(lap_thu) between 1 and 7 and lap_thu <@ '{1,2,3,4,5,6,7}'::smallint[]))
);
create index on public.lich_ban (ngay);
create index on public.lich_ban (thanh_vien_id);
comment on table public.lich_ban is 'Lịch bận: cá nhân, theo khối (thi, lâm sàng), mốc chương trình. ca: 0 sáng, 1 chiều, 2 tối. lap_thu: thứ ISO 1–7.';

-- Thành viên tắt một lịch khối cho riêng mình (học lại, khác ngành).
create table public.lich_ban_bo_qua (
  lich_ban_id uuid not null references public.lich_ban(id) on delete cascade,
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  primary key (lich_ban_id, thanh_vien_id)
);

create table public.viec (
  id uuid primary key default gen_random_uuid(),
  tieu_de text not null check (length(btrim(tieu_de)) between 1 and 120),
  mo_ta text check (length(mo_ta) <= 2000),
  chuong_trinh_id uuid references public.chuong_trinh(id) on delete set null,
  ban text check (length(ban) <= 60),
  han date not null,
  trang_thai text not null default 'chua' check (trang_thai in ('chua', 'dang', 'duyet', 'xong', 'huy')),
  tien_do smallint not null default 0 check (tien_do between 0 and 100),
  nguoi_duyet uuid references public.thanh_vien(id) on delete set null,
  tao_boi uuid references public.thanh_vien(id) on delete set null,
  tao_luc timestamptz not null default now(),
  xong_luc timestamptz
);
create index on public.viec (han);
comment on column public.viec.nguoi_duyet is 'NULL: người giao việc (tao_boi) duyệt.';

create table public.viec_nguoi (
  viec_id uuid not null references public.viec(id) on delete cascade,
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  chinh boolean not null default true,
  nhan_luc timestamptz,
  bao_ban text check (length(bao_ban) <= 300),
  primary key (viec_id, thanh_vien_id)
);
create index on public.viec_nguoi (thanh_vien_id);

create table public.viec_cap_nhat (
  id uuid primary key default gen_random_uuid(),
  viec_id uuid not null references public.viec(id) on delete cascade,
  nguoi uuid references public.thanh_vien(id) on delete set null,
  loai text not null check (loai in ('tao', 'sua', 'nhan', 'bao_ban', 'cap_nhat', 'gui_duyet', 'duyet', 'tra_lai', 'huy', 'mo_lai')),
  noi_dung text check (length(noi_dung) <= 1000),
  tien_do smallint check (tien_do between 0 and 100),
  luc timestamptz not null default now()
);
create index on public.viec_cap_nhat (viec_id);

alter table public.chuong_trinh enable row level security;
alter table public.lich_ban enable row level security;
alter table public.lich_ban_bo_qua enable row level security;
alter table public.viec enable row level security;
alter table public.viec_nguoi enable row level security;
alter table public.viec_cap_nhat enable row level security;
-- Không bảng nào mở cho trình duyệt. Linter báo INFO là đúng ý.
revoke all on public.chuong_trinh, public.lich_ban, public.lich_ban_bo_qua, public.viec, public.viec_nguoi, public.viec_cap_nhat
  from anon, authenticated;

/* ---------- Đọc ---------- */
-- Việc dạng JSON dùng chung cho tổng quan và màn Hôm nay. p_ro: người gọi thấy lý do báo bận của mọi người.
create function noi_bo.viec_json(p_v public.viec, p_ro boolean) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', p_v.id, 'tieu_de', p_v.tieu_de, 'chuong_trinh_id', p_v.chuong_trinh_id,
    'chuong_trinh_ten', (select c.ten from public.chuong_trinh c where c.id = p_v.chuong_trinh_id), 'ban', p_v.ban,
    'han', p_v.han, 'trang_thai', p_v.trang_thai, 'tien_do', p_v.tien_do,
    'tao_boi', p_v.tao_boi, 'tao_boi_ten', (select t.ho_ten from public.thanh_vien t where t.id = p_v.tao_boi),
    'nguoi_duyet', coalesce(p_v.nguoi_duyet, p_v.tao_boi),
    'nguoi_duyet_ten', (select t.ho_ten from public.thanh_vien t where t.id = coalesce(p_v.nguoi_duyet, p_v.tao_boi)),
    'nguoi', coalesce((select json_agg(json_build_object('id', t.id, 'ho_ten', t.ho_ten, 'khoi', noi_bo.khoi(t.nam_y1, t.khoi_rieng),
        'chinh', n.chinh, 'nhan_luc', n.nhan_luc, 'co_bao_ban', n.bao_ban is not null,
        'bao_ban', case when p_ro or t.id = noi_bo.toi() then n.bao_ban end) order by n.chinh desc, t.ma)
      from public.viec_nguoi n join public.thanh_vien t on t.id = n.thanh_vien_id where n.viec_id = p_v.id), '[]'))
$$;

-- Khối, quyền điều phối, việc mình đang làm và việc chờ mình duyệt. Màn Hôm nay và Lịch bận của tôi dùng hàm này.
create function public.phan_cong_cua_toi() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('khoi', noi_bo.khoi(t.nam_y1, t.khoi_rieng), 'nam_y1', t.nam_y1, 'khoi_rieng', t.khoi_rieng,
    'dieu_phoi', noi_bo.dieu_phoi(),
    'viec', coalesce((select json_agg(json_build_object('vai', x.vai, 'viec', noi_bo.viec_json(v, noi_bo.dieu_phoi())) order by v.han, v.tao_luc)
      from public.viec v
      cross join lateral (select case when exists (select 1 from public.viec_nguoi n where n.viec_id = v.id and n.thanh_vien_id = t.id)
                                        and v.trang_thai in ('chua', 'dang', 'duyet') then 'lam'
                                      when coalesce(v.nguoi_duyet, v.tao_boi) = t.id and v.trang_thai = 'duyet' then 'duyet' end as vai) x
      where x.vai is not null), '[]'))
  from public.thanh_vien t
  where t.user_id = auth.uid() and t.loai = 'thanh_vien' and t.hoat_dong
$$;

/* Tổng quan một khoảng ngày (tối đa 63 ngày): người, lịch bận đã trải theo từng ngày, buổi sinh hoạt CLB, chương trình,
   việc. Điều phối thấy từng người; thành viên thường thấy người dưới dạng mã băm kèm khối, và chỉ "bận" của người khác. */
create function public.tong_quan(p_tu date, p_den date) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_dp boolean := noi_bo.dieu_phoi();
  v_toi uuid := noi_bo.toi();
  v_muoi text := encode(extensions.gen_random_bytes(8), 'hex');
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  if p_tu is null or p_den is null or p_den < p_tu or p_den - p_tu > 62 then raise exception 'Khoảng ngày không hợp lệ (tối đa 63 ngày)'; end if;
  return json_build_object(
    'dieu_phoi', v_dp, 'toi', v_toi, 'tu', p_tu, 'den', p_den,
    'nguoi', coalesce((select json_agg(json_build_object(
        'id', case when v_dp or t.id = v_toi then t.id::text else left(md5(t.id::text || v_muoi), 12) end,
        'khoi', noi_bo.khoi(t.nam_y1, t.khoi_rieng), 'la_toi', t.id = v_toi,
        'ho_ten', case when v_dp then t.ho_ten end, 'ma', case when v_dp then t.ma end,
        'nha', case when v_dp then t.nha end, 'cap', case when v_dp then t.cap end,
        'so_viec', case when v_dp then (select count(*) from public.viec_nguoi n join public.viec v on v.id = n.viec_id
                                         where n.thanh_vien_id = t.id and v.trang_thai in ('chua', 'dang')) end)
        order by t.ma)
      from public.thanh_vien t where t.loai = 'thanh_vien' and t.hoat_dong), '[]'),
    'lich', coalesce((select json_agg(json_build_object(
        'id', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.id end,
        'pham_vi', l.pham_vi, 'khoi', l.khoi, 'chuong_trinh_id', l.chuong_trinh_id,
        'nguoi', case when l.pham_vi <> 'ca_nhan' then null
                      when v_dp or l.thanh_vien_id = v_toi then l.thanh_vien_id::text
                      else left(md5(l.thanh_vien_id::text || v_muoi), 12) end,
        'loai', case when l.pham_vi = 'ca_nhan' and not v_dp and l.thanh_vien_id <> v_toi then 'ban' else l.loai end,
        'tieu_de', case when l.pham_vi <> 'ca_nhan' or l.thanh_vien_id = v_toi then l.tieu_de end,
        'ghi_chu', case when l.pham_vi <> 'ca_nhan' or l.thanh_vien_id = v_toi then l.ghi_chu end,
        'nguoi_nhap', case when l.pham_vi = 'khoi' then (select t.ho_ten from public.thanh_vien t where t.id = l.tao_boi) end,
        'ngay', d.ngay, 'ca', l.ca, 'lap', l.lap_den is not null,
        -- Ngày gốc và quy tắc lặp, để sửa lịch lặp không bị cắt theo khoảng đang xem; chỉ kèm khi dòng có id.
        'ngay_bd', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.ngay end,
        'lap_den', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.lap_den end,
        'lap_thu', case when l.pham_vi <> 'ca_nhan' or v_dp or l.thanh_vien_id = v_toi then l.lap_thu end,
        'sua_duoc', (l.pham_vi = 'ca_nhan' and l.thanh_vien_id = v_toi) or (l.pham_vi = 'khoi' and (v_dp or l.tao_boi = v_toi))
                    or (l.pham_vi = 'chuong_trinh' and v_dp))
        order by d.ngay, l.pham_vi)
      from public.lich_ban l
      cross join lateral (select g::date as ngay from generate_series(greatest(l.ngay, p_tu)::timestamp, least(coalesce(l.lap_den, l.ngay), p_den)::timestamp, interval '1 day') g) d
      where l.ngay <= p_den and coalesce(l.lap_den, l.ngay) >= p_tu
        and (l.lap_den is null or extract(isodow from d.ngay)::smallint = any (l.lap_thu))
        and (l.pham_vi <> 'ca_nhan' or exists (select 1 from public.thanh_vien t where t.id = l.thanh_vien_id and t.hoat_dong))), '[]'),
    'bo_qua', coalesce((select json_agg(json_build_object('lich_ban_id', b.lich_ban_id,
        'nguoi', case when v_dp or b.thanh_vien_id = v_toi then b.thanh_vien_id::text else left(md5(b.thanh_vien_id::text || v_muoi), 12) end))
      from public.lich_ban_bo_qua b), '[]'),
    'buoi', coalesce((select json_agg(json_build_object('id', b.id, 'ten', b.ten, 'bat_dau', b.bat_dau, 'ket_thuc', b.ket_thuc, 'dia_diem', b.dia_diem)
        order by b.bat_dau)
      from public.buoi b where b.dot_id is null and (b.bat_dau at time zone 'Asia/Ho_Chi_Minh')::date between p_tu and p_den), '[]'),
    'chuong_trinh', coalesce((select json_agg(json_build_object('id', c.id, 'ten', c.ten, 'mau', c.mau, 'tu_ngay', c.tu_ngay,
        'den_ngay', c.den_ngay, 'an', c.an) order by c.tu_ngay)
      from public.chuong_trinh c where (not c.an or v_dp) and c.tu_ngay <= greatest(p_den, noi_bo.hom_nay() + 60)
        and c.den_ngay >= least(p_tu, noi_bo.hom_nay())), '[]'),
    'viec', coalesce((select json_agg(noi_bo.viec_json(v, v_dp) order by v.han, v.tao_luc)
      from public.viec v where v.trang_thai in ('chua', 'dang', 'duyet') or (v.trang_thai = 'xong' and v.han between p_tu and p_den)), '[]'));
end $$;

-- Một việc kèm dòng cập nhật. Dòng cập nhật chỉ người trong cuộc đọc được.
create function public.xem_viec(p_id uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v public.viec; v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi(); v_lam boolean; v_duyet boolean;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into v from public.viec where id = p_id;
  if v.id is null then raise exception 'Không tìm thấy việc'; end if;
  v_lam := exists (select 1 from public.viec_nguoi n where n.viec_id = p_id and n.thanh_vien_id = v_toi);
  v_duyet := coalesce(v.nguoi_duyet, v.tao_boi) = v_toi or v_dp;
  return (noi_bo.viec_json(v, v_dp)::jsonb || jsonb_build_object('mo_ta', v.mo_ta, 'tao_luc', v.tao_luc, 'xong_luc', v.xong_luc,
    'nguoi_duyet_rieng', v.nguoi_duyet,
    'la_nguoi_lam', v_lam, 'la_nguoi_duyet', v_duyet, 'dieu_phoi', v_dp,
    'cap_nhat', case when v_lam or v_duyet then coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'loai', c.loai,
        'noi_dung', c.noi_dung, 'tien_do', c.tien_do, 'luc', c.luc, 'nguoi', c.nguoi,
        'nguoi_ten', (select t.ho_ten from public.thanh_vien t where t.id = c.nguoi)) order by c.luc desc)
      from public.viec_cap_nhat c where c.viec_id = p_id), '[]') end))::json;
end $$;

/* ---------- Ghi ---------- */
-- Đặt khối. p_tv null = chính mình; người khác thì phải là điều phối. p_khoi null là xóa.
create function public.dat_khoi(p_tv uuid, p_khoi text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); v_tv uuid := coalesce(p_tv, noi_bo.toi());
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  if v_tv <> v_toi and not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối sửa khối của người khác'; end if;
  if p_khoi is not null and p_khoi !~ '^(Y[1-6]|BS|SĐH)$' then raise exception 'Khối không hợp lệ'; end if;
  update public.thanh_vien set
    khoi_rieng = case when p_khoi in ('BS', 'SĐH') then p_khoi end,
    nam_y1 = case when p_khoi ~ '^Y[1-6]$' then noi_bo.nam_hoc() - substr(p_khoi, 2)::int + 1 end
  where id = v_tv and loai = 'thanh_vien';
  if not found then raise exception 'Không tìm thấy thành viên'; end if;
end $$;

create function public.luu_chuong_trinh(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối quản lý chương trình'; end if;
  if p_id is null and (nullif(btrim(p ->> 'ten'), '') is null or (p ->> 'tu_ngay') is null or (p ->> 'den_ngay') is null)
  then raise exception 'Nhập tên chương trình, từ ngày và đến ngày'; end if;
  if (p ->> 'den_ngay')::date < (p ->> 'tu_ngay')::date then raise exception 'Đến ngày phải sau từ ngày'; end if;
  if p_id is null then
    insert into public.chuong_trinh (ten, mau, tu_ngay, den_ngay, an, tao_boi)
    values (btrim(p ->> 'ten'), coalesce(p ->> 'mau', 'xanh'), (p ->> 'tu_ngay')::date, (p ->> 'den_ngay')::date,
      coalesce((p ->> 'an')::boolean, false), noi_bo.toi())
    returning id into v_id;
  else
    update public.chuong_trinh set ten = btrim(coalesce(p ->> 'ten', ten)), mau = coalesce(p ->> 'mau', mau),
      tu_ngay = coalesce((p ->> 'tu_ngay')::date, tu_ngay), den_ngay = coalesce((p ->> 'den_ngay')::date, den_ngay),
      an = coalesce((p ->> 'an')::boolean, an)
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Không tìm thấy chương trình'; end if;
  end if;
  return v_id;
end $$;

/* Thêm hoặc sửa lịch bận. Thêm: p.ngay_ds là mảng ngày (chọn nhiều ngày một lần, mỗi ngày một dòng); lặp hằng tuần thì
   chỉ một ngày bắt đầu kèm lap_den, lap_thu. Sửa (p_id có giá trị): một dòng, ngày lấy phần tử đầu của ngay_ds.
   Trả về số dòng đã ghi. */
create function public.luu_lich_ban(p_id uuid, p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi(); v_cu public.lich_ban;
  v_pv text := coalesce(p ->> 'pham_vi', 'ca_nhan'); v_loai text := p ->> 'loai';
  v_khoi text := p ->> 'khoi'; v_ct uuid := (p ->> 'chuong_trinh_id')::uuid;
  v_tieu text := nullif(btrim(p ->> 'tieu_de'), ''); v_ghi text := nullif(btrim(p ->> 'ghi_chu'), '');
  v_ca smallint[]; v_ngay date[]; v_lap_den date := (p ->> 'lap_den')::date; v_lap_thu smallint[]; v_d date; v_so int := 0;
  v_khoi_toi text;
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select array_agg(distinct x::smallint order by x::smallint) into v_ca from jsonb_array_elements_text(coalesce(p -> 'ca', '[]')) x;
  select array_agg(distinct x::date order by x::date) into v_ngay from jsonb_array_elements_text(coalesce(p -> 'ngay_ds', '[]')) x;
  select array_agg(distinct x::smallint order by x::smallint) into v_lap_thu from jsonb_array_elements_text(coalesce(p -> 'lap_thu', '[]')) x;
  if v_ca is null then raise exception 'Chọn ít nhất một ca'; end if;
  if v_ngay is null then raise exception 'Chọn ít nhất một ngày'; end if;
  if cardinality(v_ngay) > 31 then raise exception 'Chọn tối đa 31 ngày một lần'; end if;
  -- Thêm mới không lùi quá 60 ngày; sửa thì giữ được ngày bắt đầu cũ của lịch lặp dài (ví dụ lâm sàng cả học kỳ).
  if (p_id is null and v_ngay[1] < noi_bo.hom_nay() - 60) or v_ngay[cardinality(v_ngay)] > noi_bo.hom_nay() + 400 then raise exception 'Ngày nằm ngoài khoảng cho phép'; end if;
  if v_lap_den is not null and (cardinality(v_ngay) > 1 or v_lap_thu is null) then raise exception 'Lặp hằng tuần: chọn một ngày bắt đầu và các thứ lặp'; end if;
  if v_lap_den is null then v_lap_thu := null; end if;

  if p_id is not null then
    select * into v_cu from public.lich_ban where id = p_id;
    if v_cu.id is null then raise exception 'Không tìm thấy lịch'; end if;
    v_pv := v_cu.pham_vi; v_khoi := v_cu.khoi; v_ct := v_cu.chuong_trinh_id;
    if not ((v_pv = 'ca_nhan' and v_cu.thanh_vien_id = v_toi) or (v_pv = 'khoi' and (v_dp or v_cu.tao_boi = v_toi)) or (v_pv = 'chuong_trinh' and v_dp))
    then raise exception 'Bạn không sửa được lịch này'; end if;
    if v_pv = 'chuong_trinh' then v_loai := 'moc'; end if;
    update public.lich_ban set loai = coalesce(v_loai, loai), tieu_de = v_tieu, ghi_chu = v_ghi, ngay = v_ngay[1], ca = v_ca,
      lap_den = v_lap_den, lap_thu = v_lap_thu where id = p_id;
    return 1;
  end if;

  if v_pv = 'ca_nhan' then
    if v_loai not in ('thi', 'lam_sang', 'truc', 'rieng') then raise exception 'Loại bận không hợp lệ'; end if;
    v_khoi := null; v_ct := null;
  elsif v_pv = 'khoi' then
    select noi_bo.khoi(t.nam_y1, t.khoi_rieng) into v_khoi_toi from public.thanh_vien t where t.id = v_toi;
    if v_khoi is null or (v_khoi is distinct from v_khoi_toi and not v_dp) then raise exception 'Bạn chỉ thêm được lịch của khối mình'; end if;
    if v_loai not in ('thi', 'lam_sang') then raise exception 'Lịch khối chỉ gồm thi và lâm sàng'; end if;
    if v_tieu is null then raise exception 'Nhập tên môn thi hoặc đợt lâm sàng'; end if;
    v_ct := null;
  elsif v_pv = 'chuong_trinh' then
    if not v_dp then raise exception 'Chỉ người điều phối thêm mốc chương trình'; end if;
    if v_ct is null or not exists (select 1 from public.chuong_trinh c where c.id = v_ct) then raise exception 'Không tìm thấy chương trình'; end if;
    if v_tieu is null then raise exception 'Nhập tên mốc'; end if;
    v_loai := 'moc'; v_khoi := null;
  else
    raise exception 'Phạm vi không hợp lệ';
  end if;

  foreach v_d in array v_ngay loop
    insert into public.lich_ban (pham_vi, thanh_vien_id, khoi, chuong_trinh_id, loai, tieu_de, ghi_chu, ngay, ca, lap_den, lap_thu, tao_boi)
    values (v_pv, case when v_pv = 'ca_nhan' then v_toi end, v_khoi, v_ct, v_loai, v_tieu, v_ghi, v_d, v_ca, v_lap_den, v_lap_thu, v_toi);
    v_so := v_so + 1;
  end loop;
  return v_so;
end $$;

create function public.xoa_lich_ban(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_cu public.lich_ban; v_toi uuid := noi_bo.toi();
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into v_cu from public.lich_ban where id = p_id;
  if v_cu.id is null then raise exception 'Không tìm thấy lịch'; end if;
  if not ((v_cu.pham_vi = 'ca_nhan' and v_cu.thanh_vien_id = v_toi) or (v_cu.pham_vi = 'khoi' and (noi_bo.dieu_phoi() or v_cu.tao_boi = v_toi))
          or (v_cu.pham_vi = 'chuong_trinh' and noi_bo.dieu_phoi()))
  then raise exception 'Bạn không xóa được lịch này'; end if;
  delete from public.lich_ban where id = p_id;
end $$;

-- Tắt (p_bat = true) hoặc bật lại một lịch khối cho riêng mình.
create function public.bo_qua_lich_khoi(p_id uuid, p_bat boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  if not exists (select 1 from public.lich_ban l where l.id = p_id and l.pham_vi = 'khoi') then raise exception 'Không tìm thấy lịch khối'; end if;
  if p_bat then
    insert into public.lich_ban_bo_qua (lich_ban_id, thanh_vien_id) values (p_id, noi_bo.toi()) on conflict do nothing;
  else
    delete from public.lich_ban_bo_qua where lich_ban_id = p_id and thanh_vien_id = noi_bo.toi();
  end if;
end $$;

/* Giao hoặc sửa việc (điều phối). p.nguoi: [{id, chinh}]; người giữ lại giữ nguyên lúc nhận việc.
   p.nguoi_duyet null: người giao duyệt. */
create function public.luu_viec(p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_toi uuid := noi_bo.toi(); v_id uuid; v_ds jsonb := coalesce(p -> 'nguoi', '[]'); v_ten text := btrim(p ->> 'tieu_de');
begin
  if not noi_bo.dieu_phoi() then raise exception 'Chỉ người điều phối giao việc'; end if;
  if v_ten is null or v_ten = '' then raise exception 'Nhập tên việc'; end if;
  if (p ->> 'han') is null then raise exception 'Chọn hạn'; end if;
  if jsonb_typeof(v_ds) <> 'array' or jsonb_array_length(v_ds) > 12 then raise exception 'Danh sách người nhận không hợp lệ'; end if;
  if exists (select 1 from jsonb_array_elements(v_ds) x where not exists (select 1 from public.thanh_vien t
      where t.id = (x ->> 'id')::uuid and t.loai = 'thanh_vien' and t.hoat_dong))
  then raise exception 'Người nhận phải là thành viên CLB đang sinh hoạt'; end if;
  if (p ->> 'nguoi_duyet') is not null and not exists (select 1 from public.thanh_vien t
      where t.id = (p ->> 'nguoi_duyet')::uuid and t.loai = 'thanh_vien' and t.hoat_dong)
  then raise exception 'Người duyệt phải là thành viên CLB đang sinh hoạt'; end if;

  if p_id is null then
    insert into public.viec (tieu_de, mo_ta, chuong_trinh_id, ban, han, nguoi_duyet, tao_boi)
    values (v_ten, nullif(btrim(p ->> 'mo_ta'), ''), (p ->> 'chuong_trinh_id')::uuid, nullif(btrim(p ->> 'ban'), ''),
      (p ->> 'han')::date, (p ->> 'nguoi_duyet')::uuid, v_toi)
    returning id into v_id;
    insert into public.viec_cap_nhat (viec_id, nguoi, loai) values (v_id, v_toi, 'tao');
  else
    update public.viec set tieu_de = v_ten, mo_ta = nullif(btrim(p ->> 'mo_ta'), ''), chuong_trinh_id = (p ->> 'chuong_trinh_id')::uuid,
      ban = nullif(btrim(p ->> 'ban'), ''), han = (p ->> 'han')::date, nguoi_duyet = (p ->> 'nguoi_duyet')::uuid
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Không tìm thấy việc'; end if;
    insert into public.viec_cap_nhat (viec_id, nguoi, loai) values (v_id, v_toi, 'sua');
  end if;

  delete from public.viec_nguoi n where n.viec_id = v_id
    and not exists (select 1 from jsonb_array_elements(v_ds) x where (x ->> 'id')::uuid = n.thanh_vien_id);
  insert into public.viec_nguoi (viec_id, thanh_vien_id, chinh)
  select v_id, (x ->> 'id')::uuid, coalesce((x ->> 'chinh')::boolean, true) from jsonb_array_elements(v_ds) x
  on conflict (viec_id, thanh_vien_id) do update set chinh = excluded.chinh;
  return v_id;
end $$;

/* Thao tác trên một việc, mỗi thao tác ghi một dòng cập nhật.
   nhan, bao_ban (cần lý do), cap_nhat (nội dung hoặc tiến độ), gui_duyet: người làm.
   duyet, tra_lai (cần lý do): người duyệt hoặc điều phối, khi việc đang chờ duyệt. huy, mo_lai: điều phối. */
create function public.thao_tac_viec(p_id uuid, p_viec text, p_noi_dung text, p_tien_do int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.viec; v_toi uuid := noi_bo.toi(); v_dp boolean := noi_bo.dieu_phoi();
  v_lam boolean; v_duyet boolean; v_nd text := nullif(left(btrim(p_noi_dung), 1000), '');
begin
  if not noi_bo.la_tv_clb() then raise exception 'Chỉ dành cho thành viên CLB đang sinh hoạt'; end if;
  select * into v from public.viec where id = p_id for update;
  if v.id is null then raise exception 'Không tìm thấy việc'; end if;
  v_lam := exists (select 1 from public.viec_nguoi n where n.viec_id = p_id and n.thanh_vien_id = v_toi);
  v_duyet := coalesce(v.nguoi_duyet, v.tao_boi) = v_toi or v_dp;
  if p_tien_do is not null and (p_tien_do < 0 or p_tien_do > 100) then raise exception 'Tiến độ từ 0 đến 100'; end if;

  if p_viec = 'nhan' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec_nguoi set nhan_luc = now(), bao_ban = null where viec_id = p_id and thanh_vien_id = v_toi;
    update public.viec set trang_thai = 'dang' where id = p_id and trang_thai = 'chua';
  elsif p_viec = 'bao_ban' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v_nd is null then raise exception 'Ghi ngắn lý do bận để người giao sắp xếp lại'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec_nguoi set bao_ban = left(v_nd, 300), nhan_luc = null where viec_id = p_id and thanh_vien_id = v_toi;
  elsif p_viec = 'cap_nhat' then
    if not (v_lam or v_duyet) then raise exception 'Bạn không ở trong việc này'; end if;
    if v_nd is null and p_tien_do is null then raise exception 'Nhập nội dung cập nhật'; end if;
    if v.trang_thai in ('xong', 'huy') then raise exception 'Việc đã đóng'; end if;
    if v_lam then
      update public.viec set tien_do = coalesce(p_tien_do, tien_do), trang_thai = case when trang_thai = 'chua' then 'dang' else trang_thai end where id = p_id;
      update public.viec_nguoi set nhan_luc = coalesce(nhan_luc, now()), bao_ban = null where viec_id = p_id and thanh_vien_id = v_toi;
    end if;
  elsif p_viec = 'gui_duyet' then
    if not v_lam then raise exception 'Việc này không giao cho bạn'; end if;
    if v.trang_thai not in ('chua', 'dang') then raise exception 'Việc đã chờ duyệt hoặc đã đóng'; end if;
    update public.viec set trang_thai = 'duyet', tien_do = 100 where id = p_id;
  elsif p_viec = 'duyet' then
    if not v_duyet then raise exception 'Bạn không phải người duyệt việc này'; end if;
    if v.trang_thai <> 'duyet' then raise exception 'Việc chưa gửi duyệt'; end if;
    update public.viec set trang_thai = 'xong', xong_luc = now() where id = p_id;
  elsif p_viec = 'tra_lai' then
    if not v_duyet then raise exception 'Bạn không phải người duyệt việc này'; end if;
    if v.trang_thai <> 'duyet' then raise exception 'Việc chưa gửi duyệt'; end if;
    if v_nd is null then raise exception 'Ghi điều cần sửa'; end if;
    update public.viec set trang_thai = 'dang' where id = p_id;
  elsif p_viec = 'huy' then
    if not v_dp then raise exception 'Chỉ người điều phối hủy việc'; end if;
    if v.trang_thai = 'huy' then raise exception 'Việc đã hủy'; end if;
    update public.viec set trang_thai = 'huy' where id = p_id;
  elsif p_viec = 'mo_lai' then
    if not v_dp then raise exception 'Chỉ người điều phối mở lại việc'; end if;
    if v.trang_thai not in ('xong', 'huy') then raise exception 'Việc đang mở'; end if;
    update public.viec set trang_thai = 'dang', xong_luc = null where id = p_id;
  else
    raise exception 'Thao tác không hợp lệ';
  end if;
  insert into public.viec_cap_nhat (viec_id, nguoi, loai, noi_dung, tien_do) values (p_id, v_toi, p_viec, v_nd, p_tien_do);
end $$;

/* ---------- Quyền gọi hàm ---------- */
revoke all on function noi_bo.nam_hoc(), noi_bo.khoi(int, text), noi_bo.la_tv_clb(), noi_bo.dieu_phoi(),
  noi_bo.viec_json(public.viec, boolean) from public, anon;
grant execute on function noi_bo.nam_hoc(), noi_bo.khoi(int, text), noi_bo.la_tv_clb(), noi_bo.dieu_phoi(),
  noi_bo.viec_json(public.viec, boolean) to authenticated, service_role;
revoke all on function public.phan_cong_cua_toi(), public.tong_quan(date, date), public.xem_viec(uuid), public.dat_khoi(uuid, text),
  public.luu_chuong_trinh(uuid, jsonb), public.luu_lich_ban(uuid, jsonb), public.xoa_lich_ban(uuid), public.bo_qua_lich_khoi(uuid, boolean),
  public.luu_viec(uuid, jsonb), public.thao_tac_viec(uuid, text, text, int) from public, anon;
grant execute on function public.phan_cong_cua_toi(), public.tong_quan(date, date), public.xem_viec(uuid), public.dat_khoi(uuid, text),
  public.luu_chuong_trinh(uuid, jsonb), public.luu_lich_ban(uuid, jsonb), public.xoa_lich_ban(uuid), public.bo_qua_lich_khoi(uuid, boolean),
  public.luu_viec(uuid, jsonb), public.thao_tac_viec(uuid, text, text, int) to authenticated;
