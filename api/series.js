// GET /api/series?scope=<page id> — the seal series of a category with their sizes and material combinations.
import { getCatalog } from '../shared/catalog.mjs'
import { toSeries } from '../shared/series.mjs'

const cache = new Map()

export function GET(request) {
  const scope = new URL(request.url).searchParams.get('scope') || ''
  const cat = getCatalog()
  if (!cat.pages.has(scope)) return Response.json({ error: `Unknown scope ${scope}` }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  if (!cache.has(scope)) cache.set(scope, toSeries(cat.scope(scope).filter((r) => r.series && r.materialCombination)))
  return Response.json(
    { series: cache.get(scope) },
    { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=86400, stale-while-revalidate=604800' } },
  )
}
