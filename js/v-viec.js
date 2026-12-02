// Việc của tôi, giao việc, Lịch bận của tôi (DAC_TA_0.1.md mục 5). Dữ liệu và luật quyền ở phan-cong-chung.js, demo-phancong.js.
import { S } from './state.js';
import { h, dat, dong, nhom, oNhap, oChon, oBat, moSheet, xacNhan, thu, toast, rong, tenDep, ngayGio, giaTriNgay, boDau, datKhoiTV } from './ui.js';
import {
  KHOI, tenKhoi, CA, LOAI_BAN, TT_VIEC, BAN_GOI_Y, homNay, congNgay, cachNgay, thuISO, dauTuan, tenThu, ngayNgan, thuNgay,
  caCuaGio, caTuGio, chuanBi, banCua, banChinh, viecMo, treHan, xungThi
} from './phan-cong-chung.js';

const thanhNho = (tieu, href = '#quan-ly', nhan = 'Công cụ') => h('div', { class: 'thanh-nho' },
  h('div', { class: 'khoang' }, h('a', { class: 'nut-lui', href, style: 'text-decoration:none' }, '‹ ' + nhan)), h('h1', null, tieu), h('div', { class: 'khoang phai' }));
const noi = (...xs) => xs.filter(Boolean).flatMap((x, i) => i ? [' · ', x] : [x]);
const LOP_TT = { chua: 'cho', dang: 'phep', duyet: '', xong: 'dat', huy: '' };
const nhanTT = (v) => h('span', { class: 'the-nhan ' + LOP_TT[v.trang_thai] }, TT_VIEC[v.trang_thai]);
const phuHan = (v, hn) => treHan(v, hn) ? h('span', { class: 'vc-tre' }, 'Trễ ' + cachNgay(v.han, hn) + ' ngày') : 'hạn ' + thuNgay(v.han);
const cuaCa = (ca) => ca.length === 3 ? 'Cả ngày' : ca.map(i => CA[i]).join(', ');
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dongViec = (v, vai, hn) => dong({
  tieu: v.tieu_de,
  phu: vai === 'duyet' ? noi('Chờ bạn nghiệm thu', v.chuong_trinh_ten || v.ban) : noi(v.chuong_trinh_ten || v.ban, phuHan(v, hn), v.trang_thai === 'dang' && v.tien_do ? v.tien_do + '%' : null),
  sau: nhanTT(v), href: '#viec/' + v.id
});

/* ======================================================================
   Hôm nay: thẻ chọn khối và danh sách việc của bạn
   ====================================================================== */
export async function khoiViecCuaToi() {
  try {
    const pc = await S.db.phanCongCuaToi();
    if (!pc) return null;
    const the = pc.khoi ? null : theKhoi();   // chưa khai khối vẫn thấy việc của mình bên dưới
    if (!pc.viec.length) return the;
    const hn = homNay(), ds = pc.viec.slice().sort((a, b) => a.viec.han.localeCompare(b.viec.han));
    return h('div', null, the, nhom('Việc của bạn · ' + ds.length,
      ds.slice(0, 5).map(x => dongViec(x.viec, x.vai, hn)), ds.length > 5 ? dong({ tieu: 'Xem tất cả', href: '#viec' }) : null));
  } catch (e) { console.error(e); return null; }
}

function theKhoi() {
  const the = h('div', { class: 'vc-khoi-the' });
  const chon = async (k) => {
    if (!await thu(() => S.db.datKhoi(null, k))) return;
    datKhoiTV([{ ma: S.toi.ma, khoi_rieng: k }]);
    dat(the, h('div', { class: 'vc-khoi-tieu' }, 'Cảm ơn bạn. Đã ghi khối ' + tenKhoi(k) + '.'),
      h('p', { class: 'chu-nho' }, 'Đổi lại bất cứ lúc nào ở Lịch bận của tôi.'));
  };
  return dat(the, h('div', { class: 'vc-khoi-tieu' }, 'Bạn đang học năm mấy?'),
    h('p', { class: 'chu-nho' }, 'Để người điều phối xếp việc tránh tuần thi của bạn.'),
    h('div', { class: 'vc-chips' }, KHOI.map(k => h('button', { class: 'vien', type: 'button', onclick: () => chon(k) }, tenKhoi(k)))));
}

/* ======================================================================
   #viec
   ====================================================================== */
export async function tuyenViec(vung, con) {
  const [a, b] = con, [id, q] = String(a || '').split('?');
  if (!id) return manDs(vung);
  if (id === 'moi') return manBieuMau(vung, null, new URLSearchParams(q || '').get('nguoi'));
  if (b === 'sua') return manBieuMau(vung, id);
  return manChiTiet(vung, id);
}

async function manDs(vung) {
  const lui = thanhNho('Việc của tôi', '#hom-nay', 'Hôm nay');
  const pc = await S.db.phanCongCuaToi();
  if (!pc) return dat(vung, lui, rong('Phần này dành cho thành viên đang sinh hoạt trong CLB.'));
  const hn = homNay(), lam = pc.viec.filter(x => x.vai === 'lam'), duyet = pc.viec.filter(x => x.vai === 'duyet');
  dat(vung, lui,
    pc.dieu_phoi ? h('div', { class: 'hang-nut nho vc-hang' },
      h('a', { class: 'nut nho', href: '#viec/moi' }, 'Giao việc'), h('a', { class: 'nut phu nho', href: '#dieu-phoi' }, 'Lịch tuần & phân công')) : null,
    duyet.length ? nhom('Chờ bạn nghiệm thu · ' + duyet.length, duyet.map(x => dongViec(x.viec, 'duyet', hn))) : null,
    lam.length ? nhom('Đang làm · ' + lam.length, lam.map(x => dongViec(x.viec, 'lam', hn))) : null,
    lam.length || duyet.length ? null : rong('Bạn chưa có việc nào. Khi được giao việc, bạn sẽ thấy ở đây và ở trang Hôm nay.'),
    nhom(null, dong({ tieu: 'Lịch bận của tôi', phu: 'Thi, trực, lâm sàng, để người điều phối xếp việc tránh tuần bận', href: '#lich-ban' })));
}

/* ---------- Chi tiết ---------- */
const LOAI_CN = { tao: 'Giao việc', sua: 'Sửa việc', nhan: 'Nhận việc', bao_ban: 'Báo bận', cap_nhat: 'Cập nhật', gui_duyet: 'Gửi nghiệm thu', duyet: 'Nghiệm thu', tra_lai: 'Trả lại sửa', huy: 'Hủy việc', mo_lai: 'Mở lại' };

