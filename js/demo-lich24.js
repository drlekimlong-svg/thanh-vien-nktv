// Bản chạy thử Lịch ô tính sao (migration 0029, nhiều đợt 0030): cùng tên hàm với api.js, cùng luật và câu báo lỗi như máy chủ.
// Mọi hàm nhận thêm dot (không truyền thì lấy đợt theo ngày, như máy chủ lấy đợt đang chạy). Đợt giang-sinh-* đọc du-lieu/lich-24-o.demo.json
// (không phải câu thật, thiếu ô 12); đợt tet-* đọc du-lieu/lich-tet.demo.json (10 câu giả, ô k mở vào TET[năm].ongTao + k - 1, ngưỡng 8).
// Ngày theo ?ngay=YYYY-MM-DD như mua-le.js, nên ?demo=admin&ngay=2026-12-25 thử được nút chốt. Các ngày đã qua được trả lời sẵn theo một nhịp cố định
// để bảng sao có số: mỗi người bỏ lỡ và trả lời sai vài ô theo vị trí trong danh sách.
import { ngayLe, dotLich, TET, canChi, nhanAmLich } from './mua-le.js';
import { luatDiem, NGUONG } from './lich-24-o.js';

const laTet = (dot) => dot.startsWith('tet-');
const congNgay = (ngay, n) => new Date(Date.parse(ngay + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

export function lich24Gia({ tv, me, diemCong }) {
  const cho = () => new Promise(r => setTimeout(r, 120));
  const loi = (m) => { throw new Error(m); };
  const laTv = () => me().loai === 'thanh_vien' && me().hoat_dong;
  const canTv = () => { if (!laTv()) loi('Lịch 24 ô dành cho thành viên CLB đang sinh hoạt'); };
  const tl = new Map(); // `${id}|${o}` → { mo_luc, chon, dung }
  const hetGio = (r) => r.chon === null && Date.now() - r.mo_luc > 35e3;
  const kho = {}; // dot → { dot, cau, nguong, jcn, ten, tet }
  const dotCua = (dot) => dot || dotLich(ngayLe()) || 'giang-sinh-' + ngayLe().slice(0, 4);
  const layDot = async (p) => {
    const dot = dotCua(p);
    if (kho[dot]) return kho[dot];
    const nam = dot.slice(-4), tet = laTet(dot);
    if (tet && !TET[nam]) loi('Không có đợt ' + dot);
    const d = await fetch(tet ? 'du-lieu/lich-tet.demo.json' : 'du-lieu/lich-24-o.demo.json').then(r => r.json());
    const cau = d.cau.map(c => { const n = tet ? congNgay(TET[nam].ongTao, c.o - 1) : `${nam}-12-${String(c.o).padStart(2, '0')}`; return Object.assign({}, c, { ngay: n, han: n }); });
    kho[dot] = { dot, cau, nguong: tet ? d.nguong : NGUONG, jcn: d.junior_cho_nha === true, tet,
      ten: tet ? `Lịch Tết ${canChi(Number(nam))} ${nam}` : `Lịch 24 ô Giáng sinh ${nam}` };
    // [bỏ lỡ, sai] theo vị trí: ai ở nhịp 2 chỉ được 18 sao, còn lại từ 22 sao trở lên khi đủ 24 ngày.
    const NHIP = [[0, 1], [1, 1], [3, 3], [0, 2], [1, 1]], hn = ngayLe();
    tv.forEach((t, k) => cau.forEach(c => {
      if (c.han >= hn || !t.hoat_dong) return;
      const [bo, sai] = NHIP[k % 5], x = (k * 7 + c.o * 5) % 24;
      if (x < bo) return;
      const dung = x >= bo + sai;
      tl.set(`${t.id}|${dot}|${c.o}`, { mo_luc: 0, chon: dung ? c.dung : (c.dung + 1) % c.lua_chon.length, dung });
    }));
    return kho[dot];
  };
  const tim = async (o, dot) => (await layDot(dot)).cau.find(c => c.o === o) || loi('Ô này chưa có câu hỏi');
  const dapAn = (c, r) => ({ o: c.o, cau_hoi: c.cau_hoi, lua_chon: c.lua_chon, dap_an: c.dung, giai_thich: c.giai_thich, nguon: c.nguon,
    chon: r ? r.chon : null, dung: r ? r.dung : null, qua_han: !r });
  const bang = async (dot) => {
    const { cau: ds, ten, nguong, jcn } = await layDot(dot);
    return tv.filter(t => t.loai === 'thanh_vien' && t.hoat_dong).map(t => {
      const r = ds.map(c => tl.get(`${t.id}|${dot}|${c.o}`)).filter(Boolean);
      const sao = r.filter(x => x.dung).length, cay = r.filter(x => x.dung === false || hetGio(x)).length;
      const ld = luatDiem(t, sao, nguong, jcn);
      return { id: t.id, ma: t.ma, ho_ten: t.ho_ten, gen: t.gen, cap: t.cap, nha: t.nha, sao, cay, diem: ld.diem, nha_cong: ld.nha,
        da_chot: diemCong.some(d => d.thanh_vien_id === t.id && d.ly_do.startsWith(ten + ':')),
        ly_do: `${ten}: ${sao}/${ds.length} sao` };
    });
  };
  const chotDuoc = async (dot) => ngayLe() > (await layDot(dot)).cau.reduce((m, c) => c.han > m ? c.han : m, '');

  return {
    async lich24CuaToi(p) {
      await cho(); canTv();
      const { dot, cau: ds, nguong, jcn } = await layDot(p);
      return { dot, nguong, junior_cho_nha: jcn, cau: ds.map(c => ({ o: c.o, ngay: c.ngay, han: c.han })),
        tra_loi: ds.filter(c => tl.has(`${me().id}|${dot}|${c.o}`)).map(c => { const r = tl.get(`${me().id}|${dot}|${c.o}`); return { o: c.o, dung: hetGio(r) ? false : r.dung }; }) };
    },
    async moO24(o, p) {
      await cho(); canTv();
      const dd = await layDot(p), dot = dd.dot, c = await tim(o, dot), k = `${me().id}|${dot}|${o}`, hn = ngayLe();
      if (hn < c.ngay) loi(`Ô ${o} mở ngày ${dd.tet ? nhanAmLich(c.ngay) : c.ngay.slice(8) + '/12'}`);
      if (!tl.has(k) && hn <= c.han) tl.set(k, { mo_luc: Date.now(), chon: null, dung: null });
      const r = tl.get(k);
      if (!r) return dapAn(c, null);
      if (hetGio(r)) Object.assign(r, { chon: -1, dung: false });
      if (r.chon !== null) return dapAn(c, r);
      return { o, cau_hoi: c.cau_hoi, lua_chon: c.lua_chon, con_giay: Math.max(0, 30 - Math.floor((Date.now() - r.mo_luc) / 1000)) };
    },
    async traLoiO24(o, chon, p) {
      await cho(); canTv();
      const dot = (await layDot(p)).dot, c = await tim(o, dot), r = tl.get(`${me().id}|${dot}|${o}`) || loi('Mở ô trước khi trả lời');
      if (r.chon === null) {
        if (!Number.isInteger(chon) || chon < -1 || chon >= c.lua_chon.length) loi('Lựa chọn không hợp lệ');
        if (chon === -1 || hetGio(r)) Object.assign(r, { chon: -1, dung: false });
        else Object.assign(r, { chon, dung: chon === c.dung });
      }
      return dapAn(c, r);
    },
    async bangSao24(p) {
      await cho();
      const t = me(); if (t.vai_tro !== 'quan_tri' && t.cap !== 'Ban cố vấn') loi('Chỉ quản trị và Ban cố vấn xem bảng sao');
      const dd = await layDot(p), dot = dd.dot;
      const ds = (await bang(dot)).sort((a, b) => b.sao - a.sao || a.cay - b.cay || a.ho_ten.localeCompare(b.ho_ten));
      const theoNha = {};
      ds.filter(b => b.nha_cong).forEach(b => { const x = theoNha[b.nha_cong] || (theoNha[b.nha_cong] = { nha: b.nha_cong, diem: 0, so_nguoi: 0 }); x.diem += b.diem; x.so_nguoi++; });
      const nha_diem = Object.values(theoNha).sort((a, b) => b.diem - a.diem || a.nha.localeCompare(b.nha));
      return { dot, ten: dd.ten, nguong: dd.nguong, junior_cho_nha: dd.jcn, so_o: dd.cau.length, chot_duoc: await chotDuoc(dot), nha_diem, ds };
    },
    async chotDiem24(p) {
      await cho();
      if (me().vai_tro !== 'quan_tri') loi('Chỉ quản trị chốt điểm Lịch 24 ô');
      const dot = (await layDot(p)).dot;
      if (!(await chotDuoc(dot))) loi('Chốt được sau khi ô cuối hết hạn');
      const moi = (await bang(dot)).filter(b => b.diem > 0 && !b.da_chot);
      moi.forEach(b => diemCong.push({ id: 'dl' + b.id, thanh_vien_id: b.id, diem: b.diem, ly_do: b.ly_do, viec_id: null, nha: b.nha_cong,
        cho_boi: me().id, luc: new Date().toISOString() }));
      return moi.length;
    }
  };
}
