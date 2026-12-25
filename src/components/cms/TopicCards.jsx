// The pages below a page as cards: with a photo where the page has its own, otherwise as text.
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { ownPhoto } from '../../lib/photos'
import { pageById } from '../../lib/site'

export default function TopicCards({ page, texts = {}, title }) {
  const kids = page.children.map(pageById)
  if (!kids.length) return null
  const photos = kids.every(ownPhoto)
  return (
    <section className="spr-wrap pg-topics" aria-labelledby="pg-topics">
      <h2 id="pg-topics">{title}</h2>
      <div className={photos ? 'pg-topics__grid has-photos' : 'pg-topics__grid'} data-n={kids.length}>
        {kids.map((k) => (
          <Link key={k.id} to={k.url} className="pg-topic">
            {photos && <img src={ownPhoto(k)} alt="" width="1120" height="608" loading="lazy" />}
            <span className="pg-topic__text">
              <strong data-allow-widow>{k.title}</strong>
              {texts[k.title.toLowerCase()] && <span>{texts[k.title.toLowerCase()]}</span>}
              {k.productCount > 0 && <b>{k.productCount.toLocaleString('en')} articles</b>}
            </span>
            <i className="spr-go" aria-hidden="true"><ArrowUpRight size={20} /></i>
          </Link>
        ))}
      </div>
    </section>
  )
}

// Neighbouring pages as a row of links.
export function TopicLinks({ page }) {
  const parent = page.parent && pageById(page.parent)
  if (!parent) return null
  const others = parent.children.filter((id) => id !== page.id).map(pageById)
  return (
    <nav className="spr-wrap spr-more-links pg-links" aria-label="Related pages">
      <span>More in <Link to={parent.url}>{parent.title}</Link></span>
      {others.map((p) => <Link key={p.id} to={p.url}>{p.title}</Link>)}
    </nav>
  )
}
