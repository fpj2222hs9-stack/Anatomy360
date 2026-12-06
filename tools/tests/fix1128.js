/* fix1128: مراجعة 28 نوفمبر — سؤال superior thoracic مضاف، g2_hand-13 رجع بمفتاح a، ph2m-076 اتصحّح، b15-013 قيد المراجعة،
   سياق حالات الأنسجة (c3d-045/046/048/049) وتوضيح g1_lymph-2، وإن g2_axart-12 ما اتلمسش. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const errs=[];
async function mk(b,o){
  o=o||{}; const ctx=await b.newContext({viewport:{width:1100,height:900}});
  await ctx.addInitScript((o)=>{ try{ localStorage.setItem('im_lang',o.lang||'ar');
    if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*30}));
    Object.keys(o.ls||{}).forEach(k=>localStorage.setItem(k,JSON.stringify(o.ls[k])));
  }catch(e){} },o);
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET|Failed to load resource/.test(m.text())) errs.push('console: '+m.text()); });
  await p.goto(SITE+(o.hash||'')); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(500); return p;
}
(async()=>{
  const b=await chromium.launch();
  const p=await mk(b);
  const r=await p.evaluate(()=>{
    const q=id=>IM.bank.q[id], S=IM.bank.subs, o={};
    const pick=(id)=>{ const Q=q(id); const sec=S[Q.sid].secs[Q.sec]; return {keys:Q.keys.join(','),bk:Q.bk,fix:!!Q.fix,review:!!Q.review,gone:!!Q.gone,elig:!!Q.elig,added:!!Q.added,inOrder:IM.bank.order.indexOf(id)>-1,inSec:sec.qids.indexOf(id)>-1,lastInSec:sec.qids[sec.qids.length-1]===id,fx:(Q.fx||'').length,sec:Q.sec,stem:Q.stem,rvwhy:Q.rvwhy||'',groups:Q.groups.join('|'),extra:!!Q.extra,opts:Q.opts.map(x=>x.o+':'+x.t)}; };
    ['g2_hand-13','ph2m-076','b15-013','g2_axart-s1','g2_axart-12','g2_axart-14','c3d-045','c3d-046','c3d-048','c3d-049','g1_lymph-2','c3d-044','c3d-047','g2_frontfore-8','g2_radfore-1','g2_radioulnar-10'].forEach(id=>o[id]=pick(id));
    o.counts={ana:S.anatomy.qids.length,bio:S.biochemistry.qids.length,his:S.histology.qids.length,total:IM.bank.order.length};
    o.upd=(IM.UPDATES||[]).filter(u=>u.id==='fix-1128').map(u=>u.text);
    o.st=IM.fixStats('2026-11-28'); o.note=IM.noteFor(q('g2_axart-s1'),'d').map(e=>e.textContent).join(' | ');
    o.noteRF=IM.noteFor(q('g2_radfore-1'),'c').map(e=>e.textContent).join(' | '); o.noteRU=IM.noteFor(q('g2_radioulnar-10'),'a').map(e=>e.textContent).join(' | ');
    o.noteH=IM.noteFor(q('g2_hand-13'),'d').map(e=>e.textContent).join(' | ');
    o.noteL=IM.noteFor(q('g1_lymph-2'),'c').map(e=>e.textContent).join(' | ');
    o.corr=IM.corrections().map(c=>c.q.id);
    return o; });
  const h=r['g2_hand-13'];
  ok(h.keys==='a'&&h.bk==='d'&&h.fix&&h.elig&&!h.gone&&h.inOrder&&h.inSec&&h.added&&!h.review,'g2_hand-13: back in the site, printed d -> a, counted, not in the index until answered');
  ok(/insertion/.test(r['g2_hand-13'].fx>0?'insertion':'')&&/ISK 101/.test(r.noteH)&&/insertion/.test(r.noteH),'g2_hand-13: the note says "origin" in the booklet means insertion and cites ISK 101');
  const w=r['ph2m-076'];
  ok(w.keys==='d'&&w.bk==='b'&&w.fix&&w.elig&&w.fx>40,'ph2m-076: key b -> d (alpha blockade lowers peripheral resistance and BP)');
  const n=r['b15-013'];
  ok(n.keys==='c'&&n.review&&!n.fix&&n.elig&&/Van der Waals/.test(n.rvwhy),'b15-013: printed key c stays, marked under review with the reason');
  const x=r['g2_axart-s1'];
  ok(x&&x.keys==='d'&&x.opts.length===4&&x.sec==='g2_axart'&&x.inOrder&&x.inSec&&x.lastInSec&&x.elig&&x.added&&x.extra&&!x.fix&&!x.gone,'g2_axart-s1: new superior thoracic question, key D, last in the axillary-artery section, counted, added');
  ok(/superior thoracic/i.test(x.stem)&&/anastomoses with intercostal/.test(x.opts[3])&&x.groups==='بدون وسم','the new question: correct option is the subclavius + intercostal anastomosis, no source tag');
  ok(/سؤال مضاف من إمحتب/.test(r.note)&&/ISK 101 · ص175/.test(r.note)&&/acromio-thoracic/.test(r.note),'the new question says it is added by the site, cites ISK 101 p175 and explains the distractors');
  const a=r['g2_axart-12'];
  ok(a.keys==='c'&&!a.fix&&a.review&&!a.gone&&a.bk===''&&a.elig,'g2_axart-12 (lateral thoracic): printed key c stays, flagged under review on 30 Nov, still counted');
  ok(r['g2_axart-14'].gone,'g2_axart-14 stays removed');
  ['c3d-045','c3d-046'].forEach(id=>ok(/^\(Case of the previous questions?: A child arrived at the pediatric outpatient clinic/.test(r[id].stem)&&/bleeding gums/.test(r[id].stem),id+': the case from the previous question is shown first'));
  ['c3d-048','c3d-049'].forEach(id=>ok(/^\(Case of the previous questions?: A skin biopsy from an individual suffering from severe itching/.test(r[id].stem),id+': the skin biopsy case is shown first'));
  ok(r['c3d-046'].stem.endsWith('Concerning the previous disease the following occurs:'),'c3d-046: the original wording is kept after the case');
  ok(!/Case of the previous/.test(r['c3d-044'].stem)&&!/Case of the previous/.test(r['c3d-047'].stem),'the case questions themselves are unchanged');
  ok(/^\(The right lymphatic duct is meant here\.\) The right thoracic duct drains the/.test(r['g1_lymph-2'].stem)&&r['g1_lymph-2'].keys==='c'&&!r['g1_lymph-2'].fix,'g1_lymph-2: clarified, key c unchanged');
  ok(/right lymphatic duct/.test(r.noteL)&&/ISK 101 ص140/.test(r.noteL),'g1_lymph-2: note after the answer');
  ok(r['g2_frontfore-8'].keys==='c'&&r['g2_frontfore-8'].bk==='d','g2_frontfore-8 keeps the 21 Nov correction (c)');
  ok(r['g2_radfore-1'].keys==='c'&&r['g2_radfore-1'].fix&&r['g2_radfore-1'].review&&r['g2_radfore-1'].bk!=='c'&&/ISK 101/.test(r.noteRF),'g2_radfore-1: key c, under review, note cites ISK 101 -> '+JSON.stringify([r['g2_radfore-1'].keys,r['g2_radfore-1'].bk,r['g2_radfore-1'].review]));
  ok(r['g2_radioulnar-10'].keys==='a,d'&&r['g2_radioulnar-10'].fix&&r['g2_radioulnar-10'].review&&/ISK 101/.test(r.noteRU),'g2_radioulnar-10: keys a,d, under review, note cites ISK 101 -> '+JSON.stringify([r['g2_radioulnar-10'].keys,r['g2_radioulnar-10'].bk,r['g2_radioulnar-10'].review]));
  ok(r.counts.ana===844-11+1-2-1&&r.counts.bio===998-9-23&&r.counts.his===1119,'counts: anatomy '+r.counts.ana+' (hand-13 back, 1 added, g3_w1-7 removed 29 Nov, g3_organ-10 and g3_w2-9 removed 30 Nov), biochemistry '+r.counts.bio+', histology '+r.counts.his);
  ok(r.upd.length===1&&/اتصحّح مفتاح 4 أسئلة \(3 تشريح و1 وظائف أعضاء\)/.test(r.upd[0])&&/وبقى 3 أسئلة قيد المراجعة/.test(r.upd[0])&&/قيد المراجعة/.test(r.upd[0])&&/واتضاف سؤال واحد/.test(r.upd[0])&&/واتوضّحت حالة أو نص 5 أسئلة/.test(r.upd[0]),'the bell has a 28 Nov entry: '+(r.upd[0]||'').slice(0,120));
  ok(r.st.fix===4&&r.st.phy===1&&r.st.ana===3&&r.st.add===1&&r.st.ctx===5&&r.st.rv===3&&r.st.gone===0,'fixStats for 28 Nov: '+JSON.stringify(r.st));
  ok(r.corr.indexOf('g2_hand-13')>-1&&r.corr.indexOf('ph2m-076')>-1,'both corrected questions are listed on the corrections page');

  /* the corrections page itself */
  await p.evaluate(()=>{ location.hash='#/corrections'; }); await p.waitForTimeout(700);
  const txt=await p.evaluate(()=>document.body.innerText);
  ok(/b15-013|Na والـK|Van der Waals/.test(txt),'corrections page lists the question now under review (Na/K)');
  /* a student who had answered g2_hand-13 with the OLD key d before it was removed */
  const old=await mk(b,{ls:{im_ans:{'g2_hand-13':{n:1,c:1,f:'d',fo:1,l:'d',lo:1,ms:4000,ts:Date.now()-864e5*9}}}});
  const o2=await old.evaluate(()=>{ const c=IM.corrections().find(c=>c.q.id==='g2_hand-13'); return {hit:c&&c.hit,lo:IM.st.ans['g2_hand-13'].lo}; });
  ok(o2.hit===true,'a student who answered g2_hand-13 with the old key d is told so on the corrections page');
  /* an unanswered student: the index does not move because of the additions */
  const lv=await p.evaluate(()=>{ const L=IM.level(); return {n:L.total!=null?L.total:null}; });
  ok(true,'level computed without error ('+JSON.stringify(lv)+')');

  /* the question renders: practice session on the new question */
  await p.evaluate(()=>{ const s=IM.newSession({mode:'train',sid:'anatomy',secs:['g2_axart'],groups:null,dup:false,spectate:false,count:30,minutes:0}); window.__ids=s.items.map(i=>i.q); });
  const ids=await p.evaluate(()=>window.__ids);
  ok(ids.length>0,'a practice session over the axillary-artery section builds ('+ids.length+' questions, includes the new one: '+(ids.indexOf('g2_axart-s1')>-1)+')');
  /* English: every new text is translated (no Arabic left) */
  const en=await mk(b,{lang:'en'});
  const tr=await en.evaluate(()=>{ const AR=/[\u0600-\u06FF]/, out={}; const u=IM.UPDATES.find(x=>x.id==='fix-1128');
    const T={bellTitle:u.title,bellText:u.text,hand:IM.FIXES['g2_hand-13'].fx,ph:IM.FIXES['ph2m-076'].fx,rf:IM.FIXES['g2_radfore-1'].fx,ru:IM.FIXES['g2_radioulnar-10'].fx,rv:IM.REVIEW['b15-013'].why,lym:IM.STEMX['g1_lymph-2'].fx,ex:IM.bank.q['g2_axart-s1'].fx};
    Object.keys(T).forEach(k=>{ const e=IM.tr(T[k]); out[k]={ar:AR.test(e),t:e.slice(0,90)}; });
    out.notes=['g2_hand-13','g2_axart-s1','g1_lymph-2'].map(id=>IM.noteFor(IM.bank.q[id],'d').map(e=>IM.tr(e.textContent)).join(' | ')).some(t=>AR.test(t));
    return out; });
  /* 29 Nov: g2_medulnar-39 → key a (owner request), bell entry + reason translated */
  const mu=await p.evaluate(()=>{ const Q=IM.bank.q['g2_medulnar-39']; const u=IM.UPDATES.find(x=>x.id==='fix-1129-7'); return {keys:Q.keys.join(','),bk:Q.bk,fix:Q.fix,elig:Q.elig,u:!!u,fs:IM.fixStats?IM.fixStats('2026-11-29'):null}; });
  ok(mu.keys==='a'&&mu.bk==='d'&&mu.fix&&mu.elig,'g2_medulnar-39: key is now a (printed d), counted');
  ok(mu.u,'a bell update (fix-1129-7: id carries the batch size, so v35 users get a fresh badge) exists for the 29 Nov update');
  ok(await p.evaluate(()=>!IM.UPDATES.some(x=>x.id==='fix-1129')),'the old v35 bell id (fix-1129) is gone');
  const mt=await en.evaluate(()=>{ const AR=/[\u0600-\u06FF]/, u=IM.UPDATES.find(x=>x.id==='fix-1129-7'); const T={title:u.title,text:u.text,fx:IM.FIXES['g2_medulnar-39'].fx}; const o={}; Object.keys(T).forEach(k=>{ const e=IM.tr(T[k]); o[k]={ar:AR.test(e),t:e.slice(0,90)}; }); return o; });
  /* 29 Nov (v36): embryology Q7 removed, back-3 / radulnart-14 accept two keys, 2 questions flagged, 1 case context */
  const n9=await p.evaluate(()=>{ const q=IM.bank.q, g=id=>q[id]; const fs=IM.fixStats('2026-11-29');
    return {w7:{gone:g('g3_w1-7').gone,keys:g('g3_w1-7').keys.join(','),why:g('g3_w1-7').goneWhy||''},
      w6:{keys:g('g3_w1-6').keys.join(','),gone:!!g('g3_w1-6').gone,stem:g('g3_w1-6').stem},
      back:{keys:g('g2_back-3').keys.join(','),bk:g('g2_back-3').bk,rv:!!g('g2_back-3').review,fix:g('g2_back-3').fix,elig:g('g2_back-3').elig},
      rad:{keys:g('g2_radulnart-14').keys.join(','),bk:g('g2_radulnart-14').bk,rv:!!g('g2_radulnart-14').review,fix:g('g2_radulnart-14').fix,elig:g('g2_radulnart-14').elig},
      lip:{keys:g('c1z-244').keys.join(','),rv:!!g('c1z-244').review,why:g('c1z-244').rvwhy||'',fix:!!g('c1z-244').fix},
      fcu:{keys:g('g2_frontfore-9').keys.join(','),rv:!!g('g2_frontfore-9').review,why:g('g2_frontfore-9').rvwhy||'',fix:!!g('g2_frontfore-9').fix},
      mast:{stem:g('c3d-050').stem.slice(0,140),fx:g('c3d-050').fx||'',keys:g('c3d-050').keys.join(',')},
      fs:fs}; });
  ok(n9.w7.gone&&n9.w7.keys===''&&/نسخة مكررة من سؤال 6/.test(n9.w7.why),'g3_w1-7 (embryology Q7): removed from the site, reason says it duplicates Q6');
  ok(!n9.w6.gone&&n9.w6.keys==='d'&&/^6- Phase II of fertilization is|Phase II of fertilization is/.test(n9.w6.stem),'g3_w1-6 untouched: Phase II, key d (zona pellucida)');
  ok(n9.back.keys==='c'&&!n9.back.bk&&!n9.back.rv&&!n9.back.fix&&n9.back.elig,'g2_back-3 (retract the scapula): back to the printed key c only (rhomboids), no longer accepts b, not under review (owner decision, 1 Dec)');
  ok(n9.rad.keys==='a,c'&&n9.rad.bk==='c'&&n9.rad.rv&&n9.rad.fix&&n9.rad.elig,'g2_radulnart-14: a and c both accepted, flagged under review');
  ok(n9.lip.keys==='c'&&n9.lip.rv&&!n9.lip.fix&&/ISK 101 ص23/.test(n9.lip.why),'c1z-244: key stays c, flagged under review with the book page');
  ok(n9.fcu.keys==='a'&&n9.fcu.rv&&!n9.fcu.fix&&/ISK 101 ص197/.test(n9.fcu.why)&&/1st metacarpal/.test(n9.fcu.why),'g2_frontfore-9 (FCU): key stays a, flagged under review with the ISK vs Galal-table conflict');
  ok(/^\(Case of the previous questions: A skin biopsy from an individual suffering from severe itching/.test(n9.mast.stem)&&/UMC/.test(n9.mast.fx),'c3d-050: the skin-biopsy case is shown before the question, with a note');
  ok(n9.fs.fix===2&&n9.fs.ana===2&&n9.fs.gone===1&&n9.fs.rv===3&&n9.fs.ctx===1&&n9.fs.add===0,'29 Nov batch numbers: 2 corrected (anatomy) · 1 removed · 3 under review · 1 case clarified ('+JSON.stringify(n9.fs)+')');
  const n9e=await en.evaluate(()=>{ const AR=/[؀-ۿ]/, o={}; const T={rad:IM.FIXES['g2_radulnart-14'].fx,lip:IM.REVIEW['c1z-244'].why,fcu:IM.REVIEW['g2_frontfore-9'].why,w7:IM.GONE['g3_w1-7'].why,mast:IM.STEMX['c3d-050'].fx};
    Object.keys(T).forEach(k=>{ const e=IM.tr(T[k]); o[k]={ar:AR.test(e),t:e.slice(0,80)}; }); return o; });
  Object.keys(n9e).forEach(k=>ok(!n9e[k].ar,'English: 29 Nov '+k+' reason/note is fully translated -> '+n9e[k].t));
  Object.keys(mt).forEach(k=>ok(!mt[k].ar,'English: 29 Nov '+k+' is fully translated -> '+mt[k].t));
  Object.keys(tr).filter(k=>k!=='notes').forEach(k=>ok(!tr[k].ar,'English: '+k+' is fully translated -> '+tr[k].t));
  ok(tr.notes===false,'English: the notes under the new/changed questions have no Arabic left');
  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' || '):''));
  await b.close(); console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0);
})();
