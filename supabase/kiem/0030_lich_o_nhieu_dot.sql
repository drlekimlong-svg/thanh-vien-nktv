-- Tự kiểm migration 0030 (Lịch ô nhiều đợt): giữ nguyên dữ liệu và bảng sao Giáng sinh; đợt mới tách riêng; luật Junior theo đợt; chốt theo đợt.
-- Chạy bằng execute_sql, cả khối trong một giao dịch:   begin;  <PHẦN 1 của tệp này>  <0030>  <PHẦN 2 của tệp này>
-- Câu cuối luôn raise exception để in kết quả, nên mọi thứ được hoàn tác (đợt thử, câu thử, lượt trả lời, điểm cộng, nhà gán thử).
-- Không chứa tên hay mã thành viên: người thử được chọn theo cấp, nhà, vai trò ngay trong cơ sở dữ liệu.

-- ===== PHẦN 1 (chạy TRƯỚC 0030): chụp dữ liệu Giáng sinh =====
create temp table truoc_bang as select * from noi_bo.l24_bang();
create temp table truoc_cau as select o, ngay, han, md5(cau_hoi || lua_chon::text || dung || giai_thich || nguon) as h from public.l24_cau;
create temp table truoc_tl as select thanh_vien_id, o, mo_luc, chon, dung, tra_loi_luc from public.l24_tra_loi;

-- ===== PHẦN 2 (chạy SAU 0030) =====
create temp table kq (buoc text, ok boolean, ghi text);
grant all on kq to authenticated;
create temp table ai as
  select 'L' as vai, (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and user_id is not null order by ma limit 1) as id
  union all select 'A', (select id from public.thanh_vien where vai_tro = 'quan_tri' and user_id is not null order by ma limit 1)
  union all select 'SB', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and nha = 'Byakko' order by ma limit 1)
  union all select 'SK', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and nha <> 'Byakko' order by ma limit 1)
  union all select 'J', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Junior' order by ma limit 1)
  union all select 'BCV', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Ban cố vấn' and vai_tro <> 'quan_tri' order by ma limit 1);
grant select on ai to authenticated;
insert into kq select 'có người thử ' || vai, id is not null, null from ai;

/* ---------- 1. Giữ nguyên Giáng sinh ---------- */
insert into kq select 'hai đợt đã khai báo (Tết: Junior đã vào nhà tính cho nhà)',
  (select string_agg(ma || '/' || nguong || '/' || junior_cho_nha, ' ' order by ma) from public.l24_dot) = 'giang-sinh-2026/21/false tet-2027/8/true',
  (select string_agg(ma || '/' || nguong || '/' || junior_cho_nha, ' ' order by ma) from public.l24_dot);
insert into kq select 'mọi câu cũ thuộc giang-sinh-2026, không đổi nội dung, ngày, hạn',
  (select count(*) from public.l24_cau) = (select count(*) from truoc_cau)
  and not exists (select o, ngay, han, h from truoc_cau
    except select o, ngay, han, md5(cau_hoi || lua_chon::text || dung || giai_thich || nguon) from public.l24_cau where dot = 'giang-sinh-2026'),
  (select count(*) from public.l24_cau)::text;
insert into kq select 'mọi lượt trả lời cũ thuộc giang-sinh-2026, không đổi',
  (select count(*) from public.l24_tra_loi) = (select count(*) from truoc_tl)
  and not exists (select * from truoc_tl except select thanh_vien_id, o, mo_luc, chon, dung, tra_loi_luc from public.l24_tra_loi where dot = 'giang-sinh-2026'),
  (select count(*) from public.l24_tra_loi)::text;
insert into kq select 'bảng sao Giáng sinh y như trước 0030 (sao, cây, điểm, nhà, đã chốt, ly_do)',
  not exists ((select * from truoc_bang except select * from noi_bo.l24_bang('giang-sinh-2026'))
    union all (select * from noi_bo.l24_bang('giang-sinh-2026') except select * from truoc_bang)),
  (select count(*) from truoc_bang)::text;
insert into kq select 'đợt đang chạy hôm nay là Giáng sinh', noi_bo.l24_dot_nay() = 'giang-sinh-2026', noi_bo.l24_dot_nay();

/* ---------- 2. Một đợt thử tách riêng ---------- */
-- Đợt thử ngưỡng 2. Ô 1–3 mở hôm nay, ô 4 mở ngày mai. Đáp án là phương án 1.
insert into public.l24_dot (ma, ten, nguong) values ('thu-tet', 'Đợt thử Tết', 2);
insert into public.l24_cau (dot, o, ngay, han, cau_hoi, lua_chon, dung)
select 'thu-tet', o, noi_bo.hom_nay() + (o = 4)::int, noi_bo.hom_nay() + (o = 4)::int, 'Câu thử Tết ' || o, '["A","B","C","D"]', 1 from generate_series(1, 4) o;
insert into public.l24_dot (ma, ten, nguong) values ('thu-sau', 'Đợt thử chưa mở', 1);
insert into public.l24_cau (dot, o, ngay, han, cau_hoi, lua_chon, dung) values ('thu-sau', 1, noi_bo.hom_nay() + 5, noi_bo.hom_nay() + 5, 'Câu chưa mở', '["A","B"]', 0);
insert into kq select 'đợt chưa tới ngày không thành đợt đang chạy', noi_bo.l24_dot_nay() <> 'thu-sau', noi_bo.l24_dot_nay();

