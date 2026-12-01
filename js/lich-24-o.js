// Lịch ô theo đợt: Lịch 24 ô tới Giáng sinh (mỗi ngày một câu hỏi về CLB) và Lịch Tết 10 ô (23 tháng Chạp đến Mùng 3, câu đố vui ngày Tết),
// trả lời trong 30 giây (tính sao từ 01/12/2026, migration 0029; nhiều đợt từ migration 0030, mã đợt do dotLich() của mua-le.js).
// Đúng lần đầu: ô vàng có ngôi sao (Tết: bông mai nở); sai hoặc hết giờ: ô xanh có cây thông (Tết: nụ xanh). Chỉ tính trong ngày của ô (anh Long chốt);
// qua ngày chưa trả lời thì mở ra chỉ xem đáp án. Câu hỏi và đáp án ở máy chủ: mo_o_24 trả câu và bắt đầu tính giờ,
// tra_loi_o_24 ghi lần đầu rồi mới trả đáp án. Quản trị, Ban cố vấn xem bảng sao ở #quan-ly/sao-24; quản trị chốt điểm.
import { S } from './state.js';
import { h, dat, dong, nhom, moSheet, thu, toast, xacNhan, soLieu, rong, tenDep, DS_NHA } from './ui.js';
import { thanhNho } from './v-quanly.js';
import { dotLich, tetCua, nhanAmLich, ngayLe, HINH_MAI, HINH_NU } from './mua-le.js';

export const NGUONG = 21;
const GIAY = 30;
const SAO = '<svg viewBox="0 0 16 16"><path d="M8 1.2l1.9 4.1 4.5.5-3.4 3 1 4.4L8 10.9 4 13.2l1-4.4-3.4-3 4.5-.5z" fill="currentColor"/></svg>';
const THONG = '<svg viewBox="0 0 16 16"><path d="M8 1l3.4 4.6H9.6l2.8 3.8h-2l2.8 3.6H8.8V15H7.2v-2H2.8l2.8-3.6h-2l2.8-3.8H4.6z" fill="currentColor"/></svg>';
// Chữ và hình theo đợt: Giáng sinh "sao, cây thông"; Tết "bông mai, nụ xanh".
const laTet = (dot) => !!dot && dot.startsWith('tet-');
const DV = (dot) => laTet(dot) ? { sao: 'bông mai', cay: 'nụ xanh', hSao: HINH_MAI, hCay: HINH_NU } : { sao: 'sao', cay: 'cây thông', hSao: SAO, hCay: THONG };
const hinh = (s) => { const e = h('span', { class: 'l24-hinh', 'aria-hidden': 'true' }); e.innerHTML = s; return e; };

/** Trạng thái một ô: sao, thong, nay (còn trả lời được), lo (qua hạn, chưa trả lời), khoa (chưa tới ngày hoặc chưa có câu). */
export function trangThaiO(c, kq, homNay) {
  if (kq === true) return 'sao';
  if (kq === false) return 'thong';
  if (!c || homNay < c.ngay) return 'khoa';
  return homNay > c.han ? 'lo' : 'nay';
}
/** Điểm khi đủ ngưỡng, cùng luật với noi_bo.l24_bang: Senior có nhà (Junior có nhà khi đợt cho phép) +1 cho nhà (Byakko +2),
    Junior còn lại +1 điểm riêng, Ban cố vấn không. */
export function luatDiem(t, sao, nguong = NGUONG, juniorChoNha = false) {
  if (sao < nguong) return { diem: 0, nha: null };
  if (t.nha && (t.cap === 'Senior' || (t.cap === 'Junior' && juniorChoNha))) return { diem: t.nha === 'Byakko' ? 2 : 1, nha: t.nha };
  return { diem: t.cap === 'Junior' ? 1 : 0, nha: null };
}

/* ---------- Một câu hỏi ---------- */
function ketQua(c, dot) {
  const dv = DV(dot);
  const tt = c.qua_han ? 'Ô này đã qua ngày, chỉ xem đáp án.'
    : laTet(dot) ? (c.chon === -1 ? 'Hết giờ. Ô này thành nụ xanh.' : c.dung ? 'Chính xác. Một bông mai nở.' : 'Chưa đúng. Ô này thành nụ xanh.')
    : c.chon === -1 ? 'Hết giờ. Ô này thành cây thông.' : c.dung ? 'Chính xác! Bạn có thêm một ngôi sao.' : 'Chưa đúng. Ô này thành cây thông.';
  return [
    h('p', { class: 'l24-kq ' + (c.qua_han ? 'lo' : c.dung ? 'sao' : 'thong'), role: 'status' }, c.qua_han ? null : hinh(c.dung ? dv.hSao : dv.hCay), tt),
    h('p', { class: 'l24-hoi' }, c.cau_hoi),
    h('div', { class: 'l24-lc' }, c.lua_chon.map((t, k) =>
      h('div', { class: 'l24-chon' + (k === c.dap_an ? ' dung' : k === c.chon ? ' sai' : '') }, t))),
    h('div', { class: 'l24-giai' }, h('p', null, 'Đáp án: ' + c.lua_chon[c.dap_an] + '. ' + (c.giai_thich || '')),
      c.nguon ? h('p', { class: 'l24-nguon' }, 'Nguồn: ' + c.nguon) : null)
  ];
}

