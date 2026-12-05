/* Renders the REAL printed answer sheet (IM.sheetSVG) to PNG at 10 px/mm + dumps its layout, for the synthetic-photo accuracy test.
   usage: NODE_PATH=$(npm root -g) node tools/omr/render_sheet.js <outDir> [baseUrl]
   Writes sheet_<cfg>_p<k>.png and layout_<cfg>.json for several booklet shapes (K = 4, 5, 6, 8, odd letters, multi-page). */
const {chromium}=require('playwright'), fs=require('fs');
const out=process.argv[2]||'/tmp/omr', base=process.argv[3]||'http://localhost:8770/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const b=await chromium.launch(), pg=await b.newPage();
  await pg.goto(base,{waitUntil:'load'}); await pg.waitForFunction(()=>window.IM&&IM.bank&&IM.bank.q&&IM.sheetLayout,{timeout:30000});
  const cfgs=await pg.evaluate(()=>{
    var LET='abcdefgh', all=Object.keys(IM.bank.q).map(id=>IM.bank.q[id]).filter(Q=>!Q.gone);
    function spec(Q){ return Q.opts.map((o,j)=>{ var k=LET.indexOf(o.o); return k<0?j:k; }); }
    function pick(f,n,seed){ var a=all.filter(f).map(Q=>Q.id).sort(); var s=seed; function r(){ s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff; }
      for(var i=a.length-1;i>0;i--){ var j=Math.floor(r()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a.slice(0,n); }
    var odd=['ph2m-007','ph2m-066','ph2m-100'].filter(id=>IM.bank.q[id]);
    var c={
      k4:pick(Q=>Q.opts.length===4&&Q.opts.every((o,j)=>o.o===LET[j]),100,1),
      k5:pick(Q=>Q.opts.length===5&&Q.opts.every((o,j)=>o.o===LET[j]),100,2),
      k6:pick(Q=>Q.opts.length===6,21,3).concat(pick(Q=>Q.opts.length===4,54,4)),
      k8:pick(Q=>Q.opts.length===8,1,5).concat(pick(Q=>Q.opts.length===4,49,6)),
      odd:odd.concat(pick(Q=>Q.opts.length===4&&Q.opts.every((o,j)=>o.o===LET[j]),60,7)),
      mix230:pick(Q=>Q.opts.length>=3&&Q.opts.length<=5&&Q.opts.every((o,j)=>o.o===LET[j]),230,8)
    };
    var res={};
    Object.keys(c).forEach(function(k){
      var qs=c[k].map(id=>IM.bank.q[id]), L=IM.sheetLayout(qs.map(spec));
      res[k]={ids:c[k],L:L,masks:L.masks,svgs:[]};
      for(var p=0;p<L.pages;p++) res[k].svgs.push(IM.sheetSVG(L,p,{code:'TEST01',title:'Synthetic '+k,n:qs.length}));
    });
    return res;
  });
  for(const k of Object.keys(cfgs)){
    const c=cfgs[k]; fs.writeFileSync(`${out}/layout_${k}.json`,JSON.stringify({cfg:k,ids:c.ids,L:c.L}));
    for(let p=0;p<c.svgs.length;p++){
      await pg.setViewportSize({width:1760,height:2500});
      await pg.setContent(`<!doctype html><body style="margin:0;background:#fff"><style>svg{display:block;width:1760px;height:2500px}</style>${c.svgs[p]}</body>`);
      await pg.screenshot({path:`${out}/sheet_${k}_p${p}.png`,clip:{x:0,y:0,width:1760,height:2500}});
    }
    console.log(k,'K='+c.L.K,'cols='+c.L.cols,'perPage='+c.L.perPage,'pages='+c.L.pages,'n='+c.L.n);
  }
  await b.close();
})();
