// Shop page of a seal category and of each design in it: choose by design, shaft diameter and materials,
// see one card per series (or the plain article list) and open any article.
// Spring designs come with a live 3D model, the other categories with their representative picture.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Search, X } from 'lucide-react'
import MaterialRing from '../MaterialRing'
import SealViewer from '../SealViewer'
import SeriesIndex from './SeriesIndex'
import SeriesCard from './SeriesCard'
import PageGuide from './PageGuide'
import { introOf, topicTexts } from '../../lib/content'
import { pageById, pageDataUrl, productUrl, trail, useJson } from '../../lib/site'
import { FAMILIES, SPRING_PAGE, articleSku, cellsOf, comboOf, combosIn, familyOf, formatSize, modelMaterials, representativeDims, seriesName, shopCategory, springImage, useSeries } from '../../lib/springs'
import './spring.css'
import './page.css'

const CARDS = 12
const ROWS = 24
const TICKS = [10, 20, 30, 40, 50, 60, 80, 100, 150, 200]
const count = (n, word) => `${n.toLocaleString('en')} ${word}${n === 1 || word === 'series' ? '' : 's'}`
const parse = (text) => parseFloat(text.replace(',', '.'))

// ---------- URL <-> selection ----------

const EMPTY = { family: '', size: '', combo: '', q: '', ref: '', view: '' }
const PARAM = { family: 'spring', size: 'd', combo: 'materials', q: 'q', ref: 'reference', view: 'view' }
const read = (params) => Object.fromEntries(Object.entries(PARAM).map(([k, name]) => [k, params.get(name) || '']))
const write = (sel) => {
  const out = new URLSearchParams()
  for (const [k, name] of Object.entries(PARAM)) if (sel[k].trim()) out.set(name, sel[k].trim())
  return out.toString()
}

// The selection lives in state so dragging the slider stays smooth; the URL follows shortly after.
function useSelection() {
  const [params, setParams] = useSearchParams()
  const url = params.toString()
  const [sel, setSel] = useState(() => read(params))
  const known = useRef(url)
  const next = write(sel)

  useEffect(() => {
    if (url === known.current) return
    known.current = url // changed from outside, e.g. a menu link to this page
    setSel(read(new URLSearchParams(url)))
  }, [url])

  useEffect(() => {
    if (next === known.current) return undefined
    const t = setTimeout(() => {
      known.current = next
      setParams(new URLSearchParams(next), { replace: true, state: { keepScroll: true } })
    }, 250)
    return () => clearTimeout(t)
  }, [next, setParams])

  return [sel, (change) => setSel((s) => ({ ...s, ...change })), next]
}

// ---------- Matching ----------

// Sizes of a series that match the text: all of them for a series name, single ones for a part or article number.
function sizesForText(s, q) {
  if (!q) return s.sizes
  if ([s.name, seriesName(s.name), s.prefix].some((x) => x.toLowerCase().includes(q))) return s.sizes
  return s.sizes.filter((d, i) => s.mpn[i]?.toLowerCase().includes(q) || s.combos.some((c) => articleSku(s, d, c).toLowerCase().startsWith(q)))
}
const combosForText = (s, q) => {
  if (!q.startsWith(`${s.prefix.toLowerCase()}-`)) return s.combos
  const rest = q.slice(s.prefix.length + 1)
  const hit = s.combos.filter((c) => rest.startsWith(c.toLowerCase()) || c.toLowerCase().startsWith(rest))
  return hit.length ? hit : s.combos
}

function match(series, sel, size, skip) {
  const q = sel.q.trim().toLowerCase()
  const out = []
  for (const s of series) {
    if (sel.family && s.family.id !== sel.family) continue
    if (sel.ref && s.ref !== sel.ref) continue
    const named = !q || [s.name, seriesName(s.name), s.prefix].some((x) => x.toLowerCase().includes(q))
    const sizes = named ? s.sizes : sizesForText(s, q)
    const combos = named ? s.combos : combosForText(s, q)
    const cells = cellsOf(s).filter((x) =>
      (named || (x.d != null && sizes.includes(x.d) && combos.includes(x.c)) || x.sku.toLowerCase().startsWith(q)) &&
      (!size || skip === 'size' || x.d === size) && (!sel.combo || x.c === sel.combo))
    if (!cells.length) continue
    out.push({ s, cells, sizes: [...new Set(cells.map((x) => x.d))].filter((d) => d != null), combos: [...new Set(cells.map((x) => x.c))], articles: cells.length })
  }
  return out
}

