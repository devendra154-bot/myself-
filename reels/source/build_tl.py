# Lays out VO clips on a timeline (target <= 60s), writes web/tl_<reel>.js and vo_<reel>.wav
import json,subprocess,sys
S=json.load(open('scripts.json'))
LEAD=0.25; END_HOLD=1.6; TARGET=59.6; GMIN=0.32; GMAX=1.25
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
for reel in (sys.argv[1:] or S.keys()):
    n=len(S[reel]); ds=[dur(f'vo/{reel}_{i}.mp3') for i in range(n)]
    tempo=1.0
    if sum(ds)+GMIN*(n-1)+LEAD+END_HOLD>TARGET: tempo=sum(ds)/(TARGET-GMIN*(n-1)-LEAD-END_HOLD)
    ds2=[d/tempo for d in ds]
    gap=min(GMAX,max(GMIN,(TARGET-LEAD-END_HOLD-sum(ds2))/(n-1)))
    scenes=[];t=0.0
    for i in range(n):
        al=json.load(open(f'vo/{reel}_{i}.json'))
        vs=t+(LEAD if i==0 else gap*0.45)
        d=(LEAD if i==0 else gap*0.45)+ds2[i]+(gap*0.55 if i<n-1 else END_HOLD)
        scenes.append(dict(start=round(t,3),dur=round(d,3),vo=round(vs-t,3),voAbs=round(vs,3),
            chars=al['characters'],times=[round(x/tempo,3) for x in al['character_start_times_seconds']]))
        t+=d
    tl=dict(reel=reel,total=round(t,3),tempo=tempo,scenes=scenes)
    open(f'web/tl_{reel}.js','w').write('window.TL='+json.dumps(tl,ensure_ascii=False)+';')
    # VO track
    inputs=[];flt=[]
    for i,s in enumerate(scenes):
        inputs+=['-i',f'vo/{reel}_{i}.mp3']
        flt.append(f'[{i}:a]aresample=48000,atempo={tempo:.4f},adelay={int(s["voAbs"]*1000)}|{int(s["voAbs"]*1000)}[a{i}]')
    flt.append(''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad,atrim=0:{t:.3f}[out]')
    subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(flt),'-map','[out]','-ac','2',f'vo_{reel}.wav'],check=True)
    print(reel,'total',round(t,2),'tempo',round(tempo,3),'gap',round(gap,2))
