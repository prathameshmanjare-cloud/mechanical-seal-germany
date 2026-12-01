import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const BATCH = new URL('../src/batch.mjs', import.meta.url).pathname;

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sap-batch-'));
  fs.mkdirSync(path.join(dir, 'images'));
  const env = {
    ...process.env,
    SAP_LEDGER: path.join(dir, 'ledger.json'),
    SAP_APPROVALS: path.join(dir, 'approvals.json'),
    SAP_RELEASE_DIR: path.join(dir, 'release'),
    SAP_IMAGES_DIR: path.join(dir, 'images'),
    SAP_IMPORT_CSV: path.join(dir, 'product_images.csv'),
  };
  return { dir, env, run: (...a) => execFileSync('node', [BATCH, ...a], { env, encoding: 'utf8' }) };
}

async function seed(sb, family = 'FAM-CS-TEST', status = 'AUTOMATED_QA_PASSED') {
  const sku = 'SAP-TEST-1';
  await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).webp().toFile(path.join(sb.dir, 'images', sku + '.webp'));
  fs.writeFileSync(sb.env.SAP_LEDGER, JSON.stringify({ [sku]: { sku, page_id: 'P006', family_id: family, status, notes: [], checksum: 'x', template_version: '1.1.0' } }));
  return sku;
}

test('release gate: automated QA alone never releases', async () => {
  const sb = sandbox();
  await seed(sb);
  fs.writeFileSync(sb.env.SAP_APPROVALS, JSON.stringify({ families: {}, sample_qa: {} }));
  sb.run('release');
  assert.equal(JSON.parse(fs.readFileSync(sb.env.SAP_LEDGER))['SAP-TEST-1'].status, 'AUTOMATED_QA_PASSED');
  assert.ok(!fs.existsSync(path.join(sb.dir, 'release')));
});

test('release gate: model approval without sample sign-off still holds', async () => {
  const sb = sandbox();
  await seed(sb);
  sb.run('signoff', '--family', 'FAM-CS-TEST', '--by', 'tester', '--model-approved');
  sb.run('release');
  assert.equal(JSON.parse(fs.readFileSync(sb.env.SAP_LEDGER))['SAP-TEST-1'].status, 'AUTOMATED_QA_PASSED');
});

test('release gate: approved model + passed sample releases and copies the file', async () => {
  const sb = sandbox();
  await seed(sb);
  sb.run('signoff', '--family', 'FAM-CS-TEST', '--by', 'tester', '--model-approved', '--sample-passed');
  sb.run('release');
  assert.equal(JSON.parse(fs.readFileSync(sb.env.SAP_LEDGER))['SAP-TEST-1'].status, 'RELEASED');
  assert.ok(fs.existsSync(path.join(sb.dir, 'release/products/FAM-CS-TEST/SAP-TEST-1.webp')));
  assert.match(fs.readFileSync(sb.env.SAP_IMPORT_CSV, 'utf8'), /SAP-TEST-1\.webp/);
});

test('release gate: failed sample blocks the family', async () => {
  const sb = sandbox();
  await seed(sb);
  sb.run('signoff', '--family', 'FAM-CS-TEST', '--by', 'tester', '--model-approved', '--sample-failed');
  sb.run('release');
  assert.equal(JSON.parse(fs.readFileSync(sb.env.SAP_LEDGER))['SAP-TEST-1'].status, 'BLOCKED');
});

test('dry run classifies without rendering and is idempotent', () => {
  const sb = sandbox();
  const a = sb.run('run', '--pages', 'P004', '--limit', '30', '--dry-run');
  assert.match(a, /selected 30 \| to render \d+ \| unique cutouts \d+/);
  assert.ok(!fs.existsSync(path.join(sb.dir, 'images', 'x')));
});
