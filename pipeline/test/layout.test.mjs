import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { readCategories, categoryContent, productContent, readProducts, categoryFilename } from '../src/content.mjs';
import { renderImage } from '../src/render.mjs';
import { LOGO_PATH, LOGO_SHA256, DISCLAIMER, BOX } from '../src/template.mjs';
import { regionDiff, maskedDiff } from '../src/diff.mjs';

const matrix = JSON.parse(fs.readFileSync(new URL('../00_sources/category_matrix_doc02.json', import.meta.url)));
const cats = Object.fromEntries(readCategories().map((c) => [c.page_id, c]));
const MASTER = new URL('../00_sources/approved_layout/master_artwork_crop.png', import.meta.url).pathname;
const GOLDEN = new URL('../04_qa/golden/P006_layout_candidate.png', import.meta.url).pathname;

const conical = () => categoryContent(cats.P006, matrix.find((m) => m.page_id === 'P006'), {
  title: 'Mechanical Seal – Conical-Spring',
  features: ['Classic spring design', 'Robust industrial construction', 'Reliable sealing performance', 'Available in multiple material combinations'],
});

test('logo asset is byte-identical to the approved file', () => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(LOGO_PATH)).digest('hex'), LOGO_SHA256);
});

test('37 categories: ids, urls and filenames match categories.csv and doc 02; all copy fits', async () => {
  assert.equal(matrix.length, 37);
  for (const m of matrix) {
    const c = cats[m.page_id];
    assert.ok(c, m.page_id);
    assert.equal(c.page_url, m.page_url);
    assert.equal(categoryFilename(m.page_id, c.page_title), m.output);
    const r = await renderImage('category', categoryContent(c, m), { width: 709 });
    assert.ok(!r.svg.includes('Bild nur zur Visualisierung'), `${m.page_id} must not carry the disclaimer`);
  }
});

test('structure matches the approved master (logo, banner, row plates, accents)', async () => {
  // Master product region is used as temporary art; text is excluded because the font is a stand-in.
  const master = await sharp(MASTER).resize(1418, 1132).png().toBuffer();
  const prod = await sharp(master).extract({ left: 20, top: 330, width: 710, height: 700 }).png().toBuffer();
  const r = await renderImage('category', conical(), { productFile: await (async () => { fs.mkdirSync(new URL('../03_working/', import.meta.url), { recursive: true }); const f = new URL('../03_working/_t.png', import.meta.url).pathname; fs.writeFileSync(f, prod); return f; })() });
  const text = [
    { x: 395, y: 30, w: 330, h: 75 }, { x: 430, y: 130, w: 975, h: 175 }, { x: 740, y: 360, w: 650, h: 95 },
    { x: 905, y: 515, w: 470, h: 440 }, { x: 785, y: 510, w: 110, h: 470 },
    { x: 20, y: 330, w: 710, h: 720 }, // product art
  ];
  const d = await maskedDiff(r.png, master, text, 40);
  console.log('structure diff', d);
  assert.ok(d.mean < 14, `mean ${d.mean}`);
  assert.ok(d.badFraction < 0.12, `bad ${d.badFraction}`);
  // yellow logo plate: same position and colour
  // The screenshot's logo is a re-rendered copy and differs in detail from the original logo asset
  // (finding for SAP Parts), so only plate placement/colour is compared, via its top edge strip.
  const strip = { left: 60, top: 24, width: 264, height: 6 };
  const mean = async (buf) => (await sharp(buf).extract(strip).stats()).channels.map((c) => c.mean);
  const [m1, m2] = [await mean(r.png), await mean(master)];
  m1.slice(0, 3).forEach((v, i) => assert.ok(Math.abs(v - m2[i]) < 40, `logo plate channel ${i}: ${v} vs ${m2[i]}`));
});

test('golden: P006 layout unchanged since last approval', async () => {
  const r = await renderImage('category', conical());
  if (!fs.existsSync(GOLDEN)) { fs.writeFileSync(GOLDEN, r.png); return; }
  const d = await maskedDiff(r.png, fs.readFileSync(GOLDEN), [], 2);
  assert.ok(d.badFraction < 0.0005, `layout drift ${d.badFraction}`);
});

test('product variant: exact disclaimer, no SKU in artwork, missing data omitted', async () => {
  const p = readProducts().find((x) => x.sap_article_number === 'SAP-MSP-TYP-13-13N-CAR-CER-NBR-D20');
  const r = await renderImage('product', productContent(p));
  assert.ok(r.svg.includes(DISCLAIMER));
  assert.ok(!r.svg.includes(p.sap_article_number));
  const all = readProducts();
  const seat = all.find((x) => x.seal_type === 'Stationary Seal Seat');
  const nodia = all.find((x) => !x.shaft_diameter_mm);
  assert.ok(nodia);
  await renderImage('product', productContent(nodia));
  const s = await renderImage('product', productContent(seat));
  assert.ok(!/undefined|null|Ø\s*mm/.test(s.svg));
  assert.ok(!/Rotating face/.test(s.svg), 'seat has no rotating face statement');
});

test('banned strings never appear in any template output', async () => {
  const banned = /not verified|Maffs|Sealmatic|Sealcon|Hengda|Hengmi|GW Seals|Peggy|LEPU|EagleBurgmann/i;
  for (const m of matrix) {
    const r = await renderImage('category', categoryContent(cats[m.page_id], m), { width: 400 });
    assert.ok(!banned.test(r.svg), m.page_id);
  }
});
