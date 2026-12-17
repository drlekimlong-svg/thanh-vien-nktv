// Nói chuyện với Supabase bằng fetch, không cần thư viện. Mọi kiểm tra quyền nằm ở cơ sở dữ liệu.
const C = window.NKTV_CONFIG;
const KHOA = 'nktv-phien-v1';

let phien = null;
const dangDoc = new Map();
try { phien = JSON.parse(localStorage.getItem(KHOA)); } catch (_) {}
const luuPhien = (p) => { dangDoc.clear(); phien = p; try { p ? localStorage.setItem(KHOA, JSON.stringify(p)) : localStorage.removeItem(KHOA); } catch (_) {} };

const THONG_DICH = [
  [/Invalid login credentials/i, 'Mã thành viên hoặc mật khẩu không đúng.'],
  [/Failed to fetch|NetworkError|Load failed/i, 'Không có mạng hoặc máy chủ đang tạm dừng. Thử lại sau ít phút.'],
  [/JWT expired/i, 'Phiên đăng nhập đã hết hạn. Đăng nhập lại.'],
  [/thanh_vien_chuc_vu_nha/, 'Nhóm trưởng, nhóm phó cần thuộc một nhà. Chọn nhà cho người này trước.'],
  [/cau_hoi_hinh_check/, 'Hình quá lớn. Chọn hình khác hoặc cắt nhỏ lại.'],
  [/exceeded the maximum allowed size|Payload too large/i, 'Ảnh quá nặng, kho ảnh nhận tối đa 600 KB một ảnh. Chọn ảnh ít chi tiết hơn.'],
  [/row-level security policy/i, 'Bạn không có quyền ghi vào mục này.'],
  [/Bucket not found/i, 'Kho ảnh chưa được tạo trên máy chủ. Báo cho quản trị.'],
  [/invalid mime type|mime type .* is not supported/i, 'Kho ảnh chỉ nhận ảnh WebP, PNG hoặc JPEG.'],
  [/already exists|Duplicate/i, 'Tên tệp bị trùng. Bấm Lưu thêm một lần nữa.']
];
const loiViet = (m) => { for (const [a, b] of THONG_DICH) if (a.test(m)) return b; return m; };

async function goiFetch(url, tt) {
  let r;
  try { r = await fetch(url, tt); } catch (e) { throw new Error(loiViet(e.message)); }
  const chu = await r.text();
  let du = null;
  try { du = chu ? JSON.parse(chu) : null; } catch (_) { du = chu; }
  if (!r.ok) {
    const e = new Error(loiViet((du && (du.message || du.msg || du.error_description || du.loi)) || 'Lỗi máy chủ (' + r.status + ')'));
    e.status = r.status; throw e;
  }
  return du;
}

