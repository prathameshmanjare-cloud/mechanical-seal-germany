// "Three checks before you replace a seal": three workshop photographs, each with the one thing to remember.
// Every line is a short form of the page section matched next to it.
// Photographers and licences: pipeline/00_sources/menu_photos.json.
import './facts.css'

const CHECKS = [
  { match: /^axial loading/i, photo: 'find', alt: 'Two hands measuring a part with a digital caliper', focus: '58% 50%', title: 'Measure the length', text: 'Fitted too short, the faces run hot. Too long, they lose contact.' },
  { match: /^material pairing/i, photo: 'tribology', alt: 'Stack of polished metal discs', focus: '74% 50%', title: 'Match the faces', text: 'Choose them as a pair. Harder is not always better.' },
  { match: /^stationary interface/i, photo: 'quality', alt: 'Hands measuring a round metal flange', focus: '48% 50%', title: 'Seat it square', text: 'Keep it square to the shaft. Uneven force can distort it.' },
]

export const checkSections = (sections) => CHECKS.map((c) => ({ ...c, s: sections.find((s) => c.match.test(s.h ?? '')) })).filter((c) => c.s)

export default function ThreeChecks({ checks }) {
  return (
    <section className="spr-wrap three" aria-labelledby="three-title">
      <h2 id="three-title">{checks.length === 3 ? 'Three checks before you replace a seal' : 'Before you replace a seal'}</h2>
      <div className="three__row">
        {checks.map((c) => (
          <figure key={c.photo}>
            <div><img src={`/img/home/menu/${c.photo}.webp`} alt={c.alt} width="1120" height="608" loading="lazy" style={{ objectPosition: c.focus }} /></div>
            <figcaption><h3>{c.title}</h3><p>{c.text}</p></figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