async function moO(o, xong, dot, tieuDe) {
  const c = await thu(() => S.db.moO24(o, dot));
  if (!c) return;
  if (c.dap_an !== undefined) { xong(c); return moSheet({ tieuDe, noiDung: h('div', { class: 'l24-cau' }, ketQua(c, dot)) }); }
  let con = c.con_giay ?? GIAY, hen = 0, dangGui = false, daDong = false;
  const khung = h('div', { class: 'l24-cau' });
  const thanh = h('div', { class: 'l24-thanh' });
  // Đồng hồ không đọc to mỗi giây; kết quả đọc một lần qua dòng trạng thái.
  const chu = h('span');
  const nut = c.lua_chon.map((t, k) => h('button', { type: 'button', class: 'l24-chon', onclick: () => chot(k) }, t));
  const ve = () => { thanh.style.width = (con / GIAY * 100) + '%'; chu.textContent = `${con} giây`; };
  const chay = () => { hen = setInterval(() => { con--; if (con <= 0) { con = 0; ve(); chot(-1); } else ve(); }, 1000); };
  const chot = async (k) => {
    if (dangGui) return; dangGui = true; clearInterval(hen);
    nut.forEach(b => { b.disabled = true; });
    const r = await thu(() => S.db.traLoiO24(o, k, dot));
    if (!r) { dangGui = false; if (con > 0 && !daDong) { nut.forEach(b => { b.disabled = false; }); chay(); } return; }
    dat(khung, ketQua(r, dot)); xong(r);
  };
  ve();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) thanh.style.transition = 'width 1s linear';
  dat(khung, h('p', { class: 'l24-hoi' }, c.cau_hoi),
    h('div', { class: 'l24-dong-ho' }, h('div', { class: 'l24-nen' }, thanh), chu),
    h('div', { class: 'l24-lc' }, nut));
  // Đóng giữa chừng: đồng hồ trên máy chủ vẫn chạy, mở lại thấy số giây còn lại.
  moSheet({ tieuDe, noiDung: khung, khiDong: () => { daDong = true; clearInterval(hen); } });
  if (con <= 0) chot(-1); else chay();
}

