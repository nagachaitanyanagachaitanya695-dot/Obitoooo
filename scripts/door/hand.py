"""A gloved hand that points: an openly licensed 3D hand (WebXR input profiles, MIT) with its joints turned here. Gives normals and soft shade per frame; the drawing style is added later."""
import bpy, sys, json, os, numpy as np
from mathutils import Matrix, Vector
out=sys.argv[1]; poses=json.loads(sys.argv[2]); RES=int(sys.argv[3]) if len(sys.argv)>3 else 420
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'dl/package/dist/profiles/generic-hand/right.glb'))
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; me=[o for o in bpy.data.objects if o.type=='MESH' and 'hand' in o.name.lower()][0]
J={b.name:np.array(arm.matrix_world@b.head_local) for b in arm.data.bones}; mw=me.matrix_world; V=np.array([mw@v.co for v in me.data.vertices]); names=[g.name for g in me.vertex_groups]; Wt=np.zeros((len(V),len(names)))
for v in me.data.vertices:
    for g in v.groups: Wt[v.index,g.group]=g.weight
Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9); faces=[tuple(p.vertices) for p in me.data.polygons]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def rot(axis,deg,c):
    a=np.array(axis,float); a/=np.linalg.norm(a); R=np.array(Matrix.Rotation(np.radians(deg),3,Vector(a))); M=np.eye(4); M[:3,:3]=R; M[:3,3]=c-R@c; return M
FL=['index-finger','middle-finger','ring-finger','pinky-finger']; BACK=np.array([1.,0,0])      # the back of the hand looks to +x
def pose(p):
    T={n:np.eye(4) for n in J}
    for i,f in enumerate(FL):
        ch=[f+'-phalanx-proximal',f+'-phalanx-intermediate',f+'-phalanx-distal',f+'-tip']; M=np.eye(4)
        for k in range(3):
            d=J[ch[min(k+1,3)]]-J[ch[k]]; ax=np.cross(d,BACK); M=M@rot(ax,-p['f'][i][k],J[ch[k]])
            if k==0: M=rot(BACK,p.get('s',[0,0,0,0])[i],J[ch[0]])@M
            T[ch[k]]=M
        T[ch[3]]=M
    M=np.eye(4); ch=['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip']
    for k in range(3):
        d=J[ch[k+1]]-J[ch[k]]; ax=np.cross(d,np.array(p.get('tb',[1,-.6,0]),float)); M=M@rot(ax,-p['t'][k],J[ch[k]]); 
        if k==0: M=rot(d,p.get('tw',0),J[ch[0]])@rot(BACK,p.get('ts',0),J[ch[0]])@M
        T[ch[k]]=M
    T[ch[3]]=M; X=np.zeros_like(V); H=np.c_[V,np.ones(len(V))]
    for g,n in enumerate(names):
        w=Wt[:,g]
        if w.max()>0: X+=w[:,None]*(H@T.get(n,np.eye(4)).T)[:,:3]
    pose.tip=(T['index-finger-tip']@np.r_[J['index-finger-tip'],1])[:3]; return X
m=bpy.data.meshes.new('h'); m.from_pydata([tuple(v) for v in V],[],faces); m.update(); o=bpy.data.objects.new('h',m); bpy.context.collection.objects.link(o)
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=2e-5); bpy.ops.object.mode_set(mode='OBJECT'); keepn=len(m.vertices); print('vertices',len(V),'->',keepn)
from scipy.spatial import cKDTree
near=cKDTree(V).query(np.array([v.co for v in m.vertices]))[1]
for p_ in m.polygons: p_.use_smooth=True
s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=12; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=RES; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'
def mat(kind):
    t=bpy.data.materials.new(kind); t.use_nodes=True; n=t.node_tree.nodes; l=t.node_tree.links; n.clear(); e=n.new('ShaderNodeEmission'); q=n.new('ShaderNodeOutputMaterial'); l.new(e.outputs[0],q.inputs[0])
    if kind=='n':
        g=n.new('ShaderNodeNewGeometry'); tr=n.new('ShaderNodeVectorTransform'); tr.vector_type='NORMAL'; tr.convert_from='WORLD'; tr.convert_to='CAMERA'; ma=n.new('ShaderNodeVectorMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=(.5,.5,.5); ma.inputs[2].default_value=(.5,.5,.5); l.new(g.outputs['Normal'],tr.inputs[0]); l.new(tr.outputs[0],ma.inputs[0]); l.new(ma.outputs[0],e.inputs[0])
    else:
        a=n.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value=.03; a.samples=8; c=n.new('ShaderNodeCameraData'); co=n.new('ShaderNodeCombineColor'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.8; mr.inputs[2].default_value=1.2; l.new(c.outputs['View Z Depth'],mr.inputs[0]); l.new(a.outputs['AO'],co.inputs[0]); l.new(mr.outputs[0],co.inputs[1]); l.new(co.outputs[0],e.inputs[0])
    return t
N,A=mat('n'),mat('a'); m.materials.append(N)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.type='ORTHO'; sc.collection.objects.link(cam); sc.camera=cam
info=[]
for i,p in enumerate(poses):
    X=pose(p)[near]; m.vertices.foreach_set('co',X.astype(np.float32).ravel()); m.update(); c=np.array(p.get('c',[.03,0,-.03])); yaw,pit,roll=[np.radians(v) for v in p.get('v',[0,0,0])]
    # the camera looks at the back of the hand, fingers up; then it goes round (yaw), up or down (pit) and tilts (roll)
    f=np.array([-1.,0,0]); u=np.array([0,0,-1.]); r_=np.cross(f,u); R=lambda ax,an: np.array(Matrix.Rotation(an,3,Vector(ax)))
    f=R(u,yaw)@f; r_=R(u,yaw)@r_; f=R(r_,pit)@f; u=R(r_,pit)@u; u2=R(f,roll)@u; r2=R(f,roll)@r_
    M=Matrix([[r2[0],u2[0],-f[0],0],[r2[1],u2[1],-f[1],0],[r2[2],u2[2],-f[2],0],[0,0,0,1]]); M.translation=Vector(c-f*1.0); cam.matrix_world=M; cam.data.ortho_scale=p.get('z',.24); cam.data.clip_end=5
    pr=lambda q: [float((q-c)@r2/p.get('z',.24)+.5),float(.5-(q-c)@u2/p.get('z',.24))]; info.append(dict(wrist=pr(J['wrist']),tip=pr(pose.tip),z=p.get('z',.24)))
    for k,t in(('n',N),('a',A)): m.materials[0]=t; sc.render.filepath=f'{out}_{i:02d}{k}.png'; bpy.ops.render.render(write_still=True)

json.dump(info,open(out+'.json','w'))
