# Morwen's spider, sculpted and rigged from code: a skull-marked abdomen, eight bristling legs of three bones each, fangs
# and a cluster of burning eyes.   blender -b --factory-startup --python spider.py -- <out.glb>
import math
import os
import random
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import Body, armature, export, fractal, gauss, material, pulse, record, rgb, smooth

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(11)

SHELL, SHEEN, JOINT, BLOOD = rgb("0b090d"), rgb("2c2833"), rgb("6e1016"), rgb("a3141c")
HAIR, HAIR_TIP, FANG = rgb("121015"), rgb("4b4550"), rgb("241317")
HIDE, WET, EYES = 0, 1, 2
THORAX, ABDOMEN = Vector((0, -0.35, 1.0)), Vector((0, 0.72, 1.32))

bones = {
    "body": (None, Vector((0, 0.1, 1.0)), Vector((0, -0.6, 1.0))),
    "abdomen": ("body", Vector((0, 0.08, 1.06)), Vector((0, 1.3, 1.5))),
    "head": ("body", Vector((0, -0.62, 0.98)), Vector((0, -1.05, 0.92))),
}
LEGS = {}
for end, side in (("L", 1), ("R", -1)):
    for index, angle in enumerate((-58, -20, 20, 56)):
        way = Vector((side * math.cos(math.radians(angle)), math.sin(math.radians(angle)), 0))
        name, reach = f"{index}{end}", (1.75, 1.5, 1.45, 1.8)[index]
        root = THORAX + Vector((way.x * 0.3, way.y * 0.36, 0.02))
        knee = root + way * reach * 0.42 + Vector((0, 0, 0.72))
        ankle = root + way * reach * 0.86 + Vector((0, 0, -0.52))
        foot = Vector((root.x + way.x * reach, root.y + way.y * reach, 0.0))
        LEGS[name] = (root, knee, ankle, foot, way)
        bones[f"femur{name}"] = ("body", root, knee)
        bones[f"tibia{name}"] = (f"femur{name}", knee, ankle)
        bones[f"tarsus{name}"] = (f"tibia{name}", ankle, foot)
    bones[f"fang{end}"] = ("head", Vector((side * 0.13, -0.9, 0.86)), Vector((side * 0.1, -1.0, 0.42)))
    bones[f"feeler{end}"] = ("head", Vector((side * 0.24, -0.82, 0.88)), Vector((side * 0.34, -1.4, 0.72)))

body = Body()


def tube(points, radii, colours, bone, segments=8, material_index=HIDE, next_bone=None):
    """A limb through `points`; its last stretch leans on `next_bone` so the joint bends softly."""
    loops = []
    for index, (point, radius, colour) in enumerate(zip(points, radii, colours)):
        along = (points[min(index + 1, len(points) - 1)] - points[max(index - 1, 0)]).normalized()
        across = along.cross(Vector((0.13, 0.21, 1)) if abs(along.z) < 0.95 else Vector((1, 0, 0))).normalized()
        over = along.cross(across)
        weights = {bone: 1.0}
        if next_bone and index == len(points) - 1:
            weights = {bone: 0.5, next_bone: 0.5}
        loops.append(
            [
                body.vertex(
                    point + (across * math.cos(math.tau * s / segments) + over * math.sin(math.tau * s / segments)) * radius,
                    colour, weights,
                )
                for s in range(segments)
            ]
        )
    for low, high in zip(loops, loops[1:]):
        for s in range(segments):
            after = (s + 1) % segments
            body.face((low[s], low[after], high[after], high[s]), material_index)
    for loop in (loops[0][::-1], loops[-1]):
        body.face(tuple(loop), material_index)


