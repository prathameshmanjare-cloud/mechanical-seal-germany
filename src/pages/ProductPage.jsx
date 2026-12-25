// Canonical article page: /product/<sap_article_number>/
// Loads the article and opens it in the studio. Only supplied values are shown.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Check, Copy, Search } from 'lucide-react'
import PageHero from '../components/PageHero'
import { useHead } from '../lib/head'
import { familyOf, formatSize } from '../lib/springs'
import { preloaded } from '../lib/preload'
import { trail } from '../lib/site'
import Studio from '../studio/Studio'

// "d3=34.0; d7=35.0; seat=G6 / G4" -> [['d3', '34.0'], …]
const parseDims = (s) =>
  (s || '')
    .split(';')
    .map((x) => x.trim().split('='))
    .filter(([k, v]) => k && v)
    .map(([k, v]) => [k.trim(), v.trim()])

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
    <PageHero
      crumbs={[{ label: 'Shop', to: '/shop/' }, { label: 'Article not found' }]} title="Article not found" photo="/img/home/menu/find.webp" note=""
      text={`There is no article with the number “${sku}”. It may have changed or contain a typing error.`}
    >
      <div className="pg-hero__go">
        <Link to={`/shop/?q=${encodeURIComponent(sku)}`}><Search size={18} aria-hidden="true" /> Search the catalogue</Link>
        <Link to={`/contact/?sku=${encodeURIComponent(sku)}`}>Ask us to identify it <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </PageHero>
  )
}

function Product({ data }) {
  const { product: p, variants: v, head, seriesUrl } = data
  useHead(head)
  const name = p.series?.replace(/^Typ /, 'Type ') || p.title
  const crumbs = [...trail(p.pageId).map((x) => ({ label: x.title, to: x.url })), ...(seriesUrl ? [{ label: name, to: seriesUrl }, { label: p.shaftD != null ? `Ø ${formatSize(p.shaftD)} mm` : 'Article' }] : [{ label: name }])]
  const isReference = p.refManufacturer && p.refManufacturer !== 'SAP Parts'
  const reference = isReference ? [p.refManufacturer, p.mpn].filter(Boolean).join(' ') : null
  const quote = `/contact/?sku=${encodeURIComponent(p.sku)}`
  return <Studio {...{ p, v, name, family: familyOf(p.pageId), crumbs, reference, dims: parseDims(p.otherDims), quote, CopySku }} />
}

export const productDataUrl = (sku) => `/api/product?sku=${encodeURIComponent(sku)}`

export default function ProductPage() {
  const { sku } = useParams()
  const [state, setState] = useState(() => {
    const data = preloaded(productDataUrl(sku))
    return data ? { sku, status: 200, data } : { sku: null }
  })
  const have = state.sku === sku

  useEffect(() => {
    if (have) return
    const ctrl = new AbortController()
    fetch(productDataUrl(sku), { signal: ctrl.signal })
      .then(async (r) => setState({ sku, status: r.status, data: r.ok ? await r.json() : null }))
      .catch((e) => e.name !== 'AbortError' && setState({ sku, status: 0 }))
    return () => ctrl.abort()
  }, [sku, have])

  if (state.sku !== sku && !state.data) {
    return (
      <div className="pd studio" aria-busy="true">
        <header className="sa-hero sa-hero--wait" />
        <div className="container"><div className="studio__grid"><div className="skel" /><div className="skel" /></div></div>
      </div>
    )
  }
  if (state.sku === sku && state.status === 404) return <NotFoundSku sku={sku} />
  if (!state.data) return <PageHero crumbs={[{ label: 'Shop', to: '/shop/' }, { label: sku }]} title="Article not loaded" text="The article data could not be loaded. Please reload the page." />
  // Changing size or material keeps the studio and its view on screen.
  const { series, pageId } = state.data.product
  return <Product key={`${pageId} ${series}`} data={state.data} />
}
