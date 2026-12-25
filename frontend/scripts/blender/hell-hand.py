# The hand of Hell's Drag, sculpted and rigged from code: charred skin over bone, tendons and claws, standing open with
# its palm towards +z (three's axes). One bone per joint, `finger0_0` (index, at the knuckle) to `finger3_2`, `thumb_0`,
# `thumb_1` and `hand`.   blender -b --python hell-hand.py -- <out.glb>
import math
import sys

import bpy
from mathutils import Vector, noise

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def at(x, y, z):
    """From three's axes (y up, the palm to +z) to Blender's."""
    return Vector((x, -z, y))


# Knuckle, how it splays, joint lengths and thickness at the knuckle, index to little finger.
FINGERS = [
    ((-0.4, 1.04, 0.0), -0.13, (0.6, 0.45, 0.34), 0.112),
    ((-0.13, 1.14, -0.02), -0.03, (0.68, 0.52, 0.38), 0.118),
    ((0.14, 1.1, -0.01), 0.06, (0.64, 0.48, 0.36), 0.112),
    ((0.38, 0.97, 0.02), 0.17, (0.5, 0.37, 0.29), 0.096),
]
THUMB = ((0.44, 0.3, 0.1), 0.95, (0.5, 0.42), 0.128)
WRIST, FOREARM = (0.0, 0.0, 0.0), (0.02, -2.7, -0.06)

parts, joints = [], {}


def ball(centre, radius):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=9, radius=radius, location=centre)
    parts.append(bpy.context.object)


def limb(a, z, ra, rz, swell=0.0):
    """Beads close enough to fuse, thinner or fatter in the middle by `swell`."""
    a, z = Vector(a), Vector(z)
    steps = max(3, int((z - a).length / (min(ra, rz) * 0.42)))
    for step in range(steps + 1):
        t = step / steps
        ball(a.lerp(z, t), (ra + (rz - ra) * t) * (1 + swell * math.sin(math.pi * t)))


def chain(name, foot, splay, lengths, thick, tilt=0.06):
    """The bones of a finger, bony at the joints and drawn in between, ending in a claw."""
    points = [Vector(at(*foot))]
    bend = tilt
    for length in lengths:
        points.append(points[-1] + at(math.sin(splay) * length, math.cos(splay) * math.cos(bend) * length, math.sin(bend) * length))
        bend += 0.1
    for index in range(len(lengths)):
        r = thick * (0.86**index)
        ball(points[index], r * 1.16)
        limb(points[index], points[index + 1], r, r * 0.86, -0.2)
        joints[f"{name}_{index}"] = (points[index].copy(), points[index + 1].copy())
    tip, along = points[-1], (points[-1] - points[-2]).normalized()
    claw = thick * 0.6
    for step in range(12):
        t = step / 11
        # Hooked towards the palm.
        ball(tip + along * (0.3 * t) + at(0, 0, 0.11 * t * t), max(0.007, claw * (1 - t) ** 0.8))
    joints[f"{name}_claw"] = (tip, tip + along * 0.3)


for index, (foot, splay, lengths, thick) in enumerate(FINGERS):
    chain(f"finger{index}", foot, splay, lengths, thick)
    knuckle = Vector(at(*foot))
    # Its bone under the back of the hand, the flesh of the palm in front, and a taut tendon.
    limb(at(foot[0] * 0.5, 0.05, -0.01), knuckle, 0.15, thick * 1.12)
    limb(at(foot[0] * 0.45, 0.1, 0.07), at(foot[0], foot[1] - 0.14, 0.06), 0.12, 0.1)
    limb(at(foot[0] * 0.42, 0.0, -0.13), at(foot[0], foot[1] - 0.02, foot[2] - thick * 0.72), 0.026, 0.034)
chain("thumb", *THUMB, tilt=0.25)
limb(at(0.14, 0.02, 0.04), at(*THUMB[0]), 0.17, 0.155)
limb(at(0.2, 0.18, 0.13), at(0.4, 0.42, 0.12), 0.12, 0.09)
# The wrist's two bones, the cords between them, and the forearm running down into the pit.
for x, r in ((-0.15, 0.15), (0.15, 0.16)):
    ball(at(x * 1.15, -0.05, -0.03), r * 1.06)
    limb(at(x, 0.0, -0.02), at(x * 0.95, -0.9, -0.03), r, r * 0.95, -0.1)
    limb(at(x * 0.95, -0.9, -0.03), at(x * 1.5, -2.7, -0.06), r * 0.95, 0.27, 0.12)
