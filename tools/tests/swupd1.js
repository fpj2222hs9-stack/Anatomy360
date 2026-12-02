/* swupd1: التحديث بيوصل للأجهزة — sw.js نت-الأول (الملف الجديد بيظهر من أول طلب)، والنسخة المحفوظة بتشتغل من غير نت، والكاش imhotep-v40. */
const { chromium } = require('playwright'); const fs=require('fs'); const path=require('path');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
const ROOT=process.env.SITE_DIR||'/home/claude/ka/imhotep-site';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:900,height:800}});
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('im_lang','ar'); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*30})); }catch(e){} });
  const errs=[]; const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000});
  await p.evaluate(()=>IM.registerSW());
  await p.waitForFunction(()=>navigator.serviceWorker.ready.then(r=>!!r.active),{timeout:30000});
  await p.reload(); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready&&navigator.serviceWorker.controller,{timeout:60000});
  await p.waitForTimeout(1500);
  const info=await p.evaluate(async()=>({ keys:await caches.keys(), n:(await (await caches.open('imhotep-v40')).keys()).length }));
  ok(info.keys.length===1&&info.keys[0]==='imhotep-v40','the only cache is imhotep-v40 ('+info.keys+')');
  ok(info.n>=40,'the new worker cached the app files ('+info.n+')');
  const f=path.join(ROOT,'privacy.html'); const orig=fs.readFileSync(f,'utf8');
  try{
    const a=await p.evaluate(()=>fetch('privacy.html').then(r=>r.text()));
    ok(!a.includes('SWUPD-MARK'),'before the change the page has no marker');
    fs.writeFileSync(f,orig+'\n<!--SWUPD-MARK-->'); await new Promise(r=>setTimeout(r,1200));
    const c=await p.evaluate(()=>fetch('privacy.html').then(r=>r.text()));
    ok(c.includes('SWUPD-MARK'),'a changed file shows up on the very next request (network first, no stale copy)');
    await ctx.setOffline(true);
    const d=await p.evaluate(()=>fetch('privacy.html').then(r=>r.text()).catch(e=>'ERR'));
    ok(d.includes('SWUPD-MARK'),'offline: the saved copy (already the fresh one) is served');
    const e2=await p.evaluate(()=>fetch('js/core.js').then(r=>r.ok).catch(()=>false));
    ok(e2===true,'offline: core.js still comes from the cache');
    await ctx.setOffline(false);
  } finally { fs.writeFileSync(f,orig); }
  const reg=await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>r.update().then(()=>'done',()=>'err')));
  ok(reg==='done','reg.update() works');
  ok(!errs.length,'no page errors'+(errs.length?' '+errs[0]:''));
  await b.close(); console.log(fails?'FAILS '+fails:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('ERR',e.message); process.exit(1); });
