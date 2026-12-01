-- Tự kiểm migration 0029 (Lịch 24 ô tính sao): đếm sao, cây thông, hết giờ, hạn trong ngày, luật điểm, chốt.
-- Chạy bằng execute_sql, cả khối trong một giao dịch:   begin;  <0029 nếu chưa áp>  <tệp này>
-- Câu cuối luôn raise exception để in kết quả, nên mọi thứ được hoàn tác (câu giả, lượt trả lời, điểm cộng).
-- Không chứa tên hay mã thành viên: người thử được chọn theo cấp, nhà, vai trò ngay trong cơ sở dữ liệu.

create temp table kq (buoc text, ok boolean, ghi text);
grant all on kq to authenticated;
create temp table ai as
  select 'L' as vai, (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and user_id is not null order by ma limit 1) as id
  union all select 'A', (select id from public.thanh_vien where vai_tro = 'quan_tri' and user_id is not null order by ma limit 1)
  union all select 'SB', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and nha = 'Byakko' order by ma limit 1)
  union all select 'SK', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and nha <> 'Byakko' order by ma limit 1)
  union all select 'ST', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Senior' and nha <> 'Byakko' order by ma offset 1 limit 1)
  union all select 'J', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Junior' order by ma limit 1)
  union all select 'BCV', (select id from public.thanh_vien where loai = 'thanh_vien' and hoat_dong and cap = 'Ban cố vấn' and vai_tro <> 'quan_tri' order by ma limit 1);
grant select on ai to authenticated;
insert into kq select 'có người thử ' || vai, id is not null, null from ai;

-- 24 câu giả, đáp án là phương án 1. Ô 1, 4–8 mở hôm nay; ô 3 hết hạn hôm qua; ô 2 mở ngày mai.
delete from public.l24_tra_loi; delete from public.l24_cau;
insert into public.l24_cau (o, ngay, han, cau_hoi, lua_chon, dung)
select o, make_date(extract(year from noi_bo.hom_nay())::int, 12, o), make_date(extract(year from noi_bo.hom_nay())::int, 12, o),
  'Câu thử ' || o, '["A","B","C","D"]', 1 from generate_series(1, 24) o;
update public.l24_cau set ngay = noi_bo.hom_nay(), han = noi_bo.hom_nay() where o in (1, 4, 5, 6, 7, 8);
update public.l24_cau set ngay = noi_bo.hom_nay() - 1, han = noi_bo.hom_nay() - 1 where o = 3;
update public.l24_cau set ngay = noi_bo.hom_nay() + 1, han = noi_bo.hom_nay() + 1 where o = 2;

/* ---------- Một Senior trả lời ---------- */
select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.thanh_vien where id = (select id from ai where vai = 'L')), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$ declare j json; begin
  begin perform count(*) from public.l24_cau; insert into kq values ('không đọc thẳng bảng câu hỏi', false, 'đọc được');
  exception when insufficient_privilege then insert into kq values ('không đọc thẳng bảng câu hỏi', true, null); end;
  j := public.lich_24_cua_toi();
  insert into kq values ('của tôi: 24 ô, chưa trả lời', json_array_length(j->'cau') = 24 and json_array_length(j->'tra_loi') = 0, j::text);
  begin perform public.mo_o_24(2); insert into kq values ('ô ngày mai bị chặn', false, 'mở được');
  exception when others then insert into kq values ('ô ngày mai bị chặn', sqlerrm like 'Ô 2 mở ngày%', sqlerrm); end;
  begin perform public.tra_loi_o_24(2, 1); insert into kq values ('chưa mở thì không trả lời', false, 'ghi được');
  exception when others then insert into kq values ('chưa mở thì không trả lời', sqlerrm = 'Mở ô trước khi trả lời', sqlerrm); end;
  j := public.mo_o_24(1);
  insert into kq values ('mở ô: có câu, 30 giây, không lộ đáp án',
    (j->>'con_giay')::int between 29 and 30 and j->'dap_an' is null and j->'giai_thich' is null and j->>'cau_hoi' = 'Câu thử 1', j::text);
  j := public.tra_loi_o_24(1, 1);
  insert into kq values ('đúng: sao, trả đáp án', (j->>'dung')::boolean and (j->>'dap_an')::int = 1, j::text);
  j := public.tra_loi_o_24(1, 0);
  insert into kq values ('trả lời lại giữ lần đầu', (j->>'dung')::boolean and (j->>'chon')::int = 1, j::text);
  j := public.mo_o_24(1);
  insert into kq values ('mở lại ô đã trả lời: chỉ xem', (j->>'dung')::boolean and j->'con_giay' is null, j::text);
  j := public.mo_o_24(3);
  insert into kq values ('qua hạn: chỉ xem đáp án', (j->>'qua_han')::boolean and j->>'dung' is null and (j->>'dap_an')::int = 1, j::text);
  begin perform public.tra_loi_o_24(3, 1); insert into kq values ('qua hạn: không trả lời được', false, 'ghi được');
  exception when others then insert into kq values ('qua hạn: không trả lời được', sqlerrm = 'Mở ô trước khi trả lời', sqlerrm); end;
  perform public.mo_o_24(4); perform public.mo_o_24(5); perform public.mo_o_24(6); perform public.mo_o_24(7); perform public.mo_o_24(8);
  j := public.tra_loi_o_24(5, -1);
  insert into kq values ('bấm hết giờ: cây thông', not (j->>'dung')::boolean and (j->>'chon')::int = -1, j::text);
  j := public.tra_loi_o_24(6, 0);
  insert into kq values ('sai: cây thông', not (j->>'dung')::boolean and (j->>'chon')::int = 0, j::text);
  begin perform public.tra_loi_o_24(8, 9); insert into kq values ('chặn lựa chọn ngoài phương án', false, 'ghi được');
  exception when others then insert into kq values ('chặn lựa chọn ngoài phương án', sqlerrm = 'Lựa chọn không hợp lệ', sqlerrm); end;
  begin perform public.bang_sao_24(); insert into kq values ('Senior không xem bảng sao', false, 'xem được');
  exception when others then insert into kq values ('Senior không xem bảng sao', sqlerrm like 'Chỉ quản trị%', sqlerrm); end;
  begin perform public.chot_diem_24(); insert into kq values ('Senior không chốt', false, 'chốt được');
  exception when others then insert into kq values ('Senior không chốt', sqlerrm like 'Chỉ quản trị%', sqlerrm); end;
