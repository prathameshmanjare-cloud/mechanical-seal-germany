// Home editorial block ("Selection and engineering checks" down to the enquiry checklist).
// All copy comes from the page content (public/data/pages/P001.json); this file only lays it out.
import { Link } from 'react-router-dom'
import {
  ArrowLeftRight, ArrowRight, BadgeCheck, Check, ChevronRight, CircleDot, Droplet, Factory, FileText, FlaskConical, Gauge, Layers,
  MessageSquareMore, Package, Ruler, Search, Settings, ShieldCheck, Target, Thermometer, Workflow,
} from 'lucide-react'

const pick = (table, text, fallback) => table.find(([re]) => re.test(text))?.[1] ?? fallback

const CHECK_ICONS = [
  [/search/i, Search], [/manufacturer/i, Factory], [/shaft/i, Gauge], [/face|material/i, Layers],
  [/elastomer/i, Droplet], [/design/i, CircleDot], [/availab/i, Package],
]

// Technical selection cards (deck wording; full texts stay in the page copy).
const TECH_CARDS = [
  { icon: Layers, title: 'Technical Selection', text: 'Match the right seal, materials and operating conditions.', to: '/shop/' },
  { icon: Settings, title: 'SAP Parts Engineering', text: 'German sealing engineering since 2009 with custom solutions.', to: '/about-us/engineering-development/' },
  { icon: ArrowLeftRight, title: 'Identification & Replacement', text: 'Share OEM numbers, dimensions or drawings for a verified alternative.', to: '/oem-replacement/' },
]

// Trust row under the checks (deck wording).
const TRUST = [
  { icon: BadgeCheck, title: 'Verified Selection', text: 'Engineering-led recommendations' },
  { icon: ShieldCheck, title: 'Reliable Performance', text: 'Material & design compatibility' },
  { icon: Layers, title: 'Faster Replacement', text: 'With verified data & availability' },
]

// Short explanations for check items whose source text is only a label ("Search.").
const CHECK_NOTES = {
  search: 'Identify the correct seal or equivalent from verified data.',
  manufacturer: 'Verify the original manufacturer and series.',
  'seal design': 'Match the design, arrangement and installation type.',
  availability: 'Check stock and lead time for the required variant.',
}

// "Shaft diameter. Confirm all related dimensions…" -> { title, note }
function splitCheck(text) {
  const i = text.indexOf('. ')
  const title = (i === -1 ? text : text.slice(0, i)).replace(/\.$/, '').trim()
  const note = i === -1 ? CHECK_NOTES[title.toLowerCase()] : text.slice(i + 2).trim()
  return { title, note }
}

const firstP = (s) => s.blocks.find((b) => b.p)?.p
const firstUl = (s) => s.blocks.find((b) => b.ul)?.ul ?? []

// Groups the flat section list: lead checks, labelled groups with their items, checklist and CTA.
function model(content) {
  const secs = content.sections.filter((s) => s.kind !== 'intro')
  const cta = secs.find((s) => s.kind === 'cta')
  const checklist = secs.find((s) => s.kind === 'checklist')
  const checks = secs.find((s) => !s.kind && s.blocks.some((b) => b.ul))
  const groups = []
  for (const s of secs) {
    if (s.kind === 'group') groups.push({ h: s.h, items: [] })
    else if (!s.kind && s !== checks && groups.length) groups.at(-1).items.push(s)
  }
  return { checks, groups, checklist, cta }
}

// "Technical information we need": a short, plain checklist next to a call to action.
// Short labels in checklist order; the client's full wording stays in the page copy.
const NEED = [
  { icon: FileText, title: 'Drawing or seal reference', text: 'A drawing, part number or the marking on the old seal.' },
  { icon: Ruler, title: 'Shaft and seat dimensions', text: 'Shaft diameter, seat size and tolerances.' },
  { icon: Thermometer, title: 'Pressure and temperature', text: 'Operating range at the seal face.' },
  { icon: FlaskConical, title: 'Fluid and solids', text: 'Process fluid, its chemistry and any solids.' },
  { icon: Gauge, title: 'Speed and duty', text: 'RPM, duty cycle and shaft movement.' },
  { icon: Layers, title: 'Materials and failure', text: 'Current materials and how the old seal failed.' },
]

