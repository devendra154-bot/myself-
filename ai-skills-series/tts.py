import json,base64,sys,urllib.request
S=json.load(open('script.json'))
VOICE="7b9mYhmnp0y2qSH1FnBL"
for p in sys.argv[1:]:
    chunks=S[p]['chunks']; text=""; spans=[]
    for c in chunks:
        if text: text+=" "
        a=len(text); text+=c[1]; spans.append((a,len(text)))
    body=json.dumps({"text":text,"model_id":"eleven_v3","language_code":"te",
        "voice_settings":{"stability":0.5,"similarity_boost":0.8,"style":0.6}}).encode()
    req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
        data=body,headers={"xi-api-key":"dummy","Content-Type":"application/json"})
    r=json.load(urllib.request.urlopen(req,timeout=300))
    open(f"part{p}.mp3","wb").write(base64.b64decode(r["audio_base64"]))
    al=r.get("normalized_alignment") or r["alignment"]
    st=al["character_start_times_seconds"]; en=al["character_end_times_seconds"]
    print(p,"chars",len(text),len(st))
    times=[[st[min(a,len(st)-1)], en[min(b-1,len(en)-1)]] for a,b in spans]
    json.dump(times,open(f"part{p}_times.json","w"))
    print(times)
