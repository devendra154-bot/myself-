"""Builds video.html (all scenes) + timeline.json from scenes.py and the voiceover timing files.
  python3 build_page.py <vo_dir> <work_dir> [first_scene] [last_scene]"""
import json, os, sys, html, re, wave, shutil, subprocess
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import SCENES, PARTS

HERE = os.path.dirname(os.path.abspath(__file__))
vo, work = sys.argv[1], sys.argv[2]
a = int(sys.argv[3]) if len(sys.argv) > 3 else 0
b = int(sys.argv[4]) if len(sys.argv) > 4 else len(SCENES) - 1
os.makedirs(work, exist_ok=True)
FPS, LEAD, TAIL = 30, 0.45, 0.65   # silence before / after each scene's voice
E = html.escape


def cue_time(align, cue, after=0.0):
    text = "".join(align["characters"]); st = align["character_start_times_seconds"]
    i = text.find(cue)
    if i < 0: i = text.lower().find(cue.lower())
    if i < 0:
        print(f"  ! cue not found: {cue!r}"); return after + 0.8
    return st[i]


def captions(align, scene_start):
    """Split voice into short caption chunks (~6 words) with start/end times."""
    chars, st = align["characters"], align["character_start_times_seconds"]
    out, cur, t0 = [], "", None
    for k, ch in enumerate(chars):
        if t0 is None and ch.strip(): t0 = st[k]
        cur += ch
        words = len(cur.split())
        if (ch in ".?!," and words >= 3) or (ch == " " and words >= 7) or k == len(chars) - 1:
            t1 = st[k + 1] if k + 1 < len(st) else st[k] + 0.4
            if cur.strip(): out.append([round(scene_start + t0, 2), round(scene_start + t1, 2), cur.strip()])
            cur, t0 = "", None
    return out


def item_html(s, it, t):
    d = f' data-t="{t:.2f}"'
    lay = s["layout"]
    if it.get("banner"): return f'<div class="banner pop"{d}>{E(it["t"])}</div>'
    if it.get("term"): return f'<div class="tline type"{d}>{E(it["t"])}</div>'
    if lay == "predict" and "p" in it:
        return f'<div class="bar pop"{d}><span class="w">{E(it["t"])}</span><span class="track"><i style="--p:{it["p"]}%"></i></span><span class="pc">{it["p"]}%</span></div>'
    if "h" in it:
        return f'<div class="card pop"{d}><div class="ic">{E(it.get("t",""))}</div><div class="h">{E(it["h"])}</div><div class="s">{E(it.get("s",""))}</div></div>' \
            if lay != "compare" else f'<div class="card pop"{d}><div class="h">{E(it["h"])}</div><div class="big">{E(it["t"])}</div><code>{E(it["s"])}</code></div>'
    cls = "big" if it.get("big") else ("bad" if it.get("bad") else ("good" if it.get("good") else ""))
    extra = ""
    if "n" in it: extra = f'<span class="num">{it["n"]}</span>'
    if "s" in it: return f'<div class="chip pop {cls}"{d}>{extra}<b>{E(it["t"])}</b><small>{E(it["s"])}</small></div>'
    return f'<div class="chip pop {cls}"{d}>{extra}{E(it["t"])}</div>'


def scene_html(i, s, align, start):
    t = lambda cue: cue_time(align, cue)
    lay, parts = s["layout"], []
    banners = [it for it in s["items"] if it.get("banner")]
    plain = [it for it in s["items"] if not it.get("banner")]
    head = f'<div class="title pop" data-t="0.05">{E(s["title"])}</div>'
    if s.get("sub"): head += f'<div class="sub pop" data-t="0.5">{E(s["sub"])}</div>'
    body = ""
    if lay == "flow":
        nodes = "".join(f'<div class="node pop" data-t="{t(n["cue"]):.2f}">{E(n["t"])}</div>' for n in s["nodes"])
        pk = "".join(f'<div class="packet {"fwd" if it["dir"]==">" else "back"}" data-t="{t(it["cue"]):.2f}" data-move="1.6">{E(it["t"])}</div>' for it in plain)
        body = f'<div class="flow"><div class="nodes">{nodes}</div><div class="lanes">{pk}</div></div>'
    elif lay in ("anatomy", "json", "codewalk"):
        hl = {}
        for it in plain:
            ln = it.get("hl", it.get("line"))
            if ln is not None: hl.setdefault(ln, []).append(t(it["cue"]))
        code = "".join(f'<div class="cl" data-hl="{",".join(f"{x:.2f}" for x in hl.get(k, []))}">{E(l) or "&nbsp;"}</div>' for k, l in enumerate(s["code"]))
        side = "".join(item_html(s, it, t(it["cue"])) for it in plain)
        body = f'<div class="codewrap"><div class="code pop" data-t="0.3"><div class="dots"><i></i><i></i><i></i></div>{code}</div><div class="side">{side}</div></div>'
    elif lay == "terminal":
        chips = "".join(item_html(s, it, t(it["cue"])) for it in plain if not it.get("term"))
        term = "".join(item_html(s, it, t(it["cue"])) for it in plain if it.get("term"))
        body = f'<div class="termwrap">{"<div class=side>"+chips+"</div>" if chips else ""}<div class="term pop" data-t="0.3"><div class="dots"><i></i><i></i><i></i></div>{term}</div></div>'
    elif lay == "network":
        body = '<div class="nn pop" data-t="0.2">' + nn_svg(t) + '</div><div class="row">' + "".join(item_html(s, it, t(it["cue"])) for it in plain) + "</div>"
    elif lay == "predict":
        bars = "".join(item_html(s, it, t(it["cue"])) for it in plain if "p" in it)
        rest = "".join(item_html(s, it, t(it["cue"])) for it in plain if "p" not in it)
        body = f'<div class="prompt pop" data-t="0.4">{E(s["prompt"])} <span class="caret">▍</span></div><div class="bars">{bars}</div><div class="row">{rest}</div>'
    else:
        h, brk = [], False
        for it in plain:
            if it.get("big") and not brk: h.append('<div style="flex-basis:100%;height:0"></div>'); brk = True
            h.append(item_html(s, it, t(it["cue"])))
        body = f'<div class="items">{"".join(h)}</div>'
    ban = "".join(item_html(s, it, t(it["cue"])) for it in banners)
    return f'<section class="scene L-{lay}" id="s{i}" data-start="{start:.3f}"><div class="part">{E(PARTS[s["part"]])}</div>{head}{body}{ban}</section>'


