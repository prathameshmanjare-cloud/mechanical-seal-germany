"""Blank brushed-steel nameplates for the maker section of the home page. Text is set in HTML on top of them.
Run from pipeline/:  blender -b -P blender/plate.py -- --out DIR
"""
import bmesh
import bpy
import math
import sys
from pathlib import Path

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = Path(argv[argv.index("--out") + 1] if "--out" in argv else "03_working/plate")
SHAPES = {"wide": (160, 122, 1400), "tall": (100, 138, 800)}


def outline(w, h, r, n=14):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + 90 * i / n)), cy + r * math.sin(math.radians(a0 + 90 * i / n))) for i in range(n + 1)]
    return pts


def steel(name, base, rough, brushed):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Metallic"].default_value = 1
    b.inputs["Roughness"].default_value = rough
    if brushed:
        co = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (0.02, 5.5, 1)
        no = nt.nodes.new("ShaderNodeTexNoise")
        no.inputs["Scale"].default_value, no.inputs["Detail"].default_value, no.inputs["Roughness"].default_value = 1.0, 9, 0.72
        bu = nt.nodes.new("ShaderNodeBump")
        bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.10, 0.05
        rr = nt.nodes.new("ShaderNodeMapRange")
        rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = rough - 0.07, rough + 0.09
        nt.links.new(co.outputs["Object"], mp.inputs[0])
        nt.links.new(mp.outputs[0], no.inputs["Vector"])
        nt.links.new(no.outputs[0], bu.inputs["Height"])
        nt.links.new(no.outputs[0], rr.inputs["Value"])
        nt.links.new(bu.outputs[0], b.inputs["Normal"])
        nt.links.new(rr.outputs[0], b.inputs["Roughness"])
    return m


def slab(name, rings, material):
    """rings: outlines from the bottom edge to the middle of the top, as (points, height)."""
    bm = bmesh.new()
    loops = [[bm.verts.new((x, y, z)) for x, y in pts] for pts, z in rings]
    n = len(loops[0])
    for a, b in zip(loops, loops[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(loops[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def light(loc, size, power):
    d = bpy.data.lights.new("l", "AREA")
    d.shape, d.size, d.size_y, d.energy = "RECTANGLE", size[0], size[1], power
    o = bpy.data.objects.new("l", d)
    o.location = loc
    import mathutils
    o.rotation_euler = (-mathutils.Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


OUT.mkdir(parents=True, exist_ok=True)
for name, (w, h, res) in SHAPES.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    face = steel("face", (0.66, 0.67, 0.685), 0.36, True)
    bright = steel("bright", (0.70, 0.70, 0.71), 0.22, False)
    dark = steel("slot", (0.05, 0.05, 0.055), 0.5, False)
    o = lambda d: outline(w - 2 * d, h - 2 * d, max(1.2, 6 - d))
    # Bevelled edge, then a stamped line running round the plate.
    slab("plate", [(o(0), 0), (o(0), 1.4), (o(0.35), 1.75), (o(3.0), 1.75), (o(3.25), 1.5), (o(3.55), 1.5), (o(3.8), 1.75)], face)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (w / 2 - 9), sy * (h / 2 - 9)
            disc = lambda r: [(x + r * math.cos(math.tau * i / 56), y + r * math.sin(math.tau * i / 56)) for i in range(56)]
            slab("ring", [(disc(3.35), 1.72), (disc(3.3), 1.78)], dark)
            slab("rivet", [(disc(3.0), 1.7), (disc(2.95), 2.2), (disc(2.5), 2.75), (disc(1.7), 3.1), (disc(0.8), 3.25)], bright).data.set_sharp_from_angle(angle=1.2)
    for ob in bpy.context.scene.objects:
        for f in ob.data.polygons:
            f.use_smooth = ob.name.startswith("rivet")
    light((-150, 190, 150), (170, 120), 2.6e6)
    light((170, 60, 190), (110, 200), 0.9e6)
    light((0, -260, 120), (300, 60), 0.6e6)
    sc = bpy.context.scene
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.62, 0.66, 0.72, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.75
    sc.world = world
    cam = bpy.data.cameras.new("c")
    cam.type, cam.ortho_scale = "ORTHO", max(w, h)
    co = bpy.data.objects.new("c", cam)
    co.location = (0, 0, 300)
    sc.collection.objects.link(co)
    sc.camera = co
    sc.render.engine = "CYCLES"
    sc.cycles.samples, sc.cycles.use_denoising = 64, False
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = res, round(res * h / w)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = -0.2
    sc.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name, flush=True)
