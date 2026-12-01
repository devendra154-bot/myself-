# Voice clips (audio/t*.wav) + captions (lines.json "cap") -> timeline.json + audio/voice.wav
# Word timing: phrases split at punctuation are snapped to detected pauses; words inside a phrase share time by length.
import json,subprocess,re
LINES=json.load(open('lines.json'))
LEAD,GAP,TAIL=0.15,0.3,1.4
def dur(f): return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout)
def silences(f):
    out=subprocess.run(["ffmpeg","-i",f,"-af","silencedetect=n=-38dB:d=0.08","-f","null","-"],capture_output=True,text=True).stderr
    s=[float(x) for x in re.findall(r"silence_start: ([\d.]+)",out)]; e=[float(x) for x in re.findall(r"silence_end: ([\d.]+)",out)]
    return list(zip(s,e))
wlen=lambda w: len(w.strip(",.:?"))+1.5
ALIGN=json.load(open('audio/words.json')) if __import__('os').path.exists('audio/words.json') else {}
t=LEAD; lines=[]; words=[]
for i,l in enumerate(LINES):
    f=f"audio/t{i}.wav"; d=dur(f); sil=silences(f)
    phrases=[p.split() for p in re.findall(r"[^,.:?]+[,.:?]*",l["cap"]) if p.strip()]
    tot=sum(wlen(w) for p in phrases for w in p)
    # expected boundaries (proportional), snapped to nearest unused pause within 0.7s
    segs=[]; acc=0; start=0.0; used=set()
    for k,p in enumerate(phrases):
        acc+=sum(wlen(w) for w in p)
        if k==len(phrases)-1: segs.append((start,d)); break
        exp=d*acc/tot
        cand=[(abs((a+b)/2-exp),j) for j,(a,b) in enumerate(sil) if j not in used and a>start]
        if cand and min(cand)[0]<0.7:
            j=min(cand)[1]; used.add(j); a,b=sil[j]; segs.append((start,a)); start=b
        else:
            segs.append((start,exp)); start=exp
    lines.append({"start":round(t,3),"dur":round(d,3)})
    if str(i) in ALIGN:  # measured word timestamps (align_words.py)
        aw=ALIGN[str(i)]; ends={k for k,w in enumerate(aw) if re.search(r'[,.:?]$',w['w'])}|{len(aw)-1}
        for k,w in enumerate(aw):
            e=aw[k+1]['s'] if k+1<len(aw) and k not in ends else w['e']
            words.append({"w":w['w'],"s":round(t+w['s'],3),"e":round(t+max(e,w['s']+0.12),3),"line":i,**({"end":True} if k in ends else {})})
        t+=d+GAP; continue
    for p,(a,b) in zip(phrases,segs):
        pt=sum(wlen(w) for w in p); c=a
        for w in p:
            e=c+(b-a)*wlen(w)/pt; words.append({"w":w,"s":round(t+c,3),"e":round(t+e,3),"line":i}); c=e
        words[-1]["end"]=True
    t+=d+GAP
total=round(t-GAP+TAIL,3)
json.dump({"lines":lines,"words":words,"total":total},open("timeline.json","w"))
print(total,[l["start"] for l in lines])
inputs=[];flt=[]
for i,l in enumerate(lines):
    inputs+=["-i",f"audio/t{i}.wav"]; ms=int(l["start"]*1000); flt.append(f"[{i}]adelay={ms}|{ms}[a{i}]")
flt.append("".join(f"[a{i}]" for i in range(len(lines)))+f"amix=inputs={len(lines)}:normalize=0,apad,atrim=0:{total},loudnorm=I=-14:TP=-1.5:LRA=11[out]")
subprocess.run(["ffmpeg","-v","error","-y",*inputs,"-filter_complex",";".join(flt),"-map","[out]","-ar","48000","audio/voice.wav"],check=True)
