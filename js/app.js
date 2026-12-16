// Khởi động, đăng nhập, khung điều hướng.
import { S, donDep } from './state.js';
import { $, h, dat, dong, bieuTuong, oNhap, ngay, NHA, moTaTV, datKhoiTV, dangTai, dongHetSheet, anhDaiDien, bannerCLB, phienBan } from './ui.js';
import { api, chuanMa } from './api.js';
import { manHomNay, moMaCuaToi } from './v-homnay.js';
import { manLich } from './v-lich.js';
import { manSoanLich, manKhoLich } from './v-soanlich.js';
import { manDiemNhom } from './v-diemnhom.js';
import { manPostTest, manLamBai, manKetQua } from './v-test.js';
import { manHoSo } from './v-hoso.js';
import { tuyenQuanLy, thanhNho } from './v-quanly.js';
import { manCongCu, manGoiNgauNhien, coCongCu, khoiTaoTimCongCu } from './v-congcu.js';
import { manTuyenQuan } from './v-tuyenquan.js';
import { tuyenTapHuan } from './v-dot.js';
import { tuyenHocVien } from './v-hocvien.js';
import { manGuiBai } from './v-guibai.js';
import { manBaiGiay, manQlBaiGiay } from './v-baigiay.js';
import { manKhaoSat } from './v-khaosat.js';
import { manLichTuan } from './v-lichtuan.js';
import { manDieuPhoi } from './v-dieuphoi.js';
import { manTapHuanVien } from './v-taphuanvien.js';
import { tuyenViec, manLichBan } from './v-viec.js';
import { nutGiaoDien, apGiaoDienDaLuu } from './nut-giao-dien.js';
import { apMuaLe } from './mua-le.js';
import { khoiDongSW } from './sw-dang-ky.js';
import { oNoi, dongLoi, baoLoi, nutGo, dangKiem } from './o-dang-nhap.js';
import { canHoi, noiDungHoiLai, noiDungTuChoi, noiDungThongBao, oDongY, manQlDuLieu, PHIEN_BAN } from './v-dulieu.js';

const goc = $('#app');
const q = new URLSearchParams(location.search);

/* Thanh tab tối đa 5 mục (anh Long chốt 21/11/2026). `cung`: các trang con vẫn tô sáng tab này.
   - Post-test và Gửi bài chung tab "Bài làm", chuyển qua lại bằng nút hai nửa ở đầu màn hình.
   - Tab Công cụ (24/11/2026) thay tab Quản lý và tab Tập huấn, đường dẫn vẫn là #quan-ly; Lịch tuần khả thi chuyển vào đây.
   - Tuyển quân không còn là tab: khi mở, lối vào là thẻ đầu màn hình Hôm nay và dòng trong Công cụ. */
const TAB = [
  { id: 'hom-nay', ten: 'Hôm nay', icon: 'hom_nay' },
  { id: 'lich', ten: 'Lịch', icon: 'lich' },
  { id: 'post-test', ten: 'Bài làm', icon: 'test', cung: ['gui-bai'] },
  { id: 'ho-so', ten: 'Hồ sơ', icon: 'ho_so' },
  { id: 'quan-ly', ten: 'Công cụ', icon: 'quan_ly', dk: coCongCu, cung: ['tap-huan', 'tap-huan-vien', 'tuyen-quan', 'lich-tuan', 'dieu-phoi', 'viec', 'lich-ban'] }
];
// Học viên các đợt tập huấn dùng bộ tab riêng: không có lịch CLB, post-test, quản lý.
const TAB_HV = [
  { id: 'hom-nay', ten: 'Hôm nay', icon: 'hom_nay' },
  { id: 'lich', ten: 'Khóa học', icon: 'lich', cung: ['khoa'] },
  { id: 'tai-lieu', ten: 'Tài liệu', icon: 'test' },
  { id: 'ket-qua', ten: 'Kết quả', icon: 'sao' },
  { id: 'ho-so', ten: 'Hồ sơ', icon: 'ho_so' }
];
const laHocVien = () => S.toi && S.toi.loai === 'hoc_vien';

