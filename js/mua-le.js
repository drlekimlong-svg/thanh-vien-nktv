// Giao diện mùa lễ (anh Long duyệt kế hoạch 0.2 ngày 25/11/2026; Tết duyệt 01/12/2026, phương án Mai vàng).
// 01/12–27/12 Giáng sinh ("Cozy Christmas"), 28/12–03/01 Năm mới ("Happy New Year"), theo ngày giờ Việt Nam, năm nào cũng tự chạy.
// Tết Nguyên đán theo âm lịch: Mùng 1 − 19 ngày đến Mùng 1 + 15 ngày (2027: 18/01–21/02), mỗi năm thêm một dòng vào TET.
// Quản trị chọn Tự động / Bật ngay / Tắt (cai_dat.giang_sinh); mỗi thành viên tắt được trên máy mình (localStorage).
// Chỉ thành viên CLB; học viên các đợt không thấy. Tắt thì không gắn data-mua, không nạp css/giang-sinh.css: app y như cũ.
import { S } from './state.js';
import { h, giaTriNgay } from './ui.js';

export const KHOA_MAY = 'nktv-mua-le';
// Bản chạy thử trên máy nhận ?ngay=YYYY-MM-DD và ?mua=giang-sinh|nam-moi|tet để thử trước mùa.
const thamSo = (k) => S.demo ? new URLSearchParams(location.search).get(k) : null;
/** Ngày hiện tại theo giờ Việt Nam, dạng YYYY-MM-DD. */
export const ngayLe = () => thamSo('ngay') || giaTriNgay(Date.now());

/* ---------- Lịch Tết theo âm lịch Việt Nam ----------
   Âm lịch không suy được từ ngày dương cố định, nên mỗi năm thêm một dòng (Mùng 1 và 23 tháng Chạp), như migration 0028.
   2027: Mùng 1 Tết Đinh Mùi thứ Bảy 06/02; 28 tháng Chạp là 04/02 (Thông báo 11483/TB-BNV) nên tháng Chạp thiếu,
   giao thừa tối 29 Chạp 05/02, ông Công ông Táo 30/01. Năm chưa có dòng thì mùa Tết không bật. */
export const TET = { 2027: { mung1: '2027-02-06', ongTao: '2027-01-30' } };
// Khung mùa Tết anh Long chốt 01/12/2026 (18/01–21/02/2027): từ thứ Hai sau buổi cuối trước Tết đến hết kỳ CLB nghỉ Tết.
export const TET_TRUOC = 19, TET_SAU = 15;
const lech = (a, b) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5);
export const canChi = (y) => ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'][y % 10] + ' ' + ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'][y % 12];
/** Tết của năm dương lịch chứa ngày này: { mung1, ongTao, d: số ngày tính từ Mùng 1 (âm là trước Tết), cc: năm can chi } hoặc null. */
export function tetCua(ngay) {
  const t = TET[ngay.slice(0, 4)];
  return t ? Object.assign({ d: lech(ngay, t.mung1), cc: canChi(Number(t.mung1.slice(0, 4))) }, t) : null;
}
/** Nhãn âm lịch của một ngày quanh Tết: "23 Chạp" đến "29 Chạp", rồi "Mùng 1", "Mùng 2"… (23 tháng Chạp lấy từ bảng TET). */
export function nhanAmLich(ngay) {
  const t = tetCua(ngay); if (!t) return '';
  return t.d < 0 ? (23 + lech(ngay, t.ongTao)) + ' Chạp' : 'Mùng ' + (t.d + 1);
}
/** Mã đợt Lịch ô (migration 0030) cho bảng sao và thẻ Hôm nay: 'giang-sinh-2026', 'tet-2027'; null khi ngoài mùa.
    Tháng 1–2 trước 23 tháng Chạp vẫn là đợt Giáng sinh năm trước (để quản trị xem, chốt muộn); Tết xem được tới Mùng 1 + 29. */
