// The page copy of every category and information page, sorted by what each section is for:
// checks and typical failure, engineering detail, ways to go on, closing call. Spring pages tell three of the
// sections with photographs instead. All text comes from the page content; only control labels and the
// opening lines of the three checks are set here.
import FooterCta from '../FooterCta'
import SealFacts, { factSections } from './SealFacts'
import ThreeChecks, { checkSections } from './ThreeChecks'
import WaysOn, { WhatToSend } from './WaysOn'
import { ctaOf, introOf, topicSection } from '../../lib/content'
import { photoOf } from '../../lib/photos'
import { springImage } from '../../lib/springs'

const textOf = (s) => s?.blocks.find((b) => b.p)?.p ?? ''

// Only the text written for this page is shown: what to check, and how this seal usually fails. The explanations
// behind each point ("Term. Explanation.") and the opening line are the same on many pages, so they are left out.
const term = (text) => text.match(/^([^.]{2,60})\.(\s|$)/)?.[1] ?? text

function Checks({ checks, risk }) {
  const list = checks?.blocks.find((b) => b.ul)?.ul ?? []
  if (list.length < 2 && !risk) return null
  return (
    <section className="spr-wrap pg-checks" aria-label="Selection">
      <div className="pg-checks__box">
        {list.length > 1 && (
          <div>
            <h2>What to check</h2>
            <ul>{list.map((x) => <li key={x}>{term(x)}</li>)}</ul>
          </div>
        )}
        {risk && <div className="pg-checks__risk"><h3>{risk.h}</h3><p>{textOf(risk)}</p></div>}
      </div>
    </section>
  )
}

// Longer technical sections as a plain table. Most of them are standard texts used on many pages, so only their
// first sentence is shown. Sections written for a single page keep the whole text.
const OWN_TEXT = /^(technical principle|materials and design|engineering conditions|reliability and cost|our main areas|choose a category|the seal face is|closing force|flatness is|wear mechanisms|material engineering|casting route|pressure direction)/i

function Details({ sections }) {
  return (
    <section className="spr-wrap pg-details" aria-labelledby="pg-details">
      <div className="pg-details__box">
        <h2 id="pg-details">Engineering detail</h2>
        <div>
          {sections.map((s) => {
            const [first, ...more] = textOf(s).split(/(?<=[a-z)]\.)\s+(?=[A-Z])/)
            const short = !OWN_TEXT.test(s.h)
            const others = short ? [] : s.blocks.filter((b) => b.p !== textOf(s))
            return (
              <article key={s.h}>
                <h3>{s.h}</h3>
                <div>
                  <p>{short ? first : [first, ...more].join(' ')}</p>
                  {others.map((b, k) => (b.ul ? <ul key={k}>{b.ul.map((x) => <li key={x}>{x}</li>)}</ul> : <p key={k}>{b.p}</p>))}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const squash = (s) => (s ?? '').replace(/\W+/g, ' ').trim().toLowerCase()

export default function PageGuide({ page, content, family, toFinder, links }) {
  const cta = ctaOf(content)
  const intro = squash(introOf(content))
  const topics = page.children.length > 0 ? topicSection(content) : null // shown on the topic cards
  // Sections that repeat the opening text word for word are not shown twice.
  const sections = content.sections.filter((s) => s.kind !== 'intro' && s.kind !== 'group' && s !== cta && s !== topics && !(s.blocks.length === 1 && squash(textOf(s)) === intro))
  const chapters = family?.model ? checkSections(sections) : []
  const checklist = sections.find((s) => s.kind === 'checklist')
  const checks = sections.find((s) => s !== checklist && s.blocks.some((b) => b.ul))
  const risk = sections.find((s) => /failure mechanism|common risks/i.test(s.h ?? ''))
  // Standard texts that are the same on about 100 pages; they are told once, as "What do you have?".
  const find = (match) => sections.find((s) => match.test(s.h ?? ''))
  const support = find(/^(sap parts engineering|engineering support)/i)
  const boundary = find(/^application boundary/i)
  const standard = [support, boundary, find(/^technical selection/i), find(/^identification and replacement/i), find(/^(how we work|engineering approach)/i)]
  // The single spring page has its own technical topics, kept to one line each. Its support text says the same as the closing call, so it is left out.
  const facts = family?.id === 'single' ? factSections(sections) : []
  const used = new Set([...chapters.map((d) => d.s), ...facts, ...standard, checklist, checks, risk])
  const details = sections.filter((s) => !used.has(s) && textOf(s))
  const [ask] = (textOf(cta) || 'Send a photo, the shaft diameter or the old part number.').split(/(?<=\.)\s+/)
  const onContact = page.url === '/contact/' // the page has the form itself
  const shop = page.area === 'Shop' || page.area === 'OEM Replacement'
  return (
    <>
      {(checks || risk) && <Checks checks={checks} risk={risk} />}
      {chapters.length > 0 && <ThreeChecks checks={chapters} />}
      {facts.length > 0 && <SealFacts image={springImage(family, 'CAR-CER-NBR')} />}
      {details.length > 0 && <Details sections={details} />}
      {onContact && checklist && <WhatToSend title={checklist.h} intro={textOf(checklist)} items={checklist.blocks.find((b) => b.ul)?.ul ?? []} />}
      {!onContact && support && !facts.length && (
        <WaysOn support={textOf(support)} note={textOf(boundary)} photo={chapters.length > 0 || photoOf(page)?.includes('quality') ? 'bench' : 'hands'} toFinder={toFinder} />
      )}
      {links}
      {!onContact && <FooterCta
        title={shop ? 'Not sure which seal you have?' : 'Talk to our seal engineers'} text={ask} action={shop ? 'Identify my seal' : 'Send an enquiry'}
        unknowns={['Series', 'Size', 'Material']}
      />}
    </>
  )
}
