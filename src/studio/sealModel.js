// Parametric spring seal models, one construction per spring design. Axis = X, units = mm.
// Typ 13 / 13N has catalogue dimensions: d1 shaft, d3 rotary unit OD, d7 seat OD, l3 rotary length, l4 seat length.
// Other series supply the shaft diameter only; representativeDims() in lib/springs.js
// fills in the proportions, and the studio says so.
// Spring count and turns, drive tongues, screws and ring profiles are illustrative until SAP Parts supplies drawings.
// To use CAD later, return the same { group, parts, layout } from a GLB loader.
import * as THREE from 'three'

const std = (color, metalness, roughness, extra) =>
  new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra })

const STEEL = (roughness = 0.28) => std(0xb0b4ba, 1, roughness)
const DARK = () => std(0x24262a, 1, 0.5)
const FACE_LOOK = {
  Carbon: () => std(0x232427, 0.2, 0.62),
  Ceramic: () => std(0xefebe0, 0, 0.16, { clearcoat: 1, clearcoatRoughness: 0.08 }),
  SiC: () => std(0x4a4f58, 0.6, 0.16, { clearcoat: 0.6 }),
  'Tungsten Carbide': () => std(0x948f90, 1, 0.2),
}
const faceLook = (name) => FACE_LOOK[name]?.() ?? STEEL()
const RUBBER = () => std(0x131313, 0, 0.8) // NBR, FKM and EPDM are all black in service

// Revolves a closed (radius, x) outline. Corners are chamfered so edges catch light; normals are smooth
// around the ring and crisp across the chamfers.
function lathe(outline, material) {
  const n = outline.length
  const pts = []
  outline.forEach((p, i) => {
    for (const q of [outline[(i + n - 1) % n], outline[(i + 1) % n]]) {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1])
      const c = Math.min(0.4, len * 0.2) / len
      pts.push(new THREE.Vector2(p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c))
    }
  })
  pts.push(pts[0])
  const smooth = new THREE.LatheGeometry(pts, 128)
  smooth.rotateZ(-Math.PI / 2) // lathe axis Y -> X
  const geo = smooth.toNonIndexed()
  smooth.dispose()
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i)
    b.fromBufferAttribute(pos, i + 1)
    c.fromBufferAttribute(pos, i + 2)
    const midY = a.y + b.y + c.y
    const midZ = a.z + b.z + c.z
    const face = b.sub(a).cross(c.sub(a)).normalize()
    const out = Math.hypot(face.y, face.z) * (face.y * midY + face.z * midZ < 0 ? -1 : 1)
    for (let k = i; k < i + 3; k++) {
      const r = Math.hypot(pos.getY(k), pos.getZ(k))
      nor.setXYZ(k, face.x, (out * pos.getY(k)) / r, (out * pos.getZ(k)) / r)
    }
  }
  return new THREE.Mesh(geo, material)
}
const ring = (rIn, rOut, x0, x1, material) => lathe([[rIn, x0], [rOut, x0], [rOut, x1], [rIn, x1]], material)

function oRing(radius, tube, x, material) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 24, 128), material)
  m.rotation.y = Math.PI / 2
  m.position.x = x
  return m
}

// Coil spring from radius r0 to r1; the end coils lie flat like a ground compression spring.
function coil(r0, r1, wire, x0, x1, turns, material) {
  const flat = 0.7 / turns
  class Helix extends THREE.Curve {
    getPoint(t, out = new THREE.Vector3()) {
      const a = t * turns * Math.PI * 2
      const r = r0 + (r1 - r0) * t
      const rise = THREE.MathUtils.clamp((t - flat) / (1 - 2 * flat), 0, 1)
      return out.set(x0 + wire + rise * (x1 - x0 - 2 * wire), r * Math.cos(a), r * Math.sin(a))
    }
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new Helix(), Math.round(turns * 90), wire, 18, false), material)
}

