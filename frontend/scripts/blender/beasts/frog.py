# Morwen's frog, sculpted and rigged from code: a warty toad with milky eyes and a mouth a person fits in, sitting with it
# open.   blender -b --factory-startup --python frog.py -- <out.glb>
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import Body, armature, export, fractal, material, pulse, record, rgb, smooth
from sculpt import carve, ellipsoid, limb, melt, slope, surface

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(5)

HIDE, WET, EYES = 0, 1, 2
LIP, HINGE = 1.36, 0.34
SIDES = (("L", 1), ("R", -1))
ARM = [Vector(p) for p in ((0.78, -0.12, 0.95), (1.12, -0.3, 0.52), (0.86, -0.78, 0.12))]
LEG = [Vector(p) for p in ((0.62, 0.72, 0.62), (1.24, -0.02, 0.7), (1.06, 0.8, 0.17), (1.42, 0.02, 0.07))]
EYE = Vector((0.52, -0.42, 1.98))


def mirrored(point, side):
    return Vector((point.x * side, point.y, point.z))


warts = []


def mouth(p):
    hollow = ellipsoid(p, (0, -0.32, LIP - 0.03), (0.8, 0.78, 0.33))
    slot = np.maximum(np.abs(p[..., 2] - LIP - 0.05 * p[..., 0] ** 2) - 0.036, p[..., 1] - HINGE + 0.12)
    return np.minimum(hollow, slot)


def toad(p):
    body = ellipsoid(p, (0, 0.3, 0.82), (0.98, 1.0, 0.8))
    body = melt(body, ellipsoid(p, (0, -0.25, 0.72), (0.86, 0.72, 0.62)), 0.25)
    body = melt(body, ellipsoid(p, (0, -0.3, 1.42), (0.98, 0.92, 0.58)), 0.22)
    x = np.abs(p[..., 0])
    q = np.stack([x, p[..., 1], p[..., 2]], axis=-1)
    body = melt(body, ellipsoid(q, tuple(EYE + Vector((0, 0.06, 0.0))), (0.27, 0.27, 0.25)), 0.12)
    # The swollen glands behind its eyes.
    body = melt(body, ellipsoid(q, (0.72, 0.3, 1.62), (0.2, 0.42, 0.2)), 0.12)
    body = melt(body, limb(q, ARM[0], ARM[1], 0.27, 0.19), 0.12)
    body = melt(body, limb(q, ARM[1], ARM[2], 0.19, 0.13), 0.08)
    body = melt(body, limb(q, LEG[0], LEG[1], 0.44, 0.29), 0.14)
    body = melt(body, limb(q, LEG[1], LEG[2], 0.25, 0.15), 0.06)
    body = melt(body, limb(q, LEG[2], LEG[3], 0.13, 0.11), 0.06)
    for spread in (-0.55, -0.12, 0.3, 0.7):
        tip = ARM[2] + Vector((math.sin(spread) * 0.36, -math.cos(spread) * 0.36, -0.05))
        body = melt(body, limb(q, ARM[2] - Vector((0, 0, 0.02)), tip, 0.075, 0.045), 0.05)
        body = melt(body, ellipsoid(q, tuple(tip), (0.07, 0.07, 0.05)), 0.03)
    for spread in (-0.45, 0.0, 0.45, 0.85):
        tip = LEG[3] + Vector((math.sin(spread) * 0.5, -math.cos(spread) * 0.5, -0.02))
        body = melt(body, limb(q, LEG[3], tip, 0.08, 0.045), 0.07)
        body = melt(body, ellipsoid(q, tuple(tip), (0.075, 0.075, 0.05)), 0.03)
    for centre, radius in warts:
        body = melt(body, np.linalg.norm(p - np.array(centre), axis=-1) - radius, 0.05)
    # A sagging fold of throat under the lip.
    body = melt(body, limb(q, (0.0, -1.08, 1.12), (0.62, -0.72, 1.14), 0.1, 0.08), 0.12)
    return carve(body, mouth(p), 0.03)


STEP = 0.064
BOX = ((-2.0, -1.45, -0.06), (2.0, 1.45, 2.8))
rough, _ = surface(toad, *BOX, 0.12)
outward = slope(toad, rough)
for point, way in random.sample(list(zip(rough, outward)), len(rough)):
    # Warts on whatever faces up or back, never on the lips or the belly.
    if len(warts) < 130 and way[2] > -0.15 and mouth(point[None])[0] > 0.12 and point[2] > 0.3 and not (point[1] < -0.6 and way[2] < 0.35):
        size = random.uniform(0.035, 0.085) * (1.15 if point[1] > 0 else 0.85)
        if all(np.linalg.norm(point - centre) > size + other for centre, other in warts):
            warts.append((point - way * size * 0.25, size))
