/* Imhotep · إمحتب — صفحة البرديات: كفّة الأغلاط (تلقائية) + البردية العامة + برديات الطالب بأسمائها */
(function(){
'use strict';
var IM=window.IM, h=IM.h, icon=IM.icon;
var PAGE=30;
var DESC_WRONG='الأسئلة اللي غلطت فيها. بتفضل هنا حتى لو جاوبتها صح بعد كده، ومابتخرجش غير لما تشيلها بإيدك (علامة X).';
var DESC_SAVED='الأسئلة اللي حفظتها بالعلامة. ارجع لها وقت ما تحب.';

IM.screens.papyrus=function(view,params){
  IM.papyCss();
  var cur=params[0]||'main'; if(!IM.papySrc.exists(cur)) cur='main';
  var sid='all', q='', shown=PAGE;
  var subs=IM.subjects.filter(function(s){return s.ready});
  var wrap=h('div.pp'); view.appendChild(wrap);
  var offs=[IM.on('marks',function(){ paintList(); paintSrc(); paintBar(); }),IM.on('papy',function(){ if(!IM.papySrc.exists(cur)) cur='main'; paintHead(); paintSrc(); paintBar(); paintList(); }),IM.on('answer',function(){ if(cur==='wrong'){ paintList(); paintSrc(); paintBar(); } })];

  function ids(src,s){ return IM.papySrc.ids(src,s==='all'?null:s); }
  function tsOf(id){ return cur==='wrong'?IM.st.wrong[id]:(cur==='main'?IM.st.marks[id]:((IM.st.papy[cur]||{m:{}}).m[id])); }
  function sorted(list){ return list.slice().sort(function(a,b){ return (tsOf(b)||0)-(tsOf(a)||0); }); }
  function filtered(){
    var l=sorted(ids(cur,sid)), s=q.trim().toLowerCase();
    if(s) l=l.filter(function(id){ var Q=IM.bank.q[id]; return Q.stem.toLowerCase().indexOf(s)>-1||Q.opts.some(function(o){ return o.t.toLowerCase().indexOf(s)>-1; }); });
    return l;
  }
  var head=h('div.pg-h'), src=h('div.chips.pp-src',{role:'group','aria-label':'البرديات'}), bar=h('div.pp-bar'), list=h('div.pp-list'), more=h('div.pp-more');
  wrap.appendChild(head); wrap.appendChild(src); wrap.appendChild(bar); wrap.appendChild(list); wrap.appendChild(more);

  function renameDialog(){
    var p=IM.st.papy[cur]; if(!p) return;
    var inp=h('input.field-i',{type:'text',maxlength:IM.PAPY_NAME_MAX,value:p.n,'aria-label':'اسم البردية'}), err=h('p.pa-err',{role:'alert'});
    function go(){ var r=IM.papyRename(cur,inp.value); if(r.ok) m.close(); else err.textContent=IM.papyErr(r.why); }
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); go(); } });
    var m=IM.modal({title:'غيّر اسم البردية',body:h('div.pa',{},inp,err),focus:'input',foot:h('button.btn.primary',{type:'button',onclick:go},'حفظ')});
  }
  function paintHead(){
    IM.clear(head);
    var acts=null;
    if(IM.st.papy[cur]){
      var del=IM.arm(h('button.btn.ghost.sm.danger',{type:'button'}),'امسح البردية',function(){ IM.papyDelete(cur); cur='main'; history.replaceState(null,'','#/papyrus/main'); shown=PAGE; paintHead(); paintSrc(); paintBar(); paintList(); IM.toast('اتمسحت البردية. الأسئلة نفسها لسه في الموقع.'); });
      acts=h('div.pp-bar',{},h('button.btn.ghost.sm',{type:'button',onclick:renameDialog},icon('edit',16),'غيّر الاسم'),del);
    }
    head.appendChild(h('div',{},IM.eyebrow('مراجعتك'),h('h1.display',{},IM.papySrc.nameEl(cur))));
    head.appendChild(h('p.muted',{text:cur==='wrong'?DESC_WRONG:DESC_SAVED}));
    if(acts) head.appendChild(acts);
  }
  function paintSrc(){
    IM.clear(src);
    IM.papySrc.list().forEach(function(s){
      var n=ids(s.id,'all').length;
      src.appendChild(h('button.tog'+(cur===s.id?'.on':''),{type:'button','aria-pressed':String(cur===s.id),onclick:function(){ cur=s.id; shown=PAGE; history.replaceState(null,'','#/papyrus/'+cur); paintHead(); paintSrc(); paintBar(); paintList(); }},IM.papySrc.nameEl(s.id),h('span.mono.tog-n',{text:n})));
    });
    src.appendChild(h('button.tog',{type:'button',onclick:function(){ IM.papyMenu(); }},icon('plus',14),h('span',{text:'اختيار أكتر من بردية'})));
  }
  function paintBar(){
    IM.clear(bar);
    var chips=h('div.chips',{role:'group','aria-label':'المادة'});
    [['all','كل المواد']].concat(subs.map(function(s){ return [s.id,s.ar]; })).forEach(function(s){
      var n=ids(cur,s[0]).length;
      chips.appendChild(h('button.tog'+(sid===s[0]?'.on':''),{type:'button','aria-pressed':String(sid===s[0]),onclick:function(){ sid=s[0]; shown=PAGE; paintBar(); paintList(); }},s[1],h('span.mono.tog-n',{text:n})));
    });
    var search=h('input.field-i.pp-s',{type:'search',placeholder:'ابحث في الأسئلة (بالإنجليزي)',value:q,dir:'ltr','aria-label':'بحث',oninput:function(){ q=search.value; shown=PAGE; paintList(); }});
    bar.appendChild(chips); bar.appendChild(search);
    var acts=h('div.pp-acts'); bar.appendChild(acts);
    var targets=sid==='all'?subs.map(function(s){return s.id}):[sid];
    targets.forEach(function(s){
      var n=ids(cur,s).length; if(!n) return;
      var nm=sid==='all'?' · '+IM.subName(s):'';
      acts.appendChild(h('div.pp-ag.'+IM.subClass(s),{},
        h('button.btn.primary.sm',{type:'button',onclick:function(){ IM.papyStart([cur],'exam',s); }},icon('play',16),'تدرّب على '+n+nm),
        h('button.btn.ghost.sm',{type:'button',onclick:function(){ IM.papyStart([cur],'view',s); }},icon('eye',16),'مشاهدة'),
        h('button.btn.ghost.sm',{type:'button',onclick:function(){ IM.papyStart([cur],'pdf',s); }},icon('print',16),'PDF')));
    });
  }
  function paintList(){
    IM.clear(list); IM.clear(more);
    var l=filtered();
    if(!l.length){
      var any=ids(cur,'all').length;
      list.appendChild(IM.empty(any?'مفيش نتايج':(cur==='wrong'?'كفّة الأغلاط فاضية':'البردية فاضية'),any?'جرّب تغيّر المادة أو كلمة البحث.':(cur==='wrong'?'كمّل تدريب، وأي سؤال غلط هيظهر هنا عشان ترجع له.':'اضغط «احفظ في البردية» تحت أي سؤال، وهيظهر هنا.'),any?null:h('a.btn.primary',{href:'#/train'},'ابدأ لفافة')));
      return;
    }
    l.slice(0,shown).forEach(function(id){ list.appendChild(row(IM.bank.q[id])); });
    if(l.length>shown) more.appendChild(h('button.btn',{type:'button',onclick:function(){ shown+=PAGE; paintList(); }},'اعرض أكتر ('+(l.length-shown)+')'));
  }
  function ago(ts){ if(!ts) return ''; var d=Math.floor((Date.now()-ts)/86400000); return d<=0?'النهارده':(d===1?'امبارح':'من '+d+' يوم'); }
  function row(Q){
    var open=false, body=null, ts=tsOf(Q.id), sec=IM.bank.subs[Q.sid].secs[Q.sec], an=IM.st.ans[Q.id], wrongTab=cur==='wrong';
    var el=h('div.pp-i.'+IM.subClass(Q.sid));
    var lbl=wrongTab?'شيل من الكفّة':'شيل من البردية';
    var del=h('button.iconbtn.sm',{type:'button','aria-label':lbl,title:lbl,onclick:function(e){ e.stopPropagation(); if(wrongTab){ delete IM.st.wrong[Q.id]; IM.save('wrong'); IM.emit('answer'); } else IM.papySet(cur,Q.id,false); }},icon('cross',16));
    var hd=h('div.pp-h',{role:'button',tabindex:0,'aria-expanded':'false',onclick:toggle,onkeydown:function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); toggle(); } }},
      h('span.dot'),
      h('span.pp-q',{dir:'ltr',lang:'en',text:Q.stem}),
      h('span.pp-m.muted',{text:(sec?sec.en:'')+(ts?' · '+ago(ts):'')}),
      (wrongTab&&an&&an.lo)?h('span.pp-fx',{title:'جاوبتها صح بعد كده'},icon('check',14),h('span',{text:'اتحلّت'})):null,
      del);
    function toggle(){
      open=!open; el.classList.toggle('open',open); hd.setAttribute('aria-expanded',String(open));
      if(open&&!body){ body=h('div.pp-b'); var a=IM.st.ans[Q.id];
        var qb=IM.questionBlock(Q,{item:{r:0},res:function(){ return {pick:a?a.l:'',ok:!!(a&&a.lo)}; },cut:function(){return null},spectate:true,tools:false,onMark:function(done){ IM.toggleMark(Q.id,done); },onReport:function(){ IM.reportDialog(Q,a&&a.l); }});
        body.appendChild(qb.el); el.appendChild(body); } else if(body) body.hidden=!open;
    }
    el.appendChild(hd); return el;
  }
  paintHead(); paintSrc(); paintBar(); paintList();
  return {destroy:function(){ offs.forEach(function(f){ if(typeof f==='function') f(); }); }};
};
})();
