// Post-test phía thành viên: danh sách, làm bài có đồng hồ và lưu tự động, xem kết quả.
import { S, khiRoi } from './state.js';
import { h, dat, dong, nhom, thu, toast, ngay, ngayGio, soVN, rong, xacNhan, rungThanhCong, rungLoi, hinhCau, phanDoan, BAI_LAM } from './ui.js';
import { khoiBaiGiay } from './v-baigiay.js';
import { duocGuiBai } from './v-guibai.js';

const CHU = 'ABCDEFGH';
const khoaNhap = (lam) => 'nktv-bai-' + lam;

function trangThaiBai(b) {
  const nay = new Date();
  if (b.dang_lam_den) return { chu: 'Đang làm dở', lop: 'cho', lam: true };
  const daDong = b.dong_luc && new Date(b.dong_luc) <= nay;
  const chuaMo = b.mo_luc && new Date(b.mo_luc) > nay;
  if (chuaMo) return { chu: 'Mở ' + ngayGio(b.mo_luc), lop: '' };
  if (b.da_gui > 0) return { chu: 'Điểm ' + soVN(b.diem), lop: 'dat', xem: true, lam: !daDong && b.da_gui < b.so_lan && b.da_diem_danh };
  if (daDong) return { chu: 'Đã đóng', lop: '' };
  if (!b.da_diem_danh) return { chu: 'Chờ điểm danh', lop: 'cho', khoa: true };
  return { chu: 'Đang mở', lop: 'dung', lam: true };
}

/** Bài test đầu giờ: chỉ mở khi đã điểm danh buổi gắn với bài. */
export const laDauGio = (b) => !!b.buoi_id;
export const baoChoDiemDanh = (b) => toast(`Bài này mở sau khi bạn điểm danh buổi ${ngay(b.buoi_bat_dau)}. Sau đó, chọn lại bài ở Hôm nay hoặc mở lại Bài làm.`);

export async function manPostTest(vung) {
  // Phiếu trả lời bài giấy (v-baigiay.js) nằm trên cùng; khối đó không bao giờ báo lỗi.
  const [ds, phieu] = await Promise.all([S.db.baiCuaToi(), khoiBaiGiay()]);
  dat(vung,
    h('h1', { class: 'tieu-de-lon' }, 'Bài làm'),
    duocGuiBai() ? phanDoan(BAI_LAM, '#post-test') : null,
    phieu,
    ds.length ? nhom(phieu.length ? 'Post-test' : null, ds.map(b => {
      const tt = trangThaiBai(b);
      return dong({
        tieu: b.tieu_de,
        phu: (laDauGio(b) ? `Test đầu giờ buổi ${ngay(b.buoi_bat_dau)} · ` : '') + `${b.so_cau} câu · ${b.thoi_gian_phut} phút` + (b.dong_luc ? ' · Hạn ' + ngayGio(b.dong_luc) : ''),
        sau: h('span', { class: 'the-nhan ' + tt.lop }, tt.chu),
        onclick: tt.lam || tt.xem ? () => moBai(b, tt) : tt.khoa ? () => baoChoDiemDanh(b) : null, muiTen: !!(tt.lam || tt.xem)
      });
    })) : rong('Chưa có bài post-test nào.'));
}

// Dùng chung với Hôm nay. Chỉ vào màn làm bài sau khi người dùng xác nhận.
export function moBai(b, tt = trangThaiBai(b)) {
  if (tt.khoa) return baoChoDiemDanh(b);
  if (!tt.lam && !tt.xem) { location.hash = 'post-test'; return; }
  if (tt.xem && !tt.lam) { location.hash = 'post-test/ket-qua/' + b.id; return; }
  if (tt.chu === 'Đang làm dở' || b.da_gui === 0) {
    xacNhan({
      tieuDe: b.tieu_de,
      chu: tt.chu === 'Đang làm dở' ? 'Tiếp tục bài đang làm. Đồng hồ vẫn chạy kể cả khi đã thoát ra.' : `${b.so_cau} câu, ${b.thoi_gian_phut} phút. Đồng hồ chạy ngay khi bắt đầu và không dừng khi thoát ra. Làm bài bằng chính sức mình: liêm chính và thực chất.`,
      nut: tt.chu === 'Đang làm dở' ? 'Tiếp tục' : 'Bắt đầu làm bài'
    }).then(ok => { if (ok) location.hash = 'post-test/lam/' + b.id; });
  } else location.hash = 'post-test/ket-qua/' + b.id;
}

