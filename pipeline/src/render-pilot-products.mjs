// Phase 4 pilot: article images for the SAP GD spring families (P004-P007) x 4 material sets x 20/22/24 mm.
// Output: 03_working/pilot_products/<sku>.webp + 04_qa/ledger.json + 06_import/product_images.csv.
// Status stops at AUTOMATED_QA_PASSED: family approval and sample QA are human steps; nothing is RELEASED here.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { readProducts, productContent } from './content.mjs';
import { classify } from './families.mjs';
import { buildSpec, renderCutout } from './render-model.mjs';
import { renderImage, sha256 } from './render.mjs';
import { buildCopy } from './copy.mjs';
import { TEMPLATE_VERSION, DISCLAIMER, VIEW } from './template.mjs';

const OUT = path.resolve('03_working/pilot_products');
const CUT = path.resolve('03_working/pilot_products/cutouts');
fs.mkdirSync(CUT, { recursive: true });
const SERIES = { P004: ['SS', 'GD A1'], P005: ['MS', 'GD 1609'], P006: ['CS', 'GD 8'], P007: ['CY', 'GD 10'] };
const COMBOS = ['CAR/CER/NBR', 'CAR/SiC/FKM', 'SiC/SiC/FKM', 'TC/TC/EPDM'];
const SIZES = ['20', '22', '24'];
const all = readProducts();
const seen = new Set(all.map((p) => p.sap_article_number));
const ledger = {};
const rowsCsv = [];

for (const [pid, [cons, series]] of Object.entries(SERIES)) {
  for (const combo of COMBOS) for (const dia of SIZES) {
    const p = all.find((x) => x.category_page_id === pid && x.seal_series === series && x.material_combination === combo && x.shaft_diameter_mm === dia);
    if (!p) { console.log('no article', pid, series, combo, dia); continue; }
    const sku = p.sap_article_number;
    const fam = classify(p);
    const L = { sku, page_id: pid, family_id: fam.family_id, template_version: TEMPLATE_VERSION, status: 'MODEL_PENDING', checks: {}, notes: [] };
    ledger[sku] = L;
    const png = path.join(CUT, `${sku}.png`);
    const built = buildSpec(p, cons, { out: png, res: 1000, samples: 40 });
    if (built.blocked) { L.status = 'BLOCKED'; L.notes.push(...built.flags); continue; }
    renderCutout(built, path.join(CUT, 'specs'));
    L.status = 'RENDERED'; L.model_hash = built.hash; L.geometry = 'NOMINAL_PROPORTIONS'; L.notes.push(...built.flags);
    const img = await renderImage('product', productContent(p), { productFile: png, width: VIEW.w });
    const file = path.join(OUT, `${sku}.webp`);
    fs.writeFileSync(file, img.webp);
    // automated QA
    const meta = await sharp(file).metadata();
    const copy = buildCopy(p);
    L.checks = {
      sku_in_catalogue: seen.has(sku),
      filename_exact: path.basename(file) === `${sku}.webp`,
      valid_webp: meta.format === 'webp',
      size_ok: meta.width === VIEW.w && meta.height === VIEW.h,
      not_placeholder: !img.placeholder,
      disclaimer_exact: img.svg.includes(DISCLAIMER),
      sku_not_in_artwork: !img.svg.includes(sku),
      title_matches_source: img.svg.includes(p.seal_type) && (!p.shaft_diameter_mm || img.svg.includes(`Ø ${p.shaft_diameter_mm} mm`)),
      copy_ready: copy.copy_status === 'COPY_READY',
    };
    L.checksum = sha256(fs.readFileSync(file));
    if (Object.values(L.checks).every(Boolean)) L.status = 'AUTOMATED_QA_PASSED';
    rowsCsv.push({ sap_article_number: sku, product_image_filename: `${sku}.webp`, family_model_id: fam.family_id, template_version: TEMPLATE_VERSION, production_status: L.status, review_reason: L.notes.join(' | '), checksum_sha256: L.checksum });
    console.log(sku, L.status);
  }
}
fs.writeFileSync('04_qa/ledger.json', JSON.stringify(ledger, null, 1));
const cols = Object.keys(rowsCsv[0] || {});
fs.writeFileSync('06_import/product_images.csv', '﻿' + [cols.join(','), ...rowsCsv.map((r) => cols.map((c) => `"${String(r[c]).replace(/"/g, '""')}"`).join(','))].join('\n'));
const tally = Object.values(ledger).reduce((a, l) => ((a[l.status] = (a[l.status] || 0) + 1), a), {});
console.log('TALLY', tally);