export function dotLich(ngay) {
  const y = Number(ngay.slice(0, 4)), md = ngay.slice(5), t = TET[y];
  if (t && ngay >= t.ongTao) return lech(ngay, t.mung1) <= 29 ? 'tet-' + y : null;
  if (md >= '12-01') return 'giang-sinh-' + y;
  return md < '03-01' ? 'giang-sinh-' + (y - 1) : null;
}

/** Giai đoạn theo ngày: Giáng sinh, Năm mới so bằng chuỗi MM-DD nên không phụ thuộc năm; Tết theo bảng TET. */
export const phaTheoNgay = (ngay) => {
  const md = ngay.slice(5), t = tetCua(ngay);
  return md >= '12-01' && md <= '12-27' ? 'giang-sinh' : md >= '12-28' || md <= '01-03' ? 'nam-moi'
    : t && t.d >= -TET_TRUOC && t.d <= TET_SAU ? 'tet' : null;
};
export const cheDoQT = () => { const v = S.caiDat && S.caiDat.giang_sinh; return v === 'bat' || v === 'tat' ? v : 'tu_dong'; };
export function mayDaTat() { try { return localStorage.getItem(KHOA_MAY) === 'tat'; } catch (_) { return false; } }
export function datMay(bat) { try { if (bat) localStorage.removeItem(KHOA_MAY); else localStorage.setItem(KHOA_MAY, 'tat'); } catch (_) {} apMuaLe(); }
export const laThanhVienCLB = () => !!S.toi && S.toi.loai === 'thanh_vien';

/** Mùa lễ của cả CLB với người này, chưa tính công tắc trên máy: null, 'giang-sinh', 'nam-moi' hoặc 'tet'. */
export function muaChung() {
  if (!laThanhVienCLB() || cheDoQT() === 'tat') return null;
  const ep = thamSo('mua');
  if (ep === 'giang-sinh' || ep === 'nam-moi' || ep === 'tet') return ep;
  const n = ngayLe();
  // Quản trị "Bật ngay" ngoài khung ngày: tháng 1–2 (năm đã có dòng TET) bật Tết, tháng khác bật Giáng sinh.
  return phaTheoNgay(n) || (cheDoQT() === 'bat' ? (n.slice(5) < '03-01' && TET[n.slice(0, 4)] ? 'tet' : 'giang-sinh') : null);
}
/** Giai đoạn đang hiện trên máy này. Ưu tiên: quản trị Tắt → máy này tắt → quản trị Bật ngay → theo ngày. */
export const giaiDoan = () => mayDaTat() ? null : muaChung();

/** Gắn hoặc gỡ lớp mùa lễ; gọi khi dựng khung app và khi đổi công tắc. */
export function apMuaLe() {
  const pha = giaiDoan(), goc = document.documentElement;
  if (!pha) { delete goc.dataset.mua; return null; }
  // Một thẻ link cho cả hai tệp: đổi mùa thì đổi href, để luật của mùa cũ (cùng :root[data-mua]) không còn áp.
  const href = pha === 'tet' ? 'css/tet.css' : 'css/giang-sinh.css', link = document.getElementById('css-mua-le');
  if (!link) document.head.append(h('link', { id: 'css-mua-le', rel: 'stylesheet', href }));
  else if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  goc.dataset.mua = pha;
  return pha;
}

/** Dòng đếm ngược trên ngày. Tết: conBuoi là số ngày tới buổi sinh hoạt kế tiếp (v-homnay.js tính), dùng sau Mùng 10; không có buổi thì ghi ngày âm lịch. */
export function demNguoc(ngay, pha, conBuoi) {
  if (pha === 'tet') {
    const t = tetCua(ngay); if (!t) return '';
    if (ngay === t.ongTao) return '23 tháng Chạp, tiễn ông Công ông Táo';
    if (t.d === -1) return 'Tối nay giao thừa';
    if (t.d < 0) return `Còn ${-t.d} ngày tới Tết ${t.cc}`;
    if (t.d === 0) return 'Mùng 1 Tết ' + t.cc;
    if (t.d <= 9) return `Mùng ${t.d + 1} Tết`;
    if (t.d === 14) return 'Rằm tháng Giêng';
    return conBuoi >= 1 ? `Còn ${conBuoi} ngày tới buổi đầu xuân` : `${t.d + 1} tháng Giêng`;
  }
  const md = ngay.slice(5), d = Number(md.slice(3)), nam = Number(ngay.slice(0, 4)) + (md >= '12-01' ? 1 : 0);
  if (pha === 'nam-moi') {
    if (md === '12-31') return 'Tối nay giao thừa';
    if (md === '01-01') return 'Chúc mừng năm mới ' + nam;
    return md >= '12-01' ? `Còn ${32 - d} ngày tới năm ${nam}` : 'Năm mới ' + nam;
  }
  if (md >= '12-01' && md < '12-24') return `Còn ${25 - d} ngày tới Giáng sinh`;
  return md === '12-24' ? 'Tối nay là đêm Giáng sinh' : md === '12-25' ? 'Giáng sinh an lành' : 'Mùa Giáng sinh';
}