async function manChiTiet(vung, id) {
  let v;
  try { v = await S.db.xemViec(id); }
  catch (e) { return dat(vung, thanhNho('Việc', '#viec', 'Việc'), rong(e.message || 'Không tìm thấy việc này.')); }
  const ct = v.chuong_trinh_ten || null;
  const hn = homNay(), moRoi = viecMo(v), toi = v.nguoi.find(n => n.id === S.toi.id);
  const lai = () => manChiTiet(vung, id);
  const lamViec = async (loai, nd, td, tc) => (await thu(() => S.db.thaoTacViec(id, loai, nd, td), tc)) ? (lai(), true) : false;

  const nut = [];
  if (v.la_nguoi_lam && moRoi) {
    if (!toi || !toi.nhan_luc) nut.push(h('button', { class: 'nut', type: 'button', onclick: () => lamViec('nhan', null, null, 'Đã nhận việc') }, 'Nhận việc'));
    nut.push(
      h('button', { class: 'nut phu', type: 'button', onclick: () => sheetGhi({ tieuDe: 'Báo bận', nhan: 'Lý do bận', goiY: 'Ví dụ: tuần này thi Nội, xin dời hạn sang thứ Sáu.', batBuoc: true, toiDa: 300, nut: 'Gửi báo bận', xong: (nd) => lamViec('bao_ban', nd, null, 'Đã báo bận') }) }, 'Báo bận'),
      h('button', { class: 'nut phu', type: 'button', onclick: () => sheetGhi({ tieuDe: 'Cập nhật', nhan: 'Nội dung (không bắt buộc)', goiY: 'Đã làm gì, còn vướng gì.', tien: Math.round((v.tien_do || 0) / 10) * 10, nut: 'Lưu cập nhật', xong: (nd, td) => lamViec('cap_nhat', nd || null, td, 'Đã cập nhật') }) }, 'Cập nhật'),
      h('button', { class: 'nut', type: 'button', onclick: () => sheetGhi({ tieuDe: 'Gửi nghiệm thu', nhan: 'Ghi chú cho người nghiệm thu (không bắt buộc)', goiY: 'Tệp ở đâu, điều cần xem kỹ.', nut: 'Gửi nghiệm thu', xong: (nd) => lamViec('gui_duyet', nd || null, null, 'Đã gửi nghiệm thu') }) }, 'Gửi nghiệm thu'));
  }
  if (v.la_nguoi_duyet && v.trang_thai === 'duyet') {
    nut.push(
      h('button', { class: 'nut', type: 'button', onclick: () => lamViec('duyet', null, null, 'Đã nghiệm thu. Minh chứng đã vào hồ sơ người làm.') }, 'Nghiệm thu'),
      h('button', { class: 'nut phu', type: 'button', onclick: () => sheetGhi({ tieuDe: 'Trả lại sửa', nhan: 'Điều cần sửa', goiY: 'Nói rõ chỗ nào, sửa thế nào.', batBuoc: true, toiDa: 1000, nut: 'Trả lại', xong: (nd) => lamViec('tra_lai', nd, null, 'Đã trả lại để sửa') }) }, 'Trả lại sửa'));
  }
  if (v.dieu_phoi) {
    nut.push(h('a', { class: 'nut phu', href: `#viec/${id}/sua` }, 'Sửa'));
    if (v.trang_thai === 'xong' || v.trang_thai === 'huy') nut.push(h('button', { class: 'nut phu', type: 'button', onclick: () => lamViec('mo_lai', null, null, 'Đã mở lại việc') }, 'Mở lại'));
    else nut.push(h('button', { class: 'nut nguy', type: 'button', onclick: async () => {
      if (await xacNhan({ tieuDe: 'Hủy việc này?', chu: `“${v.tieu_de}” chuyển sang Đã hủy. Mở lại được sau.`, nut: 'Hủy việc', nguy: true })) lamViec('huy', null, null, 'Đã hủy việc');
    } }, 'Hủy việc'));
  }

  const nguoiLam = v.nguoi.length ? v.nguoi.map(n => dong({
    tieu: tenDep(n.ho_ten), muiTen: false,
    phu: noi(n.chinh ? 'Làm chính' : 'Làm phụ', n.nhan_luc ? 'nhận ' + ngayGio(n.nhan_luc) : 'chưa nhận',
      n.co_bao_ban ? h('span', { class: 'vc-tre' }, 'Báo bận' + (n.bao_ban ? ': ' + n.bao_ban : '')) : null)
  })) : dong({ tieu: 'Chưa có người nhận', muiTen: false, phu: 'Người điều phối sẽ giao người làm.' });
  const thongTin = (nhan, gt) => dong({ tieu: nhan, sau: gt, muiTen: false });

  dat(vung, thanhNho(v.tieu_de, '#viec', 'Việc'),
    h('h2', { class: 'vc-tieu' }, v.tieu_de),
    h('div', { class: 'vc-nhan-hang' }, nhanTT(v), ct ? h('span', { class: 'the-nhan' }, ct) : null, treHan(v, hn) ? h('span', { class: 'the-nhan vang' }, 'Trễ hạn') : null),
    v.trang_thai === 'dang' || v.trang_thai === 'duyet' ? h('div', { class: 'vc-tien', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': v.tien_do || 0, 'aria-label': 'Tiến độ' },
      h('i', { style: `width:${v.tien_do || 0}%` }), h('span', null, (v.tien_do || 0) + '%')) : null,
    nut.length ? h('div', { class: 'hang-nut vc-hanh' }, nut) : null,
    nhom('Thông tin',
      thongTin('Hạn', h('span', { class: 'vc-gt' }, thuNgay(v.han), treHan(v, hn) ? h('span', { class: 'vc-tre' }, ' · trễ ' + cachNgay(v.han, hn) + ' ngày') : null)),
      v.ban ? thongTin('Ban', v.ban) : null,
      thongTin('Người nghiệm thu', tenDep(v.nguoi_duyet_ten || '') || '–'),
      thongTin('Giao bởi', tenDep(v.tao_boi_ten || '') || '–')),
    nhom('Người làm · ' + v.nguoi.length, nguoiLam),
    v.mo_ta ? nhom('Mô tả', h('div', { class: 'vc-mo-ta' }, v.mo_ta.split(/\n+/).map(p => h('p', null, p)))) : null,
    v.trang_thai === 'xong' && v.nguoi.length ? h('p', { class: 'chu-nho' }, 'Đã lưu minh chứng vào Hồ sơ năng lực của ' + v.nguoi.map(n => tenDep(n.ho_ten)).join(', ') + '.') : null,
    v.diem_cong && (v.diem_cong.length || (v.cho_diem_duoc && v.trang_thai === 'xong'))
      ? nhom(h('span', { style: 'display:contents' }, 'Điểm cộng', v.cho_diem_duoc && v.trang_thai === 'xong' && v.nguoi.length
          ? h('button', { class: 'nut-chu', type: 'button', onclick: () => moChoDiem({ nguoi: v.nguoi, viecId: id, lyDo: 'Hoàn thành tốt: ' + v.tieu_de, sau: lai }) }, 'Cho điểm') : null),
        v.diem_cong.length ? v.diem_cong.map(d => dong({ tieu: tenDep(d.ho_ten), phu: noi(d.ly_do, ngayGio(d.luc)), sau: h('span', { class: 'the-nhan dat' }, '+' + soDiem(d.diem)), muiTen: false }))
          : dong({ tieu: 'Chưa có điểm cộng', phu: 'Quản trị và Ban cố vấn cho điểm cộng cá nhân; điểm cộng vào điểm nhà.', muiTen: false }))
      : null,
    v.cap_nhat ? nhom('Cập nhật', v.cap_nhat.length ? v.cap_nhat.map(c => h('div', { class: 'vc-cn' },
      h('div', { class: 'vc-cn-dau' }, h('b', null, LOAI_CN[c.loai] || c.loai), ' · ', tenDep(c.nguoi_ten || ''), h('span', { class: 'vc-gio' }, ngayGio(c.luc))),
      c.noi_dung ? h('p', null, c.noi_dung) : null,
      c.tien_do !== null && c.tien_do !== undefined ? h('div', { class: 'chu-nho' }, 'Tiến độ ' + c.tien_do + '%') : null)) : rong('Chưa có cập nhật.')) : null);
}

const soDiem = (x) => String(Number(x)).replace('.', ',');

/** Sheet cho điểm cộng (quản trị, Ban cố vấn). nguoi: [{id, ho_ten}]; viecId: gắn một việc đã nghiệm thu hoặc null.
    Dùng ở chi tiết việc và ở Hồ sơ năng lực của một thành viên (v-hoso.js). */
export function moChoDiem({ nguoi, viecId, lyDo = '', sau }) {
  const chon = new Set(nguoi.length === 1 ? [nguoi[0].id] : []);
  let diem = 1, ly = lyDo;
  const gui = h('button', { class: 'nut day', type: 'submit' }, 'Cho điểm');
  const s = moSheet({
    tieuDe: 'Cho điểm cộng', noiDung: h('form', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (!chon.size) return toast('Chọn người nhận điểm.', true);
        if (!(diem >= 0.5 && diem <= 20 && diem * 2 === Math.round(diem * 2))) return toast('Điểm cộng từ 0,5 đến 20, bước 0,5.', true);
        if (!ly.trim()) return toast('Ghi lý do cho điểm.', true);
        gui.disabled = true;
        for (const tv of chon) if (await thu(() => S.db.choDiemCong(tv, diem, ly.trim(), viecId)) === false) { gui.disabled = false; return; }
        toast('Đã cho điểm cộng'); s.dong(); if (sau) sau();
      }
    },
      nguoi.length > 1 ? [h('div', { class: 'nhan-nhom' }, 'Người nhận'), h('div', { class: 'vc-chips vc-pad' }, nguoi.map(n => h('button', {
        class: 'vien', type: 'button', 'aria-pressed': String(chon.has(n.id)),
        onclick: (e) => { if (chon.has(n.id)) chon.delete(n.id); else chon.add(n.id); e.currentTarget.setAttribute('aria-pressed', String(chon.has(n.id))); }
      }, tenDep(n.ho_ten))))] : h('p', { class: 'chu-nho' }, 'Cho ' + tenDep(nguoi[0].ho_ten)),
      h('div', { class: 'nhom' },
        oNhap('Số điểm (0,5 đến 20)', { type: 'number', min: 0.5, max: 20, step: 0.5, value: diem, inputmode: 'decimal', oninput: (e) => { diem = Number(String(e.target.value).replace(',', '.')); } }),
        oNhap('Lý do', { the: 'textarea', rows: 2, maxlength: 300, value: ly, placeholder: 'Ví dụ: hoàn thành sớm, chất lượng tốt', oninput: (e) => { ly = e.target.value; } })),
      h('p', { class: 'chu-nho', style: 'margin:-6px 0 14px' }, 'Điểm cộng ghi vào hồ sơ người nhận và cộng vào điểm nhà của bạn ấy (Ban cố vấn và Junior chưa xếp nhà chỉ ghi vào hồ sơ).'),
      gui)
  });
  return s;
}

