import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Search } from 'lucide-react'
import MegaMenu, { preloadMegaImages } from './MegaMenu'
import SmartSearch from './SmartSearch'
import './chrome.css'
import { menus } from '../lib/nav'

const SHOP = '/shop/'
const CONTACT = '/contact/'

// Opens the shop and focuses its search box (the listing template renders .cms-search).
function useCatalogSearch() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  return (q = '') => {
    // A search box on the current page (home hero, listings) is focused in place.
    const here = !q && document.querySelector('.cms-search input')
    if (here) { here.focus(); return }
    if (q || pathname !== SHOP) nav(q ? `${SHOP}?q=${encodeURIComponent(q)}` : SHOP)
    setTimeout(() => document.querySelector('.cms-search input')?.focus(), pathname === SHOP ? 0 : 350)
  }
}

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="SAP Parts, home">
      {/* The approved original file, unchanged (pipeline/00_sources/logo). Never redraw or recolour it. */}
      <img src="/img/share/sap-parts-logo.jpg" alt="" width="383" height="150" />
    </Link>
  )
}

function Dropdown({ menu, open, current, onPick, onOpen, onFind, onClose, onEnter, onLeave }) {
  return (
    <div
      className={`dd ${open ? 'is-open' : ''} ${menu.mega ? 'dd--mega' : ''} ${current ? 'is-current' : ''}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {/* The title is a link to the section page; pointing at it, or the down arrow key, opens the menu. */}
      <Link
        to={menu.to}
        className="dd__btn"
        aria-expanded={open}
        aria-current={current ? 'true' : undefined}
        onClick={onPick}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); onOpen() } }}
      >
        {menu.label} <ChevronDown size={15} aria-hidden="true" />
      </Link>
      {open && menu.mega && <MegaMenu id={menu.id} onFind={onFind} onClose={onClose} />}
      {open && !menu.mega && (
        <div className={`dd__panel ${menu.wide ? 'dd__panel--wide' : ''}`}>
          <div className="dd__grid">
            {menu.items.map((i) => (
              <Link key={i.to + i.label} to={i.to} className="dd__item">
                <strong>{i.label}</strong>
                {i.hint && <small>{i.hint}</small>}
              </Link>
            ))}
          </div>
          {menu.footer && (
            <Link to={menu.footer.to} className="dd__footer">
              {menu.footer.label} <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(null)
  const hoverTimer = useRef(null)
  // 1217px is the 1281px breakpoint of mega.css after scripts/desktop-scale.mjs.
  const canHover = () => window.matchMedia('(hover: hover) and (min-width: 1217px)').matches
  const hoverOpen = (label) => {
    if (!canHover()) return
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => {
      const el = document.activeElement
      if (el?.classList.contains('dd__btn') && el.textContent.trim() !== label) el.blur()
      setMenu(label)
    }, 90)
  }
  const hoverClose = () => {
    if (!canHover()) return
    clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setMenu(null), 220)
  }
  useEffect(() => () => clearTimeout(hoverTimer.current), [])
  useEffect(() => {
    const warm = () => (window.requestIdleCallback ?? setTimeout)(preloadMegaImages)
    if (document.readyState === 'complete') warm()
    else window.addEventListener('load', warm, { once: true })
    return () => window.removeEventListener('load', warm)
  }, [])
  const { pathname } = useLocation()
  const navRef = useRef(null)

  useEffect(() => {
    setOpen(false)
    setMenu(null)
  }, [pathname])

  useEffect(() => {
    const close = (e) => navRef.current && !navRef.current.contains(e.target) && setMenu(null)
    const esc = (e) => {
      if (e.key !== 'Escape') return
      setMenu(null)
      setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [])

  const catalogSearch = useCatalogSearch()
  const findSeal = () => {
    setMenu(null)
    catalogSearch()
  }
  const openSearch = () => catalogSearch()
  const inSection = (m) => pathname === m.to || pathname.startsWith(m.to)

  return (
    <header className={`header ${open ? 'is-open' : ''}`}>
      <div className="header__inner" ref={navRef} onPointerEnter={preloadMegaImages} onFocus={preloadMegaImages}>
        <Logo />
        {/* Contact is the yellow button on wide screens. */}
        <nav className="nav" aria-label="Main">
          {menus.filter((m) => m.to !== CONTACT).map((m) => !m.mega ? (
            <NavLink key={m.id} to={m.to} className="dd__btn">{m.label}</NavLink>
          ) : (
            <Dropdown
              key={m.id}
              menu={m}
              current={inSection(m)}
              open={menu === m.label}
              onPick={(e) => {
                clearTimeout(hoverTimer.current)
                // Large touch screens cannot point: the first tap opens the menu, the second opens the page.
                const tap = window.matchMedia('(hover: none)').matches && menu !== m.label
                if (tap) e.preventDefault()
                setMenu(tap ? m.label : null)
              }}
              onOpen={() => setMenu(m.label)}
              onEnter={() => hoverOpen(m.label)}
              onLeave={hoverClose}
              onFind={findSeal}
              onClose={() => setMenu(null)}
            />
          ))}
        </nav>
        <div className="header__tools">
          <button type="button" className="header__search" onClick={openSearch} aria-label="Search">
            <Search size={20} />
          </button>
          <a href="/de/" className="header__lang" hrefLang="de" lang="de" aria-label="Deutsche Version">DE</a>
          <Link to={CONTACT} className="header__quote">Request a quote</Link>
          <button type="button" className="header__burger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav">
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
      {menus.some((m) => m.mega && m.label === menu) && createPortal(<div className="mega-backdrop" aria-hidden="true" />, document.body)}
      {open && (
        <div className="mobile-nav" id="mobile-nav">
          <SmartSearch size="sm" button={false} onSubmit={catalogSearch} placeholder="Search SKU, OEM number, brand or shaft Ø…" />
          {menus.map((m) => !m.mega ? (
            <NavLink key={m.id} to={m.to} className="mobile-nav__link">{m.label}</NavLink>
          ) : (
            <details key={m.id} open={inSection(m) || undefined}>
              <summary>{m.label} <ChevronDown size={15} /></summary>
              <NavLink to={m.to} end>All of {m.label}</NavLink>
              {m.items.map((i) => (
                <NavLink key={i.to} to={i.to}>{i.label}</NavLink>
              ))}
            </details>
          ))}
          <Link to={CONTACT} className="header__quote">Request a quote</Link>
        </div>
      )}
    </header>
  )
}
