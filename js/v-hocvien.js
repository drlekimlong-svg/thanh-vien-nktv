// Màn của học viên các đợt tập huấn (không phải thành viên CLB).
// Phần A: đợt của tôi, trạng thái tài khoản, hồ sơ.
// Phần B: việc cần làm bây giờ, mã điểm danh, lịch học, chọn ca, tài liệu, checklist, câu hỏi, thông báo.
import { S } from './state.js';
import {
  h, dat, dong, nhom, moSheet, thu, toast, bieuTuong, gio, ngay, ngayGio, rong, oNhap, oChon, oBat, xacNhan, soLieu, soVN, dauNgay, tenDep, dangTai
} from './ui.js';
import { batMayQuet, docAnh, moAmThanh, kieu, noi } from './quet.js';
import { moMaCuaToi, moThongBao } from './v-homnay.js';
import { moDuLieuCuaToi } from './v-dulieu.js';
import { manCauHoi, moChecklist, soMucChecklist, hangTaiLieu } from './v-tronggio.js';
import { khoiBaiGiay, manBaiGiay } from './v-baigiay.js';
import { PHAN, MUC, LOAI_YC, TT_YC, giuNam, theKhoaHoc, anhDauKhoa, nhanDien, boKhoa, veDiemDanh } from './dot-chung.js';

const TRANG_THAI = { soan: 'Chưa mở', mo: 'Đang mở', ket_thuc: 'Đã kết thúc' };
// Nhãn trên thẻ khóa học, nói theo phía học viên.
const TT_HV = { mo: ['Đang học', 'dung'], soan: ['Sắp mở', 'cho'], ket_thuc: ['Đã học xong', ''] };
const THU_TU = { mo: 0, soan: 1, ket_thuc: 2 };
const LOP_TT = { soan: 'cho', mo: 'dung', ket_thuc: '' };
const ngayVN = (d) => d ? ngay(d + 'T12:00:00+07:00') : null;
const khoang = (d) => [ngayVN(d.bat_dau), ngayVN(d.ket_thuc)].filter(Boolean).join(' – ') || 'Chưa ghi ngày';
const dotMo = () => (S.toi.dot || []).filter(d => d.trang_thai === 'mo');
// Tối đa hai đợt cùng lúc, giữ thứ tự trên màn hình và dừng nhận đợt mới khi rời tab.
async function taiTheoDot(vung, ds, tai) {
  const kq = [];
  let tiep = 0;
  async function lay() {
    while (tiep < ds.length && vung.isConnected) {
      const i = tiep++;
      kq[i] = await tai(ds[i]);
    }
  }
  await Promise.all([lay(), lay()]);
  return kq;
}
const icon = (t) => h('div', { class: 'bieu-tuong' }, bieuTuong(t));
const thanh = (tieu, href, nhan) =>
  h('div', { class: 'thanh-nho' }, h('div', { class: 'khoang' }, h('a', { class: 'nut-lui', href, style: 'text-decoration:none' }, '‹ ' + nhan)),
    h('h1', null, tieu), h('div', { class: 'khoang phai' }));

export async function tuyenHocVien(vung, tab, con = []) {
  if (tab === 'hom-nay' && con[0] === 'cau-hoi') return manHVCauHoi(vung, con[1], con[2]);
  if (tab === 'hom-nay' && con[0] === 'quet-thv') return manQuetThv(vung, con[1]);
  if (tab === 'hom-nay' && con[0] === 'quet-chieu') return manQuetChieu(vung, con[1]);
  if (tab === 'hom-nay' && con[0] === 'phieu') return manBaiGiay(vung, con[1]);
  // #lich/<id> hoặc #khoa/<id>: trang Khóa học của một khóa. #tai-lieu/<id>, #ket-qua/<id>: chỉ khóa đó.
  if (tab === 'lich' && con[1] === 'cau-hoi') return manHVCauHoi(vung, con[0], con[2], '#lich/' + con[0], 'Khóa học');
  if (tab === 'lich' || tab === 'khoa') return manHVKhoaHoc(vung, con[0]);
  if (tab === 'tai-lieu') return manHVTaiLieu(vung, con[0]);
  if (tab === 'ket-qua') return manHVKetQua(vung, con[0]);
  if (tab === 'ho-so') return manHVHoSo(vung);
  return manHVHomNay(vung);
}

/* ---------- Gửi thắc mắc, phản hồi cho Ban tổ chức ---------- */
function guiYeuCau(dotId, sauKhi) {
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const v = f.elements;
      if (!v.nd.value.trim()) return toast('Nội dung còn trống.', true);
      if (await thu(() => S.db.guiYeuCauDot(dotId, v.loai.value, v.nd.value.trim()), 'Đã gửi cho Ban tổ chức')) { s.dong(); if (sauKhi) sauKhi(); }
    }
  },
    h('div', { class: 'nhom' },
      oChon('Loại', Object.keys(LOAI_YC).map(k => [k, LOAI_YC[k]]), 'thac_mac', { name: 'loai' }),
      oNhap('Nội dung', { the: 'textarea', name: 'nd', rows: 6, maxlength: 4000, required: true })),
    h('p', { class: 'chu-nho', style: 'margin-bottom:14px' }, 'Câu trả lời của Ban tổ chức hiện ở tab Khóa học, mục Thắc mắc của bạn. Ô này chỉ nhận chữ, không gửi được tệp hay ảnh. Đừng ghi thông tin sức khỏe hay giấy tờ cá nhân vào đây; nếu cần gửi giấy tờ, nhắn Ban tổ chức để đưa trực tiếp.'),
    h('button', { class: 'nut day', type: 'submit' }, 'Gửi'));
  const s = moSheet({ tieuDe: 'Gửi cho Ban tổ chức', noiDung: f });
}

/** Thắc mắc học viên đã gửi trong một khóa, kèm câu trả lời của Ban tổ chức (máy chủ chỉ trả của chính mình). */
async function moThacMac(d) {
  const tat = await S.db.dsYeuCauDot(d.id).catch(() => null);
  if (tat === null) return toast('Chưa tải được thắc mắc. Kiểm tra mạng rồi thử lại.', true);
  const ds = tat.filter(y => y.la_cua_toi);   // máy chủ đã lọc; lọc thêm để không bao giờ hiện thắc mắc của người khác
  const s = moSheet({ tieuDe: 'Thắc mắc của bạn', noiDung: h('div', null,
    ds.length ? ds.map(y => h('div', { class: 'nhom', style: 'padding:12px 14px' },
      h('div', { class: 'chu-nho', style: 'margin-bottom:4px' }, [LOAI_YC[y.loai], ngayGio(y.luc)].filter(Boolean).join(' · '), ' ',
        h('span', { class: 'the-nhan ' + ((TT_YC[y.trang_thai] || [])[1] || '') }, (TT_YC[y.trang_thai] || [y.trang_thai])[0])),
      h('div', { class: 'noi-dung-tb' }, y.noi_dung),
      y.tra_loi
        ? h('div', { class: 'bang-tin xanh', style: 'margin-top:10px' }, 'Ban tổ chức trả lời: ', y.tra_loi)
        : h('p', { class: 'chu-nho', style: 'margin-top:8px' }, 'Chưa có trả lời.')))
      : rong('Bạn chưa gửi thắc mắc nào trong khóa này.'),
    d.trang_thai !== 'soan' ? h('button', { class: 'nut day', type: 'button', style: 'margin-top:8px', onclick: () => { s.dong(); guiYeuCau(d.id); } }, 'Gửi thắc mắc mới') : null) });
}

/* ---------- Làm phiếu đánh giá ---------- */
// Anh Long (10/12/2026) mặc định ô "Lời gửi gắm" bắt buộc khi phiếu có tập huấn viên; đổi thành false để cho bỏ trống.
const LOI_GUI_BAT_BUOC = true;
const KHONG_BAT_BUOC = /\(không bắt buộc\)\s*$/i;

