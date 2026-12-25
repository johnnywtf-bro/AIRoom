# room.blend → room.glb（由「更新.bat」呼叫，也可以自己跑）
# blender -b assets/room.blend -P tools/export_room.py -- assets/room.glb
import bpy, sys
out = sys.argv[sys.argv.index('--') + 1]
skip = {o.name for c in bpy.data.collections if c.name.startswith('預覽用') for o in c.all_objects}
if bpy.context.object and bpy.context.object.mode != 'OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); n = 0
for o in bpy.context.view_layer.objects:
    if o.name not in skip and o.type in ('MESH', 'EMPTY', 'CURVE', 'SURFACE', 'FONT') and o.visible_get(): o.select_set(True); n += 1
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88, export_animations=False, export_cameras=False, export_lights=False)
print('ROOM_OK', n)
