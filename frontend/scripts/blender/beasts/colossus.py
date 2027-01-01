# The Necromancer's Bone Colossus: three skeletons' worth of bones bundled into one horned giant that carries him.
#   blender -b --factory-startup --python colossus.py -- <skeleton.glb> <out.glb>
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bones import EYES, LIMBS, SIDES, SPINE, UP, Build, Heap, Pieces, mirrored
from rigging import armature, export, record, smooth

source, out = sys.argv[sys.argv.index("--") + 1 :][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(5)

# In its own units (a skeleton is 1.9 tall): short legs, arms to the ground, the skull slung low before the hump.
V = Vector
TRUNK = {
    "hips": (None, V((0, 0.28, 1.5)), V((0, 0.24, 1.75))),
    "spine": ("hips", V((0, 0.24, 1.75)), V((0, 0.14, 2.15))),
    "chest": ("spine", V((0, 0.14, 2.15)), V((0, -0.1, 2.95))),
    "neck": ("chest", V((0, -0.28, 2.85)), V((0, -0.5, 2.88))),
    "head": ("neck", V((0, -0.5, 2.88)), V((0, -0.62, 3.4))),
    "jaw": ("head", V((0, -0.56, 2.83)), V((0, -0.95, 2.62))),
    # Where he sits: on its left shoulder, out to one side of the skull.
    "seat": ("chest", V((0.62, 0.02, 3.22)), V((0.62, 0.02, 3.4))),
}
HEAVY = {
    "arm": ("chest", V((0.78, 0.0, 2.78)), V((1.12, 0.1, 1.72))),
    "fore": ("arm", V((1.12, 0.1, 1.72)), V((1.16, -0.2, 0.52))),
    "hand": ("fore", V((1.16, -0.2, 0.52)), V((1.16, -0.26, 0.26))),
    "claw": ("hand", V((1.16, -0.26, 0.26)), V((1.16, -0.42, 0.02))),
    "thigh": ("hips", V((0.36, 0.24, 1.42)), V((0.5, -0.04, 0.82))),
    "shin": ("thigh", V((0.5, -0.04, 0.82)), V((0.5, 0.14, 0.2))),
    "foot": ("shin", V((0.5, 0.14, 0.2)), V((0.5, -0.3, 0.05))),
}


def bones():
    made = dict(TRUNK)
    for side, sign in SIDES:
        for name, (parent, head, tail) in HEAVY.items():
            own = parent if parent in TRUNK else f"{parent}.{side}"
            made[f"{name}.{side}"] = (own, head, tail) if sign > 0 else (own, mirrored(head), mirrored(tail))
    return made


pieces = Pieces(source, 5_200)
build = Build(pieces.image)


def span(a, b, bone_head, bone_tail, girth, spin=0.0, off=Vector()):
    """Carries the piece lying from `a` to `b` onto the line head → tail, `girth` times as thick."""
    there, here = bone_tail - bone_head, b - a
    length = there.length / here.length
    turn = Vector((0, 0, 1)).rotation_difference(there.normalized())
    upright = here.normalized().rotation_difference(Vector((0, 0, 1)))
    middle = Matrix.Translation(bone_head + turn @ off) @ turn.to_matrix().to_4x4()
    thick = Matrix.Rotation(spin, 4, "Z") @ Matrix.Diagonal((girth, girth, length, 1))
    return middle @ thick @ upright.to_matrix().to_4x4() @ Matrix.Translation(-a)


def bundle(bone, side, sign, kind, count, girth, radius):
    """`count` copies of the skeleton's own `kind` bone round one of the giant's, like sticks tied together."""
    _, head, tail = HEAVY[bone]
    _, a, b = LIMBS[kind]
    if sign < 0:
        head, tail = mirrored(head), mirrored(tail)
    for index in range(count):
        turn = math.tau * index / count + 0.4
        off = Vector((math.cos(turn), math.sin(turn), 0)) * radius
        off.z = random.uniform(-0.05, 0.05)
        move = span(a, b, head, tail, girth * random.uniform(0.9, 1.15), turn + 1.2, off)
        build.add(pieces.of[f"{kind}.L"], f"{bone}.{side}", move)


for side, sign in SIDES:
    bundle("arm", side, sign, "thigh", 5, 2.4, 0.15)
    bundle("fore", side, sign, "thigh", 4, 2.2, 0.13)
    bundle("fore", side, sign, "arm", 3, 2.1, 0.23)
    bundle("thigh", side, sign, "thigh", 4, 2.6, 0.13)
    bundle("shin", side, sign, "shin", 4, 2.6, 0.12)
    mirror = Matrix.Scale(1 if sign > 0 else -1, 4, (1, 0, 0))
    # Hands as wide as a man, planted on their knuckles, and flat splayed feet.
    for own in ("hand", "claw"):
        _, head, tail = HEAVY[own]
        _, a, b = LIMBS[own]
        for shift in (-0.11, 0.11):
            move = mirror @ span(a, b, head, tail, 3.4, math.pi / 2, Vector((0, 0, 0))) @ Matrix.Identity(4)
            build.add(pieces.of[f"{own}.L"], f"{own}.{side}", Matrix.Translation((shift * sign, 0, 0)) @ move)
    ankle = LIMBS["foot"][1]
    for spread in (-0.35, 0.0, 0.35):
        move = Matrix.Translation(HEAVY["foot"][1]) @ Matrix.Rotation(spread, 4, "Z") @ Matrix.Scale(2.5, 4) @ Matrix.Translation(-ankle)
        build.add(pieces.of["foot.L"], f"foot.{side}", mirror @ move)


def put(kind, bone, origin, place, scale, turn=(0, 0, 0)):
    """A whole piece of the skeleton, its `origin` at `place`; `turn` in degrees round x, y, z."""
    spin = (
        Matrix.Rotation(math.radians(turn[2]), 4, "Z")
        @ Matrix.Rotation(math.radians(turn[1]), 4, "Y")
        @ Matrix.Rotation(math.radians(turn[0]), 4, "X")
    )
    size = Matrix.Diagonal((*scale, 1)) if isinstance(scale, tuple) else Matrix.Scale(scale, 4)
    build.add(pieces.of[kind], bone, Matrix.Translation(place) @ spin @ size @ Matrix.Translation(-origin))


CAGE, PELVIS, SKULL = SPINE["chest"][1] + V((0, 0, 0.13)), SPINE["hips"][1], SPINE["head"][1]
put("hips", "hips", PELVIS, V((0, 0.26, 1.6)), (3.2, 3.0, 2.4), (-18, 0, 0))
for step in range(3):
    put("spine", "spine", SPINE["spine"][1], V((0, 0.28 - step * 0.05, 1.68 + step * 0.16)), (3.4, 3.4, 1.4), (-22, 0, 120 * step))
# One rib cage within another, tipped forward under the hump.
put("chest", "chest", CAGE, V((0, 0.0, 2.55)), (4.1, 3.4, 2.9), (30, 0, 0))
put("chest", "chest", CAGE, V((0, 0.16, 2.62)), (3.3, 3.4, 2.5), (50, 0, 0))
put("neck", "neck", SPINE["neck"][1], V((0, -0.2, 2.78)), 2.6, (62, 0, 0))

HEAD_TURN = (8, 0, 0)
HEAD_SIZE = 2.7
HEAD_AT = TRUNK["head"][1]
put("head", "head", SKULL, HEAD_AT, HEAD_SIZE, HEAD_TURN)
put("jaw", "jaw", SKULL, HEAD_AT + V((0, 0, -0.03)), HEAD_SIZE, HEAD_TURN)
skull_way = Matrix.Translation(HEAD_AT) @ Matrix.Rotation(math.radians(HEAD_TURN[0]), 4, "X") @ Matrix.Scale(HEAD_SIZE, 4) @ Matrix.Translation(-SKULL)
for eye in (EYES, mirrored(EYES)):
    build.ball(skull_way @ eye, 0.052, "head")


def horn(sign):
    """A ram's horn, ridged, curling out, back and round to point ahead."""
    line, radii = [], []
    for index in range(17):
        t = index / 16
        turn = -0.9 + 4.3 * t
        size = 0.42 * (1 - 0.4 * t)
        line.append(V((sign * (0.22 + 0.62 * t**0.7), -0.42 - math.sin(turn) * size, 3.12 + math.cos(turn) * size)))
        radii.append(0.14 * (1 - t) ** 0.7 * (1 + 0.14 * (index % 2)) + 0.006)
    across, rings = None, []
    for index, (centre, radius) in enumerate(zip(line, radii)):
        along = (line[min(index + 1, 16)] - line[max(index - 1, 0)]).normalized()
        across = along.orthogonal() if across is None else across - along * across.dot(along)
        across.normalize()
        other = along.cross(across)
        rings.append([centre + (across * math.cos(math.tau * s / 8) + other * math.sin(math.tau * s / 8)) * radius for s in range(8)])
    faces = []
    for index, (low, high) in enumerate(zip(rings, rings[1:])):
        for s in range(8):
            n = (s + 1) % 8
            ids = [index * 8 + s, index * 8 + n, index * 8 + 8 + n, index * 8 + 8 + s]
            faces.append(([low[s], low[n], high[n], high[s]], [HORN_UV] * 4, ids))
    build.add(faces, "head")


# A spot of bare bone on the texture for what has none of its own.
HORN_UV = pieces.of["thigh.L"][10][1][0]
for _, sign in SIDES:
    horn(sign)

# The skulls of those it was made of, set in the shoulders and the chest, and ribs bristling down the hump.
for place, size, turn in (
    ((0.74, -0.2, 2.86), 1.5, (0, 0, 34)),
    ((0.94, 0.06, 2.78), 1.3, (10, 20, 80)),
    ((0.62, 0.26, 2.9), 1.35, (-10, 0, 140)),
    ((-0.74, -0.22, 2.84), 1.55, (0, 0, -30)),
    ((-0.94, 0.06, 2.78), 1.3, (0, -20, -75)),
    ((-0.6, 0.24, 2.94), 1.4, (-15, 0, -150)),
    ((0.0, -0.44, 2.3), 1.2, (25, 0, 0)),
    ((0.24, 0.48, 2.8), 1.25, (-35, 0, 160)),
    ((-0.26, 0.48, 2.7), 1.25, (-35, 0, 190)),
):
    for part in ("head", "jaw"):
        put(part, "chest", SKULL, V(place), size, turn)
_, rib_a, rib_b = LIMBS["fore"]
for index in range(7):
    t = index / 6
    foot = V((random.uniform(-0.12, 0.12), 0.34 + 0.12 * math.sin(t * 3), 3.08 - 0.95 * t))
    tip = foot + V((random.uniform(-0.25, 0.25), 0.5 - 0.1 * t, 0.42 - 0.3 * t))
    build.add(pieces.of["fore.L"], "chest" if t < 0.8 else "spine", span(rib_a, rib_b, foot, tip, 1.5, index))

pieces.image.scale(512, 512)
rig = armature(bones())
body = build.mesh("colossus")

wave = lambda t, turns=1, shift=0.0: math.sin(math.tau * (turns * t + shift))


def flip(p, sign):
    return V((p[0] * sign, p[1], p[2]))


def leg(pose, side, sign, move=V((0, 0, 0)), toes=0.0):
    pose.reach(f"thigh.{side}", f"shin.{side}", flip(HEAVY["shin"][2] + move, sign), flip((0.5, -1, 0), sign))
    pose.aim(f"foot.{side}", flip((0, -0.44, -0.15 - toes), sign))


def arm(pose, side, sign, wrist, hand=(0, -0.2, -1), claw=(0, -0.7, -0.8)):
    pose.reach(f"arm.{side}", f"fore.{side}", flip(wrist, sign), flip((1, 0.7, 0.1), sign))
    pose.aim(f"hand.{side}", flip(hand, sign))
    pose.aim(f"claw.{side}", flip(claw, sign))


KNUCKLES = V((1.14, -0.42, 0.5))


def idle(pose, t):
    """Leaning on its knuckles, the cage heaving as if it still had lungs."""
    breath = wave(t)
    pose.move("hips", z=-0.05 + 0.02 * breath)
    pose.turn("spine", x=1.5 * breath)
    pose.turn("chest", x=2.5 * breath, z=2 * wave(t, 1, 0.3))
    pose.turn("head", x=4 * wave(t, 1, 0.25), z=7 * wave(t, 1, 0.6))
    pose.turn("jaw", x=-9 - 5 * breath)
    for side, sign in SIDES:
        leg(pose, side, sign)
        arm(pose, side, sign, KNUCKLES + V((0, 0.16 if sign > 0 else 0, 0)))


def walk(pose, t):
    """On feet and knuckles, the fist falling with the opposite foot; the hump rolls over each."""
    for side, sign in SIDES:
        foot = (t + (0 if sign > 0 else 0.5)) % 1
        fist = (foot + 0.5) % 1
        spots = []
        for phase, reach, lift in ((foot, 0.34, 0.26), (fist, 0.5, 0.42)):
            if phase < 0.6:
                spots.append((reach * (phase / 0.3 - 1), 0.0))
            else:
                swing = (phase - 0.6) / 0.4
                spots.append((reach * (1 - 2 * smooth(0, 1, swing)), lift * math.sin(math.pi * swing)))
        (step, up), (swing_y, raised) = spots
        leg(pose, side, sign, V((0, step, up)), toes=up * 0.6)
        arm(pose, side, sign, KNUCKLES + V((0, swing_y, raised)), (0, -0.2 + raised, -1), (0, -0.7 + raised * 1.4, -0.8))
    pose.move("hips", x=0.07 * wave(t, 1, 0.05), z=-0.07 + 0.05 * wave(t, 2, 0.1))
    pose.turn("hips", y=4 * wave(t, 1, 0.05), z=6 * wave(t, 1, 0.25))
    pose.turn("chest", x=3 * wave(t, 2, 0.2), y=-5 * wave(t, 1, 0.05), z=-9 * wave(t, 1, 0.25))
    pose.turn("head", x=5 * wave(t, 2, 0.35), z=7 * wave(t, 1, 0.25))
    pose.turn("jaw", x=-10 - 6 * wave(t, 2, 0.2))


def roar(pose, near):
    """Reared up, arms thrown wide, the jaw as far as it goes."""
    idle(pose, 0.0)
    pose.move("hips", z=0.1 * near)
    pose.turn("spine", x=12 * near)
    pose.turn("chest", x=18 * near)
    pose.turn("head", x=26 * near)
    pose.turn("jaw", x=-34 * near)
    for side, sign in SIDES:
        wrist = KNUCKLES.lerp(V((1.95, -0.5, 2.5)), near)
        palm = V((0, -0.2, -1)).lerp(V((0.3, -0.6, 0.9)), near)
        arm(pose, side, sign, wrist, palm, palm + V((0, -0.5, 0)))


STAND = lambda pose: idle(pose, 0.0)
heaps = {}


def heap_of(pose):
    return heaps.setdefault(id(pose), Heap(pose, STAND, 0.9, seed=8))


def rise(pose, t):
    """Bones pour in and climb on one another; once whole it rears up and roars."""
    heap = heap_of(pose)
    if t < 0.56:
        heap.gather(t / 0.56 * 1.22, sunk=0.5)
    else:
        roar(pose, smooth(0.56, 0.7, t) * (1 - smooth(0.86, 1.0, t)))


CRUMBLE = 1.9
record(rig, "idle", 3.2, idle)
record(rig, "walk", 1.5, walk)
record(rig, "rise", 3.0, rise, loop=False)
record(rig, "crumble", CRUMBLE, lambda pose, t: heap_of(pose).fall(t, CRUMBLE, lift=2.4), loop=False)
export(body, rig, out)
