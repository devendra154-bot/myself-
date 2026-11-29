import sys, os, math, json, subprocess, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gfxlib import *

SRC = U + '/92a9739f-Raspberry_pi_testing__._testing_electronics_trending.mp4'
DUR = 67.45
TOTAL = int(DUR * FPS)
VF = f"fps={FPS},scale={W}:{H}:flags=lanczos,eq=contrast=1.03:saturation=1.04,unsharp=5:5:0.4"

# ---------------- shots ----------------
# (t0, t1, mode, caption_y, card_src_y)  split = talking head in card (real room kept inside card)
SHOTS = [
    (0.00, 2.23, 'split', None, 150),
    (2.23, 5.70, 'full', 1500, None),
    (5.70, 8.68, 'split', None, 150),
    (8.68, 14.10, 'full', 1500, None),
    (14.10, 16.20, 'full', 1760, None),   # meme close-up: captions at the very bottom, below the face
    (16.20, 17.83, 'split', None, 170),
    (17.83, 39.37, 'full', 1500, None),
    (39.37, 47.90, 'full', 1560, None),
    (47.90, 52.80, 'full', 1560, None),
    (52.80, 58.97, 'split', None, 330),
    (58.97, DUR, 'full', None, None),     # existing ending title: untouched
]
def shot_at(t):
    for i, s in enumerate(SHOTS):
        if s[0] <= t < s[1]: return i, s
    return len(SHOTS) - 1, SHOTS[-1]

# ---------------- captions (Tanglish) by 2.5 s speech windows ----------------
CAPS = [
 (0.0, "*₹20,000* petti|*Raspberry* *Pi*|order chesaka"),
 (2.5, "first aa *parcel*|mana chethiki raagane|oka *tension*|start avthundi"),
 (5.0, "in case|*Raspberry* *Pi*|*ON* avvakapothe"),
 (7.5, "*₹20,000*!|first parcel raagane"),
 (10.0, "jagrathaga *parcel*|open chesi|Raspberry Pi ni"),
 (12.5, "bayatiki theesi|kaasepu *murisipothanu*|ika murisipoyaka"),
 (15.0, "idhi chaalu anukoni|next deenni *check*|cheyadaniki ready"),
 (17.5, "ee process lo|oka *memory* *card*"),
 (20.0, "theesukoni|*card* *drive* lo|place chesi"),
 (22.5, "*laptop* ki connect cheyali|kaavalsina *OS* ni"),
 (25.0, "*download* chesukoni|next adhe|memory card ni"),
 (27.5, "card drive nunchi|*remove* chesi|jagrathaga"),
 (30.0, "Raspberry Pi|*memory* *slot* lo|place cheyali"),
 (32.5, "ikkada kanipisthunna|mini *HDMI* converter ki"),
 (35.0, "*HDMI* cable connect chesi|Raspberry Pi ki|*power* *bank* tho"),
 (37.5, "power ichi|*TV* ni on cheyali"),
 (39.6, "*Alexa*, TV on!"),
 (42.5, "okkasari TV lo"),
 (45.0, "ee *screen* kanipisthe chaalu|mana Raspberry Pi *safe*!"),
 (47.5, "*AI*, *Robotics*, *IoT*|laanti pedda"),
 (50.0, "pedda *projects* ni|ee *terminal* lone|develop chesukovachu"),
 (52.5, "next eppudaina|ee Raspberry Pi lo|oka *basic*"),
 (55.0, "*project* ela build cheyalo|chesi chupistanu|*follow* me for"),
 (57.5, "more *technical* videos|thank you!"),
]
WIN_END = {39.6: 41.6, 42.5: 44.6, 57.5: 59.4}
WORDS, CHUNKS = [], []
for k, (ws, txt) in enumerate(CAPS):
    we = WIN_END.get(ws, CAPS[k + 1][0] if k + 1 < len(CAPS) else ws + 2.5)
    toks = [[(w.replace('*', ''), '*' in w) for w in ch.split()] for ch in txt.split('|')]
    tot = sum(len(w) + 2 for ch in toks for w, _ in ch); acc = 0
    for ch in toks:
        cw = []
        for w, hi in ch:
            d = dict(w=w, hi=hi, t=ws + (we - ws) * acc / tot - 0.03); acc += len(w) + 2
            WORDS.append(d); cw.append(d)
        CHUNKS.append(dict(words=cw, t0=cw[0]['t'], we=we))
