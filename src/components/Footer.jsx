import { Link } from 'react-router-dom'
import { company } from '../data'
import { pageById, sections } from '../lib/site'
import { Logo } from './Header'

const FIND = 'P041' // OEM Replacement > Find a Replacement
const byUrl = (url) => sections.find((s) => s.url === url)
const legal = pageById('P209')
const year = new Date().getFullYear()

const COLUMNS = [
  { title: 'Shop', links: byUrl('/shop/').children.map(pageById).map((p) => [p.url, p.title.replace(' Mechanical Seals', ' seals').replace('Mechanical Seal Components', 'Components')]) },
  { title: 'Find a replacement', links: pageById(FIND).children.map(pageById).map((p) => [p.url, p.title.replace('Search by', 'By')]) },
  { title: 'Company', links: sections.filter((s) => s.url !== '/shop/').map((s) => [s.url, s.title]) },
]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__in">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo />
            <p>German sealing engineering since {company.since}. Integrated manufacturing, tribology and custom development.</p>
            <address>
              {company.operator}<br />{company.street}, {company.city}<br />
              <a href={`tel:${company.phone.replace(/\s/g, '')}`}>{company.phone}</a><br />
              <a href={`mailto:${company.email}`}>{company.email}</a>
            </address>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2>{c.title}</h2>
              {c.links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            </nav>
          ))}
        </div>
        <p className="footer__note">Manufacturer names are catalogue references and belong to their owners. Product images and 3D models are representative.</p>
        <div className="footer__bottom">
          <span suppressHydrationWarning>© {year} {company.operator}</span>
          <span>Developed by <a href="https://artisticduckk.com/" target="_blank" rel="noopener">Artistic Duck</a></span>
          <span><a href="/de/" hrefLang="de" lang="de">Deutsch</a> <Link to={legal.url}>{legal.title}</Link></span>
        </div>
      </div>
    </footer>
  )
}
