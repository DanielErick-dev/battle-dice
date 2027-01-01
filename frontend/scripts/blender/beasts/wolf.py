# Morwen's wolf: the CC0 wolf of OpenGameArt ("3d wolf", dog2.blend) starved into a monster. Long legs, a tucked belly,
# ribs and spine showing through a patchy pelt, fangs and burning eyes.
#   blender -b --factory-startup --python wolf.py -- <dog2.blend> <out.glb>
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import Body, armature, export, fractal, gauss, material, pulse, record, rgb, smooth

source, out = sys.argv[sys.argv.index("--") + 1 :][:2]
bpy.ops.wm.open_mainfile(filepath=source)
old_rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
base = next(o for o in bpy.data.objects if o.type == "MESH")
random.seed(7)

BONES = {
    "Hip": "hip", "Spine01": "loin", "Spine02": "spine", "Spine03": "chest", "Neck": "neck", "Head": "head",
    "Jaw": "jaw", "Tail01": "tail0", "Tail02": "tail1", "Tail03": "tail2", "Tail04": "tail3",
}
for side, end in (("Left", "L"), ("Right", "R")):
    BONES |= {
        f"{side}Shoulder": f"shoulder{end}", f"{side}UpperArm": f"arm{end}", f"{side}ForeArm": f"forearm{end}",
        f"{side}Hand01": f"wrist{end}", f"{side}Hand02": f"paw{end}", f"{side}Hand03": f"toes{end}",
        f"{side}Leg01": f"thigh{end}", f"{side}Leg02": f"shin{end}", f"{side}Foot01": f"hock{end}",
        f"{side}Foot02": f"foot{end}", f"{side}Foot03": f"claws{end}",
    }


def starve(point):
    """From the healthy wolf's shape to this one's, for its skin and its bones alike."""
    x, y, z = point
    is_tail = y > 1.35 and z > 1.3
    if is_tail:
        # A bony rope of a tail, hanging.
        t = (y - 1.35) / 2.46
        centre = 1.98 - 0.16 * t
        z = centre + (z - centre) * 0.5 - 1.05 * t**1.4
        x *= 0.5
        y = 1.35 + (y - 1.35) * 0.62
        return Vector((x, y, z + 0.288))
    torso = smooth(1.0, 1.5, z) * smooth(1.45, 1.0, y) * smooth(-1.0, -0.6, y)
    x *= 1 - 0.24 * torso
    # The belly drawn up behind the ribs.
    waist = gauss(y, 0.55, 0.42) * torso
    z += max(0.0, 2.1 - z) * 0.52 * waist
    x *= 1 - 0.22 * waist
    # Shoulders humped above a sagging back.
    z += smooth(1.5, 2.05, z) * torso * (0.24 * gauss(y, -0.62, 0.42) - 0.05 * gauss(y, 0.35, 0.4) + 0.08 * gauss(y, 1.05, 0.3))
    # A longer, heavier muzzle, the whole head carried low and forward.
    head = smooth(-0.95, -1.35, y) * smooth(1.9, 2.2, z)
    if y < -1.4 and z > 1.7:
        y = -1.4 - (-1.4 - y) * 1.38
        x *= 1.08
    y -= 0.16 * head
    z -= 0.2 * head
    # Long thin legs.
    leg = smooth(1.55, 1.1, z)
    middle = math.copysign(0.29, x) if abs(x) > 0.05 else 0
    x += (middle - x) * 0.2 * leg * smooth(0.12, 0.4, z)
    z = z * 1.24 if z < 1.2 else z + 0.288
    return Vector((x, y, z))


bones = {}
for bone in old_rig.data.bones:
    name = BONES.get(bone.name[2:])
    if name:
        parent = BONES.get(bone.parent.name[2:]) if bone.parent else None
        ends = [starve(old_rig.matrix_world @ end) for end in (bone.head_local, bone.tail_local)]
        bones[name] = (parent if parent in bones else None, *ends)
# The jaw's own bone is upside down in the original: hinged at the back of the mouth, pointing at the chin.
bones["jaw"] = ("head", starve(Vector((0, -1.36, 2.36))), starve(Vector((0, -1.86, 2.25))))
bones["head"] = ("neck", bones["head"][1], bones["head"][1] + Vector((0, -0.75, -0.1)))
for end in "LR":
    for lower, upper in (("arm", "shoulder"), ("forearm", "arm"), ("shin", "thigh"), ("hock", "shin")):
        # Each joint of a leg starts where the last one ends.
        bones[upper + end] = (bones[upper + end][0], bones[upper + end][1], bones[lower + end][1])


