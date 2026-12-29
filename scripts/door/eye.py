"""KNC404's own eye: a red iris with four black blades that turn, a dial round it, and the gloss from gloss.py."""
import cv2, numpy as np, json
R=640; N=R*2; y,x=(np.mgrid[0:N,0:N].astype(np.float32)+.5)/N*2-1; r=np.hypot(x,y); t=np.arctan2(y,x); st=lambda a,b,v:(lambda q:q*q*(3-2*q))(np.clip((v-a)/(b-a),0,1)); rng=np.random.default_rng(3)
def ring(n,seed):      # noise that closes round the circle
    g=np.random.default_rng(seed).random((n,)); u=(t/(2*np.pi)+.5)*n; i=np.floor(u).astype(int); f=u-i; f=f*f*(3-2*f); return g[i%n]*(1-f)+g[(i+1)%n]*f
mix=lambda s: np.array([np.interp(r,[p[0] for p in s],[p[1][k] for p in s]) for k in range(3)]).transpose(1,2,0).astype(np.float32)
c=mix([(0,(.30,.0,.01)),(.20,(.98,.25,.10)),(.36,(.96,.10,.08)),(.62,(.78,.03,.06)),(.84,(.56,.012,.045)),(.94,(.26,.0,.025)),(1,(.10,.0,.012))])
fib=.5*ring(150,1)+.3*ring(290,2)+.2*ring(61,4); fib2=ring(37,7); c*=(.80+.38*st(.25,.8,fib)*(.4+.6*st(.12,.5,r)))[...,None]; c+=np.array([.40,.10,.04],np.float32)*(st(.60,.90,fib*.6+fib2*.4)*st(.18,.34,r)*(1-st(.40,.74,r)))[...,None]      # threads of the iris
c*=(1-.55*np.exp(-((r-.70)/.018)**2))[...,None]; nz=np.sqrt(np.clip(1-r*r,0,1)); c*=(.42+.58*nz**.6)[...,None]*(.80+.30*st(-.9,.7,y))[...,None]      # a groove, roundness, shade of the lid
c+=np.array([.62,.10,.05],np.float32)*(np.exp(-((r-.66)/.17)**2)*st(.25,1,np.sin(t)))[...,None]*.55      # light gathers at the lower side, as in glass
g=cv2.imread('gloss.png',-1).astype(np.float32)/65535; g=cv2.resize(g[...,:3][...,::-1]*g[...,3:],(N,N),interpolation=cv2.INTER_CUBIC).clip(0,1)
edge=np.exp(-((r-.982)/.011)**2); c+=(np.array([.95,.13,.16],np.float32)*(.25+.75*st(-.2,1,np.cos(t-2.4)))[...,None]+np.array([.55,.46,.85],np.float32)*(st(.1,1,np.cos(t+.5)))[...,None]*.8)*edge[...,None]*.8
al=1-st(1-3/N,1+1/N,r); small=lambda a: cv2.resize(a.astype(np.float32),(R,R),interpolation=cv2.INTER_AREA)
base=small(c.clip(0,1)*al[...,None]); A=small(al); ga=g.max(-1); gc=np.where(ga[...,None]>1e-4,g/np.maximum(ga[...,None],1e-4),1); ga=ga*al; GA=small(ga); GC=small(gc*ga[...,None])/np.maximum(GA[...,None],1e-4)
w=lambda n,rgb,a: cv2.imwrite(n,(np.dstack([rgb[...,::-1],a]).clip(0,1)*255+.5).astype(np.uint8))
w('base.png',base/np.maximum(A[...,None],1e-3),A); w('shine.png',GC,GA)
# ---- the blades, as one crisp path (100 = radius)
def blade(k,n=4,r0=17.,r1=80.,m=26):
    a0=k*2*np.pi/n; q=np.linspace(0,1,m); rad=r0+(r1-r0)*q; mid=a0+1.25*q**1.15; hw=.50*(1-q**1.5)*(1-.30*np.exp(-((q-.16)/.15)**2))+.015; hook=.42*np.clip((q-.60)/.40,0,1)**1.7
    P=[(rad[i],mid[i]-hw[i]*.42+hook[i]) for i in range(m)]+[(rad[i],mid[i]+hw[i]*.80+hook[i]) for i in range(m-1,-1,-1)]; return 'M'+'L'.join(f'{rr*np.cos(a):.1f} {rr*np.sin(a):.1f}' for rr,a in P)+'Z'
path=''.join(blade(k) for k in range(4)); json.dump(path,open('blades.json','w')); print(len(path),'letters of path')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="{R}" height="{R}"><g fill="#070104"><path d="{path}"/><circle r="19"/></g><g fill="none" stroke="#070104"><circle r="82" stroke-width="5.5" stroke-dasharray="22.6 9.6"/><circle r="91" stroke-width="2.2" stroke-dasharray="1.5 4.45"/></g><circle r="6.5" fill="#b30a16"/><circle r="3.4" fill="#070104"/></svg>'''; open('blades.svg','w').write(svg)
