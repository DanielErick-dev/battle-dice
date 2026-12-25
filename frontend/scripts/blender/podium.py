# Moods made on Zarek's body and shared by everyone (docs/assets.md). On the podium, in a loop: `victory`, the champion
# jumping for joy, and `defeat`, the beaten hanging their head. Emotes, once: `laugh` (pointing) and `wave`.
#   PYTHONPATH=~/.local/share/blender-py blender -b --python podium.py -- <idle.glb> <out.glb> victory|defeat|laugh|wave
import math
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

src, out, clip = sys.argv[sys.argv.index("--") + 1 :][:3]
FPS = 24

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
arm = next(o for o in scene.objects if o.type == "ARMATURE")
idle = arm.animation_data.action
bones, pose = arm.data.bones, arm.pose.bones
# Everyone faces -Y, their right is -X, up is +Z.
SIDES = {"Left": 1, "Right": -1}
FORWARD, BACK = Vector((0, -1, 0)), Vector((0, 1, 0))


def b(name):
    return "mixamorig:" + name


def head(name):
    return bones[b(name)].head_local


def frame_of(along, across):
    """The rotation whose y runs `along` and whose x is the part of `across` square to it."""
    y = along.normalized()
    x = (across - y * across.dot(y)).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


def key(keys, t):
    """The value at frame `t` of `keys` ({frame: number or tuple}), eased through each."""
    frames = sorted(keys)
    if t <= frames[0]:
        return keys[frames[0]]
    for start, end in zip(frames, frames[1:]):
        if t <= end:
            s = (t - start) / (end - start)
            s = s * s * (3 - 2 * s)
            a, z = keys[start], keys[end]
            if isinstance(a, tuple):
                return tuple(p + (q - p) * s for p, q in zip(a, z))
            return a + (z - a) * s
    return keys[frames[-1]]


def aim(name, along, hinge, folds):
    """Turns a limb's bone so it runs `along`, its joint folding about `hinge` (`folds`: which way it bends at rest)."""
    bone = bones[b(name)]
    direction = (bone.tail_local - bone.head_local).normalized()
    turn = frame_of(along, hinge) @ frame_of(direction, direction.cross(folds)).transposed()
    joint = pose[b(name)]
    joint.matrix = Matrix.LocRotScale(joint.matrix.to_translation(), turn @ bone.matrix_local.to_3x3(), None)
    bpy.context.view_layer.update()


def reach(upper, lower, end, goal, pole, folds):
    """Two-bone reach: `end` at `goal`, the elbow or knee towards `pole`. Returns the bend in degrees."""
    first, second = (head(lower) - head(upper)).length, (head(end) - head(lower)).length
    root = pose[b(upper)].head.copy()
    line = goal - root
    span = max(abs(first - second) + 0.02, min(line.length, (first + second) * 0.985))
    axis = line.normalized()
    side = (pole - axis * pole.dot(axis)).normalized()
    along = (first**2 - second**2 + span**2) / (2 * span)
    joint = root + axis * along + side * math.sqrt(max(0.0, first**2 - along**2))
    a, z = (joint - root).normalized(), (root + axis * span - joint).normalized()
    hinge = a.cross(z).normalized()
    aim(upper, a, hinge, folds)
    aim(lower, z, hinge, folds)
    return math.degrees(a.angle(z))


def turn(name, pitch=0.0, roll=0.0, yaw=0.0):
    """Turned in the world's axes over wherever its parent left it: `pitch` bows forwards, `roll` leans to their left."""
    joint = pose[b(name)]
    delta = Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(pitch, 3, "X") @ Matrix.Rotation(roll, 3, "Y")
    joint.matrix = Matrix.LocRotScale(joint.matrix.to_translation(), delta @ joint.matrix.to_3x3(), None)
    bpy.context.view_layer.update()


def curl(side, amounts):
    for finger, amount in amounts.items():
        for joint in (1, 2, 3):
            name = b(f"{side}Hand{finger}{joint}")
            if name not in bones:
                continue
            bent = bones[name].matrix_local.to_3x3()
            line = (bones[name].tail_local - bones[name].head_local).normalized()
            hand = (bones[b(f"{side}Hand")].tail_local - head(f"{side}Hand")).normalized()
            axis = bent.inverted() @ line.cross(-hand.cross(FORWARD))
            pose[name].rotation_quaternion = Quaternion(axis, amount)


FOOT = {side: head(f"{side}Foot").copy() for side in SIDES}


# Where the elbow of an arm hanging down points: behind, a little out.
HANGING = Vector((0.45, 1, 0))
STANDING = {
    "feet": {s: (0.0, 0.0, 0.0) for s in SIDES},
    "toes": 0.0,
    "shoulder": 0.0,
}
HUNG = (0.16, 0.08, -0.46)