for x in (-0.09, 0.0, 0.08):
    limb(at(x, 0.05, 0.12), at(x * 1.8, -1.4, 0.13), 0.03, 0.045)
limb(at(0, 0, 0), at(0, -2.7, -0.05), 0.13, 0.2)

bpy.ops.object.select_all(action="DESELECT")
for part in parts:
    part.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
hand = bpy.context.object
hand.name = "hellHand"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
fuse = hand.modifiers.new("fuse", "REMESH")
fuse.mode, fuse.voxel_size, fuse.use_smooth_shade = "VOXEL", 0.021, True
relax = hand.modifiers.new("relax", "SMOOTH")
relax.factor, relax.iterations = 0.5, 5
for modifier in ("fuse", "relax"):
    bpy.ops.object.modifier_apply(modifier=modifier)

# Wrinkled, pitted skin; the claws stay smooth.
claws = [joints[name] for name in joints if name.endswith("_claw")]


def from_claw(point):
    best = 9.0
    for a, z in claws:
        t = max(0.0, min(1.0, (point - a).dot(z - a) / (z - a).length_squared))
        best = min(best, (point - a.lerp(z, t)).length if t > 0.12 else 9.0)
    return best


mesh = hand.data
normals = [vertex.normal.copy() for vertex in mesh.vertices]
horn = []
for vertex, normal in zip(mesh.vertices, normals):
    p = vertex.co
    is_claw = from_claw(p) < 0.1
    horn.append(is_claw)
    if is_claw:
        continue
    folds = noise.noise(Vector((p.x * 5, p.y * 5, p.z * 17))) * 0.012
    pits = noise.fractal(p * 9, 1.0, 2.1, 4) * 0.011
    vertex.co = p + normal * (folds + pits)
simplify = hand.modifiers.new("simplify", "DECIMATE")
simplify.ratio = min(1.0, 15000 / len(mesh.polygons) / 2)
bpy.ops.object.modifier_apply(modifier="simplify")
mesh = hand.data
bpy.ops.object.shade_smooth()

# Read by the skin's shader: 1 on the claws.
paint = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
for vertex in mesh.vertices:
    value = 1.0 if from_claw(vertex.co) < 0.085 else 0.0
    paint.data[vertex.index].color = (value, value, value, 1)

rig = bpy.data.objects.new("rig", bpy.data.armatures.new("rig"))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
bone = rig.data.edit_bones.new("hand")
bone.head, bone.tail = at(*FOREARM), at(0, 0.6, 0)
for name, (a, z) in joints.items():
    if name.endswith("_claw"):
        continue
    finger, depth = name.rsplit("_", 1)
    bone = rig.data.edit_bones.new(name)
    bone.head, bone.tail = a, z
    bone.parent = rig.data.edit_bones["hand" if depth == "0" else f"{finger}_{int(depth) - 1}"]
bpy.ops.object.mode_set(mode="OBJECT")

# Each point follows the nearest bone, shared softly about the joint.
groups = {bone.name: hand.vertex_groups.new(name=bone.name) for bone in rig.data.bones}
segments = {name: joints[name] for name in groups if name != "hand"}
for vertex in mesh.vertices:
    p = vertex.co
    weights = {}
    for name, (a, z) in segments.items():
        last = f"{name.rsplit('_', 1)[0]}_{int(name.rsplit('_', 1)[1]) + 1}" not in segments
        t = (p - a).dot(z - a) / (z - a).length_squared
        near = (p - a.lerp(z, max(0.0, min(1.7 if last else 1.0, t)))).length
        begins = max(0.0, min(1.0, t * (z - a).length / 0.16 + 0.5))
        weights[name] = begins / (near + 0.01) ** 4 if near < 0.3 else 0.0
    down = min((p - at(foot[0], foot[1], foot[2])).length for foot, *_ in FINGERS)
    in_palm = p.z < 0.93 and not (p.x > 0.42 and p.z > 0.15)
    weights["hand"] = 1e5 if in_palm and p.z < 0.75 else 1 / (max(0.02, min(down, 0.3))) ** 4 * (1.0 if p.z < 1.2 else 0.0)
    top = sorted(weights.items(), key=lambda pair: -pair[1])[:3]
    total = sum(weight for _, weight in top) or 1.0
    for name, weight in top:
        if weight / total > 0.02:
            groups[name].add([vertex.index], weight / total, "REPLACE")
hand.parent = rig
hand.modifiers.new("rig", "ARMATURE").object = rig
print("HAND", len(mesh.vertices), len(mesh.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_animations=False, export_yup=True, export_colors=True)
