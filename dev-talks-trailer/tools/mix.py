# original synthesized trailer score + sound design, ducked under the voice.  mix.py <work>
import json,sys,wave,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
W=sys.argv[1];SR=48000;D=json.load(open(W+'/data.json'));N=int(36.7*SR);R=np.random.default_rng(3);C=D['cues'];w=lambda l,i:C[l][i][1]
B=w('l3',1);cue=lambda l,k:next(t for x,t in C[l] if x.startswith(k));LED=cue('l6','LED');HM=cue('l6','smart')
def flt(x,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
def T(d): return np.arange(int(d*SR))/SR
mus=np.zeros((N,2));fx=np.zeros((N,2))
def put(b,x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0: x=x[-i:];i=0
    x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*(1-max(0,pan));b[i:i+len(x),1]+=x*g*(1+min(0,pan))
def saw(f,t): return sum(np.sin(2*np.pi*f*k*t+k)/k for k in range(1,16) if f*k<9000)
def impact(d=2.6):
    t=T(d);x=np.sin(2*np.pi*(34*t+58*(1-np.exp(-t*9))/9))*np.exp(-t*2.1);n=flt(R.standard_normal(len(t)),'low',1800)*np.exp(-t*13)*.8;return np.tanh((x*1.3+n)*1.6)
def braam(f=36.7,d=2.3):
    t=T(d);e=np.minimum(1,t/.05)*np.exp(-t*1.15);x=sum(saw(f*m*(1+q),t) for m in(1,2,3) for q in(-.004,.005));return np.tanh(flt(x*e,'low',900)*.55)*np.minimum(1,(d-t)/.3)
def riser(d):
    t=T(d);p=t/d;n=R.standard_normal(len(t));x=flt(n,'band',[500,2500])*(1-p)+flt(n,'high',3000)*p;s=np.sin(2*np.pi*np.cumsum(110*2**(p*3))/SR);return (x*.5+s*.25)*p**2.4
def whoosh(d=.7):
    t=T(d);p=t/d;return flt(R.standard_normal(len(t)),'band',[300,4200])*np.sin(np.pi*p**1.6)**2*.7
def drum(f=62,d=.6): t=T(d);return np.tanh(np.sin(2*np.pi*(f*t+50*(1-np.exp(-t*28))/28))*np.exp(-t*7)*1.6+flt(R.standard_normal(len(t)),'low',900)*np.exp(-t*35)*.5)
def tick(): t=T(.05);return flt(R.standard_normal(len(t)),'high',5000)*np.exp(-t*110)
def ping(f,d=1.2): t=T(d);return (np.sin(2*np.pi*f*t)+.4*np.sin(4.02*np.pi*f*t))*np.exp(-t*5)
def pad(fs,a,b,g):
    t=T(b-a)
    for i,f in enumerate(fs):
        e=np.minimum(1,t/.5)*np.minimum(1,(b-a-t)/.35);put(mus,flt(saw(f,t)+saw(f*1.004,t),'low',650)*e,a,g/len(fs),[-.4,.4,0][i%3])
pad([36.7,73.4,110],0,8,.42);pad([146.8,174.6,220],4.25,8,.16)
prog=[[73.4,146.8,220,293.7,349.2],[58.3,116.5,233,293.7,349.2],[87.3,174.6,220,261.6,349.2],[65.4,130.8,196,261.6,329.6]]
for i,(a,b) in enumerate([(B,11.8),(11.8,15),(15,19),(19,LED),(LED,HM),(HM,24.25),(24.25,27.35)]): pad(prog[i%4],a,b,.34)
pad([73.4,146.8,220,293.7,370],28.38,36.6,.42)
bt=.4
def nt(a,b,div): 
    x=a
    while x<b-.02: yield x; x+=bt/div
for i,t in enumerate(nt(0.35,8,1)): put(fx,tick(),t,.16,(-1)**i*.5)
for i,t in enumerate(nt(11.8,27.3,1)): put(mus,drum(),t,.62 if i%2==0 else .34)
for i,t in enumerate(nt(11.8,27.3,4)):
    c=prog[int((t-11.8)//3.2)%4];q=T(.16);put(mus,flt(saw(c[1]*[1,1,2,1,1.5,1,2,1][i%8]/1,q),'low',1500)*np.exp(-q*17),t,.2,(-1)**i*.35);put(mus,tick(),t,.1 if i%4 else .2,.3)
for t in nt(28.38,35.6,1/2): put(mus,drum(55,.8),t,.55)
for t,g in [(.35,.6),(4.25,.6),(B,1.1),(11.8,.7),(15,.7),(19,.7),(HM,.6),(24.25,.7),(w('l7',2),.6),(w('l7',5),.6),(28.38,1.25)]: put(fx,impact(),t,g*.75);put(fx,whoosh(),t-.45,.4,.3)
for t,g in [(.35,.4),(4.25,.4),(B,.7),(19,.35),(28.38,.85)]: put(mus,braam(),t,g*.6)
put(fx,riser(B-8),8,.55);put(fx,riser(.95),27.35,.6);put(fx,riser(3.4),.85,.16)
put(fx,whoosh(.4),28.38,.4);put(fx,impact(1.6),28.95,.5)
for i in range(3): put(fx,ping([587,740,880][i],.7),28.6+i*.09,.16,(i-1)*.5)
put(fx,ping(1175,.4),LED,.2);put(fx,ping(1175,.4),LED+.2,.2)
for i,f in enumerate((587,740,880)): put(fx,ping(f),HM+.45+i*.12,.12)
for i in range(24): put(fx,tick(),15.25+i*.048,.22,.2)
for i in range(9): put(fx,tick(),cue('l9','Dev')-.1+i*.078,.3,.2)
S=cue('l9','Subscribe')+.8;put(fx,tick(),S,.8);[put(fx,ping(f,1.5),S+.03+i*.07,.15) for i,f in enumerate((880,1175,1480))]
ir=R.standard_normal((int(1.9*SR),2))*np.exp(-T(1.9)*3.2)[:,None];ir/=np.sqrt((ir**2).sum(0))
rev=lambda b,g:b+g*np.stack([fftconvolve(flt(b[:,i],'high',180),ir[:,i])[:N] for i in(0,1)],1)
mus=rev(mus,.22);fx=rev(fx,.3)
gap=np.ones(N);a,b=int(27.35*SR),int(28.38*SR);gap[a:b]=np.linspace(1,.0,b-a)**2;gap[int(28.33*SR):b]=0;mus*=gap[:,None]
v=np.zeros(N)
for n,t in D['at'].items():
    q=wave.open(f'{W}/{n}.wav');x=np.frombuffer(q.readframes(q.getnframes()),np.int16)/32768.;x=flt(x,'high',80);x*=.13/np.sqrt((x[np.abs(x)>.02]**2).mean());i=int(t*SR);v[i:i+len(x)]+=x
env=flt((np.abs(v)>.012).astype(float),'low',5,1);duck=1-.62*np.clip(env*1.4,0,1)
vv=np.tanh((v+.25*flt(v,'high',3500))*1.35);vs=np.stack([vv,vv],1);vs=rev(vs,.07)
m=vs*1.25+(mus*.42+fx*.36*1.05)*duck[:,None];f=np.ones(N);k=int(.8*SR);f[-k:]=np.linspace(1,0,k);m*=f[:,None]
bg=(mus*.42+fx*.38)*duck[:,None];on=env>.5;print('voice/bg dB',20*np.log10(np.sqrt((vs[on]**2).mean())*1.25/np.sqrt((bg[on]**2).mean())))
m=np.tanh(m/max(1,np.abs(m).max()/1.3));o=wave.open(W+'/mix.wav','wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((m*.9*32767).astype('<i2').tobytes());o.close()
