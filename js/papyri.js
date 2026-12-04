/* Imhotep · إمحتب — البرديات: الطالب يعمل برديات شخصية بأسماء (بردية الصبغات…)، يحفظ فيها أسئلته، ويمتحن على بردية أو أكتر
   (بكل أوضاع الامتحان) أو يشاهدها. المنيو بتتفتح من زرار «البردية» في الشريط. كفّة الأغلاط (التلقائية) أول واحدة في القايمة. */
(function(){
'use strict';
var IM=window.IM, h=IM.h, icon=IM.icon;
var SELK='im_papy_sel';          /* آخر اختيار في المنيو: على الجهاز بس */
var COUNTS=[10,20,40];

/* ---------- المصادر: wrong (تلقائية) · main (البردية العامة القديمة) · برديات الطالب ---------- */
function srcIds(id,sid){ return id==='wrong'?IM.wrongIds(sid||null):IM.papyIds(id,sid||null); }
function srcList(){ var o=[{id:'wrong'},{id:'main'}]; IM.papyList().forEach(function(p){ o.push({id:p.id,n:p.n}); }); return o; }
function exists(id){ return id==='wrong'||id==='main'||!!IM.st.papy[id]; }
function srcName(id){ if(id==='wrong') return 'كفّة الأغلاط'; if(id==='main') return 'البردية العامة'; var p=IM.st.papy[id]; return p?'بردية '+p.n:''; }
function nameEl(id){
  if(id==='wrong') return h('span',{text:'كفّة الأغلاط'});
  if(id==='main') return h('span',{text:'البردية العامة'});
  var p=IM.st.papy[id];
  return h('span',{},h('span',{text:'بردية'}),' ',h('span',{text:p?p.n:'','data-notr':''}));
}
IM.papySrc={list:srcList,ids:srcIds,name:srcName,nameEl:nameEl,exists:exists};
IM.papyErr=function(why){ return why==='dup'?'فيه بردية بنفس الاسم.':(why==='max'?'وصلت للحد الأقصى من البرديات.':'اكتب اسم البردية.'); };
IM.papyLabel=function(keys){ var n=(keys||[]).filter(exists).map(srcName); if(!n.length) return 'بردية'; return n.length>3?n.slice(0,3).join(' + ')+' …':n.join(' + '); };
function loadSel(){ var v=IM.store.get(SELK,[]); return Array.isArray(v)?v.filter(exists):[]; }
function saveSel(a){ IM.store.set(SELK,a); }
function uniqIds(keys){ var seen={}, out=[]; keys.forEach(function(k){ srcIds(k).forEach(function(id){ if(!seen[id]){ seen[id]=1; out.push(id); } }); }); return out; }
function subjectOf(ids){ var s={}; ids.forEach(function(id){ var Q=IM.bank.q[id]; if(Q) s[Q.sid]=1; }); var k=Object.keys(s); return k.length===1?k[0]:'all'; }
function errText(why){ return IM.papyErr(why); }

/* ---------- شكل المنيو (متغيّرات الموقع، فبتتبع الوضع الليلي) ---------- */
function css(){
  if(document.getElementById('pa-css')) return;
  var s=document.createElement('style'); s.id='pa-css';
  s.textContent=
'.pa{display:flex;flex-direction:column;gap:14px}.pa-i{margin:0}'+
'.pa-l{display:flex;flex-direction:column;gap:8px}'+
'.pa-r{display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:56px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);cursor:pointer}'+
'.pa-r.on{border-color:var(--pri);background:var(--lapis-soft)}'+
'.pa-r.auto{border-style:dashed}'+
'.pa-c{width:22px;height:22px;flex:none;accent-color:var(--pri);cursor:pointer}'+
'.pa-nm{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-weight:600;overflow-wrap:anywhere}'+
'.pa-h{font-weight:400;font-size:13px}'+
'.pa-n{flex:none;min-width:2ch;text-align:center;color:var(--ink-2)}'+
'.pa-o{flex:none;min-height:38px;padding:0 12px}'+
'.pa-add{display:flex;flex-direction:column;gap:8px}'+
'.pa-add .pa-f{display:flex;gap:8px}.pa-add .pa-f input{flex:1;min-width:0}'+
'.pa-err{margin:0;color:var(--bad);font-size:14px}'+
'.pa-plus{align-self:flex-start}'+
'.pa-sum{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--ink-2);margin-bottom:8px}'+
'.pa-ba{display:flex;gap:8px;flex-wrap:wrap}.pa-ba .btn{flex:1 1 110px}'+
'.pa-modes{grid-template-columns:1fr}'+
'.pa-modes .mode{min-height:0;padding:14px}'+
'.pa-min{display:flex;flex-direction:column;gap:6px}'+
'.pa-min input{max-width:140px}'+
'.pa-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}';
  document.head.appendChild(s);
}

IM.papyCss=css;

/* ---------- بدء الامتحان / المشاهدة / PDF ---------- */
function baseCfg(ids,keys){ return {mode:'train',sid:subjectOf(ids),secs:null,groups:null,dup:false,spectate:false,count:0,ids:ids,minutes:0,papy:{keys:keys.slice()}}; }
function begin(ids,keys,o){
  var c=baseCfg(ids,keys); c.mode=o.mode||'train'; c.spectate=!!o.view; c.count=o.count||0; c.minutes=c.mode==='water'?(o.minutes||0):0;
  var ns=IM.newSession(c); if(!ns.items.length){ IM.toast('مفيش أسئلة قابلة للتدريب هنا.',{kind:'bad'}); return; }
  if(c.sid!=='all') ns.tier0=IM.tiers(IM.statsFor(c.sid)).on;
  IM.saveSession(ns); IM.go('#/run/'+ns.id);
}
function examDialog(ids,keys){
  css();
  var n=ids.filter(function(id){ var Q=IM.bank.q[id]; return Q&&Q.elig; }).length;
  if(!n){ IM.toast('مفيش أسئلة قابلة للتدريب هنا.',{kind:'bad'}); return; }
  var st={mode:'train',count:0,minutes:0,edited:false};
  var body=h('div.pa'), modes=(IM.MODES||[]);
  var m=IM.modal({title:'طريقة الامتحان',cls:'pa-dlg',body:body,focus:'.mode',foot:h('button.btn.primary.lg',{type:'button',onclick:function(){
    var eff=st.count>0?Math.min(st.count,n):n, mins=st.mode==='water'?(st.edited&&st.minutes>0?st.minutes:Math.max(1,Math.ceil(eff*0.75))):0;
    m.close(); begin(ids,keys,{mode:st.mode,count:st.count,minutes:mins});
  }},icon('play',18),'ابدأ لفافة')});
  function paint(){
    IM.clear(body);
    body.appendChild(h('p.muted.pa-i',{},h('span',{text:'الأسئلة المتاحة:'}),' ',h('b.mono',{text:String(n)})));
    var grid=h('div.modes.pa-modes');
    modes.forEach(function(md){ grid.appendChild(h('button.mode'+(st.mode===md.id?'.sel':''),{type:'button','aria-pressed':String(st.mode===md.id),onclick:function(){ st.mode=md.id; paint(); }},h('span.mode-h',{},icon(md.icon,22),h('span.display',{text:md.name})),h('span.muted',{text:md.text}))); });
    body.appendChild(grid);
    var seg=h('div.seg',{role:'group','aria-label':'عدد الأسئلة'});
    COUNTS.filter(function(v){ return v<n; }).concat([0]).forEach(function(v){ seg.appendChild(h('button',{type:'button','aria-pressed':String(st.count===v),text:v?String(v):'الكل',onclick:function(){ st.count=v; paint(); }})); });
    body.appendChild(h('div',{},h('div.label',{text:'عدد الأسئلة'}),seg));
    if(st.mode==='water'){
      var eff=st.count>0?Math.min(st.count,n):n, def=Math.max(1,Math.ceil(eff*0.75));
      var mi=h('input.field-i',{type:'number',min:1,max:600,value:st.edited&&st.minutes>0?st.minutes:def,dir:'ltr','aria-label':'الوقت بالدقائق',onchange:function(){ var v=Math.round(+mi.value); if(v>0){ st.minutes=Math.min(600,v); st.edited=true; } else st.edited=false; paint(); }});
      body.appendChild(h('div.pa-min',{},h('label.label',{text:'وقت الساعة المائية (دقائق)'}),mi));
    }
  }
  paint();
}
function pdfDialog(ids,keys){ var c=baseCfg(ids,keys); c.spectate=true; IM.printDialog(c); }
IM.papyStart=function(keys,how,sid){
  keys=(keys||[]).filter(exists); var ids=[]; var seen={};
  keys.forEach(function(k){ srcIds(k,sid||null).forEach(function(id){ if(!seen[id]){ seen[id]=1; ids.push(id); } }); });
  if(!ids.length){ IM.toast('مفيش أسئلة قابلة للتدريب هنا.',{kind:'bad'}); return; }
  if(how==='view') begin(ids,keys,{view:true}); else if(how==='pdf') pdfDialog(ids,keys); else examDialog(ids,keys);
};

/* ---------- المنيو: اختيار بردية أو أكتر ---------- */
IM.papyMenu=function(){
  css();
  var sel=loadSel(), adding=false, err='';
  var list=h('div.pa-l'), addBox=h('div.pa-add'), sum=h('div.pa-sum');
  var body=h('div.pa',{},h('p.muted.pa-i',{text:'اختار بردية أو أكتر، وبعدها امتحن عليها أو شاهدها.'}),list,addBox);
  var bExam=h('button.btn.primary',{type:'button',onclick:function(){ go('exam'); }},icon('play',18),'امتحن');
  var bView=h('button.btn',{type:'button',onclick:function(){ go('view'); }},icon('eye',18),'مشاهدة');
  var bPdf=h('button.btn.ghost',{type:'button',onclick:function(){ go('pdf'); }},icon('print',18),'PDF');
  var m=IM.modal({title:'برديتي',cls:'pa-dlg',body:body,focus:'.pa-c',foot:h('div',{},sum,h('div.pa-ba',{},bExam,bView,bPdf))});
  function chosen(){ sel=sel.filter(exists); return sel; }
  function go(how){ var keys=chosen().slice(); if(!uniqIds(keys).length) return; saveSel(sel); m.close(); IM.papyStart(keys,how); }
  function toggle(id,on){ var i=sel.indexOf(id); if(on&&i<0) sel.push(id); if(!on&&i>-1) sel.splice(i,1); saveSel(sel); paintList(); paintFoot(); }
  function paintList(){
    IM.clear(list);
    srcList().forEach(function(s){
      var n=srcIds(s.id).length, on=sel.indexOf(s.id)>-1;
      var cb=h('input.pa-c',{type:'checkbox',checked:on,'aria-label':srcName(s.id),onchange:function(){ toggle(s.id,cb.checked); }});
      list.appendChild(h('label.pa-r'+(on?'.on':'')+(s.id==='wrong'?'.auto':''),{},cb,
        h('span.pa-nm',{},nameEl(s.id),s.id==='wrong'?h('small.muted.pa-h',{text:'بتتملى لوحدها من غلطاتك'}):null),
        h('span.mono.pa-n',{text:String(n)}),
        h('a.btn.ghost.sm.pa-o',{href:'#/papyrus/'+s.id,onclick:function(){ m.close(); }},'فتح')));
    });
  }
  function paintFoot(){
    var n=uniqIds(chosen()).length; IM.clear(sum);
    sum.appendChild(h('span',{text:'المحدد:'})); sum.appendChild(h('b.mono',{text:String(n)})); sum.appendChild(h('span',{text:'سؤال'}));
    [bExam,bView,bPdf].forEach(function(b){ b.disabled=!n; });
  }
  function paintAdd(){
    IM.clear(addBox);
    if(!adding){ addBox.appendChild(h('button.btn.ghost.pa-plus',{type:'button',onclick:function(){ adding=true; err=''; paintAdd(); }},icon('plus',16),'بردية جديدة')); return; }
    var inp=h('input.field-i',{type:'text',maxlength:IM.PAPY_NAME_MAX,placeholder:'اسم البردية، مثلًا: الصبغات','aria-label':'اسم البردية',onkeydown:function(e){ if(e.key==='Enter'){ e.preventDefault(); submit(); } }});
    function submit(){
      var r=IM.papyAdd(inp.value);
      if(r.ok){ sel.push(r.id); saveSel(sel); adding=false; err=''; paintAll(); }
      else { err=errText(r.why); paintAdd(); }
    }
    addBox.appendChild(h('div.pa-f',{},inp,h('button.btn.primary',{type:'button',onclick:submit},'إضافة'),h('button.btn.ghost',{type:'button',onclick:function(){ adding=false; err=''; paintAdd(); }},'إلغاء')));
    if(err) addBox.appendChild(h('p.pa-err',{role:'alert',text:err}));
    setTimeout(function(){ try{ inp.focus(); }catch(e){} },20);
  }
  function paintAll(){ paintList(); paintAdd(); paintFoot(); }
  paintAll();
  return m;
};

/* ---------- احفظ في بردية (من أي سؤال) ---------- */
function chooser(qid,done){
  css();
  var list=h('div.pa-l'), addBox=h('div.pa-add'), adding=false, err='';
  var body=h('div.pa',{},h('p.muted.pa-i',{text:'اختار البردية أو البرديات اللي تحفظ فيها السؤال ده.'}),list,addBox);
  var m=IM.modal({title:'احفظ في بردية',cls:'pa-dlg',body:body,focus:'.pa-c',foot:h('button.btn.primary',{type:'button',onclick:function(){ m.close(); }},'تمام'),onclose:function(){ if(done) done(); }});
  function paintList(){
    IM.clear(list);
    srcList().filter(function(s){ return s.id!=='wrong'; }).forEach(function(s){
      var on=IM.papyHas(s.id,qid);
      var cb=h('input.pa-c',{type:'checkbox',checked:on,'aria-label':srcName(s.id),onchange:function(){ IM.papySet(s.id,qid,cb.checked); if(done) done(); paintList(); }});
      list.appendChild(h('label.pa-r'+(on?'.on':''),{},cb,h('span.pa-nm',{},nameEl(s.id)),h('span.mono.pa-n',{text:String(srcIds(s.id).length)})));
    });
  }
  function paintAdd(){
    IM.clear(addBox);
    if(!adding){ addBox.appendChild(h('button.btn.ghost.pa-plus',{type:'button',onclick:function(){ adding=true; err=''; paintAdd(); }},icon('plus',16),'بردية جديدة')); return; }
    var inp=h('input.field-i',{type:'text',maxlength:IM.PAPY_NAME_MAX,placeholder:'اسم البردية، مثلًا: الصبغات','aria-label':'اسم البردية',onkeydown:function(e){ if(e.key==='Enter'){ e.preventDefault(); submit(); } }});
    function submit(){
      var r=IM.papyAdd(inp.value);
      if(r.ok){ IM.papySet(r.id,qid,true); if(done) done(); adding=false; err=''; paintList(); paintAdd(); }
      else { err=errText(r.why); paintAdd(); }
    }
    addBox.appendChild(h('div.pa-f',{},inp,h('button.btn.primary',{type:'button',onclick:submit},'إضافة'),h('button.btn.ghost',{type:'button',onclick:function(){ adding=false; err=''; paintAdd(); }},'إلغاء')));
    if(err) addBox.appendChild(h('p.pa-err',{role:'alert',text:err}));
    setTimeout(function(){ try{ inp.focus(); }catch(e){} },20);
  }
  paintList(); paintAdd();
}
/* من غير برديات شخصية الزرار شغّال زي زمان (بردية واحدة). أول ما يبقى فيه أكتر من بردية بيفتح اختيار البردية */
var legacyToggle=IM.toggleMark;
IM.toggleMark=function(id,done){
  if(!IM.papyList().length){ var r=legacyToggle(id); if(done) done(r); return r; }
  chooser(id,done);
};

/* زرار «البردية» في الشريط بيفتح المنيو بدل ما يروح صفحة */
document.addEventListener('click',function(e){
  var a=e.target&&e.target.closest?e.target.closest('a[data-nav="papyrus"]'):null; if(!a) return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button) return;
  e.preventDefault(); e.stopPropagation(); IM.papyMenu();
},true);
})();
