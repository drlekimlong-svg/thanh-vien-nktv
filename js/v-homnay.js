// Màn hình "Hôm nay": buổi sắp tới, thông báo, việc đang chờ.
import { S } from './state.js';
import { h, dat, dong, nhom, bieuTuong, moSheet, thu, gio, ngayGio, ngay, namHoc, oNhap, oBat, qrSvg, moTaTV, khoiTV, NHA, DS_NHA, dauNgay, tenDep, thuDai, ngayNgan, giaTriNgay, mui } from './ui.js';
import { nutGiaoDien } from './nut-giao-dien.js';
import { chuHat } from './chu-hat.js';
import { veNoiDung } from './noi-dung-tb.js';
import { conBuoi, suKienBuoi, nhanDon, suKienBuoiCT, gioCT, daDiemDanhCT, duocDiemDanhCT } from './v-lich.js';
import { moBai } from './v-test.js';
import { taoMa, BUOC } from './ma-dong.js';
import { giaiDoan, ngayLe, boCauLe, chuDen, chuTet, dongDemNguoc, dayDen, lopTuyet, maiRoi, canhMai, anhLinhVatLe } from './mua-le.js';

const C = window.NKTV_CONFIG;
export const linkThe = (khoa) => (S.demo ? location.origin + location.pathname + '?demo=tv&' : C.appUrl + '?') + 'the=' + khoa;
const KHOA_MA_DONG = 'nktv-ma-dong-v1';
// Sân sinh hoạt online (kho san-sinh-hoat-nktv): App sinh hoạt và Đấu trường chạy trên laptop Ban cố vấn.
const SAN = 'https://drlekimlong-svg.github.io/san-sinh-hoat-nktv/';
const F_GIAY = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

/** Mã điểm danh động: đổi sau mỗi 20 giây, kèm đồng hồ chạy từng giây để người quét thấy đây là app đang mở, không phải ảnh chụp. */
export async function moMaCuaToi() {
  const hop = h('div', { class: 'qr-cua-toi' }, h('div', { class: 'dang-tai', style: 'padding:60px 0' }, 'Đang tạo mã…'));
  const vach = h('i'), dongHo = h('div', { class: 'dong-ho-ma' });
  let hen = 0, daDong = false;
  moSheet({
    tieuDe: 'Mã điểm danh của tôi',
    noiDung: h('div', null,
      hop, h('div', { class: 'vach-ma' }, vach), dongHo,
      h('p', { class: 'giua-chu', style: 'font-weight:600;font-size:1.125rem;margin-top:8px' }, S.toi.ho_ten),
      h('p', { class: 'chu-nho giua-chu', style: 'margin:2px 0 10px' }, [S.toi.ma, moTaTV(S.toi)].filter(Boolean).join(' · ')),
      h('p', { class: 'chu-nho giua-chu' }, 'Mã tự đổi sau mỗi 20 giây. Ảnh chụp màn hình không dùng để điểm danh được.')),
    khiDong: () => { daDong = true; dung(); }
  });
  let khoa = null;
  try {
    khoa = await S.db.maDongCuaToi();
    if (daDong) return;
    S.lech = new Date(khoa.bay_gio).getTime() - Date.now();
    try { localStorage.setItem(KHOA_MA_DONG, JSON.stringify({ ma: khoa.ma, bi_mat: khoa.bi_mat })); } catch (_) {}
  } catch (e) {
    // Mất mạng lúc điểm danh: dùng khóa đã lưu trên máy từ lần trước.
    if (daDong) return;
    try { const c = JSON.parse(localStorage.getItem(KHOA_MA_DONG)); if (c && c.ma === S.toi.ma) khoa = c; } catch (_) {}
    if (!khoa) { dat(hop, h('div', { class: 'rong-chu', style: 'color:#333' }, 'Chưa tạo được mã: ' + e.message)); return; }
  }
  let wCu = -1, giayCu = -1, dangVe = false;
  const ve = async () => {
    const nay = Date.now() + (S.lech || 0), giay = Math.floor(nay / 1000), w = Math.floor(giay / BUOC);
    if (giay !== giayCu) { dongHo.textContent = F_GIAY.format(nay); giayCu = giay; }
    vach.style.transform = `scaleX(${(BUOC - (nay / 1000) % BUOC) / BUOC})`;
    if (w === wCu || dangVe) return;
    dangVe = true;
    try {
      const m = await taoMa(khoa.ma, khoa.bi_mat, nay);
      if (daDong || document.hidden || w !== Math.floor((Date.now() + (S.lech || 0)) / 1000 / BUOC)) return;
      dat(hop, qrSvg(m.chu)); wCu = w;
    } catch (_) {
      dung();
      if (!daDong) dat(hop, h('div', { class: 'rong-chu', style: 'color:#333' }, 'Trình duyệt này không tạo được mã. Mở app bằng Chrome hoặc Safari.'));
    } finally { dangVe = false; }
  };
  function dung() {
    clearInterval(hen);
    document.removeEventListener('visibilitychange', hienThi);
  }
  // Trở về từ nền thì ký theo giờ hiện tại, không cần xin lại khóa.
  function hienThi() {
    clearInterval(hen);
    if (daDong || document.hidden) return;
    hen = setInterval(ve, 250);
    ve();
  }
  document.addEventListener('visibilitychange', hienThi);
  hienThi();
}

