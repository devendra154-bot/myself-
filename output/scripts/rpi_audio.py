import sys, os, numpy as np, wave
sys.argv=['x']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rpi as R
SR=48000; N=int(R.DUR*SR)+SR; sfx=np.zeros(N,np.float32); rng=np.random.default_rng(5)
def add(t,y,g):
    o=max(0,int(t*SR)); sfx[o:o+len(y)]+=(y*g)[:max(0,N-o)]
def whoosh(d=.4):
    n=int(d*SR); x=rng.standard_normal(n).astype(np.float32); out=np.zeros(n,np.float32); lp=lp2=0.
    for i in range(n):
        f=300+3500*np.sin(np.pi*i/n)**2; a=1-np.exp(-2*np.pi*f/SR); lp+=a*(x[i]-lp); lp2+=a*.5*(lp-lp2); out[i]=lp-lp2
    return out*np.sin(np.pi*np.linspace(0,1,n))**2/(np.abs(out).max()+1e-6)
def pop(f0=900,f1=420,d=.07):
    t=np.linspace(0,d,int(d*SR)); f=np.linspace(f0,f1,len(t)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*45)
Wh=whoosh()
for a0,a1,fn in R.BLOCKS: add(a0-.1,Wh,.18)
for w,after in [('tension',2),('₹20,000',7),('alexa',39),('safe',44),('ai',47),('robotics',47),('iot',47),('projects',49),('follow',54)]:
    add(R.wt(w,after)-.1,pop(),.2)
for j in range(4): add(16.3+j*.22,pop(1000+j*100,600,.05),.12)
x=np.clip(sfx,-1,1)
with wave.open('rpi_sfx.wav','wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x*32767).astype(np.int16).tobytes())
print('ok')
