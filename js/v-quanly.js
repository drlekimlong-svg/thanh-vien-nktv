// Quản lý: thành viên, buổi và điểm danh, đơn xin nghỉ, thông báo, kích hoạt, năng lực, báo cáo. Post-test ở v-qltest.js.
import { S } from './state.js';
import {
  h, dat, dong, nhom, moSheet, thu, toast, bieuTuong, gio, ngay, ngayGio, namHoc, soLieu, rong, dauNgay, oNhap, oChon, oBat, xacNhan,
  DS_NHA, NHA, TT_DIEM_DANH, moTaTV, taiCSV, qrSvg, chuNhatToi, tuNhap, giaTriNgay, giaTriGio
} from './ui.js';
import { soanThongBao, linkThe } from './v-homnay.js';
import { nhanDon } from './v-lich.js';
import { BAC, LOAI_HD, BANG_MINH_HOA } from './v-hoso.js';
import { batMayQuet, docAnh, moAmThanh, kieu, noi, batGiong, datGiong, hangCho, loiTam } from './quet.js';
import { docMa, conHan } from './ma-dong.js';
import { moChieuMa } from './chieu-ma.js';
import { manDsBai, manSoanBai, manThongKeBai } from './v-qltest.js';

export const thanhNho = (tieu, href = '#quan-ly', nhan = 'Công cụ', phai = null) =>
  h('div', { class: 'thanh-nho' }, h('div', { class: 'khoang' }, h('a', { class: 'nut-lui', href, style: 'text-decoration:none' }, '‹ ' + nhan)), h('h1', null, tieu), h('div', { class: 'khoang phai' }, phai));
const icon = (t) => h('div', { class: 'bieu-tuong' }, bieuTuong(t));
/** Nhóm gập được: nhãn bấm để mở hoặc gập danh sách dài trên điện thoại. */
const nhomGap = (nhan, con, mo = true, doi = null) => h('details', { class: 'khoi-gap', open: mo, ontoggle: doi },
  h('summary', { class: 'nhan-nhom' }, nhan), h('div', { class: 'nhom' }, con));

export async function tuyenQuanLy(vung, con) {
  const [a, b, c] = con;
  if (a === 'dashboard') return (await import('./v-dashboard.js')).manDashboard(vung, thanhNho);
  if (a === 'thanh-vien') return manThanhVien(vung);
  if (a === 'buoi' && b) return manMotBuoi(vung, b);
  if (a === 'buoi') return manDsBuoi(vung);
  if (a === 'don') return manDon(vung);
  if (a === 'thong-bao') return manThongBao(vung);
  if (a === 'kich-hoat') return manKichHoat(vung);
  if (a === 'phan-quyen') return manPhanQuyen(vung);
  if (a === 'phan-cong-lich') return manPhanCongLich(vung);
  if (a === 'danh-muc') return manDanhMuc(vung);
  if (a === 'xac-nhan') return manXacNhan(vung);
  if (a === 'bao-cao') return manBaoCao(vung);
  if (a === 'bao-cao-ct') return manBaoCaoCT(vung);
  if (a === 'post-test' && b === 'tk') return manThongKeBai(vung, c);
  if (a === 'post-test' && b) return manSoanBai(vung, b === 'moi' ? null : b);
  if (a === 'post-test') return manDsBai(vung);
  if (a === 'gui-thu') return manGuiThu(vung);
  return manQuanLy(vung);
}

export async function manQuanLy(vung) {
  const qt = S.toi.la_quan_tri, pt = S.toi.la_phu_trach, ad = S.toi.la_admin;
  const [don, nl, hd] = await Promise.all([
    pt ? S.db.demCho('don').catch(() => 0) : 0,
    qt ? S.db.demCho('nl').catch(() => 0) : 0,
    qt ? S.db.demCho('hd').catch(() => 0) : 0
  ]);
  const choXn = nl + hd;
  const so = (n) => n ? h('span', { class: 'so-dem' }, n) : null;
  dat(vung,
    h('h1', { class: 'tieu-de-lon' }, 'Công cụ'),
    nhom('Sinh hoạt',
      dong({ tieu: 'Buổi sinh hoạt và điểm danh', phu: pt ? 'Tạo lịch, quét mã, xem hiện diện' : 'Xem hiện diện từng buổi', truoc: icon('quet'), href: '#quan-ly/buoi' }),
      pt ? dong({ tieu: 'Đơn xin nghỉ', truoc: icon('don'), sau: so(don), href: '#quan-ly/don' }) : null,
      dong({ tieu: 'Báo cáo chuyên cần', truoc: icon('bieu_do'), href: '#quan-ly/bao-cao' }),
      S.toi.xem_duoc_ten || qt ? dong({ tieu: 'Tham gia chương trình', phu: 'Buổi tập huấn, workshop mỗi người đã dự, để xét danh hiệu', truoc: icon('bieu_do'), href: '#quan-ly/bao-cao-ct' }) : null,
      dong({ tieu: 'Điểm nhóm', phu: 'Xếp hạng 6 nhà theo chuyên cần và test đầu giờ', truoc: icon('sao'), href: '#lich/diem-nhom' }),
      qt ? dong({ tieu: 'Phân công soạn lịch', phu: 'Thêm người soạn lịch cho từng nhà', truoc: icon('lich'), href: '#quan-ly/phan-cong-lich' }) : null,
      qt ? dong({ tieu: 'Thông báo', truoc: icon('chuong'), href: '#quan-ly/thong-bao' }) : null),
    nhom('Thành viên',
      dong({ tieu: 'Danh sách thành viên', truoc: icon('nguoi'), href: '#quan-ly/thanh-vien' }),
      ad ? dong({ tieu: 'Phân quyền', phu: 'Ban cố vấn, Senior, Junior, nhóm trưởng, nhóm phó', truoc: icon('khoa'), href: '#quan-ly/phan-quyen' }) : null,
      ad ? dong({ tieu: 'Kích hoạt tài khoản', phu: 'Cấp mã lần đầu, cấp lại khi quên mật khẩu', truoc: icon('chia_khoa'), href: '#quan-ly/kich-hoat' }) : null,
      // Migration 0020: ai đã đồng ý, ai chưa, yêu cầu xem, sửa, xóa dữ liệu.
      ad ? dong({ tieu: 'Dữ liệu cá nhân', phu: 'Lời đồng ý và yêu cầu về dữ liệu', truoc: icon('khien'), href: '#quan-ly/du-lieu' }) : null),
    qt ? nhom('Học tập',
      dong({ tieu: 'Post-test và test đầu giờ', phu: 'Tải đề lên, xem điểm', truoc: icon('test'), href: '#quan-ly/post-test' }),
      dong({ tieu: 'Xác nhận năng lực và hoạt động', truoc: icon('sao'), sau: so(choXn), href: '#quan-ly/xac-nhan' }),
      dong({ tieu: 'Danh mục năng lực', truoc: icon('don'), href: '#quan-ly/danh-muc' })) : null,
    // Tuyển quân vào đây vì tab chỉ hiện khi đang mở; khóa rồi vẫn mở lại và xem lại kết quả được từ dòng này.
    qt ? nhom('Chương trình',
      dong({
        tieu: 'Tuyển quân', truoc: icon('phieu'), href: '#tuyen-quan',
        phu: S.caiDat.tuyen_quan && S.caiDat.tuyen_quan.mo === true ? 'Đang mở · thành viên thấy thẻ Tuyển quân ở màn hình Hôm nay' : 'Đã khóa · xem lại kết quả, bật lại khi cần'
      }),
      dong({ tieu: 'Tập huấn học viên', phu: 'Đợt, danh sách học viên, mã kích hoạt', truoc: icon('nguoi'), href: '#tap-huan' }),
      dong({
        tieu: 'Gửi thư', truoc: icon('chuong'), href: '#quan-ly/gui-thu',
        phu: S.caiDat.thu && S.caiDat.thu.bat === true ? 'Đang bật · app gửi mã kích hoạt cho học viên qua email' : 'Đang tắt · mã kích hoạt do thư ký gửi tay'
      })) : null,
    // Tập huấn không còn là tab riêng khi đã có tab Quản lý (21/11/2026): người điểm danh thuộc Ban tổ chức đợt vào từ đây.
    !qt && S.toi.btc_dot && S.toi.btc_dot.length ? nhom('Chương trình',
      dong({ tieu: 'Tập huấn học viên', phu: 'Đợt bạn thuộc Ban tổ chức', truoc: icon('nguoi'), href: '#tap-huan' })) : null);
}

/* ---------- Gửi thư (migration 0016) ----------

   Khóa API của dịch vụ gửi thư nằm trong secret của Edge Function, không ở đây và không ở
   cơ sở dữ liệu. Màn này chỉ đặt tên, địa chỉ người gửi và công tắc bật tắt — những thứ
   mọi thành viên đăng nhập đều đọc được vì bảng cai_dat mở cho cả nhà. */

async function manGuiThu(vung) {
  if (!S.toi.la_quan_tri) return dat(vung, thanhNho('Gửi thư'), rong('Chỉ quản trị và Ban cố vấn vào được màn hình này.'));
  const lai = () => manGuiThu(vung);
  const cd = Object.assign({ bat: false, ten_nguoi_gui: 'CLB Ngoại Khoa Trưng Vương', dia_chi_gui: '', tra_loi_toi: '', app_url: '' }, S.caiDat.thu || {});
  const [tt, nhatKy] = await Promise.all([
    S.db.guiThu({ viec: 'kiem' }).catch(e => ({ loi: e.message })),
    S.db.dsThuGanDay().catch(() => [])
  ]);
  const sanSang = tt && tt.co_khoa && tt.co_dia_chi;

  const luu = async (moi) => {
    const gt = Object.assign({}, cd, moi);
    if (await thu(() => S.db.datCaiDat('thu', gt), 'Đã lưu')) { S.caiDat.thu = gt; return true; }
    return false;
  };

  const oThu = h('input', { type: 'email', placeholder: 'dia-chi@vi-du.com', 'aria-label': 'Địa chỉ nhận thư thử', class: 'tim', style: 'margin-bottom:10px' });

  dat(vung,
    thanhNho('Gửi thư'),
    h('div', { class: 'bang-tin ' + (sanSang ? 'xanh' : 'vang') },
      !tt || tt.loi ? 'Không hỏi được máy chủ: ' + ((tt && tt.loi) || 'lỗi lạ')
        : sanSang ? 'Đã nối dịch vụ gửi thư. Gửi một thư thử trước khi bật.'
          : !tt.co_khoa ? 'Chưa có khóa API. Đặt hai secret MAILJET_API_KEY và MAILJET_SECRET_KEY cho dự án Supabase rồi mở lại màn hình này.'
            : 'Đã có khóa API nhưng chưa có địa chỉ người gửi. Điền bên dưới, dùng đúng địa chỉ đã xác minh ở Mailjet.'),

    nhom('Trạng thái',
      dong({
        tieu: 'Khóa API', muiTen: false,
        sau: h('span', { class: 'the-nhan ' + (tt && tt.co_khoa ? 'dung' : 'vang') },
          !tt || !tt.co_khoa ? 'Chưa có' : tt.dich_vu === 'mailjet' ? 'Mailjet' : tt.dich_vu === 'brevo' ? 'Brevo' : 'Đã có')
      }),
      dong({ tieu: 'Địa chỉ người gửi', sau: h('span', { class: 'the-nhan ' + (tt && tt.co_dia_chi ? 'dung' : 'vang') }, tt && tt.co_dia_chi ? 'Đã có' : 'Chưa có'), muiTen: false }),
      dong({ tieu: 'Gửi thư tự động', sau: h('span', { class: 'the-nhan ' + (cd.bat ? 'dung' : '') }, cd.bat ? 'Đang bật' : 'Đang tắt'), muiTen: false })),

    h('form', {
      onsubmit: async (e) => {
        e.preventDefault();
        const f = e.target;
        if (await luu({
          ten_nguoi_gui: f.ten.value.trim() || 'CLB Ngoại Khoa Trưng Vương',
          dia_chi_gui: f.dc.value.trim().toLowerCase(),
          tra_loi_toi: f.tl.value.trim().toLowerCase(),
          app_url: f.url.value.trim() || cd.app_url
        })) lai();
      }
    },
      nhom('Người gửi',
        oNhap('Tên hiện trong hộp thư người nhận', { name: 'ten', value: cd.ten_nguoi_gui, maxlength: 80 }),
        oNhap('Địa chỉ gửi (phải là địa chỉ đã xác minh ở Mailjet)', { name: 'dc', type: 'email', value: cd.dia_chi_gui, placeholder: 'clb@vi-du.com' }),
        oNhap('Địa chỉ nhận thư trả lời (để trống thì không nhận)', { name: 'tl', type: 'email', value: cd.tra_loi_toi }),
        oNhap('Địa chỉ app in trong thư', { name: 'url', value: cd.app_url, placeholder: 'https://…' })),
      h('button', { class: 'nut day', type: 'submit', style: 'margin-bottom:22px' }, 'Lưu người gửi')),

    nhom('Thư thử', oThu,
      h('button', {
        class: 'nut phu day', type: 'button', disabled: !sanSang,
        onclick: async (e) => {
          const dc = oThu.value.trim();
          if (!dc) return toast('Điền địa chỉ nhận đã.', true);
          const n = e.currentTarget; const cu = n.textContent;
          n.disabled = true; n.textContent = 'Đang gửi…';
          const r = await thu(() => S.db.guiThu({ viec: 'thu', email: dc }), 'Đã gửi thư thử. Xem cả hộp Spam.');
          n.disabled = false; n.textContent = cu;
          if (r) lai();
        }
      }, 'Gửi thư thử')),
    h('p', { class: 'chu-nho', style: 'margin:-6px 0 22px' }, 'Gửi thư thử chạy được cả khi công tắc đang tắt, để thử xong mới bật.'),

    nhom('Công tắc', oBat('Cho app gửi mã kích hoạt cho học viên qua email', {
      checked: cd.bat === true,
      disabled: !sanSang,
      onchange: async (e) => {
        const bat = e.target.checked;
        if (!await luu({ bat })) { e.target.checked = !bat; return; }
        toast(bat ? 'Đã bật gửi thư' : 'Đã tắt gửi thư');
        lai();
      }
    })),
    h('p', { class: 'chu-nho', style: 'margin:-6px 0 22px' },
      'Tắt thì mọi thứ chạy như cũ: Ban tổ chức cấp mã rồi tự gửi bằng bảng app xuất ra. Bật hay tắt đều không ảnh hưởng tài khoản đã kích hoạt.'),

    nhom('Cách nối dịch vụ gửi thư',
      dong({ tieu: '1. Tạo tài khoản Mailjet', phu: 'mailjet.com, gói miễn phí 200 thư mỗi ngày', muiTen: false }),
      dong({ tieu: '2. Xác minh địa chỉ gửi', phu: 'Account › Sender domains & addresses. Dùng Gmail được, nhưng thư dễ vào Spam hơn tên miền riêng', muiTen: false }),
      dong({ tieu: '3. Tạo khóa API', phu: 'Account › API Key Management, bấm Generate Secret Key, chép cả API Key lẫn Secret Key', muiTen: false }),
      dong({ tieu: '4. Đặt hai secret', phu: 'Supabase › Edge Functions › Secrets, tên MAILJET_API_KEY và MAILJET_SECRET_KEY', muiTen: false }),
      dong({ tieu: '5. Quay lại màn hình này', phu: 'Điền địa chỉ gửi, gửi thư thử, rồi bật công tắc', muiTen: false })),

    nhatKy.length ? nhom('200 thư gần nhất', nhatKy.slice(0, 50).map(x => dong({
      tieu: x.loai === 'thu_thu' ? 'Thư thử' : (x.ho_ten || x.email),
      phu: [x.email, x.ten_dot, ngayGio(x.luc)].filter(Boolean).join(' · '),
      sau: h('span', { class: 'the-nhan ' + (x.trang_thai === 'da_gui' ? 'dung' : 'vang') }, x.trang_thai === 'da_gui' ? 'Đã gửi' : (x.loi || 'Lỗi')),
      muiTen: false
    }))) : null);
}

