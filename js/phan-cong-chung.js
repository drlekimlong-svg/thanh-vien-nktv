// Phân công & lịch bận (migration 0026): hằng số và phép tính dùng chung cho v-dieuphoi.js, v-viec.js, demo-phancong.js.
// Mọi ngày là chuỗi 'YYYY-MM-DD' theo giờ Việt Nam. Dữ liệu `du` là kết quả tong_quan(tu, den), qua chuanBi() một lần.
import { giaTriNgay, tenDep } from './ui.js';

export const KHOI = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'BS', 'SĐH'];
export const CHUA_KHOI = '?';   // nhãn lọc cho người chưa khai khối
export const tenKhoi = (k) => k === 'BS' ? 'Bác sĩ' : k === 'SĐH' ? 'Sau đại học' : k === CHUA_KHOI || !k ? 'Chưa khai khối' : k;
export const CA = ['Sáng', 'Chiều', 'Tối'];
export const LOAI_BAN = { thi: 'Thi', lam_sang: 'Lâm sàng', truc: 'Trực', rieng: 'Việc riêng', ban: 'Bận', moc: 'Mốc' };
export const UU_TIEN = ['thi', 'truc', 'lam_sang', 'rieng', 'ban'];   // ô có nhiều bận thì hiện loại đứng trước
export const TT_VIEC = { chua: 'Chưa nhận', dang: 'Đang làm', duyet: 'Chờ nghiệm thu', xong: 'Đã nghiệm thu', huy: 'Đã hủy' };
export const MAU_CT = { xanh: '#1D5C42', lam: '#2B5C9E', tim: '#7A3E6A', cam: '#A86200', hong: '#B0476A', xam: '#5F6E7C' };
export const LOAI_NGAY_CLB = { sinh_hoat: 'Sinh hoạt', tap_huan: 'Tập huấn', ky_niem: 'Kỷ niệm CLB', le: 'Ngày lễ, ngày của cả nước', khac: 'Khác' };
/** Tên hiện của một lần xảy ra trong du.ngay_clb: kỷ niệm lặp năm kèm số năm ("Sinh nhật CLB · 11 năm"). */
export const tenNgayClb = (x) => x.ten + (x.loai === 'ky_niem' && x.so_nam > 0 ? ` · ${x.so_nam} năm` : '');
export const BAN_GOI_Y = ['Ban chủ nhiệm', 'Ban cố vấn', 'Ban Nhân sự', 'Ban Chuyên môn', 'Ban Đối ngoại', 'Ban tổ chức'];
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/* ---------- Ngày ---------- */
export const homNay = () => giaTriNgay(Date.now());
const d0 = (iso) => new Date(iso + 'T00:00:00Z');
export const congNgay = (iso, n) => { const d = d0(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const cachNgay = (a, b) => Math.round((d0(b) - d0(a)) / 864e5);   // b − a, tính bằng ngày
export const thuISO = (iso) => (d0(iso).getUTCDay() + 6) % 7 + 1;        // 1 = thứ Hai … 7 = Chủ nhật
export const dauTuan = (iso) => congNgay(iso, 1 - thuISO(iso));
export const tenThu = (iso) => THU[d0(iso).getUTCDay()];
export const ngayNgan = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
export const thuNgay = (iso) => tenThu(iso) + ' ' + ngayNgan(iso);
export const tuanCua = (iso) => Array.from({ length: 7 }, (_, i) => congNgay(dauTuan(iso), i));
/** Ca của một buổi sinh hoạt theo giờ bắt đầu (giờ Việt Nam): trước 12 giờ sáng, trước 17 giờ chiều, còn lại tối. */
export const caCuaGio = (t) => { const g = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hour12: false }).format(new Date(t))) % 24; return g < 12 ? 0 : g < 17 ? 1 : 2; };
/** Các ca mà khoảng giờ 'HH:MM'–'HH:MM' chạm vào, cùng mốc với caCuaGio. Giờ đến không sau giờ từ là qua đêm: chỉ tính tới 24:00. */
export function caTuGio(tu, den) {
  const p = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)), a = p(tu), b = p(den) > a ? p(den) : 1440;
  return [[0, 720], [720, 1020], [1020, 1440]].flatMap(([x, y], i) => a < y && b > x ? [i] : []);
}

