// Three.js stage: orbit, zoom, preset views, exploded view, dimension lines and part identification.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { formatNumber } from '../lib/listing'
import { buildSeal } from './sealModel'

// Camera direction per view, from the model centre.
const VIEWS = { iso: [0.34, 0.3, 1], side: [0, 0, 1], front: [1, 0.001, 0] }

const dispose = (root) =>
  root.traverse((o) => {
    o.geometry?.dispose()
    o.material?.map?.dispose()
    o.material?.dispose()
  })

function dimensionLines({ r1, r3, r7, l3, s0, s1 }, d) {
  const pts = []
  const labels = []
  const line = (a, b) => pts.push(new THREE.Vector3(...a), new THREE.Vector3(...b))
  const label = (text, at) => labels.push({ text, at: new THREE.Vector3(...at) })
  const y = -Math.max(r3, r7) - 4
  for (const [from, to, key, val] of [[0, l3, 'l₃', d.l3], [s0, s1, 'l₄', d.l4]]) {
    line([from, y, 0], [to, y, 0])
    line([from, y - 1.5, 0], [from, y + 2.5, 0])
    line([to, y - 1.5, 0], [to, y + 2.5, 0])
    label(`${key} ${formatNumber(val)}`, [(from + to) / 2, y - 3, 0])
  }
  for (const [x, r, key, val] of [[-4, r3, 'd₃', d.d3], [s1 + 4, r7, 'd₇', d.d7], [-11, r1, 'd₁', d.d1]]) {
    line([x, -r, 0], [x, r, 0])
    line([x - 1.5, -r, 0], [x + 1.5, -r, 0])
    line([x - 1.5, r, 0], [x + 1.5, r, 0])
    label(`${key} ${formatNumber(val)}`, [x, r + 3, 0])
  }
  const mesh = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x01458e, transparent: true, opacity: 0.75 }),
  )
  return { mesh, labels }
}

export default function SealViewer({ dims, materials, view, exploded, showDims, zoomStep, onFail }) {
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
  }, [exploded, showDims])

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
    renderer.toneMappingExposure = 0.9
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
    const ray = new THREE.Raycaster()
    const pointer = new THREE.Vector2(9, 9)
    const c = (ctx.current = { scene, camera, controls, model: null, dimLines: null, radius: 40, spread: 0, hovered: null })

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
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
      move(e)
      pick()
    }
    const leave = () => pointer.set(9, 9)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointerleave', leave)

    const v = new THREE.Vector3()
    renderer.setAnimationLoop(() => {
      controls.update()
      const target = live.current.exploded ? 1 : 0
      c.spread += (target - c.spread) * 0.12
      if (c.model) {
        const { parts, layout, group } = c.model
        parts.forEach((g) => (g.position.x = g.userData.explode * c.spread * layout.l3 * 0.55))
        group.scale.setScalar(1 - c.spread * 0.2)
        group.position.x = (-layout.s1 / 2 - c.spread * layout.l3 * 0.19) * group.scale.x
        const visible = live.current.showDims && c.spread < 0.05
        if (c.dimLines) {
          c.dimLines.mesh.visible = visible
          c.dimLines.labels.forEach((l, i) => {
            const tag = tags.current[i]
            if (!tag) return
            v.copy(l.at).add(group.position).project(camera)
            tag.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px)`
            tag.style.opacity = visible ? 1 : 0
          })
        }
        pick()
      }
      renderer.render(scene, camera)
    })

    return () => {
      renderer.setAnimationLoop(null)
      observer.disconnect()
      controls.dispose()
      dispose(scene)
      scene.environment.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      ctx.current = null
    }
  }, [onFail])

  // Rebuild the model when the configuration changes. The camera direction is kept.
  const key = JSON.stringify([dims, materials])
  useEffect(() => {
    const c = ctx.current
    if (!c) return
    const [d, m] = JSON.parse(key)
    if (c.model) {
      c.scene.remove(c.model.group, c.shadow)
      dispose(c.model.group)
      dispose(c.shadow)
    }
    c.hovered = null
    c.model = buildSeal(d, m)
    c.dimLines = dimensionLines(c.model.layout, d)
    c.model.group.add(c.dimLines.mesh)

    const { s1, r3, r7 } = c.model.layout
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const g = cv.getContext('2d')
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(0,25,54,.34)')
    grad.addColorStop(1, 'rgba(0,25,54,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    c.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(s1 * 1.35, Math.max(r3, r7) * 2.6),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }),
    )
    c.shadow.rotation.x = -Math.PI / 2
    c.shadow.position.y = -Math.max(r3, r7) - 1
    c.scene.add(c.model.group, c.shadow)

    const previous = c.radius
    c.radius = Math.hypot(s1 / 2 + 12, Math.max(r3, r7) + 6)
    // Keep the user's zoom and angle when the size changes.
    c.camera.position.multiplyScalar(c.radius / previous)
    setLabels(c.dimLines.labels.map((l) => l.text))
  }, [key])

  // Preset views and reset.
  useEffect(() => {
    const c = ctx.current
    if (!c) return
    const place = () => {
      const half = THREE.MathUtils.degToRad(c.camera.fov / 2)
      const fit = c.radius / Math.sin(Math.min(half, Math.atan(Math.tan(half) * c.camera.aspect)))
      c.camera.position.set(...VIEWS[view.id]).setLength(fit * 0.84)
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
  }, [view])

  useEffect(() => {
    const c = ctx.current
    if (!c || !zoomStep.n) return
    const d = c.camera.position.length() * (zoomStep.dir > 0 ? 0.85 : 1.18)
    c.camera.position.setLength(THREE.MathUtils.clamp(d, c.controls.minDistance, c.controls.maxDistance))
  }, [zoomStep])

  return (
    <div className="studio__canvas" ref={host} role="img" aria-label="Interactive 3D model of the seal. Drag to rotate, scroll or pinch to zoom.">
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