def victory(f):
    """Crouch, a jump with both fists thrown up, the landing, and two pumps of the fists before the next."""
    lift = key({0: 0, 7: -0.17, 12: 0.06, 17: 0.27, 22: 0.05, 27: -0.15, 33: -0.01, 39: -0.07, 45: 0, 51: -0.07, 57: 0, 62: 0}, f)
    # Off the floor from frame 11 to 23: the feet follow the hips up and tuck in behind.
    air = key({10: 0, 17: 1, 24: 0}, f)
    bow = key({0: 0.02, 7: 0.42, 14: -0.14, 19: -0.12, 27: 0.3, 34: -0.06, 39: 0.05, 45: -0.08, 51: 0.05, 57: -0.04, 62: 0.02}, f)
    sway = key({30: 0, 39: 0.06, 51: -0.06, 60: 0}, f)
    # Wrists from the shoulder: out to the side, forwards, up.
    down, back, high, pumped = (0.2, 0.1, -0.44), (0.2, -0.3, -0.38), (0.2, 0.06, 0.52), (0.26, 0.16, 0.24)
    wrist = key({0: down, 7: back, 11: (0.36, 0.3, 0.12), 15: high, 23: high, 30: high, 39: pumped, 45: high, 51: pumped, 55: high, 59: (0.4, 0.22, -0.05), 62: down}, f)
    raised = key({7: 0, 15: 1, 56: 1, 62: 0}, f)
    fist = key({0: 0.5, 7: 0.9, 13: 1.35, 57: 1.35, 62: 0.5}, f)
    return {
        "lift": lift,
        "hips": (0.35 * bow, 0, 0),
        "spine": (0.65 * bow, sway, 0),
        "head": (-0.55 * bow - 0.16 * raised, 0.6 * sway, 0),
        "feet": {s: (0.03, -0.16 * air if s == "Left" else -0.26 * air, max(0.0, lift) * 0.95 + 0.1 * air) for s in SIDES},
        "toes": 0.75 * air,
        "wrist": {s: wrist for s in SIDES},
        "elbow": {s: HANGING.lerp(Vector((1, 0.25, -0.65)), raised) for s in SIDES},
        "shoulder": 0.32 * raised,
        "fist": fist,
    }


def defeat(f):
    """Head and shoulders fallen; a deep sigh, then a slow shake of the head."""
    sigh = key({0: 0, 22: 1, 52: -0.35, 80: 0, 120: 0}, f)
    shake = key({52: 0, 64: 1, 80: -1, 94: 0.7, 108: 0}, f)
    weight = math.sin(2 * math.pi * f / LAST)
    return {
        "lift": -0.03 + 0.006 * sigh,
        "hips": (0.03, 0.02 * weight, 0),
        "spine": (0.36 - 0.18 * sigh, 0.025 * weight, 0),
        "head": (0.56 - 0.14 * sigh, 0.03 * weight, 0.24 * shake),
        **STANDING,
        "wrist": {s: (0.1, 0.12, -0.5) for s in SIDES},
        "elbow": {s: HANGING for s in SIDES},
        "shoulder": -0.12 + 0.16 * sigh,
        "fist": 0.45,
    }


def laugh(f):
    """Points at a rival and laughs, thrown back, the whole trunk shaking; the other hand holds the belly."""
    held = key({0: 0, 14: 1, 66: 1, 82: 0}, f)
    shaking = key({12: 0, 18: 1, 58: 1, 68: 0}, f) * math.sin(f * 2 * math.pi / 6)
    doubled = key({24: 0, 34: 1, 42: 0.75, 52: 0}, f)
    fist = 0.4 + 0.9 * held
    return {
        **STANDING,
        "lift": -0.02 * held - 0.05 * doubled + 0.015 * shaking,
        "hips": (-0.04 * held + 0.18 * doubled, 0, 0),
        "spine": (-0.22 * held + 0.75 * doubled + 0.09 * shaking, 0, 0.12 * held),
        "head": (-0.34 * held + 0.45 * doubled + 0.1 * shaking, 0.05 * held, -0.12 * held),
        "wrist": {
            "Right": key({0: HUNG, 9: (0.22, 0.34, -0.2), 16: (0.06, 0.52, 0.06), 66: (0.06, 0.52, 0.06), 82: HUNG}, f),
            "Left": key({0: HUNG, 14: (-0.02, 0.34, -0.3), 66: (-0.02, 0.34, -0.3), 82: HUNG}, f),
        },
        "elbow": {
            "Right": HANGING.lerp(Vector((0.7, 0.2, -1)), held),
            "Left": HANGING.lerp(Vector((1, 0.35, -0.2)), held),
        },
        "fist": 0.4,
        "fingers": {"Right": {"Index": 0.4 - 0.36 * held, "Middle": fist, "Ring": fist, "Pinky": fist}},
    }


