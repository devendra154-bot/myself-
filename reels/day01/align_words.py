# Real word timestamps for each voice clip (faster-whisper, caption text as prompt) -> audio/words.json
import json,subprocess,re,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8")
L=json.load(open('lines.json'))
norm=lambda w: re.sub(r"[^a-z0-9]","",w.lower())
def load(f):
    raw=subprocess.run(["ffmpeg","-v","error","-i",f,"-f","s16le","-ac","1","-ar","16000","-"],capture_output=True).stdout
    return np.frombuffer(raw,np.int16).astype(np.float32)/32768
out={}
for i,l in enumerate(L):
    cap=l["cap"].split(); a=load(f"audio/t{i}.wav"); best=None
    for kw in [dict(),dict(beam_size=8),dict(temperature=0.2),dict(beam_size=8,vad_filter=False,condition_on_previous_text=False,temperature=0.4)]:
        segs,_=m.transcribe(a,language="en",word_timestamps=True,initial_prompt=l["cap"],**kw)
        ws=[(w.word.strip(),float(w.start),float(w.end)) for s in segs for w in s.words]
        score=sum(norm(x[0])==norm(c) for x,c in zip(ws,cap))
        if best is None or score>best[0]: best=(score,ws)
        if len(ws)==len(cap) and score>=len(cap)-1: break
    score,ws=best
    ok=len(ws)==len(cap) and score>=len(cap)-2
    print(i,"OK" if ok else "FAIL",score,"/",len(cap),[w[0] for w in ws])
    if ok: out[i]=[{"w":c,"s":round(x[1],3),"e":round(x[2],3)} for x,c in zip(ws,cap)]
json.dump(out,open("audio/words.json","w"))
