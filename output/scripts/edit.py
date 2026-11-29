import subprocess, math, json, sys, re, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = os.path.dirname(os.path.abspath(__file__))
U = '/root/.claude/uploads/01b51ba2-8c34-5df5-83f9-fc5ffaaa5845'
CLIP = {1: U + '/91116a12-VID-20261121-WA00242.mp4', 2: U + '/76e2e1b1-VID-20261121-WA00252.mp4'}
W, H, FPS = 1080, 1920, 30
PREVIEW = '--preview' in sys.argv          # render only some stills
GRADE = "colorbalance=rm=-0.04:gm=0.05:bm=-0.05:rh=-0.03:bh=-0.04,eq=contrast=1.06:saturation=0.92:brightness=-0.01,unsharp=5:5:0.7"

BLUE = (47, 107, 255); LBLUE = (150, 190, 255); INK = (17, 17, 20); GREY = (185, 185, 190)
FD = '/usr/share/fonts/opentype/inter/'
_fc = {}
def F(name, size):
    k = (name, size)
    if k not in _fc:
        p = {'b': FD + 'Inter-Bold.otf', 'xb': FD + 'Inter-ExtraBold.otf', 'sb': FD + 'Inter-SemiBold.otf',
             'm': FD + 'Inter-Medium.otf', 'si': '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf',
             'mono': '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'}[name]
        _fc[k] = ImageFont.truetype(p, size)
    return _fc[k]

# ---------------- easing ----------------
def clamp(x, a=0, b=1): return max(a, min(b, x))
def eo(x): x = clamp(x); return 1 - (1 - x) ** 3
def eio(x): x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def back(x):
    x = clamp(x); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def lerp(a, b, t): return a + (b - a) * t

# ---------------- edit decision list ----------------
# (clip, start, end, mode, caption text)  *word* = highlight, | = chunk break
EDL = [
 (1, 0.85, 4.75, 'split', "Hi, I'm|*Devendra* *Kumar*|ECE first year|*diploma* student"),
 (1, 5.70, 8.15, 'full', "First of all|naaku ee *workshop*|chala *worth*|anipinchindi"),
 (1, 8.85, 14.55, 'split', "*₹299* ki|workshop lo|nenu AI|*scratch* *to* *pro*|level lo|AI tools ela|use cheyalo|nerchukunnanu"),
 (1, 15.25, 19.95, 'split', "ee workshop|attend avvadam|dwara nenu|*video* *editing*|*carousels*|*website* *designing*"),
 (1, 20.35, 24.10, 'split', "and also|*pamphlet*|commercial pamphlet|*designing*"),
 (1, 24.42, 29.40, 'split', "and *calling* *agents*|*automations*|*n8n* automations|build chesanu"),
 (2, 1.22, 4.90, 'full', "nenu AI tools|use chesukoni|naaku useful ga|*two* *websites*|build chesukunnanu"),
 (2, 5.44, 7.46, 'split', "First one vachesi|*Dev* *Inventor* *Notes*|andi"),
 (2, 7.99, 13.16, 'split', "ee Inventor Notes|website enduku ante|manaki *exam* time lo|baaga use avthundi|*quizzes* conduct|chesthundi"),
 (2, 13.50, 15.73, 'split', "*handwritten* *notes*|generate chesthundi|alage manaki"),
 (2, 16.20, 22.24, 'split', "*flashcards* dwara|manam nerchukovachu|*visual* *learning* undi|*mind* *mapping* undi|inka chala *features*|unnayi"),
 (2, 22.65, 25.54, 'split', "alage nenu custom|*embedded* and *IoT*|projects aithe"),
 (2, 26.00, 29.70, 'split', "chestanu|daaniki relevant ga|naaku oka|*suitable* *website*"),
 (2, 30.11, 31.10, 'split', "*tayaru* chesanu"),
 (1, 30.11, 34.26, 'split', "nenu ee workshop lo|face chesina|*challenges*|entante|*day* *by* *day* nenu"),
 (1, 34.59, 37.10, 'split', "naa work ni|*consistent* ga|*improve* chesukuntu|vachanu"),
 (1, 39.03, 42.05, 'full', "nenu ee workshop ni|*khachitanga*|maa *friends* ki|*refer* chestanu"),
 (1, 43.01, 46.24, 'split', "*₹299* ki|workshop chala|*worth*"),
 (1, 46.43, 50.04, 'full', "*scratch* *to* *pro*|manaki pro level lo|evaru nerpincharu|aa *budget* lo"),
 (1, 50.99, 54.05, 'split', "Thanks to|*Swaroop* *Sir*|and Swaroop Sir|*team*"),
]

