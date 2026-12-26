# Dev Talks wordmark: the E is three bars (voice level / signal). Text is converted to outlines.
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
F=TTFont('sora-latin-800-normal.woff2'); gs=F.getGlyphSet(); cm=F.getBestCmap()
RED,INK='#E60012','#101014'
def box(c):
    p=BoundsPen(gs); gs[cm[ord(c)]].draw(p); return p.bounds
CAP=box('T')[3]
def line(t,x,top,width,gap):
    """set t by ink edges so the line is exactly `width` wide; returns path, E slot, height"""
    adv=[]; cur=0
    for i,c in enumerate(t):
        b=box(c); w=(b[2]-b[0])*(1.02 if c=='E' else 1)
        g=gap
        if i:
            pair=t[i-1]+c; cur+=g+{'TA':-95,'AL':-8,'LK':22,'KS':-22,'EV':-28}.get(pair,0)
        adv.append((c,cur-b[0],cur,w)); cur+=w
    k=width/cur; h=CAP*k; p=SVGPathPen(gs); E=None
    for c,o,l,w in adv:
        if c=='E': E=(x+l*k,w*k); continue
        gs[cm[ord(c)]].draw(TransformPen(p,(k,0,0,-k,x+o*k,top+h)))
    return p.getCommands(),E,h
def bars(E,top,h,c):
    x,w=E; t=h*.235; s=(h-3*t)/2
    return ''.join(f'<rect x="{x:.1f}" y="{top+i*(t+s):.1f}" width="{w*f:.1f}" height="{t:.1f}" fill="{c}"/>' for i,f in enumerate((1,.7,1)))
def svg(w,h,b): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}</svg>'
W=1000
d,E,h=line('DEV',60,60,W,52); t,_,h2=line('TALKS',60,60+h+54,W,46)
for n,c in (('dark-text',INK),('white-text','#fff')):
    open(f'../full-{n}.svg','w').write(svg(W+120,round(h+h2+174),f'<path d="{d}{t}" fill="{c}"/>{bars(E,60,h,RED)}'))
d,E,h=line('DEV',84,0,632,56); y=400-h/2
open('../icon.svg','w').write(svg(800,800,f'<rect width="800" height="800" fill="{RED}"/><g transform="translate(0 {y:.1f})"><path d="{d}" fill="#fff"/>{bars(E,0,h,'#fff')}</g>'))