/* ---------- Thành viên ---------- */
const VAI = { thanh_vien: 'Thành viên', diem_danh: 'Phụ trách điểm danh', quan_tri: 'Quản trị' };
const CHUC_VU = { nhom_truong: 'Nhóm trưởng', nhom_pho: 'Nhóm phó' };
// Bộ lọc nhà ở các danh sách: '' là mọi người, KHONG_NHA là người chưa có nhà (Junior chờ chọn nhà).
const KHONG_NHA = '__khong';
const dungNha = (t, nha) => !nha || (nha === KHONG_NHA ? !t.nha : t.nha === nha);
// Ngày tính điểm nhóm (thanh_vien.vao_nha_tu) cho ô ngày; '-infinity' (đã có nhà từ trước rồi bỏ nhà) hiện là trống.
const ngayVaoNha = (t) => t && /^\d{4}-\d{2}-\d{2}$/.test(t.vao_nha_tu || '') ? t.vao_nha_tu : '';
const nhanChucVu = (t) => t.chuc_vu ? CHUC_VU[t.chuc_vu] + (t.nha ? ' ' + t.nha : '') : null;

function inMaQR(ds) {
  const the = h('div', { class: 'trang-in' }, h('div', { class: 'in-luoi' }, ds.map(t => h('div', { class: 'in-the' }, qrSvg(linkThe(t.khoa_qr)), h('b', null, t.ho_ten), moTaTV(t)))));
  document.body.append(the);
  window.print();
  setTimeout(() => the.remove(), 500);
}

function suaThanhVien(t, sauKhi) {
  const qt = S.toi.la_admin;
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const x = f.elements;
      const ten = x.ten.value.trim();
      if (!ten) { toast('Cần có họ và tên.', true); return; }
      if (x.cv.value && !x.nha.value) { toast('Nhóm trưởng, nhóm phó cần thuộc một nhà. Chọn nhà, hoặc để Chức vụ là Không.', true); return; }
      const o = {
        ho_ten: ten, gen: x.gen.value === '' ? null : Number(x.gen.value), nha: x.nha.value || null, cap: x.cap.value || null,
        hoat_dong: x.hd.checked, ghi_chu: x.ghi.value.trim() || null, vai_tro: x.vai.value, tham_gia_tu: x.tg.value || null,
        chuc_vu: x.nha.value ? x.cv.value || null : null
      };
      // Kurama chỉ đổi mascot. Không ghi đè lựa chọn của quản trị khác khi sửa thông tin riêng.
      if (qt && x.kurama.checked !== !!t?.kurama) o.kurama = x.kurama.checked;
      // Ngày tính điểm nhóm chỉ gửi khi quản trị sửa ô này; để nguyên thì máy chủ tự ghi lúc xếp nhà lần đầu.
      if (x.vnt && x.vnt.value !== ngayVaoNha(t)) o.vao_nha_tu = x.vnt.value || null;
      if (t) {
        // Khi chỉ bật/tắt Kurama, PATCH đúng một cột dù hồ sơ gốc có khoảng trắng hoặc ô trống.
        const chiDoiKurama = 'kurama' in o && x.hd.checked === !!t.hoat_dong &&
          [...new FormData(f)].every(([k, v]) => k === 'kurama' || banDau.get(k) === v);
        const ok = await thu(async () => {
          const ds = await S.db.suaThanhVien(t.id, chiDoiKurama ? { kurama: o.kurama } : o);
          if (Array.isArray(ds) && !ds.length) throw new Error('Không lưu được thành viên. Hãy kiểm tra lại quyền quản trị.');
          if (t.id === S.toi.id) S.toi.kurama = ds?.[0]?.kurama ?? x.kurama.checked;
        }, 'Đã lưu');
        if (ok) { s.dong(); sauKhi(); }
      } else {
        const ma = await thu(async () => {
          const ds = await S.db.dsThanhVien();
          const lon = ds.reduce((m, y) => Math.max(m, Number((y.ma.match(/\d+$/) || [0])[0])), 0);
          return S.db.themThanhVien(Object.assign(o, { ma: 'NKTV-' + String(lon + 1).padStart(3, '0') }));
        }, 'Đã thêm thành viên');
        if (ma) { s.dong(); sauKhi(); }
      }
    }
  },
    h('div', { class: 'nhom' },
      oNhap('Họ và tên', { name: 'ten', value: t ? t.ho_ten : '', required: true, disabled: !qt }),
      oNhap('Generation', { name: 'gen', type: 'number', min: 0, inputmode: 'numeric', value: t ? t.gen : '', disabled: !qt }),
      oChon('Nhà sinh hoạt', [['', 'Chưa có'], ...DS_NHA], t ? t.nha : '', { name: 'nha', disabled: !qt }),
      h('label', { class: 'o o-ngang nha-kurama' },
        h('img', { src: 'img/kurama.webp', alt: '', width: 48, height: 48 }),
        h('span', null, 'Nhà Kurama', h('small', { id: 'goi-y-kurama' }, 'Đổi mascot ở Hôm nay. Giữ nguyên nhà sinh hoạt, điểm và lịch trực.')),
        h('input', { type: 'checkbox', name: 'kurama', checked: !!t?.kurama, disabled: !qt, 'aria-label': 'Nhà Kurama', 'aria-describedby': 'goi-y-kurama' })),
      oChon('Cấp', [['', 'Chưa có'], 'Junior', 'Senior', 'Ban cố vấn'], t ? t.cap : '', { name: 'cap', disabled: !qt }),
      oChon('Chức vụ trong nhà', [['', 'Không'], ...Object.entries(CHUC_VU)], t ? t.chuc_vu || '' : '', { name: 'cv', disabled: !qt }),
      // Không tự tắt hoạt động của chính mình: quyền quản trị xét cờ này, tắt là mất quyền ngay và không còn đường bật lại trong app.
      oBat('Còn hoạt động', { name: 'hd', checked: t ? t.hoat_dong : true, disabled: !qt || !!(t && t.id === S.toi.id) }),
      // Người mới mặc định tính chuyên cần từ hôm nay, để không bị ghi vắng ở các buổi trước khi vào CLB.
      oNhap('Tính chuyên cần từ ngày', { name: 'tg', type: 'date', value: t ? t.tham_gia_tu : giaTriNgay(Date.now()), disabled: !qt }),
      oNhap('Tính điểm nhóm từ ngày', { name: 'vnt', type: 'date', value: ngayVaoNha(t), disabled: !qt }),
      oNhap('Ghi chú', { name: 'ghi', value: t ? t.ghi_chu : '', disabled: !qt })),
    qt ? h('p', { class: 'chu-nhom' }, 'Còn hoạt động: tắt là người này mất mọi quyền trong app (chấm điểm nhà, biên bản, điểm danh, soạn lịch, Ban tổ chức đợt) và không còn bị tính vắng; họ vẫn đăng nhập xem hồ sơ của mình được. Tính chuyên cần từ ngày: để trống là tính từ đầu năm học. Tính điểm nhóm từ ngày: app tự ghi ngày xếp nhà lần đầu (Junior được xếp nhà); sửa được nếu cần, để trống là tính cho nhà mọi buổi.') : null,
    qt ? [h('div', { class: 'nhom' }, oChon('Vai trò trong app', Object.entries(VAI), t ? t.vai_tro : 'thanh_vien', { name: t && t.id === S.toi.id ? null : 'vai', disabled: t && t.id === S.toi.id })),
      t && t.id === S.toi.id ? h('p', { class: 'chu-nhom' }, 'Không tự đổi vai trò và không tự tắt "Còn hoạt động" của chính mình, để app luôn còn người quản trị. Nhờ một quản trị khác làm nếu cần.') : null,
      t && t.id === S.toi.id ? h('input', { type: 'hidden', name: 'vai', value: t.vai_tro }) : null,
      h('button', { class: 'nut day', type: 'submit', style: 'margin-bottom:12px' }, t ? 'Lưu' : 'Thêm thành viên')] : h('input', { type: 'hidden', name: 'vai', value: t ? t.vai_tro : '' }),
    t && qt ? h('div', { class: 'nhom' },
      dong({ tieu: 'Xem hồ sơ năng lực', href: '#ho-so/' + t.id }),
      dong({ tieu: 'In mã QR của người này', onclick: () => inMaQR([t]) }),
      // Người đã ngừng thì không cấp mã: kích hoạt xong là có lại nguyên quyền của cấp cũ. Máy chủ cũng chặn (0040), đây chỉ là ẩn nút cho đỡ bấm.
      !t.hoat_dong ? h('p', { class: 'chu-nhom' }, 'Người này đã ngừng hoạt động nên không cấp mã kích hoạt được. Bật lại "Còn hoạt động" ở trên trước đã.') : null,
      t.hoat_dong ? dong({ tieu: 'Cấp mã kích hoạt', phu: 'Dùng khi kích hoạt lần đầu hoặc quên mật khẩu', onclick: async () => {
        // Hỏi trước nếu người này đã có mã còn hạn (có thể đã in trên phiếu phát tay): cấp lại thì mã cũ hết dùng được.
        const tt = (await S.db.tinhTrangKichHoat().catch(() => [])).find(x => x.thanh_vien_id === t.id);
        if (tt && !tt.da_kich_hoat && tt.ma_con_han && !await xacNhan({ tieuDe: `Cấp lại mã cho ${t.ho_ten}?`, chu: 'Người này đã có mã còn hạn, có thể đã in trên phiếu phát tay. Cấp lại thì mã cũ không dùng được nữa.', nut: 'Cấp lại', nguy: true })) return;
        s.dong();
        const kq = await thu(() => S.db.capMaKichHoat([t.id]));
        if (kq) hienMaKichHoat(kq);
      } }) : null) : null);
  const banDau = new FormData(f);
  const s = moSheet({ tieuDe: t ? t.ma : 'Thành viên mới', noiDung: f });
}