points, quads = surface(toad, *BOX, STEP)
normals = slope(toad, points)
in_mouth = mouth(points)

OLIVE, MOSS, DARK, PUS = rgb("2f3a1c"), rgb("4a5526"), rgb("12170d"), rgb("877636")
BELLY, BLOTCH = rgb("7d7450"), rgb("43381f")
FLESH, THROAT, LIPS = rgb("8c2f3a"), rgb("1a0509"), rgb("7c6a3a")

bones = {
    "body": (None, Vector((0, 0.3, 0.55)), Vector((0, 0.3, 1.2))),
    "belly": ("body", Vector((0, -0.1, 0.75)), Vector((0, -0.75, 0.75))),
    "skull": ("body", Vector((0, HINGE, LIP + 0.04)), Vector((0, -0.9, 1.6))),
    "jaw": ("body", Vector((0, HINGE, LIP - 0.06)), Vector((0, -1.0, 1.2))),
    "tongue0": ("jaw", Vector((0, 0.05, 1.12)), Vector((0, -0.5, 1.18))),
    "tongue1": ("tongue0", Vector((0, -0.5, 1.18)), Vector((0, -1.0, 1.24))),
}
for end, side in SIDES:
    arm, leg = [mirrored(p, side) for p in ARM], [mirrored(p, side) for p in LEG]
    bones |= {
        f"arm{end}": ("body", arm[0], arm[1]),
        f"forearm{end}": (f"arm{end}", arm[1], arm[2]),
        f"hand{end}": (f"forearm{end}", arm[2], arm[2] + Vector((side * 0.05, -0.36, -0.05))),
        f"thigh{end}": ("body", leg[0], leg[1]),
        f"shin{end}": (f"thigh{end}", leg[1], leg[2]),
        f"foot{end}": (f"shin{end}", leg[2], leg[3]),
        f"toes{end}": (f"foot{end}", leg[3], leg[3] + Vector((side * 0.1, -0.5, -0.02))),
    }


def near(point, bone, radius):
    _, a, z = bones[bone]
    t = max(0.0, min(1.0, (point - a).dot(z - a) / (z - a).length_squared))
    return (point - a.lerp(z, t)).length / radius


REACHES = {"arm": 0.3, "forearm": 0.24, "hand": 0.2, "thigh": 0.44, "shin": 0.29, "foot": 0.2, "toes": 0.22}


def weigh(point):
    """Limbs take what lies round their bones; the head splits at the lips; the rest is body and belly."""
    end = "L" if point.x > 0 else "R"
    held = {}
    for part, radius in REACHES.items():
        distance = near(point, f"{part}{end}", radius)
        if part == "arm" and abs(point.x) < 0.75:
            distance += 1.2 * (0.75 - abs(point.x)) / 0.3
        if distance < 1.35:
            held[f"{part}{end}"] = (1.35 - distance) ** 2 * 4
    # Toes splayed past their bone still belong to it, down by the ground.
    closest = min((f"{part}{end}" for part in REACHES), key=lambda bone: near(point, bone, 1.0))
    grounded = point.z < 0.3 and near(point, closest, 1.0) < 0.42 and closest[:-1] not in ("arm", "thigh")
    if grounded and not held:
        held[closest] = 1.0
    limbs = 1.0 if grounded else min(1.0, sum(held.values()))
    total = sum(held.values()) or 1
    weights = {bone: w / total * limbs for bone, w in held.items()}
    if point.z > 1.0 and abs(point.x) < 1.02 and point.z > LIP - 0.4:
        limbs = 0 if point.y < 0.2 else limbs * 0.5
        weights = {bone: w * (limbs / max(1e-6, sum(weights.values()))) for bone, w in weights.items()} if weights else {}
    rest = 1 - limbs
    ahead = smooth(HINGE + 0.12, HINGE - 0.4, point.y)
    above = point.z > LIP + 0.05 * point.x**2
    share = ahead * (1.0 if above else smooth(0.92, 1.2, point.z))
    weights["skull" if above else "jaw"] = rest * share
    front = smooth(0.4, -0.5, point.y) * smooth(1.25, 0.9, point.z) * smooth(0.95, 0.6, abs(point.x))
    weights["belly"] = rest * (1 - share) * front * 0.8
    weights["body"] = rest * (1 - share) * (1 - front * 0.8)
    return {bone: weight for bone, weight in weights.items() if weight > 0.01}


