// Node only: one page per seal series (/series/<maker>-<series>/), built from the catalogue rows.
import { comboCode } from './series.mjs'
import { getCatalog } from './catalog.mjs'

const MIN_ARTICLES = 4 // smaller groups link straight to their article
const slugify = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

let index = null
// Map "pageId|series" -> { slug, url, name, ref, pageId, count, sizes, combos, rows }
export function getSeriesPages(root) {
  if (index) return index
  const groups = new Map()
  for (const r of getCatalog(root).rows) {
    const key = `${r.pageId}|${r.series ?? ''}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(r)
  }
  const taken = new Set()
  index = new Map()
  for (const [key, rows] of [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    const { pageId, series, refManufacturer: ref } = rows[0]
    const base = slugify(`${ref && ref !== 'SAP Parts' ? `${ref} ` : ''}${series}`)
    let slug = base
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
    taken.add(slug)
    index.set(key, {
      slug, url: rows.length >= MIN_ARTICLES ? `/series/${slug}/` : `/product/${encodeURIComponent(rows[0].sku)}/`, own: rows.length >= MIN_ARTICLES,
      name: series, ref, pageId, count: rows.length, rows,
      sizes: [...new Set(rows.map((r) => r.shaftD).filter((d) => d != null))].sort((a, b) => a - b),
      combos: [...new Set(rows.map((r) => r.materialCombination).filter(Boolean).map(comboCode))],
    })
  }
  return index
}
export const seriesPageOf = (root, p) => getSeriesPages(root).get(`${p.pageId}|${p.series ?? ''}`)

// Rows that describe the same part and differ only in material.
const partKey = (r) => [r.shaftD, r.mpn, r.oemPn, r.equipmentManufacturer, r.equipmentModel, r.seatType, r.otherDims].join('|')

// Articles that differ only in material share one search address: the carbon / SiC / FKM version, or the first one.
const canonicals = new WeakMap()
export function canonicalSkus(group) {
  if (!canonicals.has(group)) {
    const parts = new Map()
    for (const r of group.rows) {
      const k = partKey(r)
      if (!parts.has(k)) parts.set(k, [])
      parts.get(k).push(r)
    }
    const map = new Map()
    for (const list of parts.values()) {
      const main = list.find((r) => r.materialCombination === 'Carbon/SiC/FKM') ?? list.reduce((a, b) => (a.sku < b.sku ? a : b))
      for (const r of list) map.set(r.sku, main.sku)
    }
    canonicals.set(group, map)
  }
  return canonicals.get(group)
}

// Data of one series page: a line per part, with its article for each material.
export function seriesData(group) {
  const lines = new Map()
  for (const r of group.rows) {
    const k = partKey(r)
    if (!lines.has(k)) lines.set(k, { d: r.shaftD, part: r.oemPn || r.mpn, equipment: [r.equipmentManufacturer, r.equipmentModel].filter(Boolean).join(' ') || null, length: r.installLength, seat: r.seatOd, seatType: r.seatType, skus: {} })
    const code = r.materialCombination ? comboCode(r.materialCombination) : ''
    const own = lines.get(k).skus
    own[code] = [...(own[code] ?? []), r.sku]
  }
  const { slug, url, name, ref, pageId, count, sizes, combos } = group
  const uses = [...new Set(group.rows.map((r) => r.application).filter(Boolean))].slice(0, 4)
  return { slug, url, name, ref, pageId, count, sizes, combos, uses, lines: [...lines.values()].sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9) || String(a.part).localeCompare(String(b.part))) }
}
