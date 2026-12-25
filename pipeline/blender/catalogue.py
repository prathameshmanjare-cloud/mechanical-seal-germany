"""Catalogue pictures of every seal type: our own ray-traced models, laid on a table like a product photograph.

  blender -b -P blender/catalogue.py -- --out DIR [--only multi-CAR-CER-NBR,metal_bellows] [--res 1600] [--samples 96]

Writes <scene>.png (parts and shadow) and <scene>.mask.png (parts only); src/catalogue-images.mjs turns them into site images.
Constructions are generic examples of each design, not a copy of any manufacturer's product, and not to scale.
"""
import bpy, bmesh, math, sys, random
from pathlib import Path
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda k, dflt: argv[argv.index(k) + 1] if k in argv else dflt
RES, SAMPLES = int(opt("--res", 1600)), int(opt("--samples", 96))
OUT = Path(opt("--out", "03_working/catalogue"))
ONLY = [x for x in opt("--only", "").split(",") if x]
# The ground the parts stand on. Without a room: transparent picture with shadow. With one, the ground is rendered for
# real, so the metal mirrors its colour and the ground mirrors the metal; NAME.empty.png is the bare ground for
# src/catalogue-images.mjs to divide by. Linear colour, roughness, reflectivity, picture height / width, margin.
ROOMS = {
    "light": ((0.80, 0.81, 0.83), 0.17, 0.5, 762 / 1203, 0.09),
    "navy": ((0.003, 0.028, 0.12), 0.20, 0.28, 0.75, 0.14),
    "yellow": ((0.95, 0.52, 0.004), 0.24, 0.28, 0.60, 0.13),
}
ROOM = opt("--room", "")
TAU = 2 * math.pi
MAT = {}


# ---------------------------------------------------------------- materials
def lin(h):
    c = [int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], 1.0)


