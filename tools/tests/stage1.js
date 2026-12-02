/* stage1: أيام الشروق المطلوبة لامتحان الترقية اتقلّت للتلت (v38): 7/15/25/35/45/60 ← 2/5/8/12/15/20،
   ووزن الانتظام في المؤشر فضل 5 من 100، ومؤشر الطلبة الحاليين ما اتغيّرش، والمستوفيين الشرط بياخدوا مرحلتهم أول ما الموقع يفتح. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const errs=[];
async function mk(b,o){
  o=o||{}; const ctx=await b.newContext({viewport:{width:o.w||1100,height:900}});
  await ctx.addInitScript((o)=>{ try{ localStorage.setItem('im_lang',o.lang||'ar'); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1,'ann-honor-ready':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*60}));
  }catch(e){} },o);
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|ERR_|googletagmanager|fonts/i.test(m.text())) errs.push('console: '+m.text()); });
  await p.goto(SITE+(o.hash||'')); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(o.wait==null?300:o.wait); return p;
}
const reload=async(p,wait)=>{ await p.reload(); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(wait||300); };

(async()=>{
  const b=await chromium.launch();
  const p=await mk(b);

  /* ---------- 1) الجدول ---------- */
  const t=await p.evaluate(()=>({st:IM.STAGES.map(s=>({n:s.n,min:s.min,open:s.open,days:s.days,trial:s.trial,tq:s.tq})),W:IM.LEVEL_WEIGHTS}));
  ok(JSON.stringify(t.st.map(s=>s.days))==='[2,5,8,12,15,20]','days required per stage: '+t.st.map(s=>s.days).join(' / ')+' (a third of 7/15/25/35/45/60, so the last stage "Imhotep · First Physician" needs 20)');
  ok(JSON.stringify(t.st.map(s=>[s.min,s.open,s.trial,s.tq]))==='[[70,50,0,0],[80,65,80,60],[85,75,85,60],[91,85,90,60],[96,95,95,60],[98,100,97,100]]','the other gates (index, opened %, trial score, trial size) are untouched');
  ok(JSON.stringify(t.W)==='{"mastery":55,"accuracy":25,"consistency":5,"improvement":10,"achievements":5}'&&Object.values(t.W).reduce((a,x)=>a+x,0)===100,'index weights unchanged: consistency stays 5 of 100');

  /* ---------- 2) شروط كل مرحلة ---------- */
  const g=await p.evaluate(()=>IM.STAGES.map(s=>{ const L=(d)=>({idx:100,openPct:100,litAll:d}); const r=x=>IM.stageReqs(s,x).find(y=>y.id==='days');
    return {n:s.n,need:r(L(0)).need,below:r(L(s.days-1)).ok,at:r(L(s.days)).ok,openBelow:IM.trialOpen(s,L(s.days-1)),openAt:IM.trialOpen(s,L(s.days))}; }));
  ok(g.every(x=>!x.below&&x.at),'each stage: one day short = not enough, exactly the required days = enough');
  ok(g.slice(1).every(x=>!x.openBelow&&x.openAt),'the promotion exam of stages 2-6 opens exactly when the lowered days are reached (index and opened % permitting)');
  ok(g[5].need===20&&!g[5].below&&g[5].at,'stage 6 (the First Physician): 20 sunrise days');

  /* ---------- 3) المؤشر ما اتغيّرش ---------- */
  const idx=await p.evaluate(()=>{
    const ids=IM.bank.order.filter(id=>{ const Q=IM.bank.q[id]; return Q.elig&&!IM.isPartial(Q.sid)&&Q.keys.length; }).slice(0,400), dk=IM.dayKey(), now=Date.now();
    const A={}; ids.forEach((id,i)=>{ const Q=IM.bank.q[id], bad=Q.opts.map(o=>o.o).find(l=>Q.keys.indexOf(l)<0); A[id]=(i%5===0)?{n:1,c:0,f:bad,fo:0,ms:6000,d0:dk,l:bad,lo:0,ts:now}:{n:1,c:1,f:Q.keys[0],fo:1,ms:5000,d0:dk,l:Q.keys[0],lo:1,ts:now}; });
    IM.st.ans=A; IM.st.wrong={}; Object.keys(A).forEach(id=>{ if(!A[id].lo) IM.st.wrong[id]=now; });
    const days={}; for(let i=0;i<26;i++){ days[IM.addDays(dk,-i)]={n:60,ok:50,ms:1}; } IM.st.days=days; IM.levelReset();
    const a=IM.level(); const mine={raw:a.raw,idx:a.idx,cons:a.parts.consistency,pts:a.pts.consistency,lit30:a.lit30,litAll:a.litAll};
    const old=IM.STAGES.map(s=>s.days); [7,15,25,35,45,60].forEach((d,i)=>IM.STAGES[i].days=d); IM.levelReset(); const o=IM.level(); const before={raw:o.raw,idx:o.idx,xp:o.xp}; IM.STAGES.forEach((s,i)=>s.days=old[i]); IM.levelReset(); const n2=IM.level();
    return {mine,before,after:{raw:n2.raw,idx:n2.idx,xp:n2.xp}}; });
  ok(idx.mine.lit30===26&&idx.mine.cons===1&&idx.mine.pts===5,'consistency still reaches its full 5 points at 26 lit days out of the last 30 ('+JSON.stringify({lit30:idx.mine.lit30,pts:idx.mine.pts})+')');
  ok(idx.before.raw===idx.after.raw&&idx.before.idx===idx.after.idx&&idx.before.xp===idx.after.xp,'the student index and XP are identical with the old and the new day table (raw '+idx.after.raw.toFixed(3)+', index '+idx.after.idx+')');

  /* ---------- 4) الطالب الحالي اللي مستوفي الشرط ياخد مرحلته أول ما الموقع يفتح ---------- */
  const seed=async(q,lit)=>{
    await q.evaluate((lit)=>{
      const ids=IM.bank.order.filter(id=>{ const Q=IM.bank.q[id]; return Q.elig&&!IM.isPartial(Q.sid)&&Q.keys.length; }), dk=IM.dayKey(), now=Date.now(), A={};
      ids.forEach(id=>{ const Q=IM.bank.q[id]; A[id]={n:1,c:1,f:Q.keys[0],fo:1,ms:5000,d0:IM.addDays(dk,-9),l:Q.keys[0],lo:1,ts:now}; });
      const days={}; for(let i=1;i<=lit;i++) days[IM.addDays(dk,-i)]={n:60,ok:55,ms:1};
      localStorage.setItem('im_ans',JSON.stringify(A)); localStorage.setItem('im_days',JSON.stringify(days)); localStorage.setItem('im_wrong','{}'); localStorage.setItem('im_carto',JSON.stringify({tier:0,at:{},trials:{},weekly:[]})); },lit);
    await reload(q,2500);
  };
  const s2=await mk(b,{wait:200}); await seed(s2,2);
  const r2=await s2.evaluate(()=>{ const L=IM.level(); return {tier:IM.st.carto.tier,idx:L.idx,open:Math.floor(L.openPct),lit:L.litAll,reqs:IM.stageReqs(IM.STAGES[0],L).map(x=>x.id+':'+x.ok).join(',')}; });
  ok(r2.lit===2&&r2.idx>=70&&r2.open>=50&&r2.tier>=1,'a student with 2 lit days, index '+r2.idx+' and '+r2.open+'% opened gets the first stage on opening the site, without answering anything ('+r2.reqs+', tier '+r2.tier+')');
  const s1=await mk(b,{wait:200}); await seed(s1,1);
  const r1=await s1.evaluate(()=>({tier:IM.st.carto.tier,lit:IM.level().litAll}));
  ok(r1.lit===1&&r1.tier===0,'with only 1 lit day the first stage is still locked');
  await s2.evaluate(()=>{ location.hash='#/cartouche'; }); await s2.waitForTimeout(900);
  const pg=await s2.evaluate(()=>({txt:document.body.innerText.replace(/\s+/g,' ')}));
  ok(/\b2\b/.test(pg.txt)&&!/\b7 يوم\b/.test(pg.txt),'the cartouche page renders without errors for the upgraded student');

  /* ---------- 5) صفحة الخرطوشة بتعرض الأيام الجديدة ---------- */
  const c6=await mk(b,{wait:300});
  await c6.evaluate(()=>{ IM.st.carto.tier=5; IM.save('carto'); location.hash='#/cartouche'; }); await c6.waitForTimeout(1000);
  const rows=await c6.evaluate(()=>[...document.querySelectorAll('article.cp-sg')].map(a=>{ const li=[...a.querySelectorAll('.cp-rl li')].find(x=>/أيام شروق/.test(x.textContent)); return li?li.textContent.replace(/\s+/g,' ').trim():''; }));
  ok(rows.length===6,'the cartouche page shows the six stage cards');
  ok(/\b20\b/.test(rows[5])&&!/\b60\b/.test(rows[5]),'the last stage card shows 20 sunrise days, not 60');

  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' || '):''));
  await b.close(); console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0);
})();
