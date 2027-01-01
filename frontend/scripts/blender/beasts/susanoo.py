# Kage's Susanoo: bones and clips for its Meshy bust (the model itself is untouched, only lighter).
#   susanoo.py -- <susanoo.glb> <out.glb>
import math
import os
import sys

import bpy
from mathutils import Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rigging import armature, export, pulse, record, smooth

VERTICES = 20_000
# Name: (parent, head, tail, thickness). It faces -y; its own right arm is on the -x side.
BONES = {
    "spine": (None, (-0.03, 0.42, -0.62), (-0.03, 0.42, -0.2), 0.34),
    "chest": ("spine", (-0.03, 0.42, -0.2), (-0.04, 0.4, 0.1), 0.34),
    "neck": ("chest", (-0.05, 0.3, 0.08), (-0.05, 0.24, 0.22), 0.09),
    "head": ("neck", (-0.05, 0.24, 0.22), (-0.05, 0.24, 0.52), 0.18),
    "jaw": ("head", (-0.05, 0.24, 0.2), (-0.05, 0.06, 0.14), 0.05),
    "upper.R": ("chest", (-0.5, 0.36, 0.02), (-0.77, -0.12, -0.24), 0.14),
    "lower.R": ("upper.R", (-0.77, -0.12, -0.24), (-0.28, -0.56, -0.28), 0.11),
    "hand.R": ("lower.R", (-0.28, -0.56, -0.28), (-0.12, -0.76, -0.34), 0.1),
    "fingers.R": ("hand.R", (-0.12, -0.76, -0.34), (0.12, -0.8, -0.42), 0.09),
    "thumb.R": ("hand.R", (-0.2, -0.58, -0.22), (0.1, -0.62, -0.18), 0.06),
    "upper.L": ("chest", (0.42, 0.38, 0.02), (0.77, 0.1, -0.2), 0.13),
    "lower.L": ("upper.L", (0.77, 0.1, -0.2), (0.53, -0.44, -0.28), 0.11),
    "hand.L": ("lower.L", (0.53, -0.44, -0.28), (0.42, -0.7, -0.34), 0.1),
    "fingers.L": ("hand.L", (0.42, -0.7, -0.34), (0.16, -0.78, -0.42), 0.09),
    "thumb.L": ("hand.L", (0.42, -0.48, -0.24), (0.14, -0.58, -0.2), 0.06),
}
# In front of this the two arms are separate pieces, however close their fingers come.
ARMS_AHEAD = -0.02


def arm_sides(mesh):
    """Which arm each vertex ahead of the body belongs to, by the piece it's joined to."""
    parent = list(range(len(mesh.vertices)))

    def find(at):
        while parent[at] != at:
            parent[at] = parent[parent[at]]
            at = parent[at]
        return at

    ahead = [v.co.y < ARMS_AHEAD for v in mesh.vertices]
    places = {}
    for v in mesh.vertices:
        parent[v.index] = places.setdefault(tuple(round(c, 5) for c in v.co), v.index)
    for edge in mesh.edges:
        a, b = edge.vertices
        if ahead[a] and ahead[b]:
            parent[find(a)] = find(b)
    pieces = {}
    for v in mesh.vertices:
        if ahead[v.index]:
            pieces.setdefault(find(v.index), []).append(v)
    # The two arms are the biggest; a claw's tip come loose goes with whichever it touches.
    arms = sorted(pieces.values(), key=len)[-2:]
    arms.sort(key=lambda piece: sum(v.co.x for v in piece) / len(piece))
    trees = []
    sides = [""] * len(parent)
    for side, piece in zip("RL", arms):
        tree = KDTree(len(piece))
        for v in piece:
            tree.insert(v.co, v.index)
            sides[v.index] = side
        tree.balance()
        trees.append(tree)
    for piece in pieces.values():
        if piece in arms:
            continue
        right, left = (min(tree.find(v.co)[2] for v in piece) for tree in trees)
        for v in piece:
            sides[v.index] = "R" if right < left else "L"
    return sides


def off(point, bone):
    """How far a point is from a bone, in the bone's own thicknesses."""
    _, head, tail, thick = BONES[bone]
    head, tail = Vector(head), Vector(tail)
    along = tail - head
    share = max(0.0, min(1.0, (point - head).dot(along) / along.length_squared))
    return (point - head - along * share).length / thick


