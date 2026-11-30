// Lịch tuần & phân công (đặc tả mục 4): A lịch tuần, B người × ngày, C bảng điều phối, cộng #dieu-phoi/chuong-trinh và #dieu-phoi/nguoi.
// Dữ liệu một lần mỗi tuần (tongQuan 5 tuần); bật tắt chip chỉ vẽ lại, không gọi máy chủ.
import { h, dat, dong, oNhap, oBat, moSheet, xacNhan, thu, toast, rong, dangTai, tenDep, phanDoan, gio, giaTriNgay } from './ui.js';
import { S } from './state.js';
import { thanhNho } from './v-quanly.js';
import { KHOI, CHUA_KHOI, tenKhoi, CA, LOAI_BAN, UU_TIEN, TT_VIEC, MAU_CT, homNay, congNgay, cachNgay, thuISO, dauTuan, tenThu, ngayNgan, thuNgay, tuanCua,
  caCuaGio, chuanBi, lichNgay, mauCT, banCua, conRanh, viecMo, treHan, xungThi, quaTai, tinNhacZalo } from './phan-cong-chung.js';

/* ---------- Tiện ích nhỏ ---------- */
const doc = (kho, k, mac) => { try { const v = JSON.parse(kho.getItem(k)); return v ?? mac; } catch (_) { return mac; } };
const ghi = (kho, k, v) => { try { kho.setItem(k, JSON.stringify(v)); } catch (_) {} };
const tenTuan = (t) => `${ngayNgan(t)} – ${ngayNgan(congNgay(t, 6))}/${congNgay(t, 6).slice(0, 4)}`;
const chuDau = (s) => (tenDep(s).split(/\s+/).pop() || '?')[0].toUpperCase();
const ctTen = (du, id) => ((du._ct.get(id) || {}).ten) || 'Không thuộc chương trình';
const DANH_KHOI = [...KHOI, CHUA_KHOI];
const KY = { thi: 'Thi', truc: 'Trực', lam_sang: 'LS', rieng: 'Riêng', ban: 'Bận' };
const TEN_MAU = { xanh: 'Xanh lá', lam: 'Xanh lam', tim: 'Tím', cam: 'Cam', hong: 'Hồng', xam: 'Xám' };
const diDen = (hash) => () => { location.hash = hash; };
const tag = (du, id) => h('span', { class: 'dp-ct', style: '--c:' + (id ? mauCT(du, id) : 'var(--chu-3)') }, ctTen(du, id));
const sapTen = (ds) => ds.slice().sort((a, b) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi'));
/** Gộp các ngày liền nhau thành đoạn [từ, đến]. */
function gopNgay(ds) {
  const kq = [];
  for (const d of [...new Set(ds)].sort()) { const cu = kq[kq.length - 1]; if (cu && cachNgay(cu[1], d) <= 1) cu[1] = d; else kq.push([d, d]); }
  return kq;
}
const viecHien = (x) => x.du.viec.filter(v => !v.chuong_trinh_id || !x.tat.has('ct:' + v.chuong_trinh_id));
const tenCa = (ca) => ca.map(c => CA[c]).join(', ');

/* ---------- Cửa vào ---------- */
export async function manDieuPhoi(vung, con = []) {
  const mot = con[0];
  if (mot === 'chuong-trinh') return manChuongTrinh(vung);
  if (mot === 'nguoi') return manNguoi(vung);
  return manChinh(vung, mot);
}

async function manChinh(vung, yeuCau) {
  vung.classList.add('dp-rong');
  const x = { tuan: dauTuan(doc(sessionStorage, 'nktv-dp-tuan', null) || homNay()), tat: new Set(doc(localStorage, 'nktv-dp-tat', [])), ngayChon: 0 };
  x.khoiBat = () => new Set(DANH_KHOI.filter(k => !x.tat.has(k)));
  const tai = async () => { x.du = chuanBi(await S.db.tongQuan(congNgay(x.tuan, -7), congNgay(x.tuan, 27))); const i = cachNgay(x.tuan, homNay()); x.ngayChon = i >= 0 && i < 7 ? i : 0; };
  await tai();
  const dp = !!x.du.dieu_phoi;
  const hop = (g) => g === 'a' || g === 'c' || (g === 'b' && dp);
  const cu = doc(localStorage, 'nktv-dp-gd', 'a');
  x.gd = hop(yeuCau) ? yeuCau : yeuCau === 'b' ? 'a' : hop(cu) ? cu : 'a';   // thành viên thường mở b thì về a
  if (yeuCau !== x.gd) history.replaceState(null, '', '#dieu-phoi/' + x.gd);
  if (hop(yeuCau)) ghi(localStorage, 'nktv-dp-gd', x.gd);

  const chuyen = h('div'), tren = h('div'), nd = h('div', { class: 'dp-nd' });
  const veChuyen = () => dat(chuyen, phanDoan([['#dieu-phoi/a', 'Lịch tuần'], dp ? ['#dieu-phoi/b', 'Người × ngày'] : null, ['#dieu-phoi/c', 'Bảng điều phối']].filter(Boolean), '#dieu-phoi/' + x.gd));
  x.veNd = () => dat(nd, x.gd === 'a' ? veA(x) : x.gd === 'b' ? veB(x) : veC(x));
  x.ve = () => { dat(tren, veTuan(x), dp ? veNutDP(x) : null, veLoc(x), veChua(x)); x.veNd(); };
  x.lamMoi = async () => { if (await thu(tai)) x.ve(); };
  x.doiTuan = async (t) => {
    const cu = x.tuan; x.tuan = t; dat(nd, dangTai());
    if (await thu(tai)) { ghi(sessionStorage, 'nktv-dp-tuan', t); x.ve(); } else { x.tuan = cu; x.veNd(); }
  };
  chuyen.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); x.gd = a.getAttribute('href').slice(-1); ghi(localStorage, 'nktv-dp-gd', x.gd);
    history.replaceState(null, '', '#dieu-phoi/' + x.gd); veChuyen(); x.veNd();
  });
  veChuyen(); x.ve();
  dat(vung, thanhNho('Lịch tuần & phân công'), chuyen, tren, nd);
}

