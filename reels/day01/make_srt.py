# Caption chunks exactly as shown in the video -> captions.srt + script-timed.txt
import json
T=json.load(open('timeline.json')); W=T['words']
chunks=[];cur=[]
for i,w in enumerate(W):
    cur.append(w); chars=sum(len(x['w'])+1 for x in cur); nx=W[i+1] if i+1<len(W) else None
    if w.get('end') or len(cur)>=3 or chars>15 or (nx and nx['line']!=w['line']): chunks.append(cur); cur=[]
if cur: chunks.append(cur)
def ts(t,srt=True):
    m,s=divmod(t,60); return f"00:{int(m):02d}:{int(s):02d},{int(round((s%1)*1000)):03d}" if srt else f"{int(m)}:{s:05.2f}"
srt=[];txt=["DAY 01 – AI vs ML vs DL vs GenAI","Exact caption timings (match the video)",""]
for n,c in enumerate(chunks):
    s=c[0]['s']-0.04; nxt=chunks[n+1][0]['s']-0.04 if n+1<len(chunks) else T['total']; e=min(nxt,c[-1]['e']+0.55)
    text=' '.join(w['w'] for w in c)
    srt+= [str(n+1),f"{ts(s)} --> {ts(e)}",text,""]
    txt.append(f"{ts(max(s,0),False)} – {ts(e,False)}   {text}")
open('captions.srt','w').write('\n'.join(srt)); open('script-timed.txt','w').write('\n'.join(txt)+'\n')
print('\n'.join(txt))