for k, c in enumerate(CHUNKS):
    nxt = CHUNKS[k + 1]['t0'] if k + 1 < len(CHUNKS) else c['we']
    c['t1'] = min(nxt, c['we'] + 0.3)

def wt(word, after=0.0):
    for w in WORDS:
        if w['t'] >= after - 0.3 and w['w'].lower().strip(',.!') == word.lower(): return w['t']
    return after

# ---------------- extra icons ----------------
def icon2(kind, sz=120, col=BLUE):
    def mk():
        s = sz * 2; im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); dr = ImageDraw.Draw(im); c = col + (255,); wd = max(6, s // 14)
        if kind == 'power':
            dr.arc((s*.18, s*.2, s*.82, s*.84), -60, 240, fill=c, width=wd)
            dr.line((s*.5, s*.1, s*.5, s*.48), fill=c, width=wd)
        elif kind == 'battery':
            dr.rounded_rectangle((s*.12, s*.3, s*.82, s*.7), s*.06, outline=c, width=wd)
            dr.rectangle((s*.83, s*.42, s*.9, s*.58), fill=c)
        elif kind == 'sd':
            dr.polygon([(s*.25, s*.1), (s*.62, s*.1), (s*.78, s*.26), (s*.78, s*.9), (s*.25, s*.9)], outline=c, fill=None, width=wd)
            for k in range(4): dr.line((s*(.34+k*.1), s*.18, s*(.34+k*.1), s*.36), fill=c, width=wd//2+2)
        elif kind == 'box':
            dr.polygon([(s*.15, s*.35), (s*.5, s*.2), (s*.85, s*.35), (s*.85, s*.75), (s*.5, s*.9), (s*.15, s*.75)], outline=c, width=wd)
            dr.line((s*.15, s*.35, s*.5, s*.5, s*.85, s*.35), fill=c, width=wd); dr.line((s*.5, s*.5, s*.5, s*.9), fill=c, width=wd)
        elif kind == 'hdmi':
            dr.polygon([(s*.15, s*.3), (s*.85, s*.3), (s*.85, s*.55), (s*.72, s*.7), (s*.28, s*.7), (s*.15, s*.55)], outline=c, width=wd)
            dr.rectangle((s*.3, s*.42, s*.7, s*.5), fill=c); dr.line((s*.5, s*.7, s*.5, s*.95), fill=c, width=wd)
        elif kind == 'robot':
            dr.rounded_rectangle((s*.2, s*.3, s*.8, s*.8), s*.1, outline=c, width=wd)
            dr.ellipse((s*.33, s*.45, s*.45, s*.57), fill=c); dr.ellipse((s*.55, s*.45, s*.67, s*.57), fill=c)
            dr.line((s*.5, s*.3, s*.5, s*.14), fill=c, width=wd); dr.ellipse((s*.44, s*.06, s*.56, s*.18), fill=c)
            dr.line((s*.38, s*.68, s*.62, s*.68), fill=c, width=wd)
        elif kind == 'laptop':
            dr.rounded_rectangle((s*.2, s*.2, s*.8, s*.62), s*.04, outline=c, width=wd)
            dr.polygon([(s*.08, s*.72), (s*.92, s*.72), (s*.84, s*.64), (s*.16, s*.64)], fill=c)
        return im.resize((sz, sz), Image.LANCZOS)
    return cached(('icon2', kind, sz, col), mk)
def ic(kind, sz, col=BLUE):
    return icon2(kind, sz, col) if kind in ('power', 'battery', 'sd', 'box', 'hdmi', 'robot', 'laptop') else icon(kind, sz, col)

RED = (235, 64, 64)

def info_card(title, sub, kind, w=760, h=170):
    def mk():
        card, pad = shadow_card(w, h, r=32); im = card.copy()
        i_ = ic(kind, 104); im.alpha_composite(i_, (pad + 34, pad + (h - 104) // 2))
        im.alpha_composite(text_img(title, F('b', 46)), (pad + 165 - 40, pad + 34 - 40))
        im.alpha_composite(text_img(sub, F('si', 36), fill=BLUE), (pad + 165 - 40, pad + 98 - 40))
        return im
    return cached(('info', title, sub, kind, w, h), mk)

def fade_io(t, a0, a1, d=.3): return enter(t, a0, d) * (1 - eo((t - (a1 - d)) / d))

# ---------------- split-mode graphics ----------------
def g_intro(base, t, a0, a1):
    al = fade_io(t, a0, a1)
    k = enter(t, a0, .5)
    put(base, text_img("Raspberry Pi Testing", F('b', 80)), W/2, 230 - 30*(1-k), al)
    put(base, badge("Will it turn ON?", 50), W/2, 330 - 20*(1-k), al)
    p = popv(t, a0 + .25, .5)
    def mk():
        w, h = 620, 300
        card, pad = shadow_card(w, h, r=36); im = card.copy()
        im.alpha_composite(ic('chip', 170), (pad + 40, pad + 65))
        im.alpha_composite(text_img("₹20,000", F('xb', 96)), (pad + 235 - 40, pad + 70 - 40))
        im.alpha_composite(text_img("Raspberry Pi board", F('si', 40), fill=BLUE), (pad + 240 - 40, pad + 185 - 40))
        return im
    put(base, cached('intro_card', mk), W/2, 640 + 6 * math.sin(t * 3), al * clamp(p * 2), .6 + .4 * p)

def g_risk(base, t, a0, a1):
    al = fade_io(t, a0, a1)
    p = popv(t, a0 + .05, .5)
    put(base, step_label("What if it", "FAILS?"), W/2, 190, al)
    blink = .75 + .25 * math.sin(t * 10)
    put(base, ic('power', 230, RED), W/2, 450, al * clamp(p * 2) * blink, .6 + .4 * p)
    put(base, text_img("Won't turn ON?", F('xb', 78)), W/2, 650, al * enter(t, wt('on', a0) - .1))
    ts = wt('₹20,000', 7.0)
    if t > ts - .1:
        q = popv(t, ts - .1, .45); sh = 10 * math.sin(t * 40) * max(0, 1 - (t - ts) / .5)
        put(base, badge("₹20,000 at risk!", 56, fill=RED, font='xb'), W/2 + sh, 800, al * clamp(q * 2), .6 + .4 * q)

def g_steps(base, t, a0, a1):
    al = fade_io(t, a0, a1, .25)
    put(base, step_label("Testing", "STEPS"), W/2, 175, al)
    rows = [("Flash the OS", 'laptop'), ("Memory card → Pi", 'sd'), ("Connect HDMI", 'hdmi'), ("Power ON", 'power')]
    w, h = 820, 640
    card, pad = shadow_card(w, h, r=36); im = card.copy()
    for j, (lab, kd) in enumerate(rows):
        p = eo((t - a0 - .1 - j * .22) / .3)
        if p <= 0: continue
        y = pad + 50 + j * 145
        row = Image.new('RGBA', (w - 60, 120), (0, 0, 0, 0)); dr = ImageDraw.Draw(row)
        dr.rounded_rectangle((0, 0, w - 61, 119), 24, fill=(243, 246, 253))
        nb = badge(f"0{j+1}", 34, font='mono', padx=12, pady=4, r=6); row.alpha_composite(nb, (24, (120 - nb.height) // 2))
        row.alpha_composite(ic(kd, 76), (110, 22))
        row.alpha_composite(text_img(lab, F('b', 44)), (210 - 40, 34 - 40))
        row.putalpha(row.getchannel('A').point(lambda v: int(v * p)))
        im.alpha_composite(row, (pad + 30 + int(40 * (1 - p)), y))
    put(base, im, W/2, 560, al)

def g_next(base, t, a0, a1):
    al = fade_io(t, a0, a1)
    put(base, step_label("Next", "VIDEO"), W/2, 175, al)
    p = popv(t, a0 + .1, .5)
    def mk():
        w, h = 820, 330
        card, pad = shadow_card(w, h, r=36); im = card.copy()
        im.alpha_composite(ic('chip', 190), (pad + 40, pad + 70))
        im.alpha_composite(text_img("Basic Project", F('xb', 70)), (pad + 265 - 40, pad + 80 - 40))
        im.alpha_composite(text_img("on Raspberry Pi", F('si', 46), fill=BLUE), (pad + 268 - 40, pad + 175 - 40))
        return im
    put(base, cached('next_card', mk), W/2, 430, al * clamp(p * 2), .6 + .4 * p)
    tf = wt('follow', 54)
    if t > tf - .15:
        q = popv(t, tf - .15, .45)
        pulse = 1 + .04 * math.sin((t - tf) * 9)
        def btn():
            w, h = 560, 120
            im = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
            dr.rounded_rectangle((20, 20, 20 + w, 20 + h), 60, fill=BLUE + (255,))
            tx = text_img("+  Follow for more", F('xb', 52), fill=(255, 255, 255)); im.alpha_composite(tx, ((im.width - tx.width) // 2, (im.height - tx.height) // 2))
            return im
        put(base, cached('follow_btn', btn), W/2, 720, al * clamp(q * 2), (.6 + .4 * q) * pulse)
        tt = wt('technical', 56)
        put(base, text_img("Technical videos every week", F('sb', 36), fill=(110, 110, 120)), W/2, 840, al * enter(t, tt - .1))
        # tap pointer
        tp = (t - tf - .5) % 1.6
        if t > tf + .5:
            r = 30 + 60 * eo(tp / .6); a = max(0, 1 - tp / .6)
            dr = ImageDraw.Draw(base); cx, cy = W/2 + 200, 735
            dr.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 255, 255, int(220 * a * al)), width=6)

# ---------------- full-mode overlays ----------------
def pill_label(word, num):
    def mk():
        sl = step_label(word, num); w, h = sl.width - 40, sl.height - 30
        im = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        dr.rounded_rectangle((20, 20, 20 + w, 20 + h), h // 2, fill=(255, 255, 255, 240))
        im.alpha_composite(sl, ((im.width - sl.width) // 2, (im.height - sl.height) // 2))
        return im
    return cached(('pill', word, num), mk)

def top_label(base, t, a0, a1, word, num, title, sub, kind, y=230):
    al = fade_io(t, a0, a1)
    k = enter(t, a0, .45)
    put(base, pill_label(word, num), W/2, y - 20*(1-k), al)
    p = popv(t, a0 + .1, .5)
    put(base, info_card(title, sub, kind), W/2, y + 150, al * clamp(p * 2), .7 + .3 * p)

def g_parcel(base, t, a0, a1):
    top_label(base, t, a0, a1, "Parcel", "ARRIVED", "Order received", "₹20,000 Raspberry Pi", 'box', y=980)
    ts = wt('tension', a0)
    if t > ts - .1:
        q = popv(t, ts - .1, .4); sh = 8 * math.sin(t * 45) * max(0, 1 - (t - ts) / .6)
        put(base, badge("TENSION START!", 54, fill=RED, font='xb'), W/2 + sh, 1330, fade_io(t, a0, a1) * clamp(q * 2), .6 + .4 * q)

def g_unbox(base, t, a0, a1):
    top_label(base, t, a0, a1, "Parcel", "OPEN", "Careful unboxing", "kaasepu murisipothanu", 'box', y=980)
    ts = wt('murisipothanu', a0)
    if t > ts - .2:
        al = fade_io(t, a0, a1)
        for j in range(6):
            ph = (t - ts) * 1.2 + j / 6
            x = W/2 + math.cos(j * 1.05 + t) * 420; y = 1140 + math.sin(j * 1.7 + t * 1.3) * 60
            s = .5 + .5 * abs(math.sin(ph * 3))
            put(base, ic('star', 64, (255, 196, 0)), x, y, al * clamp((t - ts + .2) * 3), s)

def g_flash(base, t, a0, a1):
    top_label(base, t, a0, a1, "Step", "02", "Download & Flash OS", "Laptop → memory card", 'laptop')
    al = fade_io(t, a0, a1); f = eio((t - a0 - .6) / (a1 - a0 - 1.4))
    w, h = 700, 120
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    dr.rounded_rectangle((0, 0, w - 1, h - 1), 28, fill=(255, 255, 255, 235))
    dr.rounded_rectangle((30, 74, w - 30, 94), 10, fill=(225, 230, 242))
    dr.rounded_rectangle((30, 74, 30 + (w - 60) * max(f, .02), 94), 10, fill=BLUE)
    lab = "OS flashed ✓" if f >= 1 else f"Flashing OS…  {int(f * 100)}%"
    im.alpha_composite(text_img(lab, F('b', 34), fill=INK if f < 1 else BLUE), (30 - 40, 18 - 40))
    put(base, im, W/2, 600, al * enter(t, a0 + .4))

def g_alexa(base, t, a0, a1):
    al = fade_io(t, a0, a1)
    ts = wt('alexa', a0)
    p = popv(t, ts - .15, .5)
    def mk():
        w, h = 470, 170
        im = Image.new('RGBA', (w + 60, h + 90), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((30, 40, 30 + w, 40 + h), 50, fill=(0, 0, 0, 90))
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
        dr.rounded_rectangle((30, 30, 30 + w, 30 + h), 50, fill=(255, 255, 255, 255))
        dr.polygon([(90, 30 + h - 4), (70, 30 + h + 50), (150, 30 + h - 4)], fill=(255, 255, 255, 255))
        im.alpha_composite(text_img("“Alexa, TV on!”", F('xb', 56)), (60 - 40, 70 - 40))
        return im
    put(base, cached('alexa', mk), 760, 330, al * clamp(p * 2), .5 + .5 * p)
    # voice rings
    if t > ts:
        dr = ImageDraw.Draw(base)
        for j in range(3):
            ph = ((t - ts) * 1.4 + j / 3) % 1
            r = 40 + ph * 120
            dr.ellipse((960 - r, 520 - r, 960 + r, 520 + r), outline=BLUE + (int(200 * (1 - ph) * al),), width=5)

def g_safe(base, t, a0, a1):
    ts = wt('safe', a0)
    if t < ts - .1: return
    p = popv(t, ts - .1, .45); out = 1 - eo((t - (a1 - .25)) / .25)
    put(base, text_img("Raspberry Pi is", F('si', 84), fill=(255, 255, 255), shadow=(0, 0, 0, 170)), W/2, 1080, clamp(p * 2) * out, .8 + .2 * p)
    put(base, text_img("SAFE", F('xb', 190), fill=(205, 222, 255), glow=(70, 130, 255, 230), shadow=(0, 0, 0, 140)), W/2, 1230, clamp(p * 2) * out, .6 + .4 * p)
    put(base, check_icon(110), W/2 + 290, 1235, clamp(p * 2) * out, popv(t, ts + .1, .4))

def g_projects(base, t, a0, a1):
    al = fade_io(t, a0, a1)
    items = [("AI", 'nodes', wt('ai', 47)), ("Robotics", 'robot', wt('robotics', 47)), ("IoT", 'chip', wt('iot', 47))]
    for j, (lab, kd, ts) in enumerate(items):
        p = popv(t, ts - .1, .45)
        put(base, tile(lab, kd, 280, 280), W/2 + (j - 1) * 320, 1250 + 6 * math.sin(t * 2.5 + j), al * clamp(p * 2), .5 + .5 * p)
    tp = wt('projects', 49.5)
    if t > tp - .1:
        put(base, badge("Big projects on one terminal", 44, font='sb'), W/2, 1440, al * enter(t, tp - .1), popv(t, tp - .1))

BLOCKS = [  # (t0, t1, fn)
    (0.0, 2.23, g_intro), (5.70, 8.68, g_risk), (16.20, 17.83, g_steps), (52.80, 58.97, g_next),
    (2.23, 5.70, g_parcel), (8.68, 14.10, g_unbox),
    (17.83, 22.83, lambda b, t, a0, a1: top_label(b, t, a0, a1, "Step", "01", "Memory card", "→ card reader → laptop", 'sd')),
    (22.83, 27.80, g_flash),
    (27.80, 32.20, lambda b, t, a0, a1: top_label(b, t, a0, a1, "Step", "03", "Insert memory card", "into the Pi's SD slot", 'sd')),
    (32.20, 35.47, lambda b, t, a0, a1: top_label(b, t, a0, a1, "Step", "04", "Connect HDMI", "mini HDMI converter + cable", 'hdmi')),
    (35.47, 39.37, lambda b, t, a0, a1: top_label(b, t, a0, a1, "Step", "05", "Power ON", "via power bank", 'battery')),
    (39.37, 43.90, g_alexa), (43.90, 47.90, g_safe), (47.90, 52.80, g_projects),
]

# ---------------- captions ----------------
def draw_caption(base, t, mode, y):
    if y is None: return
    ch = next((c for c in CHUNKS if c['t0'] <= t < c['t1']), None)
    if not ch: return
    full = mode == 'full'
    f = F('b', 68 if not full else 70)
    sp = f.getlength(' ')
    parts = [(w['w'], w['hi'], w['t']) for w in ch['words']]
    widths = [f.getlength(p[0]) for p in parts]
    total = sum(widths) + sp * (len(parts) - 1)
    k = eo((t - ch['t0']) / .14)
    x = W / 2 - total / 2
    for (wd, hi, ts), wi in zip(parts, widths):
        spoken = t >= ts
        if full:
            col = (LBLUE if hi else (255, 255, 255)) if spoken else (255, 255, 255); al = 1 if spoken else .55
            im = text_img(wd, f, fill=col, stroke=3, sfill=(0, 0, 0), shadow=(0, 0, 0, 200))
        else:
            col = (BLUE if hi else INK) if spoken else GREY; al = 1
            im = text_img(wd, f, fill=col)
        sc = 1 + .12 * (1 - eo((t - ts) / .15)) if spoken else 1
        put(base, im, x + wi / 2, y + 18 * (1 - k), al * k, sc)
        x += wi + sp

# ---------------- compositor ----------------
CARD = (140, 1150, 940, 1990)
def layout(i, t):
    s = SHOTS[i]; full = ((0, 0, W, H), (0, 0, W, H), 0)
    if s[2] == 'full': cur = full
    else:
        cw = 1000; chh = cw * (CARD[3] - CARD[1]) / (CARD[2] - CARD[0]); y0 = s[4]
        cur = ((40, y0, 40 + cw, y0 + chh), CARD, 44)
    prev = SHOTS[i - 1][2] if i > 0 else s[2]
    lt = t - s[0]
    if prev != s[2] and lt < .38:
        k = eio(lt / .38)
        if s[2] == 'split': pv = full
        else:
            cw = 1000; chh = cw * (CARD[3] - CARD[1]) / (CARD[2] - CARD[0]); y0 = SHOTS[i - 1][4]
            pv = ((40, y0, 40 + cw, y0 + chh), CARD, 44)
        return tuple(tuple(lerp(a, b, k) for a, b in zip(pa, pb)) for pa, pb in zip(pv[:2], cur[:2])) + (lerp(pv[2], cur[2], k),)
    return cur

def compose(t, src):
    i, s = shot_at(t)
    (sx0, sy0, sx1, sy1), (dx0, dy0, dx1, dy1), r = layout(i, t)
    if s[2] == 'full' and r < .5 and dx1 - dx0 >= W - 1:
        base = src.convert('RGBA')
    else:
        base = BG.copy()
        dw, dh = int(dx1 - dx0), int(dy1 - dy0)
        crop = src.crop((int(sx0), int(sy0), int(sx1), int(sy1))).resize((dw, dh), Image.BILINEAR).convert('RGBA')
        if r > .5: crop.putalpha(rmask(dw, dh, int(r)))
        base.alpha_composite(crop, (int(dx0), int(dy0)))
    for a0, a1, fn in BLOCKS:
        if a0 - .01 <= t < a1 + .01: fn(base, t, a0, a1)
    cy = 1060 if s[2] == 'split' else s[3]
    draw_caption(base, t, s[2], cy)
    if i > 0 and SHOTS[i - 1][2] != s[2] and t - s[0] < .1:
        base.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(100 * (1 - (t - s[0]) / .1)))))
    return base.convert('RGB')

def frame_at(t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', SRC, '-frames:v', '1', '-vf', VF.replace(f'fps={FPS},', ''),
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return Image.frombytes('RGB', (W, H), raw)

if __name__ == '__main__':
    if '--preview' in sys.argv:
        os.makedirs(S + '/prev2', exist_ok=True)
        for tt in [float(x) for x in sys.argv[sys.argv.index('--preview') + 1].split(',')]:
            compose(tt, frame_at(tt)).save(f"{S}/prev2/p_{tt:06.2f}.jpg", quality=88)
        sys.exit()
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', SRC, '-vf', VF, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    out = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', S + '/rpi_video.mp4'], stdin=subprocess.PIPE)
    T0 = time.time(); n = 0
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        out.stdin.write(compose(n / FPS, Image.frombytes('RGB', (W, H), b)).tobytes()); n += 1
        if n % 300 == 0: print(n, f'{time.time() - T0:.0f}s', flush=True)
    out.stdin.close(); out.wait(); print('done', n)
