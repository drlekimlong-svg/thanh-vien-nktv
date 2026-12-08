// Biên bản sinh hoạt: nhà trực ghi sau mỗi buổi, cả CLB đọc khi đã chốt (migration 0034).
import { S } from './state.js';
import { h, dat, dong, nhom, soLieu, rong, thu, toast, xacNhan, oNhap, soVN, ngay, gio, ngayGio, namHoc, dauNgay, NHA, tenDep } from './ui.js';

const thanhNho = (tieu, href, nhan) => h('div', { class: 'thanh-nho' }, h('div', { class: 'khoang' }, h('a', { class: 'nut-lui', href, style: 'text-decoration:none' }, nhan)), h('h1', null, tieu), h('div', { class: 'khoang phai' }));
const CHIP = { chot: ['duyet', 'Đã chốt'], nhap: ['cho', 'Nháp'], chua: ['tu_choi', 'Chưa có'] };
const chip = (tt, canViet) => canViet && tt !== 'chot' ? h('span', { class: 'the-nhan cho' }, 'Cần viết') : h('span', { class: 'the-nhan ' + CHIP[tt][0] }, CHIP[tt][1]);
const MUC = [['noi_dung', 'Nội dung chính'], ['ket_luan', 'Kết luận'], ['viec_tiep', 'Việc tiếp theo']];

async function manDanhSach(vung) {
  const nam = namHoc(), ds = await S.db.dsBienBan(nam.tu, nam.den);
  dat(vung, thanhNho('Biên bản sinh hoạt', '#lich', '‹ Lịch'),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, 'Nhà trực ghi sau mỗi buổi, cả CLB đọc khi đã chốt'),
    ds.length ? nhom(null, ds.map(r => dong({
      truoc: dauNgay(r.bat_dau), tieu: r.ten, phu: r.nhom_truc ? 'Trực: ' + r.nhom_truc : 'Chưa có nhà trực',
      sau: chip(r.trang_thai, r.viet_duoc), href: '#lich/bien-ban/' + r.buoi_id
    }))) : rong('Chưa có buổi nào đã diễn ra trong năm học này.'));
}

/** Bản in A4: đen trắng, chỉ nội dung đã lưu. */
function inBienBan(d, bb) {
  const { buoi: b, si_so: si, diem_cong: dc } = d, p = { margin: '0 0 3mm' };
  const muc = MUC.filter(([k]) => bb && bb[k]).map(([k, t]) => h('div', { style: 'margin-bottom:5mm' }, h('h3', { style: 'font-size:12pt;margin:0 0 1.5mm' }, t), h('p', { style: 'white-space:pre-wrap;margin:0' }, bb[k])));
  const the = h('div', { class: 'trang-in', style: 'font:11pt/1.5 "Be Vietnam Pro",Arial,sans-serif;padding:12mm 15mm' },
    h('div', { style: 'font-size:10pt;letter-spacing:.04em' }, 'CLB Ngoại khoa Trưng Vương'),
    h('h1', { style: 'font-size:18pt;margin:2mm 0 4mm' }, 'BIÊN BẢN SINH HOẠT'),
    h('p', { style: p }, h('b', null, b.ten)),
    h('p', { style: p }, ngayGio(b.bat_dau), b.ket_thuc ? ' – ' + gio(b.ket_thuc) : '', b.dia_diem ? ' · ' + b.dia_diem : ''),
    h('p', { style: p }, 'Nhà trực: ' + (b.nhom_truc || '–') + ' · Chủ trì: ' + (b.chu_tri || '–')),
    h('p', { style: p }, h('b', null, 'Sĩ số: '), `có mặt ${si.dung + si.tre}/${si.tong}, trễ ${si.tre}, có phép ${si.phep}, ${b.dong ? 'vắng' : 'chưa điểm danh'} ${si.vang}.`),
    dc.length ? h('div', { style: 'margin-bottom:5mm' }, h('b', null, 'Điểm cộng trong ngày'), dc.map(r => h('div', null, `${r.nha} +${soVN(r.diem, 1)} (${r.cho_ca_nha ? 'cả nhà' : 'cho một bạn'}): ${r.ly_do}`))) : null,
    muc,
    h('p', { style: 'margin-top:8mm;font-size:10pt;border-top:0.3mm solid #000;padding-top:2mm' },
      'Người ghi: ' + (tenDep(bb && (bb.chot_boi_ten || bb.sua_boi_ten)) || '–') + (bb && bb.chot_luc ? ' · Chốt lúc ' + ngayGio(bb.chot_luc) : ' · Bản nháp')));
  document.body.append(the); window.print(); setTimeout(() => the.remove(), 500);
}

