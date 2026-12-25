// Mega menus generated from the SAP Parts category tree (categories.csv).
// Every section is a row of photo cards; the open card also lists its pages.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { cleanArt, pageById, sections } from '../lib/site'
import { focusOf, menuPhoto } from '../lib/photos'
import './mega.css'

const SHOP = '/shop/'
// Shorter names where the page title is too long for a slim card.
const SHORT = {
  'Pump & Equipment Manufacturers': 'Pump Makers', 'Mechanical Seal Manufacturers': 'Seal Makers', 'Replacement Information': 'Replacement Info', 'Compressors & Refrigeration': 'Compressors', 'Wastewater & Submersible': 'Wastewater',
  'Positive Displacement Pumps': 'Displacement Pumps', 'Tribology & Surface Engineering': 'Tribology & Surfaces', 'Material Engineering & Cost Optimization': 'Materials & Cost',
  'Mechanical Seal Knowledge Base': 'Knowledge Base', 'Emerging Sealing Technologies': 'New Technologies', 'Heavy & Industrial Equipment': 'Heavy Equipment',
  'Manufacturing Capabilities': 'Manufacturing', 'Quality & Traceability': 'Quality', 'Engineering & Development': 'Engineering',
}
const picture = (page) => menuPhoto(page) ?? cleanArt(page.image)
const fmt = (n) => n.toLocaleString('en')
const shorten = (title) => title.replace('Mechanical Seal ', '').replace(' Mechanical', '').replace('Stationary Seal Seats', 'Seal Seats')

/* Warm the browser cache with menu images so panels open fully painted. */
let warmed = false
export function preloadMegaImages() {
  if (warmed || typeof window === 'undefined') return
  warmed = true
  const urls = new Set(sections.flatMap((s) => s.children.map(pageById).map(picture).filter(Boolean)))
  urls.forEach((src) => {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  })
}

const nameOf = (page, shop) => (shop ? shorten(page.title) : SHORT[page.title] ?? page.title)

export default function MegaMenu({ id, onFind, onClose }) {
  const [open, setOpen] = useState(0)
  const section = pageById(id)
  const topics = section.children.map(pageById)
  const shop = section.url === SHOP

  // Topics stand side by side as slim cards. The one pointed at (or focused) slides open with its pages.
  return (
    <div className="mega" onClick={(e) => e.target.closest('a') && onClose?.()}>
      <div className="mega__gallery" data-cards={topics.length}>
        {topics.map((page, i) => {
          const kids = page.children.map(pageById)
          const name = nameOf(page, shop)
          return (
            <section key={page.id} className={`mega__card ${i === open ? 'is-open' : ''} ${kids.length > 6 ? 'has-long' : ''}`} style={{ '--i': i }} onMouseEnter={() => setOpen(i)} onFocus={() => setOpen(i)}>
              <Link to={page.url} className="mega__cover">
                <img className="mega__photo" src={picture(page)} style={{ '--fx': focusOf(page) }} alt="" />
                <i className="mega__panel" aria-hidden="true" />
                <i className="mega__base" aria-hidden="true" />
                <span className="mega__name">{name}</span>
              </Link>
              <div className="mega__open">
                <strong>{shop ? name : page.title}</strong>
                {kids.length ? (
                  <ul>
                    {kids.map((k) => <li key={k.id}><Link to={k.url}>{shop ? shorten(k.title) : k.title}</Link></li>)}
                  </ul>
                ) : <p>More designs and series, all searchable by number.</p>}
                <Link to={page.url} className="mega__go">{page.productCount > 0 ? `View ${fmt(page.productCount)}` : 'Overview'} <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            </section>
          )
        })}
      </div>
      <div className="mega__foot">
        <button type="button" className="mega__find" onClick={onFind}>
          <Search size={18} aria-hidden="true" /> Search by OEM number, pump model or shaft size
        </button>
        <small>Images are representative.</small>
        <Link to={section.url} className="mega__all">{shop ? 'All articles' : `All of ${section.title}`} <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </div>
  )
}
