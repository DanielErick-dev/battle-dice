# What the clips made in Blender share (podium.py, signature.py, casts.py…): reaching with the limbs, turning the trunk,
# curling the fingers, and baking a clip from a function that says how the body stands at each frame.
# Every script runs as:  PYTHONPATH=~/.local/share/blender-py blender -b --python <script>.py -- <idle.glb> <out.glb> <clip>
import math
import sys

import bpy
import numpy as np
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


def flowing(keys, t):
    """Like `key`, but moving on through each key instead of stopping at it: only a turning point or a hold is still."""
    frames = sorted(keys)
    if t <= frames[0]:
        return keys[frames[0]]
    if t >= frames[-1]:
        return keys[frames[-1]]
    if isinstance(keys[frames[0]], tuple):
        return tuple(flowing({f: keys[f][axis] for f in frames}, t) for axis in range(len(keys[frames[0]])))
    slopes = [(keys[z] - keys[a]) / (z - a) for a, z in zip(frames, frames[1:])]
    at = next(i for i, end in enumerate(frames[1:]) if t <= end)

    def tangent(i):
        # Fritsch and Carlson's: never past either key, so a hold holds and nothing overshoots into the body.
        if i in (0, len(frames) - 1) or slopes[i - 1] * slopes[i] <= 0:
            return 0.0
        return 2 * slopes[i - 1] * slopes[i] / (slopes[i - 1] + slopes[i])

    start, end = frames[at], frames[at + 1]
    span, s = end - start, (t - start) / (end - start)
    return (
        keys[start] * (2 * s**3 - 3 * s**2 + 1)
        + keys[end] * (3 * s**2 - 2 * s**3)
        + tangent(at) * span * (s**3 - 2 * s**2 + s)
        + tangent(at + 1) * span * (s**3 - s**2)
    )


# In a living gesture the hips start it and the rest follows, frames ahead of (or behind) the wrists.
LEADS = {"hips": 2.5, "lift": 2, "spine": 1.5, "shoulder": 1, "RE": 1, "LE": 1, "head": -1, "RH": -1.5, "LH": -1.5, "RF": -2.5, "LF": -2.5}


def breathe(f, last, now):
    """Nobody holds a pose dead still: a slow breath in the trunk and a drift in the wrists, none at either end."""
    edge = min(1.0, f / 10, (last - f) / 10)
    t = f / FPS
    pitch, roll, yaw = now["spine"]
    now["spine"] = (pitch - 0.014 * edge * math.sin(t * 2.6), roll + 0.008 * edge * math.sin(t * 1.7), yaw)
    now["shoulder"] += 0.014 * edge * math.sin(t * 2.6 + 0.3)
    for side, phase in (("R", 0.0), ("L", 1.4)):
        out_, ahead, up = now[side]
        now[side] = (out_, ahead + 0.006 * edge * math.sin(t * 2.1 + phase), up + 0.009 * edge * math.sin(t * 2.6 + phase))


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


def modelled_palm(side):
    """The palm of a hand without finger bones, off its own shape: the way it is thinnest, on the side a palm can face."""
    bone, wrist = bones[b(f"{side}Hand")], head(f"{side}Hand")
    line = bone.tail_local - wrist
    spots = []
    for body in (o for o in scene.objects if o.type == "MESH" and bone.name in o.vertex_groups):
        group, place = body.vertex_groups[bone.name].index, arm.matrix_world.inverted() @ body.matrix_world
        for vertex in body.data.vertices:
            if any(held.group == group and held.weight > 0.5 for held in vertex.groups):
                spot = place @ vertex.co - wrist
                # From the knuckles on: the thumb and the cuff stick out.
                if spot.dot(line) > 0.55 * line.length_squared:
                    spots.append(spot[:])
    if len(spots) < 40:
        return None
    spots = np.array(spots)
    thinnest = Vector(np.linalg.svd(spots - spots.mean(axis=0), full_matrices=False)[2][2])
    return thinnest * (1 if thinnest.dot(Vector((-SIDES[side], 0, 0)) + FORWARD * 0.9) > 0 else -1)


def resting_palm(side):
    """Where the palm looks at rest: read off the knuckles (a rig's arms may hang any way round), or off the hand's shape."""
    x, wrist = SIDES[side], head(f"{side}Hand")
    index, pinky = (b(f"{side}Hand{finger}1") for finger in ("Index", "Pinky"))
    if index not in bones or pinky not in bones:
        return modelled_palm(side) or (bones[b(f"{side}Hand")].tail_local - wrist).cross(FORWARD) * x
    index, pinky = bones[index].head_local, bones[pinky].head_local
    return (index - pinky).cross(index + pinky - wrist * 2) * -x


PALM = {side: resting_palm(side) for side in SIDES}


