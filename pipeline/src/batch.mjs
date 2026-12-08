#!/usr/bin/env node
// SAP Parts image batch runner. Resumable, idempotent, gated.
//
//   node src/batch.mjs run      [--pages P004,P005] [--series "GD A1"] [--combos CAR/CER/NBR] [--sizes 20,22] [--family FAM-..]
//                               [--limit N] [--workers 4] [--res 1000] [--samples 40] [--dry-run]
//   node src/batch.mjs sample   --family FAM-..            10% (min 6) contact sheet for human QA
//   node src/batch.mjs signoff  --family FAM-.. --by NAME [--model-approved] [--sample-passed | --sample-failed]
//   node src/batch.mjs release  [--family FAM-..]          promote approved families, copy to 05_release, write import CSVs
//   node src/batch.mjs categories                          37-row manifest, renders pages that have an approved-scene model
//   node src/batch.mjs report                              04_qa/reports/summary.md
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { readProducts, readCategories, productContent, categoryContent, categoryFilename } from './content.mjs';
import { classify } from './families.mjs';
import { buildSpec, renderCutout, SCRIPT_SHA } from './render-model.mjs';
import { renderImage, sha256 } from './render.mjs';
import { buildCopy } from './copy.mjs';
import { TEMPLATE_VERSION, DISCLAIMER, VIEW } from './template.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const P = (...a) => path.join(ROOT, ...a);
const WORK = P('03_working/batch');
const LEDGER = process.env.SAP_LEDGER || P('04_qa/ledger.json');
const APPROVALS = process.env.SAP_APPROVALS || P('02_models/approvals.json');
const RELEASE = process.env.SAP_RELEASE_DIR || P('05_release');
const STATUS_ORDER = ['SOURCE_MISSING', 'MODEL_PENDING', 'BLOCKED', 'MODEL_APPROVED', 'RENDERED', 'AUTOMATED_QA_PASSED', 'SAMPLE_QA_PASSED', 'RELEASED'];

const args = (() => {
  const a = process.argv.slice(3), o = {};
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
  return o;
})();
const cmd = process.argv[2];
const readJson = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const loadLedger = () => readJson(LEDGER, {});
const saveLedger = (l) => { fs.mkdirSync(path.dirname(LEDGER), { recursive: true }); fs.writeFileSync(LEDGER + '.tmp', JSON.stringify(l)); fs.renameSync(LEDGER + '.tmp', LEDGER); };
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const writeCsv = (file, rows) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const cols = Object.keys(rows[0] ?? {}); fs.writeFileSync(file, '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n')); };

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

function select(all) {
  const f = (v) => (v ? String(v).split(',').map((s) => s.trim()) : null);
  const pages = f(args.pages), combos = f(args.combos), sizes = f(args.sizes), series = f(args.series);
  let rows = all.filter((p) =>
    (!pages || pages.includes(p.category_page_id)) && (!combos || combos.includes(p.material_combination)) &&
    (!sizes || sizes.includes(p.shaft_diameter_mm)) && (!series || series.includes(p.seal_series)) &&
    (!args.family || classify(p).family_id === args.family));
  if (args.limit) rows = rows.slice(0, +args.limit);
  return rows;
}

const CONS_OF = (famId) => famId.split('-')[1];

