// Contact page (P202): hero with seal art, "Our Main Areas" cards, enquiry form and a direct-contact strip.
import { Link } from 'react-router-dom'
import { ArrowUpRight, ClipboardCheck, HardHat, Home, Layers, Mail, MapPin, MessageSquareText, Phone, Settings, ShieldCheck, Timer } from 'lucide-react'
import QuoteForm from './QuoteForm'
import { company } from '../../data'

const tel = (n) => `tel:${n.replace(/\s/g, '')}`

const FEATURES = [
  { icon: ShieldCheck, title: 'Expert Support', text: 'Technical guidance\nfrom seal specialists' },
  { icon: Timer, title: 'Quick Response', text: 'Get a reply within\n1 business day' },
  { icon: Settings, title: 'Custom Solutions', text: 'Tailored to your\noperating conditions' },
]

const AREAS = [
  {
    icon: Layers,
    title: 'Request Support',
    text: 'Contact SAP Parts for product identification, quotations and engineering.',
    to: '/contact/request-support/',
  },
  {
    icon: Settings,
    title: 'How We Work',
    text: 'We start with the application and the exact operating conditions. The correct dimensions, material pairing and documentation help reduce avoidable repairs.',
    to: '/about-us/engineering-development/',
  },
  {
    icon: HardHat,
    title: 'SAP Parts engineering support',
    text: 'We can help review drawings, dimensions, operating conditions and the material selection for reliable performance.',
    to: '/about-us/engineering-development/technical-support/',
  },
]

// Engineering-detail steps: the sections that follow the "Engineering detail — …" group label in the page copy.
function engSteps(content) {
  const list = content?.sections ?? []
  const at = list.findIndex((s) => s.kind === 'group')
  if (at < 0) return []
  const out = []
  for (const s of list.slice(at + 1)) {
    if (s.kind) break
    out.push(s)
  }
  return out
}

function EnquiryIcon() {
  return (
    <span className="eng2__glyph">
      <MessageSquareText size={40} strokeWidth={1.6} />
      <Settings className="eng2__glyph-cog" size={22} strokeWidth={1.9} />
    </span>
  )
}
const STEP_ICONS = [EnquiryIcon, () => <ClipboardCheck size={42} strokeWidth={1.6} />, () => <ShieldCheck size={42} strokeWidth={1.6} />]

function EngineeringDetail({ content }) {
  const steps = engSteps(content)
  return (
    <section className="eng2" aria-labelledby="eng2-title" data-reveal>
      <header className="eng2__banner">
        <span className="eng2__sheen" aria-hidden="true" />
        <p className="eng2__eyebrow">Engineering detail</p>
        <h2 id="eng2-title">How we solve the problem</h2>
        <p className="eng2__lead">A structured engineering approach to identify, verify and deliver the right sealing solution for your equipment.</p>
      </header>
      {content ? (
        <ol className="eng2__steps">
          {steps.map((s, i) => {
            const Icon = STEP_ICONS[i] ?? STEP_ICONS[0]
            return (
              <li key={s.h} className="eng2__step" data-reveal style={{ '--d': i }}>
                <span className="eng2__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div className="eng2__card">
                  <span className="eng2__icon" aria-hidden="true"><Icon /></span>
                  <div className="eng2__body">
                    <h3>{s.h}</h3>
                    {s.blocks.map((b, j) => b.p && <p key={j}>{b.p}</p>)}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      ) : <div className="skel skel--text" aria-busy="true" />}
      <svg className="eng2__foot" viewBox="0 0 850 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 6 C 140 10 230 40 340 52 C 520 70 700 40 850 0 L 850 60 L 0 60 Z" fill="#f9c301" />
        <path d="M0 18 C 140 22 230 48 340 58 C 520 74 700 48 850 12 L 850 60 L 0 60 Z" fill="#0a3f86" />
      </svg>
    </section>
  )
}

export default function ContactTemplate({ page, content }) {
  return (
    <div className="ct" data-page={page.id}>
      <img className="ct__plant" src="/img/contact/plant.webp" alt="" aria-hidden="true" />
      <svg className="ct__waves" viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 22 C 70 40 130 80 210 120 L 0 120 Z" fill="#f9c301" />
        <path d="M0 34 C 70 52 120 88 185 120 L 0 120 Z" fill="#0a3f86" />
        <path d="M1600 20 C 1530 44 1470 82 1395 120 L 1600 120 Z" fill="#f9c301" />
        <path d="M1600 32 C 1535 56 1485 90 1420 120 L 1600 120 Z" fill="#0a3f86" />
      </svg>

      <div className="ct__wrap">
        <nav className="ct__crumbs" aria-label="Breadcrumb">
          <Link to="/" aria-label="Home"><Home size={19} strokeWidth={2.2} /></Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{page.title}</span>
        </nav>

        <div className="ct__grid">
          <div className="ct__main">
            <section className="ct__hero">
              <h1 className="ct__title">Contact</h1>
              <p className="ct__lead">Contact our team for mechanical seal identification, quotations and custom engineering.</p>
              <ul className="ct__feats">
                {FEATURES.map(({ icon: Icon, title, text }) => (
                  <li key={title}>
                    <Icon size={34} strokeWidth={1.8} aria-hidden="true" />
                    <div>
                      <strong>{title}</strong>
                      <span>{text}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <img className="ct__seal" src="/img/contact/seal.webp" alt="Mechanical seal ring, representative image" width="326" height="275" fetchPriority="high" />
            </section>

            <section className="ct__areas" aria-labelledby="ct-areas">
              <header className="ct__areas-head">
                <h2 id="ct-areas">Our Main Areas</h2>
                <p>Select a topic below to learn about its technical requirements and available SAP Parts support.</p>
              </header>
              <ul className="ct__cards">
                {AREAS.map(({ icon: Icon, title, text, to }) => (
                  <li key={title}>
                    <Link to={to} className="ct__card">
                      <span className="ct__card-icon" aria-hidden="true"><Icon size={28} strokeWidth={1.9} /></span>
                      <ArrowUpRight className="ct__card-arrow" size={22} strokeWidth={2} aria-hidden="true" />
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <EngineeringDetail content={content} />
          </div>

          <aside className="ct__aside">
            <QuoteForm />
          </aside>
        </div>

        <ul className="ct__strip">
          <li>
            <span className="ct__strip-icon" aria-hidden="true"><Phone size={24} strokeWidth={2} /></span>
            <a href={tel(company.phone)}>{company.phone}</a>
          </li>
          <li>
            <span className="ct__strip-icon" aria-hidden="true"><Mail size={24} strokeWidth={2} /></span>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </li>
          <li>
            <span className="ct__strip-icon" aria-hidden="true"><MapPin size={24} strokeWidth={2} /></span>
            <Link to="/contact/request-support/">Contact our team for regional support</Link>
          </li>
        </ul>
      </div>
    </div>
  )
}
