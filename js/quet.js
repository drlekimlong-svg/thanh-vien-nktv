// Máy quét mã QR: camera, đọc mã, hàng chờ khi mất mạng. Phần đọc khung hình kế thừa app điểm danh bản 0.2.
import { khiRoi } from './state.js';

let daNapJsQR = null;
const napJsQR = () => {
  if (window.jsQR) return Promise.resolve();
  daNapJsQR = daNapJsQR || new Promise((rs, rj) => {
    const s = document.createElement('script');
    s.src = 'lib/jsQR.js'; s.onload = rs; s.onerror = () => rj(new Error('Chưa tải được bộ đọc mã QR. Tải lại trang.'));
    document.head.append(s);
  });
  return daNapJsQR;
};

const cv = document.createElement('canvas');
function docKhung(nguon, w, h, toiDa) {
  if (!window.jsQR || !w || !h) return '';
  const k = Math.min(1, toiDa / Math.max(w, h));
  const rong = Math.round(w * k), cao = Math.round(h * k);
  if (cv.width !== rong) cv.width = rong;
  if (cv.height !== cao) cv.height = cao;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(nguon, 0, 0, cv.width, cv.height);
  const d = c.getImageData(0, 0, cv.width, cv.height);
  const r = window.jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' });
  return r ? r.data : '';
}

export async function docAnh(tep) {
  await napJsQR();
  return new Promise((rs) => {
    const img = new Image();
    img.onload = () => { const c = docKhung(img, img.naturalWidth, img.naturalHeight, 1400); URL.revokeObjectURL(img.src); rs(c); };
    img.onerror = () => { URL.revokeObjectURL(img.src); rs(''); };
    img.src = URL.createObjectURL(tep);
  });
}

/** Bật camera và gọi khiCoMa(chuoi) mỗi khi đọc được mã. Trả về hàm tắt. */
const dangMo = new WeakMap();
export function batMayQuet(video, khiCoMa) {
  if (!dangMo.has(video)) dangMo.set(video, moCamera(video, khiCoMa).finally(() => dangMo.delete(video)));
  return dangMo.get(video);
}
async function moCamera(video, khiCoMa) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Trình duyệt này không mở được camera. Mở trang bằng Chrome hoặc Safari (không mở trong Zalo, Messenger). Vẫn có thể dùng “Chụp ảnh mã” hoặc điểm danh tay.');
  }
  let stream, hen = 0, khoa = null, detector = null, tat = false;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch (e) {
    throw new Error(e && e.name === 'NotAllowedError' ? 'Chưa được cấp quyền camera. Cho phép camera trong cài đặt trang của trình duyệt rồi bấm lại.' : 'Không mở được camera' + (e && e.message ? ': ' + e.message : '') + '.');
  }
  const tatMay = () => {
    tat = true; clearTimeout(hen);
    document.removeEventListener('visibilitychange', tiepTuc);
    stream.getTracks().forEach(t => t.stop());
    if (khoa) { try { khoa.release(); } catch (_) {} }
    if (video.srcObject === stream) video.srcObject = null;
  };
  let dangDoc = false;
  const tiepTuc = () => {
    clearTimeout(hen);
    if (!document.hidden && !tat && !dangDoc) hen = setTimeout(vong, 120);
  };
  if (!video.isConnected) { tatMay(); return tatMay; }
  khiRoi(tatMay);
  video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true;
  try { await video.play(); } catch (_) {}
  if ('BarcodeDetector' in window) {
    try { const f = await window.BarcodeDetector.getSupportedFormats(); if (f.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (_) {}
  }
  if (!detector) try { await napJsQR(); } catch (e) { tatMay(); throw e; }
  if (tat || !video.isConnected) { tatMay(); return tatMay; }
  try { if (navigator.wakeLock) khoa = await navigator.wakeLock.request('screen'); } catch (_) {}
  if (tat || !video.isConnected) { tatMay(); return tatMay; }
  const vong = async () => {
    if (tat || !video.isConnected) { tatMay(); return; }
    if (document.hidden) return;
    dangDoc = true;
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        let chu = '';
        if (detector) {
          try { const r = await detector.detect(video); if (r.length) chu = r[0].rawValue; }
          catch (_) { detector = null; await napJsQR(); }
        } else chu = docKhung(video, video.videoWidth, video.videoHeight, 800);
        if (chu && !tat && video.isConnected && !document.hidden) khiCoMa(chu);
      }
    } finally {
      dangDoc = false;
      tiepTuc();
    }
  };
  document.addEventListener('visibilitychange', tiepTuc);
  hen = setTimeout(vong, 150);
  return tatMay;
}