async function lamMoi() {
  if (!phien) return false;
  try {
    const d = await goiFetch(`${C.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: phien.refresh_token })
    });
    luuPhien({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at });
    return true;
  } catch (e) {
    if (e.status === 400 || e.status === 401) { luuPhien(null); location.reload(); }
    throw e;
  }
}
let dangLamMoi = null;
async function matVe() {
  if (!phien) return null;
  if (phien.expires_at && phien.expires_at - Date.now() / 1000 < 60) {
    dangLamMoi = dangLamMoi || lamMoi().finally(() => { dangLamMoi = null; });
    await dangLamMoi;
  }
  return phien && phien.access_token;
}
async function dauDe(them) {
  const v = await matVe();
  return Object.assign({ apikey: C.supabaseKey, 'Content-Type': 'application/json' }, v ? { Authorization: 'Bearer ' + v } : null, them);
}
// Chỉ gộp lượt đọc trùng đang chạy cùng phiên. Một số RPC còn chấm bài quá hạn,
// nên chỉ gộp GET và các hàm STABLE đã rà soát. Xóa ngay khi nhận phản hồi.
const docOnDinh = new Set(['ds_phieu_dot', 'hv_trang_chu', 'ds_buoi_dot', 'bai_giay_cua_toi', 'ds_dot', 'bao_cao_chuyen_can', 'chuyen_can'].map(t => 'rpc/' + t));
async function rest(duong, tt = {}) {
  const headers = await dauDe(tt.headers);
  const lay = () => goiFetch(`${C.supabaseUrl}/rest/v1/${duong}`, { ...tt, headers });
  if (tt.method && !docOnDinh.has(duong)) {
    dangDoc.clear();
    try { return await lay(); } finally { dangDoc.clear(); }
  }
  if (tt.headers || headers.Authorization !== (phien ? 'Bearer ' + phien.access_token : undefined)) return lay();
  const k = duong + '\n' + (tt.body || '');
  const cu = dangDoc.get(k);
  // Không để người gọi sửa chung một mảng.
  if (cu) { cu.chung = true; return JSON.parse(JSON.stringify(await cu.promise)); }
  const muc = { promise: lay(), chung: false };
  dangDoc.set(k, muc);
  try {
    const ketQua = await muc.promise;
    return muc.chung ? JSON.parse(JSON.stringify(ketQua)) : ketQua;
  } finally { if (dangDoc.get(k) === muc) dangDoc.delete(k); }
}
// Các danh sách có thể dài qua nhiều kỳ. Luôn phân trang theo thứ tự có khóa duy nhất.
async function docHet(duong, khoa = 'id') {
  const ds = new Map();
  let offset = 0;
  for (;;) {
    const trang = await rest(duong + '&limit=500&offset=' + offset);
    for (const x of trang) ds.set(x[khoa], x);
    if (trang.length < 500) return [...ds.values()];
    offset += trang.length;
  }
}
const bangCho = { don: 'xin_nghi', nl: 'nang_luc_ghi_nhan', hd: 'hoat_dong_ghi_nhan' };
// Chỉ tải mã bản ghi để đếm. Không đưa lý do nghỉ hay minh chứng lên trang tổng quan.
const demCho = async k => (await docHet(bangCho[k] + '?select=id&trang_thai=eq.cho&order=id')).length;
const rpc = (ten, than = {}) => rest('rpc/' + ten, { method: 'POST', body: JSON.stringify(than) });
// shortcut: đợt Giáng sinh gọi không truyền đợt, để mã mới chạy được cả khi máy chủ chưa áp 0030 (sau 0030 máy chủ tự lấy
// đợt đang chạy, là Giáng sinh tới 29/01/2027); bỏ hàm này sau khi đã áp 0030 và chốt điểm Giáng sinh 2026.
const dotRpc = (dot) => dot && !dot.startsWith('giang-sinh-') ? dot : undefined;
const them = (bang, o) => rest(bang, { method: 'POST', body: JSON.stringify(o), headers: { Prefer: 'return=representation' } });
const sua = (bang, id, o) => rest(`${bang}?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(o), headers: { Prefer: 'return=representation' } });
const xoa = (bang, id) => rest(`${bang}?id=eq.${id}`, { method: 'DELETE' });

// Ảnh nhận diện của đợt (migration 0023): máy chủ lưu đường dẫn trong kho "anh-dot", trình duyệt dùng địa chỉ đầy đủ.
const KHO_ANH = `${C.supabaseUrl}/storage/v1/object/public/anh-dot/`;
const anhDay = (nd) => nd && Object.fromEntries(Object.entries(nd).map(([k, v]) => [k, k === 'mau' ? v : KHO_ANH + v]));

export const emailTu = (ma) => `${ma.toLowerCase()}@${C.mienTaiKhoan}`;
/** Chuẩn hóa mã đăng nhập. Gõ sẵn tiền tố thì theo tiền tố; không thì theo cửa đã chọn.
    Thành viên CLB: "NKTV-001", "nktv001", "1" đều ra NKTV-001.
    Học viên: "HV00001", "hv1", "1" đều ra HV00001. */
export const chuanMa = (s, loai) => {
  const chu = String(s || '').trim().toUpperCase();
  const so = chu.replace(/\D/g, '');
  if (!so) return '';
  if (chu.startsWith('HV')) return 'HV' + so.padStart(5, '0');
  if (chu.startsWith('NKTV')) return 'NKTV-' + so.padStart(3, '0');
  return loai === 'hoc_vien' ? 'HV' + so.padStart(5, '0') : 'NKTV-' + so.padStart(3, '0');
};

export const api = {
  coPhien: () => !!phien,
  async dangNhap(ma, matKhau, loai) {
    const d = await goiFetch(`${C.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: emailTu(chuanMa(ma, loai)), password: matKhau })
    });
    luuPhien({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at });
  },
  async dangXuat() {
    try { await goiFetch(`${C.supabaseUrl}/auth/v1/logout`, { method: 'POST', headers: await dauDe() }); } catch (_) {}
    luuPhien(null);
    try { localStorage.removeItem('nktv-ma-dong-v1'); } catch (_) {}
  },
  async doiMatKhau(moi) {
    await goiFetch(`${C.supabaseUrl}/auth/v1/user`, { method: 'PUT', headers: await dauDe(), body: JSON.stringify({ password: moi }) });
  },
  kichHoat: (ma, code, matKhau, loai) => goiFetch(`${C.supabaseUrl}/functions/v1/kich-hoat`, {
    method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ ma: chuanMa(ma, loai), ma_kich_hoat: code, mat_khau: matKhau })
  }),
  theCongKhai: (khoa) => goiFetch(`${C.supabaseUrl}/rest/v1/rpc/the_thanh_vien`, {
    method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_khoa: khoa })
  }),

  toi: async () => { const t = await rpc('toi_la_ai'); if (t && t.dot) t.dot.forEach(d => { d.nhan_dien = anhDay(d.nhan_dien); }); return t; },
  caiDat: async (hocVien = false) => {
    const khoa = hocVien ? 'eq.giang_sinh' : 'in.(giang_sinh,danh_muc_da_duyet,thu,tuyen_quan,tq_xem_ket_qua,chi_nhan_ma_dong)';
    const r = await rest('cai_dat?select=khoa,gia_tri&khoa=' + khoa);
    return Object.fromEntries(r.map(x => [x.khoa, x.gia_tri]));
  },
  datCaiDat: (khoa, gia_tri) => rest('cai_dat', { method: 'POST', body: JSON.stringify({ khoa, gia_tri }), headers: { Prefer: 'resolution=merge-duplicates' } }),
  phongSanSinhHoat: () => rpc('phong_san_sinh_hoat'),

  // loai=eq.thanh_vien để các màn quản lý CLB không lẫn học viên các đợt tập huấn (migration 0013).
  khoiThanhVien: () => docHet('thanh_vien?select=ma,nam_y1,khoi_rieng&loai=eq.thanh_vien&or=(nam_y1.not.is.null,khoi_rieng.not.is.null)&order=ma', 'ma'),
  dsThanhVien: ({ chiTiet = false, inThe = false } = {}) => docHet('thanh_vien?select=id,ma,ho_ten,gen,nha,cap,chuc_vu,hoat_dong,vai_tro' +
    (chiTiet ? ',ghi_chu,tham_gia_tu,vao_nha_tu,kurama' : '') + (inThe ? ',khoa_qr' : '') + '&loai=eq.thanh_vien&order=ma,id'),
  tvHoSo: async id => (await rest('thanh_vien?select=id,ma,ho_ten,gen,nha,cap,chuc_vu,hoat_dong&loai=eq.thanh_vien&id=eq.' + encodeURIComponent(id) + '&limit=1'))[0],
  tvDiemDanh: () => docHet('thanh_vien?select=id,ma,ho_ten,gen,nha,cap,hoat_dong,khoa_qr&loai=eq.thanh_vien&order=ma,id'),
  themThanhVien: async (o) => (await them('thanh_vien', o))[0],
  suaThanhVien: (id, o) => sua('thanh_vien', id, o),
  tinhTrangKichHoat: () => rpc('tinh_trang_kich_hoat'),
  capMaKichHoat: (ids) => rpc('cap_ma_kich_hoat', { p_ids: ids }),

  // dot_id=is.null để lịch và điểm danh của CLB không lẫn buổi của các đợt tập huấn (migration 0014).
  motBuoi: async id => (await rest('buoi?select=*&dot_id=is.null&id=eq.' + encodeURIComponent(id) + '&limit=1'))[0],
  // Dùng quan hệ trái để giữ cả buổi chưa có đơn. Chỉ tải trạng thái của chính mình.
  async buoiVaDon(tu, den, tv) {
    const ds = await docHet('buoi?select=id,ten,bat_dau,ket_thuc,dong,dia_diem,nhom_truc,chu_tri,noi_dung,xin_nghi(buoi_id,trang_thai)' +
      '&dot_id=is.null&xin_nghi.thanh_vien_id=eq.' + encodeURIComponent(tv) +
      (tu ? '&bat_dau=gte.' + encodeURIComponent(tu) : '') + (den ? '&bat_dau=lte.' + encodeURIComponent(den) : '') +
      '&order=bat_dau,id');
    return [ds.map(({ xin_nghi, ...b }) => b), ds.flatMap(b => b.xin_nghi || [])];
  },
  dsBuoi: (tu, den) => rest(`buoi?select=*&dot_id=is.null${tu ? `&bat_dau=gte.${encodeURIComponent(tu)}` : ''}${den ? `&bat_dau=lte.${encodeURIComponent(den)}` : ''}&order=bat_dau`),
  themBuoi: async (o) => (await them('buoi', o))[0],
  suaBuoi: (id, o) => sua('buoi', id, o),
  xoaBuoi: (id) => xoa('buoi', id),
  nguoiDiemDanh: (buoi) => rest(`buoi_diem_danh?select=thanh_vien_id&buoi_id=eq.${buoi}`),
  datNguoiDiemDanh: (buoi, ids) => rpc('dat_nguoi_diem_danh', { p_buoi: buoi, p_ids: ids }),
  dsPhanCongLich: () => rest('phan_cong_lich?select=thanh_vien_id,nha,den_ngay&order=nha'),
  datPhanCongLich: (nha, ids, denNgay) => rpc('dat_phan_cong_lich', { p_nha: nha, p_ids: ids, p_den_ngay: denNgay || null }),
  maDongCuaToi: () => rpc('ma_dong_cua_toi'),
  ghiDiemDanh: (p) => rpc('ghi_diem_danh', { p_buoi: p.buoi, p_khoa: p.khoa ?? null, p_tv: p.tv ?? null, p_luc: p.luc ?? null, p_cach: p.cach ?? 'qr' }),
  xoaDiemDanh: (buoi, tv) => rpc('xoa_diem_danh', { p_buoi: buoi, p_tv: tv }),
  bangDiemDanh: (buoi) => rpc('bang_diem_danh', { p_buoi: buoi }),
  soTongBuoi: (buoi) => rpc('so_tong_buoi', { p_buoi: buoi }),
  chuyenCan: (tv, tu, den) => rpc('chuyen_can', { p_tv: tv, p_tu: tu, p_den: den }),
  lichSuCuaToi: (tu, den) => rpc('lich_su_cua_toi', { p_tu: tu, p_den: den }),
  baoCaoChuyenCan: (tu, den) => rpc('bao_cao_chuyen_can', { p_tu: tu, p_den: den }),
  demCho,
  dongGopDashboard: (tu, den) => docHet('hoat_dong_ghi_nhan?select=id,loai,ngay,ten,thanh_vien!hoat_dong_ghi_nhan_thanh_vien_id_fkey!inner(ma,ho_ten,nha,gen,cap)' +
    '&thanh_vien.loai=eq.thanh_vien&trang_thai=eq.dat&loai=in.(trao_lai,chuyen_de,chuong_trinh,viec)' +
    '&ngay=gte.' + tu + '&ngay=lte.' + den + '&order=ngay.desc,id'),
  diemNhom: (tu, den) => rpc('diem_nhom', { p_tu: tu, p_den: den }),

  donCuaToi: (tv, buoiId = null, gon = false) => docHet('xin_nghi?select=' +
    (gon ? 'id,buoi_id,trang_thai' : 'id,thanh_vien_id,buoi_id,trang_thai,ly_do,gui_luc,phan_hoi,buoi(ten,bat_dau)') +
    '&thanh_vien_id=eq.' + encodeURIComponent(tv) + (buoiId ? '&buoi_id=eq.' + encodeURIComponent(buoiId) : '') + '&order=gui_luc.desc,id'),
  guiXinNghi: (buoi, lyDo) => rpc('gui_xin_nghi', { p_buoi: buoi, p_ly_do: lyDo }),
  huyXinNghi: (id) => rpc('huy_xin_nghi', { p_id: id }),
  async dsDon() {
    const q = 'xin_nghi?select=*,buoi(ten,bat_dau),thanh_vien!xin_nghi_thanh_vien_id_fkey(ma,ho_ten,gen,nha,cap)&order=gui_luc.desc,id';
    const ds = await rest(q + '&limit=200');
    // Nếu đã đầy trang, lấy riêng toàn bộ đơn chờ để không bỏ sót đơn cũ.
    if (ds.length < 200) return ds;
    const cho = await docHet(q + '&trang_thai=eq.cho');
    const ids = new Set(cho.map(d => d.id));
    return cho.concat(ds.filter(d => d.trang_thai !== 'cho' && !ids.has(d.id)));
  },
  xuLyDon: (id, duyet, phanHoi) => rpc('xu_ly_xin_nghi', { p_id: id, p_duyet: duyet, p_phan_hoi: phanHoi || null }),
  ghiVangPhep: (buoi, tv, lyDo) => rpc('ghi_vang_phep', { p_buoi: buoi, p_tv: tv, p_ly_do: lyDo }),

  dsThongBao: () => rest('thong_bao?select=*&dot_id=is.null&order=ghim.desc,dang_luc.desc&limit=60'),
  async thongBaoVaDoc(tv, dotId = null) {
    const ds = await rest('thong_bao?select=id,tieu_de,noi_dung,ghim,dang_luc,thong_bao_da_doc(thong_bao_id)' +
      '&dot_id=' + (dotId ? 'eq.' + encodeURIComponent(dotId) : 'is.null') +
      '&thong_bao_da_doc.thanh_vien_id=eq.' + encodeURIComponent(tv) + '&order=ghim.desc,dang_luc.desc&limit=60');
    return [ds.map(({ thong_bao_da_doc, ...tb }) => tb), ds.filter(x => x.thong_bao_da_doc?.length).map(x => x.id)];
  },
  daDoc: async (tv) => (await rest(`thong_bao_da_doc?select=thong_bao_id&thanh_vien_id=eq.${tv}`)).map(x => x.thong_bao_id),
  danhDauDoc: (id, tv) => rest('thong_bao_da_doc', { method: 'POST', body: JSON.stringify({ thong_bao_id: id, thanh_vien_id: tv }), headers: { Prefer: 'resolution=ignore-duplicates' } }),
  themThongBao: (o) => them('thong_bao', o),
  suaThongBao: (id, o) => sua('thong_bao', id, o),
  xoaThongBao: (id) => xoa('thong_bao', id),

  dsNangLuc: () => rest('nang_luc?select=*&order=thu_tu'),
  themNangLuc: (o) => them('nang_luc', o),
  suaNangLuc: (id, o) => sua('nang_luc', id, o),
  xoaNangLuc: (id) => xoa('nang_luc', id),
  ghiNhanCua: (tv) => rest(`nang_luc_ghi_nhan?select=*&thanh_vien_id=eq.${tv}`),
  guiNangLuc: (o) => rpc('gui_nang_luc', o),
  xuLyNangLuc: (id, duyet, ngay, phanHoi) => rpc('xu_ly_nang_luc', { p_id: id, p_duyet: duyet, p_ngay: ngay || null, p_phan_hoi: phanHoi || null }),
  nangLucCho: () => rest('nang_luc_ghi_nhan?select=*,nang_luc(ten),thanh_vien!nang_luc_ghi_nhan_thanh_vien_id_fkey(ma,ho_ten,gen,nha)&trang_thai=eq.cho&order=gui_luc'),
  hoatDongCua: (tv) => rest(`hoat_dong_ghi_nhan?select=*&thanh_vien_id=eq.${tv}&order=ngay.desc`),
  guiHoatDong: (o) => rpc('gui_hoat_dong', o),
  xuLyHoatDong: (id, duyet, phanHoi) => rpc('xu_ly_hoat_dong', { p_id: id, p_duyet: duyet, p_phan_hoi: phanHoi || null }),
  hoatDongCho: () => rest('hoat_dong_ghi_nhan?select=*,thanh_vien!hoat_dong_ghi_nhan_thanh_vien_id_fkey(ma,ho_ten,gen,nha)&trang_thai=eq.cho&order=gui_luc'),
  diemTestCua: (tv) => rest(`lam_bai?select=diem,nop_luc,bai_id,bai_test(tieu_de)&thanh_vien_id=eq.${tv}&nop_luc=not.is.null&order=nop_luc.desc`),

  dsLich: () => rest('lich?select=*&order=ngay.desc.nullsfirst,sua_luc.desc&limit=500'),
  docLich: async (id) => (await rest(`lich?select=*&id=eq.${id}`))[0],
  lichCuaBuoi: async (buoi) => (await rest(`lich?select=*&buoi_id=eq.${buoi}`))[0],
  luuLich: (id, duLieu, gui) => rpc('luu_lich', { p_id: id, p_du_lieu: duLieu, p_gui: gui }),
  xoaLich: (id) => rpc('xoa_lich', { p_id: id }),

  baiCuaToi: () => rpc('bai_cua_toi'),
  batDauBai: (bai) => rpc('bat_dau_bai', { p_bai: bai }),
  luuTamBai: (lam, tl) => rpc('luu_tam_bai', { p_lam: lam, p_tra_loi: tl }),
  guiBai: (lam, tl) => rpc('gui_bai', { p_lam: lam, p_tra_loi: tl }),
  xemLaiBai: (bai) => rpc('xem_lai_bai', { p_bai: bai }),
  dsBaiQuanTri: () => rest('bai_test?select=*,cau_hoi(id),buoi(bat_dau)&order=tao_luc.desc'),
  docBaiQuanTri: async (id) => {
    const [b, c] = await Promise.all([rest(`bai_test?select=*&id=eq.${id}`), rest(`cau_hoi?select=*,dap_an(dung)&bai_id=eq.${id}&order=thu_tu`)]);
    return Object.assign(b[0], { cau: c.map(x => ({ id: x.id, phan: x.phan, noi_dung: x.noi_dung, lua_chon: x.lua_chon, hinh: x.hinh, dung: x.dap_an ? x.dap_an.dung : null })) });
  },
  luuBaiTest: (p) => rpc('luu_bai_test', { p }),
  xoaBaiTest: (id) => xoa('bai_test', id),
  thongKeBai: (bai) => rpc('thong_ke_bai', { p_bai: bai }),

  /* Phiếu trả lời cho bài làm trên giấy (migration 0019). Đáp án và mật khẩu không bao giờ về trình duyệt
     của người làm bài; câu trả lời gửi lên là mảng chỉ số (0 = A, null = bỏ trống). */
  baiGiayCuaToi: () => rpc('bai_giay_cua_toi'),
  xemBaiGiay: (id) => rpc('xem_bai_giay', { p_bai: id }),
  moBaiGiay: (id, mk) => rpc('mo_bai_giay', { p_bai: id, p_mat_khau: mk }),
  guiBaiGiay: (id, tl) => rpc('gui_bai_giay', { p_bai: id, p_tra_loi: tl }),
  dsBaiGiay: () => rpc('ds_bai_giay'),
  tienDoBaiGiay: (id) => rpc('tien_do_bai_giay', { p_bai: id }),
  nhapHoBaiGiay: (id, tv, tl) => rpc('nhap_ho_bai_giay', { p_bai: id, p_tv: tv, p_tra_loi: tl }),
  xoaBaiGiayLam: (id, tv) => rpc('xoa_bai_giay_lam', { p_bai: id, p_tv: tv }),
  ketQuaBaiGiay: (id) => rpc('ket_qua_bai_giay', { p_bai: id }),
  luuBaiGiay: (p) => rpc('luu_bai_giay', { p }),
  datMatKhauBaiGiay: (id, mk) => rpc('dat_mat_khau_bai_giay', { p_bai: id, p_mat_khau: mk }),

  /* Khảo sát thành viên (migration 0021). Câu trả lời gửi lên là object khóa theo số thứ tự câu;
     máy chủ bỏ câu không hiện theo điều kiện và kiểm lại từng lựa chọn. */
  khaoSatCuaToi: () => rpc('khao_sat_cua_toi'),
  xemKhaoSat: (id) => rpc('xem_khao_sat', { p_id: id }),
  guiKhaoSat: (id, tl) => rpc('gui_khao_sat', { p_id: id, p_tra_loi: tl }),
  dsKhaoSat: () => rpc('ds_khao_sat'),
  tongHopKhaoSat: (id) => rpc('tong_hop_khao_sat', { p_id: id }),
  datKhaoSat: (id, mo, han) => rpc('dat_khao_sat', { p_id: id, p_mo: mo, p_han: han || null }),

  // Phân công việc, lịch bận, lịch khối (migration 0026). Danh sách người điều phối: datCaiDat('dieu_phoi', [id…]).
  phanCongCuaToi: () => rpc('phan_cong_cua_toi'),
  tongQuan: (tu, den) => rpc('tong_quan', { p_tu: tu, p_den: den }),
  xemViec: (id) => rpc('xem_viec', { p_id: id }),
  datKhoi: (tv, khoi) => rpc('dat_khoi', { p_tv: tv || null, p_khoi: khoi || null }),
  luuChuongTrinh: (id, p) => rpc('luu_chuong_trinh', { p_id: id || null, p }),
  luuLichBan: (id, p) => rpc('luu_lich_ban', { p_id: id || null, p }),
  xoaLichBan: (id) => rpc('xoa_lich_ban', { p_id: id }),
  boQuaLichKhoi: (id, bat) => rpc('bo_qua_lich_khoi', { p_id: id, p_bat: !!bat }),
  luuViec: (id, p) => rpc('luu_viec', { p_id: id || null, p }),
  thaoTacViec: (id, viec, noiDung, tienDo) => rpc('thao_tac_viec', { p_id: id, p_viec: viec, p_noi_dung: noiDung ?? null, p_tien_do: tienDo ?? null }),
  // Migration 0027: người điều phối do quản trị chọn; điểm cộng cá nhân (quản trị, Ban cố vấn), cộng vào điểm nhà.
  dsDieuPhoi: () => rpc('ds_dieu_phoi'),
  datDieuPhoi: (ids) => rpc('dat_dieu_phoi', { p_ids: ids }),
  choDiemCong: (tv, diem, lyDo, viec) => rpc('cho_diem_cong', { p_tv: tv, p_diem: diem, p_ly_do: lyDo, p_viec: viec || null }),
  xoaDiemCong: (id) => rpc('xoa_diem_cong', { p_id: id }),
  diemCongCua: (tv) => rpc('diem_cong_cua', { p_tv: tv }),
  diemCongNha: (tu, den) => rpc('diem_cong_nha', { p_tu: tu, p_den: den }),
  // Migration 0034: điểm cộng thẳng cho nhà; biên bản sinh hoạt do nhà trực ghi.
  choDiemNha: (nha, diem, lyDo) => rpc('cho_diem_nha', { p_nha: nha, p_diem: diem, p_ly_do: lyDo }),
  dsDiemCongNha: (tu, den) => rpc('ds_diem_cong_nha', { p_tu: tu, p_den: den }),
  bienBan: (buoi) => rpc('bien_ban', { p_buoi: buoi }),
  luuBienBan: (buoi, p, chot) => rpc('luu_bien_ban', { p_buoi: buoi, p, p_chot: !!chot }),
  dsBienBan: (tu, den) => rpc('ds_bien_ban', { p_tu: tu, p_den: den }),
  // Lịch ô tính sao (migration 0029; nhiều đợt từ 0030). dot undefined thì JSON bỏ khóa và máy chủ lấy đợt đang chạy.
  lich24CuaToi: (dot) => rpc('lich_24_cua_toi', { p_dot: dotRpc(dot) }),
  moO24: (o, dot) => rpc('mo_o_24', { p_o: o, p_dot: dotRpc(dot) }),
  traLoiO24: (o, chon, dot) => rpc('tra_loi_o_24', { p_o: o, p_chon: chon, p_dot: dotRpc(dot) }),
  bangSao24: (dot) => rpc('bang_sao_24', { p_dot: dotRpc(dot) }),
  chotDiem24: (dot) => rpc('chot_diem_24', { p_dot: dotRpc(dot) }),
  // Migration 0028: lịch cố định của CLB (ngày CLB, kỷ niệm, ngày lễ) và sinh nhật (chỉ ngày, tháng).
  dsNgayClb: () => rpc('ds_ngay_clb'),
  luuNgayClb: (id, p) => rpc('luu_ngay_clb', { p_id: id || null, p }),
  xoaNgayClb: (id) => rpc('xoa_ngay_clb', { p_id: id }),
  nghiNgayClb: (id, ngay, lyDo, nghi) => rpc('nghi_ngay_clb', { p_id: id, p_ngay: ngay, p_ly_do: lyDo || null, p_nghi: !!nghi }),
  datSinhNhat: (tv, ngay, thang, an) => rpc('dat_sinh_nhat', { p_tv: tv || null, p_ngay: ngay ?? null, p_thang: thang ?? null, p_an: an ?? null }),
  datSinhNhatNhieu: (ds) => rpc('dat_sinh_nhat_nhieu', { p_ds: ds }),

  /* Đợt tập huấn và học viên (migration 0013). Danh sách học viên, hồ sơ và mã kích hoạt
     chỉ đi qua hàm: hai bảng dot_hoc_vien, hv_ho_so không mở cho trình duyệt. */
  dsDot: async () => (await rpc('ds_dot')).map(d => Object.assign(d, { nhan_dien: anhDay(d.nhan_dien) })),
  /* Ảnh nhận diện (migration 0023). nd: ô nào là data URL (ảnh vừa chọn, đã nén) thì tải lên kho, ô nào đã là địa chỉ
     trong kho thì giữ; sau khi lưu xóa các tệp của đợt không còn được dùng. */
  luuNhanDienDot: async (dot, nd) => {
    const moi = {};
    for (const [k, v] of Object.entries(nd || {})) {
      if (k === 'mau' || !v.startsWith('data:')) { moi[k] = v.startsWith(KHO_ANH) ? v.slice(KHO_ANH.length) : v; continue; }
      const blob = await (await fetch(v)).blob();
      const ten = `${dot}/${k}-${Date.now().toString(36)}.${{ 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'}`;
      await goiFetch(`${C.supabaseUrl}/storage/v1/object/anh-dot/${ten}`, {
        method: 'POST', body: blob, headers: await dauDe({ 'Content-Type': blob.type, 'cache-control': 'max-age=31536000' })
      });
      moi[k] = ten;
    }
    await rpc('luu_nhan_dien_dot', { p_dot: dot, p: moi });
    try { // dọn tệp cũ: lỗi ở đây không làm hỏng việc đã lưu
      const giu = new Set(Object.entries(moi).filter(([k]) => k !== 'mau').map(([, v]) => v));
      const cu = Date.now() - 15 * 60e3; // tệp mới tải lên có thể là của người khác chưa kịp lưu
      const co = await goiFetch(`${C.supabaseUrl}/storage/v1/object/list/anh-dot`, { method: 'POST', headers: await dauDe(), body: JSON.stringify({ prefix: dot, limit: 100 }) });
      const bo = co.filter(f => f.created_at && Date.parse(f.created_at) < cu).map(f => `${dot}/${f.name}`).filter(t => !giu.has(t));
      if (bo.length) await goiFetch(`${C.supabaseUrl}/storage/v1/object/anh-dot`, { method: 'DELETE', headers: await dauDe(), body: JSON.stringify({ prefixes: bo }) });
    } catch (_) {}
  },
  luuDot: (id, p) => rpc('luu_dot', { p_id: id, p }),
  btcCuaDot: (dot) => rest(`dot_ban_to_chuc?select=thanh_vien_id,vai&dot_id=eq.${dot}`),
  datBtcDot: (dot, p) => rpc('dat_btc_dot', { p_dot: dot, p }),
  // Trưởng ban của đợt không đọc được bảng thanh_vien (RLS), nên lấy tên qua hàm riêng
  // chỉ trả đúng các ô màn Phân vai cần (migration 0031).
  dsThanhVienPhanVai: (dot) => rpc('ds_thanh_vien_phan_vai', { p_dot: dot }),
  dsHocVienDot: (dot) => rpc('ds_hoc_vien_dot', { p_dot: dot }),
  napDanhSachHV: (dot, ds, ghi) => rpc('nap_danh_sach_hv', { p_dot: dot, p_ds: ds, p_ghi: !!ghi }),
  capMaKichHoatHV: (dot, ids) => rpc('cap_ma_kich_hoat_hv', { p_dot: dot, p_ids: ids }),

  /* Trong đợt (migration 0014): buổi của đợt, đăng ký chỗ, giờ ra, tài liệu, checklist,
     câu hỏi trong giờ, thông báo theo đợt. Bảng dang_ky_buoi, dot_tai_lieu, dot_checklist,
     cau_hoi_buoi không mở cho trình duyệt nên tất cả đi qua hàm. */
  // Con dấu riêng của buổi lưu dạng đường dẫn, đổi sang địa chỉ đầy đủ khi đọc (migration 0036).
  dsBuoiDot: async (dot) => (await rpc('ds_buoi_dot', { p_dot: dot }))
    .map(b => (b.moc ? Object.assign(b, { moc: KHO_ANH + b.moc }) : b)),
  luuBuoiDot: (id, p) => rpc('luu_buoi_dot', { p_id: id, p: 'moc' in p
    ? Object.assign({}, p, { moc: p.moc && p.moc.startsWith(KHO_ANH) ? p.moc.slice(KHO_ANH.length) : p.moc || '' })
    : p }),
  /** Tải con dấu riêng của một buổi lên kho ảnh, trả đường dẫn để lưu vào buoi.moc (migration 0036).
      Để ở thư mục con <dot>/buoi/ vì luuNhanDienDot dọn mọi tệp nằm thẳng trong <dot>/. */
  taiMocBuoi: async (dot, buoi, data) => {
    const blob = await (await fetch(data)).blob();
    const ten = `${dot}/buoi/${buoi || 'moi'}-${Date.now().toString(36)}.${{ 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'}`;
    await goiFetch(`${C.supabaseUrl}/storage/v1/object/anh-dot/${ten}`, {
      method: 'POST', body: blob, headers: await dauDe({ 'Content-Type': blob.type, 'cache-control': 'max-age=31536000' })
    });
    return ten;
  },
  xoaBuoiDot: (id) => rpc('xoa_buoi_dot', { p_id: id }),
  chonBuoi: (buoi) => rpc('chon_buoi', { p_buoi: buoi }),
  boChonBuoi: (buoi) => rpc('bo_chon_buoi', { p_buoi: buoi }),
  dsDangKyBuoi: (buoi) => rpc('ds_dang_ky_buoi', { p_buoi: buoi }),
  datDangKyBuoi: (buoi, ids) => rpc('dat_dang_ky_buoi', { p_buoi: buoi, p_ids: ids }),
  datGioRa: (buoi, tv, luc) => rpc('dat_gio_ra', { p_buoi: buoi, p_tv: tv, p_luc: luc ?? null }),
  dsTaiLieuDot: (dot) => rpc('ds_tai_lieu_dot', { p_dot: dot }),
  luuTaiLieuDot: (id, p) => rpc('luu_tai_lieu_dot', { p_id: id, p }),
  xoaTaiLieuDot: (id) => rpc('xoa_tai_lieu_dot', { p_id: id }),
  dsChecklistDot: (dot) => rpc('ds_checklist_dot', { p_dot: dot }),
  luuChecklistDot: (id, p) => rpc('luu_checklist_dot', { p_id: id, p }),
  xoaChecklistDot: (id) => rpc('xoa_checklist_dot', { p_id: id }),
  guiCauHoiBuoi: (buoi, nd, anTen) => rpc('gui_cau_hoi_buoi', { p_buoi: buoi, p_noi_dung: nd, p_an_ten: !!anTen }),
  dsCauHoiBuoi: (buoi) => rpc('ds_cau_hoi_buoi', { p_buoi: buoi }),
  quanTamCauHoi: (id, bat) => rpc('quan_tam_cau_hoi', { p_id: id, p_bat: !!bat }),
  traLoiCauHoiBuoi: (id, tl) => rpc('tra_loi_cau_hoi_buoi', { p_id: id, p_tra_loi: tl }),
  anCauHoiBuoi: (id, an) => rpc('an_cau_hoi_buoi', { p_id: id, p_an: !!an }),
  thongBaoDot: (dot) => rest(`thong_bao?select=*&dot_id=eq.${dot}&order=ghim.desc,dang_luc.desc&limit=60`),
  luuThongBaoDot: (id, p) => rpc('luu_thong_bao_dot', { p_id: id, p }),
  xoaThongBaoDot: (id) => rpc('xoa_thong_bao_dot', { p_id: id }),
  hvTrangChu: () => rpc('hv_trang_chu'),

  /* Sau buổi (migration 0015): phản hồi và thắc mắc, bài thi và điểm, phiếu đánh giá,
     tiêu chí hoàn thành, xét kết quả và giấy chứng nhận. */
  guiYeuCauDot: (dot, loai, nd) => rpc('gui_yeu_cau_dot', { p_dot: dot, p_loai: loai, p_noi_dung: nd }),
  dsYeuCauDot: (dot) => rpc('ds_yeu_cau_dot', { p_dot: dot }),
  xuLyYeuCauDot: (id, tt, tl) => rpc('xu_ly_yeu_cau_dot', { p_id: id, p_trang_thai: tt, p_tra_loi: tl ?? null }),
  luuBaiThiDot: (id, p) => rpc('luu_bai_thi_dot', { p_id: id, p }),
  xoaBaiThiDot: (id) => rpc('xoa_bai_thi_dot', { p_id: id }),
  dsBaiThiDot: (dot) => rpc('ds_bai_thi_dot', { p_dot: dot }),
  nhapDiemDot: (bai, ds, ghi) => rpc('nhap_diem_dot', { p_bai: bai, p_ds: ds, p_ghi: !!ghi }),
  xoaDiemDot: (bai, tv) => rpc('xoa_diem_dot', { p_bai: bai, p_tv: tv }),
  luuPhieuDot: (id, p) => rpc('luu_phieu_dot', { p_id: id, p }),
  xoaPhieuDot: (id) => rpc('xoa_phieu_dot', { p_id: id }),
  dsPhieuDot: (dot) => rpc('ds_phieu_dot', { p_dot: dot }),
  guiPhieuDot: (phieu, tl) => rpc('gui_phieu_dot', { p_phieu: phieu, p_tra_loi: tl }),
  tongHopPhieuDot: (phieu) => rpc('tong_hop_phieu_dot', { p_phieu: phieu }),
  datCaiDatDot: (dot, p) => rpc('dat_cai_dat_dot', { p_dot: dot, p }),
  // Tập huấn viên, pretest, phiếu theo phần (migration 0038, đặc tả gói A).
  dsChuongTrinhThv: () => rpc('ds_chuong_trinh_thv'),
  dkTapHuanVien: (dot, bat) => rpc('dk_tap_huan_vien', { p_dot: dot, p_bat: !!bat }),
  quetTapHuanVien: (buoi, chuoiQR) => rpc('quet_tap_huan_vien', { p_buoi: buoi, p_khoa: chuoiQR }),
  tuDiemDanh: (buoi, chuoiQR) => rpc('tu_diem_danh', { p_buoi: buoi, p_ma: chuoiQR }),
  ghepTayThv: (buoi, hv, thv) => rpc('ghep_tay_thv', { p_buoi: buoi, p_hv: hv, p_thv: thv || null }),
  hvCuaToiThv: (dot) => rpc('hv_cua_toi_thv', { p_dot: dot }),
  luuNhanXetHv: (buoi, hv, chu) => rpc('luu_nhan_xet_hv', { p_buoi: buoi, p_hv: hv, p_nhan_xet: chu }),
  luuPhanTuThv: (buoi, p) => rpc('luu_phan_tu_thv', { p_buoi: buoi, p }),
  dsPhanTuDot: (dot) => rpc('ds_phan_tu_dot', { p_dot: dot }),
  moPretest: (buoi, hv) => rpc('mo_pretest', { p_buoi: buoi, p_hv: hv }),
  luuPretest: (buoi, hv, p) => rpc('luu_pretest', { p_buoi: buoi, p_hv: hv, p }),
  xoaPretest: (id) => rpc('xoa_pretest', { p_id: id }),
  dsGhepBuoi: (buoi) => rpc('ds_ghep_buoi', { p_buoi: buoi }),
  dsTapHuanVienDot: (dot) => rpc('ds_tap_huan_vien_dot', { p_dot: dot }),
  dsPretestDot: (dot) => rpc('ds_pretest_dot', { p_dot: dot }),
  guiPhieuKemLoi: (phieu, traLoi, loiGui, kyTen) => rpc('gui_phieu_kem_loi', { p_phieu: phieu, p_tra_loi: traLoi, p_loi_gui: loiGui || null, p_ky_ten: !!kyTen }),
  luuTieuChiDot: (dot, p) => rpc('luu_tieu_chi_dot', { p_dot: dot, p }),
  dsTieuChiDot: (dot) => rpc('ds_tieu_chi_dot', { p_dot: dot }),
  xetKetQuaDot: (dot) => rpc('xet_ket_qua_dot', { p_dot: dot }),
  capChungNhanDot: (dot, ids) => rpc('cap_chung_nhan_dot', { p_dot: dot, p_ids: ids }),
  thuHoiChungNhan: (dot, tv, th) => rpc('thu_hoi_chung_nhan', { p_dot: dot, p_tv: tv, p_thu_hoi: !!th }),
  ketQuaCuaToi: () => rpc('ket_qua_cua_toi'),
  // Tra cứu chứng nhận chạy được khi chưa đăng nhập, y như thẻ thành viên.
  traChungNhan: (ma) => goiFetch(`${C.supabaseUrl}/rest/v1/rpc/tra_chung_nhan`, {
    method: 'POST', headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_ma: ma })
  }),

  /* Gửi thư (migration 0016). Mã kích hoạt bản rõ chỉ đi từ trình duyệt sang Edge Function
     rồi vào thư, không lưu lại ở đâu. Địa chỉ nhận do máy chủ tra, trình duyệt chỉ gửi id. */
  guiThu: async (than) => goiFetch(`${C.supabaseUrl}/functions/v1/gui-thu`, {
    method: 'POST', headers: await dauDe(), body: JSON.stringify(than)
  }),
  dsThuDaGui: (dot) => rpc('ds_thu_da_gui', { p_dot: dot }),
  dsThuGanDay: () => rpc('ds_thu_gan_day'),

  // Nhóm Zalo của đợt (migration 0017): ảnh QR nặng nên để riêng, không đi kèm ds_dot.
  zaloCuaDot: (dot) => rpc('zalo_cua_dot', { p_dot: dot }),

  // Tuyển quân: phiếu của người khác chỉ trả về khi tài khoản được xem kết quả (quy tắc ở bảng tq_danh_gia).
  dsThiSinh: () => rest('tq_thi_sinh?select=id,ma_ts,stt,ho_ten,lop,nam&dot=eq.TQ2026&order=stt'),
  dsDanhGiaTQ: () => rest('tq_danh_gia?select=*&order=gui_luc'),
  luuDanhGiaTQ: (ts, p) => rpc('luu_danh_gia_tq', { p_ts: ts, p }),
  ghiChuTQ: (tv) => rest(`tq_ghi_chu?select=thi_sinh_id,noi_dung,sua_luc&thanh_vien_id=eq.${tv}`),
  luuGhiChuTQ: (ts, tv, noiDung) => rest('tq_ghi_chu', { method: 'POST', body: JSON.stringify({ thi_sinh_id: ts, thanh_vien_id: tv, noi_dung: noiDung, sua_luc: new Date().toISOString() }), headers: { Prefer: 'resolution=merge-duplicates' } }),

  // Dữ liệu cá nhân (migration 0020): lời đồng ý theo phiên bản thông báo, yêu cầu về dữ liệu.
  dongYCuaToi: () => rpc('dong_y_cua_toi'),
  ghiDongY: (phien, dongY, dangAnh, nguon) => rpc('ghi_dong_y', { p_phien_ban: phien, p_dong_y: !!dongY, p_dang_anh: !!dangAnh, p_nguon: nguon }),
  guiYeuCauDuLieu: (loai, noiDung) => rpc('gui_yeu_cau_du_lieu', { p_loai: loai, p_noi_dung: noiDung || null }),
  yeuCauCuaToi: () => rpc('yeu_cau_cua_toi'),
  dsDongYDuLieu: () => rpc('ds_dong_y_du_lieu'),
  dsYeuCauDuLieu: () => rpc('ds_yeu_cau_du_lieu'),
  xuLyYeuCauDuLieu: (id, tt, phanHoi) => rpc('xu_ly_yeu_cau_du_lieu', { p_id: id, p_trang_thai: tt, p_phan_hoi: phanHoi || null }),

  // Buổi của chương trình (đợt) cho thành viên CLB: Hôm nay, Lịch, Hồ sơ, báo cáo (migration 0039).
  buoiChuongTrinh: (tu, den) => rpc('buoi_chuong_trinh', { p_tu: tu, p_den: den }),
  thamGiaChuongTrinh: (tv) => rpc('tham_gia_chuong_trinh', { p_tv: tv }),
  baoCaoThamGiaCt: (tu, den) => rpc('bao_cao_tham_gia_ct', { p_tu: tu, p_den: den })
};
