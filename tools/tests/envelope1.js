/* envelope1: الظرف المختوم متوقّف (v46): مفيش ظرف ولا رسالة بتظهر لأي طالب (جديد، قديم ردّ، قديم ما ردّش) حتى بعد الجولة والتور.
   والرد اللي طالب كتبه والنت واقع (im_env_q) لسه بيتبعت لما النت يرجع، عشان رسالة اتكتبت فعلًا ما تضيعش. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
async function mk(b,o){
  const ctx=await b.newContext({viewport:{width:420,height:820}});
  await ctx.addInitScript(o=>{ try{ localStorage.setItem('im_lang','ar'); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    const t=Date.now(), d=864e5;
    localStorage.setItem('im_seen',JSON.stringify(Object.fromEntries(Object.entries(o.seen).map(([k,v])=>[k,t+v]))));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:t+o.user}));
    if(o.q) localStorage.setItem('im_env_q',JSON.stringify(o.q)); }catch(e){} },o);
  const posts=[]; await ctx.route('https://script.google.com/**',async r=>{ const rq=r.request(); if(rq.method()==='POST') posts.push(Object.fromEntries(new URLSearchParams(rq.postData()||''))); await r.fulfill({status:200,body:'ok',headers:{'access-control-allow-origin':'*'}}); });
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000});
  return {ctx,p,posts,errs};
}
const D=864e5, base={'tour-v1':-6000,'ann-honor-1':-5000,'ann-fix-1120':-5000,'ann-fix-1130':-5000};
(async()=>{
  const b=await chromium.launch();
  const cases=[
    ['a brand-new student (registered after the tour, no old traces)',{user:-8000,seen:base}],
    ['an old student who replied to the first envelope',{user:-30*D,seen:Object.assign({},base,{'env-1201':-4*D})}],
    ['an old student who never replied to the first envelope',{user:-30*D,seen:{'tour-v1':-29*D,'ann-fix-1130':-5*D}}]
  ];
  for(const [label,o] of cases){
    const R=await mk(b,o); await R.p.waitForTimeout(5000);
    const s=await R.p.evaluate(()=>({ov:document.querySelectorAll('.env-ov,.env-wrap,.env-card').length,off:!!(IM.envelope&&IM.envelope.off),show:IM.envelope&&typeof IM.envelope.show}));
    ok(s.ov===0&&s.off&&s.show==='undefined',label+': no envelope, no letter after 5s');
    await R.p.reload(); await R.p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await R.p.waitForTimeout(3500);
    ok(await R.p.locator('.env-ov,.env-wrap,.env-card').count()===0&&!R.errs.length&&R.posts.length===0,label+': still nothing after a reload, no page errors, nothing sent'+(R.errs.length?' '+R.errs[0]:'')); await R.ctx.close();
  }
  /* رد كان متحفوظ offline: بيتبعت لما النت يرجع */
  const q=[{subject:'feedback',chapter:'Envelope',qid:'ENVELOPE-1201',type:'feedback',stem:'Student message (sealed envelope)',picked:'-',key:'-',note:'saved earlier',name:'طالب',whatsapp:'-'}];
  const R=await mk(b,{user:-30*D,seen:Object.assign({},base,{'env-1201':-4*D}),q}); await R.p.waitForTimeout(6500);
  ok(R.posts.length===1&&R.posts[0].note==='saved earlier'&&await R.p.evaluate(()=>JSON.parse(localStorage.getItem('im_env_q')||'[]').length)===0,'a reply written offline before is still delivered and the queue empties (no UI)'); await R.ctx.close();
  await b.close(); console.log(fails?'FAILS '+fails:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('ERR',e.message); process.exit(1); });
