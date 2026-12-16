// Công cụ giao diện dùng chung: dựng phần tử, sheet kéo được, thông báo nhanh, định dạng ngày giờ.
export const $ = (s, g = document) => g.querySelector(s);

/** Dựng phần tử an toàn: chữ luôn đi qua textContent, không qua innerHTML. */
export function h(the, tt, ...con) {
  const el = document.createElement(the);
  if (tt) for (const k of Object.keys(tt)) {
    const v = tt[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'hidden' || k === 'selected') el[k] = !!v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  chen(el, con);
  return el;
}
function chen(el, con) {
  for (const c of con) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) chen(el, c);
    else el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
}
export function dat(el, ...con) { el.replaceChildren(); chen(el, con); return el; }

const SVG = {
  tim: '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/></g>',
  chuong_nho: '<path d="M18 9a6 6 0 0 0-12 0c0 4-2 5-2 7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1c0-2-2-3-2-7Zm-8 11a2.5 2.5 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  hom_nay: '<path d="M12 3.5 3.8 10v9.2c0 .7.6 1.3 1.3 1.3H9v-6h6v6h3.9c.7 0 1.3-.6 1.3-1.3V10z" fill="currentColor"/>',
  lich: '<path d="M7 2.8v2.4M17 2.8v2.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M5.4 4.4h13.2A2.4 2.4 0 0 1 21 6.8v11.8a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 18.6V6.8a2.4 2.4 0 0 1 2.4-2.4Zm-.6 5.2v9c0 .3.3.6.6.6h13.2c.3 0 .6-.3.6-.6v-9z" fill="currentColor"/><path d="M7 12.4h3v2.8H7zM14 12.4h3v2.8h-3z" fill="currentColor"/>',
  test: '<path d="M6.4 2.8h8.2L20 8.2v10.6a2.4 2.4 0 0 1-2.4 2.4H6.4A2.4 2.4 0 0 1 4 18.8V5.2a2.4 2.4 0 0 1 2.4-2.4Z" fill="currentColor"/><path d="m8 14 2.4 2.4L16 11" stroke="var(--tab-nen, #fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  ho_so: '<circle cx="12" cy="8" r="4.4" fill="currentColor"/><path d="M3.8 20.4c.7-4.2 4-6.6 8.2-6.6s7.5 2.4 8.2 6.6c.1.5-.3.9-.8.9H4.6c-.5 0-.9-.4-.8-.9Z" fill="currentColor"/>',
  quan_ly: '<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="8" cy="6.5" r="2.5" fill="currentColor"/><circle cx="16" cy="12" r="2.5" fill="currentColor"/><circle cx="10" cy="17.5" r="2.5" fill="currentColor"/>',
  quet: '<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M4.5 12h15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  qr: '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M13.5 13.5h3v3h-3zM17 17h3v3h-3z" fill="currentColor"/>',
  chuong: '<path d="M12 3a6 6 0 0 0-6 6c0 4.6-1.4 6.3-2.1 7.1-.5.5-.1 1.4.6 1.4h15c.7 0 1.1-.9.6-1.4C19.4 15.3 18 13.6 18 9a6 6 0 0 0-6-6Z" fill="currentColor"/><path d="M9.8 20a2.3 2.3 0 0 0 4.4 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  nguoi: '<circle cx="9" cy="8" r="3.6" fill="currentColor"/><path d="M2.5 19c.5-3.4 3.2-5.2 6.5-5.2s6 1.8 6.5 5.2c.1.4-.3.8-.7.8H3.2c-.4 0-.8-.4-.7-.8Z" fill="currentColor"/><circle cx="17" cy="9" r="2.8" fill="currentColor" opacity=".6"/><path d="M17 13.5c2.6 0 4.5 1.4 4.9 4 .1.4-.2.7-.6.7H17.400c0-1.800-.6-3.500-1.900-4.600.5-.1 1-.100 1.500-.100Z" fill="currentColor" opacity=".6"/>',
  don: '<path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="currentColor"/><path d="M8 8h8M8 12h8M8 16h5" stroke="var(--tab-nen, #fff)" stroke-width="1.8" stroke-linecap="round"/>',
  sao: '<path d="m12 3 2.7 5.8 6.3.8-4.600 4.300 1.200 6.200L12 17.100 6.400 20.100l1.200-6.200L3 9.600l6.300-.8z" fill="currentColor"/>',
  khoa: '<path d="M7 10V7.500a5 5 0 0 1 10 0V10" stroke="currentColor" stroke-width="2" fill="none"/><rect x="4.500" y="10" width="15" height="11" rx="2.400" fill="currentColor"/>',
  bieu_do: '<path d="M5 20V12M12 20V5M19 20v-5" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>',
  phieu: '<path d="M9 2.8h6a1 1 0 0 1 1 1v1.6a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Z" fill="currentColor"/><path d="M6.4 4.4h.6v1a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-1h.6A2.4 2.4 0 0 1 20 6.8v11.8a2.4 2.4 0 0 1-2.4 2.4H6.4A2.4 2.4 0 0 1 4 18.6V6.8a2.4 2.4 0 0 1 2.4-2.4Z" fill="currentColor"/><path d="m8 13.6 2 2 4.6-4.6" stroke="var(--tab-nen, #fff)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  gui: '<path d="M3.5 10.3 19.9 3.7c.7-.3 1.4.4 1.1 1.1l-6.6 16.4c-.3.8-1.4.7-1.6-.1l-1.7-6.4-6.4-1.7c-.8-.2-.9-1.300-.1-1.600Z" fill="currentColor"/><path d="m11.1 12.9 4.6-4.6" stroke="var(--tab-nen, #fff)" stroke-width="1.8" stroke-linecap="round"/>',
  mo_ngoai: '<path d="M13.5 4H20v6.5M20 4l-8.5 8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M17.5 14v3.6a2.4 2.4 0 0 1-2.4 2.4H6.4A2.4 2.4 0 0 1 4 17.6V8.9a2.4 2.4 0 0 1 2.4-2.4H10" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  chia_khoa: '<circle cx="8" cy="12" r="4.6" fill="currentColor"/><circle cx="8" cy="12" r="1.8" fill="var(--tab-nen, #fff)"/><path d="M12 12h8.6M17.4 12v3.2M20.2 12v2.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  ghim: '<path d="M12 21.4s-6.6-5.7-6.6-11.2a6.6 6.6 0 0 1 13.2 0c0 5.5-6.6 11.2-6.6 11.2Z" fill="currentColor"/><circle cx="12" cy="10.2" r="2.5" fill="var(--tab-nen, #fff)"/>',
  dong_ho: '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 7.2V12l3.2 2" stroke="var(--tab-nen, #fff)" stroke-width="2" stroke-linecap="round" fill="none"/>',
  xuc_xac: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor"/><g fill="var(--tab-nen, #fff)"><circle cx="8.3" cy="8.3" r="1.6"/><circle cx="15.7" cy="8.3" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8.3" cy="15.7" r="1.6"/><circle cx="15.7" cy="15.7" r="1.6"/></g>',
  khien: '<path d="M12 2.8 4.5 5.6v5.6c0 4.8 3.2 8.6 7.5 10 4.3-1.4 7.5-5.2 7.5-10V5.6Z" fill="currentColor"/><path d="m8.8 12 2.2 2.2 4.2-4.4" stroke="var(--tab-nen, #fff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  banh: '<path d="M4 20.5h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 20v-6.2c0-1 .8-1.8 1.8-1.8h10.4c1 0 1.8.8 1.8 1.8V20z" fill="currentColor"/><path d="M5 15.4c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0" stroke="var(--tab-nen, #fff)" stroke-width="1.4" fill="none"/><path d="M12 12V8.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 3.4c1.2 1.3 1.6 2.3.9 3.1a1.2 1.2 0 0 1-1.8 0c-.7-.8-.3-1.8.9-3.1z" fill="currentColor"/>',
  mui: '<path d="m1.500 1.500 5.500 5.500-5.500 5.500" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
};
export function bieuTuong(ten) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = SVG[ten] || '';
  return s;
}
export function mui() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 8.500 14'); s.setAttribute('class', 'mui'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = SVG.mui;
  return s;
}

