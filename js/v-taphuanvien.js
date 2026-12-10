// Công cụ › Tập huấn viên (đặc tả gói A mục 3.1): chương trình, học viên mình hướng dẫn, pretest, nhận xét, tự phản tư.
// Đường dẫn: #tap-huan-vien, #tap-huan-vien/<dot>, #tap-huan-vien/<dot>/pretest/<buoi>/<hv>. Màu chỉ qua biến của nhan-dien.css nên chế độ tối tự đúng.
import { S } from './state.js';
import { h, dat, dong, nhom, oNhap, oChon, oBat, moSheet, thu, toast, rong, tenDep, ngay, ngayGio, gio, bieuTuong } from './ui.js';
import { thanhNho } from './v-quanly.js';
import { moMaCuaToi } from './v-homnay.js';

const KHOANG_NGAY = (d) => [d.bat_dau ? ngay(d.bat_dau) : null, d.ket_thuc ? ngay(d.ket_thuc) : null].filter(Boolean).join(' – ');
const HUONG_DAN_MAC_DINH = 'Đưa học viên một phim, nhờ đọc to theo cách của mình, bạn không nhắc. Chấm từng mục. Kết quả không cho học viên xem.';

export async function manTapHuanVien(vung, con = []) {
  const [dot, kieu, buoi, hv] = con;
  if (!dot) return manDanhSach(vung);
  if (kieu === 'pretest' && buoi && hv) return manPretest(vung, dot, buoi, hv);
  return manMotChuongTrinh(vung, dot);
}

/* ---------- Danh sách chương trình ---------- */
async function manDanhSach(vung) {
  const ds = await S.db.dsChuongTrinhThv();
  dat(vung, thanhNho('Tập huấn viên'),
    h('p', { class: 'th-gioi-thieu' }, 'Thành viên CLB nào đang sinh hoạt cũng làm tập huấn viên được. Học viên quét mã của bạn thì họ vào danh sách học viên của bạn trong buổi thực hành.'),
    ds.length
      ? nhom('Chương trình', ...ds.map(d => dong({
        tieu: d.ten,
        phu: [KHOANG_NGAY(d), d.so_hv_cua_toi > 0 ? `Bạn đã hướng dẫn ${d.so_hv_cua_toi} học viên` : 'Chưa có học viên'].filter(Boolean).join(' · '),
        sau: d.trang_thai === 'mo' ? null : h('span', { class: 'the-nhan' }, 'Đã kết thúc'), href: '#tap-huan-vien/' + d.id })))
      : rong('Chưa có chương trình tập huấn nào đang mở. Khi Ban tổ chức mở chương trình mới, nó sẽ hiện ở đây.'));
}

/* ---------- Một chương trình ---------- */
async function manMotChuongTrinh(vung, dotId) {
  const [dsCT, r] = await Promise.all([S.db.dsChuongTrinhThv(), S.db.hvCuaToiThv(dotId)]);
  const ct = dsCT.find(d => d.id === dotId);
  if (!ct) return dat(vung, thanhNho('Tập huấn viên', '#tap-huan-vien', 'Chương trình'), rong('Không tìm thấy chương trình này.'));
  const lai = () => manMotChuongTrinh(vung, dotId);

  const congTac = oBat('Tôi tham gia làm tập huấn viên', { checked: ct.toi_tham_gia, onchange: async (e) => {
    const o = e.target, bat = o.checked;
    o.disabled = true;
    const kq = await thu(() => S.db.dkTapHuanVien(dotId, bat), bat ? 'Đã ghi tên bạn' : 'Đã rút tên');
    o.disabled = false;
    if (!kq) o.checked = !bat;
  } });
  congTac.querySelector('input').setAttribute('aria-label', 'Tôi tham gia làm tập huấn viên');

  dat(vung, thanhNho(ct.ma || 'Chương trình', '#tap-huan-vien', 'Chương trình'),
    h('h1', { class: 'th-tieu' }, ct.ten),
    h('p', { class: 'th-gioi-thieu' }, KHOANG_NGAY(ct)),
    h('div', { class: 'nhom' }, congTac),
    h('p', { class: 'chu-nhom' }, 'Không bắt buộc. Học viên quét mã của bạn thì bạn tự vào danh sách; ghi tên ở đây chỉ để Ban tổ chức biết trước.'),
    h('button', { class: 'nut lon day th-nut-ma', type: 'button', onclick: moMaCuaToi }, bieuTuong('qr'), 'Mở mã để học viên quét'),
    r.buoi.length ? r.buoi.map(b => khoiBuoi(dotId, b, r.pretest_cai_dat, lai))
      : h('div', { class: 'rong-chu' }, 'Chưa có học viên nào ghép với bạn. Mở mã ở trên cho học viên quét sau khi họ điểm danh buổi thực hành.'),
    h('p', { class: 'chu-nho th-ghi-chu' }, 'Bạn thấy họ tên, mã học viên và giờ có mặt. Bạn không thấy email, MSSV.'));
}

