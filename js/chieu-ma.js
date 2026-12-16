// Trang chiếu mã điểm danh cho học viên tự quét (Gói 5). Máy chủ kiểm ở tu_diem_danh (migration 0043).
import { S, khiRoi } from './state.js';
import { h, dat, qrSvg, ngayGio } from './ui.js';
// Mã chiếu đổi sau 10 giây (anh Long 12/12/2026, migration 0044); mã cá nhân vẫn 20 giây (ma-dong.js).
const BUOC = 10;

const hex = (buf) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const F_GIAY = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const F_PHUT = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
const PHUT = 60e3;

/** Mã chiếu của khung 10 giây chứa gioMs (giờ đã chỉnh theo máy chủ). Ký chuỗi chieu.<buổi>.<w>, tách miền với mã cá nhân. */
export async function taoMaChieu(ma, biMat, buoiId, gioMs) {
  const w = Math.floor(gioMs / 1000 / BUOC);
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(biMat), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const ky = hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`chieu.${String(buoiId).toLowerCase()}.${w}`))).slice(0, 12).toUpperCase();
  return { chu: `NKTV2.${ma}.${w}.${ky}`, w };
}

/** Khung giờ nhận tự quét, cùng mốc với máy chủ (C1 bước 10 và 16). */
export function trongKhungChieu(b, nayMs) {
  const bd = new Date(b.bat_dau).getTime();
  const kt = b.ket_thuc ? new Date(b.ket_thuc).getTime() : bd + 4 * 60 * PHUT;
  const mocVao = bd + 30 * PHUT;
  return { trongKhung: nayMs >= bd - 30 * PHUT && nayMs <= kt + 120 * PHUT, conNhanVao: nayMs <= mocVao, mocVao };
}