/* ---------- Thông báo nhanh ---------- */
let henToast = 0;
export function toast(chu, loi = false) {
  const t = $('#toast');
  t.textContent = chu; t.classList.toggle('loi', !!loi); t.classList.add('hien');
  clearTimeout(henToast); henToast = setTimeout(() => t.classList.remove('hien'), loi ? 4200 : 2400);
}
/** Chạy thao tác, báo lỗi bằng tiếng Việt thay vì để app im lặng. */
export async function thu(viec, thanhCong) {
  // Hàm máy chủ kiểu void trả về rỗng (null): vẫn là thành công, để khung pop-up đóng và trang tải lại.
  try { const kq = await viec(); if (thanhCong) toast(thanhCong); return kq ?? true; }
  catch (e) { console.error(e); toast(e.message || 'Có lỗi xảy ra. Thử lại.', true); return false; }
}

/* ---------- Lò xo: chạy từ giá trị và vận tốc hiện tại nên ngắt giữa chừng không bị giật ---------- */
const giamChuyenDong = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function loXo({ tu, den, vanToc = 0, giamChan = 1, phanHoi = 0.32, moiKhung, xong }) {
  const w = 2 * Math.PI / phanHoi, k = w * w, c = 2 * giamChan * w;
  let x = tu, v = vanToc, cu = performance.now(), id = 0, dung = false;
  const buoc = (nay) => {
    if (dung) return;
    const dt = Math.min((nay - cu) / 1000, 1 / 15); cu = nay;
    for (let i = 0; i < 4; i++) { const a = -k * (x - den) - c * v; v += a * dt / 4; x += v * dt / 4; }
    if (Math.abs(x - den) < 0.4 && Math.abs(v) < 8) { moiKhung(den); if (xong) xong(); return; }
    moiKhung(x); id = requestAnimationFrame(buoc);
  };
  id = requestAnimationFrame(buoc);
  return { dung() { dung = true; cancelAnimationFrame(id); return { x, v }; } };
}
const chieuNem = (v, d = 0.998) => (v / 1000) * d / (1 - d);
const cao_su = (qua, kt, c = 0.55) => (qua * kt * c) / (kt + c * Math.abs(qua));