function khoiBuoi(dotId, b, coPretest, lai) {
  return h('section', { class: 'th-buoi' },
    h('div', { class: 'nhan-nhom' }, h('span', null, b.ten), h('span', { class: 'th-gio' }, ngayGio(b.bat_dau))),
    h('div', { class: 'nhom' }, b.hoc_vien.map(x => hangHocVien(dotId, b, x, coPretest, lai))),
    h('button', { class: 'nut phu day', type: 'button', onclick: () => sheetPhanTu(b, lai) }, b.phan_tu ? 'Sửa phản tư sau buổi' : 'Tự phản tư sau buổi'));
}

function hangHocVien(dotId, b, x, coPretest, lai) {
  const pt = x.pretest;
  const dongPhu = [x.ma, x.vao ? 'vào ' + gio(x.vao) : null].filter(Boolean).join(' · ');
  const lt = x.ly_thuyet ? x.ly_thuyet.map(l => `${l.ten}${l.phut !== null && l.phut !== undefined ? ' · ' + l.phut + ' phút' : ' · có mặt'}`).join('; ') : null;
  const trangThai = pt
    ? h('span', { class: 'the-nhan dung' }, `Pretest ${pt.dung}/${pt.tong}`)
    : h('span', { class: 'the-nhan cho th-chua' }, 'Chưa pretest');
  return h('div', { class: 'th-hv' },
    dong({ tieu: tenDep(x.ho_ten), phu: h('span', null, dongPhu, lt ? h('span', { class: 'th-dong' }, 'Lý thuyết: ' + lt) : null,
      x.nhan_xet ? h('span', { class: 'th-dong th-nx' }, 'Nhận xét: ' + x.nhan_xet) : null), sau: trangThai,
      href: coPretest ? `#tap-huan-vien/${dotId}/pretest/${b.id}/${x.id}` : null, onclick: coPretest ? null : () => toast('Đợt này chưa có checklist để chấm pretest', true) }),
    h('div', { class: 'th-hv-nut' }, h('button', { class: 'nut phu nho', type: 'button', onclick: () => sheetNhanXet(b, x, lai) }, x.nhan_xet ? 'Sửa nhận xét' : 'Nhận xét')));
}

