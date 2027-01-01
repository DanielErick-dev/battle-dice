# One of the Necromancer's dead: the Meshy skeleton rigged bone by bone, so it can fall to pieces and get up again.
#   blender -b --factory-startup --python skeleton.py -- <skeleton.glb> <out.glb>
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bones import EYES, SIDES, Build, Heap, Pieces, at, mirrored, skeleton_bones
from rigging import Pose, armature, export, record, smooth

source, out = sys.argv[sys.argv.index("--") + 1 :][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)

pieces = Pieces(source, 9_000)
build = Build(pieces.image)
for bone, faces in pieces.of.items():
    build.add(faces, bone)
for eye in (EYES, mirrored(EYES)):
    build.ball(eye, 0.016, "head")
pieces.image.scale(512, 512)
rig = armature(skeleton_bones())
body = build.mesh("skeleton")

wave = lambda t, turns=1, shift=0.0: math.sin(math.tau * (turns * t + shift))
ANKLE = at(0.168, 0.08, -0.875)
KNEE_WAY = Vector((0.12, -1, 0))
TOES = (0.02, -0.19, -0.065)


def flip(p, sign):
    return Vector((p[0] * sign, p[1], p[2]))


def leg(pose, side, sign, ankle, toes=TOES):
    pose.reach(f"thigh.{side}", f"shin.{side}", flip(ankle, sign), flip(KNEE_WAY, sign))
    pose.aim(f"foot.{side}", flip(toes, sign))


def arm(pose, side, sign, wrist, elbow=(0.5, 0.8, -0.2), hand=(0.05, -0.15, -1), claw=(0, -0.5, -1)):
    pose.reach(f"arm.{side}", f"fore.{side}", flip(wrist, sign), flip(elbow, sign))
    pose.aim(f"hand.{side}", flip(hand, sign))
    pose.aim(f"claw.{side}", flip(claw, sign))


def idle(pose, t):
    """Swaying on its feet, its head too heavy for its neck, the jaw ticking."""
    sway = wave(t)
    pose.move("hips", x=0.018 * sway, z=-0.035 + 0.006 * wave(t, 2))
    pose.turn("hips", y=-2 * sway, z=3 * wave(t, 1, 0.2))
    pose.turn("spine", x=-7)
    pose.turn("chest", x=-9 + 1.5 * wave(t, 2, 0.1), y=3 * wave(t, 1, 0.1), z=4)
    pose.turn("neck", x=4, y=5 * wave(t, 1, 0.3))
    pose.turn("head", x=5 + 3 * wave(t, 2, 0.35), y=9 + 6 * wave(t, 1, 0.4), z=7 * wave(t, 1, 0.15))
    pose.turn("jaw", x=-9 - 6 * max(0.0, wave(t, 5)) * smooth(0.45, 0.6, t) * smooth(0.95, 0.8, t))
    for side, sign in SIDES:
        leg(pose, side, sign, ANKLE + Vector((0.0, -0.05 * sign, 0)))
        swing = 0.025 * wave(t, 1, 0.1 if sign > 0 else 0.35)
        arm(pose, side, sign, (0.27, -0.1 + swing, 0.985 + 0.02 * sign))


def stride(pose, t, step, lift, bounce, lean, drag=1.0):
    """Both legs of a gait, `step` ahead and behind; the right one lags and drags its toes by `drag`."""
    for side, sign in SIDES:
        phase = (t + (0 if sign > 0 else 0.5)) % 1
        held = 0.52
        if phase < held:
            y, z, toes = step * (2 * phase / held - 1), 0.0, 0.0
        else:
            swing = (phase - held) / (1 - held)
            y = step * (1 - 2 * smooth(0, 1, swing))
            z = lift * math.sin(math.pi * swing) * (drag if sign < 0 else 1)
            toes = math.sin(math.pi * min(1, swing * 1.6)) * 0.16
        leg(pose, side, sign, ANKLE + Vector((-0.04, y - 0.02, z)), (TOES[0], TOES[1], TOES[2] - toes))
    pose.move("hips", x=0.03 * wave(t), y=-lean * 0.004, z=-0.07 + bounce * abs(wave(t, 1, 0.1)))


def walk(pose, t):
    """A hurried lurch: one arm reaching for the living, the other left hanging."""
    stride(pose, t, 0.3, 0.13, 0.035, 20, drag=0.45)
    pose.turn("hips", x=-8, y=5 * wave(t, 1, 0.05), z=9 * wave(t, 1, 0.25))
    pose.turn("spine", x=-10, z=-5 * wave(t, 1, 0.25))
    pose.turn("chest", x=-12, y=-6 * wave(t, 1, 0.1), z=-8 * wave(t, 1, 0.25))
    pose.turn("neck", x=12)
    pose.turn("head", x=15, y=12 * wave(t, 1, 0.2), z=5 * wave(t))
    pose.turn("jaw", x=-16 - 7 * wave(t, 2))
    arm(pose, "L", 1, (0.17, -0.56, 1.36 + 0.03 * wave(t, 2)), (0.7, 0.3, -0.6), (0, -1, 0.05), (0, -0.7, -0.75))
    arm(pose, "R", -1, (0.3, -0.2 + 0.14 * wave(t, 1, 0.5), 0.9), hand=(0.05, 0.1, -1), claw=(0, -0.2, -1))


