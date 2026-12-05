/* Accuracy bench for the photo grader. Reads photos made by tools/omr/synth.py and runs the REAL js/omr.js on them.
   usage: node tools/omr/bench.js <photos dir> [filter-substring] [--verbose]
   Per question the truth is: single (one mark), blank, double (two marks), changed (erased ghost + the new mark).
   "silent error" = the grader says ok/ambig with a wrong answer, or reads a double/blank as a normal answer: the dangerous kind.
   Everything flagged (blank, multi, faint, ambig, unseen) is counted separately because the screen shows it to the person. */
const fs=require('fs'), path=require('path');
global.window=global; global.IM={};
const root=path.join(__dirname,'..','..');
require(path.join(root,'js','sheet.js')); require(path.join(root,'js','omr.js'));
const dir=process.argv[2], filt=process.argv[3]&&!process.argv[3].startsWith('--')?process.argv[3]:'', verbose=process.argv.includes('--verbose');
const layoutDir=process.env.LAYOUTS||'/tmp/omr';
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&f.includes(filt)).sort();
const cache={};
function layoutFor(cfg){
  if(cache[cfg]) return cache[cfg];
  const lay=JSON.parse(fs.readFileSync(`${layoutDir}/layout_${cfg}.json`,'utf8'));
  const L=IM.sheetLayout(IM.sheetFromMasks(lay.L.masks));
  if(JSON.stringify(L.q.map(q=>q.opts.map(o=>[+o.x.toFixed(3),+o.y.toFixed(3),o.j])))!==JSON.stringify(lay.L.q.map(q=>q.opts.map(o=>[+o.x.toFixed(3),+o.y.toFixed(3),o.j])))) throw new Error('mask round trip differs for '+cfg);
  return cache[cfg]=L;
}
const perPhoto=[]; const tot={photos:0,fail:0,q:0,ok:0,silent:0,flagged:0,flagOk:0,silentList:[]}, byKind={}, byLevel={}, errs={};
function bump(o,k,f){ (o[k]=o[k]||{q:0,ok:0,silent:0,flagged:0,fail:0,photos:0})[f]++; }
const t0=Date.now();
for(const f of files){
  const meta=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  const gray=new Uint8Array(fs.readFileSync(path.join(dir,f.replace('.json','.gray'))));
  const L=layoutFor(meta.cfg);
  const res=IM.omr.read({width:meta.w,height:meta.h,gray:gray},L,meta.page);
  tot.photos++; byLevel[meta.level]=byLevel[meta.level]||{q:0,ok:0,silent:0,flagged:0,fail:0,photos:0}; byLevel[meta.level].photos++;
  if(!res.ok){ tot.fail++; byLevel[meta.level].fail++; errs[res.err]=(errs[res.err]||0)+1; if(verbose) console.log('FAIL',meta.name,res.err); continue; }
  meta._rc=res.ringContrast; meta._px=res.pxmm; meta._s0=tot.silent;
  const rowOf={}; res.rows.forEach(r=>rowOf[r.i]=r);
  const sil0=tot.silent, flg0=tot.flagged, ok0=tot.ok;
  for(const t of meta.truth){
    const r=rowOf[t.i]; tot.q++; byLevel[meta.level].q++; bump(byKind,t.kind+(t.weak?'-weak':''),'q');
    const st=r.status, pick=r.pick, a=t.ans;
    let ok=false, silent=false, flagged=false;
    if(t.kind==='single'||t.kind==='changed'){
      if(pick===a[0]&&(st==='ok'||st==='ambig'||st==='faint')){ ok=true; if(st!=='ok') flagged=true; }
      else if(st==='ok'||st==='ambig') silent=true;         /* wrong answer, not flagged */
      else flagged=true;                                     /* blank/multi/unseen/faint-wrong: person looks at it */
      if(t.weak&&!ok&&!silent) flagged=true;
    } else if(t.kind==='blank'){
      if(st==='blank') ok=true; else if(st==='ok') silent=true; else flagged=true;
    } else if(t.kind==='dominant'){
      if(pick===a[0]||st==='multi'||st==='ambig') ok=true; else if(st==='ok') silent=true; else flagged=true;
    } else if(t.kind==='double'){
      if(st==='multi') ok=true; else if(st==='ambig'||st==='faint') flagged=true; else silent=true;
    }
    if(ok){ tot.ok++; byLevel[meta.level].ok++; bump(byKind,t.kind+(t.weak?'-weak':''),'ok'); }
    if(silent){ tot.silent++; byLevel[meta.level].silent++; bump(byKind,t.kind+(t.weak?'-weak':''),'silent'); tot.silentList.push(`${meta.name} Q${t.i+1} ${t.kind} ${t.style} truth=${a} read=${pick} ${st} f=${r.opts.map(o=>o.f.toFixed(2)).join('/')}`); }
    if(flagged&&!ok){ tot.flagged++; byLevel[meta.level].flagged++; bump(byKind,t.kind+(t.weak?'-weak':''),'flagged'); }
  }
  perPhoto.push({vr:res.votes/res.nb,sh:res.shift,n:meta.name,rc:meta._rc,px:meta._px,base:res.base,silent:tot.silent-sil0,ok:tot.ok-ok0,q:meta.truth.length,w:res.warn.join(',')});
}
const pc=(a,b)=>b?(100*a/b).toFixed(2)+'%':'-';
console.log(`photos=${tot.photos} failedToLocate=${tot.fail} ${JSON.stringify(errs)} questions=${tot.q} time=${((Date.now()-t0)/1000).toFixed(1)}s`);
console.log(`correct=${tot.ok} (${pc(tot.ok,tot.q)})  flagged-for-review=${tot.flagged} (${pc(tot.flagged,tot.q)})  SILENT errors=${tot.silent} (${pc(tot.silent,tot.q)})`);
console.log('by level:'); Object.keys(byLevel).forEach(k=>{ const o=byLevel[k]; console.log(`  ${k.padEnd(8)} photos=${o.photos} fail=${o.fail} q=${o.q} correct=${pc(o.ok,o.q)} flagged=${pc(o.flagged,o.q)} silent=${o.silent} (${pc(o.silent,o.q)})`); });
console.log('by kind:'); Object.keys(byKind).sort().forEach(k=>{ const o=byKind[k]; console.log(`  ${k.padEnd(14)} q=${o.q} correct=${pc(o.ok,o.q)} flagged=${pc(o.flagged,o.q)} silent=${o.silent}`); });
if(tot.silentList.length) console.log('silent examples:\n  '+tot.silentList.slice(0,25).join('\n  '));
process.exitCode=0;

if(process.argv.includes('--photos')){ perPhoto.sort((a,b)=>a.rc-b.rc); perPhoto.forEach(p=>console.log(p.n.padEnd(24),'sh='+(+p.sh).toFixed(2),'vr='+(+p.vr).toFixed(2),'rc='+(+p.rc).toFixed(3),'px/mm='+(+p.px).toFixed(1),'base='+(+p.base).toFixed(2),'ok='+p.ok+'/'+p.q,'silent='+p.silent,p.w)); }