def loose_parts(mesh):
    linked = [[] for _ in mesh.vertices]
    for a, b in (edge.vertices for edge in mesh.edges):
        linked[a].append(b)
        linked[b].append(a)
    seen = [False] * len(linked)
    for start in range(len(linked)):
        if seen[start]:
            continue
        seen[start] = True
        part = [start]
        for current in part:
            for other in linked[current]:
                if not seen[other]:
                    seen[other] = True
                    part.append(other)
        yield part


# Only the skin and the teeth are used, told by their size: its hair cards and its eyes are made anew below.
mesh = base.data
skin_part, tooth_parts = set(), set()
for part in loose_parts(mesh):
    (skin_part if len(part) > 1000 else tooth_parts if len(part) == 12 else set()).update(part)
names = {group.index: BONES.get(group.name[2:], "head" if "Eye" in group.name else "hip") for group in base.vertex_groups}


def weights_of(vertex):
    held = {}
    for group in vertex.groups:
        held[names[group.group]] = held.get(names[group.group], 0) + group.weight
    total = sum(held.values())
    return {bone: weight / total for bone, weight in held.items()} if total else {"hip": 1.0}


# The skin once finer, so ribs and folds have something to show on.
skin = bmesh.new()
weight_layer, uv_layer = skin.verts.layers.deform.new(), skin.loops.layers.uv.new()
made = {index: skin.verts.new(base.matrix_world @ mesh.vertices[index].co) for index in skin_part}
for index, vertex in made.items():
    for group in mesh.vertices[index].groups:
        vertex[weight_layer][group.group] = group.weight
for polygon in mesh.polygons:
    if polygon.vertices[0] in skin_part:
        face = skin.faces.new([made[index] for index in polygon.vertices])
        for loop, source_loop in zip(face.loops, polygon.loop_indices):
            loop[uv_layer].uv = mesh.uv_layers.active.data[source_loop].uv
bmesh.ops.subdivide_edges(skin, edges=skin.edges, cuts=1, smooth=0.6, use_grid_fill=True)
bmesh.ops.triangulate(skin, faces=skin.faces)
skin.verts.index_update()

points = [starve(vertex.co) for vertex in skin.verts]
weights = []
for vertex in skin.verts:
    held = {}
    for group, weight in vertex[weight_layer].items():
        held[names[group]] = held.get(names[group], 0) + weight
    total = sum(held.values())
    weights.append({bone: weight / total for bone, weight in held.items()} if total else {"hip": 1.0})
normals = [Vector() for _ in points]
for face in skin.faces:
    a, b, c = (points[v.index] for v in face.verts)
    for v in face.verts:
        normals[v.index] += (b - a).cross(c - a)
normals = [n.normalized() if n.length else Vector((0, 0, 1)) for n in normals]

FUR_DARK, FUR, FUR_ASH = rgb("0c0a10"), rgb("26232f"), rgb("5a5464")
SKIN, SCAR, GUM, TOOTH, NOSE = rgb("584a50"), rgb("6f3a3e"), rgb("4a1218"), rgb("cdbb86"), rgb("08070a")
HIDE, WET, EYES = 0, 1, 2


def bald(p):
    """Where the pelt has fallen out, from 0 to 1."""
    if p.y < -0.95:
        return 0.0
    return smooth(0.1, 0.32, fractal(p + Vector((3.1, 0.4, 1.7)), 1.5, 3) + 0.16 * smooth(1.9, 1.3, p.z))


