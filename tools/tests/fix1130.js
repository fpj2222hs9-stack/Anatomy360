/* fix1130: مراجعة 30 نوفمبر / 1 ديسمبر (v37) — g3_organ-10 اتشال، 7 أسئلة قيد المراجعة، g2_back-3 يقبل c بس،
   إشعار كبير أول ما الطالب يدخل (مرة واحدة) بزرار لصفحة التصحيحات، وفلتر بالمادة في صفحة التصحيحات. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const errs=[];
const REVIEW_NEW={ 'g2_axart-12':'c','g3_organ-6':'c','c3e-005':'b','c1z-267':'b','b11-055':'b','b02-062':'a,b' };

async function mk(b,o){
  o=o||{}; const ctx=await b.newContext({viewport:o.vp||{width:1100,height:900}});
  await ctx.addInitScript((o)=>{ try{ localStorage.setItem('im_lang',o.lang||'ar');
    if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify(o.seen||{'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:o.created||(Date.now()-864e5*30)}));
  }catch(e){} },o);
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET|Failed to load resource/.test(m.text())) errs.push('console: '+m.text()); });
  await p.goto(SITE+(o.hash||'')); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(o.wait==null?500:o.wait); return p;
}
const NOSEEN={'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'env-1201':1};      /* شاف إشعار 20 نوفمبر ولسه ماشافش إشعار v37 */