async function manThanhVien(vung) {
  const ds = await S.db.dsThanhVien({ chiTiet: true, inThe: S.toi.la_quan_tri });
  const lai = () => manThanhVien(vung);
  const loc = { tim: '', hd: 'co', nha: '', kurama: false };
  const chuan = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const vungDs = h('div');
  const dem = h('span');
  const tuKhoa = new Map(ds.map(t => [t, chuan(t.ho_ten + ' ' + t.ma + ' gen' + t.gen + ' ' + moTaTV(t) + (t.kurama ? ' kurama' : ''))]));
  const ve = () => {
    const k = chuan(loc.tim);
    const kq = ds.filter(t => (loc.hd === 'tat' || (loc.hd === 'co') === t.hoat_dong) && dungNha(t, loc.nha) && (!loc.kurama || t.kurama) && (!k || tuKhoa.get(t).includes(k)));
    dem.textContent = kq.length + ' người';
    if (!kq.length) return dat(vungDs, rong('Không có ai khớp.'));
    const nhomTV = h('div', { class: 'nhom' });
    let daVe = 0;
    const them = h('button', { class: 'nut phu day', type: 'button', onclick: () => veTiep() });
    const veTiep = () => {
      const trang = kq.slice(daVe, daVe + 100);
      nhomTV.append(...trang.map(t => dong({ tieu: t.ho_ten, phu: [t.ma, moTaTV(t), t.kurama ? 'Kurama' : null, t.chuc_vu ? CHUC_VU[t.chuc_vu] : null, t.ghi_chu].filter(Boolean).join(' · '), onclick: () => suaThanhVien(t, lai) })));
      daVe += trang.length;
      if (daVe >= kq.length) them.remove();
      else them.textContent = 'Xem thêm · còn ' + (kq.length - daVe) + ' người';
    };
    dat(vungDs, nhomTV, them);
    veTiep();
  };
  const vien = (nhan, duoc, bat) => { const n = h('button', { class: 'vien', type: 'button', 'aria-pressed': duoc() ? 'true' : 'false', onclick: () => { bat(); hang.querySelectorAll('.vien').forEach(v => v.__cn()); ve(); } }, nhan); n.__cn = () => n.setAttribute('aria-pressed', duoc() ? 'true' : 'false'); return n; };
  const hang = h('div', { class: 'chon-ngang' },
    vien('Còn hoạt động', () => loc.hd === 'co', () => { loc.hd = 'co'; }), vien('Đã ngừng', () => loc.hd === 'khong', () => { loc.hd = 'khong'; }), vien('Tất cả', () => loc.hd === 'tat', () => { loc.hd = 'tat'; }),
    vien('Kurama', () => loc.kurama, () => { loc.kurama = !loc.kurama; }),
    DS_NHA.map(n => vien(n, () => loc.nha === n, () => { loc.nha = loc.nha === n ? '' : n; })),
    vien('Chưa có nhà', () => loc.nha === KHONG_NHA, () => { loc.nha = loc.nha === KHONG_NHA ? '' : KHONG_NHA; }));
  dat(vung,
    thanhNho('Thành viên', '#quan-ly', 'Công cụ', S.toi.la_admin ? h('button', { class: 'nut-lui', type: 'button', onclick: () => suaThanhVien(null, lai) }, 'Thêm') : null),
    h('input', { class: 'tim', type: 'search', placeholder: 'Tìm tên, mã, gen…', 'aria-label': 'Tìm thành viên', oninput: (e) => { loc.tim = e.target.value; ve(); } }),
    hang,
    h('div', { class: 'nhan-nhom' }, dem, h('span', { style: 'display:flex;gap:6px' },
      S.toi.la_quan_tri ? h('button', { class: 'nut-chu', type: 'button', onclick: () => inMaQR(ds.filter(t => t.hoat_dong)) }, 'In mã QR') : null,
      h('button', { class: 'nut-chu', type: 'button', onclick: () => taiCSV('thanh-vien-nktv.csv', [['Mã thành viên', 'Họ và tên', 'Generation', 'Nhà', 'Cấp', 'Chức vụ', 'Còn hoạt động', 'Ghi chú', 'Vai trò'], ...ds.map(t => [t.ma, t.ho_ten, t.gen, t.nha, t.cap, CHUC_VU[t.chuc_vu] || '', t.hoat_dong ? 'Có' : 'Không', t.ghi_chu, VAI[t.vai_tro]])]) }, 'Xuất CSV'))),
    vungDs);
  ve();
}

/* ---------- Phân quyền (chỉ quản trị, cho tài khoản đã kích hoạt) ---------- */
const QUYEN = [
  ['Quản trị', 'Toàn quyền, kể cả phân quyền, sửa danh sách thành viên và cấp mã kích hoạt.'],
  ['Ban cố vấn', 'Gần đủ quyền quản trị: điểm danh, duyệt đơn, tạo buổi, thông báo, post-test, xác nhận năng lực, soạn lịch cho mọi nhà. Không phân quyền, không sửa danh sách, không cấp mã.'],
  ['Phụ trách điểm danh', 'Điểm danh mọi buổi, duyệt đơn xin nghỉ, tạo buổi, soạn lịch cho mọi nhà.'],
  ['Người được giao điểm danh', 'Quét mã và ghi tay cho đúng buổi được giao, tới khi buổi đóng. Giao ở trang của từng buổi (Công cụ → Buổi sinh hoạt).'],
  ['Nhóm trưởng, nhóm phó', 'Soạn và gửi lịch sinh hoạt cho nhà mình.'],
  ['Người được phân công soạn lịch', 'Soạn và gửi lịch cho nhà được phân công, tới ngày hết hạn nếu có. Phân công ở Công cụ → Phân công soạn lịch.'],
  ['Senior, Junior', 'Chưa có quyền riêng: xem lịch, xin nghỉ, làm bài, cập nhật hồ sơ của mình.']
];

function suaQuyen(t, sauKhi) {
  const ban = t.id === S.toi.id;
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const x = f.elements;
      const o = { cap: x.cap.value || null, chuc_vu: t.nha ? x.cv.value || null : null };
      if (!ban) o.vai_tro = x.vai.value;
      const ok = await thu(() => S.db.suaThanhVien(t.id, o), 'Đã lưu quyền');
      if (ok) { s.dong(); sauKhi(); }
    }
  },
    h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:14px' }, [t.ma, moTaTV(t)].filter(Boolean).join(' · ')),
    h('div', { class: 'nhom' },
      oChon('Cấp', [['', 'Chưa ghi'], 'Junior', 'Senior', 'Ban cố vấn'], t.cap || '', { name: 'cap' }),
      oChon('Chức vụ trong nhà' + (t.nha ? ' ' + t.nha : ''), [['', 'Không'], ...Object.entries(CHUC_VU)], t.chuc_vu || '', { name: 'cv', disabled: !t.nha }),
      oChon('Quyền trong app', Object.entries(VAI), t.vai_tro, { name: ban ? null : 'vai', disabled: ban })),
    !t.nha ? h('p', { class: 'chu-nhom' }, 'Người này chưa thuộc nhà nào nên chưa đặt được nhóm trưởng, nhóm phó. Ghi nhà ở Danh sách thành viên trước.') : null,
    ban ? h('p', { class: 'chu-nhom' }, 'Không tự đổi quyền trong app của chính mình, để app luôn còn người quản trị.') : null,
    h('button', { class: 'nut day', type: 'submit' }, 'Lưu'));
  const s = moSheet({ tieuDe: t.ho_ten, noiDung: f });
}

async function manPhanQuyen(vung) {
  const [ds, tt, pc] = await Promise.all([S.db.dsThanhVien(), S.db.tinhTrangKichHoat(), S.db.dsPhanCongLich().catch(() => [])]);
  const daKH = new Set(tt.filter(x => x.da_kich_hoat).map(x => x.thanh_vien_id));
  const kh = ds.filter(t => daKH.has(t.id));
  const lai = () => manPhanQuyen(vung);
  const soanLich = (t) => { const x = pc.filter(p => p.thanh_vien_id === t.id && conPhanCong(p)).map(p => p.nha); return x.length ? 'Soạn lịch ' + x.join(', ') : null; };
  const hang = (t) => dong({ tieu: t.ho_ten, phu: [t.ma, t.vai_tro !== 'thanh_vien' ? VAI[t.vai_tro] : null, t.cap || 'Chưa ghi cấp', nhanChucVu(t), soanLich(t)].filter(Boolean).join(' · '), onclick: () => suaQuyen(t, lai) });
  const nhomQ = (nhan, loc) => { const x = kh.filter(loc); return x.length ? nhom(`${nhan} · ${x.length}`, x.map(hang)) : null; };
  dat(vung, thanhNho('Phân quyền'),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, `${kh.length} tài khoản đã kích hoạt · chạm vào tên để đổi`),
    nhomQ('Quản trị và phụ trách điểm danh', t => t.vai_tro !== 'thanh_vien'),
    nhomQ('Ban cố vấn', t => t.vai_tro === 'thanh_vien' && t.cap === 'Ban cố vấn'),
    nhomQ('Nhóm trưởng, nhóm phó', t => t.vai_tro === 'thanh_vien' && t.cap !== 'Ban cố vấn' && t.chuc_vu),
    nhomQ('Senior, Junior và chưa ghi cấp', t => t.vai_tro === 'thanh_vien' && t.cap !== 'Ban cố vấn' && !t.chuc_vu),
    !kh.length ? rong('Chưa có tài khoản nào được kích hoạt.') : null,
    nhom('Mỗi vai trò làm được gì', QUYEN.map(([tieu, phu]) => dong({ tieu, phu }))),
    h('p', { class: 'chu-nhom' }, 'Một người có thể vừa là Senior vừa là nhóm trưởng. Người chưa kích hoạt thì đổi ở Danh sách thành viên.'));
}

/* ---------- Phân công soạn lịch (quản trị, Ban cố vấn) ---------- */
// Thêm người soạn lịch cho từng nhà, ngoài nhóm trưởng, nhóm phó. Hết ngày hạn thì quyền tự gỡ.
const conPhanCong = (p) => !p.den_ngay || p.den_ngay >= giaTriNgay(Date.now());

async function manPhanCongLich(vung) {
  const [ds, tt, pc] = await Promise.all([S.db.dsThanhVien(), S.db.tinhTrangKichHoat(), S.db.dsPhanCongLich()]);
  const lai = () => manPhanCongLich(vung);
  const daKH = new Set(tt.filter(x => x.da_kich_hoat).map(x => x.thanh_vien_id));
  const theoId = new Map(ds.map(t => [t.id, t]));
  const chuan = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  // Ai đã soạn được lịch cho mọi nhà thì không cần phân công.
  const moiNha = (t) => t.vai_tro !== 'thanh_vien' || t.cap === 'Ban cố vấn';
  const quanLyNha = (nha) => ds.filter(t => t.nha === nha && t.chuc_vu && !moiNha(t)).map(t => `${t.ho_ten} (${CHUC_VU[t.chuc_vu].toLowerCase()})`);
  const dangGiao = (nha) => pc.filter(p => p.nha === nha && conPhanCong(p) && theoId.has(p.thanh_vien_id));
  const nhanGiao = (p) => theoId.get(p.thanh_vien_id).ho_ten + (p.den_ngay ? ` (đến hết ${ngay(p.den_ngay)})` : '');

  const sua = (nha) => {
    const cu = dangGiao(nha);
    const chon = new Set(cu.map(p => p.thanh_vien_id));
    const ngayCu = [...new Set(cu.map(p => p.den_ngay || ''))];
    const ung = ds.filter(t => daKH.has(t.id) && t.hoat_dong && !moiNha(t) && !(t.chuc_vu && t.nha === nha))
      .sort((x, y) => (chon.has(y.id) - chon.has(x.id)) || ((y.nha === nha) - (x.nha === nha)) || x.ho_ten.localeCompare(y.ho_ten, 'vi'));
    const hang = ung.map(t => {
      const o = oBat(t.ho_ten, { checked: chon.has(t.id), onchange: (e) => { if (e.target.checked) chon.add(t.id); else chon.delete(t.id); } });
      o.dataset.tim = chuan(t.ho_ten + ' ' + t.ma + ' ' + (t.nha || ''));
      o.querySelector('span').append(h('small', { style: 'display:block;color:var(--chu-2);font-size:.8125rem' }, [t.ma, moTaTV(t)].join(' · ')));
      return o;
    });
    const ql = quanLyNha(nha);
    const oNgay = oNhap('Đến hết ngày (để trống nếu chưa định ngày gỡ)', { type: 'date', min: giaTriNgay(Date.now()), value: ngayCu.length === 1 ? ngayCu[0] : '' });
    const s = moSheet({
      tieuDe: 'Soạn lịch nhà ' + nha,
      noiDung: h('div', null,
        h('p', { class: 'chu-nho', style: 'margin-bottom:12px' },
          `Người được chọn soạn và gửi được lịch cho nhà ${nha}, như nhóm trưởng và nhóm phó. `,
          ql.length ? `Nhóm trưởng, nhóm phó hiện có: ${ql.join(', ')}.` : 'Nhà này chưa ghi nhóm trưởng, nhóm phó.',
          ' Ban cố vấn và người phụ trách luôn soạn được nên không có trong danh sách.'),
        h('div', { class: 'nhom' }, oNgay),
        h('input', { class: 'tim', type: 'search', placeholder: 'Tìm tên, mã, nhà…', 'aria-label': 'Tìm người', oninput: (e) => { const k = chuan(e.target.value); hang.forEach(o => { o.hidden = !!k && !o.dataset.tim.includes(k); }); } }),
        h('div', { class: 'nhom' }, hang.length ? hang : rong('Chưa có tài khoản nào để chọn.')),
        h('button', { class: 'nut day', type: 'button', onclick: async () => {
          const den = oNgay.querySelector('input').value || null;
          const ok = await thu(() => S.db.datPhanCongLich(nha, [...chon], den), chon.size ? 'Đã lưu phân công' : 'Đã gỡ phân công');
          if (ok) { s.dong(); lai(); }
        } }, 'Lưu'))
    });
  };

  dat(vung, thanhNho('Phân công soạn lịch'),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, 'Chạm vào nhà để chọn người'),
    nhom(null, DS_NHA.map(nha => {
      const g = dangGiao(nha);
      return dong({
        tieu: nha, phu: g.length ? 'Được phân công: ' + g.map(nhanGiao).join(', ') : 'Chưa phân công thêm ai',
        truoc: h('img', { class: 'anh-nha-nho', src: `img/${NHA[nha].anh}.webp`, alt: '' }), onclick: () => sua(nha)
      });
    })),
    h('p', { class: 'chu-nhom' }, 'Nhóm trưởng, nhóm phó soạn được lịch cho nhà mình; Ban cố vấn và người phụ trách soạn được cho mọi nhà. Phân công ở đây thêm người ngoài các vai trò đó. Hết ngày hạn, quyền tự gỡ.'));
}