body = Body()
for vertex, p, n, held in zip(skin.verts, points, normals, weights):
    ribs = smooth(-0.75, -0.55, p.y) * smooth(0.5, 0.2, p.y) * smooth(1.75, 1.95, p.z) * smooth(2.36, 2.2, p.z)
    rib = smooth(0.35, 0.8, abs(n.x)) * ribs
    ridge = 0.5 + 0.5 * math.cos((p.y + (p.z - 2.0) * 0.35) * math.tau / 0.155)
    back = smooth(0.75, 0.97, n.z) * smooth(0.09, 0.02, abs(p.x)) * smooth(1.9, 2.1, p.z) * smooth(-0.9, -0.7, p.y)
    push = rib * (ridge - 0.55) * 0.06 + back * (0.5 + 0.5 * math.cos(p.y * math.tau / 0.17)) * 0.05
    push += fractal(p, 5) * 0.013 * (0.3 if p.y < -1.3 else 1)
    fur = FUR_DARK.lerp(FUR, smooth(-0.3, 0.3, fractal(p, 3)))
    fur = fur.lerp(FUR_ASH, 0.55 * smooth(0.1, 0.5, fractal(p + Vector((9, 0, 0)), 2.4)))
    bare = SKIN.lerp(SCAR, 0.7 * smooth(0.15, 0.4, fractal(p + Vector((0, 5, 0)), 6)))
    colour = fur.lerp(bare, max(bald(p), rib * 0.35)) * (1 - 0.6 * rib * (1 - ridge))
    jaws = {"jaw", "head"} & held.keys()
    if jaws and p.y < -1.72 and abs(p.x) < 0.17:
        # The inside of the mouth faces the other jaw.
        if (held.get("jaw", 0) > 0.5 and n.z > 0.4) or (held.get("head", 0) > 0.5 and n.z < -0.5):
            colour = GUM
        elif p.y < -2.2 and p.z > 2.52:
            colour = NOSE
    body.vertex(p + n * push, colour, held)
for face in skin.faces:
    body.face(tuple(v.index for v in face.verts), HIDE)

teeth = {}
for index in tooth_parts:
    vertex = mesh.vertices[index]
    teeth[index] = body.vertex(starve(base.matrix_world @ vertex.co), TOOTH, weights_of(vertex))
for polygon in mesh.polygons:
    if polygon.vertices[0] in tooth_parts:
        body.face(tuple(teeth[index] for index in polygon.vertices), WET)

# Tufts laid along the body: long on the spine, neck and tail, short on the flanks, none on the bald patches.
faces = list(skin.faces)
areas = []
for face in faces:
    a, b, c = (points[v.index] for v in face.verts)
    middle, n = (a + b + c) / 3, (b - a).cross(c - a)
    mane = smooth(0.1, 0.8, n.normalized().z) if n.length else 0
    reach = 0.0 if middle.y < -1.62 or middle.z < 0.95 else 0.4 if middle.z < 1.7 and middle.y > -1.4 else 1.0
    areas.append(
        n.length * reach * (0.35 + 1.6 * mane + 1.2 * smooth(1.2, 1.6, middle.y) + 1.4 * gauss(middle.y, -1.0, 0.35))
    )
for face in random.choices(faces, areas, k=1700):
    u, v = random.random(), random.random()
    if u + v > 1:
        u, v = 1 - u, 1 - v
    a, b, c = (vertex.index for vertex in face.verts)
    p = points[a] * (1 - u - v) + points[b] * u + points[c] * v
    n = (normals[a] * (1 - u - v) + normals[b] * u + normals[c] * v).normalized()
    if bald(p) > 0.35 + random.random() * 0.4:
        continue
    neck, tail_end = gauss(p.y, -1.0, 0.42) * smooth(1.7, 2.2, p.z), smooth(1.3, 1.6, p.y)
    crest = smooth(0.6, 0.95, n.z) * smooth(0.2, 0.05, abs(p.x))
    length = (0.1 + 0.17 * neck + 0.17 * crest + 0.13 * tail_end) * (0.7 + random.random() * 0.6)
    flow = Vector((0, 1, -0.45 - 0.5 * tail_end))
    flow = (flow - n * flow.dot(n)).normalized()
    lift = 0.34 + 0.5 * crest + 0.2 * random.random()
    way = (flow + n * lift + Vector([random.uniform(-0.16, 0.16) for _ in range(3)])).normalized()
    colours = (FUR_DARK.lerp(FUR, random.random()), FUR.lerp(FUR_ASH, random.random() ** 1.6))
    foot = p - n * 0.015
    radius = 0.018 + 0.028 * random.random() + 0.012 * neck
    body.spike(foot, foot + way * length - n * length * 0.18, radius, colours, weights[a], HIDE, bend=foot + way * length * 0.55)

