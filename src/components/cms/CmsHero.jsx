import PageHero from '../PageHero'
import { photoOf } from '../../lib/photos'
import { trail } from '../../lib/site'

// Page header for category-tree pages; crumbs come from the tree, the photo from the nearest section that has one.
export default function CmsHero({ page, lead, children }) {
  const crumbs = trail(page.id).map((p) => (p.id === page.id ? { label: p.title } : { label: p.title, to: p.url }))
  return <PageHero crumbs={crumbs} title={page.h1 ?? page.title} text={lead} photo={photoOf(page)}>{children}</PageHero>
}