export async function manLamBai(vung, baiId) {
  const d = await S.db.batDauBai(baiId);
  if (!vung.isConnected) return;
  const lech = new Date(d.bay_gio).getTime() - Date.now();
  const han = new Date(d.han_luc).getTime();
  // So sánh từng câu với lần đồng bộ gần nhất. Nháp cũ chỉ có đáp án, không có bản gốc.
  const khoa = khoaNhap(d.lam_id);
  let daLuu = { ...d.tra_loi }, chuNhap = null, nhap = null;
  try { chuNhap = localStorage.getItem(khoa); nhap = JSON.parse(chuNhap); } catch (_) {}
  const traLoi = { ...daLuu }, khac = {}, ghiChu = new Map();
  const coGoc = nhap?.v === 2 && nhap.goc && nhap.traLoi;
  for (const { id, lua_chon } of d.cau) {
    const tranhChap = coGoc && nhap.khac?.[id] !== undefined;
    const i = coGoc ? (tranhChap ? nhap.khac[id] : nhap.traLoi[id]) : nhap?.[id];
    if (!Number.isInteger(i) || i < 0 || i >= lua_chon.length || i === daLuu[id]) continue;
    if (coGoc && !tranhChap) {
      if (i === nhap.goc[id]) continue; // Chỉ máy chủ thay đổi.
      if (daLuu[id] === nhap.goc[id]) { traLoi[id] = i; continue; }
    }
    khac[id] = i; // Không rõ bản nào mới hơn. Để người làm bài chọn ngay tại câu.
  }
  const chuaLuu = () => d.cau.some(c => traLoi[c.id] !== daLuu[c.id]);

  const dongHo = h('div', { class: 'dong-ho' }, '');
  const vach = h('i', { style: 'transform:scaleX(0)' });
  const demDaLam = () => d.cau.filter(c => traLoi[c.id] !== undefined).length;
  const capNhatTien = () => {
    const n = demDaLam();
    vach.style.transform = `scaleX(${n / d.cau.length})`; nutGui.textContent = `Gửi bài (${n}/${d.cau.length})`;
  };

  let henLuu = 0, daGui = false, daRoi = false, hen = 0, choThu = 1000;
  let dangLuu = false, luuTiep = false;
  const luuMay = (daNop = false) => {
    try {
      // Phản hồi trễ không được dọn nháp do một lượt mở bài khác vừa sửa.
      if (localStorage.getItem(khoa) !== chuNhap) return;
      if (daNop || (!dangLuu && !chuaLuu() && !Object.keys(khac).length)) {
        if (chuNhap !== null) localStorage.removeItem(khoa);
        chuNhap = null;
      } else {
        const moi = JSON.stringify({ v: 2, goc: daLuu, traLoi, khac });
        if (moi !== chuNhap) localStorage.setItem(khoa, moi);
        chuNhap = moi;
      }
    } catch (_) {}
  };
  // Giữ bản nháp ngay trên máy. Mỗi lần chỉ ghi một bản lên máy chủ để bản cũ không về sau bản mới.
  const luuNgay = async () => {
    clearTimeout(henLuu);
    if (daGui) return;
    if (dangLuu) { luuTiep = true; return; }
    if (!chuaLuu()) return;
    const ban = { ...traLoi };
    dangLuu = true;
    try { await S.db.luuTamBai(d.lam_id, ban); daLuu = ban; }
    catch (_) {} // Còn bản nháp trên máy; thử lại khi có mạng, khi chọn tiếp hoặc khi rời bài.
    finally {
      dangLuu = false;
      if (!daGui && daLuu === ban) luuMay(); // Giữ các lựa chọn phát sinh trong lúc chờ phản hồi.
      if (luuTiep) { luuTiep = false; luuNgay(); }
    }
  };
  const chon = (c, i, nhomNut) => {
    if (daGui || daRoi) return;
    if (khac[c.id] !== undefined) {
      delete khac[c.id];
      ghiChu.get(c.id).remove();
      capNhatCanhBao();
      if (traLoi[c.id] === i) luuMay();
    }
    if (traLoi[c.id] === i) { rungThanhCong(); return; }
    traLoi[c.id] = i;
    nhomNut.forEach((n, j) => n.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    rungThanhCong();
    capNhatTien(); luuMay();
    clearTimeout(henLuu); henLuu = setTimeout(luuNgay, 1200);
  };

  const gui = async () => {
    if (daGui || daRoi) return;
    daGui = true; clearTimeout(hen); clearTimeout(henLuu);
    const kq = await thu(() => S.db.guiBai(d.lam_id, { ...traLoi }));
    if (!kq) {
      daGui = false;
      if (daRoi || choThu === 1000) luuNgay();
      if (!daRoi) {
        hen = setTimeout(chay, choThu);
        if (Date.now() + lech >= han) choThu = Math.min(15000, choThu * 2);
      }
      return;
    }
    luuMay(true);
    if (!daRoi) location.hash = 'post-test/ket-qua/' + baiId;
  };
  const nutGui = h('button', {
    class: 'nut day', type: 'button',
    onclick: async () => {
      const thieu = d.cau.length - demDaLam();
      const soKhac = Object.keys(khac).length;
      const chu = (thieu ? `Còn ${thieu} câu chưa chọn. ` : '') +
        (soKhac ? `Có ${soKhac} câu khác bản nháp trên máy. Bài sẽ gửi theo lựa chọn đang hiển thị. ` : '') +
        'Sau khi gửi không sửa được nữa.';
      const ok = await xacNhan({ tieuDe: 'Gửi bài?', chu, nut: 'Gửi bài' });
      if (ok) gui();
    }
  }, 'Gửi bài');

  const chay = () => {
    clearTimeout(hen);
    if (daGui || daRoi) return;
    const con = Math.max(0, han - (Date.now() + lech));
    const s = Math.ceil(con / 1000);
    dongHo.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    dongHo.classList.toggle('gap', s <= 60);
    if (con <= 0) { rungLoi(); toast('Hết giờ. Đang gửi bài.'); gui(); }
    // Ẩn tab vẫn hẹn đúng hạn tự gửi, không vẽ lại đồng hồ mỗi giây.
    else hen = setTimeout(chay, document.hidden ? con : Math.min(con, 1000));
  };
  const khiAn = () => { if (document.hidden) luuNgay(); chay(); };
  const coMang = () => { chay(); luuNgay(); };
  document.addEventListener('visibilitychange', khiAn);
  window.addEventListener('pagehide', luuNgay);
  window.addEventListener('online', coMang);
  khiRoi(() => {
    daRoi = true; clearTimeout(hen); luuNgay();
    document.removeEventListener('visibilitychange', khiAn);
    window.removeEventListener('pagehide', luuNgay);
    window.removeEventListener('online', coMang);
  });

  const canhBao = h('div', { class: 'bang-tin xanh', role: 'status' });
  function capNhatCanhBao() {
    const so = d.cau.flatMap((c, n) => khac[c.id] !== undefined ? [n + 1] : []);
    canhBao.hidden = !so.length;
    canhBao.textContent = so.length ? 'Bản nháp trên máy khác bản đã lưu ở câu ' + so.join(', ') +
      '. Chạm vào đáp án muốn giữ ở từng câu. Nếu không đổi, bài sẽ gửi theo lựa chọn đang hiển thị.' : '';
  }
  capNhatCanhBao();
  let phanCu = null;
  vung.className = 'noi-dung';
  dat(vung,
    h('div', { class: 'lam-bai-dau' }, dongHo, h('div', { class: 'tien-do' }, vach)),
    h('h1', { style: 'font-size:1.375rem;font-weight:700;letter-spacing:-0.018em;line-height:1.2;margin:4px 0 18px' }, d.tieu_de),
    d.mo_ta ? h('p', { class: 'mo-ta-bai' }, d.mo_ta) : null,
    canhBao,
    d.cau.map((c, n) => {
      const hienPhan = c.phan && c.phan !== phanCu; phanCu = c.phan;
      const nutChon = [];
      if (khac[c.id] !== undefined) {
        const daChon = CHU[daLuu[c.id]];
        ghiChu.set(c.id, h('p', { class: 'bang-tin xanh' },
          (daChon ? 'Máy chủ đã lưu ' + daChon + '.' : 'Máy chủ chưa có đáp án.') +
          ' Bản nháp trên máy chọn ' + CHU[khac[c.id]] + '.'));
      }
      c.lua_chon.forEach((t, i) => nutChon.push(h('button', {
        class: 'lua-chon', type: 'button', 'aria-pressed': traLoi[c.id] === i ? 'true' : 'false', onclick: () => chon(c, i, nutChon)
      }, h('span', { class: 'chu' }, CHU[i]), h('span', null, t))));
      return h('section', { class: 'cau' }, hienPhan ? h('div', { class: 'phan' }, c.phan) : null,
        h('p', { class: 'de' }, h('b', null, `Câu ${n + 1}. `), c.noi_dung), c.hinh ? hinhCau(c.hinh, `Hình câu ${n + 1}`) : null, ghiChu.get(c.id), nutChon);
    }),
    nutGui,
    h('p', { class: 'chu-nho giua-chu', style: 'margin-top:12px' }, 'Bài được lưu tự động sau mỗi lần chọn. Hết giờ, bài tự gửi.'));
  capNhatTien(); chay();
  if (chuNhap !== null && !daGui) luuMay();
  if (chuaLuu()) luuNgay(); // Chỉ khôi phục tự động khi bản gốc của câu vẫn khớp.
}

export async function manKetQua(vung, baiId) {
  const k = await S.db.xemLaiBai(baiId);
  const lyDoAn = k.hien_dap_an_kieu === 'sau_dong' ? (k.dong_luc ? 'Đáp án hiện sau khi bài đóng lúc ' + ngayGio(k.dong_luc) + '.' : 'Đáp án hiện sau khi bài đóng.') : 'Bài này không công bố đáp án.';
  dat(vung,
    h('div', { class: 'thanh-nho' }, h('div', { class: 'khoang' }, h('a', { class: 'nut-lui', href: '#post-test', style: 'text-decoration:none' }, '‹ Post-test')), h('h1', null, 'Kết quả'), h('div', { class: 'khoang phai' })),
    h('div', { class: 'nhom diem-lon' },
      h('div', { class: 'so' }, soVN(k.diem)),
      h('div', { class: 'phu' }, `${k.so_dung}/${k.tong} câu đúng · thang 10`),
      h('p', { class: 'chu-nho', style: 'margin-top:10px' }, k.tieu_de, h('br'), 'Gửi ' + ngayGio(k.nop_luc), k.tu_dong ? ' · Tự gửi khi hết giờ' : '')),
    k.hien_dap_an && k.cau ? k.cau.map((c, n) => h('section', { class: 'cau' },
      h('p', { class: 'de' }, h('b', null, `Câu ${n + 1}. `), c.noi_dung),
      c.hinh ? hinhCau(c.hinh, `Hình câu ${n + 1}`) : null,
      c.lua_chon.map((t, i) => h('button', {
        class: 'lua-chon' + (i === c.dung ? ' dung-roi' : i === c.chon ? ' sai-roi' : ''), type: 'button', disabled: true
      }, h('span', { class: 'chu' }, CHU[i]), h('span', null, t))),
      c.chon === null || c.chon === undefined ? h('p', { class: 'chu-nho' }, 'Không chọn câu này.') : null))
      : h('div', { class: 'bang-tin xanh' }, lyDoAn));
}
