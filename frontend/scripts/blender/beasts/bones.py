# The Meshy skeleton cut into its bones, each a rigid piece of its own (shared by skeleton.py and colossus.py), and how
# a body of such pieces falls apart and flies back together.
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

from rigging import material, smooth

# It stands with its feet on z = 0.
UP = 0.95
SIDES = (("L", 1), ("R", -1))


def at(x, y, z):
    return Vector((x, y, z + UP))


# Head and tail of each bone, its left side first.
SPINE = {
    "hips": (None, at(0, 0.035, 0.12), at(0, 0.035, 0.2)),
    "spine": ("hips", at(0, 0.035, 0.19), at(0, 0.035, 0.36)),
    "chest": ("spine", at(0, 0.045, 0.36), at(0, 0.06, 0.61)),
    "neck": ("chest", at(0, 0.07, 0.61), at(0, 0.065, 0.74)),
    "head": ("neck", at(0, 0.05, 0.745), at(0, 0.03, 0.95)),
    "jaw": ("head", at(0, 0.035, 0.775), at(0, -0.08, 0.72)),
}
LIMBS = {
    "arm": ("chest", at(0.21, 0.05, 0.575), at(0.292, 0.08, 0.3)),
    "fore": ("arm", at(0.292, 0.08, 0.3), at(0.404, 0.047, 0.023)),
    "hand": ("fore", at(0.404, 0.047, 0.023), at(0.432, 0.05, -0.05)),
    "claw": ("hand", at(0.432, 0.05, -0.05), at(0.474, 0.05, -0.163)),
    "thigh": ("hips", at(0.145, 0.01, 0.02), at(0.14, 0.03, -0.452)),
    "shin": ("thigh", at(0.14, 0.03, -0.452), at(0.168, 0.08, -0.875)),
    "foot": ("shin", at(0.168, 0.08, -0.875), at(0.17, -0.11, -0.94)),
}
EYES = at(0.037, -0.042, 0.822)


def mirrored(p):
    return Vector((-p.x, p.y, p.z))


def skeleton_bones():
    bones = dict(SPINE)
    for side, sign in SIDES:
        for name, (parent, head, tail) in LIMBS.items():
            own = parent if parent in SPINE else f"{parent}.{side}"
            bones[f"{name}.{side}"] = (own, head, tail) if sign > 0 else (own, mirrored(head), mirrored(tail))
    return bones


def bone_at(p):
    """Which bone a point of the standing skeleton belongs to."""
    x, y, z = abs(p.x), p.y, p.z - UP
    side = "L" if p.x > 0 else "R"
    elbow, wrist = LIMBS["fore"][1], LIMBS["fore"][2]
    along = (wrist - elbow).normalized()
    if (x > 0.188 and z < 0.612 and z > 0.3) or (x > 0.2 and -0.25 < z <= 0.3):
        down = (Vector((x, y, p.z)) - elbow).dot(along)
        if down < 0:
            return f"arm.{side}"
        reach = (wrist - elbow).length
        return f"fore.{side}" if down < reach else f"hand.{side}" if down < reach + 0.075 else f"claw.{side}"
    if z < -0.06 or (z < 0.05 and x > 0.098):
        return f"thigh.{side}" if z > -0.452 else f"shin.{side}" if z > -0.875 else f"foot.{side}"
    if z > 0.6 and x < 0.055 and y > 0.04 and z < 0.755:
        return "neck"
    if z > 0.685:
        return "jaw" if z < 0.745 + (y + 0.085) * 0.25 else "head"
    if z > 0.36 or (z > 0.22 and x > 0.055):
        return "chest"
    return "spine" if z > 0.17 and x < 0.06 else "hips"


class Pieces:
    """The skeleton's faces by bone: points, their place on its texture and triangles."""

    def __init__(self, path, triangles):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        made = [o for o in bpy.data.objects if o not in before]
        source = next(o for o in made if o.type == "MESH")
        mesh = source.data
        welded = bmesh.new()
        welded.from_mesh(mesh)
        bmesh.ops.remove_doubles(welded, verts=welded.verts, dist=1e-5)
        welded.to_mesh(mesh)
        bpy.context.view_layer.objects.active = source
        fewer = source.modifiers.new("fewer", "DECIMATE")
        fewer.ratio = triangles / len(mesh.polygons)
        bpy.ops.object.modifier_apply(modifier="fewer")
        world = source.matrix_world
        points = [world @ v.co + Vector((0, 0, UP)) for v in mesh.vertices]
        uvs = mesh.uv_layers.active.data
        self.image = next(
            node.image
            for node in mesh.materials[0].node_tree.nodes
            if node.type == "TEX_IMAGE" and any(link.to_socket.name == "Base Color" for link in node.outputs[0].links)
        )
        self.of = {}
        for polygon in mesh.polygons:
            corners = [points[index] for index in polygon.vertices]
            bone = bone_at(sum(corners, Vector()) / len(corners))
            self.of.setdefault(bone, []).append(
                (corners, [tuple(uvs[loop].uv) for loop in polygon.loop_indices], list(polygon.vertices))
            )
        for o in made:
            bpy.data.objects.remove(o)


