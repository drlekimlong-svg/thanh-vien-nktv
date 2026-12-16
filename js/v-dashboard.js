// Dashboard của quản trị và Ban cố vấn. Dữ liệu theo quyền hiện có, không lưu vào bộ nhớ trình duyệt.
import { S } from './state.js';
import { h, dat, dong, nhom, bieuTuong, moSheet, rong, dangTai, namHoc, giaTriNgay, ngay, gio, soVN, tenDep, DS_NHA, anhDaiDien } from './ui.js';

const NHOM = ['', ...DS_NHA, 'chua'];
const tenNha = ma => ma === 'chua' ? 'Chưa có nhà' : ma || 'Tất cả các nhà';
const dungNha = (t, ma) => !ma || (ma === 'chua' ? !t.nha : t.nha === ma);
const tong = (ds, cot) => ds.reduce((s, x) => s + Number(x[cot]), 0);
const so = x => x == null ? '—' : soVN(x, 0);
const tyLe = (a, b) => b ? soVN(100 * a / b, 1) + '%' : '—';
const CAC_MUC = { dung: 'Đúng giờ', tre: 'Đi trễ', phep: 'Vắng có phép', vang: 'Vắng không phép' };
const DONG_GOP = { chuyen_de: 'Trình bày chuyên đề', chuong_trinh: 'Tổ chức chương trình', trao_lai: 'Dạy và hướng dẫn', viec: 'Việc CLB đã nghiệm thu' };

function cacKy(nay) {
  const den = giaTriNgay(nay);
  const dauThang = den.slice(0, 8) + '01';
  const truoc = giaTriNgay(Date.parse(dauThang + 'T12:00:00+07:00') - 864e5);
  const nam = namHoc(nay);
  return [
    { ten: 'Năm học ' + nam.nhan, tu: nam.tu.slice(0, 10), den },
    { ten: '30 ngày gần nhất', tu: giaTriNgay(nay - 29 * 864e5), den },
    { ten: 'Tháng này', tu: dauThang, den },
    { ten: 'Tháng trước', tu: truoc.slice(0, 8) + '01', den: truoc }
  ];
}

// Cộng lượt người–buổi, không lấy trung bình các tỷ lệ riêng lẻ.
function chuyenCan(ds) {
  const kq = {};
  for (const cot of ['tong', ...Object.keys(CAC_MUC)]) kq[cot] = tong(ds, cot);
  kq.co = kq.dung + kq.tre;
  return kq;
}

function thongKe(cc, ct, hd) {
  const x = cc && chuyenCan(cc);
  const o = (ten, so, phu, icon) => h('div', { class: 'db-so' },
    h('div', null, bieuTuong(icon), ten), h('strong', null, so), h('p', null, phu || 'Chưa tải được'));
  return h('div', { class: 'db-cac-so' },
    o('Tỷ lệ có mặt', x ? tyLe(x.co, x.tong) : '—', x && (x.tong ? so(x.co) + ' / ' + so(x.tong) + ' lượt' : 'Chưa có lượt tính'), 'bieu_do'),
    o('Thành viên dự', so(cc?.filter(t => Number(t.dung) + Number(t.tre) > 0).length),
      cc && ('Trong ' + so(cc.length) + ' người tính chuyên cần'), 'nguoi'),
    o('Dự chương trình', ct ? so(tong(ct, 'so_buoi')) : '—', ct && ('Lượt dự của ' + so(ct.length) + ' thành viên'), 'lich'),
    o('Đóng góp', so(hd?.length), hd && 'Lượt đóng góp đã xác nhận', 'khien'));
}

