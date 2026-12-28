"""What is what in the picture. All places in pixels of the original (938 x 1087)."""
import cv2, numpy as np
from scipy.spatial import cKDTree
SW,SH=938,1087
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def grid(w,h): return np.meshgrid((np.arange(w)+.5)*SW/w,(np.arange(h)+.5)*SH/h)
# cloth: way from where it hangs to its free end | how far the end moves | half its width | waves along it | start
CLOTH=dict(
 cape =([(335,335),(270,345),(200,365),(118,420)],8,34,.8,.0), cape2=([(345,400),(290,440),(240,455),(222,440)],7,34,.7,.25), cape3=([(350,430),(320,480),(282,506)],7,24,.7,.4),
 long_=([(430,452),(330,498),(210,512),(130,545),(92,600),(104,668)],15,24,1.3,.1), back=([(300,530),(230,560),(160,590),(110,600)],8,30,.9,.5),
 hem1 =([(360,610),(260,650),(175,690),(128,700)],9,46,.8,.35), hem2=([(340,700),(260,770),(195,820),(163,872)],11,36,.9,.6), hem3=([(350,770),(315,840),(300,900)],7,26,.7,.8), hem4=([(480,800),(476,860),(465,915)],6,40,.6,.15),
 strap=([(495,262),(560,308),(630,338),(682,366)],9,20,1.0,.3), veil=([(598,408),(660,392),(730,382),(790,405),(812,448),(786,497)],15,24,1.3,.55), sleeve=([(590,440),(660,462),(720,485),(760,530)],9,30,.9,.05),
 low  =([(660,560),(740,590),(810,615),(845,660),(840,708)],15,28,1.2,.7), fold=([(640,640),(710,690),(768,760),(738,860)],12,34,1.0,.2), hem5=([(590,740),(640,790),(660,850)],8,34,.7,.45), hem6=([(560,820),(600,860),(625,890)],6,30,.6,.65))
HAIR=[([(455,100),(425,125),(396,152)],3.2,15,.0),([(445,85),(415,95),(398,112)],3.,12,.3),([(505,95),(535,120),(552,150)],3.4,15,.5),([(510,130),(530,160),(545,178)],3.,12,.75),([(470,92),(462,78),(484,68)],3.6,12,.2),([(440,140),(428,165),(438,186)],2.2,10,.6),([(490,88),(505,80),(515,95)],2.8,10,.9)]
# stones: middle, half size, how far, turn, start
STONES=[(768,255,22,27,5,3,.1),(858,382,54,69,7,1.6,.45),(42,448,33,44,6,2,.8),(133,343,15,18,5,4,.3),(904,127,8,11,4,5,.6),(66,772,42,56,7,2,.15),(46,828,11,13,4,4,.7),(82,940,16,24,5,3,.5),(140,954,46,50,6,1.8,.95),(236,970,13,19,4,3,.35),(84,1034,12,17,4,3,.0),(675,952,16,22,5,3,.65),(782,942,60,86,7,1.2,.25),(714,1006,14,19,5,3,.85),(858,839,9,10,4,5,.4),(876,686,17,27,6,3,.05),(909,697,9,12,4,4,.55),(882,1010,13,16,4,4,.75),(62,713,18,16,4,2,.9)]
# the light spirals down around him: the rings in the order in which it runs through them
RINGS=[([(650,203),(760,166),(830,136),(870,110),(884,86),(850,66),(760,63),(690,69)],.00),([(300,109),(240,118),(172,138),(128,165),(122,185),(160,214),(252,236)],.17),([(252,247),(150,256),(82,280),(50,315),(60,350),(110,385),(205,417)],.34),([(640,507),(750,513),(830,531),(872,553),(866,580),(810,600),(700,612)],.50),([(120,665),(50,673),(-5,692)],.62),([(640,745),(760,740),(840,770),(886,830),(880,890),(830,940),(750,966),(608,986)],.72),([(322,926),(180,892),(80,860),(-5,822)],.88),([(262,103),(200,104),(152,90),(128,60),(136,28),(170,-3)],.93)]
HALO=(469.5,104.,160.,199.); ORB=(290.,221.,38.); EYES=[(467,141),(503,158)]; STARS=[(340,87),(672,275),(732,321),(506,85),(903,127),(757,131)]
def along(pts,X,Y):
    """for each place: how far along the way (0..1), how far from it, and which way is sideways there"""
    p=np.array(pts,float); seg=np.hypot(*np.diff(p,axis=0).T); cum=np.r_[0,np.cumsum(seg)]; best=np.full(X.shape,1e9); U=np.zeros(X.shape); d=np.diff(p,axis=0)/seg[:,None]; nv=np.array([d[0]]+[d[i]+d[i+1] for i in range(len(d)-1)]+[d[-1]]); nv/=np.hypot(*nv.T)[:,None]; NX,NY=np.zeros(X.shape),np.zeros(X.shape)
    for i in range(len(seg)):
        t=np.clip(((X-p[i,0])*d[i,0]+(Y-p[i,1])*d[i,1])/seg[i],0,1); q=np.hypot(X-p[i,0]-t*seg[i]*d[i,0],Y-p[i,1]-t*seg[i]*d[i,1]); k=q<best; best=np.where(k,q,best); U=np.where(k,(cum[i]+t*seg[i])/cum[-1],U); tx,ty=nv[i,0]*(1-t)+nv[i+1,0]*t,nv[i,1]*(1-t)+nv[i+1,1]*t; NX=np.where(k,-ty,NX); NY=np.where(k,tx,NY)
    return U,best,NX,NY
