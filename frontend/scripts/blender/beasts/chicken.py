# Vinicius's yard, sculpted and rigged from code: a rooster, a hen and a chick, feather by feather.
#   blender -b --factory-startup --python chicken.py -- <out.glb> <rooster|hen|chick>
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import Body, armature, export, fractal, material, pulse, record, rgb, smooth
from sculpt import ellipsoid, limb, melt, slope, surface

out, kind = sys.argv[sys.argv.index("--") + 1 :][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(4)

ROOSTER, CHICK = kind == "rooster", kind == "chick"
PLUME, SKIN, EYES = 0, 1, 2
SIDES = (("L", 1), ("R", -1))
if CHICK:
    NECK = [Vector((0, -0.1, 0.52)), Vector((0, -0.15, 0.64))]
    HEAD, SKULL = Vector((0, -0.18, 0.7)), 0.15
    LEG = [Vector((0.09, 0.02, 0.29)), Vector((0.1, -0.04, 0.16)), Vector((0.1, -0.01, 0.03))]
    WING = (Vector((0.2, -0.05, 0.46)), Vector((0.225, 0.14, 0.4)))
    TAIL = (Vector((0, 0.2, 0.44)), Vector((0, 0.29, 0.5)))
else:
    NECK = [Vector((0, -0.24, 0.76)), Vector((0, -0.35, 1.08 if ROOSTER else 0.99))]
    HEAD, SKULL = NECK[1] + Vector((0, -0.045, 0.06)), 0.08
    LEG = [Vector((0.12, 0.04, 0.5)), Vector((0.13, -0.05, 0.33)), Vector((0.13, 0.02, 0.035))]
    WING = (Vector((0.2, -0.16, 0.72)), Vector((0.25, 0.26, 0.62)))
    TAIL = (Vector((0, 0.3, 0.72)), Vector((0, 0.46, 0.9)))
BEAK = HEAD + Vector((0, -SKULL * 1.05, -0.012))


def bird(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], axis=-1)
    if CHICK:
        body = ellipsoid(p, (0, 0.03, 0.38), (0.21, 0.24, 0.2))
        body = melt(body, limb(p, NECK[0], NECK[1], 0.13, 0.12), 0.1)
        body = melt(body, ellipsoid(p, tuple(HEAD), (SKULL * 0.96, SKULL * 1.05, SKULL)), 0.06)
        body = melt(body, limb(p, TAIL[0], TAIL[1], 0.07, 0.03), 0.08)
        return melt(body, limb(q, LEG[0], LEG[1], 0.085, 0.035), 0.05)
    body = ellipsoid(p, (0, 0.04, 0.63), (0.215, 0.35, 0.235))
    body = melt(body, ellipsoid(p, (0, -0.19, 0.63), (0.19, 0.19, 0.225)), 0.12)
    body = melt(body, ellipsoid(p, (0, 0.24, 0.56), (0.17, 0.2, 0.2)), 0.12)
    body = melt(body, limb(p, TAIL[0], TAIL[0].lerp(TAIL[1], 0.6), 0.13, 0.07), 0.12)
    body = melt(body, limb(p, NECK[0], NECK[1], 0.14, 0.07), 0.12)
    body = melt(body, ellipsoid(p, tuple(HEAD), (SKULL * 0.84, SKULL * 1.15, SKULL * 0.95)), 0.05)
    return melt(body, limb(q, LEG[0], LEG[1], 0.12, 0.048), 0.06)


STEP = 0.03 if not CHICK else 0.026
points, quads = surface(bird, (-0.36, -0.7, 0.08), (0.36, 0.72, 1.36), STEP)
normals = slope(bird, points)

bones = {
    "body": (None, Vector((0, 0.1, 0.5)), Vector((0, 0.1, 0.8))),
    "neck": ("body", NECK[0], NECK[1]),
    "head": ("neck", NECK[1], BEAK),
    "jaw": ("head", HEAD + Vector((0, -SKULL * 0.5, -0.03)), BEAK + Vector((0, -0.05, -0.05))),
    "tail": ("body", *TAIL),
}
for end, side in SIDES:
    at = lambda v: Vector((v.x * side, v.y, v.z))
    bones[f"wing{end}"] = ("body", at(WING[0]), at(WING[1]))
    bones[f"thigh{end}"] = ("body", at(LEG[0]), at(LEG[1]))
    bones[f"shank{end}"] = (f"thigh{end}", at(LEG[1]), at(LEG[2]))
    bones[f"foot{end}"] = (f"shank{end}", at(LEG[2]), at(LEG[2]) + Vector((0, -0.12, -0.02)))