/* ---------- Thẻ trên Hôm nay ---------- */
export async function theLich24O(ngay) {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(ngay || '');
  if (!m) return null;
  const dot = dotLich(ngay), tet = laTet(dot), dv = DV(dot), t = tetCua(ngay);
  // Giáng sinh hiện 01–24/12; Tết hiện từ 23 tháng Chạp đến Mùng 3. dotLich còn trả đợt cho cả tháng 1–2 (để quản trị xem bảng sao), thẻ thì không.
  if (!dot || (tet ? !(t && ngay >= t.ongTao && t.d <= 2) : !(m[1] === '12' && +m[2] >= 1 && +m[2] <= 24))) return null;
  const d = await S.db.lich24CuaToi(dot);
  if (!d || !d.cau || !d.cau.length) return null;
  const nguong = d.nguong ?? NGUONG, SO = tet ? 10 : 24;
  const cau = {}, kq = {};
  d.cau.forEach(c => { cau[c.o] = c; });
  (d.tra_loi || []).forEach(r => { kq[r.o] = r.dung; });
  const nhanO = (i) => cau[i] ? (tet ? nhanAmLich(cau[i].ngay) : `${i}/12`) : '';

  const dem = h('span', { class: 'dem-sao' }), nutMo = h('span');
  const o = [];
  const bam = (i) => {
    const tt = trangThaiO(cau[i], kq[i], ngay);
    if (tt === 'khoa') return toast(cau[i] ? `Ô ${i} mở ngày ${tet ? nhanO(i) : i + '/12'}` : 'Ô này chưa có câu hỏi');
    moO(i, (r) => { if (!r.qua_han) kq[i] = r.dung; ve(); }, dot, `Ô ${i} · ${nhanO(i)}`);
  };
  const NHAN = { sao: tet ? 'đúng, một bông mai' : 'đúng, một sao', thong: 'chưa đúng', nay: 'mở hôm nay', lo: 'đã qua ngày, xem đáp án' };
  const ve = () => {
    let moHomNay = null;
    for (let i = 1; i <= SO; i++) {
      const tt = trangThaiO(cau[i], kq[i], ngay);
      if (tt === 'nay' && (!moHomNay || (tet ? cau[i].ngay === ngay : i === +m[2]))) moHomNay = i;
      o[i].className = tt;
      o[i].setAttribute('aria-label', `Ô ${i}` + (tet && nhanO(i) ? ', ' + nhanO(i) : '') + ', ' + (NHAN[tt] || `mở ngày ${tet ? nhanO(i) : i + '/12'}`));
      const mat = tt === 'sao' ? hinh(dv.hSao) : tt === 'thong' ? hinh(dv.hCay) : String(i);
      dat(o[i], tet ? [mat, nhanO(i) ? h('small', null, nhanO(i)) : null] : mat);
    }
    const sao = Object.values(kq).filter(x => x === true).length, cay = Object.values(kq).filter(x => x === false).length;
    dat(dem, hinh(dv.hSao), `${sao} ${dv.sao}` + (cay ? ` · ${cay} ${dv.cay}` : ''));
    dat(nutMo, moHomNay ? h('button', { type: 'button', class: 'the-nhan', onclick: () => bam(moHomNay) }, `Mở ô ${moHomNay}`) : null);
  };
  for (let i = 1; i <= SO; i++) o[i] = h('button', { type: 'button', onclick: () => bam(i) });
  ve();
  const ld = luatDiem(S.toi, nguong, nguong, d.junior_cho_nha === true);
  const thuong = ld.nha ? `${nguong} ${dv.sao}: +${ld.diem} cho nhà ${ld.nha}` : ld.diem ? `${nguong} ${dv.sao}: +1 điểm riêng` : null;
  return h('div', { class: tet ? 'the-24-o the-tet' : 'the-24-o' },
    h('div', { class: 'dau' }, h('span', { class: 'tieu' }, tet ? 'Cây mai ngày Tết' : 'Lịch 24 ô tới Giáng sinh'), nutMo),
    // Giáng sinh: câu hỏi về CLB (anh Long đổi 25/11/2026, thay câu lâm sàng). Tết: câu đố vui ngày Tết (anh Long đổi cùng ngày 01/12/2026: ngày Tết tránh chuyện xui rủi, bỏ câu sơ cứu).
    h('div', { class: 'phu' }, tet ? 'Mỗi ngày một câu đố vui ngày Tết, 30 giây, chỉ tính trong ngày.' : 'Mỗi ngày một câu về CLB, 30 giây, chỉ tính trong ngày.'),
    h('div', { class: tet ? 'o-tet' : 'o-24' }, o.slice(1)),
    h('div', { class: 'l24-chan' }, dem, thuong ? h('span', null, thuong.replace(/ (?=\S+$)/, ' ')) : null));
}

