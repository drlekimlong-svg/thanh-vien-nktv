// Bản chạy thử Lịch 24 ô tính sao (migration 0029): cùng tên hàm với api.js, cùng luật và câu báo lỗi như máy chủ.
// Câu mẫu đọc từ du-lieu/lich-24-o.demo.json (không phải câu thật, thiếu ô 12). Ngày theo ?ngay=YYYY-MM-DD như mua-le.js,
// nên ?demo=admin&ngay=2026-12-25 thử được nút chốt. Các ngày đã qua được trả lời sẵn theo một nhịp cố định
// để bảng sao có số: mỗi người bỏ lỡ và trả lời sai vài ô theo vị trí trong danh sách.
import { ngayLe } from './mua-le.js';
import { luatDiem } from './lich-24-o.js';

export function lich24Gia({ tv, me, diemCong }) {
  const cho = () => new Promise(r => setTimeout(r, 120));
  const loi = (m) => { throw new Error(m); };
  const laTv = () => me().loai === 'thanh_vien' && me().hoat_dong;
  const canTv = () => { if (!laTv()) loi('Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'); };
  const tl = new Map(); // `${id}|${o}` → { mo_luc, chon, dung }
  const hetGio = (r) => r.chon === null && Date.now() - r.mo_luc > 35e3;
  let cau = null;
  const layCau = async () => {
    if (cau) return cau;
    const nam = ngayLe().slice(0, 4);
    const d = await fetch('du-lieu/lich-24-o.demo.json').then(r => r.json());
    cau = d.cau.map(c => { const n = `${nam}-12-${String(c.o).padStart(2, '0')}`; return Object.assign({}, c, { ngay: n, han: n }); });
    // [bỏ lỡ, sai] theo vị trí: ai ở nhịp 2 chỉ được 18 sao, còn lại từ 22 sao trở lên khi đủ 24 ngày.
    const NHIP = [[0, 1], [1, 1], [3, 3], [0, 2], [1, 1]], hn = ngayLe();
    tv.forEach((t, k) => cau.forEach(c => {
      if (c.han >= hn || !t.hoat_dong) return;
      const [bo, sai] = NHIP[k % 5], x = (k * 7 + c.o * 5) % 24;
      if (x < bo) return;
      const dung = x >= bo + sai;
      tl.set(`${t.id}|${c.o}`, { mo_luc: 0, chon: dung ? c.dung : (c.dung + 1) % c.lua_chon.length, dung });
    }));
    return cau;
  };
  const tim = async (o) => (await layCau()).find(c => c.o === o) || loi('Ô này chưa có câu hỏi');
  const dapAn = (c, r) => ({ o: c.o, cau_hoi: c.cau_hoi, lua_chon: c.lua_chon, dap_an: c.dung, giai_thich: c.giai_thich, nguon: c.nguon,
    chon: r ? r.chon : null, dung: r ? r.dung : null, qua_han: !r });
  const bang = async () => {
    const ds = await layCau(), nam = ds[0].ngay.slice(0, 4);
    return tv.filter(t => t.loai === 'thanh_vien' && t.hoat_dong).map(t => {
      const r = ds.map(c => tl.get(`${t.id}|${c.o}`)).filter(Boolean);
      const sao = r.filter(x => x.dung).length, cay = r.filter(x => x.dung === false || hetGio(x)).length;
      const ld = luatDiem(t, sao);
      return { id: t.id, ma: t.ma, ho_ten: t.ho_ten, gen: t.gen, cap: t.cap, nha: t.nha, sao, cay, diem: ld.diem, nha_cong: ld.nha,
        da_chot: diemCong.some(d => d.thanh_vien_id === t.id && d.ly_do.startsWith(`Lịch 24 ô Giáng sinh ${nam}:`)),
        ly_do: `Lịch 24 ô Giáng sinh ${nam}: ${sao}/${ds.length} sao` };
    });
  };
  const chotDuoc = async () => ngayLe() > (await layCau()).reduce((m, c) => c.han > m ? c.han : m, '');

  return {
    async lich24CuaToi() {
      await cho(); canTv();
      const ds = await layCau();
      return { cau: ds.map(c => ({ o: c.o, ngay: c.ngay, han: c.han })),
        tra_loi: ds.filter(c => tl.has(`${me().id}|${c.o}`)).map(c => { const r = tl.get(`${me().id}|${c.o}`); return { o: c.o, dung: hetGio(r) ? false : r.dung }; }) };
    },
    async moO24(o) {
      await cho(); canTv();
      const c = await tim(o), k = `${me().id}|${o}`, hn = ngayLe();
      if (hn < c.ngay) loi(`Ô ${o} mở ngày ${c.ngay.slice(8)}/12`);
      if (!tl.has(k) && hn <= c.han) tl.set(k, { mo_luc: Date.now(), chon: null, dung: null });
      const r = tl.get(k);
      if (!r) return dapAn(c, null);
      if (hetGio(r)) Object.assign(r, { chon: -1, dung: false });
      if (r.chon !== null) return dapAn(c, r);
      return { o, cau_hoi: c.cau_hoi, lua_chon: c.lua_chon, con_giay: Math.max(0, 30 - Math.floor((Date.now() - r.mo_luc) / 1000)) };
    },
    async traLoiO24(o, chon) {
      await cho(); canTv();
      const c = await tim(o), r = tl.get(`${me().id}|${o}`) || loi('Mở ô trước khi trả lời');
      if (r.chon === null) {
        if (!Number.isInteger(chon) || chon < -1 || chon >= c.lua_chon.length) loi('Lựa chọn không hợp lệ');
        if (chon === -1 || hetGio(r)) Object.assign(r, { chon: -1, dung: false });
        else Object.assign(r, { chon, dung: chon === c.dung });
      }
      return dapAn(c, r);
    },
    async bangSao24() {
      await cho();
      const t = me(); if (t.vai_tro !== 'quan_tri' && t.cap !== 'Ban cố vấn') loi('Chỉ quản trị và Ban cố vấn xem bảng sao');
      const ds = (await bang()).sort((a, b) => b.sao - a.sao || a.cay - b.cay || a.ho_ten.localeCompare(b.ho_ten));
      return { so_o: (await layCau()).length, chot_duoc: await chotDuoc(), ds };
    },
    async chotDiem24() {
      await cho();
      if (me().vai_tro !== 'quan_tri') loi('Chỉ quản trị chốt điểm Lịch 24 ô');
      if (!(await chotDuoc())) loi('Chốt được sau khi ô cuối hết hạn');
      const moi = (await bang()).filter(b => b.diem > 0 && !b.da_chot);
      moi.forEach(b => diemCong.push({ id: 'dl' + b.id, thanh_vien_id: b.id, diem: b.diem, ly_do: b.ly_do, viec_id: null, nha: b.nha_cong,
        cho_boi: me().id, luc: new Date().toISOString() }));
      return moi.length;
    }
  };
}
