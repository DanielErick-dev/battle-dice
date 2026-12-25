# Gestures of the Enchantress's right arm over Meshy's upright stance (parts/intro-kiss.glb): posed joint by joint,
# within what an arm can do. blown-kiss.py and refusal.py say where the hand goes; this bends the arm to it.
import math
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

src, out = sys.argv[sys.argv.index("--") + 1 :][:2]
FPS = 24
# Mouth on the head bone's rest frame (armature space, metres): she faces -Y, her right is -X, up is +Z.
MOUTH_REST = Vector((0.0, -0.14, 1.717))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
arm = next(o for o in scene.objects if o.type == "ARMATURE")
idle = arm.animation_data.action
bones, pose = arm.data.bones, arm.pose.bones


def named(name):
    return "mixamorig:" + name


def rest(name):
    return bones[named(name)].matrix_local


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


def between(frame, start, end):
    return smooth((frame - start) / (end - start))


def frame_of(along, across):
    """The rotation whose y runs `along` and whose x is the part of `across` square to it."""
    y = along.normalized()
    x = (across - y * across.dot(y)).normalized()
    return Matrix((x, y, x.cross(y))).transposed()


def turned(name, along, across):
    """World rotation taking the bone's rest direction and elbow axis onto `along` and `across`."""
    bone = rest(name).to_3x3()
    direction = (bones[named(name)].tail_local - bones[named(name)].head_local).normalized()
    return frame_of(along, across) @ frame_of(direction, hinge_rest(direction)).transposed() @ bone


def hinge_rest(direction):
    # At rest the elbow folds the forearm forwards, about this axis; the palm faces against it.
    return direction.cross(Vector((0, -1, 0)))


upper = (bones[named("RightForeArm")].head_local - bones[named("RightArm")].head_local).length
lower = (bones[named("RightHand")].head_local - bones[named("RightForeArm")].head_local).length
tip = bones[named("RightHandMiddle3")].tail_local
reach = (tip - bones[named("RightHand")].head_local).length