/** Sheet ghi một đoạn chữ (và tiến độ nếu có `tien`). xong(nd, td) trả true khi đã lưu. */
function sheetGhi({ tieuDe, nhan, goiY, batBuoc, toiDa = 1000, tien, nut, xong }) {
  let nd = '', td = tien;
  const so = tien === undefined ? null : h('b', null, td + '%');
  const gui = h('button', { class: 'nut day', type: 'submit' }, nut);
  const s = moSheet({
    tieuDe, noiDung: h('form', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (batBuoc && !nd.trim()) return toast('Ghi nội dung trước khi gửi.', true);
        gui.disabled = true;
        if (await xong(nd.trim(), td)) s.dong(); else gui.disabled = false;
      }
    },
      h('div', { class: 'nhom' }, oNhap(nhan, { the: 'textarea', rows: 4, maxlength: toiDa, placeholder: goiY, oninput: (e) => { nd = e.target.value; } })),
      so ? h('div', { class: 'nhom' }, h('label', { class: 'o' }, h('span', null, 'Tiến độ ', so),
        h('input', { type: 'range', min: 0, max: 100, step: 10, value: td, oninput: (e) => { td = Number(e.target.value); so.textContent = td + '%'; } }))) : null,
      gui)
  });
  return s;
}

/* ---------- Giao việc, sửa việc ---------- */
/** Cảnh báo cho một phép giao việc: thi sát hạn, đang giữ từ 3 việc, bận đúng ngày hạn. `goc` là người đã giữ việc này (sửa việc). */
export function canhBao(du, han, nguoi, goc = new Set()) {
  const kq = { thi: [], tai: [], ban: [] };
  if (!nguoi.length) return kq;
  const ten = (id) => tenDep((du._nguoi.get(id) || {}).ho_ten || '');
  if (ISO.test(han || '')) {
    xungThi(du, { han, nguoi, trang_thai: 'chua' }).forEach(x => kq.thi.push({ id: x.nguoi.id, ten: ten(x.nguoi.id), ngay: x.ngay, mon: x.ten }));
    const daThi = new Set(kq.thi.map(x => x.id));
    for (const a of nguoi) {
      const p = du._nguoi.get(a.id);
      if (!p || daThi.has(a.id)) continue;
      const loai = [...new Set([0, 1, 2].map(ca => banChinh(du, p, han, ca)).filter(Boolean).map(l => LOAI_BAN[l.loai]))];
      if (loai.length) kq.ban.push({ id: a.id, ten: ten(a.id), loai });
    }
  }
  for (const a of nguoi) {
    const p = du._nguoi.get(a.id), so = p ? (p.so_viec || 0) - (goc.has(a.id) ? 1 : 0) : 0;
    if (so >= 3) kq.tai.push({ id: a.id, ten: ten(a.id), so });
  }
  return kq;
}

