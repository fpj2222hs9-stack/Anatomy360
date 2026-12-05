/* Bubble answer sheet: layout invariants (A–E / F / H options, odd letters), the whole bank fits, printing modes, dialog flow, and a REAL PDF
   (Background graphics OFF) rasterised and read back by the grader.   usage: NODE_PATH=$(npm root -g) URL=http://localhost:8770/ node tools/tests/sheet1.js */
const {chromium}=require('playwright'), fs=require('fs'), cp=require('child_process'), path=require('path');
const URL=process.env.URL||'http://localhost:8770/', root=path.join(__dirname,'..','..');
const AR=/[؀-ۿ]/; let pass=0, fail=0;
function ok(c,m){ if(c){ pass++; } else { fail++; console.log('FAIL:',m); } }
(async()=>{
  const b=await chromium.launch(), ctx=await b.newContext({viewport:{width:1100,height:900}});
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('im_lang','ar'); localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1})); localStorage.setItem('im_user',JSON.stringify({name:'محمد سيف',v:1})); }catch(e){} });
  const p=await ctx.newPage(), errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(URL,{waitUntil:'load'}); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.sheetLayout&&IM.printDoc,{timeout:30000});

  /* 1) layout invariants for every option count K = 2..8 */
  const lay=await p.evaluate(()=>{
    const out={}, G=IM.sheetGeom, W=G.W, H=G.H, F=G.FID;
    function check(spec){
      const L=IM.sheetLayout(spec); let minD=1e9, oob=0, onFid=0, wrongCount=0, dup=0, nb=0;
      const pts=[]; L.q.forEach((q,i)=>{ const want=Array.isArray(spec[i])?spec[i].length:spec[i]; if(q.opts.length!==want) wrongCount++; q.opts.forEach(o=>{ nb++; pts.push([o.x,o.y,q.page]); if(o.x-L.r<0||o.x+L.r>W||o.y-L.r<0||o.y+L.r>H) oob++;
        L.fid.forEach(f=>{ if(Math.abs(o.x-f.x)<F/2+L.r+1&&Math.abs(o.y-f.y)<F/2+L.r+1) onFid++; }); }); });
      for(let a=0;a<pts.length;a++) for(let c=a+1;c<pts.length;c++){ if(pts[a][2]!==pts[c][2]) continue; const d=Math.hypot(pts[a][0]-pts[c][0],pts[a][1]-pts[c][1]); if(d<minD) minD=d; if(d<1e-6) dup++; }
      const back=IM.sheetFromMasks(L.masks), L2=IM.sheetLayout(back);
      const same=JSON.stringify(L2.q.map(q=>q.opts.map(o=>[o.j,+o.x.toFixed(4),+o.y.toFixed(4)])))===JSON.stringify(L.q.map(q=>q.opts.map(o=>[o.j,+o.x.toFixed(4),+o.y.toFixed(4)])));
      return {K:L.K,cols:L.cols,perPage:L.perPage,pages:L.pages,minD:+minD.toFixed(2),oob,onFid,wrongCount,dup,same,nb};
    }
    for(let K=2;K<=8;K++){ const spec=[]; for(let i=0;i<173;i++){ const a=[]; for(let j=0;j<Math.max(2,K);j++) a.push(j); spec.push(a); } out['K'+K]=check(spec); }
    out.odd=check([[1,2,3,4],[0,3,4],[2,3],[0,1,2,3,4],[1,2,3,4]]);
    out.counts=check([3,4,5,4,2,8]);
    return out;
  });
  for(let K=2;K<=8;K++){ const r=lay['K'+K];
    ok(r.oob===0&&r.onFid===0&&r.wrongCount===0&&r.dup===0&&r.same,'K='+K+' layout clean ('+JSON.stringify(r)+')');
    ok(r.minD>=6.3,'K='+K+' circles never closer than 6.3 mm (min '+r.minD+')'); }
  ok(lay.K5.cols===4&&lay.K5.perPage===100,'A–E (5 options) still gives 4 columns / 100 per page ('+lay.K5.cols+'/'+lay.K5.perPage+')');
  ok(lay.K4.cols===4&&lay.K3.cols===4&&lay.K2.K===3,'A–D and fewer: 4 columns');
  ok(lay.K6.cols===3&&lay.K7.cols===3&&lay.K8.cols===2,'F/G → 3 columns, H → 2 columns ('+lay.K6.cols+','+lay.K7.cols+','+lay.K8.cols+')');
  ok(lay.odd.K===5&&lay.odd.wrongCount===0,'odd letters (B–E) get bubbles under their own letters');

  /* 2) the whole bank: every question gets exactly as many circles as options, under the letter printed in the booklet */
  const bank=await p.evaluate(()=>{
    const LET='abcdefgh', qs=Object.keys(IM.bank.q).map(id=>IM.bank.q[id]); let wrong=0, offLetter=0, maxK=0, tooMany=0; const dist={};
    const spec=qs.map(Q=>Q.opts.map((o,j)=>{ const k=LET.indexOf(o.o); if(k<0){ offLetter++; return j; } return k; }));
    const L=IM.sheetLayout(spec);
    L.q.forEach((q,i)=>{ if(q.opts.length!==qs[i].opts.length) wrong++; q.opts.forEach((o,j)=>{ const k=LET.indexOf(qs[i].opts[j].o); if(k>=0&&k!==o.j) wrong++; }); });
    qs.forEach(Q=>{ dist[Q.opts.length]=(dist[Q.opts.length]||0)+1; if(Q.opts.length>maxK) maxK=Q.opts.length; Q.opts.forEach(o=>{ if(LET.indexOf(o.o)>4) tooMany++; }); });
    const seqOdd=qs.filter(Q=>Q.opts.some((o,j)=>o.o!==LET[j])).map(Q=>Q.id);
    return {n:qs.length,wrong,offLetter,maxK,dist,beyondE:tooMany,K:L.K,cols:L.cols,odd:seqOdd};
  });
  console.log('bank:',JSON.stringify(bank));
  ok(bank.wrong===0&&bank.offLetter===0,'all '+bank.n+' questions: circle count = option count, letters match the booklet');
  ok(bank.odd.length>=1,'the bank really has questions with non-sequential letters ('+bank.odd.join(',')+') and they are handled');

  /* 3) printing modes */
  const modes=await p.evaluate(()=>{
    const ids=IM.bank.subs.anatomy.qids.slice(0,30), o={};
    ['none','after','only'].forEach(m=>{ const d=IM.printDoc({sid:'anatomy',title:'Anatomy · Questions',ids,answers:'end',notes:true,name:'',sheet:m});
      o[m]={sheets:d.querySelectorAll('.pd-bs').length,svg:d.querySelectorAll('svg.pd-bsvg').length,qs:d.querySelectorAll('.pd-q').length,txt:d.textContent,meta:d._sheet||null}; });
    return o;
  });
  ok(modes.none.sheets===0&&!modes.none.meta,'sheet=none: no sheet pages');
  ok(modes.after.sheets===1&&modes.after.qs>=30&&modes.after.meta&&modes.after.meta.pages===1,'sheet=after: questions + 1 sheet page');
  ok(modes.only.sheets===1&&modes.only.qs===0,'sheet=only: sheet page(s) without questions');
  ok(!AR.test(modes.after.txt)&&!AR.test(modes.only.txt),'sheet pages contain no Arabic');
  ok(/ANSWER SHEET/.test(modes.after.txt)&&new RegExp('CODE '+modes.after.meta.code).test(modes.after.txt),'sheet shows its title and code');
  ok(/Answer sheet/.test(modes.after.txt)&&modes.after.txt.includes(modes.after.meta.code),'cover mentions the answer sheet and its code');

  /* 4) dialog flow: choose a sheet, print, the printed sheet is remembered on this device (for the grader) */
  await p.evaluate(()=>{ try{ localStorage.removeItem('im_sheets'); }catch(e){} window.__printed=null; window.print=function(){ window.__printed={text:(document.querySelector('#printRoot .pd')||{textContent:''}).textContent}; setTimeout(function(){ window.dispatchEvent(new Event('afterprint')); },30); }; });
  await p.evaluate(()=>IM.printDialog({sid:'anatomy',count:30,secs:null,groups:null})); await p.waitForSelector('.ov select.field-i');
  const hint0=await p.evaluate(()=>{ const h=[...document.querySelectorAll('.ov p.ws-h')].find(x=>/تصحيح ورقة إجابات/.test(x.textContent)); return h?h.hidden:null; });
  ok(hint0===true,'grading hint hidden while no sheet is chosen');
  await p.selectOption('.ov select.field-i >> nth=1','after'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>{ const h=[...document.querySelectorAll('.ov p.ws-h')].find(x=>/تصحيح ورقة إجابات/.test(x.textContent)); return h&&!h.hidden; }),'grading hint shown once a sheet is chosen');
  await p.selectOption('.ov select.field-i >> nth=1','only'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>document.querySelector('.ov input.field-i').value)==='Anatomy · Answer Sheet','title switches to “Answer Sheet” for sheet-only');
  await p.selectOption('.ov select.field-i >> nth=1','after'); await p.waitForTimeout(80);
  ok(await p.evaluate(()=>document.querySelector('.ov input.field-i').value)==='Anatomy · Questions','title switches back');
  await p.click('.ov .btn.primary'); await p.waitForFunction(()=>window.__printed,{timeout:8000});
  const rec=await p.evaluate(()=>IM.sheetList());
  ok(rec.length===1&&rec[0].ids.length>=12&&rec[0].m.length===rec[0].ids.length*2&&/^[A-Z0-9]{6}$/.test(rec[0].c),'printed sheet saved: code, ids and option masks ('+JSON.stringify(rec[0]&&{c:rec[0].c,n:rec[0].ids.length,m:rec[0].m.length})+')');

  /* 5) a REAL PDF with "Background graphics" OFF: the sheet page must still carry its corner markers and be readable by the grader */
  const info=await p.evaluate(()=>{ window.dispatchEvent(new Event('afterprint')); /* flush the clean-up handler IM.printNow left behind earlier in this test */ const ids=IM.bank.subs.anatomy.qids.slice(0,30); const d=IM.printDoc({sid:'anatomy',title:'Anatomy · Questions',ids,answers:'end',notes:true,name:'',sheet:'after'});
    let r=document.getElementById('printRoot'); if(!r){ r=document.createElement('div'); r.id='printRoot'; document.body.appendChild(r); } r.innerHTML=''; r.appendChild(d); document.body.classList.add('printing'); return {masks:d._sheet.masks,code:d._sheet.code}; });
  await p.emulateMedia({media:'print'});
  const pdf='/tmp/sheet1.pdf'; await p.pdf({path:pdf,format:'A4',printBackground:false,preferCSSPageSize:true});
  const np=+(cp.execSync('pdfinfo '+pdf).toString().match(/Pages:\s+(\d+)/)||[])[1];
  let sheetPage=0; for(let i=1;i<=np;i++){ if(/Sheet \d+ of \d+/.test(cp.execSync(`pdftotext -f ${i} -l ${i} ${pdf} -`).toString())){ sheetPage=i; break; } }
  ok(sheetPage>0,'the PDF has an answer-sheet page (page '+sheetPage+' of '+np+')');
  const txt=cp.execSync('pdftotext '+pdf+' -').toString(); ok(!AR.test(txt),'PDF text has no Arabic');
  fs.readdirSync('/tmp').filter(x=>x.startsWith('sheet1pg')).forEach(x=>fs.unlinkSync('/tmp/'+x)); cp.execSync(`pdftoppm -r 160 -gray -f ${sheetPage} -l ${sheetPage} ${pdf} /tmp/sheet1pg`);
  const f=fs.readdirSync('/tmp').filter(x=>x.startsWith('sheet1pg')&&x.endsWith('.pgm')).sort().pop(), buf=fs.readFileSync('/tmp/'+f);
  const m=/^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(buf.slice(0,40).toString('latin1')); const W=+m[1], H=+m[2], gray=new Uint8Array(buf.slice(buf.length-W*H));
  global.window=global; global.IM={}; require(path.join(root,'js','sheet.js')); require(path.join(root,'js','omr.js'));
  const L=IM.sheetLayout(IM.sheetFromMasks(info.masks)), res=IM.omr.read({width:W,height:H,gray},L,0);
  ok(res.ok,'grader finds the 4 markers in the printed PDF page (err='+res.err+')');
  if(res.ok){ const filled=res.rows.filter(r=>r.status!=='blank').length; ok(filled===0,'a printed, unshaded sheet reads as all blank ('+filled+' non-blank of '+res.rows.length+')');
    ok(res.pxmm>5&&res.pxmm<7,'scale ≈ 160 dpi → '+res.pxmm.toFixed(2)+' px/mm'); ok(res.ringContrast>.15,'printed outlines are found under the grid (ring contrast '+res.ringContrast.toFixed(2)+')'); }
  ok(!/IMHOTEP\s+·\s+ANATOMY/.test(cp.execSync(`pdftotext -f ${sheetPage} -l ${sheetPage} ${pdf} -`).toString()),'sheet page has no running header (it would touch the corner markers)');
  /* the sheet must land whole on ONE page whatever paper / zoom / margins the print dialog ends up with (a student's print came out ~130% and lost its right and bottom markers) */
  for(const [fmt,sc,css] of [['A4',1,true],['Letter',1,false],['A5',1,false],['Legal',1,false],['A4',1.3,true],['Letter',1.3,false],['A4',0.8,false]]){
    await p.evaluate(()=>{ window.dispatchEvent(new Event('afterprint')); const ids=IM.bank.subs.anatomy.qids.slice(0,30); const d=IM.printDoc({sid:'anatomy',title:'Anatomy · Questions',ids,answers:'end',notes:true,name:'',sheet:'after'});
      let r=document.getElementById('printRoot'); if(!r){ r=document.createElement('div'); r.id='printRoot'; document.body.appendChild(r); } r.innerHTML=''; r.appendChild(d); document.body.classList.add('printing'); });
    await p.emulateMedia({media:'print'});
    const pf='/tmp/sheet1fit.pdf'; await p.pdf({path:pf,format:fmt,scale:sc,preferCSSPageSize:css,printBackground:false});
    const tot=+(cp.execSync('pdfinfo '+pf).toString().match(/Pages:\s+(\d+)/)||[])[1]; let sp=0; for(let i=1;i<=tot;i++){ if(/Sheet \d+ of \d+/.test(cp.execSync(`pdftotext -f ${i} -l ${i} ${pf} -`).toString())){ sp=i; break; } }
    fs.readdirSync('/tmp').filter(x=>x.startsWith('sheet1fitpg')).forEach(x=>fs.unlinkSync('/tmp/'+x)); cp.execSync(`pdftoppm -r 110 -gray -f ${sp} -l ${sp} ${pf} /tmp/sheet1fitpg`);
    const ff=fs.readdirSync('/tmp').filter(x=>x.startsWith('sheet1fitpg')&&x.endsWith('.pgm')).sort().pop(), bb=fs.readFileSync('/tmp/'+ff);
    const mm=/^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(bb.slice(0,40).toString('latin1')); const WW=+mm[1], HH=+mm[2], gg=new Uint8Array(bb.slice(bb.length-WW*HH));
    const rr=IM.omr.read({width:WW,height:HH,gray:gg},L,0);
    ok(sp>0&&rr.ok,'sheet fits the page: '+fmt+' at '+Math.round(sc*100)+'% -> sheet on page '+sp+' of '+tot+', all 4 markers found (err='+(rr.err||'-')+')');
    ok(rr.ok&&rr.rows.filter(r=>r.status!=='blank').length===0,'  ...and every row is read (no row lost off the page) at '+fmt+' '+Math.round(sc*100)+'%');
  }
  /* shade known circles on the raster (pen-like and pencil-like) and read them back */
  if(res.ok){
    const want={}, g2=gray.slice(), R=2.2*res.pxmm;
    [[0,1,40],[1,0,75],[2,3,30],[3,2,110],[10,1,40],[24,3,60],[25,0,50],[29,2,90]].forEach(([i,j,v])=>{ const o=L.q[i].opts.filter(x=>x.j===j)[0]; if(!o) return; const c=res.map(o.x,o.y); want[i]=j;
      for(let y=Math.floor(c[1]-R-1);y<=c[1]+R+1;y++) for(let x=Math.floor(c[0]-R-1);x<=c[0]+R+1;x++) if(Math.hypot(x-c[0],y-c[1])<=R) g2[y*W+x]=v; });
    const r2=IM.omr.read({width:W,height:H,gray:g2},L,0); let good=0, bad=0;
    r2.rows.forEach(r=>{ if(r.i in want){ if(r.pick===want[r.i]) good++; else bad++; } else if(r.pick!==-1) bad++; });
    ok(r2.ok&&good===Object.keys(want).length&&bad===0,'shaded circles are read back exactly ('+good+' right, '+bad+' wrong)');
  }
  ok(errs.length===0,'no page errors '+errs.join('|'));
  await b.close(); console.log(`sheet1: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})().catch(e=>{ console.error(e); process.exit(2); });
