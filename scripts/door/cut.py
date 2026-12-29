"""Only the boy: a cut-out by a model made for drawn characters (ToonOut, MIT). Whole picture, then pieces of it at a higher size for clean edges."""
import cv2, numpy as np, onnxruntime as o, time, sys
s=o.InferenceSession('model/toonout.onnx',providers=['CPUExecutionProvider']); i=s.get_inputs()[0]; print(i.name,i.shape,i.type,[ (x.name,x.shape) for x in s.get_outputs()][-1])
im=cv2.imread('../door/x2.png')[...,::-1].astype(np.float32)/255; H,W=im.shape[:2]; T=np.float16 if 'float16' in i.type else np.float32
def run(a):
    h,w=a.shape[:2]; x=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA if h>1024 else cv2.INTER_CUBIC); x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(T); y=s.run(None,{i.name:x})[-1][0,0].astype(np.float32)
    if y.min()<-.01 or y.max()>1.01: y=1/(1+np.exp(-y))
    return cv2.resize(y,(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)
t=time.time(); m=run(im); np.save('g.npy',m); print('whole',round(time.time()-t,1),'s')
v=(im*m[...,None]+(1-m[...,None])*np.array([0,.55,.2]))[...,::-1]; cv2.imwrite('g.png',(cv2.resize(v.astype(np.float32),(938,1087),interpolation=cv2.INTER_AREA)*255).clip(0,255).astype(np.uint8))
