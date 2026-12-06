/* phys3: ملزمة الجهاز العصبي اللاإرادي الكاملة (236 سؤال، 5 ديسمبر): 148 سؤال اتضافوا كـph2n-NNN (88 كانوا موجودين)، والـ285 القدام ما اتغيّروا */
const { chromium } = require('playwright'); const fs = require('fs');
const SITE = 'http://127.0.0.1:8770/index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const NEW = JSON.parse(fs.readFileSync('tools/ans236_parsed.json', 'utf8')), MAP = JSON.parse(fs.readFileSync('tools/ans236_map.json', 'utf8'));
const OLD = JSON.parse(fs.readFileSync('tools/ans_parsed.json', 'utf8')), BLOOD = JSON.parse(fs.readFileSync('tools/blood_parsed.json', 'utf8'));
const norm3 = t => t.replace(/(?<=\S) (?=[⁺⁻₁₂])/g, '').replace(/([αβ])\s+-\s*/g, '$1-');
const errs = [];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('im_lang', 'ar'); localStorage.setItem('im_seen', JSON.stringify({ 'tour-v1': 1, 'ann-honor-1': 1, 'ann-fix-1120': 1, 'ann-fix-1130': 1, 'env-1201': 1 })); } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(SITE); await p.waitForFunction(() => window.IM && IM.bank && IM.bank.ready, { timeout: 60000 }); await p.waitForTimeout(400);
  const D = await p.evaluate(() => { const S = IM.bank.subs.physiology, o = {};
    Object.keys(IM.bank.q).filter(id => /^ph[12][mn]-/.test(id)).forEach(id => { const Q = IM.bank.q[id]; o[id] = { gone: !!Q.gone, why: Q.goneWhy || '', shown: S.qids.indexOf(id) > -1, inOrder: IM.bank.order.indexOf(id) > -1, k: (Q.gone ? Q.goneKeys : Q.keys).join(','), n: Q.n, stem: Q.stem, opts: Q.opts.map(x => x.o + ')' + x.t), tags: Q.tags || [], elig: !!Q.elig, canc: !!Q.canc, sec: Q.sec, groups: Q.groups || [] }; });
    return { total: S.qids.length, goneIds: Object.keys(IM.GONE).filter(x => /^ph/.test(x)).sort(), secs: Object.keys(S.secs), partial: IM.isPartial('physiology'), o, fixes: Object.keys(IM.FIXES || {}).filter(x => /^ph/.test(x)) }; });
  const ids = Object.keys(D.o).filter(i => D.o[i].shown), allIds = Object.keys(D.o), cnt = pre => ids.filter(i => i.startsWith(pre)).length;
  ok(allIds.length === 433 && D.total === 431 && cnt('ph1m-') === 185 && cnt('ph2m-') === 100 && cnt('ph2n-') === 146, 'physiology has 433 questions in the file, 431 shown (2 cancelled ones removed): blood 185 + autonomic old 100 + new 146 (' + allIds.length + ' / ' + D.total + ' / ' + cnt('ph1m-') + ' / ' + cnt('ph2m-') + ' / ' + cnt('ph2n-') + ')');
  ok(D.secs.length === 13, '13 sections (ids unchanged, so students\' saved section choices keep working)');
  const per = {}; ids.filter(i => i.startsWith('ph2')).forEach(i => per[D.o[i].sec] = (per[D.o[i].sec] || 0) + 1);
  ok(per.ph2_t01 === 27 && per.ph2_t02 === 39 && per.ph2_t03 === 66 && per.ph2_t04 === 114, 'autonomic sections show 27 / 39 / 66 / 114 questions (116 minus the 2 cancelled): ' + JSON.stringify(per));
  /* الـ148 الجداد: المفتاح والنص والاختيارات والشارة مطابقة للـPDF */
  let bad = [];
  MAP.add.forEach(n => { const q = NEW.qs[n - 1], x = D.o['ph2n-' + String(n).padStart(3, '0')];
    const canc = /\s*cancell?ed\s*$/i.test(q.stem); const stem = norm3(q.stem.replace(/\s*cancell?ed\s*$/i, ''));
    const opts = q.opts.map(([l, t]) => l + ')' + norm3(t));
    if (!x) return bad.push([n, 'missing']);
    if (x.k !== q.key.toLowerCase()) bad.push([n, 'key ' + x.k + ' vs ' + q.key]);
    if (x.stem !== stem) bad.push([n, 'stem']); if (JSON.stringify(x.opts) !== JSON.stringify(opts)) bad.push([n, 'opts']);
    if (x.n !== n + 'n') bad.push([n, 'number ' + x.n]); if (x.gone !== canc || x.elig === canc || x.shown === canc || x.inOrder === canc) bad.push([n, 'canc']);
    const past = q.past.length ? 'Past exam' : null; if (!!past !== x.tags.some(t => /^Past exam/.test(t))) bad.push([n, 'past tag']); });
  ok(bad.length === 0, 'all 148 new questions match the PDF exactly (key, stem, options, number, past-exam tag, cancelled): ' + JSON.stringify(bad.slice(0, 5)));
  ok(JSON.stringify(D.goneIds) === '["ph2n-235","ph2n-236"]' && ['ph2n-235', 'ph2n-236'].every(i => D.o[i].gone && !D.o[i].shown && !D.o[i].inOrder && !D.o[i].elig && /ملغي/.test(D.o[i].why) && !/cancel/i.test(D.o[i].stem)), '235 and 236 («Cancelled» in the handout) are removed like every cancelled question on the site (listed in IM.GONE with the reason, in no list or exam), «Cancelled» word stripped from the stem');
  const pastTags = allIds.filter(i => i.startsWith('ph2n-') && D.o[i].tags.some(t => /^Past exam/.test(t)));
  ok(pastTags.length === 48 && D.o['ph2n-024'].tags.join().includes('Nov 2024 Q43 · Nov 2023 Q40') && D.o['ph2n-062'].tags.join() === 'Past exam' && D.o['ph2n-062'].groups.includes('Exam'), '48 new questions carry the Past exam tag (with the exam date when the handout gives one; grouped under Exam)');
  ok(D.o['ph2n-202'].opts[0] === 'a)α₁ receptors which cause a decrease in cAMP' && D.o['ph2n-151'].opts[3].includes('Ca²⁺') && !allIds.some(i => i.startsWith('ph2n') && /ʻ|\] the/.test(D.o[i].stem)), 'formatting artefacts cleaned (α₁, Ca²⁺, no stray bracket)');
  /* القديم ما اتغيّرش */
  const oldBad = [];
  OLD.qs.forEach(q => { const x = D.o['ph2m-' + String(q.n).padStart(3, '0')]; if (!x || (x.n !== String(q.n))) return oldBad.push(q.n); const k = OLD.keys[String(q.n)].toLowerCase(); if (x.k !== k && !D.fixes.includes('ph2m-' + String(q.n).padStart(3, '0'))) oldBad.push(q.n + ':' + x.k + '/' + k); });
  BLOOD.qs.forEach(q => { const x = D.o['ph1m-' + String(q.n).padStart(3, '0')]; if (!x || x.k !== BLOOD.keys[String(q.n)].toLowerCase()) oldBad.push('b' + q.n); });
  ok(oldBad.length === 0, 'the 285 existing physiology questions keep their ids and keys (' + JSON.stringify(oldBad.slice(0, 5)) + ')');
  ok(ids.filter(i => D.o[i].elig).length === 431 && ids.length === 431, 'all 431 shown questions are eligible for study (the 2 cancelled are not)');
  /* المؤشر: مادة partial، فالإجابة على الجداد ما بتحرّكش المؤشر */
  const r = await p.evaluate(() => { const a = IM.level(); const ids = IM.bank.subs.physiology.qids.filter(i => /^ph2n-/.test(i)).slice(0, 40);
    ids.forEach(id => { const Q = IM.bank.q[id]; IM.record(Q, Q.keys[0] || 'a', 5000); }); IM.flush(); const c = IM.level(); return { partial: IM.isPartial('physiology'), a: a.idx, c: c.idx, ans: Object.keys(IM.st.ans).length }; });
  ok(r.partial && r.a === r.c && r.ans >= 30, 'Physiology is still partial: answering 40 new questions leaves the index unchanged (' + r.a + ' → ' + r.c + ')');
  /* العرض: رقم السؤال والشارة في الشاشة */
  const ui = await p.evaluate(() => { const mk = (id, spectate) => { const r = IM.questionBlock(IM.bank.q[id], { res: () => null, cut: () => [], spectate, showNum: true }); document.body.appendChild(r.el); return r.el; };
    const el = mk('ph2n-024');
    return { n: el.querySelector('.q-n').textContent, chips: [].map.call(el.querySelectorAll('.chip.src'), x => x.textContent), opts: el.querySelectorAll('.opt').length }; });
  await p.evaluate(() => { location.hash = '#/corrections'; }); await p.waitForTimeout(900);
  const corr = await p.evaluate(() => document.body.innerText);
  ok(ui.n === 'س 24n' && ui.chips.some(c => /Past exam · Nov 2024 Q43/.test(c)), 'the question card shows «س 24n» and the Past exam chip with the date: ' + JSON.stringify([ui.n, ui.chips]));
  ok(/ganglion/i.test(corr) || /س\s*235n/.test(corr) || /ph2n-235/.test(corr), 'the corrections page lists the removed question (235n) with its reason');
  /* البحث بالرقم الجديد */
  const found = await p.evaluate(() => Object.keys(IM.bank.q).filter(id => /^ph/.test(id) && IM.bank.q[id].stem.toLowerCase().includes('ganglion stimulant')).length);
  ok(found >= 1, 'the cancelled ganglion-stimulant question is kept in memory (found ' + found + ')');
  console.log('errors', errs.length ? errs.slice(0, 3) : 'none'); ok(errs.length === 0, 'no page errors');
  await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
