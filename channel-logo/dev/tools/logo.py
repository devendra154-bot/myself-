# Dev monogram: a sharp D whose inner space is a play button. Text is converted to outlines.
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
RED,INK='#E60012','#101014'
FT={w:TTFont(f'sora-latin-{w}-normal.woff2') for w in (600,800)}
def word(t,x,y,size,w,track):
    F=FT[w]; gs=F.getGlyphSet(); cm=F.getBestCmap(); k=size/F['head'].unitsPerEm; p=SVGPathPen(gs)
    for c in t:
        g=cm[ord(c)]; gs[g].draw(TransformPen(p,(k,0,0,-k,x,y))); x+=gs[g].width*k+track*size
    return p.getCommands(),x-track*size
TRI="M330 292L330 508L520 400Z"
MARK=f"M190 170H400A230 230 0 0 1 400 630H300L190 520Z M326 286L326 514L526 400Z"  # cut corner D
mark=lambda c:f'<path fill-rule="evenodd" d="{MARK}" fill="{c}"/>'
def svg(w,h,b): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}</svg>'
def icon(bg=RED,c='#fff'): return svg(800,800,f'<rect width="800" height="800" fill="{bg}"/><g transform="translate(400 400) scale(1.04) translate(-405 -400)">{mark(c)}</g>')
def lock(second,light):
    c=INK if light else '#fff'; x=560; size=400
    a,xe=word('DEV',x,392,size,800,-.01); w=xe-x-24; t=second.upper()
    z=150; W=lambda z,k:word(t,0,0,z,600,k)[1]
    while W(z,.03)>w: z-=1
    k=.03
    while W(z,k)<w and k<.6: k+=.004
    e,_=word(t,x+14,560,z,600,k)
    return svg(int(xe)+60,660,f'<g transform="translate(-110 -70)">{mark(RED)}</g><path d="{a}" fill="{c}"/><path d="{e}" fill="{RED if light else c}"/>')
if __name__=='__main__':
    D=sys.argv[1]; w=lambda f,t:open(f,'w').write(t)
    w('../dev-icon-red.svg',icon()); w('../dev-icon-black.svg',icon(INK,RED))
    w('../dev-full-dark-text.svg',lock('Decodes',1)); w('../dev-full-white-text.svg',lock('Decodes',0))
    for i,n in enumerate(['Decodes','Nerpu','Kotha Tech','Drishti','Velugu']): w(f'{D}/n{i}.svg',lock(n,i>0))
