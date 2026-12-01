import test from 'node:test';
import assert from 'node:assert/strict';
import { readProducts } from '../src/content.mjs';
import { resolveMaterials } from '../src/materials.mjs';
import { buildRegistry, classify } from '../src/families.mjs';

const rows = readProducts();

test('every article lands in exactly one family; registry covers 38,881', () => {
  const reg = buildRegistry(rows);
  assert.equal(reg.reduce((a, f) => a + f.articles, 0), 38881);
  assert.ok(rows.every((p) => classify(p).family_id.startsWith('FAM-')));
  assert.ok(reg.filter((f) => f.status === 'SOURCE_MISSING').every((f) => f.ref_class === 'none'));
});

test('materials: approved combos render, pending appearances block, ambiguity is flagged', () => {
  const get = (c) => rows.find((p) => p.material_combination === c);
  assert.equal(resolveMaterials(get('CAR/CER/NBR')).status, 'OK');
  assert.equal(resolveMaterials(get('SiC/SiC/FKM')).status, 'OK');
  const car = resolveMaterials(get('CAR/CER/NBR')).slots;
  assert.equal(car.rotating.code, 'CAR');
  assert.equal(car.stationary.code, 'CER');
  assert.notEqual(car.rotating.base, car.stationary.base, 'faces must not share one colour');
  assert.equal(resolveMaterials(get('SiCAR/SiC/EPDM')).status, 'BLOCKED');
  assert.equal(resolveMaterials(get('SiCAR/SiC/PTFE')).status, 'BLOCKED');
  const noSec = resolveMaterials(get('CAR/SiC/'));
  assert.ok(noSec.flags.some((f) => /secondary seal missing/.test(f)));
  const seat = resolveMaterials(rows.find((p) => p.seal_type === 'Stationary Seal Seat'));
  assert.equal(seat.slots.rotating, null);
});

test('case variants SIC / SICAR resolve like SiC / SiCAR', () => {
  const p = rows.find((x) => x.rotating_face_material === 'SICAR');
  assert.equal(resolveMaterials(p).slots.rotating.code, 'SICAR');
});