async function manChiTiet(vung, id) {
  const d = await S.db.bienBan(id), { buoi: b, si_so: si, diem_cong: dc, viet_duoc: viet } = d, bb = d.bien_ban;
  const lai = () => manChiTiet(vung, id);
  const daBatDau = new Date(b.bat_dau) <= new Date();
  const ghi = bb && (bb.noi_dung || bb.ket_luan || bb.viec_tiep);

  const khung = () => {
    const f = h('form', { onsubmit: (e) => { e.preventDefault(); luu(false); } },
      h('div', { class: 'nhom' },
        oNhap('Nội dung chính', { the: 'textarea', name: 'noi_dung', rows: 8, maxlength: 8000, value: bb ? bb.noi_dung : '', placeholder: 'Các phần đã diễn ra, ai trình bày, ý chính' }),
        oNhap('Kết luận', { the: 'textarea', name: 'ket_luan', rows: 4, maxlength: 4000, value: bb ? bb.ket_luan : '' }),
        oNhap('Việc tiếp theo', { the: 'textarea', name: 'viec_tiep', rows: 4, maxlength: 4000, value: bb ? bb.viec_tiep : '', placeholder: 'Việc gì, ai làm, hạn' })),
      h('p', { class: 'chu-nho', style: 'margin:-6px 4px 14px' }, !bb ? 'Chưa lưu gì.'
        : bb.da_chot ? `Đã chốt lúc ${ngayGio(bb.chot_luc)}${bb.chot_boi_ten ? ' bởi ' + tenDep(bb.chot_boi_ten) : ''}; sửa tiếp vẫn giữ là đã chốt.`
        : `Nháp · lưu lúc ${ngayGio(bb.sua_luc)}`),
      h('div', { class: 'hang-nut' },
        h('button', { class: 'nut phu', type: 'submit' }, bb && bb.da_chot ? 'Lưu thay đổi' : 'Lưu nháp'),
        !bb || !bb.da_chot ? h('button', { class: 'nut', type: 'button', onclick: () => luu(true) }, 'Chốt và đăng cho cả CLB') : null));
    const luu = async (chot) => {
      const x = f.elements, p = { noi_dung: x.noi_dung.value.trim(), ket_luan: x.ket_luan.value.trim(), viec_tiep: x.viec_tiep.value.trim() };
      if (chot && !p.noi_dung) { toast('Ghi nội dung chính trước khi chốt', true); return; }
      if (chot && !await xacNhan({ tieuDe: 'Chốt biên bản?', chu: 'Cả CLB sẽ đọc được biên bản này. Sau khi chốt vẫn sửa được, và biên bản vẫn giữ là đã chốt.', nut: 'Chốt và đăng' })) return;
      if (await thu(() => S.db.luuBienBan(id, p, chot), chot ? 'Đã chốt và đăng' : 'Đã lưu nháp')) lai();
    };
    return f;
  };

  const docMuc = () => MUC.filter(([k]) => bb[k]).map(([k, t]) => nhom(t, h('div', { style: 'padding:12px 16px;white-space:pre-wrap;line-height:1.5;overflow-wrap:anywhere' }, bb[k])));
  const nhaMau = b.nhom_truc && NHA[b.nhom_truc] ? NHA[b.nhom_truc].mau : null;

  dat(vung, thanhNho('Biên bản', '#lich/bien-ban', '‹ Biên bản'),
    h('h2', { style: 'font-size:1.375rem;font-weight:700;letter-spacing:-0.018em;line-height:1.2;margin:8px 0 4px' }, b.ten),
    h('p', { style: 'color:var(--chu-2);margin-bottom:14px' }, ngayGio(b.bat_dau), b.ket_thuc ? ' – ' + gio(b.ket_thuc) : ''),
    nhom(null,
      b.dia_diem ? dong({ tieu: b.dia_diem, phu: 'Địa điểm' }) : null,
      b.nhom_truc ? dong({ tieu: h('span', { style: nhaMau ? `color:${nhaMau}` : null }, b.nhom_truc), phu: 'Nhà trực' }) : null,
      b.chu_tri ? dong({ tieu: b.chu_tri, phu: 'Chủ trì' }) : null),
    h('div', { class: 'nhan-nhom' }, 'Sĩ số'),
    soLieu([
      { so: `${si.dung + si.tre}/${si.tong}`, ten: 'Có mặt' }, { so: si.tre, ten: 'Trễ', lop: 'tre' }, { so: si.phep, ten: 'Có phép', lop: 'phep' },
      { so: si.vang, ten: b.dong ? 'Vắng' : 'Chưa điểm danh', lop: 'vang' }]),
    !b.dong ? h('p', { class: 'chu-nho', style: 'margin:-14px 4px 18px' }, 'Buổi chưa đóng nên số liệu còn thay đổi.') : null,
    dc.length ? nhom('Điểm cộng trong ngày', dc.map(r => dong({ tieu: `${r.nha} +${soVN(r.diem, 1)}`, phu: r.ly_do, sau: r.cho_ca_nha ? 'cả nhà' : 'cho một bạn' }))) : null,
    viet ? (daBatDau ? [h('div', { class: 'nhan-nhom' }, 'Biên bản'), khung()] : h('div', { class: 'bang-tin xanh' }, 'Buổi chưa bắt đầu nên chưa ghi được biên bản.'))
      : bb && bb.da_chot ? [docMuc(), h('p', { class: 'chu-nho', style: 'margin:0 4px 14px' }, 'Người ghi: ' + (tenDep(bb.chot_boi_ten || bb.sua_boi_ten) || '–') + ' · chốt lúc ' + ngayGio(bb.chot_luc))]
      : rong('Nhà trực chưa chốt biên bản buổi này.'),
    (viet && ghi) || (bb && bb.da_chot) ? h('div', { class: 'hang-nut', style: 'margin-top:14px' }, h('button', { class: 'nut phu', type: 'button', onclick: () => inBienBan(d, bb) }, 'In / lưu PDF')) : null,
    null);
}

export async function manBienBan(vung, buoiId) {
  return buoiId ? manChiTiet(vung, buoiId) : manDanhSach(vung);
}