/* ---------- Sheet: kéo theo tay, thả theo đà, trở về đúng đường đã lên ---------- */
const dangMo = [];
export function moSheet({ tieuDe, noiDung, trai, phai, khiDong }) {
  const truoc = document.activeElement;
  const nen = dangMo.at(-1)?.el || $('#app');
  const lop = $('#lop-sheet'), rongLon = matchMedia('(min-width: 900px)').matches;
  const man = h('div', { class: 'man-sheet' });
  const than = h('div', { class: 'sheet-than' });
  const nutDong = h('button', { class: 'nut-chu', type: 'button', onclick: () => dong() }, 'Đóng');
  const dau = h('div', { class: 'sheet-dau' }, h('div', { class: 'sheet-hang' },
    h('div', { class: 'khoang' }, trai || nutDong), h('h2', null, tieuDe || ''), h('div', { class: 'khoang', style: 'text-align:right' }, phai || null)));
  const el = h('div', { class: 'sheet', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': tieuDe || 'Chi tiết' }, dau, than);
  if (dangMo.length) {
    // Màn che thứ hai phải nằm trên hộp thứ nhất.
    man.style.zIndex = Number(getComputedStyle(nen).zIndex) + 1;
    el.style.zIndex = Number(man.style.zIndex) + 1;
  }
  if (typeof noiDung === 'function') noiDung(than, () => dong()); else if (noiDung) dat(than, noiDung);
  lop.append(man, el);

  let y = 0, cao = el.getBoundingClientRect().height, anim = null, daDong = false;
  const ve = (g) => {
    y = g;
    const tile = Math.max(0, Math.min(1, 1 - g / Math.max(cao, 1)));
    man.style.opacity = tile;
    el.style.transform = rongLon ? `translate(-50%, calc(-50% + ${g * 0.12}px)) scale(${0.96 + 0.04 * tile})` : `translateY(${g}px)`;
    if (rongLon) el.style.opacity = tile;
  };
  const toi = (den, vanToc, giamChan, xong) => {
    if (anim) anim.dung();
    if (giamChuyenDong()) { ve(den); if (xong) xong(); return; }
    anim = loXo({ tu: y, den, vanToc, giamChan, phanHoi: 0.3, moiKhung: ve, xong });
  };
  ve(cao);
  requestAnimationFrame(() => {
    if (daDong) return;
    cao = el.getBoundingClientRect().height; ve(cao); toi(0, 0, 1);
  });

  const dong = (vanToc = 0) => {
    if (daDong) return; daDong = true;
    const i = dangMo.indexOf(api); if (i >= 0) dangMo.splice(i, 1);
    man.style.pointerEvents = 'none';
    el.inert = true;
    const hien = dangMo.at(-1)?.el || $('#app');
    hien.inert = false;
    if (i === dangMo.length) {
      const dich = truoc?.isConnected && hien.contains(truoc) ? truoc : (hien === $('#app') ? $('#vung') || hien : hien);
      dich.focus({ preventScroll: true });
    }
    toi(cao + 24, vanToc, 1, () => { man.remove(); el.remove(); if (khiDong) khiDong(); });
  };
  man.addEventListener('pointerdown', () => dong());

  if (!rongLon) {
    // Kéo được cả từ phần đầu lẫn phần thân khi thân đang ở trên cùng.
    let keo = null;
    const batDau = (e) => {
      if (e.target.closest('input, textarea, select, button, a') && e.currentTarget === than) return;
      if (e.currentTarget === than && than.scrollTop > 0) return;
      if (anim) { const s = anim.dung(); anim = null; y = s.x; }
      keo = { id: e.pointerId, tuY: e.clientY, goc: y, ls: [{ t: e.timeStamp, y: e.clientY }], daKeo: false, nguon: e.currentTarget };
    };
    const di = (e) => {
      if (!keo || e.pointerId !== keo.id) return;
      const dy = e.clientY - keo.tuY;
      if (!keo.daKeo) {
        if (Math.abs(dy) < 8) return;
        if (keo.nguon === than && dy < 0) { keo = null; return; }
        keo.daKeo = true; try { keo.nguon.setPointerCapture(e.pointerId); } catch (_) {}
      }
      keo.ls.push({ t: e.timeStamp, y: e.clientY }); if (keo.ls.length > 5) keo.ls.shift();
      const g = keo.goc + dy;
      ve(g < 0 ? cao_su(g, cao) : g);
      e.preventDefault();
    };
    const tha = (e) => {
      if (!keo || e.pointerId !== keo.id) return;
      const k = keo; keo = null;
      if (!k.daKeo) return;
      const dau0 = k.ls[0], cuoi = k.ls[k.ls.length - 1], dt = Math.max(cuoi.t - dau0.t, 1);
      const v = (cuoi.y - dau0.y) / dt * 1000;
      if (y + chieuNem(v) > cao * 0.5) dong(v); else toi(0, v, v < 0 ? 0.85 : 1);
    };
    for (const n of [dau, than]) {
      n.addEventListener('pointerdown', batDau);
      n.addEventListener('pointermove', di);
      n.addEventListener('pointerup', tha);
      n.addEventListener('pointercancel', tha);
    }
    dau.addEventListener('dragstart', (e) => e.preventDefault());
  }
  const api = { dong, than, el };
  dangMo.push(api);
  // Giữ bàn phím trong hộp thoại trên cùng, kể cả khi mở hộp xác nhận thứ hai.
  nen.inert = true;
  el.focus({ preventScroll: true });
  el.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || dangMo.at(-1) !== api) return;
    const ds = [...el.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')]
      .filter(n => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length && !n.closest('[inert]'));
    const dau = ds[0] || el, cuoi = ds.at(-1) || el;
    if (e.target === el || e.target === (e.shiftKey ? dau : cuoi)) {
      e.preventDefault();
      (e.shiftKey ? cuoi : dau).focus();
    }
  });
  return api;
}
export function dongHetSheet() { dangMo.slice().forEach(s => s.dong()); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dangMo.length) dangMo[dangMo.length - 1].dong(); });