function moPhieu(f, sauKhi) {
  // Máy chủ báo chưa gửi được (chưa điểm danh, chưa tới giờ, quá hạn…): chỉ nói lý do, không mở form.
  if (f.ly_do) { moSheet({ tieuDe: f.ten, noiDung: h('p', { class: 'bang-tin' }, f.ly_do) }); return; }
  const tl = {};
  const coLoi = !!(f.danh_gia_thv && f.thv);
  const oLoi = oNhap(LOI_GUI_BAT_BUOC ? 'Lời gửi gắm cho tập huấn viên' : 'Lời gửi gắm cho tập huấn viên (không bắt buộc)', { the: 'textarea', rows: 4, maxlength: 1000 });
  const oKy = oBat('Ký tên tôi dưới lời gửi gắm', { checked: false });
  const than = h('div', null,
    f.mo_ta ? h('p', { class: 'chu-nho', style: 'margin-bottom:12px' }, f.mo_ta) : null,
    h('p', { class: 'chu-nho', style: 'margin-bottom:12px' }, 'Đang điền mà bấm nút quay lại của điện thoại thì mất câu trả lời.'),
    h('div', { class: 'bang-tin' + (f.an_danh ? ' xanh' : '') }, f.an_danh
      ? 'Phiếu ẩn danh: câu trả lời của bạn không gắn với tên bạn, giờ gửi chỉ ghi theo ngày. App vẫn ghi là bạn đã gửi, để tính tiêu chí hoàn thành.'
      : 'Phiếu này có tên: Ban tổ chức thấy bạn trả lời gì.'),
    f.cong_nhan ? h('div', { class: 'bang-tin' }, 'Gửi phiếu để buổi được công nhận.') : null,
    f.danh_gia_thv ? h('div', { class: 'bang-tin' + (f.thv ? ' xanh' : '') }, f.thv
      ? 'Phiếu này đánh giá tập huấn viên ' + tenDep(f.thv.ho_ten) + '.'
      : 'Bạn chưa quét mã tập huấn viên nên phiếu không đánh giá được tập huấn viên của bạn. Nếu còn ở lớp, quay lại Hôm nay quét trước. Gửi rồi thì không quét được nữa.') : null,
    (f.cau || []).map(c => {
      // Nội dung câu cũ trên máy chủ đã có sẵn chữ này, nên chỉ nối thêm khi chưa có.
      const nhan = c.noi_dung + (c.bat_buoc || KHONG_BAT_BUOC.test(c.noi_dung) ? '' : ' (không bắt buộc)');
      if (c.loai === 'thang5') {
        const nt = c.nhan_thang;
        return h('div', { class: 'o' }, h('span', null, nhan),
          h('div', { class: 'chon-ngang', style: 'padding:6px 0 ' + (nt ? '4px' : '0') }, [1, 2, 3, 4, 5].map(n =>
            h('button', { class: 'vien', type: 'button', 'aria-pressed': 'false', onclick: (e) => {
              tl[c.id] = String(n);
              e.currentTarget.parentElement.querySelectorAll('.vien').forEach((v, i) => v.setAttribute('aria-pressed', i === n - 1 ? 'true' : 'false'));
            } }, String(n)))),
          nt ? h('div', { class: 'th-nhan-thang' }, h('span', null, nt[0]), h('span', null, nt[1])) : null);
      }
      if (c.loai === 'nhieu') {
        const chon = new Set();
        return h('div', { class: 'o' }, h('span', null, nhan),
          h('div', { class: 'nhom', style: 'margin:6px 0 0' }, (c.lua_chon || []).map(x => oBat(x, { onchange: (e) => {
            if (e.target.checked) chon.add(x); else chon.delete(x);
            const ds = (c.lua_chon || []).filter(y => chon.has(y));   // giữ đúng thứ tự lựa chọn
            if (ds.length) tl[c.id] = ds; else delete tl[c.id];
          } }))));
      }
      if (c.loai === 'chon') {
        return oChon(nhan, [['', 'Chưa chọn'], ...(c.lua_chon || []).map(x => [x, x])], '', { onchange: (e) => { tl[c.id] = e.target.value; } });
      }
      return oNhap(nhan, { the: 'textarea', rows: 4, oninput: (e) => { tl[c.id] = e.target.value; } });
    }),
    coLoi ? [
      oLoi, oKy,
      h('p', { class: 'chu-nho', style: 'margin:2px 0 12px' },
        'Lời gửi gắm chỉ tới tập huấn viên sau ngày công bố điểm. Không ký tên thì tên bạn không hiện kèm lời. Nhóm của bạn chỉ khoảng 3 người, nên ai biết danh sách nhóm vẫn có thể đoán được người viết.')
    ] : null,
    h('button', { class: 'nut day', type: 'button', style: 'margin-top:4px', onclick: async () => {
      const trong = (c) => { const v = tl[c.id]; return Array.isArray(v) ? !v.length : !String(v || '').trim(); };
      const thieu = (f.cau || []).filter(c => c.bat_buoc && trong(c));
      if (thieu.length) return toast('Còn ' + thieu.length + ' câu bắt buộc chưa trả lời.', true);
      const loi = oLoi.querySelector('textarea').value.trim();
      if (coLoi && LOI_GUI_BAT_BUOC && !loi) return toast('Bạn chưa viết lời gửi gắm cho tập huấn viên.', true);
      const ky = oKy.querySelector('input').checked;
      if (f.danh_gia_thv && !f.thv && !await xacNhan({ tieuDe: 'Gửi khi chưa quét mã?', chu: 'Gửi rồi thì không quét mã tập huấn viên được nữa, và phiếu không gắn với tập huấn viên của bạn.', nut: 'Vẫn gửi' })) return;
      const gui = f.danh_gia_thv ? () => S.db.guiPhieuKemLoi(f.id, tl, coLoi ? loi : '', coLoi && ky) : () => S.db.guiPhieuDot(f.id, tl);
      if (await thu(gui, 'Đã gửi phiếu')) { s.dong(); if (sauKhi) sauKhi(); }
    } }, 'Gửi phiếu'),
    h('p', { class: 'chu-nho', style: 'margin-top:10px' }, 'Gửi rồi thì không sửa lại được.'));
  const s = moSheet({ tieuDe: f.ten, noiDung: h('div', { class: 'nhom', style: 'background:none;box-shadow:none;margin:0' }, than) });
}

/* ---------- Quét mã tập huấn viên (#hom-nay/quet-thv/<buổi>) ---------- */
async function manQuetThv(vung, buoiId) {
  const tc = await S.db.hvTrangChu().catch(() => null);
  const b = ((tc && tc.buoi_gan) || []).find(x => x.id === buoiId);
  const lui = thanh('Quét mã tập huấn viên', '#hom-nay', 'Hôm nay');
  if (!b) return dat(vung, lui, rong('Không thấy buổi này trong các buổi gần đây của bạn.'));
  if (!b.toi_vao) return dat(vung, lui, rong('Bạn cần điểm danh buổi này trước, rồi mới quét mã tập huấn viên.'));

  const video = h('video', { playsinline: true, muted: true });
  const baoCam = h('div', { class: 'bao' }, 'Bấm “Bật máy quét”, rồi đưa mã điểm danh trên app của tập huấn viên vào khung.');
  const ketQua = h('div', { 'aria-live': 'polite' });
  let tatMay = null, dangGui = false, cuoi = { k: '', t: 0 };
  const hien = (loai, tieu, phu) => dat(ketQua, h('div', { class: 'ket-qua-quet ' + loai }, h('div', { class: 'tieu' }, tieu), phu ? h('div', { class: 'phu' }, phu) : null));

  async function nhanMa(chu) {
    if (dangGui || (chu === cuoi.k && Date.now() - cuoi.t < 4000)) return;   // cùng một mã đang trước camera: im lặng
    cuoi = { k: chu, t: Date.now() }; dangGui = true;
    try {
      const r = await S.db.quetTapHuanVien(buoiId, chu);
      if (r && r.ok) {
        const ten = tenDep(r.thv.ho_ten);
        kieu('ok'); noi('Đã ghép với ' + ten);
        hien('ok', r.doi ? 'Đã đổi sang ' + ten : 'Đã ghép với ' + ten, r.doi && r.ten_cu ? 'Trước đó: ' + tenDep(r.ten_cu) : null);
        if (tatMay) { tatMay(); tatMay = null; }
        setTimeout(() => { location.hash = '#hom-nay'; }, 900);
        return;
      }
      kieu('loi'); hien('loi', (r && r.loi) || 'Không ghép được, thử quét lại.');
    } catch (e) {
      kieu('loi'); hien('loi', e.message || 'Không ghép được, thử quét lại.');
    }
    dangGui = false;
  }

  const nutCam = h('button', { class: 'nut', type: 'button', onclick: async () => {
    if (tatMay) { tatMay(); tatMay = null; nutCam.textContent = 'Bật máy quét'; baoCam.hidden = false; return; }
    moAmThanh(); baoCam.textContent = 'Đang mở camera…'; baoCam.hidden = false;
    try { tatMay = await batMayQuet(video, nhanMa); baoCam.hidden = true; nutCam.textContent = 'Tắt máy quét'; }
    catch (e) { baoCam.textContent = e.message; }
  } }, 'Bật máy quét');
  const nhapAnh = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: async (e) => {
    const t = e.target.files[0]; e.target.value = ''; if (!t) return;
    moAmThanh();
    const chu = await docAnh(t);
    if (chu) nhanMa(chu); else { kieu('loi'); hien('loi', 'Không đọc được mã trong ảnh', 'Chụp gần hơn, đủ sáng, để mã nằm trọn trong ảnh.'); }
  } });

  dat(vung, lui,
    h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:12px' }, b.ten, b.thv ? ' · đang ghép với ' + tenDep(b.thv.ho_ten) : ''),
    h('div', { class: 'khung-quet' }, video, h('div', { class: 'ngam' }), baoCam),
    ketQua, nhapAnh,
    h('div', { class: 'hang-nut', style: 'margin-bottom:8px' }, nutCam, h('button', { class: 'nut phu', type: 'button', onclick: () => nhapAnh.click() }, 'Chụp ảnh mã')),
    h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:20px' }, 'Nhờ tập huấn viên mở “Mã điểm danh của tôi” trong app của họ, rồi đưa mã vào khung.'));
}