select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.thanh_vien where id = (select id from ai where vai = 'L')), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$ declare j json; begin
  begin perform count(*) from public.l24_dot; insert into kq values ('không đọc thẳng bảng đợt', false, 'đọc được');
  exception when insufficient_privilege then insert into kq values ('không đọc thẳng bảng đợt', true, null); end;
  j := public.lich_24_cua_toi();
  insert into kq values ('gọi kiểu cũ (không đợt) trả đợt Giáng sinh', j->>'dot' = 'giang-sinh-2026' and json_array_length(j->'cau') = 24, left(j::text, 200));
  j := public.lich_24_cua_toi('thu-tet');
  insert into kq values ('đợt thử: 4 ô, chưa trả lời', j->>'dot' = 'thu-tet' and json_array_length(j->'cau') = 4 and json_array_length(j->'tra_loi') = 0, j::text);
  begin perform public.lich_24_cua_toi('khong-co'); insert into kq values ('đợt không có bị chặn', false, 'đọc được');
  exception when others then insert into kq values ('đợt không có bị chặn', sqlerrm = 'Không có đợt khong-co', sqlerrm); end;
  begin perform public.mo_o_24(4, 'thu-tet'); insert into kq values ('ô ngày mai của đợt thử bị chặn', false, 'mở được');
  exception when others then insert into kq values ('ô ngày mai của đợt thử bị chặn', sqlerrm like 'Ô 4 mở ngày%', sqlerrm); end;
  j := public.mo_o_24(1, 'thu-tet');
  insert into kq values ('mở ô 1 đợt thử: đúng câu của đợt, không lộ đáp án', j->>'cau_hoi' = 'Câu thử Tết 1' and j->'dap_an' is null, j::text);
  j := public.tra_loi_o_24(1, 1, 'thu-tet');
  insert into kq values ('trả lời đúng ô 1 đợt thử', (j->>'dung')::boolean, j::text);
  begin perform public.tra_loi_o_24(2, 1, 'thu-tet'); insert into kq values ('ô 2 đợt thử chưa mở thì không trả lời', false, 'ghi được');
  exception when others then insert into kq values ('ô 2 đợt thử chưa mở thì không trả lời', sqlerrm = 'Mở ô trước khi trả lời', sqlerrm); end;
  perform public.mo_o_24(2, 'thu-tet'); j := public.tra_loi_o_24(2, 0, 'thu-tet');
  insert into kq values ('trả lời sai ô 2 đợt thử', not (j->>'dung')::boolean, j::text);
  begin perform public.bang_sao_24('thu-tet'); insert into kq values ('Senior không xem bảng sao đợt thử', false, 'xem được');
  exception when others then insert into kq values ('Senior không xem bảng sao đợt thử', sqlerrm like 'Chỉ quản trị%', sqlerrm); end;
end $$;
reset role;
insert into kq select 'trả lời đợt thử không chạm Giáng sinh',
  not exists (select * from truoc_tl except select thanh_vien_id, o, mo_luc, chon, dung, tra_loi_luc from public.l24_tra_loi where dot = 'giang-sinh-2026')
  and (select count(*) from public.l24_tra_loi where dot = 'giang-sinh-2026') = (select count(*) from truoc_tl)
  and not exists ((select * from truoc_bang except select * from noi_bo.l24_bang('giang-sinh-2026'))
    union all (select * from noi_bo.l24_bang('giang-sinh-2026') except select * from truoc_bang)), null;
insert into kq select 'ô 1 của hai đợt là hai dòng riêng', (select count(*) from public.l24_cau where o = 1) = 3, (select count(*) from public.l24_cau where o = 1)::text;

/* ---------- 3. Luật điểm theo đợt ---------- */
-- SB, SK: 3/4 đúng; J: 2/4 đúng; BCV: 4/4; ngưỡng 2.
delete from public.l24_tra_loi where dot = 'thu-tet';
insert into public.l24_tra_loi (thanh_vien_id, dot, o, chon, dung, tra_loi_luc)
select a.id, 'thu-tet', g.o, case when g.o <= s.dung then 1 else 0 end, g.o <= s.dung, now()
from (values ('SB', 3), ('SK', 3), ('J', 2), ('BCV', 4)) s(vai, dung) join ai a on a.vai = s.vai cross join generate_series(1, 4) g(o);
insert into kq
select 'luật Giáng sinh (Junior riêng) ' || a.vai, b.diem = e.diem and b.nha_cong is not distinct from (case when e.co_nha then b.nha end) and b.ly_do = 'Đợt thử Tết: ' || e.sao || '/4 sao',
  format('sao %s, điểm %s, nhà %s, %s', b.sao, b.diem, b.nha_cong, b.ly_do)