export const denTrang = (duong) => { if (location.hash === '#' + duong) tuyen(); else location.hash = duong; };

async function tuyen() {
  donDep(); dongHetSheet();
  const [dau, ...con] = location.hash.replace(/^#\/?/, '').split('/');
  const tab = dau || 'hom-nay';
  dat($('#khung-tab'), (laHocVien() ? TAB_HV : TAB.filter(t => !t.dk || t.dk())).map(t =>
    h('button', { class: 'tab', type: 'button', 'aria-current': t.id === tab || (t.cung || []).includes(tab) ? 'page' : null, onclick: () => denTrang(t.id) },
      h('span', { class: 'vien-tab' }, bieuTuong(t.icon)), h('span', { class: 'ten-tab' }, t.ten),
      t.id === 'quan-ly' && S.soCho ? h('span', { class: 'cham' }, S.soCho) : null)));
  // Thanh logo chỉ ở trang gốc của mỗi tab; Hôm nay đã có dải xanh riêng, trang con có thanh quay lại.
  goc.dataset.dauApp = !con.length && tab !== 'lich-tuan' && !(tab === 'hom-nay' && !laHocVien()) ? 'co' : '';
  // Mỗi lần chuyển trang có vùng vẽ riêng. Kết quả đến muộn không ghi đè tab mới.
  const vung = h('main', { id: 'vung', class: 'noi-dung', tabindex: '-1', 'aria-busy': 'true' }, dangTai());
  $('#vung').replaceWith(vung);
  const muc = $('#khung-tab [aria-current] .ten-tab');
  document.title = muc ? muc.textContent + ' · Thành viên NKTV' : 'Thành viên NKTV';
  window.scrollTo(0, 0);
  try {
    if (laHocVien()) await tuyenHocVien(vung, tab, con);
    else if (tab === 'lich') {
      if (con[0] === 'soan') await manSoanLich(vung, con[1], con[2]);
      else if (con[0] === 'kho') await manKhoLich(vung);
      else if (con[0] === 'diem-nhom') await manDiemNhom(vung);
      else if (con[0] === 'bien-ban') await (await import('./v-bienban.js')).manBienBan(vung, con[1]);
      else await manLich(vung);
    }
    else if (tab === 'post-test') {
      if (con[0] === 'lam') await manLamBai(vung, con[1]);
      else if (con[0] === 'ket-qua') await manKetQua(vung, con[1]);
      else if (con[0] === 'phieu') await manBaiGiay(vung, con[1]);
      else if (con[0] === 'phieu-ql') await manQlBaiGiay(vung, con[1], con[2]);
      else await manPostTest(vung);
    } else if (tab === 'gui-bai') manGuiBai(vung);
    else if (tab === 'khao-sat') await manKhaoSat(vung, con);
    else if (tab === 'lich-tuan') await manLichTuan(vung);
    else if (tab === 'dieu-phoi') await manDieuPhoi(vung, con);
    else if (tab === 'tap-huan-vien') await manTapHuanVien(vung, con);
    else if (tab === 'viec') await tuyenViec(vung, con);
    else if (tab === 'lich-ban') await manLichBan(vung, con);
    else if (tab === 'tuyen-quan') await manTuyenQuan(vung, con);
    else if (tab === 'tap-huan') await tuyenTapHuan(vung, con);
    else if (tab === 'ho-so') await manHoSo(vung, con[0]);
    else if (tab === 'quan-ly') {
      if (con[0] === 'du-lieu') await manQlDuLieu(vung, thanhNho);
      else if (con[0] === 'goi') await manGoiNgauNhien(vung, con[1]);
      else if (con[0] === 'sao-24') await (await import('./lich-24-o.js')).manBangSao(vung);
      else if (con.length) await tuyenQuanLy(vung, con);
      else {
        await manCongCu(vung);
        xepHaiCot(vung);
        khoiTaoTimCongCu(vung);
      }
    }
    else await manHomNay(vung);
  } catch (e) {
    console.error(e);
    dat(vung, h('div', { class: 'rong-chu', role: 'alert' }, e.message || 'Không tải được dữ liệu.',
      h('div', { class: 'hang-nut', style: 'margin-top:14px' },
        tab === 'hom-nay' && !laHocVien() ? h('button', { class: 'nut', type: 'button', onclick: moMaCuaToi }, bieuTuong('qr'), 'Mở mã điểm danh') : null,
        h('button', { class: 'nut phu', type: 'button', onclick: tuyen }, 'Thử lại'))));
  } finally {
    vung.removeAttribute('aria-busy');
    if (vung.isConnected && document.activeElement === document.body) vung.focus({ preventScroll: true });
  }
}

/** Gói mỗi nhãn nhóm với nhóm ngay sau nó, để màn hình rộng xếp được hai cột (Công cụ). */
function xepHaiCot(vung) {
  const con = [...vung.children];
  con.forEach((el, i) => {
    if (!el.classList.contains('nhom')) return;
    const nhan = con[i - 1] && con[i - 1].classList.contains('nhan-nhom') ? con[i - 1] : null;
    const khoi = h('div', { class: 'khoi-cot' });
    el.before(khoi);
    if (nhan) khoi.append(nhan);
    khoi.append(el);
  });
  vung.classList.add('hai-cot');
}

/* Màn đăng nhập và thẻ công khai luôn nền sáng: logo nét đậm chìm trên nền tối, và không đặt nền tròn sau logo. */
function nenSang(bat) {
  const r = document.documentElement;
  if (bat) r.dataset.theme = 'light'; else delete r.dataset.theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = bat || !m.media.includes('dark') ? '#F5F6F4' : '#0E1822'; });
}