function bangChuyenCan(ds, nha, chonNha) {
  const loc = ds.filter(t => dungNha(t, nha)), x = chuyenCan(loc);
  const thanh = d => h('div', { class: 'db-thanh', 'aria-hidden': 'true' },
    Object.keys(CAC_MUC).map(k => h('span', { class: 'db-' + k, style: 'flex-grow:' + d[k] })));
  const tungNha = nh => {
    const t = chuyenCan(ds.filter(r => dungNha(r, nh)));
    if (!t.tong) return null;
    return h('button', { class: 'db-nha', type: 'button', 'aria-pressed': String(nh === nha),
      onclick: () => chonNha(nh === nha ? '' : nh), 'data-nha': nh },
      h('span', null, tenNha(nh)), thanh(t),
      h('span', null, t.co, '/', t.tong), h('strong', null, tyLe(t.co, t.tong)));
  };
  return h('section', { class: 'db-hop' },
    h('h2', null, 'Chuyên cần', nha ? ' · ' + tenNha(nha) : ''),
    x.tong ? thanh(x) : h('p', { class: 'chu-nho' }, 'Chưa có lượt tính chuyên cần trong phạm vi này.'),
    h('div', { class: 'db-chu-thich' }, Object.entries(CAC_MUC).map(([k, ten]) =>
      h('div', null, h('i', { class: 'db-' + k }), ten, h('strong', null, so(x[k]))))),
    h('p', { class: 'chu-nho' }, 'Tính lượt đúng giờ và đi trễ trên tổng lượt của các buổi CLB đã đóng có tính chuyên cần. Tổng lượt bao gồm cả vắng có phép.'),
    ds.length ? h('div', { class: 'db-so-sanh' },
      h('h3', null, 'Tỷ lệ có mặt theo nhà'),
      h('p', { class: 'chu-nho' }, 'Chọn một nhà để lọc số liệu và gợi ý tuyên dương. Chọn lại để bỏ lọc.'),
      NHOM.slice(1).map(tungNha)) : null,
    h('a', { class: 'db-link', href: '#quan-ly/bao-cao' }, 'Xem báo cáo chuyên cần cả năm', ' ›'));
}

// Chỉ là gợi ý để người phụ trách xem xét. Ghép theo mã duy nhất, không suy ra thành tích từ số đơn.
function goiY(cc, ct, hd) {
  const nguoi = new Map();
  const them = (tv, loai, lyDo, phu) => {
    if (!tv?.ma) return;
    if (!nguoi.has(tv.ma)) nguoi.set(tv.ma, { tv, lyDo: [] });
    nguoi.get(tv.ma).lyDo.push({ loai, lyDo, phu });
  };
  for (const t of cc || []) {
    if (Number(t.tong) >= 2 && Number(t.dung) === Number(t.tong))
      them(t, 'cc', 'Đúng giờ ' + t.dung + '/' + t.tong + ' buổi', 'Tất cả buổi tính chuyên cần của thành viên trong kỳ');
  }
  for (const t of ct || []) {
    if (Number(t.so_buoi) >= 2)
      them(t, 'ct', 'Dự ' + t.so_buoi + ' buổi thuộc ' + t.so_chuong_trinh + ' chương trình', t.chuong_trinh);
  }
  for (const a of hd || []) {
    if (DONG_GOP[a.loai]) them(a.thanh_vien, 'hd', DONG_GOP[a.loai], a.ten + ' · ' + ngay(a.ngay + 'T12:00:00+07:00'));
  }
  return [...nguoi.values()].sort((a, b) => a.tv.ho_ten.localeCompare(b.tv.ho_ten, 'vi') || a.tv.ma.localeCompare(b.tv.ma));
}

