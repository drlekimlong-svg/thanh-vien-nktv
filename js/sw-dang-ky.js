// Đăng ký service worker (sw.js) để mở app nhanh; luôn nhận bản mới, không kẹt ở bản cũ.
// Ở localhost chỉ chạy khi URL có ?sw=1; không có thì gỡ sạch để lúc phát triển không bao giờ chạy mã cũ.
import { h } from './ui.js';

const CO_TAI = 'nktv-sw-da-tai'; // chống tải lại lặp: mỗi phiên tab chỉ tự tải lại một lần

function chuyenBanMoi(worker) {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  worker.postMessage('skip');
}

function dai(worker) {
  if (document.querySelector('.sw-moi')) return;
  document.body.append(h('div', { class: 'sw-moi', role: 'status' },
    h('span', {}, 'Có bản cập nhật mới.'),
    h('button', { type: 'button', onclick: () => chuyenBanMoi(worker) }, 'Tải lại')));
}

async function goSach() {
  const goc = new URL('./', location.href).href;
  const reg = await navigator.serviceWorker.getRegistration(goc);
  if (reg?.scope === goc) await reg.unregister();
  for (const k of await caches.keys()) {
    if (!/^nktv-[a-f0-9]{10}$/.test(k)) continue;
    const c = await caches.open(k);
    if (await c.match(goc + 'js/app.js')) await caches.delete(k);
  }
}

async function dangKy() {
  const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  const coBanCu = !!navigator.serviceWorker.controller;
  if (reg.waiting && coBanCu) {
    let daTai = false;
    try { daTai = !!sessionStorage.getItem(CO_TAI); sessionStorage.setItem(CO_TAI, '1'); } catch (e) { /* không có sessionStorage thì chỉ hiện dải */ }
    if (daTai) dai(reg.waiting); else chuyenBanMoi(reg.waiting);
  } else { try { sessionStorage.removeItem(CO_TAI); } catch (e) { /* bỏ qua */ } }
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) dai(w); });
  });
  // Đổi qua camera hay ứng dụng khác liên tiếp không cần hỏi lại bản phát hành mỗi lần.
  let vuaKiem = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.onLine !== false && Date.now() - vuaKiem >= 15 * 60000) {
      vuaKiem = Date.now();
      reg.update().catch(() => {});
    }
  });
}

/** Gọi không await ở khối khởi động; mọi lỗi đều nuốt để không ảnh hưởng việc vẽ app. */
export function khoiDongSW(noiBo) {
  if (!('serviceWorker' in navigator)) return;
  const chay = () => (noiBo && !new URLSearchParams(location.search).has('sw') ? goSach() : dangKy()).catch(() => {});
  // Chờ trang tải xong để việc đệm sẵn không tranh băng thông với lần vẽ đầu.
  if (document.readyState === 'complete') chay(); else addEventListener('load', chay, { once: true });
}