def masks(img,w,h):
    """img: 0..1 RGB at w x h"""
    X,Y=grid(w,h); k=w/SW; m0=cv2.resize(np.load('m0.npy'),(w,h),interpolation=cv2.INTER_LINEAR); lum=img@np.array([.3,.45,.25],np.float32)
    r=np.hypot(X-HALO[0],Y-HALO[1]); halo=smooth(HALO[2]-3,HALO[2]+3,r)*(1-smooth(HALO[3]-3,HALO[3]+4,r))
    g=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(34*k)|1,)*2); hat=cv2.morphologyEx(lum.astype(np.float32),cv2.MORPH_TOPHAT,g); line=np.zeros((h,w),np.float32); S=np.full((len(RINGS),h,w),-9.,np.float32)
    for i,(pts,_) in enumerate(RINGS): u,d,_,_=along(pts,X,Y); wide=30 if i in(0,5) else 20; near=1-smooth(wide*.6,wide,d); l=near*smooth(.42,.72,lum)*np.maximum(smooth(.10,.28,hat),smooth(.80,.93,lum)*.8); line=np.maximum(line,l); S[i]=np.where(d<wide+14,u,-9)
    fig=(m0>.32)&(r>0); fig&=~((halo>.3)&(lum>.45)); fig&=~((line>.35)&(lum>.55)); fig&=np.hypot(X-ORB[0],(Y-205))>0
    orbzone=(((X-292)/98)**2+((Y-200)/66)**2)<1; fig&=~(orbzone&(Y<262)); fig&=~((Y<70)&(np.hypot(X-470,Y-110)>52)); fig&=~((np.hypot(X-660,Y-75)<34)|(np.hypot(X-262,Y-100)<32)|(np.hypot(X-628,Y-203)<28)|(np.hypot(X-768,Y-255)<34)|(np.hypot(X-860,Y-380)<80))
    fig=cv2.morphologyEx(fig.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(5*k)|1,)*2)); n,L,st,_=cv2.connectedComponentsWithStats(fig); fig=np.isin(L,[i for i in range(1,n) if st[i,4]>1500*k*k]).astype(np.float32)
    v,d,_,_=along(CLOTH['veil'][0],X,Y); fig=np.maximum(fig,((d<27)&(lum<.42)).astype(np.float32))
    return X,Y,lum,halo.astype(np.float32),line,S,fig
if __name__=='__main__':
    i=cv2.imread('x2.png')[...,::-1].astype(np.float32)/255; w,h=938,1087; i=cv2.resize(i,(w,h),interpolation=cv2.INTER_AREA); X,Y,lum,halo,line,S,fig=masks(i,w,h); v=i*.55
    v[...,1]+=fig*.35; v[...,0]+=line*.8; v[...,2]+=halo*.3; v=(np.clip(v,0,1)[...,::-1]*255).astype(np.uint8).copy()
    for n,(p,A,sg,kk,ph) in CLOTH.items(): cv2.polylines(v,[np.array(p,np.int32)],False,(0,220,255),2); cv2.circle(v,tuple(map(int,p[-1])),int(A/2)+2,(0,220,255),-1)
    for p,A,sg,ph in HAIR: cv2.polylines(v,[np.array(p,np.int32)],False,(255,255,0),1)
    for x,y,a,b,_,_,_ in STONES: cv2.ellipse(v,(int(x),int(y)),(int(a),int(b)),0,0,360,(80,80,255),1)
    for p,_ in RINGS: cv2.polylines(v,[np.array(p,np.int32)],False,(255,0,255),1)
    cv2.circle(v,(290,221),38,(255,255,255),1); cv2.imwrite('v3.png',cv2.resize(v,None,fx=1.35,fy=1.35,interpolation=cv2.INTER_CUBIC))
