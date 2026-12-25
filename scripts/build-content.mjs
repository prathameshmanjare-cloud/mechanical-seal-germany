#!/usr/bin/env node
// Builds site data from the SAP Parts developer package in content/sap-parts/.
//
// Outputs (all generated, git-ignored):
//   src/generated/site.json          page tree, SEO fields, filter visibility (bundled)
//   public/data/pages/<id>.json      parsed editorial copy per page (fetched on route)
//   public/data/series*/, de/        series pages, series lists per category, German pages (content/seo/)
//
// Products are served by the search API (api/search.js), which reads the same package via shared/catalog.mjs.
//
// Fails (exit 1) on integrity errors from the package's acceptance checklist.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DE_PAGES } from '../content/seo/de.mjs'
import { GUIDES } from '../content/seo/guides.mjs'
import { seoOf } from '../content/seo/pages.mjs'
import { getSeriesPages, seriesData, seriesPageOf } from '../shared/series-pages.mjs'
import { compute, prepare, readState } from '../shared/search.mjs'
import { ATTR_FIELD, eachCsvRecord, getCatalog, imageOf, readCsv as readCsvIn, toFilterDefs, toProduct } from '../shared/catalog.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'content/sap-parts')
const DATA = path.join(SRC, '01_Artikel_und_Filter')
const OUT_GEN = path.join(ROOT, 'src/generated')
const OUT_PUB = path.join(ROOT, 'public/data')

const errors = []
const warnings = []
const t0 = Date.now()

const readCsv = (name) => readCsvIn(DATA, name)

// ---------- Editorial text files ----------

const HEADER_KEYS = new Set(['SEO-TITEL', 'META-BESCHREIBUNG'])

// Plain-text page files carry no markup. Blocks are separated by blank lines:
// "• " starts a list item; a short line without terminal punctuation or colon is a heading.
function parsePageText(raw, title) {
  const lines = raw.replace(/\r/g, '').split('\n')
  const meta = {}
  let i = 0
  for (; i < lines.length; i++) {
    const l = lines[i].trim()
    if (l === 'SEITENTEXT') { i++; break }
    if (HEADER_KEYS.has(l)) meta[l] = (lines[++i] || '').trim()
  }
  const blocks = lines.slice(i).map((l) => l.trim()).filter(Boolean)
  if (blocks[0] === title) blocks.shift()

  const isHeading = (b) =>
    !/[.!?:;]$/.test(b) && !b.includes(': ') && b.split(/\s+/).length <= 12 && /^[A-Z0-9]/.test(b)

  const sections = []
  let cur = { h: null, blocks: [] }
  for (const b of blocks) {
    if (b.startsWith('•')) {
      const item = b.replace(/^•\s*/, '')
      const last = cur.blocks[cur.blocks.length - 1]
      if (last?.ul) last.ul.push(item)
      else cur.blocks.push({ ul: [item] })
    } else if (isHeading(b)) {
      if (cur.h || cur.blocks.length) sections.push(cur)
      cur = { h: b, blocks: [] }
    } else cur.blocks.push({ p: b })
  }
  if (cur.h || cur.blocks.length) sections.push(cur)
  return { seoTitle: meta['SEO-TITEL'], metaDescription: meta['META-BESCHREIBUNG'], sections: classify(sections) }
}

// Word-export casing artefacts in headings.
const fixCase = (s) => s.replace(/\bSap Parts\b/g, 'SAP Parts').replace(/^Vat\b/, 'VAT')

// Assigns a render "kind" to each section:
//   intro     — opening paragraph, shown as the page lead
//   group     — label with no body that introduces the following sections
//   checklist — "information we need" list, split from a "…: a; b; c." sentence
//   cta       — closing engineering enquiry call to action
function classify(sections) {
  for (const s of sections) if (s.h) s.h = fixCase(s.h)

  // Two bodiless headings in a row: the second is really a value line (e.g. names under "Managing Directors").
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i]
    const b = sections[i + 1]
    if (!a.blocks.length && !b.blocks.length) {
      a.blocks.push({ p: b.h })
      sections.splice(i + 1, 1)
    }
  }

  return sections.map((s, i) => {
    const out = { ...s }
    if (i === 0 && (!s.h || /^technical introduction$/i.test(s.h))) {
      out.kind = 'intro'
      out.h = null
    } else if (!s.blocks.length) out.kind = 'group'
    else if (/^engineering enquiry$/i.test(s.h)) out.kind = 'cta'
    else if (/^technical information we need$/i.test(s.h)) {
      out.kind = 'checklist'
      out.blocks = s.blocks.flatMap((b) => {
        const m = b.p && b.p.match(/^(.*?:)\s*(.+)$/)
        if (!m || !m[2].includes(';')) return [b]
        const items = m[2].replace(/\.$/, '').split(/;\s*/).map((x) => x.charAt(0).toUpperCase() + x.slice(1))
        return [{ p: m[1] }, { ul: items }]
      })
    }
    return out
  })
}