def weigh(body):
    sides = arm_sides(body.data)
    groups = {name: body.vertex_groups.new(name=name) for name in BONES}
    for v in body.data.vertices:
        p, side = v.co, sides[v.index]
        if side:
            allowed = [name for name in BONES if name.endswith("." + side)]
        elif p.y > 0.55:
            # The cloak of flames on its back.
            allowed = ["spine", "chest"]
        elif abs(p.x + 0.05) < 0.44 and p.z > 0.3 or (abs(p.x + 0.05) < 0.17 and p.z > 0.1 and p.y < 0.4):
            allowed = ["neck", "head", "jaw"]
        else:
            allowed = ["spine", "chest", "neck", "upper.R" if p.x < 0 else "upper.L", "lower.R" if p.x < 0 else "lower.L"]
        near = sorted((off(p, name), name) for name in allowed)[:4]
        if "jaw" in allowed:
            # The lower teeth and chin only; the skull is one piece.
            chin = smooth(0.2, 0.17, p.z) * smooth(0.3, 0.2, p.y) * smooth(0.13, 0.1, p.z * -1 + 0.2)
            skull = smooth(0.12, 0.2, p.z)
            weights = {"jaw": chin, "head": (1 - chin) * skull, "neck": (1 - chin) * (1 - skull)}
        else:
            raw = [(1.0 / (d * d + 0.02) ** 2, name) for d, name in near]
            total = sum(w for w, _ in raw)
            weights = {name: w / total for w, name in raw}
        for name, weight in weights.items():
            if weight > 0.01:
                groups[name].add([v.index], weight, "REPLACE")


def wave(t, turns=1, late=0.0):
    return math.sin(math.tau * (t * turns - late))


WRISTS = {"R": Vector(BONES["hand.R"][1]), "L": Vector(BONES["hand.L"][1])}
POLES = {"R": Vector((-1, 0.2, -0.5)), "L": Vector((1, 0.2, -0.5))}


def arm(pose, side, moved, curl=0.0):
    """An arm with its wrist `moved` from where it rests, its hand closing by `curl` degrees."""
    pose.reach(f"upper.{side}", f"lower.{side}", WRISTS[side] + Vector(moved), POLES[side])
    inward = 1 if side == "R" else -1
    pose.turn(f"fingers.{side}", z=inward * curl)
    pose.turn(f"thumb.{side}", z=-inward * curl * 0.6)


def alive(pose, t, much=1.0):
    """Breathing and never quite still, under whatever else it does."""
    pose.turn("spine", x=1.5 * wave(t) * much)
    pose.turn("chest", x=2.5 * wave(t, late=0.08) * much, y=1.5 * wave(t, late=0.3) * much)
    pose.scale("chest", 1 + 0.02 * wave(t, late=0.1) * much)


def idle(pose, t):
    alive(pose, t)
    alive(pose, t * 2 % 1, 0.35)
    look = smooth(0.1, 0.24, t) - 2 * smooth(0.42, 0.58, t) + smooth(0.8, 0.94, t)
    pose.turn("neck", z=9 * look)
    pose.turn("head", z=15 * look, x=4 * wave(t, 2), y=5 * look)
    pose.turn("jaw", x=-5 - 5 * wave(t, 2, 0.2) - 16 * pulse(t, 0.42, 0.6))
    arm(pose, "R", (0.03 * wave(t), 0.05 * wave(t, late=0.2), 0.08 * wave(t, late=0.1)), 14 + 14 * wave(t, 2))
    arm(pose, "L", (-0.03 * wave(t, late=0.4), 0.05 * wave(t, late=0.6), 0.08 * wave(t, late=0.5)), 14 + 14 * wave(t, 2, 0.4))


def rise(pose, t):
    """Curled up as it comes out of the ground, it opens, roars at the sky and settles over her."""
    curled = 1 - smooth(0.12, 0.42, t)
    roar = smooth(0.34, 0.48, t) * (1 - smooth(0.72, 0.95, t))
    shake = roar * math.sin(t * 150)
    pose.turn("spine", x=-26 * curled + 9 * roar)
    pose.turn("chest", x=-24 * curled + 15 * roar)
    pose.scale("chest", 1 + 0.06 * roar)
    pose.turn("neck", x=-20 * curled + 14 * roar)
    pose.turn("head", x=-26 * curled + 24 * roar, z=1.6 * shake)
    pose.turn("jaw", x=-34 * roar - 5 * (1 - curled))
    for side, out in (("R", -1), ("L", 1)):
        open_ = Vector((0.55 * out, 0.3, 0.55)) * roar
        shut = Vector((-0.12 * out, 0.3, 0.12)) * curled
        arm(pose, side, open_ + shut + Vector((0, 0, 0.012 * shake)), 45 * curled - 26 * roar + 14 * (1 - roar) * (1 - curled))


