# soft generated music bed + voice mix, subtitles and YouTube text
import json,sys,numpy as np,soundfile as sf,subprocess,os
W,OUT=sys.argv[1:3]; D=json.load(open(W+'/timing.json')); SR=48000; tot=D[-1]['end']; n=int(tot*SR)
bar=60/84*4; prog=[[45,52,57,60,64],[41,48,57,60,65],[48,55,60,64,67],[43,50,59,62,67]]; hz=lambda m:440*2**((m-69)/12)
L=int(bar*4*SR); loop=np.zeros(L+SR*4)
for b,ch in enumerate(prog):
    s=int(b*bar*SR); t=np.arange(int((bar+1.2)*SR))/SR; e=np.minimum(1,t/.7)*np.clip((bar+1.2-t)/1.2,0,1)
    for m in ch: loop[s:s+len(t)]+=.05*e*(np.sin(2*np.pi*hz(m)*t)+.25*np.sin(2*np.pi*hz(m)*2.003*t))
    for k in range(8):
        q=s+int(k*bar/8*SR); t2=np.arange(int(1.1*SR))/SR; f=hz(ch[[2,3,4,3,2,4,3,4][k]]+12); loop[q:q+len(t2)]+=.07*np.exp(-t2*5)*np.minimum(1,t2/.006)*(np.sin(2*np.pi*f*t2)+.2*np.sin(4*np.pi*f*t2))
loop[:SR*4]+=loop[L:]; m=np.tile(loop[:L],int(n/L)+1)[:n]
m*=np.minimum(1,np.arange(n)/SR/1.5)*np.clip((tot-np.arange(n)/SR)/3,0,1)
for s in D[1:]:  # quiet page-turn swish at each chapter
    i=int(s['start']*SR); t=np.arange(int(.45*SR))/SR; x=np.random.default_rng(1).normal(size=len(t)); x=np.convolve(x,np.ones(12)/12,'same'); m[i:i+len(t)]+=x*.35*np.sin(np.pi*t/.45)**2
sf.write(W+'/music.wav',m/np.abs(m).max()*.5,SR)
subprocess.run(["ffmpeg","-y","-v","error","-i",W+"/voice.wav","-i",W+"/music.wav","-filter_complex","[0]highpass=f=75,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7,aresample=48000,asplit[v][k];[1]volume=-17dB[m];[m][k]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=400[d];[v][d]amix=2:normalize=0:duration=longest,alimiter=limit=0.84:level=0,aformat=channel_layouts=stereo","-t",str(tot),"-ar","48000",W+"/mix.wav"],check=True)
f=lambda t:"%02d:%02d:%02d,%03d"%(t//3600,t//60%60,t%60,t*1000%1000)
c=[c for s in D for c in s['caps']]; os.makedirs(OUT,exist_ok=True)
open(OUT+'/captions-tanglish.srt','w').write("\n".join(f"{i+1}\n{f(a)} --> {f(b)}\n{x}\n" for i,(a,x,b) in enumerate(c)))
ch="\n".join(f"{int(s['start'])//60}:{int(s['start'])%60:02d} - {s['title']}" for s in D)
open(OUT+'/youtube-details.txt','w').write(f"""TITLE
Claude tho Video Editing in Telugu | AI Video Editing Step by Step + Earning Guide

DESCRIPTION
Claude Code tho video editing ela cheyali? Oke example: Kiran anna bike shop. 12 minutes raw video nunchi 60 seconds reel varaku: tools, setup, recording, prompt, cuts, captions, motion graphics, sound, review. Tarvata earning ela start cheyali, price, client rules.

TIMESTAMPS
{ch}

Mee first video deni gurinchi? Comment lo raayandi!

Income guarantee ledu: mee skill, clients, quality meeda untundi.
Tools and plans can change. Check official sites before installing.
Not affiliated with Anthropic. AI-generated voiceover and graphics.

#ClaudeAI #AIVideoEditing #TeluguTech #ClaudeCode #AITelugu
""")
