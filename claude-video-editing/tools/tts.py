# ElevenLabs v3, one request per scene; character timings give beat + caption cues. Cached per scene.
import json,os,sys,base64,subprocess,hashlib,urllib.request
from concurrent.futures import ThreadPoolExecutor
from script import S
W=sys.argv[1]; ONLY=sys.argv[2:] ; os.makedirs(W+'/a',exist_ok=True)
VOICE="FZkK3TvQ0pjyDmT8fzIW"  # Bunty - Punchy, Crisp and Reel King
for sid,_,bs in S:
    for a,b in bs: assert a.count('|')==b.count('|'),(sid,a)
def chunks(bs):
    out=[];cur=[]
    for j,(a,_) in enumerate(bs):
        if cur and sum(len(bs[k][0]) for k in cur)+len(a)>300: out.append(cur);cur=[]
        cur.append(j)
    return out+[cur]
def ok(al):
    d=al['character_end_times_seconds'][-1]; return 8<len(al['characters'])/max(d,.01)<21
def gen(job):
    sid,k,texts=job; text="[excited] "+" ".join(t.replace('|','') for t in texts)
    f=f"{W}/a/{sid}_{k}_{hashlib.md5(text.encode()).hexdigest()[:8]}"
    for n in range(3):
        if not os.path.exists(f+'.json'):
            r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
              json.dumps(dict(text=text,model_id="eleven_v3",language_code="te",voice_settings=dict(stability=0.5,similarity_boost=0.8))).encode(),{'content-type':'application/json','xi-api-key':'proxy'})
            try: d=json.load(urllib.request.urlopen(r,timeout=170))
            except urllib.error.HTTPError as e: print(sid,e.code,e.read()[:300]); raise
            open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64'])); json.dump(d['alignment'],open(f+'.json','w'))
        al=json.load(open(f+'.json'))
        if ok(al): return sid,k,f,al,n
        print('retry',sid,k); os.remove(f+'.json')
    raise SystemExit(f'bad audio {sid} {k}')
def main():
    import soundfile as sf, numpy as np
    jobs=[(sid,k,[bs[j][0] for j in c]) for sid,_,bs in S if not ONLY or sid in ONLY for k,c in enumerate(chunks(bs))]
    res={(r[0],r[1]):r for r in ThreadPoolExecutor(3).map(gen,jobs)}
    if ONLY: return
    SR=48000; voice=[]; t=0; out=[]
    def pad(sec):
        nonlocal t; voice.append(np.zeros(int(sec*SR),'float32')); t+=int(sec*SR)/SR
    for si,(sid,title,bs) in enumerate(S):
        st=t; pad(.25 if si==0 else 1.0); beats=[]; caps=[]
        for k,c in enumerate(chunks(bs)):
            _,_,f,al,_=res[(sid,k)]
            subprocess.run(["ffmpeg","-y","-v","error","-i",f+".mp3","-ar",str(SR),"-ac","1",f+".wav"],check=True)
            x=sf.read(f+".wav",dtype='float32')[0]
            loud=np.where(np.abs(x)>.012)[0]; lo=max(0,loud[0]/SR-.05); hi=min(len(x)/SR,loud[-1]/SR+.12)
            A=al['character_start_times_seconds']; p=len("[excited] ")
            for j in c:
                parts=bs[j][0].split('|'); cp=bs[j][1].split('|'); times=[]
                for q in parts:
                    lead=len(q)-len(q.lstrip()); times.append(max(0,A[min(p+lead,len(A)-1)]-lo)+t); p+=len(q)
                p+=1; beats.append(round(times[0],3))
                caps+= [[round(a,3),b] for a,b in zip(times,cp)]
            y=x[int(lo*SR):int(hi*SR)]; voice.append(y); t+=len(y)/SR
            for z in caps: z[2:]=[] 
            end=t; pad(.3)
        for a,b in zip(caps,caps[1:]+[[end+.25]]): a.append(round(b[0],3))
        pad(.35 if si<len(S)-1 else 4)
        out.append(dict(id=sid,title=title,start=round(st,3),end=round(t,3),beats=beats+[round(end,3)],caps=caps))
    sf.write(W+'/voice.wav',np.concatenate(voice),SR); json.dump(out,open(W+'/timing.json','w'))
    for o in out:
        for p,q in zip(o['caps'],o['caps'][1:]):
            if p[2]-p[0]<1.1 and abs(p[2]-q[0])<.05 and q[2]-q[0]>2: p[2]=q[0]=p[0]+1.1
    json.dump(out,open(W+'/timing.json','w'))
    print('total',round(t,1)); [print(o['id'],o['start'],[round(b-o['start'],1) for b in o['beats']]) for o in out]
if __name__=='__main__': main()
