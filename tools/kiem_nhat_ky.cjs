// Node 24+. Chạy hai hàm với SDK và dịch vụ gửi thư giả, không kết nối Supabase.
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');
const gia = 'GIA-KHONG-GHI-VAO-LOG@test.invalid';
function nap(ten) {
  const chu = fs.readFileSync(path.join(__dirname,'../supabase/functions',ten,'index.ts'),'utf8');
  const ma = stripTypeScriptTypes(chu.replace(/^import .*createClient.*$/m,''));
  const log = [];
  const thu = {
    Response, log, console:{error:(...args)=>log.push(args)},
    createClient:()=>({rpc:async()=>({error:{code:'42501',message:gia,details:gia}})}),
    Deno:{serve:f=>thu.goi=f,env:{get:()=>''}}
  };
  vm.runInNewContext(ma,thu);
  return thu;
}
(async()=>{
  for(const ten of ['kich-hoat','gui-thu']){
    const t=nap(ten);
    const gui=(body,auth=true)=>t.goi(new Request('https://demo.invalid/',{method:'POST',headers:auth?{Authorization:'Bearer '+gia}:{},body:JSON.stringify(body)}));
    assert.equal((await t.goi(new Request('https://demo.invalid/',{method:'OPTIONS'}))).status,200);
    assert.equal((await gui({})).status,400);
    if(ten==='gui-thu') assert.equal((await gui({viec:'kiem'},false)).status,401);
    const r=await gui(ten==='gui-thu'?{viec:'kiem'}:{ma:gia,ma_kich_hoat:gia,mat_khau:gia});
    assert.equal(r.status,500);
    assert.equal(t.log.length,1);
    assert.ok(JSON.stringify(t.log).includes('42501'));
    assert.ok(!(JSON.stringify(t.log)+(await r.text())).includes(gia));
    if(ten==='gui-thu'){
      const thu=dv=>t.guiMot({ten:dv,dau:'test'},{email:'sender@test.invalid'},'',{email:gia},{tieuDe:'test',chu:gia,html:gia});
      for(const dv of ['mailjet','brevo']){
        for(const k of ['error','timeout','text','success']){
          t.fetch=async()=>{
            if(k==='timeout')throw Error(gia);
            const ok=k==='success';
            const body={Messages:[{Status:ok?'success':'error',Errors:[{ErrorCode:'mj-1234',ErrorMessage:gia}]}],message:gia,code:'invalid_parameter'};
            return new Response(k==='text'?gia:JSON.stringify(body),{status:ok||dv==='mailjet'?200:429});
          };
          const kq=await thu(dv);
          assert.equal(kq.ok,k==='success');assert.ok(!JSON.stringify(kq).includes(gia));
        }
      }
    }
    console.log('Đạt',ten,'· phản hồi lỗi gọn, còn mã kỹ thuật, không lộ nội dung thử.');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
