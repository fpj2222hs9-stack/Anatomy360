/* Imhotep · إمحتب — الظرف المختوم: رسالة ختام بتظهر لكل طالب مرة واحدة (بعد الامتحان والجولة، مش وسط الامتحان)،
   والظرف عليه ختم الموقع ولازم يتفتح، ومينفعش تتقفل غير لما الطالب يكتب رأيه. الرسالة بتوصل لمسؤول الموقع على نفس
   قناة البلاغات (Apps Script ← الشيت ← الإيميل) ومعاها اسم الطالب المسجّل. لو النت واقع بتتحفظ وتتبعت بعدين،
   فالطالب عمره ما يتعلّق. */
(function(){
'use strict';
var IM=window.IM, h=IM.h;
var KEY='env-1201', QKEY='im_env_q', MIN=2, MAX=1000, QUEUE_MAX=10;
var LETTER=[
  'السلام عليكم و رحمة الله و بركاته',
  'بفكرك ان احنا دلوقت في وقت اجابة عايزك تقوم/ي تصلي قيام ليل و تدعي بقلب خاشع و بكل يقين و ثقة و تستعين بالله و ان شاء الله مش هيحصل غير كل خير و نفرح كلنا',
  'و يا ريت ما تنسونيش من دعاءكم و اتمنى اكون افدتكو بشيء و لو حتى بسيط و تعذروني على اي تقصير و ما كان من توفيق فهو من الله عز و جل و ما كان من تقصير فهو مني و يا رب كلنا نطلع مبسوطين ان شاء الله',
  'و دايما افتكرو كلام ربنا',
  '﴿وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ﴾',
  'توكلو على الله و استعينو بيه و ثقو فيه و تفاءلو بالخير تجدوه.'
];
var open=false;

function raw(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function jget(k,d){ try{ var v=JSON.parse(raw(k)); return Array.isArray(v)?v:d; }catch(e){ return d; } }
function clip(s,n){ s=String(s==null?'':s).replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim(); return s.length>n?s.slice(0,n):s; }
function safe(s){ s=String(s==null?'':s); return /^[=+\-@]/.test(s)?'· '+s:s; }      /* no formulas in the sheet */
function seen(){ return !!(IM.st&&IM.st.seen&&IM.st.seen[KEY]); }
function mark(){ if(!IM.st||!IM.st.seen) return; IM.st.seen[KEY]=Date.now(); try{ IM.save('seen'); }catch(e){} }

/* ---------- delivery: same form contract as report.js, queued when offline ---------- */
function post(p){
  var b=new URLSearchParams(), k; for(k in p) if(Object.prototype.hasOwnProperty.call(p,k)) b.append(k,p[k]);
  return fetch(IM.REPORT_URL,{method:'POST',mode:'no-cors',body:b,keepalive:true});
}
function queue(p){ var q=jget(QKEY,[]); q.push(p); if(q.length>QUEUE_MAX) q=q.slice(q.length-QUEUE_MAX); put(QKEY,JSON.stringify(q)); }
var flushing=false;
function flush(){
  if(flushing||!IM.REPORT_URL) return; var q=jget(QKEY,[]); if(!q.length||navigator.onLine===false) return; flushing=true;
  (function next(){
    var q2=jget(QKEY,[]); if(!q2.length){ flushing=false; return; }
    post(q2[0]).then(function(){ q2.shift(); put(QKEY,JSON.stringify(q2)); setTimeout(next,400); },function(){ flushing=false; });
  })();
}
window.addEventListener('online',flush);
setTimeout(flush,5000);
function payload(text){
  var u=IM.st&&IM.st.user, nm=clip(u&&u.name,40)||'-', wa=clip(raw('mg_rep_w'),20)||'-';
  return {subject:'feedback',chapter:'Envelope',qid:'ENVELOPE-1201',type:'feedback',stem:'Student message (sealed envelope)',picked:'-',key:'-',note:safe(clip(text,MAX)),name:safe(nm),whatsapp:wa};
}

/* ---------- when to show: everyone, once, never in the middle of an exam or while another window is open ---------- */
function clear(){
  var top=String(location.hash||'').replace(/^#\/?/,'').split('/')[0];
  if(top==='run'||top==='result') return false;
  if(!IM.st||!IM.st.seen||!IM.st.seen['tour-v1']) return false;
  if(document.querySelector('.ov,.tour-root,.env-ov')) return false;
  var g=document.getElementById('gate'); if(g&&!g.hidden) return false;
  return document.visibilityState!=='hidden';
}
var iv=null;
function start(){
  if(iv) return;
  iv=setInterval(function(){ if(seen()){ clearInterval(iv); iv=null; return; } if(open||!clear()) return; show(); },1500);
}

/* ---------- look ---------- */
function css(){
  if(document.getElementById('env-css')) return;
  var s=document.createElement('style'); s.id='env-css';
  s.textContent=
'.env-ov{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));background:rgba(16,24,48,.9);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);overflow:auto;animation:envIn .35s ease}'+
'@keyframes envIn{from{opacity:0}to{opacity:1}}'+
'.env-stage{display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}'+
'.env-wrap{position:relative;display:block;width:min(86vw,360px);height:min(55vw,232px);padding:0;border:0;background:none;cursor:pointer;perspective:900px;-webkit-tap-highlight-color:transparent;font:inherit}'+
'.env-wrap:focus-visible{outline:3px solid #E3A93A;outline-offset:6px;border-radius:12px}'+
'.env-back,.env-front,.env-flap{position:absolute;left:0;right:0;pointer-events:none}'+
'.env-back{top:0;bottom:0;background:#E5D3A0;border-radius:10px;border:2px solid #C9A24A;box-shadow:0 18px 40px rgba(0,0,0,.45)}'+
'.env-front{top:0;bottom:0;border-radius:10px;background:linear-gradient(180deg,#F7EBCB,#EBDDB0);clip-path:polygon(0 0,50% 58%,100% 0,100% 100%,0 100%);z-index:1}'+
'.env-flap{top:0;height:58%;background:linear-gradient(180deg,#EFDFAE,#E2CD94);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top center;transition:transform .7s ease,opacity .5s ease .2s;z-index:2}'+
'.env-seal{position:absolute;left:50%;top:58%;width:78px;height:78px;margin:-39px 0 0 -39px;border-radius:50%;z-index:3;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#F3D983,#C9A24A 56%,#8F6618);box-shadow:0 5px 12px rgba(0,0,0,.45),inset 0 0 0 3px rgba(255,255,255,.2),inset 0 0 0 8px rgba(143,102,24,.35);animation:envPulse 2.2s ease-in-out infinite;transition:transform .45s ease,opacity .45s ease}'+
'.env-seal svg{width:46px;height:46px;display:block}'+
'@keyframes envPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}'+
'.env-opening .env-flap{transform:rotateX(180deg);opacity:.25;z-index:0}'+
'.env-opening .env-seal{animation:none;transform:scale(1.5);opacity:0}'+
'.env-hint{margin:0;color:#F6EEDA;font-size:17px;line-height:1.8;max-width:320px}'+
'.env-card{box-sizing:border-box;width:min(94vw,540px);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;background:#FBF4DF;color:#1E3F8F;border:2px solid #C9A24A;border-radius:18px;padding:20px 20px 22px;box-shadow:0 22px 56px rgba(0,0,0,.55);animation:envCard .55s ease}'+
'@keyframes envCard{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}'+
'.env-mini{width:44px;height:44px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#F3D983,#C9A24A 56%,#8F6618);box-shadow:0 3px 8px rgba(0,0,0,.3)}'+
'.env-mini svg{width:26px;height:26px;display:block}'+
'.env-card p{margin:0 0 12px;font-size:17px;line-height:2}'+
'.env-card p.env-v{font-size:20px;text-align:center;color:#8F6618;font-weight:600}'+
'.env-card hr{border:0;border-top:1px dashed #C9A24A;margin:16px 0}'+
'.env-card label{display:block;font-weight:700;margin:0 0 8px;font-size:16px}'+
'.env-card textarea{box-sizing:border-box;width:100%;min-height:112px;resize:vertical;padding:10px 12px;border:1.5px solid #C9A24A;border-radius:12px;background:#fff;color:#1E3F8F;font:inherit;font-size:16px;line-height:1.7}'+
'.env-card textarea:focus{outline:3px solid rgba(227,169,58,.55);outline-offset:1px}'+
'.env-card .env-sub{margin:8px 0 12px;font-size:14px;line-height:1.7;color:#5b6b9a}'+
'.env-card .env-send{display:block;width:100%;padding:12px;border:0;border-radius:12px;background:#1E3F8F;color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer}'+
'.env-card .env-send:disabled{opacity:.4;cursor:not-allowed}'+
'.env-card .env-msg{margin:10px 0 0;font-size:15px;line-height:1.7;text-align:center;color:#1E3F8F;min-height:1.2em}'+
'@media (prefers-reduced-motion:reduce){.env-seal{animation:none}.env-ov,.env-card{animation:none}.env-flap{transition:none}}';
  document.head.appendChild(s);
}
var PYR='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="#1E3F8F"><rect x="2" y="55" width="60" height="7"/><rect x="6" y="47" width="52" height="7"/><rect x="11" y="39" width="42" height="7"/><rect x="16" y="31" width="32" height="7"/><rect x="21" y="23" width="22" height="7"/><rect x="26" y="15" width="12" height="7"/></g><circle cx="32" cy="6" r="4.6" fill="#F6EEDA"/></svg>';

function show(){
  if(open) return; open=true; css();
  var prevFocus=document.activeElement, prevOv=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  var ov=h('div.env-ov',{role:'dialog','aria-modal':'true'});
  var seal=h('span.env-seal'); seal.innerHTML=PYR;
  var wrap=h('button.env-wrap',{type:'button','aria-label':'افتح الظرف'},h('span.env-back'),h('span.env-flap'),h('span.env-front'),seal);
  var stage=h('div.env-stage',{},wrap,h('p.env-hint',{text:'وصلتك رسالة مختومة بختم إمحتب. اضغط على الظرف لفتحه.'}));
  ov.appendChild(stage); document.body.appendChild(ov);
  try{ wrap.focus(); }catch(e){}

  function block(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); } }
  function trap(e){ if(ov.contains(e.target)) return; var t=ov.querySelector('textarea')||ov.querySelector('button'); if(t){ try{ t.focus(); }catch(x){} } }
  document.addEventListener('keydown',block,true); document.addEventListener('focusin',trap,true);
  function teardown(){
    document.removeEventListener('keydown',block,true); document.removeEventListener('focusin',trap,true);
    if(ov.parentNode) ov.parentNode.removeChild(ov);
    document.documentElement.style.overflow=prevOv; open=false;
    try{ if(prevFocus&&prevFocus.focus) prevFocus.focus(); }catch(e){}
  }

  var opened=false;
  wrap.addEventListener('click',function(){
    if(opened) return; opened=true; wrap.classList.add('env-opening');
    setTimeout(function(){ letter(); },750);
  });

  function letter(){
    var name=(IM.st&&IM.st.user&&IM.st.user.name)||'-';
    var mini=h('div.env-mini'); mini.innerHTML=PYR;
    var paras=LETTER.map(function(t,i){ return h('p'+(i===4?'.env-v':''),{text:t}); });
    var ta=h('textarea',{rows:4,maxlength:MAX,dir:'auto',placeholder:'اكتب رأيك أو ملاحظتك هنا…','aria-label':'شاركنا رايك عشان نحسن تجربتك معانا',id:'env-ta'});
    var send=h('button.env-send',{type:'button',disabled:true,text:'إرسال الرسالة'});
    var msg=h('p.env-msg',{role:'status'});
    var card=h('div.env-card',{},mini,h('div.env-body',{},paras),h('hr'),
      h('label',{for:'env-ta',text:'شاركنا رايك عشان نحسن تجربتك معانا'}),ta,
      h('p.env-sub',{},h('span',{text:'لازم تكتب رسالتك الأول عشان تقدر تكمّل.'}),' ',h('span',{text:'هتتبعت باسم:'}),' ',h('b',{text:name})),
      send,msg);
    function ok(){ return clip(ta.value,MAX).replace(/\s/g,'').length>=MIN; }
    ta.addEventListener('input',function(){ send.disabled=!ok(); });
    var sending=false;
    send.addEventListener('click',function(){
      if(sending||!ok()) return; sending=true; send.disabled=true; ta.disabled=true;
      var p=payload(ta.value); mark();
      function fin(queued){
        msg.textContent=queued?'اتحفظت رسالتك وهتتبعت أول ما النت يرجع. بالتوفيق!':'وصلتنا رسالتك. جزاك الله خيرًا، وبالتوفيق في الامتحان.';
        setTimeout(teardown,1800);
      }
      if(navigator.onLine===false||!IM.REPORT_URL){ queue(p); fin(true); return; }
      post(p).then(function(){ fin(false); },function(){ queue(p); fin(true); });
    });
    stage.replaceWith(card);
    try{ ta.focus({preventScroll:true}); }catch(e){}
  }
}

IM.envelope={show:show,_clear:clear,_start:start};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
