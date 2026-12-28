"""The picture, alive: it is only bent softly and lit, never redrawn. Five seconds that run into their own start."""
import sys, subprocess, cv2, numpy as np
from parts import *
W,H=1080,1252; N=150; FPS=30; Q=4; P2=2*np.pi; rng=np.random.default_rng(5)
I=cv2.resize(cv2.imread('x2.png')[...,::-1],(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
X,Y,lum,halo,line,S,fig=masks(I,W,H); k=W/SW; halo=halo*(1-fig)*smooth(.5,.8,lum); line=line*(1-fig)*(1-((X>625)&(X<742)&(Y>690)&(Y<792))*1.)
# ---- how everything moves, at a quarter of the size (it is smooth anyway)
w,h=W//Q,H//Q; x,y=grid(w,h); sm=lambda a: cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)
still=1-np.maximum.reduce([1-smooth(.8,1.25,np.hypot((x-474)/50,(y-152)/44)),1-smooth(.85,1.25,np.hypot((x-296)/66,(y-302)/46)),1-smooth(.8,1.2,np.hypot((x-372)/60,(y-965)/55)),1-smooth(.8,1.2,np.hypot((x-610)/92,(y-1000)/62)),smooth(985,1015,y-.00018*(x-430)**2*0)*(1-smooth(330,470,abs(x-430))),1-smooth(.8,1.2,np.hypot((x-655)/32,(y-585)/46))])
cl=[]
for p,A,sg,kk,ph in CLOTH.values(): u,d,nx,ny=along(p,x,y); cl.append((smooth(.05,1,u)**1.15*(1-smooth(sg*.8,sg*1.9,d))*A,u,nx,ny,kk,ph))
for p,A,sg,ph in HAIR: u,d,nx,ny=along(p,x,y); cl.append((smooth(.1,1,u)*(1-smooth(sg*.7,sg*1.8,d))*A,u,nx,ny,.5,ph))
st=[]
for cx,cy,a,b,A,r,ph in STONES: q=np.hypot((x-cx)/a,(y-cy)/b); st.append((1-smooth(1.0,1.75,q),cx,cy,A,np.radians(r),ph))
rock=np.maximum.reduce([s[0] for s in st]); lines=np.maximum(sm(line),sm(halo)); solid=np.maximum(sm(fig),np.maximum(lines,rock)); solid=np.maximum(solid,((np.hypot(x-292,y-205)<100)|(np.hypot(x-469,y-104)<92)|(y>1000)).astype(float))
far=cv2.distanceTransform((solid<.3).astype(np.uint8),cv2.DIST_L2,5)*(SW/w); air=smooth(3,34,far)*smooth(.05,.16,cv2.GaussianBlur(sm(lum),(0,0),9)); air=cv2.GaussianBlur(air.astype(np.float32),(0,0),2)
def field(t):
    dx,dy=np.zeros((h,w)),np.zeros((h,w)); tot=np.zeros((h,w))
    for a,u,nx,ny,kk,ph in cl:
        v=.72*np.sin(P2*(kk*u-t+ph))+.34*np.sin(P2*(1.7*kk*u-2*t+ph*1.7)); dx+=a*nx*v; dy+=a*ny*v
    m=1-smooth(.75,1.3,np.hypot((x-474)/165,(y-262)/200)); dy-=1.6*np.sin(P2*t)*m      # he breathes
    dx*=still; dy*=still
    for q,cx,cy,A,r,ph in st:
        s=np.sin(P2*(t+ph)); g=r*np.sin(P2*(t+ph)+1.1); X0,Y0=x-cx,y-cy; dx=dx*(1-q)+q*(-Y0*g+.35*A*np.cos(P2*(t+ph))); dy=dy*(1-q)+q*(X0*g+A*s)
    dx+=air*(7*np.sin(P2*(x*.0041+y*.0026-t))+4*np.sin(P2*(y*.0062-x*.0021+t)+1.3)); dy+=air*(6*np.sin(P2*(x*.0033-y*.0037-t)+2.1)+3.5*np.sin(P2*(x*.0068+y*.0018-t)+.4))
    o=1-smooth(1.05,1.9,np.hypot(x-ORB[0],y-ORB[1])/ORB[2]); dy=dy*(1-o)+o*3.2*np.sin(P2*t+.6); dx=dx*(1-o)
    return dx,dy
gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
# ---- light
rs=np.hypot(X-HALO[0],Y-HALO[1]); ang=np.arctan2(Y-HALO[1],X-HALO[0])/P2
def dot(L,cx,cy,r,c): 
    r*=k/2; cx,cy=cx*k/2,cy*k/2; R=int(r*3+2); x0,y0=max(0,int(cx)-R),max(0,int(cy)-R); x1,y1=min(L.shape[1],int(cx)+R+1),min(L.shape[0],int(cy)+R+1)
    if x1<=x0 or y1<=y0: return
    yy,xx=np.mgrid[y0:y1,x0:x1]; L[y0:y1,x0:x1]+=np.exp(-((xx-cx)**2+(yy-cy)**2)/(r*r))[...,None]*np.array(c,np.float32)
def star(L,cx,cy,r,p):
    if p<.02: return
    c=(int(cx*k/2*16),int(cy*k/2*16)); q=int(r*k/2*16)
    for a,b in((1,0),(0,1)): cv2.line(L,(c[0]-a*q,c[1]-b*q),(c[0]+a*q,c[1]+b*q),(p*.8,p*.75,p),1,cv2.LINE_AA,4)
    dot(L,cx,cy,r*.22,(p,p,p))
EM=[(rng.uniform(40,900),rng.uniform(300,1080),rng.uniform(110,260),rng.uniform(6,22),rng.uniform(.9,2.0),rng.random(),rng.uniform(.35,.9)) for _ in range(44)]+[(290+rng.normal()*36,rng.uniform(215,262),rng.uniform(50,120),rng.uniform(4,12),rng.uniform(.8,1.5),rng.random(),.9) for _ in range(12)]
ARC=[]
for f0 in(4,17,33,46,62,75,90,104,121,136):
    a=rng.uniform(0,P2); p=[(np.cos(a)*36,np.sin(a)*36)]
    for _ in range(5): a+=rng.normal()*.5; p.append((p[-1][0]+np.cos(a)*rng.uniform(5,11),p[-1][1]+np.sin(a)*rng.uniform(5,11)))
    ARC.append((f0,np.array(p)))
glow=np.array([.62,.46,1.],np.float32); white=np.array([1.,.95,1.],np.float32)
def frame(n):
    t=n/N; dx,dy=field(t); D=[cv2.resize(d.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*k for d in(dx,dy)]; mx,my=gx-D[0],gy-D[1]; o=cv2.remap(I,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    # the orb turns inside
    cx,cy=ORB[0]*k,(ORB[1]+3.2*np.sin(P2*t+.6))*k; R=int(44*k); x0,y0=int(cx)-R,int(cy)-R; yy,xx=np.mgrid[y0:y0+2*R,x0:x0+2*R].astype(np.float32); a=P2*t; ux,uy=xx-cx,yy-cy; rr=np.hypot(ux,uy)/k
    tn=cv2.remap(I,(ORB[0]*k+ux*np.cos(a)+uy*np.sin(a)).astype(np.float32),(ORB[1]*k-ux*np.sin(a)+uy*np.cos(a)).astype(np.float32),cv2.INTER_CUBIC); q=(1-smooth(27,34,rr))[...,None]; fl=1+.55*max(0,np.sin(P2*3*t))*np.sin(P2*7*t)**2; o[y0:y0+2*R,x0:x0+2*R]=o[y0:y0+2*R,x0:x0+2*R]*(1-q)+np.clip(tn*fl,0,1.2)*q
    # light that runs through the rings and down around him
    run=np.zeros((H,W),np.float32)
    for (pts,ph),s in zip(RINGS,S): z=((t-ph)%1)/.30*1.5-.2; b=z-s; run=np.maximum(run,np.where((s>-5)&(b>-.06),np.exp(-np.maximum(b,0)/.20)*smooth(-.06,.02,b),0)*(1 if z<1.5 else 0))
    run*=line; da=(ang-t+.5)%1-.5; ring=halo*np.exp(-(da/.055)**2)
    lm=cv2.remap(line,mx,my,cv2.INTER_LINEAR); o*=1-(lm*(1-np.clip(run*1.7,0,1)))[...,None]*np.array([.20,.25,.03],np.float32)
    L=np.zeros((H//2,W//2,3),np.float32); src=cv2.resize(run*2.0+ring*.9+halo*(.10+.10*np.sin(P2*t)),(W//2,H//2),interpolation=cv2.INTER_AREA)
    for e,ey0,rise,sw,r,ph,p in EM: z=(t+ph)%1; dot(L,e+sw*np.sin(P2*(z+ph)),ey0-rise*z,r,np.array([.8,.7,1.])*p*np.sin(np.pi*z)**1.3)
    for f0,p in ARC:
        z=(n-f0)%N
        if z<5: pts=(p+np.array([ORB[0],ORB[1]+3.2*np.sin(P2*t+.6)])+rng.normal(size=p.shape)*1.1)*k/2; cv2.polylines(L,[np.int32(pts*16)],False,tuple(float(v)*(1-.18*z) for v in(.95,.85,1.)),1,cv2.LINE_AA,4)
    for i,(sx,sy) in enumerate(STARS): star(L,sx,sy,9,max(0,np.sin(P2*(t+i*.19)))**3*.9)
    e=np.exp(-((t-.56)/.045)**2); 
    for i,(ex,ey) in enumerate(EYES): dot(L,ex,ey-1.6*np.sin(P2*t)*.8,7-i*1.5,glow*(.30+.10*np.sin(P2*2*t)+.8*e)); star(L,ex,ey,20*e+.1,e)
    sharp=L.copy(); G=L+src[...,None]*white; g=cv2.GaussianBlur(G,(0,0),3.2*k)*1.1+cv2.GaussianBlur(G,(0,0),11*k)*1.5; pu=.30+.16*np.sin(P2*2*t)+.12*np.sin(P2*5*t+1); dot(g,ORB[0],ORB[1]+3.2*np.sin(P2*t+.6),62,glow*pu)
    A=cv2.resize(g*glow+sharp*.9+src[...,None]*np.array([.26,.17,.40],np.float32),(W,H),interpolation=cv2.INTER_LINEAR); hole=1-.82*np.exp(-(np.hypot(X-ORB[0],Y-ORB[1])/31)**6); A*=hole[...,None]; A*=(1-.55*fig*(1-smooth(.0,.35,cv2.GaussianBlur(fig,(0,0),2)*0+lum)))[...,None]*1.0
    o=1-(1-np.clip(o,0,1))*(1-np.clip(A,0,.96)); c=np.clip(lm*1.4+cv2.GaussianBlur(run,(0,0),5*k)*1.5,0,1)[...,None]; o=o*(1-c)+np.minimum(o,np.array([.945,.885,1.],np.float32)*np.maximum(o.max(-1,keepdims=True),.2))*c; return (np.clip(o,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='look':
        fr=[frame(int(v)) for v in sys.argv[2:]]; cv2.imwrite('v4.png',np.hstack([cv2.resize(f,(560,649),interpolation=cv2.INTER_AREA) for f in fr])[...,::-1])
    else:
        a,b=int(sys.argv[2]),int(sys.argv[3]); f=open(f'raw{a:03d}','wb'); [f.write(frame(n).tobytes()) for n in range(a,b)]; f.close()
