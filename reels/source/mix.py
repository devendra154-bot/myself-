import json,subprocess,sys,numpy as np
SR=48000
def load(p,extra=[]):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',p,*extra,'-f','f32le','-ac','2','-ar',str(SR),'-'])
    return np.frombuffer(raw,np.float32).reshape(-1,2).copy()
SFX_GAIN={'whoosh':.55,'pop':.5,'pop2':.55,'ding':.45,'error':.45,'type':.35,'riser':.5,'swipe':.5,'tick':.5,'impact':.6}
cache={}
def sfx(n):
    if n not in cache:
        a=load(f'sfx/{n}.mp3',['-af','silenceremove=start_periods=1:start_threshold=-45dB,afade=t=out:st=0.9:d=0.4' if n not in('riser','impact','type') else 'silenceremove=start_periods=1:start_threshold=-45dB'])
        if n=='type': a=a[:int(SR*0.8)]
        pk=np.abs(a).max() or 1; cache[n]=a/pk*0.5
    return cache[n]
for reel in (sys.argv[1:] or ['reel1','reel2','reel3','reel4','reel5']):
    info=json.load(open(f'out/{reel}_cues.json')); total=info['total']
    N=int(total*SR)+SR; track=np.zeros((N,2),np.float32)
    last={}
    for c in sorted(info['cues'],key=lambda c:c['t']):
        n=c['n']
        if n in last and c['t']-last[n]<0.12: continue  # avoid machine-gun duplicates
        last[n]=c['t']
        a=sfx(n)*c['v']*SFX_GAIN.get(n,.5); i=int(c['t']*SR); j=min(N,i+len(a)); track[i:j]+=a[:j-i]
    track=track[:int(total*SR)]
    track.astype(np.float32).tofile(f'out/{reel}_sfx.f32')
    music={'reel1':'m1','reel2':'m2','reel3':'m3','reel4':'m4','reel5':'m5'}[reel]
    fc=(f"[1:a]aresample={SR},volume=1.0,asplit=2[vo][vosc];"
        f"[2:a]aresample={SR},atrim=0:{total},afade=t=in:d=0.6,afade=t=out:st={total-1.5}:d=1.5,volume=0.22[mu];"
        f"[mu][vosc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[mud];"
        f"[3:a]volume=0.9[sf];"
        f"[vo][mud][sf]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]")
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{reel}_video.mp4','-i',f'vo_{reel}.wav','-i',f'music/{music}.mp3',
        '-f','f32le','-ar',str(SR),'-ac','2','-i',f'out/{reel}_sfx.f32','-filter_complex',fc,'-map','0:v','-map','[a]',
        '-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',f'out/{reel}_final.mp4'],check=True)
    print('done',reel)
