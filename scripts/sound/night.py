"""KNC night: calm and wide. 84 a minute, A minor, 28 bars = 80 seconds. Koto, flute, warm voices, a soft low pulse and a slow beat. All made here."""
from syn import *
BPM=84; b=60/BPM; bar=4*b; BARS=28; L=BARS*bar; n=int(round(L*SR)); m=Mix(L+6)
CH=[('A1',['A2','E3','B3','C4']),('F1',['F2','C3','A3','E4']),('C2',['C3','G3','B3','E4']),('G1',['G2','D3','B3','D4']),('A1',['A2','E3','B3','C4']),('F1',['F2','C3','A3','E4']),('D2',['D3','A3','C4','F4']),('E1',['E2','B2','G3','D4'])]
TUNE=[[(0,'E5',1.5),(1.5,'D5',.5),(2,'C5',2)],[(0,'A4',1.5),(1.5,'C5',.5),(2,'E5',2)],[(0,'G5',2),(2,'E5',1),(3,'D5',1)],[(0,'D5',3),(3,'E5',1)],[(0,'A5',1.5),(1.5,'G5',.5),(2,'E5',2)],[(0,'C5',1),(1,'D5',1),(2,'E5',2)],[(0,'F5',1.5),(1.5,'E5',.5),(2,'D5',1),(3,'C5',1)],[(0,'B4',3.6)]]
up=lambda x,k=1: x[:-1]+str(int(x[-1])+k); kc={}; K=lambda x,d=2.6,br=.9,be=0.: kc.setdefault((x,d,br,be),koto(hz(x),d,br,be)); fc={}
def soft(): t=T(.5); return np.sin(TAU*np.cumsum(46*(1+2.2*np.exp(-t*38)))/SR)*np.exp(-t*8.5)*env(len(t),.002,.1)
def sub(f,d): t=T(d); return (np.sin(TAU*f*t)+.22*np.sin(TAU*2*f*t))*env(len(t),.03,.25)*np.exp(-t*.35)
kd=soft(); hats=[hat(.02),hat(.035)]
for k in range(BARS):
    at=k*bar; j=k%8; root,notes=CH[j]; part=0 if k<4 else 1 if k<12 else 2 if k<20 else 3; fs=[hz(x) for x in notes]
    m.add('pad',pad(fs,bar+1.0,700+160*part),at,.24); m.add('choir',choir([hz(x) for x in notes[1:]],bar+.9,.7,.9),at,(.07,.12,.17,.13)[part])
    f=hz(root); f=f*2 if f<40 else f
    if part: m.add('sub',sub(f,1.9*b),at,.40); m.add('sub',sub(f,1.4*b),at+2.5*b,.30)
    pat=[0,1,2,3,2,1,3,2]
    for i,p in enumerate(pat):
        x=up(notes[p]); m.add('koto',K(x,2.4,.8),at+i*.5*b+.006*rng.random(),(.20,.17,.15,.18)[part]*(1.15 if i==0 else .9+.1*rng.random()),-.45+.13*i)
    if part in(0,2,3) and j<8:
        for q,x,d in TUNE[j]:
            if part==0 and j%2: continue
            if part in(2,): fc.setdefault((x,d),flute(hz(x),d*b+.25)); m.add('flute',fc[(x,d)],at+q*b,.30,.12)
            m.add('koto',K(x,3.2,1.05,.014 if d>1.4 else 0.),at+q*b,(.30,.0,.16,.34)[part],.1)
    if part==1 and j%2==1:
        for q,x in((2.5,'E5'),(3,'G5'),(3.5,'A5')): m.add('koto',K(x,2.6,1.),at+q*b,.22,.3)
    if part:
        for q in((0,2.5) if j%2 else (0,1.75,2.5)): m.add('kick',kd,at+q*b,.55)
        for q in(1,3): m.add('rim',rim(),at+q*b,.22,-.08); m.add('rim',filt(clap(),2600),at+q*b,.13)
        for i in range(8): m.add('hat',hats[i%2],at+(i*.5+(.06 if i%2 else 0))*b,.085+.03*(i%2),.25)
    if j in(0,4): m.add('taiko',taiko(56,2.),at,.34)
    if j==7: [m.add('taiko',taiko(66+6*i,1.1),at+(2+i*.5)*b,.12+.05*i,-.3+.2*i) for i in range(4)]
    if k in(4,12,20): m.add('shine',shing(2.4,2100,.06),at,.10)
    if k in(3,11,19,27): m.add('air',sweep(2*b,[(0,300,0),(.95,3600,1),(1,4200,0)],.5),at+2*b,.05)
ring=lambda x: x[:,:n]+np.pad(x[:,n:],((0,0),(0,max(0,2*n-x.shape[1]))))[:,:n]
ir=room(2.6); out=np.zeros((2,n)); WET=dict(koto=.34,flute=.42,choir=.4,pad=.18,rim=.2,taiko=.25,shine=.5,air=.2); G=dict(koto=1.5,flute=1.1,choir=1.3,pad=1.0,sub=.95,hat=.9)
for k,v in m.b.items():
    y=ring(v)*G.get(k,1); r=WET.get(k,0)
    if r: x=filt(y,240,'high'); y=y+ring(np.pad(wet(x,ir),((0,0),(0,SR)))[:,:2*n])*r
    out+=y
low=filt(out,120); out=out-low+low.mean(0); out=filt(np.concatenate([out[:,-SR:],out],1),32,'high')[:,SR:]; out=np.tanh(out/np.percentile(np.abs(out),99.5)*.85)
out=limit(np.concatenate([out[:,-SR:],out,out[:,:SR]],1),1.0,.86); write('night.wav',out); print('seconds',out.shape[1]/SR)
F=np.abs(np.fft.rfft(out[0]))**2; fr=np.fft.rfftfreq(out.shape[1],1/SR); print({f'{lo}-{hi}':round(float(10*np.log10(F[(fr>=lo)&(fr<hi)].sum()/F.sum())),1) for lo,hi in((25,60),(60,120),(120,250),(250,500),(500,2000),(2000,6000),(6000,16000))}); w=SR//2; e=np.sqrt((out**2).mean(0)[:len(out[0])//w*w].reshape(-1,w).mean(1)); print('loudness over time',np.round(20*np.log10(e[::8]+1e-9)).astype(int).tolist())