# speech intervals per clip (finer silence detection) for caption timing
def speech_map(path):
    out = subprocess.run(['ffmpeg', '-i', path, '-af', 'silencedetect=noise=-33dB:d=0.12', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    return list(zip(st, en + [1e9] * (len(st) - len(en))))
SIL = {c: speech_map(p) for c, p in CLIP.items()}

segs = []; t0 = 0.0; f0 = 0
for i, (c, s, e, mode, txt) in enumerate(EDL):
    n = int(round((e - s) * FPS))
    segs.append(dict(i=i, clip=c, s=s, e=e, mode=mode, txt=txt, n=n, f0=f0, t0=f0 / FPS, t1=(f0 + n) / FPS))
    f0 += n
TOTAL = f0

# words with global timing
WORDS = []   # dict(w, hi, t, chunk, seg)
CHUNKS = []  # dict(words, t0, t1, seg)
for sg in segs:
    # speech intervals inside segment (source time)
    sil = [(max(a, sg['s']), min(b, sg['e'])) for a, b in SIL[sg['clip']] if b > sg['s'] and a < sg['e']]
    speech = []; cur = sg['s']
    for a, b in sil:
        if a > cur: speech.append((cur, a))
        cur = max(cur, b)
    if cur < sg['e']: speech.append((cur, sg['e']))
    if not speech: speech = [(sg['s'], sg['e'])]
    tot = sum(b - a for a, b in speech)
    def src_at(frac):
        x = frac * tot
        for a, b in speech:
            if x <= b - a: return a + x
            x -= b - a
        return speech[-1][1]
    chunks = [ch.strip() for ch in sg['txt'].split('|')]
    toks = [[(w.strip('*'), w.startswith('*')) for w in ch.split()] for ch in chunks]
    weights = [[len(w) + 2 for w, _ in ch] for ch in toks]
    allw = sum(sum(x) for x in weights); acc = 0
    for ch, ws in zip(toks, weights):
        cw = []
        for (w, hi), wt in zip(ch, ws):
            ts = src_at(acc / allw) - sg['s'] + sg['t0'] - 0.04
            acc += wt
            d = dict(w=w, hi=hi, t=max(sg['t0'], ts), seg=sg['i'])
            WORDS.append(d); cw.append(d)
        CHUNKS.append(dict(words=cw, t0=cw[0]['t'], seg=sg['i']))
for k, ch in enumerate(CHUNKS):
    same = k + 1 < len(CHUNKS) and CHUNKS[k + 1]['seg'] == ch['seg']
    ch['t1'] = CHUNKS[k + 1]['t0'] if same else segs[ch['seg']]['t1']

def wt(word, seg, nth=0):
    """global time when `word` (case-insensitive) is spoken in segment index seg"""
    m = [w for w in WORDS if w['seg'] == seg and w['w'].lower().strip(',.') == word.lower()]
    return m[nth]['t'] if m else segs[seg]['t0']

# ---------------- static assets ----------------
yy, xx = np.mgrid[0:H, 0:W]
d = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.42) / H) ** 2)
g = np.clip(255 - d * 95, 200, 255).astype(np.uint8)
BG = Image.fromarray(np.dstack([g, g, np.clip(g.astype(int) + 2, 0, 255).astype(np.uint8)])).convert('RGBA')

CARD = (150, 1290, 930, 1990)  # speaker card rect (extends below frame)
CARD_SRC = (30, 640, 1030, 1537)  # region of graded 1080x1920 source shown in the card
FACE = (520, 1050)

_mask = {}
def rmask(w, h, r):
    k = (w, h, r)
    if k not in _mask:
        m = Image.new('L', (w * 2, h * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), r * 2, fill=255)
        _mask[k] = m.resize((w, h), Image.LANCZOS)
        if len(_mask) > 400: _mask.clear()
    return _mask[k]

_cache = {}
def cached(key, fn):
    if key not in _cache: _cache[key] = fn()
    return _cache[key]