if ROOSTER:
    HACKLE, HACKLE_TIP, SADDLE = rgb("c9781a"), rgb("f0b33c"), rgb("9c3d10")
    BREAST, FLIGHT, TAIL_DARK, TAIL_SHEEN = rgb("1b1f1a"), rgb("5a2410"), rgb("0c1514"), rgb("1c6350")
elif CHICK:
    HACKLE, HACKLE_TIP, SADDLE = rgb("e8b83a"), rgb("ffe07a"), rgb("d79a24")
    BREAST, FLIGHT, TAIL_DARK, TAIL_SHEEN = rgb("f7d566"), rgb("d8a030"), rgb("c98f22"), rgb("ecc04a")
else:
    HACKLE, HACKLE_TIP, SADDLE = rgb("a8591f"), rgb("dc9b4c"), rgb("8a4218")
    BREAST, FLIGHT, TAIL_DARK, TAIL_SHEEN = rgb("c98a4a"), rgb("6b3112"), rgb("2c1710"), rgb("5c2f16")
COMB, COMB_DARK, HORN, SHANK = rgb("c4140f"), rgb("7d0a0a"), rgb("d9a441"), rgb("d08f22")


def held_by(p):
    up = smooth(NECK[0].z - 0.08, NECK[0].z + 0.1, p.z) * smooth(NECK[0].y + 0.14, NECK[0].y - 0.02, p.y)
    crown = smooth(NECK[1].z - 0.07, NECK[1].z + 0.03, p.z) * up
    rump = smooth(TAIL[0].y - 0.02, TAIL[0].y + 0.12, p.y) * smooth(TAIL[0].z - 0.12, TAIL[0].z + 0.04, p.z)
    drum = smooth(LEG[0].z - 0.02, LEG[0].z - 0.12, p.z)
    held = {"head": crown, "neck": up - crown, "tail": (1 - up) * rump}
    held["thighL" if p.x > 0 else "thighR"] = (1 - up) * (1 - rump) * drum
    held["body"] = 1 - sum(held.values())
    return held


def dye(p, n):
    """What colour the plumage is here, and at the feathers' tips."""
    neck = smooth(NECK[0].z - 0.1, NECK[0].z + 0.06, p.z) * smooth(0.0, -0.14, p.y)
    back = smooth(-0.1, 0.55, n.z)
    base = BREAST.lerp(SADDLE, back)
    base = base.lerp(HACKLE, neck)
    tip = base.lerp(HACKLE_TIP, 0.35 + 0.5 * neck)
    if ROOSTER and neck < 0.4 and back < 0.5:
        tip = base.lerp(TAIL_SHEEN, 0.35)
    return base * (0.8 + 0.35 * fractal(p, 11, 2)), tip


body = Body()
for point, way in zip(points, normals):
    p, n = Vector(point), Vector(way)
    base, _ = dye(p, n)
    face = smooth(SKULL * 1.25, SKULL * 0.95, (p - HEAD - Vector((0, -SKULL * 0.7, -0.01))).length)
    if not CHICK:
        base = base.lerp(COMB, face)
    body.vertex(p + n * fractal(p, 14, 2) * 0.004, base * 0.85, held_by(p))
for quad in quads:
    body.face(tuple(int(i) for i in quad), PLUME)


def feather(root, way, n, length, width, colours, held, droop=0.0, steps=3, material_index=PLUME):
    """A flat blade with a rounded end, lying along `way`, its face to `n`, sagging by `droop` towards its tip."""
    way = way.normalized()
    across = way.cross(n).normalized()
    rows = []
    for step in range(steps + 1):
        t = step / steps
        middle = root + way * length * t + n * (-droop * t * t * length)
        wide = width * math.sin(math.pi * (0.2 + 0.72 * t)) ** 0.7
        colour = colours[0].lerp(colours[1], t)
        rows.append([body.vertex(middle + across * wide * s + n * (0.0 if s else 0.12 * wide), colour * (1.0 if s else 0.86), held) for s in (-1, 0, 1)])
    for low, high in zip(rows, rows[1:]):
        for i in (0, 1):
            body.face((low[i], low[i + 1], high[i + 1], high[i]), material_index)


