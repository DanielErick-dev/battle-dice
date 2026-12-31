# The Elven Archer's stag, sculpted and rigged from code: a pale stag of the old wood whose antlers are living branches,
# grown with leaves and with buds that the game lights.   blender -b --factory-startup --python stag.py -- <out.glb>
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import Body, armature, export, fractal, gauss, material, pulse, record, rgb, smooth
from sculpt import carve, ellipsoid, limb, melt, slope, surface

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(11)

HIDE, EYES, BUDS = 0, 1, 2
SIDES = (("L", 1), ("R", -1))
# Joints of the legs on its left side, hip to hoof.
FORE = [Vector(p) for p in ((0.15, -0.42, 1.06), (0.15, -0.32, 0.8), (0.125, -0.4, 0.44), (0.12, -0.37, 0.12), (0.12, -0.43, 0.02))]
HIND = [Vector(p) for p in ((0.14, 0.46, 1.1), (0.17, 0.3, 0.8), (0.135, 0.6, 0.52), (0.13, 0.53, 0.12), (0.13, 0.47, 0.02))]
NECK = [Vector(p) for p in ((0, -0.52, 1.2), (0, -0.74, 1.46), (0, -0.86, 1.75))]
MUZZLE = Vector((0, -1.225, 1.585))
EYE = Vector((0.08, -0.975, 1.775))
EAR = (Vector((0.075, -0.83, 1.84)), Vector((0.27, -0.78, 1.93)))


def flat(p, centre, radii, tilt):
    """An ellipsoid nodded by `tilt` degrees round x."""
    turn = math.radians(tilt)
    q = p - np.array(centre)
    y, z = q[..., 1] * math.cos(turn) + q[..., 2] * math.sin(turn), q[..., 2] * math.cos(turn) - q[..., 1] * math.sin(turn)
    return ellipsoid(np.stack([q[..., 0], y, z], axis=-1), (0, 0, 0), radii)


def stag(p):
    q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], axis=-1)
    # A deep chest, a drawn-up belly, round haunches.
    body = ellipsoid(p, (0, -0.33, 1.07), (0.205, 0.36, 0.29))
    body = melt(body, ellipsoid(p, (0, 0.1, 1.11), (0.195, 0.42, 0.215)), 0.12)
    body = melt(body, ellipsoid(p, (0, 0.45, 1.13), (0.195, 0.27, 0.235)), 0.1)
    body = melt(body, ellipsoid(p, (0, -0.42, 1.28), (0.09, 0.22, 0.12)), 0.1)
    # The neck, thick at the root, its ruff hanging under it.
    body = melt(body, limb(p, NECK[0] + Vector((0, 0.05, -0.03)), NECK[1], 0.175, 0.115), 0.12)
    body = melt(body, limb(p, NECK[1], NECK[2], 0.115, 0.078), 0.06)
    body = melt(body, limb(p, (0, -0.7, 1.08), (0, -0.83, 1.5), 0.1, 0.07), 0.1)
    # The head: a broad brow running down into a fine muzzle.
    body = melt(body, flat(p, (0, -0.93, 1.76), (0.088, 0.13, 0.092), 14), 0.05)
    body = melt(body, limb(p, (0, -0.98, 1.735), MUZZLE + Vector((0, 0.05, 0.012)), 0.068, 0.047), 0.05)
    body = melt(body, ellipsoid(p, tuple(MUZZLE + Vector((0, 0.02, 0.0))), (0.052, 0.054, 0.046)), 0.025)
    # The bridge of its nose, its cheeks, and a lower jaw set back from the nose.
    body = melt(body, limb(p, (0, -0.98, 1.815), (0, -1.17, 1.645), 0.03, 0.026), 0.03)
    body = melt(body, flat(q, (0.042, -0.94, 1.7), (0.036, 0.085, 0.06), 25), 0.03)
    body = melt(body, limb(p, (0, -0.95, 1.68), (0, -1.185, 1.55), 0.048, 0.03), 0.018)
    body = melt(body, ellipsoid(q, tuple(EYE + Vector((-0.022, 0.012, 0.012))), (0.034, 0.05, 0.034)), 0.018)
    for hollow, size in ((EYE + Vector((0.012, -0.012, -0.006)), 0.021), (Vector((0.034, -1.262, 1.598)), 0.012)):
        body = carve(body, np.linalg.norm(q - np.array(hollow), axis=-1) - size, 0.012)
    # Shoulders and thighs laid over the body, then the thin legs.
    body = melt(body, limb(q, FORE[0] + Vector((-0.02, 0.02, 0.06)), FORE[1], 0.125, 0.075), 0.07)
    body = melt(body, limb(q, FORE[1], FORE[2], 0.068, 0.04), 0.04)
    body = melt(body, ellipsoid(q, tuple(FORE[2]), (0.042, 0.046, 0.055)), 0.03)
    body = melt(body, limb(q, FORE[2], FORE[3], 0.033, 0.027), 0.025)
    body = melt(body, limb(q, HIND[0] + Vector((-0.01, 0.0, 0.02)), HIND[1], 0.165, 0.105), 0.07)
    body = melt(body, limb(q, HIND[1], HIND[2], 0.092, 0.04), 0.05)
    body = melt(body, ellipsoid(q, tuple(HIND[2] + Vector((0, 0.012, 0.01))), (0.036, 0.05, 0.055)), 0.03)
    body = melt(body, limb(q, HIND[2], HIND[3], 0.036, 0.028), 0.025)
    for leg in (FORE, HIND):
        body = melt(body, limb(q, leg[3], leg[4] + Vector((0, 0, 0.03)), 0.031, 0.034), 0.02)
        body = melt(body, limb(q, leg[4] + Vector((0, 0.02, 0.03)), leg[4] + Vector((0, -0.035, 0.0)), 0.032, 0.028), 0.015)
        cleft = np.maximum(np.abs(q[..., 0] - leg[4].x) - 0.005, np.maximum(q[..., 1] - leg[4].y, q[..., 2] - 0.05))
        body = carve(body, cleft, 0.006)
    # A short tail.
    return melt(body, limb(p, (0, 0.66, 1.2), (0, 0.78, 1.04), 0.05, 0.03), 0.05)