/* ---------- Phần đầu: tuần, nút điều phối, bộ lọc ---------- */
function veTuan(x) {
  const nut = (nhan, ten, t) => h('button', { type: 'button', class: 'dp-mui', 'aria-label': ten, onclick: () => x.doiTuan(t) }, nhan);
  const nay = dauTuan(homNay());
  return h('div', { class: 'dp-tuan' }, nut('‹', 'Tuần trước', congNgay(x.tuan, -7)), h('b', null, tenTuan(x.tuan)), nut('›', 'Tuần sau', congNgay(x.tuan, 7)),
    h('button', { type: 'button', class: 'nut phu nho', disabled: x.tuan === nay, onclick: () => x.doiTuan(nay) }, 'Tuần này'));
}
function veNutDP(x) {
  return h('div', { class: 'dp-nut' },
    h('a', { class: 'nut nho', href: '#viec/moi' }, 'Giao việc'),
    h('button', { type: 'button', class: 'nut phu nho', onclick: () => sheetZalo(x) }, 'Tin nhắc Zalo'),
    h('a', { class: 'nut phu nho', href: '#dieu-phoi/chuong-trinh' }, 'Chương trình'),
    S.toi && S.toi.la_admin ? h('a', { class: 'nut phu nho', href: '#dieu-phoi/nguoi' }, 'Người điều phối') : null);
}
function veLoc(x) {
  const chip = (khoa, nhan, mau) => {
    const b = h('button', { type: 'button', class: 'vien dp-chip', 'aria-pressed': String(!x.tat.has(khoa)), onclick: () => {
      if (x.tat.has(khoa)) x.tat.delete(khoa); else x.tat.add(khoa);
      b.setAttribute('aria-pressed', String(!x.tat.has(khoa))); ghi(localStorage, 'nktv-dp-tat', [...x.tat]); x.veNd();
    } }, mau ? h('i', { style: '--c:' + mau }) : null, nhan);
    return b;
  };
  const coChua = x.du.nguoi.some(p => p.khoi === CHUA_KHOI);
  const nhomLoc = (nhan, ...ds) => h('div', { class: 'dp-loc-nhom' }, h('span', { class: 'dp-loc-nhan' }, nhan), ds);
  return h('div', { class: 'dp-loc' },
    nhomLoc('Khối', DANH_KHOI.filter(k => k !== CHUA_KHOI || coChua || x.tat.has(k)).map(k => chip(k, tenKhoi(k)))),
    nhomLoc('Chương trình', x.du.chuong_trinh.map(c => chip('ct:' + c.id, c.ten, MAU_CT[c.mau] || MAU_CT.xam)), chip('buoi', 'Sinh hoạt CLB', 'var(--chinh)')),
    nhomLoc('Khác', chip('viec', 'Hạn việc', 'var(--chu)'), chip('ca_nhan', 'Bận cá nhân', 'var(--tre)')));
}
function veChua(x) {
  const ds = x.du.dieu_phoi ? x.du.nguoi.filter(p => p.khoi === CHUA_KHOI) : [];
  return ds.length ? h('button', { type: 'button', class: 'dp-chua', onclick: () => sheetChuaKhoi(x) }, `${ds.length} thành viên chưa khai khối`, h('span', null, 'Chọn khối ›')) : null;
}
function sheetChuaKhoi(x) {
  let doi = false;
  moSheet({ tieuDe: 'Chưa khai khối', khiDong: () => { if (doi) x.lamMoi(); }, noiDung: (than, dongSh) => {
    const ds = x.du.nguoi.filter(p => p.khoi === CHUA_KHOI);
    const hangs = sapTen(ds).map(p => {
      const hang = h('div', { class: 'dp-chon-khoi' }, h('b', null, tenDep(p.ho_ten)), h('div', { class: 'dp-chip-hang' }, KHOI.map(k =>
        h('button', { type: 'button', class: 'vien', onclick: async () => {
          if (!await thu(() => S.db.datKhoi(p.id, k), 'Đã lưu')) return;
          doi = true; hang.remove(); if (!hangs.some(r => r.isConnected)) dongSh();
        } }, tenKhoi(k)))));
      return hang;
    });
    dat(than, h('p', { class: 'dp-phu' }, 'Chọn khối cho từng bạn. Khối tự lên lớp ngày 01/09.'), hangs);
  } });
}
function sheetZalo(x) {
  const chu = tinNhacZalo(x.du);
  moSheet({ tieuDe: 'Tin nhắc Zalo', noiDung: (than) => {
    const o = h('textarea', { class: 'dp-zalo', readonly: true, rows: 14, 'aria-label': 'Tin nhắc để dán vào Zalo' }, chu);
    dat(than, h('p', { class: 'dp-phu' }, 'Gom việc trễ hạn, hạn trong 3 ngày tới và việc chờ nghiệm thu. Chép rồi dán vào nhóm Zalo; app không gửi gì ra ngoài.'),
      chu ? [o, h('button', { type: 'button', class: 'nut day', style: 'margin-top:12px', onclick: async () => {
        try { await navigator.clipboard.writeText(chu); toast('Đã chép tin nhắn'); } catch (_) { o.focus(); o.select(); toast('Chưa chép được, chọn chữ rồi chép thủ công', true); }
      } }, 'Chép tin nhắn')] : rong('Chưa có việc nào cần nhắc.'));
  } });
}

