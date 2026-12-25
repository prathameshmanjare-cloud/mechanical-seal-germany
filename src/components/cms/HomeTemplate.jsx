// Home (P001): search and shaft-size picker, seal types, Type 13 / 13N studio, manufacturers, fit check, enquiry.
// Figures come from the catalogue via scripts/build-content.mjs (homeData).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import HeroSeal from './HeroSeal'
import HomeStudio from './HomeStudio'
import FitCheck from './FitCheck'
import MakerPlate from './MakerPlate'
import FooterCta from '../FooterCta'
import SmartSearch from '../SmartSearch'
import { company } from '../../data'
import { cleanArt, homeData, pageById, sections, totals } from '../../lib/site'
import './home.css'

const SHOP = '/shop/'
const fmt = (n) => n.toLocaleString('en')

const MODES = [
  { label: 'OEM number', placeholder: 'Number on the old seal or part', hints: ['9612903601', 'an OEM part number'] },
  { label: 'Seal series', placeholder: 'Series, e.g. Typ 13', hints: ['Typ 13 / 13N', 'LKH'] },
  { label: 'Pump model', placeholder: 'Pump maker or model', hints: ['HS18-20', 'Alfa Laval', 'Flygt'] },
  { label: 'Article number', placeholder: 'SAP Parts article number', hints: ['SAP-MSP-TYP-13-13N-CAR-CER-NBR-D50'] },
]

// Shop families in display order; the first is the large tile, "other" the closing blue one.
const TILES = [
  ['bellows-mechanical-seals', 'Bellows seals'],
  ['cartridge-mechanical-seals', 'Cartridge seals'],
  ['mechanical-seal-components', 'Components'],
  ['stationary-seal-seats', 'Stationary seats'],
  ['special-mechanical-seals', 'Special seals'],
  ['hygienic-mechanical-seals', 'Hygienic seals'],
]

const { shafts } = homeData
const MAX_COUNT = Math.max(...shafts.map(([, n]) => n))
const AXIS = [10, 14, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100, 120]
const AXIS_WIDE = [14, 25, 35, 45, 55, 65, 80, 100] // hidden on phones

const shopTree = sections.find((s) => s.url === SHOP).children.map(pageById)
const family = (slug) => shopTree.find((f) => f.url === `${SHOP}${slug}/`)

function Go() {
  return <span className="hm-go" aria-hidden="true"><ArrowUpRight size={19} /></span>
}

function ShaftPicker({ index, onChange }) {
  const [d, count] = shafts[index]
  return (
    <div className="hm-wrap hm-ruler-wrap">
      <div className="hm-ruler">
        <div className="hm-ruler__now">
          <label htmlFor="hm-shaft">Shaft diameter</label>
          <strong data-allow-widow>{d} mm</strong>
          <span aria-live="polite" data-allow-widow>{fmt(count)} articles</span>
        </div>
        <div className="hm-ruler__scale" style={{ '--at': `${((index + 0.5) / shafts.length) * 100}%` }}>
          <div className="hm-ruler__plot">
            <input id="hm-shaft" type="range" min="0" max={shafts.length - 1} value={index} aria-valuetext={`${d} millimetres`} onChange={(e) => onChange(Number(e.target.value))} />
            <div className="hm-ruler__bars" aria-hidden="true">
              {shafts.map(([size, n], i) => (
                <span key={size} className={i === index ? 'is-on' : ''} style={{ height: `${Math.max(8, (n / MAX_COUNT) * 100)}%` }} />
              ))}
            </div>
            <span className="hm-ruler__track" aria-hidden="true"><i /></span>
          </div>
          <div className="hm-ruler__axis" aria-hidden="true">
            {shafts.map(([size]) => (
              <span key={size} className={AXIS_WIDE.includes(size) ? 'is-wide' : ''}>{AXIS.includes(size) ? size : ''}</span>
            ))}
          </div>
        </div>
        <Link className="hm-btn hm-btn--blue" to={`${SHOP}?shaft_diameter_mm_min=${d}&shaft_diameter_mm_max=${d}`}>
          <span data-allow-widow>Show {d} mm seals</span>
        </Link>
      </div>
    </div>
  )
}