// ---------- Load ----------

const categories = readCsv('categories.csv')
const intros = new Map() // page id -> opening sentence, used for the search description
const directory = readCsv('Seitenverzeichnis.csv')
const filterDefs = readCsv('filter_definitions.csv')
const categoryFilters = readCsv('category_filters.csv')
const links = readCsv('product_category_links.csv')

const dirById = new Map(directory.map((d) => [d.page_id, d]))

// ---------- Pages ----------

const pages = new Map()
const byCrumb = new Map()
const byUrl = new Map()

// Catalogue picture of each shop page (pipeline/blender/catalogue.py), file names in public/img/seals/.
const SEAL_PICTURE = {
  P002: 'shop', P003: 'spring_group', P004: 'single', P005: 'multi', P006: 'conical', P007: 'cylindrical', P008: 'wave',
  P009: 'bellows_group', P010: 'rubber_bellows', P011: 'metal_bellows', P012: 'high_temperature', P013: 'ptfe_bellows',
  P014: 'cartridge', P015: 'cartridge', P016: 'cartridge_double', P017: 'cartridge_cutaway', P018: 'split',
  P019: 'hygienic', P020: 'hygienic', P021: 'hygienic_double', P022: 'hygienic',
  P023: 'cartridge_cutaway', P024: 'split', P025: 'pressure', P026: 'high_temperature', P027: 'cartridge', P028: 'cartridge_pair',
  P029: 'seats', P030: 'seat_oring', P031: 'seat_cup', P032: 'seat_lshape', P033: 'seat_press', P034: 'seat_special',
  P035: 'components', P036: 'rotary', P037: 'seats', P038: 'faces', P039: 'kit', P210: 'other',
}

for (const c of categories) {
  const d = dirById.get(c.page_id)
  if (!d) errors.push(`${c.page_id} missing from Seitenverzeichnis.csv`)
  if (byUrl.has(c.page_url)) errors.push(`Duplicate route ${c.page_url} (${byUrl.get(c.page_url)}, ${c.page_id})`)
  byUrl.set(c.page_url, c.page_id)
  if (byCrumb.has(c.breadcrumb)) errors.push(`Duplicate breadcrumb "${c.breadcrumb}"`)
  byCrumb.set(c.breadcrumb, c.page_id)

  // Pilot category art (pipeline/, unapproved candidates) overrides the legacy conceptual image per page.
  const pilot = fs.existsSync(path.join(ROOT, 'public/img/category-pilot'))
    ? fs.readdirSync(path.join(ROOT, 'public/img/category-pilot')).find((f) => f.startsWith(`${c.page_id}_`) && f.endsWith('.webp'))
    : null
  const image = SEAL_PICTURE[c.page_id] ? `/img/seals/${SEAL_PICTURE[c.page_id]}.webp` : pilot ? `/img/category-pilot/${pilot}` : imageOf(c.category_image)
  if (image && !fs.existsSync(path.join(ROOT, 'public', image))) errors.push(`${c.page_id} image not found: ${image}`)

  pages.set(c.page_id, {
    id: c.page_id,
    url: c.page_url,
    title: c.page_title,
    type: c.page_type,
    area: c.main_area,
    breadcrumb: c.breadcrumb,
    // parent_breadcrumb holds only the parent's title; derive its full path from our own breadcrumb.
    parentCrumb: c.breadcrumb.includes(' > ') ? c.breadcrumb.split(' > ').slice(0, -1).join(' > ') : null,
    parentTitle: c.parent_breadcrumb || null,
    parent: null,
    children: [],
    image,
    seo: {
      title: d?.meta_title || `${c.page_title} | SAP Parts`,
      description: d?.meta_description || '',
      canonical: d?.seo_canonical_path || c.page_url,
    },
    textFile: d?.textdatei,
    ownProducts: 0,
    productCount: 0,
    filters: [],
  })
}

