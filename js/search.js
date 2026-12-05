/* Imhotep · إمحتب — البحث عن أي سؤال (#/search)
   بيدوّر في نص السؤال واختياراته وكوده واسم قسمه وتاجاته وشرح التصحيح، من غير سيرفر. الأسئلة اللي اتشالت من الموقع بتظهر كمان (معلّمة).
   الكلمات بتتطبّع قبل المقارنة (حروف كبيرة/صغيرة، تشكيل، أ/ا، ى/ي، ة/ه، أرقام هندية)، وكل كلمة لازم تلاقيها في السؤال (AND).
   النتيجة بتتفتح في مكانها بنفس بلوك السؤال اللي في صفحة التصحيحات (الإجابة الصحيحة ظاهرة)، ومعاه زرار «جاوب السؤال ده». */
(function(){
'use strict';
var IM=window.IM, h=IM.h, icon=IM.icon;
var PAGE=30, MAXQ=120, EXAMPLES=['carpal tunnel','glycolysis','g2_hand-13'];

/* ---------- normalising ---------- */
function fold(s){
  s=String(s==null?'':s).toLowerCase();
  s=s.replace(/[\u2010-\u2015\u2212]/g,'-');                   /* شرطات مختلفة (حتى الـnon-breaking) ← - */
  s=s.replace(/[ً-ٰٟـ]/g,'')                 /* تشكيل وتطويل */
     .replace(/[آأإٱ]/g,'ا')             /* أ إ آ ← ا */
     .replace(/ى/g,'ي').replace(/ة/g,'ه')     /* ى ← ي · ة ← ه */
     .replace(/ؤ/g,'و').replace(/ئ/g,'ي')
     .replace(/[٠-٩]/g,function(d){ return String(d.charCodeAt(0)-0x660); })
     .replace(/[۰-۹]/g,function(d){ return String(d.charCodeAt(0)-0x6F0); });
  return s.replace(/[^a-z0-9ء-ي٠-ۿ%+]+/g,' ').replace(/\s+/g,' ').trim();
}
function esc(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }

/* ---------- the index: built once, on first use (and again if the bank changes) ---------- */
var IDX=null, IDXN=0;
function buildIndex(){
  var seen={}, list=[];
  function add(Q,gone){
    if(!Q||seen[Q.id]) return; seen[Q.id]=1;
    var sec=IM.bank.subs[Q.sid]&&IM.bank.subs[Q.sid].secs[Q.sec];
    list.push({Q:Q,gone:!!gone,i:list.length,
      id:String(Q.id).toLowerCase(),
      stem:fold(Q.stem),
      opts:fold((Q.opts||[]).map(function(o){ return o.t; }).join(' | ')),
      meta:fold([Q.id,sec&&sec.en,sec&&sec.ar,IM.subName(Q.sid),(Q.tags||[]).join(' '),Q.n?'q '+Q.n+' س '+Q.n:''].join(' ')),
      note:fold([Q.fx,Q.rvwhy,Q.goneWhy,Q.stemx].join(' '))});
  }
  IM.bank.order.forEach(function(id){ add(IM.bank.q[id],false); });
  Object.keys(IM.GONE||{}).forEach(function(id){ add(IM.bank.q[id],true); });
  IDX=list; IDXN=IM.bank.order.length;
  return list;
}
function index(){ return (IDX&&IDXN===IM.bank.order.length)?IDX:buildIndex(); }

/* ---------- searching ---------- */
function search(raw){
  var q=fold(raw); if(!q) return [];
  var toks=q.split(' '), rawId=String(raw||'').trim().toLowerCase(), idLike=/^[a-z0-9]+[_-][a-z0-9_-]+$/.test(rawId);
  var out=[];
  index().forEach(function(e){
    var hay=e.stem+' | '+e.opts+' | '+e.meta+' | '+e.note, sc=0, i;
    if(idLike&&e.id.indexOf(rawId)>-1) sc+=(e.id===rawId?2000:900);
    for(i=0;i<toks.length;i++){
      var t=toks[i], inS=e.stem.indexOf(t)>-1, inO=e.opts.indexOf(t)>-1, inM=e.meta.indexOf(t)>-1, inN=e.note.indexOf(t)>-1;
      if(!(inS||inO||inM||inN)){ sc=-1; break; }
      if(inS){ sc+=5; if((' '+e.stem).indexOf(' '+t)>-1) sc+=3; }
      if(inO){ sc+=2; if((' '+e.opts).indexOf(' '+t)>-1) sc+=1; }
      if(inM) sc+=2;
      if(inN) sc+=1;
    }
    if(sc<0) return;
    if(toks.length>1){ if(e.stem.indexOf(q)>-1) sc+=25; else if(e.opts.indexOf(q)>-1) sc+=10; else if(hay.indexOf(q)>-1) sc+=4; }
    if(e.gone) sc-=3;                                  /* المتشال بعد المطابق لنفسه */
    out.push({e:e,s:sc});
  });
  out.sort(function(a,b){ return b.s-a.s||a.e.i-b.e.i; });
  return out.map(function(x){ return x.e; });
}

/* highlight the words the person typed inside the English stem */
function hl(text,raw){
  var ws=String(raw||'').trim().split(/\s+/).filter(function(w){ return /[A-Za-z0-9]/.test(w); }).map(function(w){ return esc(w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g,'')); }).filter(Boolean);
  if(!ws.length) return [document.createTextNode(text)];
  ws.sort(function(a,b){ return b.length-a.length; });
  var re=new RegExp('('+ws.join('|')+')','ig'), parts=String(text).split(re), nodes=[];
  parts.forEach(function(p,i){ if(!p) return; nodes.push(i%2?h('mark.sr-hl',{text:p}):document.createTextNode(p)); });
  return nodes;
}

/* ---------- the screen ---------- */
var mem={q:'',sid:'all'};     /* بتتفتكر لحد ما الصفحة تتقفل، فالرجوع من سؤال يرجّعك لنفس النتايج */

IM.screens.search=function(view,params){
  var wrap=h('div.sx.sr'), q=(params&&params[0])?String(params[0]).slice(0,120):mem.q, sid=mem.sid, shown=PAGE, hits=[], timer=null;
  view.appendChild(wrap);
  var total=index().length;
  wrap.appendChild(h('div.pg-h',{},h('div',{},IM.eyebrow('بحث'),h('h1.display',{text:'ابحث عن سؤال'})),
    h('p.muted',{text:'اكتب كلمة من السؤال أو من اختياراته، أو كود السؤال زي b05‑036. النتايج بتظهر وانت بتكتب.'})));
  var input=h('input.field-i.sr-in',{type:'search',placeholder:'ابحث في كل الأسئلة…',value:q,dir:'auto','aria-label':'بحث عن سؤال',autocomplete:'off',autocapitalize:'off',spellcheck:'false',enterkeyhint:'search',
    oninput:function(){ clearTimeout(timer); timer=setTimeout(function(){ q=input.value; shown=PAGE; run(); },110); },
    onkeydown:function(e){ if(e.key==='Escape'&&input.value){ e.preventDefault(); input.value=''; q=''; shown=PAGE; run(); } }});
  var clear=h('button.iconbtn.sm.sr-x',{type:'button','aria-label':'مسح البحث',title:'مسح البحث',onclick:function(){ input.value=''; q=''; shown=PAGE; run(); try{ input.focus(); }catch(e){} }},icon('cross',18));
  var box=h('div.sr-box',{role:'search'},h('span.sr-ic',{'aria-hidden':'true'},icon('search',20)),input,clear);
  var chips=h('div.chips.sr-chips',{role:'group','aria-label':'المادة'}), status=h('p.sr-n.muted',{'aria-live':'polite'}), list=h('div.pp-list.sr-list'), more=h('div.pp-more');
  wrap.appendChild(box); wrap.appendChild(chips); wrap.appendChild(status); wrap.appendChild(list); wrap.appendChild(more);

  function subs(){ return IM.subjects.filter(function(s){ return s.ready; }); }
  function paintChips(all){
    IM.clear(chips);
    var cnt={}; all.forEach(function(e){ cnt[e.Q.sid]=(cnt[e.Q.sid]||0)+1; });
    [['all','كل المواد',all.length]].concat(subs().map(function(s){ return [s.id,s.ar,cnt[s.id]||0]; })).forEach(function(s){
      chips.appendChild(h('button.tog'+(sid===s[0]?'.on':''),{type:'button','aria-pressed':String(sid===s[0]),onclick:function(){ sid=s[0]; shown=PAGE; run(true); }},s[1],h('span.mono.tog-n',{text:s[2]})));
    });
  }
  function run(keep){
    mem.q=q; mem.sid=sid;
    clear.hidden=!q;
    try{ history.replaceState(null,'','#/search'+(q.trim()?'/'+encodeURIComponent(q.trim()):'')); }catch(e){}
    IM.clear(list); IM.clear(more);
    if(!fold(q)){ chips.hidden=true; hits=[]; status.textContent=''; empty(); return; }
    var all=search(q); chips.hidden=false; paintChips(all);
    hits=sid==='all'?all:all.filter(function(e){ return e.Q.sid===sid; });
    if(!hits.length){ status.textContent=''; list.appendChild(IM.empty('مفيش نتايج',all.length?'مفيش نتايج في المادة دي، جرّب «كل المواد».':'جرّب كلمة تانية أو كلمة أقل، أو كود السؤال.')); return; }
    status.textContent=''; status.appendChild(document.createTextNode(IM.lang==='en'?hits.length+(hits.length===1?' result':' results'):hits.length+' نتيجة'));
    hits.slice(0,shown).forEach(function(e){ list.appendChild(row(e)); });
    if(hits.length>shown) more.appendChild(h('button.btn',{type:'button',onclick:function(){ shown+=PAGE; run(true); }},'اعرض أكتر ('+(hits.length-shown)+')'));
  }
  function empty(){
    var ex=h('div.chips.sr-ex',{},h('span.muted',{text:'جرّب:'}));
    EXAMPLES.forEach(function(t){ ex.appendChild(h('button.tog',{type:'button',dir:'ltr',lang:'en',onclick:function(){ input.value=t; q=t; shown=PAGE; run(); }},t)); });
    list.appendChild(h('div.card.pad.sr-hint',{},h('h2.display',{text:'ابدأ بكتابة أي حاجة'}),
      h('p.muted',{text:'بندوّر في '+total+' سؤال: نص السؤال واختياراته وكوده واسم القسم. الأسئلة اللي اتشالت من الموقع بتظهر كمان ومعلّمة.'}),ex));
  }

  function row(e){
    var Q=e.Q, open=false, body=null, sec=IM.bank.subs[Q.sid].secs[Q.sec], st=IM.statusOf(Q);
    var el=h('div.pp-i.'+IM.subClass(Q.sid)+(e.gone?'.sr-gone':''));
    var tags=h('span.sr-tags');
    if(e.gone) tags.appendChild(h('span.chip.off',{},icon('cross',14),'اتشال من الموقع'));
    else if(st!=='ok') tags.appendChild(IM.statusChip(st));
    var hd=h('div.pp-h',{role:'button',tabindex:0,'aria-expanded':'false',onclick:tg,onkeydown:function(ev){ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); tg(); } }},
      h('span.dot'),h.apply(null,['span.pp-q',{dir:'ltr',lang:'en'}].concat(hl(Q.stem,q))),
      h('span.pp-m.muted',{dir:'ltr',lang:'en',text:(sec?sec.en:'')+(Q.n?' · '+Q.n:'')}),tags);
    function tg(){
      open=!open; el.classList.toggle('open',open); hd.setAttribute('aria-expanded',String(open));
      if(open&&!body){ body=h('div.pp-b'); fill(body,Q,e.gone); el.appendChild(body); }
      else if(body) body.hidden=!open;
    }
    el.appendChild(hd);
    return el;
  }
  function fill(body,Q,gone){
    var a=IM.st.ans[Q.id];
    if(gone){
      var key=Q.goneKeys||[], ol=h('ol.pp-opts',{dir:'ltr',lang:'en'});
      (Q.opts||[]).forEach(function(o){ var k=key.indexOf(o.o)>-1; ol.appendChild(h('li'+(k?'.key':''),{},h('b',{text:String(o.o).toUpperCase()}),h('span',{text:o.t}),k?h('em',{text:'المفتاح المطبوع'}):null)); });
      body.appendChild(h('p.q-stem.sr-gs',{dir:'ltr',lang:'en',text:Q.stem})); body.appendChild(ol);
      body.appendChild(h('p.pp-key',{text:key.length?'المفتاح المطبوع في الملزمة: '+key.map(function(k){ return k.toUpperCase(); }).join(' + '):'السؤال ملغي في الملزمة وملوش مفتاح مطبوع.'}));
      body.appendChild(h('p.pp-why',{},h('b',{text:'سبب الإزالة: '}),Q.goneWhy||'اتشال بعد المراجعة.'));
    } else {
      body.appendChild(IM.questionBlock(Q,{item:{r:0},res:function(){ return a?{pick:a.l,ok:!!a.lo}:null; },cut:function(){ return null; },spectate:true,tools:false,
        onMark:function(done){ IM.toggleMark(Q.id,done); },onReport:function(){ IM.reportDialog(Q,a&&a.l); }}).el);
    }
    var acts=h('div.sr-acts'); body.appendChild(acts);
    if(!gone&&Q.elig) acts.appendChild(h('button.btn.primary.sm',{type:'button',onclick:function(){ practice(Q); }},icon('play',16),'جاوب السؤال ده'));
    acts.appendChild(h('button.btn.ghost.sm.sr-code',{type:'button',title:'انسخ كود السؤال',onclick:function(){ copy(Q.id); }},icon('link',16),h('span.mono',{dir:'ltr',text:Q.id})));
  }
  function practice(Q){
    var c={mode:'train',sid:Q.sid,secs:null,groups:null,dup:false,spectate:false,count:0,ids:[Q.id],minutes:0};
    var ns=IM.newSession(c); if(!ns.items.length){ IM.toast('السؤال ده مش بيدخل التدريب.'); return; }
    ns.tier0=IM.tiers(IM.statsFor(Q.sid)).on; IM.saveSession(ns); IM.go('#/run/'+ns.id);
  }
  function copy(t){
    function ok(){ IM.toast('اتنسخ كود السؤال: '+t); }
    try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(ok,function(){ IM.toast('كود السؤال: '+t); }); return; } }catch(e){}
    IM.toast('كود السؤال: '+t);
  }

  run();
  setTimeout(function(){ if(!q) try{ input.focus(); }catch(e){} },60);
  return {destroy:function(){ clearTimeout(timer); }};
};
})();