def point(side, fingers, palm):
    """Turns a hand so its fingers run along `fingers` with the palm facing `palm` (out to its side, ahead, up); a
    shorter `fingers` only goes part of the way, and none leaves the hand on the forearm's line."""
    weight = min(1.0, Vector(fingers).length)
    if weight < 0.01:
        return
    x, bone = SIDES[side], bones[b(f"{side}Hand")]
    along, faces = (Vector((v[0] * x, -v[1], v[2])) for v in (fingers, palm))
    line = (bone.tail_local - bone.head_local).normalized()
    aimed = (frame_of(along, faces) @ frame_of(line, PALM[side]).transposed() @ bone.matrix_local.to_3x3()).to_quaternion()
    joint = pose[b(f"{side}Hand")]
    joint.matrix = Matrix.LocRotScale(joint.matrix.to_translation(), joint.matrix.to_quaternion().slerp(aimed, weight), None)
    bpy.context.view_layer.update()


def curl(side, amounts):
    for finger, amount in amounts.items():
        for joint in (1, 2, 3):
            name = b(f"{side}Hand{finger}{joint}")
            if name not in bones:
                continue
            bent = bones[name].matrix_local.to_3x3()
            line = (bones[name].tail_local - bones[name].head_local).normalized()
            axis = bent.inverted() @ line.cross(PALM[side]).normalized()
            pose[name].rotation_quaternion = Quaternion(axis, amount)


FOOT = {side: head(f"{side}Foot").copy() for side in SIDES}
# Set as wide as they stand at rest, not as modelled: a gesture starts and ends without the feet sliding.
scene.frame_set(int(idle.frame_range[0]))
for side in SIDES:
    FOOT[side].x = pose[b(f"{side}Foot")].head.x


# Where the elbow of an arm hanging down points: behind, a little out.
HANGING = Vector((0.45, 1, 0))
STANDING = {
    "feet": {s: (0.0, 0.0, 0.0) for s in SIDES},
    "toes": 0.0,
    "shoulder": 0.0,
}
HUNG = (0.16, 0.08, -0.46)


ZAREK_ARM = 0.42706
# How far these arms reach next to Zarek's, on which every distance in the clips was measured.
ARM = ((head("RightForeArm") - head("RightArm")).length + (head("RightHand") - head("RightForeArm")).length) / ZAREK_ARM


def act(last, extra=None, loop=False, living=False, **tracks):
    """A gesture out of standing at rest and back to it (a `loop` just runs from its first key to its last). Each track is {frame: value}, `None` for the resting one:
    R/L wrists, RE/LE elbows, RH/LH hands (see `point`), RF/LF fists, RI/LI index fingers apart, RM/LM middle ones, fR/fL feet, and the trunk's. A `living` one flows through its keys, led by the hips, and breathes."""
    arms = {"R": HUNG, "L": HUNG, "RE": tuple(HANGING), "LE": tuple(HANGING)}
    rest = {
        **arms, "RH": (0,) * 6, "LH": (0,) * 6, "RF": 0.4, "LF": 0.4, "fR": (0, 0, 0), "fL": (0, 0, 0),
        "hips": (0, 0, 0), "spine": (0, 0, 0), "head": (0, 0, 0), "lift": 0.0, "shoulder": 0.0, "toes": 0.0, "seat": 0.0,
    }
    apart = {(side, finger): tracks.pop(side[0] + finger[0], None) for side in SIDES for finger in ("Index", "Middle")}
    keyed = {
        name: {
            **({} if loop and name in tracks else {0: still, last: still}),
            **{f: still if v is None else v for f, v in tracks.get(name, {}).items()},
        }
        for name, still in rest.items()
    }

    def shape(f):
        if living:
            now = {name: flowing(track, min(last, max(0, f + LEADS.get(name, 0)))) for name, track in keyed.items()}
            breathe(f, last, now)
        else:
            now = {name: key(track, f) for name, track in keyed.items()}
        if extra:
            extra(f, now)
        fingers = {}
        for side in SIDES:
            fist = now[f"{side[0]}F"]
            fingers[side] = dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), fist)
            for finger in ("Index", "Middle"):
                if apart[side, finger]:
                    fingers[side][finger] = key({0: 0.4, last: 0.4, **apart[side, finger]}, f)
        return {
            "lift": now["lift"],
            "hips": now["hips"],
            "spine": now["spine"],
            "head": now["head"],
            "toes": now["toes"],
            "seat": now["seat"],
            "shoulder": now["shoulder"],
            "feet": {side: now[f"f{side[0]}"] for side in SIDES},
            "wrist": {side: now[side[0]] for side in SIDES},
            "elbow": {side: Vector(now[f"{side[0]}E"]) for side in SIDES},
            "hand": {side: now[f"{side[0]}H"] for side in SIDES},
            "fist": 0.4,
            "fingers": fingers,
            "held": now.get("held", {}),
        }

    return shape, last


