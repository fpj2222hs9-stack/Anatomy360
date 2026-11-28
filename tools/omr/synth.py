#!/usr/bin/env python3
"""Synthetic PHOTOS of the real printed answer sheet, for measuring the photo grader (js/omr.js).
Takes the PNG + layout that tools/omr/render_sheet.js wrote, "fills in" the circles like a student would (pen, pencil, light pencil,
dot, tick, double marks, erased-and-changed answers), puts the sheet on an A4 page and photographs it with a virtual camera:
rotation, perspective, paper curl, uneven light + shadows, blur, noise, JPEG.  Writes <name>.jpg, <name>.gray (raw 8-bit) and <name>.json (truth).
usage: synth.py <dir with sheet_*.png/layout_*.json> <out dir> <level: clean|normal|hard|rot|lowres> <cfg> <n photos> <seed>"""
import cv2, numpy as np, json, sys, os, math

PXMM = 10.0
OFF = (17.0, 23.5)          # sheet position on the A4 page, mm

def smooth(rng, h, w, sig):
    """smooth unit-variance noise; big sigmas are made at low resolution and scaled up (a 900 px Gaussian on a full page takes minutes)"""
    f = 1
    while sig / f > 12: f *= 2
    hh, ww = max(4, h // f), max(4, w // f)
    n = rng.standard_normal((hh, ww)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), max(.5, sig / f))
    n /= (n.std() + 1e-6)
    return cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC) if f > 1 else n

INKS = {'black': (22, 22, 22), 'blue': (140, 55, 20), 'red': (35, 35, 175), 'green': (50, 105, 45)}

def draw_mark(img, cx, cy, style, rng, ink, scale=1.0):
    P = int(5.5 * PXMM); size = 2 * P
    x0 = int(round(cx * PXMM)) - P; y0 = int(round(cy * PXMM)) - P
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    ox, oy = rng.normal(0, .28, 2) * PXMM
    X = xx - (P + ox); Y = yy - (P + oy)
    th = rng.uniform(0, math.pi); ct, st = math.cos(th), math.sin(th)
    U = X * ct + Y * st; V = -X * st + Y * ct
    alpha = np.zeros((size, size), np.float32); op = 1.0; col = np.array(ink, np.float32)
    if style == 'pen':
        rx = rng.uniform(2.1, 2.9) * PXMM; ry = rng.uniform(2.1, 2.9) * PXMM
        alpha = np.clip(1.6 - np.sqrt((U / rx) ** 2 + (V / ry) ** 2) * 1.6 + .5, 0, 1)
        for _ in range(rng.integers(0, 3)):                      # little gaps the pen skipped
            gx, gy = rng.uniform(-1.6, 1.6, 2) * PXMM; r = rng.uniform(.25, .55) * PXMM
            alpha *= np.clip(((X - gx) ** 2 + (Y - gy) ** 2) ** .5 / r - .6, 0, 1)
        op = rng.uniform(.93, 1.0)
    elif style in ('pencil', 'light', 'hatch'):
        R = rng.uniform(1.9, 2.7) * PXMM
        per = rng.uniform(.5, .85) * PXMM; wd = rng.uniform(.5, .8) * per
        phase = (U / per) % 1.0
        stripes = (phase < wd / per).astype(np.float32)
        stripes = cv2.GaussianBlur(stripes, (0, 0), .8)
        inside = np.clip((R - np.sqrt(X ** 2 + Y ** 2)) / 2.0 + .5, 0, 1)
        alpha = stripes * inside
        g = rng.uniform(70, 112) if style == 'pencil' else (rng.uniform(135, 160) if style == 'light' else rng.uniform(80, 120))
        col = np.array([g, g, g], np.float32)
        op = rng.uniform(.82, .98) if style != 'light' else rng.uniform(.75, .95)
        if style == 'hatch': alpha *= (np.abs(V) < R * rng.uniform(.55, .8)).astype(np.float32)
    elif style == 'dot':
        r = rng.uniform(.8, 1.45) * PXMM
        alpha = np.clip((r - np.sqrt(X ** 2 + Y ** 2)) / 2 + .5, 0, 1); op = .95
    elif style == 'tick':
        a = np.zeros((size, size), np.uint8); t = max(3, int(rng.uniform(.4, .6) * PXMM))
        pts = np.array([[-1.3, .2], [-.4, 1.3], [1.6, -1.7]]) * PXMM + [P + ox, P + oy]
        cv2.polylines(a, [pts.astype(np.int32)], False, 255, t, cv2.LINE_AA)
        alpha = a.astype(np.float32) / 255; op = .9
    elif style == 'ghost':                                         # an erased pencil mark: faint residue
        R = rng.uniform(1.9, 2.5) * PXMM; per = rng.uniform(.5, .8) * PXMM
        stripes = cv2.GaussianBlur((((U / per) % 1.0) < .55).astype(np.float32), (0, 0), 1.0)
        alpha = stripes * np.clip((R - np.sqrt(X ** 2 + Y ** 2)) / 2 + .5, 0, 1)
        g = rng.uniform(150, 175); col = np.array([g, g, g], np.float32); op = rng.uniform(.35, .6)
    grain = 1 + .22 * smooth(rng, size, size, 1.2)
    a = np.clip(alpha * op * grain, 0, 1)[..., None]
    reg = img[y0:y0 + size, x0:x0 + size].astype(np.float32)
    img[y0:y0 + size, x0:x0 + size] = np.clip(reg * (1 - a) + col * a, 0, 255).astype(np.uint8)