/* ---------- A: Lịch tuần ---------- */
function veA(x) {
  const du = x.du, kb = x.khoiBat(), ngay = tuanCua(x.tuan), hn = homNay();
  const viecs = x.tat.has('viec') ? [] : viecHien(x);
  const cls = (i, them = '') => 'dp-ng ' + them + (i === x.ngayChon ? ' chon' : '');
  const dai = h('div', { class: 'dp-dai', role: 'group', 'aria-label': 'Chọn ngày' }, ngay.map((iso, i) =>
    h('button', { type: 'button', class: 'dp-dai-nut' + (iso === hn ? ' hn' : ''), 'aria-pressed': String(i === x.ngayChon), onclick: () => { x.ngayChon = i; x.veNd(); } },
      h('span', null, tenThu(iso)), h('b', null, iso.slice(8)))));

  const luoi = h('div', { class: 'dp-luoi' }, h('div', { class: 'dp-goc' }),
    ngay.map((iso, i) => h('div', { class: cls(i, 'dp-dn' + (iso === hn ? ' hn' : '')) }, h('span', null, tenThu(iso)), h('b', null, iso.slice(8) + '/' + iso.slice(5, 7)))),
    h('div', { class: 'dp-nhan-ca' }, 'Hạn'),
    ngay.map((iso, i) => h('div', { class: cls(i, 'dp-han-o') }, viecs.filter(v => v.han === iso).map(v =>
      h('button', { type: 'button', class: 'dp-han' + (treHan(v, hn) ? ' tre' : v.trang_thai === 'xong' ? ' xong' : ''), style: '--c:' + (v.chuong_trinh_id ? mauCT(du, v.chuong_trinh_id) : 'var(--chu-2)'), title: v.tieu_de, onclick: diDen('#viec/' + v.id) }, v.tieu_de)))),
    CA.map((ten, c) => [h('div', { class: 'dp-nhan-ca' }, ten), ngay.map((iso, i) => oCa(x, iso, c, kb, cls(i, 'dp-o' + (iso === hn ? ' hn' : ''))))]));

  const dsTuan = ngay.map(iso => ({ iso, ds: viecs.filter(v => v.han === iso) })).filter(g => g.ds.length);
  const ben = h('aside', { class: 'dp-ben' }, h('h2', null, 'Việc trong tuần'),
    dsTuan.length ? dsTuan.map(g => [h('div', { class: 'dp-ngay-nhom' }, thuNgay(g.iso) + (g.iso === hn ? ' · hôm nay' : '')), g.ds.map(v => dongViecA(x, v, hn))])
      : h('div', { class: 'dp-trong' }, x.tat.has('viec') ? 'Đang tắt mục Hạn việc ở bộ lọc.' : 'Tuần này chưa có việc đến hạn.'));
  return h('div', { class: 'dp-a' }, dai, luoi, ben);
}
function oCa(x, iso, ca, kb, lop) {
  const du = x.du, o = h('div', { class: lop }), ls = lichNgay(du, iso).filter(l => l.ca.includes(ca));
  const khoi = new Map();
  ls.filter(l => l.pham_vi === 'khoi' && kb.has(l.khoi)).forEach(l => { const k = l.khoi + '|' + (l.tieu_de || l.loai); if (!khoi.has(k)) khoi.set(k, l); });
  khoi.forEach(l => o.append(h('div', { class: 'dp-sk ' + l.loai, title: `${tenKhoi(l.khoi)} · ${l.tieu_de || LOAI_BAN[l.loai]}` + (l.nguoi_nhap ? ' · ' + tenDep(l.nguoi_nhap) + ' nhập' : '') }, h('b', null, l.khoi), l.tieu_de || LOAI_BAN[l.loai])));
  const thay = new Set();
  ls.filter(l => l.pham_vi === 'chuong_trinh' && !x.tat.has('ct:' + l.chuong_trinh_id)).forEach(l => {
    if (thay.has(l.id)) return; thay.add(l.id);
    o.append(h('div', { class: 'dp-sk dp-moc', style: '--c:' + mauCT(du, l.chuong_trinh_id), title: ctTen(du, l.chuong_trinh_id) + ' · ' + l.tieu_de }, l.tieu_de));
  });
  if (!x.tat.has('buoi')) du.buoi.filter(b => giaTriNgay(b.bat_dau) === iso && caCuaGio(b.bat_dau) === ca).forEach(b =>
    o.append(h('div', { class: 'dp-sk dp-buoi', title: b.ten + (b.dia_diem ? ' · ' + b.dia_diem : '') }, h('b', null, gio(b.bat_dau)), b.ten)));
  if (!x.tat.has('ca_nhan')) {
    const cn = ls.filter(l => l.pham_vi === 'ca_nhan' && kb.has((du._nguoi.get(l.nguoi) || { khoi: CHUA_KHOI }).khoi));
    const them = (ds, nhan, lop2) => {
      const n = new Set(ds.map(l => l.nguoi)).size; if (!n) return;
      const nd = [h('span', null, `${n} ${nhan}`)];
      o.append(du.dieu_phoi ? h('button', { type: 'button', class: 'dp-sk dp-bam ' + lop2, onclick: () => sheetBan(x, iso, ca, ds) }, nd) : h('div', { class: 'dp-sk ' + lop2 }, nd));
    };
    if (du.dieu_phoi) { them(cn.filter(l => l.loai === 'truc'), 'người trực', 'truc'); them(cn.filter(l => l.loai !== 'truc'), 'việc riêng', 'rieng'); }
    else them(cn, 'người bận', 'rieng');
  }
  const r = conRanh(du, iso, ca, kb);
  if (r.tong) o.append(h('div', { class: 'dp-ran' + (r.ran * 2 < r.tong ? ' it' : '') }, `rảnh ${r.ran}/${r.tong}`, h('div', { class: 'dp-vach' }, h('i', { style: `width:${100 * r.ran / r.tong}%` }))));
  return o;
}
function sheetBan(x, iso, ca, ds) {
  moSheet({ tieuDe: `${thuNgay(iso)} · ${CA[ca]}`, noiDung: h('div', { class: 'nhom' }, ds.map(l => {
    const p = x.du._nguoi.get(l.nguoi) || {};
    return dong({ tieu: tenDep(p.ho_ten) || 'Thành viên', phu: [tenKhoi(p.khoi), l.tieu_de, l.ghi_chu].filter(Boolean).join(' · '), sau: LOAI_BAN[l.loai] });
  })) });
}
function dongViecA(x, v, hn) {
  const du = x.du, tre = treHan(v, hn), mo = viecMo(v);
  const xung = (du.dieu_phoi || v.nguoi.some(a => a.id === du.toi)) && xungThi(du, v).length;
  return h('button', { type: 'button', class: 'dp-viec', onclick: diDen('#viec/' + v.id) },
    h('span', { class: 'dp-viec-ten' + (v.trang_thai === 'xong' ? ' xong' : '') }, v.tieu_de),
    h('span', { class: 'dp-tt ' + (tre ? 'tre' : v.trang_thai) }, tre ? 'Trễ hạn' : TT_VIEC[v.trang_thai]),
    h('span', { class: 'dp-viec-chi' }, tag(du, v.chuong_trinh_id), h('span', null, v.nguoi.length ? v.nguoi.map(a => tenDep(a.ho_ten)).join(', ') : 'chưa có người'),
      xung ? h('span', { class: 'dp-canh' }, 'Sát lịch thi') : null,
      mo && !v.nguoi.length ? h('span', { class: 'dp-canh tre' }, 'Cần người') : null,
      mo && v.nguoi.some(a => a.co_bao_ban) ? h('span', { class: 'dp-canh tre' }, 'Có người báo bận') : null));
}