/* ---------- Buổi sinh hoạt ---------- */
function suaBuoi(b, sauKhi) {
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const x = f.elements;
      if (!x.ten.value.trim() || !x.ngay.value || !x.gio.value) { toast('Cần có tên, ngày và giờ bắt đầu.', true); return; }
      const o = {
        ten: x.ten.value.trim(), bat_dau: tuNhap(x.ngay.value, x.gio.value), ket_thuc: x.ket.value ? tuNhap(x.ngay.value, x.ket.value) : null,
        dia_diem: x.dd.value.trim() || null, nhom_truc: x.truc.value || null, chu_tri: x.ct.value.trim() || null, noi_dung: x.nd.value.trim() || null,
        tre_sau_phut: Number(x.tre.value) || 0, tinh_chuyen_can: x.cc.checked
      };
      const ok = await thu(async () => {
        if (b) await S.db.suaBuoi(b.id, o);
        else await S.db.themBuoi(Object.assign(o, { tao_boi: S.toi.id }));
        if (!b && x.dang && x.dang.checked) {
          await S.db.themThongBao({ tieu_de: `Lịch: ${o.ten}`, noi_dung: [ngayGio(o.bat_dau), o.dia_diem && 'Địa điểm: ' + o.dia_diem, o.nhom_truc && 'Nhóm trực: ' + o.nhom_truc, o.noi_dung].filter(Boolean).join('\n'), tac_gia: S.toi.id });
        }
      }, b ? 'Đã lưu' : 'Đã tạo buổi');
      if (ok) { s.dong(); sauKhi(); }
    }
  },
    h('div', { class: 'nhom' },
      oNhap('Tên buổi', { name: 'ten', value: b ? b.ten : 'Sinh hoạt hằng tuần', required: true }),
      oNhap('Ngày', { name: 'ngay', type: 'date', value: b ? giaTriNgay(b.bat_dau) : chuNhatToi(), required: true }),
      oNhap('Giờ bắt đầu', { name: 'gio', type: 'time', value: b ? giaTriGio(b.bat_dau) : '14:00', required: true }),
      oNhap('Giờ kết thúc (nếu có)', { name: 'ket', type: 'time', value: b && b.ket_thuc ? giaTriGio(b.ket_thuc) : '' }),
      oNhap('Tính trễ sau bao nhiêu phút', { name: 'tre', type: 'number', min: 0, inputmode: 'numeric', value: b ? b.tre_sau_phut : 10 })),
    h('div', { class: 'nhom' },
      oNhap('Địa điểm', { name: 'dd', value: b ? b.dia_diem : '' }),
      oChon('Nhóm trực', [['', 'Chưa có'], ...DS_NHA], b ? b.nhom_truc : '', { name: 'truc' }),
      oNhap('Chủ trì', { name: 'ct', value: b ? b.chu_tri : '' }),
      oNhap('Nội dung', { the: 'textarea', name: 'nd', value: b ? b.noi_dung : '', rows: 4 })),
    h('div', { class: 'nhom' },
      oBat('Tính vào chuyên cần', { name: 'cc', checked: b ? b.tinh_chuyen_can : true }),
      !b && S.toi.la_quan_tri ? oBat('Đăng thông báo cho mọi người', { name: 'dang', checked: true }) : null),
    h('button', { class: 'nut day', type: 'submit' }, b ? 'Lưu' : 'Tạo buổi'),
    b && S.toi.la_quan_tri ? h('button', {
      class: 'nut nguy day', type: 'button', style: 'margin-top:10px',
      onclick: async () => {
        if (!await xacNhan({ tieuDe: 'Xóa buổi này?', chu: 'Toàn bộ điểm danh và đơn xin nghỉ của buổi sẽ mất, không khôi phục được.', nut: 'Xóa buổi', nguy: true })) return;
        const ok = await thu(() => S.db.xoaBuoi(b.id), 'Đã xóa buổi');
        if (ok) { s.dong(); location.hash = 'quan-ly/buoi'; }
      }
    }, 'Xóa buổi') : null);
  const s = moSheet({ tieuDe: b ? 'Sửa buổi' : 'Buổi mới', noiDung: f });
}

async function manDsBuoi(vung) {
  const nam = namHoc();
  const ds = await S.db.dsBuoi(nam.tu, nam.den);
  const nay = Date.now();
  const lai = () => manDsBuoi(vung);
  const hang = (b) => dong({ truoc: dauNgay(b.bat_dau), tieu: b.ten, phu: gio(b.bat_dau) + (b.nhom_truc ? ' · Trực: ' + b.nhom_truc : '') + (b.dong ? ' · Đã đóng' : ''), href: '#quan-ly/buoi/' + b.id });
  const sap = ds.filter(b => new Date(b.bat_dau).getTime() >= nay - 12 * 3600e3), qua = ds.filter(b => new Date(b.bat_dau).getTime() < nay - 12 * 3600e3).reverse();
  dat(vung,
    thanhNho('Buổi sinh hoạt', '#quan-ly', 'Công cụ', S.toi.la_phu_trach ? h('button', { class: 'nut-lui', type: 'button', onclick: () => suaBuoi(null, lai) }, 'Thêm') : null),
    sap.length ? nhom('Sắp tới', sap.map(hang)) : rong('Chưa có buổi nào sắp tới.'),
    qua.length ? nhom('Đã qua', qua.map(hang)) : null,
    S.toi.la_quan_tri ? [h('div', { class: 'nhom' }, oBat('Chỉ nhận mã đang chạy trên app', { checked: S.caiDat.chi_nhan_ma_dong === true, onchange: async (e) => {
      const v = e.target.checked;
      const ok = await thu(() => S.db.datCaiDat('chi_nhan_ma_dong', v), v ? 'Đã bật: chỉ nhận mã trên app' : 'Đã tắt: nhận cả mã trên thẻ in');
      if (ok) S.caiDat.chi_nhan_ma_dong = v; else e.target.checked = !v;
    } })),
    h('p', { class: 'chu-nhom' }, 'Mã trên app đổi sau mỗi 20 giây nên ảnh chụp gửi cho bạn không dùng được. Khi bật, mã trên thẻ in và ảnh chụp mã không quét được; ai quên điện thoại thì người quét nhìn mặt rồi ghi tay.')] : null);
}

/* Một buổi và máy quét.
   Buổi sinh hoạt CLB: gọi manMotBuoi(vung, id), không truyền tc.
   Buổi của đợt tập huấn: v-dot.js truyền tc để đổi phần khác nhau, còn máy quét,
   hàng chờ khi mất mạng, giọng nói và bảng danh sách dùng chung một bản mã.
   tc = { b, quanLy, diemDanhDuoc, lui, luiNhan, sua, dongBuoi, lai } */