/* ---------- Quét mã Ban tổ chức chiếu trên màn hình chiếu (#hom-nay/quet-chieu/<buổi>) ---------- */
async function manQuetChieu(vung, buoiId) {
  const tc = await S.db.hvTrangChu().catch(() => null);
  const b = ((tc && tc.buoi_gan) || []).find(x => x.id === buoiId);
  const lui = thanh('Quét mã màn hình chiếu', '#hom-nay', 'Hôm nay');
  if (!b || b.dong || b.phan === 'luong_gia') return dat(vung, lui, rong('Không thấy buổi này trong các buổi có thể tự điểm danh của bạn.'));

  const nay = tc.bay_gio ? new Date(tc.bay_gio).getTime() : Date.now() + (S.lech || 0);
  const mocVao = new Date(b.bat_dau).getTime() + 30 * 60e3;
  const coRa = b.ra_sau_phut !== null && b.ra_sau_phut !== undefined;
  const mocRa = b.toi_vao && coRa ? new Date(b.toi_vao).getTime() + b.ra_sau_phut * 60e3 : null;
  const lanDau = '#hom-nay/quet-chieu/' + buoiId;

  const video = h('video', { playsinline: true, muted: true });
  const baoCam = h('div', { class: 'bao' }, 'Bấm “Bật máy quét”, rồi đưa camera vào mã trên màn hình chiếu.');
  const ketQua = h('div', { 'aria-live': 'polite' });
  let tatMay = null, dangGui = false, cuoi = { k: '', t: 0 };
  const hien = (loai, tieu, phu) => dat(ketQua, h('div', { class: 'ket-qua-quet ' + loai }, h('div', { class: 'tieu' }, tieu), phu ? h('div', { class: 'phu' }, phu) : null));

  async function nhanMa(chu) {
    if (dangGui || (chu === cuoi.k && Date.now() - cuoi.t < 4000)) return;   // cùng một mã đang trước camera: im lặng
    cuoi = { k: chu, t: Date.now() }; dangGui = true;
    try {
      const r = await S.db.tuDiemDanh(buoiId, chu);
      if (r && r.ok) {
        let loai = 'ok', tieu, phu = null;
        if (r.moi) { tieu = 'Đã điểm danh vào lúc ' + gio(r.luc); if (r.tre_phut > 0) phu = 'Trễ ' + r.tre_phut + ' phút'; }
        else if (r.ra && r.du_gio) tieu = 'Đã điểm danh ra lúc ' + gio(r.ra_luc);
        else if (r.ra) { loai = 'tre'; tieu = 'Đã ghi giờ ra ' + gio(r.ra_luc); phu = 'Còn thiếu ' + r.con_phut + ' phút mới đủ giờ tính hoàn thành buổi. Lúc về quét lại thì lấy giờ muộn hơn.'; }
        else tieu = 'Bạn đã điểm danh vào lúc ' + gio(r.luc);
        kieu(loai); noi(tieu);
        hien(loai === 'tre' ? 'canh' : 'ok', tieu, phu);
        if (tatMay) { tatMay(); tatMay = null; }
        setTimeout(() => { if (location.hash === lanDau) location.hash = '#hom-nay'; }, 1500);
        return;
      }
      kieu('loi'); hien('loi', (r && r.loi) || 'Không điểm danh được, thử quét lại.');
    } catch (e) {
      kieu('loi'); hien('loi', e.message || 'Không điểm danh được, thử quét lại.');
    }
    dangGui = false;
  }

  const nutCam = h('button', { class: 'nut', type: 'button', onclick: async () => {
    if (tatMay) { tatMay(); tatMay = null; nutCam.textContent = 'Bật máy quét'; baoCam.hidden = false; return; }
    moAmThanh(); baoCam.textContent = 'Đang mở camera…'; baoCam.hidden = false;
    try { tatMay = await batMayQuet(video, nhanMa); baoCam.hidden = true; nutCam.textContent = 'Tắt máy quét'; }
    catch (e) { baoCam.textContent = /Chụp ảnh mã/.test(e.message) ? 'Mở app bằng Chrome hoặc Safari. Không mở được camera thì đưa Mã điểm danh của bạn cho Ban tổ chức quét.' : e.message + ' Không mở được camera thì đưa Mã điểm danh của bạn cho Ban tổ chức quét.'; }   // giữ câu báo chưa cấp quyền của quet.js; chỉ thay câu nhắc Chụp ảnh mã (trang này không có nút đó)
  } }, 'Bật máy quét');
  const dan = h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:20px' }, 'Chỉ dùng khi Ban tổ chức đang chiếu mã. Không thấy mã thì đưa Mã điểm danh của bạn cho Ban tổ chức quét.');
  const khungQuet = () => [h('div', { class: 'khung-quet' }, video, h('div', { class: 'ngam' }), baoCam), ketQua,
    h('div', { class: 'hang-nut', style: 'margin-bottom:8px' }, nutCam)];
  const tin = (chu) => h('div', { class: 'bang-tin', style: 'margin-bottom:12px' }, chu);
  const tieuBuoi = h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:12px' }, b.ten);

  // Xét trạng thái trước khi mở camera (đặc tả A2 bước 3).
  if (!b.toi_vao && nay > mocVao)
    return dat(vung, lui, tieuBuoi, tin('Đã quá giờ tự điểm danh vào. Gặp Ban tổ chức để được quét Mã điểm danh của bạn.'), dan);
  if (b.toi_vao && !coRa)
    return dat(vung, lui, tieuBuoi, tin('Bạn đã điểm danh lúc ' + gio(b.toi_vao) + '.'), dan);
  if (mocRa && nay < mocRa) {
    const cho = h('div');
    const ve = h('button', { class: 'nut phu', type: 'button', onclick: () => { dat(cho, ...khungQuet()); nutCam.click(); } }, 'Tôi về sớm, điểm danh ra bây giờ');
    dat(cho, ve);
    return dat(vung, lui, tieuBuoi, tin('Bạn đã vào lúc ' + gio(b.toi_vao) + '. Điểm danh ra từ ' + gio(mocRa) + '.'), cho, dan);
  }
  const daRa = mocRa && b.toi_ra && new Date(b.toi_ra).getTime() >= mocRa;
  dat(vung, lui, tieuBuoi, daRa ? tin('Bạn đã vào ' + gio(b.toi_vao) + ', ra ' + gio(b.toi_ra) + '.') : null, ...khungQuet(), dan);
}

/* ---------- Kết quả và giấy chứng nhận ---------- */
/** Màn lọc theo một khóa: thêm lối về trang khóa và mặc màu của khóa đó. Không lọc thì giữ nguyên như cũ. */
function trongKhoa(vung, loc, ...con) {
  const d = loc && (S.toi.dot || []).find(x => x.id === loc);
  if (!d) return dat(vung, ...con);
  return dat(vung, boKhoa(d,
    h('a', { class: 'nut-lui ve-khoa', href: '#lich/' + d.id }, '‹ ' + d.ten), ...con));
}