points, quads = surface(stag, (-0.42, -1.4, -0.03), (0.42, 0.9, 2.0), 0.0205)
normals = slope(stag, points, 0.006)

bones = {
    "hip": (None, Vector((0, 0.55, 1.12)), Vector((0, 0.12, 1.14))),
    "chest": ("hip", Vector((0, 0.12, 1.14)), NECK[0]),
    "neck0": ("chest", NECK[0], NECK[1]),
    "neck1": ("neck0", NECK[1], NECK[2]),
    "head": ("neck1", NECK[2], MUZZLE),
    "tail": ("hip", Vector((0, 0.66, 1.2)), Vector((0, 0.8, 1.02))),
}
for end, side in SIDES:
    at = lambda point: Vector((point.x * side, point.y, point.z))
    bones[f"ear{end}"] = ("head", at(EAR[0]), at(EAR[1]))
    for leg, root, names in ((FORE, "chest", ("shoulder", "forearm", "cannon", "hoof")), (HIND, "hip", ("thigh", "shin", "shank", "toe"))):
        parent = root
        for index, name in enumerate(names):
            bones[name + end] = (parent, at(leg[index]), at(leg[index + 1]))
            parent = name + end

# How thick the flesh is round each bone: what's nearest, measured from its skin, moves it.
FLESH = {"hip": 0.2, "chest": 0.24, "neck0": 0.14, "neck1": 0.09, "head": 0.06, "tail": 0.04, "shoulder": 0.09, "thigh": 0.12, "shin": 0.06}


def held_by(p):
    pulls = {}
    for name, (_, head, tail) in bones.items():
        if name[:3] == "ear" or (name[-1] in "LR" and p.x * (1 if name[-1] == "L" else -1) < -0.01):
            continue
        along = tail - head
        t = max(0.0, min(1.0, (p - head).dot(along) / along.length_squared))
        away = max(0.0, (p - head - along * t).length - FLESH.get(name.rstrip("LR"), 0.03))
        pulls[name] = 1 / (away + 0.022) ** 3
    best = sorted(pulls, key=pulls.get, reverse=True)[:3]
    total = sum(pulls[name] for name in best)
    return {name: pulls[name] / total for name in best}


