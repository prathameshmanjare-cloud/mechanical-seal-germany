// Builds template content from authoritative CSV rows. No text is invented here:
// category copy comes from doc 02 (draft, copy_approval=false until SAP Parts signs off),
// product copy only from populated source fields.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fitLine } from './text.mjs';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
export const SRC = path.join(ROOT, 'content/sap-parts/01_Artikel_und_Filter');

export function parseCsv(text) {
  const rows = [];
  let row = [], f = '', q = false;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export const readCategories = () => parseCsv(fs.readFileSync(path.join(SRC, 'categories.csv'), 'utf8'));
export const readProducts = () =>
  parseCsv(zlib.gunzipSync(fs.readFileSync(path.join(SRC, 'products_import.csv.gz'))).toString('utf8'));

/** P013 + "PTFE Bellows" -> P013_PTFE_Bellows ; "Wave / Sinusoidal Spring" -> P008_Wave_Sinusoidal_Spring */
export function categoryFilename(pageId, title) {
  const slug = title
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${pageId}_${slug}.webp`;
}

const ICON_BY_AREA = {
  'Spring Mechanical Seals': 'stack',
  'Bellows Mechanical Seals': 'stack',
  'Cartridge Mechanical Seals': 'cylinder',
  'Hygienic Mechanical Seals': 'cylinder',
  'Special Mechanical Seals': 'box',
  'Stationary Seal Seats': 'ring',
  'Mechanical Seal Components': 'ring',
};

export function categoryContent(cat, matrix, override = {}) {
  const parent = !cat.level_3;
  const name = cat.page_title;
  let title =
    override.title ?? (/mechanical seal/i.test(name) || parent ? name : `Mechanical Seal – ${name}`);
  // Locked rule: one-line title >= 44 px; otherwise drop the "Mechanical Seal – " prefix (never shrink further).
  try { fitLine([{ t: title, b: true }], { maxWidth: 950, size: 62, minSize: 44 }); } catch { title = name; }
  const key = ICON_BY_AREA[cat.level_2] ?? 'box';
  const feats = override.features ?? matrix.features;
  const icons = [key, 'gear', 'target', 'layers'];
  return {
    title,
    subtitleRuns: [{ t: 'Category: ', b: false }, { t: name, b: true }],
    bannerText: 'Representative Category Image',
    rows: feats.map((text, i) => ({ icon: icons[i], text })),
  };
}

const MATERIAL_NAME = {
  CAR: 'Carbon', CER: 'Ceramic', SIC: 'Silicon carbide', TC: 'Tungsten carbide',
  SICAR: 'SiC-impregnated carbon', NBR: 'NBR', FKM: 'FKM', EPDM: 'EPDM', PTFE: 'PTFE',
};
const mat = (v) => (v ? `${MATERIAL_NAME[v.toUpperCase()] ?? v}` : '');

/** Product layout: only populated fields become statements; absent data leaves the slot empty. */
export function productContent(p) {
  const dia = p.shaft_diameter_mm ? `Shaft Ø ${p.shaft_diameter_mm} mm` : (p.seal_series || 'SAP Parts mechanical seal');
  const slot = (icon, label, value) => (value ? { icon, text: `${label} **${value}**` } : null);
  return {
    title: p.seal_type,
    subtitleRuns: p.seal_series
      ? [{ t: 'Series: ', b: false }, { t: p.seal_series, b: true }]
      : [{ t: 'SAP Parts', b: true }],
    bannerText: dia,
    rows: [
      slot('ring', 'Rotating face', mat(p.rotating_face_material)),
      slot('ring', 'Stationary face', mat(p.stationary_face_material)),
      slot('target', 'Secondary seal', mat(p.secondary_seal_material)),
      slot('layers', 'Configuration', p.seal_configuration),
    ],
  };
}