from (values ('SB', 3, 2, true), ('SK', 3, 1, true), ('J', 2, 1, false), ('BCV', 4, 0, false)) e(vai, sao, diem, co_nha)
join ai a on a.vai = e.vai join noi_bo.l24_bang('thu-tet') b on b.thanh_vien_id = a.id;
-- Junior đã vào nhà, đợt cho tính cho nhà (anh Long chưa chốt; đây chỉ thử nhánh junior_cho_nha = true).
update public.l24_dot set junior_cho_nha = true where ma = 'thu-tet';
update public.thanh_vien set nha = 'Kirin', vao_nha_tu = noi_bo.hom_nay() where id = (select id from ai where vai = 'J');
insert into kq select 'junior_cho_nha: Junior đã vào nhà +1 cho nhà', b.diem = 1 and b.nha_cong = 'Kirin', format('điểm %s, nhà %s', b.diem, b.nha_cong)
from noi_bo.l24_bang('thu-tet') b where b.thanh_vien_id = (select id from ai where vai = 'J');
update public.thanh_vien set vao_nha_tu = noi_bo.hom_nay() + 3 where id = (select id from ai where vai = 'J');
insert into kq select 'junior_cho_nha: chưa tới ngày vào nhà thì +1 riêng', b.diem = 1 and b.nha_cong is null, format('điểm %s, nhà %s', b.diem, b.nha_cong)
from noi_bo.l24_bang('thu-tet') b where b.thanh_vien_id = (select id from ai where vai = 'J');
update public.l24_dot set junior_cho_nha = false where ma = 'thu-tet';
update public.thanh_vien set vao_nha_tu = noi_bo.hom_nay() where id = (select id from ai where vai = 'J');

/* ---------- 4. Bảng sao và chốt theo đợt ---------- */
select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.thanh_vien where id = (select id from ai where vai = 'A')), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$ declare j json; begin
  j := public.bang_sao_24('thu-tet');
  insert into kq values ('bảng sao đợt thử: tên, ngưỡng, 4 ô, chưa chốt được',
    j->>'ten' = 'Đợt thử Tết' and (j->>'nguong')::int = 2 and (j->>'so_o')::int = 4 and not (j->>'chot_duoc')::boolean, left(j::text, 300));
  insert into kq values ('bảng sao có tổng điểm theo nhà, dẫn đầu là Byakko +2',
    (j->'nha_diem'->0->>'nha') = 'Byakko' and (j->'nha_diem'->0->>'diem')::numeric = 2, (j->'nha_diem')::text);
  j := public.bang_sao_24();
  insert into kq values ('bảng sao không đợt: Giáng sinh', j->>'dot' = 'giang-sinh-2026' and (j->>'nguong')::int = 21, left(j::text, 200));
  begin perform public.chot_diem_24('thu-tet'); insert into kq values ('đợt thử chưa hết ô cuối thì chưa chốt', false, 'chốt được');
  exception when others then insert into kq values ('đợt thử chưa hết ô cuối thì chưa chốt', sqlerrm = 'Chốt được sau khi ô cuối hết hạn', sqlerrm); end;
end $$;
reset role;
update public.l24_cau set ngay = ngay - 10, han = han - 10 where dot = 'thu-tet';
set local role authenticated;
do $$ declare n int; begin
  n := public.chot_diem_24('thu-tet'); insert into kq values ('chốt đợt thử ghi 3 người (SB, SK, J)', n = 3, n::text);
  n := public.chot_diem_24('thu-tet'); insert into kq values ('chốt lại đợt thử không cộng hai lần', n = 0, n::text);
end $$;
reset role;
insert into kq select 'điểm cộng đợt thử ghi đúng tên đợt', count(*) = 3 and bool_and(ly_do like 'Đợt thử Tết: %/4 sao'), string_agg(ly_do || ' ' || diem || ' ' || coalesce(nha, '-'), '; ')
from public.diem_cong where ly_do like 'Đợt thử Tết:%';
insert into kq select 'chốt đợt thử không làm Giáng sinh thành "đã chốt"',
  not exists (select 1 from noi_bo.l24_bang('giang-sinh-2026') where da_chot) and (select count(*) from public.diem_cong where ly_do like 'Lịch 24 ô Giáng sinh%') = 0, null;

do $$ declare s text; begin
  select string_agg(case when coalesce(ok, false) then 'OK   ' else 'LỖI  ' end || buoc
    || case when coalesce(ok, false) then '' else ' → ' || coalesce(ghi, '') end, E'\n') into s from kq;
  raise exception E'KẾT QUẢ % / % đạt\n%', (select count(*) filter (where ok) from kq), (select count(*) from kq), s;
end $$;