function dungKhung() {
  apGiaoDienDaLuu();
  apMuaLe();   // mùa lễ cuối năm (mua-le.js): chỉ gắn khi đang mùa, sau đăng nhập
  const nha = S.toi.nha && NHA[S.toi.nha];
  document.documentElement.style.setProperty('--tab-nen', 'var(--be-mat)');
  dat(goc, h('div', { class: 'khung' },
    h('nav', { class: 'thanh-tab', 'aria-label': 'Điều hướng chính', id: 'thanh-tab' },
      h('div', { class: 'logo-ben' }, h('img', { src: 'img/logo.webp', alt: '' }), h('span', null, 'CLB Ngoại khoa', h('br'), 'Trưng Vương'), nutGiaoDien()),
      h('div', { id: 'khung-tab', style: 'display:contents' }),
      h('div', { class: 'phien-ben' }, phienBan().replace(' · ', '\n'))),   // chỉ hiện ở thanh bên máy tính (hai dòng cho vừa); điện thoại xem cuối Hồ sơ
    // Logo CLB ở đầu mỗi màn trên điện thoại (máy tính đã có ở thanh bên).
    h('header', { class: 'dau-app' },
      h('img', { class: 'logo-dau', src: 'img/logo.webp', alt: 'Logo CLB Ngoại khoa Trưng Vương' }),
      h('span', { class: 'ten-dau' }, 'CLB Ngoại khoa', h('br'), 'Trưng Vương'),
      h('div', { class: 'dau-phai' }, nutGiaoDien(), h('a', { href: '#ho-so', 'aria-label': 'Hồ sơ của tôi' }, anhDaiDien(S.toi)))),
    h('main', { id: 'vung', class: 'noi-dung' })));
  if (nha) { goc.classList.add('co-nha'); goc.style.setProperty('--nha-goc', nha.mau); }
  window.addEventListener('hashchange', tuyen);
  tuyen();
}

