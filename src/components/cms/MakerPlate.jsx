// Homepage: pick the name that can be read on the old seal or on the pump, and see what the catalogue lists under it.
// The entry is set on a rendered steel nameplate (pipeline/blender/plate.py). Figures: maker() in scripts/build-content.mjs.
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { homeData } from '../../lib/site'

const TABS = [['seal', 'On the seal', 'Seal maker'], ['pump', 'On the pump', 'Pump maker']]
const fmt = (n) => n.toLocaleString('en')
const byCount = (list) => [...list].sort((a, b) => b.count - a.count)
const MAKERS = { seal: byCount(homeData.makers.seal), pump: byCount(homeData.makers.pump) }

// Shaft scale from 0 to 250 mm, engraved like a rule: long ticks every 50 mm, a mark for every size in the catalogue.
const SCALE = 250
function Rule({ sizes }) {
  return (
    <svg className="mp-rule" viewBox="0 0 1000 78" role="img" aria-label={`${sizes.length} shaft sizes listed, ${sizes[0]} to ${sizes.at(-1)} mm`}>
      <path d={sizes.map((d) => `M${(d / SCALE) * 980 + 4} 2v32`).join('')} />
      <path className="is-axis" d={`M4 44H984${Array.from({ length: 26 }, (_, i) => `M${i * 39.2 + 4} 44v${i % 5 ? 6 : 12}`).join('')}`} />
      {[0, 50, 100, 150, 200, 250].map((n) => <text key={n} x={(n / SCALE) * 980 + 4} y="76" textAnchor={n === 0 ? 'start' : n === SCALE ? 'end' : 'middle'}>{n === SCALE ? '250 mm' : n}</text>)}
    </svg>
  )
}

export default function MakerPlate() {
  const [tab, setTab] = useState('seal')
  const [name, setName] = useState(MAKERS.seal.find((m) => m.name === 'EagleBurgmann').name)
  const [touched, setTouched] = useState(false)
  const plate = useRef(null)
  const m = MAKERS[tab].find((x) => x.name === name)
  const pick = (next) => { if (next !== name) { setName(next); setTouched(true) } }
  const change = (next) => { setTab(next); setName(MAKERS[next][0].name); setTouched(true) }
  const glare = (e) => {
    const r = plate.current.getBoundingClientRect()
    plate.current.style.setProperty('--gx', `${Math.round(((e.clientX - r.left) / r.width) * 100)}%`)
  }

  return (
    <div className="mp">
      <div className="mp-side">
        <div className="mp-tabs" role="tablist" aria-label="Where is the name?">
          {TABS.map(([id, label]) => (
            <button
              key={id} type="button" role="tab" id={`mp-${id}`} aria-selected={id === tab} aria-controls="mp-makers" tabIndex={id === tab ? 0 : -1} onClick={() => change(id)}
              onKeyDown={(e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { const next = id === 'seal' ? 'pump' : 'seal'; change(next); document.getElementById(`mp-${next}`).focus() } }}
            >{label}</button>
          ))}
        </div>
        <ul className="mp-list" id="mp-makers" role="tabpanel" aria-labelledby={`mp-${tab}`}>
          {MAKERS[tab].map((x) => (
            <li key={x.name}>
              <button type="button" aria-pressed={x.name === name} onClick={() => pick(x.name)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') pick(x.name) }}>
                <strong data-allow-widow>{x.name}</strong>{x.count > 0 && <small>{fmt(x.count)}</small>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mp-plate" ref={plate} onPointerMove={glare} aria-live="polite">
        <div className={`mp-face${touched ? ' is-new' : ''}`} key={`${tab}-${name}`}>
          <p className="mp-kind"><span>{TABS.find(([id]) => id === tab)[2]}</span><span>Reference in the SAP Parts catalogue</span></p>
          <h3 className="mp-name" data-allow-widow>{m.name}</h3>
          {m.count > 0 ? (
            <>
              <dl>
                <div><dt>Articles</dt><dd>{fmt(m.count)}</dd></div>
                <div><dt>Series</dt><dd>{m.series}</dd></div>
                <div><dt>Shaft diameter</dt><dd>{m.shaft ? `${m.shaft.join(' to ')} mm` : 'By part number'}</dd></div>
              </dl>
              <p className="mp-series"><span>Often listed</span>{m.top.map(([label, url]) => <Link key={label} to={url}>{label}</Link>)}</p>
              {m.sizes.length > 1 && <Rule sizes={m.sizes} />}
            </>
          ) : <p className="mp-none">No articles are listed under this name. Send us the pump type and serial number from the plate, and we look for the seal by its dimensions.</p>}
          <div className="mp-go">
            {m.count > 0
              ? <Link className="hm-btn hm-btn--yellow" to={`/shop/?q=${encodeURIComponent(m.q)}`}>Show {fmt(m.count)} articles <ArrowRight size={18} aria-hidden="true" /></Link>
              : <Link className="hm-btn hm-btn--yellow" to={`/contact/?product=${encodeURIComponent(`${m.name} pump`)}`}>Send plate data <ArrowRight size={18} aria-hidden="true" /></Link>}
            {m.url && <Link to={m.url}>About {m.name} seals</Link>}
          </div>
        </div>
      </div>
    </div>
  )
}
