import subprocess, numpy as np, wave, sys, os
sys.argv = ['x']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import edit as E
SR = 48000
S = E.S

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
SRC = {c: load(p) for c, p in E.CLIP.items()}
N = int(E.TOTAL / E.FPS * SR) + SR
voice = np.zeros(N, np.float32)
fade = int(.012 * SR)
for sg in E.segs:
    a = int(sg['s'] * SR); n = int(sg['n'] / E.FPS * SR)
    x = SRC[sg['clip']][a:a + n].copy()
    if len(x) < n: x = np.pad(x, (0, n - len(x)))
    x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    o = int(sg['t0'] * SR); voice[o:o + n] += x

def wr(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
wr(S + '/voice_raw.wav', voice)

rng = np.random.default_rng(3)
sfx = np.zeros(N, np.float32)
def add(t, y, g):
    o = int(t * SR)
    if o < 0: y = y[-o:]; o = 0
    sfx[o:o + len(y)] += (y * g)[:max(0, N - o)]
def whoosh(d=.42):
    n = int(d * SR); noise = rng.standard_normal(n).astype(np.float32)
    # moving band-pass via one-pole filters with sweeping coefficient
    out = np.zeros(n, np.float32); lp = 0; lp2 = 0
    for i in range(n):
        f = 300 + 3500 * np.sin(np.pi * i / n) ** 2
        a = 1 - np.exp(-2 * np.pi * f / SR)
        lp += a * (noise[i] - lp); lp2 += a * .5 * (lp - lp2); out[i] = lp - lp2
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    return out * env / (np.abs(out).max() + 1e-6)
def pop(f0=900, f1=420, d=.07):
    t = np.linspace(0, d, int(d * SR)); f = np.linspace(f0, f1, len(t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45)
def ding(f=1320, d=.35):
    t = np.linspace(0, d, int(d * SR))
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 12)

W1 = whoosh()
# whoosh on mode changes and graphic block entrances
for sg in E.segs[1:]:
    if E.segs[sg['i'] - 1]['mode'] != sg['mode']: add(sg['t0'] - .18, W1, .22)
for a0, a1, fn in E.G:
    add(a0 - .12, W1, .14)
# pops on popping elements
pops = [E.wt(w, s) for w, s in [('video', 3), ('carousels', 3), ('website', 3), ('pamphlet', 4), ('calling', 5), ('automations', 5), ('n8n', 5),
                                ('quizzes', 8), ('handwritten', 9), ('flashcards', 10), ('visual', 10), ('mind', 10), ('suitable', 12), ('improve', 15), ('swaroop', 19)]]
for t in pops: add(t - .1, pop(), .16)
for si, sm, big, w in E.FULLKW: add(E.wt(w, si) - .05, ding(), .10); add(E.wt(w, si) - .05, pop(600, 200, .12), .2)
add(E.wt('worth', 17) - .1, pop(500, 120, .18), .35)
for j in range(5): add(E.segs[0]['t0'] + .15 + j * .08, pop(1100 + j * 120, 700, .05), .07)
wr(S + '/sfx.wav', sfx)

# soft music bed: slow pad chords (I–V–vi–IV in C) with gentle pluck
T = np.arange(N) / SR
bed = np.zeros(N, np.float32)
chords = [[261.6, 329.6, 392.0], [196.0, 246.9, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 349.2]]
bar = 2.4
for k in range(int(N / SR / bar) + 1):
    ch = chords[k % 4]; o = int(k * bar * SR); n = int(bar * SR * 1.25)
    tt = np.arange(n) / SR
    env = np.minimum(tt / .6, 1) * np.exp(-tt * .5)
    y = sum(np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * f * 2 * tt) for f in ch) * env / 4
    for q in range(4):  # pluck arpeggio
        po = int(q * bar / 4 * SR); pt = tt[:n - po]
        y[po:] += .35 * np.sin(2 * np.pi * ch[q % 3] * 2 * pt) * np.exp(-pt * 6)
    end = min(N, o + n); bed[o:end] += y[:end - o]
bed /= np.abs(bed).max() + 1e-6
fin = int(1.0 * SR); bed[:fin] *= np.linspace(0, 1, fin)
L = int(E.TOTAL / E.FPS * SR); bed[L - 2 * SR:L] *= np.linspace(1, 0, 2 * SR); bed[L:] = 0
wr(S + '/bed.wav', bed)
print('ok', L / SR)