// Without a chosen design, alternate between designs so the first screen shows all of them.
function mixed(hits) {
  const order = [...new Set(hits.map((h) => h.s.family))]
  const seen = {}
  return hits
    .map((h) => ({ h, turn: h.s.sizes.length > 1 ? (seen[h.s.family.id] = (seen[h.s.family.id] || 0) + 1) : 999 }))
    .sort((a, b) => a.turn - b.turn || order.indexOf(a.h.s.family) - order.indexOf(b.h.s.family))
    .map((x) => x.h)
}

// ---------- Parts ----------

const VIEW = { id: 'iso' }
const NO_ZOOM = { n: 0 }

// Live 3D model of the chosen spring design and materials. The picture stands in while it loads or without WebGL.
function HeroModel({ family, combo }) {
  const [failed, setFailed] = useState(false)
  const [apart, setApart] = useState(false)
  const fail = useCallback(() => setFailed(true), [])
  const picture = <img className="spr-model__img" src={springImage(family, combo)} alt={`${family.name} mechanical seal with stationary seat, representative picture`} width="1203" height="761" fetchPriority="high" />
  return (
    <div className="spr-model">
      <div className="spr-model__stage">
        {failed ? picture : (
          <Suspense fallback={picture}>
            <SealViewer
              embedded dims={representativeDims(50, family.id)} family={family.id} shaftOnly
              materials={modelMaterials(combo)}
              view={VIEW} exploded={apart} showDims={false} zoomStep={NO_ZOOM} onFail={fail}
            />
          </Suspense>
        )}
      </div>
      <div className="spr-model__bar">
        <p><strong>{family.name}</strong><span>{failed ? 'Representative picture' : 'Drag to turn. Representative model'}</span></p>
        {!failed && <button type="button" aria-pressed={apart} onClick={() => setApart(!apart)}>{apart ? 'Put together' : 'Take apart'}</button>}
      </div>
    </div>
  )
}

// The designs of a category. On the category page a card filters the list; on the page of a design it opens the
// page of the other design, with the chosen size and materials. Designs without articles always open their page.
function Designs({ groups, current, leaf, texts, combo, choose, query }) {
  const flip = groups.every((g) => g.model)
  return (
    <div className="spr-scroll">
      <div className={flip ? 'spr-tabs' : 'pg-designs'} role="group" aria-label="Design" data-n={groups.length}>
        {groups.map((g) => {
          const page = pageById(g.pageId)
          const on = current === g
          const link = leaf || !page.productCount
          const Tag = link ? Link : 'button'
          const props = link ? { to: `${page.url}${query}`, 'aria-current': on ? 'page' : undefined } : { type: 'button', 'aria-pressed': on, onClick: () => choose({ family: on ? '' : g.id }) }
          const articles = page.productCount ? count(page.productCount, 'article') : 'On request'
          const text = texts[page.title.toLowerCase()]
          const go = on ? 'Chosen' : link ? 'Open' : 'Choose'
          return flip ? (
            <Tag key={g.id} {...props} className="spr-flip">
              <span className="spr-flip__in">
                <span className="spr-flip__front">
                  <img src={springImage(g, combo)} alt="" width="1203" height="761" />
                  <strong>{g.name}</strong>
                  <span className="spr-tabs__n">{articles}</span>
                </span>
                <span className="spr-flip__back">
                  <strong aria-hidden="true">{g.name}</strong>
                  <span>{text}</span>
                  <span className="spr-flip__go" aria-hidden="true">{go}<i>{on ? <Check size={18} /> : <ArrowRight size={18} />}</i></span>
                </span>
              </span>
            </Tag>
          ) : (
            <Tag key={g.id} {...props} className="pg-design">
              <img src={springImage(g, combo)} alt="" width="1203" height="762" />
              <strong>{g.name}</strong>
              {text && <span>{text}</span>}
              <span className="pg-design__foot"><b>{articles}</b><i aria-hidden="true">{on ? <Check size={18} /> : <ArrowRight size={18} />}</i></span>
            </Tag>
          )
        })}
      </div>
    </div>
  )
}