def lump(centre, stretch, paint, weights, segments, rings, folds=0.0):
    """An egg of a body part, its paint and its wrinkles worked out point by point. Its poles lie along y."""
    loops = []
    for ring in range(rings + 1):
        phi = math.pi * ring / rings
        loop = []
        for s in range(segments):
            theta = math.tau * s / segments
            way = Vector((math.sin(phi) * math.cos(theta), -math.cos(phi), math.sin(phi) * math.sin(theta)))
            point = centre + Vector([w * r for w, r in zip(way, stretch)])
            loop.append(body.vertex(point + way * folds * fractal(point, 4), paint(way, point), weights))
        loops.append(loop)
    for low, high in zip(loops, loops[1:]):
        for s in range(segments):
            after = (s + 1) % segments
            body.face((low[s], low[after], high[after], high[s]), HIDE)


def skull(way):
    """The mark on its back: a skull, eyes towards the head."""
    if way.z < 0.15:
        return 0.0
    u, v = way.x / 0.42, (way.y + 0.02) / 0.5
    dome = smooth(1.05, 0.9, math.hypot(u, (v + 0.12) * 1.15))
    jaw = smooth(0.62, 0.52, abs(u)) * smooth(0.98, 0.9, v) * smooth(0.3, 0.45, v)
    holes = smooth(0.34, 0.26, math.hypot(abs(u) - 0.42, v + 0.12)) + smooth(0.16, 0.1, math.hypot(u * 1.5, v - 0.28))
    gaps = jaw * smooth(0.55, 0.62, v) * smooth(0.35, 0.2, abs(((u * 3.2) % 1) - 0.5) * 2 - 0.55 + 0.5)
    return max(0.0, max(dome, jaw) - holes - 0.8 * gaps)


def abdomen_paint(way, point):
    shade = SHELL.lerp(SHEEN, smooth(-0.1, 0.5, fractal(point, 3)))
    veins = smooth(0.06, 0.0, abs(fractal(point + Vector((4, 0, 0)), 2.2, 3))) * smooth(0.4, -0.5, way.z) * 0.6
    return shade.lerp(BLOOD, max(skull(way), veins))


def thorax_paint(way, point):
    return SHELL.lerp(SHEEN, smooth(0.0, 0.5, fractal(point, 5))).lerp(JOINT, 0.5 * gauss(way.x, 0, 0.08) * smooth(0.2, 0.8, way.z))


lump(ABDOMEN, (0.66, 0.86, 0.66), abdomen_paint, {"abdomen": 1}, 56, 40, 0.035)
lump(THORAX, (0.38, 0.52, 0.27), thorax_paint, {"body": 1}, 18, 12, 0.02)
lump(Vector((0, -0.84, 0.98)), (0.26, 0.26, 0.22), thorax_paint, {"head": 1}, 16, 10, 0.012)
tube([Vector((0, 0.0, 1.02)), Vector((0, 0.16, 1.1))], (0.13, 0.13), (JOINT, JOINT), "body", next_bone="abdomen")
for side in (-1, 0, 1):
    foot = Vector((side * 0.09, 1.52, 1.18 - abs(side) * 0.03))
    body.spike(foot, foot + Vector((side * 0.04, 0.2, -0.06)), 0.06, (SHELL, JOINT), {"abdomen": 1}, sides=5)

for x, y, z, r in ((0.075, -1.085, 1.05, 0.068), (0.175, -1.02, 1.06, 0.05), (0.06, -1.03, 1.155, 0.036), (0.15, -0.96, 1.15, 0.034)):
    for side in (-1, 1):
        body.ball(Vector((side * x, y, z)), r, Vector((1, 1, 1)), {"head": 1}, EYES, 8, 6)

