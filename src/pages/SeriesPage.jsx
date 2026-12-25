// One seal series (/series/<maker>-<series>/): what it is, its sizes, and every article by size and material.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { seriesHead } from '../../shared/seo.mjs'
import NotFound from './NotFound'
import FooterCta from '../components/FooterCta'
import PageHero from '../components/PageHero'
import { useHead } from '../lib/head'
import { pageById, productUrl, seriesDataUrl, trail, useJson } from '../lib/site'
import { COMBOS, comboOf, familyOf, formatSize, seriesName } from '../lib/springs'

const FIRST = 40 // lines shown before "Show all"; the rest stays in the page, folded
const range = (s) => (s.sizes.length > 1 ? `${formatSize(s.sizes[0])} to ${formatSize(s.sizes.at(-1))} mm` : s.sizes.length ? `${formatSize(s.sizes[0])} mm` : 'On request')

export default function SeriesPage() {
  const { slug } = useParams()
  const s = useJson(seriesDataUrl(slug))
  if (s === false) return <NotFound />
  if (!s) return <PageHero crumbs={[{ label: 'Shop', to: '/shop/' }]} title="Loading series" />
  return <Series key={slug} s={s} />
}

function Series({ s }) {
  const [all, setAll] = useState(false)
  const head = seriesHead(s)
  useHead(head)
  const page = pageById(s.pageId)
  const family = familyOf(s.pageId)
  const other = s.ref && s.ref !== 'SAP Parts'
  const combos = [...COMBOS.map((c) => c.code).filter((c) => s.combos.includes(c)), ...s.combos.filter((c) => !COMBOS.some((x) => x.code === c))]
  if (s.lines.some((l) => l.skus[''])) combos.push('')
  const show = { part: s.lines.some((l) => l.part), equipment: s.lines.some((l) => l.equipment), length: s.lines.some((l) => l.length != null), seat: s.lines.some((l) => l.seat != null) }
  const facts = [
    ['Design', page.h1 ?? page.title], ['Shaft diameter', range(s)], ['Materials', combos.map((c) => comboOf(c)?.label ?? c).filter(Boolean).slice(0, 4).join(', ')],
    s.uses.length > 0 && ['Listed for', s.uses.join(', ')], other && ['Reference', s.ref], ['Articles', s.count.toLocaleString('en')],
  ].filter((x) => x && x[1])
  const cta = `/contact/?product=${encodeURIComponent(`${other ? `${s.ref} ` : ''}${s.name}`)}`
  return (
    <div className="pg-body">
      <PageHero
        crumbs={[...trail(s.pageId).map((p) => ({ label: p.title, to: p.url })), { label: seriesName(s.name) }]} title={head.h1}
        text={`${s.count.toLocaleString('en')} articles${s.sizes.length ? ` for shaft diameter ${range(s)}` : ''}. Pick your size and material below, or send us your data.`}
        photo={family.photo ?? `/img/seals/photo/${family.id}.webp`}
      >
        <div className="pg-hero__go"><Link to={cta}>Request a quote <ArrowRight size={18} aria-hidden="true" /></Link></div>
      </PageHero>
      <div className="spr pg-flow">
        <section className="spr-wrap se-facts" aria-label="Overview"><dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
        <section className="spr-wrap se-list" aria-labelledby="se-list">
          <h2 id="se-list">Sizes and materials</h2>
          <div className="spr-table" role="region" aria-label="Articles by size and material" tabIndex={0}>
            <table>
              <thead><tr>
                <th scope="col">Shaft Ø</th>{show.part && <th scope="col">Part number</th>}{show.equipment && <th scope="col">Equipment</th>}
                {show.length && <th scope="col">Installed length</th>}{show.seat && <th scope="col">Seat Ø</th>}{combos.map((c) => <th key={c} scope="col">{c ? comboOf(c)?.label ?? c : 'Article'}</th>)}
              </tr></thead>
              <tbody>
                {s.lines.map((l, i) => (
                  <tr key={i} hidden={!all && i >= FIRST}>
                    <th scope="row">{l.d != null ? `${formatSize(l.d)} mm` : 'On request'}</th>{show.part && <td>{l.part}</td>}{show.equipment && <td>{l.equipment}</td>}
                    {show.length && <td>{l.length != null && `${formatSize(l.length)} mm`}</td>}{show.seat && <td>{l.seat != null && `${formatSize(l.seat)} mm`}</td>}
                    {combos.map((c) => <td key={c}>{l.skus[c]?.map((sku, k) => <Link key={sku} className="spr-soft" to={productUrl(sku)} title={sku}>{k ? `Version ${k + 1}` : 'View'}<span className="sr-only"> {sku}</span></Link>)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!all && s.lines.length > FIRST && <button type="button" className="spr-line spr-more" onClick={() => setAll(true)}>Show all {s.lines.length} lines</button>}
          <p className="spr-note">Please check dimensions and duty before ordering. Pictures are representative.{other && ` ${s.ref} is named as a catalogue reference only and belongs to its owner. SAP Parts is an independent supplier.`}</p>
          <nav className="spr-more-links" aria-label="More seals"><span>More</span><Link to={page.url}>{page.h1 ?? page.title}</Link><Link to="/technology/mechanical-seal-knowledge-base/seal-face-materials-explained/">Which material?</Link><Link to="/oem-replacement/find-a-replacement/search-by-dimensions/">How to measure a seal</Link></nav>
        </section>
        <FooterCta title="Not sure this is your seal?" text="Send us the marking, the shaft diameter or a photo of the old seal." action="Identify my seal" unknowns={['Series', 'Size', 'Material']} />
      </div>
    </div>
  )
}