for (const p of pages.values()) {
  if (!p.parentCrumb) continue
  const parentId = byCrumb.get(p.parentCrumb)
  if (!parentId) { errors.push(`${p.id} parent "${p.parentCrumb}" not found`); continue }
  if (p.parentTitle && pages.get(parentId).title !== p.parentTitle) errors.push(`${p.id} parent title mismatch "${p.parentTitle}"`)
  p.parent = parentId
  pages.get(parentId).children.push(p.id)
}

// ---------- Products ----------

const linkBySku = new Map()
for (const l of links) {
  if (l.relationship !== 'primary') continue
  if (linkBySku.has(l.sap_article_number)) errors.push(`SKU ${l.sap_article_number} has more than one primary page`)
  if (!pages.has(l.page_id)) errors.push(`Link to unknown page ${l.page_id}`)
  else if (pages.get(l.page_id).url !== l.page_url) errors.push(`Link URL mismatch for ${l.sap_article_number}`)
  linkBySku.set(l.sap_article_number, l.page_id)
}

const seenSku = new Set()
const counts = new Map() // page id -> own product count
const presentAttrs = new Map() // page id -> Set(field)

// Homepage figures, taken from the catalogue so they always match what the shop lists.
const SEAL_MAKERS = ['EagleBurgmann', 'Vulcan', 'Chesterton', 'ANGA', 'John Crane', 'AESSEAL', 'SEPA TEC', 'CHEMOPAC']
const TYP13 = 'SAP-MSP-TYP-13-13N-'
const TYP13_COMBOS = ['CAR-CER-NBR', 'CAR-SIC-FKM', 'SIC-SIC-FKM', 'TC-TC-EPDM'] // materials offered in the homepage studio
const shaftCounts = new Map()
const typ13 = new Map(TYP13_COMBOS.map((c) => [c, new Map()])) // materials -> shaft Ø -> [d1, d3, d7, l1, l3, l4]

eachCsvRecord(DATA, 'products_import.csv.gz', (get) => {
  const sku = get('sap_article_number')
  if (!sku) { errors.push(`Row ${get('record_id')} has no sap_article_number`); return }
  if (seenSku.has(sku)) { errors.push(`Duplicate SKU ${sku}`); return }
  seenSku.add(sku)

  const pageId = linkBySku.get(sku)
  if (!pageId) { errors.push(`SKU ${sku} has no primary page link`); return }
  const own = get('category_page_id')
  if (own && own !== pageId) errors.push(`SKU ${sku} category mismatch ${own} vs ${pageId}`)

  const row = toProduct(get, (w) => warnings.push(w))
  counts.set(pageId, (counts.get(pageId) || 0) + 1)
  if (!presentAttrs.has(pageId)) presentAttrs.set(pageId, new Set())
  const present = presentAttrs.get(pageId)
  for (const [k, v] of Object.entries(row)) if (v != null) present.add(k)

  if (row.shaftD != null) shaftCounts.set(row.shaftD, (shaftCounts.get(row.shaftD) || 0) + 1)
  const combo = sku.startsWith(TYP13) && TYP13_COMBOS.find((c) => sku === `${TYP13}${c}-D${row.shaftD}`)
  if (combo) {
    const d = Object.fromEntries((row.otherDims || '').split(';').map((x) => x.trim().split('=')))
    typ13.get(combo).set(row.shaftD, [row.shaftD, ...['d3', 'd7', 'l1', 'l3', 'l4'].map((k) => Number(d[k]))])
  }
})

for (const sku of linkBySku.keys()) if (!seenSku.has(sku)) errors.push(`Link for unknown SKU ${sku}`)

// Roll product counts and attribute presence up the tree.
const subtree = (id) => [id, ...pages.get(id).children.flatMap(subtree)]
const withProducts = new Map()
for (const p of pages.values()) {
  p.ownProducts = counts.get(p.id) || 0
  withProducts.set(p.id, subtree(p.id).filter((x) => counts.has(x)))
  p.productCount = withProducts.get(p.id).reduce((n, x) => n + counts.get(x), 0)
}

// ---------- Filters ----------

