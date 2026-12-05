/* Imhotep · إمحتب — reads a PHOTO of a printed bubble answer sheet (see js/sheet.js).
   Pure computation, no DOM: it takes pixels and the sheet layout and returns, for every question, which circle is shaded.
   Steps: grey → local threshold → connected blobs → the four corner markers (3 solid squares + 1 ring) → homography from sheet
   millimetres to photo pixels → measure how dark each circle is compared with the paper right around it → decide per question.
   Nothing leaves the device. Anything it is not sure about is flagged (blank / two marks / faint) so the person can correct it. */
(function(){
'use strict';
var IM=window.IM;
var LET='abcdefgh';
var T={ mark:.16, faint:.30, rel:.55, second:.38 };          /* fill thresholds, tuned with synthetic photos (tools/omr) */

/* ---------- image helpers ---------- */
function toGray(img){
  if(img.gray) return img.gray;
  var d=img.data, n=img.width*img.height, g=new Uint8ClampedArray(n);
  for(var i=0,j=0;i<n;i++,j+=4) g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  return g;
}
function integral(g,w,h){
  var W1=w+1, I=new Uint32Array(W1*(h+1));
  for(var y=0;y<h;y++){ var row=0, o=(y+1)*W1, p=y*W1;
    for(var x=0;x<w;x++){ row+=g[y*w+x]; I[o+x+1]=I[p+x+1]+row; } }
  return I;
}
function darkMask(g,w,h){
  var hw=Math.max(12,Math.round(Math.max(w,h)/18)), I=integral(g,w,h), W1=w+1, m=new Uint8Array(w*h);
  for(var y=0;y<h;y++){
    var y0=Math.max(0,y-hw), y1=Math.min(h,y+hw+1);
    for(var x=0;x<w;x++){
      var x0=Math.max(0,x-hw), x1=Math.min(w,x+hw+1);
      var s=I[y1*W1+x1]-I[y0*W1+x1]-I[y1*W1+x0]+I[y0*W1+x0], a=(x1-x0)*(y1-y0);
      if(g[y*w+x]*a<s*.72) m[y*w+x]=1;
    }
  }
  return m;
}
/* 4-connected blobs of dark pixels; returns the ones that could be a corner marker */
function blobs(m,w,h,g){
  var stack=new Int32Array(w*h), out=[], maxSide=Math.max(w,h);
  for(var s=0;s<m.length;s++){
    if(m[s]!==1) continue;
    var sp=0, area=0, x0=w,x1=0,y0=h,y1=0,sx=0,sy=0,sg=0; stack[sp++]=s; m[s]=2;
    while(sp){
      var p=stack[--sp], y=(p/w)|0, x=p-y*w; area++; sx+=x; sy+=y; sg+=g[p];
      if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      if(x>0&&m[p-1]===1){ m[p-1]=2; stack[sp++]=p-1; }
      if(x<w-1&&m[p+1]===1){ m[p+1]=2; stack[sp++]=p+1; }
      if(y>0&&m[p-w]===1){ m[p-w]=2; stack[sp++]=p-w; }
      if(y<h-1&&m[p+w]===1){ m[p+w]=2; stack[sp++]=p+w; }
    }
    var bw=x1-x0+1, bh=y1-y0+1;
    if(area<60||bw<7||bh<7) continue;
    if(x0<=1||y0<=1||x1>=w-2||y1>=h-2) continue;          /* touches the frame: cut off, the centre would be wrong */
    if(bw>.3*maxSide||bh>.3*maxSide) continue;
    var asp=bw/bh; if(asp<.45||asp>2.2) continue;
    if(area/(bw*bh)<.3) continue;
    out.push({area:area,cx:sx/area,cy:sy/area,bw:bw,bh:bh,inner:sg/area});
  }
  return out;
}
function holeScore(m,w,h,b){            /* share of NOT-dark pixels around the centre: ~1 for the ring, ~0 for a solid square */
  var r=.2*Math.sqrt(b.area), n=0, k=0;
  for(var dy=-r;dy<=r;dy+=1) for(var dx=-r;dx<=r;dx+=1){
    if(dx*dx+dy*dy>r*r) continue;
    var x=Math.round(b.cx+dx), y=Math.round(b.cy+dy); if(x<0||y<0||x>=w||y>=h) continue;
    n++; if(m[y*w+x]===0) k++;
  }
  return n?k/n:0;
}
/* a printed corner marker is a very dark blob sitting alone on bright paper: look at a circle just outside it */
function surround(g,m,w,h,b){
  var side=Math.sqrt(b.area/(b.hole>.55?.7:1)), r=.88*side, n=0, clear=0, sum=0;
  for(var i=0;i<24;i++){
    var a=i*Math.PI/12, x=Math.round(b.cx+r*Math.cos(a)), y=Math.round(b.cy+r*Math.sin(a));
    if(x<0||y<0||x>=w||y>=h) continue;                 /* a marker near the frame edge is fine: look only at what is inside the photo */
    n++; sum+=g[y*w+x]; if(m[y*w+x]===0) clear++;
  }
  return n<12?{clear:0,outer:0}:{clear:clear/n,outer:sum/n};
}
function cross(ax,ay,bx,by){ return ax*by-ay*bx; }
function dist(a,b){ return Math.hypot(a.cx-b.cx,a.cy-b.cy); }
/* the four markers = the biggest convex quadrilateral of similar blobs whose proportions look like the printed rectangle */
function pickCorners(c,w,h,warn){
  c.sort(function(a,b){ return b.area-a.area; }); c=c.slice(0,18);
  var found=[], n=c.length;
  for(var a=0;a<n-3;a++) for(var b=a+1;b<n-2;b++) for(var d=b+1;d<n-1;d++) for(var e=d+1;e<n;e++){
    var q=[c[a],c[b],c[d],c[e]], mn=1e9, mx=0;
    for(var i=0;i<4;i++){ if(q[i].area<mn)mn=q[i].area; if(q[i].area>mx)mx=q[i].area; }
    if(mx>2.4*mn) continue;
    var mx0=(q[0].cx+q[1].cx+q[2].cx+q[3].cx)/4, my0=(q[0].cy+q[1].cy+q[2].cy+q[3].cy)/4;
    q.sort(function(u,v){ return Math.atan2(u.cy-my0,u.cx-mx0)-Math.atan2(v.cy-my0,v.cx-mx0); });
    var ok=true, sgn=0;
    for(i=0;i<4;i++){ var p0=q[i], p1=q[(i+1)%4], p2=q[(i+2)%4], cr=cross(p1.cx-p0.cx,p1.cy-p0.cy,p2.cx-p1.cx,p2.cy-p1.cy);
      if(cr===0){ ok=false; break; } if(!sgn) sgn=cr>0?1:-1; else if((cr>0?1:-1)!==sgn){ ok=false; break; } }
    if(!ok) continue;
    var s0=dist(q[0],q[1]), s1=dist(q[1],q[2]), s2=dist(q[2],q[3]), s3=dist(q[3],q[0]);
    if(Math.max(s0,s2)/Math.min(s0,s2)>1.6||Math.max(s1,s3)/Math.min(s1,s3)>1.6) continue;
    var A=(s0+s2)/2, B=(s1+s3)/2, ratio=Math.max(A,B)/Math.min(A,B);
    if(ratio<1.12||ratio>2.1) continue;
    var area=Math.abs(cross(q[2].cx-q[0].cx,q[2].cy-q[0].cy,q[3].cx-q[1].cx,q[3].cy-q[1].cy))/2;
    /* exactly one ring */
    var rings=q.filter(function(x){ return x.hole>.55; }).length, solid=q.filter(function(x){ return x.hole<.35; }).length;
    if(rings!==1||solid!==3) continue;
    var sq=0; q.forEach(function(x){ sq+=Math.sqrt(x.area/(x.hole>.55?.7:1)); }); sq/=4;
    var rel=sq/((s0+s1+s2+s3)/4);                      /* printed: 8 mm marker / mean side (168+242)/2 mm = 0.039 */
    if(rel<.026||rel>.06) continue;
    var score=area*(1-.15*Math.abs(Math.log(ratio/1.44)));
    found.push({score:score,q:q.slice()});
  }
  found.sort(function(a,b){ return b.score-a.score; });
  return found.slice(0,5).map(function(f){ return f.q; });
}
/* sheet mm → photo px (projective). pts: [[X,Y,u,v] x4] */
function homography(pts){
  var A=[], i, j, k;
  for(i=0;i<4;i++){ var X=pts[i][0], Y=pts[i][1], u=pts[i][2], v=pts[i][3];
    A.push([X,Y,1,0,0,0,-u*X,-u*Y,u]); A.push([0,0,0,X,Y,1,-v*X,-v*Y,v]); }
  for(i=0;i<8;i++){
    var piv=i; for(j=i+1;j<8;j++) if(Math.abs(A[j][i])>Math.abs(A[piv][i])) piv=j;
    if(Math.abs(A[piv][i])<1e-12) return null;
    var t=A[i]; A[i]=A[piv]; A[piv]=t;
    for(j=i+1;j<8;j++){ var f=A[j][i]/A[i][i]; for(k=i;k<9;k++) A[j][k]-=f*A[i][k]; }
  }
  var hh=new Array(8);
  for(i=7;i>=0;i--){ var s=A[i][8]; for(j=i+1;j<8;j++) s-=A[i][j]*hh[j]; hh[i]=s/A[i][i]; }
  return hh;
}
function mapPt(H,x,y){ var w=H[6]*x+H[7]*y+1; return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]; }
function sampler(g,w,h){
  return function(u,v){
    if(u<0||v<0||u>=w-1||v>=h-1) return -1;
    var x=u|0, y=v|0, fx=u-x, fy=v-y, p=y*w+x;
    return (g[p]*(1-fx)+g[p+1]*fx)*(1-fy)+(g[p+w]*(1-fx)+g[p+w+1]*fx)*fy;
  };
}
function pct(a,p){ var b=a.slice().sort(function(x,y){ return x-y; }); return b[Math.min(b.length-1,Math.floor(p*(b.length-1)+.5))]; }

/* sample offsets (mm) around a circle's centre */
var DISC=[], ANN=[], RIM=[], RING_IN=[], RING_OUT=[];
(function(){
  var st=.4, r=1.55, x, y, i, a;
  for(y=-r;y<=r+1e-6;y+=st) for(x=-r;x<=r+1e-6;x+=st) if(x*x+y*y<=r*r) DISC.push([x,y]);
  [3.05,3.35,3.65].forEach(function(rr,ri){ for(i=0;i<14;i++){ a=(i+ri*.5)*Math.PI*2/14; ANN.push([rr*Math.cos(a),rr*Math.sin(a)]); } });
  for(i=0;i<20;i++){ a=i*Math.PI*2/20; RIM.push([2.4*Math.cos(a),2.4*Math.sin(a)]); }
  for(i=0;i<24;i++){ a=i*Math.PI*2/24; RING_IN.push([2.4*Math.cos(a),2.4*Math.sin(a)]); RING_OUT.push([3.3*Math.cos(a+.13),3.3*Math.sin(a+.13)]); }
})();

/* ---------- main entry ----------
   img: {width,height,data(RGBA)} or {width,height,gray}; L: IM.sheetLayout(...); page: page index; returns a result object.
   result.ok=false → result.err = 'nofid'|'noring'|'small'|'geom' (the screen turns it into a sentence). */
IM.omr={ LET:LET, T:T };
IM.omr.read=function(img,L,page){
  var w=img.width, h=img.height, g=toGray(img), res={ok:false,err:'',w:w,h:h,page:page,warn:[]};
  if(Math.min(w,h)<500){ res.err='small'; return res; }
  var m=darkMask(g,w,h), c=blobs(m,w,h,g);
  c.forEach(function(b){ b.hole=holeScore(m,w,h,b); });
  c=c.filter(function(b){ var s=surround(g,m,w,h,b); b.clear=s.clear; b.outer=s.outer; return s.clear>=.8&&b.inner<.55*s.outer; });
  if(c.length<4){ res.err='nofid'; return res; }
  var quads=pickCorners(c,w,h,res.warn);
  if(!quads.length){ res.err=c.filter(function(b){ return b.hole>.55; }).length?'nofid':'noring'; return res; }
  /* try the likeliest marker sets in turn; the right one is the one where the printed circle outlines are really found under the grid */
  var lastBad=null;
  for(var qi=0;qi<quads.length;qi++){
    var r=attempt(g,w,h,L,page,quads[qi]);
    if(r.ok) return r;
    if(!lastBad||(r.ringContrast||0)>(lastBad.ringContrast||0)) lastBad=r;
    if(r.err==='small'&&qi===0&&r.pxmm<1.5) continue;
  }
  lastBad.err=lastBad.err||'align';
  return lastBad;
};
function attempt(g,w,h,L,page,q){
  var res={ok:false,err:'',w:w,h:h,page:page,warn:[]};
  /* name the corners: ring = bottom-right; top-left is the farthest from it */
  var br=q.filter(function(b){ return b.hole>.55; })[0], rest=q.filter(function(b){ return b!==br; });
  rest.sort(function(a,b){ return dist(b,br)-dist(a,br); });
  var tl=rest[0], A=rest[1], B=rest[2], tr, bl;
  if(cross(A.cx-tl.cx,A.cy-tl.cy,br.cx-tl.cx,br.cy-tl.cy)>0){ tr=A; bl=B; } else { tr=B; bl=A; }
  var F=L.fid, H=homography([[F[0].x,F[0].y,tl.cx,tl.cy],[F[1].x,F[1].y,tr.cx,tr.cy],[F[2].x,F[2].y,bl.cx,bl.cy],[F[3].x,F[3].y,br.cx,br.cy]]);
  if(!H){ res.err='geom'; return res; }
  var p0=mapPt(H,0,0), p1=mapPt(H,10,0), p2=mapPt(H,0,10), pxmm=(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])+Math.hypot(p2[0]-p0[0],p2[1]-p0[1]))/20;
  res.pxmm=pxmm; res.H=H; res.corners={tl:tl,tr:tr,bl:bl,br:br};
  if(pxmm<2.4){ res.err='small'; return res; }
  if(pxmm<3.6) res.warn.push('lowres');
  var S=sampler(g,w,h), rows=[], all=[], bl=[], i, k, j;
  function ring(x,y,paper){                         /* how well a printed circle outline sits at (x,y): dark on r=2.4, light on r=3.3 */
    var a=0,n=0,b=0,m=0;
    for(var q2=0;q2<RING_IN.length;q2++){
      var P=mapPt(H,x+RING_IN[q2][0],y+RING_IN[q2][1]), v=S(P[0],P[1]); if(v>=0){ a+=1-v/paper; n++; }
      var P2=mapPt(H,x+RING_OUT[q2][0],y+RING_OUT[q2][1]), v2=S(P2[0],P2[1]); if(v2>=0){ b+=1-v2/paper; m++; }
    }
    return n<18||m<18?-9:a/n-b/m;
  }
  function paperAt(x,y){
    var av=[]; for(var q2=0;q2<ANN.length;q2++){ var P=mapPt(H,x+ANN[q2][0],y+ANN[q2][1]), v=S(P[0],P[1]); if(v>=0) av.push(v); }
    return av.length>ANN.length*.5?Math.max(40,pct(av,.7)):-1;
  }
  /* 1+2) every circle looks for its own printed outline near where the grid says it is (paper curl, lens distortion), then takes the median
     offset of the clearly-seen outlines around it, which gives a smooth correction field. Two passes: wide and coarse, then narrow and local. */
  for(i=0;i<L.n;i++){
    var Q=L.q[i]; if(Q.page!==page) continue;
    var row={i:i,opts:[]}; rows.push(row);
    for(j=0;j<Q.opts.length;j++){
      var o=Q.opts[j], ob={j:o.j,x:o.x,y:o.y,dx:0,dy:0,d:0,f:0,ring:0,ok:false,cx:0,cy:0,vote:false};
      row.opts.push(ob); bl.push(ob);
    }
  }
  function searchPass(R,st,rad){
    var votes=[];
    bl.forEach(function(ob){
      ob.vote=false;
      var x0=ob.x+ob.dx, y0=ob.y+ob.dy, pp=paperAt(x0,y0);
      if(pp<=0) return;
      var bx=0,by=0,bs=-9,sc,xx,yy;
      for(yy=-R;yy<=R+1e-6;yy+=st) for(xx=-R;xx<=R+1e-6;xx+=st){ sc=ring(x0+xx,y0+yy,pp)-.004*(xx*xx+yy*yy); if(sc>bs){ bs=sc; bx=xx; by=yy; } }
      var cx0=bx, cy0=by, f=st/4;
      for(yy=-2*f;yy<=2*f+1e-6;yy+=f) for(xx=-2*f;xx<=2*f+1e-6;xx+=f){ sc=ring(x0+cx0+xx,y0+cy0+yy,pp)-.004*((cx0+xx)*(cx0+xx)+(cy0+yy)*(cy0+yy)); if(sc>bs){ bs=sc; bx=cx0+xx; by=cy0+yy; } }
      if(bs>=.14){ ob.vx=ob.dx+bx; ob.vy=ob.dy+by; ob.vote=true; votes.push(ob); }
    });
    var gx=votes.length>=10?pct(votes.map(function(o){ return o.vx; }),.5):0, gy=votes.length>=10?pct(votes.map(function(o){ return o.vy; }),.5):0;
    var nd=bl.map(function(o){
      var nx=[], ny=[];
      for(var t=0;t<votes.length;t++){ var v=votes[t]; if(Math.abs(v.x-o.x)<=rad&&Math.abs(v.y-o.y)<=rad){ nx.push(v.vx); ny.push(v.vy); } }
      return nx.length>=4?[pct(nx,.5),pct(ny,.5)]:(votes.length>=10?[gx,gy]:[o.dx,o.dy]);
    });
    bl.forEach(function(o,ix){ o.dx=nd[ix][0]; o.dy=nd[ix][1]; });
    return votes.length;
  }
  searchPass(1.8,.6,18);
  var nv=searchPass(1.0,.4,11);
  res.votes=nv; res.nb=bl.length; var votes={length:nv};
  var sh=bl.map(function(o){ return Math.hypot(o.dx,o.dy); }); res.shift=pct(sh,.9);
  if(res.shift>1.2) res.warn.push('wavy');
  /* 3) measure how dark each circle is, at its corrected place */
  bl.forEach(function(ob){
    var x=ob.x+ob.dx, y=ob.y+ob.dy, dv=[], rv=[];
    for(k=0;k<DISC.length;k++){ var P=mapPt(H,x+DISC[k][0],y+DISC[k][1]), v=S(P[0],P[1]); if(v>=0) dv.push(v); }
    var paper=paperAt(x,y), pc=mapPt(H,x,y); ob.cx=pc[0]; ob.cy=pc[1];
    if(dv.length>DISC.length*.6&&paper>0){
      var mean=0; for(k=0;k<dv.length;k++) mean+=dv[k]; mean/=dv.length;
      ob.d=Math.max(0,Math.min(1,1-mean/paper)); ob.ok=true;
      for(k=0;k<RIM.length;k++){ var P3=mapPt(H,x+RIM[k][0],y+RIM[k][1]), v3=S(P3[0],P3[1]); if(v3>=0) rv.push(v3); }
      if(rv.length){ var rm=0; for(k=0;k<rv.length;k++) rm+=rv[k]; rm/=rv.length; ob.ring=Math.max(0,1-rm/paper); }
      all.push(ob);
    }
  });
  if(!all.length){ res.err='geom'; return res; }
  /* blank level of this particular photo = median over every circle (most circles are empty) */
  var base=pct(all.map(function(o){ return o.d; }),.4);
  var ringMed=pct(all.map(function(o){ return o.ring-o.d; }),.5);
  res.base=base; res.ringContrast=ringMed;
  if(ringMed<.1) res.warn.push('blur');
  var vr=res.nb?res.votes/res.nb:0; res.vr=vr;
  if(ringMed<.06||vr<.6){ res.err='align'; return res; }
  if(vr<.9) res.warn.push('unsure');       /* the printed outlines were not found everywhere: every answer on this page deserves a look */
  var scale=Math.max(.3,1-base);
  rows.forEach(function(row){
    var best=-1, bd=0, i2;
    row.opts.forEach(function(o,ix){ o.f=o.ok?Math.max(0,(o.d-base)/scale):0; if(o.f>bd){ bd=o.f; best=ix; } });
    var marks=[], second=0;
    row.opts.forEach(function(o,ix){ if(ix===best) return; if(o.f>second) second=o.f; });
    row.opts.forEach(function(o){ if(o.f>=Math.max(T.mark,T.rel*bd)) marks.push(o.j); });
    row.best=bd; row.second=second;
    if(!marks.length||bd<T.mark){ row.pick=-1; row.status='blank'; row.marks=[]; }
    else {
      row.marks=marks;
      if(marks.length>1){ row.pick=-1; row.status='multi'; }
      else { row.pick=marks[0]; row.status=bd<T.faint?'faint':(second>=T.second*bd&&second>=T.mark?'ambig':'ok'); }
    }
    if(row.opts.some(function(o){ return !o.ok; })&&row.status==='blank') row.status='unseen';
    if(vr<.9&&row.status==='ok') row.status='check';
  });
  res.rows=rows; res.ok=true;
  res.map=function(x,y){ return mapPt(H,x,y); };
  return res;
}

/* ---------- scoring against the booklet ----------
   picks[i]: option position 0..7, -1 = none (what the person confirmed on screen). qs[i]: bank question. */
IM.omr.score=function(picks,qs){
  var r={n:qs.length,right:0,wrong:0,blank:0,void:0,rows:[]};
  qs.forEach(function(Q,i){
    var p=picks[i], ltr=p>=0?LET.charAt(p):'', st;
    if(!Q||Q.canc||Q.gone||!Q.keys||!Q.keys.length){ st='void'; r.void++; }
    else if(p==null||p<0){ st='blank'; r.blank++; }
    else if(Q.keys.indexOf(ltr)>-1){ st='right'; r.right++; }
    else { st='wrong'; r.wrong++; }
    r.rows.push({i:i,pick:ltr,st:st});
  });
  r.scored=r.right+r.wrong+r.blank;
  return r;
};
})();