def animate(clip, last, gesture, body):
    """Writes the clip `clip` of `last` frames. `body(frame)`: (bone, pitch, roll, yaw) turns of spine and head.
    `gesture(frame, mouth)`: how far the arm is `raised` (0 to 1), its `wrist` place, the lines of its `fingers` and
    `palm`, the side the `elbow` hangs to, and how far each finger's joints `curl`."""
    # Meshy's own gesture is the left hand's, up to her forehead: that arm keeps the pose it starts in.
    scene.frame_set(0)
    legs = ("Leg", "Foot", "Toe")
    still = {
        b.name: b.rotation_quaternion.copy()
        for b in pose
        if b.name.startswith("mixamorig:Left") and not any(leg in b.name for leg in legs)
    }
    tracks = {}
    report = []
    for frame in range(last + 1):
        scene.frame_set(frame)
        for name, turn in still.items():
            pose[name].rotation_quaternion = turn
        bpy.context.view_layer.update()
        for name, pitch, roll, yaw in body(frame):
            bone = pose[named(name)]
            turn = Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(pitch, 3, "X") @ Matrix.Rotation(-roll, 3, "Y")
            bone.matrix = Matrix.LocRotScale(bone.matrix.to_translation(), turn @ bone.matrix.to_3x3(), None)
            bpy.context.view_layer.update()
        mouth = pose[named("Head")].matrix @ rest("Head").inverted() @ MOUTH_REST
        shoulder = pose[named("RightArm")].head.copy()
        hand = gesture(frame, mouth)
        raised, wrist, swivel = hand["raised"], hand["wrist"], hand["elbow"]
        fingers = hand["fingers"].normalized()
        palm = (hand["palm"] - fingers * hand["palm"].dot(fingers)).normalized()

        line = wrist - shoulder
        span = min(line.length, (upper + lower) * 0.985)
        wrist = shoulder + line.normalized() * span
        axis = line.normalized()
        swivel = (swivel - axis * swivel.dot(axis)).normalized()
        along = (upper**2 - lower**2 + span**2) / (2 * span)
        elbow = shoulder + axis * along + swivel * math.sqrt(max(0.0, upper**2 - along**2))
        first, second = (elbow - shoulder).normalized(), (wrist - elbow).normalized()
        hinge = first.cross(second).normalized()

        # How far the hand turns about the forearm from where a plain elbow would leave it: an arm manages about 85 degrees.
        level = (palm - second * palm.dot(second)).normalized()
        twist = math.atan2(second.dot((-hinge).cross(level)), (-hinge).dot(level))
        pose_of = {
            "RightArm": turned("RightArm", first, hinge),
            # The forearm's two bones share the turn along its length: skinned to one joint, it takes most of it.
            "RightForeArm": turned("RightForeArm", second, Matrix.Rotation(twist * 0.6, 3, second) @ hinge),
            "RightHand": turned("RightHand", fingers, -palm),
        }
        flex = math.degrees(math.acos(max(-1, min(1, second.dot(fingers)))))
        report.append((frame, math.degrees(twist), flex, math.degrees(math.acos(first.dot(second)))))

        for name in ("RightShoulder", "RightArm", "RightForeArm", "RightHand"):
            bone = pose[named(name)]
            if name in pose_of:
                was = bone.matrix.to_quaternion()
                goal = pose_of[name].to_quaternion()
                if was.dot(goal) < 0:
                    goal.negate()
                local_idle = bone.rotation_quaternion.copy()
                bone.matrix = Matrix.LocRotScale(bone.matrix.to_translation(), goal, None)
                bpy.context.view_layer.update()
                goal_local = bone.rotation_quaternion.copy()
                if local_idle.dot(goal_local) < 0:
                    goal_local.negate()
                bone.rotation_quaternion = local_idle.slerp(goal_local, raised)
                bpy.context.view_layer.update()
        for finger, amount in hand["curl"].items():
            for joint in (1, 2, 3):
                bone = pose[named(f"RightHand{finger}{joint}")]
                bent = rest(f"RightHand{finger}{joint}").to_3x3()
                hand_line = (bones[named("RightHand")].tail_local - bones[named("RightHand")].head_local).normalized()
                side = bent.inverted() @ (tip - bones[named("RightHand")].head_local).normalized().cross(-hinge_rest(hand_line))
                bone.rotation_quaternion = bone.rotation_quaternion.slerp(Quaternion(side, amount), raised)
        bpy.context.view_layer.update()
        for bone in pose:
            if bone.name.startswith("mixamorig"):
                tracks.setdefault(bone.name, []).append((bone.rotation_quaternion.copy(), bone.location.copy(), bone.scale.copy()))

    action = bpy.data.actions.new(clip)
    arm.animation_data.action = action
    for name, keys in tracks.items():
        # All three channels, as Meshy exports them: the build only joins clips that animate the same ones.
        for path, size, pick in (("rotation_quaternion", 4, 0), ("location", 3, 1), ("scale", 3, 2)):
            curves = [action.fcurves.new(f'pose.bones["{name}"].{path}', index=axis) for axis in range(size)]
            previous = None
            for frame, key in enumerate(keys):
                value = key[pick]
                if pick == 0 and previous is not None and previous.dot(value) < 0:
                    value = -value
                previous = value
                for axis, curve in enumerate(curves):
                    curve.keyframe_points.insert(frame, value[axis]).interpolation = "LINEAR"
    bpy.data.actions.remove(idle)
    scene.frame_start, scene.frame_end = 0, last
    head = rest("Head").inverted() @ MOUTH_REST
    print(f"{clip}: mouth in the head bone's frame", [round(v, 4) for v in head])
    for frame, twist, flex, elbow in report[::6]:
        print(f"{clip} f{frame} forearm twist {twist:.0f} wrist {flex:.0f} elbow {elbow:.0f}")
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_animations=True,
        export_force_sampling=False,
        export_optimize_animation_size=False,
    )