# Plumage laid back over the whole bird, longest on the neck and the saddle; a chick has only down.
order = list(range(len(points)))
random.shuffle(order)
laid, wanted = 0, 620 if not CHICK else 1100
for index in order:
    p, n = Vector(points[index]), Vector(normals[index])
    if (p - HEAD).length < SKULL * (1.2 if not CHICK else 0.9) and p.y < HEAD.y + SKULL * 0.35 or p.z < LEG[1].z + 0.03:
        continue
    base, tip = dye(p, n)
    neck = smooth(NECK[0].z - 0.1, NECK[0].z + 0.08, p.z) * smooth(0.02, -0.14, p.y)
    flow = Vector((0, 1, -0.35)).lerp(Vector((0, 0.35, -1)), neck)
    flow = flow - n * flow.dot(n)
    if flow.length < 0.2:
        continue
    held, shade = held_by(p), random.uniform(0.8, 1.15)
    if CHICK:
        way = (flow.normalized() * 0.8 + n * 0.7 + Vector([random.uniform(-0.4, 0.4) for _ in range(3)])).normalized()
        body.spike(p - n * 0.01, p + way * random.uniform(0.022, 0.04), 0.009, (base * 0.95, tip), held, PLUME)
    else:
        saddle = smooth(0.05, 0.25, p.y) * smooth(0.0, 0.5, n.z)
        long = 0.085 + (0.075 if ROOSTER else 0.03) * neck + (0.09 if ROOSTER else 0.02) * saddle
        narrow = 0.024 - 0.009 * neck * ROOSTER
        feather(p + n * 0.002, flow.normalized() + n * 0.13, n, long * random.uniform(0.85, 1.2), narrow, (base * shade * 0.8, tip * shade), held, 0.25)
    laid += 1
    if laid >= wanted:
        break

# Wings: a rounded shoulder, coverts, and flight feathers folded back along the flank.
for end, side in SIDES:
    root, tip = (Vector((v.x * side, v.y, v.z)) for v in WING)
    n, held = Vector((side, 0, 0.12)).normalized(), {f"wing{end}": 1.0}
    span = (tip - root).length
    size = 0.5 if CHICK else 1.0
    body.ball(root.lerp(tip, 0.42) - n * 0.035, 1.0, SADDLE * 0.8, held, PLUME, 12, 8, (0.035 + 0.02 * size, span * 0.6, 0.115 * size + 0.02))
    for row, (count, long, drop, colours) in enumerate(
        ((9, 0.3, -0.085, (FLIGHT, FLIGHT.lerp(HACKLE_TIP, 0.25))), (9, 0.2, -0.03, (TAIL_DARK if ROOSTER else FLIGHT, TAIL_SHEEN if ROOSTER else HACKLE)), (8, 0.13, 0.03, (SADDLE, HACKLE)))
    ):
        for i in range(count):
            t = i / (count - 1)
            start = root.lerp(tip, 0.02 + 0.62 * t) + Vector((0, 0, (drop + 0.05 * (1 - t)) * size)) + n * (0.012 + 0.009 * row)
            way = Vector((0, 1, -0.42 + 0.46 * t))
            feather(start, way, n, long * size * (0.75 + 0.35 * t), 0.034 * size, colours, held, 0.12)

