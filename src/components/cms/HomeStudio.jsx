// Homepage studio: the Typ 13 / 13N 3D model with its dimensions and article number, for every stocked
// material combination and shaft size in homeData.typ13. The full studio lives on the product page.
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Minus, Plus, RotateCcw } from 'lucide-react'
import { formatNumber } from '../../lib/listing'
import { homeData, productUrl } from '../../lib/site'
import SealViewer from '../SealViewer'

const FACE = {
  CAR: { name: 'carbon', data: 'Carbon' },
  CER: { name: 'ceramic', data: 'Ceramic' },
  SIC: { name: 'silicon carbide', data: 'SiC' },
  TC: { name: 'tungsten carbide', data: 'Tungsten Carbide' },
}
const MATERIALS = [
  { label: 'Carbon / ceramic / NBR', codes: ['CAR', 'CER', 'NBR'] },
  { label: 'Carbon / silicon carbide / FKM', codes: ['CAR', 'SIC', 'FKM'] },
  { label: 'Silicon carbide pair / FKM', codes: ['SIC', 'SIC', 'FKM'] },
  { label: 'Tungsten carbide pair / EPDM', codes: ['TC', 'TC', 'EPDM'] },
]
const VIEWS = [['iso', '3D'], ['side', 'Side'], ['front', 'Front']]
const SIZES = homeData.typ13

export default function HomeStudio() {
  const stage = useRef(null)
  const [near, setNear] = useState(false) // three.js loads only when the section is about to be seen
  const [mat, setMat] = useState(0)
  const [size, setSize] = useState(() => Math.max(0, SIZES.findIndex(([d]) => d === 50)))
  const [view, setView] = useState({ id: 'iso' })
  const [exploded, setExploded] = useState(false)
  const [showDims, setShowDims] = useState(false)
  const [zoomStep, setZoomStep] = useState({ n: 0 })
  const [photo, setPhoto] = useState(false)
  const [failed, setFailed] = useState(false)
  const fail = useCallback(() => setFailed(true), [])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setNear(true)
      io.disconnect()
    }, { rootMargin: '700px 0px' })
    io.observe(stage.current)
    return () => io.disconnect()
  }, [])

  const { codes } = MATERIALS[mat]
  const [d1, d3, d7, l1, l3, l4] = SIZES[size]
  const [rotating, stationary] = codes.map((c) => FACE[c])
  const sku = `SAP-MSP-TYP-13-13N-${codes.join('-')}-D${d1}`
  const showPhoto = photo || failed

  const pickView = (id) => { setPhoto(false); setView({ id, picked: true }) }
  const toggleExploded = () => { setPhoto(false); setShowDims(false); setExploded(showPhoto || !exploded) }
  const toggleDims = () => {
    const on = showPhoto || !showDims
    setPhoto(false)
    setExploded(false)
    setShowDims(on)
    if (on) pickView('side')
  }
  const reset = () => { setExploded(false); setShowDims(false); pickView('iso') }
  const zoom = (dir) => setZoomStep((z) => ({ n: z.n + 1, dir }))

  const rows = [['Shaft d₁', d1], ['Rotary d₃', d3], ['Seat d₇', d7], ['Total l₁', l1], ['Rotary l₃', l3], ['Seat l₄', l4]]
  const segments = [
    ['SAP-MSP', 'Multi-spring seal'], ['TYP-13-13N', 'Series'],
    [codes[0], `Face: ${rotating.name}`], [codes[1], `Seat: ${stationary.name}`], [codes[2], 'Elastomer'], [`D${d1}`, `Shaft ${d1} mm`],
  ]

  return (
    <section className="hm-wrap hm-sec" id="studio" aria-labelledby="hm-studio">
      <div className="hm-head">
        <h2 id="hm-studio">Type 13 / 13N studio</h2>
        <p>The article number describes the seal. Choose faces and shaft size, then turn the 3D model, pull it apart and measure it.</p>
      </div>
      <div className="hm-studio">
        <div className="hm-studio__top">
          <div className="hm-stage" ref={stage}>
            {near && !failed && (
              <div className="hm-stage__model" hidden={showPhoto}>
                <Suspense fallback={<p className="hm-stage__wait">Loading 3D model…</p>}>
                  <SealViewer
                    embedded
                    dims={{ d1, d3, d7, l1, l3, l4 }}
                    materials={{ rotating: rotating.data, stationary: stationary.data }}
                    view={view}
                    exploded={exploded}
                    showDims={showDims}
                    zoomStep={zoomStep}
                    onFail={fail}
                  />
                </Suspense>
              </div>
            )}
            {showPhoto && (
              <img className="hm-stage__photo" src={`/img/home/studio/${codes.join('-').toLowerCase()}.webp`} alt={`Type 13 seal, ${rotating.name} face and ${stationary.name} seat`} width="1500" height="739" />
            )}
            <div className="hm-stage__bar">
              <div role="group" aria-label="View">
                {VIEWS.map(([id, label]) => (
                  <button key={id} type="button" disabled={failed} aria-pressed={!showPhoto && view.id === id} onClick={() => pickView(id)}>{label}</button>
                ))}
              </div>
              <div role="group" aria-label="Display">
                <button type="button" disabled={failed} aria-pressed={!showPhoto && exploded} onClick={toggleExploded}>Exploded</button>
                <button type="button" disabled={failed} aria-pressed={!showPhoto && showDims} onClick={toggleDims}>Dimensions</button>
                <button type="button" disabled={failed} aria-pressed={showPhoto} onClick={() => setPhoto(!photo)}>Image</button>
              </div>
            </div>
            <p className="hm-stage__hint">{failed ? '3D is not available in this browser' : photo ? 'Representative image' : 'Drag to rotate'}</p>
            {!showPhoto && (
              <div className="hm-stage__zoom">
                <button type="button" onClick={() => zoom(-1)} aria-label="Zoom out"><Minus size={18} /></button>
                <button type="button" onClick={() => zoom(1)} aria-label="Zoom in"><Plus size={18} /></button>
                <button type="button" onClick={reset} aria-label="Reset view"><RotateCcw size={17} /></button>
              </div>
            )}
          </div>

          <div className="hm-studio__side">
            <div>
              <h3 id="hm-mats">Faces and elastomer</h3>
              <div className="hm-mats" role="group" aria-labelledby="hm-mats">
                {MATERIALS.map((m, i) => (
                  <button key={m.label} type="button" aria-pressed={i === mat} onClick={() => setMat(i)}>
                    <span aria-hidden="true"><i data-face={m.codes[0]} /><i data-face={m.codes[1]} /></span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="hm-size">
              <label htmlFor="hm-size">Shaft diameter</label>
              <strong data-allow-widow>{d1} mm</strong>
              <input id="hm-size" type="range" min="0" max={SIZES.length - 1} value={size} aria-valuetext={`${d1} millimetres`} onChange={(e) => setSize(Number(e.target.value))} />
            </div>
            <dl className="hm-dims">
              {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{formatNumber(v)} mm</dd></div>)}
            </dl>
          </div>
        </div>
        <div className="hm-sku">
          {segments.map(([code, text], i) => (
            <div key={i} className={i > 1 ? 'is-choice' : ''}><strong data-allow-widow>{code}</strong><span data-allow-widow>{text}</span></div>
          ))}
          <Link className="hm-btn hm-btn--yellow" to={productUrl(sku)}>Open this article <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  )
}
