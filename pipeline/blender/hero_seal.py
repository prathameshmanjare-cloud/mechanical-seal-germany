"""Homepage hero: the Typ 13 / 13N seal pulled apart along a shaft, one transparent layer per part.

  blender -b -P blender/hero_seal.py -- --out <dir> [--ppu 20] [--samples 64]

Orthographic camera, so sliding a layer along the shaft in CSS is geometrically exact. Every ring is rendered
with the shaft as a holdout, so the shaft layer underneath shows through its bore. Materials and helpers come
from type13_photo.py; internal details are illustrative, like the article photos. Writes layers + layers.json.
"""
import json, math, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
code = (HERE / "type13_photo.py").read_text().split("def build(combo):")[0]
exec(compile(code.replace("__file__", repr(str(HERE / "type13_photo.py"))), "type13_photo.py", "exec"))

OUT = Path(opt("--out", "/tmp"))
PPU, SAMPLES = float(opt("--ppu", 20)), int(opt("--samples", 64))
VIEW, FALL = math.radians(54), math.radians(212)  # axis to view direction; axis direction on screen

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
A = Vector((math.sin(VIEW) * math.cos(FALL), -math.cos(VIEW), math.sin(VIEW) * math.sin(FALL)))
STEP = (math.sin(VIEW) * math.cos(FALL), -math.sin(VIEW) * math.sin(FALL))  # screen units per unit along the axis

steel = material("steel", "#d6d4d0", 1.0, 0.24, grain=0.08, bump=0.08, brushed=True)
shaftm = material("shaft", "#d2d1ce", 1.0, 0.24, grain=0.05, bump=0.04, brushed=True)
wire = material("spring_wire", "#dfe2e6", 1.0, 0.14, grain=0.04)
dark = material("recess", "#24262a", 1.0, 0.5)
carbon = material("carbon", "#1d1d1f", 0.0, 0.38, coat=0.0, grain=0.03, bump=0.03)
ceramic = material("ceramic", "#f4efe3", 0.0, 0.26, coat=0.0, grain=0.03)
rubber = material("rubber", "#17191c", 0.0, 0.36, grain=0.07, bump=0.1)

M = axis_matrix(A, (0, 0, 0))
parts = {}


def part(name):
    parts[name] = pivot(name, M.copy())
    return parts[name]


local = M.to_3x3().inverted() @ Vector((0, -1, 0))
phi = math.atan2(local.y, local.x)

unit = part("unit")
collar = ring("drive_collar", 10.4, 17.0, 0.0, 8.2, steel, unit, bevel=0.45)
for k, off in enumerate((-0.95, 0.95)):
    a = phi + off
    cut(collar, cylinder(f"tap{k}", 1.9, 4.0, radial(a, 17.0, 4.1), dark, unit))
    screw = cylinder(f"screw{k}", 1.65, 2.2, radial(a, 15.4, 4.1), steel, unit)
    cut(screw, cylinder(f"socket{k}", 0.85, 2.0, radial(a, 16.5, 4.1), dark, unit, vertices=6))
ring("sleeve", 10.4, 11.4, 8.0, 17.0, steel, unit)
for i in range(10):
    a = phi + math.radians(18) + 2 * math.pi * i / 10
    coil(f"spring{i}", (13.9 * math.cos(a), 13.9 * math.sin(a)), 2.05, 0.42, 8.0, 15.9, 4.6, wire, unit)
ring("pusher", 10.6, 17.0, 15.8, 19.8, steel, unit, bevel=0.4)
for k, off in enumerate((0.0, math.pi)):
    me = bpy.data.meshes.new(f"tongue{k}")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(1.1, 3.4, 11.6), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    ob = link(f"tongue{k}", me, steel)
    ob.parent = unit
    ob.matrix_basis = Matrix.Rotation(phi + off, 4, "Z") @ Matrix.Translation((16.65, 0, 13.4))
    ob.modifiers.new("bevel", "BEVEL").width = 0.3

text = bpy.data.curves.new("mark", "FONT")
text.body, text.size, text.align_x, text.align_y, text.extrude = "SAP Parts", 2.7, "CENTER", "CENTER", 0.01
mark = link("mark", text, dark)
n_vec = Vector((math.cos(phi), math.sin(phi), 0))
up = Vector((0, 0, -1))  # the axis falls to the left, so the lettering stands on the far edge
mark.parent = unit
mark.matrix_basis = Matrix((up.cross(n_vec), up, n_vec)).transposed().to_4x4()
mark.matrix_basis.translation = n_vec * 17.03 + Vector((0, 0, 4.1))
bpy.context.view_layer.update()
bpy.ops.object.select_all(action="DESELECT")
mark.select_set(True)
bpy.context.view_layer.objects.active = mark
bpy.ops.object.convert(target="MESH")
for v in mark.data.vertices:
    a = v.co.x / 17.03
    v.co.x, v.co.z = 17.03 * math.sin(a), v.co.z - 17.03 * (1 - math.cos(a))