# The tail: long sickles arching over and down on the rooster, a short fan on the hen.
if not CHICK:
    for i in range(22 if ROOSTER else 14):
        side = 1 if i % 2 else -1
        t = (i // 2) / (10 if ROOSTER else 6)
        root = TAIL[0].lerp(TAIL[1], 0.35 + 0.35 * random.random()) + Vector((side * 0.012 * (1 + 3 * t), 0, 0))
        n = Vector((side, -0.25, 0.1)).normalized()
        if ROOSTER:
            way = Vector((side * (0.05 + 0.25 * t), 0.5 + 0.75 * t, 1.15 - 0.95 * t)).normalized()
            long, width = 0.56 - 0.2 * t, 0.034
            # Arched by swinging the blade round as it grows.
            last, spot = None, root
            across_n = n
            for step in range(8):
                s = step / 7
                bend = way.lerp(Vector((side * 0.1, 0.75, -0.85)), smooth(0.25, 1.15, s)).normalized()
                spot = spot + bend * long / 7 if step else spot
                up = bend.cross(across_n).normalized()
                wide = width * math.sin(math.pi * (0.16 + 0.8 * s)) ** 0.7
                colour = TAIL_DARK.lerp(TAIL_SHEEN, 0.2 + 0.75 * math.sin(math.pi * s) * random.uniform(0.7, 1))
                row = [body.vertex(spot + up * wide * k + across_n * (0 if k else 0.006), colour * (1 if k else 0.6), {"tail": 1.0}) for k in (-1, 0, 1)]
                if last:
                    for k in (0, 1):
                        body.face((last[k], last[k + 1], row[k + 1], row[k]), PLUME)
                last = row
        else:
            way = Vector((side * (0.04 + 0.3 * t), 0.75, 0.95 - 0.55 * t))
            feather(root, way, n, 0.27 - 0.05 * t, 0.038, (TAIL_DARK, TAIL_SHEEN), {"tail": 1.0}, 0.05)

# The head: beak, eyes, and on the grown ones a comb and wattles.
long = SKULL * (0.9 if not CHICK else 0.5)
body.spike(BEAK + Vector((0, SKULL * 0.35, 0.008)), BEAK + Vector((0, -long, -0.02)), SKULL * 0.33, (HORN * 0.8, HORN), {"head": 1.0}, SKIN, 8, bend=BEAK + Vector((0, -long * 0.5, 0.004)))
body.spike(BEAK + Vector((0, SKULL * 0.35, -0.006)), BEAK + Vector((0, -long * 0.8, -0.018)), SKULL * 0.24, (HORN * 0.6, HORN * 0.8), {"jaw": 1.0}, SKIN, 7)
for end, side in SIDES:
    eye = HEAD + Vector((side * SKULL * 0.8, -SKULL * 0.42, SKULL * 0.2))
    if not CHICK:
        body.ball(eye, SKULL * 0.23, rgb("e07b14"), {"head": 1.0}, EYES, 10, 7, (0.55, 1, 1))
    body.ball(eye + Vector((side * SKULL * (0.07 if not CHICK else 0), 0, 0)), SKULL * (0.13 if not CHICK else 0.15), rgb("050303"), {"head": 1.0}, EYES, 9, 6, (0.7, 1, 1))
    if not CHICK:
        drop = 0.085 if ROOSTER else 0.045
        body.ball(BEAK + Vector((side * 0.02, SKULL * 0.42, -0.035 - drop * 0.75)), 1.0, COMB, {"jaw": 0.4, "head": 0.6}, SKIN, 9, 8, (0.011, 0.026, drop))
        body.ball(HEAD + Vector((side * SKULL * 0.76, SKULL * 0.32, -SKULL * 0.35)), 1.0, rgb("e9ddc8"), {"head": 1.0}, SKIN, 8, 6, (0.012, 0.02, 0.026))
if not CHICK:
    high = 0.115 if ROOSTER else 0.055
    for i in range(6):
        t = i / 5
        root = HEAD + Vector((0, -SKULL * 0.95 + SKULL * 1.75 * t, SKULL * (0.72 + 0.35 * math.sin(math.pi * t))))
        body.ball(root, 1.0, COMB_DARK.lerp(COMB, 0.6), {"head": 1.0}, SKIN, 8, 6, (0.013, 0.027, 0.03))
        rise = high * (0.65 + 0.5 * math.sin(math.pi * (0.15 + 0.75 * t)))
        body.spike(root, root + Vector((0, 0.022 * (1 + 2 * t), rise)), 0.027, (COMB_DARK.lerp(COMB, 0.7), COMB), {"head": 1.0}, SKIN, 7, bend=root + Vector((0, 0.004, rise * 0.72)))

# Scaly shanks and spread toes.
thick = 0.021 if not CHICK else 0.014
for end, side in SIDES:
    knee, ankle = (Vector((v.x * side, v.y, v.z)) for v in LEG[1:])
    rows = []
    for step in range(9):
        t = step / 8
        middle = knee.lerp(ankle, t) + Vector((0, 0, 0.02 * (1 - t)))
        r = thick * (1.15 - 0.3 * math.sin(math.pi * t)) * (1 + 0.09 * (step % 2))
        rows.append([body.vertex(middle + Vector((math.cos(a) * r, math.sin(a) * r, 0)), SHANK * (0.75 + 0.3 * (step % 2)), {f"shank{end}": 1.0}) for a in (math.tau * k / 8 for k in range(8))])
    for low, high_ in zip(rows, rows[1:]):
        for k in range(8):
            body.face((high_[k], high_[(k + 1) % 8], low[(k + 1) % 8], low[k]), SKIN)
    reach = 0.15 if not CHICK else 0.085
    for turn, far in ((-0.6, 0.9), (0, 1.1), (0.6, 0.9), (math.pi, 0.5)):
        toe = ankle + Vector((math.sin(turn) * reach * far, -math.cos(turn) * reach * far, -0.022))
        body.spike(ankle, toe, thick * 0.95, (SHANK * 0.85, SHANK * 0.6), {f"foot{end}": 1.0}, SKIN, 7, bend=ankle.lerp(toe, 0.55) + Vector((0, 0, 0.012)))
    if ROOSTER:
        spur = knee.lerp(ankle, 0.7)
        body.spike(spur, spur + Vector((-side * 0.01, 0.055, 0.012)), 0.011, (HORN * 0.7, HORN), {f"shank{end}": 1.0}, SKIN, 6)

beast = body.build(kind, [material("plume", 0.72), material("skin", 0.45), material("eyes", 0.12)])
rig = armature(bones)
FEET = {end: bones[f"shank{end}"][2] for end, _ in SIDES}


def standing(pose, lifts=None):
    """Feet where they are, whatever the body does; `lifts` carries each one (ahead, up)."""
    for end, _ in SIDES:
        ahead, up = (lifts or {}).get(end, (0.0, 0.0))
        pose.reach(f"thigh{end}", f"shank{end}", FEET[end] + Vector((0, -ahead, up)), (0, 1, 0.1))
        pose.aim(f"foot{end}", (0, -1, -0.16 - 5 * up))


def snaps(t, looks):
    """A bird's head doesn't glide, it jumps from one look to the next: [(moment, value)…], the last held round the loop."""
    value = looks[-1][1]
    for moment, to in looks:
        if t >= moment:
            value += (to - value) * smooth(moment, moment + 0.022, t)
    return value


def looking(pose, t):
    turn = math.tau * t
    pose.move("body", z=0.006 * math.sin(turn * 3))
    yaw = snaps(t, [(0.05, 35), (0.2, 10), (0.32, -42), (0.5, -20), (0.63, 24), (0.8, 50), (0.93, 0)])
    roll = snaps(t, [(0.12, 14), (0.32, 0), (0.42, -16), (0.63, 0), (0.86, 10), (0.95, 0)])
    pose.turn("neck", z=yaw * 0.35, x=snaps(t, [(0.2, -6), (0.5, 5), (0.8, 0)]))
    pose.turn("head", z=yaw * 0.65, y=roll)
    pose.turn("tail", x=4 * math.sin(turn * 2), z=6 * math.sin(turn * 5) * pulse(t, 0.5, 0.68))
    for end, side in SIDES:
        pose.turn(f"wing{end}", y=side * -5 * pulse(t, 0.7, 0.8))
    standing(pose)


def pecking(pose, t):
    """Scratches the soil, leans down and pecks four times, then straightens and looks."""
    down = smooth(0.2, 0.3, t) * (1 - smooth(0.78, 0.88, t))
    tap = sum(pulse(t, at, at + 0.07) for at in (0.34, 0.43, 0.52, 0.67))
    pose.turn("body", x=-34 * down - 5 * tap)
    pose.move("body", z=-0.05 * down)
    pose.turn("neck", x=(-62 if not CHICK else -48) * down - 18 * tap)
    pose.turn("head", x=6 * down - 6 * tap, z=snaps(t, [(0.02, 0), (0.1, 20), (0.2, 0), (0.6, 12), (0.66, 0), (0.9, -26)]))
    pose.turn("jaw", x=-12 * tap)
    pose.turn("tail", x=8 * down)
    # Two rakes of a foot before it looks for what turned up.
    rake = pulse(t, 0.03, 0.1) + pulse(t, 0.11, 0.18)
    standing(pose, {"R": (0.07 * rake - 0.06 * (pulse(t, 0.07, 0.13) + pulse(t, 0.15, 0.2)), 0.07 * rake)})


def walking(pose, t):
    """One stride of each foot; the head stays put in the air, then darts forward to catch up."""
    lifts = {}
    for end, off in (("L", 0.0), ("R", 0.5)):
        s = (t + off) % 1
        ahead = 0.1 - 0.4 * s if s < 0.5 else -0.1 + 0.2 * smooth(0.5, 1.0, s)
        lifts[end] = (ahead, 0.1 * math.sin(math.pi * (s - 0.5) * 2) if s > 0.5 else 0.0)
    half = (t * 2) % 1
    thrust = 1 - smooth(0.0, 0.3, half) if half < 0.3 else (half - 0.3) / 0.7
    pose.move("body", z=0.012 * math.cos(math.tau * t * 2))
    pose.turn("body", y=3 * math.sin(math.tau * t))
    pose.turn("neck", x=9 * thrust - 12)
    pose.turn("head", x=-9 * thrust + 10)
    pose.turn("tail", x=3 * math.sin(math.tau * t * 2))
    standing(pose, lifts)


def beating(pose, amount, beats, t):
    for end, side in SIDES:
        stroke = math.sin(math.tau * beats * t)
        pose.turn(f"wing{end}", x=20 * amount, z=-side * 78 * amount)
        pose.turn(f"wing{end}", y=-side * (24 + 44 * stroke) * amount)


def fluttering(pose, t):
    """Startled: a squawking hop with the wings going, then shakes itself down."""
    air = pulse(t, 0.05, 0.5)
    open_ = smooth(0.0, 0.08, t) * (1 - smooth(0.5, 0.66, t))
    shake = pulse(t, 0.66, 0.95)
    pose.move("body", z=0.34 * air - 0.06 * pulse(t, 0.44, 0.62))
    pose.turn("body", x=14 * air, y=7 * shake * math.sin(t * 90))
    pose.turn("neck", x=14 * open_, z=10 * shake * math.sin(t * 80))
    pose.turn("jaw", x=-24 * open_)
    pose.turn("tail", x=16 * open_, z=14 * shake * math.sin(t * 95))
    beating(pose, open_, 9, t)
    standing(pose, {end: (0.03, 0.3 * air) for end, _ in SIDES})


def crowing(pose, t):
    """Beats his wings, stretches up on his toes with the neck out, and crows; then settles, very pleased."""
    proud = smooth(0.0, 0.12, t) * (1 - smooth(0.26, 0.34, t))
    call = smooth(0.32, 0.42, t) * (1 - smooth(0.76, 0.86, t))
    quaver = math.sin(t * 120) * call
    pose.move("body", z=0.045 * proud + 0.03 * call)
    pose.turn("body", x=16 * proud + 24 * call)
    pose.turn("neck", x=6 * proud + 16 * call + 1.2 * quaver)
    pose.turn("head", x=-6 * proud + 12 * call)
    pose.turn("jaw", x=-34 * smooth(0.38, 0.44, t) * (1 - smooth(0.74, 0.8, t)) - 2 * quaver)
    pose.turn("tail", x=-12 * call)
    beating(pose, proud, 5, t)
    standing(pose)


record(rig, "idle", 6.0, looking)
record(rig, "peck", 4.2, pecking)
record(rig, "walk", 0.62, walking)
record(rig, "flutter", 1.5, fluttering, loop=False)
record(rig, "crow", 3.2, crowing, loop=False)
export(beast, rig, out)
