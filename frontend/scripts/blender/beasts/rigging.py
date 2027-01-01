# Bones, clips and export shared by Morwen's beasts (wolf.py, spider.py, frog.py). Everything faces -y, z up.
import math
import os

import bpy
from mathutils import Matrix, Quaternion, Vector, noise

FPS = 24


def rgb(code):
    """An sRGB hex as the linear colour vertex paint is kept in."""
    channels = [int(code[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels])


def smooth(low, high, value):
    t = max(0.0, min(1.0, (value - low) / (high - low)))
    return t * t * (3 - 2 * t)


def gauss(value, middle, width):
    return math.exp(-(((value - middle) / width) ** 2))


def pulse(t, start, end):
    """Up and back down between two moments of the clip."""
    return math.sin(math.pi * max(0.0, min(1.0, (t - start) / (end - start)))) ** 2


def fractal(point, scale, octaves=4):
    return noise.fractal(point * scale, 1.0, 2.1, octaves)


def material(name, roughness, glow=0.0):
    """Painted by the mesh's colours; `glow` makes it shine on its own (eyes: tinted by the game)."""
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes["Principled BSDF"]
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = "Color"
    links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = roughness
    if glow:
        shader.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        shader.inputs["Emission Strength"].default_value = glow
    return made


class Body:
    """A mesh gathered vertex by vertex: position, colour, bone weights and one material per face."""

    def __init__(self):
        self.points, self.colours, self.weights, self.faces, self.materials = [], [], [], [], []

    def vertex(self, point, colour, weights):
        self.points.append(Vector(point))
        self.colours.append(colour)
        self.weights.append(weights)
        return len(self.points) - 1

    def face(self, corners, material_index=0):
        self.faces.append(corners)
        self.materials.append(material_index)

    def spike(self, foot, tip, radius, colours, weights, material_index=0, sides=3, bend=None):
        """A tuft of fur, a tooth, a claw or a bristle: a cone, curved through `bend` when given."""
        foot, tip = Vector(foot), Vector(tip)
        along = (tip - foot).normalized()
        across = along.orthogonal().normalized()
        rings = [(foot, radius, colours[0])]
        if bend is not None:
            rings.append((Vector(bend), radius * 0.62, colours[0].lerp(colours[1], 0.5)))
        loops = []
        for centre, r, colour in rings:
            loops.append(
                [
                    self.vertex(centre + (Quaternion(along, math.tau * side / sides) @ across) * r, colour, weights)
                    for side in range(sides)
                ]
            )
        point = self.vertex(tip, colours[1], weights)
        for low, high in zip(loops, loops[1:]):
            for side in range(sides):
                after = (side + 1) % sides
                self.face((low[side], low[after], high[after], high[side]), material_index)
        for side in range(sides):
            self.face((loops[-1][side], loops[-1][(side + 1) % sides], point), material_index)

    def ball(self, centre, radius, colour, weights, material_index=0, segments=10, rings=7, stretch=(1, 1, 1)):
        centre, stretch = Vector(centre), Vector(stretch)

        def at(phi, theta):
            way = Vector((math.sin(phi) * math.cos(theta), math.sin(phi) * math.sin(theta), math.cos(phi)))
            return centre + Vector([w * s for w, s in zip(way, stretch)]) * radius

        top = self.vertex(at(0, 0), colour, weights)
        loops = [
            [self.vertex(at(math.pi * ring / rings, math.tau * s / segments), colour, weights) for s in range(segments)]
            for ring in range(1, rings)
        ]
        bottom = self.vertex(at(math.pi, 0), colour, weights)
        for s in range(segments):
            after = (s + 1) % segments
            self.face((top, loops[0][s], loops[0][after]), material_index)
            for low, high in zip(loops, loops[1:]):
                self.face((low[s], high[s], high[after], low[after]), material_index)
            self.face((bottom, loops[-1][after], loops[-1][s]), material_index)

    def build(self, name, materials):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        for made in materials:
            mesh.materials.append(made)
        mesh.polygons.foreach_set("material_index", self.materials)
        mesh.polygons.foreach_set("use_smooth", [True] * len(self.faces))
        paint = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        paint.data.foreach_set("color", [c for colour in self.colours for c in (*colour, 1.0)])
        mesh.color_attributes.active_color = paint
        body = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(body)
        groups = {}
        for index, weights in enumerate(self.weights):
            for bone, weight in weights.items():
                if weight > 0.01:
                    if bone not in groups:
                        groups[bone] = body.vertex_groups.new(name=bone)
                    groups[bone].add([index], weight, "REPLACE")
        return body


def armature(bones):
    """`bones`: name → (parent, head, tail), parents first."""
    rig = bpy.data.objects.new("rig", bpy.data.armatures.new("rig"))
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, head, tail) in bones.items():
        bone = rig.data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = rig.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="POSE")
    for bone in rig.pose.bones:
        bone.rotation_mode = "QUATERNION"
    return rig