body = Body()
for point, normal, hollow in zip(points, normals, in_mouth):
    p, n = Vector(point), Vector(normal)
    wart = max((smooth(1.25, 0.8, (p - Vector(centre)).length / size) for centre, size in warts), default=0)
    back = OLIVE.lerp(MOSS, smooth(-0.2, 0.4, fractal(p, 2.5))).lerp(DARK, smooth(0.05, 0.35, fractal(p + Vector((7, 0, 0)), 1.7)))
    front = BELLY.lerp(BLOTCH, smooth(0.0, 0.4, fractal(p, 4)))
    pale = smooth(0.15, -0.35, n.z) * 0.6 + smooth(-0.2, -0.75, n.y) * smooth(1.35, 1.15, p.z) * 0.8
    colour = back.lerp(front, min(1.0, pale) * smooth(1.15, 0.8, abs(p.x)))
    colour = colour.lerp(PUS, 0.75 * wart)
    if hollow < 0.03:
        # Past the lips: wet flesh, darkening down the throat.
        deep = smooth(-0.75, 0.15, p.y)
        colour = FLESH.lerp(THROAT, deep)
        if hollow > -0.01 and p.y < -0.85:
            colour = LIPS.lerp(FLESH, 0.5)
    p += n * fractal(p, 7) * 0.014
    body.vertex(p, colour, weigh(p))
wet = in_mouth < 0.03
for quad in quads:
    body.face(tuple(int(i) for i in quad), WET if wet[quad].all() else HIDE)


def slab(rows, colours, weights):
    """The tongue: flat, wet and rounded."""
    loops = []
    for (centre, wide, thick), colour, held in zip(rows, colours, weights):
        loops.append(
            [
                body.vertex(centre + Vector((math.cos(math.tau * s / 10) * wide, 0, math.sin(math.tau * s / 10) * thick + 0.05 * wide * math.cos(math.tau * s / 10) ** 2)), colour, held)
                for s in range(10)
            ]
        )
    for low, high in zip(loops, loops[1:]):
        for s in range(10):
            after = (s + 1) % 10
            body.face((low[s], high[s], high[after], low[after]), WET)
    body.face(tuple(loops[-1]), WET)


ROOT, TIP = rgb("7a2230"), rgb("c05a6a")
slab(
    [(Vector((0, 0.12, 1.1)), 0.3, 0.1), (Vector((0, -0.2, 1.14)), 0.36, 0.1), (Vector((0, -0.5, 1.17)), 0.38, 0.09),
     (Vector((0, -0.78, 1.21)), 0.36, 0.075), (Vector((0, -0.95, 1.235)), 0.26, 0.055), (Vector((0, -1.02, 1.24)), 0.1, 0.025)],
    [ROOT, ROOT, ROOT.lerp(TIP, 0.4), TIP, TIP, TIP],
    [{"tongue0": 1}, {"tongue0": 1}, {"tongue0": 0.5, "tongue1": 0.5}, {"tongue1": 1}, {"tongue1": 1}, {"tongue1": 1}],
)
for end, side in SIDES:
    # Blind, milky eyes, half under their lids.
    body.ball(mirrored(EYE, side) + Vector((side * 0.06, -0.09, 0.03)), 0.215, Vector((1, 1, 1)), {"skull": 1}, EYES, 16, 12)
# Strings of slime from lip to lip hang off the upper one.
for x in (-0.62, -0.2, 0.33, 0.7):
    y = -0.3 - 0.9 * math.sqrt(max(0, 1 - (x / 0.98) ** 2)) + 0.05
    foot = Vector((x, y, LIP + 0.06))
    body.spike(foot, foot + Vector((0, 0, -random.uniform(0.16, 0.34))), 0.022, (rgb("8e9a62"), rgb("c4cc9a")), {"skull": 1}, WET, 5)

beast = body.build("frog", [material("hide", 0.42), material("wet", 0.2), material("eyes", 0.15, 0.35)])
rig = armature(bones)
ANKLES = {f"hand{end}": bones[f"hand{end}"][1] for end, _ in SIDES} | {f"foot{end}": bones[f"foot{end}"][1] for end, _ in SIDES}
OPEN = 44


