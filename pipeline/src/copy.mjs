// Deterministic product copy from source fields only. Missing field => statement omitted + internal flag.
// Never emits: "not verified", pressure/speed/temperature limits, interchangeability claims, third-party names.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { readProducts } from './content.mjs';
import { resolveMaterials } from './materials.mjs';

export const BANNED_BRANDS = /maffs|sealmatic|sealcon|hengda|hengmi|gw seals|peggy|lepu|eagleburgmann|burgmann|vulcan|alfa laval|\banga\b|chesterton|john crane|aesseal|flygt|grindex|sepa ?tec|chemopac|aditec|inoxpa|andritz/i;
const NAME = { CAR: 'carbon', CER: 'ceramic', SIC: 'silicon carbide', TC: 'tungsten carbide', SICAR: 'SiC-impregnated carbon' };
const pick = (sku, salt, arr) => arr[parseInt(crypto.createHash('md5').update(sku + salt).digest('hex').slice(0, 8), 16) % arr.length];
const num = (v) => (v ? String(parseFloat(v)) : '');

const TYPE_NOUN = (t) => t.replace(/ Mechanical Seal$/i, '').replace(/ Seal$/i, '').trim();

export function buildCopy(p) {
  const flags = [];
  const sku = p.sap_article_number;
  let series = (p.seal_series || '').trim();
  if (BANNED_BRANDS.test(series)) { flags.push('series label contains third-party name: omitted'); series = ''; }
  const type = p.seal_type === 'Other' ? 'Mechanical seal' : p.seal_type;
  const dia = num(p.shaft_diameter_mm);
  if (!dia) flags.push('no shaft diameter');
  const m = resolveMaterials(p);
  flags.push(...m.flags.filter((f) => !/not yet approved/.test(f)));
  const rot = m.slots.rotating, sta = m.slots.stationary, sec = p.secondary_seal_material ? m.slots.secondary : null;
  const label = (s) => NAME[s.code] ?? s.code;

  let app = (p.application || '').trim();
  if (BANNED_BRANDS.test(app)) { flags.push('application names third-party equipment: omitted'); app = ''; }
  if (!app) flags.push('no application');

  const titleCore = [series, type].filter(Boolean).join(' – ');
  const title = [titleCore, dia && `Ø${dia} mm`, p.material_combination].filter(Boolean).join(' – ');

  // sentences
  const lead = series
    ? pick(sku, 'a', [`${series} – ${type.toLowerCase()} from SAP Parts`, `${type} ${series} from SAP Parts`, `SAP Parts ${series} ${type.toLowerCase()}`])
    : `SAP Parts ${type.toLowerCase()}`;
  const appS = app ? ` for ${app.toLowerCase().replace(/^pump$/, 'pumps')}` : '';
  const s1 = `${lead}${appS}.`;
  const s2 = dia ? pick(sku, 'b', [`Shaft diameter Ø${dia} mm.`, `Suitable shaft diameter: Ø${dia} mm.`, `Designed for a Ø${dia} mm shaft.`]) : '';
  let s3 = '';
  if (rot && sta) s3 = `Face pairing: ${label(rot)} (rotating) against ${label(sta)} (stationary)`;
  else if (sta && !rot) s3 = `Stationary face material: ${label(sta)}`;
  else if (rot) s3 = `Rotating face material: ${label(rot)}`;
  if (s3 && sec) s3 += `; secondary seal ${sec.code}`;
  else if (!s3 && sec) s3 = `Secondary seal: ${sec.code}`;
  if (s3) s3 += '.';
  const dims = [];
  if (p.stationary_seat_od_mm) dims.push(`stationary seat outer diameter ${num(p.stationary_seat_od_mm)} mm`);
  if (p.installation_length_mm) dims.push(`installation length ${num(p.installation_length_mm)} mm`);
  const s4 = dims.length ? `Listed dimensions: ${dims.join(', ')}.` : '';
  const cons = [p.spring_design && `${p.spring_design.toLowerCase()} design`, p.seal_configuration && `${p.seal_configuration.toLowerCase()} configuration`].filter(Boolean);
  const s5 = cons.length ? `Construction: ${cons.join(', ')}.` : '';
  const s6 = pick(sku, 'c', ['Other dimensions and operating suitability on request.', 'Please contact SAP Parts for further dimensions and suitability for your duty.', 'Further dimensions and application suitability available on request.']);

  const detailed = [s1, s2, s3, s4, s5, s6].filter(Boolean).join(' ');
  const short = [s1, s2, s3].filter(Boolean).join(' ');
  const seo = `${titleCore}${dia ? ` Ø${dia} mm` : ''}${p.material_combination ? ` ${p.material_combination}` : ''} | SAP Parts`;
  let meta = '';
  for (const part of [s1, s2, s3]) if (part && (meta + ' ' + part).trim().length <= 155) meta = (meta + ' ' + part).trim();
  if (!meta) meta = s1.slice(0, 155);

  const out = { sap_article_number: sku, product_title: title, short_description: short, detailed_description: detailed, SEO_title: seo.length > 70 ? seo.slice(0, 67).replace(/\s+\S*$/, '') + '…' : seo, meta_description: meta, confidence_flags: flags.join(' | '), copy_status: flags.some((f) => /third-party|disagrees|unknown/.test(f)) ? 'NEEDS_REVIEW' : 'COPY_READY' };
  for (const k of ['product_title', 'short_description', 'detailed_description', 'SEO_title', 'meta_description']) {
    if (BANNED_BRANDS.test(out[k]) || /not verified|\bbar\b|°C|rpm|interchangeab|drop-in/i.test(out[k])) { out.copy_status = 'BLOCKED'; out.confidence_flags += ` | banned content in ${k}`; }
  }
  return out;
}

const csvCell = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = readProducts().map(buildCopy);
  fs.mkdirSync(new URL('../06_import/', import.meta.url), { recursive: true });
  const cols = Object.keys(rows[0]);
  fs.writeFileSync(new URL('../06_import/product_copy.csv', import.meta.url), '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n'));
  const st = rows.reduce((a, r) => ((a[r.copy_status] = (a[r.copy_status] || 0) + 1), a), {});
  console.log(rows.length, st, 'unique detailed:', new Set(rows.map((r) => r.detailed_description)).size);
  for (const i of [0, 20000, 38000]) console.log('\n' + rows[i].product_title + '\n' + rows[i].detailed_description + '\n' + rows[i].meta_description + ' [' + rows[i].meta_description.length + ']');
}