/* Lời chào mùa lễ (anh Long duyệt 25/11/2026; "đồng hành" thay "đi cùng"). Dấu ~ là dấu cách không ngắt,
   để bóng nói không tách từ ghép xuống hàng. Ngày có buổi, v-homnay.js vẫn dùng nhóm câu "hôm nay" (giờ, nơi). */
const g = (s) => s.replace(/~/g, ' ');
const LOI_GIANG_SINH = [
  'Giáng~sinh an~lành, {ten}. Hẹn bạn ở buổi~tới',
  'Tháng~12 nhiều bài~thi, mỗi tuần một~bước là đủ',
  'Mùa~lạnh rồi, giữ~ấm và giữ lịch sinh~hoạt nhé',
  'Một năm Đón~Nhận nhiều điều, cảm~ơn bạn đã đồng~hành cùng~CLB',
  'Món~quà cho khóa~sau là điều bạn học~kỹ hôm~nay',
  'Cuối năm bận thì xin~nghỉ sớm trong app để nhà~{nha} sắp~xếp',
  'Còn {con} ngày nữa là gặp~lại cả~CLB, mặc~ấm nhé',
  // Anh Long thêm 25/11/2026.
  'Trong mùa Giáng~sinh này, hãy cùng tìm~hiểu về CLB nhé'
];
// Câu gắn với Lịch 24 ô, thiệp "người bí ẩn" và đi chơi Noel: chỉ dùng tới hết 24/12 (anh Long thêm 25/11/2026).
const LOI_TRUOC_NOEL = [
  'Mỗi ngày mở một câu, bạn biết thêm một~chút về CLB',
  'Bạn đã viết thiệp Giáng~sinh cho “người bí~ẩn” chưa?',
  'Nhóm mình dự~định đi~chơi Noel ngày nào?'
];
const LOI_NAM_MOI = [
  'Năm~{nam} sắp khép~lại, cảm~ơn {ten} đã đồng~hành cùng~CLB',
  'Năm~mới đi~đều từng~buổi, nhà~{nha} đồng~hành cùng bạn',
  'Nhìn~lại một kỹ~năng bạn đã vững hơn trong năm~nay',
  'Một năm Trưởng~thành nữa đang chờ, hẹn bạn ở buổi~tới',
  'Nghỉ Tết dương~lịch xong, nhớ xem lịch buổi~tới nhé'
];
/* Lời chúc mùa Tết: anh Long duyệt bộ nháp 01/12/2026 và dặn dùng những câu chúc Tết người Việt hay nói
   (an khang thịnh vượng, vạn sự như ý, sức khỏe dồi dào), giữ giọng ấm. Bộ dưới đây viết lại theo ý đó, chờ anh xem lại.
   {cc} là năm can chi; ngày có buổi, v-homnay.js vẫn dùng nhóm câu "hôm nay". */
