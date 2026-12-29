"""What a polished thing in the castle reflects: a look all round between lamp-lit rooms, rendered in Blender."""
import sys, pickle, math; sys.path.insert(0,'.')
import blend, kit
from blend import *
ks={k.name:k for k in pickle.load(open('kits.pkl','rb'))}; s=reset(80,(1024,512)); s.cycles.use_denoising=True; M=mats(16.0,True)
def near(n): q=kit.Kit(n); q.q=[x for x in ks[n].q if x['mask']&2]; return mesh(q,M,1.0,name=n)
R,H,L=near('room'),near('lattice'),near('lantern'); T=Matrix.Translation
for sd in(1,-1):
    for i in range(-3,4):
        for j in range(-2,4):
            me,src=(R,'room') if (i*2+j+sd)%3 else (H,'lattice'); W=T((-9.5*sd,j*3.6-1.2,i*7.2))@Matrix.Rotation(math.radians(90*sd),4,'Y'); put(me,W); fill(ks[src],16,(1.,.52,.2),W)
for i,(x,y,z) in enumerate([(-3,2.6,-6),(3.4,3.4,-4),(-4,4.4,3),(3.2,1.8,6),(0,5.6,-9),(5,5,1),(-5.4,1.4,-1.5),(1,4.6,8)]): put(L,T((x,y,z)))
world((.05,.16,.62),.55); c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; c.location=(0,1.7,0); c.data.type='PANO'
try: c.data.panorama_type='EQUIRECTANGULAR'
except Exception: c.data.cycles.panorama_type='EQUIRECTANGULAR'
s.view_settings.view_transform='Raw'; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_depth='16'; s.render.filepath='/tmp/claude-0/s/357733400941/scratchpad/castle/out/shine.png'; bpy.ops.render.render(write_still=True)