/* ---------- Dữ liệu cá nhân: trang công khai, hỏi lại, sau khi từ chối ---------- */
function manDuLieu() {
  nenSang(true);
  dat(goc, h('div', { class: 'man-ngoai man-du-lieu' },
    h('a', { class: 'nut-chu', href: location.pathname + (S.demo ? location.search.replace(/[?&]du-lieu[^&]*/, '').replace(/^&/, '?') : ''), style: 'align-self:flex-start;margin-left:-6px;text-decoration:none' }, '‹ Mở app thành viên'),
    h('img', { class: 'logo-nho-ngoai', src: 'img/logo.webp', alt: 'Logo CLB Ngoại khoa Trưng Vương' }),
    h('h1', { class: 'tieu-de-serif' }, 'Dữ liệu cá nhân của bạn'),
    h('div', { class: 'gach-ngan' }),
    noiDungThongBao('thu')));
}

function manHoiLai(dy) {
  nenSang(true);
  dat(goc, h('div', { class: 'man-ngoai' },
    h('img', { class: 'logo-nho-ngoai', src: 'img/logo.webp', alt: 'Logo CLB Ngoại khoa Trưng Vương' }),
    noiDungHoiLai(dy, {
      tiepTuc: () => dungKhung(),
      tuChoi: async () => { await S.db.dangXuat(); manTuChoi(); }
    })));
}

function manTuChoi() {
  nenSang(true);
  window.removeEventListener('hashchange', tuyen);
  history.replaceState(null, '', location.pathname + location.search);
  goc.classList.remove('co-nha');
  dat(goc, h('div', { class: 'man-ngoai' },
    h('img', { class: 'logo-nho-ngoai', src: 'img/logo.webp', alt: 'Logo CLB Ngoại khoa Trưng Vương' }),
    noiDungTuChoi(),
    h('button', { class: 'nut phu day', type: 'button', onclick: () => manDangNhap() }, 'Về giao diện đăng nhập')));
}
// Rút lại đồng ý từ Hồ sơ › Dữ liệu của tôi.
window.addEventListener('nktv-tu-choi', async () => { await S.db.dangXuat(); manTuChoi(); });

/* ---------- Thẻ công khai khi quét bằng camera thường ---------- */
async function manThe(khoa) {
  nenSang(true);
  dat(goc, h('div', { class: 'man-ngoai' }, dangTai()));
  let t = null, loi = '';
  try { t = await S.db.theCongKhai(khoa); } catch (e) { loi = e.message; }
  const nha = t && t.nha && NHA[t.nha];
  dat(goc, h('div', { class: 'man-ngoai' + (nha ? ' co-nha' : ''), style: nha ? `--nha-goc:${nha.mau}` : null },
    t ? h('div', { class: 'the-cong-khai' },
      h('div', { class: 'dau' }, h('img', { src: nha ? `img/${nha.anh}.webp` : 'img/logo.webp', alt: '' })),
      h('div', { class: 'than' },
        h('div', { class: 'ten' }, t.ho_ten),
        h('div', { style: 'color:var(--chu-2);margin:6px 0 12px' }, moTaTV(t)),
        h('span', { class: 'the-nhan ' + (t.hoat_dong ? 'dung' : '') }, t.hoat_dong ? 'Đang hoạt động' : 'Đã ngừng hoạt động')))
      : h('div', { class: 'rong-chu' }, loi || 'Mã này không thuộc thành viên nào.'),
    h('p', { class: 'chu-nho giua-chu', style: 'margin:18px 0 14px' }, 'CLB Ngoại Khoa Trưng Vương - Trường ĐH Y Khoa Phạm Ngọc Thạch'),
    h('a', { class: 'nut phu', href: location.pathname + (S.demo ? location.search.replace(/[?&]the=[^&]*/, '') : '') }, 'Mở app thành viên')));
}