def strike(pose, t):
    """Draws its right arm back and sweeps it across: whoever came too close is thrown back."""
    back = smooth(0.0, 0.26, t) * (1 - smooth(0.27, 0.4, t))
    through = smooth(0.27, 0.42, t) * (1 - smooth(0.62, 1.0, t))
    pose.turn("spine", z=-16 * back + 20 * through, x=-10 * through)
    pose.turn("chest", z=-20 * back + 24 * through, x=6 * back - 12 * through)
    pose.turn("head", z=22 * back - 26 * through, x=8 * back)
    pose.turn("jaw", x=-6 - 26 * smooth(0.2, 0.36, t) * (1 - smooth(0.6, 0.9, t)))
    arm(pose, "R", Vector((-0.45, 0.45, 0.62)) * back + Vector((0.4, -0.3, -0.1)) * through, 14 - 30 * back + 30 * through)
    arm(pose, "L", Vector((0.2, 0.25, 0.0)) * (back + through), 14 + 30 * back)


def punch(pose, t):
    """Its right fist drawn back by the jaw, then straight down and ahead into whatever is leaping at her."""
    back = smooth(0.0, 0.3, t) * (1 - smooth(0.32, 0.42, t))
    hit = smooth(0.32, 0.42, t) * (1 - smooth(0.58, 0.95, t))
    jolt = pulse(t, 0.42, 0.52) * math.sin(t * 190)
    pose.turn("spine", z=-24 * back + 26 * hit, x=4 * back - 7 * hit)
    pose.turn("chest", z=-26 * back + 30 * hit, x=6 * back - 9 * hit)
    pose.turn("neck", z=18 * back - 20 * hit)
    pose.turn("head", z=24 * back - 26 * hit, x=-6 * back + 6 * hit + jolt)
    pose.turn("jaw", x=-6 - 30 * smooth(0.26, 0.4, t) * (1 - smooth(0.6, 0.9, t)))
    arm(pose, "R", Vector((-0.42, 0.62, 0.5)) * back + Vector((0.3, -0.62, -0.34)) * hit, 14 + 62 * max(back, hit))
    arm(pose, "L", Vector((0.1, 0.35, 0.05)) * (back + hit), 14 + 40 * max(back, hit))


def fade(pose, t):
    """Its time is over: the head drops and the arms fall as it burns away."""
    sunk = smooth(0.0, 0.9, t)
    pose.turn("spine", x=-16 * sunk)
    pose.turn("chest", x=-14 * sunk)
    pose.turn("neck", x=-16 * sunk)
    pose.turn("head", x=-20 * sunk, y=9 * sunk)
    pose.turn("jaw", x=-5 - 14 * pulse(t, 0.0, 0.7))
    arm(pose, "R", Vector((-0.1, 0.25, -0.3)) * sunk, 14 + 20 * sunk)
    arm(pose, "L", Vector((0.1, 0.25, -0.3)) * sunk, 14 + 20 * sunk)


source, out = sys.argv[sys.argv.index("--") + 1 :][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 24
bpy.ops.import_scene.gltf(filepath=source)
body = max((o for o in bpy.context.scene.objects if o.type == "MESH"), key=lambda o: len(o.data.vertices))
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# Weighed whole: thinned out first, its seams come apart and loose claws go to the wrong hand.
weigh(body)
thinner = body.modifiers.new("thinner", "DECIMATE")
thinner.ratio = min(1.0, VERTICES / len(body.data.vertices))
bpy.ops.object.modifier_apply(modifier="thinner")
rig = armature({name: bone[:3] for name, bone in BONES.items()})
record(rig, "idle", 6.0, idle)
record(rig, "rise", 2.6, rise, loop=False)
record(rig, "strike", 1.5, strike, loop=False)
record(rig, "punch", 1.5, punch, loop=False)
record(rig, "fade", 1.0, fade, loop=False)
body.name = "Susanoo"
export(body, rig, out)
