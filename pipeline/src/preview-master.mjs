// Dev helper: renders the Conical Spring layout with the approved master's own product region
// as temporary art, for side-by-side comparison. Output goes to 03_working only.
import fs from 'node:fs';
import sharp from 'sharp';
import { readCategories, categoryContent } from './content.mjs';
import { renderImage } from './render.mjs';
const matrix = JSON.parse(fs.readFileSync('00_sources/category_matrix_doc02.json', 'utf8'));
const cat = readCategories().find((c) => c.page_id === 'P006');
const m = matrix.find((x) => x.page_id === 'P006');
const content = categoryContent(cat, m, { title: 'Mechanical Seal – Conical-Spring', features: ['Classic spring design', 'Robust industrial construction', 'Reliable sealing performance', 'Available in multiple material combinations'] });
// product region of master at 2x: x 20..730, y 330..1050
await sharp('00_sources/approved_layout/master_artwork_crop.png').resize(1418, 1132, { kernel: 'lanczos3' })
  .extract({ left: 20, top: 330, width: 710, height: 700 }).toFile('03_working/master_product_region.png');
const r = await renderImage('category', content, { productFile: '03_working/master_product_region.png' });
fs.writeFileSync('03_working/p006_vs_master.png', r.png);
await sharp('00_sources/approved_layout/master_artwork_crop.png').resize(1418, 1132).png().toFile('03_working/master_2x.png');