/** Tối đa n người chưa chọn, không thi trong ±2 ngày quanh hạn, ít việc nhất. */
export function goiYRanh(du, han, nguoi, n = 5) {
  if (!ISO.test(han || '')) return [];
  const chon = new Set(nguoi.map(x => x.id));
  const khongThi = (p) => ![-2, -1, 0, 1, 2].some(k => [0, 1, 2].some(ca => banCua(du, p, congNgay(han, k), ca).some(l => l.loai === 'thi')));
  return du.nguoi.filter(p => p.ho_ten && !chon.has(p.id) && khongThi(p))
    .sort((a, b) => (a.so_viec || 0) - (b.so_viec || 0) || tenDep(a.ho_ten).localeCompare(tenDep(b.ho_ten), 'vi')).slice(0, n);
}

async function manBieuMau(vung, id, nguoiSan) {
  const hn = homNay(), lui = thanhNho(id ? 'Sửa việc' : 'Giao việc', id ? '#viec/' + id : '#viec', 'Việc');
  let v = null;
  if (id) { try { v = await S.db.xemViec(id); } catch (e) { return dat(vung, lui, rong(e.message || 'Không tìm thấy việc này.')); } }
  const lay = (tu, den) => S.db.tongQuan(tu, den).then(chuanBi);
  const xa = v && (v.han < congNgay(hn, -5) || v.han > congNgay(hn, 53));
  let du = await lay(...(xa ? [congNgay(v.han, -28), congNgay(v.han, 28)] : [congNgay(hn, -7), congNgay(hn, 55)]));
  if (!du.dieu_phoi) return dat(vung, lui, rong('Chỉ người điều phối (quản trị và những người quản trị chọn) giao hoặc sửa việc. Muốn nhờ giao việc, nhắn người điều phối.'));

  const st = {
    tieu: v ? v.tieu_de : '', moTa: v ? v.mo_ta || '' : '', ct: v ? v.chuong_trinh_id || '' : '', ban: v ? v.ban || '' : '',
    han: v ? v.han : '', duyet: v ? v.nguoi_duyet_rieng || '' : '', nguoi: v ? v.nguoi.map(n => ({ id: n.id, chinh: n.chinh })) : []
  };
  const goc = new Set(v && viecMo(v) ? v.nguoi.map(n => n.id) : []), tenCu = new Map(v ? v.nguoi.map(n => [n.id, n.ho_ten]) : []);
  if (nguoiSan && !st.nguoi.length && du._nguoi.has(nguoiSan)) st.nguoi.push({ id: nguoiSan, chinh: true });
  const ten = (i) => tenDep((du._nguoi.get(i) || {}).ho_ten || tenCu.get(i) || '?');
  const mo = (p) => [p.khoi && p.khoi !== '?' ? tenKhoi(p.khoi) : null, p.nha, (p.so_viec || 0) + ' việc'].filter(Boolean).join(' · ');

  let dangNap = 0;
  const napQuanh = async (han) => {   // hạn nằm ngoài khoảng đã nạp thì nạp lại quanh hạn (tối đa 63 ngày)
    if (!ISO.test(han) || han < '2020-01-01' || han > '2099-12-31' || (congNgay(han, -2) >= du.tu && congNgay(han, 2) <= du.den)) return;
    const k = ++dangNap, moi = await lay(congNgay(han, -28), congNgay(han, 28)).catch(() => null);
    if (moi && k === dangNap) du = moi;
  };

  const chipEl = h('div', { class: 'vc-chip-hang' }), kqEl = h('div'), canhBaoEl = h('div'), goiYEl = h('div');
  const veTat = () => { veChip(); veCanhBao(); veGoiY(); };
  const them = (i) => { if (!st.nguoi.some(x => x.id === i)) st.nguoi.push({ id: i, chinh: !st.nguoi.length }); veTat(); veKq(''); tim.value = ''; };
  const bo = (i) => { st.nguoi = st.nguoi.filter(x => x.id !== i); if (st.nguoi.length && !st.nguoi.some(x => x.chinh)) st.nguoi[0].chinh = true; veTat(); };
  function veChip() {
    dat(chipEl, st.nguoi.length ? st.nguoi.map(x => h('span', { class: 'vc-chip' + (x.chinh ? ' chinh' : '') },
      h('button', { class: 'vc-chip-ten', type: 'button', title: 'Bấm để đổi giữa làm chính và làm phụ', 'aria-pressed': String(x.chinh), onclick: () => { x.chinh = !x.chinh; veChip(); } }, h('i', null, x.chinh ? 'Chính' : 'Phụ'), ten(x.id)),
      h('button', { class: 'vc-chip-bo', type: 'button', 'aria-label': 'Bỏ ' + ten(x.id), onclick: () => bo(x.id) }, '×')))
      : h('p', { class: 'chu-nho' }, 'Chưa chọn người nhận. Việc chưa có người nhận hiện ở mục “Chưa có người nhận” trong Bảng điều phối.'));
  }
  function veKq(q) {
    const k = boDau(q).trim(), chon = new Set(st.nguoi.map(x => x.id));
    const ds = k ? du.nguoi.filter(p => p.ho_ten && !chon.has(p.id) && boDau(p.ho_ten).includes(k)).slice(0, 6) : [];
    dat(kqEl, ds.length ? h('div', { class: 'vc-kq' }, ds.map(p => h('button', { class: 'vc-kq-dong', type: 'button', onclick: () => them(p.id) },
      h('span', null, tenDep(p.ho_ten)), h('small', null, mo(p)), h('b', null, 'Thêm')))) : k ? h('p', { class: 'chu-nho' }, 'Không thấy bạn nào khớp.') : null);
  }
  function veCanhBao() {
    const c = canhBao(du, st.han, st.nguoi, goc), ds = (a, f) => a.map(f).join('; ');
    dat(canhBaoEl,
      c.thi.length ? h('div', { class: 'vc-hop do', role: 'alert' }, h('b', null, 'Hạn sát lịch thi. '),
        ds(c.thi, x => `${x.ten} có lịch “${x.mon}” (${thuNgay(x.ngay)})`) + '. Cân nhắc dời hạn hoặc đổi người.') : null,
      c.tai.length ? h('div', { class: 'vc-hop cam' }, h('b', null, 'Đang giữ nhiều việc. '), ds(c.tai, x => `${x.ten} giữ ${x.so} việc`) + '.') : null,
      c.ban.length ? h('p', { class: 'chu-nho vc-ban-ngay' }, 'Bận đúng ngày hạn: ' + ds(c.ban, x => `${x.ten} (${x.loai.join(', ').toLowerCase()})`) + '.') : null);
  }
  function veGoiY() {
    const ds = st.nguoi.length || st.han ? goiYRanh(du, st.han, st.nguoi) : [];
    dat(goiYEl, ds.length ? [h('div', { class: 'nhan-nhom' }, 'Rảnh hơn quanh hạn'),
      h('div', { class: 'nhom' }, ds.map(p => dong({ tieu: tenDep(p.ho_ten), phu: 'Không thi trong 2 ngày quanh hạn · ' + mo(p), sau: h('span', { class: 'the-nhan dat' }, 'Thêm'), onclick: () => them(p.id), muiTen: false })))] : null);
  }
  const tim = h('input', { class: 'tim', type: 'search', placeholder: 'Tìm tên thành viên để thêm', 'aria-label': 'Tìm người nhận', oninput: (e) => veKq(e.target.value) });

  const luu = h('button', { class: 'nut day', type: 'submit' }, id ? 'Lưu thay đổi' : 'Giao việc');
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      if (!st.tieu.trim()) return toast('Nhập tên việc.', true);
      if (!ISO.test(st.han)) return toast('Chọn hạn.', true);
      luu.disabled = true;
      const kq = await thu(() => S.db.luuViec(id, {
        tieu_de: st.tieu.trim(), mo_ta: st.moTa.trim() || null, chuong_trinh_id: st.ct || null, ban: st.ban.trim() || null, han: st.han,
        nguoi_duyet: st.duyet || null, nguoi: st.nguoi.map(x => ({ id: x.id, chinh: x.chinh }))
      }), 'Đã lưu việc');
      if (kq === false) { luu.disabled = false; return; }
      location.hash = '#viec/' + (kq === true ? id : kq);
    }
  },
    nhom(null,
      oNhap('Tên việc', { value: st.tieu, maxlength: 200, required: true, placeholder: 'Ví dụ: In tài liệu lý thuyết', oninput: (e) => { st.tieu = e.target.value; } }),
      oNhap('Mô tả', { the: 'textarea', rows: 3, value: st.moTa, maxlength: 2000, placeholder: 'Làm gì, đến mức nào là xong', oninput: (e) => { st.moTa = e.target.value; } }),
      oChon('Chương trình', [['', 'Không thuộc chương trình'], ...du.chuong_trinh.map(c => [c.id, c.ten])], st.ct, { onchange: (e) => { st.ct = e.target.value; } }),
      oNhap('Ban', { value: st.ban, list: 'vc-ban', maxlength: 80, placeholder: 'Chọn gợi ý hoặc tự gõ', oninput: (e) => { st.ban = e.target.value; } }),
      h('datalist', { id: 'vc-ban' }, BAN_GOI_Y.map(b => h('option', { value: b }))),
      oNhap('Hạn', { type: 'date', value: st.han, required: true, onchange: async (e) => { st.han = e.target.value; await napQuanh(st.han); veCanhBao(); veGoiY(); } }),
      oChon('Người nghiệm thu', [['', 'Người giao việc'], ...du.nguoi.filter(p => p.ho_ten).sort((a, b) => tenDep(a.ho_ten).localeCompare(tenDep(b.ho_ten), 'vi')).map(p => [p.id, tenDep(p.ho_ten)])], st.duyet, { onchange: (e) => { st.duyet = e.target.value; } })),
    h('div', { class: 'nhan-nhom' }, 'Người nhận · người đầu là người làm chính'),
    h('div', { class: 'nhom vc-nguoi' }, tim, kqEl, chipEl),
    canhBaoEl, goiYEl, luu);
  dat(vung, lui, form);
  veTat(); veKq('');
  if (st.han) napQuanh(st.han).then(() => { veCanhBao(); veGoiY(); });
}