/* ---------- B: Người × ngày (chỉ điều phối) ---------- */
function banLoc(x, p, iso, ca) {
  return banCua(x.du, p, iso, ca).filter(l => !(l.pham_vi === 'ca_nhan' && x.tat.has('ca_nhan'))).sort((a, b) => UU_TIEN.indexOf(a.loai) - UU_TIEN.indexOf(b.loai))[0] || null;
}
function veB(x) {
  const du = x.du, kb = x.khoiBat(), ngay = tuanCua(x.tuan), hn = homNay();
  const viecs = x.tat.has('viec') ? [] : viecHien(x).filter(v => v.trang_thai !== 'huy');
  const hanCua = new Map(), xung = new Map();
  viecs.forEach(v => { xung.set(v.id, new Set(xungThi(du, v).map(r => r.nguoi.id))); v.nguoi.forEach(a => { const k = a.id + '|' + v.han; if (!hanCua.has(k)) hanCua.set(k, []); hanCua.get(k).push(v); }); });
  const o21 = (fn) => ngay.map((iso, i) => CA.map((_, c) => fn(iso, c, i)));
  const cls = (c, them = '') => 'dp-c ' + them + (c === 0 ? ' dau' : '');

  const t = h('table', { class: 'dp-b' });
  t.append(h('thead', null,
    h('tr', null, h('th', { class: 'ten' }, 'Thành viên'), ngay.map(iso => h('th', { colspan: 3, class: 'ngay' + (iso === hn ? ' hn' : '') }, thuNgay(iso)))),
    h('tr', { class: 'ca' }, h('th', { class: 'ten' }), o21((iso, c) => h('th', { class: cls(c) }, CA[c][0])))));
  const tb = h('tbody');
  t.append(tb);

  du.chuong_trinh.filter(c => !x.tat.has('ct:' + c.id) && c.tu_ngay <= ngay[6] && c.den_ngay >= ngay[0]).forEach(c => {
    const mau = MAU_CT[c.mau] || MAU_CT.xam;
    tb.append(h('tr', { class: 'ct' }, h('th', { class: 'ten' }, h('i', { class: 'dp-cham', style: '--c:' + mau }), c.ten), o21((iso, ca) => {
      const m = lichNgay(du, iso).filter(l => l.pham_vi === 'chuong_trinh' && l.chuong_trinh_id === c.id);
      const co = m.find(l => l.ca.includes(ca)), dau = co && ![...Array(ca).keys()].some(k => m.some(l => l.ca.includes(k)));
      return h('td', { class: cls(ca, 'moc' + (co ? ' co' : '')), style: '--c:' + mau, title: co ? c.ten + ' · ' + co.tieu_de : null }, dau ? h('span', null, co.tieu_de) : null);
    })));
  });

  DANH_KHOI.filter(k => kb.has(k)).forEach(k => {
    const ds = sapTen(du.nguoi.filter(p => p.khoi === k)); if (!ds.length) return;
    tb.append(h('tr', { class: 'khoi' }, h('td', { colspan: 22 }, `${tenKhoi(k)} · ${ds.length} người`)));
    ds.forEach(p => {
      const so = p.so_viec || 0;
      tb.append(h('tr', null, h('th', { class: 'ten' }, h('div', { class: 'dp-ten-hang' }, h('button', { type: 'button', class: 'dp-ten', onclick: () => sheetNguoi(x, p) },
        h('b', null, tenDep(p.ho_ten) || 'Thành viên'), h('span', null, `${tenKhoi(p.khoi)} · ${p.nha || 'chưa xếp nhà'}`)),
        h('span', { class: 'dp-so-viec' + (so >= 3 ? ' nang' : ''), title: `Đang giữ ${so} việc` }, so))),
      o21((iso, ca) => {
        const l = banLoc(x, p, iso, ca), vs = ca === 2 ? hanCua.get(p.id + '|' + iso) || [] : [];
        const xu = vs.some(v => xung.get(v.id).has(p.id));
        return h('td', { class: cls(ca) },
          l ? h('div', { class: 'dp-blk ' + l.loai, title: LOAI_BAN[l.loai] + (l.tieu_de ? ' · ' + l.tieu_de : '') + (l.ghi_chu ? ' (' + l.ghi_chu + ')' : '') }, KY[l.loai]) : null,
          vs.length ? h('i', { class: 'dp-hv' + (xu ? ' xung' : ''), title: 'Hạn: ' + vs.map(v => v.tieu_de).join('; ') + (xu ? ' · sát lịch thi' : '') }) : null);
      })));
    });
  });
  tb.append(h('tr', { class: 'ran' }, h('th', { class: 'ten' }, 'Còn rảnh'), o21((iso, ca) => {
    const r = conRanh(du, iso, ca, kb);
    return h('td', { class: cls(ca, r.tong && r.ran * 2 < r.tong ? 'it' : ''), title: `${r.ran}/${r.tong} người rảnh` }, r.ran);
  })));

  const gc = (lop, nhan) => h('span', null, h('i', { class: 'dp-blk ' + lop }), nhan);
  return h('div', null, h('div', { class: 'dp-cuon' }, t),
    h('div', { class: 'dp-chu-giai' }, gc('thi', 'Thi'), gc('lam_sang', 'Lâm sàng'), gc('truc', 'Trực'), gc('rieng', 'Việc riêng'),
      h('span', null, h('i', { class: 'dp-hv tinh' }), 'Hạn việc (đỏ: hạn sát lịch thi)')));
}
function sheetNguoi(x, p) {
  const vs = x.du.viec.filter(v => (viecMo(v) || v.trang_thai === 'duyet') && v.nguoi.some(a => a.id === p.id));
  moSheet({ tieuDe: tenDep(p.ho_ten) || 'Thành viên', noiDung: (than, dongSh) => dat(than,
    h('p', { class: 'dp-phu' }, [tenKhoi(p.khoi), p.nha || 'chưa xếp nhà', p.cap].filter(Boolean).join(' · ')),
    vs.length ? h('div', { class: 'nhom' }, vs.map(v => dong({ tieu: v.tieu_de, phu: `${ctTen(x.du, v.chuong_trinh_id)} · hạn ${thuNgay(v.han)}`, sau: TT_VIEC[v.trang_thai], onclick: () => { dongSh(); location.hash = '#viec/' + v.id; } }))) : rong('Chưa giữ việc nào.'),
    h('a', { class: 'nut day', href: '#viec/moi?nguoi=' + encodeURIComponent(p.id), onclick: () => dongSh() }, 'Giao việc cho bạn này')) });
}

