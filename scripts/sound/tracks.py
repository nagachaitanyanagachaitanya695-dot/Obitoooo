"""KNC theme: dark Japanese trap for the castle. 24 bars at 72, D minor, made so that its end runs into its start."""
from syn import *
BPM=72; b=60/BPM; bar=4*b; BARS=24; L=BARS*bar; m=Mix(L)
CH=[('D2',['D3','F3','A3','E4']),('Bb1',['Bb2','F3','A3','D4']),('G1',['G2','D3','Bb3','F4']),('A1',['A2','E3','A3','C#4'])]
chord=lambda k: CH[(k%8)//2]
MEL=[[(0,'A4'),(.5,'D5'),(1,'E5'),(1.5,'F5'),(2.5,'E5'),(3,'D5')],[(0,'A4'),(2,'Bb4'),(2.5,'A4'),(3,'F4')],[(0,'Bb4'),(.5,'D5'),(1,'F5'),(1.5,'A5'),(2.5,'F5'),(3,'E5')],[(0,'D5'),(2.5,'E5'),(3,'F5'),(3.5,'E5')],
     [(0,'D5'),(.5,'Bb4'),(1,'D5'),(2,'F5'),(3,'E5')],[(0,'D5'),(1,'Bb4'),(2,'A4'),(3,'F4')],[(0,'E5'),(.5,'A4'),(1,'E5'),(1.5,'F5'),(2.5,'E5'),(3,'C#5')],[(0,'A4'),(2,'A4'),(2.5,'Bb4'),(3,'C#5'),(3.5,'E5')]]
kc={}
def K(n,d=2.6,br=1.,bend=.0): return kc.setdefault((n,d,br,bend),koto(hz(n),d,br,bend))
kicks=[]
for k in range(BARS):
    at=k*bar; sec=k//8; j=k%8; root,notes=chord(k); full=sec>0; brk=(k==15 or k==23)
    if j%2==0:
        f=[hz(n) for n in notes]; m.add('pad',pad(f,2*bar+.7,820 if sec==0 else 1150),at,.20 if sec==0 else .17)
        if full: m.add('choir',choir([hz(n) for n in notes[1:]],2*bar+.6,.5,.9),at,.15 if sec==1 else .19)
        t=T(2*bar+.4); m.add('drone',np.sin(TAU*hz(root)*2*t)*env(len(t),.3,.5),at,.10)
    # koto: the tune, then answered an octave deeper, then sparse
    for i,(q,n) in enumerate(MEL[j]):
        g=(.40,.44,.30)[sec]*(1 if q==0 else .84)*(1+.06*rng.normal()); h=.006*rng.random(); long=q==0 or i==len(MEL[j])-1
        m.add('koto',K(n,2.8,1.05,.018 if long else 0.),at+q*b+h,g,-.22+.09*i)
        if sec==1 and q in(0,1,2): m.add('koto',K(n[:-1]+str(int(n[-1])-1),2.4,.85),at+q*b+.012,g*.55,.35)
    if sec==2 or (sec==0 and j>=4):   # running notes behind it
        for i in range(8): n=notes[(i*2+j)%4]; m.add('koto',K(n[:-1]+str(int(n[-1])+1),1.3,.8),at+(i*.5+.25)*b,.10+.03*(i%2),.55*(-1)**i)
    # drums
    if sec==0:
        for q,f,g in ((0,58,.62),(2.5,78,.26),(3.5,92,.22)) if j<4 else ((0,58,.68),(.75,78,.28),(2,64,.42),(2.75,86,.28),(3.5,98,.26)): m.add('taiko',taiko(f,1.7),at+q*b,g,(f-70)/90); 
        if j>=4: [m.add('hat',hat(.028),at+i*.5*b,.10+.05*(i%2==0),.25) for i in range(8)]
        if j==7: [m.add('taiko',taiko(70+5*i,.7),at+(3+i*.125)*b,.10+.035*i,-.5+.13*i) for i in range(8)]
    else:
        pat=((0,.75,2,2.75),(0,1.5,2.25,3.5))[j%2] if not brk else (0,)
        for i,q in enumerate(pat):
            t=T(.34); kd=np.sin(TAU*np.cumsum(47*(1+4.2*np.exp(-t*60)))/SR)*np.exp(-t*11)+filt(noise(len(t)),2500,'high')*np.exp(-t*420)*.25
            m.add('kick',np.tanh(1.8*kd),at+q*b,.74); kicks.append(at+q*b); nx=(list(pat)+[4])[i+1]; f=hz(root)*(1 if hz(root)>45 else 1); f=f/2 if f>80 else f
            m.add('bass',b808(f,min(1.9,(nx-q)*b+.03)),at+q*b,.50)
        for q in (1,3) if not brk else (1,): m.add('snare',clap(),at+q*b,.50,.03)
        if j%4==3 and not brk: m.add('snare',rim(),at+2.75*b,.22,-.3); m.add('snare',rim(),at+3.75*b,.26,.3)
        if not brk:
            for i in range(16):
                q=i*.25
                if j%2==1 and i in(6,7): [m.add('hat',hat(.018),at+(q+r/12)*b,.15+.03*r,.3) for r in range(3)]
                elif j%4==2 and i in(14,15): [m.add('hat',hat(.016),at+(q+r/16)*b,.12+.03*r,-.2+.1*r) for r in range(4)]
                else: m.add('hat',hat(.026+.05*(i==10)),at+q*b,(.21 if i%4==0 else .15 if i%2==0 else .10)*(1+.1*rng.normal()),.18)
            for q,f,g in ((0,54,.34),(2,62,.22),(3.25,88,.17)): m.add('taiko',taiko(f,1.6),at+q*b,g,(f-70)/70)
        else: [m.add('taiko',taiko(62+6*i,.8),at+(2+i*.25)*b,.16+.05*i,-.4+.11*i) for i in range(8)]
    if k in(8,16): m.add('fx',filt(noise(int(3*SR)),3500,'high')*np.exp(-T(3)*1.7),at,.10); m.add('fx',shing(2.4,2500),at,.10); t=T(2.4); m.add('bass',np.sin(TAU*np.cumsum(36.7*(1+1.4*np.exp(-t*8)))/SR)*np.exp(-t*1.4),at,.30)
    if k in(7,15,23): m.add('fx',sweep(2*b,[(0,300,0),(.9,4200,1),(1,5000,0)],.5),at+2*b,.075)
FL=[(16,0,'A5',2.6),(16,3,'G5',.45),(16,3.5,'F5',.45),(17,0,'E5',2.8),(18,0,'F5',1.4),(18,1.5,'A5',.45),(18,2,'D6',1.8),(19,0,'A5',3),(20,0,'Bb5',2.4),(20,2.5,'A5',.45),(20,3,'F5',.9),(21,0,'D5',3.2),(22,0,'E5',1.4),(22,1.5,'F5',.45),(22,2,'A5',1.9),(23,0,'E5',2.2)]
for k,q,n,d in FL: m.add('flute',flute(hz(n),d*b+.12,.03),k*bar+q*b,.27,-.12)
np.savez('tracks.npz',kicks=np.array(kicks),L=L,b=b,**{'t_'+k:v.astype(np.float32) for k,v in m.b.items()}); print({k:round(float(np.abs(v).max()),2) for k,v in m.b.items()})
