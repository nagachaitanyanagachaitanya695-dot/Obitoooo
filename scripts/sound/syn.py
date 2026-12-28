"""KNC404's own sounds, played by numbers only: no samples, nobody else's music."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, stft, istft
SR=48000; rng=np.random.default_rng(404); TAU=2*np.pi
T=lambda d: np.arange(int(d*SR))/SR
def hz(n):   # 'A4', 'Bb3', 'C#5'
    k={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[n[0]]+(n.count('#')-n[1:].count('b')); return 440*2**((k-9+12*(int(n[-1])-4))/12)
def filt(x,f,kind='low',o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=-1)
def env(n,a,r): e=np.ones(n); a=min(int(a*SR),n); r=min(int(r*SR),n); e[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2; e[n-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])*1.414
def noise(n): return rng.normal(size=n)
def koto(f,d=3.,bright=1.,bend=0.):
    t=T(d); w=TAU*np.cumsum(f*(1+bend*np.exp(-t*16)))/SR; y=0; p=.13
    for k in range(1,34):
        fk=f*k*np.sqrt(1+.00012*k*k)
        if fk>15000: break
        y=y+np.sin(np.pi*k*p)/k**(1.05/bright)*np.exp(-t*(1.0+.11*k**1.25*(f/300)**.5))*np.sin(w*k*np.sqrt(1+.00012*k*k)+rng.random()*.6)
    pk=filt(noise(len(t)),[1800,6500],'band')*np.exp(-t*160)*.5; body=filt(noise(len(t)),[180,420],'band')*np.exp(-t*45)*.6
    return (y+pk+body)*env(len(t),.0008,.12)
def taiko(f=62,d=1.8,hard=1.):
    t=T(d); ph=TAU*np.cumsum(f*(1+1.1*np.exp(-t*42)))/SR
    y=np.sin(ph)*np.exp(-t*3.6)+.45*np.sin(ph*1.59)*np.exp(-t*7)+.28*np.sin(ph*2.3)*np.exp(-t*11)+.16*np.sin(ph*3.6)*np.exp(-t*19)
    y+=hard*(.55*filt(noise(len(t)),[300,1900],'band')*np.exp(-t*60)+.25*filt(noise(len(t)),2600,'high')*np.exp(-t*230)); return np.tanh(y*1.5)*env(len(t),.0006,.2)
def b808(f,d,drive=2.6): t=T(d); ph=TAU*np.cumsum(f*(1+2.2*np.exp(-t*55)))/SR; return np.tanh(drive*np.sin(ph)*np.exp(-t*.9))*env(len(t),.002,.09)*.8
def clap():
    t=T(.6); y=0
    for o,g in ((0,.7),(.011,.6),(.023,1)): s=np.zeros(len(t)); i=int(o*SR); s[i:]=np.exp(-t[:len(t)-i]*(26 if o>.02 else 160)); y=y+g*s
    return filt(noise(len(t)),[900,7500],'band')*y*.8+np.sin(TAU*np.cumsum(195*(1+.5*np.exp(-t*60)))/SR)*np.exp(-t*24)*.55
def hat(d=.05,o=0): t=T(max(.09,d*3)); return filt(noise(len(t)),7600,'high',4)*np.exp(-t/d)*.55
def rim(): t=T(.12); return (np.sin(TAU*1720*t)+.6*np.sin(TAU*2580*t))*np.exp(-t*70)*.5+filt(noise(len(t)),[1500,6000],'band')*np.exp(-t*120)*.5
def saws(f,d,det=.0045,n=5):
    t=T(d); out=np.zeros((2,len(t)))
    for i in range(n):
        q=f*(1+det*(i-(n-1)/2)/((n-1)/2)); y=0
        for k in range(1,int(min(40,9000/q))+1): y=y+np.sin(TAU*q*k*t+rng.random()*TAU)/k
        out+=pan(y,(i-(n-1)/2)/((n-1)/2)*.8)
    return out/n
def pad(fs,d,cut=900,a=.5,r=.9): y=sum(saws(f,d) for f in fs)/len(fs)**.6; return filt(y,cut)*env(y.shape[1],a,r)
def choir(fs,d,a=.35,r=.9,vow=((640,90,1),(1060,110,.7),(2500,180,.28),(3300,250,.15))):
    y=sum(saws(f,d,.007,5) for f in fs)/len(fs)**.6; t=T(d); o=filt(y,420)*.55
    for f,b,g in vow: o=o+g*filt(y,[f-b,f+b],'band',1)*2.1
    o=o+.05*filt(np.stack([noise(len(t)),noise(len(t))]),[900,4000],'band'); return o*env(len(t),a,r)*(1+.05*np.sin(TAU*5.1*t))
def flute(f,d,slide=0.):
    t=T(d); vib=np.clip((t-.28)/.5,0,1)*.0085*np.sin(TAU*5.2*t); w=TAU*np.cumsum(f*(1+vib-slide*np.exp(-t*14)))/SR; e=env(len(t),.07,.22)
    y=np.sin(w)+.34*np.sin(2*w)+.16*np.sin(3*w)+.05*np.sin(4*w); br=filt(noise(len(t)),[f*.95,f*2.2],'band',1); return (y*(1+.10*filt(noise(len(t)),18)*6)+br*(.42+1.1*np.exp(-t*16)))*e*.5
def sweep(d,path,width=.45,seed=1):
    """wind: noise whose colour moves along path = [(time 0..1, Hz, loudness)]"""
    n=int(d*SR); out=[]; p=np.array(path,float)
    for _ in range(2):
        f,tt,Z=stft(noise(n),SR,nperseg=2048); u=np.clip(tt/d,0,1); c=np.exp(np.interp(u,p[:,0],np.log(p[:,1]))); g=np.interp(u,p[:,0],p[:,2])
        Z=Z*np.exp(-.5*(np.log(np.maximum(f,20))[:,None]-np.log(c)[None])**2/width**2)*g[None]*np.sqrt(2000/c)[None]; y=istft(Z,SR,nperseg=2048)[1]; out.append(np.pad(y,(0,max(0,n-len(y))))[:n])
    return np.stack(out)*6
def shing(d=2.2,base=2350,up=.05):
    """a blade leaves its sheath: glassy tones that don't fit together, a little upwards"""
    t=T(d); out=np.zeros((2,len(t)))
    for i,r in enumerate((1,1.48,2.09,2.71,3.37,3.95,4.62)):
        for s in (-1,1): f=base*r*(1+s*.0016*(i+1)); out+=pan(np.sin(TAU*np.cumsum(f*(1+up*(1-np.exp(-t*30))))/SR+rng.random()*6)*np.exp(-t*(2.0+.75*i))/(i+1.4),s*.5)
    return out*env(len(t),.004,.3)*.4