function SizeFinder({ sizes, perSize, size, pick }) {
  const [text, setText] = useState(size ? formatSize(size) : '')
  const [shown, setShown] = useState(size)
  if (shown !== size) { // slider, reset or URL changed the size
    setShown(size)
    if (parse(text) !== size) setText(size ? formatSize(size) : text && !sizes.includes(parse(text)) && shown == null ? text : '')
  }
  const typed = parse(text)
  const top = Math.max(1, ...perSize.values())
  const index = size ? sizes.indexOf(size) : Math.max(0, sizes.indexOf(40))
  const nearest = Number.isFinite(typed) && sizes.length ? sizes.reduce((a, b) => (Math.abs(b - typed) < Math.abs(a - typed) ? b : a)) : null

  const type = (value) => {
    setText(value)
    const exact = sizes.find((d) => Math.abs(d - parse(value)) < 0.005) ?? null
    setShown(exact)
    pick(exact)
  }

  return (
    <div className="sprf">
      <div className="sprf__head">
        <h2 id="spr-size">Your shaft diameter</h2>
        <button type="button" className="spr-soft" disabled={!text} onClick={() => type('')}>Clear</button>
        <label>Ø <input value={text} onChange={(e) => type(e.target.value)} inputMode="decimal" placeholder="Any" aria-label="Shaft diameter in millimetres" /> mm</label>
      </div>
      <div className="sprf__bars" aria-hidden="true">
        {sizes.map((d) => (
          <span key={d} className={d === size ? 'is-on' : size ? 'is-off' : ''} style={{ height: `${perSize.get(d) ? Math.max(5, (perSize.get(d) / top) * 100) : 1.5}%` }} />
        ))}
      </div>
      <input
        className={`sprf__range ${size ? '' : 'is-any'}`} type="range" min="0" max={Math.max(1, sizes.length - 1)} value={index}
        onChange={(e) => pick(sizes[Number(e.target.value)])}
        aria-labelledby="spr-size" aria-valuetext={size ? `${formatSize(size)} millimetres` : 'Any size'}
      />
      <div className="sprf__ticks" aria-hidden="true">
        {TICKS.filter((t) => sizes.includes(t)).map((t) => <span key={t} style={{ left: `${((sizes.indexOf(t) + 0.5) / sizes.length) * 100}%` }}>{t}</span>)}
      </div>
      <p aria-live="polite">
        {size
          ? `${count(perSize.get(size) || 0, 'article')} for Ø ${formatSize(size)} mm.`
          : nearest
            ? `No article at Ø ${formatSize(typed)} mm. The nearest catalogue size is ${formatSize(nearest)} mm.`
            : 'Type a size or drag. Taller bars mean more articles in that size.'}
      </p>
    </div>
  )
}


