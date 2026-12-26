# Dev Aura: a D built from aura rings. Text is converted to outlines.
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F=TTFont('sora-latin-300-normal.woff2'); gs=F.getGlyphSet(); cm=F.getBestCmap(); U=F['head'].unitsPerEm
def word(t,x,y,z,k):
    p=SVGPathPen(gs)
    for c in t:
        g=cm[ord(c)]; gs[g].draw(TransformPen(p,(z/U,0,0,-z/U,x,y))); x+=gs[g].width*z/U+k*z
    return p.getCommands(),x-k*z
ring=lambda r,o,c:f'<path d="M0 {-r}A{r} {r} 0 0 1 0 {r}Z" fill="none" stroke="{c}" stroke-width="34" stroke-linejoin="round" opacity="{o}"/>'
def mark(c): return f'<path d="M0 -82A82 82 0 0 1 0 82Z" fill="{c}" stroke="{c}" stroke-width="20" stroke-linejoin="round"/>'+''.join(f'<path d="M0 {-r}A{r} {r} 0 0 1 0 {r}" fill="none" stroke="{c}" stroke-width="34" stroke-linecap="round"/>' for r in (150,222))
G='<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d4d"/><stop offset="1" stop-color="#b8000f"/></linearGradient><linearGradient id="m" gradientUnits="userSpaceOnUse" x1="0" y1="-240" x2="200" y2="240"><stop offset="0" stop-color="#ff4d4d"/><stop offset="1" stop-color="#c8000f"/></linearGradient></defs>'
def svg(w,h,b): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{G}{b}</svg>'
open('../icon.svg','w').write(svg(800,800,f'<rect width="800" height="800" fill="url(#g)"/><g transform="translate(293 400) scale(1.08)">{mark("#fff")}</g>'))
d,x=word('dev aura',400,372,210,.06)
for n,c in (('dark-text','#101014'),('white-text','#fff')): open(f'../full-{n}.svg','w').write(svg(int(x)+70,600,f'<g transform="translate(80 300)">{mark("url(#m)")}</g><path d="{d}" fill="{c}"/>'))
