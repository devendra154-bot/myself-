"""Writes ../RECORDING_SCRIPT.md (what to read for each clip) from scenes.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import SCENES, PARTS
out = ["# 🎙️ Recording Script: API · AI · Claude (Tanglish, mee style lo)", "",
       "**How to record**",
       "- One clip per scene. Save each with the name shown (e.g. `01_hook.m4a`). Any format: m4a, mp3, wav, ogg.",
       "- Phone voice recorder is fine. Quiet room, phone ~15 cm from mouth, same spot for every clip.",
       "- Read the lines **in order**, with a small pause (½ second) between lines, so the animations sync to your sentences.",
       "- Mistake? Just record that scene again. Silence at start/end is trimmed automatically.",
       "- Say it your own way, the way you normally talk. Keep the **bold** words, because the animations pop on those words.",
       "- Put all 30 files in one folder and send them (or a zip).", ""]
for i, s in enumerate(SCENES):
    out.append(f"## `{i+1:02d}_{s['id']}`: {s['title']}" + (f"  · _{PARTS[s['part']]}_" if PARTS[s['part']] else ""))
    cues = sorted({c.strip(",. ") for c in [it["cue"] for it in s["items"]] + [n["cue"] for n in s.get("nodes", [])]}, key=len, reverse=True)
    for line, _ in s["lines"]:
        for c in cues:
            if c and c in line and f"**{c}" not in line: line = line.replace(c, f"**{c}**", 1)
        out.append(f"- {line}")
    out.append("")
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "RECORDING_SCRIPT.md"), "w").write("\n".join(out))
print("wrote RECORDING_SCRIPT.md")