/* ---------- C: Bảng điều phối ---------- */
const COT = [['chua', 'Chưa nhận'], ['dang', 'Đang làm'], ['duyet', 'Chờ nghiệm thu'], ['xong', 'Đã nghiệm thu']];
function veC(x) {
  const du = x.du, kb = x.khoiBat(), hn = homNay(), bd = congNgay(x.tuan, -7), N = 35;
  const bar = (tu, den, lop, nhan, tieu, mau) => {
    const a = Math.max(0, cachNgay(bd, tu)), b = Math.min(N - 1, cachNgay(bd, den));
    return a > b ? null : h('div', { class: 'dp-thanh ' + lop, style: `left:${a / N * 100}%;width:${(b - a + 1) / N * 100}%` + (mau ? ';--c:' + mau : ''), title: tieu }, nhan);
  };
  const iHn = cachNgay(bd, hn);
  const track = (...ds) => h('div', { class: 'dp-track' }, ds, iHn >= 0 && iHn < N ? h('i', { class: 'dp-hn', style: `left:${(iHn + 0.5) / N * 100}%` }) : null);
  const hang = (nhan, tr, dam) => h('div', { class: 'dp-tl-hang' }, h('div', { class: 'dp-tl-ten' + (dam ? ' dam' : '') }, nhan), tr);

  const thiNgay = Array.from({ length: N }, (_, i) => new Set(lichNgay(du, congNgay(bd, i)).filter(l => l.pham_vi === 'khoi' && l.loai === 'thi' && kb.has(l.khoi)).map(l => l.khoi)).size);
  const mx = Math.max(1, ...thiNgay);
  const tl = h('div', { class: 'dp-tl' }, h('div', { class: 'dp-tl-trong' },
    hang('', h('div', { class: 'dp-track dp-tuan-dau' }, [0, 1, 2, 3, 4].map(w => h('span', { style: `left:${w * 7 / N * 100}%` }, ngayNgan(congNgay(bd, w * 7)))),
      iHn >= 0 && iHn < N ? h('em', { style: `left:${(iHn + 0.5) / N * 100}%` }, 'Hôm nay') : null)),
    du.chuong_trinh.filter(c => !x.tat.has('ct:' + c.id)).map(c => {
      const mau = MAU_CT[c.mau] || MAU_CT.xam, theo = new Map();
      du.lich.filter(l => l.pham_vi === 'chuong_trinh' && l.chuong_trinh_id === c.id).forEach(l => { if (!theo.has(l.tieu_de)) theo.set(l.tieu_de, []); theo.get(l.tieu_de).push(l.ngay); });
      return hang([h('i', { class: 'dp-cham', style: '--c:' + mau }), c.ten], track(bar(c.tu_ngay, c.den_ngay, 'nhat', null, `${c.ten} · ${ngayNgan(c.tu_ngay)} – ${ngayNgan(c.den_ngay)}`, mau),
        [...theo].flatMap(([ten, ds]) => gopNgay(ds).map(([a, b]) => bar(a, b, 'dam', ten, `${ten} · ${ngayNgan(a)}${a === b ? '' : ' – ' + ngayNgan(b)}`, mau)))), true);
    }),
    KHOI.filter(k => kb.has(k)).map(k => {
      const ls = du.lich.filter(l => l.pham_vi === 'khoi' && l.khoi === k && l.loai === 'thi');
      return hang(k, track(gopNgay(ls.map(l => l.ngay)).map(([a, b]) => bar(a, b, 'thi', null,
        `${k} · ${[...new Set(ls.filter(l => l.ngay >= a && l.ngay <= b).map(l => l.tieu_de || 'Thi'))].join(', ')} · ${ngayNgan(a)}${a === b ? '' : ' – ' + ngayNgan(b)}`))));
    }),
    hang('Mật độ thi', h('div', { class: 'dp-track dp-mat' }, thiNgay.map((n, i) => h('i', { style: `--p:${n ? Math.round(25 + 65 * n / mx) : 0}%`, title: `${thuNgay(congNgay(bd, i))} · ${n} khối thi` }, n || null)),
      iHn >= 0 && iHn < N ? h('i', { class: 'dp-hn', style: `left:${(iHn + 0.5) / N * 100}%` }) : null), true)));

  const viecs = viecHien(x), mo = viecs.filter(viecMo), mayTinh = matchMedia('(min-width: 900px)').matches;
  const kb4 = h('div', { class: 'dp-kb' }, COT.map(([tt, ten]) => {
    const ds = viecs.filter(v => v.trang_thai === tt).sort((a, b) => a.han.localeCompare(b.han));
    return h('details', { class: 'dp-cot', open: mayTinh || tt !== 'xong' }, h('summary', null, ten, h('span', { class: 'dp-so' }, ds.length)),
      ds.length ? ds.map(v => theViec(x, v, hn)) : h('div', { class: 'dp-trong' }, 'Không có việc'));
  }));

  // Tuần nặng thi nhất trong 5 tuần.
  const tuanThi = [0, 1, 2, 3, 4].map(w => thiNgay.slice(w * 7, w * 7 + 7).reduce((s, n) => s + n, 0));
  const nang = Math.max(...tuanThi), wN = tuanThi.indexOf(nang);
  const muc = [
    ['Trễ hạn', 'vang', viecs.filter(v => treHan(v, hn))],
    du.dieu_phoi ? ['Hạn sát lịch thi', 'vang', mo.filter(v => xungThi(du, v).length)] : null,
    ['Chưa có người nhận', 'tre', mo.filter(v => !v.nguoi.length)],
    ['Có người báo bận', 'tre', mo.filter(v => v.nguoi.some(a => a.co_bao_ban))],
    du.dieu_phoi ? ['Đang giữ từ 3 việc', 'tre', quaTai(du)] : null,
    ['Chờ nghiệm thu', 'phep', viecs.filter(v => v.trang_thai === 'duyet')]
  ].filter(Boolean);
  const chuY = h('aside', { class: 'dp-chu-y' }, h('h2', null, 'Cần chú ý'), muc.map(([ten, mau, ds]) => h('div', { class: 'dp-muc' },
    h('span', { class: 'dp-muc-so ' + (ds.length ? mau : '') }, ds.length),
    h('div', null, h('div', { class: 'dp-muc-ten' }, ten),
      ds.slice(0, 4).map(v => v.tieu_de ? h('button', { type: 'button', class: 'dp-muc-viec', onclick: diDen('#viec/' + v.id) }, v.tieu_de) : h('div', { class: 'dp-muc-viec' }, `${tenDep(v.ho_ten)} · ${v.so_viec} việc`)),
      ds.length > 4 ? h('div', { class: 'dp-muc-them' }, `và ${ds.length - 4} mục nữa`) : null))),
    h('div', { class: 'dp-muc' }, h('span', { class: 'dp-muc-so' }, nang || '–'), h('div', null, h('div', { class: 'dp-muc-ten' }, 'Tuần nặng thi nhất'),
      h('div', { class: 'dp-muc-them' }, nang ? `${tenTuan(congNgay(bd, wN * 7))} · ${nang} lượt khối thi` : 'Chưa có lịch thi trong 5 tuần'))));
  return h('div', { class: 'dp-c-bo' }, h('div', { class: 'dp-c-trai' }, tl, kb4), chuY);
}
function theViec(x, v, hn) {
  const du = x.du, tre = treHan(v, hn), mo = viecMo(v);
  const xu = (du.dieu_phoi || v.nguoi.some(a => a.id === du.toi)) && xungThi(du, v).length;
  return h('button', { type: 'button', class: 'dp-the', onclick: diDen('#viec/' + v.id) },
    h('span', { class: 'dp-the-ct', style: '--c:' + (v.chuong_trinh_id ? mauCT(du, v.chuong_trinh_id) : 'var(--chu-3)') }, ctTen(du, v.chuong_trinh_id) + (v.ban ? ' · ' + v.ban : '')),
    h('span', { class: 'dp-the-ten' }, v.tieu_de),
    v.trang_thai === 'dang' ? h('span', { class: 'dp-tien', title: `Tiến độ ${v.tien_do || 0}%` }, h('i', { style: `width:${v.tien_do || 0}%` })) : null,
    h('span', { class: 'dp-the-chan' }, h('span', { class: 'dp-han-chu' + (tre ? ' tre' : '') }, tre ? 'Trễ · ' + thuNgay(v.han) : 'Hạn ' + thuNgay(v.han)),
      h('span', { class: 'dp-av' }, v.nguoi.length ? v.nguoi.slice(0, 4).map(a => h('b', { title: tenDep(a.ho_ten) }, chuDau(a.ho_ten))) : h('b', { class: 'trong', title: 'Chưa có người' }, '+'))),
    xu || (mo && v.nguoi.some(a => a.co_bao_ban)) ? h('span', { class: 'dp-the-canh' }, xu ? h('span', { class: 'dp-canh' }, 'Sát lịch thi') : null, mo && v.nguoi.some(a => a.co_bao_ban) ? h('span', { class: 'dp-canh tre' }, 'Có người báo bận') : null) : null);
}