CREAM, PEARL, ASH, UMBER = rgb("d9cbb0"), rgb("f3ecdc"), rgb("84735d"), rgb("4a3a2c")
NOSE, HOOF, INNER = rgb("1b1614"), rgb("2a211b"), rgb("c79f8b")
BARK, BARK_DARK, MOSS, LEAF, LEAF_PALE = rgb("6a543c"), rgb("2f241a"), rgb("5e7a2c"), rgb("4f8a24"), rgb("a9cf52")
WHITE = Vector((1, 1, 1))

body = Body()
weights = []
for point, way in zip(points, normals):
    p, n = Vector(point), Vector(way)
    held = held_by(p)
    weights.append(held)
    grain = fractal(p, 9)
    coat = CREAM.lerp(PEARL, smooth(0.1, -0.6, n.z) * 0.8)
    # Ash down its back and along its brow, umber on the ruff and the lower legs.
    coat = coat.lerp(ASH, 0.85 * smooth(0.05, 0.9, n.z + grain * 0.5) * smooth(0.9, 1.1, p.z))
    coat = coat.lerp(UMBER, 0.6 * smooth(0.05, 0.015, abs(p.x)) * smooth(0.6, 0.95, n.z) * smooth(1.1, 1.2, p.z))
    ruff = gauss(p.y, -0.8, 0.16) * smooth(1.0, 1.15, p.z) * smooth(1.6, 1.4, p.z) * smooth(0.2, -0.6, n.y)
    coat = coat.lerp(ASH, 0.7 * ruff)
    coat = coat.lerp(UMBER, 0.75 * smooth(0.55, 0.12, p.z + grain * 0.12))
    # Fawn dapples on its flanks.
    dapple = smooth(0.24, 0.4, fractal(p + Vector((4, 1, 0)), 7, 2)) * smooth(0.95, 1.1, p.z) * smooth(-0.45, -0.2, p.y)
    coat = coat.lerp(PEARL * 1.05, 0.7 * dapple)
    coat = coat * (0.86 + 0.3 * smooth(-0.5, 0.5, fractal(p, 26, 3)))
    if p.z < 0.055:
        coat = HOOF
    if p.y < -1.228 + 0.02 * grain and p.z > 1.568:
        coat = NOSE
    # Dark round the eye, so it's seen.
    side = Vector((abs(p.x), p.y, p.z))
    coat = coat.lerp(NOSE, 0.85 * smooth(0.045, 0.026, (side - EYE).length))
    ribs = smooth(-0.3, -0.15, p.y) * smooth(0.32, 0.2, p.y) * smooth(0.4, 0.8, abs(n.x)) * smooth(0.9, 1.0, p.z) * smooth(1.28, 1.16, p.z)
    furrow = ribs * (0.5 + 0.5 * math.cos((p.y + (p.z - 1.0) * 0.3) * math.tau / 0.085))
    coat = coat * (1 - 0.16 * ribs * (1 - furrow))
    body.vertex(p + n * (grain * 0.003 + 0.004 * furrow), coat, held)
for quad in quads:
    body.face(tuple(int(index) for index in quad), HIDE)


def coat_tuft(p, n, held, length, radius, colours, flow, lift):
    flow = (flow - n * flow.dot(n)).normalized()
    way = (flow + n * lift + Vector([random.uniform(-0.18, 0.18) for _ in range(3)])).normalized()
    foot = p - n * 0.006
    body.spike(foot, foot + way * length - n * length * 0.12, radius, colours, held, HIDE, bend=foot + way * length * 0.55)


