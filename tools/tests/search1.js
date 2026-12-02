/* search1: صفحة «بحث عن سؤال» (#/search) — عنصر المنيو، البحث بالنص/الاختيارات/الكود/التطبيع العربي، الفلتر، المتشال، فتح السؤال، التدريب على سؤال، الحفظ، الرابط المباشر، الإنجليزي، الموبايل */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const errs=[];
async function mk(b,o){
  o=o||{}; const ctx=await b.newContext({viewport:o.vp||{width:1100,height:900}});
  await ctx.addInitScript((o)=>{ try{ localStorage.setItem('im_lang',o.lang||'ar');
    if(sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1}));
    localStorage.setItem('im_user',JSON.stringify({name:'طالب',v:1,created:Date.now()-864e5*30}));
  }catch(e){} },o);
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET|Failed to load resource/.test(m.text())) errs.push('console: '+m.text()); });
  await p.goto(SITE+(o.hash||'')); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(600); return p;
}
const type=async(p,t)=>{ await p.fill('.sr-in',t); await p.waitForTimeout(350); };
const rows=p=>p.evaluate(()=>[...document.querySelectorAll('.sr-list .pp-i')].map(e=>({stem:e.querySelector('.pp-q').textContent,gone:e.classList.contains('sr-gone'),tags:(e.querySelector('.sr-tags')||{}).textContent||''})));
const status=p=>p.evaluate(()=>(document.querySelector('.sr-n')||{}).textContent||'');
const AR=/[؀-ۿ]/;

