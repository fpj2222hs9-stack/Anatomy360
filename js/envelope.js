/* Imhotep · إمحتب — الظرف المختوم: **متوقّف** (v46، 6 ديسمبر، بقرار د. سيف). مفيش ظرف ولا رسالة بتظهر لأي طالب، جديد أو قديم.
   الظرف الأول (env-1201، v40..v45) اتشال بالكامل. اللي فاضل هنا حاجة واحدة بس: لو طالب كان كتب ردّه والنت واقع (اتحفظ في im_env_q)
   بنكمّل نبعته على نفس قناة البلاغات، عشان رسالة كتبها فعلًا ما تضيعش. مفيش أي واجهة. الملف نفسه لسه في index.html وفي CORE بتاع sw.js. */
(function(){
'use strict';
var IM=window.IM, QKEY='im_env_q';
function raw(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
function jget(k,d){ try{ var v=JSON.parse(raw(k)); return Array.isArray(v)?v:d; }catch(e){ return d; } }
function post(p){
  var b=new URLSearchParams(), k; for(k in p) if(Object.prototype.hasOwnProperty.call(p,k)) b.append(k,p[k]);
  return fetch(IM.REPORT_URL,{method:'POST',mode:'no-cors',body:b,keepalive:true});
}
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
IM.envelope={off:true};
})();