function ArticleTable({ hits, limit, from }) {
  const rows = []
  for (const { s, cells } of hits) {
    for (const x of cells) if (rows.length < limit) rows.push({ s, ...x })
    if (rows.length >= limit) break
  }
  return (
    <div className="spr-table" role="region" aria-label="Articles" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">Article number</th><th scope="col">Series</th><th scope="col">Design</th><th scope="col" className="num">Shaft Ø</th><th scope="col" className="mat">Materials</th><th scope="col" className="go">Article</th></tr></thead>
        <tbody>
          {rows.map(({ s, d, c, sku }) => (
            <tr key={sku}>
              <th scope="row">{sku}</th>
              <td>{seriesName(s.name)}</td>
              <td>{s.family.name}</td>
              <td className="num">{d ? `${formatSize(d)} mm` : 'On request'}</td>
              <td className="mat">{comboOf(c)?.label ?? c}</td>
              <td className="go"><Link className="spr-soft" to={productUrl(sku)} state={{ from }} aria-label={`Open ${sku}`}>Open</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------- Page ----------

export default function SpringShop({ page, content }) {
  const { series, error } = useSeries(page.id)
  // The category this page belongs to and the designs in it; the page itself may be one of them.
  const category = shopCategory(page)
  const leaf = page !== category
  const spring = category.id === SPRING_PAGE
  const groups = useMemo(() => category.children.map(familyOf), [category])
  const parentContent = useJson(leaf ? pageDataUrl(category.id) : null) || null
  const texts = topicTexts(leaf ? parentContent : content)
  const [sel, choose, search] = useSelection()
  const [more, setMore] = useState({ key: search, n: 1 })
  const steps = more.key === search ? more.n : 1 // a new selection starts at the first screen again
  const list = useMemo(() => series ?? [], [series])

  const sizes = useMemo(() => [...new Set(list.flatMap((s) => s.sizes))].sort((a, b) => a - b), [list])
  const refs = useMemo(() => [...new Set(list.map((s) => s.ref).filter(Boolean))].sort((a, b) => (b === 'SAP Parts') - (a === 'SAP Parts') || a.localeCompare(b)), [list])
  const size = Number(sel.size) || null
  const hits = useMemo(() => {
    const h = match(list, sel, size)
    return sel.family || sel.q.trim() ? h : mixed(h)
  }, [list, sel, size])
  const perSize = useMemo(() => {
    const m = new Map()
    for (const h of match(list, sel, size, 'size')) for (const { d } of h.cells) if (d != null) m.set(d, (m.get(d) || 0) + 1)
    return m
  }, [list, sel, size])

  const total = hits.reduce((n, h) => n + h.articles, 0)
  const table = sel.view === 'articles'
  const limit = steps * (table ? ROWS : CARDS)
  const filtered = write({ ...sel, view: '' }) !== ''
  const current = leaf ? groups.find((g) => g.pageId === page.id) : groups.find((g) => g.id === sel.family)
  const hero = current ?? (spring ? FAMILIES[1] : familyOf(page.id))
  const combos = useMemo(() => combosIn(list), [list])
  const kept = write({ ...EMPTY, size: sel.size, combo: sel.combo })
  const crumbs = trail(page.id)
  const from = `${page.url}${search ? `?${search}` : ''}` // the article page links back here
  const everything = list.reduce((n, s) => n + s.count, 0)

  const results = useRef(null)
  const finder = useRef(null)
  const glide = (to) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    to.current.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }
  const showResults = () => glide(results)
  const chips = [
    sel.family && ['family', groups.find((g) => g.id === sel.family)?.name],
    size && ['size', `Ø ${formatSize(size)} mm`],
    sel.combo && ['combo', comboOf(sel.combo)?.label],
    sel.ref && ['ref', sel.ref],
    sel.q.trim() && ['q', `“${sel.q.trim()}”`],
  ].filter(Boolean)

  return (
    <div className="spr" data-page={page.id}>
      <section className={`spr-hero${hero.model ? '' : ' pg-hero__room'}`}>
        {!hero.model && <img className="pg-hero__photo is-seal" src={hero.photo.replace('/seals/photo/', '/seals/hero/')} alt="" fetchPriority="high" />}
        <div className="spr-wrap">
          <div className="spr-hero__text">
            <nav aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              {crumbs.map((c) => <span key={c.id}> / {c.id === page.id ? <span aria-current="page">{c.title}</span> : <Link to={c.url}>{c.title}</Link>}</span>)}
            </nav>
            <h1 data-allow-widow>{page.h1 ?? page.title}</h1>
            <p>{introOf(content)}</p>
            <form className="spr-search" role="search" onSubmit={(e) => { e.preventDefault(); showResults() }}>
              <Search size={20} aria-hidden="true" />
              <input type="search" value={sel.q} onChange={(e) => choose({ q: e.target.value })} placeholder="Series or part number" aria-label="Search series, part number or article number" />
              <button type="submit">Search</button>
            </form>
            <p className="spr-hero__stock" aria-live="polite">
              {!series ? '\u00a0' : sel.q.trim()
                ? `${count(hits.length, 'series')} found for “${sel.q.trim()}”`
                : `${count(everything, 'article')} in ${list.length} series${sizes.length > 1 ? `, shaft Ø ${formatSize(sizes[0])} to ${formatSize(sizes.at(-1))} mm` : sizes.length ? `, shaft Ø ${formatSize(sizes[0])} mm` : ''}`}
            </p>
          </div>
          {hero.model ? <HeroModel key={hero.id} family={hero} combo={sel.combo} /> : <small>Representative picture</small>}
        </div>
      </section>

      <section className="spr-wrap spr-finder" ref={finder} aria-label="Find your seal">
        <div className="spr-panel">
          {groups.length > 0 && <h2>{spring ? 'Choose a spring design' : 'Choose a design'}</h2>}
          {groups.length > 0 && <Designs groups={groups} current={current} leaf={leaf} texts={texts} combo={sel.combo} choose={choose} query={kept ? `?${kept}` : ''} />}

          <div className="spr-find">
            {(!series || sizes.length > 1) && <SizeFinder sizes={sizes} perSize={perSize} size={size} pick={(d) => choose({ size: d ? String(d) : '' })} />}
            <div className="spr-mats">
              <h2>Face and seal materials</h2>
              <div role="group" aria-label="Face and seal materials" className={combos.length > 4 ? 'is-many' : undefined}>
                {combos.map((c) => (
                  <button key={c.code} type="button" className="matcard" aria-pressed={sel.combo === c.code} onClick={() => choose({ combo: sel.combo === c.code ? '' : c.code })}>
                    <MaterialRing faces={c.faces} />
                    <span><strong>{c.label}</strong><span>{c.long}</span></span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="spr-panel__foot">
            <p aria-live="polite">{series ? <><strong>{count(total, 'article')}</strong> {filtered ? 'match your choices' : 'to choose from'}</> : '\u00a0'}</p>
            <button type="button" className="spr-blue" onClick={showResults} disabled={!hits.length}>Show {count(hits.length, 'series')} <ArrowRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
      </section>

      <section className="spr-results" ref={results} aria-label="Results" aria-busy={!series && !error}>
        <div className="spr-wrap">
          <div className="spr-bar">
            <div>
              <h2>{series ? count(hits.length, 'series') : error ? 'Not available' : 'Loading series'}</h2>
              {series && <p>{count(total, 'article')}{size ? ` for Ø ${formatSize(size)} mm` : filtered ? '' : ' in all sizes and materials'}</p>}
            </div>
            <select value={sel.ref} onChange={(e) => choose({ ref: e.target.value })} aria-label="Manufacturer reference">
              <option value="">All references</option>
              {refs.map((r) => <option key={r}>{r}</option>)}
            </select>
            <div className="spr-switch" role="group" aria-label="Show as">
              <button type="button" aria-pressed={!table} onClick={() => choose({ view: '' })}>Series</button>
              <button type="button" aria-pressed={table} onClick={() => choose({ view: 'articles' })}>Articles</button>
            </div>
          </div>
          {chips.length > 0 && (
            <div className="spr-chips" role="group" aria-label="Your choices">
              {chips.map(([k, label]) => <button key={k} type="button" onClick={() => choose({ [k]: '' })} aria-label={`Remove ${label}`}>{label} <X size={16} aria-hidden="true" /></button>)}
              <button type="button" className="is-all" onClick={() => choose({ ...EMPTY, view: sel.view })}>Clear all choices</button>
            </div>
          )}

          {error && <p className="spr-none">The series could not be loaded. Please reload the page.</p>}
          {!series && !error && <div className="spr-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="spr-card spr-card--wait skel" />)}</div>}
          {series && !hits.length && (
            <p className="spr-none">No series matches all of your choices. Clear one, or <Link to="/contact/">send us your dimensions</Link> and we will identify the seal.{sel.q.trim() && <> OEM and equipment numbers are found in the <Link to={`/shop/?q=${encodeURIComponent(sel.q.trim())}`}>whole catalogue</Link>.</>}</p>
          )}
          {hits.length > 0 && !table && <div className="spr-grid">{hits.slice(0, limit).map((h) => <SeriesCard key={h.s.pageId + h.s.name} hit={h} size={size} combo={sel.combo} from={from} />)}</div>}
          {hits.length > 0 && table && <ArticleTable hits={hits} limit={limit} from={from} />}
          {(table ? total : hits.length) > limit && (
            <button type="button" className="spr-line spr-more" onClick={() => setMore({ key: search, n: steps + 1 })}>Show more {table ? 'articles' : 'series'}</button>
          )}
          <p className="spr-note">{spring ? 'Pictures and 3D models are representative.' : 'Pictures are representative.'} Manufacturer names are catalogue references and belong to their owners.</p>
          {!leaf && groups.length > 0 && (
            <nav className="spr-more-links" aria-label="Designs in detail">
              <span>Read more about</span>
              {groups.map((g) => <Link key={g.id} to={pageById(g.pageId).url}>{pageById(g.pageId).title}</Link>)}
            </nav>
          )}
        </div>
      </section>

      <SeriesIndex page={page} />

      {content && <PageGuide page={page} content={content} family={hero} toFinder={() => glide(finder)} />}
    </div>
  )
}