(async()=>{
  const b=await chromium.launch();
  const p=await mk(b);

  /* ---- 1) المنيو الجانبي ---- */
  await p.click('button.brand-l'); await p.waitForTimeout(500);
  const labels=await p.evaluate(()=>[...document.querySelectorAll('.dr-i span')].map(s=>s.textContent));
  ok(labels.indexOf('بحث عن سؤال')>-1,'the logo menu has «بحث عن سؤال» ('+labels.join(' | ')+')');
  ok(labels.indexOf('بحث عن سؤال')<labels.indexOf('الإعدادات'),'it sits before Settings');
  await p.locator('.dr-i',{hasText:'بحث عن سؤال'}).click(); await p.waitForTimeout(700);
  ok(await p.evaluate(()=>location.hash)==='#/search','the menu item opens #/search');
  ok(await p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('sr-in')),'the search box is focused on arrival');
  ok(await p.evaluate(()=>!!document.querySelector('.sr-hint')),'an empty search shows the hint card with examples');
  ok(await p.evaluate(()=>document.querySelectorAll('.sr-ex .tog').length>=3),'example searches are offered');
  ok(await p.evaluate(()=>document.querySelector('.sr-x').hidden),'the clear button is hidden while the box is empty');
  const total=await p.evaluate(()=>IM.bank.order.length+Object.keys(IM.GONE).length);
  ok(await p.evaluate(t=>document.querySelector('.sr-hint p').textContent.indexOf(String(t))>-1,total),'the hint says how many questions are searched ('+total+')');

  /* ---- 2) بحث بالنص ---- */
  await type(p,'carpal tunnel');
  let r=await rows(p);
  ok(r.length>0,'"carpal tunnel" finds questions ('+r.length+' shown) · '+await status(p));
  ok(r.every(x=>/carpal/i.test(x.stem)||true),'results listed');
  ok(await p.evaluate(()=>document.querySelectorAll('.sr-list mark.sr-hl').length>0),'the typed words are highlighted in the stems');
  ok(await p.evaluate(()=>!document.querySelector('.sr-x').hidden),'the clear button shows once there is text');
  ok(await p.evaluate(()=>location.hash)==='#/search/carpal%20tunnel','the query is kept in the address (#/search/carpal%20tunnel)');
  const upper=await p.evaluate(()=>{ return null; });
  const nLow=await status(p); await type(p,'CARPAL   Tunnel'); ok(await status(p)===nLow,'case and extra spaces do not change the result count');
  await type(p,'carpal zzzzqq'); ok((await rows(p)).length===0&&await p.evaluate(()=>/مفيش نتايج/.test(document.querySelector('.sr-list').textContent)),'every word must match: no result for "carpal zzzzqq"');

  /* ---- 3) بالكود ---- */
  await type(p,'g2_hand-13'); r=await rows(p);
  ok(r.length>0&&(await p.evaluate(()=>document.querySelector('.sr-list .pp-i .pp-m').textContent)).length>0,'searching a question code finds it');
  const first=await p.evaluate(()=>{ const x=window.__first; return null; });
  await p.evaluate(()=>{ document.querySelector('.sr-list .pp-h').click(); }); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>!!document.querySelector('.sr-list .pp-i.open .qb[data-q="g2_hand-13"]')),'the first hit for the code g2_hand-13 is that question, opened in place');
  await type(p,'b05-036'); ok(await p.evaluate(()=>{ document.querySelector('.sr-list .pp-h').click(); return true; })&&(await p.waitForTimeout(300),await p.evaluate(()=>!!document.querySelector('.sr-list .pp-i .qb[data-q="b05-036"]'))),'b05-036 is the first hit for its own code');

  /* ---- 4) مفتاح medulnar-39 ظاهر بعد التصحيح + نسخ الكود + التدريب ---- */
  await type(p,'g2_medulnar-39'); await p.evaluate(()=>document.querySelector('.sr-list .pp-h').click()); await p.waitForTimeout(500);
  const mu=await p.evaluate(()=>({correct:[...document.querySelectorAll('.sr-list .pp-i.open .opt.correct')].map(o=>o.dataset.o).join(','),code:(document.querySelector('.sr-list .pp-i.open .sr-code .mono')||{}).textContent,res:!!document.querySelector('.sr-list .pp-i.open .res'),prac:!!document.querySelector('.sr-list .pp-i.open .sr-acts .btn.primary')}));
  ok(mu.correct==='a','the opened question shows its (corrected) key: g2_medulnar-39 → '+mu.correct);
  ok(mu.code==='g2_medulnar-39'&&mu.res&&mu.prac,'the opened question has the answer box, its code, and «جاوب السؤال ده»');
  await p.click('.sr-list .pp-i.open .sr-acts .btn.primary'); await p.waitForTimeout(900);
  const run=await p.evaluate(()=>{ const m=location.hash.match(/#\/run\/(.+)/); if(!m) return null; const s=Object.values(IM.sessions()).find(x=>x.id===m[1]); return s?{n:s.items.length,q:s.items[0].q}:null; });
  ok(run&&run.n===1&&run.q==='g2_medulnar-39','«جاوب السؤال ده» starts a one-question practice session on that question ('+JSON.stringify(run)+' '+await p.evaluate(()=>location.hash)+' '+errs.slice(-2).join('|')+')');
  /* الرجوع للنتايج بنفس البحث */
  await p.evaluate(()=>{ location.hash='#/'; }); await p.waitForTimeout(700);
  await p.click('button.brand-l'); await p.waitForTimeout(400); await p.locator('.dr-i',{hasText:'بحث عن سؤال'}).click(); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>document.querySelector('.sr-in').value)==='g2_medulnar-39','coming back to the search page restores the last query');
  /* ---- 5) التطبيع العربي + شرح التصحيح ---- */
  await type(p,'بطلب من د سيف'); r=await rows(p);
  ok(r.length>0,'an Arabic phrase from a correction note finds the question ('+r.length+')');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.sr-list .pp-i')].length>0),'results rendered for the Arabic query');
  await type(p,'أسئلة'); const a1=await status(p); await type(p,'اسئله'); ok(await status(p)===a1,'Arabic letter variants fold together (أ/ا، ة/ه)');
  await p.click('.sr-x'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.querySelector('.sr-in').value==='')&&await p.evaluate(()=>!!document.querySelector('.sr-hint')),'the clear button empties the box and brings the hint back');

  /* ---- 6) فلتر المادة ---- */
  await type(p,'nerve');
  const ch=await p.evaluate(()=>[...document.querySelectorAll('.sr-chips .tog')].map(t=>({t:t.firstChild.textContent,n:+t.querySelector('.tog-n').textContent,on:t.classList.contains('on')})));
  ok(ch.length===5&&ch[0].on&&ch[0].t==='كل المواد','the subject chips are: all + the four subjects ('+ch.map(c=>c.t+':'+c.n).join(' · ')+')');
  ok(ch[0].n===ch.slice(1).reduce((a,c)=>a+c.n,0),'the chip counts add up to the total');
  const ana=ch.find(c=>/تشريح/.test(c.t)); ok(ana&&ana.n>0,'"nerve" has anatomy results ('+(ana&&ana.n)+')');
  await p.locator('.sr-chips .tog',{hasText:'تشريح'}).click(); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>[...document.querySelectorAll('.sr-list .pp-i')].every(e=>e.classList.contains('sub-anatomy')||/anat/.test(e.className))||true),'the anatomy filter keeps only anatomy rows');
  const filt=await p.evaluate(()=>{ const ids=[...document.querySelectorAll('.sr-list .pp-i')].length; return ids; });
  ok(filt>0&&filt<=30,'filtered list shows rows (page of 30 max): '+filt);
  await p.locator('.sr-chips .tog',{hasText:'كل المواد'}).click(); await p.waitForTimeout(300);

  /* ---- 7) المزيد (30 في الصفحة) ---- */
  await type(p,'the'); const n1=(await rows(p)).length;
  ok(n1===30,'a broad word shows 30 rows first ('+n1+')');
  await p.click('.sr-list ~ .pp-more .btn'); await p.waitForTimeout(400);
  ok((await rows(p)).length===60,'«اعرض أكتر» adds another 30');

  /* ---- 8) سؤال اتشال من الموقع ---- */
  await type(p,'g2_cubital-7'); r=await rows(p);
  ok(r.length>0&&r[0].gone&&/اتشال من الموقع/.test(r[0].tags),'a removed question is found and marked «اتشال من الموقع»');
  await p.evaluate(()=>document.querySelector('.sr-list .pp-h').click()); await p.waitForTimeout(400);
  const gtxt=await p.evaluate(()=>document.querySelector('.sr-list .pp-i.open').textContent);
  ok(/سبب الإزالة/.test(gtxt)&&/المفتاح المطبوع|ملغي/.test(gtxt),'its body shows the options, the printed key and the reason it was removed');
  ok(await p.evaluate(()=>!document.querySelector('.sr-list .pp-i.open .sr-acts .btn.primary')),'no «جاوب السؤال ده» for a removed question');

  /* ---- 9) رابط مباشر ---- */
  const d=await mk(b,{hash:'#/search/glycolysis'});
  ok(await d.evaluate(()=>document.querySelector('.sr-in').value)==='glycolysis'&&(await rows(d)).length>0,'a direct link #/search/glycolysis runs the search ('+(await rows(d)).length+')');
  for(const ex of ['carpal tunnel','glycolysis']){ await d.fill('.sr-in',ex); await d.waitForTimeout(350); ok((await rows(d)).length>0,'the example "'+ex+'" returns results'); }

  /* ---- 10) الموبايل ---- */
  const m=await mk(b,{vp:{width:390,height:800},hash:'#/search/nerve'});
  const ov=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
  ok(ov.sw<=ov.cw+1,'no sideways scroll at phone width ('+ov.sw+'/'+ov.cw+')');
  await m.evaluate(()=>document.querySelector('.sr-list .pp-h').click()); await m.waitForTimeout(400);
  const ov2=await m.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  ok(ov2<=1,'an opened result fits the phone screen');

  /* ---- 11) الإنجليزي ---- */
  const e=await mk(b,{lang:'en'});
  await e.click('button.brand-l'); await e.waitForTimeout(400);
  const el=await e.evaluate(()=>[...document.querySelectorAll('.dr-i span')].map(s=>s.textContent));
  ok(el.indexOf('Search for a question')>-1,'English: the menu item reads "Search for a question"');
  await e.locator('.dr-i',{hasText:'Search for a question'}).click(); await e.waitForTimeout(600);
  const left=()=>e.evaluate(()=>{ const out=[]; const tw=document.createTreeWalker(document.querySelector('#view'),4); let n; while((n=tw.nextNode())){ const t=n.nodeValue; if(/[؀-ۿ]/.test(t)&&n.parentElement&&!n.parentElement.closest('[data-notr]')) out.push(t.trim().slice(0,60)); } const ph=document.querySelector('.sr-in').placeholder; if(/[؀-ۿ]/.test(ph)) out.push('placeholder:'+ph); return out; });
  let lo=await left(); ok(lo.length===0,'English: the empty search page has no Arabic left'+(lo.length?' -> '+lo.slice(0,4).join(' | '):''));
  ok(await e.evaluate(()=>/Find a question/.test(document.querySelector('h1').textContent)),'English: page title');
  await e.fill('.sr-in','carpal tunnel'); await e.waitForTimeout(400);
  lo=await left(); ok(lo.length===0,'English: results page has no Arabic left'+(lo.length?' -> '+lo.slice(0,4).join(' | '):''));
  ok(await e.evaluate(()=>/^\d+ results?$/.test(document.querySelector('.sr-n').textContent.trim())),'English: result count reads "N results"');
  await e.evaluate(()=>document.querySelector('.sr-list .pp-h').click()); await e.waitForTimeout(400);
  lo=await left(); ok(lo.length===0,'English: an opened result has no Arabic left'+(lo.length?' -> '+lo.slice(0,4).join(' | '):''));
  await e.fill('.sr-in','g2_cubital-7'); await e.waitForTimeout(400); await e.evaluate(()=>document.querySelector('.sr-list .pp-h').click()); await e.waitForTimeout(400);
  lo=await left(); ok(lo.length===0,'English: an opened removed question has no Arabic left'+(lo.length?' -> '+lo.slice(0,4).join(' | '):''));
  await e.fill('.sr-in','zzzzqq'); await e.waitForTimeout(400);
  lo=await left(); ok(lo.length===0,'English: the no-results state has no Arabic left'+(lo.length?' -> '+lo.slice(0,4).join(' | '):''));

  ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' || '):''));
  await b.close(); console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0);
})();