export default function HomeTemplate({ page }) {
  const [shaft, setShaft] = useState(() => Math.max(0, shafts.findIndex(([d]) => d === 50)))
  const [mode, setMode] = useState(0)
  const d = shafts[shaft][0]
  const spring = family('spring-mechanical-seals')
  const other = family('other')

  return (
    <div className="hm" data-page={page.id}>
      <section className="hm-panel hm-hero">
        <div className="hm-panel__in hm-hero__grid">
          <div className="hm-hero__text">
            <h1>Find the mechanical seal that fits your pump</h1>
            <p>{fmt(totals.products)} seals and parts, searchable by the number on the old seal, the pump it came from, or the size of the shaft.</p>
            <div className="hm-hero__find">
              <div className="hm-modes" role="group" aria-label="Search by">
                {MODES.map((m, i) => (
                  <button key={m.label} type="button" aria-pressed={i === mode} onClick={() => setMode(i)}>{m.label}</button>
                ))}
              </div>
              <SmartSearch hotkey className="cms-search hm-search" hints={MODES[mode].hints} placeholder={MODES[mode].placeholder} />
              <p className="hm-hero__alt">No number on the seal? <Link to="/contact/">Send us what you know</Link></p>
            </div>
          </div>
          <HeroSeal d={d} />
        </div>
      </section>

      <ShaftPicker index={shaft} onChange={setShaft} />

      <section className="hm-wrap hm-sec" aria-labelledby="hm-types">
        <div className="hm-head hm-head--row">
          <h2 id="hm-types">Shop by seal type</h2>
          <Link className="hm-chip hm-chip--lg" to={SHOP}>All {fmt(totals.products)} articles <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
        <div className="hm-tiles">
          <div className="hm-lead">
            <Link to={spring.url} className="hm-lead__link">
              <span className="hm-tile__top">
                <span><strong>Spring seals</strong><small>{fmt(spring.productCount)} articles</small></span>
                <Go />
              </span>
              <img src={cleanArt(spring.image)} alt="Spring mechanical seal with its stationary seat" width="800" height="600" loading="lazy" />
            </Link>
            <div className="hm-chips">
              {spring.children.map(pageById).map((p) => (
                <Link key={p.id} className="hm-chip" to={p.url} data-allow-widow>{p.title.replace(/ Spring$/, '').replace('Single', 'Single spring')}</Link>
              ))}
            </div>
          </div>
          {TILES.map(([slug, label]) => {
            const f = family(slug)
            return (
              <Link key={slug} to={f.url} className="hm-tile">
                <span className="hm-tile__top">
                  <span><strong data-allow-widow>{label}</strong><small>{fmt(f.productCount)} articles</small></span>
                  <Go />
                </span>
                <img src={cleanArt(f.image)} alt="" width="800" height="600" loading="lazy" />
              </Link>
            )
          })}
          <Link to={other.url} className="hm-tile hm-tile--more">
            <strong>{fmt(other.productCount)}</strong>
            <span>More mechanical seals, listed by series and manufacturer <Go /></span>
          </Link>
        </div>
        <p className="hm-note">Images are representative.</p>
      </section>

      <HomeStudio />

      <section className="hm-wrap hm-sec" aria-labelledby="hm-brands">
        <div className="hm-head">
          <h2 id="hm-brands">Search by the name on the seal or the pump</h2>
          <p>Many articles are listed under the original seal manufacturer. If only the pump nameplate is readable, start with the pump maker.</p>
        </div>
        <MakerPlate />
      </section>

      <section className="hm-wrap hm-sec" aria-labelledby="hm-check">
        <div className="hm-head">
          <h2 id="hm-check">Same size does not mean same seal</h2>
          <p>These two seals have the same dimensions. For an OEM replacement we also compare the materials and the duty, in Germany since {company.since}.</p>
        </div>
        <FitCheck />
      </section>

      <FooterCta
        title="Not sure which seal you have?" text="Send us the marking, the shaft diameter or a photo of the old seal." action="Identify my seal"
        unknowns={['Series', 'Size', 'Material']}
      />
    </div>
  )
}
