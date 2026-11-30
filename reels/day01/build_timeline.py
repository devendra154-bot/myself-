import json,subprocess
P=[
 [(0,2.585,"AI, Machine Learning, Deep Learning, GenAI."),(3.093,3.864,"Are they the same thing?")],
 [(0,0.322,"Nope."),(0.677,2.407,"Think of them as circles inside circles.")],
 [(0,1.238,"AI is the biggest circle."),(1.432,3.323,"Any machine that mimics human thinking,"),(3.56,4.279,"like a chess bot.")],
 [(0,0.587,"Inside it,"),(0.863,1.547,"Machine Learning."),(1.845,4.583,"It learns patterns from data, like Netflix recommending your next show.")],
 [(0,0.58,"Inside that,"),(0.918,1.64,"Deep Learning."),(1.819,3.38,"Neural networks with many layers,"),(3.624,4.874,"like face unlock on your phone.")],
 [(0,0.547,"And at the core,"),(0.807,1.437,"Generative AI."),(1.701,2.714,"It creates new text,"),(2.808,3.54,"images and code,"),(3.84,4.715,"like ChatGPT.")],
 [(0,1.37,"So every GenAI is AI,"),(1.552,3.065,"but not every AI is GenAI.")],
 [(0,0.378,"Day two:"),(0.733,1.379,"what is an LLM?"),(1.688,3.245,"Follow DevInventor so you don't miss it.")],
]
LEAD,GAP,TAIL=0.15,0.35,1.4
dur=lambda i: float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"audio/t{i}.wav"],capture_output=True,text=True).stdout)
t=LEAD; lines=[]; words=[]
for i,ph in enumerate(P):
    d=dur(i); lines.append({"start":round(t,3),"dur":round(d,3)})
    for (a,b,txt) in ph:
        ws=txt.split(); w8=[len(w.strip(",.:?"))+1.5 for w in ws]; tot=sum(w8); c=a
        for w,k in zip(ws,w8):
            e=c+(b-a)*k/tot; words.append({"w":w,"s":round(t+c,3),"e":round(t+e,3),"line":i}); c=e
        words[-1]["end"]=True
    t+=d+GAP
total=round(t-GAP+TAIL,3)
json.dump({"lines":lines,"words":words,"total":total},open("timeline.json","w"))
print(total,[l["start"] for l in lines])
inputs=[];flt=[]
for i,l in enumerate(lines):
    inputs+=["-i",f"audio/t{i}.wav"]; ms=int(l["start"]*1000); flt.append(f"[{i}]adelay={ms}|{ms}[a{i}]")
flt.append("".join(f"[a{i}]" for i in range(8))+f"amix=inputs=8:normalize=0,apad,atrim=0:{total},loudnorm=I=-14:TP=-1.5:LRA=11[out]")
subprocess.run(["ffmpeg","-v","error","-y",*inputs,"-filter_complex",";".join(flt),"-map","[out]","-ar","48000","audio/voice.wav"],check=True)