function tuyenDuong(ds, ky, thieu) {
  const noiDung = h('div', { class: 'db-goi-y' });
  const soNguoi = h('span', { class: 'hn-so', 'aria-live': 'polite' });
  const mo = ({ tv, lyDo }) => moSheet({
    tieuDe: 'Căn cứ đề xuất',
    noiDung: h('div', { class: 'db-can-cu' },
      h('h2', null, tenDep(tv.ho_ten)),
      h('p', { class: 'chu-nho' }, [tv.ma, tv.nha || 'Chưa có nhà', tv.cap].filter(Boolean).join(' · ')),
      h('p', { class: 'chu-nho' }, ky),
      nhom(null, lyDo.map(x => dong({ tieu: x.lyDo, phu: x.phu }))),
      h('p', { class: 'chu-nho' }, 'Cần người phụ trách xem xét trước khi tuyên dương.'))
  });
  let loc = '', het = false;
  const ve = () => {
    const kq = ds.filter(t => !loc || t.lyDo.some(x => x.loai === loc));
    soNguoi.textContent = kq.length;
    const dongGoiY = t => {
      const lyDo = t.lyDo.filter(x => !loc || x.loai === loc);
      return dong({ tieu: tenDep(t.tv.ho_ten), truoc: anhDaiDien(t.tv),
        phu: [t.tv.nha || 'Chưa có nhà', lyDo[0].lyDo, lyDo.length > 1 ? '+' + (lyDo.length - 1) + ' ghi nhận' : ''].filter(Boolean).join(' · '),
        onclick: () => mo(t) });
    };
    dat(noiDung, kq.length ? [
      h('div', { class: 'db-danh-sach' }, (het ? kq : kq.slice(0, 5)).map(dongGoiY)),
      kq.length > 5 ? h('button', { class: 'db-link', type: 'button', onclick: () => {
        het = !het; ve(); noiDung.querySelector(het ? '.dong:nth-child(6)' : '.db-link')?.focus();
      } }, het ? 'Thu gọn' : 'Xem cả ' + kq.length + ' thành viên') : null
    ] : h('p', { class: 'chu-nho', role: 'status' }, 'Chưa có gợi ý theo tiêu chí này.'));
  };
  const locTheo = h('div', { class: 'db-loc', role: 'group', 'aria-label': 'Lọc lý do tuyên dương' },
    [['', 'Tất cả'], ['cc', 'Đúng giờ'], ['ct', 'Tham gia'], ['hd', 'Đóng góp']].map(([ma, ten]) =>
      h('button', { type: 'button', 'aria-pressed': String(!ma), onclick: e => {
        loc = ma; het = false;
        for (const b of locTheo.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        ve();
      } }, ten)));
  ve();
  return h('section', { class: 'db-hop' },
    h('h2', null, bieuTuong('sao'), 'Gợi ý tuyên dương', soNguoi),
    h('p', { class: 'chu-nho' }, 'Chọn tên để xem căn cứ. Danh sách xếp theo tên, chờ người phụ trách xem xét.'),
    thieu ? h('p', { class: 'chu-nho db-canh-bao' }, 'Danh sách tạm thời chỉ dựa trên các báo cáo đã tải được.') : null,
    locTheo, noiDung,
    h('details', { class: 'db-tieu-chi' }, h('summary', null, 'Tiêu chí đề xuất'),
      h('p', null, 'Trong kỳ đã chọn, chỉ cần đáp ứng một trong ba tiêu chí.'),
      h('ul', null,
        h('li', null, 'Đúng giờ ở tất cả các buổi được tính chuyên cần, tối thiểu 2 buổi.'),
        h('li', null, 'Dự từ 2 buổi tập huấn hoặc workshop. Mỗi buổi có điểm danh tính một lượt.'),
        h('li', null, 'Có ít nhất một hoạt động đã xác nhận thuộc nhóm trình bày chuyên đề, tổ chức chương trình, hướng dẫn hoặc việc CLB đã nghiệm thu.')),
      h('p', null, 'Đây là gợi ý nội bộ. Ứng dụng không tự cộng điểm, trao danh hiệu hay đăng thông báo.')));
}

function choXuLy(soCho) {
  return h('section', { class: 'db-cho' },
    h('h2', null, 'Chờ xử lý', h('small', null, 'Toàn CLB · hiện tại')),
    [['Đơn xin nghỉ', 'don'], ['Năng lực', 'xac-nhan'], ['Hoạt động', 'xac-nhan']].map(([ten, ma], i) =>
      h('a', { href: '#quan-ly/' + ma }, ten, h('strong', null, soCho[i]), h('span', { 'aria-hidden': 'true' }, '›'))));
}

function loiTat(muc, nhan) {
  const tieuDe = muc.querySelector('h2');
  tieuDe.tabIndex = -1;
  return h('button', { type: 'button', onclick: () => {
    tieuDe.focus({ preventScroll: true });
    tieuDe.scrollIntoView({ block: 'start' });
  } }, nhan, h('span', { 'aria-hidden': 'true' }, '↓'));
}

export async function manDashboard(vung, thanhNho) {
  if (!S.toi.la_quan_tri || !S.toi.xem_duoc_ten || S.toi.loai !== 'thanh_vien')
    return dat(vung, thanhNho('Dashboard'), rong('Dashboard dành cho quản trị và Ban cố vấn đang hoạt động.'));
  vung.classList.add('db-trang');
  let phien = 0, nha = '';
  const noiDung = h('div'), baoKy = h('p', { class: 'chu-nho' });
  const ky = h('select', { 'aria-label': 'Khoảng thời gian', onchange: tai }, cacKy(Date.now()).map((k, i) => h('option', { value: i }, k.ten)));
  const chon = h('select', { 'aria-label': 'Lọc theo nhà' }, NHOM.map(ma => h('option', { value: ma }, tenNha(ma))));
  const lamMoi = h('button', { class: 'nut-chu', type: 'button', onclick: tai }, 'Làm mới');
  dat(vung, thanhNho('Dashboard', '#quan-ly', 'Công cụ', lamMoi),
    h('div', { class: 'db-dau' }, h('div', null, h('h2', null, 'Tổng quan CLB'), baoKy),
      h('div', { class: 'db-chon' }, ky, chon)), noiDung);
  async function tai() {
    const luot = ++phien;
    chon.disabled = true; lamMoi.disabled = true;
    const cac = cacKy(Date.now());
    ky.options[0].textContent = cac[0].ten;
    const { tu, den } = cac[ky.value];
    const a = tu + 'T00:00:00+07:00', b = den + 'T23:59:59.999+07:00';
    const nhan = ngay(a) + ' – ' + ngay(b);
    baoKy.textContent = nhan;
    dat(noiDung, dangTai());
    const kq = await Promise.allSettled([
      S.db.baoCaoChuyenCan(a, b), S.db.baoCaoThamGiaCt(a, b),
      S.db.dongGopDashboard(tu, den), Promise.all(['don', 'nl', 'hd'].map(k => S.db.demCho(k)))
    ]);
    if (luot !== phien || !vung.isConnected) return;
    const ten = ['chuyên cần', 'tham gia chương trình', 'đóng góp', 'việc chờ xử lý'];
    const loi = ten.filter((_, i) => !Array.isArray(kq[i].value));
    const [cc, ct, hd, cho] = kq.map(k => Array.isArray(k.value) ? k.value : null);
    chon.disabled = false; lamMoi.disabled = false;
    baoKy.textContent = nhan + ' · Cập nhật ' + gio(Date.now());
    function chonNha(ma) {
      nha = ma; chon.value = ma;
      ve();
      choDau(ma);
    }
    function choDau(ma) {
      const dong = [...noiDung.querySelectorAll('.db-nha')].find(e => e.dataset.nha === ma);
      (dong || chon).focus({ preventScroll: true });
    }
    function ve() {
      const c = cc?.filter(t => dungNha(t, nha)), t = ct?.filter(x => dungNha(x, nha));
      const d = hd?.filter(x => x.thanh_vien && dungNha(x.thanh_vien, nha));
      const ds = goiY(c, t, d), deXuat = tuyenDuong(ds, nhan, !c || !t || !d);
      const viec = cho ? choXuLy(cho) : null;
      dat(noiDung,
        loi.length ? h('p', { class: 'db-canh-bao', role: 'status' }, 'Chưa tải được ' + loi.join(', ') + '. Chọn Làm mới để thử lại.') : null,
        thongKe(c, t, d),
        h('div', { class: 'db-loi-tat' },
          loiTat(deXuat, 'Tuyên dương (' + ds.length + ')'), viec ? loiTat(viec, 'Chờ xử lý') : null),
        h('div', { class: 'db-cot' },
          cc ? bangChuyenCan(cc, nha, chonNha) : h('div', { class: 'db-hop' }, 'Chưa có dữ liệu chuyên cần để hiển thị.'),
          deXuat),
        viec);
    }
    chon.onchange = () => { nha = chon.value; ve(); };
    ve();
  }
  await tai();
}
