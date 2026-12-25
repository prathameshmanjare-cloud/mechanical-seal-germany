import { pageById } from './site'

// Card pictures by page title: file and the horizontal focus (0 to 1) shown in a closed card.
// Shop pages use our own catalogue pictures instead (pipeline/src/catalogue-images.mjs). Photograph sources and licences: pipeline/00_sources/menu_photos.json.
export const PHOTOS = {
  'Find a Replacement': ['find', .55], 'Replacement Information': ['replace', .58],
  'Pump & Equipment Manufacturers': ['pumps', .45], 'Mechanical Seal Manufacturers': ['seal', .5],
  'Industrial Pumps': ['industrial', .28], 'Wastewater & Submersible': ['wastewater', .26], 'Positive Displacement Pumps': ['displacement', .36], 'Hygienic & Sanitary': ['hygienic', .5],
  'Compressors & Refrigeration': ['compressor', .46], 'Mixing & Agitation': ['mixing', .5], 'Special Equipment': ['special', .42],
  'Process Industries': ['process', .42], 'Infrastructure & Utilities': ['infrastructure', .4], 'Heavy & Industrial Equipment': ['heavy', .32], 'Energy & Agriculture': ['energy', .48],
  'Tribology & Surface Engineering': ['tribology', .74], 'Material Engineering & Cost Optimization': ['materials', .3], 'Mechanical Seal Knowledge Base': ['knowledge', .5],
  'Engineering Experience': ['experience', .7], 'Emerging Sealing Technologies': ['emerging', .6],
  'Our Company': ['company', .5], 'Engineering & Development': ['engineering', .4], 'Manufacturing Capabilities': ['manufacturing', .5], 'Quality & Traceability': ['quality', .5], 'Logistics & Supply': ['logistics', .5],
}

// Top-level pages have no menu card of their own.
const SECTION = {
  'OEM Replacement': 'replace', Manufacturers: 'pumps', Applications: 'industrial', Industries: 'process', Technology: 'tribology', 'About Us': 'manufacturing', Contact: 'quality',
  'Request Support': 'find',
}
const fileOf = (page) => PHOTOS[page.title]?.[0] ?? SECTION[page.title]

// Seal pictures on the grey catalogue background, and their focus in a closed menu card.
const sealPhoto = (page) => (page.image?.startsWith('/img/seals/') ? page.image.replace('/img/seals/', '/img/seals/photo/') : null)
const MENU = { P003: .27, P009: .27, P014: .36, P019: .27, P023: .36, P029: .27, P035: .27, P210: .27 }
export const focusOf = (page) => PHOTOS[page.title]?.[1] ?? MENU[page.id] ?? .5
export const menuPhoto = (page) => (MENU[page.id] ? `/img/seals/menu/${page.id}.webp` : ownPhoto(page))

export const ownPhoto = (page) => sealPhoto(page) ?? (fileOf(page) ? `/img/home/menu/${fileOf(page)}.webp` : null)

// The picture of a page, or of the nearest page above it that has one.
export function photoOf(page) {
  for (let p = page; p; p = p.parent && pageById(p.parent)) if (ownPhoto(p)) return ownPhoto(p)
  return null
}