const LOI_DON_TET = [
  'Xuân an~khang, Tết đoàn~viên. Chúc {ten} về~quê đón~Tết bình~an',
  'Tết đến xuân~về, chúc bạn sức~khỏe dồi~dào, nghỉ~ngơi thật đủ',
  'Cuối năm rồi, chúc {ten} thi đâu đậu~đó, Tết thật thong~thả',
  'Cảm~ơn {ten} một năm đồng~hành cùng~CLB. Chúc bạn năm~mới an~khang',
  'Năm~mới sắp~về, chúc nhà~{nha} một mùa Tết sum~vầy, đủ~đầy'
];
// Riêng Junior chưa xếp nhà (Junior được xếp nhà trong tiệc Tất niên): có nhà rồi thì câu tự thôi hiện.
const LOI_JUNIOR_TET = 'Tiệc Tất~niên này bạn sẽ có nhà, chúc bạn một mùa Tết đủ~đầy';
const LOI_XUAN = [
  'Chúc {ten} năm~mới an~khang thịnh~vượng, vạn~sự như~ý',
  'Đầu xuân chúc bạn sức~khỏe dồi~dào, học~hành tấn~tới',
  'Năm {cc}, chúc nhà~{nha} vạn~sự hanh~thông, đồng~hành thật vững',
  'Còn {con} ngày nữa là gặp~lại cả~CLB. Chúc bạn một năm vững~tay, bình~an',
  'Xuân này thêm một năm Đón~Nhận, Trưởng~thành và Trao~lại. Chúc {ten} năm~mới như~ý'
];
// Câu riêng theo ngày âm lịch: khóa là số ngày tính từ Mùng 1; 'ongTao' là 23 tháng Chạp.
const TET_RIENG = {
  ongTao: 'Hôm nay tiễn ông~Táo về~trời, chúc {ten} một năm~mới an~khang',
  '-1': 'Tối nay giao~thừa, chúc {ten} và gia~đình năm~mới sum~vầy, bình~an',
  0: 'Chúc~mừng năm~mới, {ten}. An~khang thịnh~vượng, vạn~sự như~ý',
  1: 'Mùng~2 Tết, chúc {ten} sức~khỏe dồi~dào, Tết thật ấm bên người~thân',
  2: 'Mùng~3 Tết thầy, chúc {ten} một năm học~hành tấn~tới',
  14: 'Rằm tháng~Giêng, chúc {ten} một năm tròn~đầy, vạn~sự hanh~thông'
};
const NGAY_LE = {
  '12-24': 'Đêm Giáng~sinh an~lành, {ten}. Ai đi~trực, cả~CLB cảm~ơn bạn',
  '12-25': 'Giáng~sinh an~lành, {ten}. Cảm~ơn bạn một năm đồng~hành cùng~CLB',
  '12-31': 'Tối nay giao~thừa, chúc {ten} một tối thật ấm bên người~thân và bạn~bè',
  '01-01': 'Chúc~mừng năm~mới, {ten}. Chúc bạn một năm vững~tay, bình~an'
};
/** Bộ câu cho ngày không có buổi: [câu riêng của ngày lễ] hoặc cả bộ của giai đoạn. {nam} đã thay sẵn; câu "sắp khép lại" bỏ từ 01/01. */
export function boCauLe(ngay, pha) {
  if (pha === 'tet') {
    const t = tetCua(ngay), cc = (c) => g(c.replace('{cc}', t ? t.cc : ''));
    const rieng = t && TET_RIENG[ngay === t.ongTao ? 'ongTao' : t.d];
    if (rieng) return [cc(rieng)];
    const jr = !!S.toi && S.toi.cap === 'Junior' && !S.toi.nha;
    return (t && t.d < 0 ? LOI_DON_TET.concat(jr ? [LOI_JUNIOR_TET] : []) : LOI_XUAN).map(cc);
  }
  const md = ngay.slice(5);
  if (NGAY_LE[md] && phaTheoNgay(ngay) === pha) return [g(NGAY_LE[md])];
  if (pha === 'nam-moi') return LOI_NAM_MOI.filter(c => md >= '12-01' || !c.includes('{nam}')).map(c => g(c.replace('{nam}', ngay.slice(0, 4))));
  return (md >= '12-01' && md <= '12-24' ? LOI_GIANG_SINH.concat(LOI_TRUOC_NOEL) : LOI_GIANG_SINH).map(g);
}