export function xacNhan({ tieuDe, chu, nut = 'Đồng ý', nguy = false }) {
  return new Promise((rs) => {
    // Trả lời ngay khi bấm, không chờ sheet đóng xong, để thao tác sau đó không bị trễ.
    const s = moSheet({
      tieuDe, khiDong: () => rs(false),
      noiDung: h('div', null, chu ? h('p', { style: 'margin-bottom:16px;line-height:1.45' }, chu) : null,
        h('button', { class: 'nut day' + (nguy ? ' nguy' : ''), type: 'button', onclick: () => { rs(true); s.dong(); } }, nut))
    });
  });
}

/* ---------- Phần tử hay dùng ---------- */
export const dong = ({ tieu, phu, sau, truoc, onclick, href, muiTen, target }) => {
  const the = onclick ? 'button' : href ? 'a' : 'div';
  return h(the, { class: 'dong', type: onclick ? 'button' : null, onclick, href, target, rel: target ? 'noopener' : null },
    truoc || null,
    h('div', { class: 'giua' }, h('div', { class: 'chinh' }, tieu), phu ? h('div', { class: 'phu' }, phu) : null),
    sau !== undefined && sau !== null ? (sau.nodeType ? sau : h('div', { class: 'sau' }, sau)) : null,
    (muiTen ?? !!(onclick || href)) ? mui() : null);
};
export const nhom = (nhan, ...con) => [nhan ? h('div', { class: 'nhan-nhom' }, nhan) : null, h('div', { class: 'nhom' }, ...con)];
export const oNhap = (nhan, tt) => h('label', { class: 'o' }, h('span', null, nhan), h(tt && tt.the === 'textarea' ? 'textarea' : 'input', Object.assign({}, tt, { the: null })));
export const oChon = (nhan, ds, gt, tt) => h('label', { class: 'o' }, h('span', null, nhan),
  h('select', tt, ds.map(d => { const [v, c] = Array.isArray(d) ? d : [d, d]; return h('option', { value: v, selected: String(gt ?? '') === String(v) }, c); })));
