/* pan1: كفّة الأغلاط (v38) — الغلطة بتتسجّل أول ما تحصل (حتى جوه امتحان لسه ماتسلّمش)، وبتفضل لحد ما الطالب يشيلها بإيده،
   ومؤشر الطلبة الحاليين ما بيتأثّرش. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const errs=[];
async function mk(b,o){
  o=o||{}; const ctx=await b.newContext({viewport:{width:o.w||1100,height:900}});
  await ctx.addInitScript((o)=>{ try{ localStorage.setItem('im_lang',o.lang||'ar'); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1,'ann-honor-ready':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*30}));
  }catch(e){} },o);
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|ERR_|googletagmanager|fonts/i.test(m.text())) errs.push('console: '+m.text()); });
  await p.goto(SITE+(o.hash||'')); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(400); return p;
}
const reload=async(p)=>{ await p.reload(); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(400); };
const pickQs=(p,n)=>p.evaluate((n)=>IM.bank.subs.anatomy.qids.filter(id=>{ const Q=IM.bank.q[id]; return Q.elig&&Q.keys.length&&!Q.block&&Q.opts.length>=4&&!IM.st.ans[id]; }).slice(0,n),n);
const startSession=(p,qids,cfg)=>p.evaluate(({qids,cfg})=>{ const c=Object.assign({mode:'train',sid:'anatomy',secs:null,groups:null,dup:false,spectate:false,count:0,minutes:30},cfg||{}); const s=IM.newSession(c); s.items=qids.map((q,i)=>({u:String(i),q:q,r:0})); s.uid=s.items.length; IM.saveSession(s); location.hash='#/run/'+s.id; return s.id; },{qids,cfg});
const clickOpt=async(p,wrong)=>{ const o=await p.evaluate((wrong)=>{ const id=location.hash.split('/')[2]; const s=IM.findSession(id); const Q=IM.bank.q[s.items[s.idx].q]; const w=Q.opts.find(x=>Q.keys.indexOf(x.o)<0); return wrong?(w&&w.o):Q.keys[0]; },wrong); await p.click('.opt[data-o="'+o+'"]'); await p.waitForTimeout(450); };

(async()=>{
  const b=await chromium.launch();

  /* ---------- 1) تدريب: الغلطة بتتسجّل فورًا وبتفضل بعد الإجابة الصح ---------- */
  const p=await mk(b);
  const [q1,q2,q3,q4,q5,q6]=await pickQs(p,6);
  await startSession(p,[q1,q2]); await p.waitForSelector('.opt',{timeout:10000});
  await clickOpt(p,true);
  let s=await p.evaluate((q)=>({w:!!IM.st.wrong[q],lo:IM.st.ans[q].lo,ids:IM.wrongIds().indexOf(q)>-1}),q1);
  ok(s.w&&s.lo===0&&s.ids,'training: a wrong pick lands in the wrong pan the moment it is answered');
  const L0=await p.evaluate(()=>{ const L=IM.level(); return {wn:L.wrongNow,pan:IM.wrongIds().length}; });
  await p.evaluate((q)=>{ const Q=IM.bank.q[q]; IM.record(Q,Q.keys[0],4000); },q1);
  s=await p.evaluate((q)=>({w:!!IM.st.wrong[q],lo:IM.st.ans[q].lo,ids:IM.wrongIds().indexOf(q)>-1,L:(function(){ IM.levelReset(); const L=IM.level(); return {wn:L.wrongNow,pan:IM.wrongIds().length}; })()}),q1);
  ok(s.lo===1&&s.w&&s.ids,'answering the same question RIGHT later does not take it out of the pan');
  ok(L0.wn===1&&s.L.wn===0&&s.L.pan===L0.pan,'the improvement score still sees it as fixed (still-wrong 1 -> 0) while the pan keeps it ('+JSON.stringify(s.L)+')');
  await p.evaluate((q)=>{ const Q=IM.bank.q[q]; IM.record(Q,Q.opts.map(o=>o.o).find(l=>Q.keys.indexOf(l)<0),3000); },q1);
  ok(await p.evaluate((q)=>!!IM.st.wrong[q]&&IM.st.ans[q].lo===0&&IM.level().wrongNow===1,q1),'a new mistake on the same question counts as still wrong again');

  /* ---------- 2) مؤشر الطلبة الحاليين: نفس الأرقام بالظبط على بيانات قديمة ---------- */
  const ex=await mk(b);
  const exr=await ex.evaluate(()=>{
    const ids=IM.bank.order.filter(id=>{ const Q=IM.bank.q[id]; return Q.elig&&!IM.isPartial(Q.sid)&&Q.keys.length; }).slice(0,120);
    const dk=IM.dayKey(), A={}, W={}; const now=Date.now();
    ids.forEach((id,i)=>{ const Q=IM.bank.q[id], bad=Q.opts.map(o=>o.o).find(l=>Q.keys.indexOf(l)<0);
      if(i%4===0){ A[id]={n:1,c:0,f:bad,fo:0,ms:6000,d0:dk,l:bad,lo:0,ts:now}; W[id]=now; }                   /* غلط ولسه (متسجّل في الكفّة زي النظام القديم) */
      else if(i%4===1){ A[id]={n:2,c:1,f:bad,fo:0,ms:6000,d0:IM.addDays(dk,-3),l:Q.keys[0],lo:1,ts:now,mst:now-864e5,r:1,rt:now-864e5}; }   /* غلط وبعدين صح: القديم شالها من الكفّة */
      else A[id]={n:1,c:1,f:Q.keys[0],fo:1,ms:5000,d0:dk,l:Q.keys[0],lo:1,ts:now}; });
    IM.st.ans=A; IM.st.wrong=W; IM.levelReset(); const L=IM.level();
    return {wn:L.wrongNow,pan:IM.wrongIds().length,exp:ids.filter((id,i)=>i%4===0).length,raw:L.raw};
  });
  ok(exr.wn===exr.exp&&exr.pan===exr.exp,'an existing student (pan = still-wrong only) gets the same "still wrong" count as before: '+exr.wn+' = '+exr.pan);

  /* ---------- 3) الإزالة بإيد الطالب بس (زرار X في صفحة الكفّة) ---------- */
  await p.evaluate(()=>{ location.hash='#/papyrus/wrong'; }); await p.waitForSelector('.pp-i',{timeout:8000});
  const pg=await p.evaluate((q)=>{ const rows=[...document.querySelectorAll('.pp-i')]; return {n:rows.length,head:document.querySelector('.pg-h p').textContent.replace(/\s+/g,' '),fx:document.querySelectorAll('.pp-fx').length,del:!!document.querySelector('.pp-i .iconbtn[aria-label="شيل من الكفّة"]')}; });
  ok(/بتفضل هنا حتى لو جاوبتها صح/.test(pg.head)&&pg.del,'the pan page says mistakes stay until removed by hand, and each row has its X button');
  await p.evaluate((q)=>{ const Q=IM.bank.q[q]; IM.record(Q,Q.keys[0],3000); },q1);
  await p.waitForTimeout(400);
  const fx=await p.evaluate(()=>[...document.querySelectorAll('.pp-fx')].map(x=>x.textContent.trim()));
  ok(fx.length===1&&fx[0]==='اتحلّت','a mistake that was solved later is shown with a "solved" marker but is still listed ('+fx.join(',')+')');
  await p.click('.pp-i:has(.pp-fx) .iconbtn[aria-label="شيل من الكفّة"]'); await p.waitForTimeout(400);
  ok(await p.evaluate((q)=>!IM.st.wrong[q]&&IM.wrongIds().indexOf(q)<0&&!!IM.st.ans[q],q1),'the X button removes it from the pan, and the answer history stays');
  await p.evaluate(()=>IM.flush()); await reload(p);
  ok(await p.evaluate((q)=>!IM.st.wrong[q]&&IM.wrongIds().length===0&&!!IM.st.ans[q],q1),'the removal survives a reload');

  /* ---------- 4) الامتحان: الغلطة بتتسجّل أول ما تحصل، قبل التسليم، من غير ما تتكشف جوّه الامتحان ---------- */
  const e=await mk(b);
  const [a1,a2,a3]=await pickQs(e,3);
  await startSession(e,[a1,a2,a3],{mode:'water'}); await e.waitForSelector('.opt',{timeout:10000});
  await clickOpt(e,true);
  let x=await e.evaluate((q)=>({w:!!IM.st.wrong[q],ans:!!IM.st.ans[q],shown:IM.wrongIds().indexOf(q)>-1,open:!!IM.openExamIds()[q]}),a1);
  ok(x.w&&!x.ans&&!x.shown&&x.open,'exam: the wrong pick is saved to the pan at once, before submitting, but not scored yet and hidden from the pan lists');
  await e.evaluate(()=>{ location.hash='#/papyrus/wrong'; }); await e.waitForTimeout(700);
  ok(await e.evaluate(()=>document.querySelectorAll('.pp-i').length===0),'while the exam is open the pan page does not reveal which exam answers were wrong');
  await e.evaluate(()=>{ const s=Object.values(IM.sessions()).find(s=>s.state==='run'); location.hash='#/run/'+s.id; }); await e.waitForSelector('.opt',{timeout:10000});
  await clickOpt(e,false);
  x=await e.evaluate((q)=>({w:!!IM.st.wrong[q],ans:!!IM.st.ans[q]}),a1);
  ok(x.w&&!x.ans,'exam: changing the pick to the right answer before submitting does not take the mistake out of the pan');
  await e.evaluate(()=>IM.flush()); await reload(e);
  ok(await e.evaluate((q)=>!!IM.st.wrong[q],a1),'exam: the mistake is still there after the app is closed and reopened mid-exam (nothing is lost)');
  /* تسليم */
  await e.evaluate(()=>{ const s=Object.values(IM.sessions()).find(s=>s.state==='run'); location.hash='#/run/'+s.id; }); await e.waitForSelector('.opt',{timeout:10000});
  for(let i=0;i<2;i++){ await e.keyboard.press('Enter'); await e.waitForTimeout(250); }
  await e.keyboard.press('Enter'); await e.waitForSelector('.modal .btn.primary, .dlg .btn.primary',{timeout:6000});
  await e.click('.modal .btn.primary, .dlg .btn.primary'); await e.waitForFunction(()=>/#\/result\//.test(location.hash),{timeout:10000});
  x=await e.evaluate((a)=>({w:!!IM.st.wrong[a[0]],lo:IM.st.ans[a[0]]&&IM.st.ans[a[0]].lo,shown:IM.wrongIds().indexOf(a[0])>-1,un:!!IM.st.wrong[a[1]]||!!IM.st.wrong[a[2]],open:Object.keys(IM.openExamIds()).length}),[a1,a2,a3]);
  ok(x.w&&x.lo===1&&x.shown&&x.open===0,'after submitting: the answer is scored right, the mistake stays in the pan and now shows in the lists');
  ok(!x.un,'questions left unanswered in the exam are not added to the pan');
  /* امتحان تاني: غلط فعلًا لحد التسليم */
  const e2=await mk(b);
  const [c1,c2]=await pickQs(e2,2);
  await startSession(e2,[c1,c2],{mode:'water'}); await e2.waitForSelector('.opt',{timeout:10000});
  await clickOpt(e2,true); await e2.keyboard.press('Enter'); await e2.waitForTimeout(300); await clickOpt(e2,false);
  await e2.keyboard.press('Enter'); await e2.waitForSelector('.modal .btn.primary, .dlg .btn.primary',{timeout:6000}).catch(()=>{});
  if(await e2.evaluate(()=>!!document.querySelector('.modal .btn.primary, .dlg .btn.primary'))) await e2.click('.modal .btn.primary, .dlg .btn.primary');
  await e2.waitForFunction(()=>/#\/result\//.test(location.hash),{timeout:10000});
  x=await e2.evaluate((a)=>({w1:!!IM.st.wrong[a[0]],l1:IM.st.ans[a[0]].lo,w2:!!IM.st.wrong[a[1]],l2:IM.st.ans[a[1]].lo,n:IM.wrongIds().length}),[c1,c2]);
  ok(x.w1&&x.l1===0&&!x.w2&&x.l2===1&&x.n===1,'exam submitted with one wrong and one right: only the wrong one is in the pan');

  /* ---------- 5) تصحيح مفتاح بعد الإجابة: الغلطة الحقيقية بس هي اللي بتفضل ---------- */
  const f=await mk(b);
  const fr=await f.evaluate(()=>{ const id=Object.keys(IM.FIXES).find(k=>{ const F=IM.FIXES[k], Q=IM.bank.q[k]; return Q&&!F.off&&Q.fix&&Q.bk&&Q.keys.length===1&&Q.opts.length>=4&&!Q.gone; }); return id; });
  ok(!!fr,'found a corrected-key question to test the re-score rule ('+fr+')');
  const rr=await f.evaluate((id)=>{ const Q=IM.bank.q[id], dk=IM.dayKey(), now=Date.now(), old=Q.bk; const neu=Q.keys[0];
    IM.st.ans[id]={n:2,c:1,f:neu,fo:1,ms:5000,d0:dk,l:neu,lo:1,ts:now}; IM.st.wrong[id]=now; delete IM.st.ans[id].rk; IM.rescoreFixes();
    const a1={w:!!IM.st.wrong[id],fo:IM.st.ans[id].fo};
    IM.st.ans[id]={n:2,c:1,f:old,fo:0,ms:5000,d0:IM.addDays(dk,-2),l:neu,lo:1,ts:now,mst:now}; IM.st.wrong[id]=now; IM.rescoreFixes();
    const a2={w:!!IM.st.wrong[id],fo:IM.st.ans[id].fo,lo:IM.st.ans[id].lo};
    return {a1,a2}; },fr);
  ok(rr.a1.fo===1&&!rr.a1.w,'a student whose FIRST answer is right under the corrected key was never wrong: it leaves the pan');
  ok(rr.a2.fo===0&&rr.a2.lo===1&&rr.a2.w,'a student who first picked the old key and later the new one keeps it (they did err first)');

  /* ---------- 6) الإنجليزي ---------- */
  const en=await mk(b,{lang:'en',hash:'#/papyrus/wrong'});
  const [z1]=await pickQs(en,1);
  await en.evaluate((q)=>{ const Q=IM.bank.q[q]; IM.record(Q,Q.opts.map(o=>o.o).find(l=>Q.keys.indexOf(l)<0),3000); IM.record(Q,Q.keys[0],3000); },z1); await en.waitForTimeout(500);
  const et=await en.evaluate(()=>({head:document.querySelector('.pg-h p').textContent.replace(/\s+/g,' '),fx:[...document.querySelectorAll('.pp-fx')].map(x=>x.textContent.trim()+'|'+(x.getAttribute('title')||''))}));
  ok(!/[؀-ۿ]/.test(et.head)&&/stay here even if you answer them correctly/.test(et.head),'English: the pan page header is translated -> '+et.head.slice(0,70));
  ok(et.fx.length===1&&et.fx[0]==='Solved|You answered it correctly afterwards','English: the solved marker and its tooltip are translated -> '+et.fx.join(','));

  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' || '):''));
  await b.close(); console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0);
})();