async function run() {
  const all = readProducts();
  const rows = select(all);
  const known = new Set(all.map((p) => p.sap_article_number));
  const ledger = loadLedger();
  const out = P('03_working/batch/images'), cut = P('03_working/batch/cutouts');
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(cut, { recursive: true });
  const res = +(args.res || 1000), samples = +(args.samples || 40), workers = +(args.workers || 4);
  const t0 = Date.now();
  const plan = [];
  const stats = { selected: rows.length, skipped_unchanged: 0, no_source: 0, no_model: 0, blocked: 0 };

  for (const p of rows) {
    const sku = p.sap_article_number, fam = classify(p), L = (ledger[sku] ??= { sku });
    Object.assign(L, { page_id: p.category_page_id, family_id: fam.family_id, template_version: TEMPLATE_VERSION, notes: [] });
    if (fam.ref_class === 'none') { L.status = 'SOURCE_MISSING'; L.notes.push('no catalogue sheet for this series'); stats.no_source++; continue; }
    const cons = CONS_OF(fam.family_id);
    const built = buildSpec(p, cons, { out: path.join(cut, 'x.png'), res, samples });
    if (built.blocked) { L.status = built.status === 'MODEL_PENDING' ? 'MODEL_PENDING' : 'BLOCKED'; L.notes.push(...built.flags); built.status === 'MODEL_PENDING' ? stats.no_model++ : stats.blocked++; continue; }
    built.spec.out = path.join(cut, `${built.hash}.png`);
    const inputHash = sha256(JSON.stringify([p.seal_type, p.seal_series, p.shaft_diameter_mm, p.rotating_face_material, p.stationary_face_material, p.secondary_seal_material, p.seal_configuration, p.stationary_seat_od_mm, p.installation_length_mm, TEMPLATE_VERSION, built.hash, SCRIPT_SHA]));
    const file = path.join(out, `${sku}.webp`);
    if (L.input_hash === inputHash && fs.existsSync(file) && STATUS_ORDER.indexOf(L.status) >= STATUS_ORDER.indexOf('AUTOMATED_QA_PASSED')) { stats.skipped_unchanged++; continue; }
    plan.push({ p, sku, L, built, inputHash, file, flags: built.flags });
  }

  const uniqueCut = [...new Map(plan.map((x) => [x.built.hash, x.built])).values()];
  console.log(`selected ${stats.selected} | to render ${plan.length} | unique cutouts ${uniqueCut.length} | unchanged ${stats.skipped_unchanged} | source-missing ${stats.no_source} | no scene ${stats.no_model} | blocked ${stats.blocked}`);
  if (args['dry-run']) { saveLedger(ledger); return; }

  // 1) cutouts: Blender is GPU-bound, run serially; cache by geometry hash
  let n = 0;
  for (const b of uniqueCut) { renderCutout(b, path.join(cut, 'specs')); if (++n % 10 === 0) console.log(`cutouts ${n}/${uniqueCut.length}`); }

  // 2) compose + QA, parallel
  let done = 0;
  await pool(plan, workers, async ({ p, sku, L, built, inputHash, file, flags }) => {
    try {
      const copy = buildCopy(p);
      const img = await renderImage('product', productContent(p), { productFile: built.spec.out, width: VIEW.w });
      fs.writeFileSync(file, img.webp);
      const meta = await sharp(file).metadata();
      L.checks = {
        sku_in_catalogue: known.has(sku), filename_exact: path.basename(file) === `${sku}.webp`, valid_webp: meta.format === 'webp',
        size_ok: meta.width === VIEW.w && meta.height === VIEW.h, not_placeholder: !img.placeholder,
        disclaimer_exact: img.svg.includes(DISCLAIMER), sku_not_in_artwork: !img.svg.includes(sku),
        text_matches_source: img.svg.includes(p.seal_type) && (!p.shaft_diameter_mm || img.svg.includes(`Ø ${p.shaft_diameter_mm} mm`)),
        copy_ready: copy.copy_status === 'COPY_READY',
      };
      L.checksum = sha256(fs.readFileSync(file)); L.model_hash = built.hash; L.input_hash = inputHash; L.geometry = 'NOMINAL_PROPORTIONS';
      L.notes = flags; L.rendered_at = new Date().toISOString();
      const ok = Object.values(L.checks).every(Boolean);
      L.status = ok ? 'AUTOMATED_QA_PASSED' : 'BLOCKED';
      if (!ok) L.notes.push('failed: ' + Object.entries(L.checks).filter(([, v]) => !v).map(([k]) => k).join(','));
    } catch (e) { L.status = 'BLOCKED'; L.notes.push('error: ' + e.message); }
    if (++done % 50 === 0) { saveLedger(ledger); console.log(`composed ${done}/${plan.length}`); }
  });
  saveLedger(ledger);
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  report();
}

function sample() {
  const ledger = loadLedger();
  const fam = args.family; if (!fam) throw new Error('--family required');
  const ids = Object.values(ledger).filter((l) => l.family_id === fam && l.status === 'AUTOMATED_QA_PASSED').map((l) => l.sku).sort();
  if (!ids.length) throw new Error('no AUTOMATED_QA_PASSED articles in family');
  const k = Math.max(6, Math.ceil(ids.length * 0.1));
  // deterministic spread: hash-ordered
  const pick = ids.map((s) => [crypto.createHash('md5').update(fam + s).digest('hex'), s]).sort().slice(0, Math.min(k, ids.length)).map((x) => x[1]);
  const cols = 3, tw = 600, th = 479, rowsN = Math.ceil(pick.length / cols);
  return Promise.all(pick.map((s) => sharp(P('03_working/batch/images', s + '.webp')).resize(tw, th).png().toBuffer())).then(async (bufs) => {
    const sheet = await sharp({ create: { width: cols * tw, height: rowsN * th, channels: 3, background: '#ffffff' } })
      .composite(bufs.map((input, i) => ({ input, left: (i % cols) * tw, top: Math.floor(i / cols) * th }))).png().toBuffer();
    const f = P('04_qa/samples', `${fam}.png`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, sheet);
    fs.writeFileSync(P('04_qa/samples', `${fam}.txt`), pick.join('\n'));
    console.log(`sample sheet: ${f} (${pick.length} of ${ids.length}, ${Math.round((pick.length / ids.length) * 100)}%)`);
  });
}