# Its fur: a deep ruff round the neck and chest, a short nap on the rest, a flag of a tail.
order = list(range(len(points)))
random.shuffle(order)
tufts = 0
for index in order:
    p, n = Vector(points[index]), Vector(normals[index])
    ruff = smooth(-0.42, -0.62, p.y) * smooth(0.92, 1.05, p.z) * smooth(1.72, 1.55, p.z) * smooth(-0.98, -0.9, p.y)
    crest = smooth(0.7, 0.95, n.z) * smooth(0.07, 0.02, abs(p.x)) * smooth(1.15, 1.3, p.z) * smooth(-0.9, -0.8, p.y)
    rump = smooth(0.62, 0.7, p.y) * smooth(0.95, 1.05, p.z)
    if random.random() > 0.03 + 0.8 * max(ruff, crest, rump) or p.z < 0.85 or p.y < -0.98:
        continue
    long = 0.045 + 0.1 * ruff + 0.05 * crest + 0.075 * rump
    under = Vector(body.colours[index])
    pale = under.lerp(ASH, random.random() * 0.8 * max(ruff * smooth(0.4, -0.5, n.y), crest))
    coat_tuft(p, n, weights[index], long * random.uniform(0.7, 1.3), 0.008 + 0.006 * random.random(), (pale * (0.95 - 0.3 * max(ruff, rump)), pale.lerp(PEARL, 0.25 + 0.3 * ruff)), Vector((0, 0.55, -1.0)), 0.3)
    tufts += 1
    if tufts > 1500:
        break


def tube(line, radii, colour_at, held, material_index=HIDE, sides=7):
    """A branch swept along `line`, pointed at its end."""
    rings, across = [], None
    for index, (centre, radius) in enumerate(zip(line, radii)):
        along = (line[min(index + 1, len(line) - 1)] - line[max(index - 1, 0)]).normalized()
        across = along.orthogonal() if across is None else across - along * across.dot(along)
        across.normalize()
        other = along.cross(across)
        ring = []
        for side in range(sides):
            angle = math.tau * side / sides
            way = across * math.cos(angle) + other * math.sin(angle)
            knots = 1 + 0.28 * fractal(centre * 1.0 + way * 0.05, 22, 2)
            ring.append(body.vertex(centre + way * radius * knots, colour_at(centre, way), held))
        rings.append(ring)
    for low, high in zip(rings, rings[1:]):
        for side in range(sides):
            after = (side + 1) % sides
            body.face((low[side], low[after], high[after], high[side]), material_index)


def curve(points_, steps):
    """A smooth line through the points."""
    line = []
    for index in range(len(points_) - 1):
        a, b = points_[max(index - 1, 0)], points_[index]
        c, d = points_[index + 1], points_[min(index + 2, len(points_) - 1)]
        for step in range(steps):
            t = step / steps
            line.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [*line, points_[-1].copy()]


def bark(centre, way):
    colour = BARK_DARK.lerp(BARK, smooth(-0.35, 0.35, fractal(centre + way * 0.02, 30, 3)))
    return colour.lerp(MOSS, 0.85 * smooth(0.2, 0.7, way.z + 0.9 * fractal(centre, 9, 2)))


def leaf(root, way, size, held, pale):
    way = way.normalized()
    across = way.cross(Vector((random.uniform(-1, 1), random.uniform(-1, 1), 0.4))).normalized() * size * 0.3
    droop = Vector((0, 0, -size * 0.25))
    colour = LEAF.lerp(LEAF_PALE, pale)
    # Both faces, each its own, so it shows from either side without a two-sided material.
    for back in (False, True):
        foot = body.vertex(root, colour * 0.6, held)
        left = body.vertex(root + way * size * 0.45 + across, colour, held)
        right = body.vertex(root + way * size * 0.45 - across, colour, held)
        rib = body.vertex(root + way * size * 0.5 + Vector((0, 0, -size * 0.08)), colour * 0.75, held)
        tip = body.vertex(root + way * size + droop, colour * 1.15, held)
        for corners in ((foot, left, rib), (rib, left, tip), (foot, rib, right), (rib, tip, right)):
            body.face(corners[::-1] if back else corners, HIDE)


