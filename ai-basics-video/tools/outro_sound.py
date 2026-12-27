# outro_sound.py <out.wav>: reused voice line + small original sounds, 8 s
import sys,wave,numpy as np
SR=48000;N=8*SR;m=np.zeros(N);T=lambda d:np.arange(int(d*SR))/SR;R=np.random.default_rng(2)
def put(x,t,g):
    i=int(t*SR);x=x[:N-i];m[i:i+len(x)]+=x*g
def ton(f,d): t=T(d);return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sin(6*np.pi*f*t))*np.exp(-t*3.4/d)*np.minimum(1,t/.008)
for i,f in enumerate((293.7,370,440,587.3)): put(ton(f,1.6),.1+i*.09,.05)
c=T(.05);put(R.standard_normal(len(c))*np.exp(-c*130)+np.sin(2*np.pi*900*c)*np.exp(-c*90),3.0,.16)
for i,f in enumerate((880,1174.7)): put(ton(f,1.1),3.35+i*.13,.07)
for i,f in enumerate((146.8,220,293.7,370,440)): put(ton(f,4),3.95,.045)
q=wave.open('subscribe-voice.wav');v=np.frombuffer(q.readframes(q.getnframes()),np.int16)/32768.;v=np.tanh(v*.17/np.sqrt((v[np.abs(v)>.02]**2).mean())*1.1);v[:480]*=np.linspace(0,1,480);put(v,.95,.95)
k=int(1.2*SR);m[-k:]*=np.linspace(1,0,k);o=wave.open(sys.argv[1],'wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((np.clip(np.repeat(m[:,None],2,1),-.98,.98)*32767).astype('<i2').tobytes())