def mat(name, base, metallic=0.0, rough=0.4, lapped=None, turned=0.0, grain=0.0, grain_scale=3.0, sss=0.0, smudge=0.05, aniso=0.0):
    """turned: strength of the concentric tool marks. lapped: roughness of flat end faces. grain: fine surface texture."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(base)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Subsurface Radius"].default_value = (1.2, 1.0, 0.8)
    if aniso:
        b.inputs["Anisotropic"].default_value = aniso
        t = N.new("ShaderNodeTangent")
        t.direction_type, t.axis = "RADIAL", "Z"
        L.new(t.outputs[0], b.inputs["Tangent"])
    co = N.new("ShaderNodeTexCoord")

    def noise(vec, scale, detail=2.0):
        n = N.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
        L.new(vec, n.inputs["Vector"])
        return n.outputs["Fac"]

    def ramp(fac, lo, hi):
        r = N.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.3, 0.7
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = lo, hi
        L.new(fac, r.inputs["Value"])
        return r.outputs["Result"]

    # Uneven sheen: wiped with a cloth, handled, never perfectly even.
    r = ramp(noise(co.outputs["Object"], 0.11, 4.0), max(0.02, rough - smudge), rough + smudge)
    if lapped is not None:
        sep = N.new("ShaderNodeSeparateXYZ")
        L.new(co.outputs["Normal"], sep.inputs[0])
        g = N.new("ShaderNodeMath")
        g.operation, g.inputs[1].default_value = "GREATER_THAN", 0.995
        L.new(sep.outputs["Z"], g.inputs[0])
        mix = N.new("ShaderNodeMix")
        L.new(g.outputs[0], mix.inputs[0])
        L.new(r, mix.inputs[2])
        mix.inputs[3].default_value = lapped
        r = mix.outputs[0]
    L.new(r, b.inputs["Roughness"])

    height = None
    if turned:
        xyz = N.new("ShaderNodeSeparateXYZ")
        L.new(co.outputs["Object"], xyz.inputs[0])
        flat = N.new("ShaderNodeVectorMath")
        flat.operation, flat.inputs[1].default_value = "MULTIPLY", (1, 1, 0)
        L.new(co.outputs["Object"], flat.inputs[0])
        rad = N.new("ShaderNodeVectorMath")
        rad.operation = "LENGTH"
        L.new(flat.outputs[0], rad.inputs[0])
        comb = N.new("ShaderNodeCombineXYZ")
        L.new(rad.outputs["Value"], comb.inputs[0])
        L.new(xyz.outputs["Z"], comb.inputs[1])
        height = noise(comb.outputs[0], 3.2, 3.0)
        strength = turned
    elif grain:
        height, strength = noise(co.outputs["Object"], grain_scale, 3.0), grain
    if height is not None:
        bn = N.new("ShaderNodeBump")
        bn.inputs["Strength"].default_value, bn.inputs["Distance"].default_value = strength, 0.03
        L.new(height, bn.inputs["Height"])
        L.new(bn.outputs["Normal"], b.inputs["Normal"])
    MAT[name] = m
    return m


def materials():
    MAT.clear()
    mat("steel", "#d6d4d0", 1.0, 0.24, turned=0.32, aniso=0.45)
    mat("polished", "#dcdad6", 1.0, 0.10, turned=0.06, smudge=0.04)
    mat("cast", "#cfcdc9", 1.0, 0.34, grain=0.10, grain_scale=2.0)
    mat("wire", "#d2d0cc", 1.0, 0.17, grain=0.08, grain_scale=1.2)
    mat("screw", "#a9a7a3", 1.0, 0.30, grain=0.1)
    mat("dark", "#1b1b1c", 0.6, 0.5)
    mat("mark", "#4c4b4a", 0.4, 0.55)
    mat("CAR", "#1c1c1e", 0.0, 0.46, lapped=0.20, grain=0.22, grain_scale=5.0)
    mat("SIC", "#303236", 0.05, 0.34, lapped=0.07, grain=0.08, grain_scale=6.0)
    mat("CER", "#f6f0e2", 0.0, 0.28, lapped=0.10, smudge=0.03)
    mat("TC", "#8d8b88", 1.0, 0.27, lapped=0.09, turned=0.12)
    mat("rubber", "#0f0f10", 0.0, 0.48, grain=0.35, grain_scale=2.6, smudge=0.10)
    mat("ptfe", "#f1efe8", 0.0, 0.40, turned=0.10, smudge=0.03)


# ---------------------------------------------------------------- geometry
def link(name, me, material, parent):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(MAT[material])
    ob.parent = parent
    return ob


def lathe(p, profile, material, bevel=0.3, n=224):
    """Revolve a closed (r, z) outline about the part axis; edges get a small machined chamfer."""
    bm = bmesh.new()
    loops = [[bm.verts.new((r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z)) for r, z in profile] for i in range(n)]
    for i in range(n):
        a, b = loops[i], loops[(i + 1) % n]
        for k in range(len(profile)):
            j = (k + 1) % len(profile)
            bm.faces.new((a[k], b[k], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("lathe")
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    ob = link("lathe", me, material, p)
    ob["bevel"] = bevel
    return ob


def ring(p, r0, r1, z0, z1, material, **kw):
    return lathe(p, [(r0, z0), (r1, z0), (r1, z1), (r0, z1)], material, **kw)


def oring(p, R, r, z, material="rubber"):
    return lathe(p, [(R + r * math.cos(TAU * i / 28), z + r * math.sin(TAU * i / 28)) for i in range(28)], material, bevel=0)


def tube(p, pts, r, material):
    cu = bpy.data.curves.new("wire", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 6, True
    s = cu.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for q, c in zip(s.points, pts):
        q.co = (*c, 1)
    s.use_smooth = True
    return link("wire", cu, material, p)


def coil(p, r0, r1, wire, z0, z1, turns, material="wire", at=(0, 0), phase=0.0, flat=0.7):
    """Compression spring with closed end coils."""
    n = int(turns * 64)
    f = flat / turns
    pts = []
    for i in range(n + 1):
        t = i / n
        a = phase + turns * TAU * t
        rise = min(1, max(0, (t - f) / (1 - 2 * f)))
        rise = rise * rise * (3 - 2 * rise) * 0.25 + rise * 0.75
        r = r0 + (r1 - r0) * t
        pts.append((at[0] + r * math.cos(a), at[1] + r * math.sin(a), z0 + wire + (z1 - z0 - 2 * wire) * rise))
    return tube(p, pts, wire, material)


def wave(p, r0, r1, z0, z1, layers, th=0.45, waves=4):
    step = (z1 - z0) / layers
    n = 288
    for l in range(layers):
        bm = bmesh.new()
        rows = []
        for i in range(n):
            a = TAU * i / n
            z = z0 + step * (l + 0.5) + (step - th) / 2 * math.sin(waves * a + l * math.pi)
            rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z + s * th / 2)) for r, s in ((r0, -1), (r1, -1), (r1, 1), (r0, 1))])
        for i in range(n):
            a, b = rows[i], rows[(i + 1) % n]
            for k in range(4):
                bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new("wave")
        bm.to_mesh(me)
        bm.free()
        for f in me.polygons:
            f.use_smooth = True
        link("wave", me, "wire", p)["bevel"] = 0.08


def radial(a, r, z):
    out = Vector((math.cos(a), math.sin(a), 0))
    return Matrix.Translation(out * r + Vector((0, 0, z))) @ out.to_track_quat("Z", "Y").to_matrix().to_4x4()


def axial(a, r, z):
    return Matrix.Translation((r * math.cos(a), r * math.sin(a), z)) @ Matrix.Rotation(a, 4, "Z")


def solid(p, matrix, material, r=None, depth=1, sides=40, size=None, bevel=0.15):
    """Cylinder (r, depth, sides) or box (size), centred on the matrix."""
    bm = bmesh.new()
    if size:
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    else:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r, depth=depth)
    me = bpy.data.meshes.new("solid")
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    ob = link("solid", me, material, p)
    ob.matrix_basis = matrix
    ob["bevel"] = bevel
    return ob


def cut(target, cutter):
    m = target.modifiers.new("cut", "BOOLEAN")
    m.operation, m.object, m.solver = "DIFFERENCE", cutter, "EXACT"
    cutter.hide_render = True
    cutter["cutter"] = True


def set_screw(p, body, a, r, z, size=1.7):
    cut(body, solid(p, radial(a, r, z), "dark", r=size, depth=size * 3, bevel=0))
    s = solid(p, radial(a, r - size * 1.05, z), "screw", r=size * 0.93, depth=size * 1.1, bevel=0.12)
    cut(s, solid(p, radial(a, r - size * 0.5, z), "dark", r=size * 0.52, depth=size * 1.5, sides=6, bevel=0))


def cap_screw(p, a, r, z, size=2.4):
    s = solid(p, axial(a, r, z + size * 0.5), "screw", r=size, depth=size, bevel=0.2)
    cut(s, solid(p, axial(a, r, z + size), "dark", r=size * 0.55, depth=size * 1.3, sides=6, bevel=0))


def marking(p, r, z, text, size, a):
    """Small laser marking wrapped onto the outside diameter."""
    cu = bpy.data.curves.new("mark", "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = text, size, "CENTER", "CENTER", 0.004
    ob = bpy.data.objects.new("tmp", cu)
    bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    for v in me.vertices:
        t = a + v.co.x / r
        v.co = ((r + 0.015 + v.co.z) * math.cos(t), (r + 0.015 + v.co.z) * math.sin(t), z + v.co.y)
    me.materials.clear()
    link("mark", me, "mark", p)


# ---------------------------------------------------------------- seals
# Every builder stacks along +Z with the sealing face on top and returns (length, largest radius).
R1, R3 = 14.0, 22.0


def nose(p, face, z, h=8.0, r=R3 - 1.2):
    lathe(p, [(R1 + 0.9, z), (r, z), (r, z + h * 0.45), (r - 2.0, z + h * 0.58), (r - 2.0, z + h), (R1 + 0.9, z + h)], face, bevel=0.28)
    return z + h


def head_shell(p, z0, z1, a, slots=4):
    """Turned retainer that carries the face; slots show the drive notches."""
    s = lathe(p, [(R1 + 0.5, z0), (R3 - 1.0, z0), (R3 - 1.0, z0 + 1.6), (R3, z0 + 2.2), (R3, z1), (R3 - 2.4, z1), (R3 - 2.4, z1 - 3.4), (R1 + 0.5, z1 - 3.4)], "steel", bevel=0.35)
    for i in range(slots):
        cut(s, solid(p, axial(a + 0.42 + TAU * i / slots, R3, z1), "dark", size=(5, 3.6, 5.2), bevel=0))
    return s


def unit(p, kind, face, a):
    if kind in ("single", "cylindrical", "conical"):
        wire, turns, h = {"single": (1.6, 4.0, 23), "cylindrical": (1.05, 8.2, 26), "conical": (1.25, 5.6, 21)}[kind]
        z = 0
        if kind == "single":
            c = ring(p, R1 + 0.4, R3 - 0.2, 0, 6.5, "steel", bevel=0.45)
            set_screw(p, c, a - 0.55, R3 - 0.2, 3.3)
            set_screw(p, c, a + 1.5, R3 - 0.2, 3.3)
            z = 6.5
        r_back, r_top = (R3 + 2.6, R3 - 3.6) if kind == "conical" else (R3 - 2.4, R3 - 2.4)
        coil(p, r_back, r_top, wire, z, z + h, turns, phase=a + 0.5)
        z += h - 0.2
        s = head_shell(p, z, z + 11.5, a)
        marking(p, R3, z + 5.0, "SAP Parts", 2.5, a)
        set_screw(p, s, a - 1.05, R3, z + 5.2, 1.4)
        oring(p, R3 - 3.4, 1.35, z + 10.6)
        return nose(p, face, z + 9.8, 9.2), (R3 + 3.9 if kind == "conical" else R3)
    if kind == "multi":
        c = ring(p, R1 + 0.4, R3, 0, 9.5, "steel", bevel=0.45)
        set_screw(p, c, a - 0.75, R3, 4.8)
        set_screw(p, c, a + 0.75, R3, 4.8)
        marking(p, R3, 4.8, "SAP Parts", 2.7, a)
        ring(p, R1 + 0.4, R1 + 1.8, 9, 21, "steel")
        for i in range(12):
            t = a + TAU * (i + 0.5) / 12
            coil(p, 1.95, 1.95, 0.38, 9.2, 18.6, 7, at=((R3 - 3.0) * math.cos(t), (R3 - 3.0) * math.sin(t)), phase=i * 1.7)
        q = ring(p, R1 + 0.5, R3, 18.4, 24, "steel", bevel=0.4)
        for i in range(3):
            t = a + 0.26 + TAU * i / 3
            cut(q, solid(p, axial(t, R3, 21), "dark", size=(3.4, 4.0, 8), bevel=0))
            solid(p, axial(t, R3 - 1.0, 14.5), "steel", size=(1.6, 3.5, 13), bevel=0.25)
        oring(p, R3 - 3.6, 1.6, 25.0)
        return nose(p, face, 25.4, 8.6), R3
    if kind == "wave":
        c = ring(p, R1 + 0.4, R3, 0, 10, "steel", bevel=0.45)
        set_screw(p, c, a - 0.8, R3, 5)
        set_screw(p, c, a + 0.8, R3, 5)
        marking(p, R3, 5, "SAP Parts", 2.7, a)
        ring(p, R1 + 0.4, R1 + 1.8, 9, 21, "steel")
        wave(p, R3 - 5.2, R3 - 0.6, 10.1, 19.1, 4)
        ring(p, R1 + 0.5, R3, 19.2, 25, "steel", bevel=0.4)
        oring(p, R3 - 3.6, 1.6, 26.0)
        return nose(p, face, 26.4, 8.6), R3
    if kind == "rubber":
        # Moulded bellows: tail on the shaft, fold, and the cup that holds the face; one spring around it.
        lathe(p, [(R1, 0), (18.4, 0), (18.4, 7), (17.4, 8.4), (16.6, 11), (17.2, 13.4), (18.6, 15.4), (18.8, 17.6), (17.0, 19.8), (17.2, 21.5), (21.0, 23.5), (21.0, 32), (R1 + 1, 32), (R1 + 1, 12), (R1, 10)], "rubber", bevel=0.5)
        lathe(p, [(18.3, -0.2), (22.4, -0.2), (22.4, 1.2), (19.6, 1.2), (19.6, 7.2), (18.3, 7.2)], "steel", bevel=0.25)
        coil(p, 20.6, 20.6, 1.15, 1.2, 23.2, 5.0, phase=a + 1.0)
        cup = lathe(p, [(20.4, 22.8), (22.6, 22.8), (22.6, 31.4), (21.0, 31.4), (21.0, 24), (20.4, 24)], "steel", bevel=0.3)
        for i in range(3):
            cut(cup, solid(p, axial(a + 0.5 + TAU * i / 3, 22.4, 31.6), "dark", size=(5, 4.6, 5), bevel=0))
        marking(p, 22.6, 27, "SAP Parts", 2.4, a)
        lathe(p, [(R1 + 1.4, 29), (19.6, 29), (19.6, 34.6), (18.4, 35.4), (18.4, 38.5), (R1 + 1.4, 38.5)], face, bevel=0.28)
        return 38.5, 22.6
    if kind == "metal":
        c = lathe(p, [(R1 + 0.4, 0), (R3, 0), (R3, 10), (R3 - 1.6, 11), (R3 - 1.6, 12.5), (R1 + 0.4, 12.5)], "steel", bevel=0.4)
        set_screw(p, c, a - 0.62, R3, 5)
        set_screw(p, c, a + 0.62, R3, 5)
        marking(p, R3, 5, "SAP Parts", 2.5, a)
        n, pitch, z = 11, 1.5, 12.5
        pts = [(R1 + 0.6, z)]
        for i in range(n):
            zc = z + pitch * (i + 0.5)
            pts += [(16.4, zc - 0.62), (R3 - 1.1, zc - 0.26), (R3 - 0.75, zc), (R3 - 1.1, zc + 0.26), (16.4, zc + 0.62)]
        z += n * pitch
        pts += [(R1 + 0.6, z)]
        lathe(p, pts, "polished", bevel=0)
        lathe(p, [(R1 + 0.6, z), (R3 - 1.6, z), (R3 - 1.6, z + 1.6), (R3, z + 2.4), (R3, z + 9), (19.4, z + 9), (19.4, z + 5), (R1 + 0.6, z + 5)], "steel", bevel=0.35)
        ring(p, R1 + 1.6, 19.4, z + 5, z + 12.5, face, bevel=0.3)
        return z + 12.5, R3
    if kind == "ptfe":
        c = ring(p, R1 + 4.2, R3 + 1.5, 0, 7.5, "steel", bevel=0.4)
        cut(c, solid(p, axial(a + 0.9, R3 - 1, 4), "dark", size=(12, 1.5, 12), bevel=0))
        set_screw(p, c, a + 0.62, R3 + 1.5, 3.8, 1.7)
        marking(p, R3 + 1.5, 3.8, "SAP Parts", 2.4, a - 0.1)
        pts = [(R1, -1.5), (R1 + 4.1, -1.5), (R1 + 4.1, 8.5)]
        for i in range(4):
            zc = 11 + i * 4.3
            pts += [(R3 - 0.6, zc - 1.35), (R3 + 0.2, zc - 0.7), (R3 + 0.2, zc + 0.7), (R3 - 0.6, zc + 1.35), (R1 + 3.0, zc + 1.7), (R1 + 3.0, zc + 2.5)]
        pts += [(R3 - 0.4, 28), (R3 - 0.4, 36), (R1 + 3.4, 36), (R1 + 3.4, 40), (R1, 40)]
        lathe(p, pts, "ptfe", bevel=0.25)
        ring(p, R3 - 0.4, R3 + 1.6, 28.6, 34.6, "steel", bevel=0.35)
        return 40, R3 + 1.6
    if kind == "hygienic":
        # Closed, crevice-free housing: no spring or thread in contact with the product.
        arc = [(R3 + 0.6 - 3.8 * (1 - math.cos(t)), 20 + 9 * math.sin(t)) for t in (math.pi / 2 * i / 10 for i in range(11))]
        s = lathe(p, [(R1 + 0.4, 0), (R3 - 2.5, 0), (R3 - 1.9, 0.4), (R3 - 1.7, 1.2), (R3 - 1.7, 5), (R3 - 1.2, 7), (R3 + 0.6, 9.5)] + arc + [(R1 + 2, 29)], "polished", bevel=0)
        marking(p, R3 + 0.6, 15, "SAP Parts", 2.5, a)
        for i in range(2):
            cut(s, solid(p, axial(a + 0.55 + math.pi * i, R3 - 2, 0), "dark", size=(9, 4.4, 9), bevel=0))
        oring(p, 17.6, 1.3, 29.2)
        lathe(p, [(R1 + 0.9, 29.4), (18.4, 29.4), (18.4, 36), (R1 + 0.9, 36)], face, bevel=0.35)
        return 36, R3 + 0.6
    if kind == "pressure":
        # Thick-walled balanced unit with covered springs.
        s = lathe(p, [(R1 + 0.4, 0), (R3 + 2, 0), (R3 + 2, 27), (R3, 27), (R3, 21), (R1 + 0.4, 21)], "steel", bevel=0.6)
        for i in range(4):
            set_screw(p, s, a - 0.5 + TAU * i / 4, R3 + 2, 5.5, 2.0)
        for i in range(3):
            cut(s, solid(p, axial(a + 0.62 + TAU * i / 3, R3 + 2, 27), "dark", size=(9, 5, 12), bevel=0))
            solid(p, radial(a + 0.62 + TAU * i / 3, R3 - 0.2, 24.4), "screw", r=1.9, depth=3)
        marking(p, R3 + 2, 14, "SAP Parts", 3.0, a)
        ring(p, R1 + 0.5, R3 - 0.4, 21, 29.5, "steel", bevel=0.4)
        lathe(p, [(R1 + 1, 29), (R3 - 1.6, 29), (R3 - 1.6, 34.5), (R3 - 3.4, 34.5), (R3 - 3.4, 38), (R1 + 1, 38)], face, bevel=0.3)
        return 38, R3 + 2
    raise KeyError(kind)


def seat(p, kind, face, a=0.0):
    """Stationary rings, lapped face up."""
    if kind == "oring":
        lathe(p, [(R1 + 1, 0), (R3 - 0.6, 0), (R3 - 0.6, 3.0), (R3 - 2.0, 3.4), (R3 - 2.0, 6.8), (R3 - 0.6, 7.2), (R3 - 0.6, 10), (R3 - 1.6, 10.8), (R1 + 1, 10.8)], face, bevel=0.3)
        oring(p, R3 - 0.5, 1.75, 5.1)
        return 10.8, R3 + 1.2
    if kind == "cup":
        lathe(p, [(R1 + 1.6, 0), (R3 + 0.6, 0), (R3 + 1.4, 1.2), (R3 + 0.7, 2.4), (R3 + 1.4, 3.6), (R3 + 0.7, 4.8), (R3 + 1.4, 6.0), (R3 + 0.8, 7.6), (R3 - 1.4, 7.6), (R3 - 1.4, 1.6), (R1 + 1.6, 1.6)], "rubber", bevel=0.35)
        lathe(p, [(R1 + 1.2, 1.6), (R3 - 1.4, 1.6), (R3 - 1.4, 8.4), (R3 - 3.0, 9.6), (R1 + 1.2, 9.6)], face, bevel=0.3)
        return 9.6, R3 + 1.4
    if kind == "lshape":
        lathe(p, [(R1 + 1, 0), (R3 - 4.4, 0), (R3 - 4.4, 7), (R3 + 1.6, 7), (R3 + 1.6, 12.5), (R3 + 0.4, 13.6), (R1 + 1, 13.6)], face, bevel=0.35)
        lathe(p, [(R3 - 4.4, 1.0), (R3 - 0.8, 1.0), (R3 - 0.8, 4.6), (R3 + 1.3, 5.0), (R3 + 1.3, 7), (R3 - 4.4, 7)], "rubber", bevel=0.4)
        return 13.6, R3 + 1.6
    if kind == "press":
        lathe(p, [(R1 + 1.6, 0), (R3 + 0.2, 0), (R3 + 0.9, 0.8), (R3 + 0.9, 8), (R3 + 3.6, 8), (R3 + 3.6, 9.4), (R3 - 0.4, 9.4), (R3 - 0.4, 1.4), (R1 + 1.6, 1.4)], "steel", bevel=0.35)
        ring(p, R3 - 1.4, R3 - 0.4, 1.4, 8.8, "rubber", bevel=0.2)
        lathe(p, [(R1 + 1.2, 1.4), (R3 - 1.4, 1.4), (R3 - 1.4, 10), (R3 - 2.6, 11.2), (R1 + 1.2, 11.2)], face, bevel=0.3)
        return 11.2, R3 + 3.6
    if kind == "special":
        s = lathe(p, [(R1 + 1.4, 0), (R3 + 1.5, 0), (R3 + 1.5, 4), (R3 + 6.5, 4), (R3 + 6.5, 9.5), (R3 - 1, 9.5), (R3 - 1, 5), (R1 + 1.4, 5)], "steel", bevel=0.4)
        for i in range(4):
            cut(s, solid(p, axial(a + TAU * i / 4, R3 + 6.5, 7), "dark", r=2.6, depth=14, bevel=0))
        oring(p, R3 + 1.3, 1.5, 2)
        ring(p, R1 + 1.4, R3 - 1.2, 5, 13, face, bevel=0.35)
        return 13, R3 + 6.5
    raise KeyError(kind)


def cartridge(p, a, double=False, face="SIC", stat="CAR"):
    """Pre-assembled unit: sleeve, gland plate with bolt slots and ports, drive collar with setting clips."""
    g0, g1 = (24, 47) if double else (24, 39)
    end = g1 + 20
    rg = 47
    # process side
    ring(p, R1, 17, 0, end, "steel", bevel=0.4)
    ring(p, 17, 27, 0, 7, "steel", bevel=0.5)
    for i in range(12):
        t = TAU * i / 12
        coil(p, 1.9, 1.9, 0.38, 7, 13, 5, at=(23.6 * math.cos(t), 23.6 * math.sin(t)))
    ring(p, 17.2, 27, 13, 16.5, "steel", bevel=0.4)
    ring(p, 17.6, 25.4, 16.5, 21.5, face, bevel=0.3)
    ring(p, 18.0, 25.0, 21.5, 29, stat, bevel=0.3)
    # gland
    zc = (g0 + g1) / 2
    g = lathe(p, [(20, 29), (20, g1), (rg - 5, g1), (rg - 5, g1 - 2.5), (rg, g1 - 2.5), (rg, g0 + 3), (34, g0 + 3), (34, g0), (25.4, g0), (25.4, 29)], "steel", bevel=0.6)
    for i in range(4):
        t = a + math.pi / 4 + i * math.pi / 2
        cut(g, solid(p, axial(t, rg + 1, zc), "dark", size=(12, 9, 60), bevel=0))
        cut(g, solid(p, axial(t, rg - 5, zc), "dark", r=4.5, depth=60, bevel=0))
    oring(p, 31, 1.7, g0 - 0.3)
    ports = [(a + math.pi / 2, zc), (a - math.pi / 2, zc), (a, zc)] if double else [(a + math.pi / 2, zc), (a, zc)]
    for i, (t, z) in enumerate(ports):
        cut(g, solid(p, radial(t, rg, z), "dark", r=4.0, depth=16, bevel=0))
        if i == 0 or double:
            solid(p, radial(t, rg + 0.8, z), "screw", r=5.6, depth=3.6, sides=6, bevel=0.35)
            q = solid(p, radial(t, rg - 2, z), "screw", r=3.8, depth=10)
            cut(q, solid(p, radial(t, rg + 3, z), "dark", r=2.0, depth=6, sides=6, bevel=0))
    if double:
        ring(p, 18.0, 25, g1 - 9, g1 - 2, stat, bevel=0.3)
        ring(p, 17.6, 25.2, g1 - 2, g1 + 3.4, face, bevel=0.3)
        ring(p, 17.2, 26, g1 + 3.4, g1 + 6.6, "steel", bevel=0.35)
        for i in range(8):
            cap_screw(p, a + 0.2 + TAU * i / 8, 33.5, g1, 2.9)
    else:
        ring(p, 17.8, 20, g1 - 4, g1 + 0.6, stat, bevel=0.2)
        for i in range(6):
            cap_screw(p, a + 0.25 + TAU * i / 6, 32.5, g1, 2.9)
    marking(p, rg, zc + 0.4, "SAP Parts", 4.6, a - 0.42)
    # drive collar, screws and setting clips
    c0 = g1 + 8.5
    c = ring(p, 17, 27, c0, c0 + 9, "steel", bevel=0.6)
    for i in range(6):
        set_screw(p, c, a + 0.52 + TAU * i / 6, 27, c0 + 4.5, 1.9)
    for i in range(3):
        t = a + 1.05 + TAU * i / 3
        solid(p, axial(t, 28.2, (g1 + c0 + 7) / 2), "steel", size=(2.2, 8, c0 + 7 - g1), bevel=0.4)
        cap = solid(p, radial(t, 29.8, c0 + 4), "screw", r=2.4, depth=2.4, bevel=0.25)
        cut(cap, solid(p, radial(t, 31, c0 + 4), "dark", r=1.25, depth=2.6, sides=6, bevel=0))
    return end, rg


def slice_group(p, box_matrix, size):
    """Cut a block out of every part of a seal, as in a sectioned display model."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new("block")
    bm.to_mesh(me)
    bm.free()
    block = link("block", me, "dark", p)
    block.matrix_basis = box_matrix
    block.hide_render = True
    block["cutter"] = True
    for o in [o for o in p.children if not o.get("cutter")]:
        if o.type == "CURVE":
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            q = bpy.data.objects.new("wire", me)
            bpy.context.scene.collection.objects.link(q)
            q.parent, q.matrix_basis = p, o.matrix_basis
            bpy.data.objects.remove(o)
            o = q
        cut(o, block)


