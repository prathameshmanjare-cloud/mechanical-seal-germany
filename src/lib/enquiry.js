import { company } from '../data'

// Opens the visitor's email app with every filled-in form field listed in the message.
export function emailEnquiry(form) {
  const f = new FormData(form)
  const body = [...f.entries()].filter(([, v]) => String(v).trim()).map(([k, v]) => `${k}: ${v}`).join('\n')
  const subject = `Enquiry: ${f.get('Reference') || 'technical support'}`
  window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