class Build:
    """A body put together out of pieces, each held whole by one bone."""

    def __init__(self, image):
        self.image = image
        self.points, self.faces, self.uvs, self.held, self.materials = [], [], [], [], []

    def add(self, faces, bone, move=Matrix(), material_index=0):
        seen = {}
        flip = move.determinant() < 0
        for corners, uvs, ids in faces:
            row = []
            for corner, index in zip(corners, ids):
                if index not in seen:
                    seen[index] = len(self.points)
                    self.points.append(move @ corner)
                    self.held.append(bone)
                row.append(seen[index])
            self.faces.append(tuple(reversed(row)) if flip else tuple(row))
            self.uvs.extend(reversed(uvs) if flip else uvs)
            self.materials.append(material_index)

    def ball(self, centre, radius, bone, material_index=1, segments=8, rings=6):
        """An eye: lit by the game."""
        made = bmesh.new()
        bmesh.ops.create_uvsphere(made, u_segments=segments, v_segments=rings, radius=radius)
        faces = [
            ([v.co + centre for v in f.verts], [(0.5, 0.5)] * len(f.verts), [v.index for v in f.verts]) for f in made.faces
        ]
        self.add(faces, bone, material_index=material_index)
        made.free()

    def mesh(self, name, roughness=0.8):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        bone = bpy.data.materials.new("bone")
        bone.use_nodes = True
        nodes = bone.node_tree.nodes
        picture = nodes.new("ShaderNodeTexImage")
        picture.image = self.image
        bone.node_tree.links.new(picture.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
        nodes["Principled BSDF"].inputs["Roughness"].default_value = roughness
        for made in (bone, material("eyes", 0.4, glow=1.0)):
            mesh.materials.append(made)
        mesh.polygons.foreach_set("material_index", self.materials)
        mesh.polygons.foreach_set("use_smooth", [True] * len(self.faces))
        layer = mesh.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", [c for uv in self.uvs for c in uv])
        body = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(body)
        for bone_name in dict.fromkeys(self.held):
            group = body.vertex_groups.new(name=bone_name)
            group.add([i for i, held in enumerate(self.held) if held == bone_name], 1.0, "REPLACE")
        return body


class Heap:
    """Where each bone of a body ends up once it has fallen apart, and its way there and back."""

    def __init__(self, pose, stand, spread, seed=3):
        """`stand` poses the whole body as it is before it falls."""
        dice = random.Random(seed)
        stand(pose)
        pose.solve()
        self.pose, self.pieces = pose, {}
        top = max(m.to_translation().z for m in pose.placed.values())
        for name in pose.order:
            placed = pose.placed[name]
            head, facing = placed.to_translation(), placed.to_quaternion()
            way = facing @ Vector((0, 1, 0))
            turn = dice.uniform(0, math.tau)
            out = Vector((math.cos(turn), math.sin(turn), 0))
            flat = (way * 0.4 + out).normalized()
            flat.z = dice.uniform(-0.08, 0.05)
            lying = Quaternion(out, dice.uniform(-0.6, 0.6)) @ way.rotation_difference(flat.normalized()) @ facing
            away = Vector((head.x, head.y, 0)) * 0.9 + out * spread * dice.uniform(0.2, 1.0)
            self.pieces[name] = {
                "head": head,
                "facing": facing,
                "lying": lying,
                "rest": Vector((away.x, away.y, 0.0)) - flat * pose.length[name] * 0.5,
                "high": head.z / top,
                "late": dice.uniform(0, 0.12),
            }

    def thick(self, name):
        """How high a piece lies once down: about half its girth."""
        return {"head": 0.1, "chest": 0.13, "hips": 0.09}.get(name.split(".")[0], 0.035)

    def fall(self, t, seconds, lift=1.0):
        """Every piece drops at once, knees first, bounces and lies still."""
        now = t * seconds
        for name, piece in self.pieces.items():
            start = 0.05 + piece["late"] + 0.1 * (1 - piece["high"])
            down = max(0.0, now - start)
            floor = self.thick(name) * lift
            drop = max(0.0, piece["head"].z - floor)
            lands = math.sqrt(2 * drop / 9.8) or 0.01
            if down < lands:
                z = piece["head"].z - 4.9 * down * down
                near = (down / lands) ** 1.5
            else:
                after = down - lands
                hop = 0.28 * lands
                z = floor + max(0.0, 9.8 * hop * after - 4.9 * after * after) * (1 if after < 2 * hop else 0)
                near = 1.0
            spot = piece["head"].lerp(piece["rest"], near)
            self.pose.pin(name, (spot.x, spot.y, z), piece["facing"].slerp(piece["lying"], near))

    def gather(self, t, sunk=0.1):
        """Out of the soil, rattling, then up into place from the feet to the skull."""
        for name, piece in self.pieces.items():
            start = 0.24 + 0.46 * piece["high"] + piece["late"] * 0.3
            near = smooth(start, start + 0.2, t)
            out = smooth(0.0, 0.2, t)
            shake = (1 - near) * out * 0.03
            lie = Vector(piece["rest"])
            lie.z = self.thick(name) - (1 - out) * (self.thick(name) * 2 + sunk)
            lie += Vector((math.sin(t * 90 + piece["high"] * 40), math.cos(t * 77 + piece["high"] * 23), 0)) * shake
            spot = lie.lerp(piece["head"], near)
            spot.z += math.sin(math.pi * near) * 0.12
            wild = Quaternion((0, 0, 1), math.sin(t * 60 + piece["high"] * 31) * shake * 6) @ piece["lying"]
            self.pose.pin(name, spot, wild.slerp(piece["facing"], near))
