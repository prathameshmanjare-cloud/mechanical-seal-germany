// `embedded` is for models inside a longer page (homepage): the wheel and vertical swipes keep scrolling the page.
// Three.js stage: orbit, zoom, preset views, exploded view, dimension lines and part identification.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { formatSize } from '../lib/springs'
import { buildSeal } from './sealModel'
import './studio.css'

// Camera direction per view, from the model centre.
const VIEWS = { iso: [0.5, 0.27, 1], side: [0, 0, 1], front: [1, 0.001, 0] }
// Embedded in a scrolling page: a more open angle, and a front view that still shows some depth.
const EMBED_VIEWS = { iso: [0.92, 0.36, 1], side: [0, 0, 1], front: [1, 0.001, 0.25] }
const SWAY = 8 // seconds of gentle turning when an embedded model first appears

const dispose = (root) =>
  root.traverse((o) => {
    o.geometry?.dispose()
    o.material?.map?.dispose()
    o.material?.dispose()
  })

// `shaftOnly`: the other proportions are representative, so only the shaft diameter is measured.
function dimensionLines({ r1, r3, r7, l3, s0, s1 }, d, shaftOnly) {
  const pts = []
  const labels = []
  const line = (a, b) => pts.push(new THREE.Vector3(...a), new THREE.Vector3(...b))
  const label = (text, at) => labels.push({ text, at: new THREE.Vector3(...at) })
  const k = r1 / 20 // ticks and gaps grow with the seal
  const diameter = (x, r, key, val) => {
    line([x, -r, 0], [x, r, 0])
    line([x - 1.5 * k, -r, 0], [x + 1.5 * k, -r, 0])
    line([x - 1.5 * k, r, 0], [x + 1.5 * k, r, 0])
    label(`${key} ${formatSize(val)}`, [x, shaftOnly ? 0 : r + 3 * k, 0])
  }
  if (shaftOnly) {
    diameter(-17 * k, r1, 'd₁', d.d1)
    line([-17 * k, r1, 0], [s1, r1, 0])
    line([-17 * k, -r1, 0], [s1, -r1, 0])
  } else {
    const y = -Math.max(r3, r7) - 4 * k
    for (const [from, to, key, val] of [[0, l3, 'l₃', d.l3], [s0, s1, 'l₄', d.l4]]) {
      line([from, y, 0], [to, y, 0])
      line([from, y - 1.5 * k, 0], [from, y + 2.5 * k, 0])
      line([to, y - 1.5 * k, 0], [to, y + 2.5 * k, 0])
      label(`${key} ${formatSize(val)}`, [(from + to) / 2, y - 3 * k, 0])
    }
    diameter(-4 * k, r3, 'd₃', d.d3)
    diameter(s1 + 4 * k, r7, 'd₇', d.d7)
    diameter(-11 * k, r1, 'd₁', d.d1)
  }
  const mesh = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x01458e, transparent: true, opacity: 0.75, depthTest: !shaftOnly }),
  )
  return { mesh, labels }
}

// Shows a part solid or as glass. `o` is its current opacity.
function setOpacity(part, o) {
  const solid = o > 0.98
  part.traverse(({ material: m }) => {
    if (!m || m.map) { if (m) m.opacity = o; return } // the engraving is always transparent
    if (m.transparent === solid) {
      m.transparent = !solid
      m.depthWrite = solid
      m.needsUpdate = true
    }
    m.opacity = solid ? 1 : o
  })
}

