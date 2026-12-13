# The Enchantress's blown kiss baked from her idle with forearm IK on her right arm (more in docs/assets.md, Blender).
#   PYTHONPATH=~/.local/share/blender-py blender -b --python blown-kiss.py -- <idle.glb> <out.glb>
#   [pole_angle] [twist: palm turned up as it opens] [lip_z: lips' height] [bend: wrist bent towards the lips]
import math
import sys

import bpy
from mathutils import Quaternion, Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
src, out = argv[0], argv[1]
pole_angle = float(argv[2]) if len(argv) > 2 else -math.pi / 2
twist = float(argv[3]) if len(argv) > 3 else math.pi / 2
lip_z = float(argv[4]) if len(argv) > 4 else 1.45
bend = float(argv[5]) if len(argv) > 5 else 0.95

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
arm = next(o for o in scene.objects if o.type == "ARMATURE")
idle = arm.animation_data.action

# Blender frame: she faces -Y, her right is -X, up is +Z (metres; her head bone sits at 1.62).
target = bpy.data.objects.new("kissTarget", None)
pole = bpy.data.objects.new("kissPole", None)
for empty in (target, pole):
    scene.collection.objects.link(empty)
pole.location = Vector((-0.5, 0.05, 0.75))
# On the forearm (its tail is the wrist): the hand keeps its own line along the arm, so the wrist never kinks.
ik = arm.pose.bones["mixamorig:RightForeArm"].constraints.new("IK")
ik.target, ik.pole_target, ik.chain_count, ik.pole_angle = target, pole, 2, pole_angle

KEYS = [  # frame (24 fps), wrist target, IK influence
    (0, (-0.3, -0.12, 0.95), 0.0),
    (12, (-0.03, -0.2, lip_z), 1.0),
    (20, (-0.03, -0.19, lip_z), 1.0),
    (31, (-0.28, -0.55, 1.42), 1.0),
    (42, (-0.3, -0.57, 1.44), 1.0),
    (60, (-0.3, -0.3, 1.1), 0.0),
]
for frame, position, influence in KEYS:
    target.location = position
    target.keyframe_insert("location", frame=frame)
    ik.influence = influence
    ik.keyframe_insert("influence", frame=frame)

bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="SELECT")
bpy.ops.nla.bake(
    frame_start=0,
    frame_end=60,
    only_selected=False,
    visual_keying=True,
    clear_constraints=True,
    use_current_action=False,
    bake_types={"POSE"},
)
baked = arm.animation_data.action
baked.name = "kiss"
bpy.ops.object.mode_set(mode="OBJECT")
bpy.data.actions.remove(idle)
for empty in (target, pole):
    bpy.data.objects.remove(empty)

# Only the Mixamo bones: the hair bones Meshy's clips leave alone would keep the kiss from joining them in a sequence.
for curve in [c for c in baked.fcurves if "mixamorig" not in c.data_path]:
    baked.fcurves.remove(curve)

# The hand on top of the IK: tipped up to her lips for the kiss, then turned palm up as it is sent.
path = 'pose.bones["mixamorig:RightHand"].rotation_quaternion'
curves = sorted((c for c in baked.fcurves if c.data_path == path), key=lambda c: c.array_index)
for index, point in enumerate(curves[0].keyframe_points):
    frame = point.co[0]
    at_lips = max(0.0, min(1.0, (frame - 4) / 7, (27 - frame) / 6))
    sent = max(0.0, min(1.0, (frame - 20) / 8, (54 - frame) / 8))
    offset = Quaternion((1, 0, 0), bend * at_lips) @ Quaternion((0, 1, 0), twist * sent)
    rest = Quaternion([c.keyframe_points[index].co[1] for c in curves])
    turned = rest @ offset
    for axis, curve in enumerate(curves):
        curve.keyframe_points[index].co[1] = turned[axis]

# The game's sequences join clips sampled linearly, not Blender's default bezier.
for curve in baked.fcurves:
    for point in curve.keyframe_points:
        point.interpolation = "LINEAR"
print("BAKED", baked.name, baked.frame_range[:], len(baked.fcurves))
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    export_animations=True,
    export_force_sampling=False,
    export_optimize_animation_size=False,
)
