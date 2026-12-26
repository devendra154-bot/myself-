# glyph outlines for the 3D logo + word cues from the voice timings
import json,sys,re,pathops  # pip install skia-pathops (removes self-crossing outlines)
sys.path.insert(0,'../../channel-logo/dev-talks/tools')
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
W=sys.argv[1]; F=TTFont('fonts/sora-latin-800-normal.woff2'); gs=F.getGlyphSet(); cm=F.getBestCmap(); CAP=729
def box(c): p=BoundsPen(gs); gs[cm[ord(c)]].draw(p); return p.bounds
CAP=box('T')[3]
def line(t,top,width,gap):
    a=[];cur=0
    for i,c in enumerate(t):
        b=box(c)
        if i: cur+=gap+{'TA':-95,'AL':-8,'LK':22,'KS':-22,'EV':-28}.get(t[i-1]+c,0)
        a.append((c,cur-b[0],cur,b[2]-b[0])); cur+=b[2]-b[0]
    k=width/cur;h=CAP*k;out=[]
    for c,o,l,w in a:
        if c=='E':
            th=h*.235;s=(h-3*th)/2
            for i,f in enumerate((1,.7,1)): out.append(dict(c='E%d'%i,x=l*k,y=top+i*(th+s),w=w*k*f,h=th))
            continue
        q=pathops.Path();gs[cm[ord(c)]].draw(TransformPen(q.getPen(glyphSet=gs),(k,0,0,-k,o*k,top+h)));q.simplify();p=SVGPathPen(None);q.draw(p);out.append(dict(c=c,d=p.getCommands()))
    return out,h
a,h=line('DEV',0,1000,52);b,h2=line('TALKS',h+54,1000,46)
p=SVGPathPen(gs);q=box('?');k=700/q[3];gs[cm[ord('?')]].draw(TransformPen(p,(k,0,0,-k,-(q[0]+q[2])/2*k,700)))
AT=dict(l1=1.0,l2=4.7,l3=8.5,l4=12.0,l5=15.2,l6=19.2,l7=24.35,l8=28.95,l9=30.7)
cues={}
for n,t0 in AT.items():
    al=json.load(open(f'{W}/{n}.json')); s=''.join(al['characters']); st=al['character_start_times_seconds']; i0=s.index(']')+2; words=[]
    for m in re.finditer(r'\S+',s[i0:]): words.append((m.group(),round(t0+st[i0+m.start()]-st[i0],2)))
    cues[n]=words; print(n,words)
json.dump(dict(top=a,bot=b,h=h+54+h2,q=p.getCommands(),at=AT,cues=cues),open(W+'/data.json','w'))