/* ---------- Bảng sao cho quản trị, Ban cố vấn (#quan-ly/sao-24) ---------- */
const goiY = (t) => h('p', { style: 'color:var(--chu-2);margin:0 0 20px' }, t);
export async function manBangSao(vung) {
  const dot = dotLich(ngayLe()), d = dot ? await S.db.bangSao24(dot) : null;
  if (!d) return dat(vung, thanhNho('Lịch ô'), rong('Chưa có đợt Lịch ô nào.'));
  // Máy chủ chưa áp 0030 trả bảng không có ten, nguong: lùi về chữ và ngưỡng của Giáng sinh.
  const tet = laTet(d.dot || dot), dv = DV(d.dot || dot), nguong = d.nguong ?? NGUONG;
  d.ten = d.ten || 'Lịch 24 ô';
  const ds = d.ds || [], choi = ds.filter(x => x.sao + x.cay > 0), dat_ = ds.filter(x => x.diem > 0);
  const chuaChot = dat_.filter(x => !x.da_chot);
  const diemNha = (n) => ds.filter(x => x.nha_cong === n).reduce((s, x) => s + Number(x.diem), 0);
  // Đợt cho Junior đã vào nhà tính cho nhà (Tết 2027, anh Long chốt 01/12/2026): dòng nhà đếm cả Junior của nhà đó.
  const jcn = d.junior_cho_nha === true, ai = jcn ? 'thành viên' : 'Senior';
  const nhaDong = DS_NHA.map(n => {
    const tv = ds.filter(x => x.nha === n && (x.cap === 'Senior' || (jcn && x.cap === 'Junior')));
    return dong({ tieu: n, phu: `${tv.filter(x => x.sao + x.cay > 0).length}/${tv.length} ${ai} đã chơi · ${tv.filter(x => x.nha_cong === n).length} người đạt`,
      sau: h('span', { class: 'the-nhan' + (diemNha(n) ? ' dat' : '') }, '+' + diemNha(n)), muiTen: false });
  });
  const jr = ds.filter(x => x.cap === 'Junior'), bcv = ds.filter(x => x.cap === 'Ban cố vấn');
  const jrRieng = jr.filter(x => x.diem > 0 && !x.nha_cong);
  const tomTat = DS_NHA.filter(n => diemNha(n)).map(n => `${n} +${diemNha(n)}`)
    .concat(jrRieng.length ? [`${jrRieng.length} Junior +1 riêng`] : []).join(', ');
  const chot = async () => {
    const dongY = await xacNhan({ tieuDe: 'Chốt điểm ' + d.ten,
      chu: `Ghi ${chuaChot.length} dòng điểm cộng (${tomTat}). Bấm lại sau này chỉ ghi thêm người chưa có, không cộng hai lần.`, nut: 'Chốt điểm' });
    if (!dongY) return;
    const n = await thu(() => S.db.chotDiem24(d.dot || dot));
    if (n === false) return;
    toast(`Đã ghi ${n} dòng điểm cộng`);
    manBangSao(vung);
  };
  // Nhà dẫn đầu theo tổng điểm cộng của đợt; hòa thì các nhà đồng hạng cùng được rút lì xì (anh Long chốt 01/12/2026).
  const nd = d.nha_diem || [], cao = nd.length ? Number(nd[0].diem) : 0, dan = nd.filter(x => Number(x.diem) === cao);
  const danDau = !dan.length || !cao ? 'Chưa có nhà nào đạt ngưỡng'
    : dan.length === 1 ? `Nhà dẫn đầu: ${dan[0].nha} (+${cao})` : `Đồng hạng dẫn đầu: ${dan.map(x => x.nha).join(', ')} (+${cao})`;
  dat(vung, thanhNho(d.ten),
    h('p', { class: 'tieu-de-phu', style: 'margin:4px 0 16px' }, `Đủ ${nguong} ${dv.sao} trên ${d.so_o} ô: ${jcn ? 'Senior và Junior đã vào nhà' : 'Senior'} +1 cho nhà (Byakko +2), ${jcn ? 'Junior chưa vào nhà' : 'Junior'} +1 điểm riêng, Ban cố vấn không tính điểm.`),
    soLieu([{ so: choi.length, ten: 'đã chơi', phu: `trên ${ds.length} người` }, { so: dat_.length, ten: `đạt ${nguong} ${dv.sao}` },
      { so: DS_NHA.reduce((s, n) => s + diemNha(n), 0), ten: 'điểm cho nhà' }]),
    !d.chot_duoc ? goiY('Chốt điểm được sau khi ô cuối hết hạn.')
      : !S.toi.la_admin ? goiY('Quản trị chốt điểm khi đã xem bảng này.')
      : chuaChot.length ? h('button', { type: 'button', class: 'nut day', style: 'margin:0 0 20px', onclick: chot }, `Chốt điểm cho ${chuaChot.length} người`)
      : goiY(dat_.length ? `Đã chốt điểm cho ${dat_.length} người.` : 'Chưa ai đạt để chốt.'),
    nhom('Nhà dẫn đầu', dong({ tieu: danDau, phu: !tet || !cao ? null : dan.length > 1
      ? 'Các nhà đồng hạng dẫn đầu đều được rút thêm một phong bao lì xì ở buổi sinh hoạt đầu tiên sau Tết.'
      : 'Nhà dẫn đầu được rút thêm một phong bao lì xì ở buổi sinh hoạt đầu tiên sau Tết.', muiTen: false })),
    nhom(jcn ? 'Theo nhà' : 'Theo nhà (Senior)', ...nhaDong,
      dong({ tieu: 'Junior', phu: `${jr.filter(x => x.sao + x.cay > 0).length}/${jr.length} đã chơi · ${jrRieng.length} người đạt, điểm riêng`
        + (jcn ? ` · ${jr.filter(x => x.nha_cong).length} tính cho nhà` : ''), muiTen: false }),
      dong({ tieu: 'Ban cố vấn', phu: `${bcv.filter(x => x.sao + x.cay > 0).length}/${bcv.length} đã chơi · không tính điểm`, muiTen: false })),
    choi.length ? nhom('Theo thành viên', ...choi.map(x => dong({
      tieu: tenDep(x.ho_ten), phu: [x.cap, x.nha, `${x.sao} ${dv.sao} · ${x.cay} ${dv.cay}`].filter(Boolean).join(' · '),
      sau: x.diem > 0 ? h('span', { class: 'the-nhan dat' }, `+${x.diem}${x.da_chot ? ' · đã chốt' : ''}`) : null, muiTen: false
    }))) : rong('Chưa ai mở ô nào.'));
}