async function manHVKetQua(vung, loc) {
  const ds = (await S.db.ketQuaCuaToi()).filter(d => !loc || d.dot_id === loc);
  const inGiay = (k, d) => {
    const the = h('div', { class: 'trang-in' }, h('div', { class: 'in-giay' },
      h('div', { class: 'ten-clb' }, 'CLB NGOẠI KHOA TRƯNG VƯƠNG'),
      h('div', { class: 'phu' }, 'Trường Đại học Y khoa Phạm Ngọc Thạch'),
      h('h2', null, 'GIẤY CHỨNG NHẬN'),
      h('p', null, 'Chứng nhận'),
      h('div', { class: 'ten' }, S.toi.ho_ten),
      h('p', null, 'đã tham gia ', h('b', null, d.dot_ten),
        d.diem_tong === null || d.diem_tong === undefined ? null : [' với điểm tổng ', h('b', null, soVN(d.diem_tong, 2)), '/10']),
      h('div', { class: 'muc' }, 'Kết quả: ' + MUC[k.muc][0]),
      k.ghi_chu ? h('p', { class: 'ghi-chu' }, k.ghi_chu) : null,
      h('p', { class: 'ma' }, 'Mã tra cứu: ', k.ma),
      h('p', { class: 'ma' }, 'Tra tại: ', (window.NKTV_CONFIG && window.NKTV_CONFIG.appUrl) || location.origin + location.pathname, '?cn=', k.ma)));
    document.body.append(the);
    window.print();
    setTimeout(() => the.remove(), 500);
  };

  trongKhoa(vung, loc,
    h('h1', { class: 'tieu-de-lon' }, 'Kết quả'),
    !ds.length ? rong('Bạn chưa có đợt tập huấn nào.') : null,
    ds.map(d => [
      h('div', { class: 'nhan-nhom' }, `${d.dot_ma} · ${TRANG_THAI[d.trang_thai]}`),
      (d.diem || []).length ? nhom('Điểm', [
        ...d.diem.map(b => dong({ tieu: b.ten, sau: b.diem === null ? 'chưa có' : soVN(b.diem) + '/' + soVN(b.thang), muiTen: false })),
        dong({ tieu: 'Điểm tổng', sau: d.diem_tong === null || d.diem_tong === undefined ? '–' : soVN(d.diem_tong, 2) + '/10', muiTen: false })
      ]) : null,
      (d.tieu_chi || []).length ? nhom('Tiêu chí hoàn thành', d.tieu_chi.map(tc => dong({
        tieu: tc.ten, phu: (tc.cot_loi ? 'Cốt lõi' : 'Bổ sung') + (tc.dat ? '' : ' · Xem lịch, phiếu ở Khóa học'),
        sau: h('span', { class: 'the-nhan ' + (tc.dat ? 'dung' : 'vang') }, tc.dat ? 'Đạt' : 'Chưa đạt'),
        ...(tc.dat ? { muiTen: false } : { href: '#lich/' + d.dot_id })
      }))) : null,
      d.trang_thai !== 'soan' ? nhom(null, dong({ tieu: 'Gửi thắc mắc về kết quả', truoc: icon('don'), onclick: () => guiYeuCau(d.dot_id) })) : null,
      d.chung_nhan ? nhom('Giấy chứng nhận',
        dong({ tieu: 'Kết quả', sau: h('span', { class: 'the-nhan ' + MUC[d.chung_nhan.muc][1] }, MUC[d.chung_nhan.muc][0]), muiTen: false }),
        d.chung_nhan.ghi_chu ? dong({ tieu: 'Ghi chú trên giấy', phu: d.chung_nhan.ghi_chu, muiTen: false }) : null,
        dong({ tieu: 'Mã tra cứu', sau: d.chung_nhan.ma, muiTen: false }),
        dong({ tieu: 'Ngày cấp', sau: ngay(d.chung_nhan.cap_luc), muiTen: false }),
        d.chung_nhan.con_hieu_luc
          ? dong({ tieu: 'In hoặc lưu PDF', truoc: icon('phieu'), onclick: () => inGiay(d.chung_nhan, d) })
          : dong({ tieu: 'Giấy đã thu hồi', phu: 'Hỏi Ban tổ chức đợt nếu bạn cần biết vì sao', muiTen: false })) : null,
      !d.chung_nhan ? h('p', { class: 'chu-nho', style: 'margin-bottom:18px' }, 'Ban tổ chức chưa cấp giấy cho đợt này.') : null
    ]),
    ds.length ? h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Điểm và tiêu chí ở đây là bản app tính theo dữ liệu hiện có. Thấy sai thì chạm Gửi thắc mắc về kết quả ở khóa đó.') : null);
}

/* ---------- Việc cần làm bây giờ ---------- */
/** Hàng ba ô đầu Hôm nay (anh Long 12/12/2026): Mã điểm danh luôn trong tầm tay, cạnh ô đặt câu hỏi.
 *  buoiDang: buổi của mình đang trong khung giờ (null khi chưa có dữ liệu hoặc ngoài giờ) → ô 2 là Gửi câu hỏi, không thì Gửi thắc mắc. */
function hangONhanh(d, buoiDang) {
  const o = (ten, icon, viec) => typeof viec === 'string'
    ? h('a', { class: 'o-nhanh', href: viec }, h('span', { class: 'bieu-tuong' }, bieuTuong(icon)), h('span', null, ten))
    : h('button', { class: 'o-nhanh', type: 'button', onclick: viec }, h('span', { class: 'bieu-tuong' }, bieuTuong(icon)), h('span', null, ten));
  const cac = [
    o('Mã điểm\u00a0danh', 'qr', moMaCuaToi),
    d ? (buoiDang
      ? o('Gửi câu\u00a0hỏi', 'gui', `#hom-nay/cau-hoi/${buoiDang.dot_id}/${buoiDang.id}`)
      : o('Gửi thắc\u00a0mắc', 'gui', () => guiYeuCau(d.id))) : null,
    d ? o('Thông\u00a0tin khóa\u00a0học', 'lich', '#lich') : null
  ].filter(Boolean);
  return h('div', { class: 'luoi-nhanh', style: `grid-template-columns:repeat(${cac.length},1fr)` }, cac);
}

export async function manHVHomNay(vung, veTruoc = true) {
  const vet = location.hash;
  const ds = S.toi.dot || [];
  const mo = dotMo();
  const xong = ds.filter(d => d.trang_thai === 'ket_thuc');
  const dChinh = mo[0] || ds[0] || null;   // khóa dùng cho ô Gửi thắc mắc và Thông tin khóa học
  const loiChao = h('h1', { class: 'tieu-de-lon' }, 'Chào ', S.toi.ho_ten ? S.toi.ho_ten.trim().split(/\s+/).pop() : 'bạn');
  const lai = () => manHVHomNay(vung, false);
  if (veTruoc) dat(vung, loiChao, hangONhanh(dChinh, null), dangTai());
  // Ba nguồn độc lập. Không đợi lịch rồi mới tải bài giấy và phiếu.
  let loiPhieu = false;
  const [tc, phieuGiay, theoDot] = mo.length ? await Promise.all([
    S.db.hvTrangChu().catch(() => null),
    khoiBaiGiay(),
    taiTheoDot(vung, mo, async d => {
      const ps = await S.db.dsPhieuDot(d.id).catch(() => { loiPhieu = true; return []; });
      return ps.filter(p => p.duoc_gui && !p.toi_da_gui).map(p => ({ dot_ma: d.ma, ...p }));
    })
  ]) : [null, [], []];
  if (!vung.isConnected || location.hash !== vet) return;
  const phieu = theoDot.flat();
  const buoiCoPhieu = new Set(phieu.filter(p => p.buoi).map(p => p.buoi.id));
  const nay = tc && tc.bay_gio ? new Date(tc.bay_gio).getTime() : Date.now() + (S.lech || 0);
  // Chỉ buổi của mình: buổi không cần chọn ca, ca đã chọn, hoặc đã điểm danh (máy chủ trả mọi buổi của đợt trong 30 giờ tới).
  const buoiGan = ((tc && tc.buoi_gan) || []).filter(b => !b.can_dang_ky || b.toi_dang_ky || b.toi_vao);
  const canChon = (tc && tc.can_chon) || [];
  const hanPhieu = (p) => p.han_rieng || p.han;
  // Khai báo trước viecCan: viecCan gọi khungGio, mocRa, choRa ngay khi dựng (lỗi 12/12/2026: học viên chưa điểm danh buổi sắp diễn ra thì trang vỡ).
  const khungGio = (b) => {
    const bd = new Date(b.bat_dau).getTime();
    const kt = b.ket_thuc ? new Date(b.ket_thuc).getTime() : bd + 4 * 3600e3;
    return { bd, kt, dang: nay >= bd - 30 * 60e3 && nay <= kt + 60 * 60e3 };
  };
  // Mốc được điểm danh ra: máy chủ tính đủ giờ từ lúc QUÉT VÀO, không từ giờ bắt đầu (0039, du_gio).
  const mocRa = (b) => b.toi_vao && b.ra_sau_phut !== null && b.ra_sau_phut !== undefined ? new Date(b.toi_vao).getTime() + b.ra_sau_phut * 60e3 : null;
  // Đã vào, buổi có điểm danh ra, nhưng chưa ra đủ giờ.
  const choRa = (b) => { const m = mocRa(b); return !!m && (!b.toi_ra || new Date(b.toi_ra).getTime() < m); };
  // Lối vào trang quét mã chiếu (Gói 5, D4.3): chưa vào thì tới giờ bắt đầu + 30 phút; đã vào thì khi tới giờ ra mà chưa ra đủ.
  const duocQuetChieu = (b) => b.phan !== 'luong_gia' && !b.dong && khungGio(b).dang
    && (!b.toi_vao ? nay <= khungGio(b).bd + 30 * 60e3 : (mocRa(b) && nay >= mocRa(b) && choRa(b)));
  // Buổi của mình đang trong khung giờ, để ô 2 thành Gửi câu hỏi. Buổi lượng giá giữ Gửi thắc mắc, không mời hỏi giữa giờ thi (anh chốt 12/12).
  const buoiDang = buoiGan.find(b => b.phan !== 'luong_gia' && !b.dong && khungGio(b).dang) || null;
  // Việc cần làm bây giờ: điểm danh vào, điểm danh ra, ghép tập huấn viên, gửi phiếu.
  const viecCan = [
    ...buoiGan.filter(b => !b.toi_vao && !b.dong && khungGio(b).dang).map(b => dong({ tieu: 'Điểm danh vào', phu: b.ten, truoc: icon('qr'), onclick: moMaCuaToi })),
    ...buoiGan.filter(b => { const m = mocRa(b); return m && !b.dong && nay >= m && (!b.toi_ra || new Date(b.toi_ra).getTime() < m); })
      .map(b => dong({ tieu: 'Điểm danh ra', phu: b.ten, truoc: icon('qr'), onclick: moMaCuaToi })),
    ...buoiGan.filter(duocQuetChieu)
      .map(b => dong({ tieu: 'Quét mã trên màn hình chiếu', phu: b.ten + ' · chỉ dùng khi Ban tổ chức chiếu mã', truoc: icon('quet'), href: '#hom-nay/quet-chieu/' + b.id })),
    ...buoiGan.filter(b => b.phan === 'thuc_hanh' && b.toi_vao && !b.thv && !b.dong).map(b => dong({ tieu: 'Quét mã tập huấn viên', phu: b.ten, truoc: icon('qr'), href: '#hom-nay/quet-thv/' + b.id })),
    ...phieu.map(p => dong({ tieu: p.ten,
      phu: [hanPhieu(p) ? 'Gửi trước ' + ngayGio(hanPhieu(p)) : null, p.cong_nhan ? 'để buổi được công nhận' : null].filter(Boolean).join(' · ') || null,
      truoc: icon('phieu'), onclick: () => moPhieu(p, lai) }))
  ];

  const theBuoi = (b) => {
    const { bd, kt } = khungGio(b);
    const thucHanh = b.phan === 'thuc_hanh' && b.toi_vao;   // đã điểm danh buổi thực hành thì mới ghép tập huấn viên
    const viec = !b.toi_vao ? 'Chưa điểm danh vào'
      : choRa(b) ? `Đã vào ${gio(b.toi_vao)} · điểm danh ra từ ${gio(mocRa(b))}`
      : mocRa(b) ? `Đã vào ${gio(b.toi_vao)}, ra ${gio(b.toi_ra)}`
      : `Đã điểm danh ${gio(b.toi_vao)}`;
    let chuPhieu = null;
    if (b.toi_vao) {
      if (buoiCoPhieu.has(b.id)) chuPhieu = 'Phiếu: chưa gửi, ở Việc cần làm.';
      else if (b.toi_cong_nhan && !choRa(b)) chuPhieu = 'Buổi đã được công nhận.';
      else if (b.toi_cong_nhan) chuPhieu = null;   // đang chờ ra: dòng trạng thái đã nhắc giờ ra
      else if (b.toi_cho_phieu && loiPhieu) chuPhieu = 'Chưa tải được phiếu. Chạm lại tab Hôm nay.';
      else if (b.toi_cho_phieu && b.ket_thuc && nay < kt)
        chuPhieu = 'Còn thiếu phiếu để buổi được công nhận. Phiếu thường mở lúc ' + gio(b.ket_thuc) + '; tới giờ, chạm lại tab Hôm nay.'
          + (thucHanh && !b.thv ? ' Quét mã tập huấn viên trước khi gửi phiếu.' : '');
      else if (b.toi_cho_phieu) chuPhieu = 'Buổi chưa được công nhận vì còn thiếu phiếu. Chưa thấy phiếu ở Việc cần làm thì nhắn Ban tổ chức.';
    }
    const nut = thucHanh && !b.dong
      ? h('a', { class: 'nut' + (b.thv ? ' phu' : ''), href: '#hom-nay/quet-thv/' + b.id, style: 'text-decoration:none;text-align:center' }, b.thv ? 'Đổi' : 'Quét mã tập huấn viên') : null;
    const nutChieu = duocQuetChieu(b)
      ? h('a', { class: 'nut phu', href: '#hom-nay/quet-chieu/' + b.id, style: 'text-decoration:none;text-align:center' }, 'Quét mã màn hình chiếu') : null;
    return h('div', { class: 'the-buoi' },
      h('div', { class: 'nhan' }, nay < bd ? 'Buổi sắp bắt đầu' : nay <= kt ? 'Buổi đang diễn ra' : 'Buổi vừa xong'),
      h('h2', null, b.ten),
      h('div', { class: 'chi-tiet' }, [ngayGio(b.bat_dau), b.phan ? PHAN[b.phan] : null, b.dia_diem].filter(Boolean).join(' · ')),
      h('div', { class: 'chi-tiet', style: 'margin-top:4px;font-weight:600;color:var(--chu)' }, viec),
      thucHanh && b.thv ? h('div', { class: 'chi-tiet', style: 'margin-top:4px' }, 'Tập huấn viên: ', [tenDep(b.thv.ho_ten), b.thv.nha].filter(Boolean).join(' · ')) : null,
      chuPhieu ? h('div', { class: 'chi-tiet', style: 'margin-top:6px' }, chuPhieu) : null,
      nut || nutChieu ? h('div', { class: 'hang-nut' }, nut, nutChieu) : null,
      thucHanh && b.thv && b.thv.nhan_xet ? h('div', { class: 'hv-nhan-xet' },
        h('div', { class: 'tieu' }, 'Nhận xét của tập huấn viên'), h('p', null, b.thv.nhan_xet),
        b.thv.nhan_xet_luc ? h('div', { class: 'chu-nho' }, ngayGio(b.thv.nhan_xet_luc)) : null) : null);
  };

  const hangChon = (b) => dong({
    tieu: b.ten,
    phu: [ngayGio(b.bat_dau), b.phan ? PHAN[b.phan] : null,
      b.suc_chua ? (b.con_lai > 0 ? `còn ${b.con_lai}/${b.suc_chua} chỗ` : `đã đủ ${b.suc_chua} chỗ`) : null,
      b.han_dang_ky ? 'hạn chọn ' + ngayGio(b.han_dang_ky) : null].filter(Boolean).join(' · '),
    sau: h('span', { class: 'the-nhan ' + (b.suc_chua && b.con_lai <= 0 ? 'vang' : 'dung') }, b.suc_chua && b.con_lai <= 0 ? 'Hết chỗ' : 'Chọn'),
    onclick: async () => {
      if (!(b.suc_chua && b.con_lai <= 0) && !await xacNhan({ tieuDe: 'Chọn ' + b.ten + '?', chu: [ngayGio(b.bat_dau), b.phan ? PHAN[b.phan] : null].filter(Boolean).join(' · '), nut: 'Chọn ca' })) return;
      const kq = await thu(() => S.db.chonBuoi(b.id));
      if (!kq) return;
      if (kq.ok === false) return toast(kq.loi || 'Không chọn được ca này.', true);
      toast(kq.da_co ? 'Bạn đã chọn ca này rồi.' : 'Đã chọn ca ' + b.ten);
      lai();
    }
  });

  dat(vung,
    loiChao,
    hangONhanh(dChinh, buoiDang),

    !ds.length ? h('div', { class: 'bang-tin' }, 'Tài khoản đã kích hoạt nhưng chưa có đợt tập huấn nào. Ban tổ chức sẽ thêm bạn vào đợt khi danh sách được nạp.') : null,

    viecCan.length ? nhom('Việc cần làm bây giờ', viecCan) : null,

    canChon.length ? nhom('Cần chọn ca', canChon.map(hangChon)) : null,

    buoiGan.map(theBuoi),

    phieuGiay,

    tc && tc.thong_bao_moi ? nhom(null, dong({
      tieu: `${tc.thong_bao_moi} thông báo chưa đọc`, phu: 'Thông báo của đợt bạn đang học',
      truoc: icon('chuong'), onclick: e => moThongBaoHV(vung, e.currentTarget, lai)
    })) : null,

    // Mỗi khóa là một thẻ mang ảnh của mùa đó; bấm vào là vào trang khóa.
    ds.length > 1 ? [
      h('div', { class: 'nhan-nhom' }, 'Khóa học của bạn'),
      h('div', { class: 'luoi-khoa' }, ds.slice().sort((a, b) => THU_TU[a.trang_thai] - THU_TU[b.trang_thai]).map(d =>
        theKhoaHoc(d, { nhanTT: TT_HV[d.trang_thai][0], lopTT: TT_HV[d.trang_thai][1], phu: khoang(d), href: '#lich/' + d.id })))
    ] : null,

    mo.length && (!tc || loiPhieu) ? h('div', { class: 'bang-tin' }, 'Chưa tải được việc cần làm. Kiểm tra mạng rồi chạm lại tab Hôm nay.') : null,

    mo.length && tc && !loiPhieu && !viecCan.length && !buoiGan.length && !canChon.length && !phieuGiay.length
      ? h('div', { class: 'bang-tin xanh' }, 'Bây giờ không có việc gì cần làm. Tới giờ buổi học, việc cần làm sẽ hiện ở đây. Lịch cả khóa nằm ở tab Khóa học.')
      : null,

    S.toi.chi_doc && ds.length ? h('div', { class: 'bang-tin' },
      'Các đợt của bạn đã kết thúc nên tài khoản đang ở chế độ chỉ xem. Khi bạn đăng ký đợt mới và Ban tổ chức nạp danh sách, tài khoản mở lại bằng chính mật khẩu này.') : null,

    xong.length ? h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Kết quả và giấy chứng nhận của các đợt đã xong sẽ hiện ở tab Kết quả khi Ban tổ chức nhập điểm và duyệt.') : null,

    h('p', { class: 'chu-nho giua-chu' }, 'CLB Ngoại Khoa Trưng Vương · Đón Nhận – Trưởng thành – Trao lại'));
}

/* ---------- Nhóm Zalo của lớp: tải QR lúc chạm ---------- */
async function moZalo(d) {
  const z = await S.db.zaloCuaDot(d.id).catch(() => undefined);
  if (z === undefined) return toast('Chưa tải được nhóm Zalo. Kiểm tra mạng rồi thử lại.', true);
  if (!z || !(z.link || z.qr)) return toast('Khóa này chưa có nhóm Zalo.');
  moSheet({ tieuDe: 'Nhóm Zalo của lớp', noiDung: h('div', null,
    h('p', { class: 'chu-nho' }, 'Vào nhóm để nhận thông báo nhanh từ Ban tổ chức.'),
    z.qr ? h('img', { src: z.qr, alt: 'Mã QR nhóm Zalo', style: 'display:block;width:200px;height:auto;margin:12px auto;border-radius:10px' }) : null,
    z.link ? h('div', { class: 'hang-nut' }, h('a', { class: 'nut', href: z.link, target: '_blank', rel: 'noopener', style: 'text-decoration:none;text-align:center' }, 'Mở nhóm Zalo')) : null) });
}

/* ---------- Thông báo của các đợt ---------- */
// Tin ghim và hộp thư dùng chung trạng thái trong một lần xem khóa. Ghi lỗi thì lần sau vẫn thử lại.
function tinHocVien(ids = []) {
  const daDoc = new Set(ids), dangGhi = new Set();
  async function mo(x, sauKhi) {
    if (daDoc.has(x.id) || dangGhi.has(x.id)) return moThongBao(x, null, true);
    dangGhi.add(x.id);
    try {
      await moThongBao(x, () => { daDoc.add(x.id); if (sauKhi) sauKhi(); });
    } finally { dangGhi.delete(x.id); }
  }
  return { daDoc, mo };
}

async function moThongBaoHV(vung, nut, sauKhi, tin = tinHocVien()) {
  if (nut.hasAttribute('aria-busy')) return;
  nut.setAttribute('aria-busy', 'true');
  const theoDot = await taiTheoDot(vung, S.toi.dot || [], async d => {
    const [tb, doc] = await S.db.thongBaoVaDoc(S.toi.id, d.id).catch(() => [[], []]);
    doc.forEach(id => tin.daDoc.add(id));
    return tb.map(x => ({ dot_ma: d.ma, ...x }));
  }).finally(() => nut.removeAttribute('aria-busy'));
  if (!nut.isConnected) return;
  const ds = theoDot.flat(), than = h('div');
  // Đọc nhiều tin liên tiếp chỉ làm mới trang Hôm nay một lần khi đóng hộp thư.
  let doi = false, dangMo = 0;
  function capNhat() {
    if (!dangMo && !than.isConnected && doi && sauKhi && vung.isConnected) sauKhi();
  }
  const hang = x => {
    const chuong = icon('chuong');
    if (tin.daDoc.has(x.id)) chuong.style.opacity = '.45';
    return dong({
      tieu: x.tieu_de, phu: [x.dot_ma, ngay(x.dang_luc), x.ghim ? 'Đã ghim' : null].filter(Boolean).join(' · '),
      truoc: chuong, onclick: async () => {
        dangMo++;
        try {
          await tin.mo(x, () => { chuong.style.opacity = '.45'; doi = true; });
        } finally { dangMo--; capNhat(); }
      }
    });
  };
  dat(than, ds.length ? nhom(null, ds.map(hang)) : rong('Chưa có thông báo nào.'));
  moSheet({ tieuDe: 'Thông báo', noiDung: than, khiDong: capNhat });
}

/* ---------- Khóa học: thông tin, lịch, phiếu, vé điểm danh của một khóa ---------- */
async function manHVKhoaHoc(vung, id) {
  const vet = location.hash;
  const ds = S.toi.dot || [];
  if (!ds.length) return dat(vung, h('h1', { class: 'tieu-de-lon' }, 'Khóa học'), rong('Bạn chưa có đợt tập huấn nào.'));
  const macDinh = dotMo()[0] || ds.find(x => x.trang_thai === 'soan') || ds[0];
  const d = id ? ds.find(x => x.id === id) : macDinh;
  if (!d) return dat(vung, thanh('Khóa học', '#lich', 'Khóa học'), rong('Không thấy khóa học này trong tài khoản của bạn.'));
  const coLui = d.id !== macDinh.id;
  const nd = nhanDien(d);
  const [nhanTT, lopTT] = TT_HV[d.trang_thai];
  const moKhoa = d.trang_thai === 'mo';
  const lai = () => manHVKhoaHoc(vung, id);
  const nay = Date.now() + (S.lech || 0);
  const [buoi, [tbs, doc], phieuDs] = await Promise.all([
    S.db.dsBuoiDot(d.id).catch(() => []),
    S.db.thongBaoVaDoc(S.toi.id, d.id).catch(() => [[], []]),
    S.db.dsPhieuDot(d.id).catch(() => [])
  ]);
  if (!vung.isConnected || location.hash !== vet) return;
  const tin = tinHocVien(doc);
  const sap = buoi.filter(b => new Date(b.bat_dau).getTime() >= nay - 12 * 3600e3);
  const qua = buoi.filter(b => new Date(b.bat_dau).getTime() < nay - 12 * 3600e3).reverse();
  // Phiếu của tôi: đã gửi, hoặc đang mở và (không gắn phần hoặc đã dự buổi của phần đó). Ẩn phiếu đang tắt như P3 trước ngày bật.
  const phieuCuaToi = phieuDs.filter(p => p.toi_da_gui || (p.mo && (!p.phan || p.buoi)));

  // Ca khác trong cùng nhóm mà học viên đang giữ: nói rõ tên ca đó thay vì mời bấm rồi báo lỗi.
  const caKhac = (buoi, b) => b.nhom_chon
    ? buoi.find(x => x.id !== b.id && x.nhom_chon === b.nhom_chon && x.toi_dang_ky) : null;

  const moBuoi = (d, b, buoiCuaDot) => {
    const coRa = b.ra_sau_phut !== null && b.ra_sau_phut !== undefined;
    const khac = caKhac(buoiCuaDot, b);
    const moDK = (!b.mo_dang_ky_tu || nay >= new Date(b.mo_dang_ky_tu).getTime())
      && (!b.han_dang_ky || nay <= new Date(b.han_dang_ky).getTime()) && !b.dong && d.trang_thai === 'mo';
    const s = moSheet({
      tieuDe: b.ten,
      noiDung: h('div', null,
        h('div', { class: 'nhom' },
          dong({ tieu: 'Giờ', sau: ngayGio(b.bat_dau) + (b.ket_thuc ? ' – ' + gio(b.ket_thuc) : ''), muiTen: false }),
          b.phan ? dong({ tieu: 'Phần', sau: PHAN[b.phan], muiTen: false }) : null,
          b.dia_diem ? dong({ tieu: 'Địa điểm', sau: b.dia_diem, muiTen: false }) : null,
          dong({ tieu: 'Điểm danh của bạn', muiTen: false,
            sau: b.toi_vao ? (coRa ? `vào ${gio(b.toi_vao)}${b.toi_ra ? ', ra ' + gio(b.toi_ra) : ', chưa ra'}` : gio(b.toi_vao)) : 'Chưa có' }),
          b.toi_vao && (b.toi_cong_nhan || b.toi_cho_phieu) ? dong({ tieu: 'Công nhận', muiTen: false, sau: b.toi_cong_nhan ? 'Đã công nhận' : 'Chờ phiếu' }) : null,
          b.can_dang_ky ? dong({ tieu: 'Ca phải đăng ký', muiTen: false,
            sau: b.toi_dang_ky ? 'Bạn đã chọn' : (b.suc_chua ? `còn ${Math.max(b.suc_chua - b.so_dang_ky, 0)}/${b.suc_chua} chỗ` : 'chưa chọn') }) : null,
          b.han_dang_ky ? dong({ tieu: 'Hạn đăng ký', sau: ngayGio(b.han_dang_ky), muiTen: false }) : null),
        b.noi_dung ? h('div', { class: 'noi-dung-tb', style: 'margin-bottom:16px' }, b.noi_dung) : null,
        h('div', { class: 'hang-nut', style: 'flex-direction:column' },
          b.can_dang_ky && moDK && !b.toi_dang_ky && khac ? h('p', { class: 'bang-tin' },
            'Bạn đang giữ ca ', khac.ten, '. Bỏ ca đó trước rồi mới chọn được ca này.') : null,
          b.can_dang_ky && moDK && !b.toi_dang_ky && !khac ? h('button', { class: 'nut day', type: 'button', onclick: async () => {
            const kq = await thu(() => S.db.chonBuoi(b.id));
            if (!kq) return;
            if (kq.ok === false) return toast(kq.loi || 'Không chọn được ca này.', true);
            toast(kq.da_co ? 'Bạn đã chọn ca này rồi.' : 'Đã chọn ca'); s.dong(); lai();
          } }, 'Chọn ca này') : null,
          b.can_dang_ky && moDK && b.toi_dang_ky ? h('button', { class: 'nut phu', type: 'button', onclick: async () => {
            if (!await xacNhan({ tieuDe: 'Bỏ ca này?', chu: 'Bỏ rồi thì chỗ của bạn mở lại cho người khác.', nut: 'Bỏ ca' })) return;
            const kq = await thu(() => S.db.boChonBuoi(b.id));
            if (!kq) return;
            if (kq.ok === false) return toast(kq.loi, true);
            toast('Đã bỏ ca'); s.dong(); lai();
          } }, 'Bỏ ca này') : null,
          !b.dong && d.trang_thai === 'mo' ? h('a', { class: 'nut phu', href: `#lich/${d.id}/cau-hoi/${b.id}`, style: 'text-decoration:none;text-align:center', onclick: () => s.dong() }, 'Đặt câu hỏi') : null),
        b.can_dang_ky && !moDK ? h('p', { class: 'chu-nho', style: 'margin-top:12px' }, 'Ngoài giờ đăng ký. Cần đổi ca thì nhắn Ban tổ chức.') : null)
    });
  };

  const hang = (d, b, buoiCuaDot) => {
    const coRa = b.ra_sau_phut !== null && b.ra_sau_phut !== undefined;
    const trong = nay >= new Date(b.bat_dau).getTime() - 30 * 60e3;
    const khac = caKhac(buoiCuaDot, b);
    const trangThai = b.toi_vao
      ? (coRa && !b.toi_ra ? 'đã vào ' + gio(b.toi_vao) : coRa ? `vào ${gio(b.toi_vao)}, ra ${gio(b.toi_ra)}` : 'đã điểm danh')
      : trong ? 'chưa điểm danh' : null;
    const con = b.suc_chua ? Math.max(b.suc_chua - b.so_dang_ky, 0) : null;
    return dong({
      truoc: dauNgay(b.bat_dau),
      tieu: b.ten,
      // Ca thi hay ca thực hành thì phải thấy từ mấy giờ đến mấy giờ mới chọn được ca hợp lịch.
      phu: [gio(b.bat_dau) + (b.ket_thuc ? '–' + gio(b.ket_thuc) : ''), b.phan ? PHAN[b.phan] : null, b.dia_diem,
        b.can_dang_ky ? (b.toi_dang_ky ? 'bạn đã chọn ca' : khac ? 'bạn đang giữ ca ' + khac.ten
          : con === null ? 'chưa chọn ca' : con > 0 ? `chưa chọn · còn ${con} chỗ` : 'đã đủ chỗ') : null,
        trangThai].filter(Boolean).join(' · '),
      sau: d.trang_thai === 'mo' && b.can_dang_ky && !b.toi_dang_ky && !khac ? h('span', { class: 'the-nhan ' + (con === 0 ? 'vang' : 'tre') }, con === 0 ? 'Hết chỗ' : 'Chọn ca') : null,
      onclick: () => moBuoi(d, b, buoiCuaDot)
    });
  };

  const hangPhieu = (p) => dong(p.toi_da_gui
    ? { tieu: p.ten, truoc: icon('phieu'), sau: h('span', { class: 'the-nhan dung' }, 'Đã gửi'), muiTen: false }
    : { tieu: p.ten, truoc: icon('phieu'), onclick: () => moPhieu(p, lai),
        phu: p.duoc_gui ? ((p.han_rieng || p.han) ? 'Gửi trước ' + ngayGio(p.han_rieng || p.han) : null) : p.ly_do });

  dat(vung,
    coLui ? null : h('h1', { class: 'tieu-de-lon' }, 'Khóa học'),
    boKhoa(d, coLui ? thanh(d.ma, '#lich', 'Khóa học') : null, anhDauKhoa(d),
      h('div', { class: 'khoa-tieu' },
        nd.bieu_tuong ? h('img', { class: 'khoa-bt', src: nd.bieu_tuong, alt: '' }) : null,
        h('div', { class: 'khoa-tieu-chu' },
          h('h1', null, giuNam(d.ten)),
          h('div', { class: 'chi-tiet' }, khoang(d), ' ', h('span', { class: 'the-nhan ' + lopTT }, nhanTT)))),

      // shortcut: Thông tin khóa học = mọi thông báo ghim của đợt; đổi sang hàm máy chủ thong_tin_dot khi cần nội dung có cấu trúc riêng.
      nhom('Thông tin khóa học',
        tbs.filter(x => x.ghim).map(x => dong({ tieu: x.tieu_de, truoc: icon('ghim'), onclick: () => tin.mo(x) })),
        dong({ tieu: 'Tất cả thông báo', truoc: icon('chuong'), onclick: e => moThongBaoHV(vung, e.currentTarget, null, tin) }),
        moKhoa ? dong({ tieu: 'Nhóm Zalo của lớp', truoc: icon('nguoi'), onclick: () => moZalo(d) }) : null,
        d.trang_thai !== 'soan' ? dong({ tieu: 'Gửi thắc mắc, phản hồi', phu: 'Gửi cho Ban tổ chức khóa này', truoc: icon('don'), onclick: () => guiYeuCau(d.id) }) : null,
        d.trang_thai !== 'soan' ? dong({ tieu: 'Thắc mắc của bạn', phu: 'Xem câu trả lời của Ban tổ chức', truoc: icon('chuong'), onclick: () => moThacMac(d) }) : null),

      buoi.length ? h('div', { class: 'nhan-nhom' }, 'Lịch học') : null,   // chưa có buổi thì vé điểm danh bên dưới đã báo
      sap.length ? nhom('Sắp tới', sap.map(b => hang(d, b, buoi))) : null,
      qua.length ? nhom('Đã qua', qua.map(b => hang(d, b, buoi))) : null,
      moKhoa ? h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Chạm vào một buổi để xem chi tiết, chọn ca hoặc đặt câu hỏi. Ca ghi "Chọn ca" là ca phải đăng ký; hết chỗ thì app báo ngay khi bạn bấm.') : null,

      phieuCuaToi.length ? nhom('Phiếu của bạn', phieuCuaToi.map(hangPhieu)) : null,
      moKhoa ? h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Phiếu của buổi hiện ở đây và ở Hôm nay khi bạn đã điểm danh vào buổi; có phiếu chỉ hiện sau khi buổi kết thúc. Gửi phiếu của buổi thì buổi mới được công nhận.') : null,

      // Vé điểm danh như vé giấy các khóa trước: buổi đã điểm danh thì ô hiện con mộc.
      h('div', { class: 'nhan-nhom' }, 'Vé điểm danh'),
      veDiemDanh(d, buoi, { ho_ten: S.toi.ho_ten, ma: S.toi.ma, lop: S.toi.lop, mssv: S.toi.mssv }),

      ds.length > 1 ? nhom('Khóa khác của bạn', ds.filter(x => x.id !== d.id).map(x => dong({
        tieu: x.ten, phu: TT_HV[x.trang_thai][0] + ' · ' + khoang(x), truoc: icon('lich'), href: '#lich/' + x.id }))) : null));
}

/* ---------- Tài liệu và checklist ---------- */
async function manHVTaiLieu(vung, loc) {
  const dot = (S.toi.dot || []).filter(d => !loc || d.id === loc);
  if (!dot.length) return dat(vung, h('h1', { class: 'tieu-de-lon' }, 'Tài liệu'), rong('Bạn chưa có đợt tập huấn nào.'));
  const theoDot = await taiTheoDot(vung, dot, async d => {
    const [tl, ck] = await Promise.all([S.db.dsTaiLieuDot(d.id).catch(() => []), S.db.dsChecklistDot(d.id).catch(() => [])]);
    return { d, tl, ck };
  });
  if (!vung.isConnected) return;
  const hien = theoDot.filter(({ d, tl, ck }) => tl.length || ck.length || d.trang_thai === 'mo');
  trongKhoa(vung, loc,
    h('h1', { class: 'tieu-de-lon' }, 'Tài liệu'),
    !hien.length ? rong('Chưa có tài liệu nào.') : null,
    hien.map(({ d, tl, ck }) => [
      h('div', { class: 'nhan-nhom' }, d.ma),
      tl.length ? nhom('Tài liệu', tl.map(x => hangTaiLieu(x))) : null,
      ck.length ? nhom('Checklist', ck.map(x => dong({
        tieu: x.ten, phu: [x.buoi_ten, soMucChecklist(x) + ' mục'].filter(Boolean).join(' · '),
        truoc: icon('phieu'), onclick: () => moChecklist(x, d.ten)
      }))) : null,
      !tl.length && !ck.length ? rong('Đợt này chưa có tài liệu nào.') : null
    ]),
    h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Tài liệu mở ra là đường dẫn trên Drive của Ban tổ chức. Checklist tick ngay trên máy bạn, app không lưu và có thể in ra để tích bằng bút.'));
}

/* ---------- Câu hỏi trong giờ ---------- */
async function manHVCauHoi(vung, dotId, buoiId, lui = '#hom-nay', luiNhan = 'Hôm nay') {
  const d = (S.toi.dot || []).find(x => x.id === dotId);
  if (!d) return dat(vung, thanh('Câu hỏi', lui, luiNhan), rong('Bạn không có tên trong đợt này.'));
  const ds = await S.db.dsBuoiDot(dotId);
  const b = ds.find(x => x.id === buoiId);
  if (!b) return dat(vung, thanh('Câu hỏi', lui, luiNhan), rong('Không tìm thấy buổi này.'));
  return manCauHoi(vung, {
    buoi: b, quanLy: false, guiDuoc: d.trang_thai === 'mo',
    lui, luiNhan,
    lai: () => manHVCauHoi(vung, dotId, buoiId, lui, luiNhan)
  });
}

/* ---------- Hồ sơ ---------- */
function doiMatKhau() {
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const m = f.elements.mk.value;
      if (m.length < 8) return;
      if (await thu(() => S.db.doiMatKhau(m), 'Đã đổi mật khẩu')) s.dong();
    }
  },
    h('div', { class: 'nhom' }, oNhap('Mật khẩu mới (ít nhất 8 ký tự)', { name: 'mk', type: 'password', autocomplete: 'new-password', required: true, minlength: 8 })),
    h('button', { class: 'nut day', type: 'submit' }, 'Đổi mật khẩu'));
  const s = moSheet({ tieuDe: 'Đổi mật khẩu', noiDung: f });
}