/* ---------- Tra cứu giấy chứng nhận, không cần đăng nhập ----------
   Mã in trên giấy. Ai có mã thì xem được họ tên, đợt và mức của đúng giấy đó;
   hàm tra_chung_nhan không trả về email, số điện thoại hay điểm từng bài. */
const MUC_CN = {
  xuat_sac: ['Xuất sắc', 'dung'], hoan_thanh: ['Hoàn thành', 'dung'],
  hoan_thanh_ghi_chu: ['Hoàn thành có ghi chú', 'phep'], tham_du: ['Tham dự', 'tre'],
  chua_hoan_thanh: ['Chưa hoàn thành', 'vang']
};
async function manChungNhan(ma) {
  nenSang(true);
  dat(goc, h('div', { class: 'man-ngoai' }, dangTai()));
  let c = null, loi = '';
  if (ma) { try { c = await S.db.traChungNhan(ma); } catch (e) { loi = e.message; } }
  const oMa = oNhap('Mã trên giấy', { name: 'ma', value: ma || '', placeholder: 'XQ2627-0001-K3PW', autocapitalize: 'characters', required: true });
  const form = h('form', { onsubmit: (e) => { e.preventDefault(); const v = form.elements.ma.value.trim(); if (v) manChungNhan(v); } },
    h('div', { class: 'nhom' }, oMa), h('button', { class: 'nut day', type: 'submit' }, 'Tra cứu'));
  dat(goc, h('div', { class: 'man-ngoai' },
    h('img', { class: 'logo-lon', src: 'img/logo.webp', alt: 'Logo CLB Ngoại Khoa Trưng Vương' }),
    h('h1', { class: 'ten-clb' }, 'CLB Ngoại Khoa Trưng Vương'),
    h('p', { class: 'khau-hieu' }, 'Tra cứu giấy chứng nhận'),
    c ? h('div', { class: 'the-cong-khai' }, h('div', { class: 'than' },
      h('div', { class: 'ten' }, c.ho_ten),
      h('div', { style: 'color:var(--chu-2);margin:6px 0 4px' }, c.dot_ten),
      h('div', { class: 'chu-nho', style: 'margin-bottom:12px' }, 'Mã ', c.ma),
      h('span', { class: 'the-nhan ' + (c.con_hieu_luc ? MUC_CN[c.muc][1] : 'vang') },
        c.con_hieu_luc ? MUC_CN[c.muc][0] : 'Giấy đã thu hồi'),
      c.ghi_chu ? h('p', { class: 'chu-nho', style: 'margin-top:10px' }, c.ghi_chu) : null,
      h('p', { class: 'chu-nho', style: 'margin-top:10px' }, 'Cấp ngày ', ngay(c.cap_luc))))
      : ma ? h('div', { class: 'rong-chu' }, loi || 'Không có giấy chứng nhận nào mang mã này.') : null,
    form,
    h('p', { class: 'chu-nho giua-chu', style: 'margin:16px 0 14px' }, 'Trang này chỉ cho biết giấy có thật và còn hiệu lực hay không.'),
    h('a', { class: 'nut phu', href: location.pathname }, 'Mở app thành viên')));
  if (!ma) (oMa.querySelector('input')).focus({ preventScroll: true });
}

/* ---------- Đăng nhập và kích hoạt ----------
   Trước 18/11/2026 chỉ có một màn, "Kích hoạt bằng mã" là dòng chữ nhỏ dưới cùng, nên nhiều
   người lần đầu dùng app điền mã kích hoạt vào ô mật khẩu. Nay chia ba màn, mỗi màn hỏi đúng
   một câu, và hai lựa chọn "Đăng nhập" với "Kích hoạt bằng mã" hiện ngang nhau. */

