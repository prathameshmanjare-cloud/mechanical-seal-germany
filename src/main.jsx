import { StrictMode, useEffect } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './fonts/fonts.css'
import './index.css'
import App from './App.jsx'
import { startNoWidows } from './lib/noWidows'
import { startMotion } from './lib/motion'

let started = false
function Start() {
  // Both change the page text and classes, so they wait until React has taken over the server's HTML.
  useEffect(() => {
    if (started) return
    started = true
    startNoWidows()
    startMotion()
  }, [])
  return null
}

const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
      <Start />
    </BrowserRouter>
  </StrictMode>
)
const root = document.getElementById('root')
// Server HTML is written without a query, so an address with filters or a search is rendered afresh.
if (root.firstElementChild && !window.location.search) hydrateRoot(root, app)
else createRoot(root).render(app)
