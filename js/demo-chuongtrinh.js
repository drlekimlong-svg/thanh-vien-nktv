// Bản chạy thử của buổi chương trình trên Hôm nay, Lịch, Hồ sơ, báo cáo (migration 0039): cùng tên hàm với api.js, cùng luật quyền như máy chủ.
// Dữ liệu lấy từ đợt o1 và các buổi có dot_id trong demo.js; ?demo=tv (t2, thư ký đợt o1) được ghi sẵn đã điểm danh bd0 (đã qua) và bd1 (đang diễn ra).
export function chuongTrinhGia({ tv, dot, dotBtc, buoi, dd, me, hvDangNhap, gioi }) {
  const iso = (ms) => new Date(ms).toISOString();
  const nay = Date.now(), gioCT = 3600e3, ngay = 864e5;
  const them = (b, id, luc, ra) => { if (!dd.some(x => x.buoi_id === b && x.thanh_vien_id === id)) dd.push({ buoi_id: b, thanh_vien_id: id, luc: iso(luc), cach: 'ma_dong', ra_luc: ra ? iso(ra) : null }); };
  // t2 (?demo=tv): buổi lý thuyết đã qua có giờ ra, buổi lý thuyết đang diễn ra. Vài người khác để báo cáo có số.
  them('bd0', 't2', nay - 2 * ngay + 2 * 60e3, nay - 2 * ngay + 110 * 60e3);
  them('bd1', 't2', nay - 35 * 60e3);
  them('bd0', 't1', nay - 2 * ngay + 4 * 60e3, nay - 2 * ngay + 100 * 60e3);
  them('bd0', 't3', nay - 2 * ngay + 6 * 60e3, nay - 2 * ngay + 95 * 60e3);
  them('bd6', 't3', nay - 30 * 60e3);
  them('bd6', 't5', nay - 41 * 60e3);
  them('bd1', 't5', nay - 36 * 60e3);
  const xemTen = () => { const t = me(); return t.vai_tro !== 'thanh_vien' || t.cap === 'Ban cố vấn'; };
  const vaiCua = (dotId, id) => dotBtc.filter(b => b.dot_id === dotId && b.thanh_vien_id === id).map(b => b.vai).sort();
  const cuaDot = (b) => dot.find(d => d.id === b.dot_id);

  return {
    async buoiChuongTrinh(tu, den) {
      await gioi(100);
      if (hvDangNhap) return [];
      const t = me(), a = new Date(tu).getTime(), z = new Date(den).getTime();
      return buoi.filter(b => b.dot_id && new Date(b.bat_dau).getTime() >= a && new Date(b.bat_dau).getTime() <= z).map(b => {
        const d = cuaDot(b), x = dd.find(y => y.buoi_id === b.id && y.thanh_vien_id === t.id);
        if (!d || !(d.trang_thai === 'mo' || (d.trang_thai === 'ket_thuc' && x))) return null;
        const vai = vaiCua(d.id, t.id);
        return { id: b.id, dot_id: d.id, dot_ma: d.ma, dot_ten: d.ten, nhan_dien: d.nhan_dien || null, ten: b.ten, phan: b.phan, bat_dau: b.bat_dau, ket_thuc: b.ket_thuc,
          dia_diem: b.dia_diem, noi_dung: b.noi_dung, dong: b.dong, nhom_chon: b.nhom_chon, ra_sau_phut: b.ra_sau_phut,
          toi_vao: x ? x.luc : null, toi_ra: x ? x.ra_luc || null : null, toi_vai: vai.length ? vai : null };
      }).filter(Boolean).sort((p, q) => new Date(p.bat_dau) - new Date(q.bat_dau));
    },
    async thamGiaChuongTrinh(id) {
      await gioi(100);
      if (id !== me().id && !xemTen()) throw new Error('Không có quyền xem việc tham gia chương trình của người này');
      return dd.filter(x => x.thanh_vien_id === id).map(x => ({ x, b: buoi.find(y => y.id === x.buoi_id) })).filter(({ b }) => b && b.dot_id)
        .sort((p, q) => new Date(q.b.bat_dau) - new Date(p.b.bat_dau))
        .map(({ x, b }) => { const d = cuaDot(b); return { dot_id: d.id, dot_ma: d.ma, dot_ten: d.ten, buoi_id: b.id, buoi_ten: b.ten, phan: b.phan, bat_dau: b.bat_dau, luc: x.luc, ra_luc: x.ra_luc || null, vai: vaiCua(d.id, id).length ? vaiCua(d.id, id) : null }; });
    },
    async baoCaoThamGiaCt(tu, den) {
      await gioi(100);
      if (!xemTen()) return [];
      const a = new Date(tu).getTime(), z = new Date(den).getTime(), o = new Map();
      dd.forEach(x => {
        const b = buoi.find(y => y.id === x.buoi_id), t = tv.find(y => y.id === x.thanh_vien_id);
        if (!b || !b.dot_id || !t || new Date(b.bat_dau).getTime() < a || new Date(b.bat_dau).getTime() > z) return;
        const r = o.get(t.id) || { thanh_vien_id: t.id, ma: t.ma, ho_ten: t.ho_ten, gen: t.gen, nha: t.nha, cap: t.cap, so_buoi: 0, ds: new Set(), cts: new Set() };
        r.so_buoi++; r.cts.add(cuaDot(b).ma); r.ds.add(b.dot_id); o.set(t.id, r);
      });
      return [...o.values()].map(r => ({ thanh_vien_id: r.thanh_vien_id, ma: r.ma, ho_ten: r.ho_ten, gen: r.gen, nha: r.nha, cap: r.cap, so_buoi: r.so_buoi, so_chuong_trinh: r.ds.size, chuong_trinh: [...r.cts].join(', ') }))
        .sort((p, q) => String(p.nha || '~').localeCompare(String(q.nha || '~')) || p.ho_ten.localeCompare(q.ho_ten));
    }
  };
}