export async function manMotBuoi(vung, id, tc) {
  const b = tc ? tc.b : S.db.motBuoi ? await S.db.motBuoi(id) : (await S.db.dsBuoi()).find(x => x.id === id);
  if (!b) throw new Error('Không tìm thấy buổi này.');
  if (!vung.isConnected) return;
  const pt = tc ? !!tc.quanLy : S.toi.la_phu_trach;
  // Người được giao điểm danh buổi này quét và ghi tay được tới khi buổi đóng.
  const duocGiao = tc ? !!tc.diemDanhDuoc : (S.toi.buoi_diem_danh || []).includes(id);
  const coThe = (pt || duocGiao) && (!b.dong || S.toi.la_quan_tri);
  // Mã động đã tra được trong bảng điểm danh. Chỉ cần danh sách CLB khi dùng mã thẻ hoặc phân công.
  let dsTV;
  const layTV = () => dsTV ||= (S.db.tvDiemDanh ? S.db.tvDiemDanh() : S.db.dsThanhVien())
    .catch(e => { dsTV = null; throw e; });
  let [bang, giao, tv] = await Promise.all([
    S.db.bangDiemDanh(id),
    !tc && S.toi.la_quan_tri ? S.db.nguoiDiemDanh(id).catch(() => []) : [],
    !tc && pt && coThe && S.caiDat.chi_nhan_ma_dong !== true ? layTV() : []
  ]);
  if (!vung.isConnected) return;
  if (giao.some(g => !bang.some(r => r.thanh_vien_id === g.thanh_vien_id))) tv = await layTV();
  if (!vung.isConnected) return;
  const theoKhoa = new Map(tv.map(t => [t.khoa_qr, t]));
  const coGioRa = b.ra_sau_phut !== null && b.ra_sau_phut !== undefined;
  let loc = 'tat', locCap = 'tat', timChu = '';
  const lai = () => (tc ? tc.lai() : manMotBuoi(vung, id));
  // Chia theo cấp (anh Long 24/11/2026): xem nhanh bao nhiêu Junior có mặt, Junior nào vắng.
  // Buổi của đợt (0039): thành viên CLB vào đúng nhóm cấp; học viên (mã HV…) vào nhóm "Học viên"; còn lại là "Khác".
  const CAP = ['Junior', 'Senior', 'Ban cố vấn'], HOC_VIEN = 'Học viên', khac = 'Khác';
  const laHV = (r) => !!tc && /^HV/i.test(r.ma || '');
  const capCua = (r) => laHV(r) ? HOC_VIEN : CAP.includes(r.cap) ? r.cap : khac;
  const dsCap = () => { const co = new Set(bang.map(capCua)); return [...CAP, ...(tc ? [HOC_VIEN] : []), khac].filter(c => co.has(c)); };
  const khopTT = (r, l) => l === 'tat' || (l === 'mat' ? (r.trang_thai === 'dung' || r.trang_thai === 'tre') : r.trang_thai === l);
  const TEN_TT = { mat: 'có mặt', tre: 'trễ', phep: 'có phép', vang: b.dong ? 'vắng' : 'chưa điểm danh' };
  const gap = new Set();

  const chuan = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' '); // \s gồm cả dấu cách không ngắt trong 'Gen 11'
  const nhanTT = (r) => r.trang_thai === 'vang' && !b.dong ? 'chua' : r.trang_thai;
  const dem = () => { const o = { dung: 0, tre: 0, phep: 0, vang: 0 }; bang.forEach(r => { o[r.trang_thai]++; }); return o; };
  const vungSo = h('div'), vungDs = h('div', { class: 'ds-dd' }), vungLocCap = h('div', { class: 'chon-ngang' });
  /* Bảng đếm: hàng là cấp, cột là trạng thái. Chạm một ô để lọc danh sách đúng nhóm đó. */
  const COT = ['mat', 'tre', 'phep', 'vang'];
  const veSo = () => {
    const o = dem(), caps = dsCap();
    demMat.textContent = `Có mặt ${o.dung + o.tre}/${bang.length}`;
    const hangCap = (ten, ma) => {
      const ds = ma === 'tat' ? bang : bang.filter(r => capCua(r) === ma);
      return h('tr', { class: ma === 'tat' ? 'tong' : null },
        h('th', { scope: 'row' }, h('button', { type: 'button', class: loc === 'tat' && locCap === ma ? 'dang' : null, onclick: () => chon(ma, 'tat') }, ten, h('small', null, ds.length))),
        COT.map(c => {
          const n = ds.filter(r => khopTT(r, c)).length;
          return h('td', null, h('button', { type: 'button', class: c + (n ? '' : ' khong') + (loc === c && locCap === ma ? ' dang' : ''), 'aria-label': `${ten}: ${n} ${TEN_TT[c]}`, onclick: () => chon(ma, c) }, String(n)));
        }));
    };
    dat(vungSo, h('table', { class: 'bang-dd' },
      h('thead', null, h('tr', null, h('th', null, ''), COT.map(c => h('th', { scope: 'col' }, { mat: 'Có mặt', tre: 'Trễ', phep: 'Phép', vang: b.dong ? 'Vắng' : 'Chưa' }[c])))),
      h('tbody', null, caps.length > 1 ? caps.map(c => hangCap(c, c)) : null, hangCap(caps.length > 1 ? 'Tổng' : 'Tất cả', 'tat'))),
      coGioRa ? h('p', { class: 'chu-nho giua-chu', style: 'margin:-8px 0 16px' }, `Đã điểm danh ra: ${bang.filter(r => r.ra_luc).length}`) : null);
    dat(vungLocCap, caps.length > 1 ? [['tat', 'Mọi cấp'], ...caps.map(c => [c, c])].map(([ma, ten]) => h('button', { class: 'vien', type: 'button', 'aria-pressed': String(locCap === ma), onclick: () => chon(ma, loc, false) }, ten)) : null);
    vungLocCap.hidden = caps.length < 2;
  };
  const chon = (cap, tt, cuon = true) => {
    locCap = cap; loc = tt;
    vungLocTT.querySelectorAll('.vien').forEach(v => v.setAttribute('aria-pressed', String(v.dataset.ma === tt)));
    veSo(); veDs();
    if (cuon) vungLocTT.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const veDs = () => {
    const k = chuan(timChu);
    // Tìm được cả theo Gen, nhà, cấp (gõ "junior", "gen 12", "chưa có nhà") để ghi tay nhanh cho người mới.
    const kq = bang.filter(r => khopTT(r, loc) && (locCap === 'tat' || capCua(r) === locCap) && (!k || chuan(r.ho_ten + ' ' + r.ma + ' ' + moTaTV(r) + (!tc && !r.nha ? ' chưa có nhà' : '')).includes(k)));
    const caps = dsCap();
    if (!kq.length) return dat(vungDs, rong('Không có ai khớp.'));
    if (locCap !== 'tat' || caps.length < 2) return dat(vungDs, h('div', { class: 'nhom' }, kq.slice(0, 300).map(hangTV)));
    // Xem mọi cấp: mỗi cấp một khối gập được, nhãn ghi số có mặt của cấp đó.
    dat(vungDs, caps.map(c => {
      const ds = kq.filter(r => capCua(r) === c), tong = bang.filter(r => capCua(r) === c);
      if (!ds.length) return null;
      const nhan = loc === 'tat' ? `${c} · có mặt ${tong.filter(r => khopTT(r, 'mat')).length}/${tong.length}` : `${c} · ${ds.length} ${TEN_TT[loc]}`;
      return nhomGap(nhan, ds.map(hangTV), !gap.has(c), (e) => { if (e.currentTarget.open) gap.delete(c); else gap.add(c); });
    }));
  };
  const hangTV = (r) => dong({
      // Cấp đã có ở bảng đếm và nhãn nhóm nên dòng chỉ ghi Gen, nhà.
      tieu: r.ho_ten, phu: [tc ? (moTaTV(r) || r.ma) : moTaTV({ gen: r.gen, nha: r.nha }),
        r.luc && r.cach !== 'bo_sung' ? (coGioRa ? 'vào ' : '') + gio(r.luc) : null,
        r.cach === 'tu_quet' ? 'tự quét' : null,
        coGioRa && r.ra_luc ? 'ra ' + gio(r.ra_luc) : null,
        r.cach === 'bo_sung' ? 'Ghi bổ sung sau buổi' : null,
        r.ly_do && r.trang_thai === 'phep' ? r.ly_do : null].filter(Boolean).join(' · '),
      sau: h('span', { class: 'the-nhan ' + nhanTT(r) }, TT_DIEM_DANH[nhanTT(r)] + (r.tre_phut ? ` ${r.tre_phut}′` : '')),
      onclick: coThe ? () => suaLuot(r) : null, muiTen: false
    });
  const capNhat = () => { veSo(); veDs(); };
  const taiLai = async () => {
    if (!vungSo.isConnected) return;
    bang = await S.db.bangDiemDanh(id);
    if (vungSo.isConnected) capNhat();
  };

  /* Ghi tay, xóa lượt, ghi vắng có phép */
  const suaLuot = (r) => {
    const coMat = r.trang_thai === 'dung' || r.trang_thai === 'tre';
    const s = moSheet({
      tieuDe: r.ho_ten,
      noiDung: h('div', null,
        h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:14px' }, [moTaTV(r) || r.ma, TT_DIEM_DANH[nhanTT(r)]].filter(Boolean).join(' · ')),
        h('div', { class: 'hang-nut', style: 'flex-direction:column' },
          !coMat ? h('button', { class: 'nut', type: 'button', onclick: async () => { const ok = await thu(() => S.db.ghiDiemDanh({ buoi: id, tv: r.thanh_vien_id, luc: new Date(Date.now() + (S.lech || 0)).toISOString(), cach: 'tay' }), 'Đã ghi có mặt'); if (ok) { s.dong(); taiLai(); } } }, 'Ghi có mặt') : null,
          coGioRa && coMat && !r.ra_luc ? h('button', { class: 'nut', type: 'button', onclick: async () => { const ok = await thu(() => S.db.datGioRa(id, r.thanh_vien_id, new Date(Date.now() + (S.lech || 0)).toISOString()), 'Đã ghi giờ ra'); if (ok) { s.dong(); taiLai(); } } }, 'Ghi giờ ra bây giờ') : null,
          coGioRa && r.ra_luc ? h('button', { class: 'nut phu', type: 'button', onclick: async () => { const ok = await thu(() => S.db.datGioRa(id, r.thanh_vien_id, null), 'Đã xóa giờ ra'); if (ok) { s.dong(); taiLai(); } } }, 'Xóa giờ ra ' + gio(r.ra_luc)) : null,
          // Máy chủ chỉ cho người phụ trách ghi vắng có phép (ghi_vang_phep); người chỉ được giao quét thì không thấy nút.
          S.toi.la_phu_trach && r.trang_thai !== 'phep' && !coMat ? h('button', { class: 'nut phu', type: 'button', onclick: () => { s.dong(); ghiPhep(r); } }, 'Ghi vắng có phép') : null,
          coMat ? h('button', { class: 'nut nguy', type: 'button', onclick: async () => { const ok = await thu(() => S.db.xoaDiemDanh(id, r.thanh_vien_id), 'Đã xóa lượt điểm danh'); if (ok) { s.dong(); taiLai(); } } }, 'Xóa lượt điểm danh') : null))
    });
  };
  const ghiPhep = (r) => {
    const f = h('form', { onsubmit: async (e) => { e.preventDefault(); const ok = await thu(() => S.db.ghiVangPhep(id, r.thanh_vien_id, f.elements.ly.value), 'Đã ghi vắng có phép'); if (ok) { s.dong(); taiLai(); } } },
      h('div', { class: 'nhom' }, oNhap('Lý do', { the: 'textarea', name: 'ly', rows: 3 })), h('button', { class: 'nut day', type: 'submit' }, 'Ghi vắng có phép'));
    const s = moSheet({ tieuDe: r.ho_ten, noiDung: f });
  };

  /* Máy quét: kết quả phủ lên khung camera, kèm tiếng và giọng nói, để người quét không phải nhìn xuống dưới */
  const video = h('video', { playsinline: true, muted: true });
  const baoCam = h('div', { class: 'bao' }, 'Bấm “Bật máy quét”, rồi đưa mã điểm danh trên app vào khung.');
  const lop = h('div', { class: 'phu-quet', hidden: true, 'aria-hidden': 'true' });
  const demMat = h('div', { class: 'dem-quet' });
  const ketQua = h('div', { 'aria-live': 'polite' });
  const baoCho = h('div', { class: 'chu-nho giua-chu', style: 'margin-bottom:12px', 'aria-live': 'polite' });
  let tatMay = null, cuoi = { k: '', t: 0 }, henAn = 0, nghiDen = 0;
  const nutCam = h('button', { class: 'nut', type: 'button', onclick: async () => {
    if (tatMay) { tatMay(); tatMay = null; nutCam.textContent = 'Bật máy quét'; baoCam.hidden = false; return; }
    moAmThanh(); baoCam.textContent = 'Đang mở camera…'; baoCam.hidden = false;
    try { tatMay = await batMayQuet(video, nhanMa); baoCam.hidden = true; nutCam.textContent = 'Tắt máy quét'; }
    catch (e) { baoCam.textContent = e.message; }
  } }, 'Bật máy quét');
  const nutGiong = h('button', { class: 'nut-chu', type: 'button', onclick: () => {
    datGiong(!batGiong()); veGiong();
    if (batGiong()) { moAmThanh(); noi('Đã điểm danh'); }
  } });
  const veGiong = () => { nutGiong.textContent = batGiong() ? 'Giọng nói: bật' : 'Giọng nói: tắt'; };
  veGiong();
  const nhapAnh = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: async (e) => {
    const t = e.target.files[0]; e.target.value = ''; if (!t) return;
    moAmThanh();
    const chu = await docAnh(t);
    if (chu) nhanMa(chu, 'anh'); else hienKQ('loi', 'Không đọc được mã trong ảnh', 'Chụp gần hơn, đủ sáng, để mã nằm trọn trong ảnh.', 'Không đọc được');
  } });
  const DAU = { ok: '✓', tre: '✓', roi: '✓', loi: '✕', cho: '…' };
  // loai: ok (đúng giờ, xanh), tre (trễ hoặc cần chú ý, vàng), roi (đã điểm danh trước đó), loi (đỏ), cho (đang kiểm tra)
  const hienKQ = (loai, tieu, phu, cauNoi) => {
    kieu(loai); noi(cauNoi);
    dat(lop, h('div', { class: 'dau' }, DAU[loai]), h('div', { class: 'tieu' }, tieu), phu ? h('div', { class: 'phu' }, phu) : null);
    lop.className = 'phu-quet ' + loai; lop.hidden = false;
    clearTimeout(henAn); henAn = setTimeout(() => { lop.hidden = true; }, loai === 'cho' ? 8000 : loai === 'ok' || loai === 'roi' ? 1600 : 2800);
    if (loai !== 'cho') nghiDen = Date.now() + 900;
    dat(ketQua, h('div', { class: 'ket-qua-quet ' + (loai === 'ok' || loai === 'roi' ? 'ok' : loai === 'loi' ? 'loi' : 'canh') }, h('div', { class: 'tieu' }, tieu), phu ? h('div', { class: 'phu' }, phu) : null));
  };
  const chuQuet = () => S.toi?.id ? (S.demo ? 'thu:' : '') + S.toi.id : null;
  const chu = chuQuet();
  const tuGui = () => !!chu && chu === chuQuet() && coThe && !b.dong && !coGioRa && vungSo.isConnected;
  const capNhatCho = () => {
    const ds = hangCho.doc().filter(x => x.buoi === id && (x.chu === chu || (!x.chu && pt && !S.demo)));
    const kiem = ds.filter(x => !tuGui() || !x.chu || x.coGioRa !== false || x.doiSoat || !x.khoa);
    const cho = ds.length - kiem.length;
    baoCho.hidden = !ds.length;
    const xong = async x => {
      if (!await xacNhan({ tieuDe: 'Đã đối chiếu lượt này?', chu: 'Chỉ bỏ lời nhắc trên máy này. Dữ liệu điểm danh trên máy chủ giữ nguyên.', nut: 'Đã đối chiếu' })) return;
      if (chu === chuQuet() && !hangCho.capNhat(x, false)) toast('Không cập nhật được hàng chờ.', true);
      capNhatCho();
    };
    dat(baoCho,
      cho ? h('button', { class: 'nut-chu', type: 'button', onclick: () => dayHang() },
        cho + ' lượt chưa gửi · Thử gửi lại') : null,
      kiem.length ? h('div', { class: 'bang-tin' },
        h('b', null, kiem.length + ' lượt cần đối chiếu'),
        h('p', null, 'Khi có mạng, tải lại danh sách và kiểm tra giờ vào, giờ ra. Nếu thiếu, ghi tay hoặc nhờ người phụ trách. Không quét lại trước khi kiểm tra.'),
        h('button', { class: 'nut-chu', type: 'button', onclick: () => thu(taiLai) }, 'Tải lại danh sách'),
        kiem.map(x => h('div', null, ngayGio(x.luc), x.doiSoat === 'tu_choi' ? ' · Bị từ chối' : ' · Chưa xác nhận',
          h('button', { class: 'nut-chu', type: 'button', onclick: () => xong(x) }, 'Đã đối chiếu')))) : null);
  };
  const ghiVaoBang = (t, laTre, tre, luc, cach) => {
    const moi = { thanh_vien_id: t.thanh_vien_id || t.id, ma: t.ma, ho_ten: t.ho_ten, gen: t.gen, nha: t.nha, cap: t.cap, trang_thai: laTre ? 'tre' : 'dung', luc, tre_phut: laTre ? tre : null, cach, ly_do: null };
    const r = bang.find(x => x.thanh_vien_id === moi.thanh_vien_id);
    const cu = r ? Object.assign({}, r) : null;
    if (r) Object.assign(r, moi); else bang.push(moi);
    capNhat();
    return () => { const x = bang.findIndex(y => y.thanh_vien_id === moi.thanh_vien_id); if (x < 0 || bang[x].luc !== luc) return; if (cu) Object.assign(bang[x], cu); else bang.splice(x, 1); capNhat(); };
  };
  async function nhanMa(chu, cach = 'qr') {
    if (Date.now() < nghiDen) return;
    if (/^NKTV2\./i.test(String(chu).trim())) return hienKQ('loi', 'Mã chiếu cho học viên', 'Đây là mã trên màn hình chiếu, không phải mã của một người.', 'Không hợp lệ');
    const m = docMa(chu);
    if (!m) return hienKQ('loi', 'Không phải mã của CLB', 'Đưa mã điểm danh trên app vào khung.', 'Không hợp lệ');
    const nay = Date.now(), gioChuan = nay + (S.lech || 0);
    const khoaLap = m.loai === 'dong' ? m.ma : m.khoa;
    if (khoaLap === cuoi.k && nay - cuoi.t < 8000) return; // vẫn đang đưa cùng một mã: im lặng
    cuoi = { k: khoaLap, t: nay };
    let t = null;
    if (m.loai === 'dong') {
      t = bang.find(r => r.ma === m.ma) || null;
      if (!conHan(m.w, gioChuan)) return hienKQ('loi', t ? t.ho_ten : 'Mã đã hết hạn', 'Mã đã hết hạn, có thể là ảnh chụp. Nhờ bạn mở lại mã trên app.', 'Mã hết hạn');
    } else {
      // Giữ tên trên cảnh báo về thẻ in, nhưng chỉ tra khi thật sự gặp mã thẻ.
      if (!tc && pt && !theoKhoa.size) {
        const ds = await layTV().catch(() => []);
        for (const nguoi of ds) theoKhoa.set(nguoi.khoa_qr, nguoi);
      }
      const x = theoKhoa.get(m.khoa);
      t = x ? Object.assign({ thanh_vien_id: x.id }, x) : null;
      if (S.caiDat.chi_nhan_ma_dong === true) return hienKQ('loi', t ? t.ho_ten : 'Mã cố định', 'Mã trên thẻ in hoặc ảnh chụp không dùng để điểm danh. Nhờ bạn mở app → Mã điểm danh của tôi.', 'Mã cũ');
    }
    const khoa = m.loai === 'dong' ? m.chu : m.khoa;
    const luc = new Date(gioChuan).toISOString();
    const tre = Math.ceil((gioChuan - new Date(b.bat_dau).getTime()) / 60000), laTre = tre > b.tre_sau_phut;
    // Hiện luôn giờ vào lớp, để người quét và người được quét cùng thấy lượt này ghi lúc nào.
    const baoXong = (x, tre_, luc_) => x.hoat_dong === false
      ? hienKQ('tre', x.ho_ten, `Vào lớp ${gio(luc_)}. Đã ngừng hoạt động, lượt này vẫn được ghi.`, 'Đã điểm danh')
      : hienKQ(tre_ ? 'tre' : 'ok', x.ho_ten, [tc && x.loai === 'thanh_vien' ? 'Thành viên CLB' : null, moTaTV(x), 'vào lớp ' + gio(luc_), tre_ ? `trễ ${tre_} phút` : 'đúng giờ'].filter(Boolean).join(' · '), tre_ ? 'Đã điểm danh, trễ' : 'Đã điểm danh');
    let hoanTac = null;
    let quetRa = false;
    if (t) {
      const r = bang.find(x => x.thanh_vien_id === t.thanh_vien_id);
      if (r && (r.trang_thai === 'dung' || r.trang_thai === 'tre')) {
        // Buổi không tính giờ ra: quét lại là quét trùng. Buổi có giờ ra: để máy chủ quyết định.
        if (!coGioRa) return hienKQ('roi', r.ho_ten, `Đã điểm danh lúc ${gio(r.luc)}.`, 'Đã điểm danh rồi');
        // Đã có giờ ra rồi vẫn gửi lên: quét lại lần nữa thì máy chủ ghi giờ muộn hơn (0032).
        quetRa = true;
        hienKQ('cho', r.ho_ten, 'Đang ghi giờ ra…', null);
      } else {
        // Biết người này: báo ngay, gửi lên máy chủ phía sau; mất mạng thì lượt nằm trong hàng chờ.
        baoXong(t, laTre ? tre : null, luc);
        hoanTac = ghiVaoBang(t, laTre, tre, luc, cach);
      }
    } else hienKQ('cho', 'Đang kiểm tra…', null, null);
    try {
      const kq = await S.db.ghiDiemDanh({ buoi: id, khoa, luc, cach });
      if (kq?.ok === undefined) throw new Error('Chưa xác nhận được lượt quét.');
      if (kq && kq.ok === false) {
        if (hoanTac) hoanTac();
        return hienKQ('loi', kq.ho_ten || (t && t.ho_ten) || 'Không ghi được', kq.loi, kq.het_han ? 'Mã hết hạn' : kq.ma_cu ? 'Mã cũ' : 'Không hợp lệ');
      }
      // Buổi có giờ ra: quét lần hai ghi giờ ra, hoặc báo còn mấy phút nữa mới được ra.
      if (kq && kq.ok && coGioRa && (kq.ra || kq.con_phut)) {
        const r = bang.find(x => x.thanh_vien_id === kq.id);
        if (r) { r.ra_luc = kq.ra_luc; r.luc = kq.luc; capNhat(); }
        else { ghiVaoBang(kq, !!kq.tre_phut, kq.tre_phut, kq.luc, kq.cach); const x = bang.find(y => y.thanh_vien_id === kq.id); if (x) { x.ra_luc = kq.ra_luc; capNhat(); } }
        if (!kq.ra) return hienKQ('roi', kq.ho_ten, `Đã điểm danh vào lớp lúc ${gio(kq.luc)}.`, 'Đã điểm danh rồi');
        // Giờ ra luôn được ghi. Chưa ở đủ giờ thì báo cho biết chứ không từ chối (0032).
        return kq.du_gio === false
          ? hienKQ('tre', kq.ho_ten, `Vào ${gio(kq.luc)} · ra ${gio(kq.ra_luc)} · còn thiếu ${kq.con_phut} phút mới đủ giờ tính hoàn thành buổi`, 'Đã ghi giờ ra, chưa đủ giờ')
          : hienKQ('ok', kq.ho_ten, `Vào ${gio(kq.luc)} · ra ${gio(kq.ra_luc)}`, 'Đã điểm danh ra');
      }
      if (!t && kq) {
        const r = bang.find(x => x.thanh_vien_id === kq.id);
        if (r && !kq.moi) return hienKQ('roi', kq.ho_ten, `Đã điểm danh lúc ${gio(kq.luc)}.`, 'Đã điểm danh rồi');
        ghiVaoBang(kq, !!kq.tre_phut, kq.tre_phut, kq.luc, kq.cach);
        baoXong(kq, kq.tre_phut, kq.luc);
      }
    } catch (e) {
      if (hoanTac) hoanTac();
      if (!loiTam(e)) return hienKQ('loi', 'Không ghi được', e.message, 'Không ghi được');
      // Khi mất phản hồi, lần gửi trước có thể đã thành công. Quét lặp ở buổi hai chiều
      // có thể biến giờ vào thành giờ ra, chỉ để lại lời nhắc và không lưu mã QR.
      const doiSoat = coGioRa || quetRa || !t || b.dong;
      const luot = { chu, buoi: id, luc, cach, coGioRa };
      if (doiSoat) luot.doiSoat = 'kiem_tra'; else luot.khoa = khoa;
      if (!chu || !hangCho.them(luot)) return hienKQ('loi', 'Không lưu được lượt quét', 'Ghi lại giờ, kiểm tra danh sách khi có mạng và bổ sung nếu thiếu.', 'Cần kiểm tra');
      capNhatCho();
      hienKQ('tre', doiSoat ? 'Cần đối chiếu' : 'Chưa gửi được', doiSoat
        ? 'Kiểm tra trên máy chủ trước khi quét lại.' : 'Đã lưu trên máy này, chờ gửi khi có mạng.', 'Chưa xác nhận');
    }
  }
  let dangDay = false;
  const dayHang = async () => {
    if (dangDay || !tuGui()) return;
    dangDay = true;
    try {
      const xong = await hangCho.day(S.db, chu, id, tuGui);
      if (vungSo.isConnected) capNhatCho();
      if (xong && vungSo.isConnected) await taiLai();
    }
    catch (e) { if (vungSo.isConnected) toast(e.message, true); }
    finally { dangDay = false; }
  };
  window.addEventListener('online', dayHang);
  S.huy.push(() => { clearTimeout(henAn); window.removeEventListener('online', dayHang); });

  const vien = (nhan, ma) => h('button', { class: 'vien', type: 'button', 'data-ma': ma, 'aria-pressed': loc === ma ? 'true' : 'false', onclick: () => chon(locCap, ma, false) }, nhan);
  const vungLocTT = h('div', { class: 'chon-ngang' }, vien('Tất cả', 'tat'), vien('Có mặt', 'mat'), vien('Trễ', 'tre'), vien('Có phép', 'phep'), vien(b.dong ? 'Vắng' : 'Chưa điểm danh', 'vang'));

  /* Giao quyền điểm danh buổi này (quản trị, Ban cố vấn) */
  const giaoQuyen = async () => {
    const [ds, tt] = await Promise.all([layTV(), S.db.tinhTrangKichHoat()]);
    const daKH = new Set(tt.filter(x => x.da_kich_hoat).map(x => x.thanh_vien_id));
    const chon = new Set(giao.map(g => g.thanh_vien_id));
    const ung = ds.filter(t => daKH.has(t.id) && t.hoat_dong).sort((x, y) => (chon.has(y.id) - chon.has(x.id)) || x.ho_ten.localeCompare(y.ho_ten, 'vi'));
    const hang = ung.map(t => { const o = oBat(t.ho_ten, { checked: chon.has(t.id), onchange: (e) => { if (e.target.checked) chon.add(t.id); else chon.delete(t.id); } }); o.dataset.tim = chuan(t.ho_ten + ' ' + t.ma + ' ' + (t.nha || '')); o.querySelector('span').append(h('small', { style: 'display:block;color:var(--chu-2);font-size:.8125rem' }, [t.ma, moTaTV(t)].join(' · '))); return o; });
    const s = moSheet({
      tieuDe: 'Người điểm danh',
      noiDung: h('div', null,
        h('p', { class: 'chu-nho', style: 'margin-bottom:12px' }, `${ngayGio(b.bat_dau)}. Người được chọn quét mã và ghi tay được buổi này tới khi buổi đóng. Ban cố vấn và người phụ trách luôn điểm danh được.`),
        h('input', { class: 'tim', type: 'search', placeholder: 'Tìm tên, mã, nhà…', 'aria-label': 'Tìm người', oninput: (e) => { const k = chuan(e.target.value); hang.forEach(o => { o.hidden = !!k && !o.dataset.tim.includes(k); }); } }),
        h('div', { class: 'nhom' }, hang.length ? hang : rong('Chưa có tài khoản nào được kích hoạt.')),
        h('button', { class: 'nut day', type: 'button', onclick: async () => { const ok = await thu(() => S.db.datNguoiDiemDanh(id, [...chon]), 'Đã lưu người điểm danh'); if (ok) { s.dong(); lai(); } } }, 'Lưu'))
    });
  };
  const tenGiao = giao.map(g => (bang.find(r => r.thanh_vien_id === g.thanh_vien_id) ||
    tv.find(t => t.id === g.thanh_vien_id))?.ho_ten).filter(Boolean);

  dat(vung,
    tc
      ? thanhNho(b.ten, tc.lui, tc.luiNhan, pt ? h('button', { class: 'nut-lui', type: 'button', onclick: tc.sua }, 'Sửa') : null)
      : thanhNho(b.ten, S.toi.xem_duoc_ten ? '#quan-ly/buoi' : '#hom-nay', S.toi.xem_duoc_ten ? 'Buổi' : 'Hôm nay', pt ? h('button', { class: 'nut-lui', type: 'button', onclick: () => suaBuoi(b, lai) }, 'Sửa') : null),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, ngayGio(b.bat_dau), ` · Trễ sau ${b.tre_sau_phut} phút`,
      coGioRa ? ` · Quét lại sau ${b.ra_sau_phut} phút là giờ ra` : '', b.dong ? ' · Đã đóng' : ''),
    tc && coThe && !b.dong && b.phan !== 'luong_gia' ? h('button', { class: 'nut day', type: 'button', style: 'margin-bottom:12px', onclick: () => moChieuMa(b, { khiDong: taiLai }) }, bieuTuong('qr'), 'Chiếu mã cho học viên tự quét') : null,
    vungSo,
    !tc && S.toi.la_quan_tri ? nhom(null,
      dong({ truoc: icon('xuc_xac'), tieu: 'Gọi ngẫu nhiên', phu: 'Một Junior, một Senior hoặc một nhà đang có mặt', href: '#quan-ly/goi/' + id }),
      dong({ tieu: 'Người điểm danh buổi này', phu: tenGiao.length ? tenGiao.join(', ') : 'Chưa giao ai. Ban cố vấn và người phụ trách luôn điểm danh được.', onclick: giaoQuyen })) : null,
    !coThe && pt ? baoCho : null,
    coThe ? h('div', null,
      h('div', { class: 'khung-quet' }, video, h('div', { class: 'ngam' }), baoCam, demMat, lop),
      ketQua, baoCho, nhapAnh,
      h('div', { class: 'hang-nut', style: 'margin-bottom:8px' }, nutCam, h('button', { class: 'nut phu', type: 'button', onclick: () => nhapAnh.click() }, 'Chụp ảnh mã')),
      h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:20px' }, nutGiong, ' · Nhìn mặt người đưa mã trước khi cho qua.')) : null,
    h('input', { class: 'tim', type: 'search', placeholder: 'Tìm tên để xem hoặc ghi tay…', 'aria-label': 'Tìm trong danh sách', oninput: (e) => { timChu = e.target.value; veDs(); } }),
    vungLocTT, vungLocCap,
    vungDs,
    h('div', { class: 'hang-nut', style: 'margin-top:4px' },
      h('button', { class: 'nut phu', type: 'button', onclick: () => taiCSV(`diem-danh-${giaTriNgay(b.bat_dau)}.csv`, [['Mã', 'Họ và tên', 'Generation', 'Nhà', 'Cấp', 'Trạng thái', 'Giờ vào', 'Giờ ra', 'Trễ (phút)', 'Lý do'], ...bang.map(r => [r.ma, r.ho_ten, r.gen, r.nha, r.cap, TT_DIEM_DANH[nhanTT(r)], r.luc ? gio(r.luc) : '', r.ra_luc ? gio(r.ra_luc) : '', r.tre_phut, r.ly_do])]) }, 'Xuất CSV'),
      pt ? h('button', { class: 'nut ' + (b.dong ? 'phu' : ''), type: 'button', disabled: b.dong && !S.toi.la_quan_tri, onclick: async () => {
        if (!b.dong && !await xacNhan({ tieuDe: 'Đóng buổi?', chu: 'Người chưa điểm danh sẽ tính là vắng và buổi được tính vào chuyên cần.', nut: 'Đóng buổi' })) return;
        const ok = await thu(() => (tc ? tc.dongBuoi(!b.dong) : S.db.suaBuoi(id, { dong: !b.dong })), b.dong ? 'Đã mở lại buổi' : 'Đã đóng buổi');
        if (ok) lai();
      } }, b.dong ? 'Mở lại buổi' : 'Đóng buổi') : null));
  capNhat(); capNhatCho(); dayHang();
}

