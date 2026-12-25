// "Engineering detail" of the single spring page: the seal with its parts named, and one line per topic.
// Each line is a short form of the page section matched next to it.
import './facts.css'

const FACTS = [
  [/^how this seal works/i, 'Function', 'One coil spring keeps the seal faces closed at standstill and as they wear.'],
  [/^what makes designs/i, 'Rotation', 'Some designs only suit one direction of shaft rotation.'],
  [/^critical dimensions/i, 'Fit', 'Shaft diameter alone is not enough. Check the chamber bore, seat and working length.'],
  [/^face materials/i, 'Materials', 'Choose both faces as a pair, to suit the medium, solids and temperature.'],
  [/^typical failure/i, 'Leakage', 'Usual causes are dry running, abrasives, shaft runout and a wrong axial setting.'],
]
// Part name, text position and leader line, in pixels of the picture.
const PARTS = [
  ['Spring', 215, -34, 'M215 -14V110'],
  ['Rotating face', 560, -34, 'M560 -14V165'],
  ['Stationary seat', 850, 214, 'M850 234V425'],
  ['Secondary seal', 1090, 280, 'M1124 300V500'],
]

// The page sections these facts stand for; empty when the page has none of them.
export const factSections = (sections) => {
  const found = [...FACTS.map(([match]) => match), /^data required/i].map((match) => sections.find((s) => match.test(s.h ?? '')))
  return found.filter(Boolean)
}

export default function SealFacts({ image }) {
  return (
    <section className="spr-wrap facts" aria-labelledby="facts-title">
      <div className="facts__box">
        <figure>
          <svg viewBox="0 -76 1203 838" role="img" aria-label="Single spring mechanical seal: spring, rotating face, secondary seal and stationary seat">
            <image href={image} width="1203" height="762" />
            {PARTS.map(([name, x, y, line]) => <g key={name}><path d={line} /><text x={x} y={y}>{name}</text></g>)}
          </svg>
        </figure>
        <div>
          <h2 id="facts-title">Engineering detail</h2>
          <dl>{FACTS.map(([, term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl>
        </div>
      </div>
    </section>
  )
}
