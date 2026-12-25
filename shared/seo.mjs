// Titles, descriptions and structured data. Used by the browser (head updates), the static build and the article function.
export const SITE_URL = 'https://www.mechanical-seal-germany.com'
const ORG = {
  '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'SAP Parts', legalName: 'SAP Parts Europe GmbH', url: `${SITE_URL}/`,
  logo: `${SITE_URL}/img/share/logo.png`, foundingDate: '2009', telephone: '+4921713629923', email: 'europe@sapparts.com', vatID: 'DE300917783',
  address: { '@type': 'PostalAddress', streetAddress: 'Benzstrasse 21', postalCode: '51381', addressLocality: 'Leverkusen', addressCountry: 'DE' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', telephone: '+4921713629923', email: 'europe@sapparts.com', availableLanguage: ['de', 'en'] },
}
const orgRef = { '@id': ORG['@id'] }
const abs = (u) => (u ? new URL(u, SITE_URL).href : undefined)
const graph = (...items) => ({ '@context': 'https://schema.org', '@graph': items.flat().filter(Boolean) })
const size = (n) => String(Number(n.toFixed(3)))
const seriesName = (s) => (s ?? '').replace(/^Typ /, 'Type ')
const num = (n) => n.toLocaleString('en')

const breadcrumbs = (items, home = ['Home', '/']) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [home, ...items].map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })),
})
const itemList = (items) => items.length > 0 && { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, url: abs(url) })) }

// Category-tree page. crumbs: [[name, url]], children: [[name, url]]
export function pageGraph(page, { crumbs, children, guide }) {
  if (page.url === '/') {
    return graph(ORG, {
      '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: 'SAP Parts', inLanguage: ['en', 'de'], publisher: orgRef,
    })
  }
  const url = abs(page.url)
  const base = { '@id': `${url}#page`, url, name: page.h1 ?? page.title, description: page.seo.description, inLanguage: 'en', isPartOf: { '@id': `${SITE_URL}/#website` }, publisher: orgRef, image: abs(page.image) }
  const type = page.url === '/contact/' ? 'ContactPage' : page.url === '/about-us/' ? 'AboutPage' : page.type === 'listing' ? 'CollectionPage' : guide ? 'TechArticle' : 'WebPage'
  if (type === 'TechArticle') Object.assign(base, { headline: page.h1 ?? page.title, author: orgRef })
  return graph(breadcrumbs(crumbs), { '@type': type, ...base }, itemList(children), ORG)
}

export function deGraph(p) {
  const url = abs(p.url)
  const crumbs = p.url === '/de/' ? [] : [[p.h1, p.url]]
  return graph(crumbs.length > 0 && breadcrumbs(crumbs, ['Start', '/de/']), {
    '@type': p.url.startsWith('/de/wissen/') ? 'TechArticle' : p.url === '/de/kontakt/' ? 'ContactPage' : 'WebPage',
    '@id': `${url}#page`, url, name: p.h1, headline: p.h1, description: p.description, inLanguage: 'de', image: abs(p.photo), author: orgRef, publisher: orgRef,
  }, ORG)
}

// ---------- Series ----------