torus("o_ring", 12.3, 1.45, 20.9, rubber, part("oring"))
lathe("rot_face", [(10.9, 21.2), (15.9, 21.2), (15.9, 24.0), (14.3, 24.6), (14.3, 27.5), (10.9, 27.5)], carbon, part("face"), bevel=0.25)
seat = part("seat")
lathe("seat_ring", [(11.0, 27.5), (15.7, 27.5), (15.7, 32.1), (14.7, 32.1), (14.7, 35.3), (15.7, 35.3), (15.7, 37.5), (11.0, 37.5)], ceramic, seat, bevel=0.45)
torus("seat_o_ring", 15.8, 1.7, 33.7, rubber, seat)

shaft_p = part("shaft")
shaft = lathe("shaft_body", [(0.01, -140), (10.0, -140), (10.0, 78.6), (8.9, 80), (2.2, 80), (0.6, 78), (0.01, 78)], shaftm, shaft_p, bevel=0.12)

# ---- light: neutral studio light, as in blender/catalogue.py; metal stays silver, no coloured rims ----
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
nt = world.node_tree
sep, ramp, coord = nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeValToRGB"), nt.nodes.new("ShaderNodeTexCoord")
el = ramp.color_ramp.elements
el[0].position, el[0].color = 0.0, (0.05, 0.05, 0.055, 1)
el[1].position, el[1].color = 1.0, (0.86, 0.87, 0.90, 1)
m = el.new(0.5)
m.color = (0.24, 0.245, 0.26, 1)
nt.links.new(coord.outputs["Generated"], sep.inputs["Vector"])
nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], nt.nodes["Background"].inputs["Color"])
nt.nodes["Background"].inputs["Strength"].default_value = 0.8


def softbox(name, loc, size, watts, color=(1, 1, 1)):
    light = bpy.data.lights.new(name, "AREA")
    light.shape, light.size, light.size_y, light.energy, light.color = "RECTANGLE", size[0], size[1], watts, color
    o = bpy.data.objects.new(name, light)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()


softbox("key", (-80, -120, 130), (90, 90), 230000)
softbox("fill", (-60, -260, 40), (120, 120), 210000)
softbox("front_strip", (-170, -90, 0), (24, 170), 110000)
softbox("rim_right", (150, 40, 60), (40, 170), 170000)
softbox("rim_top", (10, 110, 130), (170, 40), 170000)
softbox("kick", (40, -90, -140), (120, 30), 45000)

cam = bpy.data.cameras.new("cam")
cam.type, cam.clip_end = "ORTHO", 5000
co = bpy.data.objects.new("cam", cam)
scene.collection.objects.link(co)
scene.camera = co
co.rotation_euler = Vector((0, 1, 0)).to_track_quat("-Z", "Y").to_euler()

scene.render.engine = "CYCLES"
cy = scene.cycles
cy.samples, cy.use_adaptive_sampling, cy.use_denoising = SAMPLES, True, True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = True
    cy.device = "GPU"
except Exception as err:
    print("GPU unavailable, CPU render:", err)
r = scene.render
r.film_transparent = True
r.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.75
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"

cutters = {o for o in bpy.data.objects if o.hide_render}
meta = {"step": STEP, "layers": {}}


def shoot(name, z_mid, w, h, ppu):
    print("LAYER", name, flush=True)
    for key, p in parts.items():
        for o in p.children:
            if o not in cutters:
                o.hide_render = key != name and key != "shaft"
    shaft.is_holdout = name != "shaft"
    shaft.visible_shadow = name == "shaft"
    c = A * z_mid
    co.location = (c.x, -600, c.z)
    r.resolution_x, r.resolution_y = int(w * ppu), int(h * ppu)
    cam.ortho_scale = max(w, h)
    r.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    # Box in units, relative to the point z = 0 on the axis; y points down.
    meta["layers"][name] = [c.x - w / 2, -c.z - h / 2, w, h]


shoot("unit", 9.9, 46, 44, PPU)
shoot("oring", 20.9, 34, 34, PPU)
shoot("face", 24, 40, 40, PPU)
shoot("seat", 32.5, 44, 44, PPU)
shoot("shaft", -10, 160, 116, PPU * 0.7)
(OUT / "layers.json").write_text(json.dumps(meta))
print("DONE", meta)
