# Cuts a Meshy prop down to `faces` triangles with Blender's collapse decimate, which keeps UV seams whole (see docs/assets.md).
#   PYTHONPATH=~/.local/share/blender-py blender -b --python decimate.py -- <in.glb> <out.glb> <faces>
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1 :]
src, out, faces = argv[0], argv[1], int(argv[2])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
total = sum(len(obj.data.polygons) for obj in meshes)
for obj in meshes:
    modifier = obj.modifiers.new("decimate", "DECIMATE")
    modifier.decimate_type = "COLLAPSE"
    modifier.ratio = min(1.0, faces / max(1, total))
    modifier.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
print("faces", total, "->", sum(len(obj.data.polygons) for obj in meshes))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True)
