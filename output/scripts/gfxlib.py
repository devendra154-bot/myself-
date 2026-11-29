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

def enter(t, ts, dur=0.45): return eo((t - ts) / dur)
def popv(t, ts, dur=0.4): return back((t - ts) / dur)
def g_full_kw(base, t, small, big, ts, te, y=1120):
    if t < ts - .05 or t > te: return
    p = popv(t, ts - .05, .4); out = 1 - eo((t - (te - .25)) / .25)
    if small: put(base, text_img(small, F('si', 92), fill=(255,255,255), shadow=(0,0,0,150)), W/2, y - 95, clamp(p*2) * out, .8 + .2 * p)
    put(base, text_img(big, F('xb', 150), fill=(205, 222, 255), glow=(70, 130, 255, 230), shadow=(0,0,0,120)), W/2, y + 40, clamp(p*2) * out, .6 + .4 * p)

