#!/usr/bin/env python3
"""يحلّل Autonomic_mcq_bank_Dr_Maher_.pdf (236 سؤال، المفتاح مطبوع جنب كل سؤال بخط كبير) بإحداثيات الكلمات.
usage: python3 tools/parse_ans236_pdf.py <pdf> <out.json>
الخرج: {qs:[{n,stem,opts:[[l,t]],past:[..],star:bool}], keys:{n:'B'}, secs:[[title,a,b,stars]]} والنص حرفي زي الـPDF."""
import json, re, sys, pdfplumber
pdf_path, out = sys.argv[1], sys.argv[2]
OPT = re.compile(r'^([a-f])\)$')
qs, cur, prev_n = [], None, 0
secs = []
def clus(words):
    words = sorted(words, key=lambda w: (w['top'], w['x0'])); lines = []
    for w in words:
        if lines and abs(w['top'] - lines[-1][0]) <= 3.5: lines[-1][1].append(w)
        else: lines.append([w['top'], [w]])
    return [sorted(l[1], key=lambda w: w['x0']) for l in lines]
with pdfplumber.open(pdf_path) as pdf:
    # contents (page 2): section rows "NN Title  Q a–b (n) ★k"
    for ln in clus([w for w in pdf.pages[1].extract_words(extra_attrs=['size']) if w['top'] > 100]):
        t = ' '.join(w['text'] for w in ln)
        m = re.match(r'^(\d\d)\s+(.*?)\s+Q\s*(\d+)\s*[–-]\s*(\d+)\s*\((\d+)\)\s*(?:★\s*(\d+))?\s*$', t)
        if m: secs.append([m.group(2), int(m.group(3)), int(m.group(4)), int(m.group(6) or 0)])
    for pi in range(2, len(pdf.pages)):
        ws = [w for w in pdf.pages[pi].extract_words(extra_attrs=['size', 'fontname']) if w['top'] < 800]
        for ln in clus(ws):
            keyw = [w for w in ln if w['size'] >= 18 and w['x0'] >= 480 and re.fullmatch(r'[A-F]', w['text'])]
            if keyw:
                if cur is None: raise SystemExit('key before question p%d' % (pi + 1))
                cur['key'] = keyw[0]['text']
            body = [w for w in ln if not (w['x0'] >= 480 and (w['size'] >= 18 or w['text'] in ('ANSWER', 'ANSW', 'ER')))]
            if not body: continue
            numw = [w for w in body if w['x0'] < 85 and w['size'] >= 12 and re.fullmatch(r'\d{1,3}', w['text'])]
            tag = [w for w in body if w['x0'] < 90 and w not in numw]      # علامات الهامش اليسار (★ EXAM وغيرها)
            rest = [w for w in body if w not in numw and w not in tag]
            if numw:
                n = int(numw[0]['text'])
                if n != prev_n + 1: raise SystemExit('numbering jump %d -> %d (p%d)' % (prev_n, n, pi + 1))
                prev_n = n; cur = {'n': n, 'stem': '', 'opts': [], 'past': [], 'star': False, 'page': pi + 1}; qs.append(cur)
            if cur is None: continue
            if any(w['text'] in ('★', 'EXAM') for w in tag): cur['star'] = True
            if not rest: continue
            txt = ' '.join(w['text'] for w in rest)
            if rest[0]['text'] == 'PAST' and len(rest) > 1 and rest[1]['text'] == 'EXAM':
                cur['past'].append(' '.join(w['text'] for w in rest[2:])); continue
            m = OPT.match(rest[0]['text'])
            if m and rest[0]['x0'] < 115:
                cur['opts'].append([m.group(1), ' '.join(w['text'] for w in rest[1:])]); continue
            if cur['opts']: cur['opts'][-1][1] = (cur['opts'][-1][1] + ' ' + txt).strip()
            else: cur['stem'] = (cur['stem'] + ' ' + txt).strip()
keys = {str(q['n']): q.get('key') for q in qs}
json.dump({'qs': qs, 'keys': keys, 'secs': secs}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('questions', len(qs), 'max', prev_n, 'secs', secs)
print('nokey', [q['n'] for q in qs if not q.get('key')])
print('opts counts', {k: sum(1 for q in qs if len(q['opts']) == k) for k in range(0, 8)})
print('key not in opts', [(q['n'], q.get('key')) for q in qs if q.get('key') and q['key'].lower() not in [o[0] for o in q['opts']]])
print('star questions', sum(1 for q in qs if q['star']), 'with PAST line', sum(1 for q in qs if q['past']))
