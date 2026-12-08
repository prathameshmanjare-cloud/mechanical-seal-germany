// Parametric Typ 13 / 13N model. Axis = X, units = mm.
// From the article master: d1 shaft, d3 rotary unit OD, d7 seat OD, l3 rotary length, l4 seat length.
// Spring turns, drive windows and ring profiles are illustrative until SAP Parts supplies drawings.
// To use CAD later, return the same { group, parts, layout } from a GLB loader.
import * as THREE from 'three'

const std = (color, metalness, roughness, extra) =>
  new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra })

const STEEL = () => std(0xa4a8ae, 1, 0.3)
const FACE_LOOK = {
  Carbon: () => std(0x232427, 0.2, 0.68),
  Ceramic: () => std(0xefebe0, 0, 0.16, { clearcoat: 1, clearcoatRoughness: 0.08 }),
  SiC: () => std(0x3b3f47, 0.62, 0.14, { clearcoat: 0.6 }),
  'Tungsten Carbide': () => std(0x8a878a, 1, 0.2),
}
const RUBBER = () => std(0x131313, 0, 0.82) // NBR, FKM and EPDM are all black in service

// Hollow ring along X with small chamfers so edges catch light.
function ring(rIn, rOut, x0, x1, material, arc = Math.PI * 2, start = 0) {
  const c = Math.min(0.45, (rOut - rIn) * 0.18, (x1 - x0) * 0.18)
  const pts = [
    [rIn, x0 + c], [rIn + c, x0], [rOut - c, x0], [rOut, x0 + c],
    [rOut, x1 - c], [rOut - c, x1], [rIn + c, x1], [rIn, x1 - c], [rIn, x0 + c],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const geo = new THREE.LatheGeometry(pts, Math.max(12, Math.round((96 * arc) / (Math.PI * 2))), start, arc)
  geo.rotateZ(-Math.PI / 2) // lathe axis Y -> X
  const flat = geo.toNonIndexed()
  flat.computeVertexNormals()
  return new THREE.Mesh(arc < Math.PI * 2 ? flat : geo, material)
}

function oRing(radius, tube, x, material) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 24, 96), material)
  m.rotation.y = Math.PI / 2
  m.position.x = x
  return m
}

function spring(radius, wire, x0, x1, turns, material) {
  class Helix extends THREE.Curve {
    getPoint(t, out = new THREE.Vector3()) {
      const a = t * turns * Math.PI * 2
      return out.set(x0 + wire + t * (x1 - x0 - 2 * wire), radius * Math.cos(a), radius * Math.sin(a))
    }
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new Helix(), turns * 90, wire, 20, false), material)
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
  const width = (x1 - x0) * 0.96
  const geo = new THREE.PlaneGeometry(width, width / 4, 1, 16)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = 0.08 * Math.PI - pos.getY(i) / radius
    pos.setXYZ(i, (x0 + x1) / 2 + pos.getX(i), -radius * Math.sin(a), radius * Math.cos(a))
  }
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
}

export function buildSeal({ d1, d3, d7, l3, l4 }, { rotating, stationary }) {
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

  const wire = wall * 0.14
  part('Spring seat', 'Stainless steel', -0.85, ring(r1 * 1.03, r3 * 0.99, 0, l3 * 0.09, STEEL()))
  part('Spring', 'Stainless steel', -0.45, spring(r3 - wire * 1.3, wire, l3 * 0.08, l3 * 0.53, 3, STEEL()))

  const c0 = l3 * 0.51
  const c1 = l3 * 0.86
  const lip = (c1 - c0) * 0.22
  const collar = [ring(r1 + wall * 0.35, r3, c0, c0 + lip, STEEL()), ring(r1 + wall * 0.35, r3, c1 - lip, c1, STEEL())]
  // Two drive windows: one toward the top front, one opposite.
  for (const mid of [Math.PI * 1.62, Math.PI * 0.62]) {
    collar.push(ring(r1 + wall * 0.6, r3, c0 + lip, c1 - lip, STEEL(), Math.PI * 0.72, mid + Math.PI * 0.14))
  }
  collar.push(engraving(r3 + 0.06, c0, c1))
  part('Drive collar', 'Stainless steel', 0, ...collar)

  part('Secondary seal (rotary)', 'Elastomer', 0.35, oRing(r1 + wall * 0.5, wall * 0.19, c1 + wall * 0.14, RUBBER()))
  part('Rotating face', rotating, 0.7, ring(r1 * 1.07, r3 * 0.9, c1 + wall * 0.2, l3, FACE_LOOK[rotating]?.() ?? STEEL()))

  const gap = l3 * 0.58
  const s0 = l3 + gap
  const s1 = s0 + l4
  part('Stationary face', stationary, 1.15, ring(r1 * 1.1, r7 * 0.93, s0, s1, FACE_LOOK[stationary]?.() ?? STEEL()))
  part('Secondary seal (seat)', 'Elastomer', 1.55, oRing(r7 * 0.91, r7 * 0.09, s0 + l4 * 0.66, RUBBER()))

  // Centre on the origin.
  group.position.x = -s1 / 2
  return { group, parts, layout: { r1, r3, r7, l3, l4, s0, s1 } }
}
