/* Browser test of the photo-grading screen (#/grade) with synthetic photos of the real printed sheet.
   Needs the photos + layouts first:  bash tools/omr/run_all.sh   (writes to $OMR_DIR, default /tmp/omr)
   usage: NODE_PATH=$(npm root -g) URL=http://localhost:8770/ node tools/tests/grade1.js */
const {chromium}=require('playwright'), fs=require('fs');
const LANG=process.env.UILANG||'ar', URL=process.env.URL||'http://localhost:8770/', D=process.env.OMR_DIR||'/tmp/omr';
let pass=0, fail=0; const bad=[];
function ok(c,m){ if(c){ pass++; } else { fail++; bad.push(m); console.log('FAIL:',m); } }
(async()=>{
  const lay=JSON.parse(fs.readFileSync(D+'/layout_k4.json','utf8')), phDir=D+'/ph_ui';
  const names=fs.readdirSync(phDir).filter(f=>f.startsWith('normal_k4')&&f.endsWith('.json')).sort();
  const meta=JSON.parse(fs.readFileSync(phDir+'/'+names[0],'utf8')), jpg=phDir+'/'+names[0].replace('.json','.jpg');
  const b=await chromium.launch(), ctx=await b.newContext({viewport:{width:420,height:900}}), pg=await ctx.newPage();
  await ctx.addInitScript((L2)=>{ try{ localStorage.setItem('im_lang',L2); localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1})); localStorage.setItem('im_user',JSON.stringify({name:'محمد سيف',v:1})); }catch(e){} },LANG);
  const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto(URL,{waitUntil:'load'}); await pg.waitForFunction(()=>window.IM&&IM.bank&&IM.screens&&IM.screens.grade,{timeout:30000});
  /* empty state */
  await pg.evaluate(()=>{ try{ localStorage.removeItem('im_sheets'); }catch(e){} }); await pg.evaluate(()=>{ location.hash='#/grade'; });
  await pg.waitForSelector('.gr'); await pg.waitForTimeout(200);
  ok(await pg.locator('.gr .empty').count()===1,'empty state shown when no sheet was printed');
  const noAr=async(where)=>{ await pg.waitForTimeout(250); if(LANG==='en'){ const t=await pg.evaluate(()=>document.querySelector('.gr').innerText+' '+[...document.querySelectorAll('.gr [aria-label],.gr [placeholder],.gr [title]')].map(e=>(e.getAttribute('aria-label')||'')+(e.getAttribute('placeholder')||'')+(e.title||'')).join(' ')); ok(!/[\u0600-\u06FF]/.test(t),'no Arabic left in English mode: '+where+' → '+(t.match(/.{0,25}[\u0600-\u06FF]+.{0,15}/)||[''])[0]); } };
  await noAr('empty state');
  /* seed a printed-sheet record, like the print dialog does */
  await pg.evaluate(r=>{ IM.sheetSave(r); },{c:'TEST01',t:'Synthetic k4',ids:lay.ids,m:lay.L.masks,d:Date.now()});
  await pg.evaluate(()=>{ location.hash='#/'; }); await pg.waitForTimeout(100); await pg.evaluate(()=>{ location.hash='#/grade'; }); await pg.waitForSelector('.gr-sh');
  ok(await pg.locator('.gr-sh').count()===1,'one printed sheet listed');
  ok((await pg.locator('.gr-code').innerText()).trim()==='TEST01','sheet code shown');
  await pg.locator('.gr-sh').first().click(); await pg.waitForSelector('.gr-pg');
  ok(await pg.locator('.gr-pg').count()===1,'one page card for a 100-question sheet'); await noAr('sheet page');
  /* a white photo → a clear error, nothing graded */
  fs.writeFileSync(D+'/blank.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64'));
  await pg.setInputFiles('.gr-pg input:not([capture])',D+'/blank.png'); await pg.waitForSelector('.gr-st.bad',{timeout:20000});
  ok(await pg.locator('.gr-q').count()===0,'a bad photo grades nothing'); await noAr('error message');
  /* the real photo */
  await pg.setInputFiles('.gr-pg input:not([capture])',jpg); await pg.waitForSelector('.gr-pg.ok',{timeout:60000});
  await pg.waitForSelector('.gr-q'); const n=await pg.locator('.gr-q').count(); ok(n===100,'100 question rows (got '+n+')');
  const picks=await pg.evaluate(()=>[...document.querySelectorAll('.gr-q')].map(r=>({i:+r.dataset.i,on:(r.querySelector('.gr-o.on')||{}).textContent||'',cls:r.className})));
  const L='ABCDEFGH'; let right=0,tot=0;
  meta.truth.forEach(t=>{ const p=picks.find(x=>x.i===t.i); tot++; const exp=(t.kind==='single'||t.kind==='changed')?L[t.ans[0]]:(t.kind==='blank'?'':null);
    if(exp===null){ right+= (p.on===''||p.cls.includes('rev'))?1:0; } else if(p.on===exp) right++; });
  console.log('UI read',right,'/',tot);
  ok(right/tot>=.97,'UI picks match the truth for >=97% of questions ('+right+'/'+tot+')');
  /* score summary equals the engine's own score */
  const eng=await pg.evaluate(()=>{ const qs=[...document.querySelectorAll('.gr-q')]; return {right:qs.filter(q=>q.classList.contains('right')).length,wrong:qs.filter(q=>q.classList.contains('wrong')).length}; });
  const big=(await pg.locator('.gr-big').innerText()).trim(); ok(big===eng.right+' / '+(eng.right+eng.wrong+(await pg.locator('.gr-q.blank').count())),'summary equals rows ('+big+')');
  /* manual correction changes the score and marks the row */
  const before=big; const row=pg.locator('.gr-q').first(); const cur=await row.locator('.gr-o.on').count();
  const other=cur? row.locator('.gr-o:not(.on)').first() : row.locator('.gr-o').first();
  await other.click(); await pg.waitForTimeout(100);
  ok((await pg.locator('.gr-q').first().locator('.gr-ed').count())===1,'edited row says it was edited by hand');
  ok(await pg.locator('.gr-q').first().locator('.gr-o.on').count()===1,'exactly one choice selected after the edit');
  await pg.locator('.gr-q').first().locator('.gr-o.on').click(); await pg.waitForTimeout(80);
  ok(await pg.locator('.gr-q').first().locator('.gr-o.on').count()===0,'tapping the chosen letter clears it');
  /* filters */
  await pg.locator('.gr-fl .tog').nth(2).click(); await pg.waitForTimeout(80);
  const wrongRows=await pg.locator('.gr-q').count(); const wrongCls=await pg.evaluate(()=>[...document.querySelectorAll('.gr-q')].every(q=>q.classList.contains('wrong')));
  ok(wrongRows===0||wrongCls,'wrong-only filter lists only wrong rows ('+wrongRows+')');
  await pg.locator('.gr-fl .tog').first().click();
  /* overlay */
  await noAr('results');
  await pg.locator('.gr-act .btn').nth(2).click(); await pg.waitForSelector('.gr-canvas');
  const cv=await pg.evaluate(()=>{ const c=document.querySelector('.gr-canvas'); return [c.width,c.height]; }); ok(cv[0]>800,'overlay canvas drawn ('+cv+')');
  await pg.screenshot({path:D+'/grade_ui_'+LANG+'.png',fullPage:false});
  /* the photo itself is never stored */
  const stored=await pg.evaluate(()=>{ let t=0; for(let i=0;i<localStorage.length;i++){ t+=(localStorage.getItem(localStorage.key(i))||'').length; } return t; });
  ok(stored<2e6,'nothing big is saved in localStorage ('+stored+' chars)');
  /* drawer item + route title */
  await pg.evaluate(()=>{ location.hash='#/'; }); await pg.waitForTimeout(150);
  ok((await pg.evaluate(()=>IM.titles.grade))==='تصحيح بالتصوير','route title');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close(); console.log(`grade1 [${LANG}]: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
