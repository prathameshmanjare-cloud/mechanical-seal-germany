// Seal Customization Studio for every article. Spring seals have a live 3D model; the other categories show their
// representative picture. The selected article (route SKU) is the single
// source of truth: every size or material choice opens that article, so model, table, article number and quote always agree.
import { Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronRight, CircleDot, Download, Factory, Hash, Info, Layers, Maximize, Minimize, Minus, Plus, RotateCcw, Ruler, Settings2 } from 'lucide-react'
import { comboCode } from '../../shared/series.mjs'
import MaterialRing from '../components/MaterialRing'
import SealViewer from '../components/SealViewer'
import SeriesCard from '../components/cms/SeriesCard'
import { pageById, productUrl } from '../lib/site'
import { COMBOS, bySeries, cellsOf, comboOf, formatSize, representativeDims, shopCategory, springImage, useSeries } from '../lib/springs'
import { downloadDatasheet } from './datasheet'
import './studio.css'


const SIZE_PAGE = 14 // two rows of seven
const NAME = { Carbon: 'Carbon (CAR)', Ceramic: 'Ceramic (CER)', SiC: 'Silicon carbide (SiC)', 'Tungsten Carbide': 'Tungsten carbide (TC)' }
const mm = (n) => `${formatSize(n)} mm`

// Where the numbered parts sit in the picture of each spring design, in % of its width and height.
// Spring, then rotating face; seat and its O-ring lie in the same place in all of them.
const SPOTS = {
  single: [[17, 34], [54, 43]], multi: [[17, 25], [47, 40]], conical: [[15, 34], [52, 42]], cylindrical: [[13, 36], [53, 40]], wave: [[19, 34], [47, 41]],
}
const SEAT_SPOTS = [[74, 73], [93, 73]]

// The configuration as a parts picture: numbers in the picture and in the list light up together.
function Parts({ p, family, combo }) {
  const [on, setOn] = useState(null)
  const parts = [
    [family.model ? 'Spring design' : 'Category', family.name],
    ['Rotating face', NAME[p.rotatingFace] ?? p.rotatingFace],
    ['Stationary face', NAME[p.stationaryFace] ?? p.stationaryFace],
    ['Secondary seal', p.secondarySeal],
  ].filter(([, val]) => val || family.model) // a seat or a component has no second face
  const spots = family.model ? [...SPOTS[family.id], ...SEAT_SPOTS] : []
  const bind = (i) => family.model && ({ className: on === i ? 'is-on' : undefined, onPointerEnter: () => setOn(i), onPointerLeave: () => setOn(null) })
  return (
    <div className={`sa-parts${family.model ? '' : ' is-plain'}`}>
      <div className="sa-parts__pic" aria-hidden="true">
        <img src={springImage(family, combo)} alt="" width="1203" height="762" loading="lazy" />
        {spots.map(([x, y], i) => <i key={parts[i][0]} {...bind(i)} style={{ left: `${x}%`, top: `${y}%` }}>{i + 1}</i>)}
      </div>
      <dl>
        {parts.map(([k, val], i) => (
          <div key={k} {...bind(i)}>{family.model && <i aria-hidden="true">{i + 1}</i>}<dt>{k}</dt><dd>{val || 'On request'}</dd></div>
        ))}
      </dl>
    </div>
  )
}

// Front view of a shaft in its seal, with the diameter dimensioned.
function ShaftDrawing() {
  return (
    <svg viewBox="0 0 220 220" aria-hidden="true">
      <circle cx="110" cy="110" r="104" /><circle cx="110" cy="110" r="88" />
      <circle className="shaft" cx="110" cy="110" r="66" />
      <path className="axis" d="M110 0V220M0 110H220" />
      <path className="dim" d="M63.3 156.7 156.7 63.3M63.3 156.7l4-13M63.3 156.7l13-4M156.7 63.3l-4 13M156.7 63.3l-13 4" />
    </svg>
  )
}

const FACT_ICONS = [[/dimension/i, Ruler], [/pairing/i, Layers], [/secondary/i, CircleDot], [/configuration/i, Settings2], [/application/i, Factory], [/number/i, Hash]]