function sheetNhanXet(b, x, lai) {
  moSheet({ tieuDe: 'Nhận xét · ' + tenDep(x.ho_ten), noiDung: (than, dongSheet) => {
    const o = h('textarea', { rows: 6, maxlength: 1000, placeholder: 'Một vài dòng cụ thể: bạn làm tốt gì, cần luyện thêm gì.' });
    o.value = x.nhan_xet || '';
    const dem = h('span', { class: 'chu-nho' });
    const capNhat = () => { dem.textContent = `${o.value.length}/1000`; };
    o.addEventListener('input', capNhat); capNhat();
    dat(than,
      h('p', { class: 'chu-nho th-luu-y' }, 'Học viên đọc được nhận xét này, kèm tên bạn. Viết như bạn sẽ nói trực tiếp với họ.'),
      h('div', { class: 'nhom' }, h('label', { class: 'o' }, h('span', null, 'Nhận xét'), o)),
      h('div', { class: 'th-dem' }, dem),
      h('button', { class: 'nut day', type: 'button', onclick: async () => {
        if (await thu(() => S.db.luuNhanXetHv(b.id, x.id, o.value), o.value.trim() ? 'Đã lưu nhận xét' : 'Đã xóa nhận xét')) { dongSheet(); lai(); }
      } }, 'Lưu nhận xét'));
  } });
}

function sheetPhanTu(b, lai) {
  const pt = b.phan_tu || {};
  moSheet({ tieuDe: 'Tự phản tư · ' + b.ten, noiDung: (than, dongSheet) => {
    const o1 = oNhap('Điều mình làm tốt hôm nay', { the: 'textarea', rows: 3, maxlength: 2000 });
    const o2 = oNhap('Điều mình sẽ đổi ở buổi sau', { the: 'textarea', rows: 3, maxlength: 2000 });
    const o3 = oNhap('Học viên nào cần để ý, vì sao', { the: 'textarea', rows: 3, maxlength: 2000 });
    o1.querySelector('textarea').value = pt.lam_tot || '';
    o2.querySelector('textarea').value = pt.se_doi || '';
    o3.querySelector('textarea').value = pt.can_de_y || '';
    const lay = (o) => o.querySelector('textarea').value;
    dat(than,
      h('p', { class: 'chu-nho th-luu-y' }, 'Chỉ bạn và Ban tổ chức đọc được. Học viên không thấy.'),
      h('div', { class: 'nhom' }, o1, o2, o3),
      h('button', { class: 'nut day', type: 'button', onclick: async () => {
        if (await thu(() => S.db.luuPhanTuThv(b.id, { lam_tot: lay(o1), se_doi: lay(o2), can_de_y: lay(o3) }), 'Đã lưu phản tư')) { dongSheet(); lai(); }
      } }, 'Lưu phản tư'));
  } });
}

