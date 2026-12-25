// Seal categories, material combinations and series data. The five spring designs also have a 3D model.
import { useEffect, useState } from 'react'
import { articleSku } from '../../shared/series.mjs'
import { photoOf } from './photos'
import { cleanArt, pageById } from './site'

export { articleSku }
export const SPRING_PAGE = 'P003'

export const FAMILIES = [
  { id: 'single', model: true, pageId: 'P004', name: 'Single spring' },
  { id: 'multi', model: true, pageId: 'P005', name: 'Multi-spring' },
  { id: 'conical', model: true, pageId: 'P006', name: 'Conical spring' },
  { id: 'cylindrical', model: true, pageId: 'P007', name: 'Cylindrical spring' },
  { id: 'wave', model: true, pageId: 'P008', name: 'Wave / sinusoidal' },
]

const SHOP_PAGE = 'P002'
const known = new Map(FAMILIES.map((f) => [f.pageId, f]))
// Shop pages listed by article instead of by series: the whole shop, and components, where most articles are
// kits told apart only by their part numbers.
const BY_ARTICLE = new Set([SHOP_PAGE, 'P035', 'P039'])
export const bySeries = (page) => page.area === 'Shop' && page.productCount > 0 && !BY_ARTICLE.has(page.id)

// The category of a page: one of the spring designs, or any other category with its representative picture.
export function familyOf(pageId) {
  if (!known.has(pageId)) {
    const page = pageById(pageId)
    if (!page) return null
    known.set(pageId, { id: pageId, pageId, name: page.title, picture: cleanArt(page.image), photo: photoOf(page) })
  }
  return known.get(pageId)
}
// The shop category a page belongs to, one level below the shop: Spring, Bellows, Cartridge ...
export function shopCategory(page) {
  let p = page
  while (p.parent && p.parent !== SHOP_PAGE) p = pageById(p.parent)
  return p
}

const CAR = '#232427'
const CER = '#efebe0'
const SIC = '#5b636f'
const TC = '#a59b96'
export const COMBOS = [
  { code: 'CAR-CER-NBR', label: 'CAR / CER / NBR', long: 'Carbon, ceramic, NBR', faces: [CAR, CER] },
  { code: 'CAR-SIC-FKM', label: 'CAR / SiC / FKM', long: 'Carbon, silicon carbide, FKM', faces: [CAR, SIC] },
  { code: 'SIC-SIC-FKM', label: 'SiC / SiC / FKM', long: 'Silicon carbide both, FKM', faces: [SIC, SIC] },
  { code: 'TC-TC-EPDM', label: 'TC / TC / EPDM', long: 'Tungsten carbide both, EPDM', faces: [TC, TC] },
]

const FACES = { CAR: ['CAR', 'Carbon', CAR], CER: ['CER', 'Ceramic', CER], SIC: ['SiC', 'Silicon carbide', SIC], TC: ['TC', 'Tungsten carbide', TC], SICAR: ['SiCAR', 'SiCAR', SIC] }
// Other combinations of the catalogue, e.g. a single seat ring (SIC-FKM) or faces without an elastomer (CAR-SIC).
export function comboOf(code) {
  if (!code) return null
  const main = COMBOS.find((c) => c.code === code)
  if (main) return main
  const parts = code.split('-')
  const faces = parts.filter((x) => FACES[x])
  if (!faces.length) return null
  return {
    code,
    label: parts.map((x) => FACES[x]?.[0] ?? x).join(' / '),
    long: parts.map((x, i) => (i ? (FACES[x]?.[1] ?? x).replace(/^[STC](?=[a-z])/, (c) => c.toLowerCase()) : FACES[x]?.[1] ?? x)).join(', '),
    faces: [FACES[faces[0]][2], FACES[faces.at(-1)][2]],
  }
}
// Combinations found in a list of series, the four main ones first.
export function combosIn(list) {
  const codes = new Set(list.flatMap((s) => s.combos))
  return [...COMBOS.filter((c) => codes.has(c.code)), ...[...codes].filter((c) => !COMBOS.some((x) => x.code === c)).sort().map(comboOf).filter(Boolean)]
}

// Face materials of a combination, as the 3D model names them.
const FACE = { CAR: 'Carbon', CER: 'Ceramic', SIC: 'SiC', TC: 'Tungsten Carbide' }
export function modelMaterials(code) {
  const [rotating, stationary] = (code || 'CAR-SIC-FKM').split('-')
  return { rotating: FACE[rotating], stationary: FACE[stationary] }
}

// Our own renders, one per spring design and material combination.
export const springImage = (family, code) => family.picture ?? `/img/spring/${family.id}-${(code || 'CAR-SIC-FKM').toLowerCase()}.webp`

// Millimetres as catalogued: inch shafts such as 34.925 keep their third decimal.
export const formatSize = (n) => String(Number(n.toFixed(3)))

export const seriesName = (s) => s.replace(/^Typ /, 'Type ')

// Every article of a series as { d, c, sku }.
const cells = new WeakMap()
export function cellsOf(s) {
  if (!cells.has(s)) {
    const out = []
    for (const d of [...s.sizes, null]) for (const c of s.combos) {
      const sku = articleSku(s, d, c)
      if (sku) out.push({ d, c, sku })
      for (const [d2, c2, more] of s.more ?? []) if (d2 === d && c2 === c) out.push({ d, c, sku: more })
    }
    cells.set(s, out)
  }
  return cells.get(s)
}

// The article a series opens with: the chosen size and materials where they exist, otherwise a common middle size.
export function openingSku(s, d, code) {
  const size = s.sizes.includes(d) ? d : s.sizes.includes(40) ? 40 : s.sizes[Math.floor(s.sizes.length / 3)] ?? null
  const all = cellsOf(s)
  const sized = all.filter((x) => x.d === size)
  const from = sized.length ? sized : all
  return (from.find((x) => x.c === code) ?? from.find((x) => x.c === 'CAR-SIC-FKM') ?? from[0]).sku
}

// Proportions for the 3D model of an article with only a catalogue shaft diameter.
// Length of the rotary unit relative to its diameter, per spring design.
const LENGTH = { single: 1.3, multi: 0.85, conical: 1.35, cylindrical: 1.5, wave: 0.95 }

export function representativeDims(d1, family) {
  const wall = 3.6 + d1 * 0.085
  return { d1, d3: d1 + 2 * wall, d7: d1 + 2 * wall + 1, l3: (14 + d1 * 0.48) * LENGTH[family], l4: 6 + d1 * 0.1 }
}

const requests = new Map()
function load(scope) {
  if (!requests.has(scope)) {
    requests.set(scope, fetch(`/api/series?scope=${scope}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((d) => d.series.map((s) => ({ ...s, family: familyOf(s.pageId) })))
      .catch((e) => { requests.delete(scope); throw e }))
  }
  return requests.get(scope)
}

// The seal series of a category: { series: [...] | null, error }
export function useSeries(scope) {
  const [state, setState] = useState({ series: null, error: false })
  useEffect(() => {
    let live = true
    load(scope).then((series) => live && setState({ series, error: false })).catch(() => live && setState({ series: null, error: true }))
    return () => { live = false }
  }, [scope])
  return state
}