const defById = new Map(filterDefs.map((f) => [f.attribute_id, f]))
const filters = toFilterDefs(filterDefs)
for (const f of filters) if (!(f.id in ATTR_FIELD)) warnings.push(`Filter ${f.id} has no field mapping`)

for (const cf of categoryFilters) {
  const p = pages.get(cf.page_id)
  if (!p) { errors.push(`category_filters.csv: unknown page ${cf.page_id}`); continue }
  if (!defById.has(cf.attribute_id)) { errors.push(`category_filters.csv: unknown attribute ${cf.attribute_id}`); continue }
  const field = ATTR_FIELD[cf.attribute_id]
  const hasData = field ? withProducts.get(p.id).some((s) => presentAttrs.get(s)?.has(field)) : p.productCount > 0
  if (cf.display_if_data_present === 'true' && !hasData) continue
  p.filters.push({ id: cf.attribute_id, order: Number(cf.display_order) || 0 })
}
for (const p of pages.values()) p.filters = p.filters.sort((a, b) => a.order - b.order).map((f) => f.id)

// ---------- Write ----------

fs.rmSync(OUT_PUB, { recursive: true, force: true })
fs.mkdirSync(path.join(OUT_PUB, 'pages'), { recursive: true })
fs.mkdirSync(OUT_GEN, { recursive: true })

for (const p of pages.values()) {
  const file = p.textFile && path.join(SRC, p.textFile)
  if (!file || !fs.existsSync(file)) { errors.push(`${p.id} text file missing: ${p.textFile}`); continue }
  const parsed = parsePageText(fs.readFileSync(file, 'utf8'), p.title)
  if (!parsed.sections.length) warnings.push(`${p.id} has no body text`)
  intros.set(p.id, parsed.sections.find((s) => s.kind === 'intro')?.blocks.find((b) => b.p)?.p)
  fs.writeFileSync(path.join(OUT_PUB, 'pages', `${p.id}.json`), JSON.stringify({ id: p.id, sections: parsed.sections, guide: GUIDES[p.id] }))
}

// ---------- Search titles, series pages, German pages (content/seo) ----------

for (const p of pages.values()) {
  const { h1, title, description } = seoOf(p, intros.get(p.id))
  Object.assign(p, { h1: h1 ?? undefined, seo: { title, description, canonical: p.url } })
}
for (const key of ['title', 'description']) {
  const seen = new Map()
  for (const p of pages.values()) {
    if (seen.has(p.seo[key])) errors.push(`${p.id} has the same search ${key} as ${seen.get(p.seo[key])}`)
    seen.set(p.seo[key], p.id)
  }
}

const seriesPages = [...getSeriesPages(ROOT).values()]
fs.mkdirSync(path.join(OUT_PUB, 'series'), { recursive: true })
fs.mkdirSync(path.join(OUT_PUB, 'series-index'), { recursive: true })
for (const s of seriesPages) if (s.own) fs.writeFileSync(path.join(OUT_PUB, 'series', `${s.slug}.json`), JSON.stringify(seriesData(s)))
for (const p of pages.values()) {
  if (!p.productCount || p.id === 'P002') continue // the shop page lists its categories instead
  const own = new Set(subtree(p.id))
  const byRef = new Map()
  for (const s of seriesPages.filter((x) => own.has(x.pageId)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))) {
    const ref = s.ref ?? 'SAP Parts'
    if (!byRef.has(ref)) byRef.set(ref, [])
    byRef.get(ref).push([s.name, s.url])
  }
  fs.writeFileSync(path.join(OUT_PUB, 'series-index', `${p.id}.json`), JSON.stringify([...byRef].sort((a, b) => b[1].length - a[1].length)))
}

const de = DE_PAGES.map((p) => {
  const dir = path.join(OUT_PUB, p.url)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'page.json'), JSON.stringify(p))
  if (!pages.has(p.en)) errors.push(`${p.url} points to unknown page ${p.en}`)
  if (!fs.existsSync(path.join(ROOT, 'public', p.photo))) errors.push(`${p.url} photo not found: ${p.photo}`)
  return { url: p.url, en: p.en, nav: p.nav, h1: p.h1, seo: { title: `${p.title} | SAP Parts`, description: p.description, canonical: p.url } }
})
for (const p of DE_PAGES) for (const [to] of p.blocks.flatMap((b) => b.links ?? [])) if (to.startsWith('/de/') && !de.some((x) => x.url === to)) errors.push(`${p.url} links to unknown page ${to}`)

