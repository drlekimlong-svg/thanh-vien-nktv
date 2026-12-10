// Bản chạy thử của tập huấn viên, pretest, phiếu theo phần (migration 0038, đặc tả gói A): cùng tên hàm với api.js, dữ liệu giả trong bộ nhớ.
// Ngữ cảnh lấy từ demo.js. Các hàm cũ cần trả thêm trường (dsPhieuDot, luuPhieuDot, tongHopPhieuDot, hvTrangChu, dsBuoiDot) được bọc lại
// từ bản gốc `goc` rồi ghi đè; mã tập huấn viên giả chỉ cần bắt đầu bằng "NKTV1.NKTV-".
// ?demo=tv (t2) là tập huấn viên của h1, h2 trong buổi thực hành đang diễn ra; t5 có h3. ?demo=hv (h0) đã điểm danh nhưng chưa ghép.
export function tapHuanVienGia(ctx) {
  const { goc, tv, hv, dot, dotHv, buoi, dd, me, toiId, hvDangNhap, phieu, phieuCau, phieuDaGui, phieuTraLoi, checklist, coVaiDot, laBtcDot, thayDuocDot, ngayVN, gioi } = ctx;
  const nay = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const cu = { dsPhieuDot: goc.dsPhieuDot, luuPhieuDot: goc.luuPhieuDot, tongHopPhieuDot: goc.tongHopPhieuDot, guiPhieuDot: goc.guiPhieuDot, hvTrangChu: goc.hvTrangChu, dsBuoiDot: goc.dsBuoiDot };

  /* ---------- Dữ liệu ---------- */
  const dangKy = [{ dot_id: 'o1', thanh_vien_id: 't2', luc: iso(nay - 86400e3) }];
  const ghep = [
    { buoi_id: 'bd6', hoc_vien_id: 'h1', thv_id: 't2', luc: iso(nay - 40 * 60e3), cach: 'quet', nhan_xet: null, nhan_xet_luc: null },
    { buoi_id: 'bd6', hoc_vien_id: 'h2', thv_id: 't2', luc: iso(nay - 38 * 60e3), cach: 'quet', nhan_xet: null, nhan_xet_luc: null },
    { buoi_id: 'bd6', hoc_vien_id: 'h3', thv_id: 't5', luc: iso(nay - 35 * 60e3), cach: 'btc', nhan_xet: 'Cầm kìm vững, nhớ đọc theo thứ tự.', nhan_xet_luc: iso(nay - 10 * 60e3) }
  ];
  dot[0].cai_dat = Object.assign({ pretest: { checklist_id: '', bo_nhom: ['Kết luận'], phim: ['Phim mẫu 1', 'Phim mẫu 2', 'Phim mẫu 3'], huong_dan: '' } }, dot[0].cai_dat || {});
  const muc0 = () => {
    const c = checklist.filter(x => x.dot_id === 'o1').sort((a, b) => a.thu_tu - b.thu_tu)[0];
    const bo = (dot[0].cai_dat.pretest || {}).bo_nhom || [];
    return { id: c.id, ten: c.ten, muc: c.muc.filter(g => !bo.includes(g.ten)) };
  };
  const tongMuc = (muc) => muc.reduce((s, g) => s + g.muc.length, 0);
  const pretest = [
    { id: 'pt1', dot_id: 'o1', hoc_vien_id: 'h1', buoi_id: 'bd6', thv_id: 't2', checklist_id: 'ck1', muc: muc0().muc, ket_qua: { '0.0': 'dung', '0.1': 'dung', '0.2': 'sai', '1.0': 'dung', '1.1': 'sai', '1.2': 'dung' },
      phim: 'Phim mẫu 1', ghi_chu: null, tao_luc: iso(nay - 30 * 60e3), sua_luc: iso(nay - 30 * 60e3) },
    { id: 'pt2', dot_id: 'o1', hoc_vien_id: 'h3', buoi_id: 'bd6', thv_id: 't5', checklist_id: 'ck1', muc: muc0().muc, ket_qua: { '0.0': 'dung', '1.0': 'sai', '1.3': 'dung' },
      phim: 'Phim khác', ghi_chu: 'Đọc nhanh, bỏ qua bước kiểm tên.', tao_luc: iso(nay - 25 * 60e3), sua_luc: iso(nay - 25 * 60e3) }
  ];
  const phanTu = [{ buoi_id: 'bd6', thv_id: 't5', lam_tot: 'Chia thời gian đều cho từng bạn.', se_doi: 'Nhắc checklist ngay từ đầu buổi.', can_de_y: 'Học viên Giả Định C hay ngại hỏi.', luc: iso(nay - 5 * 60e3) }];

  /* ---------- Tiện ích ---------- */
  const tomTat = (t) => ({ id: t.id, ma: t.ma, ho_ten: t.ho_ten, nha: t.nha, gen: t.gen, cap: t.cap });
  const tvCua = (id) => tv.find(t => t.id === id);
  const hvCua = (id) => hv.find(t => t.id === id);
  const buoiCua = (id) => buoi.find(b => b.id === id);
  const ghepCua = (buoiId, hvId) => ghep.find(g => g.buoi_id === buoiId && g.hoc_vien_id === hvId);
  const vao = (buoiId, id) => dd.find(x => x.buoi_id === buoiId && x.thanh_vien_id === id);
  const laQlGhep = (dotId) => coVaiDot(dotId, ['truong_ban', 'thu_ky', 'diem_danh']);
  const laQlPhieu = (dotId) => coVaiDot(dotId, ['truong_ban', 'thu_ky']);
  const soHvCua = (dotId, thvId) => new Set(ghep.filter(g => g.thv_id === thvId && (buoiCua(g.buoi_id) || {}).dot_id === dotId).map(g => g.hoc_vien_id)).size;
  const demDung = (p) => Object.values(p.ket_qua).filter(v => v === 'dung').length;
  const thvTrongBuoi = (b, hvId) => { const g = ghepCua(b, hvId); return g ? tvCua(g.thv_id) : null; };
  const buoiThucHanh = (dotId) => buoi.filter(b => b.dot_id === dotId && b.phan === 'thuc_hanh');
  const kiemThuc = async () => { await gioi(); if (hvDangNhap) throw new Error('Chỉ thành viên CLB mới dùng được mục này'); };

  // Buổi được công nhận: đã điểm danh và đã gửi mọi phiếu "cong_nhan" của phần đó; còn thiếu phiếu thì "chờ phiếu".
  const batBuoc = (b) => phieu.filter(f => f.dot_id === b.dot_id && f.cong_nhan && f.mo && f.phan === b.phan);
  const daGuiPhieu = (f, id) => phieuDaGui.some(g => g.phieu_id === f.id && g.thanh_vien_id === id);
  const congNhan = (b, id) => !!vao(b.id, id) && batBuoc(b).every(f => daGuiPhieu(f, id));
  const choPhieu = (b, id) => !!vao(b.id, id) && !congNhan(b, id);
  const thvBuoi = (b, id) => { const g = ghepCua(b.id, id), t = g && tvCua(g.thv_id); return t ? { id: t.id, ma: t.ma, ho_ten: t.ho_ten, nha: t.nha, nhan_xet: g.nhan_xet, nhan_xet_luc: g.nhan_xet_luc } : null; };

  // Buổi của phần mà người đang đăng nhập đã điểm danh, lấy buổi gần nhất.
  const buoiCuaPhan = (f) => {
    if (!f.phan) return null;
    const bs = buoi.filter(b => b.dot_id === f.dot_id && b.phan === f.phan && vao(b.id, toiId())).sort((a, b) => new Date(b.bat_dau) - new Date(a.bat_dau));
    return bs[0] || null;
  };
  const thongTinPhieu = (f) => {
    const b = buoiCuaPhan(f), thv = b && f.danh_gia_thv ? thvBuoi(b, toiId()) : null;
    const hanRieng = b && f.han_sau_buoi ? iso(new Date(b.ket_thuc || b.bat_dau).getTime() + f.han_sau_buoi * 864e5) : null;
    const daGui = daGuiPhieu(f, toiId()), han = hanRieng || f.han;
    let lyDo = null;
    if (daGui) lyDo = 'Bạn đã gửi phiếu này rồi';
    else if (!f.mo) lyDo = 'Phiếu chưa mở';
    else if (f.phan && !b) lyDo = 'Bạn chưa điểm danh buổi nào của phần này nên chưa gửi được phiếu';
    else if (f.mo_sau_buoi && b && b.ket_thuc && Date.now() < new Date(b.ket_thuc).getTime()) lyDo = 'Phiếu mở sau khi buổi kết thúc';
    else if (han && Date.now() > new Date(han).getTime()) lyDo = 'Đã quá hạn gửi phiếu';
    return { b, thv, hanRieng, lyDo };
  };

  async function guiPhieuKemLoi(id, traLoi, loiGui, kyTen) {
    const f = phieu.find(x => x.id === id);
    if (!f) throw new Error('Không tìm thấy phiếu');
    const { b, thv, lyDo } = thongTinPhieu(f), loi = String(loiGui || '').trim();
    if (lyDo) throw new Error(lyDo);
    if (loi.length > 1000) throw new Error('Lời gửi gắm dài quá 1000 chữ');
    await cu.guiPhieuDot(id, traLoi);
    const tl = phieuTraLoi[phieuTraLoi.length - 1];
    tl.thv_id = f.danh_gia_thv && thv ? thv.id : null;
    const ghiLoi = !!(f.danh_gia_thv && thv && loi);
    if (ghiLoi) { tl.loi_gui = loi; tl.ky_ten = kyTen ? toiId() : null; }
    return { ok: true, co_thv: !!thv, da_ghi_loi_gui: ghiLoi, buoi_id: b ? b.id : null };
  }

  return {
    /* ---------- Thành viên: chương trình, ghép, pretest, nhận xét, phản tư ---------- */
    async dsChuongTrinhThv() {
      await kiemThuc();
      return dot.filter(d => d.trang_thai === 'mo' || ghep.some(g => g.thv_id === me().id && (buoiCua(g.buoi_id) || {}).dot_id === d.id)).map(d => ({
        id: d.id, ma: d.ma, ten: d.ten, bat_dau: d.bat_dau, ket_thuc: d.ket_thuc, trang_thai: d.trang_thai, nhan_dien: d.nhan_dien || null,
        toi_tham_gia: dangKy.some(k => k.dot_id === d.id && k.thanh_vien_id === me().id) || soHvCua(d.id, me().id) > 0,
        so_hv_cua_toi: soHvCua(d.id, me().id), so_buoi_thuc_hanh: buoiThucHanh(d.id).length
      }));
    },
    async dkTapHuanVien(dotId, bat) {
      await kiemThuc();
      const i = dangKy.findIndex(k => k.dot_id === dotId && k.thanh_vien_id === me().id);
      if (bat && i < 0) dangKy.push({ dot_id: dotId, thanh_vien_id: me().id, luc: iso(Date.now()) });
      if (!bat) {
        if (soHvCua(dotId, me().id) > 0) throw new Error('Bạn đã có học viên trong chương trình này nên không rút tên được');
        if (i >= 0) dangKy.splice(i, 1);
      }
      return { toi_tham_gia: !!bat || soHvCua(dotId, me().id) > 0 };
    },
    async quetTapHuanVien(buoiId, chuoi) {
      await gioi(150);
      const b = buoiCua(buoiId), id = toiId(), loi = (l) => ({ ok: false, loi: l });
      if (!hvDangNhap) return loi('Chỉ học viên mới quét mã tập huấn viên.');
      if (!b || !b.dot_id) return loi('Không tìm thấy buổi của khóa học.');
      if (b.phan !== 'thuc_hanh') return loi('Chỉ buổi thực hành mới ghép với tập huấn viên.');
      if (b.dong) return loi('Buổi đã đóng.');
      if (!vao(buoiId, id)) return loi('Bạn cần điểm danh buổi này trước, rồi mới quét mã tập huấn viên.');
      if (!String(chuoi || '').startsWith('NKTV1.NKTV-')) return loi('Đây không phải mã điểm danh của thành viên CLB. Nhờ tập huấn viên mở "Mã điểm danh của tôi".');
      const t = tv.find(x => x.ma === String(chuoi).split('.')[1] && x.hoat_dong) || tvCua('t2');
      const cuG = ghepCua(buoiId, id), tenCu = cuG ? (tvCua(cuG.thv_id) || {}).ho_ten : null;
      if (cuG) Object.assign(cuG, { thv_id: t.id, luc: iso(Date.now()), cach: 'quet', nhan_xet: cuG.thv_id === t.id ? cuG.nhan_xet : null, nhan_xet_luc: cuG.thv_id === t.id ? cuG.nhan_xet_luc : null });
      else ghep.push({ buoi_id: buoiId, hoc_vien_id: id, thv_id: t.id, luc: iso(Date.now()), cach: 'quet', nhan_xet: null, nhan_xet_luc: null });
      return { ok: true, moi: !cuG, doi: !!cuG && tenCu !== t.ho_ten, ten_cu: tenCu, thv: tomTat(t), so_hv_cung_nhom: ghep.filter(g => g.buoi_id === buoiId && g.thv_id === t.id).length };
    },
    async ghepTayThv(buoiId, hvId, thvId) {
      await gioi();
      const b = buoiCua(buoiId);
      if (!b || !b.dot_id) throw new Error('Không tìm thấy buổi của đợt');
      if (!laQlGhep(b.dot_id)) throw new Error('Chỉ Ban tổ chức của đợt được ghép tay');
      const i = ghep.findIndex(g => g.buoi_id === buoiId && g.hoc_vien_id === hvId);
      if (!thvId) { if (i >= 0) ghep.splice(i, 1); return; }
      if (!tvCua(thvId)) throw new Error('Tập huấn viên phải là thành viên CLB');
      if (i >= 0) Object.assign(ghep[i], { thv_id: thvId, luc: iso(Date.now()), cach: 'btc', nhan_xet: null, nhan_xet_luc: null });
      else ghep.push({ buoi_id: buoiId, hoc_vien_id: hvId, thv_id: thvId, luc: iso(Date.now()), cach: 'btc', nhan_xet: null, nhan_xet_luc: null });
    },
    async hvCuaToiThv(dotId) {
      await kiemThuc();
      const ids = [...new Set(ghep.filter(g => g.thv_id === me().id && (buoiCua(g.buoi_id) || {}).dot_id === dotId).map(g => g.buoi_id))];
      const lyThuyet = buoi.filter(b => b.dot_id === dotId && b.phan === 'ly_thuyet');
      return {
        pretest_cai_dat: checklist.some(c => c.dot_id === dotId),
        buoi: ids.map(buoiCua).sort((a, b) => new Date(a.bat_dau) - new Date(b.bat_dau)).map(b => {
          const pt = phanTu.find(x => x.buoi_id === b.id && x.thv_id === me().id);
          return { id: b.id, ten: b.ten, bat_dau: b.bat_dau, ket_thuc: b.ket_thuc,
            phan_tu: pt ? { lam_tot: pt.lam_tot, se_doi: pt.se_doi, can_de_y: pt.can_de_y, luc: pt.luc } : null,
            hoc_vien: ghep.filter(g => g.buoi_id === b.id && g.thv_id === me().id).map(g => {
              const h = hvCua(g.hoc_vien_id), v = vao(b.id, g.hoc_vien_id), p = pretest.find(x => x.dot_id === dotId && x.hoc_vien_id === g.hoc_vien_id);
              const lt = lyThuyet.map(l => ({ l, d: vao(l.id, g.hoc_vien_id) })).filter(x => x.d).map(({ l, d }) => ({ ten: l.ten, vao: d.luc, ra: d.ra_luc || null,
                phut: d.ra_luc ? Math.round((new Date(d.ra_luc) - new Date(d.luc)) / 60e3) : null }));
              return { id: h.id, ma: h.ma, ho_ten: h.ho_ten, ghep_luc: g.luc, cach: g.cach, nhan_xet: g.nhan_xet, nhan_xet_luc: g.nhan_xet_luc,
                vao: v ? v.luc : null, ra: v ? v.ra_luc || null : null, ly_thuyet: lt.length ? lt : null,
                pretest: p ? { id: p.id, la_cua_toi: p.thv_id === me().id, buoi_id: p.buoi_id, dung: demDung(p), tong: tongMuc(p.muc), sua_luc: p.sua_luc } : null };
            }) };
        })
      };
    },
    async luuNhanXetHv(buoiId, hvId, chu) {
      await gioi();
      const g = ghepCua(buoiId, hvId), nd = String(chu || '').trim();
      if (!g || g.thv_id !== me().id) throw new Error('Chỉ tập huấn viên của học viên này trong buổi mới viết được nhận xét');
      if (nd.length > 1000) throw new Error('Nhận xét dài quá 1000 chữ');
      g.nhan_xet = nd || null; g.nhan_xet_luc = nd ? iso(Date.now()) : null;
    },
    async luuPhanTuThv(buoiId, p) {
      await gioi();
      if (!ghep.some(g => g.buoi_id === buoiId && g.thv_id === me().id)) throw new Error('Bạn chưa có học viên nào trong buổi này');
      const o = { buoi_id: buoiId, thv_id: me().id, lam_tot: String(p.lam_tot || '').trim() || null, se_doi: String(p.se_doi || '').trim() || null, can_de_y: String(p.can_de_y || '').trim() || null, luc: iso(Date.now()) };
      const cuP = phanTu.find(x => x.buoi_id === buoiId && x.thv_id === me().id);
      if (cuP) Object.assign(cuP, o); else phanTu.push(o);
    },
    async dsPhanTuDot(dotId) {
      await gioi();
      if (!laQlPhieu(dotId)) return [];
      return phanTu.filter(x => (buoiCua(x.buoi_id) || {}).dot_id === dotId).map(x => { const b = buoiCua(x.buoi_id), t = tvCua(x.thv_id);
        return { buoi: { id: b.id, ten: b.ten, bat_dau: b.bat_dau }, thv: { id: t.id, ma: t.ma, ho_ten: t.ho_ten }, lam_tot: x.lam_tot, se_doi: x.se_doi, can_de_y: x.can_de_y, luc: x.luc }; });
    },
    async moPretest(buoiId, hvId) {
      await gioi();
      const b = buoiCua(buoiId);
      if (!b || !b.dot_id) throw new Error('Không tìm thấy buổi của đợt');
      const g = ghepCua(buoiId, hvId), ql = laQlGhep(b.dot_id);
      if (!(g && g.thv_id === me().id) && !ql) throw new Error('Chỉ tập huấn viên của học viên này trong buổi, hoặc Ban tổ chức, mới mở được pretest');
      const p = pretest.find(x => x.dot_id === b.dot_id && x.hoc_vien_id === hvId), m = muc0(), h = hvCua(hvId);
      return {
        hoc_vien: { id: h.id, ma: h.ma, ho_ten: h.ho_ten },
        cai_dat: JSON.parse(JSON.stringify(dot.find(d => d.id === b.dot_id).cai_dat.pretest || null)),
        checklist: p ? { id: p.checklist_id, muc: p.muc } : m.muc.length ? { id: m.id, ten: m.ten, muc: m.muc } : null,
        pretest: p ? { id: p.id, ket_qua: Object.assign({}, p.ket_qua), phim: p.phim, ghi_chu: p.ghi_chu, buoi_id: p.buoi_id, la_cua_toi: p.thv_id === me().id,
          thv: (tvCua(p.thv_id) || {}).ho_ten, tao_luc: p.tao_luc, sua_luc: p.sua_luc } : null,
        sua_duoc: !p || ql || (p.thv_id === me().id && p.buoi_id === buoiId && (!b.ket_thuc || Date.now() < new Date(b.ket_thuc).getTime() + 6 * 3600e3))
      };
    },
    async luuPretest(buoiId, hvId, p) {
      await gioi();
      const b = buoiCua(buoiId);
      if (!b || !b.dot_id) throw new Error('Không tìm thấy buổi của đợt');
      const g = ghepCua(buoiId, hvId), ql = laQlGhep(b.dot_id);
      if (!(g && g.thv_id === me().id) && !ql) throw new Error('Chỉ tập huấn viên của học viên này trong buổi, hoặc Ban tổ chức, mới chấm được pretest');
      let cuP = pretest.find(x => x.dot_id === b.dot_id && x.hoc_vien_id === hvId);
      if (cuP && !ql && !(cuP.thv_id === me().id && cuP.buoi_id === buoiId)) throw new Error('Học viên này đã có pretest; chỉ người chấm sửa được trong ngày, sau đó nhờ Ban tổ chức');
      const m = muc0();
      if (!cuP && !m.muc.length) throw new Error('Đợt chưa có checklist để chấm pretest');
      const muc = cuP ? cuP.muc : m.muc, kq = {};
      for (const [k, v] of Object.entries(p.ket_qua || {})) {
        const [gi, mi] = k.split('.').map(Number);
        if (!/^\d{1,3}\.\d{1,3}$/.test(k) || gi >= muc.length || mi >= muc[gi].muc.length) throw new Error('Mục ' + k + ' không có trong checklist');
        if (!['dung', 'sai', 'bo'].includes(v)) throw new Error('Mức chấm không hợp lệ ở mục ' + k);
        if (v !== 'bo') kq[k] = v;
      }
      const o = { ket_qua: kq, phim: String(p.phim || '').trim() || null, ghi_chu: String(p.ghi_chu || '').trim() || null, sua_luc: iso(Date.now()) };
      if (cuP) Object.assign(cuP, o);
      else { cuP = Object.assign({ id: 'pt' + Math.random().toString(36).slice(2, 8), dot_id: b.dot_id, hoc_vien_id: hvId, buoi_id: buoiId, thv_id: me().id, checklist_id: m.id, muc, tao_luc: iso(Date.now()) }, o); pretest.push(cuP); }
      return { id: cuP.id, dung: demDung(cuP), sai: Object.values(kq).filter(v => v === 'sai').length, tong: tongMuc(muc) };
    },
    async xoaPretest(id) {
      await gioi();
      const i = pretest.findIndex(x => x.id === id);
      if (i < 0) throw new Error('Không tìm thấy pretest');
      if (!laQlPhieu(pretest[i].dot_id)) throw new Error('Chỉ trưởng ban, thư ký của đợt và quản trị được xóa pretest');
      pretest.splice(i, 1);
    },
    async dsGhepBuoi(buoiId) {
      await gioi();
      const b = buoiCua(buoiId);
      if (!b || !b.dot_id || !laQlGhep(b.dot_id)) return null;
      const ids = new Set([...ghep.filter(g => g.buoi_id === buoiId).map(g => g.thv_id), ...dangKy.filter(k => k.dot_id === b.dot_id).map(k => k.thanh_vien_id)]);
      return {
        hoc_vien: dd.filter(x => x.buoi_id === buoiId && hvCua(x.thanh_vien_id)).map(x => { const h = hvCua(x.thanh_vien_id), g = ghepCua(buoiId, h.id), t = g && tvCua(g.thv_id);
          return { id: h.id, ma: h.ma, ho_ten: h.ho_ten, vao: x.luc, thv: t ? { id: t.id, ho_ten: t.ho_ten, ma: t.ma, cach: g.cach, luc: g.luc } : null,
            co_pretest: pretest.some(p => p.dot_id === b.dot_id && p.hoc_vien_id === h.id) }; }),
        thv: [...ids].map(id => { const t = tvCua(id); return { id: t.id, ma: t.ma, ho_ten: t.ho_ten, so_hv: ghep.filter(g => g.buoi_id === buoiId && g.thv_id === id).length }; })
      };
    },
    async dsTapHuanVienDot(dotId) {
      await gioi();
      if (!laQlGhep(dotId)) return [];
      const ids = new Set([...dangKy.filter(k => k.dot_id === dotId).map(k => k.thanh_vien_id), ...ghep.filter(g => (buoiCua(g.buoi_id) || {}).dot_id === dotId).map(g => g.thv_id)]);
      return [...ids].map(id => {
        const t = tvCua(id), k = dangKy.find(x => x.dot_id === dotId && x.thanh_vien_id === id);
        const gs = ghep.filter(g => g.thv_id === id && (buoiCua(g.buoi_id) || {}).dot_id === dotId).sort((a, c) => new Date(a.luc) - new Date(c.luc));
        return Object.assign(tomTat(t), { nguon: k ? 'tu_chon' : gs[0].cach === 'btc' ? 'btc' : 'quet', luc: k ? k.luc : gs[0].luc,
          so_buoi: new Set(gs.map(g => g.buoi_id)).size, so_hv: new Set(gs.map(g => g.hoc_vien_id)).size,
          so_pretest: pretest.filter(p => p.dot_id === dotId && p.thv_id === id).length });
      });
    },
    async dsPretestDot(dotId) {
      await gioi();
      if (!laQlPhieu(dotId)) return [];
      return pretest.filter(p => p.dot_id === dotId).map(p => { const h = hvCua(p.hoc_vien_id), t = tvCua(p.thv_id), b = buoiCua(p.buoi_id);
        return { id: p.id, hoc_vien: { id: h.id, ma: h.ma, ho_ten: h.ho_ten }, thv: t ? { id: t.id, ma: t.ma, ho_ten: t.ho_ten } : null,
          buoi: b ? { id: b.id, ten: b.ten, bat_dau: b.bat_dau } : null, muc: p.muc, ket_qua: Object.assign({}, p.ket_qua), phim: p.phim, ghi_chu: p.ghi_chu,
          tao_luc: p.tao_luc, sua_luc: p.sua_luc, dung: demDung(p), tong: tongMuc(p.muc) }; });
    },
    guiPhieuKemLoi,
    guiPhieuDot: (id, tl) => guiPhieuKemLoi(id, tl, '', false),

    /* ---------- Hàm cũ trả thêm trường ---------- */
    async dsPhieuDot(dotId) {
      const ds = await cu.dsPhieuDot(dotId);
      return ds.map(f => {
        const { b, thv, hanRieng, lyDo } = thongTinPhieu(f);
        return Object.assign({}, f, { phan: f.phan || '', cong_nhan: !!f.cong_nhan, danh_gia_thv: !!f.danh_gia_thv, mo_sau_buoi: !!f.mo_sau_buoi, han_sau_buoi: f.han_sau_buoi || null,
          buoi: b ? { id: b.id, ten: b.ten, bat_dau: b.bat_dau, ket_thuc: b.ket_thuc } : null, han_rieng: hanRieng,
          thv: thv ? { id: thv.id, ma: thv.ma, ho_ten: thv.ho_ten, nha: thv.nha } : null,
          duoc_gui: !!hvDangNhap && !lyDo, ly_do: hvDangNhap ? lyDo : null,
          cau: f.cau.map(c => Object.assign({}, c, { nhan_thang: c.nhan_thang || null })) });
      }).filter(f => !(hvDangNhap && f.mo_sau_buoi && !(f.buoi && f.buoi.ket_thuc && Date.now() >= new Date(f.buoi.ket_thuc).getTime())));
    },
    async luuPhieuDot(id, p) {
      const phanMoi = p.phan !== undefined ? p.phan : id ? (phieu.find(f => f.id === id) || {}).phan : '';
      if ((p.cong_nhan || p.danh_gia_thv || p.mo_sau_buoi || p.han_sau_buoi) && !phanMoi)
        throw new Error('Chọn phần (lý thuyết, thực hành, lượng giá) trước khi bật công nhận, đánh giá tập huấn viên hay hạn theo buổi');
      const fid = await cu.luuPhieuDot(id, p), f = phieu.find(x => x.id === fid);
      for (const k of ['phan', 'cong_nhan', 'danh_gia_thv', 'mo_sau_buoi']) if (p[k] !== undefined) f[k] = k === 'phan' ? (p[k] || '') : !!p[k];
      if (p.han_sau_buoi !== undefined) f.han_sau_buoi = p.han_sau_buoi === '' || p.han_sau_buoi === null ? null : Number(p.han_sau_buoi);
      if (p.cau) phieuCau.filter(c => c.phieu_id === fid).sort((a, b) => a.thu_tu - b.thu_tu).forEach((c, i) => { c.nhan_thang = c.loai === 'thang5' && p.cau[i].nhan_thang ? p.cau[i].nhan_thang : null; });
      return fid;
    },
    async tongHopPhieuDot(id) {
      const r = await cu.tongHopPhieuDot(id);
      if (!r) return r;
      const f = phieu.find(x => x.id === id), tls = phieuTraLoi.filter(x => x.phieu_id === id);
      r.danh_gia_thv = !!f.danh_gia_thv;
      r.cau = r.cau.map(c => Object.assign({}, c, { nhan_thang: (phieuCau.find(x => x.id === c.id) || {}).nhan_thang || null }));
      if (f.danh_gia_thv) {
        const thang = phieuCau.filter(c => c.phieu_id === id && c.loai === 'thang5');
        r.theo_thv = [...new Set(tls.map(x => x.thv_id).filter(Boolean))].map(tid => {
          const t = tvCua(tid), ls = tls.filter(x => x.thv_id === tid), tb = {};
          thang.forEach(c => { const v = ls.map(x => Number((x.tra_loi || {})[c.id])).filter(n => n); if (v.length) tb[c.id] = v.reduce((a, b) => a + b, 0) / v.length; });
          return { thv: { id: t.id, ma: t.ma, ho_ten: t.ho_ten }, so_phieu: ls.length, trung_binh: tb };
        });
        r.khong_thv = tls.filter(x => !x.thv_id).length;
      }
      return r;
    },
    async hvTrangChu() {
      const r = await cu.hvTrangChu();
      r.buoi_gan.forEach(g => { const b = buoiCua(g.id); Object.assign(g, { thv: thvBuoi(b, toiId()), toi_cong_nhan: congNhan(b, toiId()), toi_cho_phieu: choPhieu(b, toiId()) }); });
      return r;
    },
    async dsBuoiDot(dotId) {
      const ds = await cu.dsBuoiDot(dotId);
      return ds.map(g => { const b = buoiCua(g.id); return Object.assign({}, g, { toi_cong_nhan: congNhan(b, toiId()), toi_cho_phieu: choPhieu(b, toiId()), toi_thv: thvBuoi(b, toiId()) }); });
    }
  };
}
