# original synthesized sound design, 7 s.  sound.py <out.wav>
import sys,wave,numpy as np
from scipy.signal import butter,sosfilt
SR=48000;N=7*SR;R=np.random.default_rng(5);m=np.zeros(N);T=lambda d:np.arange(int(d*SR))/SR
F=lambda x,k,f:sosfilt(butter(2,f,k,fs=SR,output='sos'),x);nz=lambda n:R.standard_normal(n)
def put(x,t,g=1):
    i=int(t*SR);x=x[:N-i];m[i:i+len(x)]+=x*g
def hit(d=1.4,f=42): t=T(d);return np.tanh((np.sin(2*np.pi*(f*t+7*(1-np.exp(-t*10))))*np.exp(-t*3.6)*1.4+F(nz(len(t)),'low',2200)*np.exp(-t*20)*.8)*1.5)
def wh(d): t=T(d);return F(nz(len(t)),'band',[500,5000])*np.sin(np.pi*(t/d)**1.8)**2
def snap(): t=T(.12);return F(nz(len(t)),'band',[1500,7000])*np.exp(-t*60)+np.sin(2*np.pi*190*t)*np.exp(-t*40)*.6
def ton(f,d): t=T(d);return sum(np.sin(2*np.pi*f*k*t)/k**1.6 for k in(1,2,3,4))*np.exp(-t*(3.2/d))*np.minimum(1,t/.006)
for i,t in enumerate((.12,.42,.72,.98)): put(hit(.4,60),t,.42);put(ton([146.8,174.6,220,293.7][i],.4),t,.16);put(snap(),t,.3)
put(wh(.5),1.3,.55);put(snap(),1.78,.7);put(hit(.5,55),1.78,.5);put(wh(.34),1.82,.7)
for i,t in enumerate((2.12,2.56,3.0)): put(hit(.5,52),t,.75);put(snap(),t,.8);put(ton([146.8,196,220][i],.42),t,.22);put(snap(),t+.22,.25)
for i in range(3): put(wh(.18),3.36+i*.055,.35);put(snap(),3.54+i*.055,.35)
put(hit(.9,46),3.78,.95)
for i in range(5): put(ton([293.7,349.2,440,523.3,587.3][i],.3),3.98+i*.05,.13);put(snap(),4.02+i*.05,.2)
put(wh(.45),4.14,.6);put(hit(2,38),4.5,1.1)
for f in(73.4,146.8,220,293.7,370,440): put(ton(f,2.4),4.5,.13)
q=wave.open('dev-talks-voice.wav');v=np.frombuffer(q.readframes(q.getnframes()),np.int16)/32768.;v=F(v,'high',90);v=np.tanh((v+.25*F(v,'high',3500))*.2/np.sqrt((v[np.abs(v)>.02]**2).mean()))
i=int(4.62*SR);g=np.ones(N);g[i:i+len(v)]=.42;g=np.convolve(g,np.ones(2400)/2400,'same');m=m*.42*g;put(v,4.62,1.0)
d=T(.09);e=np.zeros(int(1.3*SR));e[:]=nz(len(e))*np.exp(-T(1.3)*5);from scipy.signal import fftconvolve;m=m+fftconvolve(F(m,'high',250),e/np.sqrt((e**2).sum()))[:N]*.13
k=int(.5*SR);m[-k:]*=np.linspace(1,0,k)**1.5;m=np.tanh(m*1.1);m*=.8/np.abs(m).max();o=wave.open(sys.argv[1],'wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((np.repeat(m[:,None],2,1)*32767).astype('<i2').tobytes())
