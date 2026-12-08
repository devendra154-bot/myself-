import json,base64,subprocess,urllib.request,os,sys,concurrent.futures as cf
S=json.load(open('scripts.json'))
os.makedirs('vo',exist_ok=True)
def tts(key,i,text):
    out=f'vo/{key}_{i}.mp3'
    if os.path.exists(out): return
    body=json.dumps({"text":text,"model_id":"eleven_v3","voice_settings":{"stability":0.5,"similarity_boost":0.85},"seed":7}).encode()
    req=urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/FZkK3TvQ0pjyDmT8fzIW/with-timestamps?output_format=mp3_44100_128",data=body,headers={"xi-api-key":"d","Content-Type":"application/json"})
    d=json.load(urllib.request.urlopen(req,timeout=180))
    open(out,'wb').write(base64.b64decode(d['audio_base64']))
    json.dump(d['alignment'],open(out.replace('.mp3','.json'),'w'),ensure_ascii=False)
jobs=[(k,i,t) for k,v in S.items() for i,t in enumerate(v) if (len(sys.argv)<2 or k in sys.argv[1:])]
with cf.ThreadPoolExecutor(3) as ex:
    for f in [ex.submit(tts,*j) for j in jobs]: f.result()
for k in S:
    ds=[float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'vo/{k}_{i}.mp3'])) for i in range(len(S[k]))]
    print(k,[round(x,2) for x in ds],round(sum(ds),1))