/* ---------- Đơn xin nghỉ ---------- */
// Tải riêng khi mở đơn. Chuyên cần lấy từ điểm danh, không suy ra từ số đơn đã duyệt.
function lichSuNghi(d) {
  const batDau = Date.parse(d.buoi.bat_dau), nam = namHoc(batDau);
  // chuyen_can tính cả hai mốc và tự giới hạn đến hiện tại. Trừ 1 ms để loại buổi đang xét, kể cả khi đã đóng.
  const den = new Date(batDau - 1).toISOString();
  const thongKe = h('section', { class: 'nghi-thong-ke', 'aria-live': 'polite' });
  const lichSu = h('section', { class: 'nghi-lich-su', 'aria-live': 'polite' });
  const chuNho = (chu) => h('p', { class: 'chu-nho' }, chu);
  const tai = async (vung, ten, doc) => {
    dat(vung, chuNho('Đang tải ' + ten + '…'));
    try {
      dat(vung, await doc());
    } catch (_) {
      dat(vung, h('div', { class: 'nghi-loi' }, chuNho('Chưa tải được ' + ten + '.'),
        h('button', { type: 'button', class: 'nut-chu', onclick: () => tai(vung, ten, doc) }, 'Thử lại')));
    }
  };
  tai(thongKe, 'chuyên cần', async () => {
    const cc = await S.db.chuyenCan(d.thanh_vien_id, nam.tu, den);
    if (!cc || ![cc.phep, cc.vang, cc.tong].every(n => Number.isSafeInteger(n) && n >= 0)
        || cc.phep + cc.vang > cc.tong) throw new Error('Chuyên cần chưa đủ dữ liệu');
    return [
      h('h3', null, cc.tong ? `Đã nghỉ ${cc.phep + cc.vang}/${cc.tong} buổi` : 'Chưa có dữ liệu chuyên cần'),
      cc.tong ? h('div', { class: 'nghi-phan-loai' },
        h('span', { class: cc.phep ? 'the-nhan phep' : 'the-nhan' }, cc.phep + ' có phép'),
        h('span', { class: cc.vang ? 'the-nhan vang' : 'the-nhan' }, cc.vang + ' không phép')) : null,
      chuNho(`Năm học ${nam.nhan} · Chỉ xét các buổi trước đã đóng và có tính chuyên cần.`)
    ];
  });
  tai(lichSu, 'các đơn trước', async () => {
    // Danh sách chung giới hạn số đơn đã xử lý. Đọc theo đúng thành viên để không bỏ sót đơn cũ.
    const ds = await S.db.donCuaToi(d.thanh_vien_id);
    if (!Array.isArray(ds)) throw new Error('Thiếu dữ liệu đơn');
    const truoc = ds.filter(x => x.thanh_vien_id === d.thanh_vien_id && x.id !== d.id && x.buoi_id !== d.buoi_id);
    const thieu = truoc.some(x => !Number.isFinite(Date.parse(x.buoi?.bat_dau)));
    const cu = truoc.filter(x => Date.parse(x.buoi?.bat_dau) < batDau)
      .sort((a, b) => Date.parse(b.buoi.bat_dau) - Date.parse(a.buoi.bat_dau));
    const hang = x => h('article', null,
      h('div', { class: 'nghi-ngay' }, h('time', { datetime: x.buoi.bat_dau }, ngay(x.buoi.bat_dau)), nhanDon(x)),
      chuNho(x.buoi.ten), h('p', { class: 'nghi-ly-do' }, x.ly_do || 'Không ghi lý do'));
    return [
      h('h3', null, 'Đơn của các buổi trước', cu.length ? ' · ' + cu.length : ''),
      cu.slice(0, 2).map(hang),
      cu.length > 2 ? h('details', null, h('summary', null, `Xem thêm ${cu.length - 2} đơn`), cu.slice(2).map(hang)) : null,
      thieu ? chuNho('Một số đơn thiếu ngày sinh hoạt nên chưa hiển thị.') : null,
      cu.length ? chuNho('Mọi năm học · Mỗi buổi lưu đơn mới nhất, kể cả đơn ghi hộ. Có điểm danh thì không tính nghỉ.')
        : !thieu ? chuNho('Chưa ghi nhận đơn xin nghỉ nào cho các buổi trước.') : null
    ];
  });
  return h('div', { class: 'nhom nghi-tom-tat' }, thongKe, lichSu);
}

