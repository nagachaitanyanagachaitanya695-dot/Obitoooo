"""The boy, his new hand and the light of the eye, on black."""
import cv2, numpy as np, json, sys
from scipy import ndimage as nd
def poly(p,H=2174,W=1876,S=16):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.int32(np.array(p,float)*2*S)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
S2=2; A=np.load('a.npy').astype(np.float32); F=np.load('F.npy').astype(np.float32); H,W=A.shape; EYE=np.array([262.,132.])*2; ER=88*2; WR=np.array([321.,337.])*2; PXM=720*2.      # eye, wrist, size of the hand (px per metre)
OLD=poly([(228,250),(332,250),(338,296),(332,309),(329.5,317),(330.5,325),(325,332.5),(317,336),(309,334.5),(302.5,330.5),(297,327),(284,322),(262,314),(228,304)])      # his open hand, down to the first band
red=np.array([1.,.10,.13],np.float32); cool=np.array([.74,.68,1.],np.float32); step=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hand(name,i,glow=1.):
    """the 3D hand as a drawing: flat tones, dark lines, light on its edges"""
    n=cv2.imread(f'../hand/{name}_{i:02d}n.png',-1).astype(np.float32)/65535; q=cv2.imread(f'../hand/{name}_{i:02d}a.png',-1).astype(np.float32)/65535; inf=json.load(open(f'../hand/{name}.json'))[i]; R=n.shape[0]; k=PXM*inf['z']/R; w=np.array(inf['wrist'])*R
    al=n[...,3]; N=(n[...,:3][...,::-1]*2-1)*np.array([1,1,-1],np.float32); N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-3); N=cv2.GaussianBlur(N,(0,0),2.2); ao=cv2.GaussianBlur(q[...,2],(0,0),2.5)
    L=lambda *v: N@(np.array(v,np.float32)/np.linalg.norm(v)); up=L(.05,1,.45); side=L(1,.15,.25); left=L(-1,.1,.35); c=np.zeros(N.shape,np.float32)+np.array([.030,.026,.052],np.float32)
    c+=np.array([.050,.045,.085],np.float32)*step(L(.3,.5,.8),.35,.45)[...,None]*ao[...,None]; c+=np.array([.05,.045,.08],np.float32)*step(L(.35,.45,.8),.78,.84)[...,None]*step(ao,.45,.7)[...,None]
    c+=red*glow*(.16*step(up,.30,.42)+.34*step(up,.78,.85))[...,None]*step(ao,.25,.6)[...,None]; c+=cool*(.62*step(side,.80,.88)*step(1-N[...,2],.25,.5))[...,None]*step(ao,.3,.7)[...,None]; c+=(red*.75*glow+cool*.12)*(step(left,.80,.90)*step(1-N[...,2],.3,.55))[...,None]*step(ao,.3,.7)[...,None]
    g=np.sqrt(sum(cv2.Sobel(N[...,j],cv2.CV_32F,1,0,ksize=3)**2+cv2.Sobel(N[...,j],cv2.CV_32F,0,1,ksize=3)**2 for j in range(3))); line=step(g,1.5,2.6)*(cv2.erode((al>.9).astype(np.uint8),np.ones((5,5)))>0); c*=(1-.9*cv2.GaussianBlur(line.astype(np.float32),(0,0),1.2))[...,None]; c*=(.35+.65*step(ao,.15,.75))[...,None]
    M=np.float32([[k,0,WR[0]-k*w[0]],[0,k,WR[1]-k*w[1]]]); f=lambda x: cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_AREA)
    al8=cv2.GaussianBlur(al,(0,0),.5/k) if k<1 else al; p=cv2.GaussianBlur(c*al[...,None],(0,0),.42/k) if k<1 else c*al[...,None]; tip=np.array(inf['tip'])*R*k+WR-k*w; return f(p),f(al8),tip
def light(a):
    """a line of light on his edges: red on the side of the eye, cool from behind"""
    d=nd.distance_transform_edt(a>.5).astype(np.float32); b=cv2.GaussianBlur(a,(0,0),5); gx,gy=-cv2.Sobel(b,cv2.CV_32F,1,0,ksize=5),-cv2.Sobel(b,cv2.CV_32F,0,1,ksize=5); m=np.sqrt(gx*gx+gy*gy)+1e-6; gx/=m; gy/=m; y,x=np.mgrid[0:H,0:W].astype(np.float32); ex,ey=EYE[0]-x,EYE[1]-y; r=np.sqrt(ex*ex+ey*ey)+1; fall=1/(1+(r/(300*2))**2)
    thin=np.exp(-(np.maximum(d-1,0)/2.6)**2)*(a>.3); soft=np.exp(-d/16)*(a>.3); rl=np.clip((gx*ex+gy*ey)/r+.15,0,1); cl=np.clip(gx*.55-gy*.62+.12,0,1)+.6*np.clip(-gx*.9+gy*.1-.1,0,1)*(1-fall)
    return (red*((thin*1.15+soft*.30)*rl*fall*1.25)[...,None]).astype(np.float32),(cool*((thin*.62+soft*.10)*cl)[...,None]).astype(np.float32),fall
def still(name='u',i=0,eye=True):
    a=A*(1-OLD); hp,ha,tip=hand(name,i); lum=F@np.array([.3,.5,.2],np.float32); R,C,fall=light(np.maximum(a,ha)); base=F*(1+red*.55*fall[...,None])+red*(.035*fall*step(lum,.0,.12))[...,None]; dark=1-step(lum,.35,.7)
    fig=(base+(R+C)*dark[...,None])*a[...,None]; o=hp*(1-a[...,None])+fig
    if eye: y,x=np.mgrid[0:H,0:W]; q=np.hypot(x-EYE[0],y-EYE[1]); o+=red*(.30*np.exp(-np.maximum(q-ER,0)/60)*(q>ER))[...,None]; o=eyeball(o)
    return o,tip
def eyeball(o,turn=.3):
    import subprocess
    for n in ('base','blades','shine'):
        p=cv2.imread(f'../eye/{n}.png',-1).astype(np.float32)/255; k=2*ER/p.shape[0]
        M=cv2.getRotationMatrix2D((p.shape[1]/2,p.shape[0]/2),np.degrees(turn) if n=='blades' else 0,k); M[:,2]+=EYE-np.array(p.shape[:2])/2; al=p[...,3:]; pm=cv2.warpAffine(p[...,:3][...,::-1]*al,M,(W,H),flags=cv2.INTER_AREA); am=cv2.warpAffine(al,M,(W,H),flags=cv2.INTER_AREA)[...,None]; o=o*(1-am)+pm
    return o
if __name__=='__main__':
    o,tip=still(); print('fingertip',(tip/2).round(1)); v=(o.clip(0,1)*255).astype(np.uint8)[...,::-1]; a=cv2.resize(v,(863,1000),interpolation=cv2.INTER_AREA); b=cv2.resize(v[2*40:2*400,2*180:2*560],(1055,1000),interpolation=cv2.INTER_CUBIC); cv2.imwrite('c.png',np.hstack([a,b]))
