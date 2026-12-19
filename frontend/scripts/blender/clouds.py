"""Renders heaven's four clouds as lit volumes: blender -b --python clouds.py -- <output folder>.

Then join them into the game's sheet with clouds-sheet.py.
"""
import math
import random
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1]
# The game's sun direction (7, 14, 8), in Blender's axes.
SUN = Vector((7, -8, 14))


def heap(rnd, lumps):
    """Round lumps, higher in the middle, melted into one body with a ragged skin."""
    balls = bpy.data.metaballs.new("heap")
    balls.resolution = balls.render_resolution = 0.06
    node = bpy.data.objects.new("heap", balls)
    bpy.context.scene.collection.objects.link(node)
    for _ in range(lumps):
        x = rnd.uniform(-1, 1)
        height = 1 - abs(x) ** 1.6
        lump = balls.elements.new()
        lump.co = (x * 1.25, rnd.uniform(-0.35, 0.35), rnd.uniform(-0.05, 0.62 * height))
        lump.radius = rnd.uniform(0.38, 0.62) * (0.6 + 0.5 * height)
    bpy.context.view_layer.objects.active = node
    node.select_set(True)
    bpy.ops.object.convert(target="MESH")
    body = bpy.context.object
    skin = bpy.data.textures.new("skin", "CLOUDS")
    skin.noise_scale, skin.noise_depth = 0.34, 4
    ragged = body.modifiers.new("ragged", "DISPLACE")
    ragged.texture, ragged.strength, ragged.mid_level = skin, 0.42, 0.5
    ragged.texture_coords = "GLOBAL"
    return body


def vapour():
    material = bpy.data.materials.new("vapour")
    material.use_nodes = True
    tree = material.node_tree
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    volume = tree.nodes.new("ShaderNodeVolumePrincipled")
    volume.inputs["Anisotropy"].default_value = 0.35
    volume.inputs["Color"].default_value = (1, 1, 1, 1)
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.4
    noise.inputs["Detail"].default_value = 8
    noise.inputs["Roughness"].default_value = 0.62
    place = tree.nodes.new("ShaderNodeTexCoord")
    density = tree.nodes.new("ShaderNodeMapRange")
    density.inputs["From Min"].default_value = 0.36
    density.inputs["From Max"].default_value = 0.7
    density.inputs["To Max"].default_value = 16
    tree.links.new(place.outputs["Object"], noise.inputs["Vector"])
    tree.links.new(noise.outputs["Fac"], density.inputs["Value"])
    tree.links.new(density.outputs["Result"], volume.inputs["Density"])
    tree.links.new(volume.outputs["Volume"], output.inputs["Volume"])
    return material


for variant in range(4):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    body = heap(random.Random(variant * 7 + 3), 15 + variant * 2)
    body.data.materials.clear()
    body.data.materials.append(vapour())

    scene.world = bpy.data.worlds.new("sky")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0.55, 0.68, 1, 1)
    sky.inputs[1].default_value = 0.4
    light = bpy.data.lights.new("sun", "SUN")
    light.energy, light.color = 8, (1, 0.95, 0.86)
    sun = bpy.data.objects.new("sun", light)
    sun.rotation_euler = SUN.to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(sun)

    lens = bpy.data.cameras.new("camera")
    lens.type, lens.ortho_scale = "ORTHO", 3.35
    camera = bpy.data.objects.new("camera", lens)
    middle, tilt = Vector((0, 0, 0.2)), math.radians(30)
    camera.location = middle + Vector((0, -math.cos(tilt), math.sin(tilt))) * 8
    camera.rotation_euler = (middle - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 900
    scene.cycles.use_denoising = False  # this build of Blender has no denoiser
    scene.cycles.volume_bounces, scene.cycles.max_bounces = 10, 12
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 512, 320
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.95
    scene.render.filepath = f"{OUT}/c{variant}.png"
    bpy.ops.render.render(write_still=True)
