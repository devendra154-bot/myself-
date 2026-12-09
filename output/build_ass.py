import json
T0=52.0; DUR=60.0
d=json.load(open('stt.json'))
w=[x for x in d['words'] if x['type']=='word' and T0+4<=x['start']<T0+DUR]
segs=[("హే ఉదయించిన సూర్యుడి నడిగా","Hey Udayinchina Suryudi Nadiga",4),
("కనిపించని దేవుడి నడిగా","Kanipinchani Devudi Nadiga",3),
("నా గుండెలో నీ గుడి నడిగా","Naa Gundelo Nee Gudi Nadiga",5),
("నువ్వు ఎక్కడని","Nuvvu Ekkadani",2),
("చలిపించిన చీకటి నడిగా","Chalipinchina Cheekati Nadiga",3),
("చిగురించిన చంద్రుడి నడిగా","Chigurinchina Chandrudi Nadiga",3),
("విరబూసిన వెన్నెల నడిగా","Viraboosina Vennela Nadiga",3),
("నువ్వు ఎక్కడని","Nuvvu Ekkadani",2),
("చెప్పవే ఓ చెలి","Cheppave O Cheli",3),
("నువ్వు ఎక్కడే నా జాబిలి","Nuvvu Ekkade Naa Jaabili",4),
("ఇక్కడే ఎక్కడో ఉన్నావు","Ikkade Ekkado Unnaavu",3),
("అన్న కబురు తెలుసులే","Anna Kaburu Telusule",3),
("వెచ్చని నీ కౌగిలి","Vechchani Nee Kougili",3),
("చిత్రాలు చేసే నీ చెక్కిలి","Chitraalu Chese Nee Chekkili",4),
("ఇప్పుడు ఎప్పుడు నే మరువలేని","Ippudu Eppudu Ne Maruvaleni",4),
("తీపి గుర్తులే","Teepi Gurthule",2)]
assert sum(s[2] for s in segs)==len(w),(sum(s[2] for s in segs),len(w))
i=0;timed=[]
for te,ro,n in segs:
    ws=w[i:i+n]; i+=n
    timed.append((ws[0]['start']-T0,ws[-1]['end']-T0,te,ro))
def ts(t):
    t=max(0,t); h=int(t//3600); m=int(t%3600//60); s=t%60
    return f"{h}:{m:02d}:{s:05.2f}"
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Te,Noto Serif Telugu,100,&H00FFFFFF,&H00FFFFFF,&H00FFD7A0,&H96000000,-1,0,0,0,100,100,0,0,1,3,0,5,30,30,0,1
Style: Ro,Noto Serif Display,56,&H00D8F0FF,&H00FFFFFF,&H00FFC890,&H00000000,0,-1,0,0,100,100,4,0,1,2,0,5,30,30,0,1
Style: Title,Noto Serif Display,96,&H00FFFFFF,&H00FFFFFF,&H00A0602A,&H00000000,0,0,0,0,100,100,18,0,1,2,0,5,40,40,0,1
Style: Sub,Noto Serif Telugu,46,&H00B8E6FF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,0,0,5,40,40,0,1
Style: Glow,Noto Serif Telugu,100,&H00FFE2B8,&H00FFFFFF,&H00FFB060,&H00000000,-1,0,0,0,100,100,0,0,1,16,0,5,30,30,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev=[]
CX=540; YT=1640; YR=1770
for k,(s,e,te,ro) in enumerate(timed):
    st=s-0.25
    nxt=timed[k+1][0]-0.25 if k+1<len(timed) else 1e9
    en=min(nxt-0.02, e+1.4)
    dur=int((en-st)*1000)
    fade=r"\fad(350,300)"
    # glow layer (blurred, low alpha) behind main text
    ev.append(f"Dialogue: 0,{ts(st)},{ts(en)},Glow,,0,0,0,,{{\\an5\\move({CX},{YT+18},{CX},{YT},0,500)\\blur22\\alpha&H70&\\t(0,1200,\\alpha&H90&){fade}}}{te}")
    ev.append(f"Dialogue: 1,{ts(st)},{ts(en)},Te,,0,0,0,,{{\\an5\\move({CX},{YT+18},{CX},{YT},0,500)\\blur10\\t(0,450,\\blur3){fade}}}{te}")
    ev.append(f"Dialogue: 1,{ts(st+0.12)},{ts(en)},Ro,,0,0,0,,{{\\an5\\move({CX},{YR+14},{CX},{YR},0,500)\\blur4\\3a&H60&\\fsp12\\t(0,700,\\fsp4){fade}}}{ro.upper()}")
# intro title
ev.append(f"Dialogue: 2,{ts(0.6)},{ts(4.3)},Title,,0,0,0,,{{\\an5\\pos(540,1660)\\fad(700,500)\\blur6\\t(0,800,\\blur0.8)\\fsp30\\t(0,3700,\\fsp16)}}UDAYINCHINA")
ev.append(f"Dialogue: 2,{ts(1.2)},{ts(4.3)},Sub,,0,0,0,,{{\\an5\\pos(540,1770)\\fad(700,500)}}కలుసుకోవాలని  ·  2002")
# outro
last=timed[-1][1]+1.6
ev.append(f"Dialogue: 2,{ts(last)},{ts(DUR-0.6)},Title,,0,0,0,,{{\\an5\\pos(540,1660)\\fad(1200,1200)\\blur6\\t(0,1200,\\blur0.8)\\fsp30\\t(0,{int((DUR-last)*1000)},\\fsp14)}}UDAYINCHINA")
ev.append(f"Dialogue: 2,{ts(last+0.5)},{ts(DUR-0.6)},Sub,,0,0,0,,{{\\an5\\pos(540,1770)\\fad(1200,1200)}}కలుసుకోవాలని  ·  2002")
open('lyrics.ass','w').write(hdr+"\n".join(ev)+"\n")
for t in timed: print(f"{t[0]:6.2f} {t[1]:6.2f} {t[3]}")
