"""What a wet, round eye reflects: rendered in Blender, a black glossy ball between soft lamps."""
import bpy, math, sys
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=96; sc.cycles.use_denoising=True; sc.render.resolution_x=sc.render.resolution_y=900; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='16'
bpy.ops.mesh.primitive_uv_sphere_add(segments=160,ring_count=80,radius=1); o=bpy.context.object
for p in o.data.polygons: p.use_smooth=True
m=bpy.data.materials.new('g'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Roughness'].default_value=.15; b.inputs['IOR'].default_value=1.62; o.data.materials.append(m)
def lamp(loc,size,e,col,sy=None):
    d=bpy.data.lights.new('l','AREA'); d.energy=e; d.color=col; d.shape='RECTANGLE' if sy else 'DISK'; d.size=size
    if sy: d.size_y=sy
    l=bpy.data.objects.new('l',d); l.location=loc; sc.collection.objects.link(l); t=l.constraints.new('TRACK_TO'); t.target=o; t.track_axis='TRACK_NEGATIVE_Z'; t.up_axis='UP_Y'
# the camera looks along -y, z is up
lamp((-2.5,-3.6,3.3),2.3,300,(1,.92,.95)); lamp((-1.0,-4.4,1.35),.42,16,(1,1,1)); lamp((3.7,.1,1.0),.8,95,(.66,.55,1),4.6); lamp((.5,-1.2,-4),4.2,46,(1,.2,.16),.7)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); c.location=(0,-6,0); c.rotation_euler=(math.pi/2,0,0); c.data.type='ORTHO'; c.data.ortho_scale=2.0; sc.collection.objects.link(c); sc.camera=c; sc.render.filepath=sys.argv[1]; bpy.ops.render.render(write_still=True)
