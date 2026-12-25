// Every series of a category as plain links, grouped by reference manufacturer. Folded by default.
import { Link } from 'react-router-dom'
import { seriesIndexUrl, useJson } from '../../lib/site'
import { seriesName } from '../../lib/springs'

export default function SeriesIndex({ page }) {
  const groups = useJson(seriesIndexUrl(page.id))
  if (!groups || !groups.length) return null
  const total = groups.reduce((n, [, list]) => n + list.length, 0)
  return (
    <section className="spr-wrap pg-index" aria-labelledby="pg-index">
      <h2 id="pg-index">All {total} series from A to Z</h2>
      {groups.map(([ref, list]) => (
        <details key={ref}>
          <summary>{ref} <span>{list.length} series</span></summary>
          <ul>{list.map(([name, url]) => <li key={url}><Link to={url}>{seriesName(name)}</Link></li>)}</ul>
        </details>
      ))}
    </section>
  )
}
