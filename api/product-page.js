// GET /product/<sku>/ (rewritten in vercel.json) — the article page as finished HTML, so search engines and link
// previews see the article without running JavaScript. Unknown numbers answer with status 404.
// Uses the server bundle and page template that `npm run build` writes to dist-ssr/.
import { render } from '../dist-ssr/entry-server.js'
import { template } from '../dist-ssr/template.js'
import { fillDocument } from '../shared/document.mjs'
import { productGraph } from '../shared/seo.mjs'
import { getCatalog } from '../shared/catalog.mjs'
import { productData } from './product.js'

const skuOf = (url) => {
  const { pathname, searchParams } = new URL(url)
  const part = pathname.match(/^\/product\/([^/]+)/)?.[1]
  try { return searchParams.get('sku') || decodeURIComponent(part ?? '') } catch { return '' }
}

// [[name, url]] from the shop down to the article
function crumbsOf({ product, seriesUrl }) {
  const { pages } = getCatalog()
  const out = []
  for (let p = pages.get(product.pageId); p; p = p.parent && pages.get(p.parent)) out.unshift([p.title, p.url])
  if (seriesUrl) out.push([product.series.replace(/^Typ /, 'Type '), seriesUrl])
  return [...out, [product.sku, `/product/${encodeURIComponent(product.sku)}/`]]
}

export function GET(request) {
  const sku = skuOf(request.url)
  const data = productData(sku)
  const path = `/product/${encodeURIComponent(sku || 'unknown')}/`
  const html = data
    ? fillDocument(template, {
      ...data.head, body: render(path, { [`/api/product?sku=${encodeURIComponent(sku)}`]: data }), data: { [`/api/product?sku=${encodeURIComponent(sku)}`]: data },
      graph: productGraph(data.product, { crumbs: crumbsOf(data), head: data.head, image: '/img/share/default.jpg' }),
    })
    : fillDocument(template, { title: 'Article not found | SAP Parts', description: 'There is no article with this number.' })
  return new Response(html, {
    status: data ? 200 : 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': data ? 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800' : 'public, max-age=60' },
  })
}
