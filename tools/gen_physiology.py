#!/usr/bin/env python3
"""يولّد subjects/physiology/physiology.content.js من بنوك أسئلة د. محمد ماهر (MHR): الدم (185) والجهاز العصبي اللاإرادي (100 + 148 من النسخة الكاملة = 248).
المصدر 1: Blood_MCQ_Bank_MHR_112416.pdf (185 سؤال + جدول المفاتيح في آخر صفحة) ← tools/blood_parsed.json
المصدر 2: ANS_MCQ.pdf (100 سؤال + جدول المفاتيح) ← tools/ans_parsed.json (tools/parse_ans_pdf.py)
المصدر 3 (5 ديسمبر): Autonomic_mcq_bank_Dr_Maher_.pdf (236 سؤال، المفتاح جنب كل سؤال) ← tools/ans236_parsed.json (tools/parse_ans236_pdf.py)، وtools/ans236_map.json بيقول أنهي أسئلة منها موجودة بالفعل (88) وأنهي ناقصة (148) واتضافت كـph2n-NNN.
usage: python3 tools/gen_physiology.py blood_parsed.json ans_parsed.json subjects/physiology/physiology.content.js ans236_parsed.json ans236_map.json
الملفات المتحلّلة فيها نص الأسئلة والمفاتيح كما في الـPDF حرفيًا (التطبيعات الشكلية في fix() وnorm3() تحت)."""
import json, sys, html, re
src, src2, out = sys.argv[1], sys.argv[2], sys.argv[3]
src3, map3 = sys.argv[4], sys.argv[5]
d = json.load(open(src, encoding='utf-8')); K = d['keys']
d2 = json.load(open(src2, encoding='utf-8')); K2 = d2['keys']
d3 = json.load(open(src3, encoding='utf-8')); M3 = json.load(open(map3, encoding='utf-8')); ADD3 = sorted(M3['add'])
SECS = [('Body Fluids', 1, 9), ('Measurement of Body Fluids & Homeostasis', 10, 17), ('Plasma Proteins', 18, 48),
        ('Erythrocytes & Erythropoiesis', 49, 78), ('Vitamin B12', 79, 95), ('Iron', 96, 121),
        ('Anemia & Polycythemia', 122, 135), ('Hemostasis', 136, 172), ('Blood Groups & Rh', 173, 185)]
# فصل 2: الجهاز العصبي اللاإرادي. «Sympathetic» و«Parasympathetic» عناوين مطبوعة في الملف؛ الاسمين التانيين من عندنا لأن الملف مفيهوش عناوين للأسئلة 1–16 و50–100.
SECS2 = [('Introduction & Autonomic Ganglia', 1, 16), ('Sympathetic', 17, 25), ('Parasympathetic', 26, 49), ('Transmitters, Receptors & Drugs', 50, 100)]
# النسخة الكاملة (236): أقسامها الرسمية الثمانية اتدمجت في نفس الأقسام الأربعة (معرّفات الأقسام ph2_t01..t04 ما اتغيّرتش فاختيار الطالب في الورشة بيفضل شغّال). النطاق = أرقام الأسئلة في الملزمة الجديدة
SECS3 = {0: (1, 25), 1: (26, 66), 2: (67, 136), 3: (137, 236)}     # 1–2 ← مقدمة/عقد، 3 ← سمبثاوي، 4–5 ← باراسمبثاوي + «Sympathetic vs Parasympathetic»، 6–8 ← النواقل والمستقبلات والأدوية
TITLE2 = {2: 'Parasympathetic & Sympathetic vs Parasympathetic'}
# تطبيع حروف مطابقة شكليًا طلعت من الـPDF (سيريليك بدل لاتيني) — المعروض في الصفحة «PO4»
HOMO = {'О': 'O', 'Р': 'P'}
def fix(t): return ''.join(HOMO.get(c, c) for c in t)
def norm3(t):
    """تطبيع شكلي لنص النسخة الكاملة: الـPDF بيطلّع مسافة قبل الأس والرمز السفلي واليونانيات (\"β ₁\" و\"Ca² ⁺\" و\"α -adrenergic\") فبنشيلها عشان تتعرض زي ما هي مطبوعة (β₁ وCa²⁺ وα-adrenergic)"""
    t = fix(t)
    t = re.sub(r'(?<=\S) (?=[⁺⁻₁₂])', '', t)
    t = re.sub(r'([αβ])\s+-\s*', r'\1-', t)
    return t
def past3(q):
    """«PAST EXAM Dec 2021 · Q1» في الملزمة ← شارة Past exam مع تاريخ الامتحان (وفاضية لو الملزمة مكتبتش تاريخ)"""
    if not q['past']: return None
    es = re.findall(r'[A-Z][a-z]{2,8} \d{4} · Q\d+', q['past'][0])
    return 'Past exam' + (' · ' + ' · '.join(x.replace(' · ', ' ') for x in es) if es else '')