// han: số ngày mã kích hoạt còn dùng được (0002/0009: thành viên 30 ngày; 0013/0017: học viên 90 ngày).
const CUA = {
  thanh_vien: { ten: 'Thành viên CLB', phu: 'Mã bắt đầu bằng NKTV', icon: 'nguoi', mau: 'NKTV-001', ai: 'Ban nhân sự', han: 30 },
  hoc_vien: { ten: 'Học viên tập huấn', phu: 'Mã bắt đầu bằng HV', icon: 'ho_so', mau: 'HV00001', ai: 'Ban tổ chức đợt', han: 90 }
};

const lienKetDuLieu = () => location.pathname + '?du-lieu' + (S.demo ? '&demo=' + (q.get('demo') || '') : '');
const khungNgoai = ({ tieuDe, phu, lui, vai, nhap }, ...con) => {
  nenSang(true);
  const tieu = h('h2', { id: 'tieu-de-dn', tabindex: '-1' }, tieuDe);
  const dangChon = !!$('.man-dang-nhap');
  dat(goc, h('main', { class: 'man-ngoai man-dang-nhap' + (nhap ? ' dang-nhap-ma' : '') },
    h('header', { class: 'nhan-dien-dn' },
      bannerCLB('banner-ngoai'),
      h('h1', { class: 'ten-clb' }, 'CLB Ngoại Khoa ', h('br'), 'Trưng Vương'),
      h('p', { class: 'khau-hieu' }, 'Đón Nhận – Trưởng thành – Trao lại'),
      h('div', { class: 'gach-ngan giua', 'aria-hidden': 'true' })),
    h('section', { class: 'khung-dn', 'aria-labelledby': 'tieu-de-dn' },
      h('div', { class: 'dau-dn' },
        lui ? h('button', { class: 'nut-chu lui-dn', type: 'button', onclick: lui }, h('span', { 'aria-hidden': 'true' }, '‹'), 'Quay lại') : null,
        h('span', { class: 'kicker' }, vai || 'App thành viên')),
      tieu,
      phu ? h('p', { class: 'goi-y-dn' }, phu) : null,
      ...con,
      h('a', { class: 'chan-du-lieu', href: lienKetDuLieu() },
        bieuTuong('khien'), h('span', { class: 'hang' }, 'Dữ liệu cá nhân của bạn'),
        h('small', null, 'CLB thu thập gì và bạn có quyền gì? · v' + PHIEN_BAN)),
      h('p', { class: 'phien-ngoai' }, phienBan()))));
  window.scrollTo(0, 0);
  if (dangChon && !nhap) tieu.focus({ preventScroll: true });
};

function manDangNhap(baoLoi = '') {
  khungNgoai({ tieuDe: 'Chọn loại tài khoản', phu: 'Đăng nhập hoặc kích hoạt bằng mã do CLB cấp.' },
    baoLoi ? h('p', { class: 'loi-o', role: 'alert' }, baoLoi) : null,
    h('div', { class: 'nhom' }, Object.keys(CUA).map(k => dong({
      tieu: CUA[k].ten, phu: CUA[k].phu,
      truoc: h('div', { class: 'bieu-tuong' }, bieuTuong(CUA[k].icon)),
      onclick: () => manChonViec(k)
    }))));
}

function manChonViec(loai, maCu = '') {
  const v = CUA[loai];
  khungNgoai({ tieuDe: v.ten, lui: () => manDangNhap() },
    h('div', { class: 'nhom' },
      dong({ tieu: 'Đăng nhập', phu: 'Đã có mật khẩu', truoc: h('div', { class: 'bieu-tuong' }, bieuTuong('khoa')), onclick: () => manNhap(loai, 'dang-nhap', maCu) }),
      dong({ tieu: 'Kích hoạt bằng mã', phu: 'Lần đầu sử dụng hoặc quên mật khẩu', truoc: h('div', { class: 'bieu-tuong' }, bieuTuong('phieu')), onclick: () => manNhap(loai, 'kich-hoat', maCu) })),
    h('p', { class: 'goi-y-dn' }, 'Nếu quên mật khẩu, hãy xin mã kích hoạt mới từ ', v.ai, '.'));
}

