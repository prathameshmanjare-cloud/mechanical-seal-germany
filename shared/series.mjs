// Series-level view of a category: one record per seal series instead of one per article.
// Every article is a cell of the series grid (shaft Ø x material combination), so the browser can
// rebuild article numbers from the grid; numbers that do not follow the pattern are sent as they are.
const CODE = { Carbon: 'CAR', Ceramic: 'CER', SiC: 'SIC', 'Tungsten Carbide': 'TC' }
export const comboCode = (combination) => combination.split('/').map((x) => CODE[x] ?? x.toUpperCase()).join('-')

const cell = (d, combo) => `${d ?? ''}|${combo}`

// Article number for a shaft Ø and a material code such as CAR-SIC-FKM; null when the series has no such article.
export function articleSku(s, d, combo) {
  const own = s.irregular?.[cell(d, combo)]
  if (own) return own
  return s.sizes.includes(d) && s.combos.includes(combo) ? `${s.prefix}-${combo}-D${String(d).replace('.', 'P')}` : null
}

export function toSeries(rows) {
  const groups = new Map()
  for (const r of rows) {
    const key = `${r.pageId}|${r.series}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(r)
  }
  return [...groups.values()].map((list) => {
    const first = list[0]
    const sizes = [...new Set(list.map((r) => r.shaftD).filter((d) => d != null))].sort((a, b) => a - b)
    const combos = [...new Set(list.map((r) => comboCode(r.materialCombination)))]
    const at = first.sku.indexOf(`-${comboCode(first.materialCombination)}`)
    const s = {
      pageId: first.pageId,
      name: first.series,
      ref: first.refManufacturer,
      count: list.length,
      prefix: at > 0 ? first.sku.slice(0, at) : first.sku,
      sizes,
      combos,
      // Manufacturer part number per size, in the order of `sizes`.
      mpn: sizes.map((d) => list.find((r) => r.shaftD === d)?.mpn ?? null),
    }
    const has = new Map(list.map((r) => [cell(r.shaftD, comboCode(r.materialCombination)), r.sku]))
    const irregular = {}
    for (const [key, sku] of has) {
      const [d, combo] = key.split('|')
      if (articleSku(s, d === '' ? null : Number(d), combo) !== sku) irregular[key] = sku
    }
    if (Object.keys(irregular).length) s.irregular = irregular
    // Further articles with the same size and materials; `has` holds the last one of each cell.
    const more = list.filter((r) => has.get(cell(r.shaftD, comboCode(r.materialCombination))) !== r.sku)
    if (more.length) s.more = more.map((r) => [r.shaftD, comboCode(r.materialCombination), r.sku])
    return s
  })
}
