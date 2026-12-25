// Renders any page of the SAP Parts category tree with the template for its page type.
import HomeTemplate from '../components/cms/HomeTemplate'
import ListingTemplate from '../components/cms/ListingTemplate'
import InfoTemplate from '../components/cms/InfoTemplate'
import LegalTemplate from '../components/cms/LegalTemplate'
import ContactTemplate from '../components/cms/ContactTemplate'
import SpringShop from '../components/cms/SpringShop'
import { useHead } from '../lib/head'
import { bySeries } from '../lib/springs'
import { pageById, pageDataUrl, useJson } from '../lib/site'

const CONTACT = '/contact/'
const NONE = { sections: [] }

export default function CmsPage({ id }) {
  const page = pageById(id)
  const data = useJson(pageDataUrl(id))
  const content = data === false ? NONE : data
  useHead(page.seo)

  if (page.url === '/') return <HomeTemplate page={page} content={content} />
  if (page.type === 'legal') return <LegalTemplate page={page} content={content} />
  if (bySeries(page)) return <SpringShop page={page} content={content} />
  if (page.type === 'listing') return <ListingTemplate page={page} content={content} />
  if (page.url === CONTACT) return <ContactTemplate page={page} content={content} />
  return <InfoTemplate page={page} content={content} />
}