for name, (root, knee, ankle, foot, way) in LEGS.items():
    femur, tibia, tarsus = f"femur{name}", f"tibia{name}", f"tarsus{name}"
    middle = root.lerp(knee, 0.45) + Vector((0, 0, 0.05))
    tube([root, middle, knee], (0.085, 0.11, 0.07), (JOINT, SHELL, SHELL), femur, next_bone=tibia)
    body.ball(knee, 0.09, JOINT, {femur: 0.5, tibia: 0.5}, HIDE, 8, 6)
    tube([knee, knee.lerp(ankle, 0.4) + way * 0.05, ankle], (0.066, 0.08, 0.045), (SHELL, SHEEN, SHELL), tibia, next_bone=tarsus)
    body.ball(ankle, 0.058, JOINT, {tibia: 0.5, tarsus: 0.5}, HIDE, 7, 5)
    tube([ankle, ankle.lerp(foot, 0.75), foot], (0.042, 0.03, 0.012), (SHELL, SHELL, JOINT), tarsus, 6)
    for a, z, bone, count, thick in ((root, knee, femur, 14, 0.09), (knee, ankle, tibia, 24, 0.06), (ankle, foot, tarsus, 9, 0.03)):
        along = (z - a).normalized()
        for _ in range(count):
            t = random.uniform(0.08, 0.95)
            out_way = along.orthogonal()
            out_way.rotate(Quaternion(along, random.uniform(0, math.tau)))
            at = a.lerp(z, t) + out_way * thick * 0.7
            tip = at + (out_way + along * 0.75).normalized() * random.uniform(0.07, 0.16)
            body.spike(at, tip, 0.009, (HAIR, HAIR_TIP), {bone: 1})

for end, side in (("L", 1), ("R", -1)):
    root, tip = bones[f"fang{end}"][1:]
    bend = root.lerp(tip, 0.5) + Vector((side * 0.05, -0.09, 0))
    tube([root + Vector((0, 0.08, 0.06)), root + Vector((0, -0.04, -0.02)), bend], (0.09, 0.095, 0.055), (SHELL, SHELL, JOINT), f"fang{end}", 8)
    body.spike(bend, tip, 0.05, (FANG, rgb("7a5b4a")), {f"fang{end}": 1}, WET, 7, bend.lerp(tip, 0.55) + Vector((side * 0.015, -0.02, 0)))
    root, tip = bones[f"feeler{end}"][1:]
    elbow = root.lerp(tip, 0.5) + Vector((side * 0.06, 0, 0.16))
    tube([root, elbow, tip], (0.045, 0.04, 0.025), (SHELL, JOINT, SHELL), f"feeler{end}", 6)

# Bristles all over the abdomen, none across the skull; a few on the thorax.
for centre, stretch, bone, count, size in ((ABDOMEN, (0.66, 0.86, 0.66), "abdomen", 420, 0.15), (THORAX, (0.38, 0.52, 0.27), "body", 90, 0.09)):
    for _ in range(count):
        way = Vector([random.gauss(0, 1) for _ in range(3)]).normalized()
        if bone == "abdomen" and (skull(way) > 0.05 or (way.z > 0.4 and abs(way.x) < 0.42 and abs(way.y) < 0.5)):
            continue
        at = centre + Vector([w * r * 0.98 for w, r in zip(way, stretch)])
        tip = at + (way + Vector((0, 0.9, -0.1))).normalized() * size * random.uniform(0.6, 1.4)
        body.spike(at, tip, 0.012, (HAIR, HAIR_TIP.lerp(BLOOD, 0.35 * random.random())), {bone: 1})

beast = body.build("spider", [material("hide", 0.5), material("wet", 0.25), material("eyes", 0.4, 1.0)])
rig = armature(bones)


def step(pose, name, out_by=0.0, dy=0.0, dz=0.0):
    """Sets a leg's foot down away from where it rests."""
    root, knee, ankle, foot, way = LEGS[name]
    shift = way * out_by + Vector((0, dy, dz))
    pose.reach(f"femur{name}", f"tibia{name}", ankle + shift, Vector((way.x * 0.35, way.y * 0.35, 1)))
    pose.aim(f"tarsus{name}", foot - ankle)


