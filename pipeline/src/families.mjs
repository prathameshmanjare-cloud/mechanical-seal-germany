// Groups articles into construction families and writes an internal registry.
// Internal only: contains catalogue file names (third-party names included). Never publish.
import fs from 'node:fs';
import { readProducts } from './content.mjs';

const CONSTRUCTION = {
  'Single Spring Mechanical Seal': 'SS',
  'Multi-Spring Mechanical Seal': 'MS',
  'Conical Spring Mechanical Seal': 'CS',
  'Cylindrical Spring Mechanical Seal': 'CY',
  'Wave / Sinusoidal Spring Seal': 'WV',
  'Rubber Bellows Mechanical Seal': 'RB',
  'Metal Bellows Mechanical Seal': 'MB',
  'PTFE Bellows Seal': 'PB',
  'Single Cartridge Mechanical Seal': 'SC',
  'Double Cartridge Mechanical Seal': 'DC',
  'Cartridge Mechanical Seal': 'CT',
  'Hygienic Mechanical Seal': 'HY',
  'Stationary Seal Seat': 'ST',
  'Mechanical Seal Service Kit': 'KT',
  'Component Mechanical Seal': 'CP',
  'Compressor Mechanical Seal': 'CM',
  'Agitator Seal': 'AG',
  'Locking Collar': 'LC',
  'Custom-Engineered': 'CU',
  Other: 'OT',
};

const sheetOf = (td) => td.replace(/\s*\(PDF page.*\)\s*$/i, '').replace(/\.pdf$/i, '').replace(/\(\d+\)$/, '').trim();
const slug = (s) => s.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 40);
const refClass = (sheet) => (!sheet ? 'none' : /^GD[_ ]/i.test(sheet) ? 'sap_gd_sheet' : 'external_or_unclassified');

export function classify(p) {
  const code = CONSTRUCTION[p.seal_type] ?? 'XX';
  const sheet = sheetOf(p.technical_drawing || '');
  const id = `FAM-${code}-${sheet ? slug(sheet) : 'NOSOURCE'}`;
  return { family_id: id, construction: code, sheet, ref_class: refClass(sheet) };
}

export function buildRegistry(rows = readProducts()) {
  const fam = new Map();
  for (const p of rows) {
    const c = classify(p);
    let f = fam.get(c.family_id);
    if (!f) {
      f = { ...c, status: c.ref_class === 'none' ? 'SOURCE_MISSING' : 'MODEL_PENDING', seal_types: new Set(), pages: new Set(), series: new Set(), articles: 0, diameters: new Set() };
      fam.set(c.family_id, f);
    }
    f.seal_types.add(p.seal_type); f.pages.add(p.category_page_id); f.series.add(p.seal_series); f.articles++;
    if (p.shaft_diameter_mm) f.diameters.add(parseFloat(p.shaft_diameter_mm));
  }
  return [...fam.values()]
    .map((f) => ({
      ...f,
      seal_types: [...f.seal_types], pages: [...f.pages].sort(), series: [...f.series].sort(),
      series_count: f.series.size, diameters: undefined,
      shaft_min: Math.min(...f.diameters), shaft_max: Math.max(...f.diameters),
    }))
    .sort((a, b) => b.articles - a.articles);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const reg = buildRegistry();
  fs.writeFileSync(new URL('../02_models/registry.generated.json', import.meta.url), JSON.stringify(reg, null, 1));
  const by = (k) => reg.reduce((a, f) => ((a[f[k]] = (a[f[k]] || 0) + f.articles), a), {});
  console.log('families', reg.length, '| articles', reg.reduce((a, f) => a + f.articles, 0));
  console.log('by status', by('status'));
  console.log('by ref_class', by('ref_class'));
  console.log('P004-P007 families:');
  for (const f of reg.filter((f) => f.pages.some((x) => ['P004', 'P005', 'P006', 'P007'].includes(x))))
    console.log(' ', f.family_id.padEnd(58), String(f.articles).padStart(5), f.ref_class.padEnd(22), f.pages.join(','), `series:${f.series_count}`);
}