const range = (s) => (s.sizes.length > 1 ? `${size(s.sizes[0])}–${size(s.sizes.at(-1))} mm` : s.sizes.length ? `${size(s.sizes[0])} mm` : null)
export const seriesTitle = (s) => `${s.ref && s.ref !== 'SAP Parts' ? `${s.ref} ` : ''}${seriesName(s.name)}`
// "Alfa Laval LKH mechanical seal", "seals for Alfa Laval LKH-122 Multi-Stage Centrifugal Pump"
const ASSEMBLIES = 'P039' // Complete Assemblies: the same pump series are listed there a second time as sets
function seriesHeading(s) {
  const name = seriesTitle(s)
  const set = s.pageId === ASSEMBLIES
  if (/pump|multi-stage/i.test(s.name)) return `${set ? 'Seal assemblies' : 'Seals'} for ${name}`
  if (set) return `${name} seal assemblies`
  return /seal|seat/i.test(s.name) ? name : `${name} mechanical seal`
}
export function seriesHead(s) {
  const h1 = seriesHeading(s)
  const own = !s.ref || s.ref === 'SAP Parts'
  const span = range(s)
  return {
    title: `${h1.replace('mechanical seal', 'Mechanical Seal').replace('seal assemblies', 'Seal Assemblies')}${span ? ` ${span}` : ''} | SAP Parts`,
    h1,
    description: `${h1}: ${num(s.count)} articles${span ? `, shaft diameter ${span}` : ''}${s.combos.length > 1 ? `, ${s.combos.length} material combinations` : ''}. ${own ? 'Compare sizes and materials and request a quote.' : 'Compare sizes, part numbers and materials of SAP Parts replacements.'}`,
    canonical: s.url,
  }
}
export function seriesGraph(s, crumbs) {
  const head = seriesHead(s)
  const url = abs(s.url)
  return graph(breadcrumbs([...crumbs, [seriesTitle(s), s.url]]), {
    '@type': 'CollectionPage', '@id': `${url}#page`, url, name: head.h1, description: head.description, inLanguage: 'en', publisher: orgRef, image: abs(s.image),
  }, ORG)
}

// ---------- Articles ----------

export function productHead(p, canonicalSku = p.sku) {
  const ref = p.refManufacturer && p.refManufacturer !== 'SAP Parts' ? `${p.refManufacturer} ` : ''
  const part = p.oemPn || p.mpn
  const facts = [p.shaftD != null && `${size(p.shaftD)} mm`, p.materialCombination].filter(Boolean).join(', ')
  const noun = /seal|seat|pump/i.test(p.series ?? '') ? '' : ' Seal'
  const name = `${ref}${seriesName(p.series)}${noun}`
  const title = `${name}${facts ? ` ${facts}` : ''}${part && !name.includes(part) ? `, ${part}` : ''}`
  const dims = [
    p.shaftD != null && `shaft diameter ${size(p.shaftD)} mm`, p.installLength != null && `installed length ${size(p.installLength)} mm`, p.seatOd != null && `seat diameter ${size(p.seatOd)} mm`,
    p.rotatingFace && `faces ${[p.rotatingFace, p.stationaryFace].filter(Boolean).join(' / ')}`, p.secondarySeal && `elastomer ${p.secondarySeal}`,
  ].filter(Boolean).join(', ')
  const equipment = [p.equipmentManufacturer, p.equipmentModel].filter(Boolean).join(' ')
  return {
    title: `${title} | SAP Parts`,
    description: `${name}${part ? ` (${part})` : ''}${equipment ? ` for ${equipment}` : ''}: ${dims || p.sealType || 'mechanical seal'}. Article ${p.sku}. Request a quote from SAP Parts.`,
    canonical: `/product/${encodeURIComponent(canonicalSku)}/`,
  }
}
export function productGraph(p, { crumbs, head, image }) {
  const prop = (name, value, unitCode) => value != null && value !== '' && { '@type': 'PropertyValue', name, value, ...(unitCode && { unitCode }) }
  const ref = p.refManufacturer !== 'SAP Parts' && p.refManufacturer
  return graph(breadcrumbs(crumbs), {
    '@type': 'Product', '@id': `${abs(`/product/${encodeURIComponent(p.sku)}/`)}#product`, url: abs(`/product/${encodeURIComponent(p.sku)}/`),
    name: p.title, description: p.description ?? head.description, sku: p.sku, category: p.sealType ?? undefined, image: abs(image),
    brand: { '@type': 'Brand', name: 'SAP Parts' }, material: p.materialCombination ?? undefined,
    additionalProperty: [
      prop('Shaft diameter', p.shaftD, 'MMT'), prop('Installation length', p.installLength, 'MMT'), prop('Stationary seat outer diameter', p.seatOd, 'MMT'),
      prop('Rotating face', p.rotatingFace), prop('Stationary face', p.stationaryFace), prop('Secondary seal', p.secondarySeal),
      prop('Reference manufacturer', ref), prop('Reference number', p.mpn), prop('OEM part number', p.oemPn), prop('Equipment', [p.equipmentManufacturer, p.equipmentModel].filter(Boolean).join(' ')),
    ].filter(Boolean),
  }, ORG)
}
