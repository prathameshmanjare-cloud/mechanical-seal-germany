"""Typ 13 / 13N product photos: our own ray-traced model, one cutout per material combination.

  blender -b -P blender/type13_photo.py -- [--res 2400] [--samples 160] [--only CAR-CER-NBR]

Multi-spring, rotating, as the article master describes the series. Envelope dimensions are the D20
article (d1=20, d3=34, d7=35, l3=27.5, l4=10); internal details are illustrative until drawings arrive.
"""
import bpy, bmesh, json, math, sys
from pathlib import Path
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "00_sources/seal_photos/type13-render"
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda k, dflt: argv[argv.index(k) + 1] if k in argv else dflt
RES, SAMPLES, ONLY = int(opt("--res", 2400)), int(opt("--samples", 160)), opt("--only", None)
LOOK = json.load(open(ROOT / "02_models/materials.json"))
COMBOS = ["CAR-CER-NBR", "CAR-SiC-FKM", "SiC-SiC-FKM", "TC-TC-EPDM"]


def lin(h):
    c = [int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


def material(name, base, metallic=0.0, rough=0.4, coat=0.0, grain=0.0, bump=0.0, brushed=False):
    """Principled surface with fine noise in roughness and normals, so nothing looks perfectly CG-smooth.
    brushed=True stretches the noise around the part axis, like a turned finish."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(base)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    if not grain and not bump:
        return m
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    mapping.inputs["Scale"].default_value = (0.12, 0.12, 14.0) if brushed else (5.0, 5.0, 5.0)
    noise.inputs["Scale"].default_value = 1.0
    noise.inputs["Detail"].default_value = 3.0
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    if grain:
        r = nt.nodes.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.3, 0.7
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = max(0.02, rough - grain), rough + grain
        nt.links.new(noise.outputs["Fac"], r.inputs["Value"])
        nt.links.new(r.outputs["Result"], b.inputs["Roughness"])
    if bump:
        bn = nt.nodes.new("ShaderNodeBump")
        bn.inputs["Strength"].default_value = bump
        bn.inputs["Distance"].default_value = 0.05
        nt.links.new(noise.outputs["Fac"], bn.inputs["Height"])
        nt.links.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def link(name, me, mat):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    return ob


def lathe(name, profile, mat, parent, bevel=0.22, n=192):
    """Revolve a closed (r, z) polygon; a small bevel gives every edge a machined highlight."""
    bm = bmesh.new()
    loops = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for r, z in profile] for i in range(n)]
    for i in range(n):
        a, b = loops[i], loops[(i + 1) % n]
        for k in range(len(profile)):
            j = (k + 1) % len(profile)
            bm.faces.new((a[k], b[k], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(35))
    ob = link(name, me, mat)
    ob.parent = parent
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
        mod.harden_normals = True
    return ob


def ring(name, r_in, r_out, z0, z1, mat, parent, **kw):
    return lathe(name, [(r_in, z0), (r_out, z0), (r_out, z1), (r_in, z1)], mat, parent, **kw)


def torus(name, R, r, z, mat, parent):
    profile = [(R + r * math.cos(t), z + r * math.sin(t)) for t in (2 * math.pi * i / 40 for i in range(40))]
    return lathe(name, profile, mat, parent, bevel=0)


def coil(name, at, radius, wire, z0, z1, turns, mat, parent):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", wire, 6, True
    sp = cu.splines.new("POLY")
    n = int(turns * 48)
    sp.points.add(n)
    for i in range(n + 1):
        t = i / n
        a = 2 * math.pi * turns * t
        sp.points[i].co = (at[0] + radius * math.cos(a), at[1] + radius * math.sin(a), z0 + wire * 0.5 + (z1 - z0 - wire) * t, 1)
    ob = link(name, cu, mat)
    ob.parent = parent


def pivot(name, matrix):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.matrix_world = matrix
    return e


def cut(target, cutter):
    mod = target.modifiers.new("cut", "BOOLEAN")
    mod.operation, mod.object, mod.solver = "DIFFERENCE", cutter, "EXACT"
    cutter.hide_render = True
    cutter.hide_viewport = True


def cylinder(name, r, depth, matrix, mat, parent, vertices=48):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=vertices, radius1=r, radius2=r, depth=depth)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(name, me, mat)
    ob.parent = parent
    ob.matrix_parent_inverse = Matrix()
    ob.matrix_basis = matrix
    return ob


def radial(angle, r, z):
    """Matrix placing a local +Z axis radially outward at this angle."""
    out = Vector((math.cos(angle), math.sin(angle), 0))
    return Matrix.Translation(out * r + Vector((0, 0, z))) @ out.to_track_quat("Z", "Y").to_matrix().to_4x4()


CAM_ELEV = math.radians(17)
CAM_DIR = Vector((0, -math.cos(CAM_ELEV), math.sin(CAM_ELEV)))
FLOOR = -17.6


def axis_matrix(direction, at):
    return Matrix.Translation(at) @ Vector(direction).normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()


def contact_shadow(name, at, size, opacity=0.34):
    """Elliptical falloff under a part. A real shadow catcher left a grey box on the white layout."""
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=1, fill_type="NGON", location=(at[0], at[1], FLOOR))
    o = bpy.context.active_object
    o.name, o.scale = name, (size[0], size[1], 1)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    coord = nt.nodes.new("ShaderNodeTexCoord")
    dist = nt.nodes.new("ShaderNodeVectorMath")
    dist.operation = "LENGTH"
    fade = nt.nodes.new("ShaderNodeMapRange")
    fade.interpolation_type = "SMOOTHERSTEP"
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = 0.0, 1.0
    fade.inputs["To Min"].default_value, fade.inputs["To Max"].default_value = opacity, 0.0
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    black = nt.nodes.new("ShaderNodeEmission")
    black.inputs["Color"].default_value = (0, 0, 0, 1)
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(coord.outputs["Object"], dist.inputs[0])
    nt.links.new(dist.outputs["Value"], fade.inputs["Value"])
    nt.links.new(fade.outputs["Result"], mix.inputs["Fac"])
    nt.links.new(clear.outputs["BSDF"], mix.inputs[1])
    nt.links.new(black.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    o.data.materials.append(m)
    o.visible_diffuse = o.visible_glossy = o.visible_shadow = o.visible_transmission = False


def build(combo):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    rot_code, sta_code, sec_code = combo.upper().split("-")

    steel = material("steel", "#c6c8cc", 1.0, 0.27, grain=0.09, bump=0.10, brushed=True)
    polished = material("spring_wire", "#d3d5d8", 1.0, 0.16, grain=0.05)
    dark = material("recess", "#24262a", 1.0, 0.5)

    def face(code, name):
        s = LOOK["faces"][code]
        return material(name, s["base"], s["metallic"], s["roughness"], s["coat"], grain=0.03, bump=0.04 if code == "CAR" else 0.0)

    e = LOOK["elastomers"][sec_code]
    rubber = material("elastomer", e["base"], 0.0, e["roughness"] * 0.7, grain=0.08, bump=0.18)

    # ---- rotating unit: local Z is the shaft axis, working face at +Z ----
    d = Vector((math.sin(math.radians(56)), -math.cos(math.radians(56)), 0))
    head = pivot("head", axis_matrix(d, (-19, 0, 0)) @ Matrix.Translation((0, 0, -13.75)))
    # Turn the unit about its own axis so engraving and drive screw face the camera.
    local = head.matrix_world.to_3x3().inverted() @ CAM_DIR
    phi = math.atan2(local.y, local.x)

    collar = ring("drive_collar", 10.4, 17.0, 0.0, 8.2, steel, head, bevel=0.45)
    for k, off in enumerate((-0.95, 0.95)):
        a = phi + off
        cut(collar, cylinder(f"tap{k}", 1.9, 4.0, radial(a, 17.0, 4.1), dark, head))
        screw = cylinder(f"screw{k}", 1.65, 2.2, radial(a, 15.4, 4.1), steel, head)
        cut(screw, cylinder(f"socket{k}", 0.85, 2.0, radial(a, 16.5, 4.1), dark, head, vertices=6))

    ring("sleeve", 10.4, 11.4, 8.0, 17.0, steel, head)
    for i in range(10):
        a = phi + math.radians(18) + 2 * math.pi * i / 10
        coil(f"spring{i}", (13.9 * math.cos(a), 13.9 * math.sin(a)), 2.05, 0.42, 8.0, 15.9, 4.6, polished, head)

    ring("pusher", 10.6, 17.0, 15.8, 19.8, steel, head, bevel=0.4)
    # Two drive tongues from the collar into notches of the pusher ring.
    for k, off in enumerate((0.0, math.pi)):
        a = phi + off
        tongue = bpy.data.meshes.new(f"tongue{k}")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(1.1, 3.4, 11.6), verts=bm.verts)
        bm.to_mesh(tongue)
        bm.free()
        ob = link(f"tongue{k}", tongue, steel)
        ob.parent = head
        ob.matrix_basis = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((16.65, 0, 13.4))
        ob.modifiers.new("bevel", "BEVEL").width = 0.3

    torus("o_ring", 12.3, 1.45, 20.9, rubber, head)
    lathe("rot_face", [(10.9, 21.2), (15.9, 21.2), (15.9, 24.0), (14.3, 24.6), (14.3, 27.5), (10.9, 27.5)], face(rot_code, "rot_face"), head, bevel=0.25)

    text = bpy.data.curves.new("mark", "FONT")
    text.body, text.size, text.align_x, text.align_y, text.extrude = "SAP Parts", 2.5, "CENTER", "CENTER", 0.01
    mark = link("mark", text, dark)
    n_vec = Vector((math.cos(phi), math.sin(phi), 0))
    x_axis = Vector((0, 0, 1)).cross(n_vec)  # reads around the collar
    mark.parent = head
    mark.matrix_basis = Matrix((x_axis, Vector((0, 0, 1)), n_vec)).transposed().to_4x4()
    mark.matrix_basis.translation = n_vec * 17.03 + Vector((0, 0, 4.1))
    # Wrap the lettering onto the cylinder.
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    mark.select_set(True)
    bpy.context.view_layer.objects.active = mark
    bpy.ops.object.convert(target="MESH")
    for v in mark.data.vertices:
        a = v.co.x / 17.03
        v.co.x, v.co.z = 17.03 * math.sin(a), v.co.z - 17.03 * (1 - math.cos(a))

    # ---- stationary seat ----
    s = Vector((-math.sin(math.radians(44)), -math.cos(math.radians(44)), 0))
    seat = pivot("seat", axis_matrix(s, (24, -1, 0)) @ Matrix.Translation((0, 0, -5)))
    lathe("seat_ring", [(11.0, 0), (15.7, 0), (15.7, 4.6), (14.7, 4.6), (14.7, 7.8), (15.7, 7.8), (15.7, 10), (11.0, 10)],
          face(sta_code, "sta_face"), seat, bevel=0.45)
    torus("seat_o_ring", 15.8, 1.7, 6.2, rubber, seat)

    # ---- camera ----
    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.sensor_width, cam.clip_end = 135, 36, 5000
    co = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(co)
    scene.camera = co
    target = Vector((2, 0, -1))
    co.location = target + CAM_DIR * 340
    co.rotation_euler = (-CAM_DIR).to_track_quat("-Z", "Y").to_euler()

    # ---- white studio: soft contact shadows, soft key, strips for metal reflections ----
    contact_shadow("shadow_head", (-19, 0), (27, 17))
    contact_shadow("shadow_seat", (24, -1), (20, 13))

    world = bpy.data.worlds.new("studio")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.22, 0.23, 0.25, 1)
    el[1].position, el[1].color = 0.18, (0.75, 0.76, 0.78, 1)
    mid = ramp.color_ramp.elements.new(0.45)
    mid.color = (0.32, 0.33, 0.35, 1)
    top = ramp.color_ramp.elements.new(0.9)
    top.color = (1, 1, 1, 1)
    nt.links.new(coord.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.85

    def softbox(name, loc, size, strength):
        light = bpy.data.lights.new(name, "AREA")
        light.shape, light.size, light.size_y = "RECTANGLE", size[0], size[1]
        light.energy = strength
        o = bpy.data.objects.new(name, light)
        scene.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    softbox("key", (-90, -110, 120), (110, 110), 260000)
    softbox("strip_right", (140, -50, 30), (16, 150), 90000)
    softbox("strip_left", (-150, -20, 10), (26, 130), 70000)
    softbox("rim", (30, 110, 90), (130, 40), 120000)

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
    r.resolution_x, r.resolution_y = RES, int(RES * 0.62)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.25
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    r.filepath = str(OUT / f"{combo}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", r.filepath)


for c in COMBOS:
    if not ONLY or ONLY == c:
        build(c)
