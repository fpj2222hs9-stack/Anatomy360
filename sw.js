/* Imhotep · إمحتب — offline layer. Cache-first for the app and the question files, so the site works without internet after the first visit.
   Bump VERSION when you replace any file so devices fetch the new ones. */
var VERSION='imhotep-v45';
var CORE=['./','index.html','manifest.webmanifest',
  'css/design.css','css/app.css','css/screens.css','css/book.css','css/print.css','css/tour.css','css/pages.css','css/cartouche.css','css/horus-chat.css','css/grade.css',
  'js/i18n-en.js','js/i18n.js','js/core.js','js/fixes.js','js/bank.js','js/state.js','js/ui.js','js/home.js','js/workshop.js','js/session.js','js/result.js','js/report.js','js/papyrus.js','js/scales.js','js/library.js','js/search.js','js/sheet.js','js/omr.js','js/grade.js','js/printing.js','js/mixed.js','js/about.js','js/notify.js','js/level.js','js/weekly.js','js/cartouche.js','js/cartouche-page.js','js/board-config.js','js/board.js','js/cloud-config.js','js/cloud-sb.js','js/cloud-fb.js','js/cloud.js','js/ai-config.js','js/horus.js','js/ai.js','js/horus-chat.js','js/tour.js','js/envelope.js','js/papyri.js','js/app.js',
  'subjects/anatomy/anatomy.content.js','subjects/anatomy/data.js','subjects/histology/histology.content.js','subjects/biochemistry/biochemistry.content.js','subjects/biochemistry/data.js','subjects/physiology/physiology.content.js',
  'assets/fonts/33e8a56e54ce.woff','assets/fonts/b92ac6badd05.woff','assets/icons/icon.svg','assets/icons/icon-192.png','assets/icons/icon-512.png','privacy.html','terms.html'];
function precache(){          /* كل ملف لوحده: لو ملف فشل التثبيت ما بيقعش، وبحد أقصى 8 ثواني عشان النسخة الجديدة تستلم بسرعة على النت الضعيف */
  return caches.open(VERSION).then(function(c){
    var all=Promise.all(CORE.map(function(u){ return c.add(new Request(u,{cache:'reload'})).catch(function(){}); }));
    return Promise.race([all,new Promise(function(r){ setTimeout(r,8000); })]);
  });
}
self.addEventListener('install',function(e){ e.waitUntil(precache().then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k!==VERSION; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
/* النت الأول: أي جهاز عليه إنترنت بياخد أحدث ملف دايمًا (بنسأل السيرفر لو الملف اتغيّر)، والنسخة المحفوظة بتتقدّم بس لو النت وقع أو بطيء أكتر من 4 ثواني. من غير نت الموقع بيشتغل زي الأول. */
function netFirst(r,c,same){
  var init=(same&&r.mode!=='navigate')?{cache:'no-cache'}:undefined;
  var net=(init?fetch(r,init):fetch(r)).then(function(res){ if(res&&(res.ok||res.type==='opaque')) c.put(r,res.clone()); return res; });
  var hit=c.match(r,{ignoreSearch:true});
  return new Promise(function(resolve){
    var done=false; function ok(v){ if(!done){ done=true; resolve(v); } }
    var t=setTimeout(function(){ hit.then(function(h){ if(h) ok(h); }); },same?4000:2500);
    net.then(function(res){ clearTimeout(t); ok(res); },function(){ clearTimeout(t); hit.then(function(h){ ok(h||Response.error()); }); });
  });
}
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET') return;
  var u=new URL(r.url);
  var sameOrigin=u.origin===self.location.origin;
  var fonts=/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if(!sameOrigin&&!fonts) return;                      /* reports and everything else go straight to the network */
  e.respondWith(caches.open(VERSION).then(function(c){ return netFirst(r,c,sameOrigin); }));
});