// Stack of sinusoidal rings touching crest to crest.
function waveSpring(r, width, thickness, x0, x1, layers) {
  const STEPS = 180
  const WAVES = 4
  const step = (x1 - x0) / layers
  const amp = (step - thickness) / 2
  const section = [[r - width, -0.5], [r, -0.5], [r, 0.5], [r - width, 0.5]]
  return Array.from({ length: layers }, (_, l) => {
    const pos = []
    const index = []
    for (let i = 0; i <= STEPS; i++) {
      const a = (i / STEPS) * Math.PI * 2
      const x = x0 + step * (l + 0.5) + amp * Math.sin(a * WAVES + l * Math.PI)
      for (const [rr, side] of section) pos.push(x + side * thickness, rr * Math.cos(a), rr * Math.sin(a))
    }
    for (let i = 0; i < STEPS * 4; i += 4) {
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4
        index.push(i + k, i + j, i + k + 4, i + j, i + j + 4, i + k + 4)
      }
    }
    const indexed = new THREE.BufferGeometry()
    indexed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    indexed.setIndex(index)
    const geo = indexed.toNonIndexed()
    geo.computeVertexNormals()
    const material = STEEL(0.22)
    material.side = THREE.DoubleSide
    return new THREE.Mesh(geo, material)
  })
}

// "SAP Parts" etched on the collar.
function engraving(radius, x0, x1) {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 128
  const g = cv.getContext('2d')
  g.font = '700 76px Inter, Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#2b2f35'
  g.fillText('SAP Parts®', 256, 64)
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  // Flat strip wrapped onto the collar, reading along the axis, slightly below the front line.
  const width = Math.min((x1 - x0) * 0.96, radius * 1.1)
  const geo = new THREE.PlaneGeometry(width, width / 4, 1, 16)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = 0.08 * Math.PI - pos.getY(i) / radius
    pos.setXYZ(i, (x0 + x1) / 2 + pos.getX(i), -radius * Math.sin(a), radius * Math.cos(a))
  }
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
}

// Two set screws beside +Z, the side facing the default camera.
function setScrews(r, wall, x) {
  return [-0.95, 0.95].flatMap((off) => {
    const a = Math.PI / 2 + off
    const at = (mesh, radius) => {
      mesh.position.set(x, radius * Math.cos(a), radius * Math.sin(a))
      mesh.rotation.x = a
      return mesh
    }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(wall * 0.25, wall * 0.25, wall * 0.1, 32), STEEL())
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(wall * 0.12, wall * 0.12, wall * 0.1, 6), DARK())
    return [at(head, r - wall * 0.03), at(socket, r - wall * 0.012)]
  })
}

// The spring side of the rotary unit. Each builder adds its parts and returns where the rotating face
// starts, as a fraction of l3. Same constructions as the pictures in public/img/spring/.
const SPRING_SIDE = {
  multi({ part, r1, r3, l3, wall }) {
    const springs = Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI * 0.6 + (i * Math.PI) / 5
      const s = coil(wall * 0.29, wall * 0.29, wall * 0.06, l3 * 0.29, l3 * 0.58, 5.5, STEEL())
      s.position.set(0, r3 * 0.82 * Math.cos(a), r3 * 0.82 * Math.sin(a))
      return s
    })
    part('Springs', 'Stainless steel', -0.45, ...springs)
    part('Pusher ring', 'Stainless steel', 0, ring(r1 + wall * 0.1, r3, l3 * 0.575, l3 * 0.72, STEEL()))
    const tongues = [Math.PI * 0.5, Math.PI * 1.5].map((a) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(l3 * 0.42, wall * 0.48, wall * 0.16), STEEL())
      t.position.set(l3 * 0.48, (r3 - wall * 0.05) * Math.cos(a), (r3 - wall * 0.05) * Math.sin(a))
      t.rotation.x = a - Math.PI / 2
      return t
    })
    const sleeve = ring(r1 + wall * 0.05, r1 + wall * 0.2, l3 * 0.29, l3 * 0.61, STEEL())
    part('Drive collar', 'Stainless steel', -0.85, ring(r1 + wall * 0.05, r3, 0, l3 * 0.3, STEEL()), sleeve, ...tongues, ...setScrews(r3, wall, l3 * 0.15), engraving(r3 + 0.06, l3 * 0.015, l3 * 0.285))
    return 0.77
  },

  wave({ part, r1, r3, l3, wall }) {
    const sleeve = ring(r1 + wall * 0.05, r1 + wall * 0.22, l3 * 0.29, l3 * 0.5, STEEL())
    part('Drive collar', 'Stainless steel', -0.85, ring(r1 + wall * 0.05, r3, 0, l3 * 0.3, STEEL()), sleeve, ...setScrews(r3, wall, l3 * 0.15), engraving(r3 + 0.06, l3 * 0.02, l3 * 0.28))
    part('Wave spring', 'Stainless steel', -0.42, ...waveSpring(r3 * 0.97, wall * 0.5, wall * 0.07, l3 * 0.305, l3 * 0.56, 3))
    part('Pusher ring', 'Stainless steel', 0, ring(r1 + wall * 0.1, r3, l3 * 0.565, l3 * 0.71, STEEL()))
    return 0.74
  },

  // One coil behind a retainer that carries the rotating face.
  coil(ctx, { name, start, r0, r1: rEnd, wire, turns }) {
    const { part, r1, r3, l3, wall } = ctx
    const faceAt = start + (1 - start) * 0.66
    const h0 = l3 * start
    const h1 = l3 * (faceAt + 0.01)
    const h = h1 - h0
    part(name, 'Stainless steel', -0.55, coil(r0, rEnd, wire, 0, h0 + l3 * 0.02, turns, STEEL(0.22)))
    const band = (x0, x1) => ring(r1 + wall * 0.5, r3 * 1.012, x0, x1, STEEL(0.2))
    part('Retainer', 'Stainless steel', 0, ring(r1 + wall * 0.12, r3, h0, h1, STEEL()), band(h1 - h * 0.2, h1), band(h0, h0 + h * 0.07), ...setScrews(r3, wall, h0 + h * 0.36), engraving(r3 + 0.06, h0 + l3 * 0.01, h1 - h * 0.27))
    return faceAt
  },
  single: (c) => SPRING_SIDE.coil(c, { name: 'Single spring', start: 0.42, r0: c.r3 * 0.9, r1: c.r3 * 0.9, wire: c.wall * 0.2, turns: 2.7 }),
  conical: (c) => SPRING_SIDE.coil(c, { name: 'Conical spring', start: 0.5, r0: c.r3 * 1.05, r1: c.r1 + c.wall * 0.5, wire: c.wall * 0.15, turns: 4.8 }),
  cylindrical: (c) => SPRING_SIDE.coil(c, { name: 'Cylindrical spring', start: 0.56, r0: c.r3 * 0.9, r1: c.r3 * 0.9, wire: c.wall * 0.125, turns: 6.4 }),
}

