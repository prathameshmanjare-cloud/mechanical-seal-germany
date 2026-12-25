// Short way into the catalogue for pages without articles of their own: shaft diameter and materials,
// answered by the filtered shop list.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import MaterialRing from '../MaterialRing'
import { COMBOS } from '../../lib/springs'
import { totals } from '../../lib/site'

const NAMES = { CAR: 'Carbon', CER: 'Ceramic', SIC: 'SiC', TC: 'Tungsten Carbide' }

export default function QuickFind({ title = 'Find a seal by size and material' }) {
  const [d, setD] = useState('')
  const [combo, setCombo] = useState('')
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    const q = new URLSearchParams()
    const n = parseFloat(d.replace(',', '.'))
    if (Number.isFinite(n)) { q.set('shaft_diameter_mm_min', n); q.set('shaft_diameter_mm_max', n) }
    if (combo) {
      const [r, s, e2] = combo.split('-')
      q.set('rotating_face_material', NAMES[r]); q.set('stationary_face_material', NAMES[s]); q.set('secondary_seal_material', e2)
    }
    nav(`/shop/?${q}`)
  }
  return (
    <section className="spr-wrap spr-finder">
      <form className="spr-panel pg-find" onSubmit={submit}>
        <div>
          <h2>{title}</h2>
          <p>Searches all {totals.products.toLocaleString('en')} articles of the catalogue.</p>
        </div>
        <label>Shaft Ø <input value={d} onChange={(e) => setD(e.target.value)} inputMode="decimal" placeholder="Any" aria-label="Shaft diameter in millimetres" /> mm</label>
        <div className="pg-find__mats" role="group" aria-label="Face and seal materials">
          {COMBOS.map((c) => (
            <button key={c.code} type="button" className="matcard" aria-pressed={combo === c.code} onClick={() => setCombo(combo === c.code ? '' : c.code)}>
              <MaterialRing faces={c.faces} /><span><strong>{c.label}</strong></span>
            </button>
          ))}
        </div>
        <button type="submit" className="spr-blue">Show seals <ArrowRight size={18} aria-hidden="true" /></button>
      </form>
    </section>
  )
}