# Fangs, claws and eyes.
sockets = [starve(base.matrix_world @ v.co) for v in mesh.vertices if any("LeftEye" in base.vertex_groups[g.group].name for g in v.groups)]
EYE = sum(sockets, Vector()) / len(sockets) + Vector((0.035, -0.03, 0.0))
IVORY = (TOOTH, rgb("efe2b6"))
for side in (-1, 1):
    top, low = Vector((side * 0.092, -2.03, 2.5)), Vector((side * 0.075, -2.0, 2.37))
    body.spike(top, top + Vector((side * 0.012, 0.015, -0.17)), 0.021, IVORY, {"head": 1}, WET, 5, top + Vector((side * 0.012, -0.012, -0.09)))
    body.spike(low, low + Vector((side * 0.014, -0.01, 0.13)), 0.018, IVORY, {"jaw": 1}, WET, 5)
    body.ball(Vector((side * EYE.x, EYE.y, EYE.z)), 0.062, Vector((1, 1, 1)), {"head": 1}, EYES, stretch=(0.75, 1, 0.72))
for end in "LR":
    for bone in (f"toes{end}", f"claws{end}"):
        _, root, tip = bones[bone]
        way = Vector((tip.x - root.x, tip.y - root.y, 0)).normalized()
        pad = [p for p, held in zip(points, weights) if held.get(bone, 0) > 0.4]
        front, middle = min(p.y for p in pad), sum(p.x for p in pad) / len(pad)
        for spread in (-0.085, -0.03, 0.03, 0.085):
            foot = Vector((middle + spread, front + 0.03 + abs(spread) * 0.6, 0.075))
            nail = (rgb("17131a"), rgb("6a5d58"))
            body.spike(foot, foot + way * 0.12 + Vector((0, 0, -0.055)), 0.017, nail, {bone: 1}, WET, 4, foot + way * 0.07)

beast = body.build("wolf", [material("hide", 0.85), material("wet", 0.35), material("eyes", 0.4, 1.0)])
rig = armature(bones)

LEGS = {f"F{end}": tuple(f"{part}{end}" for part in ("arm", "forearm", "wrist", "paw", "toes")) for end in "LR"}
LEGS |= {f"B{end}": tuple(f"{part}{end}" for part in ("thigh", "shin", "hock", "foot", "claws")) for end in "LR"}
ANKLES = {leg: bones[chain[2]][1].copy() for leg, chain in LEGS.items()}


def plant(pose, leg, dx=0.0, dy=0.0, dz=0.0, tilt=0.0):
    """Sets a leg's ankle down away from where it rests; `tilt` tips the paw (positive: toes down)."""
    upper, lower, *paw = LEGS[leg]
    pose.reach(upper, lower, ANKLES[leg] + Vector((dx, dy, dz)), (0, 1, 0.1) if leg[0] == "F" else (0, -1, 0))
    for index, bone in enumerate(paw):
        _, head, tail = bones[bone]
        way, angle = (tail - head).normalized(), math.radians(tilt * (1 if index == 0 else 0.8))
        pose.aim(bone, (way.x, way.y * math.cos(angle) - way.z * math.sin(angle), way.z * math.cos(angle) + way.y * math.sin(angle)))


def tail(pose, lift, sway, wave=0.0):
    for index in range(4):
        pose.turn(f"tail{index}", x=-lift, z=math.sin(wave - index * 0.7) * sway)


def sit(pose, breath):
    """On its haunches: hips down between the hocks, chest up on straight arms."""
    pose.move("hip", y=-0.16, z=-1.02 + breath * 0.01)
    pose.turn("hip", x=34)
    pose.turn("loin", x=4)
    pose.turn("spine", x=2)
    pose.turn("chest", x=3 + breath)
    pose.turn("neck", x=-22)
    pose.turn("head", x=-16)
    for end, side in (("L", 1), ("R", -1)):
        plant(pose, f"F{end}", dy=0.06, dx=side * 0.02)
        plant(pose, f"B{end}", dy=-0.38, dz=-0.5, dx=side * 0.13, tilt=-58)


def watching(pose, t):
    """Head low, staring; now and then it bares its teeth and tilts."""
    turn = math.tau * t
    sit(pose, math.sin(turn * 3))
    snarl = pulse(t, 0.55, 0.85)
    pose.turn("neck", z=7 * math.sin(turn), x=-3 * snarl)
    pose.turn("head", z=5 * math.sin(turn + 0.6), y=9 * pulse(t, 0.15, 0.4), x=4 * snarl)
    pose.turn("jaw", x=-9 - 12 * snarl + 2.5 * math.sin(turn * 6))
    tail(pose, -9, 7, turn * 2)


