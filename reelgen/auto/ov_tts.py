#!/usr/bin/env python3
"""Free local voice with OmniVoice (k2-fsa). Usage: ov_tts.py OUT.wav TEXT
Env: OV_VOICE  voice design attributes (default: energetic young male)
     OV_REF    optional reference clip / saved prompt (.pt) of the OWNER's own voice to clone
     OV_SPEED  speaking speed (default 1.12 = energetic)"""
import os, sys, torch, soundfile as sf
from omnivoice import OmniVoice
out, text = sys.argv[1], sys.argv[2]
m = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cuda:0" if torch.cuda.is_available() else "cpu",
                              dtype=torch.float16 if torch.cuda.is_available() else torch.float32)
kw = {"text": text, "speed": float(os.environ.get("OV_SPEED", "1.12"))}
ref = os.environ.get("OV_REF")
if ref and ref.endswith(".pt"):
    from omnivoice import VoiceClonePrompt
    kw["voice_clone_prompt"] = VoiceClonePrompt.load(ref)
elif ref:
    kw["ref_audio"] = ref
else:
    kw["instruct"] = os.environ.get("OV_VOICE", "male, young adult, high pitch")
sf.write(out, m.generate(**kw)[0], 24000)