export const oBat = (nhan, tt) => h('label', { class: 'o o-ngang' }, h('span', null, nhan), h('input', Object.assign({ type: 'checkbox' }, tt)));
/** Họ tên trong danh sách nhân sự thường viết hoa toàn bộ: hiện thành hoa đầu mỗi chữ cho dễ đọc. Tên đã viết thường giữ nguyên. */
export const tenDep = (s) => { const t = String(s || '').trim(); return t && t === t.toUpperCase() ? t.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()) : t; };
export const dangTai = () => h('div', { class: 'dang-tai' }, 'Đang tải…');
/** Banner tập thể CLB (tranh vẽ, 1903×826 gốc): bản 900 px cho điện thoại, 1600 px cho màn lớn. */
export const bannerCLB = (lop) => h('img', {
  class: 'banner-clb ' + (lop || ''), src: 'img/banner-nktv-900.webp', srcset: 'img/banner-nktv-900.webp 900w, img/banner-nktv.webp 1600w',
  sizes: '(min-width: 760px) 720px, 100vw', width: 1600, height: 694, alt: 'Tranh tập thể CLB Ngoại khoa Trưng Vương: thành viên đọc phim X-quang, CT, thực hành khâu và học thống kê. Đón Nhận – Trưởng thành – Trao lại.'
});
/** Nút hai nửa (hoặc hơn) chuyển giữa các trang cùng một tab, ví dụ Post-test và Gửi bài trong tab Bài làm. */
export const phanDoan = (ds, dang) => h('nav', { class: 'phan-doan', 'aria-label': 'Chuyển mục' },
  ds.map(([href, ten]) => h('a', { href, class: href === dang ? 'dang' : null, 'aria-current': href === dang ? 'page' : null }, ten)));
export const BAI_LAM = [['#post-test', 'Post-test'], ['#gui-bai', 'Gửi bài nhóm']];
export const rong = (chu) => h('div', { class: 'rong-chu' }, chu);
export const soLieu = (ds) => h('div', { class: 'so-lieu' }, ds.map(d => h('div', { class: 'o-so ' + (d.lop || '') + (String(d.so) === '0' || d.so === '–' ? ' khong' : '') },
  h('div', { class: 'so' }, d.so), h('div', { class: 'ten' }, d.ten), d.phu ? h('div', { class: 'phu-so' }, d.phu) : null)));