def loving(pose, t):
    turn = math.tau * t
    sit(pose, math.sin(turn * 4))
    pose.move("hip", z=0.03 * abs(math.sin(turn * 4)))
    pose.turn("chest", z=3 * math.sin(turn * 4))
    pose.turn("neck", x=20, z=6 * math.sin(turn * 2))
    pose.turn("head", x=8, y=17 * math.sin(turn))
    pose.turn("jaw", x=-22 + 4 * math.sin(turn * 8))
    tail(pose, 6, 30, turn * 8)


def running(pose, t):
    """A gallop: hind legs drive, the back flexes, the front legs reach."""
    turn = math.tau * t
    flex = math.sin(turn)
    pose.move("hip", z=-0.12 + 0.13 * math.sin(turn * 2 + 0.6))
    pose.turn("hip", x=-9 * flex)
    pose.turn("loin", x=9 * flex)
    pose.turn("spine", x=6 * flex)
    pose.turn("chest", x=5 * flex)
    pose.turn("neck", x=-13 - 6 * flex)
    pose.turn("head", x=-2 + 3 * flex)
    pose.turn("jaw", x=-15 - 5 * flex)
    for leg, phase in (("FL", 0.0), ("FR", 0.11), ("BL", 0.5), ("BR", 0.61)):
        stride = math.tau * (t + phase)
        lift = max(0.0, math.sin(stride))
        plant(pose, leg, dy=0.72 * math.cos(stride), dz=0.42 * lift, tilt=48 * lift - 10)
    tail(pose, 13, 8, turn)


def prowling(pose, t):
    turn = math.tau * t
    pose.move("hip", z=-0.2 + 0.03 * math.sin(turn * 2))
    pose.turn("hip", z=3 * math.sin(turn))
    pose.turn("chest", z=-4 * math.sin(turn), y=3 * math.sin(turn))
    pose.turn("neck", x=-24, z=3 * math.sin(turn))
    pose.turn("head", x=6)
    pose.turn("jaw", x=-8)
    for leg, phase in (("FL", 0.0), ("BR", 0.08), ("FR", 0.5), ("BL", 0.58)):
        stride = math.tau * (t + phase)
        lift = max(0.0, math.sin(stride))
        plant(pose, leg, dy=0.36 * math.cos(stride), dz=0.2 * lift, tilt=30 * lift)
    tail(pose, -4, 8, turn)


def biting(pose, t):
    """0–0.3 crouch, 0.3–0.5 the spring, 0.5 the jaws shut, then it braces and drags back, shaking its head."""
    crouch = smooth(0, 0.22, t) * (1 - smooth(0.3, 0.42, t))
    spring = smooth(0.28, 0.45, t) * (1 - smooth(0.54, 0.68, t))
    haul = smooth(0.54, 0.66, t) * (1 - smooth(0.92, 1.0, t))
    shake = haul * math.sin(t * math.tau * 9)
    pose.move("hip", y=0.3 * crouch - 1.05 * spring + 0.25 * haul, z=-0.42 * crouch + 0.3 * spring - 0.34 * haul)
    pose.turn("hip", x=8 * crouch + 12 * spring - 9 * haul)
    pose.turn("chest", x=-6 * crouch + 9 * spring - 9 * haul, z=5 * shake)
    pose.turn("neck", x=-10 * crouch + 5 * spring - 7 * haul, z=10 * shake)
    pose.turn("head", x=8 * crouch + 13 * spring, z=16 * shake, y=9 * shake)
    pose.turn("jaw", x=-3 - 20 * crouch - 46 * smooth(0.3, 0.42, t) * (1 - smooth(0.48, 0.52, t)) - 5 * haul)
    for leg in LEGS:
        front = leg[0] == "F"
        plant(
            pose, leg, dy=(-1.15 if front else -0.35) * spring + (-0.25 if front else 0.15) * haul,
            dz=(0.62 if front else 0.12) * spring, tilt=(-25 if front else 45) * spring,
        )
    tail(pose, 4 + 14 * spring, 5, t * 20)