export function buildSeal({ d1, d3, d7, l3, l4 }, { rotating, stationary }, family = 'multi') {
  const r1 = d1 / 2
  const r3 = d3 / 2
  const r7 = d7 / 2
  const wall = r3 - r1
  const group = new THREE.Group()
  const parts = []
  // explode = axial travel in units of l3 when the exploded view is on
  const part = (name, detail, explode, ...meshes) => {
    const g = new THREE.Group()
    g.add(...meshes)
    g.userData = { name, detail, explode }
    meshes.forEach((m) => (m.userData.part = g))
    group.add(g)
    parts.push(g)
    return g
  }

  const face = l3 * SPRING_SIDE[family]({ part, r1, r3, l3, wall })
  const nose = l3 - face
  part('Secondary seal (rotary)', 'Elastomer', 0.35, oRing(r1 + wall * 0.33, wall * 0.2, face - l3 * 0.015, RUBBER()))
  part('Rotating face', rotating, 0.7, lathe([
    [r1 * 1.07, face], [r3 * 0.93, face], [r3 * 0.93, face + nose * 0.48], [r3 * 0.84, face + nose * 0.58], [r3 * 0.84, l3], [r1 * 1.07, l3],
  ], faceLook(rotating)))

  const s0 = l3 + d1 * 0.3 + 8
  const s1 = s0 + l4
  part('Stationary face', stationary, 1.15, lathe([
    [r1 * 1.1, s0], [r7 * 0.9, s0], [r7 * 0.9, s0 + l4 * 0.46], [r7 * 0.84, s0 + l4 * 0.46],
    [r7 * 0.84, s0 + l4 * 0.78], [r7 * 0.9, s0 + l4 * 0.78], [r7 * 0.9, s1], [r1 * 1.1, s1],
  ], faceLook(stationary)))
  part('Secondary seal (seat)', 'Elastomer', 1.55, oRing(r7 * 0.91, r7 * 0.09, s0 + l4 * 0.62, RUBBER()))

  // Centre on the origin.
  group.position.x = -s1 / 2
  // rMax = widest radius, for framing: a conical spring is wider than the rotary unit.
  return { group, parts, layout: { r1, r3, r7, l3, l4, s0, s1, rMax: Math.max(r7, family === 'conical' ? r3 * 1.1 : r3) } }
}