def room(d=3.4,dark=.55,pre=.018):
    """a big wooden hall"""
    t=T(d); o=np.zeros((2,len(t)))
    for lo,hi,rt,g in ((90,350,1.,.8),(350,1200,.95,1),(1200,3500,.75,.8),(3500,9000,.42,.5)): o+=np.stack([filt(noise(len(t)),[lo,hi],'band')*np.exp(-t*6.9/(d*rt*(1 if hi<4000 else dark*1.6)))*g for _ in range(2)])
    k=int(pre*SR); o=np.concatenate([np.zeros((2,k)),o],1); return o/np.sqrt((o**2).sum(1,keepdims=True))
def wet(x,ir): return np.stack([fftconvolve(x[i],ir[i]) for i in (0,1)])
class Mix:
    def __init__(s,d): s.n=int(d*SR); s.b={}
    def add(s,bus,x,at,g=1.,p=0.):
        x=pan(x,p) if x.ndim==1 else x; b=s.b.setdefault(bus,np.zeros((2,s.n+12*SR))); i=int(round(at*SR)); m=min(x.shape[1],b.shape[1]-i); b[:,i:i+m]+=x[:,:m]*g
def limit(x,drive=1.,top=.89):
    x=np.tanh(x*drive*.9)/.9; a=np.abs(x).max(0); w=int(.004*SR); from_=np.lib.stride_tricks.sliding_window_view(np.pad(a,(w,w)),2*w+1).max(1); g=np.minimum(1,top/np.maximum(from_,1e-6)); k=np.hanning(2*w+1); g=np.convolve(np.pad(g,(w,w),'edge'),k/k.sum(),'valid'); return x*g
def write(name,x):
    import wave; y=(np.clip(x,-1,1).T*32767).astype('<i2'); w=wave.open(name,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes()); w.close()
