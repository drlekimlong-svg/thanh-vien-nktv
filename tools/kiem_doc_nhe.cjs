// Node 22+. Dữ liệu và mạng đều giả. Chạy node tools/kiem_doc_nhe.cjs
const assert = require('node:assert/strict');
global.window = { NKTV_CONFIG: { supabaseUrl:'https://mock.invalid', supabaseKey:'demo' } };
let ds = [], ketQua = () => [{id:1, dong:{n:0}}];
const tick = () => new Promise(f=>setImmediate(f));
global.fetch = async (url, opts) => {
  const u = new URL(url);
  assert.equal(u.origin,'https://mock.invalid');
  const x = {bang:u.pathname.split('/').at(-1), thamSo:Object.fromEntries(u.searchParams), opts};
  ds.push(x);
  const d = await ketQua(x);
  return {ok:true, text:async()=>JSON.stringify(d)};
};
(async()=>{
  const {api} = await import('../js/api.js');
  const [a,b,c] = await Promise.all([api.dsPhieuDot('A'),api.dsPhieuDot('A'),api.dsPhieuDot('B')]);
  assert.equal(ds.length,2);
  a[0].dong.n++;
  assert.equal(b[0].dong.n,0);
  assert.equal(c[0].dong.n,0);
  await api.dsPhieuDot('A');
  assert.equal(ds.length,3);
  ds=[];
  await Promise.all([api.guiXinNghi('A','gia'),api.guiXinNghi('A','gia'),api.baiCuaToi(),api.baiCuaToi()]);
  assert.equal(ds.length,4);
  // Sau khi ghi, đăng xuất, lỗi hoặc nhận phản hồi cũ muộn đều không tái dùng dữ liệu cũ.
  for(const hanhDong of [()=>api.danhDauDoc('1','2'),()=>api.dangXuat()]){
    let mo;
    ds=[];
    ketQua = x => ds.length===1 ? new Promise(ok=>mo=ok) : [{id:9}];
    const truoc = api.tvHoSo('1');
    await tick(); await hanhDong(); const sau = await api.tvHoSo('1');
    assert.equal(sau.id,9); mo([{id:5}]); assert.equal((await truoc).id,5);
    assert.equal(ds.length,3);
  }
  ds=[];
  ketQua = () => {throw Error('thu loi')};
  const loi = await Promise.allSettled([api.tvHoSo(1),api.tvHoSo(1)]);
  assert.ok(loi.every(x=>x.status==='rejected'));
  assert.equal(ds.length,1);
  ketQua = () => [{id:1}];
  await api.tvHoSo(1);
  assert.equal(ds.length,2);
  const p = () => ds.at(-1).thamSo;
  assert.equal(p().id,'eq.1');assert.equal(p().limit,'1');
  assert.doesNotMatch(p().select,/khoa_qr|ghi_chu|\*/);
  await api.caiDat(true);assert.equal(p().khoa,'eq.giang_sinh');
  ketQua = x => [{id:'b1',xin_nghi:[{buoi_id:'b1',trang_thai:'cho'}]},{id:'b2',xin_nghi:[]}];
  const [buoi,don] = await api.buoiVaDon('2026-12-01',null,'tv');
  assert.equal(buoi.length,2);assert.equal(don.length,1);assert.equal(don[0].buoi_id,'b1');
  assert.equal(p()['xin_nghi.thanh_vien_id'],'eq.tv');assert.equal(p().dot_id,'is.null');
  assert.doesNotMatch(p().select,/ly_do|!inner|\*/);
  ketQua = () => [{id:'t1',thong_bao_da_doc:[]},{id:'t2',thong_bao_da_doc:[{thong_bao_id:'t2'}]}];
  const [tin,doc] = await api.thongBaoVaDoc('tv','dot');
  assert.equal(p()['thong_bao_da_doc.thanh_vien_id'],'eq.tv');assert.equal(p().dot_id,'eq.dot');
  assert.equal(tin.length,2);assert.deepEqual(doc,['t2']);assert.equal(p().limit,'60');
  await api.donCuaToi('tv','b1',true);assert.equal(p().buoi_id,'eq.b1');assert.equal(p().select,'id,buoi_id,trang_thai');
  ketQua = ({thamSo:s})=>Array.from({length:Math.min(500,1003-Number(s.offset))},(_,i)=>({ma:'TV'+(+s.offset+i),...s.select.startsWith('id,')?{id:+s.offset+i}:{}}));
  assert.equal((await api.khoiThanhVien()).length,1003);
  assert.equal((await api.dsThanhVien()).length,1003);assert.doesNotMatch(p().select,/khoa_qr|ghi_chu/);
  await api.dsThanhVien({chiTiet:true,inThe:true});assert.match(p().select,/ghi_chu.*khoa_qr/);
  console.log('Đạt · gộp đọc cùng phiên, giữ lượt ghi, dọn lỗi, tách dữ liệu, lọc đơn và tin, 1.003 hồ sơ giả.');
})().catch(e=>{console.error(e);process.exitCode=1});
