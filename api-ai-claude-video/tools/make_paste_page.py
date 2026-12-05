"""Writes ../ELEVENLABS_PASTE.txt and ../paste/index.html: the voice text per scene, ready to copy-paste into ElevenLabs."""
import os, sys, json, html
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from scenes import SCENES, PARTS
rows = [{"n": f"{i+1:02d}", "file": f"{i+1:02d}_{s['id']}.mp3", "title": s["title"], "part": PARTS[s["part"]],
         "text": " ".join(c for c, _ in s["lines"])} for i, s in enumerate(SCENES)]
total = sum(len(r["text"]) for r in rows)
txt = [f"ELEVENLABS PASTE TEXT: API · AI · Claude video ({len(rows)} scenes, {total} characters total)", ""]
for r in rows:
    txt += [f"===== {r['file']}  ({len(r['text'])} chars) =====", r["text"], ""]
open(os.path.join(HERE, "..", "ELEVENLABS_PASTE.txt"), "w").write("\n".join(txt))
os.makedirs(os.path.join(HERE, "..", "paste"), exist_ok=True)
page = open(os.path.join(HERE, "paste_template.html")).read()
page = page.replace("/*ROWS*/", json.dumps(rows, ensure_ascii=False).replace("</", "<\\/")).replace("{TOTAL}", f"{total:,}").replace("{COUNT}", str(len(rows)))
open(os.path.join(HERE, "..", "paste", "index.html"), "w").write(page)
print(f"{len(rows)} scenes, {total} chars")
