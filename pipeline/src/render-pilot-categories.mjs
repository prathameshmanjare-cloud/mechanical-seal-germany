// Pilot: P004-P007 category candidates = Blender cutout (CAR/CER/NBR) composited into the locked template.
// Output: 03_working/pilot (candidates for SAP Parts review, never 05_release).
import fs from 'node:fs';
import path from 'node:path';
import { readProducts, readCategories, categoryContent, categoryFilename } from './content.mjs';
import { buildSpec, renderCutout } from './render-model.mjs';
import { renderImage } from './render.mjs';
import { classify } from './families.mjs';

const out = path.resolve('03_working/pilot');
fs.mkdirSync(out, { recursive: true });
const matrix = JSON.parse(fs.readFileSync('00_sources/category_matrix_doc02.json', 'utf8'));
const cats = Object.fromEntries(readCategories().map((c) => [c.page_id, c]));
const products = readProducts();
const REP = { P004: 'SS', P005: 'MS', P006: 'CS', P007: 'CY' };
for (const [pid, cons] of Object.entries(REP)) {
  // representative article: an SAP GD-sheet family, CAR/CER/NBR, 24 mm
  const p = products.find((x) => x.category_page_id === pid && classify(x).ref_class === 'sap_gd_sheet' && x.material_combination === 'CAR/CER/NBR' && x.shaft_diameter_mm === '24')
    ?? products.find((x) => x.category_page_id === pid && x.material_combination === 'CAR/CER/NBR' && x.shaft_diameter_mm);
  const png = path.join(out, `${pid}_cutout.png`);
  const built = buildSpec(p, cons, { out: png, res: 1200, samples: 48 });
  if (built.blocked) { console.log(pid, 'BLOCKED', built.flags); continue; }
  const t0 = Date.now();
  const r = renderCutout(built, path.join(out, 'specs'));
  const cat = cats[pid];
  const img = await renderImage('category', categoryContent(cat, matrix.find((m) => m.page_id === pid)), { productFile: png });
  fs.writeFileSync(path.join(out, categoryFilename(pid, cat.page_title).replace('.webp', '_candidate.png')), img.png);
  console.log(pid, cons, p.seal_series, 'Ø' + p.shaft_diameter_mm, r.cached ? 'cached' : `${((Date.now() - t0) / 1000).toFixed(0)}s`, built.flags.join('; '));
}
