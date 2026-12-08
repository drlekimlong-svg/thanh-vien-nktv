// Bản chạy thử của Phân công & lịch bận (migration 0026): cùng tên hàm với api.js, cùng luật quyền và câu báo lỗi như máy chủ.
// Lịch và hạn việc đặt theo tuần hiện tại để lúc nào mở cũng có dữ liệu. ?demo=admin (quản trị, luôn điều phối);
// ?demo=bcv (Ban cố vấn, điều phối vì quản trị đã chọn sẵn t4 — migration 0027, cho được điểm cộng);
// ?demo=tv là thành viên thường (Y3), có việc "Chưa nhận" và lịch trực riêng; ?demo=jr là Junior Y1.
import { congNgay, dauTuan, homNay, thuISO } from './phan-cong-chung.js';

export function phanCongGia({ tv, buoi, me, hd, diemCong = [], tt, nguoiCuaBuoi }) {
  const cho = () => new Promise(r => setTimeout(r, 100));
  const loi = (m) => { throw new Error(m); };
  const hn = homNay(), t2 = dauTuan(hn), N = (k) => congNgay(t2, k), H = (k) => congNgay(hn, k);
  let so = 0; const id = (p) => p + (++so);

  // Khối giả theo chỉ số thành viên demo (t14 chưa khai khối).
  const khoi = {};
  ['BS', 'Y4', 'Y3', 'Y2', 'SĐH', 'Y5', 'Y6', 'Y1', 'Y3', 'Y4', 'Y2', 'Y5', 'Y6', 'Y1', null, 'Y3', 'Y4', 'Y2', 'Y1'].forEach((k, i) => { khoi['t' + i] = k; });
  const ct = [
    { id: 'c1', ten: 'XQ bụng 26-27', mau: 'lam', tu_ngay: N(-14), den_ngay: N(27), an: false },
    { id: 'c2', ten: 'Sinh hoạt combo', mau: 'xanh', tu_ngay: N(-21), den_ngay: N(40), an: false },
    { id: 'c3', ten: 'Tất niên', mau: 'tim', tu_ngay: N(7), den_ngay: N(34), an: false }
  ];
  const L = (o) => Object.assign({ id: id('l'), thanh_vien_id: null, khoi: null, chuong_trinh_id: null, tieu_de: null, ghi_chu: null, lap_den: null, lap_thu: null, tao_boi: 't0' }, o);
  const lich = [
    L({ pham_vi: 'khoi', khoi: 'Y4', loai: 'lam_sang', tieu_de: 'Lâm sàng Nội', ngay: N(-7), ca: [0], lap_den: N(30), lap_thu: [1, 2, 3, 4, 5], tao_boi: 't1' }),
    L({ pham_vi: 'khoi', khoi: 'Y5', loai: 'lam_sang', tieu_de: 'Lâm sàng Ngoại', ngay: N(-7), ca: [0], lap_den: N(30), lap_thu: [1, 2, 3, 4, 5], tao_boi: 't5' }),
    L({ pham_vi: 'khoi', khoi: 'Y6', loai: 'lam_sang', tieu_de: 'Lâm sàng Nhi', ngay: N(-7), ca: [0], lap_den: N(30), lap_thu: [1, 2, 3, 4, 5], tao_boi: 't6' }),
    L({ pham_vi: 'khoi', khoi: 'Y2', loai: 'thi', tieu_de: 'Thi Sinh lý', ngay: N(1), ca: [0], tao_boi: 't3' }),
    L({ pham_vi: 'khoi', khoi: 'Y3', loai: 'thi', tieu_de: 'Thi Sinh lý bệnh', ngay: N(2), ca: [0], tao_boi: 't2' }),
    L({ pham_vi: 'khoi', khoi: 'SĐH', loai: 'thi', tieu_de: 'Thi học phần CK1', ngay: N(2), ca: [1], tao_boi: 't4' }),
    L({ pham_vi: 'khoi', khoi: 'Y1', loai: 'thi', tieu_de: 'Thi giữa kỳ Giải phẫu', ngay: N(3), ca: [0], tao_boi: 't7' }),
    ...[3, 4].map(k => L({ pham_vi: 'khoi', khoi: 'Y4', loai: 'thi', tieu_de: 'Thi Nội', ngay: N(k), ca: [0, 1], tao_boi: 't1' })),
    L({ pham_vi: 'khoi', khoi: 'Y6', loai: 'thi', tieu_de: 'Thi hết đợt Nhi', ngay: N(5), ca: [0], tao_boi: 't6' }),
    ...[21, 22, 23, 24, 25].map(k => L({ pham_vi: 'khoi', khoi: 'Y1', loai: 'thi', tieu_de: 'Thi cuối kỳ', ngay: N(k), ca: [0], tao_boi: 't7' })),
    ...[22, 23, 24, 25, 26].map(k => L({ pham_vi: 'khoi', khoi: 'Y2', loai: 'thi', tieu_de: 'Thi cuối kỳ', ngay: N(k), ca: [0], tao_boi: 't3' })),
    ...[23, 24, 25, 26, 27].map(k => L({ pham_vi: 'khoi', khoi: 'Y3', loai: 'thi', tieu_de: 'Thi cuối kỳ', ngay: N(k), ca: [0], tao_boi: 't2' })),
    L({ pham_vi: 'chuong_trinh', chuong_trinh_id: 'c1', loai: 'moc', tieu_de: 'Lý thuyết XQ bụng', ngay: N(5), ca: [0, 1] }),
    L({ pham_vi: 'chuong_trinh', chuong_trinh_id: 'c1', loai: 'moc', tieu_de: 'Thực hành XQ', ngay: N(7), ca: [1], lap_den: N(11), lap_thu: [1, 2, 3, 4, 5] }),
    L({ pham_vi: 'chuong_trinh', chuong_trinh_id: 'c1', loai: 'moc', tieu_de: 'Lượng giá XQ', ngay: N(19), ca: [0] }),
    L({ pham_vi: 'chuong_trinh', chuong_trinh_id: 'c3', loai: 'moc', tieu_de: 'Họp BTC Tất niên', ngay: N(3), ca: [2] }),
    ...[['t6', 0, [2], 'truc'], ['t0', 1, [2], 'truc'], ['t11', 2, [2], 'truc'], ['t4', 3, [2], 'truc'], ['t1', 3, [2], 'truc'], ['t8', 4, [2], 'rieng'],
      ['t0', 5, [0, 1, 2], 'truc'], ['t3', 6, [0], 'rieng'], ['t5', 6, [2], 'truc'], ['t2', 1, [2], 'truc'], ['t2', 4, [2], 'truc']]
      .map(([t, k, ca, loai]) => L({ pham_vi: 'ca_nhan', thanh_vien_id: t, loai, ngay: N(k), ca, ghi_chu: t === 't2' ? 'Trực khoa Ngoại tổng quát' : null, tao_boi: t }))
  ];
  const boQua = [{ lich_ban_id: lich[4].id, thanh_vien_id: 't15' }];   // t15 học lại, tắt lịch thi Y3

  // 0028: lịch cố định của CLB và sinh nhật (chỉ ngày, tháng). Sinh nhật giả rơi vào tuần này và tuần sau.
  const C = (o) => Object.assign({ id: id('n'), ghi_chu: null, lap: 'khong', lap_thu: null, lap_den: null, ca: null, gio: null, nghi: [] }, o);
  const ngayClb = [
    C({ loai: 'sinh_hoat', ten: 'Sinh hoạt CLB', ghi_chu: 'Chủ nhật hằng tuần.', ngay: N(-7), lap: 'tuan', lap_thu: [7], ca: [1], gio: '15:00–18:00', nghi: [{ ngay: N(13), ly_do: 'Nghỉ lễ' }] }),
    C({ loai: 'tap_huan', ten: 'Tập huấn Junior', ghi_chu: 'Thứ Tư hằng tuần.', ngay: N(2), lap: 'tuan', lap_thu: [3], lap_den: N(51) }),
    C({ loai: 'ky_niem', ten: 'Sinh nhật CLB', ghi_chu: 'Thành lập 06/08/2015.', ngay: '2015-08-06', lap: 'nam' }),
    C({ loai: 'ky_niem', ten: 'Kỷ niệm giả trong tuần', ghi_chu: 'Dữ liệu giả để thấy kỷ niệm trên lịch.', ngay: congNgay(N(4), -365 * 5 - 1), lap: 'nam' }),
    C({ loai: 'le', ten: 'Ngày Nhà giáo Việt Nam', ngay: '2026-11-20', lap: 'nam' }),
    C({ loai: 'le', ten: 'Ngày lễ giả trong tuần', ngay: N(5), lap: 'khong' })
  ];
  const sn = {};
  [['t2', 2], ['t5', 4], ['t9', 4], ['t12', 9], ['t0', 1]].forEach(([t, k]) => { const d = N(k); sn[t] = { ngay: Number(d.slice(8)), thang: Number(d.slice(5, 7)), an: false }; });
  const nhuan = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const ngayNam = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(m === 2 && d === 29 && !nhuan(y) ? 28 : d).padStart(2, '0')}`;
  const traiNgayClb = (c, tu, den) => {
    if (c.lap === 'khong') return c.ngay >= tu && c.ngay <= den ? [c.ngay] : [];
    if (c.lap === 'tuan') { const ds = []; for (let d = c.ngay > tu ? c.ngay : tu; d <= den && (!c.lap_den || d <= c.lap_den); d = congNgay(d, 1)) if (c.lap_thu.includes(thuISO(d))) ds.push(d); return ds; }
    const ds = []; for (let y = Number(tu.slice(0, 4)); y <= Number(den.slice(0, 4)); y++) { const d = ngayNam(y, Number(c.ngay.slice(5, 7)), Number(c.ngay.slice(8))); if (d >= tu && d >= c.ngay && d <= den) ds.push(d); }
    return ds;
  };

  const V = (o) => Object.assign({ id: id('v'), mo_ta: null, chuong_trinh_id: null, ban: null, tien_do: 0, nguoi_duyet: null, tao_boi: 't0', tao_luc: new Date(Date.now() - 3 * 864e5).toISOString(), xong_luc: null }, o);
  const viec = [
    V({ tieu_de: 'Đặt hội trường buổi lý thuyết', chuong_trinh_id: 'c1', ban: 'Ban tổ chức', han: H(-1), trang_thai: 'xong', tien_do: 100 }),
    V({ tieu_de: 'Bài fanpage Nhật ký sinh hoạt', chuong_trinh_id: 'c2', ban: 'Ban Đối ngoại', han: H(-1), trang_thai: 'dang', tien_do: 60 }),
    V({ tieu_de: 'Chốt danh sách lớp lý thuyết', chuong_trinh_id: 'c1', ban: 'Ban tổ chức', han: H(0), trang_thai: 'dang', tien_do: 80 }),
    V({ tieu_de: 'Duyệt đáp án combo', chuong_trinh_id: 'c2', ban: 'Ban cố vấn', han: H(0), trang_thai: 'dang', tien_do: 50 }),
    V({ tieu_de: 'Poster combo tiếp theo', chuong_trinh_id: 'c2', ban: 'Ban Đối ngoại', han: H(1), trang_thai: 'duyet', tien_do: 100, nguoi_duyet: 't4', mo_ta: 'Khổ 1080×1350, theo bộ nhận diện, ghi rõ ngày giờ và địa điểm.' }),
    V({ tieu_de: 'Tổng hợp điểm thưởng', chuong_trinh_id: 'c2', ban: 'Ban Chuyên môn', han: H(1), trang_thai: 'dang', tien_do: 30 }),
    V({ tieu_de: 'Phân ca trực bàn đón học viên', chuong_trinh_id: 'c1', ban: 'Ban tổ chức', han: H(2), trang_thai: 'chua' }),
    V({ tieu_de: 'In tài liệu lý thuyết', chuong_trinh_id: 'c1', ban: 'Ban tổ chức', han: H(3), trang_thai: 'dang', tien_do: 10, mo_ta: '60 bộ, in hai mặt, bìa màu.' }),
    V({ tieu_de: 'Slide ca lâm sàng combo', chuong_trinh_id: 'c2', ban: 'Ban Chuyên môn', han: H(3), trang_thai: 'dang', tien_do: 40 }),
    V({ tieu_de: 'Hướng dẫn tập huấn viên', chuong_trinh_id: 'c1', ban: 'Ban cố vấn', han: H(4), trang_thai: 'dang', tien_do: 70 }),
    V({ tieu_de: 'Rà đề lượng giá', chuong_trinh_id: 'c1', ban: 'Ban cố vấn', han: H(4), trang_thai: 'chua' }),
    V({ tieu_de: 'Kịch bản Tất niên bản nháp', chuong_trinh_id: 'c3', ban: 'Ban Nhân sự', han: H(6), trang_thai: 'chua' }),
    V({ tieu_de: 'Báo cáo tổng kết tuyển quân', ban: 'Ban Nhân sự', han: H(9), trang_thai: 'dang', tien_do: 20 })
  ];
  const nguoiViec = [];
  const giao = (i, ds) => ds.forEach(([t, chinh, nhan]) => nguoiViec.push({ viec_id: viec[i].id, thanh_vien_id: t, chinh, nhan_luc: nhan ? viec[i].tao_luc : null, bao_ban: null }));
  giao(0, [['t10', true, 1]]); giao(1, [['t8', true, 1]]); giao(2, [['t15', true, 1], ['t9', false, 1]]); giao(3, [['t0', true, 1]]);
  giao(4, [['t3', true, 1]]); giao(5, [['t0', true, 1]]); giao(6, [['t2', true, 0]]); giao(7, [['t2', true, 1]]);
  giao(8, [['t5', true, 1], ['t6', false, 1]]); giao(9, [['t0', true, 1]]); giao(10, [['t4', true, 0]]); giao(12, [['t7', true, 1]]);
  const capNhat = viec.map(v => ({ id: id('u'), viec_id: v.id, nguoi: 't0', loai: 'tao', noi_dung: null, tien_do: null, luc: v.tao_luc }));
  const them = (v, nguoi, loai, noi_dung, tien_do, truoc) => capNhat.push({ id: id('u'), viec_id: v.id, nguoi, loai, noi_dung: noi_dung || null, tien_do: tien_do ?? null, luc: new Date(Date.now() - (truoc || 0) * 3600e3).toISOString() });
  them(viec[4], 't3', 'cap_nhat', 'Bản 1 trong Drive.', 60, 50); them(viec[4], 't4', 'cap_nhat', 'Chữ ngày giờ to hơn, bỏ nền chuyển màu.', null, 30);
  them(viec[4], 't3', 'gui_duyet', 'Gửi bản 2, đã sửa màu theo bộ nhận diện.', 100, 2); them(viec[7], 't2', 'cap_nhat', 'Đã gửi tệp cho tiệm in, chờ báo giá.', 10, 20);

  /* ---------- Quyền như máy chủ ---------- */
  const tvHd = () => tv.filter(t => t.loai === 'thanh_vien' && t.hoat_dong);
  const laTv = () => { const t = me(); return t && t.loai === 'thanh_vien' && t.hoat_dong; };
  // 0027: người điều phối do quản trị chọn (kể cả Ban cố vấn); quản trị luôn là điều phối.
  let dsDp = ['t4'];
  const DS = ['Seiryu', 'Suzaku', 'Byakko', 'Genbu', 'Kirin', 'Yin-Yang Kois'];
  const bb = {};
  const coQuyenViet = (b) => laTv() && (laQT() || (!!b.nhom_truc && me().nha === b.nhom_truc));
  // Điểm cộng thẳng cho nhà trong ngày buổi b1, để thấy ở biên bản và Điểm nhóm.
  const b1 = buoi.find(x => x.id === 'b1');
  if (b1 && !diemCong.some(d => d.id === 'dn0')) diemCong.push({ id: 'dn0', thanh_vien_id: null, diem: 2, ly_do: 'Cả nhà chuẩn bị ca tốt', viec_id: null, nha: 'Byakko', cho_boi: 't0', luc: new Date(new Date(b1.bat_dau).getTime() + 3600e3).toISOString() });
  const dp = () => laTv() && (me().vai_tro === 'quan_tri' || dsDp.includes(me().id));
  const laQT = () => me().vai_tro === 'quan_tri' || me().cap === 'Ban cố vấn';
  const nhaLuc = (t) => t.cap !== 'Ban cố vấn' && t.nha && (!t.vao_nha_tu || t.vao_nha_tu <= hn) ? t.nha : null;
  const ghiMinhChung = (v) => nguoiViec.filter(n => n.viec_id === v.id).forEach(n => {
    if (!hd.some(x => x.viec_id === v.id && x.thanh_vien_id === n.thanh_vien_id && x.loai === 'viec'))
      hd.unshift({ id: id('h'), thanh_vien_id: n.thanh_vien_id, loai: 'viec', ten: v.tieu_de + ((ct.find(c => c.id === v.chuong_trinh_id) || {}).ten ? ' · ' + ct.find(c => c.id === v.chuong_trinh_id).ten : ''),
        ngay: hn, so_gio: null, lien_ket: null, trang_thai: 'dat', viec_id: v.id, gui_luc: new Date().toISOString() });
  });
  const goMinhChung = (v) => { for (let k = hd.length - 1; k >= 0; k--) if (hd[k].viec_id === v.id && hd[k].loai === 'viec') hd.splice(k, 1); };
  const canTv = () => { if (!laTv()) loi('Chỉ dành cho thành viên CLB đang sinh hoạt'); };
  const ten = (i) => (tv.find(t => t.id === i) || {}).ho_ten || null;
  const duyetBoi = (v) => v.nguoi_duyet || v.tao_boi;
  const viecJson = (v, ro) => ({
    id: v.id, tieu_de: v.tieu_de, chuong_trinh_id: v.chuong_trinh_id, chuong_trinh_ten: (ct.find(c => c.id === v.chuong_trinh_id) || {}).ten || null, ban: v.ban, han: v.han, trang_thai: v.trang_thai, tien_do: v.tien_do,
    tao_boi: v.tao_boi, tao_boi_ten: ten(v.tao_boi), nguoi_duyet: duyetBoi(v), nguoi_duyet_ten: ten(duyetBoi(v)),
    nguoi: nguoiViec.filter(n => n.viec_id === v.id).sort((a, b) => b.chinh - a.chinh).map(n => ({ id: n.thanh_vien_id, ho_ten: ten(n.thanh_vien_id), khoi: khoi[n.thanh_vien_id] || null,
      chinh: n.chinh, nhan_luc: n.nhan_luc, co_bao_ban: !!n.bao_ban, bao_ban: ro || n.thanh_vien_id === me().id ? n.bao_ban : null }))
  });
  const laLam = (v) => nguoiViec.some(n => n.viec_id === v.id && n.thanh_vien_id === me().id);
  const timViec = (i) => viec.find(v => v.id === i) || loi('Không tìm thấy việc');
  const suaDuocLich = (l) => (l.pham_vi === 'ca_nhan' && l.thanh_vien_id === me().id) || (l.pham_vi === 'khoi' && (dp() || l.tao_boi === me().id)) || (l.pham_vi === 'chuong_trinh' && dp());
  const ngayCua = (l, tu, den) => { const ds = []; for (let d = l.ngay > tu ? l.ngay : tu; d <= (l.lap_den || l.ngay) && d <= den; d = congNgay(d, 1)) if (!l.lap_thu || l.lap_thu.includes(thuISO(d))) ds.push(d); return ds; };

  return {
    async khoiThanhVien() { return tv.map(t => ({ ma: t.ma, nam_y1: null, khoi_rieng: khoi[t.id] || null })); },
    async phanCongCuaToi() {
      await cho(); if (!laTv()) return null;
      const t = me();
      return { khoi: khoi[t.id] || null, dieu_phoi: dp(), sinh_ngay: (sn[t.id] || {}).ngay ?? null, sinh_thang: (sn[t.id] || {}).thang ?? null, an_sinh_nhat: !!(sn[t.id] || {}).an, viec: viec.map(v => {
        const vai = laLam(v) && ['chua', 'dang', 'duyet'].includes(v.trang_thai) ? 'lam' : duyetBoi(v) === t.id && v.trang_thai === 'duyet' ? 'duyet' : null;
        return vai && { vai, viec: viecJson(v, dp()) };
      }).filter(Boolean).sort((a, b) => a.viec.han.localeCompare(b.viec.han)) };
    },
    async tongQuan(tu, den) {
      await cho(); canTv();
      const d = dp(), toi = me().id, muoi = Math.random().toString(36).slice(2, 8);
      const an = (i) => d || i === toi ? i : 'h' + [...(i + muoi)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36).padStart(11, '0').slice(0, 11);
      return {
        dieu_phoi: d, toi, tu, den,
        nguoi: tvHd().map(t => ({ id: an(t.id), khoi: khoi[t.id] || null, la_toi: t.id === toi,
          ho_ten: d ? t.ho_ten : null, ma: d ? t.ma : null, nha: d ? t.nha : null, cap: d ? t.cap : null,
          so_viec: d ? nguoiViec.filter(n => n.thanh_vien_id === t.id && ['chua', 'dang'].includes((viec.find(v => v.id === n.viec_id) || {}).trang_thai)).length : null })),
        lich: lich.filter(l => l.pham_vi !== 'ca_nhan' || tvHd().some(t => t.id === l.thanh_vien_id)).flatMap(l => ngayCua(l, tu, den).map(ngay => {
          const rieng = l.pham_vi === 'ca_nhan' && l.thanh_vien_id !== toi;
          return { id: l.pham_vi !== 'ca_nhan' || d || !rieng ? l.id : null, pham_vi: l.pham_vi, khoi: l.khoi, chuong_trinh_id: l.chuong_trinh_id,
            nguoi: l.pham_vi === 'ca_nhan' ? an(l.thanh_vien_id) : null, loai: rieng && !d ? 'ban' : l.loai,
            tieu_de: rieng ? null : l.tieu_de, ghi_chu: rieng ? null : l.ghi_chu, nguoi_nhap: l.pham_vi === 'khoi' ? ten(l.tao_boi) : null,
            ngay, ca: l.ca.slice(), lap: !!l.lap_den, sua_duoc: suaDuocLich(l),
            ngay_bd: rieng && !d ? null : l.ngay, lap_den: rieng && !d ? null : l.lap_den, lap_thu: rieng && !d ? null : l.lap_thu };
        })).sort((a, b) => a.ngay.localeCompare(b.ngay)),
        bo_qua: boQua.map(b => ({ lich_ban_id: b.lich_ban_id, nguoi: an(b.thanh_vien_id) })),
        buoi: buoi.filter(b => !b.dot_id).filter(b => { const n = homNayCua(b.bat_dau); return n >= tu && n <= den; }).map(b => ({ id: b.id, ten: b.ten, bat_dau: b.bat_dau, ket_thuc: b.ket_thuc, dia_diem: b.dia_diem })),
        chuong_trinh: ct.filter(c => !c.an || d).map(c => Object.assign({}, c)),
        viec: viec.filter(v => ['chua', 'dang', 'duyet'].includes(v.trang_thai) || (v.trang_thai === 'xong' && v.han >= tu && v.han <= den)).map(v => viecJson(v, d)),
        ngay_clb: ngayClb.flatMap(c => traiNgayClb(c, tu, den).map(ngay => {
          const n = c.nghi.find(x => x.ngay === ngay);
          return { id: c.id, loai: c.loai, ten: c.ten, ghi_chu: c.ghi_chu, ngay, ca: c.ca, gio: c.gio, lap: c.lap,
            so_nam: c.lap === 'nam' ? Number(ngay.slice(0, 4)) - Number(c.ngay.slice(0, 4)) : null, nghi: !!n, ly_do_nghi: n ? n.ly_do : null };
        })).sort((a, b) => a.ngay.localeCompare(b.ngay)),
        sinh_nhat: tvHd().filter(t => sn[t.id] && !sn[t.id].an).flatMap(t => {
          const ds = []; for (let y = Number(tu.slice(0, 4)); y <= Number(den.slice(0, 4)); y++) { const g = ngayNam(y, sn[t.id].thang, sn[t.id].ngay); if (g >= tu && g <= den) ds.push({ ngay: g, ten: t.ho_ten, nha: t.nha, la_toi: t.id === toi }); }
          return ds;
        }).sort((a, b) => a.ngay.localeCompare(b.ngay))
      };
    },
    async xemViec(i) {
      await cho(); canTv();
      const v = timViec(i), lam = laLam(v), duyet = duyetBoi(v) === me().id || dp();
      return Object.assign(viecJson(v, dp()), { mo_ta: v.mo_ta, tao_luc: v.tao_luc, xong_luc: v.xong_luc, nguoi_duyet_rieng: v.nguoi_duyet,
        la_nguoi_lam: lam, la_nguoi_duyet: duyet, dieu_phoi: dp(), cho_diem_duoc: laQT(),
        diem_cong: lam || duyet || laQT() ? diemCong.filter(d => d.viec_id === i).map(d => ({ id: d.id, thanh_vien_id: d.thanh_vien_id, ho_ten: ten(d.thanh_vien_id), diem: d.diem, ly_do: d.ly_do, luc: d.luc })) : null,
        cap_nhat: lam || duyet ? capNhat.filter(c => c.viec_id === i).sort((a, b) => b.luc.localeCompare(a.luc)).map(c => Object.assign({}, c, { nguoi_ten: ten(c.nguoi) })) : null });
    },
    async datKhoi(t, k) {
      await cho(); canTv();
      const ai = t || me().id;
      if (ai !== me().id && !dp()) loi('Chỉ người điều phối sửa khối của người khác');
      if (k && !/^(Y[1-6]|BS|SĐH)$/.test(k)) loi('Khối không hợp lệ');
      khoi[ai] = k || null;
    },
    async luuChuongTrinh(i, p) {
      await cho(); if (!dp()) loi('Chỉ người điều phối quản lý chương trình');
      if (!i) { const c = Object.assign({ id: id('c'), mau: 'xanh', an: false }, p); ct.push(c); return c.id; }
      const c = ct.find(x => x.id === i) || loi('Không tìm thấy chương trình'); Object.assign(c, p); return c.id;
    },
    async luuLichBan(i, p) {
      await cho(); canTv();
      const ca = [...new Set(p.ca || [])].sort(), ngay = [...new Set(p.ngay_ds || [])].sort();
      if (!ca.length) loi('Chọn ít nhất một ca');
      if (!ngay.length) loi('Chọn ít nhất một ngày');
      if (ngay.length > 31) loi('Chọn tối đa 31 ngày một lần');
      if (p.lap_den && (ngay.length > 1 || !(p.lap_thu || []).length)) loi('Lặp hằng tuần: chọn một ngày bắt đầu và các thứ lặp');
      const lap = p.lap_den ? { lap_den: p.lap_den, lap_thu: [...new Set(p.lap_thu)].sort() } : { lap_den: null, lap_thu: null };
      const tieu = (p.tieu_de || '').trim() || null, ghi = (p.ghi_chu || '').trim() || null;
      if (i) {
        const l = lich.find(x => x.id === i) || loi('Không tìm thấy lịch');
        if (!suaDuocLich(l)) loi('Bạn không sửa được lịch này');
        Object.assign(l, { loai: l.pham_vi === 'chuong_trinh' ? 'moc' : p.loai || l.loai, tieu_de: tieu, ghi_chu: ghi, ngay: ngay[0], ca }, lap);
        return 1;
      }
      const pv = p.pham_vi || 'ca_nhan';
      if (pv === 'ca_nhan' && !['thi', 'lam_sang', 'truc', 'rieng'].includes(p.loai)) loi('Loại bận không hợp lệ');
      if (pv === 'khoi') {
        if (!p.khoi || (p.khoi !== khoi[me().id] && !dp())) loi('Bạn chỉ thêm được lịch của khối mình');
        if (!['thi', 'lam_sang'].includes(p.loai)) loi('Lịch khối chỉ gồm thi và lâm sàng');
        if (!tieu) loi('Nhập tên môn thi hoặc đợt lâm sàng');
      }
      if (pv === 'chuong_trinh') { if (!dp()) loi('Chỉ người điều phối thêm mốc chương trình'); if (!tieu) loi('Nhập tên mốc'); }
      ngay.forEach(n => lich.push(L(Object.assign({ pham_vi: pv, thanh_vien_id: pv === 'ca_nhan' ? me().id : null, khoi: pv === 'khoi' ? p.khoi : null,
        chuong_trinh_id: pv === 'chuong_trinh' ? p.chuong_trinh_id : null, loai: pv === 'chuong_trinh' ? 'moc' : p.loai, tieu_de: tieu, ghi_chu: ghi, ngay: n, ca, tao_boi: me().id }, lap))));
      return ngay.length;
    },
    async xoaLichBan(i) {
      await cho(); canTv();
      const k = lich.findIndex(x => x.id === i); if (k < 0) loi('Không tìm thấy lịch');
      if (!suaDuocLich(lich[k])) loi('Bạn không xóa được lịch này');
      lich.splice(k, 1);
    },
    async boQuaLichKhoi(i, bat) {
      await cho(); canTv();
      if (!lich.some(l => l.id === i && l.pham_vi === 'khoi')) loi('Không tìm thấy lịch khối');
      const k = boQua.findIndex(b => b.lich_ban_id === i && b.thanh_vien_id === me().id);
      if (bat && k < 0) boQua.push({ lich_ban_id: i, thanh_vien_id: me().id });
      if (!bat && k >= 0) boQua.splice(k, 1);
    },
    async luuViec(i, p) {
      await cho(); if (!dp()) loi('Chỉ người điều phối giao việc');
      if (!(p.tieu_de || '').trim()) loi('Nhập tên việc');
      if (!p.han) loi('Chọn hạn');
      const ds = p.nguoi || [];
      if (ds.length > 12) loi('Danh sách người nhận không hợp lệ');
      if (ds.some(x => !tvHd().some(t => t.id === x.id))) loi('Người nhận phải là thành viên CLB đang sinh hoạt');
      const truong = { tieu_de: p.tieu_de.trim(), mo_ta: (p.mo_ta || '').trim() || null, chuong_trinh_id: p.chuong_trinh_id || null, ban: (p.ban || '').trim() || null, han: p.han, nguoi_duyet: p.nguoi_duyet || null };
      let v;
      if (!i) { v = V(Object.assign({ trang_thai: 'chua', tao_boi: me().id, tao_luc: new Date().toISOString() }, truong)); viec.push(v); them(v, me().id, 'tao'); }
      else { v = timViec(i); Object.assign(v, truong); them(v, me().id, 'sua'); }
      for (let k = nguoiViec.length - 1; k >= 0; k--) if (nguoiViec[k].viec_id === v.id && !ds.some(x => x.id === nguoiViec[k].thanh_vien_id)) nguoiViec.splice(k, 1);
      ds.forEach(x => { const n = nguoiViec.find(y => y.viec_id === v.id && y.thanh_vien_id === x.id); if (n) n.chinh = x.chinh !== false; else nguoiViec.push({ viec_id: v.id, thanh_vien_id: x.id, chinh: x.chinh !== false, nhan_luc: null, bao_ban: null }); });
      return v.id;
    },
    async thaoTacViec(i, viecLam, noiDung, tienDo) {
      await cho(); canTv();
      const v = timViec(i), lam = laLam(v), duyet = duyetBoi(v) === me().id || dp(), nd = (noiDung || '').trim().slice(0, 1000) || null;
      const toi = nguoiViec.find(n => n.viec_id === i && n.thanh_vien_id === me().id);
      if (tienDo !== null && tienDo !== undefined && (tienDo < 0 || tienDo > 100)) loi('Tiến độ từ 0 đến 100');
      const canLam = () => { if (!lam) loi('Việc này không giao cho bạn'); };
      const canMo = () => { if (!['chua', 'dang'].includes(v.trang_thai)) loi('Việc đã chờ duyệt hoặc đã đóng'); };
      const canDuyet = () => { if (!duyet) loi('Bạn không phải người duyệt việc này'); if (v.trang_thai !== 'duyet') loi('Việc chưa gửi duyệt'); };
      if (viecLam === 'nhan') { canLam(); canMo(); toi.nhan_luc = new Date().toISOString(); toi.bao_ban = null; if (v.trang_thai === 'chua') v.trang_thai = 'dang'; }
      else if (viecLam === 'bao_ban') { canLam(); if (!nd) loi('Ghi ngắn lý do bận để người giao sắp xếp lại'); canMo(); toi.bao_ban = nd.slice(0, 300); toi.nhan_luc = null; }
      else if (viecLam === 'cap_nhat') {
        if (!lam && !duyet) loi('Bạn không ở trong việc này');
        if (!nd && (tienDo === null || tienDo === undefined)) loi('Nhập nội dung cập nhật');
        if (['xong', 'huy'].includes(v.trang_thai)) loi('Việc đã đóng');
        if (lam) { if (tienDo !== null && tienDo !== undefined) v.tien_do = tienDo; if (v.trang_thai === 'chua') v.trang_thai = 'dang'; toi.nhan_luc = toi.nhan_luc || new Date().toISOString(); toi.bao_ban = null; }
      }
      else if (viecLam === 'gui_duyet') { canLam(); canMo(); v.trang_thai = 'duyet'; v.tien_do = 100; }
      else if (viecLam === 'duyet') { canDuyet(); v.trang_thai = 'xong'; v.xong_luc = new Date().toISOString(); ghiMinhChung(v); }
      else if (viecLam === 'tra_lai') { canDuyet(); if (!nd) loi('Ghi điều cần sửa'); v.trang_thai = 'dang'; }
      else if (viecLam === 'huy') { if (!dp()) loi('Chỉ người điều phối hủy việc'); if (v.trang_thai === 'huy') loi('Việc đã hủy'); v.trang_thai = 'huy'; goMinhChung(v); }
      else if (viecLam === 'mo_lai') { if (!dp()) loi('Chỉ người điều phối mở lại việc'); if (!['xong', 'huy'].includes(v.trang_thai)) loi('Việc đang mở'); v.trang_thai = 'dang'; v.xong_luc = null; goMinhChung(v); }
      else loi('Thao tác không hợp lệ');
      them(v, me().id, viecLam, nd, tienDo);
    },

    // Migration 0027
    async dsDieuPhoi() { await cho(); return me().vai_tro === 'quan_tri' ? dsDp.slice() : null; },
    async datDieuPhoi(ids) {
      await cho(); if (me().vai_tro !== 'quan_tri') loi('Chỉ quản trị chọn người điều phối');
      dsDp = [...new Set(ids || [])].filter(i => tvHd().some(t => t.id === i));
    },
    async choDiemCong(tvId, diem, lyDo, viecId) {
      await cho();
      if (!laQT()) loi('Chỉ quản trị và Ban cố vấn cho điểm cộng');
      if (tvId === me().id) loi('Không tự cho điểm cộng cho mình');
      const t = tv.find(x => x.id === tvId) || loi('Không tìm thấy thành viên');
      if (!(diem > 0 && diem <= 20 && diem * 2 === Math.trunc(diem * 2))) loi('Điểm cộng từ 0,5 đến 20, bước 0,5');
      if (!(lyDo || '').trim()) loi('Ghi lý do cho điểm');
      if (viecId && !(nguoiViec.some(n => n.viec_id === viecId && n.thanh_vien_id === tvId) && (viec.find(v => v.id === viecId) || {}).trang_thai === 'xong'))
        loi('Điểm theo việc chỉ cho người làm, sau khi việc đã nghiệm thu');
      const d = { id: id('d'), thanh_vien_id: tvId, diem, ly_do: lyDo.trim().slice(0, 300), viec_id: viecId || null, nha: nhaLuc(t), cho_boi: me().id, luc: new Date().toISOString() };
      diemCong.push(d); return d.id;
    },
    async xoaDiemCong(i) {
      await cho(); if (!laQT()) loi('Chỉ quản trị và Ban cố vấn sửa điểm cộng');
      const k = diemCong.findIndex(d => d.id === i); if (k < 0) loi('Không tìm thấy điểm cộng'); diemCong.splice(k, 1);
    },
    async diemCongCua(tvId) {
      await cho();
      if (tvId !== me().id && !laQT()) return [];
      return diemCong.filter(d => d.thanh_vien_id === tvId).sort((a, b) => b.luc.localeCompare(a.luc))
        .map(d => Object.assign({}, d, { cho_boi_ten: ten(d.cho_boi), xoa_duoc: laQT() }));
    },
    // Migration 0028
    async dsNgayClb() { await cho(); canTv(); return ngayClb.map(c => Object.assign({}, c, { nghi: c.nghi.slice() })); },
    async luuNgayClb(i, p) {
      await cho(); if (!dp()) loi('Chỉ người điều phối sửa lịch cố định của CLB');
      if (!(p.ten || '').trim()) loi('Nhập tên');
      if (!p.ngay) loi('Chọn ngày');
      const lap = p.lap || 'khong';
      if (lap === 'tuan' && !(p.lap_thu || []).length) loi('Chọn các thứ lặp trong tuần');
      if (lap === 'tuan' && p.lap_den && p.lap_den < p.ngay) loi('Thông tin chưa hợp lệ (ngày cuối phải sau ngày đầu, ca và thứ phải đúng)');
      const o = { loai: p.loai || 'khac', ten: p.ten.trim(), ghi_chu: (p.ghi_chu || '').trim() || null, ngay: p.ngay, lap,
        lap_thu: lap === 'tuan' ? [...new Set(p.lap_thu)].sort() : null, lap_den: lap === 'tuan' ? p.lap_den || null : null,
        ca: p.ca && p.ca.length ? [...new Set(p.ca)].sort() : null, gio: (p.gio || '').trim() || null };
      if (!i) { const c = C(o); ngayClb.push(c); return c.id; }
      const c = ngayClb.find(x => x.id === i) || loi('Không tìm thấy mục này'); Object.assign(c, o); return c.id;
    },
    async xoaNgayClb(i) {
      await cho(); if (!dp()) loi('Chỉ người điều phối sửa lịch cố định của CLB');
      const k = ngayClb.findIndex(x => x.id === i); if (k < 0) loi('Không tìm thấy mục này'); ngayClb.splice(k, 1);
    },
    async nghiNgayClb(i, ngay, lyDo, nghi) {
      await cho(); if (!dp()) loi('Chỉ người điều phối sửa lịch cố định của CLB');
      const c = ngayClb.find(x => x.id === i) || loi('Không tìm thấy mục này');
      if (c.lap === 'khong') loi('Chỉ đánh dấu nghỉ cho lịch lặp; lịch một lần thì xóa');
      c.nghi = c.nghi.filter(x => x.ngay !== ngay); if (nghi) c.nghi.push({ ngay, ly_do: (lyDo || '').trim().slice(0, 120) || null });
    },
    async datSinhNhat(tvId, ngay, thang, an) {
      await cho(); canTv();
      const ai = tvId || me().id;
      if (ai !== me().id && me().vai_tro !== 'quan_tri') loi('Chỉ quản trị sửa sinh nhật của người khác');
      if ((ngay == null) !== (thang == null)) loi('Chọn cả ngày và tháng');
      if (ngay != null && !(thang >= 1 && thang <= 12 && ngay >= 1 && ngay <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][thang - 1])) loi('Ngày sinh nhật không hợp lệ');
      const cu = sn[ai] || { an: false };
      sn[ai] = { ngay, thang, an: an == null ? cu.an : !!an };
    },
    async datSinhNhatNhieu(ds) {
      await cho(); if (me().vai_tro !== 'quan_tri') loi('Chỉ quản trị nạp danh sách sinh nhật');
      let so = 0; (ds || []).forEach(x => { if (tv.some(t => t.id === x.id)) { sn[x.id] = { ngay: x.ngay, thang: x.thang, an: (sn[x.id] || {}).an || false }; so++; } });
      return so;
    },
    async diemCongNha(tu, den) {
      await cho();
      const m = new Map();
      diemCong.filter(d => d.nha && d.luc >= new Date(tu).toISOString() && d.luc <= new Date(den).toISOString())
        .forEach(d => { const r = m.get(d.nha) || { nha: d.nha, tong: 0, so_luot: 0 }; r.tong += d.diem; r.so_luot++; m.set(d.nha, r); });
      return [...m.values()];
    },
    // Migration 0034: điểm cộng thẳng cho nhà, biên bản sinh hoạt.
    async choDiemNha(nha, diem, lyDo) {
      await cho(); if (!laQT()) loi('Chỉ quản trị và Ban cố vấn cho điểm cộng');
      if (!DS.includes(nha)) loi('Chọn nhà');
      if (!(diem >= 0.5 && diem <= 20 && diem * 2 === Math.trunc(diem * 2))) loi('Điểm cộng từ 0,5 đến 20, bước 0,5');
      if (!(lyDo || '').trim()) loi('Ghi lý do cho điểm');
      const d = { id: id('d'), thanh_vien_id: null, diem, ly_do: lyDo.trim().slice(0, 300), viec_id: null, nha, cho_boi: me().id, luc: new Date().toISOString() };
      diemCong.push(d); return d.id;
    },
    async dsDiemCongNha(tu, den) {
      await cho();
      return diemCong.filter(d => d.nha && !d.thanh_vien_id && d.luc >= new Date(tu).toISOString() && d.luc <= new Date(den).toISOString())
        .sort((a, b) => b.luc.localeCompare(a.luc))
        .map(d => ({ id: d.id, nha: d.nha, diem: d.diem, ly_do: d.ly_do, luc: d.luc, cho_boi_ten: laQT() ? ten(d.cho_boi) : null, xoa_duoc: laQT() }));
    },
    async bienBan(buoiId) {
      await cho();
      const b = buoi.find(x => x.id === buoiId && !x.dot_id) || loi('Không tìm thấy buổi');
      const viet = coQuyenViet(b), r = bb[b.id] || null, si = { dung: 0, tre: 0, phep: 0, vang: 0, tong: 0 };
      nguoiCuaBuoi(b).forEach(t => { si[tt(b, t).trang_thai]++; si.tong++; });
      const ngB = homNayCua(b.bat_dau);
      return { buoi: { id: b.id, ten: b.ten, bat_dau: b.bat_dau, ket_thuc: b.ket_thuc, dia_diem: b.dia_diem, nhom_truc: b.nhom_truc, chu_tri: b.chu_tri, noi_dung: b.noi_dung, dong: b.dong }, si_so: si,
        diem_cong: diemCong.filter(d => d.nha && homNayCua(d.luc) === ngB).map(d => ({ nha: d.nha, diem: d.diem, ly_do: d.ly_do, cho_ca_nha: !d.thanh_vien_id })),
        bien_ban: r && (r.da_chot || viet) ? Object.assign({}, r, { sua_boi_ten: ten(r.sua_boi), chot_boi_ten: ten(r.chot_boi) }) : null, viet_duoc: viet };
    },
    async luuBienBan(buoiId, p, chot) {
      await cho();
      const b = buoi.find(x => x.id === buoiId && !x.dot_id) || loi('Không tìm thấy buổi');
      if (!coQuyenViet(b)) loi('Chỉ nhà trực và quản trị ghi biên bản');
      if (new Date(b.bat_dau) > new Date()) loi('Buổi chưa bắt đầu nên chưa ghi biên bản');
      const nd = (p.noi_dung || '').trim(), kl = (p.ket_luan || '').trim(), vt = (p.viec_tiep || '').trim();
      if (chot && !nd) loi('Ghi nội dung chính trước khi chốt');
      if (nd.length > 8000 || kl.length > 4000 || vt.length > 4000) loi('Nội dung quá dài');
      const cu = bb[b.id] || {}, luc = new Date().toISOString();
      bb[b.id] = { noi_dung: nd, ket_luan: kl, viec_tiep: vt, da_chot: !!(cu.da_chot || chot), sua_luc: luc, sua_boi: me().id,
        chot_luc: cu.chot_luc || (chot ? luc : null), chot_boi: cu.chot_boi || (chot ? me().id : null) };
    },
    async dsBienBan(tu, den) {
      await cho();
      return buoi.filter(b => !b.dot_id && new Date(b.bat_dau) <= new Date() && b.bat_dau >= new Date(tu).toISOString() && b.bat_dau <= new Date(den).toISOString())
        .sort((a, b) => b.bat_dau.localeCompare(a.bat_dau))
        .map(b => ({ buoi_id: b.id, ten: b.ten, bat_dau: b.bat_dau, nhom_truc: b.nhom_truc, trang_thai: !bb[b.id] ? 'chua' : bb[b.id].da_chot ? 'chot' : 'nhap', viet_duoc: coQuyenViet(b) }));
    }
  };
}
const homNayCua = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(t));