PROFILES = {                                   # how a student fills circles: {style: weight}
    'pen':    {'pen': .86, 'dot': .05, 'tick': .02, 'pencil': .07},
    'pencil': {'pencil': .72, 'hatch': .1, 'light': .12, 'dot': .03, 'tick': .03},
    'sloppy': {'hatch': .3, 'pencil': .3, 'pen': .2, 'dot': .1, 'light': .07, 'tick': .03},
}
WEAK = {'light', 'tick'}

def fill_sheet(sheet, L, page, rng, profile, kinds):
    img = sheet.copy(); truth = []
    prof = PROFILES[profile]; names = list(prof); wts = np.array([prof[k] for k in names]); wts /= wts.sum()
    ink = list(INKS.values())[rng.integers(0, len(INKS))] if profile != 'pencil' else INKS['black']
    for q in L['q']:
        if q['page'] != page: continue
        opts = q['opts']; js = [o['j'] for o in opts]; r = rng.random()
        kind = 'single' if r < kinds[0] else 'blank' if r < kinds[1] else 'double' if r < kinds[2] else 'changed'
        rec = {'i': q['i'], 'kind': kind, 'ans': [], 'style': [], 'weak': False}
        def mk(j, style):
            o = [o for o in opts if o['j'] == j][0]
            draw_mark(img, o['x'] + OFF[0] * 0, o['y'], style, rng, ink); rec['style'].append(style)
        if kind == 'single':
            j = int(rng.choice(js)); s = str(rng.choice(names, p=wts)); mk(j, s); rec['ans'] = [j]; rec['weak'] = s in WEAK
        elif kind == 'double':
            a, b = [int(x) for x in rng.choice(js, 2, replace=False)]
            s1 = str(rng.choice(['pen', 'pencil'] if profile != 'pen' else ['pen']))
            if rng.random() < .75: mk(a, s1); mk(b, s1); rec['ans'] = [a, b]
            else: mk(a, s1); mk(b, 'light'); rec['ans'] = [a]; rec['kind'] = 'dominant'      # one clear mark + a faint one
        elif kind == 'changed':
            a, b = [int(x) for x in rng.choice(js, 2, replace=False)]
            mk(a, 'ghost'); s = str(rng.choice(names, p=wts)); mk(b, s); rec['ans'] = [b]; rec['weak'] = s in WEAK
        truth.append(rec)
    return img, truth

