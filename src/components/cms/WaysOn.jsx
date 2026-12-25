// "What do you have?": the ways to go on, said as a customer would say them. The support sentence and the small
// note come from the page content; on /contact/ the form is already there, so only the list of what to send is shown.
// Photographers and licences: pipeline/00_sources/menu_photos.json.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import './facts.css'

const PHOTOS = {
  hands: ['quality', 'Hands measuring a round metal flange with a micrometer', '42% 50%'],
  bench: ['replace', 'Two metal parts lying on technical drawings', '58% 50%'],
}

function Row({ title, text, to, onClick }) {
  const inner = <><span><strong>{title}</strong><span>{text}</span></span><ArrowRight size={26} strokeWidth={1.6} aria-hidden="true" /></>
  return <li>{onClick ? <button type="button" onClick={onClick}>{inner}</button> : <Link to={to}>{inner}</Link>}</li>
}

export default function WaysOn({ support, note, photo, toFinder }) {
  const [file, alt, focus] = PHOTOS[photo]
  return (
    <section className="spr-wrap ways" aria-labelledby="ways-title">
      <img src={`/img/home/menu/${file}.webp`} alt={alt} width="1120" height="608" loading="lazy" style={{ objectPosition: focus }} />
      <div>
        <h2 id="ways-title">What do you have?</h2>
        {support && <p>{support}</p>}
        <ul>
          <Row title="I know the size" text="Choose the shaft diameter and materials" to="/shop/" onClick={toFinder} />
          <Row title="I have a drawing" text="Send it and we check it before we quote" to="/contact/" />
          <Row title="I only have the old seal" text="Send us the number on it or a photo" to="/contact/" />
        </ul>
        {note && <small>{note}</small>}
      </div>
    </section>
  )
}

export function WhatToSend({ title, intro, items }) {
  return (
    <section className="spr-wrap send" aria-labelledby="send-title">
      <h2 id="send-title">{title}</h2>
      {intro && <p>{intro}</p>}
      {items.length > 0 && <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>}
    </section>
  )
}