/** Chữ đèn cạnh logo thay chữ hạt: mỗi chữ một màu đèn, ba nhóm nhấp nháy đuổi nhau (CSS lo phần màu và nhịp). */
export function chuDen(pha) {
  const chu = pha === 'nam-moi' ? 'Happy New Year' : 'Cozy Christmas';
  let i = 0;
  return h('p', { class: 'chu-den', role: 'img', 'aria-label': chu }, [...chu].map(c => c === ' '
    ? h('span', { class: 'cach', 'aria-hidden': 'true' }, ' ')
    : h('span', { class: `d${(i % 4) + 1} k${(i++ % 3) + 1}`, 'aria-hidden': 'true' }, c)));
}

const SVG = (s) => { const d = document.createElement('div'); d.innerHTML = s; return d.firstChild; };
const SAO = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2l1.9 4.1 4.5.5-3.4 3 1 4.4L8 10.9 4 13.2l1-4.4-3.4-3 4.5-.5z" fill="currentColor"/></svg>';
export const dongDemNguoc = (ngay, pha, conBuoi) => h('p', { class: 'dem-nguoc' }, SVG(pha === 'tet' ? HINH_MAI : SAO), g(demNguoc(ngay, pha, conBuoi).replace(/ (?=\S+$)/, '~')));
/** Dây đèn mép trên dải xanh: ba đoạn võng, mỗi đoạn ba bóng (hình học đơn giản). */
export function dayDen() {
  const MAU = ['#F2D58A', '#FFFFFF', '#F4A29B'];
  let s = '<svg class="day-den" viewBox="0 0 400 26" preserveAspectRatio="xMidYMin meet" aria-hidden="true"><path class="day" d="M0 3Q50 22 100 3T200 3T300 3T400 3"/>', k = 0;
  for (let d = 0; d < 4; d++) for (const t of [0.25, 0.5, 0.75]) {
    const x = d * 100 + 100 * t, y = (1 - t) * (1 - t) * 3 + 2 * (1 - t) * t * 22 + t * t * 3;
    s += `<rect x="${(x - 1.4).toFixed(1)}" y="${(y - 0.5).toFixed(1)}" width="2.8" height="3" rx=".6" fill="rgba(255,255,255,.55)"/><circle class="den" cx="${x}" cy="${(y + 5.6).toFixed(1)}" r="3.4" fill="${MAU[k++ % 3]}"/>`;
  }
  return SVG(s + '</svg>');
}
export const lopTuyet = () => h('div', { class: 'tuyet', 'aria-hidden': 'true' });

/* ---------- Tết · Mai vàng (bản xem thử TAI_LIEU_APP_THANH_VIEN/GIAO_DIEN_TET_2026-12-01) ---------- */
const canhHoa = (cx, cy, r, mau) => [0, 1, 2, 3, 4].map(k => { const a = (k * 72 - 90) * Math.PI / 180;
  return `<circle cx="${(cx + Math.cos(a) * r * .62).toFixed(1)}" cy="${(cy + Math.sin(a) * r * .62).toFixed(1)}" r="${(r * .5).toFixed(1)}" fill="${mau(k)}"/>`; }).join('');