def nn_svg(t):
    layers = [3, 5, 5, 2]; W, H = 1100, 420; xs = [120 + k * (W - 240) / 3 for k in range(4)]
    pts = [[(xs[l], H / 2 + (j - (n - 1) / 2) * 78) for j in range(n)] for l, n in enumerate(layers)]
    lines = "".join(f'<line x1="{p[0]}" y1="{p[1]}" x2="{q[0]}" y2="{q[1]}"/>' for l in range(3) for p in pts[l] for q in pts[l + 1])
    circ = "".join(f'<circle class="n{l}" cx="{p[0]}" cy="{p[1]}" r="24"/>' for l in range(4) for p in pts[l])
    return f'<svg viewBox="0 0 {W} {H}"><g class="wires">{lines}</g>{circ}<circle class="pulse" r="10"/></svg>'


# ---------- timeline + audio ----------
timeline, caps, sections, t, wavs = [], [], [], 0.0, []
for i in range(a, b + 1):
    s = SCENES[i]; base = f"{vo}/{i:02d}_{s['id']}"
    align = json.load(open(base + ".json"))
    audio = f"{vo}/{align['audio']}"
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]))
    length = LEAD + dur + TAIL
    shifted = {**align, "character_start_times_seconds": [x + LEAD for x in align["character_start_times_seconds"]]}
    sections.append(scene_html(i, s, shifted, t))
    caps += captions(shifted, t)
    timeline.append({"i": i, "id": s["id"], "start": round(t, 3), "len": round(length, 3), "audio": audio, "lead": LEAD})
    t += length
total = t

# mixed voice track (44.1k mono) + per-frame loudness for the host avatar ring
sr = 44100; track = np.zeros(int(total * sr) + sr, dtype=np.float32)
for sc in timeline:
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", sc["audio"], "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"])
    x = np.frombuffer(raw, dtype=np.float32); o = int((sc["start"] + LEAD) * sr)
    track[o:o + len(x)] += x
track = track[:int(total * sr)]
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", f"{work}/voice.wav"], input=track.tobytes(), check=True)
hop = sr // FPS; n = len(track) // hop
rms = np.sqrt((track[:n * hop].reshape(n, hop) ** 2).mean(1)); rms = np.clip(rms / (rms.max() + 1e-9) * 1.6, 0, 1)
level = np.convolve(rms, np.ones(3) / 3, "same").round(3).tolist()

shutil.copytree(f"{HERE}/fonts", f"{work}/fonts", dirs_exist_ok=True)
shutil.copy(f"{HERE}/host.png", f"{work}/host.png")
data = {"total": round(total, 3), "fps": FPS, "scenes": timeline, "caps": caps, "level": level}
page = open(f"{HERE}/template.html").read().replace("<!--SCENES-->", "\n".join(sections)).replace("/*DATA*/", "window.DATA=" + json.dumps(data, ensure_ascii=False) + ";")
open(f"{work}/video.html", "w").write(page)
json.dump({k: v for k, v in data.items() if k != "level"}, open(f"{work}/timeline.json", "w"), ensure_ascii=False, indent=1)
# YouTube subtitles
def ts(x): return f"{int(x//3600):02d}:{int(x%3600//60):02d}:{int(x%60):02d},{int(x*1000%1000):03d}"
open(f"{work}/subtitles_te.srt", "w").write("\n".join(f"{k+1}\n{ts(c[0])} --> {ts(c[1])}\n{c[2]}\n" for k, c in enumerate(caps)))
print(f"scenes {a}-{b}: {total:.1f}s ({total/60:.1f} min), {len(caps)} captions")