export async function moThongBao(tb, sauKhi, daDoc = false) {
  moSheet({
    tieuDe: 'Thông báo',
    noiDung: h('div', null,
      h('h2', { style: 'font-size:1.25rem;letter-spacing:-0.015em;line-height:1.25;margin-bottom:4px' }, tb.tieu_de),
      h('p', { class: 'chu-nho', style: 'margin-bottom:12px' }, ngayGio(tb.dang_luc)),
      veNoiDung(tb.noi_dung))
  });
  if (!daDoc) await S.db.danhDauDoc(tb.id, S.toi.id).then(sauKhi).catch(() => {});
}

/* ---------- Lời khích lệ ở dải đầu màn hình Hôm nay ----------
   Anh Long 22/11/2026: lời chào đổi ngẫu nhiên mỗi chủ nhật, để khích lệ thành viên đi sinh hoạt.
   Mỗi người một câu, giữ nguyên cả tuần, sang chủ nhật kế tiếp mới đổi (hạt giống: mã người + ngày chủ nhật).
   Ngày có buổi sinh hoạt dùng nhóm câu "hôm nay"; ngày khác dùng nhóm câu nhắc buổi tới.
   Câu có {nha} chỉ dùng khi người đó đã có nhà; {con} chỉ khi còn từ 2 ngày trở lên. Không dùng dấu chấm than. */
const LOI_HOM_NAY = [
  '{ten} ơi, {gio} hôm nay nhà {nha} chờ bạn ở {noi}',
  'Hôm nay cả CLB có mặt thì ca bệnh mới đủ người biện luận',
  'Chiều nay mang theo một câu hỏi bạn còn băn khoăn nhất',
  'Đến sớm 5 phút, điểm danh xong là vào ca',
  'Đón Nhận hôm nay, để mai kia Trao lại cho khóa sau',
  'Mỗi người một mũi khâu, thiếu bạn là hở một mũi',
  'Nhà {nha} cần đủ người hôm nay, hẹn bạn lúc {gio}',
  'Ba tiếng hôm nay, thêm một ca bệnh bạn hiểu đến nơi',
  '{ten}, hẹn bạn {gio} ở {noi}',
  'Tay vững nhờ những buổi đi đều, gặp bạn lúc {gio}',
  'Có mặt hôm nay là thêm điểm chuyên cần cho nhà {nha}',
  'Học cùng nhau hôm nay, vào trực sẽ đỡ bỡ ngỡ hơn'
];
const LOI_NGAY_THUONG = [
  'Buổi tới: {buoi}, nhớ giữ lịch',
  'Còn {con} ngày nữa là gặp lại cả CLB',
  'Đọc trước một chút trong tuần, buổi tới sẽ dễ theo hơn',
  'Xem bài cần làm sớm, đỡ dồn vào phút cuối',
  'Trưởng thành là đi đều từng buổi, không cần đi nhanh',
  'Bận thì xin nghỉ sớm trong app, để nhà biết mà sắp xếp',
  'Mỗi buổi bạn có mặt là thêm điểm cho nhà {nha}',
  'Buổi tới mang theo một câu hỏi lâm sàng của riêng bạn',
  'Đón Nhận – Trưởng thành – Trao lại: mỗi tuần một bước',
  'Ôn lại một kỹ năng của buổi trước, mười phút là đủ'
];
/** Kurama là lựa chọn riêng của quản trị, không tham gia vòng chọn ngẫu nhiên của sáu nhà sinh hoạt. */
function linhVat() {
  if (S.toi.kurama && S.toi.loai === 'thanh_vien') return { anh: 'kurama', ten: 'Hắc Cửu Vĩ Hồ' };
  if (S.toi.nha && NHA[S.toi.nha]) return NHA[S.toi.nha];
  return NHA[DS_NHA[bam((S.toi.id || '') + '|' + giaTriNgay(Date.now())) % DS_NHA.length]];
}
const bam = (s) => { let x = 5381; for (const c of s) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0; return x; };
function loiChao(toi, pha) {
  const homNay = new Date(giaTriNgay(Date.now()) + 'T12:00:00+07:00');
  const cn = new Date(homNay); cn.setUTCDate(cn.getUTCDate() - homNay.getUTCDay());
  const coBuoi = toi && giaTriNgay(toi.bat_dau) === giaTriNgay(Date.now());
  const con = toi ? Math.round((new Date(giaTriNgay(toi.bat_dau) + 'T12:00:00+07:00') - homNay) / 864e5) : 0;
  const tenGoi = tenDep(S.toi.ho_ten).split(/\s+/).pop();
  const gt = { ten: tenGoi, nha: S.toi.nha || '', gio: toi ? gio(toi.bat_dau) : '', noi: toi && toi.dia_diem ? toi.dia_diem : '', buoi: toi ? ngayGio(toi.bat_dau) : '', con: con >= 2 ? String(con) : '' };
  // Mùa lễ (mua-le.js): ngày không có buổi dùng bộ câu Giáng sinh hoặc Năm mới; ngày có buổi vẫn báo giờ, nơi.
  const daBatDau = toi && Date.parse(toi.bat_dau) <= Date.now();
  const ds = (coBuoi ? LOI_HOM_NAY : pha ? boCauLe(ngayLe(), pha) : LOI_NGAY_THUONG)
    .filter(c => !(daBatDau && (c.includes('{gio}') || c.startsWith('Đến sớm'))))
    .filter(c => (c.match(/\{(\w+)\}/g) || []).every(k => gt[k.slice(1, -1)]));
  const c = ds[bam((S.toi.id || '') + '|' + giaTriNgay(cn)) % ds.length];
  return c.replace(/\{(\w+)\}/g, (_, k) => gt[k]);
}


