// Dev helper: three representative product layouts with placeholder art, into 03_working.
import fs from 'node:fs';
import { readProducts, productContent } from './content.mjs';
import { renderImage } from './render.mjs';
const all = readProducts();
const pick = [
  all.find((p) => p.sap_article_number === 'SAP-MSP-TYP-13-13N-CAR-CER-NBR-D20'),
  all.find((p) => p.seal_type === 'Stationary Seal Seat'),
  all.find((p) => !p.shaft_diameter_mm && p.seal_type !== 'Stationary Seal Seat'),
];
pick.forEach(async (p, i) => {
  const r = await renderImage('product', productContent(p));
  fs.writeFileSync(`03_working/product_sample_${i + 1}.png`, r.png);
  console.log(i + 1, p.sap_article_number, p.seal_type, '| dia:', p.shaft_diameter_mm || '-');
});