function signoff() {
  const fam = args.family; if (!fam || !args.by) throw new Error('--family and --by required');
  const ap = readJson(APPROVALS, { families: {}, sample_qa: {} });
  const now = new Date().toISOString();
  if (args['model-approved']) ap.families[fam] = { status: 'MODEL_APPROVED', approver: args.by, approved_at: now };
  if (args['sample-passed']) ap.sample_qa[fam] = { passed: true, by: args.by, at: now, sheet: `04_qa/samples/${fam}.png` };
  if (args['sample-failed']) ap.sample_qa[fam] = { passed: false, by: args.by, at: now };
  fs.writeFileSync(APPROVALS, JSON.stringify(ap, null, 2));
  console.log(fam, ap.families[fam]?.status ?? 'not approved', ap.sample_qa[fam] ?? 'no sample sign-off');
}

function release() {
  const ledger = loadLedger(), ap = readJson(APPROVALS, { families: {}, sample_qa: {} });
  const copyByKey = new Map(readProducts().map((p) => [p.sap_article_number, p]));
  let promoted = 0, held = 0;
  for (const L of Object.values(ledger)) {
    if (args.family && L.family_id !== args.family) continue;
    const ok = ap.families[L.family_id]?.status === 'MODEL_APPROVED';
    const sq = ap.sample_qa[L.family_id];
    if (sq && sq.passed === false && L.status !== 'RELEASED') { L.status = 'BLOCKED'; L.notes.push('family sample QA failed'); continue; }
    if (L.status === 'AUTOMATED_QA_PASSED' && ok && sq?.passed) { L.status = 'RELEASED'; L.released_at = new Date().toISOString(); promoted++; }
    else if (L.status === 'AUTOMATED_QA_PASSED') held++;
  }
  saveLedger(ledger);
  const rel = Object.values(ledger).filter((l) => l.status === 'RELEASED');
  for (const L of rel) {
    const dir = path.join(RELEASE, 'products', L.family_id); fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync((process.env.SAP_IMAGES_DIR || P('03_working/batch/images')) + `/${L.sku}.webp`, path.join(dir, `${L.sku}.webp`));
  }
  const imgRows = Object.values(ledger).map((L) => ({
    sap_article_number: L.sku, parent_category_page_id: L.page_id, family_model_id: L.family_id, template_version: L.template_version,
    product_image_filename: L.status === 'RELEASED' ? `${L.sku}.webp` : '', production_status: L.status, checksum_sha256: L.status === 'RELEASED' ? L.checksum : '',
    review_reason: (L.notes || []).join(' | '),
  }));
  if (imgRows.length) writeCsv(process.env.SAP_IMPORT_CSV || P('06_import/product_images.csv'), imgRows);
  console.log(`promoted ${promoted} | held (family not approved or no sample sign-off) ${held} | released total ${rel.length}`);
}

// 2 x 2 grid of trimmed cutouts on a transparent canvas
async function groupCutouts(files, out) {
  const W = 800, H = 840, clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const tiles = await Promise.all(files.map(async (f) => sharp(await sharp(f).trim().png().toBuffer()).resize(W - 30, H - 30, { fit: 'contain', background: clear }).png().toBuffer()));
  await sharp({ create: { width: W * 2, height: H * Math.ceil(files.length / 2), channels: 4, background: clear } })
    .composite(tiles.map((input, i) => ({ input, left: (i % 2) * W, top: Math.floor(i / 2) * H }))).png().toFile(out);
  return out;
}