// Hộp thư và bản xem nhanh dùng cùng danh sách. Chỉ cập nhật số chưa đọc khi máy chủ đã ghi nhận.
function hopThongBao(ds, doc) {
  if (!ds || !doc) {
    const gon = h('section', { class: 'hn-tin' },
      h('div', { class: 'hn-tieu' }, h('h2', null, 'Thông báo')),
      h('p', { class: 'chu-nho' }, 'Chưa tải được thông báo.'),
      h('button', { class: 'nut phu', type: 'button', onclick: async e => {
        const nut = e.currentTarget;
        nut.disabled = true;
        const tin = await thu(() => S.db.thongBaoVaDoc(S.toi.id));
        nut.disabled = false;
        if (tin && gon.isConnected) {
          const moi = hopThongBao(...tin);
          chuong.replaceWith(moi.chuong);
          gon.replaceWith(moi.gon);
          moi.gon.querySelector('button')?.focus({ preventScroll: true });
        }
      } }, 'Thử lại'));
    const chuong = h('span', { hidden: true });
    return { gon, chuong };
  }
  const daDoc = new Set(doc);
  const dangGhi = new Set();
  const chuong = h('button', { type: 'button', class: 'hn-chuong', onclick: moDanhSach }, bieuTuong('chuong_nho'));
  const dem = h('span', { class: 'hn-dem' });
  chuong.append(dem);
  const gon = h('section', { class: 'hn-tin', 'aria-label': 'Thông báo' });
  const chuaDoc = x => !daDoc.has(x.id);
  let capNhat = null;
  function hang(x) {
    const moi = chuaDoc(x);
    const el = dong({
      tieu: x.tieu_de,
      phu: [moi ? 'Chưa đọc' : '', x.ghim ? 'Đã ghim' : '', ngay(x.dang_luc)].filter(Boolean).join(' · '),
      truoc: h('span', { class: 'hn-dau-tin' }),
      onclick: async () => {
        if (!chuaDoc(x) || dangGhi.has(x.id)) return moThongBao(x, null, true);
        dangGhi.add(x.id);
        try {
          await moThongBao(x, () => {
            daDoc.add(x.id);
            ve();
            if (capNhat) capNhat();
          });
        } finally { dangGhi.delete(x.id); }
      }
    });
    el.classList.toggle('hn-moi', moi);
    return el;
  }
  function moDanhSach() {
    let loc = false;
    const tatCa = h('button', { type: 'button', onclick: () => { loc = false; veDS(); } }, 'Tất cả');
    const chua = h('button', { type: 'button', onclick: () => { loc = true; veDS(); } });
    const tin = h('div', { class: 'hn-tin' });
    const veDS = () => {
      const con = ds.filter(chuaDoc);
      tatCa.setAttribute('aria-pressed', String(!loc));
      chua.setAttribute('aria-pressed', String(loc));
      chua.textContent = 'Chưa đọc (' + con.length + ')';
      const xem = loc ? con : ds;
      dat(tin, xem.length ? nhom(null, xem.map(hang))
        : h('p', { class: 'rong-chu', role: 'status' }, loc ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo.'));
    };
    capNhat = veDS;
    veDS();
    moSheet({ tieuDe: 'Thông báo', noiDung: h('div', null,
      h('div', { class: 'tv-loc', role: 'group', 'aria-label': 'Lọc thông báo' }, tatCa, chua), tin),
      khiDong: () => { if (capNhat === veDS) capNhat = null; } });
  }
  function ve() {
    const n = ds.filter(chuaDoc).length;
    dem.hidden = !n;
    dem.textContent = n;
    chuong.setAttribute('aria-label', n ? 'Thông báo, ' + n + ' chưa đọc' : 'Thông báo');
    dat(gon, h('div', { class: 'hn-tieu' },
      h('h2', null, 'Thông báo', n ? h('span', { class: 'hn-so' }, n, h('span', { class: 'an-sr' }, ' chưa đọc')) : null),
      ds.length ? h('button', { type: 'button', class: 'nut-chu', onclick: moDanhSach }, 'Xem tất cả', mui()) : null),
      ds.length ? nhom(null, ds.slice(0, 3).map(hang)) : h('p', { class: 'chu-nho' }, 'Chưa có thông báo.'));
  }
  ve();
  return { chuong, gon };
}

export async function manHomNay(vung) {
  const nam = namHoc();
  const pha = giaiDoan(), ngayMua = ngayLe();
  // Khi mạng chậm, thành viên vẫn mở được mã trong lúc chờ các phần khác của trang.
  const henMa = setTimeout(() => {
    if (vung.isConnected) vung.append(h('button', { class: 'nut day', type: 'button', onclick: moMaCuaToi }, bieuTuong('qr'), 'Mở mã điểm danh'));
  }, 1200);
  const batDau = Date.now();
  const nhaTruc = S.toi.loai !== 'hoc_vien' && S.toi.nha;
  const tu = new Date(batDau - (nhaTruc ? 4 : 1) * 864e5).toISOString();
  // Nạp song song, không đợi lịch lễ, khảo sát và việc riêng mới cho mở mã điểm danh.
  // Khi rời tab trong lúc nạp mô-đun thì không gọi thêm máy chủ.
  const phu = [];
  const doiKhoi = viec => {
    const cho = document.createComment('Phần bổ sung');
    const duLieu = viec.catch(() => null);
    phu.push(async () => {
      const khoi = await duLieu;
      if (cho.isConnected) cho.replaceWith(dat(document.createDocumentFragment(), khoi));
    });
    return cho;
  };
  const khaoSat = doiKhoi(import('./v-khaosat.js').then(m => vung.isConnected && m.khoiKhaoSat()));
  const viecToi = doiKhoi(import('./v-viec.js').then(m => vung.isConnected && m.khoiViecCuaToi()));
  const the24 = pha === 'giang-sinh' || pha === 'tet'
    ? doiKhoi(import('./lich-24-o.js').then(m => vung.isConnected && m.theLich24O(ngayMua))) : null;
  const [[buoi, donToi], [tb, doc], bai, san, buoiCT] = await Promise.all([
    S.db.buoiVaDon(tu, null, S.toi.id),
    S.db.thongBaoVaDoc(S.toi.id).catch(() => [null, null]), S.db.baiCuaToi().catch(() => []),
    // Mã phòng App sinh hoạt, Đấu trường (migration 0035); lỗi hoặc chưa có phòng thì không hiện hai nút.
    S.db.phongSanSinhHoat().catch(() => null),
    // Buổi của chương trình (đợt tập huấn, workshop; migration 0039) trong 30 giờ tới; lỗi thì bỏ qua.
    S.toi.loai === 'hoc_vien' ? [] : S.db.buoiChuongTrinh(new Date(Date.now() - 24 * 3600e3).toISOString(), new Date(Date.now() + 30 * 3600e3).toISOString()).catch(() => [])
  ]).finally(() => clearTimeout(henMa));
  if (!vung.isConnected) return;
  const nay = Date.now();
  const toi = buoi.find(b => Date.parse(b.bat_dau) >= batDau - 864e5 && conBuoi(b, nay));
  // Chỉ hỏi về biên bản nếu nhà mình đã trực trong 4 ngày qua, kể cả buổi đã đóng.
  const choBienBan = nhaTruc && buoi.some(b => b.nhom_truc === nhaTruc && Date.parse(b.bat_dau) <= batDau)
    ? doiKhoi(S.db.dsBienBan(tu, new Date(batDau).toISOString()).then(ds => {
      const bb = ds?.find(r => r.viet_duoc && r.trang_thai !== 'chot' && r.nhom_truc === nhaTruc);
      return bb ? nhom(null, dong({ tieu: `Nhà bạn trực buổi ${bb.ten} (${ngay(bb.bat_dau)}): chưa chốt biên bản`,
        truoc: h('div', { class: 'bieu-tuong' }, bieuTuong('phieu')), href: '#lich/bien-ban/' + bb.buoi_id })) : null;
    })) : null;
  const dangHop = toi && Date.parse(toi.bat_dau) <= nay;
  // Test đầu giờ hiện từ 12 giờ trước buổi, kể cả khi chưa điểm danh, để thành viên biết có bài.
  const ganBuoi = (b) => b.buoi_bat_dau && Math.abs(new Date(b.buoi_bat_dau) - Date.now()) < 12 * 3600e3;
  const baiMo = bai.filter(b => b.dang_lam_den || (b.da_gui === 0 && (!b.dong_luc || new Date(b.dong_luc) > new Date()) && (!b.mo_luc || new Date(b.mo_luc) <= new Date()) && (b.da_diem_danh || ganBuoi(b))));

  const hop = hopThongBao(tb, doc);

  // Dải xanh đầu màn hình: tiêu đề là ngày (rà soát 22/11/2026), lời khích lệ đổi mỗi chủ nhật, dòng phụ là họ tên và nhà.
  const nha = S.toi.nha && NHA[S.toi.nha];
  const chuaNha = !nha && S.toi.cap === 'Junior';
  const moTa = [tenDep(S.toi.ho_ten), nha ? 'Nhà\u00a0' + S.toi.nha : null, S.toi.gen !== null && S.toi.gen !== undefined ? 'Gen\u00a0' + S.toi.gen : null, khoiTV(S.toi), S.toi.cap, chuaNha ? 'chưa xếp nhà' : null].filter(Boolean).join(' · ');
  const conLai = (t) => { const p = Math.round((new Date(t) - Date.now()) / 60e3); if (p <= 0) return null; const g = Math.floor(p / 60); return 'Còn ' + (g ? g + ' giờ' : '') + (g && p % 60 ? ' ' : '') + (p % 60 ? (p % 60) + ' phút' : ''); };
  const ganBuoiToi = toi && Date.parse(toi.bat_dau) - nay < 4 * 3600e3;
  const coQuet = toi && (S.toi.la_phu_trach || (S.toi.buoi_diem_danh || []).includes(toi.id));
  const tuyenQuanMo = !!(S.caiDat.tuyen_quan && S.caiDat.tuyen_quan.mo === true);
  const oNhanh = (ten, icon, viec, so) => typeof viec === 'string'
    ? h('a', { class: 'o-nhanh', href: viec }, so ? h('span', { class: 'so-nho' }, so) : null, h('span', { class: 'bieu-tuong' }, bieuTuong(icon)), h('span', null, ten))
    : h('button', { class: 'o-nhanh', type: 'button', onclick: viec }, so ? h('span', { class: 'so-nho' }, so) : null, h('span', { class: 'bieu-tuong' }, bieuTuong(icon)), h('span', null, ten));
  // Đã xin nghỉ buổi này thì dòng chữ dưới thẻ buổi ghi trạng thái đơn (anh Long 29/11/2026).
  const lienKet = h('button', { class: 'nut-chu lien-ket-buoi', type: 'button', onclick: () => suKienBuoi(toi, capDon) });
  const veLienKet = (d) => dat(lienKet, d ? ['Đơn xin nghỉ ', nhanDon(d)] : 'Chi tiết và xin nghỉ', mui());
  const capDon = async don => {
    if (don !== undefined) return veLienKet(don);
    try { veLienKet((await S.db.donCuaToi(S.toi.id, toi.id, true))[0]); } catch (_) {}
  };
  if (toi) veLienKet(donToi.find(d => d.buoi_id === toi.id));
  // Một nút chính, nhiều nhất một nút phụ; "Chi tiết buổi, xin nghỉ" là dòng chữ.
  const nutBuoi = toi ? [
    ganBuoiToi ? h('button', { class: 'nut', type: 'button', onclick: moMaCuaToi }, bieuTuong('qr'), 'Mở mã điểm danh') : null,
    coQuet ? h('a', { class: 'nut' + (ganBuoiToi ? ' phu' : ''), href: '#quan-ly/buoi/' + toi.id }, bieuTuong('quet'), 'Quét điểm danh') : null
  ].filter(Boolean) : [];

  // Mã cá nhân giống nhau cho mọi chương trình. Chỉ đặt một nút chung khi cần,
  // giữ lối vào máy quét riêng của người phụ trách từng buổi.
  const chuongTrinh = buoiCT.filter(b => conBuoi(b, nay));
  const canMaCT = chuongTrinh.some(b => Date.parse(b.bat_dau) - nay <= 15 * 60e3 &&
    (!b.toi_vao || (b.ra_sau_phut != null && !b.toi_ra)));
  const theCT = b => h('div', { class: 'hn-ct' },
    dong({
      tieu: b.ten,
      phu: [
        h('div', null, ngayNgan(b.bat_dau), ' · ', gioCT(b), b.dia_diem ? ' · ' + b.dia_diem : ''),
        h('div', { class: 'hn-ct-ma' }, b.dot_ma, b.toi_vao ? ' · ' + daDiemDanhCT(b) : '')
      ],
      onclick: () => suKienBuoiCT(b)
    }),
    duocDiemDanhCT(b) ? h('a', { class: 'nut-chu', href: `#tap-huan/${b.dot_id}/buoi/${b.id}`,
      'aria-label': 'Điểm danh buổi ' + b.ten }, bieuTuong('quet'), 'Điểm danh') : null);
  const khoiCT = chuongTrinh.length ? h('section', { class: 'hn-ct-khoi' },
    h('div', { class: 'hn-tieu' }, h('h2', null, 'Tập huấn và workshop'),
      canMaCT ? h('button', { class: 'nut-chu', type: 'button', onclick: moMaCuaToi }, bieuTuong('qr'), 'Mã của tôi') : null),
    h('p', { class: 'chu-nho' }, 'Không tính điểm nhóm'),
    nhom(null, chuongTrinh.map(theCT))) : null;

  const mascot = linhVat();
  const anhThuong = `img/${mascot.anh}.webp`;
  const dau = h('section', { class: 'hero-hom-nay co-linh-vat' },
      // Mùa lễ: tuyết và dây đèn là con đầu tiên, không nhận chạm, nên nằm dưới mọi chữ và nút.
      pha === 'tet' ? [maiRoi(), canhMai()] : pha ? [lopTuyet(), dayDen()] : null,
      h('div', { class: 'hero-dau' },
        h('img', { class: 'logo-trang', src: 'img/logo.webp', alt: 'Logo CLB Ngoại khoa Trưng Vương' }),
        // Tên CLB bằng hạt sáng (anh Long thử 24/11/2026); bấm để đổi sang ba chặng của câu chuyện trung tâm.
        // Mùa lễ: chữ đèn "Cozy Christmas" / "Happy New Year" thay chỗ, bỏ hạt (anh Long 25/11/2026: có logo rồi, không cần tên).
        pha === 'tet' ? chuTet(ngayMua) : pha ? chuDen(pha) : chuHat(['CLB Ngoại khoa\nTrưng Vương', 'Đón Nhận', 'Trưởng thành', 'Trao lại']),
        hop.chuong, nutGiaoDien('tren-xanh')),
      // Tết: sau Mùng 10 dòng đếm ngược cần số ngày tới buổi kế tiếp (tính như biến con trong loiChao).
      pha ? dongDemNguoc(ngayMua, pha, toi ? Math.round((new Date(giaTriNgay(toi.bat_dau) + 'T12:00:00+07:00') - new Date(giaTriNgay(Date.now()) + 'T12:00:00+07:00')) / 864e5) : undefined) : null,
      h('h1', null, thuDai(nay), ', ', ngayNgan(nay)),
      h('p', { class: 'loi-chao' }, loiChao(toi, pha)),
      moTa ? h('div', { class: 'phu' }, moTa) : null,
      // Đổi hình theo mùa. Nếu ảnh lễ lỗi, dùng ảnh thường của chính mascot đang hiện.
      h('a', { class: 'linh-vat', href: '#ho-so', 'aria-label': 'Hồ sơ của tôi', title: mascot.anh === 'kurama' ? 'Kurama · Hắc Cửu Vĩ Hồ' : null },
        h('img', { src: pha ? anhLinhVatLe(mascot.anh, S.toi.id || '', ngayMua, pha) : anhThuong, alt: '',
          onerror: pha ? e => { const i = e.currentTarget; if (!i.dataset.lui) { i.dataset.lui = '1'; i.src = anhThuong; } } : null })));

  const luc = toi && conLai(toi.bat_dau);
  const theBuoi = toi ? h('section', { class: 'the-buoi' },
    h('div', { class: 'dau-the' },
      h('span', { class: 'nhan-the' }, giaTriNgay(toi.bat_dau) === giaTriNgay(nay) ? 'Buổi hôm nay' : 'Buổi sắp tới'),
      dangHop ? h('span', { class: 'the-nhan dung hn-dang' }, 'Đang diễn ra')
        : luc && Date.parse(toi.bat_dau) - nay < 864e5 ? h('span', { class: 'the-nhan dung' }, luc) : null),
    h('div', { class: 'hn-buoi' },
      dauNgay(toi.bat_dau),
      h('div', { class: 'chi-tiet' },
        h('h2', null, toi.ten),
        h('div', null, bieuTuong('dong_ho'), gioCT(toi)),
        toi.dia_diem ? h('div', null, bieuTuong('ghim'), toi.dia_diem) : null,
        toi.nhom_truc ? h('div', null, h('i', { class: 'cham-nha', style: NHA[toi.nhom_truc] ? `background:${NHA[toi.nhom_truc].mau}` : null }), 'Nhà trực · ', toi.nhom_truc) : null)),
    nutBuoi.length ? h('div', { class: 'nut-buoi' + (nutBuoi.length === 2 ? ' hai' : '') }, nutBuoi) : null,
    lienKet)
    : h('section', { class: 'the-buoi' }, h('p', null, 'Chưa có buổi sinh hoạt nào sắp tới.'),
      h('a', { class: 'nut-chu lien-ket-buoi', href: '#lich' }, 'Xem lịch sinh hoạt', mui()));

  // Bốn việc hay dùng nằm cố định một chỗ. Khi thẻ buổi đã có nút "Mở mã điểm danh", ô đầu đổi thành Lịch (anh Long 22/11/2026).
  const nhanh = h('section', { class: 'hn-nhanh', 'aria-label': 'Truy cập nhanh' },
    h('div', { class: 'luoi-nhanh' },
      ganBuoiToi ? oNhanh('Lịch', 'lich', '#lich') : oNhanh('Mã điểm\u00a0danh', 'qr', moMaCuaToi),
      oNhanh('Điểm nhóm', 'sao', '#lich/diem-nhom'),
      oNhanh('Làm bài', 'test', '#post-test', baiMo.length || null),
      // Junior chưa có nhà không gửi bài nhóm (anh Long 23/11/2026): ô thứ tư là Hồ sơ.
      chuaNha ? oNhanh('Hồ sơ', 'ho_so', '#ho-so') : oNhanh('Gửi bài', 'gui', '#gui-bai')),
    // Hai nút vào App sinh hoạt, Đấu trường (anh Long 10/12/2026), mở thẻ mới như trang Gửi bài.
    // Bản chạy thử không gắn ?p=: cau_noi.js của sân sẽ lưu mã giả đè lên mã phòng thật trên trình duyệt này.
    san && (san.sh || san.dt) ? h('div', { class: 'luoi-nhanh luoi-san' }, [
      ['App sinh hoạt', 'nguoi', 'sinh-hoat', san.sh], ['Đấu trường', 'khien', 'dau-truong', san.dt]
    ].filter(x => x[3]).map(([ten, icon, thuMuc, p]) => h('a', { class: 'o-nhanh', href: `${SAN}${thuMuc}/index.html` + (S.demo ? '' : `?p=${encodeURIComponent(p)}`), target: '_blank', rel: 'noopener' },
      h('span', { class: 'bieu-tuong' }, bieuTuong(icon)), h('span', null, ten), h('span', { class: 'mo-ngoai' }, bieuTuong('mo_ngoai'))))) : null);

  // Thành viên có thể vừa được quét mã trong khi vẫn đang ở Hôm nay.
  async function chonBai(b, nut) {
    if (b.da_diem_danh || b.dang_lam_den) return moBai(b);
    nut.disabled = true;
    const ds = await thu(() => S.db.baiCuaToi());
    nut.disabled = false;
    if (!ds || !nut.isConnected) return;
    const moi = ds.find(x => x.id === b.id);
    if (moi) moBai(moi); else location.hash = 'post-test';
  }
  const baiLam = baiMo.length ? nhom('Bài cần làm', baiMo.map(b => dong({
      tieu: b.tieu_de,
      phu: b.dang_lam_den ? 'Đang làm dở, hạn ' + gio(b.dang_lam_den)
        : !b.da_diem_danh ? `Test đầu giờ · ${b.so_cau} câu · ${b.thoi_gian_phut} phút · Mở sau khi điểm danh`
        : (b.dong_luc ? 'Hạn ' + ngayGio(b.dong_luc) : `${b.so_cau} câu · ${b.thoi_gian_phut} phút`),
      truoc: h('div', { class: 'bieu-tuong' }, bieuTuong('test')), onclick: e => chonBai(b, e.currentTarget)
    }))) : null;

  // Trên màn hẹp, đưa bốn lối tắt lên ngay dưới thẻ buổi.
  dat(vung, dau,
    h('div', { class: 'hn-noi-dung' },
      h('div', { class: 'hn-chinh' }, theBuoi, baiLam, khoiCT, viecToi),
      h('div', { class: 'hn-ben' }, nhanh, hop.gon, the24,
        // Khảo sát đang mở chưa gửi (migration 0021); quản trị, Ban cố vấn thấy thêm dòng kết quả.
        khaoSat,
        choBienBan,
        // Lịch tuần khả thi chuyển vào tab Công cụ (anh Long 24/11/2026).
        tuyenQuanMo ? nhom(null, dong({ truoc: h('div', { class: 'bieu-tuong' }, bieuTuong('phieu')), tieu: 'Tuyển quân đang mở', phu: 'Phiếu đánh giá thí sinh', href: '#tuyen-quan' })) : null,
        // Junior được xếp nhà tại tiệc Tất niên, trước Tết Nguyên đán (anh Long đính chính 25/11/2026; trước đó ghi "chọn nhà sau Tết").
        chuaNha ? h('a', { class: 'the-chon-nha', href: '#lich/diem-nhom' },
          h('div', { class: 'tieu' }, 'Bạn sẽ được xếp nhà trong tiệc Tất niên'),
          h('div', { class: 'phu' }, 'Trước đó chuyên cần và điểm test vẫn ghi cho bạn, chưa cộng vào điểm nhóm.'),
          h('div', { class: 'sau-nha' }, DS_NHA.map(n => h('span', { style: `--nha-goc:${NHA[n].mau};--nha-nen:${NHA[n].nhat}`, title: n }, h('img', { src: `img/${NHA[n].anh}.webp`, alt: n }))))) : null)),
    h('p', { class: 'chu-nho giua-chu' }, 'Năm học ' + nam.nhan));
  vung.classList.add('co-hero');
  await Promise.all(phu.map(chen => chen()));
}

export const soanThongBao = (cu, sauKhi) => {
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const x = f.elements;
      if (!x.td.value.trim()) return;
      const o = { tieu_de: x.td.value.trim(), noi_dung: x.nd.value.trim() || null, ghim: x.g.checked };
      const ok = await thu(() => cu ? S.db.suaThongBao(cu.id, o) : S.db.themThongBao(Object.assign(o, { tac_gia: S.toi.id })), cu ? 'Đã lưu' : 'Đã đăng thông báo');
      if (ok) { s.dong(); sauKhi(); }
    }
  },
    h('div', { class: 'nhom' },
      oNhap('Tiêu đề', { name: 'td', value: cu ? cu.tieu_de : '', required: true }),
      oNhap('Nội dung', { the: 'textarea', name: 'nd', value: cu ? cu.noi_dung : '', rows: 6 }),
      oBat('Ghim lên đầu', { name: 'g', checked: cu ? cu.ghim : false })),
    h('button', { class: 'nut day', type: 'submit' }, cu ? 'Lưu' : 'Đăng'));
  const s = moSheet({ tieuDe: cu ? 'Sửa thông báo' : 'Thông báo mới', noiDung: f });
};
