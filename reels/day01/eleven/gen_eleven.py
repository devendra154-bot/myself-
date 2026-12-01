# ElevenLabs v3 Telugu voice for each line -> raw/l{i}.mp3 ; pauses tightened -> ../audio/t{i}.wav
import json,base64,urllib.request,subprocess,os,sys
VOICE=sys.argv[1] if len(sys.argv)>1 else "pNInz6obpgDQGcFmaJgB"
L=json.load(open('../lines.json')); os.makedirs('raw',exist_ok=True)
for i,l in enumerate(L):
    if os.path.exists(f'raw/l{i}.mp3') and '--force' not in sys.argv: continue
    body=json.dumps({"text":l["tts"],"model_id":"eleven_v3","language_code":"te","voice_settings":{"stability":0.5}}).encode()
    req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",body,{"xi-api-key":"proxy-injected","content-type":"application/json"})
    open(f'raw/l{i}.mp3','wb').write(urllib.request.urlopen(req).read())
for i in range(len(L)):
    # trim ends, shorten any pause longer than 0.35s to 0.3s
    subprocess.run(["ffmpeg","-v","error","-y","-i",f"raw/l{i}.mp3","-af",
      "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
      "silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-45dB,atempo=1.15","-ar","24000","-ac","1",f"../audio/t{i}.wav"],check=True)
    d=subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"../audio/t{i}.wav"],capture_output=True,text=True).stdout.strip()
    print(i,d)
