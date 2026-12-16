// Lịch sinh hoạt và xin nghỉ của thành viên.
import { veNoiDung } from './noi-dung-tb.js';
import { S } from './state.js';
import { h, dat, dong, nhom, moSheet, thu, toast, gio, ngay, ngayGio, namHoc, oNhap, rong, dauNgay, soLieu, xacNhan, bieuTuong, TT_DIEM_DANH, boDau, oTimNhanh } from './ui.js';

// Chung cho hai màn Hôm nay và Lịch. Chỉ ước lượng 3 giờ với buổi không ghi giờ kết thúc.
export function conBuoi(b, nay = Date.now()) {
  const het = b.ket_thuc ? Date.parse(b.ket_thuc) : Date.parse(b.bat_dau) + 3 * 3600e3;
  return !b.dong && het > nay;
}

const TT_DON = { cho: 'Chờ duyệt', duyet: 'Đã duyệt', tu_choi: 'Không duyệt' };
export const nhanDon = (d) => h('span', { class: 'the-nhan ' + d.trang_thai }, TT_DON[d.trang_thai]);

/** Sheet chi tiết một buổi: nội dung, trạng thái của tôi, xin nghỉ. */
export async function suKienBuoi(b, sauKhi) {
  const noiDung = h('div', null, h('div', { class: 'dang-tai' }, 'Đang tải…'));
  const s = moSheet({ tieuDe: 'Buổi sinh hoạt', noiDung });
  // Gửi, hủy đơn xong thì vẽ lại ngay trong khung, có dòng báo ở đầu (anh Long 29/11/2026: các bạn không biết đơn đã gửi chưa).
  const sauViec = async (bao) => {
    // Kết quả trong hộp cũng là trạng thái mới nhất cho danh sách bên ngoài.
    // null = không còn đơn, undefined = đọc lỗi nên danh sách phải hỏi lại.
    let don;
    try { don = await ve(bao); s.than.scrollTop = 0; } catch (_) { s.dong(); toast(bao === 'gui' ? 'Đã gửi đơn xin nghỉ' : 'Đã hủy đơn'); }
    if (sauKhi) sauKhi(don);
  };
  const ve = async (bao) => {
  const [don, lichSu, lichBuoi] = await Promise.all([S.db.donCuaToi(S.toi.id, b.id), S.db.lichSuCuaToi(b.bat_dau, b.bat_dau), S.db.lichCuaBuoi(b.id).catch(() => null)]);
  const toiDon = don.find(d => d.buoi_id === b.id);
  const toi = lichSu.find(x => x.buoi_id === b.id);
  const daQua = new Date(b.bat_dau) < new Date();
  const coMat = toi && (toi.trang_thai === 'dung' || toi.trang_thai === 'tre');

  const nutGui = h('button', { class: 'nut day', type: 'submit' }, 'Gửi đơn');
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const v = form.elements.ly.value.trim();
      if (!v) return;
      nutGui.disabled = true; nutGui.textContent = 'Đang gửi…';
      if (await thu(() => S.db.guiXinNghi(b.id, v))) return sauViec('gui');
      nutGui.disabled = false; nutGui.textContent = 'Gửi đơn';
    }
  },
    h('div', { class: 'nhan-nhom' }, toiDon ? 'Gửi lại đơn' : 'Xin nghỉ buổi này'),
    h('div', { class: 'nhom' }, oNhap('Lý do', { the: 'textarea', name: 'ly', rows: 3, required: true, placeholder: 'Ví dụ: trùng lịch thi', value: toiDon && toiDon.trang_thai === 'tu_choi' ? toiDon.ly_do : '' })),
    daQua ? h('p', { class: 'chu-nho', style: 'margin:-12px 16px 14px' }, 'Buổi đã bắt đầu nên đơn sẽ được ghi là gửi sau giờ.') : null,
    nutGui);

  dat(noiDung,
    bao ? h('div', { class: 'ket-qua-quet ok', role: 'status' },
      h('div', { class: 'tieu' }, bao === 'gui' ? 'Đã gửi đơn xin nghỉ' : 'Đã hủy đơn'),
      h('div', { class: 'phu' }, bao === 'gui' ? 'Đơn đang chờ duyệt. Kết quả hiện ở mục Đơn của tôi bên dưới, ở tab Lịch và trên thẻ buổi ở Hôm nay.' : 'Bạn vẫn gửi lại đơn được nếu cần.')) : null,
    h('h2', { style: 'font-size:1.375rem;font-weight:700;letter-spacing:-0.018em;line-height:1.2;margin-bottom:4px' }, b.ten),
    h('p', { style: 'color:var(--chu-2);margin-bottom:14px' }, ngayGio(b.bat_dau), b.ket_thuc ? ' – ' + gio(b.ket_thuc) : ''),
    nhom(null,
      b.dia_diem ? dong({ tieu: b.dia_diem, phu: 'Địa điểm' }) : null,
      b.nhom_truc ? dong({ tieu: b.nhom_truc, phu: 'Nhóm trực' }) : null,
      b.chu_tri ? dong({ tieu: b.chu_tri, phu: 'Chủ trì' }) : null,
      toi && (coMat || b.dong) ? dong({ tieu: TT_DIEM_DANH[toi.trang_thai] + (toi.tre_phut ? ` ${toi.tre_phut} phút` : ''), phu: 'Điểm danh của tôi' + (toi.luc ? ' · ' + gio(toi.luc) : '') }) : null,
      daQua ? dong({ tieu: 'Biên bản buổi này', onclick: () => { s.dong(); location.hash = '#lich/bien-ban/' + b.id; } }) : null,
      lichBuoi ? dong({ tieu: 'Xem ảnh lịch', onclick: async () => { const { moLich } = await import('./v-soanlich.js'); s.dong(); moLich(lichBuoi, sauKhi); } }) : null),
    b.noi_dung ? h('div', { class: 'nhom', style: 'padding:12px 16px' }, veNoiDung(b.noi_dung)) : null,
    toiDon ? nhom('Đơn của tôi',
      dong({ tieu: toiDon.ly_do, phu: 'Gửi ' + ngayGio(toiDon.gui_luc) + (toiDon.phan_hoi ? ' · Phản hồi: ' + toiDon.phan_hoi : ''), sau: nhanDon(toiDon) }),
      toiDon.trang_thai !== 'duyet' ? h('button', {
        class: 'dong', type: 'button', style: 'color:var(--vang);justify-content:center;font-weight:500',
        onclick: async () => { if (await xacNhan({ tieuDe: 'Hủy đơn này?', nut: 'Hủy đơn', nguy: true })) { if (await thu(() => S.db.huyXinNghi(toiDon.id))) sauViec('huy'); } }
      }, 'Hủy đơn') : null) : null,
    !coMat && (!toiDon || toiDon.trang_thai === 'tu_choi') && !b.dong ? form : null);
  return toiDon ? { buoi_id: b.id, trang_thai: toiDon.trang_thai } : null;
  };
  const tai = () => ve().catch(() => dat(noiDung, rong('Chưa tải được chi tiết buổi sinh hoạt.'),
    h('button', { type: 'button', class: 'nut phu day', onclick: tai }, 'Thử lại')));
  await tai();
}

