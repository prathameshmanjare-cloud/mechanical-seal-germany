// Search titles, H1s and descriptions of the English pages. The client package gives every page the same
// description and only its menu name as title, so both are set here: by hand for the pages people search for,
// by rule for the rest (scripts/build-content.mjs applies seoOf). Descriptions default to the page's own intro.
const BRAND = ' | SAP Parts'

// id: [title without brand, H1 (null keeps the menu name), description (optional)]
const PAGES = {
  P001: ['Mechanical Seals by OEM Number, Size & Pump', null, 'Find a replacement mechanical seal among 38,881 articles. Search by OEM number, pump model, seal series or shaft diameter. Engineering support from Leverkusen, Germany.'],
  P002: ['Mechanical Seal Shop: All Types and Sizes', 'Mechanical seals and spare parts', 'Browse 38,881 mechanical seals, seats and spare parts: spring, bellows, cartridge and hygienic designs. Filter by shaft diameter, material and part number.'],
  P003: ['Spring Mechanical Seals: Single, Multi & Wave Spring', null, 'Spring-loaded mechanical seals with single, multi, conical, cylindrical or wave spring. Compare 12,896 articles by series, shaft diameter and face material.'],
  P004: ['Single Spring Mechanical Seals', 'Single spring mechanical seals'],
  P005: ['Multi-Spring Mechanical Seals', 'Multi-spring mechanical seals'],
  P006: ['Conical Spring Mechanical Seals', 'Conical spring mechanical seals'],
  P007: ['Cylindrical Spring Mechanical Seals', 'Cylindrical spring mechanical seals'],
  P008: ['Wave Spring Mechanical Seals', 'Wave spring mechanical seals'],
  P009: ['Bellows Mechanical Seals: Rubber, Metal & PTFE', null],
  P010: ['Rubber Bellows Mechanical Seals', 'Rubber bellows mechanical seals'],
  P011: ['Metal Bellows Mechanical Seals', 'Metal bellows mechanical seals'],
  P012: ['Welded Metal Bellows Seals', 'Welded metal bellows seals'],
  P013: ['PTFE Bellows Mechanical Seals', 'PTFE bellows mechanical seals'],
  P014: ['Cartridge Mechanical Seals: Single, Double & Split', null],
  P015: ['Single Cartridge Mechanical Seals', 'Single cartridge seals'],
  P016: ['Double Cartridge Mechanical Seals', 'Double cartridge seals'],
  P017: ['Tandem Cartridge Mechanical Seals', 'Tandem cartridge seals'],
  P018: ['Split Cartridge Mechanical Seals', 'Split cartridge seals'],
  P019: ['Hygienic Mechanical Seals for Food & Pharma Pumps', null],
  P020: ['Hygienic Single Mechanical Seals', null],
  P021: ['Hygienic Double Mechanical Seals', null],
  P022: ['Sanitary Pump Seals', null],
  P023: ['Special Mechanical Seals & Custom Designs', null],
  P024: ['Split Mechanical Seals', 'Split mechanical seals'],
  P025: ['High-Pressure Mechanical Seals', 'High-pressure mechanical seals'],
  P026: ['High-Temperature Mechanical Seals', 'High-temperature mechanical seals'],
  P027: ['Dry-Running Mechanical Seals', 'Dry-running mechanical seals'],
  P028: ['Custom-Engineered Mechanical Seals', 'Custom-engineered mechanical seals'],
  P029: ['Stationary Seal Seats & Mating Rings', 'Stationary seal seats'],
  P035: ['Mechanical Seal Parts & Components', null],
  P036: ['Rotary Units for Mechanical Seals', null],
  P037: ['Stationary Seats as Spare Parts', null],
  P038: ['Mechanical Seal Face Sets', 'Seal face sets'],
  P039: ['Complete Mechanical Seal Kits & Assemblies', 'Complete seal assemblies'],
  P210: ['More Mechanical Seals by Series & Manufacturer', 'More mechanical seals'],
  P040: ['OEM Mechanical Seal Replacement', 'OEM mechanical seal replacement'],
  P041: ['Find a Replacement Mechanical Seal', 'Find a replacement mechanical seal'],
  P042: ['Search Mechanical Seals by OEM Part Number', 'Search by OEM part number'],
  P043: ['Search Mechanical Seals by Pump Model', 'Search by pump or equipment model'],
  P044: ['Search Mechanical Seals by Series', 'Search by seal series'],
  P045: ['Identify a Mechanical Seal by Dimensions', 'Search by dimensions'],
  P047: ['Mechanical Seal Cross-Reference', 'OEM cross-references'],
  P048: ['Mechanical Seals by Compatible Equipment', null],
  P050: ['Alternative Seal Materials and Designs', null],
  P051: ['Mechanical Seals by Manufacturer', 'Mechanical seals by manufacturer'],
  P052: ['Mechanical Seals for Pump Manufacturers', 'Seals by pump and equipment manufacturer'],
  P063: ['Mechanical Seals for Other Pump Brands', null],
  P064: ['Mechanical Seal Manufacturers: Search by Brand', null],
  P069: ['Seal References of Other Manufacturers', null],
  P070: ['Mechanical Seal Applications', 'Mechanical seal applications'],
  P095: ['Mechanical Seals for Gas Sealing', null],
  P106: ['Mechanical Seals by Industry', 'Mechanical seals by industry'],
  P131: ['Mechanical Seal Technology & Materials', 'Mechanical seal technology'],
  P145: ['Mechanical Seal Knowledge Base', null],
  P146: ['What Is a Mechanical Seal and How Does It Work?', 'What is a mechanical seal and how does it work?', 'A mechanical seal stops liquid leaking along a rotating pump shaft. See its parts, how the lubricating film works, the main types and how to read a seal code.'],
  P147: ['Types of Mechanical Seals Explained', 'Types of mechanical seals'],
  P148: ['Seal Face Materials: Carbon, SiC, Ceramic & TC', 'Seal face materials explained', 'Carbon, silicon carbide, tungsten carbide or ceramic? Compare mechanical seal face materials, common pairings, elastomers and the EN 12756 material codes.'],
  P149: ['Seal Elastomers and Chemical Compatibility', 'Elastomers and chemical compatibility'],
  P150: ['How to Select a Seal Face Pairing', null],
  P151: ['Spring Force and Seal Face Loading', null],
  P152: ['Balanced vs Unbalanced Mechanical Seals', 'Hydraulic balance of mechanical seals'],
  P153: ['Dry Running of Mechanical Seals', 'Dry running and lubrication'],
  P154: ['Why Mechanical Seals Fail: Damage and Causes', 'Why mechanical seals fail', 'Heat cracks, chipped edges, swollen O-rings, clogged springs: read the damage on a failed mechanical seal, find the likely cause and fix it before refitting.'],
  P155: ['Mechanical Seal Installation: Common Mistakes', 'Mechanical seal installation: common mistakes'],
  P156: ['Mechanical Seal Maintenance & Troubleshooting', 'Mechanical seal maintenance and troubleshooting'],
  P157: ['Mechanical Seal Lifetime & Cost of Ownership', null],
  P172: ['About SAP Parts: Seal Engineering in Germany', null],
  P202: ['Contact SAP Parts: Mechanical Seal Enquiries', null],
  P204: ['Request a Mechanical Seal Quote', 'Request a quote'],
  P207: ['Identify an Unknown Mechanical Seal', null],
  P209: ['Legal Notice', null, 'Legal notice of SAP Parts Europe GmbH: company address, contact, register entry, managing directors and VAT number.'],
}

