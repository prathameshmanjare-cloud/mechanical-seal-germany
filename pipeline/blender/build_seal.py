"""Parametric SAP Parts seal scene. Run headless:

  blender -b -P blender/build_seal.py -- spec.json

spec.json: {family, d, seat_od?, turns?, springs?, materials{rotating,stationary,secondary}, out, res, samples, save_blend?}
Dimensions are millimetres. Geometry is a *construction-class* model driven by shaft diameter d;
proportions are nominal and flagged in the spec until catalogue drawings confirm them.
"""
import bpy, bmesh, json, math, sys
from mathutils import Vector

spec = json.load(open(sys.argv[sys.argv.index("--") + 1]))
d = float(spec["d"])
fam = spec["family"]  # SS single spring | CS conical | CY cylindrical | MS multi-spring | WS wave spring
M = spec["materials"]
res = int(spec.get("res", 1600))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def hex2lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1.0]


def mat(name, base, metallic=0.0, rough=0.4, coat=0.0, aniso=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hex2lin(base)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    for k, v in (("Coat Weight", coat), ("Anisotropic", aniso)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    return m


def from_spec(name, s):
    return mat(name, s["base"], s.get("metallic", 0), s.get("roughness", 0.4), s.get("coat", 0), s.get("anisotropic", 0))


MAT = {
    "steel": mat("steel_brushed", "#b4b7bd", 1.0, 0.30, 0, 0.6),
    "steel_pol": mat("steel_polished", "#d7dadf", 1.0, 0.10),
    "rot": from_spec("rotating_face", M["rotating"]) if M.get("rotating") else None,
    "sta": from_spec("stationary_face", M["stationary"]) if M.get("stationary") else None,
    "sec": from_spec("secondary", M["secondary"]),
    "dark": mat("engrave", "#2c2f35", 1.0, 0.45),
}


def lathe(name, segs, material, n=128, shade=True):
    """segs: list of polylines [(r,z),...]; each polyline revolved with its own vertices (sharp corners)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for pl in segs:
        rings = []
        for r, z in pl:
            ring = [bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)]
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                j = (i + 1) % n
                try:
                    bm.faces.new((a[i], a[j], b[j], b[i]))
                except ValueError:
                    pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    if shade:
        for p in me.polygons:
            p.use_smooth = True
    ob.data.materials.append(material)
    return ob


def ring_profile(r_in, r_out, z0, z1, ch=0.0):
    """closed rectangular section as four polylines (inner, outer, two faces) with optional chamfer."""
    c = ch
    return [
        [(r_in, z0 + c), (r_in, z1 - c)],
        [(r_out, z0 + c), (r_out, z1 - c)],
        [(r_in + c, z1), (r_out - c, z1)],
        [(r_in + c, z0), (r_out - c, z0)],
        [(r_in, z1 - c), (r_in + c, z1)],
        [(r_out - c, z1), (r_out, z1 - c)],
        [(r_in, z0 + c), (r_in + c, z0)],
        [(r_out - c, z0), (r_out, z0 + c)],
    ]


def helix(name, r0, r1, z0, z1, turns, wire, material, pts_per_turn=72):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = wire / 2
    cu.bevel_resolution = 6
    sp = cu.splines.new("POLY")
    N = int(turns * pts_per_turn)
    sp.points.add(N)
    for i in range(N + 1):
        t = i / N
        a = 2 * math.pi * turns * t
        r = r0 + (r1 - r0) * t
        sp.points[i].co = (r * math.cos(a), r * math.sin(a), z0 + (z1 - z0) * t, 1)
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(material)
    for p in (ob.data,):
        pass
    return ob


def torus(name, R, r, z, material):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=(0, 0, z))
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return ob


def cylinder(name, r, depth, loc, rot, material):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=48)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return ob


# ---------------- proportions (nominal, illustrative) ----------------
R = d / 2
face_in, face_out = R * 1.12, R * 1.62      # sealing face ring
face_t = d * 0.26
sleeve_in, sleeve_out = R * 1.02, R * 1.95
seat_out = float(spec.get("seat_od", 0)) / 2 or R * 1.78

# rotating assembly built along +Z, face at z = head_len
flange_t = d * 0.17
spring_len = d * 0.9
if fam in ("CS", "CY", "SS"):
    head_len = flange_t + spring_len + d * 0.42 + face_t
    z0 = flange_t
    z1 = flange_t + spring_len
    if fam == "CS":      # conical: wide at the flange, narrow at the housing
        helix("spring", R * 1.82, R * 1.28, z0, z1, spec.get("turns", 4.5), d * 0.085, MAT["steel_pol"])
    elif fam == "CY":    # constant diameter
        helix("spring", R * 1.62, R * 1.62, z0, z1, spec.get("turns", 6), d * 0.085, MAT["steel_pol"])
    else:                # single spring: fewer, heavier turns
        helix("spring", R * 1.62, R * 1.62, z0, z1, spec.get("turns", 3.5), d * 0.125, MAT["steel_pol"])
    lathe("flange", ring_profile(sleeve_in, R * 2.05, 0.0, flange_t, d * 0.03), MAT["steel"])
    sz0, sz1 = z1, head_len - face_t
    lathe("sleeve", ring_profile(sleeve_in, sleeve_out * 0.94, sz0, sz1, d * 0.03), MAT["steel"])
elif fam == "WS":  # wave spring: stacked crest-to-crest wavy washers, short axial height
    flange_t = d * 0.2
    spring_len = d * 0.5
    head_len = flange_t + spring_len + d * 0.12 + d * 0.42 + face_t
    z0, z1 = flange_t, flange_t + spring_len
    lathe("flange", ring_profile(sleeve_in, R * 2.05, 0.0, flange_t, d * 0.03), MAT["steel"])
    lathe("pusher", ring_profile(sleeve_in, R * 2.05, z1, z1 + d * 0.12, d * 0.025), MAT["steel"])

    def wave_washer(name, zc, amp, phase, r_in, r_out, th, waves=4, n=192):
        bm = bmesh.new()
        loops = []
        for i in range(n):
            a = 2 * math.pi * i / n
            z = zc + amp * math.sin(waves * a + phase)
            c, sn = math.cos(a), math.sin(a)
            loops.append([bm.verts.new((r * c, r * sn, z + dz)) for r, dz in ((r_in, -th / 2), (r_out, -th / 2), (r_out, th / 2), (r_in, th / 2))])
        for i in range(n):
            a, b = loops[i], loops[(i + 1) % n]
            for k in range(4):
                bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(name, me)
        scene.collection.objects.link(ob)
        ob.data.materials.append(MAT["steel_pol"])
        return ob

    layers = 4
    pitch = spring_len / layers
    th = d * 0.035
    for i in range(layers):
        wave_washer(f"wave{i}", z0 + pitch * (i + 0.5), (pitch - th) / 2, math.pi * (i % 2), R * 1.45, R * 1.9, th)
    sz0, sz1 = z1 + d * 0.12, head_len - face_t
    lathe("sleeve", ring_profile(sleeve_in, sleeve_out * 0.94, sz0, sz1, d * 0.03), MAT["steel"])
else:  # MS: ring of small springs between flange and pusher ring, exposed like the catalogue multi-spring seals
    flange_t = d * 0.2
    spring_len = d * 0.8
    head_len = flange_t + spring_len + d * 0.12 + d * 0.42 + face_t
    z0, z1 = flange_t, flange_t + spring_len
    lathe("flange", ring_profile(sleeve_in, R * 2.05, 0.0, flange_t, d * 0.03), MAT["steel"])
    lathe("pusher", ring_profile(sleeve_in, R * 2.05, z1, z1 + d * 0.12, d * 0.025), MAT["steel"])
    n = int(spec.get("springs", 8))
    pr = R * 1.62
    for i in range(n):
        a = 2 * math.pi * i / n
        sp = helix(f"ms{i}", d * 0.1, d * 0.1, z0, z1, 5.0, d * 0.03, MAT["steel_pol"], 40)
        sp.location = (pr * math.cos(a), pr * math.sin(a), 0)
    sz0, sz1 = z1 + d * 0.12, head_len - face_t
    lathe("sleeve", ring_profile(sleeve_in, sleeve_out * 0.94, sz0, sz1, d * 0.03), MAT["steel"])

# engraving and drive screws sit on the side of the sleeve that faces the camera
from mathutils import Matrix
YAW = math.radians(-18)  # head axis turned toward the camera so the rotating face is visible
CAM_DIR = Vector((0.0, -1.0, 0.42)).normalized()
HEAD_ROT = Matrix.Rotation(YAW, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "Y")
local = HEAD_ROT.inverted() @ CAM_DIR
phi = math.atan2(local.y, local.x)
rr = sleeve_out * 0.94
n_vec = Vector((math.cos(phi), math.sin(phi), 0))
x_axis = Vector((0, 0, 1))
y_axis = n_vec.cross(x_axis)

bpy.ops.object.text_add(location=(0, 0, 0))
t = bpy.context.active_object
t.data.body = "SAP Parts"
t.data.size = d * 0.16
t.data.align_x = "CENTER"
t.data.align_y = "CENTER"
bpy.context.view_layer.update()
fit = min(1.0, (sz1 - sz0) * 0.84 / max(t.dimensions.x, 1e-6))  # never overhang the sleeve
t.data.size *= fit
t.data.extrude = d * 0.006
t.rotation_euler = Matrix((x_axis, y_axis, n_vec)).transposed().to_euler()
t.location = n_vec * (rr + d * 0.002) + Vector((0, 0, (sz0 + sz1) / 2))
t.data.materials.append(MAT["dark"])

for k, off in ((0, math.radians(48)), (1, math.radians(-48))):
    a = phi + off
    cylinder(f"screw{k}", d * 0.075, d * 0.05, (rr * math.cos(a), rr * math.sin(a), (sz0 + sz1) / 2), (0, math.pi / 2, a), MAT["dark"])

# rotating face ring with stepped seat shoulder, elastomer behind it
fz0 = head_len - face_t
lathe("rot_face", ring_profile(face_in, face_out, fz0, head_len, d * 0.025), MAT["rot"] or MAT["steel"])
lathe("face_holder", ring_profile(face_out * 0.97, face_out * 1.08, fz0 - d * 0.02, fz0 + face_t * 0.6, d * 0.02), MAT["steel"])
torus("sec_seal", (face_in + face_out) / 2, d * 0.07, fz0 - d * 0.03, MAT["sec"])

# ---------------- stationary seat (separate part, tilted in front) ----------------
seat_t = d * 0.32
seat_parts = [
    lathe("seat", ring_profile(face_in * 0.98, face_out * 1.0, 0, seat_t, d * 0.025), MAT["sta"] or MAT["steel"]),
    lathe("seat_cup", ring_profile(face_out * 1.0, seat_out, -d * 0.02, seat_t * 0.8, d * 0.02), MAT["sec"]),
]

# arrange: head axis angled toward the camera, seat lying flat in front, working face up
FLOOR = -(R * 2.05 + d * 0.01)
seat_objs = seat_parts
head_objs = [o for o in bpy.data.objects if o.type in ("MESH", "CURVE", "FONT") and o not in seat_objs]
pivot_h = bpy.data.objects.new("head_pivot", None)
scene.collection.objects.link(pivot_h)
for o in head_objs:
    o.parent = pivot_h
pivot_h.matrix_world = HEAD_ROT @ Matrix.Translation((0, 0, -head_len / 2))
pivot_s = bpy.data.objects.new("seat_pivot", None)
scene.collection.objects.link(pivot_s)
for o in seat_objs:
    o.parent = pivot_s
pivot_s.matrix_world = Matrix.Translation((head_len * 0.36, -(R * 3.3), FLOOR + d * 0.02))

# ---------------- camera, light, world ----------------
cam = bpy.data.cameras.new("cam")
cam.lens = 85
cam.sensor_width = 36
cam.clip_start = 1
cam.clip_end = 100000
co = bpy.data.objects.new("cam", cam)
scene.collection.objects.link(co)
scene.camera = co
dist = d * 12.0
target = Vector((head_len * 0.08, -d * 0.7, -d * 0.2))
co.location = target + CAM_DIR * dist
co.rotation_euler = (-CAM_DIR).to_track_quat("-Z", "Y").to_euler()

world = bpy.data.worlds.new("studio")
scene.world = world
world.use_nodes = True
nt = world.node_tree
bg = nt.nodes["Background"]
tex = nt.nodes.new("ShaderNodeTexGradient")
coord = nt.nodes.new("ShaderNodeTexCoord")
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (0.05, 0.055, 0.07, 1)
ramp.color_ramp.elements[0].position = 0.15
ramp.color_ramp.elements[1].position = 0.7
ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
nt.links.new(coord.outputs["Generated"], tex.inputs["Vector"])
nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = 0.65


def area(name, loc, size, energy, tgt=Vector((0, 0, 0))):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    o = bpy.data.objects.new(name, l)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (tgt - o.location).to_track_quat("-Z", "Y").to_euler()




def panel(name, loc, size, strength, color=(1, 1, 1)):
    """Emissive softbox visible to reflections only: gives metals bright and dark bands to mirror."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[1], 1)
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt2 = m.node_tree
    for n in list(nt2.nodes):
        nt2.nodes.remove(n)
    em = nt2.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    out = nt2.nodes.new("ShaderNodeOutputMaterial")
    nt2.links.new(em.outputs["Emission"], out.inputs["Surface"])
    o.data.materials.append(m)
    o.visible_camera = False
    o.visible_shadow = False
    return o


S = d * 4
area("key", (-S * 1.2, -S * 1.4, S * 1.3), S * 2.2, 90000 * (d / 20) ** 2)
area("fill", (S * 1.6, -S * 0.9, S * 0.5), S * 2.5, 40000 * (d / 20) ** 2)
area("rim", (S * 0.2, S * 1.6, S * 1.0), S * 2.0, 60000 * (d / 20) ** 2)
area("top", (0, -S * 0.2, S * 2.2), S * 3.0, 30000 * (d / 20) ** 2)
D = d * 7
panel("sb_left", (-D, -D * 0.6, D * 0.2), (D * 0.5, D * 1.6), 9)
panel("sb_right", (D, -D * 0.9, D * 0.3), (D * 0.35, D * 1.4), 7)
panel("sb_top", (0, -D * 0.3, D * 1.2), (D * 1.6, D * 0.6), 6)
panel("sb_front", (D * 0.2, -D * 1.3, -D * 0.1), (D * 1.4, D * 0.3), 3)
panel("sb_strip", (-D * 0.4, -D * 0.5, -D * 0.9), (D * 1.2, D * 0.25), 2.2)


# ---------------- render ----------------
scene.render.engine = "CYCLES"
cy = scene.cycles
cy.samples = int(spec.get("samples", 64))
cy.use_adaptive_sampling = True
cy.use_denoising = True
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = True
    cy.device = "GPU"
except Exception as e:
    print("GPU unavailable, CPU render:", e)
scene.render.film_transparent = True
scene.render.resolution_x = res
scene.render.resolution_y = res
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -0.45
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = spec["out"]
if spec.get("save_blend"):
    bpy.ops.wm.save_as_mainfile(filepath=spec["save_blend"])
bpy.ops.render.render(write_still=True)
print("DEVICE", cy.device)
print("RENDERED", spec["out"])