/** Bông mai năm cánh (hình học đơn giản): dòng đếm ngược và ô đúng của Lịch Tết. */
export const HINH_MAI = `<svg viewBox="0 0 16 16" aria-hidden="true">${canhHoa(8, 8, 6.4, () => 'currentColor')}<circle cx="8" cy="8" r="1.8" fill="#C2791B"/></svg>`;
/** Nụ mai xanh: ô trả lời sai hoặc hết giờ của Lịch Tết. */
export const HINH_NU = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14V7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="8" cy="5.4" rx="2.6" ry="3.6" fill="currentColor"/><path d="M8 10c-2.4-.2-3.8-1.4-4.2-3 2 .1 3.4.9 4.2 3zM8 11c2.2-.4 3.4-1.6 3.6-3.2-1.8.3-3 1.2-3.6 3.2z" fill="currentColor" opacity=".7"/></svg>';
/** Chữ cạnh logo thay chữ hạt: "Xuân Đinh Mùi"; ba ngày Tết "Chúc Mừng Năm Mới" (anh Long chốt chữ tiếng Việt). */
export function chuTet(ngay) {
  const t = tetCua(ngay), chu = t && t.d >= 0 && t.d <= 2 ? 'Chúc Mừng Năm Mới' : 'Xuân ' + (t ? t.cc : '');
  return h('p', { class: 'chu-tet' }, h('span', null, chu.replace(/ /g, '\u00a0')));
}
/** Cành mai sau mascot: nhánh nâu sẫm, tám bông nở lần lượt một lần, năm nụ. Không nhận chạm. */
export function canhMai() {
  const hoa = (cx, cy, r, tre) => `<g class="bong" style="animation-delay:${tre}s">${canhHoa(cx, cy, r, (k) => k % 2 ? '#F2C94C' : '#F7D25C')}<circle cx="${cx}" cy="${cy}" r="${(r * .28).toFixed(1)}" fill="#C2791B"/></g>`;
  const nu = (cx, cy) => `<ellipse class="bong" cx="${cx}" cy="${cy}" rx="2.4" ry="3.2" fill="#E9C766"/>`;
  return SVG('<svg class="le-trang-tri canh-mai" viewBox="0 0 168 128" aria-hidden="true"><g fill="none" stroke="#2F1F14" stroke-linecap="round" stroke-opacity=".85">'
    + '<path d="M172 118C146 112 124 96 106 76S66 40 24 24" stroke-width="3.4"/><path d="M106 77C101 90 93 99 80 106" stroke-width="2"/>'
    + '<path d="M64 42C61 30 55 20 46 11" stroke-width="1.8"/><path d="M140 107C137 97 131 89 121 84" stroke-width="1.8"/><path d="M84 57C78 54 70 54 62 57" stroke-width="1.4"/></g>'
    + hoa(152, 110, 8, .1) + hoa(121, 83, 7, .25) + hoa(103, 70, 7.5, .4) + hoa(80, 106, 6.5, .55) + hoa(84, 55, 6.5, .7) + hoa(60, 40, 7, .85) + hoa(46, 11, 5.5, 1) + hoa(24, 24, 6.5, 1.15)
    + nu(136, 100) + nu(93, 92) + nu(70, 51) + nu(38, 18) + nu(114, 96) + '</svg>');
}
/** Lớp cánh mai rơi (CSS thuần trong css/tet.css), nằm dưới chữ và nút. */
export const maiRoi = () => h('div', { class: 'le-trang-tri mai-roi', 'aria-hidden': 'true' });

const bam = (s) => { let x = 5381; for (const c of s) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0; return x; };
/** Ảnh mascot mùa lễ (img/le/<nhà>-<tư thế>.webp, ảnh Codex anh Long gửi 25/11/2026).
    Tư thế: 1 mũ, 2 khăn, 3 ném tuyết, 4 Năm mới. 24–25/12 dùng 1; Năm mới dùng 4; ngày khác mỗi người một tư thế 1–3, đổi mỗi ngày. */
export function anhLinhVatLe(anh, id, ngay, pha) {
  // Tết (ảnh Codex anh Long gửi 01/12/2026, img/le/tet/<nhà>-<n>.webp): 1 chúc Tết, 2 lì xì, 3 cành mai, 4 khai bút.
  // Trước Tết: chúc Tết, cành mai; Mùng 1–3: chúc Tết, lì xì, khai bút; đầu xuân: lì xì, cành mai, khai bút. Mỗi người một dáng, đổi mỗi ngày.
  if (pha === 'tet') {
    const t = tetCua(ngay), d = t ? t.d : 0, ds = d < 0 ? [1, 3] : d <= 2 ? [1, 2, 4] : [2, 3, 4];
    return `img/le/tet/${anh}-${ds[bam(id + '|' + ngay) % ds.length]}.webp`;
  }
  const md = ngay.slice(5);
  const n = pha === 'nam-moi' ? 4 : md === '12-24' || md === '12-25' ? 1 : 1 + bam(id + '|' + ngay) % 3;
  return `img/le/${anh}-${n}.webp`;
}