/* ---------- Pretest ---------- */
async function manPretest(vung, dotId, buoiId, hvId) {
  const ve = `#tap-huan-vien/${dotId}`;
  const r = await S.db.moPretest(buoiId, hvId);
  const hocVien = r.hoc_vien, p = r.pretest, cd = r.cai_dat || {};
  const dau = thanhNho('Pretest', ve, 'Quay lại');
  const tenHv = h('div', { class: 'th-hv-ten' }, h('h1', { class: 'th-tieu' }, tenDep(hocVien.ho_ten)), h('p', { class: 'chu-nho' }, hocVien.ma));
  if (!r.checklist || !r.checklist.muc.length) {
    return dat(vung, dau, tenHv, rong('Đợt này chưa có checklist để chấm pretest. Báo Ban tổ chức.'));
  }
  const muc = r.checklist.muc, docChi = !r.sua_duoc;
  const kq = Object.assign({}, p ? p.ket_qua : {});
  const tong = muc.reduce((s, g) => s + g.muc.length, 0);
  const tinh = () => { const v = Object.values(kq); const d = v.filter(x => x === 'dung').length, s = v.filter(x => x === 'sai').length; return { d, s, c: tong - d - s }; };

  const dem = h('div', { class: 'th-dem-so' });
  const nutLuu = h('button', { class: 'nut', type: 'button' }, 'Lưu pretest');
  const veDem = () => { const t = tinh(); dem.replaceChildren(h('b', null, 'Đúng ' + t.d), ' · ', h('b', null, 'Sai ' + t.s), ' · Chưa chấm ' + t.c); };

  const cacPhim = Array.isArray(cd.phim) ? cd.phim.slice() : [];
  if (p && p.phim && !cacPhim.includes(p.phim) && p.phim !== 'Phim khác') cacPhim.push(p.phim);
  const chonPhim = oChon('Phim đã dùng', [['', 'Chọn phim'], ...cacPhim, 'Phim khác'], p ? p.phim : '', { disabled: docChi });
  const ghiChu = oNhap('Ghi chú (không bắt buộc)', { the: 'textarea', rows: 2, maxlength: 1000, disabled: docChi });
  ghiChu.querySelector('textarea').value = p && p.ghi_chu ? p.ghi_chu : '';

  const khoiNhom = muc.map((g, gi) => {
    const soCham = h('span', { class: 'th-so-cham' });
    const capNhatNhom = () => { const c = g.muc.filter((_, mi) => kq[gi + '.' + mi] === 'dung' || kq[gi + '.' + mi] === 'sai').length; soCham.textContent = `${c}/${g.muc.length}`; };
    const hang = g.muc.map((ten, mi) => {
      const k = gi + '.' + mi, nut = {};
      const ve1 = () => { for (const [v, el] of Object.entries(nut)) el.setAttribute('aria-pressed', kq[k] === v ? 'true' : 'false'); capNhatNhom(); veDem(); };
      const tao = (v, nhan) => { nut[v] = h('button', { class: 'th-nut th-' + v, type: 'button', disabled: docChi, 'aria-pressed': 'false', onclick: () => { if (kq[k] === v) delete kq[k]; else kq[k] = v; ve1(); } }, nhan); return nut[v]; };
      const el = h('div', { class: 'th-muc' }, h('div', { class: 'th-muc-ten' }, ten),
        h('div', { class: 'th-ba', role: 'group', 'aria-label': ten }, tao('dung', 'Đúng'), tao('sai', 'Sai, thiếu'), tao('bo', 'Bỏ qua')));
      ve1();
      return el;
    });
    return h('details', { class: 'th-gap', open: true }, h('summary', { class: 'nhan-nhom' }, h('span', null, g.ten), soCham), h('div', { class: 'nhom' }, hang));
  });
  veDem();

  let ghiChuDoc = null;
  if (p) {
    const ai = p.thv || 'một tập huấn viên', luc = ngayGio(p.sua_luc || p.tao_luc);
    ghiChuDoc = docChi
      ? h('div', { class: 'th-chi-doc' }, p.la_cua_toi
        ? `Pretest này bạn chấm lúc ${luc}. Đã quá thời hạn sửa (6 giờ sau khi buổi kết thúc); nhờ Ban tổ chức nếu cần sửa.`
        : `Học viên này đã được ${ai} chấm pretest lúc ${luc}. Bạn chỉ xem được.`)
      : (p.la_cua_toi ? null : h('div', { class: 'th-chi-doc' }, `Pretest do ${ai} chấm lúc ${luc}. Bạn đang sửa bằng quyền Ban tổ chức.`));
  }

  nutLuu.addEventListener('click', async () => {
    const kqLuu = await thu(() => S.db.luuPretest(buoiId, hvId, { ket_qua: kq, phim: chonPhim.querySelector('select').value, ghi_chu: ghiChu.querySelector('textarea').value }));
    if (kqLuu && kqLuu.tong !== undefined) { toast(`Đã lưu pretest: đúng ${kqLuu.dung}/${kqLuu.tong}`); location.hash = ve; }
  });

  dat(vung, dau, tenHv,
    h('div', { class: 'th-huong-dan' }, h('b', null, 'Cách chấm'), h('p', null, cd.huong_dan && String(cd.huong_dan).trim() ? cd.huong_dan : HUONG_DAN_MAC_DINH)),
    ghiChuDoc,
    h('div', { class: 'nhom' }, chonPhim, ghiChu),
    khoiNhom,
    docChi ? h('div', { class: 'th-dem-so th-dem-tinh' }, dem) : h('div', { class: 'th-thanh-day' }, dem, nutLuu));
}
