import { Link } from 'react-router-dom'
import '../components/cms/spring.css'
import '../components/cms/page.css'

export function Crumbs({ items, home = ['Home', '/'] }) {
  return (
    <nav aria-label="Breadcrumb">
      <Link to={home[1]}>{home[0]}</Link>
      {items.map((c) => <span key={c.label}> / {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>)}
    </nav>
  )
}

// Blue page header in the look of the spring seals page: breadcrumb, H1, lead, slot (search, SKU) and an
// optional photo that melts into the blue. `note` labels representative pictures.
export default function PageHero({ crumbs, title, text, photo, note = 'Representative picture', home, children }) {
  return (
    <header className={`spr pg-hero${photo ? ' has-photo' : ''}`}>
      <div className="spr-hero">
        {photo && <img className={`pg-hero__photo${photo.includes('/seals/') ? ' is-seal' : ''}`} src={photo.replace('/seals/photo/', '/seals/hero/')} alt="" fetchPriority="high" />}
        <div className="spr-wrap">
          <div className="spr-hero__text">
            <Crumbs items={crumbs} home={home} />
            <h1 data-allow-widow>{title}</h1>
            {text && <p>{text}</p>}
            {children}
          </div>
          {photo && note && <small>{note}</small>}
        </div>
      </div>
    </header>
  )
}