def shadow_card(w, h, r=34, fill=(255, 255, 255), border=(214, 226, 255), bw=3, sh=26):
    def mk():
        pad = sh * 2
        im = Image.new('RGBA', (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        s = Image.new('L', im.size, 0)
        ImageDraw.Draw(s).rounded_rectangle((pad, pad + 12, pad + w, pad + h + 12), r, fill=70)
        s = s.filter(ImageFilter.GaussianBlur(sh * 0.7))
        im.putalpha(s)
        sol = Image.new('RGBA', im.size, (40, 50, 80, 0)); sol.putalpha(s)
        im = sol
        dr = ImageDraw.Draw(im)
        dr.rounded_rectangle((pad, pad, pad + w, pad + h), r, fill=fill + (255,), outline=border + (255,), width=bw)
        return im, pad
    return cached(('card', w, h, r, fill, border, bw, sh), mk)

def put(base, im, cx, cy, alpha=1.0, scale=1.0, anchor='c'):
    """composite RGBA im onto base centred at (cx,cy)"""
    if alpha <= 0.01 or scale <= 0.01: return
    if abs(scale - 1) > 0.005:
        im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BILINEAR)
    if alpha < 0.999:
        a = im.getchannel('A').point(lambda v: int(v * alpha)); im = im.copy(); im.putalpha(a)
    x = int(cx - im.width / 2) if anchor == 'c' else int(cx)
    y = int(cy - im.height / 2)
    # clip to canvas
    if x >= W or y >= H or x + im.width <= 0 or y + im.height <= 0: return
    cx0, cy0 = max(0, -x), max(0, -y)
    im = im.crop((cx0, cy0, min(im.width, W - x), min(im.height, H - y)))
    base.alpha_composite(im, (x + cx0, y + cy0))

def text_img(txt, font, fill=INK, stroke=0, sfill=None, shadow=None, glow=None):
    def mk():
        bb = font.getbbox(txt, stroke_width=stroke)
        pad = 40
        w, h = bb[2] - bb[0] + pad * 2, bb[3] - bb[1] + pad * 2
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        dr = ImageDraw.Draw(im)
        org = (pad - bb[0], pad - bb[1])
        if glow:
            gl = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            ImageDraw.Draw(gl).text(org, txt, font=font, fill=glow)
            gl = gl.filter(ImageFilter.GaussianBlur(14))
            im.alpha_composite(gl); im.alpha_composite(gl)
        if shadow:
            sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            ImageDraw.Draw(sh).text((org[0], org[1] + 4), txt, font=font, fill=shadow, stroke_width=stroke)
            sh = sh.filter(ImageFilter.GaussianBlur(8)); im.alpha_composite(sh)
        ImageDraw.Draw(im).text(org, txt, font=font, fill=fill, stroke_width=stroke, stroke_fill=sfill)
        return im
    return cached(('t', txt, font.path, font.size, fill, stroke, sfill, shadow, glow), mk)

def badge(txt, size=44, fill=BLUE, fg=(255, 255, 255), font='si', padx=22, pady=8, r=8):
    def mk():
        f = F(font, size); bb = f.getbbox(txt)
        w, h = bb[2] - bb[0] + padx * 2, int(size * 1.2) + pady * 2
        im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        dr.rounded_rectangle((0, 0, w - 1, h - 1), r, fill=fill + (255,))
        dr.text((padx - bb[0], (h - (bb[3] + bb[1])) / 2), txt, font=f, fill=fg)
        return im
    return cached(('badge', txt, size, fill, fg, font), mk)

def step_label(word, num):
    """'Step 01' style label: italic serif word + blue mono box"""
    def mk():
        a = text_img(word, F('si', 46), fill=(60, 60, 70)); b = badge(num, 34, font='mono', padx=12, pady=4, r=6)
        im = Image.new('RGBA', (a.width + b.width - 30, max(a.height, b.height)), (0, 0, 0, 0))
        im.alpha_composite(a, (0, (im.height - a.height) // 2))
        im.alpha_composite(b, (a.width - 30, (im.height - b.height) // 2 + 2))
        return im
    return cached(('step', word, num), mk)

def check_icon(sz=54, on=True):
    def mk():
        im = Image.new('RGBA', (sz * 2, sz * 2), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        dr.ellipse((2, 2, sz * 2 - 3, sz * 2 - 3), fill=BLUE + (255,) if on else (225, 228, 235, 255), outline=(255, 255, 255, 255), width=6)
        if on: dr.line([(sz * .55, sz * 1.0), (sz * .88, sz * 1.33), (sz * 1.48, sz * .7)], fill='white', width=int(sz * .2), joint='curve')
        return im.resize((sz, sz), Image.LANCZOS)
    return cached(('chk', sz, on), mk)

# simple vector icons drawn in a box
def icon(kind, sz=120, col=BLUE):
    def mk():
        s = sz * 2; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        c = col + (255,); wd = max(6, s // 18)
        if kind == 'play':
            dr.rounded_rectangle((s*.12, s*.2, s*.88, s*.8), s*.1, outline=c, width=wd)
            dr.polygon([(s*.42, s*.36), (s*.42, s*.64), (s*.64, s*.5)], fill=c)
        elif kind == 'carousel':
            for k in range(3):
                o = k * s * .1
                dr.rounded_rectangle((s*.18+o, s*.18+o, s*.62+o, s*.68+o), s*.06, fill=(255,255,255,255), outline=c, width=wd)
        elif kind == 'web':
            dr.rounded_rectangle((s*.1, s*.18, s*.9, s*.82), s*.08, outline=c, width=wd)
            dr.line((s*.1, s*.36, s*.9, s*.36), fill=c, width=wd)
            for k in range(3): dr.ellipse((s*(.17+k*.08), s*.24, s*(.22+k*.08), s*.30), fill=c)
            dr.rounded_rectangle((s*.2, s*.46, s*.55, s*.72), s*.03, fill=c)
            dr.line((s*.62, s*.5, s*.8, s*.5), fill=c, width=wd); dr.line((s*.62, s*.62, s*.78, s*.62), fill=c, width=wd)
        elif kind == 'doc':
            dr.rounded_rectangle((s*.22, s*.1, s*.78, s*.9), s*.06, outline=c, width=wd)
            for k in range(4): dr.line((s*.32, s*(.3+k*.13), s*(.68 if k % 2 == 0 else .55), s*(.3+k*.13)), fill=c, width=wd)
        elif kind == 'phone':
            dr.rounded_rectangle((s*.3, s*.1, s*.7, s*.9), s*.08, outline=c, width=wd)
            dr.line((s*.44, s*.8, s*.56, s*.8), fill=c, width=wd)
            for k in range(3): dr.arc((s*(.5-.12-k*.1), s*(.3-k*.1), s*(.5+.12+k*.1), s*(.54+k*.1)), -60, 60, fill=c, width=wd//2+2) if False else None
        elif kind == 'gear':
            cx = cy = s / 2
            for k in range(8):
                a = k * math.pi / 4
                dr.line((cx + math.cos(a) * s*.2, cy + math.sin(a) * s*.2, cx + math.cos(a) * s*.4, cy + math.sin(a) * s*.4), fill=c, width=int(s*.12))
            dr.ellipse((s*.22, s*.22, s*.78, s*.78), fill=c); dr.ellipse((s*.39, s*.39, s*.61, s*.61), fill=(255,255,255,255))
        elif kind == 'nodes':
            pts = [(s*.2, s*.3), (s*.2, s*.7), (s*.5, s*.5), (s*.8, s*.3), (s*.8, s*.7)]
            for a, b in [(0,2),(1,2),(2,3),(2,4)]: dr.line(pts[a]+pts[b], fill=c, width=wd)
            for p in pts: dr.rounded_rectangle((p[0]-s*.09, p[1]-s*.09, p[0]+s*.09, p[1]+s*.09), s*.03, fill=c)
        elif kind == 'chip':
            dr.rounded_rectangle((s*.25, s*.25, s*.75, s*.75), s*.06, fill=c)
            dr.rounded_rectangle((s*.37, s*.37, s*.63, s*.63), s*.03, fill=(255,255,255,255))
            for k in range(4):
                o = s*(.32 + k*.12)
                for (x1, y1, x2, y2) in [(o, s*.1, o, s*.25), (o, s*.75, o, s*.9), (s*.1, o, s*.25, o), (s*.75, o, s*.9, o)]:
                    dr.line((x1, y1, x2, y2), fill=c, width=wd)
        elif kind == 'heart':
            pts = []
            for k in range(200):
                tt = k / 200 * 2 * math.pi
                x = 16 * math.sin(tt) ** 3; y = -(13 * math.cos(tt) - 5 * math.cos(2*tt) - 2 * math.cos(3*tt) - math.cos(4*tt))
                pts.append((s/2 + x * s / 38, s*.48 + y * s / 38))
            dr.polygon(pts, fill=c)
        elif kind == 'star':
            pts = []
            for k in range(10):
                r = s*.46 if k % 2 == 0 else s*.19; a = -math.pi/2 + k * math.pi / 5
                pts.append((s/2 + r*math.cos(a), s*.53 + r*math.sin(a)))
            dr.polygon(pts, fill=c)
        elif kind == 'user':
            dr.ellipse((s*.33, s*.12, s*.67, s*.46), fill=c); dr.pieslice((s*.15, s*.52, s*.85, s*1.2), 180, 360, fill=c)
        return im.resize((sz, sz), Image.LANCZOS)
    return cached(('icon', kind, sz, col), mk)

def tile(label, kind, w=300, h=300):
    def mk():
        card, pad = shadow_card(w, h, r=36)
        im = card.copy()
        ic = icon(kind, int(h * .42)); im.alpha_composite(ic, (pad + (w - ic.width) // 2, pad + int(h * .14)))
        t = text_img(label, F('b', int(h * .1)))
        im.alpha_composite(t, (pad + (w - t.width) // 2, pad + int(h * .66) - 40))
        return im
    return cached(('tile', label, kind, w, h), mk)

# avatar from the speaker's face
AVATAR = None
def make_avatar():
    fr = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '2.5', '-i', CLIP[1], '-frames:v', '1', '-vf', 'scale=1080:1920,' + GRADE,
                         '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    im = Image.frombytes('RGB', (W, H), fr).crop((FACE[0] - 260, FACE[1] - 330, FACE[0] + 260, FACE[1] + 190)).resize((150, 150), Image.LANCZOS)
    m = Image.new('L', (600, 600), 0); ImageDraw.Draw(m).ellipse((0, 0, 599, 599), fill=255)
    im = im.convert('RGBA'); im.putalpha(m.resize((150, 150), Image.LANCZOS))
    return im
AVATAR = make_avatar()

# ---------------- graphics blocks ----------------
def seg_t0(i): return segs[i]['t0']
def seg_t1(i): return segs[i]['t1']

def enter(t, ts, dur=0.45): return eo((t - ts) / dur)
def popv(t, ts, dur=0.4): return back((t - ts) / dur)

def g_title(base, t, a0, a1):
    k = enter(t, a0, .5); out = 1 - eo((t - (a1 - .3)) / .3)
    al = k * out
    put(base, text_img("AI Scratch to Pro", F('b', 84)), W/2, 250 - 30*(1-k), al)
    put(base, badge("Workshop Review", 50), W/2, 350 - 20*(1-k), al)
    items = [("Video", 'play'), ("Design", 'doc'), ("Web", 'web'), ("Agents", 'phone'), ("n8n", 'nodes')]
    for j, (lab, kd) in enumerate(items):
        cx = W/2 + (j - 2) * 192; cy = 640 + abs(j - 2) ** 1.6 * 34 + math.sin(t*2 + j) * 8
        p = popv(t, a0 + .15 + j * .08, .5)
        im = tile(lab, kd, 190, 220).rotate(-(j - 2) * 7, resample=Image.BICUBIC, expand=True)
        put(base, im, cx, cy, al * clamp(p * 2), p)

def g_profile(base, t, a0, a1):
    p = popv(t, a0, .5); out = 1 - eo((t - (a1 - .3)) / .3)
    def mk():
        w, h = 800, 230
        card, pad = shadow_card(w, h, r=30)
        im = card.copy()
        im.alpha_composite(AVATAR, (pad + 40, pad + 40))
        n = text_img("Devendra Kumar", F('b', 50)); im.alpha_composite(n, (pad + 210 - 40, pad + 44 - 40))
        vb = Image.new('RGBA', (44, 44), (0,0,0,0)); ImageDraw.Draw(vb).ellipse((0,0,43,43), fill=BLUE)
        ImageDraw.Draw(vb).line([(11,23),(19,31),(33,14)], fill='white', width=5)
        im.alpha_composite(vb, (pad + 210 + n.width - 80 + 14, pad + 48))
        im.alpha_composite(text_img("ECE  ·  1st Year Diploma Student", F('m', 32), fill=(110,110,120)), (pad + 210 - 40, pad + 112 - 40))
        im.alpha_composite(text_img("AI Scratch to Pro  —  Student", F('sb', 28), fill=BLUE), (pad + 210 - 40, pad + 160 - 40))
        return im
    put(base, cached('profile', mk), W/2, 560, clamp(p * 2) * out, .6 + .4 * p)

def g_price(base, t, a0, a1, si):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("Workshop", "₹299"), W/2, 190, al)
    cnt = int(299 * eo((t - a0 - .1) / .9))
    put(base, text_img(f"₹{cnt}", F('xb', 210)), W/2, 400 - 30*(1-k), al)
    # scratch -> pro bar
    ts = wt('scratch', si)
    bar_k = eio((t - ts) / 1.2)
    def bar(frac):
        w, h = 820, 190
        card, pad = shadow_card(w, h, r=30); im = card.copy(); dr = ImageDraw.Draw(im)
        im.alpha_composite(text_img("Scratch", F('b', 40), fill=(90,90,100)), (pad + 40 - 40, pad + 28 - 40))
        pr = text_img("Pro", F('b', 40), fill=BLUE); im.alpha_composite(pr, (pad + w - 40 - pr.width + 40, pad + 28 - 40))
        x0, x1, y = pad + 40, pad + w - 40, pad + 125
        dr.rounded_rectangle((x0, y - 14, x1, y + 14), 14, fill=(228, 232, 242))
        xe = x0 + (x1 - x0) * frac
        if frac > .02: dr.rounded_rectangle((x0, y - 14, xe, y + 14), 14, fill=BLUE)
        dr.ellipse((xe - 22, y - 22, xe + 22, y + 22), fill=(255,255,255), outline=BLUE, width=6)
        return im
    put(base, bar(bar_k), W/2, 720 + 40*(1-enter(t, ts - .2)), al * enter(t, ts - .2))

def g_skills(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("What I", "LEARNED"), W/2, 170, al)
    items = [("Video Editing", 'play', wt('video', 3)), ("Carousels", 'carousel', wt('carousels', 3)),
             ("Website Design", 'web', wt('website', 3)), ("Pamphlet Design", 'doc', wt('pamphlet', 4))]
    for j, (lab, kd, ts) in enumerate(items):
        cx = W/2 + (-205 if j % 2 == 0 else 205); cy = 420 + (j // 2) * 380
        p = popv(t, ts - .1, .45)
        put(base, tile(lab, kd, 370, 330), cx, cy + 6 * math.sin(t * 2 + j), al * clamp(p * 2), .5 + .5 * p)
        if t > ts + .2: put(base, check_icon(56), cx, cy + 170, al, popv(t, ts + .2, .35))

def g_flow(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("I Built", "AI"), W/2, 170, al)
    nodes = [("Calling Agents", 'phone', wt('calling', 5), 330), ("Automations", 'gear', wt('automations', 5), 560), ("n8n Workflows", 'nodes', wt('n8n', 5), 790)]
    dr = ImageDraw.Draw(base)
    for j in range(2):
        ts = nodes[j + 1][2]
        f = eio((t - ts + .2) / .4)
        if f > 0 and al > .05:
            y0, y1 = nodes[j][3] + 75, nodes[j + 1][3] - 75
            dr.line((W/2, y0, W/2, y0 + (y1 - y0) * f), fill=BLUE + (int(255*al),), width=8)
            if f >= 1:
                ph = (t * 1.6 + j * .5) % 1
                yy_ = y0 + (y1 - y0) * ph; dr.ellipse((W/2 - 13, yy_ - 13, W/2 + 13, yy_ + 13), fill=(255,255,255,int(255*al)), outline=BLUE + (int(255*al),), width=5)
    for lab, kd, ts, cy in nodes:
        def mk(lab=lab, kd=kd):
            w, h = 620, 150
            card, pad = shadow_card(w, h, r=34); im = card.copy()
            ic = icon(kd, 92); im.alpha_composite(ic, (pad + 36, pad + 29))
            im.alpha_composite(text_img(lab, F('b', 48)), (pad + 150 - 40, pad + 75 - 40 - 26))
            return im
        p = popv(t, ts - .1, .45)
        put(base, cached(('node', lab), mk), W/2, cy, al * clamp(p * 2), .5 + .5 * p)

def g_site1(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("Website", "01"), W/2, 160, al)
    feats = [("Quizzes", wt('quizzes', 8)), ("Handwritten Notes", wt('handwritten', 9)), ("Flashcards", wt('flashcards', 10)),
             ("Visual Learning", wt('visual', 10)), ("Mind Mapping", wt('mind', 10))]
    def frame():
        w, h = 860, 720
        card, pad = shadow_card(w, h, r=36); im = card.copy(); dr = ImageDraw.Draw(im)
        dr.line((pad, pad + 78, pad + w, pad + 78), fill=(226, 230, 240), width=3)
        for q, col in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
            dr.ellipse((pad + 34 + q * 36, pad + 28, pad + 58 + q * 36, pad + 52), fill=col)
        dr.rounded_rectangle((pad + 180, pad + 20, pad + w - 40, pad + 60), 20, fill=(240, 243, 250))
        im.alpha_composite(text_img("devinventornotes", F('m', 26), fill=(120,120,135)), (pad + 205 - 40, pad + 24 - 40))
        im.alpha_composite(text_img("Dev Inventor Notes", F('xb', 62)), (pad + 50 - 40, pad + 110 - 40))
        im.alpha_composite(text_img("Your exam-time study buddy", F('si', 38), fill=BLUE), (pad + 52 - 40, pad + 190 - 40))
        return im, pad
    fr, pad = cached('site1', frame)
    im = fr.copy()
    for j, (lab, ts) in enumerate(feats):
        p = eo((t - ts + .05) / .35)
        if p <= 0: continue
        y = pad + 280 + j * 82
        row = text_img(lab, F('sb', 42), fill=INK)
        ck = check_icon(50)
        im.alpha_composite(ck, (pad + 52, y))
        r2 = row.copy(); r2.putalpha(r2.getchannel('A').point(lambda v: int(v * p)))
        im.alpha_composite(r2, (pad + 125 - 40 + int(30 * (1 - p)), y + 6 - 40))
    p0 = popv(t, a0 + .05, .5)
    put(base, im, W/2, 590, al * clamp(p0 * 2), .7 + .3 * p0)

def g_site2(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("Website", "02"), W/2, 160, al)
    p = popv(t, a0 + .05, .5)
    def mk():
        w, h = 820, 560
        card, pad = shadow_card(w, h, r=36); im = card.copy()
        ic = icon('chip', 220); im.alpha_composite(ic, (pad + (w - 220) // 2, pad + 50))
        t1 = text_img("Embedded & IoT", F('xb', 64)); im.alpha_composite(t1, (pad + (w - t1.width) // 2, pad + 300 - 40))
        t2 = text_img("Custom Projects Website", F('si', 44), fill=BLUE); im.alpha_composite(t2, (pad + (w - t2.width) // 2, pad + 400 - 40))
        return im
    # circuit traces growing out of card
    dr = ImageDraw.Draw(base)
    f = eio((t - a0 - .3) / .8)
    if f > 0:
        for side in (-1, 1):
            for q in range(3):
                y = 450 + q * 70; x0 = W/2 + side * 410; x1 = x0 + side * 100 * f
                dr.line((x0, y, x1, y), fill=LBLUE + (int(255*al),), width=6)
                dr.ellipse((x1 - 9, y - 9, x1 + 9, y + 9), fill=BLUE + (int(255*al),))
    put(base, cached('site2', mk), W/2, 540, al * clamp(p * 2), .7 + .3 * p)
    ts = wt('suitable', 12)
    if t > ts - .1:
        put(base, badge("Built with AI tools", 40, font='sb'), W/2, 870, al * enter(t, ts - .1), popv(t, ts - .1))

def g_growth(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, step_label("Day by", "DAY"), W/2, 165, al)
    w, h = 860, 600
    card, pad = shadow_card(w, h, r=36); im = card.copy(); dr = ImageDraw.Draw(im)
    im.alpha_composite(text_img("My Progress", F('b', 44)), (pad + 50 - 40, pad + 40 - 40))
    im.alpha_composite(text_img("consistent improvement", F('si', 36), fill=(120,120,130)), (pad + 50 - 40, pad + 100 - 40))
    pts_y = [.15, .22, .2, .35, .42, .4, .58, .66, .8, .93]
    x0, x1, yb, yt = pad + 60, pad + w - 60, pad + h - 60, pad + 190
    for q in range(4): dr.line((x0, yb - q * (yb - yt) / 3, x1, yb - q * (yb - yt) / 3), fill=(236, 239, 245), width=2)
    f = eio((t - a0 - .2) / (a1 - a0 - .6))
    n = len(pts_y); pts = [(x0 + (x1 - x0) * i / (n - 1), yb - (yb - yt) * v) for i, v in enumerate(pts_y)]
    upto = f * (n - 1); i0 = int(upto)
    vis = pts[:i0 + 1]
    if i0 < n - 1:
        fr_ = upto - i0; a_, b_ = pts[i0], pts[i0 + 1]; vis = vis + [(lerp(a_[0], b_[0], fr_), lerp(a_[1], b_[1], fr_))]
    if len(vis) > 1:
        poly = vis + [(vis[-1][0], yb), (vis[0][0], yb)]
        ar = Image.new('RGBA', im.size, (0,0,0,0)); ImageDraw.Draw(ar).polygon(poly, fill=BLUE + (40,)); im.alpha_composite(ar)
        dr.line(vis, fill=BLUE, width=9, joint='curve')
        e_ = vis[-1]; dr.ellipse((e_[0] - 16, e_[1] - 16, e_[0] + 16, e_[1] + 16), fill='white', outline=BLUE, width=7)
    put(base, im, W/2, 590, al)
    ts = wt('improve', 15)
    if t > ts - .1:
        put(base, badge("Improving ↑", 40, font='sb'), W/2 + 230, 400, al, popv(t, ts - .1))

def g_worth(base, t, a0, a1):
    k = enter(t, a0); out = 1 - eo((t - (a1 - .3)) / .3); al = k * out
    put(base, text_img("₹299", F('xb', 230)), W/2, 400, al, .9 + .1 * k)
    ts = wt('worth', 17)
    p = popv(t, ts - .1, .45)
    def stamp():
        w, h = 640, 150
        im = Image.new('RGBA', (w + 40, h + 40), (0,0,0,0)); dr = ImageDraw.Draw(im)
        dr.rounded_rectangle((20, 20, 20 + w, 20 + h), 26, outline=BLUE, width=10, fill=(255,255,255,235))
        tx = text_img("100% WORTH IT", F('xb', 72), fill=BLUE); im.alpha_composite(tx, ((im.width - tx.width) // 2, (im.height - tx.height) // 2))
        return im.rotate(-6, resample=Image.BICUBIC, expand=True)
    if t > ts - .1: put(base, cached('stamp', stamp), W/2, 700, al * clamp(p * 2), 1.6 - .6 * p)
    for j in range(5):
        pj = popv(t, a0 + .2 + j * .07, .4)
        put(base, icon('star', 70, (255, 184, 0)), W/2 + (j - 2) * 90, 860, al * clamp(pj * 2), pj)

def g_thanks(base, t, a0, a1):
    k = enter(t, a0)
    put(base, text_img("Thank You", F('xb', 110)), W/2, 330 - 30*(1-k), k)
    ts = wt('swaroop', 19)
    p = popv(t, ts - .1, .5)
    put(base, badge("Swaroop Sir & Team", 58), W/2, 470, clamp(p * 2), .6 + .4 * p)
    hp = popv(t, a0 + .2, .5) * (1 + .08 * math.sin(t * 8))
    put(base, icon('heart', 170, (255, 70, 95)), W/2, 690, clamp(hp * 2), hp)
    tt = wt('team', 19)
    put(base, text_img("AI Scratch to Pro  ·  Workshop", F('sb', 38), fill=(110,110,120)), W/2, 860, enter(t, tt - .2))

# full-screen overlay graphics (big keyword, reference style)
def g_full_kw(base, t, small, big, ts, te, y=1120):
    if t < ts - .05 or t > te: return
    p = popv(t, ts - .05, .4); out = 1 - eo((t - (te - .25)) / .25)
    if small: put(base, text_img(small, F('si', 92), fill=(255,255,255), shadow=(0,0,0,150)), W/2, y - 95, clamp(p*2) * out, .8 + .2 * p)
    put(base, text_img(big, F('xb', 150), fill=(205, 222, 255), glow=(70, 130, 255, 230), shadow=(0,0,0,120)), W/2, y + 40, clamp(p*2) * out, .6 + .4 * p)

G = []  # (t0, t1, fn)
def blk(a, b, fn): G.append((a, b, fn))
dev_t = wt('devendra', 0)
blk(seg_t0(0), dev_t, g_title)
blk(dev_t, seg_t1(0), g_profile)
blk(seg_t0(2), seg_t1(2), lambda b, t, a0, a1: g_price(b, t, a0, a1, 2))
blk(seg_t0(3), seg_t1(4), g_skills)
blk(seg_t0(5), seg_t1(5), g_flow)
blk(seg_t0(7), seg_t1(10), g_site1)
blk(seg_t0(11), seg_t1(13), g_site2)
blk(seg_t0(14), seg_t1(15), g_growth)
blk(seg_t0(17), seg_t1(17), g_worth)
blk(seg_t0(19), seg_t1(19), g_thanks)
FULLKW = [  # (seg, small, big, trigger word)
    (1, "chala", "WORTH", 'worth'),
    (6, "built", "2 WEBSITES", 'two'),
    (16, "refer to my", "FRIENDS", 'friends'),
    (18, "scratch to pro in", "₹299", 'scratch'),
]

# ---------------- captions ----------------
def draw_caption(base, t, mode):
    ch = None
    for c in CHUNKS:
        if c['t0'] <= t < c['t1']: ch = c; break
    if not ch: return
    full = mode == 'full'
    size = 66 if not full else 70
    f = F('b', size)
    parts = []
    for w in ch['words']:
        spoken = t >= w['t']
        if full:
            col = (LBLUE if w['hi'] else (255, 255, 255)) if spoken else (255, 255, 255)
            al = 1.0 if spoken else .55
        else:
            col = (BLUE if w['hi'] else INK) if spoken else GREY
            al = 1.0
        parts.append((w['w'], col, al, w['t']))
    sp = f.getlength(' ')
    widths = [f.getlength(p[0]) for p in parts]
    total = sum(widths) + sp * (len(parts) - 1)
    k = eo((t - ch['t0']) / .14)
    y = 1100 if not full else 1460
    x = W / 2 - total / 2
    for (wd, col, al, wt_), wi in zip(parts, widths):
        sc = 1 + .12 * (1 - eo((t - wt_) / .15)) if t >= wt_ else 1
        im = text_img(wd, f, fill=col, shadow=(0, 0, 0, 170) if full else None)
        put(base, im, x + wi / 2, y + 18 * (1 - k), al * k, sc)
        x += wi + sp

# ---------------- frame compositor ----------------
def seg_layout(sg, lt):
    """returns (src_box, dst_rect, radius) for speaker at local time lt within segment"""
    zoom = 1.0 if (sg['i'] % 2 == 0) else 1.12
    z = zoom
    fw, fh = W / z, H / z
    fx = clamp(FACE[0] - fw / 2, 0, W - fw); fy = clamp(FACE[1] - fh * .5, 0, H - fh)
    full = ((fx, fy, fx + fw, fy + fh), (0, 0, W, H), 0)
    card = (CARD_SRC, CARD, 44)
    cur = full if sg['mode'] == 'full' else card
    prev = segs[sg['i'] - 1]['mode'] if sg['i'] > 0 else sg['mode']
    if prev != sg['mode']:
        pv = card if sg['mode'] == 'full' else full
        k = eio(lt / .38)
        return tuple(tuple(lerp(a, b, k) for a, b in zip(pa, pb)) for pa, pb in zip(pv[:2], cur[:2])) + (lerp(pv[2], cur[2], k),)
    return cur

def compose(t, sg, src):
    lt = t - sg['t0']
    base = BG.copy()
    (sx0, sy0, sx1, sy1), (dx0, dy0, dx1, dy1), r = seg_layout(sg, lt)
    # subtle push-in on full mode
    dw, dh = int(dx1 - dx0), int(dy1 - dy0)
    crop = src.crop((int(sx0), int(sy0), int(sx1), int(sy1))).resize((dw, dh), Image.BILINEAR).convert('RGBA')
    if r > 0.5: crop.putalpha(rmask(dw, dh, int(r)))
    base.alpha_composite(crop, (int(dx0), int(dy0)))
    isfull = sg['mode'] == 'full'
    if isfull:
        # dark gradient at bottom for caption readability
        def vg():
            a = np.zeros((H, W), np.uint8); ys = np.arange(H)
            col = np.clip((ys - 1150) / 770, 0, 1) ** 1.4 * 150
            a[:] = col[:, None].astype(np.uint8)
            im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); im.putalpha(Image.fromarray(a)); return im
        tr = eio(lt / .38) if (sg['i'] > 0 and segs[sg['i'] - 1]['mode'] != 'full') else 1
        v = cached('vig', vg)
        if tr < 1: v = v.copy(); v.putalpha(v.getchannel('A').point(lambda q: int(q * tr)))
        base.alpha_composite(v)
        for si, sm, bg_, w_ in FULLKW:
            if si == sg['i']: g_full_kw(base, t, sm, bg_, wt(w_, si), sg['t1'])
    else:
        for a0, a1, fn in G:
            if a0 - .01 <= t < a1 + .01: fn(base, t, a0, a1)
    draw_caption(base, t, sg['mode'])
    # flash on hard mode change
    if sg['i'] > 0 and segs[sg['i'] - 1]['mode'] != sg['mode'] and lt < .12:
        fl = Image.new('RGBA', (W, H), (255, 255, 255, int(110 * (1 - lt / .12)))); base.alpha_composite(fl)
    return base.convert('RGB')

def reader(sg):
    cmd = ['ffmpeg', '-v', 'error', '-ss', f"{sg['s']:.3f}", '-i', CLIP[sg['clip']], '-t', f"{sg['n'] / FPS + .2:.3f}",
           '-vf', f"fps={FPS},scale={W}:{H}:flags=lanczos," + GRADE, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    last = None
    for _ in range(sg['n']):
        b = p.stdout.read(W * H * 3)
        if len(b) == W * H * 3: last = Image.frombytes('RGB', (W, H), b)
        yield last
    p.stdout.close(); p.kill()

if __name__ == '__main__':
    json.dump(dict(segs=segs, total=TOTAL, chunks=[dict(t0=c['t0'], t1=c['t1'], w=' '.join(w['w'] for w in c['words'])) for c in CHUNKS]),
              open(S + '/timeline.json', 'w'), indent=1, ensure_ascii=False)
    if PREVIEW:
        os.makedirs(S + '/prev', exist_ok=True)
        times = [float(x) for x in sys.argv[sys.argv.index('--preview') + 1].split(',')]
        for tt in times:
            sg = [s for s in segs if s['t0'] <= tt < s['t1']][0]
            fn = int(round((tt - sg['t0']) * FPS))
            fr = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f"{sg['s'] + fn / FPS:.3f}", '-i', CLIP[sg['clip']], '-frames:v', '1',
                                 '-vf', f"scale={W}:{H}:flags=lanczos," + GRADE, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
            compose(tt, sg, Image.frombytes('RGB', (W, H), fr)).save(f"{S}/prev/p_{tt:06.2f}.jpg", quality=88)
        sys.exit()
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', S + '/video_only.mp4'], stdin=subprocess.PIPE)
    import time; T0 = time.time()
    for sg in segs:
        for j, src in enumerate(reader(sg)):
            t = (sg['f0'] + j) / FPS
            out.stdin.write(compose(t, sg, src).tobytes())
        print(f"seg {sg['i']} done  {time.time() - T0:.0f}s", flush=True)
    out.stdin.close(); out.wait()
