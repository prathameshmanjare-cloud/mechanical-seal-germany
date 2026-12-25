// Closing call set into the top of the footer panel (styles in chrome.css). Must be the last block of a page.
// The seal was rendered standing on this yellow (pipeline/blender/catalogue.py, room "yellow"). Its open questions are
// answered when the visitor points at the card (on touch screens: once it is in view).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { company } from '../data'

export default function FooterCta({ title, text, action, unknowns, ref }) {
  const card = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(card.current)
    return () => io.disconnect()
  }, [])
  return (
    <section className="fcta" ref={ref} aria-labelledby="fcta-title">
      <div className={`fcta__card${seen ? ' is-seen' : ''}`} ref={card}>
        <div className="fcta__text">
          <h2 id="fcta-title">{title}</h2>
          <p>{text}</p>
          <div>
            <Link to="/contact/">{action}<i aria-hidden="true"><ArrowRight size={20} strokeWidth={2.4} /></i></Link>
            <a href={`tel:${company.phone.replace(/\s/g, '')}`}>or call {company.phone}</a>
          </div>
        </div>
        <div className="fcta__seal" aria-hidden="true">
          <img src="/img/seals/closing.webp" alt="" width="1500" height="900" loading="lazy" />
          {unknowns.map((u) => <span key={u}>{u}<b><em>?</em><Check size={15} strokeWidth={3.4} /></b></span>)}
        </div>
      </div>
    </section>
  )
}