# أسئلة مفتاحها المطبوع على الأرجح غلط (راجعتها علميًا): بتتعلّم «مشكوك فيه» والمحسوب للطالب هو المطبوع
DOUBT = {155: 'الـthrombomodulin بيرتبط بالـthrombin ويكوّن مركّبًا بينشّط الـprotein C (مش protein S)، والـprotein S عامل مساعد للـprotein C المنشَّط. فنص الاختيار D غالبًا خطأ مطبعي (المقصود protein C).'}
DOUBT2 = {76: 'حجب مستقبلات α بيقلّل المقاومة الطرفية وضغط الدم (الاختيار D)، وبيوسّع القصبات الهوائية شوية مش بيضيّقها. فالمفتاح المطبوع B (قطر القصبات) غالبًا غلط.'}
e = lambda t: html.escape(t, quote=False)
def build(chap, data, keys, secs, prefix, doubt, ids):
    """-> (option tags for the section picker, section markup list, total)"""
    def sec_of(n):
        for i, (t, a, b) in enumerate(secs):
            if a <= n <= b: return i
    secs_html, gsel = [], []
    for i, (title, a, b) in enumerate(secs):
        sid = '%s_t%02d' % (ids, i + 1); qs = [q for q in data['qs'] if sec_of(q['n']) == i]
        assert len(qs) == b - a + 1, (title, len(qs))
        gsel.append('<option value="%s">%s (%d)</option>' % (sid, e(title), len(qs)))
        body = ''
        for q in qs:
            n = q['n']; k = keys[str(n)].lower(); letters = [o[0] for o in q['opts']]; assert k in letters, (n, k)
            attrs = 'data-id="%s-%03d" data-k="%s"' % (prefix, n, k)
            tags = ''
            if q.get('past'): tags += '<span class="gtag" dir="ltr">Past exam</span>'
            if n in doubt:
                attrs += ' data-alt="" data-fx="%s"' % html.escape(doubt[n], quote=True)
                tags += '<span class="gtag warn" dir="rtl">مفتاح الملزمة مشكوك فيه</span>'
            opts = ''.join('<li data-o="%s" tabindex="0">%s- %s</li>' % (l, l, e(fix(t))) for l, t in q['opts'])
            body += '<div class="gq" %s><p class="qt" dir="ltr">%d- %s%s</p><ul class="opts" dir="ltr">%s</ul><p class="res" hidden></p></div>' % (attrs, n, e(fix(q['stem'])), tags, opts)
        secs_html.append('<section class="tsec gsec" data-g="%s"><h3>%s <small>— %d سؤال</small></h3><div class="tbar"><button class="btn clear sm gclear" type="button" data-g="%s">Clear</button></div>%s</section>' % (sid, e(title), len(qs), sid, body))
    return gsel, secs_html, len(data['qs'])