def beat(start, end, times, **sway):
    """Shakes tracks to and fro `times` times between two frames, easing in and out."""

    def shake(f, now):
        if not start < f < end:
            return
        edge = min(1.0, (f - start) / 4, (end - f) / 4)
        swing = edge * math.sin((f - start) / (end - start) * times * 2 * math.pi)
        for name, by in sway.items():
            now[name] = now[name] + by * swing if name == "lift" else tuple(v + d * swing for v, d in zip(now[name], by))

    return shake


def sampled(path):
    """A Meshy clip made on this same skeleton: a function giving each joint's turn, and where the hips are, at a frame."""
    known = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=path)
    action = next(a for a in bpy.data.actions if a not in known[1])
    curves = {(c.data_path, c.array_index): c for c in action.fcurves}
    for extra in [o for o in bpy.data.objects if o not in known[0]]:
        bpy.data.objects.remove(extra)

    def at(name, f):
        path = f'pose.bones["{name}"].'
        found = [curves.get((path + "rotation_quaternion", axis)) for axis in range(4)]
        turned = Quaternion([c.evaluate(f) for c in found]).normalized() if all(found) else Quaternion()
        moved = [curves.get((path + "location", axis)) for axis in range(3)]
        return turned, Vector([c.evaluate(f) for c in moved]) if all(moved) else Vector()

    return at


def bake(shape, last):
    """Poses the body by `shape(frame)` for every frame up to `last`, and writes it as the clip. An `over` in the shape
    is called once the body is posed, to change it."""
    tracks, report = {}, []
    # Out of sight, or every pose set would bend the whole body too: minutes a clip on a 290k-face export.
    bodies = [o for o in scene.objects if o.type == "MESH"]
    for body in bodies:
        body.hide_viewport = True
    hips_rest = bones[b("Hips")].matrix_local
    for frame in range(last + 1):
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
            seat, knee = now.get("seat", 0.0), Vector((0.25 * x, -1, 0))
            # A dancer's feet each turn out and rise on their own (`soles`: yaw, pitch), over the toes of both.
            yaw, tip = now.get("soles", {}).get(side, (0.0, now["toes"]))
            sole = Quaternion((0, 0, 1), yaw)
            if seat > 0:
                # Cross-legged: each ankle tucked under the other knee, the knees out to the sides and down.
                front = side == "Right"
                ankle = Vector((-0.09 * x, pose[b("Hips")].head.y - (0.36 if front else 0.27), 0.07 if front else 0.05))
                goal, knee = goal.lerp(ankle, seat), knee.lerp(Vector((1.4 * x, -0.6, -0.5)), seat)
                turned = Quaternion((0, 0, 1), math.radians(-62) * x) @ Quaternion((0, 1, 0), math.radians(-58) * x)
                sole = Quaternion().slerp(turned, seat)
            bends.append(reach(f"{side}UpLeg", f"{side}Leg", f"{side}Foot", goal, knee, BACK))
            # The foot stays flat on the floor, or points down in the air, whatever the shin does.
            foot, rest = pose[b(f"{side}Foot")], bones[b(f"{side}Foot")].matrix_local
            foot.matrix = Matrix.LocRotScale(foot.matrix.to_translation(), sole.to_matrix() @ Matrix.Rotation(tip, 3, "X") @ rest.to_3x3(), None)
            bpy.context.view_layer.update()
            turn(f"{side}Shoulder", roll=-now["shoulder"] * x)
            out_, ahead, up = now["wrist"][side]
            goal = pose[b(f"{side}Arm")].head + Vector((out_ * x, -ahead, up)) * ARM
            if side in now.get("held", {}):
                # Held against the head instead of the shoulder: how firmly, then to the left, ahead and up of it.
                firm, across, ahead, up = now["held"][side]
                goal = goal.lerp(pose[b("Head")].head + Vector((across, -ahead, up)) * ARM, firm)
            pole = now["elbow"][side]
            bends.append(reach(f"{side}Arm", f"{side}ForeArm", f"{side}Hand", goal, Vector((pole.x * x, pole.y, pole.z)), FORWARD))
            if side in now.get("hand", {}):
                point(side, now["hand"][side][:3], now["hand"][side][3:])
            fingers = dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), now["fist"])
            curl(side, now.get("fingers", {}).get(side, fingers))
        # The whole body turned and carried over the floor, the feet planned to match (enchantress.py).
        across, along, heading = now.get("root", (0.0, 0.0, 0.0))
        if now.get("root"):
            carried = Matrix.Translation((across, along, 0)) @ Matrix.Rotation(heading, 4, "Z")
            pose[b("Hips")].matrix = carried @ pose[b("Hips")].matrix
        bpy.context.view_layer.update()
        if "over" in now:
            now["over"]()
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
    scene.frame_start, scene.frame_end = 0, last
    for body in bodies:
        body.hide_viewport = False
    for frame, bends in report[::6]:
        print(f"{clip} f{frame} knee/elbow L {bends[0]:.0f}/{bends[1]:.0f} R {bends[2]:.0f}/{bends[3]:.0f}")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_animations=True,
        export_force_sampling=False,
        export_optimize_animation_size=False,
    )