// The studio switches materials without reloading, so every size must exist in every material with equal dimensions.
const typ13Sizes = [...typ13.get(TYP13_COMBOS[0]).values()].sort((a, b) => a[0] - b[0])
if (!typ13Sizes.length) errors.push('No Typ 13 / 13N articles for the homepage studio')
for (const [combo, sizes] of typ13) {
  for (const row of typ13Sizes) {
    if (row.some((n) => !Number.isFinite(n))) errors.push(`${TYP13}${combo}-D${row[0]} has incomplete dimensions`)
    if (String(sizes.get(row[0])) !== String(row)) errors.push(`${TYP13}${combo}-D${row[0]} is missing or differs in dimensions`)
  }
}
// Maker section of the homepage: the figures are those of the shop search the button opens.
const catalog = getCatalog(ROOT)
const searchRows = prepare(catalog.rows)
const searchDefs = new Map(catalog.defs.map((d) => [d.id, d]))
function maker(name, words, page) {
  const word = words.find((w) => compute(searchRows, readState(new URLSearchParams({ q: w }), [...searchDefs.keys()], searchDefs), [], searchDefs).results.length)
  const found = word ? compute(searchRows, readState(new URLSearchParams({ q: word }), [...searchDefs.keys()], searchDefs), [], searchDefs).results : []
  const series = new Map()
  for (const r of found) {
    const g = seriesPageOf(ROOT, r)
    const label = g.name.replace(/ Multi-Stage Centrifugal Pump$/, '').replace(/^Typ /, 'Type ')
    if (!series.has(label)) series.set(label, { url: g.url, n: 0 })
    series.get(label).n++
  }
  const sizes = [...new Set(found.map((r) => r.shaftD).filter((d) => d != null))].sort((a, b) => a - b)
  return {
    name, q: word ?? null, count: found.length, series: series.size, url: page?.url ?? null,
    sizes: [...new Set(sizes.map((d) => Math.round(d * 2) / 2))], // ticks of the shaft scale
    shaft: sizes.length ? [...new Set([sizes[0], sizes.at(-1)])] : null,
    top: [...series].filter(([l]) => l.length <= 16).sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([l, s]) => [l, s.url]),
  }
}
const childrenOf = (id) => pages.get(id).children.map((c) => pages.get(c)).filter((p) => !/^Other/.test(p.title))
const home = {
  shafts: [...shaftCounts].filter(([d, n]) => Number.isInteger(d) && d >= 10 && d <= 120 && n >= 90).sort((a, b) => a[0] - b[0]),
  makers: {
    seal: SEAL_MAKERS.map((n) => maker(n, [n], childrenOf('P064').find((p) => p.title === n))),
    pump: childrenOf('P052').map((p) => maker(p.title, p.title.split(' / '), p)),
  },
  typ13: typ13Sizes,
}

const site = {
  generated: new Date().toISOString(),
  totals: { pages: pages.size, products: seenSku.size },
  filters,
  home,
  de,
  pages: [...pages.values()].map(({ parentCrumb: _pc, parentTitle: _pt, textFile: _tf, breadcrumb: _bc, ...p }) => p),
}
fs.writeFileSync(path.join(OUT_GEN, 'site.json'), JSON.stringify(site))

// ---------- Report ----------

const types = {}
for (const p of pages.values()) types[p.type] = (types[p.type] || 0) + 1
const emptyListings = [...pages.values()].filter((p) => p.type === 'listing' && p.productCount === 0).length
console.log(`[content] ${pages.size} pages ${JSON.stringify(types)}, ${seenSku.size} products on ${counts.size} pages, ${emptyListings} listing pages without products (${Date.now() - t0} ms)`)
if (warnings.length) {
  console.warn(`[content] ${warnings.length} warning(s):`)
  for (const w of warnings.slice(0, 20)) console.warn('  - ' + w)
  if (warnings.length > 20) console.warn(`  … ${warnings.length - 20} more`)
}
if (errors.length) {
  console.error(`[content] ${errors.length} error(s):`)
  for (const e of errors.slice(0, 50)) console.error('  - ' + e)
  process.exit(1)
}