function manNhap(loai, cheDo, maCu = '') {
  const v = CUA[loai], kh = cheDo !== 'dang-nhap', quen = cheDo === 'dat-lai';
  // Ô nhập kiểu nhãn nổi (Lucian #403, anh Long chọn 24/11/2026); tên ô, gợi ý, tự điền giữ như cũ.
  const ma = oNoi(loai === 'hoc_vien' ? 'Mã học viên' : 'Mã thành viên',
    { name: 'ma', value: maCu, autocomplete: 'username', placeholder: v.mau, autocapitalize: 'characters', spellcheck: 'false', required: true });
  const code = kh ? oNoi('Mã kích hoạt', { name: 'code', autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false', required: true }) : null;
  const mk = oNoi(kh ? 'Mật khẩu mới (từ 8 ký tự)' : 'Mật khẩu',
    { name: 'mk', type: 'password', autocomplete: kh ? 'new-password' : 'current-password', required: true }, true);
  const msg = dongLoi();
  const live = h('p', { class: 'u403-live', role: 'status' });
  const nut = nutGo(quen ? 'Đặt lại và đăng nhập' : kh ? 'Kích hoạt và đăng nhập' : 'Đăng nhập', { disabled: kh });
  // Kích hoạt lần đầu: hai ô đồng ý, không đánh dấu sẵn; nút chỉ bấm được khi đã chọn ô bắt buộc.
  const dongY = kh ? oDongY((ok) => { nut.disabled = !ok; }) : null;
  const form = h('form', {
    class: 'u403 u403-form', novalidate: true,
    onsubmit: async (e) => {
      e.preventDefault();
      if (nut.classList.contains('is-busy') || nut.classList.contains('is-ok')) return;
      const f = form.elements, m = chuanMa(f.ma.value, loai);
      msg.classList.remove('is-on');
      if (!m) return baoLoi(ma, msg, 'Cần nhập mã, ví dụ ' + v.mau + '.');
      if (kh && !f.code.value.trim()) return baoLoi(code, msg, 'Cần nhập mã kích hoạt.');
      if (!f.mk.value) return baoLoi(mk, msg, 'Cần nhập mật khẩu.');
      if (kh && f.mk.value.length < 8) return baoLoi(mk, msg, 'Mật khẩu cần ít nhất 8 ký tự.');
      if (kh && !dongY.giaTri().dong_y) return baoLoi(null, msg, 'Cần đọc và chọn ô đồng ý bắt buộc.');
      dangKiem(nut, true); live.textContent = 'Đang kiểm tra';
      try {
        if (kh) await S.db.kichHoat(m, f.code.value, f.mk.value, loai);
        await S.db.dangNhap(m, f.mk.value, loai);
        // Ghi lời đồng ý ngay sau khi có phiên. Ghi hỏng thì màn hình hỏi lại sẽ hiện, nên không chặn đăng nhập.
        if (kh) { const d = dongY.giaTri(); await S.db.ghiDongY(PHIEN_BAN, true, d.dang_anh, 'kich_hoat').catch(e => console.warn(e)); }
        dangKiem(nut, false); nut.classList.add('is-ok'); live.textContent = 'Đã đăng nhập';
        // Để dấu tích kịp hiện trước khi vào app.
        await new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650));
        await vaoApp();
      } catch (er) {
        dangKiem(nut, false); nut.classList.remove('is-ok'); live.textContent = '';
        baoLoi(kh ? code : mk, msg, er.message);
      }
    }
  },
    ma, code, mk, msg, dongY ? dongY.el : null, nut, live);
  // Chỉ chuyển mã tài khoản khi quay lại hoặc đổi cách đăng nhập, không chuyển mật khẩu hay mã kích hoạt.
  const giuMa = (tiep) => () => {
    if (!nut.classList.contains('is-busy') && !nut.classList.contains('is-ok')) tiep(form.elements.ma.value.trim());
  };
  khungNgoai(
    { tieuDe: quen ? 'Đặt lại mật khẩu' : kh ? 'Kích hoạt bằng mã' : 'Đăng nhập',
      phu: kh ? (quen ? 'Xin mã kích hoạt mới từ ' + v.ai + '.' : 'Nhập mã kích hoạt do ' + v.ai + ' cấp.') +
        ' Mã dùng một lần trong ' + v.han + ' ngày.' : null,
      vai: v.ten, nhap: true, lui: giuMa(m => manChonViec(loai, m)) },
    form,
    h('button', { class: 'nut-chu doi-cach-dn', type: 'button', onclick: giuMa(m => manNhap(loai, kh ? 'dang-nhap' : 'dat-lai', m)) },
      kh ? 'Đã có mật khẩu? Đăng nhập' : 'Quên mật khẩu?'));
  (chuanMa(maCu, loai) ? form.elements[kh ? 'code' : 'mk'] : form.elements.ma).focus();
}