# ---------------------------------------------------------------- table, camera, light
ELEV = math.radians(23)
CAM_DIR = Vector((0, -math.cos(ELEV), math.sin(ELEV)))


def group():
    e = bpy.data.objects.new("group", None)
    bpy.context.scene.collection.objects.link(e)
    return e


def lying(build, x, y, turn, scale=1.0, phi=None, roll=0.0):
    """Lay a part on its outside diameter, sealing face turned `turn` degrees from the camera to the right.
    build(p, a): a is the angle on the diameter that faces the camera."""
    d = Vector((math.sin(math.radians(turn)), -math.cos(math.radians(turn)), 0))
    rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    local = rot.to_3x3().inverted() @ CAM_DIR
    p = group()
    L, R = build(p, math.atan2(local.y, local.x) + roll)
    p.matrix_world = Matrix.Translation((x, y, R * scale)) @ rot @ Matrix.Scale(scale, 4) @ Matrix.Translation((0, 0, -L / 2))
    return p


def flat(build, x, y, scale=1.0, z=0.0, turn=0.0, tilt=None):
    """Put a part down flat, sealing face up."""
    p = group()
    build(p, math.radians(-90 + turn))
    m = Matrix.Translation((x, y, z)) @ Matrix.Scale(scale, 4)
    if tilt:
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(tilt[0]), 4, tilt[1]) @ Matrix.Scale(scale, 4)
    p.matrix_world = m
    return p