/* ---------- Chuẩn bị dữ liệu tổng quan ---------- */
/** Gắn chỉ mục vào `du` (một lần sau mỗi lần nạp). Người chưa khai khối mang khoi = CHUA_KHOI. */
export function chuanBi(du) {
  du.nguoi.forEach(p => { if (!p.khoi) p.khoi = CHUA_KHOI; });
  du._nguoi = new Map(du.nguoi.map(p => [p.id, p]));
  du._boQua = new Set(du.bo_qua.map(b => b.lich_ban_id + '|' + b.nguoi));
  du._ngay = new Map();
  du.lich.forEach(l => { if (!du._ngay.has(l.ngay)) du._ngay.set(l.ngay, []); du._ngay.get(l.ngay).push(l); });
  du._ct = new Map(du.chuong_trinh.map(c => [c.id, c]));
  du.toi_nguoi = du.nguoi.find(p => p.la_toi) || null;
  return du;
}
export const lichNgay = (du, iso) => du._ngay.get(iso) || [];
export const mauCT = (du, id) => MAU_CT[(du._ct.get(id) || {}).mau] || MAU_CT.xam;

/** Các bận của một người (phần tử của du.nguoi) tại ngày, ca: lịch khối của khối mình (trừ lịch đã tắt) và bận cá nhân. */
export const banCua = (du, p, iso, ca) => lichNgay(du, iso).filter(l => l.ca.includes(ca) && (
  (l.pham_vi === 'ca_nhan' && l.nguoi === p.id) ||
  (l.pham_vi === 'khoi' && l.khoi === p.khoi && !du._boQua.has(l.id + '|' + p.id))));
export const banChinh = (du, p, iso, ca) => banCua(du, p, iso, ca).sort((a, b) => UU_TIEN.indexOf(a.loai) - UU_TIEN.indexOf(b.loai))[0] || null;

/** Số người còn rảnh trong một ca, trong các khối đang bật (khoiBat: Set; null là mọi khối). */
export function conRanh(du, iso, ca, khoiBat) {
  const ds = du.nguoi.filter(p => !khoiBat || khoiBat.has(p.khoi));
  return { ran: ds.filter(p => !banChinh(du, p, iso, ca)).length, tong: ds.length };
}

/* ---------- Việc ---------- */
export const viecMo = (v) => v.trang_thai === 'chua' || v.trang_thai === 'dang';
export const treHan = (v, hn = homNay()) => viecMo(v) && v.han < hn;
/** Hạn rơi trong vòng 1 ngày quanh một buổi thi của người làm (lịch khối hoặc thi cá nhân). Chỉ tính được cho người mình
    thấy rõ: điều phối thấy mọi người; thành viên thường chỉ chính mình. Trả về [{nguoi, ngay, ten}]. */
export function xungThi(du, v) {
  if (!viecMo(v)) return [];
  const kq = [];
  for (const a of v.nguoi) {
    const p = du._nguoi.get(a.id);
    if (!p) continue;
    for (let k = -1; k <= 1; k++) {
      const iso = congNgay(v.han, k);
      const thi = [0, 1, 2].map(ca => banCua(du, p, iso, ca).find(l => l.loai === 'thi')).find(Boolean);
      if (thi) { kq.push({ nguoi: a, ngay: iso, ten: thi.tieu_de || 'Thi' }); break; }
    }
  }
  return kq;
}
/** Người làm đang giữ từ 3 việc chưa xong (điều phối mới có so_viec). */
export const quaTai = (du) => du.nguoi.filter(p => (p.so_viec || 0) >= 3);

/** Tin nhắc dán Zalo: việc trễ hạn, hạn hôm nay và 3 ngày tới, việc chờ duyệt. Chữ thuần, không biểu tượng cảm xúc. */
export function tinNhacZalo(du, hn = homNay()) {
  const ten = (v) => v.nguoi.length ? v.nguoi.map(a => tenDep(a.ho_ten)).join(', ') : 'chưa có người';
  const dong = (v) => `• ${v.tieu_de} · ${ten(v)}` + (v.trang_thai === 'chua' ? ' (chưa nhận)' : '');
  const mo = du.viec.filter(viecMo);
  const phan = [];
  const tre = mo.filter(v => v.han < hn);
  if (tre.length) phan.push('Trễ hạn\n' + tre.map(v => dong(v) + ' · hạn ' + thuNgay(v.han)).join('\n'));
  for (let k = 0; k <= 3; k++) {
    const iso = congNgay(hn, k), ds = mo.filter(v => v.han === iso);
    if (ds.length) phan.push((k ? 'Hạn ' : 'Hạn hôm nay, ') + thuNgay(iso) + '\n' + ds.map(dong).join('\n'));
  }
  const cho = du.viec.filter(v => v.trang_thai === 'duyet');
  if (cho.length) phan.push('Chờ nghiệm thu\n' + cho.map(v => `• ${v.tieu_de} · chờ ${tenDep(v.nguoi_duyet_ten || 'người giao')} nghiệm thu`).join('\n'));
  if (!phan.length) return '';
  return `NHẮC VIỆC · ${thuNgay(hn)}\n\n` + phan.join('\n\n') + '\n\nCập nhật tiến độ trong app: Hôm nay › Việc của bạn';
}
