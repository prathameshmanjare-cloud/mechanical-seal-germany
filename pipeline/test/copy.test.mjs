import test from 'node:test';
import assert from 'node:assert/strict';
import { readProducts } from '../src/content.mjs';
import { buildCopy, BANNED_BRANDS } from '../src/copy.mjs';

const rows = readProducts();
const copy = rows.map(buildCopy);

test('copy: one row per article, none blocked, no banned content anywhere', () => {
  assert.equal(copy.length, 38881);
  assert.equal(copy.filter((c) => c.copy_status === 'BLOCKED').length, 0);
  for (const c of copy) {
    const text = [c.product_title, c.short_description, c.detailed_description, c.SEO_title, c.meta_description].join(' ');
    assert.ok(!BANNED_BRANDS.test(text), c.sap_article_number);
    assert.ok(!/not verified|interchangeab|drop-in|\d+\s?(bar|°C|rpm)/i.test(text), c.sap_article_number);
    assert.ok(c.meta_description.length <= 155 && c.SEO_title.length <= 70);
  }
});

test('copy only states values present in the source row', () => {
  const noDia = rows.findIndex((p) => !p.shaft_diameter_mm);
  assert.ok(!/Ø/.test(copy[noDia].detailed_description));
  const noSec = rows.findIndex((p) => !p.secondary_seal_material);
  assert.ok(!/secondary seal/i.test(copy[noSec].detailed_description));
  const seat = rows.findIndex((p) => p.seal_type === 'Stationary Seal Seat');
  assert.ok(!/rotating\)/.test(copy[seat].detailed_description));
});