/* ---------- #dieu-phoi/chuong-trinh ---------- */
async function manChuongTrinh(vung) {
  const hn = homNay(), dau = thanhNho('Chương trình', '#dieu-phoi', 'Lịch tuần');
  const tai = async () => chuanBi(await S.db.tongQuan(congNgay(hn, -7), congNgay(hn, 55)));
  let du = await tai();
  if (!du.dieu_phoi) { dat(vung, dau, rong('Chỉ người điều phối quản lý chương trình.')); return; }
  const lamMoi = async () => { du = await tai(); ve(); };
  const ve = () => dat(vung, dau,
    h('div', { class: 'dp-nut' }, h('button', { type: 'button', class: 'nut nho', onclick: () => sheetCT(null, lamMoi) }, 'Thêm chương trình')),
    du.chuong_trinh.length ? du.chuong_trinh.map(c => theCT(c)) : rong('Chưa có chương trình nào.'));
  const theCT = (c) => {
    const moc = new Map();
    du.lich.filter(l => l.pham_vi === 'chuong_trinh' && l.chuong_trinh_id === c.id).sort((a, b) => a.ngay.localeCompare(b.ngay)).forEach(l => { if (!moc.has(l.id)) moc.set(l.id, { l, so: 0 }); moc.get(l.id).so++; });
    return h('section', { class: 'dp-ct-the' },
      h('button', { type: 'button', class: 'dp-ct-dau', style: '--c:' + (MAU_CT[c.mau] || MAU_CT.xam), onclick: () => sheetCT(c, lamMoi) },
        h('i', { class: 'dp-cham' }), h('span', null, h('b', null, c.ten), h('small', null, `${ngayNgan(c.tu_ngay)}/${c.tu_ngay.slice(0, 4)} – ${ngayNgan(c.den_ngay)}/${c.den_ngay.slice(0, 4)}`)),
        c.an ? h('span', { class: 'the-nhan' }, 'Ẩn') : null),
      [...moc.values()].map(({ l, so }) => h('div', { class: 'dp-moc-hang' },
        h('div', null, h('b', null, l.tieu_de), h('small', null, `${thuNgay(l.ngay)} · ${tenCa(l.ca)}` + (l.lap ? ` · lặp hằng tuần, ${so} buổi` : ''))),
        h('button', { type: 'button', class: 'nut-chu', onclick: async () => {
          if (await xacNhan({ tieuDe: 'Xóa mốc?', chu: l.lap ? 'Xóa cả chuỗi lặp hằng tuần của mốc này.' : 'Mốc này sẽ bị xóa.', nut: 'Xóa', nguy: true }) && await thu(() => S.db.xoaLichBan(l.id), 'Đã xóa')) lamMoi();
        } }, 'Xóa'))),
      moc.size ? null : h('div', { class: 'dp-trong' }, 'Chưa có mốc trong hai tháng tới.'),
      h('button', { type: 'button', class: 'nut phu nho dp-them-moc', onclick: () => sheetMoc(c, lamMoi) }, 'Thêm mốc'));
  };
  ve();
}
function sheetCT(c, xong) {
  moSheet({ tieuDe: c ? 'Sửa chương trình' : 'Thêm chương trình', noiDung: (than, dongSh) => {
    let mau = c ? c.mau : 'xanh';
    const ten = oNhap('Tên chương trình', { value: c ? c.ten : '', maxlength: 80, autocomplete: 'off' });
    const tu = oNhap('Từ ngày', { type: 'date', value: c ? c.tu_ngay : homNay() });
    const den = oNhap('Đến ngày', { type: 'date', value: c ? c.den_ngay : '' });
    const an = oBat('Ẩn với thành viên', { checked: !!(c && c.an) });
    const o = (el) => el.querySelector('input');
    const khoa = Object.keys(MAU_CT);
    const chips = khoa.map(k => h('button', { type: 'button', class: 'vien dp-chip', 'aria-pressed': String(k === mau), onclick: () => { mau = k; chips.forEach((b, i) => b.setAttribute('aria-pressed', String(khoa[i] === mau))); } },
      h('i', { style: '--c:' + MAU_CT[k] }), TEN_MAU[k]));
    dat(than, h('div', { class: 'nhom' }, ten, tu, den, an), h('div', { class: 'nhan-nhom' }, 'Màu'), h('div', { class: 'dp-chip-hang dp-mau' }, chips),
      h('button', { type: 'button', class: 'nut day', style: 'margin-top:16px', onclick: async () => {
        const t = o(ten).value.trim();
        if (!t) return toast('Nhập tên chương trình', true);
        if (!o(tu).value || !o(den).value) return toast('Chọn từ ngày và đến ngày', true);
        if (o(den).value < o(tu).value) return toast('Ngày kết thúc phải sau ngày bắt đầu', true);
        if (await thu(() => S.db.luuChuongTrinh(c ? c.id : null, { ten: t, mau, tu_ngay: o(tu).value, den_ngay: o(den).value, an: o(an).checked }), 'Đã lưu')) { dongSh(); xong(); }
      } }, 'Lưu'));
  } });
}
function sheetMoc(c, xong) {
  moSheet({ tieuDe: 'Thêm mốc · ' + c.ten, noiDung: (than, dongSh) => {
    const ca = new Set();
    const ten = oNhap('Tên mốc', { maxlength: 80, autocomplete: 'off', placeholder: 'Ví dụ: Lý thuyết XQ bụng' });
    const ngay = oNhap('Ngày', { type: 'date', value: homNay() });
    const lap = oBat('Lặp hằng tuần');
    const lapDen = oNhap('Lặp đến ngày', { type: 'date' });
    lapDen.style.display = 'none';
    const o = (el) => el.querySelector('input');
    o(lap).addEventListener('change', () => { lapDen.style.display = o(lap).checked ? '' : 'none'; });
    const chips = CA.map((t, i) => h('button', { type: 'button', class: 'vien dp-chip', 'aria-pressed': 'false', onclick: (e) => { if (ca.has(i)) ca.delete(i); else ca.add(i); e.currentTarget.setAttribute('aria-pressed', String(ca.has(i))); } }, t));
    dat(than, h('div', { class: 'nhom' }, ten, ngay, lap, lapDen), h('div', { class: 'nhan-nhom' }, 'Ca'), h('div', { class: 'dp-chip-hang' }, chips),
      h('button', { type: 'button', class: 'nut day', style: 'margin-top:16px', onclick: async () => {
        const t = o(ten).value.trim(), n = o(ngay).value, batLap = o(lap).checked;
        if (!t) return toast('Nhập tên mốc', true);
        if (!n) return toast('Chọn ngày', true);
        if (!ca.size) return toast('Chọn ít nhất một ca', true);
        if (batLap && (!o(lapDen).value || o(lapDen).value < n || cachNgay(n, o(lapDen).value) > 200)) return toast('Chọn ngày kết thúc lặp, tối đa 200 ngày kể từ ngày bắt đầu', true);
        const p = { pham_vi: 'chuong_trinh', loai: 'moc', chuong_trinh_id: c.id, tieu_de: t, ngay_ds: [n], ca: [...ca].sort() };
        if (batLap) Object.assign(p, { lap_den: o(lapDen).value, lap_thu: [thuISO(n)] });
        if (await thu(() => S.db.luuLichBan(null, p), 'Đã thêm mốc')) { dongSh(); xong(); }
      } }, 'Lưu mốc'));
  } });
}