/** Mở trang chiếu toàn màn hình. Gọi thẳng trong lần bấm để requestFullscreen được phép. */
export async function moChieuMa(b, { khiDong } = {}) {
  const truoc = document.activeElement;   // trả tiêu điểm về nút đã bấm khi đóng (khuôn hinhCau)
  const goc = h('div', { class: 'chieu-ma', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mã điểm danh buổi ' + b.ten });
  document.body.append(goc);
  try { goc.requestFullscreen && goc.requestFullscreen().catch(() => {}); } catch (_) {}
  let hen = 0, henDem = 0, khoaMan = null, daDong = false, dangDem = false;
  const dong = (taiLai = true) => {
    if (daDong) return; daDong = true;
    clearInterval(hen); clearInterval(henDem);
    try { khoaMan && khoaMan.release(); } catch (_) {}
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (_) {}
    document.removeEventListener('keydown', khiPhim);
    document.removeEventListener('visibilitychange', xinLai);
    document.removeEventListener('visibilitychange', doiHienThi);
    goc.remove();
    try { if (truoc && truoc.focus) truoc.focus({ preventScroll: true }); } catch (_) {}
    if (taiLai && khiDong) khiDong();
  };
  // Tách nhịp vẽ mã khỏi nhịp hỏi số tổng. Khi quay lại phải tạo mã theo giờ hiện tại ngay.
  const doiHienThi = () => {
    clearInterval(hen); clearInterval(henDem);
    if (document.hidden || daDong) return;
    ve(); hen = setInterval(ve, 250);
    dem(); henDem = setInterval(dem, 10000);
  };
  const khiPhim = (e) => { if (e.key === 'Escape') dong(); };
  // Khóa màn hình sáng tự nhả khi đổi cửa sổ: xin lại khi trang hiện lại (buổi dài 3 giờ).
  const xinLai = async () => {
    if (daDong || document.hidden || !navigator.wakeLock || (khoaMan && !khoaMan.released)) return;
    try {
      khoaMan = await navigator.wakeLock.request('screen');
      if (daDong) await khoaMan.release();
    } catch (_) {}
  };
  document.addEventListener('keydown', khiPhim);
  document.addEventListener('visibilitychange', xinLai);
  khiRoi(() => dong(false)); // Đã chuyển trang, không tải lại bảng điểm danh sắp bị gỡ.
  const nutToan = h('button', { class: 'nut nho phu', type: 'button', onclick: () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else goc.requestFullscreen && goc.requestFullscreen().catch(() => {}); } }, 'Toàn màn hình');
  const nutDong = h('button', { class: 'nut nho', type: 'button', onclick: () => dong() }, 'Đóng');
  const hop = h('div', { class: 'cm-qr' }), vach = h('i'), dongHo = h('div', { class: 'cm-gio' });
  const vangDai = h('div', { class: 'cm-vang', hidden: true }), so = h('div', { class: 'cm-so' }, '…'), soRa = h('div', { class: 'cm-so-ra' });
  dat(goc,
    h('div', { class: 'cm-nut' }, nutToan, nutDong),
    h('div', { class: 'cm-dau' },
      h('img', { src: 'img/logo.webp', alt: '', class: 'cm-logo' }),
      h('div', { class: 'cm-ten' }, b.ten),
      h('div', { class: 'cm-phu' }, [ngayGio(b.bat_dau), b.dia_diem].filter(Boolean).join(' · ')),
      h('div', { class: 'cm-huong' }, 'Mở app NKTV › Hôm nay › Quét mã trên màn hình chiếu, rồi đưa camera vào mã này. Vào lớp quét một lần, lúc về quét lại.'),
      vangDai),
    h('div', { class: 'cm-giua' }, hop, h('div', { class: 'chieu-vach' }, vach), dongHo),
    h('div', { class: 'cm-chan' }, so, soRa));
  nutDong.focus();
  xinLai();

  let khoa;
  try {
    khoa = await S.db.maDongCuaToi();
    S.lech = new Date(khoa.bay_gio).getTime() - Date.now();
  } catch (_) {
    dat(hop, h('div', { style: 'color:#000;padding:8%;text-align:center;font-size:1.25rem' }, 'Cần mạng để mở mã chiếu. Kiểm tra mạng rồi thử lại.'));
    return;
  }
  if (daDong) return;

  let wCu = -1, dangVe = false, giayCu = -1;
  const ve = async () => {
    const nay = Date.now() + (S.lech || 0), w = Math.floor(nay / 1000 / BUOC);
    vach.style.transform = `scaleX(${(BUOC - (nay / 1000) % BUOC) / BUOC})`;
    const giay = Math.floor(nay / 1000);
    if (giay === giayCu) return;
    giayCu = giay;
    dongHo.textContent = F_GIAY.format(new Date(nay));
    const k = trongKhungChieu(b, nay);
    vangDai.hidden = k.trongKhung && k.conNhanVao;
    if (!vangDai.hidden) vangDai.textContent = !k.trongKhung ? 'Ngoài giờ của buổi này, học viên quét sẽ bị từ chối.' : `Từ ${F_PHUT.format(new Date(k.mocVao))} chỉ người đã vào mới tự quét ra được. Bạn tới muộn cần Ban tổ chức quét Mã điểm danh.`;
    if (w === wCu || dangVe) return;
    dangVe = true;
    try { const m = await taoMaChieu(khoa.ma, khoa.bi_mat, b.id, nay); if (!daDong) { dat(hop, qrSvg(m.chu)); wCu = w; } }
    catch (_) { dat(hop, h('div', { style: 'color:#000;padding:8%;text-align:center' }, 'Trình duyệt này không tạo được mã. Mở app bằng Chrome hoặc Safari.')); clearInterval(hen); }
    dangVe = false;
  };
  let chuSo = '';
  const dem = async () => {
    if (dangDem || document.hidden || daDong) return;
    dangDem = true;
    try {
      const r = await S.db.soTongBuoi(b.id);
      if (daDong) return;
      chuSo = `Đã điểm danh vào: ${(r.dung || 0) + (r.tre || 0)}/${r.tong || 0}`;
      so.textContent = chuSo;
      soRa.textContent = b.ra_sau_phut !== null && b.ra_sau_phut !== undefined ? `Đã điểm danh ra: ${r.da_ra || 0}` : '';
    } catch (_) { so.textContent = chuSo ? chuSo + ' (chưa cập nhật)' : 'Chưa đếm được'; }
    finally { dangDem = false; }
  };
  document.addEventListener('visibilitychange', doiHienThi);
  doiHienThi();
}