def bevels():
    """Chamfers go last, after the cuts, so every slot and hole gets its own bright edge."""
    for o in bpy.context.scene.objects:
        w = o.get("bevel")
        if w is None or o.get("cutter") or o.type != "MESH":
            continue
        if any(m.type == "BOOLEAN" for m in o.modifiers):
            # Bake the cuts first: shading has to see their edges.
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.clear()
            o.data = me
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me)
            bm.free()
            for f in me.polygons:
                f.use_smooth = True
            w = min(w, 0.28)
        o.data.set_sharp_from_angle(angle=math.radians(30))
        if w:
            m = o.modifiers.new("bevel", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit = w, 3, "ANGLE", math.radians(38)
            m.use_clamp_overlap = True
            # Bake, then mark what is still a hard corner: a chamfer that found no room must not smear the shading.
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.clear()
            o.data = me
            me.set_sharp_from_angle(angle=math.radians(35))
        m = o.modifiers.new("normals", "WEIGHTED_NORMAL")
        m.keep_sharp = True


def frame(aspect, margin=0.045):
    """Target and distance that fit every visible part into the picture."""
    fwd = -CAM_DIR
    right = Vector((1, 0, 0))
    up = right.cross(fwd)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    pts = []
    for o in bpy.context.scene.objects:
        if o.get("cutter") or o.type not in ("MESH", "CURVE"):
            continue
        e = o.evaluated_get(dg)
        me = e.to_mesh()
        mw = o.matrix_world
        pts += [mw @ v.co for v in list(me.vertices)[::3]]
        e.to_mesh_clear()
    c = sum(pts, Vector()) / len(pts)
    dist = 400
    hw = (0.5 - margin) * 36 / 110
    for _ in range(8):
        cam = c + CAM_DIR * dist
        q = [((v - cam).dot(right) / (v - cam).dot(fwd), (v - cam).dot(up) / (v - cam).dot(fwd)) for v in pts]
        x0, x1 = min(a for a, _ in q), max(a for a, _ in q)
        y0, y1 = min(b for _, b in q), max(b for _, b in q)
        c = c + right * (x0 + x1) / 2 * dist + up * (y0 + y1) / 2 * dist
        dist *= max((x1 - x0) / 2 / hw, (y1 - y0) / 2 / (hw * aspect * 0.97))
    return c, dist


def card(name, loc, size, power, target=(0, 0, 12), soft=True, tint=(1, 1, 1)):
    """Light through a diffuser: brightest in the middle, fading to the edge, so reflections have no hard corners."""
    bpy.ops.mesh.primitive_plane_add(size=2)
    o = bpy.context.active_object
    o.name, o.scale, o.location = name, (size[0] / 2, size[1] / 2, 1), loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    co = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(co.outputs["Object"], sep.inputs[0])
    prod = None
    for ax in ("X", "Y"):
        ab = nt.nodes.new("ShaderNodeMath")
        ab.operation = "ABSOLUTE"
        nt.links.new(sep.outputs[ax], ab.inputs[0])
        r = nt.nodes.new("ShaderNodeMapRange")
        r.interpolation_type = "SMOOTHSTEP"
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.35, 1.0
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = 1.0, 0.0
        nt.links.new(ab.outputs[0], r.inputs["Value"])
        if prod is None:
            prod = r.outputs["Result"]
        else:
            mu = nt.nodes.new("ShaderNodeMath")
            mu.operation = "MULTIPLY"
            nt.links.new(prod, mu.inputs[0])
            nt.links.new(r.outputs["Result"], mu.inputs[1])
            prod = mu.outputs[0]
    k = nt.nodes.new("ShaderNodeMath")
    k.operation, k.inputs[1].default_value = "MULTIPLY", power
    nt.links.new(prod, k.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*tint, 1)
    nt.links.new(k.outputs[0], em.inputs["Strength"])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    o.data.materials.append(m)
    o.visible_camera = False
    o.visible_shadow = False
    return o


def studio(target, dist, aspect):
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=1600)
    floor = bpy.context.active_object
    floor.name = "floor"
    m = bpy.data.materials.new("paper")
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.78, 0.78, 0.785, 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
    if ROOM:
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*ROOMS[ROOM][0], 1)
        m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = ROOMS[ROOM][1]
        m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = ROOMS[ROOM][2]
    floor.data.materials.append(m)
    floor.is_shadow_catcher = not ROOM

    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.sensor_width, cam.clip_end = 110, 36, 5000
    co = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(co)
    scene.camera = co
    t = Vector(target)
    co.location = t + CAM_DIR * dist
    co.rotation_euler = (-CAM_DIR).to_track_quat("-Z", "Y").to_euler()
    cam.dof.use_dof = True
    cam.dof.focus_distance = dist - 16
    cam.dof.aperture_fstop = 0.055 / (2 * 1.15 * dist / 330)

    w = bpy.data.worlds.new("room")
    scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    c = nt.nodes.new("ShaderNodeTexCoord")
    s = nt.nodes.new("ShaderNodeSeparateXYZ")
    r = nt.nodes.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.44, (0.30, 0.30, 0.31, 1)
    e[1].position, e[1].color = 1.0, (0.55, 0.56, 0.58, 1)
    q = e.new(0.52)
    q.color = (0.035, 0.035, 0.038, 1)
    q = e.new(0.68)
    q.color = (0.20, 0.20, 0.21, 1)
    nt.links.new(c.outputs["Generated"], s.inputs[0])
    nt.links.new(s.outputs["Z"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = 1.0

    # Large window-like diffuser over the table from the left, a white reflector right, a low strip behind the camera.
    card("window", (-120, -40, 190), (260, 260), 5.2, tint=(1, 0.985, 0.96))
    card("reflector", (230, -60, 70), (120, 200), 1.9, tint=(0.95, 0.975, 1))
    card("front", (-60, -330, 90), (260, 90), 1.7)
    card("back", (60, 210, 120), (320, 90), 2.6)

    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.samples, cy.use_adaptive_sampling, cy.use_denoising = SAMPLES, True, True
    cy.adaptive_threshold = 0.02
    cy.max_bounces = 10
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        cy.device = "GPU"
    except Exception as err:
        print("GPU unavailable:", err)
    rd = scene.render
    rd.film_transparent = True
    rd.resolution_x, rd.resolution_y = RES, round(RES * aspect)
    rd.image_settings.file_format, rd.image_settings.color_mode = "PNG", "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = float(opt("--exposure", 0.62))
    return floor


ASPECT = 762 / 1203


def pair(kind, face, stat, st="oring"):
    """Rotating unit and its seat on the table: the standard article picture."""
    def scene():
        lying(lambda p, a: unit(p, kind, face, a), -17, 8, 48)
        flat(lambda p, a: seat(p, st, stat, a), 34, -13)
        return (3, 0, 15.5), 350
    return scene


FACES = {"CAR-CER-NBR": ("CAR", "CER"), "CAR-SIC-FKM": ("CAR", "SIC"), "SIC-SIC-FKM": ("SIC", "SIC"), "TC-TC-EPDM": ("TC", "TC")}
SCENES = {f"{k}-{c}": pair(k, *f) for k in ("single", "multi", "conical", "cylindrical", "wave") for c, f in FACES.items()}
SCENES |= {
    "rubber_bellows": pair("rubber", "CAR", "CER", "cup"),
    "metal_bellows": pair("metal", "CAR", "SIC"),
    "ptfe_bellows": pair("ptfe", "CAR", "CER"),
    "hygienic": pair("hygienic", "SIC", "SIC"),
    "pressure": pair("pressure", "TC", "CAR"),
}


def scene_fn(name):
    def wrap(f):
        SCENES[name] = f
        return f
    return wrap


def cart(double=False, sliced=None):
    def build(p, a):
        r = cartridge(p, a, double)
        if sliced:
            # Quarter removed towards the camera.
            t = a + sliced
            slice_group(p, Matrix.Rotation(t, 4, "Z") @ Matrix.Translation((50, 50, 30)), (100, 100, 200))
        return r
    return build


@scene_fn("cartridge")
def _():
    lying(cart(), 0, 0, 40)
    return (1, 0, 41), 480


@scene_fn("cartridge_double")
def _():
    lying(cart(True), 0, 0, 46)
    return (1, 0, 41), 520


@scene_fn("cartridge_cutaway")
def _():
    lying(cart(True, math.radians(-45)), 0, 0, 58)
    return (1, 0, 41), 520


@scene_fn("cartridge_pair")
def _():
    lying(cart(True), -34, 26, 44)
    lying(cart(), 50, -22, 40, 0.8)
    return (4, 0, 38), 640


@scene_fn("split")
def _():
    """Gland, faces and collar divided along the shaft, halves pulled apart."""
    def half(sign):
        def build(p, a):
            g = lathe(p, [(20, 0), (40, 0), (40, 3), (44, 3), (44, 19), (28, 19), (28, 26), (20, 26)], "steel", bevel=0.5)
            for i in range(4):
                cut(g, solid(p, axial(a + math.pi / 4 + i * math.pi / 2, 42, 10), "dark", size=(12, 8, 60), bevel=0))
            for s in (-1, 1):
                for z in (11,):
                    cut(g, solid(p, Matrix.Translation((0, 0, 0)) @ axial(a + s * math.pi / 2, 35, z) @ Matrix.Rotation(math.pi / 2, 4, "X"), "dark", r=2.4, depth=60, bevel=0))
            ring(p, 15, 20, 4, 29, "CAR", bevel=0.3)
            ring(p, 15, 24, 29.6, 37, "SIC", bevel=0.3)
            c = ring(p, R1, 27, 37.4, 48, "steel", bevel=0.5)
            for i in range(4):
                set_screw(p, c, a + 0.6 + TAU * i / 4, 27, 42.6, 1.8)
            marking(p, 27, 42.6, "SAP Parts", 3.2, a - 0.55)
            # The dividing plane stands upright: its normal is the horizontal across the shaft.
            rot = Vector((math.sin(math.radians(42)), -math.cos(math.radians(42)), 0)).to_track_quat("Z", "Y").to_matrix()
            n = rot.inverted() @ Vector((math.cos(math.radians(42)), math.sin(math.radians(42)), 0))
            slice_group(p, Matrix.Rotation(math.atan2(n.y, n.x), 4, "Z") @ Matrix.Translation((-sign * 100, 0, 25)), (200, 200, 200))
            return 48, 44
        return build
    d = Vector((math.sin(math.radians(42)), -math.cos(math.radians(42)), 0))
    side = Vector((math.cos(math.radians(42)), math.sin(math.radians(42)), 0))
    A, B = lying(half(1), 0, 0, 42), lying(half(-1), 0, 0, 42)
    A.matrix_world = Matrix.Translation(side * 11 + d * 4) @ A.matrix_world
    B.matrix_world = Matrix.Translation(-side * 11) @ B.matrix_world
    return (-8, 0, 40), 520


S = lambda kind, face: (lambda p, a: seat(p, kind, face, a))
U = lambda kind, face: (lambda p, a: unit(p, kind, face, a))
O = lambda R, r, m="rubber": (lambda p, a: oring(p, R, r, r))
F = lambda face, r=20.5, h=8: (lambda p, a: lathe(p, [(R1 + 1, 0), (r, 0), (r, h * .5), (r - 2, h * .6), (r - 2, h), (R1 + 1, h)], face, bevel=0.3))


@scene_fn("spring_group")
def _():
    lying(U("single", "CAR"), -38, 18, 46)
    lying(U("conical", "SIC"), 27, 24, 40, 0.9)
    flat(S("oring", "CER"), -2, -33)
    flat(S("oring", "SIC"), 53, -26, 0.9)
    return (3, 0, 13), 505


@scene_fn("bellows_group")
def _():
    lying(U("metal", "CAR"), -38, 18, 46)
    lying(U("rubber", "CAR"), 27, 24, 40, 0.9)
    flat(S("oring", "SIC"), -2, -33)
    flat(S("cup", "CER"), 53, -26, 0.9)
    return (3, 0, 13), 505


@scene_fn("seats")
def _():
    lying(S("lshape", "SIC"), -46, 24, 22)
    lying(S("press", "CAR"), 6, 28, 26)
    flat(S("special", "SIC"), 55, 6)
    flat(S("cup", "CER"), -28, -27)
    flat(S("oring", "SIC"), 20, -33)
    return (3, 0, 12), 520


for _n, _k, _f in (("seat_oring", "oring", "SIC"), ("seat_cup", "cup", "CER"), ("seat_lshape", "lshape", "SIC"), ("seat_press", "press", "CAR"), ("seat_special", "special", "SIC")):
    def _s(k=_k, f=_f):
        # Same seat twice: the sealing face, and a second one leaning on it to show the profile.
        lying(S(k, f), -21, 12, 38)
        flat(S(k, "CER" if f == "SIC" else f), 26, -12)
        return (2, 0, 14), 350
    SCENES[_n] = _s


@scene_fn("faces")
def _():
    flat(F("CAR"), -36, 14, 1.15)
    flat(F("SIC"), 12, 24, 1.15)
    flat(F("CER"), -6, -22, 1.05)
    flat(F("TC"), 45, -12, 1.05)
    return (4, 0, 5), 430


@scene_fn("rotary")
def _():
    lying(U("multi", "CAR"), -33, 4, 46)
    lying(U("cylindrical", "SIC"), 31, 2, 40, 0.92)
    return (0, 0, 15), 420


def loose_spring(x, y, turn, r, wire, L, turns, taper=0):
    lying(lambda p, a: (coil(p, r, r - taper, wire, 0, L, turns), (L, r + wire))[1], x, y, turn)


@scene_fn("components")
def _():
    lying(U("multi", "CAR"), -50, 26, 46)
    loose_spring(6, 36, 62, 19, 1.5, 34, 5)
    flat(S("oring", "CER"), 58, 26)
    flat(F("SIC"), 13, -8)
    flat(O(19, 1.8), -32, -24)
    flat(O(12, 1.5), -4, -39)
    flat(F("CAR", 19), 60, -22)
    return (3, 0, 11), 545


@scene_fn("kit")
def _():
    lying(U("cylindrical", "CAR"), -30, 14, 46)
    flat(S("oring", "SIC"), 32, 8)
    flat(O(17, 1.6), 2, -26)
    flat(O(21, 1.7), 45, -30)
    return (4, 0, 11), 430


@scene_fn("other")
def _():
    lying(U("pressure", "TC"), -42, 16, 46)
    lying(U("wave", "SIC"), 23, 24, 40, 0.92)
    flat(S("lshape", "CER"), 3, -34, 0.95)
    flat(S("oring", "SIC"), 55, -24, 0.95)
    return (3, 0, 13), 510


@scene_fn("shop")
def _():
    lying(cart(), -52, 40, 40, 0.85)
    lying(U("metal", "CAR"), 32, 28, 42)
    lying(U("conical", "CAR"), -8, -28, 48, 0.9)
    flat(S("oring", "CER"), 50, -32)
    return (0, 0, 24), 640


@scene_fn("high_temperature")
def _():
    lying(U("metal", "SIC"), -17, 8, 48)
    flat(S("lshape", "CAR"), 36, -14)
    return (3, 0, 15.5), 360


@scene_fn("hygienic_double")
def _():
    lying(U("hygienic", "SIC"), -33, 8, 46)
    lying(U("hygienic", "CAR"), 30, 4, 40, 0.86)
    flat(S("oring", "SIC"), 0, -30, 0.8)
    return (0, 0, 13), 430


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, build in SCENES.items():
        if ONLY and name not in ONLY:
            continue
        random.seed(name)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        materials()
        build()
        bpy.context.view_layer.update()
        bevels()
        aspect, margin = ROOMS[ROOM][3:] if ROOM else (ASPECT, 0.045)
        target, dist = frame(aspect, margin)
        floor = studio(target, dist, aspect)
        rd = bpy.context.scene.render
        rd.filepath = str(OUT / f"{name}.png")
        bpy.ops.render.render(write_still=True)
        if ROOM:
            parts = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE") and o != floor and not o.name.startswith(("window", "reflector", "front", "back")) and not o.hide_render]
            for o in parts:
                o.hide_render = True
            bpy.context.scene.cycles.samples = 16
            rd.filepath = str(OUT / f"{name}.empty.png")
            bpy.ops.render.render(write_still=True)
            for o in parts:
                o.hide_render = False
        floor.hide_render = True
        bpy.context.scene.cycles.samples = 24
        rd.filepath = str(OUT / f"{name}.mask.png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", name, flush=True)


if __name__ == "__main__":
    main()
