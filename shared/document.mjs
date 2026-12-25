// Fills the built index.html with the head, structured data, rendered body and page data of one address.
import { SITE_URL } from './seo.mjs'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c')
const START = '<!--head-->'
const END = '<!--/head-->'

export const isTemplate = (html) => html.includes(START) && html.includes(END) && html.includes('<div id="root"></div>') && html.includes('<html lang="en">')

// alternates: { en: '/…/', de: '/de/…/' }; without a canonical address the page is kept out of the index (404).
export function fillDocument(template, { title, description, canonical, graph, alternates, body = '', data, lang = 'en', site = SITE_URL }) {
  const url = canonical && site + canonical
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    url ? `<link rel="canonical" href="${esc(url)}" />` : '<meta name="robots" content="noindex" />',
    url && '<meta name="robots" content="max-image-preview:large" />',
    ...(alternates ? [...Object.entries(alternates), ['x-default', alternates.en]].map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${esc(site + u)}" />`) : []),
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="SAP Parts" />',
    `<meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_GB'}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    url && `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${site}/img/share/default.jpg" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    graph && `<script type="application/ld+json">${json(graph)}</script>`,
  ].filter(Boolean).join('\n    ')
  const a = template.indexOf(START)
  const b = template.indexOf(END) + END.length
  return (template.slice(0, a) + head + template.slice(b))
    .replace('<html lang="en">', () => `<html lang="${lang}">`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>${data ? `\n    <script type="application/json" id="page-data">${json(data)}</script>` : ''}`)
}