BEAM = [Vector(p) for p in ((0.05, -0.86, 1.83), (0.13, -0.8, 1.95), (0.29, -0.68, 2.1), (0.43, -0.64, 2.3), (0.47, -0.74, 2.53), (0.4, -0.86, 2.72))]
# Each tine: how far along the beam it leaves, and where it goes from there.
TINES = [
    (0.1, (0.05, -0.17, 0.03), (0.09, -0.27, 0.16)),
    (0.27, (0.06, -0.14, 0.04), (0.08, -0.22, 0.17)),
    (0.5, (0.1, 0.02, 0.1), (0.13, -0.02, 0.27)),
    (0.68, (0.1, 0.05, 0.08), (0.17, 0.05, 0.22)),
    (0.82, (0.07, -0.02, 0.12), (0.08, -0.08, 0.25)),
]
for end, side in SIDES:
    at = lambda point: Vector((point.x * side, point.y, point.z))
    held = {"head": 1.0}
    # Not quite alike, as nothing grown is.
    beam = curve([at(point) + (Vector([random.uniform(-0.018, 0.018) for _ in range(3)]) if index else Vector()) for index, point in enumerate(BEAM)], 6)
    reach = len(beam) - 1
    tube(beam, [0.041 * (1 - 0.8 * (index / reach) ** 1.2) for index in range(reach + 1)], bark, held)
    tips = [(beam[-1], beam[-1] - beam[-2])]
    for along, bend, tip in TINES:
        start = round(along * reach)
        root = beam[start]
        line = curve([root, root + at(Vector(bend)) * 0.9, root + at(Vector(tip)) * random.uniform(0.9, 1.12)], 5)
        thick = 0.031 * (1 - 0.6 * along)
        tube(line, [thick * (1 - 0.8 * (index / (len(line) - 1))) for index in range(len(line))], bark, held, sides=6)
        tips.append((line[-1], line[-1] - line[-2]))
        for spot in line[3::3]:
            leaf(spot, Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.2, 0.8))), random.uniform(0.045, 0.075), held, random.random())
    for spot in beam[5::2]:
        for _ in range(2):
            leaf(spot, Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.6, 0.6))), random.uniform(0.05, 0.085), held, random.random())
    for tip, way in tips:
        body.ball(tip, 0.017, WHITE, held, BUDS, 7, 5, (1, 1, 1.25))
        for _ in range(4):
            leaf(tip - way.normalized() * 0.02, way.normalized() + Vector([random.uniform(-0.9, 0.9) for _ in range(3)]), random.uniform(0.05, 0.08), held, random.random())
    # Strands of moss hanging off the beam.
    for spot in random.sample(beam[8:-4], 5):
        long = random.uniform(0.07, 0.16)
        body.spike(spot, spot + Vector((random.uniform(-0.015, 0.015), 0.01, -long)), 0.009, (MOSS * 0.7, LEAF_PALE), held, HIDE, 4, spot + Vector((0.008, 0, -long * 0.5)))
    # The ears: cupped leaves, pink within.
    root, tip = (at(point) for point in EAR)
    along = (tip - root).normalized()
    wide = along.cross(Vector((0, -1, 0.25))).normalized()
    behind = along.cross(wide).normalized()
    behind = behind if behind.y > 0 else -behind
    rows = []
    for row in range(8):
        t = row / 7
        width = 0.052 * math.sin(math.pi * min(1, 0.14 + 0.86 * t) ** 0.8) + 0.004
        rows.append([(root.lerp(tip, t) + wide * width * s - behind * 0.55 * width * (s * s - 0.6), s) for s in (-1, -0.5, 0, 0.5, 1)])
    for back in (False, True):
        lines = [
            [body.vertex(p + (behind * 0.006 if back else Vector()), (CREAM.lerp(ASH, 0.5) if back else INNER.lerp(PEARL, abs(s))), {f"ear{end}": 1.0}) for p, s in row]
            for row in rows
        ]
        for low, high in zip(lines, lines[1:]):
            for s in range(4):
                corners = (low[s], low[s + 1], high[s + 1], high[s])
                a, b, c = (body.points[corner] for corner in corners[:3])
                outward = (b - a).cross(c - a).dot(behind) > 0
                body.face(corners if outward == back else corners[::-1], HIDE)
    body.ball(at(EYE), 0.024, WHITE, held, EYES, 10, 7, (0.7, 1, 0.9))

beast = body.build("stag", [material("hide", 0.85), material("eyes", 0.25, 1.0), material("buds", 0.4, 1.0)])
rig = armature(bones)

LEGS = {f"F{end}": (f"shoulder{end}", f"forearm{end}", f"cannon{end}", f"hoof{end}") for end in "LR"}
LEGS |= {f"B{end}": (f"thigh{end}", f"shin{end}", f"shank{end}", f"toe{end}") for end in "LR"}