gsel1, secs1, total1 = build(1, d, K, SECS, 'ph1m', DOUBT, 'ph1'); assert total1 == 185
def build2():
    """الفصل التاني: الـ100 القدام (نفس HTML بالحرف) وبعدهم الـ148 الناقصين من النسخة الكاملة في كل قسم"""
    secs_html, gsel, total = [], [], 0
    old_by_n = {q['n']: q for q in d2['qs']}
    new_by_n = {q['n']: q for q in d3['qs']}
    assert [q['n'] for q in d3['qs']] == list(range(1, 237)) and len(set(ADD3)) == len(ADD3) == 148
    assert not set(map(int, M3['existing'])) & set(ADD3) and len(M3['existing']) + len(ADD3) == 236
    for i, (title, a, b) in enumerate(SECS2):
        title = TITLE2.get(i, title); sid = 'ph2_t%02d' % (i + 1); body = ''; cnt = 0
        for n in range(a, b + 1):
            q = old_by_n[n]; k = K2[str(n)].lower(); letters = [o[0] for o in q['opts']]; assert k in letters, (n, k)
            attrs = 'data-id="ph2m-%03d" data-k="%s"' % (n, k); tags = ''
            if n in DOUBT2:
                attrs += ' data-alt="" data-fx="%s"' % html.escape(DOUBT2[n], quote=True)
                tags += '<span class="gtag warn" dir="rtl">مفتاح الملزمة مشكوك فيه</span>'
            opts = ''.join('<li data-o="%s" tabindex="0">%s- %s</li>' % (l, l, e(fix(t))) for l, t in q['opts'])
            body += '<div class="gq" %s><p class="qt" dir="ltr">%d- %s%s</p><ul class="opts" dir="ltr">%s</ul><p class="res" hidden></p></div>' % (attrs, n, e(fix(q['stem'])), tags, opts); cnt += 1
        lo, hi = SECS3[i]
        for n in [x for x in ADD3 if lo <= x <= hi]:
            q = new_by_n[n]; k = q['key'].lower(); letters = [o[0] for o in q['opts']]; assert k in letters, (n, k)
            stem = q['stem']; canc = bool(re.search(r'\s*cancell?ed\s*$', stem, re.I))
            if canc: stem = re.sub(r'\s*cancell?ed\s*$', '', stem, flags=re.I)         # «Cancelled» كلمة من الملزمة في نص السؤال: بتتحوّل لعلامة «ملغي» (data-canc) زي باقي الملازم
            attrs = 'data-id="ph2n-%03d" data-k="%s"' % (n, k) + (' data-canc="1"' if canc else ''); tags = ''
            if past3(q): tags += '<span class="gtag" dir="ltr">%s</span>' % e(past3(q))
            opts = ''.join('<li data-o="%s" tabindex="0">%s- %s</li>' % (l, l, e(norm3(t))) for l, t in q['opts'])
            body += '<div class="gq" %s><p class="qt" dir="ltr">%dn- %s%s</p><ul class="opts" dir="ltr">%s</ul><p class="res" hidden></p></div>' % (attrs, n, e(norm3(stem)), tags, opts); cnt += 1
        gsel.append('<option value="%s">%s (%d)</option>' % (sid, e(title), cnt))
        secs_html.append('<section class="tsec gsec" data-g="%s"><h3>%s <small>— %d سؤال</small></h3><div class="tbar"><button class="btn clear sm gclear" type="button" data-g="%s">Clear</button></div>%s</section>' % (sid, e(title), cnt, sid, body))
        total += cnt
    return gsel, secs_html, total
gsel2, secs2, total2 = build2(); assert total2 == 100 + 148
total = total1 + total2; nsec = len(SECS) + len(SECS2)
note = 'أسئلة اختيار من متعدد في علم وظائف الأعضاء من بنوك أسئلة د. محمد ماهر، بمفاتيحها المطبوعة في جدول المفاتيح: الفصل الأول الدم، والتاني الجهاز العصبي اللاإرادي. باقي الفصول بتتضاف لما تنزل.'
SRC = 'data-src="maher" data-srclabel="Dr. Mohamed Maher MCQs"'
body_html = ('<main><section id="tab-galal" class="tabpane" role="tabpanel" hidden><div class="card-bar"><p class="note">%s</p></div>'
             '<div class="gnav"><label for="gSel">القسم:</label><select id="gSel"><option value="">كل الأقسام (%d سؤال)</option>'
             '<optgroup label="Chapter 1 — Blood" %s>%s</optgroup><optgroup label="Chapter 2 — Autonomic Nervous System" %s>%s</optgroup></select></div>'
             '<div class="gpart" data-part="1" data-ch="p1"><h2 dir="ltr">Chapter 1 · Blood <small>— الدم · %d سؤال · <bdi dir="ltr">Dr. Mohamed Maher MCQs</bdi></small></h2>%s</div>'
             '<div class="gpart" data-part="2" data-ch="p2"><h2 dir="ltr">Chapter 2 · Autonomic Nervous System <small>— الجهاز العصبي اللاإرادي · %d سؤال · <bdi dir="ltr">Dr. Mohamed Maher MCQs</bdi></small></h2>%s</div></section></main>'
             % (e(note), total, SRC, ''.join(gsel1), SRC, ''.join(gsel2), total1, ''.join(secs1), total2, ''.join(secs2)))
pkg = {'headA': '<div class="eyebrow">Physiology · Dr. Mohamed Maher MCQs</div>',
       'headB': '<p class="lede">%s</p><div class="stats"><div><b>2</b><span>فصل</span></div><div><b>%d</b><span>قسمًا</span></div><div><b>%d</b><span>سؤال بمفتاح</span></div></div>' % (e(note), nsec, total),
       'body': body_html}
js = '/* محتوى مادة physiology (فصلين لحد ما ينزل باقي المادة: الدم والجهاز العصبي اللاإرادي بنسخته الكاملة): بنوك أسئلة د. محمد ماهر. مولَّد من tools/gen_physiology.py */\n(function(M){(M.pkg=M.pkg||{})["physiology"]=' + json.dumps(pkg, ensure_ascii=False).replace('</', '<\\/') + '})(window.MG=window.MG||{});\n'
open(out, 'w', encoding='utf-8', newline='\n').write(js)
print('wrote', out, len(js.encode('utf-8')), 'bytes;', total, 'questions;', nsec, 'sections')