const lower = (s) => s.replace(/\b([A-Z])([a-z]+)\b/g, (_, a, b) => a.toLowerCase() + b)
const clip = (text, max = 158) => {
  if (text.length <= max) return text
  const cut = text.slice(0, max + 1)
  const sentence = cut.lastIndexOf('. ')
  return sentence > 70 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–-]$/, '')}…`
}

function byRule({ id, area, title, url }) {
  if (url.startsWith('/manufacturers/pump-equipment-manufacturers/')) return [`Mechanical Seals for ${title} Pumps`, `Mechanical seals for ${title} pumps`]
  if (url.startsWith('/manufacturers/mechanical-seal-manufacturers/')) return [`${title} Mechanical Seal References & Replacement`, `${title} mechanical seal references`]
  if (area === 'Applications' && !/seal/i.test(title)) return [`Mechanical Seals for ${title}`, `Mechanical seals for ${lower(title)}`]
  if (area === 'Industries' && !/seal/i.test(title)) return [`Mechanical Seals for ${title}`, `Mechanical seals: ${lower(title)}`]
  if (area === 'Shop') return [`${title} for Mechanical Seals`, null]
  if (area === 'Technology' && !/seal/i.test(title)) return [`${title} in Mechanical Seals`, null]
  if (id === 'P046' || id === 'P049') return [`${title} for Mechanical Seals`, null]
  return [title, null]
}

export function seoOf(page, intro) {
  const [title, h1, description] = PAGES[page.id] ?? byRule(page)
  const text = description ?? clip((intro ?? '').length < 70 ? `${title}. ${intro ?? ''} Search by OEM number, series, pump model or shaft size.`.replace(/\s+/g, ' ') : intro)
  return { title: title + BRAND, h1, description: text }
}
