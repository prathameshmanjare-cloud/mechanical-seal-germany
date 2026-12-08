// Seal Customization Studio. The selected article (route SKU) is the single source of truth:
// every size or material choice opens that article, so model, table, article number and quote always agree.
import { Suspense, lazy, useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check, ChevronRight, ClipboardList, Diameter, Download, House, Image as ImageIcon, Layers, Maximize,
  Minimize, Minus, Plus, RotateCcw, Ruler, Send, Ungroup,
} from 'lucide-react'
import SealDrawing from '../components/SealDrawing'
import { productUrl } from '../lib/site'
import { formatNumber } from '../lib/listing'
import { downloadDatasheet } from './datasheet'
import './studio.css'

const SealViewer = lazy(() => import('./SealViewer'))

const SIZE_PAGE = 14 // two rows of seven
const keep = { replace: true, state: { keepScroll: true } }

export default function Studio({ p, v, name, crumbs, reference, dims, specs, quote, CopySku }) {
  const [view, setView] = useState({ id: 'iso' })
  const [exploded, setExploded] = useState(false)
  const [showDims, setShowDims] = useState(false)
  const [zoomStep, setZoomStep] = useState({ n: 0 })
  const [photo, setPhoto] = useState(false)
  const [failed, setFailed] = useState(false)
  const [full, setFull] = useState(false)
  const [allSizes, setAllSizes] = useState(false)
  const fail = useCallback(() => setFailed(true), [])

  const d = Object.fromEntries(dims.map(([k, val]) => [k, Number(val)]))
  const model = { d1: p.shaftD, d3: d.d3, d7: d.d7, l1: d.l1, l3: d.l3, l4: d.l4 }
  const has3d = !failed && [model.d1, model.d3, model.d7, model.l3, model.l4].every((n) => Number.isFinite(n))
  const showPhoto = photo || !has3d

  const sizes = v?.sizes ?? []
  const at = Math.max(0, sizes.findIndex((s) => s.shaftD === p.shaftD))
  const start = Math.max(0, Math.min(at - 3, sizes.length - SIZE_PAGE))
  const shownSizes = allSizes ? sizes : sizes.slice(start, start + SIZE_PAGE)
  const combo = specs.find(([, k]) => k === 'Material Combination')?.[2]
  const short = (c) => c.replaceAll('Tungsten Carbide', 'TC').replaceAll('Carbon', 'CAR').replaceAll('Ceramic', 'CER').split('/').join(' / ')

  const datasheet = () =>
    downloadDatasheet({
      sku: p.sku,
      title: p.title,
      sections: [
        ['Configuration', [
          ['Series', p.series],
          ['Seal design', p.sealType],
          ...specs.map(([, k, val]) => [k.replace('₁', '1'), val || 'On request']),
        ]],
        ['Dimensions (mm)', [['d1', formatNumber(p.shaftD)], ...dims.filter(([k]) => k !== 'seat').map(([k, val]) => [k, formatNumber(Number(val))])]],
      ],
      note: [
        'Dimensions come from the SAP Parts article master. Please confirm them against your drawing',
        'or existing seal before ordering. SAP Parts Europe GmbH - europe@sapparts.com',
      ],
    })

  return (
    <div className="pd studio">
      <div className="container">
        <nav className="crumbs pd__crumbs" aria-label="Breadcrumb">
          <Link to="/" aria-label="Home"><House size={16} fill="currentColor" /></Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              <ChevronRight size={13} aria-hidden="true" />
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
            </span>
          ))}
        </nav>

        <div className="studio__grid">
          <div className="studio__info">
            <header className="pd__head">
              <p className="pd__eyebrow">Mechanical Seal</p>
              <h1>{name || p.title}</h1>
              <p className="pd__sub">
                {p.sealType && <span>{p.sealType}</span>}
                {reference && <span>Reference: {reference}</span>}
              </p>
            </header>
            <div className="pd__ids">
              <div>
                <ClipboardList size={22} aria-hidden="true" />
                <div><span>Article No.</span><CopySku key={p.sku} sku={p.sku} /></div>
              </div>
              <Link to={quote} className="pd__stock"><Check size={17} aria-hidden="true" /> On Request</Link>
            </div>
          </div>

          <section className={`studio__stage ${full ? 'is-full' : ''}`} aria-label="Seal Customization Studio">
            <header className="studio__bar">
              <h2>Seal Customization Studio</h2>
              <span className="studio__live">{showPhoto ? 'Product image' : 'Interactive Preview'}</span>
              <button type="button" onClick={() => setFull(!full)} aria-label={full ? 'Leave full screen' : 'Full screen'}>
                {full ? <Minimize size={17} /> : <Maximize size={17} />}
              </button>
            </header>

            <div className="studio__bench">
              <div className="studio__blueprint" aria-hidden="true"><SealDrawing /></div>
              {has3d && (
                <div className="studio__model" hidden={showPhoto}>
                  <Suspense fallback={<p className="studio__loading">Loading model…</p>}>
                    <SealViewer
                      dims={model}
                      materials={{ rotating: p.rotatingFace, stationary: p.stationaryFace }}
                      view={view}
                      exploded={exploded}
                      showDims={showDims}
                      zoomStep={zoomStep}
                      onFail={fail}
                    />
                  </Suspense>
                </div>
              )}
              {showPhoto && <img className="studio__photo" src={`/img/article/${p.sku}.webp`} alt={`${p.title}, illustration`} />}
              {!showPhoto && (
                <div className="studio__zoom">
                  <button type="button" onClick={() => setZoomStep((z) => ({ n: z.n + 1, dir: 1 }))} aria-label="Zoom in"><Plus size={17} /></button>
                  <button type="button" onClick={() => setZoomStep((z) => ({ n: z.n + 1, dir: -1 }))} aria-label="Zoom out"><Minus size={17} /></button>
                  <button type="button" onClick={() => { setView({ id: 'iso' }); setExploded(false) }} aria-label="Reset view"><RotateCcw size={16} /></button>
                </div>
              )}
            </div>

            <div className="studio__tools">
              {has3d && (
                <div className="studio__group" role="group" aria-label="View">
                  {[['iso', 'Isometric'], ['side', 'Side'], ['front', 'Front']].map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={!showPhoto && view.id === id} onClick={() => { setPhoto(false); setView({ id }) }}>{label}</button>
                  ))}
                </div>
              )}
              {has3d && (
                <div className="studio__group">
                  <button type="button" aria-pressed={exploded} disabled={showPhoto} onClick={() => setExploded(!exploded)}><Ungroup size={15} /> Exploded</button>
                  <button type="button" aria-pressed={showDims} disabled={showPhoto} onClick={() => { setShowDims(!showDims); if (!showDims) setView({ id: 'side' }) }}><Ruler size={15} /> Dimensions</button>
                </div>
              )}
              {has3d && (
                <div className="studio__group studio__group--end">
                  <button type="button" aria-pressed={photo} onClick={() => setPhoto(!photo)}><ImageIcon size={15} /> Product image</button>
                </div>
              )}
            </div>

            <p className="studio__status" aria-live="polite">
              <strong>Ø {formatNumber(p.shaftD)} mm · {combo}</strong>
              <span>
                {showPhoto
                  ? 'Image for illustration purposes only.'
                  : 'Illustrative model: diameters and lengths from catalogue data. Spring, window and ring details are pending SAP Parts drawings.'}
              </span>
            </p>
          </section>

          <div className="studio__config">
            {sizes.length > 1 && (
              <section className="pd__card pd__sizes">
                <h2>
                  <Diameter size={20} aria-hidden="true" /> Select Shaft Diameter (d₁)
                  {sizes.length > SIZE_PAGE && (
                    <button type="button" onClick={() => setAllSizes(!allSizes)} aria-expanded={allSizes}>{allSizes ? 'Show fewer' : `All ${sizes.length}`}</button>
                  )}
                </h2>
                <div className="pd__sizegrid">
                  {shownSizes.map((s) => (
                    <Link key={s.shaftD} to={productUrl(s.sku)} {...keep} className={`pd__size ${s.shaftD === p.shaftD ? 'is-current' : ''}`} aria-current={s.shaftD === p.shaftD ? 'true' : undefined}>
                      Ø {formatNumber(s.shaftD)}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {v?.materials.length > 1 && (
              <section className="pd__card pd__sizes">
                <h2><Layers size={20} aria-hidden="true" /> Select Material Combination</h2>
                <div className="pd__sizegrid studio__mats">
                  {v.materials.map((m) => (
                    <Link key={m.sku} to={productUrl(m.sku)} {...keep} className={`pd__size ${m.combination === p.materialCombination ? 'is-current' : ''}`} aria-current={m.combination === p.materialCombination ? 'true' : undefined}>
                      {short(m.combination)}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="pd__card pd__specs">
              <h2><ClipboardList size={22} aria-hidden="true" /> Configuration Summary</h2>
              <dl>
                {specs.map(([Icon, k, val]) => (
                  <div key={k}>
                    <dt><Icon size={18} aria-hidden="true" /> {k}</dt>
                    <dd>{val || <Link to={quote}>On request</Link>}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="studio__actions">
              <button type="button" className="btn btn--outline" onClick={datasheet}><Download size={17} /> Download Datasheet</button>
              <Link to={quote} className="btn btn--primary"><Send size={17} /> Request a Quote</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