class Pose:
    """One frame, worked out root to tip in the beast's own space, then written as each bone's local turn."""

    def __init__(self, rig):
        self.rest = {bone.name: bone.matrix_local.copy() for bone in rig.data.bones}
        self.order = [bone.name for bone in rig.data.bones]
        self.parent = {bone.name: bone.parent.name if bone.parent else None for bone in rig.data.bones}
        self.length = {bone.name: bone.length for bone in rig.data.bones}
        self.clear()

    def clear(self):
        self.turns, self.moves, self.aims, self.reaches, self.scales, self.pins = {}, {}, {}, {}, {}, {}

    def turn(self, bone, x=0.0, y=0.0, z=0.0):
        """Degrees round the beast's own axes: x nods (positive looks up, facing -y), y rolls, z yaws."""
        spin = (
            Quaternion((0, 0, 1), math.radians(z))
            @ Quaternion((0, 1, 0), math.radians(y))
            @ Quaternion((1, 0, 0), math.radians(-x))
        )
        self.turns[bone] = spin @ self.turns.get(bone, Quaternion())

    def move(self, bone, x=0.0, y=0.0, z=0.0):
        self.moves[bone] = self.moves.get(bone, Vector()) + Vector((x, y, z))

    def aim(self, bone, direction):
        self.aims[bone] = Vector(direction).normalized()

    def reach(self, upper, lower, target, pole):
        """Bends two bones so the lower one ends at `target`, the joint pushed towards `pole`."""
        self.reaches[upper] = (lower, Vector(target), Vector(pole))

    def pin(self, bone, head, facing):
        """Puts a bone there whatever its parent does: a piece that has come loose."""
        self.pins[bone] = (Vector(head), facing)

    def scale(self, bone, factor):
        self.scales[bone] = Vector((factor, factor, factor)) if isinstance(factor, (int, float)) else Vector(factor)

    def solve(self):
        placed, basis = {}, {}
        for name in self.order:
            parent, rest = self.parent[name], self.rest[name]
            local = self.rest[parent].inverted() @ rest if parent else rest
            inherited = (placed[parent] if parent else Matrix.Identity(4)) @ local
            head = inherited.to_translation() + self.moves.get(name, Vector())
            facing = inherited.to_quaternion()
            if name in self.turns:
                facing = self.turns[name] @ facing
            if name in self.reaches:
                lower, target, pole = self.reaches[name]
                a, b = self.length[name], self.length[lower]
                line = target - head
                distance = max(abs(a - b) + 1e-3, min(a + b - 1e-3, line.length))
                along = line.normalized()
                side = (pole - along * pole.dot(along)).normalized()
                cosine = (a * a + distance * distance - b * b) / (2 * a * distance)
                joint = head + along * a * cosine + side * a * math.sqrt(max(0.0, 1 - cosine * cosine))
                self.aims[name] = (joint - head).normalized()
                self.aims[lower] = (head + along * distance - joint).normalized()
            if name in self.aims:
                current = facing @ Vector((0, 1, 0))
                facing = current.rotation_difference(self.aims[name]) @ facing
            if name in self.pins:
                head, facing = self.pins[name]
            size = self.scales.get(name, Vector((1, 1, 1)))
            made = Matrix.Translation(head) @ facing.to_matrix().to_4x4()
            basis[name] = (inherited.inverted() @ made, size)
            placed[name] = made @ Matrix.Diagonal((*size, 1.0))
        self.clear()
        self.placed = placed
        return basis


def record(rig, name, seconds, pose_at, loop=True):
    """A clip: `pose_at(pose, t)` sets the pose for t from 0 to 1; a loop's last frame repeats its first."""
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data_create()
    rig.animation_data.action = action
    pose = Pose(rig)
    frames = max(2, round(seconds * FPS))
    last = {}
    for frame in range(frames + 1):
        pose_at(pose, 0.0 if loop and frame == frames else frame / frames)
        for bone, (matrix, size) in pose.solve().items():
            target = rig.pose.bones[bone]
            place, turn, _ = matrix.decompose()
            if bone in last and last[bone].dot(turn) < 0:
                turn.negate()
            last[bone] = turn.copy()
            target.location, target.rotation_quaternion, target.scale = place, turn, size
            for channel in ("location", "rotation_quaternion", "scale"):
                target.keyframe_insert(channel, frame=frame)
    for curve in action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = "LINEAR"
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)


def export(body, rig, path):
    bpy.ops.object.mode_set(mode="OBJECT")
    body.parent = rig
    body.modifiers.new("rig", "ARMATURE").object = rig
    triangles = sum(len(p.vertices) - 2 for p in body.data.polygons)
    print("BEAST", body.name, "vertices", len(body.data.vertices), "triangles", triangles)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for kept in (body, rig):
        kept.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_animation_mode="NLA_TRACKS", use_selection=True, export_yup=True
    )