// The article text, sorted: opening sentence, "label: value" sentences as facts, the remaining sentences as short texts.
function About({ p, name, family, combo, reference }) {
  const series = (p.series ?? '').toLowerCase()
  const text = (p.description ?? '').replace(/ø(?=\d)/g, 'Ø ').replace(series && `– ${series} series`, () => `– ${name} series`)
  const [opening, ...rest] = text.split(/(?<=[^\s.]{2}\.)\s+(?=[A-Z])/).filter(Boolean)
  // The catalogue opening is long and repeats the size shown in the facts; other wordings stay as they are.
  const kind = opening?.match(/^SAP Parts supplies this (.+?) – .+ for precise dimensional matching, seal replacement/)?.[1]
  const lead = kind ? `${kind[0].toUpperCase()}${kind.slice(1)}, ${name} series, for replacement and servicing.` : opening
  const fact = (s) => s.match(/^([A-Z][^:.;]{3,40}): (.+?)\.?$/)
  const facts = rest.map(fact).filter(Boolean)
  const texts = rest.filter((s) => !fact(s))
  return (
    <section className="sa-about" id="about">
      <div className={`sa-about__pic${family.model ? '' : ' is-photo'}`}>
        <h2>About this article</h2>
        <img src={family.photo ?? springImage(family, combo)} alt="" width="1203" height="761" loading="lazy" />
      </div>
      <div className="sa-about__text">
        {lead && <p className="sa-about__lead">{lead}</p>}
        {facts.length > 0 && (
          <dl>
            {facts.map(([, k, val]) => {
              const Icon = FACT_ICONS.find(([test]) => test.test(k))?.[1] ?? Info
              return (
                <div key={k} className={val.length > 44 ? 'is-long' : undefined}>
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" /><dt>{k}</dt><dd>{val[0].toUpperCase() + val.slice(1)}</dd>
                </div>
              )
            })}
          </dl>
        )}
        {texts.length > 0 && <div className="sa-about__more">{texts.map((s) => <p key={s}>{s}</p>)}</div>}
        {reference && <p className="sa-about__note">Manufacturer names identify catalogue references only. They do not indicate endorsement by, or affiliation with, those companies, or certified interchangeability.</p>}
      </div>
    </section>
  )
}

// Articles with the same series, size and materials that differ in seat, equipment or part number.
function Versions({ versions, more, keep }) {
  const [all, setAll] = useState(false)
  const label = (x, i) => [x.seatType && `Seat ${x.seatType}`, x.oemPn, x.equipmentModel].filter(Boolean).join(', ') || `Version ${i + 2}`
  const shown = all ? versions : versions.slice(0, 6)
  return (
    <section className="sa-versions" id="versions">
      <div className="sa-head">
        <h2>Same size and materials</h2>
        {versions.length > shown.length && <button type="button" onClick={() => setAll(true)}>Show all {versions.length}</button>}
      </div>
      <ul>
        {shown.map((x, i) => (
          <li key={x.sku}><Link to={productUrl(x.sku)} {...keep}><span><strong>{label(x, i)}</strong><span>{x.sku}</span></span><ArrowRight size={18} aria-hidden="true" /></Link></li>
        ))}
      </ul>
      {more > 0 && <p>{more} more in the category list.</p>}
    </section>
  )
}

function Related({ p, family, category, combo, from, back }) {
  const { series } = useSeries(category.id)
  const same = (series ?? []).filter((s) => s.pageId === p.pageId)
  const sized = same.filter((s) => s.sizes.length > 1)
  const others = sized.length ? sized : same
  const at = others.findIndex((s) => s.name === p.series)
  const picks = others.length > 1 ? [1, 2, 3, 4].map((k) => others[(at + k) % others.length]).filter((s, i, a) => s.name !== p.series && a.indexOf(s) === i) : []
  // Small groups are filled up with other series of the same category.
  for (const s of series ?? []) if (picks.length < 4 && s.pageId !== p.pageId) picks.push(s)
  if (!picks.length) return null
  return (
    <section className="sa-more" id="more">
      <div className="sa-head">
        <h2>{family.model ? `More ${family.name.toLowerCase()} series` : `More ${family.name}`}</h2>
        <Link to={back}>View all <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <div className="sa-more__cards">
        {picks.map((s) => {
          const size = s.sizes.includes(p.shaftD) ? p.shaftD : 0
          return <SeriesCard key={s.name} hit={{ s, sizes: size ? [size] : s.sizes, combos: s.combos, articles: cellsOf(s).filter((x) => !size || x.d === size).length }} size={size} combo={combo} from={from} />
        })}
      </div>
    </section>
  )
}

// d3 as d₃; other keys of the catalogue (da, dn, s) stay as they are.
const dimLabel = (k) => k.replace(/^([a-z])(\d)$/, (_, a, n) => a + '₀₁₂₃₄₅₆₇₈₉'[n])

