"""Finer lines for big screens. The weights are read as plain numbers (no code from the file is run) and the network is rebuilt here."""
import zipfile, pickle, io, sys, time, numpy as np, onnx, onnxruntime as o, cv2
from collections import OrderedDict
from onnx import helper as h, numpy_helper as nh, TensorProto as TP
z=zipfile.ZipFile('model/anime6b.pth'); root=[n for n in z.namelist() if n.endswith('data.pkl')][0][:-8]
class Safe(pickle.Unpickler):
    def find_class(s,m,n):
        if (m,n)==('collections','OrderedDict'): return OrderedDict
        if (m,n)==('torch._utils','_rebuild_tensor_v2'): return lambda st,off,size,stride,*a: st[off:off+int(np.prod(size))].reshape(size)
        if m=='torch' and n in('FloatStorage','HalfStorage'): return n
        raise ValueError(f'refused {m}.{n}')
    def persistent_load(s,p): return np.frombuffer(z.read(root+'data/'+p[2]),np.float32 if p[1]=='FloatStorage' else np.float16)
d=Safe(io.BytesIO(z.read(root+'data.pkl'))).load(); d=d.get('params_ema',d.get('params',d)); print(len(d),'arrays')
N,I=[],[nh.from_array(np.array([1.,1.,2.,2.],np.float32),'sc'),nh.from_array(np.float32(.2),'k')]; c=[0]
def new(): c[0]+=1; return f't{c[0]}'
def conv(x,name,act=False):
    for s in('weight','bias'): I.append(nh.from_array(np.array(d[f'{name}.{s}'],np.float32),f'{name}.{s}')) if not any(i.name==f'{name}.{s}' for i in I) else 0
    y=new(); N.append(h.make_node('Conv',[x,name+'.weight',name+'.bias'],[y],pads=[1,1,1,1]))
    if act: a=new(); N.append(h.make_node('LeakyRelu',[y],[a],alpha=.2)); y=a
    return y
def op(t,*x,**k): y=new(); N.append(h.make_node(t,list(x),[y],**k)); return y
add=lambda a,b,s=False: op('Add',op('Mul',b,'k') if s else b,a)
f=conv('x','conv_first'); y=f
for i in range(6):
    r0=y
    for j in(1,2,3):
        x=[y]; 
        for q in(1,2,3,4): x.append(conv(op('Concat',*x,axis=1) if len(x)>1 else x[0],f'body.{i}.rdb{j}.conv{q}',True))
        y=add(y,conv(op('Concat',*x,axis=1),f'body.{i}.rdb{j}.conv5'),True)
    y=add(r0,y,True)
y=add(f,conv(y,'conv_body'))
for u in('conv_up1','conv_up2'): y=conv(op('Resize',y,'','sc',mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'),u,True)
y=conv(conv(y,'conv_hr',True),'conv_last'); N.append(h.make_node('Identity',[y],['out']))
g=h.make_graph(N,'g',[h.make_tensor_value_info('x',TP.FLOAT,[1,3,None,None])],[h.make_tensor_value_info('out',TP.FLOAT,None)],I); m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]); m.ir_version=9
s=o.InferenceSession(m.SerializeToString(),providers=['CPUExecutionProvider']); im=cv2.imread('src.png')[...,::-1].astype(np.float32)/255; H,W=im.shape[:2]; O=np.zeros((H*4,W*4,3),np.float32); t=time.time(); P=20; B=272
for y0 in range(0,H,B):
    for x0 in range(0,W,B):
        a,b=max(0,y0-P),max(0,x0-P); e,f_=min(H,y0+B+P),min(W,x0+B+P); r=s.run(None,{'x':im[a:e,b:f_].transpose(2,0,1)[None]})[0][0].transpose(1,2,0); h1,w1=min(B,H-y0),min(B,W-x0); O[y0*4:(y0+h1)*4,x0*4:(x0+w1)*4]=r[(y0-a)*4:(y0-a+h1)*4,(x0-b)*4:(x0-b+w1)*4]
print('sharpened in',round(time.time()-t),'s'); O=np.clip(O,0,1); two=cv2.resize(O,(W*2,H*2),interpolation=cv2.INTER_AREA); lan=np.clip(cv2.resize(im,(W*2,H*2),interpolation=cv2.INTER_LANCZOS4),0,1)
two=np.clip(two*.78+lan*.22,0,1)      # a little of the original's own texture stays
two+= cv2.GaussianBlur(lan,(0,0),14)-cv2.GaussianBlur(two,(0,0),14)      # and exactly its light and colours
cv2.imwrite('x2.png',(np.clip(two,0,1)[...,::-1]*255+.5).astype(np.uint8)); back=cv2.resize(two,(W,H),interpolation=cv2.INTER_AREA); print('difference to the original, average',round(float(np.abs(back-im).mean()*255),2),'of 255')
def crop(x,y,w,q): return np.hstack([(cv2.resize(im[y:y+w,x:x+w],(q,q),interpolation=cv2.INTER_CUBIC)[...,::-1].clip(0,1)*255).astype(np.uint8),(cv2.resize(two[2*y:2*y+2*w,2*x:2*x+2*w],(q,q),interpolation=cv2.INTER_CUBIC)[...,::-1].clip(0,1)*255).astype(np.uint8)])
cv2.imwrite('v2.png',np.vstack([crop(390,60,160,640),crop(225,160,130,640)]))