/* Buổi của chương trình (đợt tập huấn, workshop; migration 0039): hiện xen với buổi CLB, chỉ đọc, không xin nghỉ, không tính điểm nhóm. */
const PHAN_CT = { ly_thuyet: 'Lý thuyết', thuc_hanh: 'Thực hành', luong_gia: 'Lượng giá', khac: 'Khác' };
export const gioCT = (b) => gio(b.bat_dau) + (b.ket_thuc ? ' – ' + gio(b.ket_thuc) : '');
export const daDiemDanhCT = (b) => b.toi_vao ? 'Đã điểm danh ' + gio(b.toi_vao) + (b.toi_ra ? ' · ra ' + gio(b.toi_ra) : '') : null;
export const duocDiemDanhCT = (b) => (b.toi_vai || []).some(v => v === 'truong_ban' || v === 'thu_ky');
export function suKienBuoiCT(b) {
  const daBatDau = new Date(b.bat_dau) <= new Date();
  moSheet({
    tieuDe: 'Buổi của chương trình',
    noiDung: h('div', null,
      h('h2', { style: 'font-size:1.375rem;font-weight:700;letter-spacing:-0.018em;line-height:1.2;margin-bottom:4px' }, b.ten),
      h('p', { style: 'color:var(--chu-2);margin-bottom:14px' }, ngayGio(b.bat_dau), b.ket_thuc ? ' – ' + gio(b.ket_thuc) : ''),
      nhom(null,
        dong({ tieu: b.dot_ten, phu: 'Chương trình · ' + b.dot_ma }),
        b.phan ? dong({ tieu: PHAN_CT[b.phan] || b.phan, phu: 'Phần' }) : null,
        b.dia_diem ? dong({ tieu: b.dia_diem, phu: 'Địa điểm' }) : null,
        daBatDau || b.toi_vao ? dong({ tieu: daDiemDanhCT(b) || 'Chưa điểm danh', phu: 'Điểm danh của tôi' }) : null,
        duocDiemDanhCT(b) ? dong({ tieu: 'Điểm danh buổi này', phu: 'Bạn là ' + (b.toi_vai.includes('truong_ban') ? 'trưởng ban' : 'thư ký') + ' của chương trình', href: `#tap-huan/${b.dot_id}/buoi/${b.id}` }) : null),
      b.noi_dung ? h('div', { class: 'nhom', style: 'padding:12px 16px' }, veNoiDung(b.noi_dung)) : null,
      h('p', { class: 'chu-nho', style: 'margin-top:12px' }, 'Không tính điểm nhóm, không tính chuyên cần. Việc tham gia được ghi nhận để xét danh hiệu cuối năm.'))
  });
}

