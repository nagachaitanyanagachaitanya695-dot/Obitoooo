import cv2, numpy as np, onnxruntime as o
i=cv2.imread('src.png'); H,W=i.shape[:2]; s=o.InferenceSession('model/isnet-anime.onnx',providers=['CPUExecutionProvider'])
def mask(img):
    h,w=img.shape[:2]; k=1024/max(h,w); r=cv2.resize(img,(int(w*k),int(h*k)),interpolation=cv2.INTER_AREA); c=np.zeros((1024,1024,3),np.float32); y,x=(1024-r.shape[0])//2,(1024-r.shape[1])//2; c[y:y+r.shape[0],x:x+r.shape[1]]=r[...,::-1]/255.
    m=s.run(None,{'img':((c-np.array([.485,.456,.406]))/1.).transpose(2,0,1)[None].astype(np.float32)})[0][0,0][y:y+r.shape[0],x:x+r.shape[1]]; return cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC)
a=mask(i); np.save('m0.npy',a); print(a.min(),a.max())
g=np.zeros_like(i); g[:]=(60,160,60); b=np.clip(a,0,1)[...,None]; v=(i*b+g*(1-b)).astype(np.uint8); cv2.imwrite('v1.png',cv2.resize(np.hstack([v,cv2.merge([(np.clip(a,0,1)*255).astype(np.uint8)]*3)]),None,fx=.85,fy=.85,interpolation=cv2.INTER_AREA))