def plant(pose, leg, dy=0.0, dz=0.0, fold=0.0):
    """Keeps a hoof where it stands, or `dy`, `dz` off it with the leg below the knee folded back `fold` degrees."""
    upper, lower, shank, hoof = LEGS[leg]
    knee, foot, toe = bones[shank][1], bones[hoof][1], bones[hoof][2]
    way = foot - knee
    angle = math.radians(fold)
    turned = Vector((way.x, way.y * math.cos(angle) - way.z * math.sin(angle), way.z * math.cos(angle) + way.y * math.sin(angle)))
    pose.reach(upper, lower, foot + Vector((0, dy, dz)) - turned, (0, 1, 0) if leg[0] == "F" else (0, -1, 0))
    pose.aim(shank, turned)
    pose.aim(hoof, (toe - foot) + Vector((0, 0.05, -0.02)) * smooth(0, 60, fold))


def ears(pose, turn, flick):
    """Never still: each swivels in its own time, and `flick` twitches one."""
    pose.turn("earL", z=9 * math.sin(turn * 2) + 26 * flick, y=8 * math.sin(turn * 3 + 1))
    pose.turn("earR", z=-9 * math.sin(turn * 2 + 1.4) - 10 * math.sin(turn * 5), y=-8 * math.sin(turn * 3))


def standing(pose, breath, lean=0.0):
    pose.move("hip", z=0.004 * breath)
    pose.turn("chest", x=-lean + 0.5 * breath)
    for leg in LEGS:
        plant(pose, leg)


def grazing(pose, t):
    """Its head down in the ferns, cropping, working its way from side to side."""
    turn = math.tau * t
    standing(pose, math.sin(turn * 2), 7)
    crop = math.sin(turn * 7) * (0.35 + 0.65 * pulse(t, 0.05, 0.55))
    pose.turn("neck0", x=-62 + 2 * math.sin(turn), z=7 * math.sin(turn))
    pose.turn("neck1", x=-26 + 1.5 * crop, z=6 * math.sin(turn + 0.4))
    pose.turn("head", x=24 + 4 * crop, z=6 * math.sin(turn + 0.8))
    ears(pose, turn, pulse(t, 0.62, 0.68) + pulse(t, 0.7, 0.76))
    pose.turn("tail", z=16 * math.sin(turn * 9) * pulse(t, 0.3, 0.6))


def watching(pose, t):
    """Head high, looking slowly about it; now and then it stamps."""
    turn = math.tau * t
    standing(pose, math.sin(turn * 2))
    pose.turn("neck0", x=5 + math.sin(turn * 2), z=5 * math.sin(turn))
    pose.turn("neck1", x=3, z=7 * math.sin(turn - 0.3))
    pose.turn("head", x=-3 + 2 * math.sin(turn * 2 + 1), z=10 * math.sin(turn - 0.6), y=3 * math.sin(turn))
    ears(pose, turn, pulse(t, 0.4, 0.45))
    stamp = pulse(t, 0.62, 0.74)
    plant(pose, "FL", dz=0.1 * stamp, dy=-0.03 * stamp, fold=38 * stamp)
    pose.turn("tail", x=8, z=14 * math.sin(turn * 6) * pulse(t, 0.1, 0.4))


def bowing(pose, t):
    """One foreleg out, the other folded, its antlers lowered to her; then up again."""
    down = smooth(0.02, 0.36, t) * (1 - smooth(0.66, 0.98, t))
    pose.move("hip", y=0.1 * down, z=-0.045 * down)
    pose.turn("hip", x=-9 * down)
    pose.turn("chest", x=-9 * down)
    pose.turn("neck0", x=5 - 38 * down)
    pose.turn("neck1", x=3 - 24 * down)
    pose.turn("head", x=-3 - 12 * down)
    for leg in ("BL", "BR"):
        plant(pose, leg)
    plant(pose, "FR", dy=-0.24 * down, dz=0.03 * pulse(t, 0.02, 0.3) + 0.03 * pulse(t, 0.7, 0.98))
    plant(pose, "FL", dy=0.12 * down, dz=0.2 * down, fold=72 * down)
    ears(pose, 0, 0)
    pose.turn("earL", x=-16 * down)
    pose.turn("earR", x=-16 * down)


record(rig, "graze", 6.0, grazing)
record(rig, "watch", 6.0, watching)
record(rig, "bow", 3.4, bowing, loop=False)
export(beast, rig, out)
