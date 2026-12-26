# one clip per trailer line, so each can be placed on its own beat
import json,sys,os,base64,subprocess,urllib.request
from concurrent.futures import ThreadPoolExecutor
W=sys.argv[1]; V="FZkK3TvQ0pjyDmT8fzIW"
L=[("l1","[dramatic tone] ప్రతిరోజూ... ఒక కొత్త AI వస్తోంది."),
("l2","[dramatic tone] కానీ... దాన్ని easy గా నేర్చుకునేది ఎక్కడ?"),
("l3","[excited] ఇప్పుడు... ఒక కొత్త channel open అయ్యింది!"),
("l4","[excited] AI basics! Zero నుంచి, clear గా!"),
("l5","[excited] కొత్త AI skills! ఒక్క prompt నుంచి, video editing వరకు!"),
("l6","[excited] Embedded, IoT projects! LED blink నుంచి, smart home వరకు!"),
("l7","[excited] Easy గా! Step by step! మన భాషలో!"),
("l8","[dramatic tone] Dev Talks!"),
("l9","[excited] YouTube లో search చేయండి, Dev Talks! Subscribe చేసి, మాతో నేర్చుకోండి!")]
def g(j):
    n,t=j; f=f'{W}/{n}'
    if not os.path.exists(f+'.json'):
        r=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}/with-timestamps?output_format=mp3_44100_128",json.dumps(dict(text=t,model_id="eleven_v3",language_code="te",voice_settings=dict(stability=0.5,similarity_boost=0.8))).encode(),{'content-type':'application/json','xi-api-key':'proxy'})
        d=json.load(urllib.request.urlopen(r,timeout=100)); open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64'])); json.dump(d['alignment'],open(f+'.json','w'))
    subprocess.run(['ffmpeg','-y','-v','error','-i',f+'.mp3','-af','silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse','-ar','48000','-ac','1',f+'.wav'],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f+'.wav'])); return n,round(d,2),t
if __name__=='__main__':
    with ThreadPoolExecutor(3) as p:
        for x in p.map(g,L): print(*x)
