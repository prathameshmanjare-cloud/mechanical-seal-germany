// German pages (/de/): own short header and footer, text from content/seo/de.mjs.
import { useEffect } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PageHero from '../components/PageHero'
import Guide from '../components/cms/Guide'
import { Logo } from '../components/Header'
import { company } from '../data'
import { useHead } from '../lib/head'
import { deDataUrl, dePages, pageById, useJson } from '../lib/site'

const nav = dePages.filter((p) => p.nav && p.url !== '/de/')
const tel = `tel:${company.phone.replace(/\s/g, '')}`

export function DeHeader() {
  return (
    <header className="header de-header">
      <div className="header__inner">
        <Logo to="/de/" />
        <nav className="de-nav" aria-label="Hauptmenü">{nav.map((p) => <NavLink key={p.url} to={p.url}>{p.nav}</NavLink>)}</nav>
        <div className="header__tools">
          <a href="/" className="header__lang" hrefLang="en" lang="en" aria-label="English version">EN</a>
          <Link to="/de/kontakt/" className="header__quote">Anfrage senden</Link>
        </div>
      </div>
    </header>
  )
}

export function DeFooter() {
  return (
    <footer className="footer">
      <div className="footer__in">
        <div className="footer__grid">
          <div className="footer__brand">
            <Logo to="/de/" />
            <p>Dichtungstechnik aus Leverkusen seit {company.since}.</p>
            <address>{company.operator}<br />{company.street}, {company.city}<br /><a href={tel}>{company.phone}</a><br /><a href={`mailto:${company.email}`}>{company.email}</a></address>
          </div>
          {[['Gleitringdichtungen', '/de/gleitringdichtungen/'], ['Wissen', '/de/wissen/']].map(([title, base]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {dePages.filter((p) => p.url.startsWith(base)).map((p) => <Link key={p.url} to={p.url}>{p.h1}</Link>)}
            </nav>
          ))}
          <nav aria-label="Unternehmen">
            <h2>Unternehmen</h2>
            {dePages.filter((p) => p.nav && !/gleitring|wissen/.test(p.url)).map((p) => <Link key={p.url} to={p.url}>{p.nav}</Link>)}
            <a href="/shop/" hrefLang="en">Artikelkatalog (englisch)</a>
          </nav>
        </div>
        <p className="footer__note">Herstellernamen dienen nur dem Vergleich und gehören ihren Inhabern. Bilder und 3D-Modelle sind Beispiele.</p>
        <div className="footer__bottom"><span suppressHydrationWarning>© {new Date().getFullYear()} {company.operator}</span><span>Entwickelt von <a href="https://artisticduckk.com/" target="_blank" rel="noopener">Artistic Duck</a></span><a href="/legal-notice/" hrefLang="en">Impressum</a></div>
      </div>
    </footer>
  )
}

export default function DePage({ url }) {
  const meta = dePages.find((p) => p.url === url)
  const page = useJson(deDataUrl(url))
  useHead({ ...meta.seo, lang: 'de' })
  useEffect(() => () => { document.documentElement.lang = 'en' }, [])
  if (!page) return <PageHero home={['Start', '/de/']} crumbs={[]} title={meta.h1} />
  return (
    <div className="pg-body">
      <PageHero home={['Start', '/de/']} crumbs={url === '/de/' ? [] : [{ label: meta.h1 }]} title={meta.h1} text={page.lead} photo={page.photo} note="Beispielbild">
        <div className="pg-hero__go">
          <Link to="/de/kontakt/">Dichtung anfragen <ArrowRight size={18} aria-hidden="true" /></Link>
          {page.cta && <a href={url === '/de/' ? '/shop/' : pageById(meta.en).url} hrefLang="en">{page.cta} <ArrowRight size={18} aria-hidden="true" /></a>}
        </div>
      </PageHero>
      <div className="spr pg-flow de-flow"><Guide blocks={page.blocks} /></div>
    </div>
  )
}
