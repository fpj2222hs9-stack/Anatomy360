/* papy1: البرديات — منيو الشريط، برديات بأسماء، حفظ سؤال في بردية، امتحان/مشاهدة على بردية أو أكتر بكل الأوضاع، إدارة الصفحة، دمج المزامنة، الإنجليزي. */
const { chromium } = require('playwright');
const SITE=process.env.SITE||'http://127.0.0.1:8770/index.html';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const AR=/[\u0600-\u06FF]/;
async function mk(b,{lang='ar',marks=null}={}){
  const ctx=await b.newContext({viewport:{width:420,height:820}});
  await ctx.addInitScript(o=>{ try{ localStorage.setItem('im_lang',o.lang); if(sessionStorage.getItem('__i')) return; sessionStorage.setItem('__i','1');
    localStorage.setItem('im_seen',JSON.stringify({'tour-v1':1,'ann-honor-1':1,'ann-fix-1120':1,'ann-fix-1130':1,'env-1201':1}));
    localStorage.setItem('im_user',JSON.stringify({name:o.lang==='en'?'Ali':'سيف',v:1,created:Date.now()-864e5*30}));
    if(o.marks) localStorage.setItem('im_marks',JSON.stringify(o.marks)); }catch(e){} },{lang,marks});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready,{timeout:60000}); await p.waitForTimeout(600);
  return {ctx,p,errs};
}
/* ids: two from the first subject, two from the second */
const PICK=()=>{ const by={}; IM.bank.order.forEach(id=>{ const Q=IM.bank.q[id]; if(Q&&Q.elig&&!Q.gone){ (by[Q.sid]=by[Q.sid]||[]).push(id); } }); const s=Object.keys(by); return {a:by[s[0]].slice(0,2),b:by[s[1]].slice(0,2),sa:s[0],sb:s[1]}; };
async function addPapy(p,name){
  await p.click('.pa-plus'); await p.fill('.pa-add input',name); await p.press('.pa-add input','Enter'); await p.waitForTimeout(150);
}
(async()=>{
  const b=await chromium.launch();
  /* ===== 1) the save button always opens the list of papyri (even before any personal papyrus exists) ===== */
  let {ctx,p,errs}=await mk(b); const ids=await p.evaluate(PICK);
  await p.evaluate(a=>{ IM.toggleMark(a[0]); },ids.a); await p.waitForSelector('.pa-dlg',{timeout:4000});
  const c0=await p.$$eval('.pa-dlg .pa-r .pa-nm',e=>e.map(x=>x.textContent.trim()));
  ok(c0.length===1&&/البردية العامة/.test(c0[0])&&await p.locator('.pa-dlg .pa-plus').count()===1&&await p.evaluate(a=>!IM.isMarked(a[0]),ids.a),'with no personal papyrus the save button still shows the list (general papyrus + «بردية جديدة») and saves nothing by itself');
  await p.locator('.pa-dlg .pa-r:has-text("البردية العامة") input').check(); await p.waitForTimeout(100);
  ok(await p.evaluate(a=>!!IM.st.marks[a[0]]&&IM.isMarked(a[0]),ids.a),'ticking the general papyrus saves it there');
  await p.locator('.pa-dlg .pa-r:has-text("البردية العامة") input').uncheck(); await p.waitForTimeout(100);
  ok(await p.evaluate(a=>!IM.isMarked(a[0]),ids.a),'unticking removes it');
  await p.click('.pa-dlg .pa-plus'); await p.fill('.pa-dlg .pa-add input','من السؤال'); await p.press('.pa-dlg .pa-add input','Enter'); await p.waitForTimeout(200);
  ok(await p.evaluate(a=>{ const l=IM.papyList().find(x=>x.n==='من السؤال'); return !!l&&IM.papyHas(l.id,a[0]); },ids.a),'a new papyrus can be created right from the save list and the question goes into it');
  await p.keyboard.press('Escape'); await p.waitForSelector('.pa-dlg',{state:'detached'});
  await p.evaluate(()=>{ const l=IM.papyList().find(x=>x.n==='من السؤال'); IM.papyDelete(l.id); });
  /* ===== 2) the nav button opens the menu ===== */
  const hash0=await p.evaluate(()=>location.hash);
  await p.click('a[data-nav="papyrus"]:visible'); await p.waitForSelector('.pa-dlg',{timeout:5000});
  ok(await p.evaluate(()=>location.hash)===hash0,'tapping «البردية» opens a menu, it does not navigate away');
  const rows0=await p.$$eval('.pa-dlg .pa-r .pa-nm',e=>e.map(x=>x.textContent.trim()));
  ok(rows0.length===2&&/كفّة الأغلاط/.test(rows0[0])&&/البردية العامة/.test(rows0[1]),'the list starts with the automatic mistakes pan and the general papyrus ('+rows0.join(' | ')+')');
  ok(await p.locator('.pa-dlg .btn.primary:has-text("امتحن")').isDisabled(),'exam is locked until something is selected');
  /* ===== 3) create named papyri ===== */
  await addPapy(p,'الصبغات'); await addPapy(p,'بردية الأعصاب');
  const rows1=await p.$$eval('.pa-dlg .pa-r .pa-nm',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok(rows1.length===4&&rows1[2]==='بردية الصبغات'&&rows1[3]==='بردية الأعصاب','papyri are named «بردية …» and a typed «بردية» prefix is not doubled ('+rows1.join(' | ')+')');
  await p.click('.pa-plus'); await p.fill('.pa-add input','الصبغات'); await p.press('.pa-add input','Enter');
  ok(/بنفس الاسم/.test(await p.textContent('.pa-err')),'a duplicate name is refused'); await p.fill('.pa-add input','   '); await p.press('.pa-add input','Enter');
  ok(/اكتب اسم/.test(await p.textContent('.pa-err')),'an empty name is refused');
  await p.click('.pa-dlg .pa-f .btn.ghost'); await p.keyboard.press('Escape'); await p.waitForSelector('.pa-dlg',{state:'detached'});
  /* ===== 4) the save chooser appears once there is more than one papyrus ===== */
  const pids=await p.evaluate(()=>IM.papyList().map(x=>x.id));
  await p.evaluate(a=>{ IM.toggleMark(a[0]); },ids.a);
  await p.waitForSelector('.pa-dlg',{timeout:4000});
  const ch=await p.$$eval('.pa-dlg .pa-r',e=>e.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  ok(ch.length===3&&!ch.some(t=>/كفّة/.test(t)),'the save chooser lists the general papyrus and the personal ones, not the automatic pan ('+ch.join(' | ')+')');
  await p.locator('.pa-dlg .pa-r:has-text("بردية الصبغات") input').check(); await p.waitForTimeout(100);
  ok(await p.evaluate(a=>IM.papyHas(a.pid,a.q),{pid:pids[0],q:ids.a[0]}),'ticking a papyrus saves the question in it');
  await p.keyboard.press('Escape'); await p.waitForSelector('.pa-dlg',{state:'detached'});
  /* fill the rest through the API: P1 = a0,a1,b0 · P2 = a1,b1 · general = b0 */
  await p.evaluate(o=>{ IM.papySet(o.p[0],o.a[1],true); IM.papySet(o.p[0],o.b[0],true); IM.papySet(o.p[1],o.a[1],true); IM.papySet(o.p[1],o.b[1],true); IM.papySet('main',o.b[0],true); IM.st.wrong[o.a[0]]=Date.now(); },{p:pids,a:ids.a,b:ids.b});
  /* ===== 5) multi-select exam in every mode ===== */
  async function openSel(names){ await p.evaluate(()=>IM.store.set('im_papy_sel',[])); await p.click('a[data-nav="papyrus"]:visible'); await p.waitForSelector('.pa-dlg');
    for(const n of names) await p.locator('.pa-dlg .pa-r:has-text("'+n+'") input').check(); await p.waitForTimeout(100); }
  await openSel(['بردية الصبغات','بردية الأعصاب']);
  const cnt=await p.textContent('.pa-sum b'); ok(cnt==='4','the selected count is the union without repeats: 4 ('+cnt+')');
  await p.click('.pa-dlg .btn.primary:has-text("امتحن")'); await p.waitForSelector('.pa-dlg .mode',{timeout:4000});
  const modes=await p.$$eval('.pa-dlg .mode .display',e=>e.map(x=>x.textContent.trim()));
  ok(modes.join('|')==='تدريب الألواح|خلط الرمال|الساعة المائية','the exam dialog offers all three normal modes ('+modes.join(', ')+')');
  await p.click('.pa-dlg .mode:has-text("الساعة المائية")'); await p.waitForSelector('.pa-dlg input[type=number]');
  ok(+await p.inputValue('.pa-dlg input[type=number]')===3,'water mode proposes minutes automatically (4 questions → 3 min)');
  await p.fill('.pa-dlg input[type=number]','5'); await p.press('.pa-dlg input[type=number]','Tab');
  await p.click('.pa-dlg .btn.primary.lg'); await p.waitForFunction(()=>/^#\/run\//.test(location.hash),{timeout:8000});
  const s1=await p.evaluate(()=>{ const s=Object.values(IM.sessions()).find(x=>x.id===location.hash.split('/')[2]); return {mode:s.cfg.mode,sid:s.cfg.sid,n:s.items.length,minutes:s.cfg.minutes,spec:s.cfg.spectate,keys:s.cfg.papy.keys.length,left:s.left,label:IM.sessLabel(s)}; });
  ok(s1.mode==='water'&&s1.n===4&&s1.minutes===5&&s1.left===300000&&!s1.spec&&s1.keys===2,'water exam on two papyri: 4 questions, 5 minutes, scored at the end ('+JSON.stringify(s1)+')');
  ok(s1.sid==='all','questions from two subjects → a cross-subject session ('+s1.sid+')');
  ok(/بردية الصبغات/.test(s1.label)&&/بردية الأعصاب/.test(s1.label),'the session label names the papyri ('+s1.label+')');
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  await p.evaluate(()=>{ const l=IM.lastSession&&IM.lastSession(); location.hash='#/'; });
  /* training mode + mixing mode on one papyrus with a wrong-pan source */
  for(const [mode,count] of [['تدريب الألواح',0],['خلط الرمال',0]]){
    await p.evaluate(()=>{ location.hash='#/'; }); await openSel(['كفّة الأغلاط','بردية الصبغات']);
    await p.click('.pa-dlg .btn.primary:has-text("امتحن")'); await p.waitForSelector('.pa-dlg .mode');
    await p.click('.pa-dlg .mode:has-text("'+mode+'")'); await p.click('.pa-dlg .btn.primary.lg'); await p.waitForFunction(()=>/^#\/run\//.test(location.hash),{timeout:8000});
    const s=await p.evaluate(()=>{ const s=Object.values(IM.sessions()).find(x=>x.id===location.hash.split('/')[2]); return {mode:s.cfg.mode,n:s.items.length,ids:s.items.map(i=>i.q)}; });
    ok((mode==='تدريب الألواح'?s.mode==='train':s.mode==='mix')&&s.n===3,mode+': wrong pan + one papyrus = 3 unique questions ('+s.n+')');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  }
  /* ===== 6) view mode ===== */
  await p.evaluate(()=>{ location.hash='#/'; }); await openSel(['بردية الأعصاب']);
  await p.click('.pa-dlg .btn:has-text("مشاهدة")'); await p.waitForFunction(()=>/^#\/run\//.test(location.hash),{timeout:8000});
  const sv=await p.evaluate(()=>{ const s=Object.values(IM.sessions()).find(x=>x.id===location.hash.split('/')[2]); return {spec:s.cfg.spectate,n:s.items.length}; });
  ok(sv.spec===true&&sv.n===2,'view mode shows the chosen papyrus only, with answers ('+JSON.stringify(sv)+')');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  /* a single-subject papyrus keeps its own subject */
  await p.evaluate(a=>{ const r=IM.papyAdd('فرع واحد'); IM.papySet(r.id,a[0],true); IM.papySet(r.id,a[1],true); },ids.a);
  await p.evaluate(()=>{ location.hash='#/'; }); await openSel(['بردية فرع واحد']);
  await p.click('.pa-dlg .btn:has-text("مشاهدة")'); await p.waitForFunction(()=>/^#\/run\//.test(location.hash),{timeout:8000});
  ok(await p.evaluate(a=>Object.values(IM.sessions()).find(x=>x.id===location.hash.split('/')[2]).cfg.sid===a,ids.sa),'a papyrus from one subject keeps that subject (colours and pyramid)');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  /* ===== 7) the page: open, rename, remove a question, delete ===== */
  await p.evaluate(pid=>{ location.hash='#/papyrus/'+pid; },pids[0]); await p.waitForSelector('.pp-i',{timeout:6000});
  ok((await p.textContent('.pp h1')).replace(/\s+/g,' ').trim()==='بردية الصبغات'&&await p.locator('.pp-i').count()===3,'the page shows the papyrus and its 3 questions');
  await p.click('.pp .btn:has-text("غيّر الاسم")'); await p.fill('.dlg input','الألوان'); await p.press('.dlg input','Enter'); await p.waitForTimeout(200);
  ok((await p.textContent('.pp h1')).replace(/\s+/g,' ').trim()==='بردية الألوان','renaming works');
  await p.locator('.pp-i .iconbtn').first().click(); await p.waitForTimeout(200);
  ok(await p.locator('.pp-i').count()===2&&await p.evaluate(pid=>IM.papyIds(pid).length,pids[0])===2,'removing a question takes it out of this papyrus only');
  const delBtn=p.locator('.pp .btn.danger'); await delBtn.click(); ok(await p.evaluate(pid=>!!IM.st.papy[pid],pids[0]),'the first press only arms the delete button'); await delBtn.click(); await p.waitForTimeout(300);
  ok(await p.evaluate(pid=>!IM.st.papy[pid],pids[0])&&/#\/papyrus\/main/.test(await p.evaluate(()=>location.hash)),'deleting needs two presses and returns to the general papyrus');
  ok(await p.evaluate(a=>!!IM.bank.q[a[0]],ids.a),'the questions themselves are still in the bank');
  /* ===== 8) persistence ===== */
  await p.reload(); await p.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.ready); await p.waitForTimeout(500);
  ok(await p.evaluate(()=>IM.papyList().map(x=>x.n).join('|'))==='الأعصاب|فرع واحد','after a reload the papyri are still there (deleted one gone)');
  /* ===== 9) sync merge: nothing is lost, local names win ===== */
  const mg=await p.evaluate(()=>{
    const local=IM.papyList().find(x=>x.n==='الأعصاب'); const q0=IM.bank.order.filter(id=>IM.bank.q[id].elig)[7];
    const before=Object.keys(IM.st.papy[local.id].m).length;
    const incoming={app:'imhotep',v:1,at:Date.now(),papy:{[local.id]:{n:'اسم تاني',ts:1,m:{[q0]:5}},pRemote:{n:'من جهاز تاني',ts:2,m:{[q0]:7}}}};
    const r=IM.importAll(JSON.stringify(incoming));
    return {ok:r.ok,keepName:IM.st.papy[local.id].n,added:Object.keys(IM.st.papy[local.id].m).length-before,remote:!!IM.st.papy.pRemote&&IM.st.papy.pRemote.n,exp:!!JSON.parse(IM.exportAll()).papy.pRemote};
  });
  ok(mg.ok&&mg.keepName==='الأعصاب'&&mg.added===1&&mg.remote==='من جهاز تاني'&&mg.exp,'merging another device adds new papyri and new questions, keeps local names, and is exported ('+JSON.stringify(mg)+')');
  ok(!errs.length,'no page errors'+(errs.length?' '+errs[0]:'')); await ctx.close();
  /* ===== 10) legacy marks show up as the general papyrus ===== */
  ({ctx,p,errs}=await mk(b,{marks:null})); const L=await p.evaluate(PICK); await p.evaluate(a=>{ IM.st.marks[a[0]]=Date.now(); IM.st.marks[a[1]]=Date.now(); },L.a);
  await p.click('a[data-nav="papyrus"]:visible'); await p.waitForSelector('.pa-dlg');
  ok(await p.locator('.pa-dlg .pa-r:has-text("البردية العامة") .pa-n').textContent()==='2','existing saved questions appear in «البردية العامة» (no data lost)'); await ctx.close();
  /* ===== 11) English ===== */
  ({ctx,p,errs}=await mk(b,{lang:'en'})); const E=await p.evaluate(PICK);
  await p.click('a[data-nav="papyrus"]:visible'); await p.waitForSelector('.pa-dlg');
  await p.click('.pa-plus'); await p.fill('.pa-add input','Stains'); await p.press('.pa-add input','Enter'); await p.waitForTimeout(150);
  await p.evaluate(a=>{ const id=IM.papyList()[0].id; IM.papySet(id,a[0],true); IM.papySet(id,a[1],true); IM.st.wrong[a[0]]=Date.now(); },E.a);
  await p.keyboard.press('Escape'); await p.waitForSelector('.pa-dlg',{state:'detached'});
  await p.click('a[data-nav="papyrus"]:visible'); await p.waitForSelector('.pa-dlg'); await p.waitForTimeout(300);
  const menuTxt=await p.evaluate(()=>document.querySelector('.pa-dlg').textContent+' '+[...document.querySelectorAll('.pa-dlg [aria-label],.pa-dlg [placeholder]')].map(x=>(x.getAttribute('aria-label')||'')+' '+(x.getAttribute('placeholder')||'')).join(' '));
  ok(!AR.test(menuTxt)&&/My papyri/.test(menuTxt)&&/Papyrus Stains/.test(menuTxt)&&/General papyrus/.test(menuTxt),'English: the menu has no Arabic and names the papyrus «Papyrus Stains»');
  await p.locator('.pa-dlg .pa-r:has-text("Stains") input').check(); await p.click('.pa-dlg .btn.primary:has-text("Take exam")'); await p.waitForSelector('.pa-dlg .mode');
  const exTxt=await p.evaluate(()=>document.querySelector('.pa-dlg').textContent);
  ok(!AR.test(exTxt)&&/Exam mode/.test(exTxt),'English: the exam-mode dialog has no Arabic'); await p.keyboard.press('Escape'); await p.waitForSelector('.pa-dlg',{state:'detached'});
  await p.evaluate(()=>IM.papyMenu()); await p.waitForSelector('.pa-dlg'); await p.click('.pa-dlg .pa-r:has-text("Stains") a'); await p.waitForSelector('.pp-i',{timeout:6000}); await p.waitForTimeout(300);
  const pgTxt=await p.evaluate(()=>document.querySelector('.pp').textContent);
  ok(!AR.test(pgTxt)&&/Papyrus/.test(pgTxt),'English: the papyrus page has no Arabic'+(AR.test(pgTxt)?' → '+pgTxt.match(/.{0,30}[\u0600-\u06FF]+.{0,20}/)[0]:''));
  await p.evaluate(a=>IM.toggleMark(a[1]),E.a); await p.waitForSelector('.pa-dlg');
  ok(!AR.test(await p.evaluate(()=>document.querySelector('.pa-dlg').textContent)),'English: the save chooser has no Arabic');
  await ctx.close(); await b.close(); console.log(fails?'FAILS '+fails:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('ERR',e.message); process.exit(1); });