/* ---------- Ngày giờ theo giờ Việt Nam, không phụ thuộc múi giờ máy ---------- */
const TZ = 'Asia/Ho_Chi_Minh';
const fmt = (o) => new Intl.DateTimeFormat('vi-VN', Object.assign({ timeZone: TZ }, o));
const F_GIO = fmt({ hour: '2-digit', minute: '2-digit', hour12: false });
const F_NGAY = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' });
const F_PHAN = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false });
export const phan = (t) => { const o = {}; F_PHAN.formatToParts(new Date(t)).forEach(p => { o[p.type] = p.value; }); return o; };
const THU = { Sun: 'CN', Mon: 'T2', Tue: 'T3', Wed: 'T4', Thu: 'T5', Fri: 'T6', Sat: 'T7' };
export const gio = (t) => t ? F_GIO.format(new Date(t)) : '';
export const ngay = (t) => t ? F_NGAY.format(new Date(t)) : '';
// Phiên bản đang chạy: số và ngày do tools/dong_goi_sw.py ghi vào index.html; bạn nào báo lỗi thì hỏi dòng này.
// Ghi rõ "app" để không lẫn với "phiên bản 1.1" của thông báo dữ liệu cá nhân ngay phía trên ở giao diện đăng nhập.
export function phienBan() {
  const m = document.querySelector('meta[name="phien-ban"]');
  if (!m || !m.dataset.so) return 'Phiên bản app chưa đóng gói';
  const [y, th, d] = (m.dataset.ngay || '').split('-');
  return `Phiên bản app V${m.dataset.so}` + (d ? ` · ${d}/${th}/${y}` : '');
}
const tenThu = (t) => THU[phan(t).weekday];
const namNay = () => phan(Date.now()).year;
/** Ngày ngắn: "22/11", thêm năm khi khác năm nay. */
export const ngayNgan = (t) => { if (!t) return ''; const p = phan(t); return `${p.day}/${p.month}` + (p.year !== namNay() ? '/' + p.year : ''); };
export const ngayGio = (t) => t ? `${tenThu(t)} ${ngayNgan(t)} · ${gio(t)}` : '';
const THU_DAI = { Sun: 'Chủ nhật', Mon: 'Thứ hai', Tue: 'Thứ ba', Wed: 'Thứ tư', Thu: 'Thứ năm', Fri: 'Thứ sáu', Sat: 'Thứ bảy' };
export const thuDai = (t) => THU_DAI[phan(t).weekday];
export const giaTriNgay = (t) => { const p = phan(t); return `${p.year}-${p.month}-${p.day}`; };
export const giaTriGio = (t) => { const p = phan(t); return `${p.hour === '24' ? '00' : p.hour}:${p.minute}`; };
export const tuNhap = (d, g) => d ? new Date(`${d}T${g || '00:00'}:00+07:00`).toISOString() : null;
export const dauNgay = (t) => h('div', { class: 'dau-ngay' }, h('div', { class: 'thu' }, tenThu(t)), h('div', { class: 'so' }, phan(t).day), h('div', { class: 'thang' }, 'tháng ' + Number(phan(t).month)));
export function namHoc(t = Date.now()) {
  const p = phan(t), y = Number(p.year), bd = Number(p.month) >= 9 ? y : y - 1;
  return { nhan: `${bd}–${bd + 1}`, tu: `${bd}-09-01T00:00:00+07:00`, den: `${bd + 1}-08-31T23:59:59+07:00` };
}
export const chuNhatToi = () => {
  const n = new Date(giaTriNgay(Date.now()) + 'T12:00:00+07:00');
  n.setUTCDate(n.getUTCDate() + ((7 - n.getUTCDay()) % 7));
  return giaTriNgay(n);
};
export const soVN = (x, c = 2) => x === null || x === undefined ? '–' : Number(x).toLocaleString('vi-VN', { maximumFractionDigits: c });
/** Bỏ dấu và viết thường, để tìm kiếm và dò tên cột không phụ thuộc cách gõ dấu. */
export const boDau = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Tìm tại chỗ trên các mục đã tải. Giữ tiêu điểm ở ô khi xóa hoặc bấm Escape. */
export function oTimNhanh(nhan, goiY, khiTim) {
  const o = h('input', { type: 'search', placeholder: goiY, 'aria-label': nhan, autocomplete: 'off', spellcheck: 'false' });
  const xoa = h('button', { type: 'button', 'aria-label': 'Xóa từ khóa', hidden: true }, 'Xóa');
  const ketQua = h('p', { role: 'status' });
  const loc = () => {
    xoa.hidden = !o.value;
    ketQua.textContent = khiTim(o.value) || '';
  };
  const boLoc = () => { o.value = ''; loc(); o.focus(); };
  o.addEventListener('input', loc);
  o.addEventListener('keydown', e => {
    if (e.key === 'Escape' && o.value && !e.isComposing) { e.preventDefault(); boLoc(); }
  });
  xoa.addEventListener('click', boLoc);
  return h('div', { class: 'tim-cong-cu', role: 'search', 'aria-label': nhan },
    h('div', { class: 'khung-tim' }, h('label', null, h('span', null, bieuTuong('tim')), o), xoa), ketQua);
}
export const dinhDangTen = (s) => s;

