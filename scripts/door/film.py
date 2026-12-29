"""Five seconds that run into their own start. Only he is there: cloth and hair move, he breathes, the finger taps twice, the light of the eye breathes on him."""
import sys, os, cv2, numpy as np
sys.path.insert(0,'.'); sys.path.append('../door')
import parts as P
from comp import *
N,FPS,K=150,30,2; X0,Y0,FW,FH=65.,52.,1120,1424; Z=1.4; P2=2*np.pi; Q=4; NP=16
def tapping(t):      # two pokes, then he waits: 2.5 s
    s=(t*2%1)*2.5; bump=lambda c,w: np.exp(-((s-c)/w)**2); return float(np.clip(bump(.42,.12)+bump(.92,.12),0,1))
# ---- how he moves, at a quarter of the size
w,h=W//Q,H//Q; x,y=np.meshgrid((np.arange(w)+.5)*938/w,(np.arange(h)+.5)*1087/h); sm=P.smooth
still=1-np.maximum.reduce([1-sm(.8,1.3,np.hypot((x-474)/50,(y-156)/46)),1-sm(.95,1.45,np.hypot((x-318)/52,(y-318)/52)),1-sm(.8,1.2,np.hypot((x-352)/62,(y-955)/70)),1-sm(.8,1.2,np.hypot((x-606)/92,(y-1000)/84)),1-sm(.8,1.2,np.hypot((x-655)/32,(y-585)/46))])
cl=[]
for n,(p,A_,sg,kk,ph) in P.CLOTH.items(): u,d,nx,ny=P.along(p,x,y); cl.append((sm(.05,1,u)**1.1*(1-sm(sg*.9,sg*2.1,d))*A_*1.35,u,nx,ny,kk,ph))
for p,A_,sg,ph in P.HAIR: u,d,nx,ny=P.along(p,x,y); cl.append((sm(.1,1,u)*(1-sm(sg*.8,sg*2,d))*A_*1.3,u,nx,ny,.5,ph))
def field(t):
    dx,dy=np.zeros((h,w)),np.zeros((h,w))
    for a_,u,nx,ny,kk,ph in cl: v=.74*np.sin(P2*(kk*u-t+ph))+.36*np.sin(P2*(1.7*kk*u-2*t+ph*1.7)); dx+=a_*nx*v; dy+=a_*ny*v
    m=1-sm(.75,1.3,np.hypot((x-474)/165,(y-262)/200)); dy-=1.7*np.sin(P2*t)*m*still; hd=1-sm(.8,1.4,np.hypot((x-474)/80,(y-130)/85)); return dx*still,dy*still-1.7*np.sin(P2*t)*hd*(1-still)
def prepare():
    a=A*(1-OLD); hs=[hand('v',i) for i in range(NP)]; lum=F@np.array([.3,.5,.2],np.float32); R_,C_,fall=light(np.maximum(a,hs[0][1])); dark=(1-step(lum,.35,.7))[...,None]
    cold=(F+C_*dark)*a[...,None]; warm=(F*(red*.55*fall[...,None])+red*(.035*fall*step(lum,.0,.12))[...,None]+R_*dark)*a[...,None]
    bx=(slice(2*195,2*375),slice(2*215,2*385)); np.savez('ready.npz',cold=np.dstack([cold,a]).astype(np.float16),warm=warm.astype(np.float16),hp=np.array([s[0][bx] for s in hs],np.float16),ha=np.array([s[1][bx] for s in hs],np.float16))
gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); D=None
def frame(n,big=False):
    global D
    if D is None: z=np.load('ready.npz'); D={k:z[k].astype(np.float32) for k in z.files}
    t=n/N; dx,dy=field(t); mx,my=[g-cv2.resize(d.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*2 for g,d in((gx,dx),(gy,dy))]; tap=tapping(t); glow=.90+.10*np.sin(P2*2*t)+.16*tap
    c=cv2.remap(D['cold'],mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); o=c[...,:3]+cv2.remap(D['warm'],mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)*glow; al=c[...,3:].clip(0,1); i=int(round(tap*(NP-1))); ys,xs=slice(2*195,2*375),slice(2*215,2*385)
    o[ys,xs]+=D['hp'][i]*(1-al[ys,xs])
    ey=(141-1.7*np.sin(P2*t))*2; r2=((gx-467.5*2)/1.25)**2+((gy-ey)*1.1)**2; o+=np.array([1.,.10,.08],np.float32)*((.16+.22*tap+.05*np.sin(P2*2*t))*np.exp(-r2/(15*2)**2))[...,None]
    s=2. if big else Z; ow,oh=(int(800*s),int(round(800*s*FH/FW))) if big else (FW,FH); M=np.float32([[s/2,0,-X0*s],[0,s/2,-Y0*s]]); o=np.clip(o,0,1); o=o if big else cv2.GaussianBlur(o,(0,0),.42)
    o=cv2.warpAffine(o,M,(ow,oh),flags=cv2.INTER_CUBIC if big else cv2.INTER_AREA,borderMode=cv2.BORDER_CONSTANT); o=np.where(o.max(-1,keepdims=True)<.006,0,o); return (np.clip(o,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    c=sys.argv[1]
    if c=='ready': prepare()
    elif c=='look': cv2.imwrite('f.png',np.hstack([cv2.resize(frame(int(v)),(560,712),interpolation=cv2.INTER_AREA) for v in sys.argv[2:]])[...,::-1])
    elif c=='poster': cv2.imwrite('poster.png',frame(0,True)[...,::-1])
    else:
        with open(f'raw{int(sys.argv[2]):03d}','wb') as f: [f.write(frame(n).tobytes()) for n in range(int(sys.argv[2]),int(sys.argv[3]))]
