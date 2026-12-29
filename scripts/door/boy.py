"""Only the boy. All places in pixels of the original (938 x 1087); worked on at twice that size."""
import cv2, numpy as np
from scipy import ndimage as nd
im=cv2.imread('../door/x2.png')[...,::-1].astype(np.float32)/255; H,W=im.shape[:2]; a=np.load('g.npy').astype(np.float32); lum=im@np.array([.3,.5,.2],np.float32); S=16
def poly(p,soft=0):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.int32(np.array(p,float)*2*S)],255,cv2.LINE_AA,4); m=m.astype(np.float32)/255; return cv2.GaussianBlur(m,(0,0),soft) if soft else m
sm=lambda x,p,q: np.clip((x-p)/(q-p),0,1)
# the edges follow the drawing itself
def guided(g,p,r,e):
    b=lambda x: cv2.blur(x,(2*r+1,2*r+1)); mg,mp=b(g),b(p); k=(b(g*p)-mg*mp)/(b(g*g)-mg*mg+e); q=mp-k*mg; return b(k)*g+b(q)
a=np.where((a>.02)&(a<.98)|(nd.maximum_filter(a,7)-nd.minimum_filter(a,7)>.3),np.clip(guided(lum,a,4,4e-4),0,1),a); a=sm(a,.20,.90)
bright=lambda lo,hi: sm(lum,lo,hi)
# light that lies on dark hair: only what is bright goes
for z in ([(360,30),(418,30),(418,60),(406,80),(404,95),(418,99),(418,109),(404,113),(406,150),(360,150)],[(519,30),(600,30),(600,150),(533,150),(538,130),(534,112),(518,107),(518,100),(530,94),(528,60)],[(464,30),(476,30),(476,66),(464,66)]): a*=1-poly(z)*bright(.24,.42)
# what is not him at all
OFF=[[(180,100),(372,100),(388,150),(388,190),(386,214),(379,221.5),(371,232),(367,246),(330,263),(262,264),(180,264)],
 [(531,261),(536,246),(560,232),(640,150),(760,150),(760,262),(600,263),(549.5,276.5),(543,270)],
 [(100,425.5),(113.5,423),(130,409.5),(150,403),(160,402),(172,399),(180,398),(196,405),(203.5,411),(203.5,418),(180,440),(170,500),(100,500)],
 [(40,512),(148,513),(139,519.5),(122,539.5),(106,559.5),(96,579.5),(89,599.5),(40,600)],
 [(0,240),(125,320),(154,328),(153,350),(151,374.5),(138.5,383.5),(132.5,392.5),(112,421),(0,420)],
 [(0,900),(289,900),(292,960),(292,1003),(0,1003)],
 [(198,322),(214,334.5),(227,340),(240,344.3),(258,345.8),(273,344.5),(292,328),(240,316)],
 [(157,400),(204,407),(204,417),(157,410)],
 [(760,501),(938,501),(938,620),(850,625),(800,613),(775,609),(765,608),(757,520)],
 [(742,701),(760,688),(828,700),(838,716),(938,716),(938,1000),(640,985),(640,968),(720,880),(738,860),(787,800),(791,784),(788,769),(776,744),(761,721)],
 [(290,1001.6),(295,1001.6),(300,1002.8),(308,1003.4),(313,1002),(320,1000.6),(330,1000),(340,1000.8),(350,1003.5),(358,1007.4),(364,1009.4),(372,1009.4),(384,1010),(388,960),(400,940),(420,925),(500,930),(531,1000),(531,1043.5),(533,1044.4),(540,1046),(552,1049),(560,1051.5),(572,1053.4),(585,1054.4),(592,1056),(602,1058.4),(615,1060),(628,1061),(640,1060),(650,1059.6),(662,1061.5),(672,1061),(685,1061.6),(690,1063),(938,1060),(938,1087),(0,1087),(0,1001.6)]]
for z in OFF: a*=1-poly(z)
a=np.maximum(a,poly([(599,733),(646,814),(636,811),(606,800),(608,783)]))      # the white sign on his trousers is his
n,L,st,_=cv2.connectedComponentsWithStats((a>.3).astype(np.uint8)); main=1+int(np.argmax(st[1:,4])); keep=(L==main); 
for k in range(1,n):
    x,y,w,h,c=st[k]
    if k!=main and c>60 and 380*2<x<560*2 and 50*2<y<190*2: keep|=L==k                      # loose hair
a*=cv2.dilate(keep.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32); print('pieces',n,'box',[int(v/2) for v in (np.where(a.max(0)>.5)[0][0],np.where(a.max(1)>.5)[0][0],np.where(a.max(0)>.5)[0][-1],np.where(a.max(1)>.5)[0][-1])])
# his own colours up to the edge, none of the smoke's
core=cv2.erode((a>.97).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))>0; ix=nd.distance_transform_edt(~core,return_distances=False,return_indices=True); F=im[ix[0],ix[1]]; F=np.where(core[...,None],im,cv2.GaussianBlur(F,(0,0),1.0))
gap=poly([(423,172),(436,171),(440,186),(428,192),(420,186)]); F=F*(1-gap[...,None])+np.minimum(F,.075)*gap[...,None]; a=np.maximum(a,gap*(cv2.blur(a,(41,41))>.45))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/2; ey=np.exp(-(((xx-467.5)/17)**2+((yy-141)/10)**2)**2); le=F@np.array([.3,.5,.2],np.float32); F=F*(1-ey[...,None])+ey[...,None]*np.dstack([np.clip(le*1.75,0,1),np.clip(le*1.15-.42,0,1)*.9,np.clip(le*1.15-.42,0,1)*.85])      # this eye is red
tuft=poly([(440,56),(486,56),(486,90),(452,92),(440,96),(414,108),(410,98),(432,84)],2)*sm(F@np.array([.3,.5,.2],np.float32),.12,.5); F=F*(1-tuft[...,None])+F*tuft[...,None]*np.array([.26,.22,.36],np.float32)      # his hair is black, the white there was the star behind it
np.save('a.npy',a.astype(np.float16)); np.save('F.npy',F.astype(np.float16))
if __name__=='__main__':
    p=(F*a[...,None]); cv2.imwrite('b1.png',(cv2.resize(p,(938,1087),interpolation=cv2.INTER_AREA)[...,::-1]*255).clip(0,255).astype(np.uint8)); g=F*a[...,None]+(1-a[...,None])*np.array([.0,.5,.2]); cv2.imwrite('b2.png',(cv2.resize(g.astype(np.float32),(938,1087),interpolation=cv2.INTER_AREA)[...,::-1]*255).clip(0,255).astype(np.uint8))