async function manDon(vung) {
  if (!S.toi.la_phu_trach) return dat(vung, thanhNho('Đơn xin nghỉ'), rong('Chỉ người phụ trách được xử lý đơn xin nghỉ.'));
  const lai = () => manDon(vung);
  const ds = await S.db.dsDon();
  const cho = ds.filter(d => d.trang_thai === 'cho'), xong = ds.filter(d => d.trang_thai !== 'cho');
  // Số đơn chờ trên tab Công cụ chỉ tính lúc đăng nhập: cập nhật lại mỗi lần trang này tải.
  S.soCho = cho.length;
  const cham = document.querySelector('#khung-tab .cham');
  if (cham) { if (cho.length) cham.textContent = cho.length; else cham.remove(); }
  const xuLy = (d) => {
    // Bấm xong: khóa hai nút, báo đang gửi; thành công thì đóng khung và tải lại danh sách.
    const bam = async (duyet, nut) => {
      const chu = nut.textContent;
      nutKhong.disabled = nutDuyet.disabled = true; nut.textContent = 'Đang gửi…';
      const ok = await thu(() => S.db.xuLyDon(d.id, duyet, f.elements.ph.value), duyet ? 'Đã duyệt' : 'Đã ghi không duyệt');
      if (ok) { s.dong(); lai(); return; }
      nutKhong.disabled = nutDuyet.disabled = false; nut.textContent = chu;
    };
    const nutKhong = h('button', { class: 'nut nguy', type: 'button', onclick: () => bam(false, nutKhong) }, 'Không duyệt');
    const nutDuyet = h('button', { class: 'nut', type: 'button', onclick: () => bam(true, nutDuyet) }, 'Duyệt');
    const f = h('form', { class: 'nghi-duyet', onsubmit: (e) => e.preventDefault() },
      h('div', { class: 'nhom' },
        dong({ tieu: d.buoi.ten, phu: ngayGio(d.buoi.bat_dau) }),
        dong({ tieu: d.ly_do, phu: 'Gửi ' + ngayGio(d.gui_luc) + (new Date(d.gui_luc) > new Date(d.buoi.bat_dau) ? ' · Sau giờ bắt đầu' : '') })),
      lichSuNghi(d),
      h('div', { class: 'nhom' }, oNhap('Phản hồi (nếu có)', { name: 'ph', value: d.phan_hoi })),
      h('div', { class: 'hang-nut' }, nutKhong, nutDuyet));
    const s = moSheet({ tieuDe: d.thanh_vien.ho_ten, noiDung: f });
  };
  const hang = (d) => dong({ tieu: d.thanh_vien.ho_ten, phu: [moTaTV(d.thanh_vien), d.ly_do].filter(Boolean).join(' · '), sau: nhanDon(d), onclick: () => xuLy(d) });
  // Chia theo buổi (anh Long 24/11/2026). Chờ duyệt: buổi gần nhất lên trước. Đã xử lý: buổi mới nhất lên trước, chỉ mở buổi đầu.
  const theoBuoi = (ds, tang) => {
    const m = new Map();
    ds.forEach(d => { if (!m.has(d.buoi_id)) m.set(d.buoi_id, []); m.get(d.buoi_id).push(d); });
    return [...m.values()].sort((x, y) => (new Date(x[0].buoi.bat_dau) - new Date(y[0].buoi.bat_dau)) * (tang ? 1 : -1));
  };
  const nhan = (g) => `${ngayGio(g[0].buoi.bat_dau)} · ${g[0].buoi.ten} · ${g.length} đơn`;
  dat(vung, thanhNho('Đơn xin nghỉ'),
    cho.length ? [h('h2', { class: 'tieu-muc' }, `Chờ duyệt · ${cho.length}`), theoBuoi(cho, true).map(g => nhomGap(nhan(g), g.map(hang)))] : rong('Không có đơn nào đang chờ.'),
    xong.length ? [h('h2', { class: 'tieu-muc' }, ds.length >= 200 ? 'Đã xử lý gần đây' : 'Đã xử lý'), theoBuoi(xong, false).map((g, i) => nhomGap(nhan(g), g.map(hang), i === 0))] : null);
}

/* ---------- Thông báo ---------- */
async function manThongBao(vung) {
  const lai = () => manThongBao(vung);
  const ds = await S.db.dsThongBao();
  const moTB = (x) => {
    const s = moSheet({
      tieuDe: 'Thông báo', noiDung: h('div', null,
        h('h2', { style: 'font-size:1.25rem;letter-spacing:-0.015em;margin-bottom:4px' }, x.tieu_de),
        h('p', { class: 'chu-nho', style: 'margin-bottom:12px' }, ngayGio(x.dang_luc)),
        h('div', { class: 'noi-dung-tb', style: 'margin-bottom:18px' }, x.noi_dung || ''),
        h('div', { class: 'hang-nut' },
          h('button', { class: 'nut nguy', type: 'button', onclick: async () => { if (await xacNhan({ tieuDe: 'Xóa thông báo?', nut: 'Xóa', nguy: true })) { const ok = await thu(() => S.db.xoaThongBao(x.id), 'Đã xóa'); if (ok) { s.dong(); lai(); } } } }, 'Xóa'),
          h('button', { class: 'nut phu', type: 'button', onclick: () => { s.dong(); soanThongBao(x, lai); } }, 'Sửa')))
    });
  };
  dat(vung, thanhNho('Thông báo', '#quan-ly', 'Công cụ', h('button', { class: 'nut-lui', type: 'button', onclick: () => soanThongBao(null, lai) }, 'Thêm')),
    ds.length ? h('div', { class: 'nhom' }, ds.map(x => dong({ tieu: x.tieu_de, phu: ngayGio(x.dang_luc) + (x.ghim ? ' · Đã ghim' : ''), onclick: () => moTB(x) }))) : rong('Chưa có thông báo nào.'));
}

/* ---------- Kích hoạt ---------- */
function hienMaKichHoat(ds) {
  if (!ds || !ds.length) return;
  const inPhieu = () => {
    const the = h('div', { class: 'trang-in' }, h('div', { class: 'in-luoi', style: 'grid-template-columns:repeat(2,1fr)' }, ds.map(d => h('div', { class: 'in-phieu' },
      h('b', null, d.ho_ten), h('br'), 'Mã thành viên: ', h('span', { class: 'ma' }, d.ma), h('br'), 'Mã kích hoạt: ', h('span', { class: 'ma' }, d.ma_kich_hoat), h('br'),
      window.NKTV_CONFIG.appUrl, h('br'), 'Mở trang, chọn kích hoạt bằng mã, tự đặt mật khẩu. Mã dùng một lần, hết hạn sau 30 ngày.'))));
    document.body.append(the); window.print(); setTimeout(() => the.remove(), 500);
  };
  moSheet({
    tieuDe: `Mã kích hoạt · ${ds.length} người`,
    noiDung: h('div', null,
      h('div', { class: 'bang-tin' }, 'Mã chỉ hiện một lần này. In phiếu hoặc tải tệp ngay, rồi đưa riêng cho từng người.'),
      h('div', { class: 'hang-nut', style: 'margin-bottom:16px' },
        h('button', { class: 'nut phu', type: 'button', onclick: inPhieu }, 'In phiếu'),
        h('button', { class: 'nut phu', type: 'button', onclick: () => taiCSV('ma-kich-hoat.csv', [['Mã thành viên', 'Họ và tên', 'Mã kích hoạt'], ...ds.map(d => [d.ma, d.ho_ten, d.ma_kich_hoat])]) }, 'Tải CSV')),
      h('div', { class: 'nhom' }, ds.map(d => dong({ tieu: d.ho_ten, phu: d.ma, sau: h('span', { style: 'font:600 0.9375rem ui-monospace,Menlo,Consolas,monospace;letter-spacing:.03em;color:var(--chu)' }, d.ma_kich_hoat) }))))
  });
}

async function manKichHoat(vung) {
  const [ds, tt] = await Promise.all([S.db.dsThanhVien(), S.db.tinhTrangKichHoat()]);
  const m = new Map(tt.map(x => [x.thanh_vien_id, x]));
  const lai = () => manKichHoat(vung);
  const hd = ds.filter(t => t.hoat_dong);
  const daCo = hd.filter(t => m.get(t.id) && m.get(t.id).da_kich_hoat);
  const chua = hd.filter(t => !m.get(t.id) || !m.get(t.id).da_kich_hoat);
  const chuaCapMa = chua.filter(t => !m.get(t.id) || !m.get(t.id).ma_con_han);
  dat(vung, thanhNho('Kích hoạt tài khoản'),
    soLieu([{ so: daCo.length, ten: 'Đã kích hoạt', lop: 'dung' }, { so: chua.length - chuaCapMa.length, ten: 'Đã cấp mã, chưa dùng', lop: 'tre' }, { so: chuaCapMa.length, ten: 'Chưa cấp mã' }]),
    chuaCapMa.length ? h('button', { class: 'nut day', type: 'button', style: 'margin-bottom:22px', onclick: async () => {
      if (!await xacNhan({ tieuDe: `Cấp mã cho ${chuaCapMa.length} người?`, chu: 'Mã chỉ hiện một lần ngay sau bước này.', nut: 'Cấp mã' })) return;
      const kq = await thu(() => S.db.capMaKichHoat(chuaCapMa.map(t => t.id)));
      if (kq) { await lai(); hienMaKichHoat(kq); }
    } }, `Cấp mã cho ${chuaCapMa.length} người chưa có`) : null,
    chua.length ? nhom('Chưa kích hoạt', h('div', null, chua.map(t => {
      // Mã còn hạn có thể đã in trên phiếu phát cho người đó: cấp lại thì mã cũ hết dùng được, nên phải hỏi trước.
      const conMa = !!(m.get(t.id) && m.get(t.id).ma_con_han);
      return dong({
        tieu: t.ho_ten, phu: [t.ma, moTaTV(t), conMa ? 'Đã cấp mã' : 'Chưa cấp mã'].filter(Boolean).join(' · '),
        sau: conMa ? 'Cấp lại' : 'Cấp mã', onclick: async () => {
          if (conMa && !await xacNhan({ tieuDe: `Cấp lại mã cho ${t.ho_ten}?`, chu: 'Người này đã có mã còn hạn, có thể đã in trên phiếu phát tay. Cấp lại thì mã cũ không dùng được nữa.', nut: 'Cấp lại', nguy: true })) return;
          const kq = await thu(() => S.db.capMaKichHoat([t.id])); if (kq) { await lai(); hienMaKichHoat(kq); }
        }
      });
    }))) : null,
    daCo.length ? nhom('Đã kích hoạt · chạm để cấp lại khi quên mật khẩu', h('div', null, daCo.map(t => dong({
      tieu: t.ho_ten, phu: t.ma,
      onclick: async () => { if (!await xacNhan({ tieuDe: `Cấp lại mã cho ${t.ho_ten}?`, chu: 'Mật khẩu cũ vẫn dùng được cho đến khi người này đặt mật khẩu mới bằng mã.', nut: 'Cấp lại' })) return; const kq = await thu(() => S.db.capMaKichHoat([t.id])); if (kq) { await lai(); hienMaKichHoat(kq); } }
    })))) : null);
}