/* ======================================================================
   #lich-ban
   ====================================================================== */
const NGAN = { thi: 'Thi', truc: 'Trực', lam_sang: 'LS', rieng: 'Riêng', ban: 'Bận' };
const THU_CHIP = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/** Gộp các dòng đã trải ngày về một mục theo id: ngày đầu, ngày cuối, số buổi, các thứ trong tuần. */
function gomLich(du, loc) {
  const m = new Map();
  du.lich.filter(l => l.id && loc(l)).forEach(l => {
    let g = m.get(l.id);
    if (!g) { g = { id: l.id, loai: l.loai, tieu_de: l.tieu_de, ghi_chu: l.ghi_chu, khoi: l.khoi, nguoi_nhap: l.nguoi_nhap, ca: l.ca, lap: l.lap, sua_duoc: l.sua_duoc, ngay: l.ngay, cuoi: l.ngay, so: 0, thu: new Set() }; m.set(l.id, g); }
    g.so++; g.thu.add(thuISO(l.ngay));
    if (l.ngay < g.ngay) g.ngay = l.ngay;
    if (l.ngay > g.cuoi) g.cuoi = l.ngay;
    // Ngày gốc và quy tắc lặp từ máy chủ, để form sửa không cắt lịch lặp theo khoảng đang xem.
    if (l.ngay_bd) { g.bd = l.ngay_bd; g.den = l.lap_den; g.thuGoc = l.lap_thu; }
  });
  return [...m.values()].sort((a, b) => a.ngay.localeCompare(b.ngay));
}

