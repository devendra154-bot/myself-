# Mix voice + subtle transition SFX (whooshes on scene changes, soft pops on hook chips)
import json,subprocess
T=json.load(open('timeline.json')); L=[l['start'] for l in T['lines']]
W=lambda i,k:[w for w in T['words'] if w['line']==i][k]['s']
sr=48000
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','anoisesrc=color=pink:duration=0.7:sample_rate=48000',
  '-af','highpass=f=300,lowpass=f=5000,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.25,volume=0.5','audio/whoosh.wav'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','sine=f=740:duration=0.12:sample_rate=48000',
  '-af','afade=t=out:d=0.12:curve=exp,volume=0.35','audio/pop.wav'],check=True)
wh=[W(1,1)+0.05, W(2,5)-0.55, W(3,4)-0.45, W(4,4)-0.55, W(5,6)-0.6, L[6]-0.4, L[7]-0.5]
pops=[W(0,k)-0.03 for k in (0,1,3,5)]+[W(0,6)]
ins=['-i','audio/voice.wav']; fl=[]; n=1
for t in wh: ins+=['-i','audio/whoosh.wav']; fl.append(f'[{n}]adelay={int(t*1000)}|{int(t*1000)},volume=1.3[s{n}]'); n+=1
for t in pops: ins+=['-i','audio/pop.wav']; fl.append(f'[{n}]adelay={int(t*1000)}|{int(t*1000)},volume=2.2[s{n}]'); n+=1
fl.append(''.join(f'[s{i}]' for i in range(1,n))+f'amix=inputs={n-1}:normalize=0,volume=0.45[fx]')
fl.append(f'[0][fx]amix=inputs=2:normalize=0,alimiter=limit=0.89[out]')
subprocess.run(['ffmpeg','-v','error','-y',*ins,'-filter_complex',';'.join(fl),'-map','[out]','-ar','48000','audio/mix.wav'],check=True)
print('whoosh at',[round(x,2) for x in wh])
