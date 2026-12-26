# builds the logo SVGs; wordmarks are converted to outlines so no font is needed
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
RED,INK='#E60012','#17070A'
F=TTFont('unbounded-800.woff2'); gs=F.getGlyphSet(); cm=F.getBestCmap(); U=F['head'].unitsPerEm
def word(t,x,y,size,track=-.02):
    k=size/U; p=SVGPathPen(gs)
    for c in t:
        g=cm[ord(c)]; gs[g].draw(TransformPen(p,(k,0,0,-k,x,y))); x+=gs[g].width*k+track*size
    return p.getCommands(),x-track*size
BUB="M400 142C541 142 648 243 648 376S541 610 400 610C371 610 343 606 317 598C287 625 247 644 203 648C190 649 184 636 193 626C211 605 222 581 224 552C178 509 152 448 152 376C152 243 259 142 400 142Z"
def mark(bub='#fff',ink=INK,play=RED):
    return f'<path d="{BUB}" fill="{bub}"/><circle cx="297" cy="332" r="45" fill="{ink}"/><path d="M462 283L548 332L462 381Z" fill="{play}" stroke="{play}" stroke-width="32" stroke-linejoin="round"/><path d="M284 450C338 532 462 532 516 450" fill="none" stroke="{ink}" stroke-width="46" stroke-linecap="round"/>'
def svg(w,h,b,vb=None): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb or f"0 0 {w} {h}"}">{b}</svg>'
if __name__=='__main__':
    open('../logo-icon.svg','w').write(svg(800,800,f'<rect width="800" height="800" fill="{RED}"/><g transform="translate(408 396) scale(1.08) translate(-400 -392)">{mark()}</g>'))
    def lock(l1,l2,f,light):
        a,x1=word(l1,620,316,250); e,x2=word(l2,620,580,250)
        m='<g transform="translate(-70 -52) scale(.98)">'+mark(RED,'#fff','#fff')+'</g>'
        open(f,'w').write(svg(int(max(x1,x2))+50,680,m+f'<path d="{a}" fill="{INK if light else "#fff"}"/><path d="{e}" fill="{RED if light else "#fff"}"/>'))
    lock('arey','easy','../logo-full-dark-text.svg',1); lock('arey','easy','../logo-full-white-text.svg',0)
    for i,(a,b) in enumerate([('arey','easy'),('ai','mawa'),('thopu','lab'),('kotha','vibe'),('vennela','ai')]): lock(a,b,f'{sys.argv[1]}/n{i}.svg',1)
