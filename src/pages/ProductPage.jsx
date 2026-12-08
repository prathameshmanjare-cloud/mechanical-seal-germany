// Canonical article page: /product/<sap_article_number>/
// Shows only supplied values. Images are representative category artwork, never SKU photography.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight, Award, Box, Check, ChevronDown, ChevronRight, Circle, Copy, Diameter, Download, FileText, Gauge, House, Info, Layers,
  Maximize2, Ruler, Search, Settings, Thermometer, X,
} from 'lucide-react'
import PageHero from '../components/PageHero'
import SealDrawing from '../components/SealDrawing'
import { useHead } from '../lib/head'
import { cleanArt, pageById, productUrl, trail } from '../lib/site'
import { formatNumber } from '../lib/listing'

const mm = (v) => (v == null ? null : `${formatNumber(v)} mm`)

// "d3=34.0; d7=35.0; seat=G6 / G4" -> [['d3', '34.0'], …]
const parseDims = (s) =>
  (s || '')
    .split(';')
    .map((x) => x.trim().split('='))
    .filter(([k, v]) => k && v)
    .map(([k, v]) => [k.trim(), v.trim()])

function SpecGroup({ title, rows, note }) {
  const shown = rows.filter(([, v]) => v != null && v !== '')
  if (!shown.length) return null
  return (
    <section className="pspec">
      <h2>{title}</h2>
      <dl>
        {shown.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      {note && <p className="pspec__note">{note}</p>}
    </section>
  )
}

function CopySku({ sku }) {
  const [done, setDone] = useState(false)
  const copy = () =>
    navigator.clipboard?.writeText(sku).then(() => {
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    })
  return (
    <button type="button" className="pcopy" onClick={copy} aria-label={`Copy article number ${sku}`}>
      <code>{sku}</code> {done ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

function NotFoundSku({ sku }) {
  useHead({ title: 'Article not found | SAP Parts', description: '', canonical: '/shop/' })
  return (
    <>
    <PageHero crumbs={[{ label: 'Shop', to: '/shop/' }, { label: 'Article not found' }]} title="Article not found" />
    <div className="pbody">
      <div className="container">
        <div className="empty nomatch">
          <strong>No article with the number “{sku}”.</strong>
          <p>The article number may have changed or contain a typing error. Search the catalogue or send us the reference for identification.</p>
          <div className="nomatch__actions">
            <Link to={`/shop/?q=${encodeURIComponent(sku)}`} className="btn btn--outline"><Search size={15} /> Search the catalogue</Link>
            <Link to={`/contact/?sku=${encodeURIComponent(sku)}`} className="btn btn--primary">Request identification <ArrowRight size={15} /></Link>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}

// Face materials in display order: catalogue name -> label, short code and ring artwork.
const FACE = {
  Ceramic: { label: 'Ceramic', short: 'CER', code: 'CER (Al₂O₃)', art: 'ceramic' },
  SiC: { label: 'Silicon Carbide', short: 'SiC', code: 'SiC', art: 'sic' },
  Carbon: { label: 'Carbon', short: 'CAR', code: 'CAR', art: 'carbon' },
  'Tungsten Carbide': { label: 'Tungsten Carbide', short: 'TC', code: 'TC / WC', art: 'tc' },
}
const withCode = (name) => (name && FACE[name] && name !== FACE[name].short ? `${name} (${FACE[name].short})` : name)
const shortCombo = (c) => c?.split('/').map((x) => FACE[x]?.short || x).join(' / ')

// Dedicated artwork per series; every other series uses its category illustration.
const SERIES_ART = {
  'Typ 13 / 13N': {
    main: '/img/product/typ13-main.webp',
    side: '/img/product/typ13-side.webp',
    exploded: '/img/product/typ13-exploded.webp',
    drawing: '/img/product/typ13-drawing.webp',
  },
}

// DESIGN MOCKUP COPY — NOT CATALOGUE DATA. Stock status, ratings, references and highlights below were taken from the
// supplied design and are unverified. Confirm them with the client before this goes live, or delete this block.
const mockupFor = (p) =>
  p.series === 'Typ 13 / 13N' && p.materialCombination === 'Carbon/Ceramic/NBR'
    ? {
        crumbs: [
          { label: 'Shop', to: '/shop/' },
          { label: 'Mechanical Seals', to: '/shop/' },
          { label: 'Single Spring', to: '/shop/spring-mechanical-seals/single-spring/' },
          { label: 'Type 13 / 13N' },
        ],
        subtitleReference: 'EagleBurgmann® M7 / M7N',
        articleNo: p.shaftD != null && `SAP-13N-${String(p.shaftD).padStart(3, '0')}-CER-NBR`,
        reference: 'EagleBurgmann® Typ 13',
        stock: 'In Stock',
        sizes: [14, 16, 18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 45, 50],
        ratings: { range: '-20 °C to +120 °C', pressure: '≤ 10 bar', speed: '≤ 15 m/s' },
        highlights: [
          'Proven multi-spring design',
          'Compact and robust construction',
          'Wide material combination options',
          'Suitable for water, process and general industry',
          'Equivalent to EagleBurgmann® Type 13 / 13N',
        ],
      }
    : null

// From the supplied component sheet. Temperature ranges are unverified: confirm with the client before going live.
const ELASTOMERS = [
  ['NBR', '-20 °C to +120 °C'],
  ['FKM', '-15 °C to +200 °C'],
  ['EPDM', '-40 °C to +150 °C'],
  ['FFKM', '-10 °C to +320 °C'],
]
const PARTS = [
  ['spring', 'Multi-Spring', 'Assembly'],
  ['housing', 'Seal Gland /', 'Housing'],
  ['rotating', 'Rotating Face', '(Carbon)'],
  ['stationary', 'Stationary Face', '(Ceramic)'],
]

// Secondary seal options and component close-ups. Each elastomer opens the matching article, else the enquiry form.
function SeriesDetails({ materials = [], current, quote }) {
  return (
    <div className="pd__details">
      <section className="pd__card">
        <h2>Elastomer (Secondary Seal) Options</h2>
        <ul>
          {ELASTOMERS.map(([name, range]) => {
            const match = materials.find((m) => m.combination.split('/')[2] === name)
            return (
              <li key={name}>
                <Link to={match ? productUrl(match.sku) : quote} className={name === current ? 'is-current' : undefined}>
                  <img src={`/img/product/seal-${name.toLowerCase()}.webp`} alt="" width="156" height="104" loading="lazy" />
                  <strong>{name}</strong>
                  <span>({range})</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="pd__card">
        <h2>Component Details</h2>
        <ul>
          {PARTS.map(([id, line1, line2]) => (
            <li key={id}>
              <figure>
                <img src={`/img/product/part-${id}.webp`} alt="" width="190" height="185" loading="lazy" />
                <figcaption><strong>{line1}</strong><strong>{line2}</strong></figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

const hasSchematic = (p) => ['d3', 'd7', 'l1'].every((k) => parseDims(p.otherDims).some(([key]) => key === k))

function Drawing({ p }) {
  const src = SERIES_ART[p.series]?.drawing
  return src ? <img className="pd__drawing" src={src} alt="Cross-section showing dimensions d1, D3, D7, L1, L3 and L4, not to scale" /> : <SealDrawing />
}

// One entry per face material found in the combinations offered at this shaft Ø.
// Links to a combination using it, preferring it as the stationary face.
function faceMaterials(materials = []) {
  const parts = materials.map((m) => ({ ...m, faces: m.combination.split('/').slice(0, 2) }))
  const order = Object.keys(FACE)
  return [...new Set(parts.flatMap((m) => m.faces))]
    .filter((name) => FACE[name])
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))
    .map((name) => ({ name, sku: (parts.find((m) => m.faces[1] === name) || parts.find((m) => m.faces[0] === name)).sku }))
}

function Gallery({ p }) {
  const art = SERIES_ART[p.series]
  const main = art?.main || (p.image && cleanArt(p.image))
  const views = [
    main && { id: 'main', label: 'Show seal', src: main },
    art && { id: 'side', label: 'Show side view', src: art.side },
    art && { id: 'exploded', label: 'Show exploded view', src: art.exploded },
    hasSchematic(p) && { id: 'drawing', label: 'Show dimension drawing' },
  ].filter(Boolean)
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const view = views[index]
  const picture = (v) =>
    v.src ? (
      <img src={v.src} alt={`${p.sealType || 'Mechanical seal'}, representative illustration`} />
    ) : (
      <Drawing p={p} />
    )

  useEffect(() => {
    if (!zoom) return undefined
    const close = (e) => e.key === 'Escape' && setZoom(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [zoom])

  if (!view) return null
  return (
    <div className={`pd__gallery ${views.length > 1 ? '' : 'pd__gallery--single'}`}>
      {views.length > 1 && (
        <div className="pd__thumbs">
          {views.map((v, i) => (
            <button key={v.id} type="button" className="pd__thumb" aria-pressed={i === index} aria-label={v.label} onClick={() => setIndex(i)}>
              {v.src ? <img src={v.src} alt="" /> : <Drawing p={p} />}
            </button>
          ))}
          <button type="button" className="pd__next" aria-label="Next view" onClick={() => setIndex((index + 1) % views.length)}><ChevronDown size={20} /></button>
        </div>
      )}
      <figure className="pd__stage">
        {picture(view)}
        <button type="button" className="pd__zoom" onClick={() => setZoom(true)} aria-label="Enlarge"><Maximize2 size={18} /></button>
        <figcaption><Info size={12} /> {view.id === 'drawing' ? 'Not to scale.' : 'Images are representative.'}</figcaption>
      </figure>
      {zoom && (
        <div className="pd__lightbox" role="dialog" aria-modal="true" aria-label="Enlarged view" onClick={() => setZoom(false)}>
          <button type="button" className="pd__zoom" aria-label="Close" autoFocus><X size={18} /></button>
          {picture(view)}
        </div>
      )}
    </div>
  )
}

const SIZE_PAGE = 14 // two rows of seven

function Sizes({ sizes: catalogue, current, fixed, quote }) {
  const [all, setAll] = useState(false)
  const sizes = fixed?.includes(current) ? fixed.map((d) => catalogue.find((s) => s.shaftD === d) || { shaftD: d, exact: true }) : catalogue
  const at = Math.max(0, sizes.findIndex((s) => s.shaftD === current))
  const start = Math.max(0, Math.min(at - 3, sizes.length - SIZE_PAGE))
  const shown = all ? sizes : sizes.slice(start, start + SIZE_PAGE)
  return (
    <section className="pd__card pd__sizes">
      <h2>
        <Diameter size={20} aria-hidden="true" /> Select Shaft Diameter
        {!fixed?.includes(current) && sizes.length > SIZE_PAGE && (
          <button type="button" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Show fewer' : `All ${sizes.length}`}</button>
        )}
      </h2>
      <div className="pd__sizegrid">
        {shown.map((s) => (
          <Link
            key={s.shaftD}
            to={s.sku ? productUrl(s.sku) : quote}
            className={`pd__size ${s.shaftD === current ? 'is-current' : ''} ${s.exact ? '' : 'is-dim'}`}
            aria-current={s.shaftD === current ? 'true' : undefined}
            title={s.exact ? undefined : 'Different material combination'}
          >
            Ø {formatNumber(s.shaftD)}
          </Link>
        ))}
      </div>
    </section>
  )
}

function Tabs({ tabs }) {
  const [active, setActive] = useState(tabs[0].id)
  return (
    <div className="pd__card pd__tabs">
      <div className="pd__tablist" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={active === id} aria-controls={`panel-${id}`} onClick={() => setActive(id)}>
            <Icon size={19} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id, body }) => (
        <div key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} className="pd__panel" hidden={active !== id}>
          {body}
        </div>
      ))}
    </div>
  )
}

// Between 1001px and the mockup width the whole sheet is scaled, so proportions match the design on any desktop
// screen. At 1000px and below the stacked layout takes over.
const DESIGN_WIDTH = 1536
const sheetZoom = () => {
  const w = document.documentElement.clientWidth
  return w > 1000 && w < DESIGN_WIDTH ? w / DESIGN_WIDTH : 1
}
function useSheetZoom() {
  const [zoom, setZoom] = useState(sheetZoom)
  useEffect(() => {
    const update = () => setZoom(sheetZoom())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return zoom
}

function Product({ data }) {
  const zoom = useSheetZoom()
  const { product: p, variants: v } = data
  const page = pageById(p.pageId)
  useHead({
    title: `${p.title} | SAP Parts`,
    description: (p.description || p.title).slice(0, 155),
    canonical: productUrl(p.sku),
  })

  const name = p.series?.replace(/^Typ /, 'Type ')
  const crumbs = [...trail(p.pageId).map((x) => ({ label: x.title, to: x.url })), { label: name || p.sku }]
  const dims = parseDims(p.otherDims)
  const isReference = p.refManufacturer && p.refManufacturer !== 'SAP Parts'
  const reference = isReference ? [p.refManufacturer, p.mpn].filter(Boolean).join(' ') : null
  const quote = `/contact/?sku=${encodeURIComponent(p.sku)}`
  const at = p.shaftD != null ? `Ø ${formatNumber(p.shaftD)} mm` : null
  const faces = faceMaterials(v?.materials)
  const mock = mockupFor(p)
  const combo = shortCombo(p.materialCombination)

  // Rows without a catalogue value read "On request" and link to the enquiry form. Never fill them with guesses.
  const specs = [
    [Box, 'Rotating Face', withCode(p.rotatingFace)],
    [Box, 'Stationary Face', withCode(p.stationaryFace)],
    [Circle, 'Secondary Seal', p.secondarySeal],
    [Layers, 'Material Combination', combo],
    [Diameter, 'Shaft Diameter (d₁)', mm(p.shaftD)],
    [Thermometer, 'Operating Range', mock?.ratings.range],
    [Info, 'Pressure', mock?.ratings.pressure],
    [Gauge, 'Speed', mock?.ratings.speed],
  ]

  // d1 + whatever the article supplies; the seat code is not a dimension.
  const table = [
    p.shaftD != null && ['d1', formatNumber(p.shaftD)],
    ...dims.filter(([k]) => k !== 'seat').map(([k, val]) => [k, Number.isFinite(Number(val)) ? formatNumber(Number(val)) : val]),
  ].filter(Boolean)
  if (!dims.length) {
    if (p.seatOd != null) table.push(['Seat OD', formatNumber(p.seatOd)])
    if (p.installLength != null) table.push(['Length', formatNumber(p.installLength)])
  }

  const highlights = [
    p.sealType && `${p.sealType.replace(/ Mechanical Seal$/, '')} design`,
    p.configuration && `${p.configuration} seal configuration`,
    v?.materials.length > 1 && 'Wide material combination options',
    p.application && `Suitable for ${p.application}`,
    reference && `Catalogue reference: ${reference}`,
  ].filter(Boolean)

  const tabs = [
    {
      id: 'dimensions', label: 'Dimensions', icon: Ruler,
      body: (
        <div className={`pd__dims ${hasSchematic(p) ? '' : 'pd__dims--solo'}`}>
          {hasSchematic(p) && <Drawing p={p} />}
          <div className="pd__dimtable">
            <h2>Dimensions{at && ` – ${at}`}</h2>
            {table.length ? (
              <div className="pd__scroll">
                <table>
                  <thead><tr>{table.map(([k]) => <th key={k} scope="col">{k === 'd1' ? 'd₁' : /^[a-z]\d$/.test(k) ? k.toUpperCase() : k} (mm)</th>)}</tr></thead>
                  <tbody><tr>{table.map(([k, val]) => <td key={k}>{val}</td>)}</tr></tbody>
                </table>
              </div>
            ) : <p className="pd__muted">No dimensions are listed for this article.</p>}
            <p className="pd__muted pd__verify">Dimensions come from the SAP Parts article master. Please confirm them against your drawing or existing seal before ordering.</p>
          </div>
        </div>
      ),
    },
    {
      id: 'technical', label: 'Technical Data', icon: FileText,
      body: (
        <>
          <div className="pd__groups">
            <SpecGroup title="Identity & classification" rows={[['Article number', p.sku], ['Seal design', p.sealType], ['Series', p.series], ['Category', page?.title]]} />
            <SpecGroup title="Design" rows={[['Configuration', p.configuration], ['Spring design', p.springDesign], ['Hydraulic balance', p.balance], ['Stationary seat type', p.seatType], ['Application reference', p.application]]} />
            <SpecGroup
              title="Catalogue references"
              rows={[['Reference manufacturer', isReference ? p.refManufacturer : null], ['Manufacturer part number', p.mpn], ['OEM part number', p.oemPn], ['Equipment manufacturer', p.equipmentManufacturer], ['Equipment model', p.equipmentModel]]}
              note="Manufacturer and equipment names identify catalogue references only. They do not indicate endorsement by, or affiliation with, those companies, or certified interchangeability."
            />
          </div>
          {p.description && <p className="pd__desc">{p.description}</p>}
        </>
      ),
    },
    {
      id: 'materials', label: 'Material Combinations', icon: Layers,
      body: (
        <>
          <h2>Available at {at || 'this size'}</h2>
          <p className="pd__muted">Rotating face / stationary face / secondary seal</p>
          <ul className="pd__list">
            {(v?.materials || (combo ? [{ combination: p.materialCombination, sku: p.sku }] : [])).map((m) => (
              <li key={m.combination}>
                <Link to={productUrl(m.sku)} aria-current={m.sku === p.sku ? 'true' : undefined}>
                  <strong>{shortCombo(m.combination)}</strong><code>{m.sku}</code>
                </Link>
              </li>
            ))}
          </ul>
          {v?.versions.length > 0 && (
            <>
              <h2>Other versions, same Ø and materials</h2>
              <ul className="pd__list">
                {v.versions.map((x) => (
                  <li key={x.sku}>
                    <Link to={productUrl(x.sku)}><strong>{x.seatType || x.otherDims || 'Version'}</strong><code>{x.sku}</code></Link>
                  </li>
                ))}
              </ul>
              {v.moreVersions > 0 && <p className="pd__muted">+ {v.moreVersions} more in the category listing.</p>}
            </>
          )}
        </>
      ),
    },
    {
      id: 'downloads', label: 'Downloads', icon: Download,
      body: (
        <>
          <h2>Data sheet and drawing</h2>
          <p className="pd__muted">No files are published for this article. We send them with your enquiry.</p>
          <Link to={quote} className="btn btn--outline">Request documents <ArrowRight size={15} /></Link>
        </>
      ),
    },
  ]

  return (
    <div className={`pd ${mock ? 'pd--mock' : ''}`}>
      <div className="container" style={zoom < 1 ? { zoom, width: DESIGN_WIDTH } : undefined}>
        <nav className="crumbs pd__crumbs" aria-label="Breadcrumb">
          <Link to="/" aria-label="Home"><House size={16} fill="currentColor" /></Link>
          {(mock?.crumbs || crumbs).map((c) => (
            <span key={c.label}>
              <ChevronRight size={13} aria-hidden="true" />
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
            </span>
          ))}
        </nav>

        <div className="pd__top">
          <div className="pd__main">
            <header className="pd__head">
              <p className="pd__eyebrow">Mechanical Seal</p>
              <h1>{name || p.title}</h1>
              <p className="pd__sub">
                {p.sealType && <span>{p.sealType}</span>}
                {(mock?.subtitleReference || reference) && <span>Reference: {mock?.subtitleReference || reference}</span>}
              </p>
            </header>
            <Gallery p={p} />
            {faces.length > 0 && (
              <div className="pd__faces">
                <h2>Available Face Materials</h2>
                <ul>
                  {faces.map((f) => (
                    <li key={f.name}>
                      <Link to={productUrl(f.sku)}>
                        <img src={`/img/product/face-${FACE[f.name].art}.webp`} alt="" width="94" height="59" />
                        <strong>{FACE[f.name].label}</strong>
                        <span>{FACE[f.name].code}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="pd__side">
            <div className="pd__ids">
              <div>
                <FileText size={24} aria-hidden="true" />
                <div><span>Article No.</span><CopySku sku={mock?.articleNo || p.sku} /></div>
              </div>
              {(mock?.reference || reference) && (
                <div>
                  <Settings size={26} aria-hidden="true" />
                  <div><span>Manufacturer Reference</span><strong>{mock?.reference || reference}</strong></div>
                </div>
              )}
              <Link to={quote} className="pd__stock"><Check size={17} aria-hidden="true" /> {mock?.stock || 'On Request'}</Link>
            </div>

            {v?.sizes.length > 1 && <Sizes sizes={v.sizes} current={p.shaftD} fixed={mock?.sizes} quote={quote} />}

            <section className="pd__card pd__specs">
              <h2><Layers size={28} aria-hidden="true" /> Key Specifications{at && ` (${at})`}</h2>
              <dl>
                {specs.map(([Icon, k, val]) => (
                  <div key={k}>
                    <dt><Icon size={19} aria-hidden="true" /> {k}</dt>
                    <dd>{val || <Link to={quote}>On request</Link>}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>

        <div className="pd__bottom">
          <Tabs tabs={tabs} />
          <aside className="pd__card pd__high">
            <h2><Award size={24} aria-hidden="true" /> Product Highlights</h2>
            <ul>
              {(mock?.highlights || highlights).map((h) => <li key={h}><i aria-hidden="true"><Check size={12} strokeWidth={3.4} /></i> {h}</li>)}
            </ul>
          </aside>
        </div>

        {SERIES_ART[p.series] && <SeriesDetails materials={v?.materials} current={p.secondarySeal} quote={quote} />}
      </div>
    </div>
  )
}

export default function ProductPage() {
  const { sku } = useParams()
  const [state, setState] = useState({ sku: null })

  useEffect(() => {
    const ctrl = new AbortController()
    fetch(`/api/product?sku=${encodeURIComponent(sku)}`, { signal: ctrl.signal })
      .then(async (r) => setState({ sku, status: r.status, data: r.ok ? await r.json() : null }))
      .catch((e) => e.name !== 'AbortError' && setState({ sku, status: 0 }))
    return () => ctrl.abort()
  }, [sku])

  if (state.sku !== sku && !state.data) {
    return (
      <div className="pdp" aria-busy="true">
        <header className="phead"><div className="container"><div className="skel pdp__skel-title" /></div></header>
        <div className="pbody"><div className="container pd__skel"><div className="skel pdp__skel-media" /><div className="skel pdp__skel-media" /></div></div>
      </div>
    )
  }
  if (state.sku === sku && state.status === 404) return <NotFoundSku sku={sku} />
  if (!state.data) {
    return (
      <div className="pbody"><div className="container"><div className="empty">Article data could not be loaded. Please reload the page.</div></div></div>
    )
  }
  return <Product key={state.data.product.sku} data={state.data} />
}
