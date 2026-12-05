/* Imhotep · إمحتب — bubble answer sheet (OMR style).
   ONE layout function is shared by the printed sheet (IM.sheetSVG) and by the photo grader (js/omr.js), so a bubble is always
   exactly where the grader looks for it. Everything is in millimetres on a W x H sheet area that fits inside the A4 content box
   of the booklet (17 mm side margins). The sheet is drawn as ONE inline SVG: SVG shapes print even when the browser's
   "Background graphics" option is off (a CSS background would silently disappear and the corner markers with it).
   Corner markers: three solid squares + one square ring (bottom-right). The ring tells the grader which corner is which, so a
   photo taken sideways or upside down is still understood. The page is black-and-white only. */
(function(){
'use strict';
var IM=window.IM;
var W=176, H=250, FID=8;
var G={pitchX:6.4, pitchY:7, groupGap:1.6, rows:25, r:2.4, labelW:10.6, top:58, gap:3, side:4, fidHole:4.4};
var LET='ABCDEFGH';

function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function f(n){ return (Math.round(n*100)/100).toString(); }
function rowY(r){ return G.top+r*G.pitchY+Math.floor(r/5)*G.groupGap; }

/* spec[i] describes question i: an array of option positions (0=A … 7=H) so a question whose options are B, C, D, E gets bubbles under
   the B–E column headers, exactly like the letters printed in the booklet; a plain number c means the options A…(c-th). */
function norm(v){
  var a=[], i;
  if(typeof v==='number'){ for(i=0;i<Math.max(2,Math.min(8,v|0));i++) a.push(i); return a; }
  var seen={}; (v||[]).forEach(function(j){ j=j|0; if(j>=0&&j<8&&!seen[j]){ seen[j]=1; a.push(j); } });
  a.sort(function(x,y){ return x-y; });
  if(a.length<2){ for(i=0;i<8&&a.length<2;i++) if(!seen[i]){ seen[i]=1; a.push(i); } a.sort(function(x,y){ return x-y; }); }
  return a;
}
IM.sheetMask=function(v){ var m=0; norm(v).forEach(function(j){ m|=1<<j; }); return (m<16?'0':'')+m.toString(16); };
IM.sheetFromMasks=function(str){ var a=[]; for(var i=0;i+1<str.length;i+=2){ var m=parseInt(str.substr(i,2),16)||0, o=[]; for(var j=0;j<8;j++) if(m&(1<<j)) o.push(j); a.push(o); } return a; };
IM.sheetLayout=function(spec){
  var n=spec.length, K=3, sp=spec.map(norm);
  sp.forEach(function(a){ var top=a[a.length-1]+1; if(top>K) K=top; });
  var colW=G.labelW+(K-1)*G.pitchX+G.r+.6;
  var cols=Math.max(1,Math.min(4,Math.floor((W-2*G.side+G.gap)/(colW+G.gap))));
  var gapX=cols>1?Math.min(8,(W-2*G.side-cols*colW)/(cols-1)):0;
  var startX=G.side+((W-2*G.side)-(cols*colW+(cols-1)*gapX))/2;
  var perPage=cols*G.rows, pages=Math.max(1,Math.ceil(n/perPage));
  var L={W:W,H:H,FID:FID,K:K,cols:cols,rows:G.rows,colW:colW,gapX:gapX,startX:startX,perPage:perPage,pages:pages,n:n,counts:[],masks:'',r:G.r,pitchX:G.pitchX,pitchY:G.pitchY,
    fid:[{k:'tl',x:FID/2,y:FID/2},{k:'tr',x:W-FID/2,y:FID/2},{k:'bl',x:FID/2,y:H-FID/2},{k:'br',x:W-FID/2,y:H-FID/2}],
    q:[]};                       /* q[i] = {page,col,row,x0,y,opts:[{j,x,y}]}  (j = option position 0..7 = letter A..H) */
  for(var i2=0;i2<n;i2++){
    var a=sp[i2]; L.counts.push(a.length); L.masks+=IM.sheetMask(a);
    var page=Math.floor(i2/perPage), k=i2%perPage, col=Math.floor(k/G.rows), row=k%G.rows;
    var x0=startX+col*(colW+gapX), y=rowY(row), opts=[];
    a.forEach(function(j){ opts.push({j:j,x:x0+G.labelW+j*G.pitchX,y:y}); });
    L.q.push({i:i2,page:page,col:col,row:row,x0:x0,y:y,opts:opts});
  }
  return L;
};
IM.sheetGeom={W:W,H:H,FID:FID,G:G};

/* a short code printed on the sheet; the grader finds the booklet again from it (kept on this device only) */
IM.sheetCode=function(ids){
  var s=ids.join(',')+'|'+Date.now()+'|'+Math.random(), h1=2166136261, h2=5381;
  for(var i=0;i<s.length;i++){ var c=s.charCodeAt(i); h1=Math.imul(h1^c,16777619); h2=((h2<<5)+h2+c)|0; }
  var a=(h1>>>0).toString(36).toUpperCase()+(h2>>>0).toString(36).toUpperCase();
  return (a+'000000').replace(/[^A-Z0-9]/g,'').slice(0,6);
};
var KEY='im_sheets';
IM.sheetList=function(){ try{ var a=JSON.parse(localStorage.getItem(KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
IM.sheetSave=function(rec){
  var a=IM.sheetList().filter(function(x){ return x.c!==rec.c; }); a.unshift(rec); a=a.slice(0,8);
  for(var keep=a.length; keep>0; keep--){ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(0,keep))); return true; }catch(e){} }
  return false;
};
IM.sheetFind=function(code){ code=String(code||'').trim().toUpperCase(); var a=IM.sheetList(); for(var i=0;i<a.length;i++) if(a[i].c===code) return a[i]; return null; };

/* the printed page: p = page index. meta = {code,title,n(total questions)} */
IM.sheetSVG=function(L,p,meta){
  var o=[], first=p*L.perPage+1, last=Math.min(L.n,(p+1)*L.perPage);
  var sans='IBM Plex Sans Arabic,Helvetica Neue,Helvetica,Arial,sans-serif', serif='Marcellus,Georgia,Times New Roman,serif';
  o.push('<svg xmlns="http://www.w3.org/2000/svg" class="pd-bsvg" width="'+W+'mm" height="'+H+'mm" viewBox="0 0 '+W+' '+H+'" font-family="'+sans+'" fill="#111">');
  /* corner markers */
  L.fid.forEach(function(m){
    var x=m.x-FID/2, y=m.y-FID/2;
    if(m.k==='br'){ var hs=G.fidHole; o.push('<path fill="#000" fill-rule="evenodd" d="M'+f(x)+' '+f(y)+'h'+FID+'v'+FID+'h-'+FID+'z M'+f(m.x-hs/2)+' '+f(m.y-hs/2)+'v'+f(hs)+'h'+f(hs)+'v-'+f(hs)+'z"/>'); }
    else o.push('<rect x="'+f(x)+'" y="'+f(y)+'" width="'+FID+'" height="'+FID+'" fill="#000"/>');
  });
  /* header */
  o.push('<text x="14" y="14" font-family="'+serif+'" font-size="6" letter-spacing=".9" fill="#111">ANSWER SHEET</text>');
  o.push('<text x="14" y="19.4" font-size="3" fill="#444">'+esc(String(meta.title||'').slice(0,64))+'</text>');
  o.push('<text x="162" y="11.6" text-anchor="end" font-size="3" font-weight="700" fill="#222">Sheet '+(p+1)+' of '+L.pages+'</text>');
  o.push('<text x="162" y="16" text-anchor="end" font-size="3" fill="#444">Questions '+first+'–'+last+'</text>');
  o.push('<text x="162" y="20.8" text-anchor="end" font-size="3.4" font-weight="700" letter-spacing=".5" fill="#111">CODE '+esc(meta.code)+'</text>');
  /* name / date / score lines */
  o.push('<text x="14" y="29" font-size="2.3" font-weight="700" letter-spacing=".35" fill="#555">NAME</text><line x1="25" y1="29.6" x2="101" y2="29.6" stroke="#111" stroke-width=".3"/>');
  o.push('<text x="105" y="29" font-size="2.3" font-weight="700" letter-spacing=".35" fill="#555">DATE</text><line x1="115" y1="29.6" x2="139" y2="29.6" stroke="#111" stroke-width=".3"/>');
  o.push('<text x="142.5" y="29" font-size="2.3" font-weight="700" letter-spacing=".35" fill="#555">SCORE</text><line x1="153" y1="29.6" x2="159.5" y2="29.6" stroke="#111" stroke-width=".3"/><text x="160.6" y="29" font-size="2.6" fill="#222">/ '+meta.n+'</text>');
  /* instructions */
  o.push('<rect x="14" y="32.5" width="148" height="15" fill="none" stroke="#111" stroke-width=".3"/>');
  ['Use a dark pen or pencil. Mark ONE circle per question.','Fill the circle completely and stay inside the line.','To change an answer, erase it fully before marking another.'].forEach(function(t,i){
    o.push('<text x="17" y="'+f(37+i*3.7)+'" font-size="2.6" fill="#222">'+esc(t)+'</text>'); });
  var ex=[['RIGHT',114],['WRONG',130],['WRONG',146]];
  ex.forEach(function(e,i){
    var cx=e[1], cy=39.6;
    o.push('<circle cx="'+cx+'" cy="'+cy+'" r="'+G.r+'" fill="'+(i===0?'#000':'none')+'" stroke="#111" stroke-width=".35"/>');
    if(i===1) o.push('<path d="M'+f(cx-1.2)+' '+f(cy+.1)+'l1 1.1 1.7-2.4" fill="none" stroke="#111" stroke-width=".4"/>');
    if(i===2) o.push('<circle cx="'+cx+'" cy="'+cy+'" r="1" fill="#000"/>');
    o.push('<text x="'+cx+'" y="45.3" text-anchor="middle" font-size="2.1" font-weight="700" letter-spacing=".3" fill="#444">'+e[0]+'</text>');
  });
  /* column headers + rows */
  var seenCol={};
  for(var i=first-1;i<last;i++){
    var q=L.q[i];
    if(!seenCol[q.col]){
      seenCol[q.col]=1;
      for(var j=0;j<L.K;j++) o.push('<text x="'+f(q.x0+G.labelW+j*G.pitchX)+'" y="'+f(G.top-6.1)+'" text-anchor="middle" font-size="3" font-weight="700" fill="#222">'+LET.charAt(j)+'</text>');
      o.push('<line x1="'+f(q.x0)+'" y1="'+f(G.top-4.2)+'" x2="'+f(q.x0+L.colW)+'" y2="'+f(G.top-4.2)+'" stroke="#111" stroke-width=".3"/>');
    }
    o.push('<text x="'+f(q.x0+7.2)+'" y="'+f(q.y+1.15)+'" text-anchor="end" font-size="3.1" font-weight="700" fill="#111">'+(i+1)+'</text>');
    q.opts.forEach(function(b){ o.push('<circle cx="'+f(b.x)+'" cy="'+f(b.y)+'" r="'+G.r+'" fill="none" stroke="#111" stroke-width=".35"/>'); });
    if(q.row%5===4&&q.row<G.rows-1&&i<last-1) o.push('<line x1="'+f(q.x0)+'" y1="'+f(q.y+G.pitchY/2+G.groupGap/2)+'" x2="'+f(q.x0+L.colW)+'" y2="'+f(q.y+G.pitchY/2+G.groupGap/2)+'" stroke="#888" stroke-width=".15"/>');
  }
  o.push('<text x="'+W/2+'" y="247.1" text-anchor="middle" font-size="2.3" letter-spacing=".4" fill="#555">IMHOTEP  ·  ANSWER SHEET  ·  '+esc(meta.code)+'  ·  KEEP THE PAGE FLAT AND UNFOLDED</text>');
  o.push('</svg>');
  return o.join('');
};
})();