def curl(a4, rng, amp_mm):
    h, w = a4.shape[:2]
    if amp_mm <= 0: return a4
    dx = smooth(rng, h, w, 400) * amp_mm * PXMM * .6 + smooth(rng, h, w, 900) * amp_mm * PXMM * .5
    dy = smooth(rng, h, w, 400) * amp_mm * PXMM * .6 + smooth(rng, h, w, 900) * amp_mm * PXMM * .5
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(a4, gx + dx, gy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

LEVELS = {
    #        rot(deg)  persp   blur      noise  light  shadow  jpeg      px/mm(A4 fill)  curl  ow,oh
    'clean':  dict(rot=2,   per=.01, blur=(0, .4),  noise=(0, 2),  light=.1,  shadow=0, q=(88, 95), size=(1700, 2300), curl=0),
    'normal': dict(rot=8,   per=.03, blur=(.3, 1.0), noise=(2, 5), light=.25, shadow=.4, q=(75, 92), size=(1500, 2000), curl=.5),
    'hard':   dict(rot=14,  per=.06, blur=(.6, 1.6), noise=(4, 8), light=.45, shadow=.8, q=(60, 85), size=(1300, 1750), curl=1.2),
    'hardflat': dict(rot=14, per=.06, blur=(.6, 1.6), noise=(4, 8), light=.45, shadow=.8, q=(60, 85), size=(1300, 1750), curl=0),
    'curly':  dict(rot=6,   per=.03, blur=(.3, 1.0), noise=(2, 5), light=.25, shadow=.4, q=(75, 92), size=(1500, 2000), curl=2.5),
    'ink':    dict(rot=8,   per=.03, blur=(.3, 1.0), noise=(2, 5), light=.25, shadow=.4, q=(75, 92), size=(1500, 2000), curl=.5, ink=.58),
    'rot':    dict(rot=6,   per=.03, blur=(.3, 1.0), noise=(2, 5), light=.25, shadow=.4, q=(75, 92), size=(1500, 2000), curl=.5, quarter=True),
    'lowres': dict(rot=8,   per=.03, blur=(.3, 1.0), noise=(2, 5), light=.25, shadow=.4, q=(70, 90), size=(950, 1300),  curl=.3),
    'phone':  dict(rot=8,   per=.04, blur=(.5, 1.2), noise=(2, 6), light=.3,  shadow=.5, q=(70, 90), size=(3024, 4032), curl=.6),
}

def photo(a4, rng, lv):
    ow, oh = lv['size']
    if lv.get('quarter'):
        if rng.random() < .75: ow, oh = oh, ow              # landscape frame (as if the phone was turned)
    # pre-scale so the page fills most of the frame
    fill = rng.uniform(.80, .94)
    hh, ww = a4.shape[:2]
    quarter = int(rng.integers(0, 4)) if lv.get('quarter') else 0
    s = min(fill * oh / hh, fill * ow / ww) if quarter % 2 == 0 else min(fill * oh / ww, fill * ow / hh)
    a = cv2.resize(a4, (int(ww * s), int(hh * s)), interpolation=cv2.INTER_AREA)
    if quarter: a = np.ascontiguousarray(np.rot90(a, quarter))
    h, w = a.shape[:2]
    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    th = math.radians(rng.uniform(-lv['rot'], lv['rot'])); c, sn = math.cos(th), math.sin(th)
    cx, cy = ow / 2 + rng.uniform(-.02, .02) * ow, oh / 2 + rng.uniform(-.02, .02) * oh
    dst = []
    for (px, py) in [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]:
        jx, jy = rng.uniform(-lv['per'], lv['per'], 2) * np.array([w, h])
        dst.append([cx + (px + jx) * c - (py + jy) * sn, cy + (px + jx) * sn + (py + jy) * c])
    dst = np.float32(dst)
    M = cv2.getPerspectiveTransform(src, dst)
    warped = cv2.warpPerspective(a, M, (ow, oh), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    mask = cv2.warpPerspective(np.full((h, w), 255, np.uint8), M, (ow, oh), flags=cv2.INTER_LINEAR)
    bgs = [(70, 105, 150), (120, 120, 120), (45, 45, 50), (210, 205, 200), (90, 140, 95)]
    bg = np.full((oh, ow, 3), bgs[rng.integers(0, len(bgs))], np.float32)
    bg *= 1 + .08 * smooth(rng, oh, ow, 6)[..., None] + .15 * smooth(rng, oh, ow, 120)[..., None]
    sh = cv2.GaussianBlur(cv2.warpPerspective(np.full((h, w), 255, np.uint8), M + np.array([[0, 0, 12], [0, 0, 16], [0, 0, 0]]) * 1.0, (ow, oh)), (0, 0), 14)
    bg *= (1 - .35 * (sh[..., None] / 255.0))
    m = (mask.astype(np.float32) / 255.0)[..., None]
    out = warped.astype(np.float32) * m + bg * (1 - m)
    # light: gradient + blobs + vignette
    gy, gx = np.mgrid[0:oh, 0:ow].astype(np.float32)
    ang = rng.uniform(0, 2 * math.pi); t = ((gx / ow - .5) * math.cos(ang) + (gy / oh - .5) * math.sin(ang)) + .5
    light = 1 - lv['light'] * np.clip(t, 0, 1) * rng.uniform(.6, 1.0)
    for _ in range(int(rng.integers(0, 3)) if lv['shadow'] else 0):
        bx, by = rng.uniform(0, ow), rng.uniform(0, oh); r = rng.uniform(.1, .3) * max(ow, oh)
        light *= 1 - lv['shadow'] * rng.uniform(.15, .4) * np.exp(-(((gx - bx) ** 2 + (gy - by) ** 2) / (2 * r * r)))
    light *= 1 - .15 * (((gx / ow - .5) ** 2 + (gy / oh - .5) ** 2) * 2)
    out *= light[..., None] * rng.uniform(.82, 1.0)
    out = 255 * (np.clip(out, 0, 255) / 255) ** rng.uniform(.85, 1.25)
    out = np.clip(out, 0, 255).astype(np.uint8)
    b = rng.uniform(*lv['blur'])
    if b > .05:
        if rng.random() < .25:                              # motion blur
            k = int(rng.integers(3, 8)); kern = np.zeros((k, k), np.float32); kern[k // 2, :] = 1; kern /= k
            R = cv2.getRotationMatrix2D((k / 2 - .5, k / 2 - .5), rng.uniform(0, 180), 1); kern = cv2.warpAffine(kern, R, (k, k)); kern /= kern.sum() + 1e-6
            out = cv2.filter2D(out, -1, kern)
        out = cv2.GaussianBlur(out, (0, 0), b)
    n = rng.uniform(*lv['noise'])
    if n > .1: out = np.clip(out.astype(np.float32) + rng.standard_normal(out.shape).astype(np.float32) * n, 0, 255).astype(np.uint8)
    ok, enc = cv2.imencode('.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(*lv['q']))])
    return cv2.imdecode(enc, cv2.IMREAD_COLOR), enc

def main():
    src, out, level, cfg, n, seed = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
    os.makedirs(out, exist_ok=True)
    lay = json.load(open(f'{src}/layout_{cfg}.json')); L = lay['L']; lv = LEVELS[level]
    for k in range(n):
        rng = np.random.default_rng(seed * 1000 + k)
        profile = ['pen', 'pencil', 'sloppy'][k % 3]
        page = k % L['pages']
        sheet = cv2.imread(f'{src}/sheet_{cfg}_p{page}.png')
        kinds = (.80, .88, .93, 1.0)                           # single / blank / double / changed
        if lv.get('ink'): sheet = np.clip(255 - (255 - sheet.astype(np.float32)) * lv['ink'], 0, 255).astype(np.uint8)   # toner-saver print: printed black is only dark grey
        filled, truth = fill_sheet(sheet, L, page, rng, profile, kinds)
        a4 = np.full((int(297 * PXMM), int(210 * PXMM), 3), 255, np.uint8)
        a4[int(OFF[1] * PXMM):int(OFF[1] * PXMM) + filled.shape[0], int(OFF[0] * PXMM):int(OFF[0] * PXMM) + filled.shape[1]] = filled
        a4 = curl(a4, rng, lv['curl'])
        img, enc = photo(a4, rng, lv)
        name = f'{level}_{cfg}_{seed}_{k:02d}'
        open(f'{out}/{name}.jpg', 'wb').write(enc.tobytes())
        g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        open(f'{out}/{name}.gray', 'wb').write(g.tobytes())
        json.dump({'name': name, 'cfg': cfg, 'level': level, 'profile': profile, 'page': page, 'w': g.shape[1], 'h': g.shape[0], 'truth': truth}, open(f'{out}/{name}.json', 'w'))
    print('wrote', n, level, cfg)

if __name__ == '__main__':
    main()