def weaving(pose, t):
    """Its two front legs work a thread while the rest hold it, breathing."""
    turn = math.tau * t
    pose.move("body", z=-0.05 + 0.035 * math.sin(turn * 2), y=0.05)
    pose.turn("body", x=6 + 2 * math.sin(turn * 2), z=3 * math.sin(turn))
    pose.turn("abdomen", x=-5 * math.sin(turn * 2 + 0.8), z=5 * math.sin(turn))
    pose.turn("head", z=8 * math.sin(turn + 1))
    for end, phase in (("L", 0.0), ("R", 0.5)):
        for index in (1, 2, 3):
            step(pose, f"{index}{end}", dz=0.12 * pulse((t + index * 0.31 + phase) % 1, 0.0, 0.12))
        reach = math.tau * (t * 4 + phase)
        side = 1 if end == "L" else -1
        root = LEGS[f"0{end}"][0]
        target = Vector((side * (0.3 + 0.12 * math.cos(reach)), -1.55 + 0.12 * math.sin(reach), 0.95 + 0.26 * math.sin(reach)))
        pose.reach(f"femur0{end}", f"tibia0{end}", target, Vector((side * 0.7, 0.1, 1)))
        pose.aim(f"tarsus0{end}", Vector((-side * 0.5, -0.5, -0.5 + 0.4 * math.cos(reach))))
        pose.turn(f"feeler{end}", x=14 * math.sin(reach))
        pose.turn(f"fang{end}", x=7 * math.sin(turn * 4))


def walking(pose, t):
    turn = math.tau * t
    pose.move("body", z=0.03 * math.sin(turn * 2))
    pose.turn("body", z=2.5 * math.sin(turn))
    pose.turn("abdomen", z=-5 * math.sin(turn), x=3 * math.sin(turn * 2))
    for index in range(4):
        for end in "LR":
            # Two sets of four, alternating: neighbours never lift together.
            stride = math.tau * (t + (0.5 if (index + (end == "R")) % 2 else 0) + index * 0.04)
            step(pose, f"{index}{end}", dy=0.34 * math.cos(stride), dz=0.3 * max(0.0, math.sin(stride)))


def hauling(pose, t):
    """Rears, sinks its front legs into the thread and hauls it back hard, twice."""
    rear = smooth(0, 0.22, t) * (1 - smooth(0.82, 1, t))
    tug = (pulse(t, 0.3, 0.55) + pulse(t, 0.55, 0.85)) * rear
    pose.move("body", y=0.42 * tug, z=0.2 * rear - 0.12 * tug)
    pose.turn("body", x=26 * rear - 8 * tug)
    pose.turn("abdomen", x=-22 * rear)
    pose.turn("head", x=-8 * rear)
    for end, side in (("L", 1), ("R", -1)):
        pose.turn(f"fang{end}", x=32 * rear)
        for index in (1, 2, 3):
            step(pose, f"{index}{end}", out_by=0.12 * rear)
        root, knee, ankle, foot, way = LEGS[f"0{end}"]
        held = Vector((side * 0.34, -1.95 + 1.0 * tug, 1.55 - 0.3 * tug))
        pose.reach(f"femur0{end}", f"tibia0{end}", ankle.lerp(held, rear), Vector((side * 0.6, 0.1, 1)))
        pose.aim(f"tarsus0{end}", (foot - ankle).normalized().lerp(Vector((-side * 0.2, -0.9, -0.2)), rear))


def hanging(pose, t):
    """Let down on its thread: legs drawn in, twitching, turning a little."""
    turn = math.tau * t
    pose.turn("body", x=-62, z=9 * math.sin(turn))
    pose.turn("abdomen", x=-14)
    for index in range(4):
        for end, side in (("L", 1), ("R", -1)):
            name, twitch = f"{index}{end}", 0.05 * math.sin(turn * 3 + index * 1.9 + side)
            spread = (0.75, 0.62, 0.62, 0.7)[index]
            y = (-0.15, -0.05, 0.12, 0.3)[index]
            target = Vector((side * (spread + twitch), y, (0.05, 0.5, 1.0, 1.45)[index] + twitch))
            pose.reach(f"femur{name}", f"tibia{name}", target, Vector((side, 0, 0.8)))
            pose.aim(f"tarsus{name}", Vector((-side * 0.8, -0.2, -0.5)))


record(rig, "idle", 4.0, weaving)
record(rig, "walk", 0.9, walking)
record(rig, "attack", 1.8, hauling, loop=False)
record(rig, "hang", 2.4, hanging)
export(beast, rig, out)
