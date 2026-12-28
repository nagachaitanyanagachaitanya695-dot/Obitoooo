"""KNC phonk: 144 a minute, cowbell riff, distorted 808, hard kick; the koto and the taiko of the castle stay behind it."""
from syn import *
Z=np.load('tracks.npz'); L,b=float(Z['L']),float(Z['b']); n=int(round(L*SR)); bar=4*b; m=Mix(L); R=['D2','D2','Bb1','Bb1','G1','G1','A1','A1']
def bell(f,d=.42):
    t=T(d); y=sum(g*np.sign(np.sin(TAU*f*r*t+.3))*.5+g*.6*np.sin(TAU*f*r*t) for r,g in((1,1),(1.482,.75))); y=filt(y,[f*.8,min(9000,f*7)],'band',1)
    return np.tanh(2.2*y*(np.exp(-t*30)*.7+np.exp(-t*7.5)))*env(len(t),.001,.08)
def kick(): t=T(.36); return np.tanh(3.6*(np.sin(TAU*np.cumsum(50*(1+5*np.exp(-t*55)))/SR)*np.exp(-t*9)+.35*filt(noise(len(t)),2200,'high')*np.exp(-t*300)))
def dist(f,d): t=T(d); w=TAU*np.cumsum(f*(1+.9*np.exp(-t*40)))/SR; y=np.tanh(7*np.sin(w)+1.6*np.sin(2*w))*np.exp(-t*1.1); return filt(y,2600)*env(len(t),.003,.05)
RIFF=[[(0,'D5'),(3,'D5'),(6,'F5'),(8,'E5'),(10,'D5'),(12,'A4'),(14,'Bb4')],[(0,'A4'),(3,'D5'),(6,'E5'),(8,'F5'),(10,'E5'),(12,'D5'),(14,'C#5')],[(0,'D5'),(3,'D5'),(6,'A5'),(8,'F5'),(10,'E5'),(12,'F5'),(14,'E5')],[(0,'D5'),(2,'Bb4'),(4,'D5'),(6,'F5'),(8,'E5'),(11,'E5'),(14,'A4')]]
C={}; K=kick(); H=hat(.022); O=hat(.10); S=clap(); D={}; kicks=[]; s=b/4
for k in range(24):
    at=k*bar; j=k%8; light=k<2; stop=k in(15,23); f=hz(R[j]); f=f/2 if f>62 else f
    for i,x in RIFF[k%4]:
        for o,g in ((0,.30),(-1,.17)) if not light else ((0,.24),): q=hz(x)*2**o; C.setdefault(q,bell(q)); m.add('bell',C[q],at+i*s,g*(1.1 if i==0 else .9),.12 if o else -.08)
    for i in range(16):
        if light:
            if i%4==0: m.add('hat',H,at+i*s,.30)
            continue
        if stop and i>=8:
            if i>=12: m.add('snare',S,at+i*s,.22+.09*(i-12)); m.add('snare',S,at+(i+.5)*s,.2+.09*(i-12))
            continue
        if i%4==0 or i in((7,) if j%2 else (10,)): m.add('kick',K,at+i*s,.80); kicks.append(at+i*s)
        if i%4==2: D.setdefault(f,dist(f,1.9*s)); m.add('bass',D[f],at+i*s,.62)
        if i%4==0: D.setdefault((f,0),dist(f,1.8*s)); m.add('bass',D[(f,0)],at+i*s,.42)
        if i in(4,12): m.add('snare',S,at+i*s,.62)
        m.add('hat',O if i%4==2 else H,at+i*s,.42 if i%4==2 else .26,.2)
        if i==15 and j%2: [m.add('hat',H,at+(i+r/3)*s,.3,-.2) for r in range(3)]
    if k in(2,8,16): t=T(3.); m.add('boom',np.tanh(3*np.sin(TAU*np.cumsum(36.7*(1+2.4*np.exp(-t*10)))/SR))*np.exp(-t*1.2),at,.5); m.add('fx',filt(noise(len(t)),3000,'high')*np.exp(-t*1.6),at,.22)
    if k in(1,7): m.add('fx',sweep(2*b,[(0,300,0),(.92,5000,1),(1,6000,0)],.5),at+2*b,.13)
ring=lambda x: x[:,:n]+np.pad(x[:,n:],((0,0),(0,max(0,n-(x.shape[1]-n)))))[:,:n]
pump=np.ones(n); w=int(.2*SR); sh=1-.62*np.exp(-np.arange(w)/(.06*SR))
for q in kicks: i=int(q*SR); e=min(n,i+w); pump[i:e]=np.minimum(pump[i:e],sh[:e-i])
ir=room(1.7); B={k:ring(v) for k,v in m.b.items()}
for k,g in dict(koto=.42,taiko=.62,choir=1.5,flute=.75).items(): B[k]=ring(Z['t_'+k].astype(float))*g
GAIN=dict(bell=1.9,snare=1.7,hat=2.0,fx=1.4,bass=.72,koto=1.3)
B={k:y*GAIN.get(k,1) for k,y in B.items()}; out=np.zeros((2,n))
for k,y in B.items():
    r=dict(bell=.20,koto=.3,choir=.3,flute=.35,snare=.12,taiko=.15,fx=.25).get(k,0)
    if r: x=filt(y,300,'high'); y=y+ring(np.pad(wet(x,ir),((0,0),(0,SR)))[:,:2*n])*r
    if k not in('kick','snare','hat','boom'): y=y*pump
    if k=='bass': y=y+filt(y,[180,1500],'band')*.5
    out+=y
low=filt(out,130); out=out-low+low.mean(0); out=filt(np.concatenate([out[:,-SR:],out],1),30,'high')[:,SR:]; out=np.tanh(out/np.percentile(np.abs(out),99)*1.15)
out=limit(np.concatenate([out[:,-SR:],out,out[:,:SR]],1),1.0,.9); write('phonk.wav',out)
F=np.abs(np.fft.rfft(out[0]))**2; fr=np.fft.rfftfreq(out.shape[1],1/SR); print({f'{lo}-{hi}':round(float(10*np.log10(F[(fr>=lo)&(fr<hi)].sum()/F.sum())),1) for lo,hi in((25,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))},'seam',np.abs(out[:,SR+n]-out[:,SR]).max())
