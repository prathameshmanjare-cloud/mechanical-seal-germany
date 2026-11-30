import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Mail, Settings } from 'lucide-react'
import { company } from '../../data'

// Enquiry form for the Contact page. Pre-fills the reference from ?sku= or ?product= links.
export default function QuoteForm() {
  const [params] = useSearchParams()
  const [sent, setSent] = useState(false)
  const preset = params.get('sku') || params.get('product') || ''

  const submit = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    const body = [...f.entries()].map(([k, v]) => `${k}: ${v}`).join('\n')
    const subject = `Enquiry: ${f.get('Reference') || 'technical support'}`
    window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  return (
    <form className="cform" id="enquiry" onSubmit={submit} aria-labelledby="cform-title">
      <span className="cform__swoosh" aria-hidden="true" />
      <Settings className="cform__gear" aria-hidden="true" strokeWidth={1.2} />
      <div className="cform__head">
        <span className="cform__icon" aria-hidden="true"><Mail size={30} strokeWidth={2} /></span>
        <div>
          <h2 id="cform-title">Send an enquiry</h2>
          <p>Get in touch with our technical team.</p>
        </div>
      </div>
      <div className="cform__row">
        <input name="Full name" placeholder="Full name*" required aria-label="Full name" autoComplete="name" />
        <input name="Company" placeholder="Company*" required aria-label="Company" autoComplete="organization" />
      </div>
      <div className="cform__row">
        <input name="Email" type="email" placeholder="Email*" required aria-label="Email" autoComplete="email" />
        <input name="Phone" type="tel" placeholder="Phone" aria-label="Phone" autoComplete="tel" />
      </div>
      <input name="Reference" defaultValue={preset} placeholder="SAP Parts SKU, OEM number or seal reference" aria-label="SKU, OEM number or seal reference" />
      <textarea
        name="Message"
        rows={6}
        required
        placeholder="Shaft and seat dimensions, medium, pressure, temperature, speed, existing materials...*"
        aria-label="Operating data and message"
      />
      <button type="submit" className="cform__submit">
        {sent ? <><Check size={20} /> Opening your email app…</> : <>Send enquiry <ArrowRight size={20} strokeWidth={2.4} /></>}
      </button>
    </form>
  )
}