def wave(f):
    """The right hand up beside the head, swung side to side, the head tilted towards it."""
    held = key({0: 0, 14: 1, 54: 1, 70: 0}, f)
    swing = key({10: 0, 18: 1, 50: 1, 58: 0}, f) * math.sin((f - 12) * 2 * math.pi / 13)
    up, out_to = (0.25, 0.17, 0.17), (0.36, 0.26, -0.18)
    side = key({0: HUNG, 7: out_to, 14: up, 54: up, 62: out_to, 70: HUNG}, f)
    return {
        **STANDING,
        "lift": 0.0,
        "hips": (0, -0.02 * held, 0),
        "spine": (0, 0.06 * held + 0.02 * swing, 0),
        "head": (-0.05 * held, -0.12 * held, 0),
        "wrist": {"Right": (side[0] + 0.12 * swing * held, side[1], side[2]), "Left": HUNG},
        "elbow": {"Right": HANGING.lerp(Vector((0.7, 0.1, -1)), held), "Left": HANGING},
        "fist": 0.35,
        "fingers": {"Right": dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), 0.35 - 0.3 * held)},
    }


CLIPS = {"victory": (victory, 62), "defeat": (defeat, 120), "laugh": (laugh, 82), "wave": (wave, 70)}
shape, LAST = CLIPS[clip]

tracks, report = {}, []
hips_rest = bones[b("Hips")].matrix_local
for frame in range(LAST + 1):
    now = shape(frame)
    for joint in pose:
        joint.rotation_mode = "QUATERNION"
        joint.matrix_basis.identity()
    bpy.context.view_layer.update()
    pose[b("Hips")].matrix = Matrix.Translation(hips_rest.translation + Vector((0, 0, now["lift"]))) @ hips_rest.to_3x3().to_4x4()
    bpy.context.view_layer.update()
    turn("Hips", *now["hips"])
    pitch, roll, yaw = now["spine"]
    for name in ("Spine", "Spine1", "Spine2"):
        turn(name, pitch / 3, roll / 3, yaw / 3)
    pitch, roll, yaw = now["head"]
    turn("Neck", pitch * 0.4, roll * 0.4, yaw * 0.4)
    turn("Head", pitch * 0.6, roll * 0.6, yaw * 0.6)
    bends = []
    for side, x in SIDES.items():
        out_, behind, up = now["feet"][side]
        goal = FOOT[side] + Vector((out_ * x, -behind, up))
        bends.append(reach(f"{side}UpLeg", f"{side}Leg", f"{side}Foot", goal, Vector((0.25 * x, -1, 0)), BACK))
        # The foot stays flat on the floor, or points down in the air, whatever the shin does.
        foot, rest = pose[b(f"{side}Foot")], bones[b(f"{side}Foot")].matrix_local
        foot.matrix = Matrix.LocRotScale(foot.matrix.to_translation(), Matrix.Rotation(now["toes"], 3, "X") @ rest.to_3x3(), None)
        bpy.context.view_layer.update()
        turn(f"{side}Shoulder", roll=-now["shoulder"] * x)
        out_, ahead, up = now["wrist"][side]
        goal = pose[b(f"{side}Arm")].head + Vector((out_ * x, -ahead, up))
        pole = now["elbow"][side]
        bends.append(reach(f"{side}Arm", f"{side}ForeArm", f"{side}Hand", goal, Vector((pole.x * x, pole.y, pole.z)), FORWARD))
        fingers = dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), now["fist"])
        curl(side, now.get("fingers", {}).get(side, fingers))
    bpy.context.view_layer.update()
    report.append((frame, bends))
    for joint in pose:
        if joint.name.startswith("mixamorig"):
            tracks.setdefault(joint.name, []).append((joint.rotation_quaternion.copy(), joint.location.copy(), joint.scale.copy()))

action = bpy.data.actions.new(clip)
arm.animation_data.action = action
for name, keys in tracks.items():
    for path, size, pick in (("rotation_quaternion", 4, 0), ("location", 3, 1), ("scale", 3, 2)):
        curves = [action.fcurves.new(f'pose.bones["{name}"].{path}', index=axis) for axis in range(size)]
        previous = None
        for frame, sample in enumerate(keys):
            value = sample[pick]
            if pick == 0 and previous is not None and previous.dot(value) < 0:
                value = -value
            previous = value
            for axis, curve in enumerate(curves):
                curve.keyframe_points.insert(frame, value[axis]).interpolation = "LINEAR"
bpy.data.actions.remove(idle)
scene.frame_start, scene.frame_end = 0, LAST
for frame, bends in report[::6]:
    print(f"{clip} f{frame} knee/elbow L {bends[0]:.0f}/{bends[1]:.0f} R {bends[2]:.0f}/{bends[3]:.0f}")
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    export_animations=True,
    export_force_sampling=False,
    export_optimize_animation_size=False,
)
