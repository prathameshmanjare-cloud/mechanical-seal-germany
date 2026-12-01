// Renders all 37 category images with PLACEHOLDER product art into 03_working (never 05_release),
// to prove every title and feature statement fits the locked layout.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCategories, categoryContent, categoryFilename } from './content.mjs';
import { renderImage } from './render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../03_working/category_layout_check');
fs.mkdirSync(out, { recursive: true });
const matrix = JSON.parse(fs.readFileSync(path.resolve(here, '../00_sources/category_matrix_doc02.json'), 'utf8'));
const cats = Object.fromEntries(readCategories().map((c) => [c.page_id, c]));
let ok = 0, bad = [];
for (const m of matrix) {
  const cat = cats[m.page_id];
  try {
    if (!cat || cat.page_url !== m.page_url) throw new Error('page id/url mismatch vs categories.csv');
    const name = categoryFilename(m.page_id, cat.page_title);
    if (name !== m.output) throw new Error(`filename ${name} != doc02 ${m.output}`);
    const r = await renderImage('category', categoryContent(cat, m));
    fs.writeFileSync(path.join(out, name.replace('.webp', '.png')), r.png);
    ok++;
  } catch (e) { bad.push(`${m.page_id}: ${e.message}`); }
}
console.log(`rendered ${ok}/${matrix.length}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