function TechInfo({ checklist }) {
  return (
    <section className="tneed" aria-labelledby="tneed-title">
      <div className="tneed__wrap">
        <div className="tneed__intro" data-reveal>
          <p className="tneed__eyebrow">Before you send an enquiry</p>
          <h2 id="tneed-title">{checklist.h}</h2>
          <p>Send us as much of this as you have. The more we know about the application, the faster we can confirm the right replacement.</p>
          <Link to="/contact/" className="tneed__btn">Share technical details <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" /></Link>
        </div>
        <ol className="tneed__list">
          {NEED.map(({ icon: Icon, title, text }, i) => (
            <li key={title} data-reveal style={{ '--d': i % 3 }}>
              <span className="tneed__num">{String(i + 1).padStart(2, '0')}</span>
              <Icon className="tneed__ico" size={20} strokeWidth={1.7} aria-hidden="true" />
              <strong>{title}</strong>
              <span className="tneed__txt">{text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default function HomeEngineering({ content }) {
  const { checks, groups, checklist, cta } = model(content)
  const [g1, g2] = groups

  return (
    <section className="eng" aria-labelledby="eng-title">
      {checks && (
        <div className="esel">
          <img className="esel__blueprint" src="/img/home/eng-blueprint.webp" alt="" aria-hidden="true" loading="lazy" />
          <div className="esel__wrap">
            <div className="esel__main">
              <div className="esel__head" data-reveal>
                <p className="esel__eyebrow">Engineering support</p>
                <h2 id="eng-title" className="esel__title">
                  Selection and<br />
                  <span className="esel__swoosh">Engineering</span> Checks
                </h2>
                <p className="esel__lead">A correct replacement needs more than a similar picture. Confirm the dimensions, construction and material version for a reliable solution.</p>
              </div>
              <ul className="esel__list">
                {firstUl(checks).map((t, i, all) => {
                  const { title, note } = splitCheck(t)
                  const Icon = pick(CHECK_ICONS, title, Check)
                  const wide = i === all.length - 1 && all.length % 2 === 1
                  return (
                    <li key={t} className={`esel__item ${i === 0 ? 'esel__item--lead' : ''} ${wide ? 'esel__item--wide' : ''}`} data-reveal style={{ '--d': i % 2 }}>
                      <span className="esel__ico"><Icon size={26} strokeWidth={1.6} aria-hidden="true" /></span>
                      <span className="esel__txt"><strong>{title}</strong>{note && <small>{note}</small>}</span>
                      <span className="esel__go" aria-hidden="true"><ChevronRight size={18} strokeWidth={2.4} /></span>
                    </li>
                  )
                })}
              </ul>
              <ul className="esel__trust" data-reveal>
                {TRUST.map(({ icon: Icon, title, text }) => (
                  <li key={title}>
                    <span className="esel__trust-ico"><Icon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
                    <span><strong>{title}</strong><small>{text}</small></span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="esel__aside">
              {cta && (
                <aside className="esel__cta" data-reveal style={{ '--d': 1 }}>
                  <h2 className="esel__cta-h">
                    <span className="esel__cta-ico"><MessageSquareMore size={22} strokeWidth={1.8} aria-hidden="true" /></span>
                    {cta.h}
                  </h2>
                  {firstP(cta) && <p>{firstP(cta)}</p>}
                  <Link to="/contact/" className="esel__cta-btn">Send an enquiry <ArrowRight size={19} strokeWidth={2.4} aria-hidden="true" /></Link>
                </aside>
              )}
              <img className="esel__seal" data-reveal style={{ '--d': 3 }} src="/img/home/eng-seal.webp" alt="Mechanical seal with spring and stationary seat, representative image" loading="lazy" width="580" height="315" />
            </div>
          </div>
        </div>
      )}

      {g1 && (
        <div className="etech">
          <img className="etech__plant" src="/img/home/tech-plant.webp" alt="" aria-hidden="true" loading="lazy" />
          <div className="etech__wrap">
            <div className="etech__head" data-reveal>
              <p className="etech__eyebrow">{g1.h}</p>
              <h2 className="etech__title">Technical Selection,<br />Engineering &amp; Replacement</h2>
              <p className="etech__lead">From failure analysis to the right replacement — get expert guidance, engineering checks and reliable alternatives.</p>
            </div>
            <ul className="etech__cards">
              {TECH_CARDS.map(({ icon: Icon, title, text, to }, i) => (
                <li key={title} data-reveal style={{ '--d': i }}>
                  <Link to={to} className={`etech__card ${i === 0 ? 'etech__card--lead' : ''}`}>
                    <span className="etech__ico"><Icon size={28} strokeWidth={1.7} aria-hidden="true" /></span>
                    <span className="etech__txt"><strong>{title}</strong><small>{text}</small></span>
                    <span className="etech__go" aria-hidden="true"><ArrowRight size={18} strokeWidth={2.4} /></span>
                  </Link>
                </li>
              ))}
            </ul>

            {g2 && <p className="etech__eyebrow etech__eyebrow--sub" data-reveal>{g2.h}</p>}
            <div className="etech__band" data-reveal>
              <div className="etech__bg" aria-hidden="true">
                <img className="etech__seal" src="/img/home/tech-seal.webp" alt="" loading="lazy" />
                <img className="etech__bp" src="/img/home/tech-blueprint.webp" alt="" loading="lazy" />
              </div>
              <article className="etech__panel etech__panel--dark">
                <div className="etech__panel-in">
                  <h3><span className="etech__pico"><Workflow size={26} strokeWidth={1.8} aria-hidden="true" /></span>Replacement Verification Workflow</h3>
                  <p>An OEM number is an identification starting point, not automatic proof of interchangeability. We verify equipment variant, revision, geometry, materials and operating conditions using verified records.</p>
                </div>
              </article>
              <article className="etech__panel etech__panel--light">
                <div className="etech__panel-in">
                  <h3><span className="etech__pico"><Layers size={26} strokeWidth={1.8} aria-hidden="true" /></span>Material Pairing &amp; Surface Integrity</h3>
                  <p>Specify the rotating and stationary faces as a pair. Hardness alone does not determine suitability: consider thermal conductivity, friction behaviour, corrosion resistance and lubrication regime.</p>
                </div>
              </article>
            </div>

            <Link to="/contact/" className="etech__enq" data-reveal>
              <span className="etech__enq-label"><span><Target size={30} strokeWidth={2} aria-hidden="true" /> A Useful Engineering Enquiry</span></span>
              <span className="etech__enq-text">Send the current seal or equipment reference, shaft and seat dimensions, operating pressure, temperature, speed, medium, solids, duty cycle and photographs or drawings for a complete review and recommendation.</span>
              <span className="etech__enq-go" aria-hidden="true"><ArrowRight size={22} strokeWidth={2.2} /></span>
            </Link>
          </div>
        </div>
      )}

      {checklist && <TechInfo checklist={checklist} />}
    </section>
  )
}