def run(pose, t):
    """The Night of the Dead: bent double, both arms out for whoever is ahead."""
    stride(pose, t, 0.44, 0.24, 0.08, 40)
    pose.turn("hips", x=-20, y=6 * wave(t, 1, 0.05), z=12 * wave(t, 1, 0.25))
    pose.turn("spine", x=-14, z=-8 * wave(t, 1, 0.25))
    pose.turn("chest", x=-16, z=-10 * wave(t, 1, 0.25))
    pose.turn("neck", x=22)
    pose.turn("head", x=28, y=6 * wave(t, 1, 0.2))
    pose.turn("jaw", x=-26 - 8 * wave(t, 2))
    for side, sign in SIDES:
        reach = 0.16 * wave(t, 1, 0 if sign > 0 else 0.5)
        arm(pose, side, sign, (0.2, -0.66 + reach, 1.16 - reach * 0.6), (0.8, 0.3, -0.5), (0, -1, 0.1), (0, -0.7, -0.7))


STAND = lambda pose: idle(pose, 0.0)


def mix(pose, t, start, end, fields):
    """`fields`: bone → (from, to) degrees round x, y, z."""
    near = smooth(start, end, t)
    for bone, (a, b) in fields.items():
        pose.turn(bone, *[p + (q - p) * near for p, q in zip(a, b)])


def attack(pose, t):
    """Winds up over its shoulder and rakes down across whoever stands before it. Lands at 0.45."""
    back, hit, rest = smooth(0.02, 0.3, t), smooth(0.34, 0.46, t), smooth(0.7, 1.0, t)
    lunge = back * 0.05 - hit * 0.3 + rest * 0.25
    pose.move("hips", y=lunge, z=-0.035 - 0.09 * hit * (1 - rest))
    twist = (-26 * back + 58 * hit) * (1 - rest)
    pose.turn("hips", x=-12 * hit * (1 - rest), z=twist * 0.3)
    pose.turn("spine", x=-7 + (10 * back - 22 * hit) * (1 - rest), z=twist * 0.3)
    pose.turn("chest", x=-9 + (10 * back - 20 * hit) * (1 - rest), z=4 + twist * 0.5)
    pose.turn("neck", x=4 + 10 * hit * (1 - rest), z=-twist * 0.3)
    pose.turn("head", x=5 + 14 * hit * (1 - rest), y=9, z=-twist * 0.4)
    pose.turn("jaw", x=-9 - 26 * (back - rest))
    leg(pose, "L", 1, ANKLE + Vector((0, -0.05 + lunge * 0.2, 0)))
    step = smooth(0.28, 0.42, t) - smooth(0.75, 0.95, t)
    leg(pose, "R", -1, ANKLE + Vector((0, 0.05 - 0.34 * step, 0.08 * math.sin(math.pi * step))))
    hang, high, low = Vector((0.27, -0.1, 0.965)), Vector((0.36, 0.16, 1.86)), Vector((-0.12, -0.72, 0.98))
    wrist = hang.lerp(high, back).lerp(low, hit).lerp(hang, rest)
    palm = Vector((0.05, -0.15, -1)).lerp(Vector((0, 0.2, 1)), back).lerp(Vector((-0.5, -0.8, -0.6)), hit).lerp(Vector((0.05, -0.15, -1)), rest)
    arm(pose, "R", -1, wrist, (0.8, 0.5, 0.1), palm, palm + Vector((0, -0.4, 0)))
    arm(pose, "L", 1, hang + Vector((0.05, 0.2 * hit * (1 - rest), 0.1 * back * (1 - rest))))


heap = None


def rise(pose, t):
    """Scattered bones work loose of the soil and click together; it shakes the earth off and opens its jaw."""
    if t < 0.97:
        heap.gather(min(1.0, t / 0.82))
    else:
        idle(pose, 0.0)


def crumble(pose, t):
    heap.fall(t, CRUMBLE)


CRUMBLE = 1.3
record(rig, "idle", 3.4, idle)
record(rig, "walk", 1.0, walk)
record(rig, "run", 0.7, run)
record(rig, "attack", 1.2, attack, loop=False)


def with_heap(seconds, clip):
    """The pieces are pinned on whichever Pose the recorder is filling."""

    def pose_at(pose, t):
        global heap
        if heap is None or heap.pose is not pose:
            heap = Heap(pose, STAND, 0.34)
        clip(pose, t)

    return seconds, pose_at


record(rig, "rise", *with_heap(2.0, rise), loop=False)
record(rig, "crumble", *with_heap(CRUMBLE, crumble), loop=False)
export(body, rig, out)
