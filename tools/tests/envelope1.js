/* envelope1: الظرف المختوم — بيظهر للكل مرة واحدة بعد الجولة (مش وسط الامتحان)، مختوم ولازم يتفتح، ومينفعش يتقفل غير لما الطالب يكتب رسالة،
   الرسالة بتتبعت على قناة البلاغات باسم الطالب، ولو النت واقع بتتحفظ وتتبعت بعدين، والنسخة الإنجليزية من غير عربي. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const AR=/[\u0600-\u06FF]/;
async function mk(b,{lang='ar',name='سيف',seen}={}){
  const ctx=await b.newContext({viewport:{width:420,height:820}});
  await ctx.addInitScript(o=>{ try{ localStorage.setItem('im_lang',o.lang); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify(o.seen)); localStorage.setItem('im_user',JSON.stringify({name:o.name,v:1,created:Date.now()-864e5*30})); }catch(e){} },
    {lang,name,seen:seen||{'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1}});
  const posts=[]; await ctx.route('https://script.google.com/**',async r=>{ const rq=r.request(); if(rq.method()==='POST') posts.push(Object.fromEntries(new URLSearchParams(rq.postData()||''))); await r.fulfill({status:200,body:'ok',headers:{'access-control-allow-origin':'*'}}); });
  return {ctx,posts};
}
(async()=>{
  const b=await chromium.launch();
  /* 1) timing + sealed envelope */
  let {ctx,posts}=await mk(b); let p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000});
  await p.evaluate(()=>history.replaceState(null,'','#/run/x'));
  ok(await p.evaluate(()=>IM.envelope._clear())===false,'inside an exam (#/run) the envelope waits');
  await p.evaluate(()=>history.replaceState(null,'','#/result'));
  ok(await p.evaluate(()=>IM.envelope._clear())===false,'on the result screen it still waits');
  await p.evaluate(()=>history.replaceState(null,'','#/'));
  await p.waitForSelector('.env-ov',{timeout:8000});
  ok(true,'after the exam (back on a normal page) the envelope appears by itself');
  const s1=await p.evaluate(()=>({seal:!!document.querySelector('.env-seal svg'),flap:!!document.querySelector('.env-flap'),card:!!document.querySelector('.env-card'),btn:document.querySelector('.env-wrap').getAttribute('aria-label')}));
  ok(s1.seal&&s1.flap&&!s1.card,'it is a sealed envelope with the site seal (pyramid) and no letter yet');
  /* 2) open */
  await p.click('.env-wrap'); await p.waitForSelector('.env-card',{timeout:5000});
  const s2=await p.evaluate(()=>({t:document.querySelector('.env-card').textContent.replace(/\s+/g,' '),dis:document.querySelector('.env-send').disabled,name:document.querySelector('.env-sub b').textContent}));
  ok(/السلام عليكم و رحمة الله و بركاته/.test(s2.t)&&/وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ/.test(s2.t)&&/تفاءلو بالخير تجدوه/.test(s2.t),'clicking opens the letter with the full message');
  ok(/شاركنا رايك عشان نحسن تجربتك معانا/.test(s2.t)&&s2.name==='سيف','the feedback box is there and shows the registered user name');
  ok(s2.dis===true,'send is locked while the box is empty');
  /* 3) cannot be dismissed */
  await p.keyboard.press('Escape'); await p.mouse.click(5,5); await p.evaluate(()=>{ location.hash='#/library'; }); await p.waitForTimeout(500);
  ok(await p.locator('.env-ov').count()===1,'Escape, a click outside and navigating do not close it');
  await p.fill('.env-card textarea','a'); ok(await p.locator('.env-send').isDisabled(),'one character is not enough');
  await p.fill('.env-card textarea','   '); ok(await p.locator('.env-send').isDisabled(),'spaces only are not enough');
  /* the fix announcement must not pop over it */
  ok(await p.locator('.dlg-ann').count()===0,'no other announcement shows over the envelope');
  /* 4) send */
  await p.fill('.env-card textarea','جزاك الله خيرًا يا دكتور، الموقع ساعدني جدًا'); ok(await p.locator('.env-send').isEnabled(),'a real message unlocks send');
  await p.click('.env-send'); await p.waitForFunction(()=>!document.querySelector('.env-ov'),{timeout:8000});
  ok(posts.length===1,'exactly one message reached the report endpoint ('+posts.length+')');
  const m=posts[0]||{};
  ok(m.name==='سيف'&&m.note==='جزاك الله خيرًا يا دكتور، الموقع ساعدني جدًا'&&m.type==='feedback'&&m.qid==='ENVELOPE-1201'&&m.subject==='feedback','payload: user name + the message + type feedback ('+JSON.stringify(m).slice(0,150)+')');
  ok(await p.evaluate(()=>!!JSON.parse(localStorage.getItem('im_seen')||'{}')['env-1201']),'it is marked as seen after sending');
  await p.reload(); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready); await p.waitForTimeout(3500);
  ok(await p.locator('.env-ov').count()===0,'after a reload it does not come back');
  ok(!errs.length,'no page errors'+(errs.length?' '+errs[0]:'')); await ctx.close();
  /* 5) a student who reloads before writing gets it again (the seen flag is only set on send) */
  ({ctx,posts}=await mk(b)); p=await ctx.newPage(); await p.goto(SITE); await p.waitForSelector('.env-ov',{timeout:10000}); await p.click('.env-wrap'); await p.waitForSelector('.env-card');
  await p.reload(); await p.waitForSelector('.env-ov',{timeout:10000}); ok(true,'reloading without writing brings the envelope back'); await ctx.close();
  /* 6) offline: the message is saved, the student is not locked, and it is sent when the net returns */
  ({ctx,posts}=await mk(b)); p=await ctx.newPage(); await p.goto(SITE); await p.waitForSelector('.env-ov',{timeout:10000}); await p.click('.env-wrap'); await p.waitForSelector('.env-card');
  await ctx.setOffline(true); await p.fill('.env-card textarea','offline message'); await p.click('.env-send');
  await p.waitForFunction(()=>!document.querySelector('.env-ov'),{timeout:8000});
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('im_env_q')||'[]').length)===1&&posts.length===0,'offline: the envelope closes and the message waits in the queue');
  await ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online'))); await p.waitForTimeout(2500);
  ok(posts.length===1&&posts[0].note==='offline message'&&await p.evaluate(()=>JSON.parse(localStorage.getItem('im_env_q')||'[]').length)===0,'back online: the queued message is delivered and the queue is empty'); await ctx.close();
  /* 7) English */
  ({ctx,posts}=await mk(b,{lang:'en',name:'Ali'})); p=await ctx.newPage(); await p.goto(SITE); await p.waitForSelector('.env-ov',{timeout:10000});
  const h1=await p.evaluate(()=>document.querySelector('.env-ov').textContent+' '+document.querySelector('.env-wrap').getAttribute('aria-label'));
  ok(!AR.test(h1)&&/Tap the envelope/.test(h1),'English: the sealed envelope has no Arabic left');
  await p.click('.env-wrap'); await p.waitForSelector('.env-card'); await p.waitForTimeout(400);
  const h2=await p.evaluate(()=>({t:document.querySelector('.env-card').textContent.replace(/\s+/g,' '),ph:document.querySelector('.env-card textarea').getAttribute('placeholder'),al:document.querySelector('.env-card textarea').getAttribute('aria-label')}));
  ok(!AR.test(h2.t+h2.ph+h2.al),'English: the letter and the box have no Arabic left'+(AR.test(h2.t)?' → '+h2.t.slice(0,120):''));
  ok(/Peace be upon you/.test(h2.t)&&/Share your opinion/.test(h2.t)&&/Sent under the name: Ali/.test(h2.t),'English: the message and the user name read correctly');
  await ctx.close(); await b.close(); console.log(fails?'FAILS '+fails:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('ERR',e.message); process.exit(1); });