async function vaoApp() {
  S.toi = await S.db.toi();
  if (!S.toi) {
    await S.db.dangXuat();
    return manDangNhap('Tài khoản này chưa gắn với ai. Báo lại cho Ban nhân sự hoặc Ban tổ chức đợt của bạn.');
  }
  // Lệch giờ giữa máy này và máy chủ, để mã động và giờ quét không sai khi đồng hồ điện thoại chạy lệch.
  if (S.toi.bay_gio) S.lech = new Date(S.toi.bay_gio).getTime() - Date.now();
  const [cd, kh, so, { can, dy, loi }] = await Promise.all([
    S.db.caiDat(laHocVien()).catch(() => ({})),
    laHocVien() ? [] : S.db.khoiThanhVien().catch(() => []),
    S.toi.la_phu_trach ? S.db.demCho('don').catch(() => 0) : 0, canHoi()
  ]);
  S.caiDat = cd; datKhoiTV(kh); S.soCho = so;
  // Chưa đồng ý phiên bản thông báo hiện hành (kể cả người kích hoạt trước khi có thông báo): hỏi trước khi vào app.
  if (loi) return dat(goc, h('div', { class: 'man-ngoai' },
    h('p', { class: 'rong-chu', role: 'alert' }, 'Chưa kiểm tra được lựa chọn về dữ liệu cá nhân của bạn. Kiểm tra kết nối rồi thử lại.'),
    h('button', { class: 'nut day', type: 'button', onclick: () => location.reload() }, 'Thử lại'),
    h('button', { class: 'nut-chu day-chu', type: 'button', onclick: async () => { await S.db.dangXuat(); manDangNhap(); } }, 'Đăng xuất')));
  if (can) return manHoiLai(dy);
  dungKhung();
}

/* ---------- Bắt đầu ---------- */
(async function () {
  const noiBo = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  S.demo = noiBo && q.has('demo');
  khoiDongSW(noiBo);
  if (S.demo) {
    const { demo } = await import('./demo.js');
    S.db = demo(q.get('demo'));
    document.body.append(h('div', { class: 'tuy-nhap' }, 'Bản chạy thử · dữ liệu giả'));
  } else S.db = api;
  try {
    if (q.get('the')) return await manThe(q.get('the'));
    if (q.has('cn')) return await manChungNhan(q.get('cn'));
    if (q.has('du-lieu')) return manDuLieu();
    if (S.db.coPhien()) await vaoApp(); else manDangNhap();
  } catch (e) {
    console.error(e);
    if (e.status === 401) { await S.db.dangXuat(); manDangNhap(); return; }
    dat(goc, h('div', { class: 'man-ngoai' }, h('div', { class: 'rong-chu' }, e.message || 'Không kết nối được máy chủ.'), h('button', { class: 'nut phu', type: 'button', onclick: () => location.reload() }, 'Thử lại')));
  }
})();