export async function manLichBan(vung) {
  const lui = thanhNho('Lịch bận của tôi');
  const hn = homNay(), t2 = dauTuan(hn);
  let pc = await S.db.phanCongCuaToi();
  if (!pc) return dat(vung, lui, rong('Phần này dành cho thành viên đang sinh hoạt trong CLB.'));
  const lay = (tu) => S.db.tongQuan(tu, congNgay(tu, 62)).then(chuanBi);
  let du = await lay(t2), tuan = t2, duTuan = du;
  const luoiEl = h('div');

  const lai = async () => { [pc, du] = await Promise.all([S.db.phanCongCuaToi(), lay(t2)]); duTuan = du; if (tuan < du.tu || congNgay(tuan, 6) > du.den) tuan = t2; ve(); };
  const doiTuan = async (t) => {
    tuan = t;
    if (tuan < du.tu || congNgay(tuan, 6) > du.den) { try { duTuan = await lay(tuan); } catch (e) { return toast(e.message, true); } } else duTuan = du;
    veLuoi();
  };
  const doiKhoi = async (k) => { if (k !== pc.khoi && await thu(() => S.db.datKhoi(null, k), 'Đã đổi khối')) { datKhoiTV([{ ma: S.toi.ma, khoi_rieng: k }]); lai(); } };

  function veLuoi() {
    const d = duTuan, p = d.toi_nguoi, ngay = Array.from({ length: 7 }, (_, i) => congNgay(tuan, i));
    const viec = d.viec.filter(v => (viecMo(v) || v.trang_thai === 'duyet') && v.nguoi.some(n => n.id === d.toi));
    const o = (iso, ca) => {
      const b = p ? banChinh(d, p, iso, ca) : null, clb = d.buoi.filter(x => giaTriNgay(x.bat_dau) === iso && caCuaGio(x.bat_dau) === ca);
      const han = ca === 2 ? viec.filter(v => v.han === iso) : [];
      const ct = [b ? `${LOAI_BAN[b.loai]}${b.tieu_de ? ': ' + b.tieu_de : ''}` : null, clb.length ? 'Sinh hoạt CLB: ' + clb.map(x => x.ten).join('; ') : null, han.length ? 'Hạn: ' + han.map(v => v.tieu_de).join('; ') : null].filter(Boolean);
      return h('div', { class: 'vc-o' + (iso === hn ? ' nay' : ''), title: ct.join(' | ') || null, 'aria-label': `${thuNgay(iso)}, ${CA[ca]}: ${ct.join(', ') || 'trống'}` },
        b ? h('span', { class: 'vc-ban ' + b.loai }, NGAN[b.loai] || 'Bận') : null,
        clb.length ? h('span', { class: 'vc-clb' }, 'CLB') : null,
        han.length ? h('a', { class: 'vc-han', href: han.length === 1 ? '#viec/' + han[0].id : '#viec', 'aria-label': 'Hạn việc: ' + han.map(v => v.tieu_de).join('; ') }, han.length > 1 ? String(han.length) : null) : null);
    };
    dat(luoiEl,
      h('div', { class: 'vc-tuan-dau' },
        h('button', { class: 'nut-chu', type: 'button', 'aria-label': 'Tuần trước', onclick: () => doiTuan(congNgay(tuan, -7)) }, '‹'),
        h('b', null, `${ngayNgan(ngay[0])} – ${ngayNgan(ngay[6])}/${ngay[6].slice(0, 4)}`),
        h('button', { class: 'nut-chu', type: 'button', 'aria-label': 'Tuần sau', onclick: () => doiTuan(congNgay(tuan, 7)) }, '›'),
        tuan === t2 ? null : h('button', { class: 'nut-chu', type: 'button', onclick: () => doiTuan(t2) }, 'Tuần này')),
      h('div', { class: 'vc-luoi' },
        h('span'), ngay.map(iso => h('span', { class: 'vc-th' + (iso === hn ? ' nay' : '') }, tenThu(iso), h('small', null, ngayNgan(iso)))),
        CA.map((ten, ca) => [h('span', { class: 'vc-ca' }, ten), ngay.map(iso => o(iso, ca))])),
      h('div', { class: 'vc-leg' }, [['thi', 'Thi'], ['truc', 'Trực'], ['lam_sang', 'LS = lâm sàng'], ['rieng', 'Việc riêng']].map(([k, t]) => h('span', null, h('i', { class: 'vc-ban ' + k }), t)),
        h('span', null, h('i', { class: 'vc-clb' }), 'Sinh hoạt CLB'), h('span', null, h('i', { class: 'vc-han' }), 'Hạn việc')));
  }

  function ve() {
    const rieng = gomLich(du, l => l.pham_vi === 'ca_nhan' && l.nguoi === du.toi && l.ngay >= hn).slice(0, 30);
    const khoi = pc.khoi ? gomLich(du, l => l.pham_vi === 'khoi' && l.khoi === pc.khoi && l.ngay >= hn) : [];
    dat(vung, lui,
      nhom('Khối của bạn', dong({ tieu: pc.khoi ? tenKhoi(pc.khoi) : 'Chưa khai khối', phu: 'Khối tự lên lớp ngày 01/09', muiTen: false }),
        h('div', { class: 'vc-chips vc-pad' }, KHOI.map(k => h('button', { class: 'vien', type: 'button', 'aria-pressed': String(pc.khoi === k), onclick: () => doiKhoi(k) }, tenKhoi(k))))),
      h('div', { class: 'nhan-nhom' }, 'Tuần của tôi'), luoiEl,
      h('button', { class: 'nut day', type: 'button', style: 'margin:18px 0 22px', onclick: () => moFormLich({ pham_vi: 'ca_nhan', sau: lai }) }, 'Thêm lịch bận'),
      nhom('Bận sắp tới', rieng.length ? rieng.map(g => dong({
        tieu: [LOAI_BAN[g.loai], g.tieu_de].filter(Boolean).join(' · '),
        phu: noi(thuNgay(g.ngay), cuaCa(g.ca), g.lap ? 'lặp hằng tuần' : null, g.so > 1 ? g.so + ' buổi' : null, g.ghi_chu),
        onclick: g.sua_duoc ? () => moFormLich({ pham_vi: 'ca_nhan', ban: g, sau: lai }) : null, muiTen: g.sua_duoc
      })) : rong('Chưa có lịch bận nào trong 9 tuần tới.')),
      pc.khoi ? [h('div', { class: 'nhan-nhom' }, 'Lịch của khối ' + tenKhoi(pc.khoi)),
        khoi.length ? h('div', { class: 'nhom' }, khoi.map(g => {
          const tat = du._boQua.has(g.id + '|' + du.toi);
          return h('div', { class: 'vc-lk' + (tat ? ' tat' : '') },
            h('div', { class: 'vc-lk-tieu' }, h('b', null, [LOAI_BAN[g.loai], g.tieu_de].filter(Boolean).join(' · ')), tat ? h('span', { class: 'the-nhan' }, 'Đã tắt cho bạn') : null),
            h('div', { class: 'chu-nho' }, noi(thuNgay(g.ngay), cuaCa(g.ca), g.so > 1 ? g.so + ' buổi' : null, g.lap ? 'lặp hằng tuần' : null, g.nguoi_nhap ? 'nhập bởi ' + tenDep(g.nguoi_nhap) : null)),
            h('div', { class: 'vc-lk-nut' },
              h('button', { class: 'nut phu nho', type: 'button', onclick: async () => { if (await thu(() => S.db.boQuaLichKhoi(g.id, !tat), tat ? 'Đã bật lại' : 'Đã tắt cho riêng bạn')) lai(); } }, tat ? 'Bật lại' : 'Tắt cho riêng tôi'),
              g.sua_duoc ? h('button', { class: 'nut phu nho', type: 'button', onclick: () => moFormLich({ pham_vi: 'khoi', khoi: pc.khoi, ban: g, sau: lai }) }, 'Sửa hoặc xóa') : null));
        })) : rong('Chưa có lịch thi hoặc lâm sàng nào của khối trong 9 tuần tới.'),
        h('button', { class: 'nut phu day', type: 'button', style: 'margin-bottom:22px', onclick: () => moFormLich({ pham_vi: 'khoi', khoi: pc.khoi, sau: lai }) }, 'Thêm lịch thi hoặc lâm sàng của khối'),
        h('p', { class: 'chu-nho' }, 'Ai cùng khối cũng thêm được lịch của khối mình. Bạn không theo lịch khối (học lại, khác ngành) thì bấm “Tắt cho riêng tôi”.')]
        : [h('div', { class: 'nhan-nhom' }, 'Lịch của khối'), h('div', { class: 'bang-tin' }, 'Chọn khối ở trên để xem và thêm lịch thi, lâm sàng của khối bạn.')]);
    veLuoi();
  }
  ve();
}

