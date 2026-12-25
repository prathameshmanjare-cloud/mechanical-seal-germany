#!/usr/bin/env node
// Runs after `vite build` and the server build (dist-ssr/):
//   - renders every category, series and German page to finished HTML with its own title, description, canonical,
//     hreflang, Open Graph tags and structured data
//   - writes dist/404.html (Vercel answers unknown addresses with it and status 404)
//   - writes dist-ssr/template.js, the page template of the article function (api/product-page.js)
//   - writes sitemap.xml (index), sitemap-pages.xml, sitemap-series.xml, sitemap-products.xml, robots.txt and llms.txt
//   - fails if vercel.json redirects drift from src/lib/redirects.js
//
// SITE_URL overrides the production origin (default https://www.mechanical-seal-germany.com).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DE_PAGES } from '../content/seo/de.mjs'
import { fillDocument, isTemplate } from '../shared/document.mjs'
import { SITE_URL, deGraph, pageGraph, seriesGraph, seriesHead } from '../shared/seo.mjs'
import { canonicalSkus, getSeriesPages, seriesData } from '../shared/series-pages.mjs'
import { LEGACY_FALLBACK, LEGACY_REDIRECTS } from '../src/lib/redirects.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const SSR = path.join(ROOT, 'dist-ssr')
const SITE = (process.env.SITE_URL || SITE_URL).replace(/\/$/, '')
process.env.NODE_ENV = 'production' // React picks its build when it is loaded
const { render } = await import(path.join(SSR, 'entry-server.js'))
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/generated/site.json'), 'utf8'))
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')
const errors = []
if (!isTemplate(template)) errors.push('index.html has lost its head markers, <html lang="en"> or empty #root')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const byId = new Map(site.pages.map((p) => [p.id, p]))
const trail = (id) => { const out = []; for (let p = byId.get(id); p; p = p.parent && byId.get(p.parent)) out.unshift([p.title, p.url]); return out }
const deOf = new Map(site.de.map((p) => [p.en, p.url]))

// Data files the page asks for first, as the browser would load them.
const read = (url) => { const f = path.join(ROOT, 'public', url); return fs.existsSync(f) ? { [url]: JSON.parse(fs.readFileSync(f, 'utf8')) } : {} }
function write(url, head, urls) {
  const data = Object.assign({}, ...urls.map(read))
  const body = render(url, data)
  if (!/<h1[ >]/.test(body)) errors.push(`${url} renders without an H1`)
  const file = path.join(DIST, url, 'index.html')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, fillDocument(template, { ...head, body, data, site: SITE }))
}

// ---------- HTML pages ----------

for (const p of site.pages) {
  const de = deOf.get(p.id)
  const parent = p.parent && p.area === 'Shop' ? byId.get(p.parent) : null
  const [content] = Object.values(read(`/data/pages/${p.id}.json`))
  write(p.url, {
    ...p.seo, alternates: de && { en: p.url, de },
    graph: pageGraph(p, { crumbs: trail(p.id), children: p.children.map((id) => [byId.get(id).title, byId.get(id).url]), guide: Boolean(content?.guide) }),
  }, [`/data/pages/${p.id}.json`, ...(parent ? [`/data/pages/${parent.id}.json`] : []), `/data/series-index/${p.id}.json`])
}
for (const p of DE_PAGES) {
  const meta = site.de.find((x) => x.url === p.url)
  write(p.url, { ...meta.seo, lang: 'de', alternates: { en: byId.get(p.en).url, de: p.url }, graph: deGraph(p) }, [`/data${p.url}page.json`])
}
const groups = [...getSeriesPages(ROOT).values()]
const series = groups.filter((s) => s.own)
for (const s of series) {
  const data = seriesData(s)
  write(s.url, { ...seriesHead(data), graph: seriesGraph({ ...data, image: byId.get(s.pageId).image }, trail(s.pageId)) }, [`/data/series/${s.slug}.json`])
}
fs.writeFileSync(path.join(DIST, '404.html'), fillDocument(template, { title: 'Page not found | SAP Parts', description: 'This page does not exist.', body: render('/404/'), site: SITE }))
fs.writeFileSync(path.join(SSR, 'template.js'), `export const template = ${JSON.stringify(template)}\n`)
fs.writeFileSync(path.join(SSR, 'package.json'), '{ "type": "module" }\n')

// ---------- Sitemaps, robots.txt, llms.txt ----------

// No <lastmod>: the package has no change dates, and a date that moves with every build teaches crawlers to ignore it.
const urlset = (list) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${list.map(([url, alt]) =>
    `  <url><loc>${esc(SITE + url)}</loc>${alt ? Object.entries(alt).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(SITE + u)}"/>`).join('') : ''}</url>`).join('\n')}\n</urlset>\n`
const pair = (en, de) => ({ en, de, 'x-default': en })
const pageUrls = [
  ...site.pages.map((p) => [p.url, deOf.has(p.id) && pair(p.url, deOf.get(p.id))]),
  ...site.de.map((p) => [p.url, pair(byId.get(p.en).url, p.url)]),
]
// One address per part: articles that differ only in material point to the same canonical article.
const productUrls = groups.flatMap((g) => [...new Set(canonicalSkus(g).values())]).map((sku) => [`/product/${encodeURIComponent(sku)}/`])
if (productUrls.length > 50000) errors.push('sitemap-products.xml exceeds 50,000 URLs; split it')
const maps = { 'sitemap-pages.xml': pageUrls, 'sitemap-series.xml': series.map((s) => [s.url]), 'sitemap-products.xml': productUrls }
for (const [name, list] of Object.entries(maps)) fs.writeFileSync(path.join(DIST, name), urlset(list))
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(maps).map((f) => `  <sitemap><loc>${SITE}/${f}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`)
// /api/ stays open: Google loads the lists of the shop pages from it. Its answers carry X-Robots-Tag: noindex (vercel.json).
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

const link = (p) => `- [${p.h1 ?? p.title}](${SITE}${p.url}): ${p.seo.description}`
const under = (url) => site.pages.filter((p) => p.url === url || (p.url.startsWith(url) && p.url.split('/').length === url.split('/').length + 1)).map(link).join('\n')
fs.writeFileSync(path.join(DIST, 'llms.txt'), `# SAP Parts

> Catalogue of ${site.totals.products.toLocaleString('en')} mechanical seals, seats and spare parts for pumps, run by SAP Parts Europe GmbH in Leverkusen, Germany. Manufacturer names are references only; SAP Parts is an independent supplier.

## Shop
${under('/shop/')}

## Find a replacement
${under('/oem-replacement/find-a-replacement/')}

## Knowledge
${under('/technology/mechanical-seal-knowledge-base/')}

## Deutsch
${site.de.map(link).join('\n')}
`)

// ---------- vercel.json consistency ----------

const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'))
const expected = [...Object.entries(LEGACY_REDIRECTS), [LEGACY_FALLBACK.from, LEGACY_FALLBACK.to]]
const actual = (vercel.redirects || []).map((r) => [r.source, r.destination])
if (JSON.stringify(expected) !== JSON.stringify(actual)) errors.push('vercel.json redirects differ from src/lib/redirects.js')
if (!vercel.rewrites?.every((r) => r.destination.startsWith('/api/product-page'))) errors.push('vercel.json may only rewrite article pages, otherwise unknown addresses no longer answer with 404')

console.log(`[postbuild] ${site.pages.length} pages, ${site.de.length} German pages, ${series.length} series pages, ${productUrls.length} article addresses in the sitemap, origin ${SITE}`)
if (errors.length) {
  for (const e of errors) console.error('[postbuild] ' + e)
  process.exit(1)
}
