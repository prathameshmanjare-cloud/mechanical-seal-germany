// Renders one address to HTML for the static build (scripts/postbuild.mjs) and the article function (api/product-page.js).
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'
import { setPreload } from './lib/preload'

export function render(url, data = {}) {
  setPreload(data)
  return renderToString(<StaticRouter location={url}><App /></StaticRouter>)
}