end $$;
-- Ô 4 và 7 mở từ 40 giây trước mà chưa trả lời.
reset role;
update public.l24_tra_loi set mo_luc = now() - interval '40 seconds' where thanh_vien_id = (select id from ai where vai = 'L') and o in (4, 7);
set local role authenticated;
do $$ declare j json; v text; begin
  j := public.tra_loi_o_24(4, 1);
  insert into kq values ('trả lời đúng mà quá giờ: cây thông', not (j->>'dung')::boolean and (j->>'chon')::int = -1, j::text);
  j := public.lich_24_cua_toi();
  select string_agg(x->>'o' || ':' || coalesce(x->>'dung', 'null'), ' ' order by (x->>'o')::int) into v from json_array_elements(j->'tra_loi') x;
  insert into kq values ('của tôi: 1 sao, 4 cây, ô 8 còn giờ', v = '1:true 4:false 5:false 6:false 7:false 8:null', v);
end $$;
reset role;
insert into kq select 'quá giờ chưa ghi vẫn để nguyên dòng', chon is null, coalesce(chon::text, 'null')
from public.l24_tra_loi where thanh_vien_id = (select id from ai where vai = 'L') and o = 7;

/* ---------- Luật điểm ---------- */
delete from public.l24_tra_loi;
insert into public.l24_tra_loi (thanh_vien_id, o, chon, dung, tra_loi_luc)
select a.id, g.o, case when g.o <= s.dung then 1 else 0 end, g.o <= s.dung, now()
from (values ('SB', 21), ('SK', 24), ('J', 22), ('BCV', 24), ('ST', 20)) s(vai, dung)
join ai a on a.vai = s.vai cross join generate_series(1, 24) g(o)
where not (s.vai = 'ST' and g.o = 24);
insert into public.l24_tra_loi (thanh_vien_id, o, mo_luc) select id, 24, now() - interval '40 seconds' from ai where vai = 'ST';
insert into kq
select 'luật điểm ' || a.vai,
  b.sao = e.sao and b.cay = e.cay and b.diem = e.diem and b.nha_cong is not distinct from (case when e.co_nha then b.nha end) and not b.da_chot,
  format('sao %s, cây %s, điểm %s, nhà %s', b.sao, b.cay, b.diem, b.nha_cong)
from (values ('SB', 21, 3, 2, true), ('SK', 24, 0, 1, true), ('J', 22, 2, 1, false), ('BCV', 24, 0, 0, false), ('ST', 20, 4, 0, false))
  e(vai, sao, cay, diem, co_nha)
join ai a on a.vai = e.vai join noi_bo.l24_bang() b on b.thanh_vien_id = a.id;

/* ---------- Chốt ---------- */
select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.thanh_vien where id = (select id from ai where vai = 'A')), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$ begin
  begin perform public.chot_diem_24(); insert into kq values ('chưa hết ô cuối thì chưa chốt', false, 'chốt được');
  exception when others then insert into kq values ('chưa hết ô cuối thì chưa chốt', sqlerrm = 'Chốt được sau khi ô cuối hết hạn', sqlerrm); end;
end $$;
reset role;
update public.l24_cau set ngay = ngay - 40, han = han - 40;
set local role authenticated;
do $$ declare n int; j json; begin
  n := public.chot_diem_24(); insert into kq values ('chốt ghi 3 người đạt (2 Senior, 1 Junior)', n = 3, n::text);
  n := public.chot_diem_24(); insert into kq values ('chốt lại không cộng hai lần', n = 0, n::text);
  j := public.bang_sao_24();
  insert into kq values ('bảng sao: chốt được, 3 người đã chốt',
    (j->>'chot_duoc')::boolean and (select count(*) from json_array_elements(j->'ds') x where (x->>'da_chot')::boolean) = 3, left(j::text, 300));
end $$;
reset role;
insert into kq
select 'điểm cộng ' || e.vai, d.diem = e.diem and d.nha is not distinct from e.nha and d.ly_do like 'Lịch 24 ô Giáng sinh %: %/24 sao',
  format('%s, nhà %s, %s', d.diem, d.nha, d.ly_do)
from (values ('SB', 2::numeric, 'Byakko'), ('J', 1::numeric, null)) e(vai, diem, nha)
join ai a on a.vai = e.vai left join public.diem_cong d on d.thanh_vien_id = a.id and d.ly_do like 'Lịch 24 ô%';

do $$ declare s text; begin
  select string_agg(case when coalesce(ok, false) then 'OK   ' else 'LỖI  ' end || buoc
    || case when coalesce(ok, false) then '' else ' → ' || coalesce(ghi, '') end, E'\n') into s from kq;
  raise exception E'KẾT QUẢ % / % đạt\n%', (select count(*) filter (where ok) from kq), (select count(*) from kq), s;
end $$;
