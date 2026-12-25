import { useLayoutEffect, useRef } from 'react'
import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import CmsPage from './pages/CmsPage'
import NotFound from './pages/NotFound'
import ProductPage from './pages/ProductPage'
import SeriesPage from './pages/SeriesPage'
import DePage, { DeFooter, DeHeader } from './pages/DePage'
import { dePages, pages } from './lib/site'
import { enterPage, scrollToTop } from './lib/motion'
import { LEGACY_FALLBACK, LEGACY_REDIRECTS } from './lib/redirects'

function ScrollTop() {
  const { pathname, state } = useLocation()
  const last = useRef(pathname)
  // Before paint, so the new page never shows at the old scroll position.
  useLayoutEffect(() => {
    if (state?.keepScroll) { last.current = pathname; return } // configurator choices keep the reading position
    scrollToTop()
    if (last.current !== pathname) enterPage()
    last.current = pathname
  }, [pathname, state])
  return null
}

export default function App() {
  const german = useLocation().pathname.startsWith('/de/')
  return (
    <>
      <ScrollTop />
      {german ? <DeHeader /> : <Header />}
      <main>
        <Routes>
          <Route path="/series/:slug" element={<SeriesPage />} />
          {dePages.map((p) => <Route key={p.url} path={p.url} element={<DePage key={p.url} url={p.url} />} />)}
          <Route path="/product/:sku" element={<ProductPage />} />
          {pages.map((p) => (
            <Route key={p.id} path={p.url} element={<CmsPage key={p.id} id={p.id} />} />
          ))}
          {Object.entries(LEGACY_REDIRECTS).map(([from, to]) => (
            <Route key={from} path={from} element={<Navigate to={to} replace />} />
          ))}
          <Route path={LEGACY_FALLBACK.from} element={<Navigate to={LEGACY_FALLBACK.to} replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {german ? <DeFooter /> : <Footer />}
    </>
  )
}