/** Sheet thêm hoặc sửa một lịch bận (pham_vi 'ca_nhan') hay lịch khối (pham_vi 'khoi'). `ban` là mục đã gộp từ gomLich. */
function moFormLich({ pham_vi, khoi, ban, sau }) {
  const sua = !!ban, laKhoi = pham_vi === 'khoi', hn = homNay(), t2 = dauTuan(hn);
  const loaiDs = laKhoi ? [['thi', 'Thi'], ['lam_sang', 'Lâm sàng']] : [['thi', 'Thi riêng'], ['truc', 'Trực'], ['lam_sang', 'Lâm sàng'], ['rieng', 'Việc riêng']];
  const st = {
    loai: ban ? ban.loai : loaiDs[0][0], tieu: ban ? ban.tieu_de || '' : '', ghi: ban ? ban.ghi_chu || '' : '',
    ngay: new Set(ban ? [ban.lap ? ban.bd || ban.ngay : ban.ngay] : []), ca: new Set(ban ? ban.ca : []), tu: '', den_gio: '', lap: !!(ban && ban.lap),
    thu: new Set(ban && ban.lap ? ban.thuGoc || ban.thu : []), den: ban && ban.lap ? ban.den || ban.cuoi : '',
    bd: ban ? congNgay(t2, 35 * Math.max(0, Math.floor(cachNgay(t2, ban.lap ? ban.bd || ban.ngay : ban.ngay) / 35))) : t2
  };
  const dem = () => {   // số ngày sẽ lưu
    if (!st.lap) return st.ngay.size;
    const [d0] = [...st.ngay];
    if (!d0 || !ISO.test(st.den) || st.den < d0 || cachNgay(d0, st.den) > 200) return 0;
    let n = 0; for (let d = d0; d <= st.den; d = congNgay(d, 1)) if (st.thu.has(thuISO(d))) n++;
    return n;
  };
  return moSheet({
    tieuDe: sua ? 'Sửa lịch' : laKhoi ? 'Thêm lịch của khối ' + tenKhoi(khoi) : 'Thêm lịch bận',
    noiDung: (than, dongSheet) => {
      const chon = (iso) => {
        if (st.lap || sua) { st.ngay = new Set([iso]); if (st.lap && !st.thu.size) st.thu.add(thuISO(iso)); }
        else if (st.ngay.has(iso)) st.ngay.delete(iso);
        else if (st.ngay.size >= 31) return toast('Chọn tối đa 31 ngày một lần.', true);
        else st.ngay.add(iso);
        ve();
      };
      const luu = async () => {
        const ds = [...st.ngay].sort();
        if (!ds.length) return toast('Chọn ít nhất một ngày.', true);
        if (!st.ca.size) return toast('Chọn ít nhất một ca.', true);
        if (laKhoi && !st.tieu.trim()) return toast('Nhập tên môn thi hoặc đợt lâm sàng.', true);
        if (st.lap) {
          if (!st.thu.size) return toast('Chọn các thứ lặp trong tuần.', true);
          if (!ISO.test(st.den) || st.den < ds[0]) return toast('Chọn ngày kết thúc lặp, sau ngày bắt đầu.', true);
          if (cachNgay(ds[0], st.den) > 200) return toast('Lặp hằng tuần tối đa 200 ngày.', true);
        }
        const kq = await thu(() => S.db.luuLichBan(ban ? ban.id : null, {
          pham_vi, loai: st.loai, khoi: laKhoi ? khoi : null, tieu_de: st.tieu.trim() || null, ghi_chu: st.ghi.trim() || null,
          ngay_ds: ds, ca: [...st.ca].sort(), lap_den: st.lap ? st.den : null, lap_thu: st.lap ? [...st.thu].sort() : null
        }), 'Đã lưu lịch');
        if (kq !== false) { dongSheet(); sau(); }
      };
      const xoa = async () => {
        if (!await xacNhan({ tieuDe: 'Xóa lịch này?', chu: ban.lap ? 'Lịch lặp hằng tuần bị xóa toàn bộ các buổi.' : 'Không khôi phục được.', nut: 'Xóa', nguy: true })) return;
        if (await thu(() => S.db.xoaLichBan(ban.id), 'Đã xóa lịch')) { dongSheet(); sau(); }
      };
      // Có đủ giờ từ, giờ đến thì app tự chọn ca; người dùng vẫn bấm sửa ca được. Giờ chỉ để chọn ca, không lưu.
      const doiGio = (k, v) => { st[k] = v; if (st.tu && st.den_gio) st.ca = new Set(caTuGio(st.tu, st.den_gio)); ve(); };
      function ve() {
        const chipCa = [0, 1, 2].map(i => h('button', { class: 'vien', type: 'button', 'aria-pressed': String(st.ca.has(i)), onclick: () => { st.ca.has(i) ? st.ca.delete(i) : st.ca.add(i); ve(); } }, CA[i]));
        const quaDem = st.tu && st.den_gio && st.den_gio <= st.tu;
        const ds35 = Array.from({ length: 35 }, (_, i) => congNgay(st.bd, i)), cuoi = ds35[34], so = dem();
        dat(than,
          h('div', { class: 'nhan-nhom' }, 'Loại'),
          h('div', { class: 'vc-chips vc-pad' }, loaiDs.map(([k, t]) => h('button', { class: 'vien', type: 'button', 'aria-pressed': String(st.loai === k), onclick: () => { st.loai = k; ve(); } }, t))),
          laKhoi ? nhom(null, oNhap('Tên môn thi hoặc đợt lâm sàng', { value: st.tieu, maxlength: 80, placeholder: 'Ví dụ: Thi Nội', oninput: (e) => { st.tieu = e.target.value; } })) : null,
          h('div', { class: 'nhan-nhom' }, st.lap ? 'Ngày bắt đầu' : sua ? 'Ngày' : 'Chọn các ngày'),
          h('div', { class: 'vc-thang' },
            h('div', { class: 'vc-thang-dau' },
              h('button', { class: 'nut-chu', type: 'button', 'aria-label': '5 tuần trước', disabled: st.bd <= t2, onclick: () => { st.bd = congNgay(st.bd, -35); ve(); } }, '‹'),
              h('b', null, `${ngayNgan(st.bd)} – ${ngayNgan(cuoi)}/${cuoi.slice(0, 4)}`),
              h('button', { class: 'nut-chu', type: 'button', 'aria-label': '5 tuần sau', onclick: () => { st.bd = congNgay(st.bd, 35); ve(); } }, '›')),
            h('div', { class: 'vc-thang-luoi' }, THU_CHIP.map(t => h('span', { class: 'vc-th' }, t)),
              ds35.map(iso => h('button', { class: 'vc-ngay' + (iso === hn ? ' nay' : ''), type: 'button', 'aria-pressed': String(st.ngay.has(iso)), disabled: iso < hn, title: thuNgay(iso), onclick: () => chon(iso) },
                String(Number(iso.slice(8))), iso.slice(8) === '01' || iso === ds35[0] ? h('small', null, '/' + Number(iso.slice(5, 7))) : null)))),
          nhom('Giờ (app tự chọn ca)', oNhap('Từ', { type: 'time', value: st.tu, onchange: (e) => doiGio('tu', e.target.value) }),
            oNhap('Đến', { type: 'time', value: st.den_gio, onchange: (e) => doiGio('den_gio', e.target.value) })),
          quaDem ? h('p', { class: 'chu-nho', style: 'margin:-10px 0 12px' }, 'Qua đêm: phần sau 0 giờ thuộc ngày hôm sau. Cần thì thêm một lịch cho ngày đó, ca Sáng.') : null,
          h('div', { class: 'nhan-nhom' }, 'Ca (chọn nhiều)'), h('div', { class: 'vc-chips vc-pad' }, chipCa),
          nhom(null, oBat('Lặp hằng tuần', { checked: st.lap, onchange: (e) => {
            st.lap = e.target.checked;
            if (st.lap) { const d0 = [...st.ngay].sort()[0]; st.ngay = new Set(d0 ? [d0] : []); if (d0 && !st.thu.size) st.thu.add(thuISO(d0)); }
            ve();
          } })),
          st.lap ? [h('div', { class: 'vc-chips vc-pad' }, THU_CHIP.map((t, i) => h('button', { class: 'vien', type: 'button', 'aria-label': 'Thứ lặp ' + t, 'aria-pressed': String(st.thu.has(i + 1)), onclick: () => { st.thu.has(i + 1) ? st.thu.delete(i + 1) : st.thu.add(i + 1); ve(); } }, t))),
            nhom(null, oNhap('Lặp đến ngày (tối đa 200 ngày)', { type: 'date', value: st.den, min: [...st.ngay][0] || hn, onchange: (e) => { st.den = e.target.value; ve(); } }))] : null,
          nhom(null, oNhap('Ghi chú', { the: 'textarea', rows: 2, value: st.ghi, maxlength: 300, placeholder: laKhoi ? 'Phòng thi, giờ, ghi chú cho khối' : 'Ví dụ: trực khoa Ngoại tổng quát', oninput: (e) => { st.ghi = e.target.value; } })),
          h('p', { class: 'chu-nho', style: 'margin:-10px 0 16px' }, laKhoi ? 'Lịch này hiện cho các bạn cùng khối và người điều phối.'
            : 'Chỉ mình bạn thấy ghi chú. Người điều phối thấy loại bận, các bạn khác chỉ thấy “Bận”.'),
          h('button', { class: 'nut day', type: 'button', onclick: luu }, so ? `Lưu ${so} ngày` : 'Lưu'),
          sua ? h('button', { class: 'nut nguy day', type: 'button', style: 'margin-top:10px', onclick: xoa }, 'Xóa lịch này') : null);
      }
      ve();
    }
  });
}