// `focus` { parts, turn, join, load, tilt }: parts whose name contains one of the words stay solid, the others
// turn to glass, and the model turns by `turn` radians. `join` closes the gap between the two faces. `load` is the
// spring force: 0 correct, 1 too much (spring squeezed, faces glow hot), -1 too little (faces apart).
// `tilt` 0..1 sets the seat out of square. The movements are illustrative and exaggerated.
export default function SealViewer({ dims, materials, family = 'multi', shaftOnly = false, view, exploded, showDims, zoomStep, onFail, embedded = false, focus = null }) {
  const host = useRef(null)
  const tip = useRef(null)
  const tags = useRef([])
  const ctx = useRef(null)
  const live = useRef({})
  const [hover, setHover] = useState(null)
  const [labels, setLabels] = useState([])

  useEffect(() => {
    live.current.exploded = exploded
    live.current.showDims = showDims
    live.current.focus = focus
    if (ctx.current && (exploded || showDims)) ctx.current.sway = false
  }, [exploded, showDims, focus])

  // Renderer, camera and controls live as long as the viewer; selections only swap the model.
  useEffect(() => {
    const el = host.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      onFail()
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = embedded ? 1 : 0.9
    el.prepend(renderer.domElement)
    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    const sun = new THREE.DirectionalLight(0xffffff, 1.4)
    sun.position.set(40, 70, 60)
    scene.add(sun)
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 4000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enablePan = false
    if (embedded) {
      controls.enableZoom = false
      renderer.domElement.style.touchAction = 'pan-y'
    }
    const root = new THREE.Group()
    scene.add(root)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ray = new THREE.Raycaster()
    const pointer = new THREE.Vector2(9, 9)
    const c = (ctx.current = { root, camera, controls, sway: embedded && !still, model: null, dimLines: null, radius: 40, spread: 0, join: 0, load: 0, tilt: 0, hovered: null })

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      if (embedded) camera.setViewOffset(w, h, 0, w < 560 ? -34 : -14, w, h) // clear the toolbar on top
      camera.updateProjectionMatrix()
      c.frame?.()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)

    const move = (e) => {
      const r = renderer.domElement.getBoundingClientRect()
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      if (tip.current) tip.current.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`
    }
    const pick = () => {
      if (!c.model) return
      ray.setFromCamera(pointer, camera)
      const hit = ray.intersectObjects(c.model.parts, true)[0]?.object.userData.part ?? null
      if (hit === c.hovered) return
      const tint = (g, v) => g?.traverse((o) => o.material?.emissive?.setHex(v))
      tint(c.hovered, 0x000000)
      tint(hit, 0x0b3a70)
      c.hovered = hit
      setHover(hit ? hit.userData : null)
    }
    const down = (e) => {
      c.sway = false
      move(e)
      pick()
    }
    const leave = () => pointer.set(9, 9)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointerleave', leave)

    const v = new THREE.Vector3()
    const ease = (k, goal) => (c[k] = still || Math.abs(goal - c[k]) < 0.002 ? goal : c[k] + (goal - c[k]) * 0.14)
    const pose = () => {
      const { layout: l, spring, collar, seat, faces, glow } = c.model
      const load = c.load
      const squeeze = 1 - load * 0.25
      if (spring) {
        spring.part.scale.x = squeeze
        spring.part.position.x += spring.x1 * (1 - squeeze)
        if (collar) collar.position.x += (spring.x1 - spring.x0) * (1 - squeeze)
      }
      const closed = c.join * (l.s0 - l.l3 - Math.max(0, -load) * l.l3 * 0.2)
      const a = c.tilt * 0.2
      for (const g of seat) {
        // Tilts about the top edge of the seat's sealing face.
        g.rotation.z = a
        g.position.x += l.s0 - l.s0 * Math.cos(a) + l.r7 * 0.9 * Math.sin(a) - closed
        g.position.y = l.r7 * 0.9 * (1 - Math.cos(a)) - l.s0 * Math.sin(a)
      }
      const heat = Math.max(0, load)
      if (heat || c.hot) for (const g of faces) if (g !== c.hovered) g.traverse((o) => o.material?.emissive?.setRGB(heat * 0.5, heat * 0.05, 0))
      c.hot = heat > 0
      glow.visible = c.join > 0.5 && Math.abs(load) > 0.02
      glow.material.color.setHex(load > 0 ? 0xff6a1a : 0x46b4ff)
      glow.material.opacity = Math.abs(load)
      return closed
    }
    let start = 0
    const draw = (t) => {
      start ||= t
      const s = (t - start) / 1000
      const { focus: lit } = live.current
      const turn = lit?.turn ?? 0
      root.rotation.y = c.sway && s < SWAY ? Math.sin(s * 0.9) * 0.55 * (1 - s / SWAY) : still ? turn : turn + (root.rotation.y - turn) * 0.92
      controls.update()
      const target = live.current.exploded ? 1 : 0
      c.spread = still ? target : c.spread + (target - c.spread) * 0.12
      ease('join', lit?.join ? 1 : 0)
      ease('load', lit?.load ?? 0)
      ease('tilt', lit?.tilt ?? 0)
      if (c.model) {
        const { parts, layout, group } = c.model
        parts.forEach((g) => (g.position.x = g.userData.explode * c.spread * layout.l3 * 0.55))
        const closed = pose()
        for (const g of parts) {
          const goal = !lit || lit.parts.some((w) => g.userData.name.toLowerCase().includes(w)) ? 1 : 0.22
          const o = g.userData.opacity ?? 1
          if (o === goal) continue
          g.userData.opacity = still || Math.abs(goal - o) < 0.01 ? goal : o + (goal - o) * 0.1
          setOpacity(g, g.userData.opacity)
        }
        group.scale.setScalar(1 - c.spread * 0.2 + c.join * 0.14)
        group.position.x = (-(layout.s1 - closed) / 2 - c.spread * layout.l3 * 0.19) * group.scale.x
        root.updateMatrixWorld()
        const visible = live.current.showDims && c.spread < 0.05
        if (c.dimLines) {
          c.dimLines.mesh.visible = visible
          c.dimLines.labels.forEach((l, i) => {
            const tag = tags.current[i]
            if (!tag) return
            v.copy(l.at).add(group.position).applyMatrix4(root.matrixWorld).project(camera)
            tag.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px)`
            tag.style.opacity = visible ? 1 : 0
          })
        }
        pick()
      }
      renderer.render(scene, camera)
    }
    // Draw only while the model is on screen.
    const seen = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? draw : null))
    seen.observe(el)

    return () => {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      seen.disconnect()
      controls.dispose()
      dispose(scene)
      scene.environment.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      ctx.current = null
    }
  }, [onFail, embedded])

  // Rebuild the model when the configuration changes. The camera direction is kept.
  const key = JSON.stringify([dims, materials, family, shaftOnly])
  useEffect(() => {
    const c = ctx.current
    if (!c) return
    const [d, m, design, partial] = JSON.parse(key)
    const shown = new Map(c.model?.parts.map((p) => [p.userData.name, p.userData.opacity ?? 1]))
    if (c.model) {
      c.root.remove(c.model.group, c.shadow)
      dispose(c.model.group)
      dispose(c.shadow)
    }
    c.hovered = null
    c.model = buildSeal(d, m, design)
    const { parts, layout } = c.model
    // Parts that were glass stay glass when only the materials change.
    for (const p of parts) {
      const o = shown.get(p.userData.name) ?? 1
      p.userData.opacity = o
      if (o < 1) setOpacity(p, o)
    }
    const named = (re) => parts.filter((p) => re.test(p.userData.name))
    const [spring] = named(/spring/i)
    if (spring) {
      const box = new THREE.Box3().setFromObject(spring)
      c.model.spring = { part: spring, x0: box.min.x, x1: box.max.x }
    }
    c.model.collar = named(/collar/i)[0]
    c.model.seat = named(/stationary|\(seat\)/i)
    c.model.faces = named(/ face$/i)
    c.model.glow = new THREE.Mesh(
      new THREE.TorusGeometry(layout.r3 * 0.87, (layout.r3 - layout.r1) * 0.09, 16, 128),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    )
    c.model.glow.rotation.y = Math.PI / 2
    c.model.glow.position.x = layout.l3
    c.model.glow.visible = false
    c.model.group.add(c.model.glow)
    c.dimLines = dimensionLines(c.model.layout, d, partial)
    c.model.group.add(c.dimLines.mesh)

    const { s1, rMax } = c.model.layout
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const g = cv.getContext('2d')
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(0,25,54,.34)')
    grad.addColorStop(1, 'rgba(0,25,54,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    c.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(s1 * 1.35, rMax * 2.6),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }),
    )
    c.shadow.rotation.x = -Math.PI / 2
    c.shadow.position.y = -rMax - 1
    c.root.add(c.model.group, c.shadow)

    const previous = c.radius
    c.radius = Math.hypot(s1 / 2 + 12, rMax + 6)
    // Keep the user's zoom and angle when the size changes.
    c.camera.position.multiplyScalar(c.radius / previous)
    setLabels(c.dimLines.labels.map((l) => l.text))
  }, [key])

  // Preset views and reset.
  useEffect(() => {
    const c = ctx.current
    if (!c) return
    if (view.picked) c.sway = false
    const place = () => {
      const half = THREE.MathUtils.degToRad(c.camera.fov / 2)
      const fit = c.radius / Math.sin(Math.min(half, Math.atan(Math.tan(half) * c.camera.aspect)))
      const room = !embedded ? 0.84 : c.camera.aspect < 1.1 || view.id === 'front' ? 1.06 : 0.86
      c.camera.position.set(...(embedded ? EMBED_VIEWS : VIEWS)[view.id]).setLength(fit * room)
      c.controls.minDistance = fit * 0.45
      c.controls.maxDistance = fit * 1.9
      c.controls.target.set(0, 0, 0)
      c.controls.update()
    }
    place()
    // Fit once more after the first real size is known.
    c.frame = () => {
      place()
      c.frame = null
    }
  }, [view, embedded])

  useEffect(() => {
    const c = ctx.current
    if (!c || !zoomStep.n) return
    const d = c.camera.position.length() * (zoomStep.dir > 0 ? 0.85 : 1.18)
    c.camera.position.setLength(THREE.MathUtils.clamp(d, c.controls.minDistance, c.controls.maxDistance))
  }, [zoomStep])

  return (
    <div className="studio__canvas" ref={host} role="img" aria-label={`Interactive 3D model of the seal. Drag to rotate${embedded ? '' : ', scroll or pinch to zoom'}.`}>
      {labels.map((t, i) => (
        <span key={t} className="studio__dim" ref={(n) => (tags.current[i] = n)}>{t}</span>
      ))}
      <div className="studio__tip" ref={tip} hidden={!hover}>
        <strong>{hover?.name}</strong>
        <span>{hover?.detail}</span>
      </div>
    </div>
  )
}