def planted(pose, lift=0.0, tuck=0.0, trail=0.0):
    """Hands and feet stay down while the body moves; in the air they tuck or trail."""
    for end, side in SIDES:
        up = Vector((0, trail * 0.55, lift))
        pose.reach(f"arm{end}", f"forearm{end}", ANKLES[f"hand{end}"] + up + Vector((0, 0.25 * tuck, 0.25 * tuck)), (side * 0.9, 0.2, 0.1))
        pose.reach(f"thigh{end}", f"shin{end}", ANKLES[f"foot{end}"] + up + Vector((0, 0.9 * trail, -0.2 * trail)), (side * 0.6, -0.8, 0.5))
        for bone, droop in ((f"hand{end}", 40 * tuck), (f"foot{end}", 80 * trail), (f"toes{end}", 60 * trail)):
            _, head, tail_end = bones[bone]
            way, angle = (tail_end - head).normalized(), math.radians(droop)
            pose.aim(bone, (way.x, way.y * math.cos(angle) + 0.4 * math.sin(angle), way.z - math.sin(angle)))


def gape(pose, share):
    pose.turn("skull", x=OPEN * share)
    pose.turn("jaw", x=-13 * share)
    pose.turn("tongue1", x=-20 * share)


def waiting(pose, t):
    """Mouth wide open, breathing; its throat pulses and now and then the lids of its jaw tremble."""
    turn = math.tau * t
    breath = math.sin(turn * 2)
    pose.move("body", z=0.03 * breath)
    pose.scale("belly", 1 + 0.045 * breath + 0.03 * max(0, math.sin(turn * 9)))
    gape(pose, 1 + 0.05 * math.sin(turn * 2 + 1) + 0.03 * math.sin(turn * 11) * pulse(t, 0.5, 0.7))
    pose.turn("tongue0", x=4 * math.sin(turn))
    pose.turn("tongue1", x=9 * math.sin(turn - 0.6), z=7 * math.sin(turn))
    planted(pose)


def gulping(pose, t):
    """Lunges and snaps shut, tips its head back to swallow, a lump going down, then opens up again."""
    lunge = pulse(t, 0.0, 0.3)
    shut = smooth(0.12, 0.2, t) * (1 - smooth(0.8, 0.98, t))
    swallow = pulse(t, 0.3, 0.75)
    lump = pulse(t, 0.36, 0.7)
    pose.move("body", y=-0.24 * lunge, z=-0.1 * lunge + 0.12 * swallow)
    pose.turn("body", x=-9 * lunge + 11 * swallow)
    gape(pose, (1 + 0.3 * pulse(t, 0.0, 0.18)) * (1 - shut) + 0.02)
    pose.scale("belly", 1 + 0.42 * lump + 0.05 * math.sin(t * 40) * swallow)
    planted(pose)


def spitting(pose, t):
    """Its belly heaves, heaves again, and out they fly."""
    heave = pulse(t, 0.0, 0.2) * 0.6 + pulse(t, 0.18, 0.46)
    burst = smooth(0.44, 0.5, t) * (1 - smooth(0.62, 0.95, t))
    shut = (1 - smooth(0.43, 0.49, t)) * smooth(0.0, 0.05, t)
    pose.move("body", y=0.16 * heave - 0.3 * burst, z=-0.1 * heave + 0.08 * burst)
    pose.turn("body", x=9 * heave - 7 * burst)
    pose.scale("belly", 1 + 0.4 * heave - 0.16 * burst)
    gape(pose, 1 - 0.96 * shut + 0.35 * burst)
    pose.turn("tongue0", x=6 * burst)
    pose.turn("tongue1", x=26 * burst)
    planted(pose)


def tonguing(pose, t):
    """Holds its mouth open and leans in: the game shoots the tongue itself."""
    lean = smooth(0, 0.15, t) * (1 - smooth(0.85, 1, t))
    pose.move("body", y=-0.2 * lean)
    pose.turn("body", x=-6 * lean)
    gape(pose, 1 + 0.15 * lean)
    pose.scale("tongue1", 1 - 0.6 * lean)
    planted(pose)


def leaping(pose, t):
    """One great hop, taken off the ground by the game: a crouch, legs trailing, and a heavy landing."""
    crouch = pulse(t, 0.0, 0.26) + 0.8 * pulse(t, 0.8, 1.0)
    air = smooth(0.18, 0.32, t) * (1 - smooth(0.66, 0.84, t))
    pose.move("body", z=-0.26 * crouch + 0.35 * air)
    pose.turn("body", x=-6 * crouch + 24 * air * (1 - 1.6 * smooth(0.45, 0.75, t)))
    gape(pose, 0.04 + 0.2 * air)
    planted(pose, lift=0.3 * air, tuck=air, trail=air * (1 - smooth(0.5, 0.78, t)))


record(rig, "idle", 5.0, waiting)
record(rig, "attack", 1.6, gulping, loop=False)
record(rig, "spit", 1.7, spitting, loop=False)
record(rig, "tongue", 1.2, tonguing, loop=False)
record(rig, "leap", 1.1, leaping, loop=False)
export(beast, rig, out)