def hauling(pose, t):
    """Jaws shut on its prey, backing off low on its haunches: a heave with every step, the head wrenching side to side."""
    turn = math.tau * t
    heave = math.sin(turn * 2)
    pose.move("hip", y=0.1 * heave, z=-0.4 + 0.04 * heave)
    pose.turn("hip", x=-11 + 3 * heave, z=4 * math.sin(turn))
    pose.turn("chest", x=-10 + 3 * heave, z=-6 * math.sin(turn))
    pose.turn("neck", x=-6 + 6 * heave, z=11 * math.sin(turn + 0.7))
    pose.turn("head", x=2 + 4 * heave, z=15 * math.sin(turn + 1.1), y=8 * math.sin(turn + 1.1))
    pose.turn("jaw", x=-8)
    # The walk's stride run the other way: each paw is set down behind and dragged forward under the body.
    for leg, phase in (("FL", 0.0), ("BR", 0.08), ("FR", 0.5), ("BL", 0.58)):
        stride = -math.tau * (t + phase)
        lift = max(0.0, math.sin(stride))
        plant(pose, leg, dy=0.34 * math.cos(stride) + (-0.2 if leg[0] == "F" else 0.12), dz=0.2 * lift, tilt=24 * lift)
    tail(pose, -6, 9, turn * 2)


def howling(pose, t):
    rise = smooth(0, 0.25, t) * (1 - smooth(0.8, 1.0, t))
    tremble = math.sin(t * math.tau * 11) * smooth(0.25, 0.35, t) * (1 - smooth(0.7, 0.8, t))
    sit(pose, 0)
    pose.turn("chest", x=5 * rise)
    pose.turn("neck", x=42 * rise)
    pose.turn("head", x=48 * rise + tremble)
    pose.turn("jaw", x=-9 - 17 * rise)
    tail(pose, -9, 4, t * math.tau)


def thrown(pose, t):
    """Struck out of the air: it tumbles onto its side, lies there whimpering, then drags itself up and shakes it off."""
    fly = smooth(0, 0.06, t) * (1 - smooth(0.15, 0.24, t))
    down = smooth(0.03, 0.2, t) * (1 - smooth(0.6, 0.8, t))
    lying = smooth(0.2, 0.28, t) * (1 - smooth(0.56, 0.66, t))
    whimper = lying * math.sin(t * math.tau * 15)
    push = pulse(t, 0.58, 0.86)
    shiver = pulse(t, 0.84, 0.99) * math.sin(t * math.tau * 26)
    # Only as low as its legs let it while it rolls over, or the paws go through the ground.
    roll = math.radians(84 * down)
    pose.move("hip", z=1.95 * math.cos(roll) + 0.45 * math.sin(roll) - 1.95 + 0.12 * math.sin(2 * roll), x=0.35 * down)
    pose.turn("hip", y=84 * down + 7 * shiver, x=-20 * fly)
    pose.turn("chest", x=-16 * fly - 5 * lying, z=10 * lying + 1.5 * whimper, y=-9 * shiver)
    pose.turn("neck", x=34 * fly - 12 * lying - 16 * push, z=8 * lying)
    pose.turn("head", x=30 * fly + 9 * lying + 3 * whimper - 10 * push, y=18 * shiver, z=2 * whimper)
    pose.turn("jaw", x=-5 - 34 * fly - lying * (11 + 5 * whimper))
    kick = math.sin(t * math.tau * 13)
    for leg in LEGS:
        front, left = leg[0] == "F", leg[1] == "L"
        way = (1 if front else -1) * (1 if left else -1)
        if down > 0.02:
            # Off the ground its legs go with the body: held half bent, flailing in the air and twitching on the floor.
            upper, lower, *_ = LEGS[leg]
            swing = way * kick * (34 * fly + 4 * lying)
            pose.turn(upper, x=(24 if front else -24) * down + swing)
            pose.turn(lower, x=(-46 if front else 40) * down - swing * 0.6)
        else:
            plant(pose, leg)
    tail(pose, -14 * lying + 12 * fly - 6 * push, 6, t * 20)


record(rig, "idle", 5.0, watching)
record(rig, "love", 3.0, loving)
record(rig, "run", 0.62, running)
record(rig, "walk", 1.2, prowling)
record(rig, "attack", 1.9, biting, loop=False)
record(rig, "howl", 2.6, howling, loop=False)
record(rig, "haul", 0.7, hauling)
record(rig, "thrown", 3.4, thrown, loop=False)
export(beast, rig, out)