/* ---------- Danh mục và xác nhận năng lực ---------- */
function suaNangLuc(x, sauKhi) {
  const f = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const v = f.elements;
      if (!v.ten.value.trim()) return;
      const o = { nhom: v.nhom.value, ten: v.ten.value.trim(), mo_ta: v.mt.value.trim() || null, dang_dung: v.dd.checked, thu_tu: Number(v.tt.value) || 0 };
      const ok = await thu(() => x ? S.db.suaNangLuc(x.id, o) : S.db.themNangLuc(o), 'Đã lưu');
      if (ok) { s.dong(); sauKhi(); }
    }
  },
    h('div', { class: 'nhom' },
      oNhap('Tên năng lực', { name: 'ten', value: x ? x.ten : '', required: true }),
      oChon('Nhóm', [['A', 'A · Năng lực cốt lõi'], ['B', 'B · Kỹ năng chuyên môn CLB']], x ? x.nhom : 'B', { name: 'nhom' }),
      oNhap('Mô tả các bậc', { the: 'textarea', name: 'mt', value: x ? x.mo_ta : '', rows: 4 }),
      oNhap('Thứ tự', { name: 'tt', type: 'number', value: x ? x.thu_tu : 100, inputmode: 'numeric' }),
      oBat('Đang dùng', { name: 'dd', checked: x ? x.dang_dung : true })),
    h('button', { class: 'nut day', type: 'submit' }, 'Lưu'));
  const s = moSheet({ tieuDe: x ? 'Sửa năng lực' : 'Năng lực mới', noiDung: f });
}

async function manDanhMuc(vung) {
  const ds = await S.db.dsNangLuc();
  const lai = async () => { S.caiDat = await S.db.caiDat(); manDanhMuc(vung); };
  dat(vung, thanhNho('Danh mục năng lực', '#quan-ly', 'Công cụ', h('button', { class: 'nut-lui', type: 'button', onclick: () => suaNangLuc(null, lai) }, 'Thêm')),
    BANG_MINH_HOA(),
    h('div', { class: 'nhom' }, oBat('Đã được Ban chủ nhiệm duyệt', { checked: S.caiDat.danh_muc_da_duyet === true, onchange: async (e) => { const v = e.target.checked; const ok = await thu(() => S.db.datCaiDat('danh_muc_da_duyet', v), 'Đã lưu'); if (ok) lai(); } })),
    ['A', 'B'].map(n => nhom(n === 'A' ? 'A · Năng lực cốt lõi' : 'B · Kỹ năng chuyên môn CLB', ds.filter(x => x.nhom === n).map(x => dong({ tieu: x.ten, phu: x.dang_dung ? x.mo_ta : 'Đã tắt', onclick: () => suaNangLuc(x, lai) })))));
}

async function manXacNhan(vung) {
  const lai = () => manXacNhan(vung);
  const [nl, hd] = await Promise.all([S.db.nangLucCho(), S.db.hoatDongCho()]);
  const xlNl = (x) => {
    const f = h('form', { onsubmit: (e) => e.preventDefault() },
      h('div', { class: 'nhom' },
        dong({ tieu: x.nang_luc.ten, phu: 'Bậc ' + BAC[x.bac - 1] }),
        dong({ tieu: x.minh_chung || '(không ghi)', phu: 'Minh chứng · gửi ' + ngay(x.gui_luc) }),
        x.lien_ket ? dong({ tieu: 'Mở minh chứng', href: x.lien_ket, target: '_blank' }) : null),
      h('div', { class: 'nhom' }, oNhap('Ngày đạt', { name: 'ng', type: 'date', value: giaTriNgay(Date.now()) }), oNhap('Phản hồi (nếu có)', { name: 'ph' })),
      h('div', { class: 'hang-nut' },
        h('button', { class: 'nut nguy', type: 'button', onclick: async () => { const ok = await thu(() => S.db.xuLyNangLuc(x.id, false, null, f.elements.ph.value), 'Đã ghi chưa xác nhận'); if (ok) { s.dong(); lai(); } } }, 'Chưa đạt'),
        h('button', { class: 'nut', type: 'button', onclick: async () => { const ok = await thu(() => S.db.xuLyNangLuc(x.id, true, f.elements.ng.value, f.elements.ph.value), 'Đã xác nhận'); if (ok) { s.dong(); lai(); } } }, 'Xác nhận đạt')));
    const s = moSheet({ tieuDe: x.thanh_vien.ho_ten, noiDung: f });
  };
  const xlHd = (x) => {
    const f = h('form', { onsubmit: (e) => e.preventDefault() },
      h('div', { class: 'nhom' },
        dong({ tieu: x.ten, phu: LOAI_HD[x.loai] + ' · ' + ngay(x.ngay) + (x.so_gio ? ` · ${x.so_gio} giờ` : '') }),
        x.lien_ket ? dong({ tieu: 'Mở minh chứng', href: x.lien_ket, target: '_blank' }) : null),
      h('div', { class: 'nhom' }, oNhap('Phản hồi (nếu có)', { name: 'ph' })),
      h('div', { class: 'hang-nut' },
        h('button', { class: 'nut nguy', type: 'button', onclick: async () => { const ok = await thu(() => S.db.xuLyHoatDong(x.id, false, f.elements.ph.value), 'Đã ghi không xác nhận'); if (ok) { s.dong(); lai(); } } }, 'Không xác nhận'),
        h('button', { class: 'nut', type: 'button', onclick: async () => { const ok = await thu(() => S.db.xuLyHoatDong(x.id, true, f.elements.ph.value), 'Đã xác nhận'); if (ok) { s.dong(); lai(); } } }, 'Xác nhận')));
    const s = moSheet({ tieuDe: x.thanh_vien.ho_ten, noiDung: f });
  };
  dat(vung, thanhNho('Xác nhận'),
    nl.length ? nhom(`Năng lực · ${nl.length}`, nl.map(x => dong({ tieu: x.thanh_vien.ho_ten, phu: `${x.nang_luc.ten} · ${BAC[x.bac - 1]}`, onclick: () => xlNl(x) }))) : null,
    hd.length ? nhom(`Hoạt động · ${hd.length}`, hd.map(x => dong({ tieu: x.thanh_vien.ho_ten, phu: `${x.ten} · ${LOAI_HD[x.loai]}`, onclick: () => xlHd(x) }))) : null,
    !nl.length && !hd.length ? rong('Không có gì đang chờ xác nhận.') : null);
}

/* ---------- Tham gia chương trình (migration 0039): buổi tập huấn, workshop, ghi nhận để xét danh hiệu, không tính chuyên cần ---------- */
async function manBaoCaoCT(vung) {
  const nam = namHoc();
  const tuO = oNhap('Từ ngày', { type: 'date', value: nam.tu.slice(0, 10) }), denO = oNhap('Đến ngày', { type: 'date', value: nam.den.slice(0, 10) });
  const vungDs = h('div');
  let ds = [];
  const kyHan = () => [tuO.querySelector('input').value, denO.querySelector('input').value];
  const tai = async () => {
    const [tu, den] = kyHan();
    if (!tu || !den || tu > den) return toast('Chọn khoảng ngày hợp lệ.', true);
    dat(vungDs, h('div', { class: 'dang-tai' }, 'Đang tải…'));
    try { ds = await S.db.baoCaoThamGiaCt(tu + 'T00:00:00+07:00', den + 'T23:59:59+07:00'); } catch (e) { return dat(vungDs, rong(e.message)); }
    dat(vungDs, ds.length ? [
      h('p', { class: 'chu-nho giua-chu', style: 'margin-bottom:10px' }, `${ds.length} thành viên · ${ds.reduce((s, x) => s + Number(x.so_buoi), 0)} lượt dự`),
      h('div', { class: 'nhom' }, ds.map(x => dong({ tieu: x.ho_ten, phu: `${moTaTV(x)} · ${x.so_chuong_trinh} chương trình${x.chuong_trinh ? ' (' + x.chuong_trinh + ')' : ''}`, sau: x.so_buoi + ' buổi', muiTen: false }))),
      h('button', { class: 'nut phu day', type: 'button', onclick: () => { const [t, d] = kyHan(); taiCSV(`tham-gia-chuong-trinh-${t}-${d}.csv`, [['Mã', 'Họ và tên', 'Generation', 'Nhà', 'Cấp', 'Số buổi', 'Số chương trình', 'Chương trình'], ...ds.map(x => [x.ma, x.ho_ten, x.gen, x.nha, x.cap, x.so_buoi, x.so_chuong_trinh, x.chuong_trinh])]); } }, 'Xuất CSV')
    ] : rong('Chưa có ai dự buổi của chương trình trong khoảng này.'));
  };
  dat(vung, thanhNho('Tham gia chương trình'),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, 'Buổi tập huấn, workshop · Không tính điểm nhóm, không tính chuyên cần'),
    h('div', { class: 'nhom' }, tuO, denO),
    h('button', { class: 'nut phu day', type: 'button', style: 'margin-bottom:16px', onclick: tai }, 'Xem'),
    vungDs);
  tai();
}

/* ---------- Báo cáo chuyên cần ---------- */
async function manBaoCao(vung) {
  const nam = namHoc();
  const ds = await S.db.baoCaoChuyenCan(nam.tu, nam.den);
  let nha = '', xep = '';
  const vungDs = h('div');
  const pt = (x) => x.tong ? Math.round((x.dung + x.tre) / x.tong * 100) : 0;
  // Sắp xếp ổn định: cùng mức chuyên cần thì giữ thứ tự tên như máy chủ trả.
  const XEP = { cao: (a, b) => pt(b) - pt(a), thap: (a, b) => pt(a) - pt(b) };
  const hangChon = (muc, lay, chon) => h('div', { class: 'chon-ngang' }, muc.map(([v, c]) => h('button', { class: 'vien', type: 'button', 'data-v': v, 'aria-pressed': lay() === v ? 'true' : 'false', onclick: (e) => { chon(v); e.currentTarget.parentElement.querySelectorAll('.vien').forEach(n => n.setAttribute('aria-pressed', n.dataset.v === v ? 'true' : 'false')); ve(); } }, c)));
  const ve = () => {
    const kq = ds.filter(x => dungNha(x, nha));
    if (XEP[xep]) kq.sort(XEP[xep]);
    dat(vungDs, kq.length ? h('div', { class: 'nhom' }, kq.map(x => dong({ tieu: x.ho_ten, phu: `${moTaTV(x)} · ${x.dung + x.tre}/${x.tong} buổi · Trễ ${x.tre} · Phép ${x.phep} · Vắng ${x.vang}`, sau: pt(x) + '%' }))) : rong(ds.length ? 'Chưa có ai trong nhóm này ở các buổi đã đóng. Người mới chỉ được tính từ ngày vào CLB.' : 'Chưa có buổi nào đã đóng để tính chuyên cần.'));
  };
  dat(vung, thanhNho('Chuyên cần'),
    h('p', { class: 'tieu-de-phu', style: 'margin-top:4px;text-align:center' }, 'Năm học ' + nam.nhan + ' · Chỉ tính các buổi đã đóng'),
    hangChon([['', 'Tất cả'], ...DS_NHA.map(n => [n, n]), [KHONG_NHA, 'Chưa có nhà']], () => nha, (v) => { nha = v; }),
    hangChon([['', 'Theo tên'], ['cao', 'Chuyên cần cao trước'], ['thap', 'Chuyên cần thấp trước']], () => xep, (v) => { xep = v; }),
    vungDs,
    ds.length ? h('button', { class: 'nut phu day', type: 'button', onclick: () => taiCSV(`chuyen-can-${nam.nhan}.csv`, [['Mã', 'Họ và tên', 'Generation', 'Nhà', 'Cấp', 'Tổng buổi', 'Đúng giờ', 'Trễ', 'Có phép', 'Vắng', 'Chuyên cần (%)'], ...ds.map(x => [x.ma, x.ho_ten, x.gen, x.nha, x.cap, x.tong, x.dung, x.tre, x.phep, x.vang, pt(x)])]) }, 'Xuất CSV') : null);
  ve();
}