export const NHA = {
  Seiryu: { anh: 'seiryu', mau: '#123D88', nhat: '#E7EDF6', ten: 'Thanh Long' },
  Suzaku: { anh: 'suzaku', mau: '#8E1F1C', nhat: '#F8EAE6', ten: 'Chu Tước' },
  Byakko: { anh: 'byakko', mau: '#3A4756', nhat: '#E9EEF2', ten: 'Bạch Hổ' },
  Genbu: { anh: 'genbu', mau: '#3B4A2F', nhat: '#ECEFE3', ten: 'Huyền Vũ' },
  Kirin: { anh: 'kirin', mau: '#4B3F8F', nhat: '#EEEAF8', ten: 'Kỳ Lân' },
  'Yin-Yang Kois': { anh: 'koi', mau: '#252B3B', nhat: '#F2EEE3', ten: 'Cá Chép' }
};
export const DS_NHA = Object.keys(NHA);
/** Ô ảnh đại diện: mascot của nhà, hoặc chữ cái đầu tên khi chưa có nhà (Junior chưa xếp nhà, học viên). */
export function anhDaiDien(t, them = '') {
  const nha = t && t.nha && NHA[t.nha];
  const ten = String((t && t.ho_ten) || '').trim().split(/\s+/).pop() || '?';
  return nha
    ? h('span', { class: 'anh-dai-dien ' + them, style: `--nha-goc:${nha.mau};--nha-nen:${nha.nhat}` }, h('img', { src: `img/${nha.anh}.webp`, alt: '' }))
    : h('span', { class: 'anh-dai-dien chu-cai ' + them }, ten[0].toUpperCase());
}
export const TT_DIEM_DANH = { dung: 'Đúng giờ', tre: 'Trễ', phep: 'Vắng có phép', vang: 'Vắng', chua: 'Chưa điểm danh' };
// Khối học theo mã thành viên, nạp một lần sau đăng nhập (chỉ những người tài khoản này được đọc). Tính giống noi_bo.khoi() ở 0026.
const KHOI = {};
export function datKhoiTV(ds) {
  const bd = Number(namHoc().tu.slice(0, 4));
  ds.forEach(x => { const n = bd - x.nam_y1 + 1; KHOI[x.ma] = x.khoi_rieng || (x.nam_y1 === null || x.nam_y1 === undefined ? null : n > 6 ? 'BS' : 'Y' + Math.max(1, n)); });
}
// Dòng thông tin chỉ chia Y1–Y6 và BS: sau đại học cũng ghi BS (anh Long chốt 01/12/2026). Công cụ phân công vẫn giữ khối SĐH riêng.
export const khoiTV = (t) => { const k = t.khoi || KHOI[t.ma] || null; return k === 'SĐH' ? 'BS' : k; };
export const moTaTV = (t) => [t.gen !== null && t.gen !== undefined ? 'Gen\u00a0' + t.gen : null, khoiTV(t), t.nha, t.cap].filter(Boolean).join(' · '); // dấu cách không ngắt: "Gen 11" không tách dòng
export const taiCSV = (ten, hang) => {
  const chu = hang.map(r => r.map(o => { const s = o === null || o === undefined ? '' : String(o); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
  const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + chu], { type: 'text/csv;charset=utf-8' })), download: ten });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
export const qrSvg = (chu) => { const q = window.qrcode(0, 'M'); q.addData(chu); q.make(); const d = h('div'); d.innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); return d.firstChild; };
/** Hình của câu hỏi: chạm để xem toàn màn hình, chạm lần nữa hoặc Esc để đóng. */
export function hinhCau(src, nhan) {
  return h('button', { class: 'hinh-cau', type: 'button', 'aria-label': 'Phóng to ' + nhan, onclick: () => {
    const truoc = document.activeElement;
    const dong = () => { lop.remove(); document.removeEventListener('keydown', phim); if (truoc) truoc.focus({ preventScroll: true }); };
    const phim = (e) => { if (e.key === 'Escape') dong(); };
    const nut = h('button', { class: 'dong-lai', type: 'button', onclick: dong }, 'Đóng');
    const lop = h('div', { class: 'lop-hinh', role: 'dialog', 'aria-modal': 'true', 'aria-label': nhan, onclick: (e) => { if (e.target === lop || e.target.tagName === 'IMG') dong(); } }, h('img', { src, alt: nhan }), nut);
    document.body.append(lop); document.addEventListener('keydown', phim); nut.focus();
  } }, h('img', { src, alt: nhan, loading: 'lazy' }));
}
export const rungThanhCong = () => { try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} };
export const rungLoi = () => { try { navigator.vibrate && navigator.vibrate([70, 50, 70]); } catch (_) {} };