/* ---------- Tiếng, giọng nói và hàng chờ ---------- */
let actx = null;
/** Gọi ngay trong lần bấm “Bật máy quét”: iPhone chỉ cho phát tiếng và giọng nói sau một thao tác của người dùng. */
export const moAmThanh = () => {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume();
    const s = actx.createBufferSource(); s.buffer = actx.createBuffer(1, 1, 22050); s.connect(actx.destination); s.start(0);
  } catch (_) {}
  try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (_) {}
};
// Hai nốt cho mỗi loại: đi lên là được, đi xuống là lỗi. Đủ to để nghe giữa phòng ồn.
const NOT = { ok: [784, 1175], tre: [784, 988], roi: [659, 659], loi: [330, 233] };
const RUNG = { ok: 70, tre: [70, 60, 70], roi: 40, loi: [120, 80, 120] };
export function kieu(loai) {
  try { if (navigator.vibrate && RUNG[loai]) navigator.vibrate(RUNG[loai]); } catch (_) {}
  if (!actx || !NOT[loai]) return;
  try {
    NOT[loai].forEach((tan, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.13;
      o.type = loai === 'loi' ? 'square' : 'sine'; o.frequency.value = tan;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(loai === 'loi' ? 0.12 : 0.3, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.17);
    });
  } catch (_) {}
}

const KHOA_GIONG = 'nktv-giong-noi';
let giong = null;
const layGiong = () => {
  if (!window.speechSynthesis) return null;
  if (!giong) giong = speechSynthesis.getVoices().find(v => /^vi/i.test(v.lang)) || null;
  return giong;
};
try { if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => { giong = null; layGiong(); }); } } catch (_) {}
export const coGiongViet = () => !!layGiong();
export const batGiong = () => { try { return localStorage.getItem(KHOA_GIONG) !== '0'; } catch (_) { return true; } };
export const datGiong = (bat) => { try { localStorage.setItem(KHOA_GIONG, bat ? '1' : '0'); } catch (_) {} };
/** Đọc to câu ngắn bằng giọng tiếng Việt của máy. Máy không có giọng tiếng Việt thì chỉ còn tiếng bíp. */
export function noi(chu) {
  const v = layGiong();
  if (!chu || !v || !batGiong()) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(chu); u.voice = v; u.lang = v.lang; u.rate = 1.1; speechSynthesis.speak(u); } catch (_) {}
}

const KHOA_CHO = 'nktv-hang-cho-v1';
const dangDay = new Map();
const docCho = () => {
  const ds = JSON.parse(localStorage.getItem(KHOA_CHO) || '[]');
  if (!Array.isArray(ds)) throw new Error('Hàng chờ chưa đọc được.');
  return ds;
};
const cungLuot = (x, y) => x.chu === y.chu && x.buoi === y.buoi && x.luc === y.luc &&
  x.cach === y.cach && x.khoa === y.khoa && x.doiSoat === y.doiSoat;
export const loiTam = e => !e.status || e.status >= 500 || [401, 408, 429].includes(e.status);
export const hangCho = {
  doc() { try { return docCho(); } catch (_) { return []; } },
  ghi(ds) { try { localStorage.setItem(KHOA_CHO, JSON.stringify(ds)); return true; } catch (_) { return false; } },
  them(l) {
    try { const d = docCho(); d.push(l); return this.ghi(d); }
    catch (_) { return false; }
  },
  // Đọc lại sau khi chờ mạng hoặc xác nhận để không ghi đè lượt vừa thêm.
  capNhat(luot, canKiem) {
    const ds = this.doc(), i = ds.findIndex(x => cungLuot(x, luot));
    if (i < 0) return false;
    if (canKiem) { ds[i].doiSoat = 'tu_choi'; delete ds[i].khoa; }
    else ds.splice(i, 1);
    return this.ghi(ds);
  },
  day(db, chu, buoi, duocGui) {
    if (!chu || !buoi || !duocGui?.()) return Promise.resolve(0);
    const khoaDay = chu + ':' + buoi;
    if (dangDay.has(khoaDay)) return dangDay.get(khoaDay);
    // Chỉ phát lại lượt thuộc chính người quét, tại buổi đang mở không có giờ ra.
    // Bản cũ thiếu người quét hoặc thiếu loại buổi chỉ được đối soát thủ công.
    const day = async () => {
      let xong = 0;
      while (duocGui()) {
        const luot = this.doc().find(x => x.chu === chu && x.buoi === buoi &&
          x.coGioRa === false && !x.doiSoat && x.khoa);
        if (!luot) break;
        let ok = false;
        try { ok = (await db.ghiDiemDanh(luot))?.ok === true; }
        catch (e) { if (loiTam(e)) break; }
        if (!this.capNhat(luot, !ok)) break;
        if (ok) xong++;
      }
      return xong;
    };
    const cho = day().finally(() => dangDay.delete(khoaDay));
    dangDay.set(khoaDay, cho);
    return cho;
  }
};
