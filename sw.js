// Service worker: đệm sẵn mã app để mở lại tức thì, mỗi lần đẩy bản mới thì đổi PHIEN.
// Đừng sửa tay khối tu-dong: chạy `python tools/dong_goi_sw.py` sau mỗi lần sửa tệp của app.
// <tu-dong> số phiên và danh sách tệp, do tools/dong_goi_sw.py ghi
const PHIEN = 'nktv-adcea03728';
const TEP = [
  './',
  './config.js',
  './css/app.css',
  './css/bai-giay.css',
  './css/btc-tap-huan.css',
  './css/dang-nhap.css',
  './css/dashboard.css',
  './css/dieu-phoi.css',
  './css/don-nghi.css',
  './css/giang-sinh.css',
  './css/khao-sat.css',
  './css/nhan-dien.css',
  './css/tap-huan-vien.css',
  './css/tet.css',
  './css/thanh-vien.css',
  './css/tim-cong-cu.css',
  './css/viec.css',
  './fonts/be-vietnam-pro-400.woff',
  './fonts/be-vietnam-pro-500.woff',
  './fonts/be-vietnam-pro-600.woff',
  './fonts/be-vietnam-pro-700.woff',
  './fonts/nktv-serif-400-italic.woff',
  './fonts/nktv-serif-700.woff',
  './icon-180.png',
  './icon-192.png',
  './js/api.js',
  './js/app.js',
  './js/chieu-ma.js',
  './js/chu-hat.js',
  './js/doc-de.js',
  './js/dot-chung.js',
  './js/lich-24-o.js',
  './js/lich-ve.js',
  './js/ma-dong.js',
  './js/mua-le.js',
  './js/noi-dung-tb.js',
  './js/nut-giao-dien.js',
  './js/o-dang-nhap.js',
  './js/phan-cong-chung.js',
  './js/quet.js',
  './js/state.js',
  './js/sw-dang-ky.js',
  './js/ui.js',
  './js/v-baigiay.js',
  './js/v-bienban.js',
  './js/v-congcu.js',
  './js/v-dashboard.js',
  './js/v-diemnhom.js',
  './js/v-dieuphoi.js',
  './js/v-dot.js',
  './js/v-dulieu.js',
  './js/v-guibai.js',
  './js/v-hocvien.js',
  './js/v-homnay.js',
  './js/v-hoso.js',
  './js/v-ketqua.js',
  './js/v-khaosat.js',
  './js/v-lich.js',
  './js/v-lichtuan.js',
  './js/v-qltest.js',
  './js/v-quanly.js',
  './js/v-soanlich.js',
  './js/v-taphuanvien.js',
  './js/v-test.js',
  './js/v-tronggio.js',
  './js/v-tuyenquan.js',
  './js/v-viec.js',
  './lib/LICENSE-jsQR.txt',
  './lib/jsQR.js',
  './lib/qrcode.js',
];
// </tu-dong>

const GOC = self.registration.scope;
const DUONG = (t) => new URL(t, GOC).pathname;
const TRONG_TEP = new Set(TEP.map(DUONG));

self.addEventListener('install', (e) => {
  // Không skipWaiting ở đây: bản mới chờ, app tự hỏi người dùng (hoặc nhận ở lần mở sau).
  // cache: 'reload' để không lấy phải tệp cũ trong bộ đệm HTTP (GitHub Pages giữ 10 phút): trộn hai phiên bản là lỗi nặng nhất.
  e.waitUntil(caches.open(PHIEN).then((c) => c.addAll(TEP.map((t) => new Request(new URL(t, GOC).href, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ds) => Promise.all(ds.filter((k) => /^nktv-[a-f0-9]{10}$/.test(k) && k !== PHIEN).map(async (k) => {
        const c = await caches.open(k);
        if (await c.match(new URL('./js/app.js', GOC).href)) await caches.delete(k);
      })))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const ra = () => fetch(r);

  if (r.mode === 'navigate' && u.pathname === DUONG('./')) {
    e.respondWith(caches.open(PHIEN).then((c) => c.match(new URL('./', GOC).href, { ignoreSearch: true })).then((x) => x || ra()));
  } else if (TRONG_TEP.has(u.pathname)) {
    e.respondWith(caches.open(PHIEN).then((c) => c.match(u.origin + u.pathname)).then((x) => x || ra()));
  } else if (u.pathname.startsWith(DUONG('./img/'))) {
    e.respondWith(caches.open(PHIEN).then(async (c) => {
      const x = await c.match(r);
      if (x) return x;
      const m = await fetch(r);
      if (m.ok) c.put(r, m.clone());
      return m;
    }));
  }
});