export async function manHVHoSo(vung) {
  const t = S.toi;
  const ds = t.dot || [];
  const cc = await S.db.chuyenCan(t.id, '2000-01-01T00:00:00+07:00', new Date().toISOString()).catch(() => null);
  dat(vung,
    h('h1', { class: 'tieu-de-lon' }, 'Hồ sơ'),
    h('div', { class: 'dau-ho-so' },
      h('div', { class: 'nhan' }, 'Học viên'),
      h('div', { class: 'ten' }, t.ho_ten),
      h('div', { class: 'phu' }, t.ma)),
    cc && cc.tong ? soLieu([
      { so: cc.dung + cc.tre, ten: `Có mặt / ${cc.tong} buổi đã đóng`, lop: 'dung' },
      { so: cc.tre, ten: 'Trễ', lop: 'tre' },
      { so: cc.vang, ten: 'Vắng', lop: cc.vang ? 'vang' : '' }
    ]) : null,
    nhom('Thông tin',
      dong({ tieu: 'Mã học viên', sau: t.ma, muiTen: false }),
      dong({ tieu: 'Email', sau: t.email || '–', muiTen: false }),
      dong({ tieu: 'Tài khoản', sau: t.chi_doc ? 'Chỉ xem' : 'Đang dùng được', muiTen: false })),
    ds.length ? nhom('Đợt đã đăng ký', ds.map(d => dong({
      tieu: d.ten, phu: `${d.ma} · ${khoang(d)}`,
      sau: h('span', { class: 'the-nhan ' + LOP_TT[d.trang_thai] }, TRANG_THAI[d.trang_thai]), href: '#lich/' + d.id
    }))) : rong('Chưa có đợt nào.'),
    h('p', { class: 'chu-nho', style: 'margin-bottom:22px' }, 'Sai thông tin thì nhắn Ban tổ chức đợt sửa, vì danh sách do Ban tổ chức nạp. Chuyên cần chỉ tính các buổi Ban tổ chức đã đóng.'),
    nhom('Tài khoản',
      dong({ tieu: 'Đổi mật khẩu', onclick: doiMatKhau }),
      dong({ tieu: 'Dữ liệu của tôi', phu: 'Thông báo, lời đồng ý, gửi yêu cầu xem, sửa, xóa', onclick: moDuLieuCuaToi }),
      h('button', {
        class: 'dong', type: 'button', style: 'color:var(--vang);font-weight:500',
        onclick: async () => { if (await xacNhan({ tieuDe: 'Đăng xuất?', nut: 'Đăng xuất', nguy: true })) { await S.db.dangXuat(); location.hash = ''; location.reload(); } }
      }, 'Đăng xuất')),
    h('p', { class: 'chu-nho giua-chu' }, 'Thông tin cá nhân chỉ Ban tổ chức đợt và quản trị app xem được.'));
}