/* ---------- #dieu-phoi/nguoi (quản trị) ---------- */
async function manNguoi(vung) {
  const dau = thanhNho('Người điều phối', '#dieu-phoi', 'Lịch tuần');
  // Migration 0027 (anh Long 30/11/2026): quản trị chọn người điều phối, kể cả Ban cố vấn; quản trị luôn là điều phối.
  if (!S.toi || !S.toi.la_admin) { dat(vung, dau, rong('Chỉ quản trị chọn người điều phối.')); return; }
  const [du0, ds] = await Promise.all([S.db.tongQuan(homNay(), homNay()), S.db.dsDieuPhoi()]);
  const du = chuanBi(du0), dang = new Set(ds || []);
  const qt = (p) => p.id === S.toi.id;
  const hang = sapTen(du.nguoi).map(p => {
    const o = oBat(`${tenDep(p.ho_ten)} · ${[tenKhoi(p.khoi), p.cap].filter(Boolean).join(' · ')}${qt(p) ? ' · quản trị' : ''}`, { checked: dang.has(p.id) || qt(p), disabled: qt(p) });
    o.dataset.ten = (p.ho_ten || '').toLowerCase(); o.dataset.id = p.id;
    return o;
  });
  const tim = h('input', { class: 'tim', type: 'search', placeholder: 'Tìm theo tên', 'aria-label': 'Tìm thành viên', oninput: () => {
    const q = tim.value.trim().toLowerCase(); hang.forEach(o => { o.style.display = !q || o.dataset.ten.includes(q) ? '' : 'none'; });
  } });
  dat(vung, dau,
    h('p', { class: 'dp-phu' }, 'Quản trị luôn là người điều phối. Chọn những ai được giao việc, quản lý chương trình và xem lịch bận từng người, kể cả Ban cố vấn. Người không được chọn vẫn xem lịch tuần, nhận và làm việc như thành viên.'),
    tim, h('div', { class: 'nhom' }, hang),
    h('button', { type: 'button', class: 'nut day', onclick: async () => {
      const chon = hang.filter(o => !o.querySelector('input').disabled && o.querySelector('input').checked).map(o => o.dataset.id);
      await thu(() => S.db.datDieuPhoi(chon), 'Đã lưu danh sách người điều phối');
    } }, 'Lưu danh sách'));
}