async function categories() {
  const matrix = readJson(P('00_sources/category_matrix_doc02.json'), []);
  const cats = Object.fromEntries(readCategories().map((c) => [c.page_id, c]));
  const models = readJson(P('02_models/category_models.json'), {});
  const products = readProducts(), ap = readJson(APPROVALS, { families: {}, sample_qa: {} });
  const rows = [];
  for (const m of matrix) {
    const c = cats[m.page_id], file = categoryFilename(m.page_id, c.page_title);
    const row = { page_id: m.page_id, page_title: c.page_title, page_url: c.page_url, parent_page_id: m.parent_page_id, approved_model_ids: '', source_catalogue_file: '', technical_approval: 'PENDING', copy_approval: 'PENDING', locked_template_version: TEMPLATE_VERSION, rendered_filename: '', image_hash: '', QA_status: 'MODEL_PENDING', notes: m.geometry_cue };
    const mm = models[m.page_id];
    if (mm) {
      // a parent page composes several child constructions; a child page renders one
      const parts = mm.group ?? [{ page: m.page_id, ...mm }];
      const pngs = [], fams = [];
      for (const part of parts) {
        const p = products.find((x) => x.category_page_id === part.page && x.seal_series === part.series && x.material_combination === part.combo && x.shaft_diameter_mm === part.diameter);
        const png = P('03_working/batch/cutouts', `cat_${m.page_id}_${part.construction}.png`);
        const built = buildSpec(p, part.construction, { out: png, res: 1200, samples: 48 });
        renderCutout(built, P('03_working/batch/cutouts/specs'));
        pngs.push(png);
        // a construction shown only as a parent example (no article behind it) has no family
        if (!part.illustrative) fams.push(classify(p));
      }
      const png = pngs.length === 1 ? pngs[0] : await groupCutouts(pngs, P('03_working/batch/cutouts', `cat_${m.page_id}.png`));
      const approved = !mm.group && ap.families[fams[0].family_id]?.status === 'MODEL_APPROVED' && ap.sample_qa[fams[0].family_id]?.passed;
      const img = await renderImage('category', categoryContent(c, m), { productFile: png });
      fs.mkdirSync(P('03_working/batch/categories'), { recursive: true });
      fs.writeFileSync(P('03_working/batch/categories', file), img.webp);
      Object.assign(row, { approved_model_ids: fams.map((f) => f.family_id).join(' '), source_catalogue_file: fams.map((f) => f.sheet).filter(Boolean).join(' '), rendered_filename: file, image_hash: sha256(img.webp), QA_status: approved ? 'SAMPLE_QA_PASSED' : 'RENDERED' });
    }
    rows.push(row);
  }
  writeCsv(P('06_import/categories_manifest.csv'), rows);
  const t = rows.reduce((a, r) => ((a[r.QA_status] = (a[r.QA_status] || 0) + 1), a), {});
  console.log('categories manifest', t);
}

function report() {
  const ledger = loadLedger();
  const by = {}, fam = {};
  for (const L of Object.values(ledger)) { by[L.status] = (by[L.status] || 0) + 1; (fam[L.family_id] ??= {})[L.status] = ((fam[L.family_id] ??= {})[L.status] || 0) + 1; }
  const ap = readJson(APPROVALS, { families: {}, sample_qa: {} });
  const lines = [`# Batch report`, `Generated ${new Date().toISOString()} | template ${TEMPLATE_VERSION} | scene ${SCRIPT_SHA}`, '', `Articles in ledger: ${Object.keys(ledger).length}`, '', '| Status | Count |', '|---|---|', ...Object.entries(by).map(([k, v]) => `| ${k} | ${v} |`), '', '## By family', '| Family | Statuses | Model | Sample QA |', '|---|---|---|---|',
    ...Object.entries(fam).map(([f, s]) => `| ${f} | ${Object.entries(s).map(([k, v]) => `${k}:${v}`).join(' ')} | ${ap.families[f]?.status ?? '-'} | ${ap.sample_qa[f] ? (ap.sample_qa[f].passed ? 'passed' : 'FAILED') : '-'} |`),
    '', 'Exceptions (BLOCKED / SOURCE_MISSING / MODEL_PENDING) are listed per article in 04_qa/ledger.json (`notes`).'];
  fs.mkdirSync(P('04_qa/reports'), { recursive: true });
  fs.writeFileSync(P('04_qa/reports/summary.md'), lines.join('\n'));
  console.log(lines.slice(3, 4 + Object.keys(by).length + 3).join('\n'));
}

const table = { run, sample, signoff, release, categories, report };
if (!table[cmd]) { console.error(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2, 12).join('\n')); process.exit(1); }
await table[cmd]();