export async function manLich(vung) {
  const nam = namHoc();
  const [[ds0, don], ct, cc] = await Promise.all([
    S.db.buoiVaDon(nam.tu, nam.den, S.toi.id),
    S.db.buoiChuongTrinh(nam.tu, nam.den).catch(() => []),
    S.db.chuyenCan(S.toi.id, nam.tu, nam.den).catch(() => null)
  ]);
  if (!vung.isConnected) return;
  const ds = ds0.concat(ct).sort((a, b) => Date.parse(a.bat_dau) - Date.parse(b.bat_dau));
  const chuan = s => boDau(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const chiMuc = new Map(ds.map(b => [b.id, chuan([
    b.ten, b.dot_ma, b.dot_ten, b.dia_diem, b.nhom_truc, ngay(b.bat_dau), gioCT(b)
  ].join(' '))]));
  const mapDon = new Map(don.map(d => [d.buoi_id, d]));
  const danhSach = h('div', { class: 'lich-ds' });
  let loai = 'tat-ca', tu = [];
  // Cập nhật tại chỗ để không mất bộ lọc, vị trí trong danh sách sau khi gửi hoặc hủy đơn.
  const hang = b => {
    const tt = h('span', { class: 'lich-don' }, mapDon.has(b.id) ? nhanDon(mapDon.get(b.id)) : null);
    const capNhatDon = async donMoi => {
      try {
        const d = donMoi === undefined ? (await S.db.donCuaToi(S.toi.id, b.id, true))[0] : donMoi;
        if (d) mapDon.set(b.id, d); else mapDon.delete(b.id);
        dat(tt, d ? nhanDon(d) : null);
      } catch (_) { toast('Chưa cập nhật được trạng thái đơn. Mở lại Lịch để kiểm tra.', true); }
    };
    return dong({
      truoc: dauNgay(b.bat_dau), tieu: b.ten,
      phu: [
        h('div', null, [gioCT(b), b.dia_diem, b.nhom_truc ? 'Trực · ' + b.nhom_truc : ''].filter(Boolean).join(' · ')),
        b.dot_id ? h('div', { class: 'lich-ma' }, b.dot_ma, b.toi_vao ? ' · ' + daDiemDanhCT(b) : '') : tt
      ],
      onclick: b.dot_id ? () => suKienBuoiCT(b) : () => suKienBuoi(b, capNhatDon)
    });
  };
  function ve() {
    const nay = Date.now();
    const phuHop = ds.filter(b => (loai === 'tat-ca' || (loai === 'ct') === !!b.dot_id)
      && tu.every(t => chiMuc.get(b.id).includes(t)));
    const dang = [], sap = [], qua = [];
    for (const b of phuHop) {
      if (!conBuoi(b, nay)) qua.push(b);
      else if (Date.parse(b.bat_dau) <= nay) dang.push(b);
      else sap.push(b);
    }
    dat(danhSach,
      dang.length ? nhom('Đang diễn ra', dang.map(hang)) : null,
      sap.length ? nhom('Sắp tới', sap.map(hang)) : null,
      !sap.length && !dang.length && !tu.length ? rong('Chưa có buổi nào sắp tới.') : null,
      qua.length ? nhom('Đã qua · năm học ' + nam.nhan, qua.reverse().map(hang)) : null);
    return tu.length ? (phuHop.length ? `Tìm thấy ${phuHop.length} buổi` : 'Không tìm thấy buổi phù hợp. Hãy đổi từ khóa hoặc bộ lọc.') : '';
  }
  const tim = oTimNhanh('Tìm buổi sinh hoạt', 'Tên buổi, ngày, phòng, nhà trực', giaTri => {
    tu = chuan(giaTri).split(' ').filter(Boolean);
    return ve();
  });
  const loc = ct.length ? h('div', { class: 'tv-loc', role: 'group', 'aria-label': 'Lọc theo loại buổi' },
    [['tat-ca', 'Tất cả'], ['clb', 'CLB'], ['ct', 'Tập huấn']].map(([ma, ten]) =>
      h('button', { type: 'button', 'aria-pressed': String(ma === loai), onclick: e => {
        loai = ma;
        for (const nut of loc.children) nut.setAttribute('aria-pressed', String(nut === e.currentTarget));
        tim.querySelector('[role="status"]').textContent = ve();
      } }, ten))) : null;
  ve();
  const duocSoan = S.toi.lich_moi_nha || S.toi.lich_nha || (S.toi.lich_duoc_giao || []).length;
  const loiTat = h('div', { class: 'lich-lien-ket' },
    duocSoan ? h('a', { class: 'nut', href: '#lich/soan' }, bieuTuong('lich'), 'Soạn lịch') : null,
    h('a', { class: 'nut phu', href: '#lich/kho' }, bieuTuong('don'), 'Kho lịch'),
    h('a', { class: 'nut phu', href: '#lich/diem-nhom' }, bieuTuong('sao'), 'Điểm nhóm'),
    h('a', { class: 'nut phu', href: '#lich/bien-ban' }, bieuTuong('phieu'), 'Biên bản'),
    !S.toi.lich_moi_nha && (S.toi.lich_duoc_giao || []).length ? h('p', { class: 'chu-nho' },
      'Bạn được phân công soạn lịch cho ' + S.toi.lich_duoc_giao.map(p => 'nhà ' + p.nha + (p.den_ngay ? ' (đến hết ' + ngay(p.den_ngay) + ')' : '')).join(', ') + '.') : null);
  vung.classList.add('lich-tv');
  dat(vung, h('h1', { class: 'tieu-de-lon' }, 'Lịch sinh hoạt'),
    h('div', { class: 'lich-khung' },
      h('section', { class: 'lich-chinh', 'aria-label': 'Các buổi sinh hoạt' }, tim, loc, danhSach),
      h('div', { class: 'lich-ben' }, loiTat,
        cc && cc.tong ? h('section', { class: 'lich-chuyen-can' },
          h('h2', null, 'Chuyên cần của tôi'),
          soLieu([
            { so: Math.round((cc.dung + cc.tre) / cc.tong * 100) + '%', ten: `Có mặt ${cc.dung + cc.tre}/${cc.tong}` },
            { so: cc.tre, ten: 'Trễ', lop: 'tre' }, { so: cc.phep, ten: 'Có phép', lop: 'phep' }, { so: cc.vang, ten: 'Vắng', lop: 'vang' }
          ])) : null)));
}
