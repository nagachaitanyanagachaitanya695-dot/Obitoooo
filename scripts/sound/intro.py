"""The KNC sound: the vortex breathes in, the blade is drawn, three hits for three letters (K, N, C), then everything rushes past."""
from syn import *
m=Mix(8.4); A,B,C=3.28,3.50,3.84   # the letters stand at 3.84 s
# the vortex: a deep breath that gets higher and stops just before the letters
m.add('wind',sweep(3.22,[(0,120,.0),(.35,260,.25),(.8,1100,.75),(.97,3400,1.),(1,3800,0)],.6),.02,.085)
t=T(3.2); m.add('low',np.sin(TAU*np.cumsum(30+26*(t/3.2)**2)/SR)*(t/3.2)**1.6*env(len(t),.4,.03),.02,.22)
for i,(n,p) in enumerate((('D3',-.5),('A3',.5),('E4',-.3),('F4',.3))): x=saws(hz(n),2.9-.35*i,.01)*(T(2.9-.35*i)/(2.9-.35*i))**2.2; m.add('rise',filt(x,1500+500*i)*env(x.shape[1],.2,.02),.33+.35*i,.062)
for i,n in enumerate(('D5','A4','E5','F5','A5')): m.add('koto',koto(hz(n),2.4,1.1,.02),1.05+.42*i,.16+.02*i,(-1)**i*.45)
m.add('blade',shing(1.5,2350,.09),2.70,.26); m.add('wind',sweep(.55,[(0,900,0),(.6,5200,1),(1,9000,0)],.4),2.62,.10)
# K, N ...
for at,f,g in ((A,74,.60),(B,66,.70)): m.add('drum',taiko(f,1.3,1.1),at,g); m.add('drum',taiko(f*1.5,.8,1.),at,.22,.3); m.add('brass',filt(saws(hz('D3'),.30)+saws(hz('A3'),.30),1500)*env(int(.30*SR),.004,.16),at,.27)
# ... C: everything at once
m.add('drum',taiko(46,2.6,1.3),C,1.0); m.add('drum',taiko(92,1.6,1.2),C,.45); t=T(3.2); m.add('sub',np.tanh(1.9*np.sin(TAU*np.cumsum(36.7*(1+1.7*np.exp(-t*9)))/SR))*np.exp(-t*1.05)*env(len(t),.002,.5),C,.60)
m.add('drum',filt(noise(int(1.6*SR)),[60,900],'band')*np.exp(-T(1.6)*5),C,.7)
br=sum(saws(hz(n),3.0,.006) for n in('D2','A2','D3','A3','D4','E4'))/2.4; tt=T(3.0); m.add('brass',(filt(br,3200)*np.exp(-tt*2.3)+filt(br,900)*np.exp(-tt*.9))*env(len(tt),.004,.8),C,.48)
m.add('choir',choir([hz(n) for n in('D3','A3','D4','E4','A4')],3.4,.03,1.6),C,.34)
for n,p in(('D4',-.5),('A4',.5),('D5',-.2),('E5',.25),('A5',0)): m.add('koto',koto(hz(n),3.4,1.25,.012),C+.012*abs(p)*4,.24,p)
m.add('blade',shing(2.6,2780,.02),C,.20)
# the camera flies through the letters
m.add('wind',sweep(1.75,[(0,300,0),(.45,1700,.8),(.62,2600,1),(1,240,0)],.55),5.02,.075); m.add('sub',np.sin(TAU*np.cumsum(np.linspace(62,29,int(1.5*SR)))/SR)*env(int(1.5*SR),.5,.8),5.15,.24)
ir=room(4.2); send=dict(wind=.10,low=0,rise=.25,koto=.45,blade=.5,drum=.22,brass=.28,sub=0,choir=.45); N=int(8.4*SR); out=np.zeros((2,N))
for k,b in m.b.items(): out+=b[:,:N]+(wet(filt(b,180,'high'),ir)[:,:N]*send[k]*1.15 if send[k] else 0)

# the hard part: a long distorted 808 dive and a slammed kick on the C, small ones on K and N
for at,g,d in ((A,.55,.20),(B,.60,.30),(C,1.5,3.4)):
    t=T(d); x=np.tanh(5*np.sin(TAU*np.cumsum(36.7*(1+3.2*np.exp(-t*11)))/SR))*np.exp(-t*(.85 if d>1 else 5))*env(len(t),.001,min(.6,d/2)); x=x+filt(x,[160,1200],'band')*.6
    k=np.tanh(4*np.sin(TAU*np.cumsum(52*(1+6*np.exp(-T(.3)*60)))/SR)*np.exp(-T(.3)*9)+filt(noise(int(.3*SR)),1800,'high')*np.exp(-T(.3)*150)*1.4)
    for y,q in((x,.9),(k,1.1)): i=int(at*SR); e=min(N,i+len(y)); out[:,i:e]+=y[:e-i]*g*q
out=filt(out,26,'high'); out*=1/np.abs(out).max(); duck=np.ones(N); i=int((A-.09)*SR); duck[i:int(A*SR)]=np.linspace(1,.08,int(A*SR)-i)   # a moment of silence makes the hit bigger
out*=duck; out=limit(out,2.6,.95)*env(N,.02,1.3); write('intro.wav',out); print('intro',N/SR,'s, loudest at',round(np.abs(out).max(0).argmax()/SR,2))
# the sword, for taps
s=sweep(.42,[(0,700,.1),(.35,3600,1),(1,900,0)],.45)*.5; z=shing(1.1,3100,.03)*.55; y=np.zeros((2,int(1.25*SR))); y[:,:s.shape[1]]+=s; o=int(.07*SR); y[:,o:o+z.shape[1]]+=z; y+=wet(y,room(1.6))[:,:y.shape[1]]*.35; y*=.6/np.abs(y).max(); write('slash.wav',y*env(y.shape[1],.002,.3))
