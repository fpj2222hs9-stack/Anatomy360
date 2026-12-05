/* Imhotep · إمحتب — تصحيح ورقة الإجابات بالتصوير (#/grade)
   الطالب بيطبع ملزمة بورقة دواير (js/sheet.js)، يحل ويظلل، ويصوّر الورقة. القراءة نفسها في js/omr.js وبتحصل على الجهاز، الصور ما بتتخزنش ولا بتتبعت لأي حتة.
   كل سؤال بيظهر بنتيجته، واللي مش واضح بيتعلّم عشان الطالب يراجعه ويعدّله بإيده قبل ما يعتمد الدرجة. */
(function(){
'use strict';
var IM=window.IM, h=IM.h, icon=IM.icon;
var LET='ABCDEFGH';
var ERR={
  small:'الصورة صغيرة أو الورقة بعيدة. قرّب الكاميرا بحيث الورقة تملا معظم الصورة.',
  nofid:'مش لاقي المربعات السودا الأربعة في أركان الورقة. لازم الأركان الأربعة تبان كاملة في الصورة، من غير صوابع أو ضل عليها.',
  noring:'مش لاقي المربع المفتوح من جوّه (اللي في الركن اللي تحت على اليمين). الأركان الأربعة لازم تبان.',
  align:'لقيت الأركان بس مقدرتش أطابق الدواير. اتأكد إن دي الصفحة المطلوبة، وإن الورقة متصورة مفرودة من فوق وبإضاءة متساوية، وجرّب تاني.',
  geom:'مقدرتش أحلل الصورة دي. صوّر الورقة تاني من فوق وبإضاءة كويسة.'
};
var WARN={
  lowres:'دقة الصورة واطية، فراجع الإجابات.',
  blur:'الصورة مهزوزة شوية، فراجع الإجابات.',
  unsure:'مقدرتش أتأكد من مطابقة الدواير في الورقة كلها، فراجع كل إجابة.',
  wavy:'الورقة شكلها متموّجة. لو تقدر صوّرها مفرودة أحسن.'
};
var STAT={blank:'من غير تظليل',multi:'أكتر من دايرة مظللة',faint:'تظليل خفيف',ambig:'علامتين متقاربتين',check:'راجعه',unseen:'مش باين في الصورة'};
var REVIEW={multi:1,faint:1,ambig:1,check:1,unseen:1};

/* ---------- photo → pixels (shrunk to ~2000 px on the long side; nothing is stored) ---------- */
function loadPhoto(file,cb){
  function fin(src,w,h,url){
    var k=Math.min(1,2000/Math.max(w,h)), cw=Math.max(1,Math.round(w*k)), ch=Math.max(1,Math.round(h*k));
    var cv=document.createElement('canvas'); cv.width=cw; cv.height=ch;
    var cx=cv.getContext('2d',{willReadFrequently:true}); cx.imageSmoothingEnabled=true; cx.imageSmoothingQuality='high'; cx.drawImage(src,0,0,cw,ch);
    if(url) URL.revokeObjectURL(url); if(src.close) try{ src.close(); }catch(e){}
    var data; try{ data=cx.getImageData(0,0,cw,ch); }catch(e){ cb(null); return; }
    cb({canvas:cv,img:data});
  }
  function viaImg(){
    var url=URL.createObjectURL(file), im=new Image();
    im.onload=function(){ fin(im,im.naturalWidth,im.naturalHeight,url); };
    im.onerror=function(){ URL.revokeObjectURL(url); cb(null); };
    im.src=url;
  }
  if(window.createImageBitmap){ createImageBitmap(file).then(function(bm){ fin(bm,bm.width,bm.height,null); },viaImg); } else viaImg();
}

IM.screens.grade=function(view,params){
  var wrap=h('div.gr'); view.appendChild(wrap);
  var S=null;                       /* the open sheet: {rec,qs,L,pages:[{state,res,cv,msg}],picks,edited,filter} */
  var alive=true;

  function head(sub){
    return h('div.pg-h',{},h('div',{},IM.eyebrow('ورقة الإجابات'),h('h1.display',{text:'تصحيح بالتصوير'})),h('p.muted',{text:sub}));
  }

  /* ---------- 1) choose the printed sheet ---------- */
  function renderPick(){
    IM.clear(wrap); S=null;
    wrap.appendChild(head('صوّر ورقة الدواير بعد ما تحلها وإمحتب يصحّحها لك على جهازك. الصور مش بتتبعت لأي حتة.'));
    var list=IM.sheetList();
    if(!list.length){
      wrap.appendChild(IM.empty('مفيش ورقة إجابات مطبوعة','اطبع ملزمة من ورشة الألواح واختار «بعد الأسئلة» أو «الورقة بس» في خانة ورقة الإجابات، وبعد ما تحل ارجع هنا وصوّرها.',h('a.btn.primary',{href:'#/train'},'ورشة الألواح')));
      return;
    }
    wrap.appendChild(h('h2.gr-h2',{text:'اختار الورقة'}));
    var box=h('div.gr-list');
    list.forEach(function(r){
      var n=(r.ids||[]).length, pages=Math.max(1,Math.ceil(n/Math.max(1,perPageOf(r))));
      box.appendChild(h('button.gr-sh',{type:'button',onclick:function(){ openSheet(r); }},
        h('span.gr-code.latin',{dir:'ltr',text:r.c}),
        h('span.gr-sht',{},h('b',{text:r.t||'ورقة إجابات'}),h('small.muted',{text:n+' سؤال · '+(pages===1?'صفحة واحدة':pages+' صفحات')+' · '+IM.fmtDate(IM.dayKey(new Date(r.d||Date.now())))}))));
    });
    wrap.appendChild(box);
    wrap.appendChild(h('div.gr-find',{},h('label',{for:'grCode',text:'أو اكتب الكود المطبوع على الورقة'}),
      h('div.gr-fr',{},h('input#grCode.inp',{dir:'ltr',maxlength:6,autocomplete:'off',autocapitalize:'characters',placeholder:'ABC123'}),
        h('button.btn',{type:'button',onclick:function(){ var r=IM.sheetFind(IM.$('#grCode').value); if(r) openSheet(r); else IM.toast('الكود ده مش متسجّل على الجهاز ده. الورقة لازم تكون اتطبعت من نفس الجهاز.',{kind:'warn',icon:'warn'}); }},'افتح'))));
  }
  function specOf(r){ return r.m?IM.sheetFromMasks(r.m):(r.ids||[]).map(function(id){ var Q=IM.bank.q[id]; return Q?Q.opts.map(function(o,j){ var k='abcdefgh'.indexOf(o.o); return k<0?j:k; }):[0,1,2,3]; }); }
  function perPageOf(r){ try{ return IM.sheetLayout(specOf(r)).perPage; }catch(e){ return 100; } }

  /* ---------- 2) the sheet: upload a photo per page, then review ---------- */
  function openSheet(rec){
    var spec=specOf(rec), L=IM.sheetLayout(spec), ids=rec.ids||[];
    if(spec.length!==ids.length){ IM.toast('بيانات الورقة دي مش مظبوطة. اطبع ورقة جديدة.',{kind:'warn',icon:'warn'}); return; }
    S={rec:rec,L:L,qs:ids.map(function(id){ return IM.bank.q[id]||null; }),pages:[],picks:[],edited:[],filter:'all'};
    for(var p=0;p<L.pages;p++) S.pages.push({state:'idle',res:null,cv:null,msg:'',warn:[],open:false});
    for(var i=0;i<L.n;i++){ S.picks.push(-1); S.edited.push(false); }
    renderSheet();
  }
  function range(p){ var a=p*S.L.perPage+1, b=Math.min(S.L.n,(p+1)*S.L.perPage); return [a,b]; }

  function renderSheet(){
    IM.clear(wrap);
    var r=S.rec;
    wrap.appendChild(h('div.pg-h',{},h('div',{},IM.eyebrow('ورقة '+r.c),h('h1.display',{text:'تصحيح بالتصوير'})),
      h('button.btn.ghost.sm',{type:'button',onclick:renderPick},'غيّر الورقة')));
    wrap.appendChild(h('div.card.pad.gr-tips',{},h('h2.gr-h2',{text:'قبل ما تصوّر'}),
      h('ul',{},
        h('li',{text:'الورقة مفرودة على سطح مستوي، والكاميرا من فوقها مباشرة.'}),
        h('li',{text:'الأركان الأربعة (المربعات السودا) تبان كاملة، من غير صوابع أو ضل عليها.'}),
        h('li',{text:'إضاءة متساوية من غير فلاش قوي. وصوّر كل صفحة لوحدها.'}))));
    var pages=h('div.gr-pages'); S.pages.forEach(function(pg,p){ pages.appendChild(pageCard(pg,p)); }); wrap.appendChild(pages);
    var res=h('div.gr-res'); res.id='grRes'; wrap.appendChild(res);
    renderResults();
  }

  function pageCard(pg,p){
    var rg=range(p), el=h('div.card.pad.gr-pg'+(pg.state==='ok'?'.ok':pg.state==='err'?'.err':''),{'data-p':p});
    var cam=h('input',{type:'file',accept:'image/*',capture:'environment',hidden:true,onchange:function(){ take(p,cam); }});
    var gal=h('input',{type:'file',accept:'image/*',hidden:true,onchange:function(){ take(p,gal); }});
    el.appendChild(h('div.gr-pgh',{},h('b',{text:S.L.pages>1?'الصفحة '+(p+1)+' من '+S.L.pages:'الورقة'}),h('span.muted',{text:'الأسئلة '+rg[0]+'–'+rg[1]})));
    if(pg.state==='busy') el.appendChild(h('p.gr-st',{},icon('clock',16),h('span',{text:'بحلّل الصورة…'})));
    else if(pg.state==='err') el.appendChild(h('p.gr-st.bad',{},icon('warn',16),h('span',{text:pg.msg})));
    else if(pg.state==='ok'){
      el.appendChild(h('p.gr-st.good',{},icon('check',16),h('span',{text:'اتقرت الصفحة دي.'})));
      pg.warn.forEach(function(w){ el.appendChild(h('p.gr-st.warnp',{},icon('warn',16),h('span',{text:WARN[w]}))); });
    }
    var acts=h('div.gr-act',{},
      h('button.btn'+(pg.state==='ok'?'':'.primary'),{type:'button',disabled:pg.state==='busy',onclick:function(){ cam.click(); }},icon('camera',18),pg.state==='ok'?'صوّر تاني':'صوّر الورقة'),
      h('button.btn.ghost',{type:'button',disabled:pg.state==='busy',onclick:function(){ gal.click(); }},icon('upload',18),'اختار صورة'));
    if(pg.state==='ok') acts.appendChild(h('button.btn.ghost',{type:'button',onclick:function(){ pg.open=!pg.open; refreshPage(p); }},icon('eye',18),pg.open?'اخفي التحليل':'شوف التحليل على الصورة'));
    el.appendChild(acts); el.appendChild(cam); el.appendChild(gal);
    if(pg.state==='ok'&&pg.open){ var cvw=h('div.gr-cv'); pg.wrapEl=cvw; el.appendChild(cvw); cvw.appendChild(overlay(pg,p)); }
    return el;
  }
  function refreshPage(p){
    var old=IM.$('.gr-pg[data-p="'+p+'"]',wrap); if(!old) return;
    var nu=pageCard(S.pages[p],p); old.parentNode.replaceChild(nu,old);
  }

  function take(p,inp){
    var f=inp.files&&inp.files[0]; inp.value=''; if(!f) return;
    var pg=S.pages[p]; pg.state='busy'; pg.msg=''; pg.warn=[]; pg.open=false; refreshPage(p);
    loadPhoto(f,function(ph){
      if(!alive||!S) return;
      if(!ph){ pg.state='err'; pg.msg='مقدرتش أفتح الصورة دي. جرّب صورة تانية (JPG أو PNG).'; refreshPage(p); return; }
      setTimeout(function(){
        if(!alive||!S) return;
        var res; try{ res=IM.omr.read(ph.img,S.L,p); }catch(e){ res={ok:false,err:'geom'}; try{ console.error(e); }catch(_){} }
        if(!res.ok){ pg.state='err'; pg.msg=ERR[res.err]||ERR.geom; pg.res=null; pg.cv=null; refreshPage(p); renderResults(); return; }
        pg.state='ok'; pg.res=res; pg.cv=ph.canvas; pg.warn=(res.warn||[]).filter(function(w){ return WARN[w]; });
        res.rows.forEach(function(row){ S.picks[row.i]=row.pick; S.edited[row.i]=false; });
        refreshPage(p); renderResults();
        var el=IM.$('#grRes'); if(el&&el.scrollIntoView) try{ el.scrollIntoView({behavior:'smooth',block:'start'}); }catch(_){}
      },30);
    });
  }

  /* the photo with every circle drawn where the grader looked for it */
  function overlay(pg,p){
    var res=pg.res, cv=document.createElement('canvas'); cv.width=pg.cv.width; cv.height=pg.cv.height; cv.className='gr-canvas';
    var cx=cv.getContext('2d'); cx.drawImage(pg.cv,0,0);
    var R=Math.max(3,2.4*res.pxmm);
    res.rows.forEach(function(row){
      var q=S.picks[row.i];
      row.opts.forEach(function(o){
        if(!o.ok) return;
        var on=o.j===q, strong=o.f>=.16;
        cx.beginPath(); cx.arc(o.cx,o.cy,R,0,Math.PI*2);
        cx.lineWidth=Math.max(1.5,R*.22);
        if(on){ cx.strokeStyle='#1c9a5b'; cx.fillStyle='rgba(28,154,91,.28)'; cx.fill(); }
        else if(strong){ cx.strokeStyle='#d9a000'; }
        else { cx.strokeStyle='rgba(120,120,120,.55)'; cx.lineWidth=Math.max(1,R*.12); }
        cx.stroke();
      });
      /* question number beside flagged rows */
      if(REVIEW[row.status]&&!S.edited[row.i]&&row.opts.length){ cx.fillStyle='#d9a000'; cx.font='bold '+Math.round(R*1.5)+'px sans-serif'; cx.textBaseline='middle'; cx.fillText(String(row.i+1),row.opts[0].cx-R*4.2,row.opts[0].cy); }
    });
    return cv;
  }
  function redrawOverlays(){
    S.pages.forEach(function(pg,p){ if(pg.state==='ok'&&pg.open&&pg.wrapEl){ IM.clear(pg.wrapEl); pg.wrapEl.appendChild(overlay(pg,p)); } });
  }

  /* ---------- 3) results ---------- */
  function readPages(){ return S.pages.map(function(pg){ return pg.state==='ok'; }); }
  function stateOf(i){
    var p=Math.floor(i/S.L.perPage), pg=S.pages[p]; if(pg.state!=='ok') return null;
    var row=null; for(var k=0;k<pg.res.rows.length;k++) if(pg.res.rows[k].i===i){ row=pg.res.rows[k]; break; }
    return row;
  }
  function renderResults(){
    var box=IM.$('#grRes'); if(!box) return; IM.clear(box);
    var rp=readPages(); if(!rp.some(Boolean)) return;
    var idx=[]; for(var i=0;i<S.L.n;i++) if(rp[Math.floor(i/S.L.perPage)]) idx.push(i);
    var sc=IM.omr.score(idx.map(function(i){ return S.picks[i]; }),idx.map(function(i){ return S.qs[i]; }));
    var rows=idx.map(function(i,k){ var row=stateOf(i), st=row?row.status:'ok', s=sc.rows[k]; return {i:i,row:row,st:st,sc:s,rev:!S.edited[i]&&!!REVIEW[st]}; });
    var nrev=rows.filter(function(r){ return r.rev; }).length, nblank=rows.filter(function(r){ return r.sc.st==='blank'; }).length;
    var pct=sc.scored?Math.round(100*sc.right/sc.scored):0;
    var done=S.pages.every(function(pg){ return pg.state==='ok'; });
    var sum=h('div.card.pad.gr-sum',{},
      h('div.gr-score',{},h('div.gr-big.latin',{dir:'ltr',text:sc.right+' / '+sc.scored}),h('div.muted',{text:pct+'٪'+(done?'':' · من الصفحات اللي اتصوّرت لحد دلوقتي')})),
      h('div.gr-chips',{},
        h('span.chip.ok',{},icon('check',14),'صح '+sc.right),
        h('span.chip.fix',{},'غلط '+sc.wrong),
        h('span.chip.src',{},'فاضي '+sc.blank),
        sc.void?h('span.chip.off',{},'ملغي '+sc.void):null));
    box.appendChild(sum);
    if(nrev) box.appendChild(h('p.gr-note',{},icon('warn',16),h('span',{text:nrev+' سؤال محتاج مراجعة قبل ما تعتمد الدرجة. اضغط على الحرف الصح لأي سؤال عشان تعدّله.'})));
    else box.appendChild(h('p.gr-note.good',{},icon('check',16),h('span',{text:'القراءة واضحة. راجع الأسئلة الفاضية لو عايز تتأكد.'})));
    var chips=h('div.chips.gr-fl');
    [['all','الكل',rows.length],['rev','محتاج مراجعة',nrev],['wrong','غلط',sc.wrong],['blank','فاضي',nblank]].forEach(function(x){
      chips.appendChild(h('button.tog'+(S.filter===x[0]?'.on':''),{type:'button','aria-pressed':String(S.filter===x[0]),onclick:function(){ S.filter=x[0]; renderResults(); }},x[1]+' ('+x[2]+')')); });
    box.appendChild(chips);
    var list=h('div.gr-ql');
    rows.filter(function(r){ return S.filter==='all'||(S.filter==='rev'&&r.rev)||(S.filter==='wrong'&&r.sc.st==='wrong')||(S.filter==='blank'&&r.sc.st==='blank'); }).forEach(function(r){ list.appendChild(qRow(r)); });
    if(!list.firstChild) list.appendChild(h('p.muted',{text:'مفيش أسئلة في الفلتر ده.'}));
    box.appendChild(list);
  }
  function qRow(r){
    var i=r.i, Q=S.qs[i], q=S.L.q[i], pick=S.picks[i], cls=r.sc.st;
    var el=h('div.gr-q.'+cls+(r.rev?'.rev':''),{'data-i':i});
    el.appendChild(h('span.gr-n.latin',{dir:'ltr',text:String(i+1)}));
    var opts=h('div.gr-os',{dir:'ltr',role:'group','aria-label':'اختيارات السؤال '+(i+1)});
    q.opts.forEach(function(o){
      var on=pick===o.j, keyed=Q&&Q.keys&&Q.keys.indexOf(LET.charAt(o.j).toLowerCase())>-1;
      opts.appendChild(h('button.gr-o'+(on?'.on':'')+(keyed&&cls==='wrong'?'.key':''),{type:'button','aria-pressed':String(on),'aria-label':'الاختيار '+LET.charAt(o.j),
        onclick:function(){ S.picks[i]=on?-1:o.j; S.edited[i]=true; renderResults(); redrawOverlays(); }},LET.charAt(o.j)));
    });
    el.appendChild(opts);
    var info=h('span.gr-i');
    if(cls==='void') info.appendChild(h('span.muted',{text:'سؤال ملغي أو من غير مفتاح، مش داخل في الدرجة'}));
    else if(cls==='right') info.appendChild(h('span.good',{},icon('check',15),'صح'));
    else if(cls==='wrong') info.appendChild(h('span.bad',{},'غلط · المفتاح '+(Q.keys||[]).map(function(k){ return k.toUpperCase(); }).join(' + ')));
    else info.appendChild(h('span.muted',{text:'من غير إجابة'}));
    if(S.edited[i]) info.appendChild(h('small.gr-ed',{text:'اتعدّل بإيدك'}));
    else if(STAT[r.st]&&r.st!=='ok') info.appendChild(h('small.gr-fl1',{text:STAT[r.st]}));
    el.appendChild(info);
    return el;
  }

  if(params&&params[0]){ var r0=IM.sheetFind(params[0]); if(r0){ openSheet(r0); return {destroy:function(){ alive=false; S=null; }}; } }
  renderPick();
  return {destroy:function(){ alive=false; S=null; }};
};
})();