(async()=>{
  const b=await chromium.launch();

  /* ---------- 1) الداتا ---------- */
  const p=await mk(b);
  const d=await p.evaluate((REVIEW_NEW)=>{
    const q=id=>IM.bank.q[id], o={rv:{}};
    Object.keys(REVIEW_NEW).forEach(id=>{ const Q=q(id); o.rv[id]={keys:Q.keys.join(','),review:!!Q.review,fix:!!Q.fix,elig:!!Q.elig,why:(Q.rvwhy||'').length,on:(IM.REVIEW[id]||{}).on}; });
    { const Q=q('g3_w2-9'); o.w29={gone:!!Q.gone,keys:Q.keys.join(','),elig:!!Q.elig,inOrder:IM.bank.order.indexOf('g3_w2-9')>-1,inSec:IM.bank.subs[Q.sid].secs[Q.sec].qids.indexOf('g3_w2-9')>-1,why:Q.goneWhy||'',rv:!!IM.REVIEW['g3_w2-9']}; }
     { const Q=q('g3_organ-10'); o.o10={gone:!!Q.gone,keys:Q.keys.join(','),elig:!!Q.elig,inOrder:IM.bank.order.indexOf('g3_organ-10')>-1,inSec:IM.bank.subs[Q.sid].secs[Q.sec].qids.indexOf('g3_organ-10')>-1,why:Q.goneWhy||''}; }
    { const Q=q('g2_back-3'); o.b3={keys:Q.keys.join(','),bk:Q.bk||'',fix:!!Q.fix,review:!!Q.review,elig:!!Q.elig,gone:!!Q.gone,inFixes:!!IM.FIXES['g2_back-3'],inReview:!!IM.REVIEW['g2_back-3']}; }
    o.n={fixes:Object.keys(IM.FIXES).length,gone:Object.keys(IM.GONE).length,review:Object.keys(IM.REVIEW).length};
    o.counts={bio:IM.bank.subs.biochemistry.qids.length,ana:IM.bank.subs.anatomy.qids.length,his:IM.bank.subs.histology.qids.length};
    o.fs=IM.fixStats('2026-11-30'); o.fsAll=IM.fixStats();
    o.upd=(IM.UPDATES.find(x=>x.id==='fix-1130')||{}).text||'';
    return o; },REVIEW_NEW);
  Object.keys(REVIEW_NEW).forEach(id=>ok(d.rv[id].keys===REVIEW_NEW[id]&&d.rv[id].review&&!d.rv[id].fix&&d.rv[id].elig&&d.rv[id].why>40&&d.rv[id].on==='2026-11-30',id+': printed key '+REVIEW_NEW[id]+' stays, flagged under review with a reason, still counted'));
  ok(d.o10.gone&&d.o10.keys===''&&!d.o10.elig&&!d.o10.inOrder&&!d.o10.inSec&&/ISK 101/.test(d.o10.why),'g3_organ-10 (yolk sac): removed from the site, out of the order and the section, reason cites the department book');
  ok(d.w29.gone&&d.w29.keys===''&&!d.w29.elig&&!d.w29.inOrder&&!d.w29.inSec&&!d.w29.rv&&/ISK 101/.test(d.w29.why),'g3_w2-9 (Lungs / abnormal implantation sites): removed for good by the site owner, no longer under review, out of the order and the section');
  ok(d.b3.keys==='c'&&d.b3.bk===''&&!d.b3.fix&&!d.b3.review&&d.b3.elig&&!d.b3.gone&&!d.b3.inFixes&&!d.b3.inReview,'g2_back-3 (retract the scapula): only c (rhomboids) is accepted, b is wrong again, no review flag');
  ok(d.n.gone===48&&d.n.review===10&&d.n.fixes===29,'overlay sizes: 48 removed · 10 under review · 29 key entries ('+JSON.stringify(d.n)+')');
  ok(d.counts.bio===998-9-23&&d.counts.ana===844-11+1-2-1&&d.counts.his===1119,'counts: biochemistry '+d.counts.bio+', anatomy '+d.counts.ana+', histology '+d.counts.his);
  ok(d.fs.fix===0&&d.fs.gone===2&&d.fs.rv===6&&d.fs.add===0,'30 Nov batch numbers: 2 removed · 6 under review · no key changes ('+JSON.stringify(d.fs)+')');
  ok(d.fsAll.gone===48&&d.fsAll.rv===18&&d.fsAll.fix===22,'cumulative numbers: 22 corrected · 18 under review · 48 removed ('+JSON.stringify(d.fsAll)+')');
  ok(/اتشال سؤالين/.test(d.upd)&&/وبقى 6 أسئلة قيد المراجعة/.test(d.upd),'the 30 Nov bell entry text: '+d.upd.slice(0,80));

  /* ---------- 2) الإشعار الكبير ---------- */
  const a=await mk(b,{seen:NOSEEN,created:Date.parse('2026-11-10'),wait:200});
  await a.waitForSelector('.dlg-ann',{timeout:9000});
  const dlg=await a.evaluate(()=>{ const x=document.querySelector('.dlg-ann'), r=x.getBoundingClientRect(); return {t:x.textContent.replace(/\s+/g,' '),btn:[...x.querySelectorAll('.dlg-f .btn')].map(y=>y.textContent.trim()),prim:(x.querySelector('.dlg-f .btn.primary')||{}).textContent,hi:!!x.querySelector('li.ann-new'),hiT:(x.querySelector('li.ann-new')||{textContent:''}).textContent.replace(/\s+/g,' '),seen:!!IM.st.seen['ann-fix-1130'],modal:getComputedStyle(x).position,inView:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}; });
  ok(/تحديث جديد في تصحيحات الأسئلة/.test(dlg.t)&&/راجعنا أسئلة الإمبريو كلها/.test(dlg.t),'someone who only saw the 20 Nov notice gets the new big notice (embryology review headline)');
  ok(dlg.hi&&/سؤالين اتشال/.test(dlg.hiT)&&/6 أسئلة قيد المراجعة/.test(dlg.hiT),'the highlighted line states what is new: 2 removed and 6 under review -> '+dlg.hiT.slice(0,90));
  ok(/22 سؤال اتصحّح مفتاحه/.test(dlg.t)&&/18 سؤال قيد المراجعة/.test(dlg.t)&&/48 سؤال اتشال/.test(dlg.t),'the cumulative numbers are in the notice (22 / 18 / 48)');
  ok(/فلتر بالمادة/.test(dlg.t),'the notice tells students about the new subject filter');
  ok(dlg.btn[0]==='شوف الأسئلة المصححة'&&dlg.prim==='شوف الأسئلة المصححة'&&dlg.seen,'primary button is "see corrected questions"; the notice is marked seen as soon as it shows');
  ok(dlg.inView,'the notice fits inside the window');
  await a.click('.dlg-ann .btn.primary'); await a.waitForTimeout(500);
  ok(await a.evaluate(()=>location.hash==='#/corrections'&&!document.querySelector('.dlg-ann')),'the button closes the notice and opens the corrections page');
  await a.reload(); await a.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready); await a.waitForTimeout(3500);
  ok(await a.evaluate(()=>!document.querySelector('.dlg-ann')),'after a reload the notice does not come back (once only)');

  const seen=await mk(b,{created:Date.parse('2026-11-10'),wait:200}); await seen.waitForTimeout(3500);
  ok(await seen.evaluate(()=>!document.querySelector('.dlg-ann')),'someone who already saw the v37 notice never gets it again');
  const fresh=await mk(b,{seen:NOSEEN,created:Date.parse('2026-12-03'),wait:200}); await fresh.waitForTimeout(3500);
  ok(await fresh.evaluate(()=>!document.querySelector('.dlg-ann')&&!!IM.st.seen['ann-fix-1130']),'an account created after the release never saw the old keys, so no notice');
  const mb=await mk(b,{seen:NOSEEN,created:Date.parse('2026-11-10'),vp:{width:360,height:640},wait:200}); await mb.waitForSelector('.dlg-ann',{timeout:9000});
  const mob=await mb.evaluate(()=>{ const x=document.querySelector('.dlg-ann'); const bt=[...x.querySelectorAll('.dlg-f .btn')].map(y=>y.getBoundingClientRect()); return {noH:document.documentElement.scrollWidth<=document.documentElement.clientWidth,btnIn:bt.every(r=>r.left>=0&&r.right<=innerWidth),scroll:x.scrollHeight>=x.clientHeight}; });
  ok(mob.noH&&mob.btnIn,'on a 360px phone the notice has no sideways scroll and its buttons stay inside the screen');

  /* ---------- 3) فلتر المادة في صفحة التصحيحات ---------- */
  await a.evaluate(()=>{ location.hash='#/corrections'; }); await a.waitForTimeout(700);
  const ch=await a.evaluate(()=>[...document.querySelectorAll('.chips.sx-subj .tog')].map(x=>({t:x.textContent.replace(/\d+$/,'').trim(),n:+x.textContent.replace(/\D/g,''),on:x.classList.contains('on'),cls:x.className})));
  ok(ch.length===5&&ch[0].t==='كل المواد'&&ch[0].on,'the subject row has "all subjects" + the 4 subjects, "all" selected first ('+ch.map(x=>x.t+' '+x.n).join(' · ')+')');
  const exp=await a.evaluate(()=>{ const o={all:0}; const add=sid=>{ o[sid]=(o[sid]||0)+1; o.all++; }; IM.corrections().forEach(c=>add(c.q.sid)); [IM.REVIEW,IM.GONE].forEach(M=>Object.keys(M).forEach(id=>{ const Q=IM.bank.q[id]; if(Q) add(Q.sid); })); return o; });
  const sids=await a.evaluate(()=>IM.subjects.filter(s=>s.ready).map(s=>s.id));
  ok(ch[0].n===exp.all&&sids.every((s,i)=>ch[i+1].n===(exp[s]||0)),'the number on each chip = everything the page holds for that subject ('+JSON.stringify(exp)+')');
  const cnt=()=>a.evaluate(()=>({all:document.querySelectorAll('.pp-i').length,main:document.querySelectorAll('.pp-i:not(.static)').length,stat:document.querySelectorAll('.pp-i.static').length,secs:document.querySelectorAll('.pp-sec').length,empty:!!document.querySelector('.empty'),emptyT:(document.querySelector('.empty')||{textContent:''}).textContent.replace(/\s+/g,' ')}));
  const base=await cnt();
  ok(base.all===exp.all&&!base.empty,'"all subjects" lists every item ('+base.all+')');
  for(let i=1;i<=4;i++){
    await a.click('.chips.sx-subj .tog:nth-child('+(i+1)+')'); await a.waitForTimeout(350);
    const c=await cnt();
    const on=await a.evaluate(()=>[...document.querySelectorAll('.chips.sx-subj .tog.on')].map(x=>x.textContent.replace(/\d+$/,'').trim()));
    ok(on.length===1&&c.all===(exp[sids[i-1]]||0)&&!c.empty,'subject "'+on[0]+'": the page shows exactly its '+c.all+' items ('+c.main+' corrected + '+c.stat+' under review / removed)');
  }
  /* الأنسجة: ولا سؤال متصحّح مفتاحه، بس قيد المراجعة */
  await a.click('.chips.sx-subj .tog:nth-child(3)'); await a.waitForTimeout(300);
  const hist=await cnt();
  const hx=await a.evaluate(()=>{ let n=0; [IM.REVIEW,IM.GONE].forEach(M=>Object.keys(M).forEach(id=>{ const Q=IM.bank.q[id]; if(Q&&Q.sid==='histology') n++; })); return n; });
  ok(hist.all===exp.histology&&hist.stat===hx&&hist.secs>=1,'histology: its corrected keys on top ('+hist.main+') and only its own under-review / removed questions below ('+hist.stat+')');
  /* مع فلتر الحالة */
  await a.click('.chips.sx-subj .tog:nth-child(5)'); await a.waitForTimeout(300);
  await a.click('.chips:not(.sx-subj) .tog:nth-child(2)'); await a.waitForTimeout(300);
  const e1=await cnt();
  ok(e1.all===0&&e1.empty&&/مفيش أسئلة في المادة دي/.test(e1.emptyT)&&/كل المواد/.test(e1.emptyT),'physiology + "answered with the old key" (none) -> the empty message appears instead of a blank page');
  await a.click('.chips:not(.sx-subj) .tog:nth-child(1)'); await a.waitForTimeout(300);
  await a.click('.chips.sx-subj .tog:nth-child(2)'); await a.waitForTimeout(300);
  await a.click('.chips:not(.sx-subj) .tog:nth-child(3)'); await a.waitForTimeout(300);
  const e2=await a.evaluate(()=>({n:document.querySelectorAll('.pp-i:not(.static)').length,stat:document.querySelectorAll('.pp-i.static').length,all:document.querySelectorAll('.pp-i:not(.static)').length}));
  const e2x=await a.evaluate(()=>IM.corrections().filter(c=>c.q.sid==='anatomy'&&(c.q.late||'')>=IM.FIX_LAST).length);
  ok(e2.n===e2x&&e2.n>0,'anatomy + "last review": the list holds only the anatomy corrections of the last review ('+e2.n+')');
  await a.click('.chips:not(.sx-subj) .tog:nth-child(1)'); await a.click('.chips.sx-subj .tog:nth-child(1)'); await a.waitForTimeout(350);
  const back=await cnt();
  ok(back.all===base.all,'back to "all subjects" restores the full page ('+back.all+')');
  ok(await a.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'no sideways scroll on the corrections page');
  const mp=await mk(b,{vp:{width:360,height:740},hash:'#/corrections',wait:700});
  const mpc=await mp.evaluate(()=>{ const r=document.querySelector('.chips.sx-subj').getBoundingClientRect(), bs=[...document.querySelectorAll('.chips.sx-subj .tog')].map(x=>x.getBoundingClientRect()); return {noH:document.documentElement.scrollWidth<=document.documentElement.clientWidth,within:bs.every(x=>x.left>=-1&&x.right<=innerWidth+1),tall:bs.every(x=>x.height>=34)}; });
  ok(mpc.noH&&mpc.within&&mpc.tall,'on a 360px phone the subject chips wrap inside the screen and stay tappable');
  const dk=await b.newContext({viewport:{width:390,height:800},colorScheme:'dark'}); await dk.addInitScript(()=>{ try{ localStorage.setItem('im_lang','ar'); localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1})); localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*30})); }catch(e){} });
  const dp=await dk.newPage(); await dp.goto(SITE+'#/corrections'); await dp.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready); await dp.waitForTimeout(700);
  await dp.click('.chips.sx-subj .tog:nth-child(2)'); await dp.waitForTimeout(300);
  const dkc=await dp.evaluate(()=>{ const x=document.querySelector('.chips.sx-subj .tog.on'), cs=getComputedStyle(x); const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(Number); const L=c=>{ const f=v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]); }; const a=L(rgb(cs.color)), bg=L(rgb(cs.backgroundColor)); return (Math.max(a,bg)+.05)/(Math.min(a,bg)+.05); });
  ok(dkc>=4.5,'dark mode: the selected subject chip is readable (contrast '+dkc.toFixed(1)+':1)');

  /* ---------- 4) الإنجليزي ---------- */
  const en=await mk(b,{lang:'en',seen:NOSEEN,created:Date.parse('2026-11-10'),wait:200});
  await en.waitForSelector('.dlg-ann',{timeout:9000});
  const AR=/[؀-ۿ]/;
  const et=await en.evaluate(()=>{ const x=document.querySelector('.dlg-ann'); return {t:x.textContent.replace(/\s+/g,' '),btn:[...x.querySelectorAll('.dlg-f .btn')].map(y=>y.textContent.trim())}; });
  ok(!AR.test(et.t)&&et.btn.every(x=>!AR.test(x)),'English: the big notice has no Arabic left -> '+et.t.slice(0,120));
  ok(/two questions removed and 6 questions under review/.test(et.t),'English: the highlighted line reads "two questions removed and 6 questions under review"');
  await en.click('.dlg-ann .btn.primary'); await en.waitForTimeout(600);
  const es=await en.evaluate(()=>({sub:[...document.querySelectorAll('.chips.sx-subj .tog')].map(x=>x.textContent.replace(/\s+/g,' ').trim()),url:location.hash}));
  ok(es.url==='#/corrections'&&es.sub.length===5&&es.sub.every(x=>!AR.test(x)),'English: subject chips are translated -> '+es.sub.join(' | '));
  await en.click('.chips.sx-subj .tog:nth-child(5)'); await en.waitForTimeout(300); await en.click('.chips:not(.sx-subj) .tog:nth-child(2)'); await en.waitForTimeout(300);
  const emp=await en.evaluate(()=>(document.querySelector('.empty')||{textContent:''}).textContent.replace(/\s+/g,' '));
  ok(emp&&!AR.test(emp)&&/No questions/i.test(emp),'English: the empty message is translated -> '+emp.slice(0,100));
  const why=await en.evaluate(()=>{ const o={}; Object.keys(IM.REVIEW).filter(id=>IM.REVIEW[id].on==='2026-11-30').forEach(id=>{ o['review '+id]=IM.tr(IM.REVIEW[id].why); }); o['gone g3_organ-10']=IM.tr(IM.GONE['g3_organ-10'].why); o['gone g3_w2-9']=IM.tr(IM.GONE['g3_w2-9'].why); const bell=IM.UPDATES.find(x=>x.id==='fix-1130'); o['bell title']=IM.tr(bell.title); o['bell text']=IM.tr(bell.text); return o; });
  Object.keys(why).forEach(k=>ok(!AR.test(why[k]),'English: '+k+' is fully translated -> '+why[k].slice(0,70)));

  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' || '):''));
  await b.close(); console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0);
})();
