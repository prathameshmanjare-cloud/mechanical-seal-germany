// One seal series: picture, size range on a scale, material choices. Used on the shop pages and below the studio.
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import MaterialRing from '../MaterialRing'
import { productUrl } from '../../lib/site'
import { combosIn, formatSize, openingSku, seriesName, springImage } from '../../lib/springs'

// Position of a shaft diameter on the logarithmic scale of the card.
const stripX = (d) => Math.min(199, Math.max(1, (Math.log(d / 9) / Math.log(205 / 9)) * 200)).toFixed(1)

export default function SeriesCard({ hit, size, combo, from }) {
  const { s, articles } = hit
  const code = s.combos.includes(combo) ? combo : s.combos.includes('CAR-SIC-FKM') ? 'CAR-SIC-FKM' : s.combos[0]
  const first = s.sizes[0]
  const last = s.sizes.at(-1)
  const only = hit.sizes.length === 1 ? hit.sizes[0] : size
  return (
    <Link className="spr-card" to={productUrl(openingSku(s, only, hit.combos.length === 1 ? hit.combos[0] : combo))} state={{ from }} aria-label={`${seriesName(s.name)}, ${s.family.name}`}>
      <span className="spr-card__top">
        <span>
          <strong data-allow-widow>{seriesName(s.name)}</strong>
          <span>{s.family.name}{s.ref && s.ref !== 'SAP Parts' ? `, reference ${s.ref}` : ''}</span>
        </span>
        <span className="spr-go"><ArrowUpRight size={20} aria-hidden="true" /></span>
      </span>
      <img className={s.family.model ? undefined : 'is-flat'} src={springImage(s.family, code)} alt="" width="1203" height="761" loading="lazy" />
      <span className="spr-card__fit">
        <span>
          {size
            ? `Fits Ø ${formatSize(size)} mm. ${articles} article${articles === 1 ? '' : 's'}`
            : s.sizes.length > 1
              ? `Ø ${formatSize(first)} to ${formatSize(last)} mm`
              : s.sizes.length ? `Ø ${formatSize(first)} mm` : 'Size on request'}
        </span>
        <span className="spr-card__rings">{combosIn([s]).slice(0, 4).map((c) => <MaterialRing key={c.code} faces={c.faces} />)}</span>
        <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
          <path className="axis" d="M0 11.5H200" />
          <path className="sizes" d={s.sizes.map((d) => `M${stripX(d)} 11V3`).join('')} />
          {size && <path className="mark" d={`M${stripX(size)} 12V0`} />}
        </svg>
      </span>
    </Link>
  )
}
