/* oos1206: 6 ديسمبر — أسئلة اتشالت بعد بلاغات طلبة إنها برّه المنهج («مش علينا» / «مش موجود بالكتاب»)، وتصحيح غلطة كتابة في g2_shoulder-1 */
const { chromium } = require('playwright');
const SITE = process.env.SITE || 'http://127.0.0.1:8770/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const GONE = { 'b14-008': 'c', 'b12-054': 'b', 'b12-058': 'c', 'b12-002': 'a', 'b11-045': 'b', 'b09-035': 'd', 'b06-019': 'c', 'b06-036': 'c', 'b06-044': 'a', 'b06-021': 'd', 'b06-018': 'a', 'b06-034': 'c', 'b06-056': 'b', 'b06-005': 'c', 'b10-026': 'c',
  'b03-068': 'a', 'b03-069': 'd', 'b03-091': 'b', 'b03-094': 'd', 'b03-049': 'a', 'b06-051': 'd', 'b06-050': 'c', 'b06-048': 'b', 'g3_birth-7': 'd' };
const KEPT = { 'g3_w1-15': 'd', 'b10-063': 'a', 'b02-065': 'b', 'b02-038': 'b', 'ph1m-011': 'd', 'c1z-268': 'a', 'g2_radfore-3': 'c', 'g1_lymph-3': 'd', 'g2_bplex-12': 'd', 'g2_shoulder-1': 'd' };
const errs = [];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('im_lang', 'ar'); localStorage.setItem('im_seen', JSON.stringify({ 'tour-v1': 1, 'ann-honor-1': 1, 'ann-fix-1120': 1, 'ann-fix-1130': 1, 'env-1201': 1 })); } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(() => window.IM && IM.bank && IM.bank.ready, { timeout: 60000 }); await p.waitForTimeout(400);
  const D = await p.evaluate(({ GONE, KEPT }) => { const r = { g: {}, k: {} };
    Object.keys(GONE).forEach(id => { const Q = IM.bank.q[id]; r.g[id] = Q ? { gone: !!Q.gone, keys: Q.keys.length, goneKeys: (Q.goneKeys || []).join(','), elig: !!Q.elig, inOrder: IM.bank.order.indexOf(id) > -1, inSec: IM.bank.subs[Q.sid].secs[Q.sec].qids.indexOf(id) > -1, why: Q.goneWhy || '', on: (IM.GONE[id] || {}).on } : null; });
    Object.keys(KEPT).forEach(id => { const Q = IM.bank.q[id]; r.k[id] = Q ? { gone: !!Q.gone, keys: Q.keys.join(','), elig: !!Q.elig, inOrder: IM.bank.order.indexOf(id) > -1 } : null; });
    const S = IM.bank.q['g2_shoulder-1']; r.sh = { stem: S.stem.slice(0, 80), fx: S.fx || '', stemx: S.stemx };
    r.counts = { bio: IM.bank.subs.biochemistry.qids.length, ana: IM.bank.subs.anatomy.qids.length, phy: IM.bank.subs.physiology.qids.length, his: IM.bank.subs.histology.qids.length };
    r.fs = IM.fixStats('2026-12-06'); r.bell = (IM.UPDATES || []).filter(u => u.id === 'fix-1206').map(u => u.text);
    return r; }, { GONE, KEPT });
  const bad = Object.keys(GONE).filter(id => { const x = D.g[id]; return !(x && x.gone && x.keys === 0 && x.goneKeys === GONE[id] && !x.elig && !x.inOrder && !x.inSec && x.why.length > 20 && x.on === '2026-12-06'); });
  ok(bad.length === 0, 'all 24 reported out-of-syllabus questions are removed (kept only in memory, in no list, exam or index) with the printed key and a reason: ' + JSON.stringify(bad));
  const keptBad = Object.keys(KEPT).filter(id => { const x = D.k[id]; return !(x && !x.gone && x.keys === KEPT[id] && x.elig && x.inOrder); });
  ok(keptBad.length === 0, 'questions reported with a different claim keep their printed key and stay on the site (g3_w1-15, b10-063, b02-065/038, ph1m-011, c1z-268, g2_radfore-3, g1_lymph-3, g2_bplex-12, g2_shoulder-1): ' + JSON.stringify(keptBad));
  ok(/^\(Typo in the stem: "cu\[\]" means "cuff"/.test(D.sh.stem) && /rotator cuff/.test(D.sh.fx) && D.sh.stemx === '2026-12-06', 'g2_shoulder-1: the «cu[]» typo is explained before the stem and after the answer');
  ok(D.counts.bio === 966 && D.counts.ana === 831 && D.counts.phy === 431 && D.counts.his === 1119, 'counts: biochemistry 966 (-23), anatomy 831 (-1), physiology 431, histology 1119 (' + JSON.stringify(D.counts) + ')');
  ok(D.fs.gone === 26 && D.fs.ctx === 1 && D.fs.fix === 0 && D.fs.rv === 0, '6 Dec batch: 26 removed (24 outside the syllabus + 2 cancelled autonomic) · 1 text clarified (' + JSON.stringify(D.fs) + ')');
  ok(D.bell.length === 1 && /اتشال 26 سؤال برّه المنهج أو ملغي/.test(D.bell[0]) && /واتوضّحت حالة أو نص سؤال واحد/.test(D.bell[0]), 'bell entry fix-1206: ' + D.bell[0]);
  await p.evaluate(() => { location.hash = '#/corrections'; }); await p.waitForTimeout(1000);
  const pg = await p.evaluate(() => { const t = document.body.innerText; return { n: [...document.querySelectorAll('.pp-i.static')].length, has: ['b14-008', 'مش علينا', 'مش موجود في الكتاب'].map(x => t.indexOf(x) > -1) }; });
  ok(pg.n >= 48 && pg.has[1] && pg.has[2], 'the corrections page lists the removed questions with their reasons (' + pg.n + ' removed rows)');
  await p.evaluate(() => { document.querySelector('.bellbtn') && document.querySelector('.bellbtn').click(); }); await p.waitForTimeout(500);
  const nc = await p.evaluate(() => (document.querySelector('.nc') || { innerText: '' }).innerText);
  ok(/برّه المنهج أو ملغي/.test(nc), 'the bell shows the 6 Dec update');
  await p.evaluate(() => { IM.lang = 'en'; });
  console.log('errors', errs.length ? errs.slice(0, 3) : 'none'); ok(errs.length === 0, 'no page errors');
  await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
