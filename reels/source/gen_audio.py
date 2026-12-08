import json,urllib.request,concurrent.futures as cf,os
H={"xi-api-key":"d","Content-Type":"application/json"}
def post(url,body,out):
    if os.path.exists(out): return out
    r=urllib.request.urlopen(urllib.request.Request(url,data=json.dumps(body).encode(),headers=H),timeout=300)
    open(out,'wb').write(r.read()); return out
sfx={
 "whoosh":("quick soft airy whoosh transition, clean, modern UI motion graphics",0.7),
 "pop":("tiny soft bubbly UI pop click, clean, short",0.5),
 "pop2":("soft wooden tick tap, minimal UI sound, short",0.5),
 "ding":("bright pleasant success chime ding, short, clean UI",0.8),
 "error":("soft low error buzz, UI wrong answer sound, short",0.5),
 "type":("fast keyboard typing on laptop, 1 second",1.0),
 "riser":("short tension riser swell building up, cinematic, clean",1.5),
 "swipe":("fast paper swipe slide transition sound, short",0.5),
 "tick":("single clock tick, crisp, short",0.5),
 "impact":("soft deep boom impact hit, modern trailer, short tail",1.2),
}
music={
 "m1":"Minimal modern lo-fi tech background beat for an educational Instagram reel, soft synth plucks, light hip-hop drums, warm bass, 95 BPM, no vocals, steady and unobtrusive, loop friendly",
 "m2":"Upbeat light electronic background music for a student tips reel, playful plucked synths, crisp claps, 105 BPM, no vocals, positive and focused, background level",
 "m3":"Driving minimal electronic beat with ticking clock texture, motivational, 110 BPM, no vocals, background music for a fast roadmap explainer",
 "m4":"Chill thoughtful lo-fi piano and soft drums, warm, 85 BPM, no vocals, background for a mentor Q and A reel",
 "m5":"Starts uneasy and muddled with detuned pads then turns bright, hopeful and uplifting with clean plucks and soft drums, 100 BPM, no vocals, background for before and after transformation reel",
}
jobs=[]
with cf.ThreadPoolExecutor(2) as ex:
    for k,(p,d) in sfx.items(): jobs.append(ex.submit(post,"https://api.elevenlabs.io/v1/sound-generation",{"text":p,"duration_seconds":d,"prompt_influence":0.6},f"sfx/{k}.mp3"))
    for k,p in music.items(): jobs.append(ex.submit(post,"https://api.elevenlabs.io/v1/music",{"prompt":p,"music_length_ms":63000,"force_instrumental":True},f"music/{k}.mp3"))
    for j in jobs:
        try: print(j.result())
        except Exception as e: print('ERR',e, getattr(e,'read',lambda:b'')()[:300])