export default function Studio({ p, v, name, family, crumbs, reference, dims, quote, CopySku }) {
  const { state } = useLocation()
  const from = state?.from ?? '' // the shop page the visitor came from, with its filters
  const keep = { replace: true, state: { keepScroll: true, from } }
  const [view, setView] = useState({ id: 'iso' })
  const [exploded, setExploded] = useState(false)
  const [showDims, setShowDims] = useState(false)
  const [zoomStep, setZoomStep] = useState({ n: 0 })
  const [photo, setPhoto] = useState(false)
  const [failed, setFailed] = useState(!family.model)
  const [full, setFull] = useState(false)
  const [allSizes, setAllSizes] = useState(false)
  const fail = useCallback(() => setFailed(true), [])

  useEffect(() => {
    if (!full) return undefined
    const close = (e) => e.key === 'Escape' && setFull(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [full])

  // Catalogue dimensions where the article has them, otherwise representative proportions for its shaft size.
  const d = Object.fromEntries(dims.map(([k, val]) => [k, Number(val)]))
  const complete = family.model && p.shaftD != null && ['d3', 'd7', 'l3', 'l4'].every((k) => Number.isFinite(d[k]))
  const model = complete ? { d1: p.shaftD, d3: d.d3, d7: d.d7, l3: d.l3, l4: d.l4 } : family.model && representativeDims(p.shaftD ?? 40, family.id)
  const showPhoto = photo || failed

  const sizes = v?.sizes ?? []
  const at = Math.max(0, sizes.findIndex((s) => s.shaftD === p.shaftD))
  const start = Math.max(0, Math.min(at - 4, sizes.length - SIZE_PAGE))
  const shownSizes = allSizes ? sizes : sizes.slice(start, start + SIZE_PAGE)
  const combo = comboCode(p.materialCombination)
  const label = comboOf(combo)?.label ?? p.materialCombination
  const materials = v?.materials ?? [{ combination: p.materialCombination, sku: p.sku }]
  const rank = (c) => (COMBOS.findIndex((x) => x.code === c.code) + 1) || 99
  const choices = materials.map((m) => ({ ...comboOf(comboCode(m.combination)), sku: m.sku })).filter((c) => c.code).sort((a, b) => rank(a) - rank(b))
  // Typ 13 / 13N has one picture per article; the other series share the picture of their spring design.
  const picture = complete ? `/img/article/${p.sku}.webp` : springImage(family, combo)

  const has = (k) => Number.isFinite(d[k])
  const summary = [
    ['Seal design', p.sealType],
    ...[
      ['Rotating face', NAME[p.rotatingFace] ?? p.rotatingFace],
      ['Stationary face', NAME[p.stationaryFace] ?? p.stationaryFace],
      ['Secondary seal', p.secondarySeal],
    ].filter(([, val]) => val || family.model),
    ['Shaft diameter d₁', p.shaftD != null && mm(p.shaftD)],
    ...(family.model ? [] : dims.map(([k, val]) => (k === 'seat' ? ['Seat', val] : k === 'dash' ? ['O-ring dash number', val] : [`Dimension ${dimLabel(k)}`, Number.isFinite(Number(val)) ? mm(Number(val)) : val]))),
    family.model && has('d3') && has('d7') && ['Rotary unit d₃ / seat d₇', `${formatSize(d.d3)} / ${mm(d.d7)}`],
    family.model && has('l1') && has('l3') && has('l4') && ['Lengths l₁ / l₃ / l₄', `${formatSize(d.l1)} / ${formatSize(d.l3)} / ${mm(d.l4)}`],
    p.seatOd != null && ['Seat outside diameter', mm(p.seatOd)],
    p.installLength != null && ['Installation length', mm(p.installLength)],
    !complete && !dims.length && ['Other dimensions', null],
    p.seatType && ['Stationary seat type', p.seatType],
    p.configuration && ['Configuration', p.configuration],
    p.balance && ['Hydraulic balance', p.balance],
    p.application && ['Application', p.application],
    p.mpn && ['Manufacturer part number', p.mpn],
    p.oemPn && ['OEM part number', p.oemPn],
    p.equipmentManufacturer && ['Equipment manufacturer', p.equipmentManufacturer],
    p.equipmentModel && ['Equipment model', p.equipmentModel],
    ['Temperature, pressure, speed', null],
  ].filter(Boolean)

  // Shown in the parts picture and the shaft drawing; the remaining values follow as facts.
  const pictured = ['Rotating face', 'Stationary face', 'Secondary seal', 'Shaft diameter d₁']
  const facts = summary.filter(([k, val]) => val && !pictured.includes(k))
  const open = summary.filter(([k, val]) => !val && !pictured.includes(k)).map(([k]) => k)

  // SAP-SSP-GD-A1-CAR-SIC-FKM-D40 read part by part. Articles without a size have no such pattern.
  const [series, size] = p.sku.split(`-${combo}-`)
  const parts = combo.split('-')
  const roles = parts.length === 3 ? ['Rotating', 'Stationary', 'Elastomer'] : parts.length === 2 && p.secondarySeal ? ['Face', 'Elastomer'] : null
  const code = /^D\d/.test(size ?? '') && roles ? [[series, 'Series'], ...parts.map((x, i) => [x, roles[i]]), [size, 'Shaft']] : null

  const category = shopCategory(pageById(p.pageId))
  const back = from || category.url
  const versions = v?.versions ?? []
  const hasAbout = Boolean(p.description || reference)
  const jump = (id) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }

  const plain = (s) => s.replace(/[₀-₉]/g, (c) => c.charCodeAt(0) - 8320)
  const datasheet = () =>
    downloadDatasheet({
      sku: p.sku,
      title: p.title,
      sections: [['Configuration', [['Series', p.series], ...summary.map(([k, val]) => [plain(k), val || 'On request'])]]],
      note: [
        'Dimensions come from the SAP Parts article master. Please confirm them against your drawing',
        'or existing seal before ordering. SAP Parts Europe GmbH - europe@sapparts.com',
      ],
    })

  const show = (id) => { setPhoto(false); setExploded(false); if (id !== 'side') setShowDims(false); setView({ id }) }
  const tools = [
    ...[['iso', 'Isometric'], ['side', 'Side'], ['front', 'Front']].map(([id, text]) => ({ text, on: !showPhoto && !exploded && view.id === id, go: () => show(id) })),
    { text: 'Exploded', on: !showPhoto && exploded, go: () => { setPhoto(false); setShowDims(false); setExploded(showPhoto || !exploded) } },
    p.shaftD != null && {
      text: 'Dimensions', on: !showPhoto && showDims,
      go: () => {
        const on = showPhoto || !showDims
        setPhoto(false)
        setExploded(false)
        setShowDims(on)
        if (on) setView({ id: 'side' })
      },
    },
  ].filter(Boolean)

  return (
    <div className="pd studio">
      <header className="sa-hero">
        <div className="sa-wrap">
          <div className="sa-nav">
            <Link className="sa-nav__back" to={back}><ArrowLeft size={18} aria-hidden="true" /> {bySeries(category) ? 'All series' : 'All articles'}</Link>
            <nav aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              {crumbs.map((c) => (
                <span key={c.label}>
                  <ChevronRight size={14} aria-hidden="true" />
                  {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                </span>
              ))}
            </nav>
          </div>
          <div className="sa-title">
            <div>
              <h1>{name}</h1>
              <p>{[p.sealType ?? family.name, p.shaftD != null && `Ø ${formatSize(p.shaftD)} mm`, comboOf(p.materialCombination && comboCode(p.materialCombination))?.label].filter(Boolean).join(', ')}{reference && `. Reference: ${reference}`}</p>
            </div>
            <nav aria-label="On this page">
              {[['summary', 'Configuration'], versions.length > 0 && ['versions', 'Versions'], hasAbout && ['about', 'About'], ['more', 'More series']].filter(Boolean).map(([id, text]) => (
                <button key={id} type="button" onClick={() => jump(id)}>{text}</button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="studio__grid">
          <section className={`studio__stage ${full ? 'is-full' : ''}`} aria-label="Seal Customization Studio">
            <header className="studio__bar">
              <h2>Seal Customization Studio</h2>
              <span>{showPhoto ? 'Product image' : 'Interactive 3D'}</span>
              <button type="button" onClick={() => setFull(!full)} aria-label={full ? 'Leave full screen' : 'Full screen'}>
                {full ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </header>

            <div className="studio__bench">
              {!failed && (
                <div className="studio__model" hidden={showPhoto}>
                  <Suspense fallback={<p className="studio__loading">Loading model…</p>}>
                    <SealViewer
                      dims={model}
                      family={family.id}
                      shaftOnly={!complete}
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
              {showPhoto && <img className="studio__photo" src={picture} alt={`${name}, representative picture`} />}
              {!showPhoto && (
                <div className="studio__zoom">
                  <button type="button" onClick={() => setZoomStep((z) => ({ n: z.n + 1, dir: 1 }))} aria-label="Zoom in"><Plus size={18} /></button>
                  <button type="button" onClick={() => setZoomStep((z) => ({ n: z.n + 1, dir: -1 }))} aria-label="Zoom out"><Minus size={18} /></button>
                  <button type="button" onClick={() => show('iso')} aria-label="Reset view"><RotateCcw size={17} /></button>
                </div>
              )}
            </div>

            <div className="studio__tools" role="group" aria-label="View">
              {!failed && tools.map((t) => <button key={t.text} type="button" aria-pressed={t.on} onClick={t.go}>{t.text}</button>)}
              {!failed && <button type="button" aria-pressed={photo} onClick={() => setPhoto(!photo)}>Product image</button>}
            </div>

            <p className="studio__status" aria-live="polite">
              <strong>{p.shaftD != null && `Ø ${mm(p.shaftD)}, `}{label}</strong>
              <span>
                {!family.model
                  ? 'Representative picture. Please confirm the dimensions against your drawing or existing seal before ordering.'
                  : showPhoto
                  ? 'Representative picture.'
                  : complete
                    ? 'Diameters and lengths come from catalogue data. Spring and ring details are illustrative.'
                    : p.shaftD != null
                      ? 'Shaft diameter and materials come from catalogue data. Other proportions are representative.'
                      : 'Materials come from catalogue data. Size on request, proportions are representative.'}
              </span>
            </p>
          </section>

          <div className="studio__config">
            {sizes.length > 0 && (
              <section>
                <div className="studio__title">
                  <h2>Shaft diameter in mm</h2>
                  {sizes.length > SIZE_PAGE && (
                    <button type="button" onClick={() => setAllSizes(!allSizes)} aria-expanded={allSizes}>{allSizes ? 'Show fewer' : `All ${sizes.length} sizes`}</button>
                  )}
                </div>
                <div className="studio__sizes">
                  {shownSizes.map((s) => (
                    <Link key={s.shaftD} to={productUrl(s.sku)} {...keep} aria-current={s.shaftD === p.shaftD ? 'true' : undefined}>{formatSize(s.shaftD)}</Link>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2>Material combination</h2>
              <div className="studio__mats">
                {choices.map((c) => (
                  <Link key={c.code} to={productUrl(c.sku)} {...keep} className="matcard" aria-current={c.code === combo ? 'true' : undefined}>
                    <MaterialRing faces={c.faces} />
                    <span><strong>{c.label}</strong><span>{c.long}</span></span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="sa-order">
              <h2>Your article number</h2>
              <CopySku key={p.sku} sku={p.sku} />
              {code && (
                <dl className={code.length < 5 ? 'is-short' : undefined}>
                  {code.map(([part, meaning]) => <div key={meaning}><dt>{meaning}</dt><dd>{part}</dd></div>)}
                </dl>
              )}
              <div className="sa-order__go">
                <Link to={quote}>Request a quote <ArrowRight size={19} aria-hidden="true" /></Link>
                <button type="button" onClick={datasheet}><Download size={18} aria-hidden="true" /> Data sheet</button>
              </div>
            </section>
          </div>
        </div>

        <section className="sa-summary" id="summary">
          <div className="sa-head"><h2>Configuration summary</h2></div>
          <div className="sa-summary__grid">
            <Parts p={p} family={family} combo={combo} />
            <div className="sa-shaft">
              <ShaftDrawing />
              <h3>Shaft diameter d₁</h3>
              <p>{p.shaftD != null ? <>{formatSize(p.shaftD)}<span> mm</span></> : <Link to={quote}>On request</Link>}</p>
            </div>
            <dl className="sa-facts">
              {facts.map(([k, val]) => <div key={k}><dt>{k}</dt><dd data-allow-widow>{val}</dd></div>)}
            </dl>
            <div className="sa-open">
              <div>
                <h3>On request</h3>
                <p>{open.join('. ')}</p>
              </div>
              <Link to={quote}>Ask for these values <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
        </section>

        {versions.length > 0 && <Versions key={p.sku} versions={versions} more={v.moreVersions} keep={keep} />}

        {hasAbout && <About p={p} name={name} family={family} combo={combo} reference={reference} />}

        <Related p={p} family={family} category={category} combo={combo} from={from} back={back} />
      </div>
    </div>
  )
}
