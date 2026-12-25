// Typ 13 / 13N article images in the layout SAP Parts showed on the call: one WEBP per article, named by SKU.
// The seal picture (our own render, blender/type13_photo.py) follows the material combination; diameter and materials come from products_import.csv.
// Drafts for client approval. Run from pipeline/: node src/render-type13.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { readProducts } from './content.mjs';
import { svgToPng } from './render.mjs';

const W = 1500, H = 1000;
const NAVY = '#06356f', INK = '#101418';
const OUT = '../public/img/article';
const uri = (buf, type) => `data:image/${type};base64,${buf.toString('base64')}`;
const logo = uri(fs.readFileSync('00_sources/logo/SAP_Parts_Original_Approved_Logo.jpg'), 'jpeg');
const { dominant } = await sharp('00_sources/logo/SAP_Parts_Original_Approved_Logo.jpg').stats();
const yellow = `rgb(${dominant.r},${dominant.g},${dominant.b})`;

const photos = {};
async function photo(combo) {
  if (!photos[combo]) {
    const buf = await sharp(`00_sources/seal_photos/type13-render/${combo.replaceAll('/', '-')}.png`).linear(1.03, 0).trim().png().toBuffer();
    photos[combo] = uri(buf, 'png');
  }
  return photos[combo];
}

const ICONS = {
  diameter: '<circle cx="0" cy="0" r="14"/><path d="M-17 17 L17 -17"/>',
  layers: '<path d="M0 -18 L19 -8 L0 2 L-19 -8 Z M-19 1 L0 11 L19 1 M-19 10 L0 20 L19 10"/>',
  gear: '<circle r="7"/><circle r="15"/><path d="M0 -21 V-15 M0 15 V21 M-21 0 H-15 M15 0 H21 M-15 -15 L-11 -11 M11 11 L15 15 M-15 15 L-11 11 M11 -11 L15 -15"/>',
};
const row = (y, icon, de, en, value) => `
  <rect x="1090" y="${y}" width="66" height="66" rx="10" fill="${NAVY}"/>
  <g transform="translate(1123 ${y + 33})" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon]}</g>
  <text x="1178" y="${y + 18}" font-size="22" fill="${INK}">${de} /</text>
  <text x="1178" y="${y + 47}" font-size="22" fill="${INK}">${en}</text>
  <text x="1178" y="${y + 84}" font-size="${value.length > 20 ? 22 : 28}" font-weight="700" fill="${INK}">${value}</text>`;

const svg = (p, href) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Montserrat">
  <rect width="${W}" height="${H}" fill="#fff"/>
  <path d="M0 0 H665 L575 128 H0 Z" fill="${yellow}"/>
  <path d="M677 0 H${W} V128 H587 Z" fill="${NAVY}"/>
  <image href="${logo}" x="90" y="5" width="301" height="118"/>
  <text x="1465" y="80" font-size="40" font-weight="600" fill="#fff" text-anchor="end">Mechanical Seal  |  Gleitringdichtung</text>
  <image href="${href}" x="40" y="185" width="990" height="680" preserveAspectRatio="xMidYMid meet"/>
  <rect x="1058" y="180" width="3" height="640" fill="${NAVY}"/>
  <text x="1090" y="222" font-size="36" font-weight="700" fill="${NAVY}">Typ <tspan font-weight="400">/ Type</tspan></text>
  <text x="1090" y="290" font-size="50" font-weight="700" fill="${INK}">${p.seal_series}</text>
  <rect x="1090" y="325" width="375" height="2" fill="#9fb3cf"/>
  ${row(355, 'diameter', 'Wellendurchmesser', 'Shaft diameter', `d1 = ${p.shaft_diameter_mm.replace('.', ',')} mm`)}
  <rect x="1090" y="478" width="375" height="2" fill="#9fb3cf"/>
  ${row(510, 'layers', 'Werkstoffkombination', 'Material combination', p.material_combination.replaceAll('/', ' / '))}
  <rect x="1090" y="633" width="375" height="2" fill="#9fb3cf"/>
  ${row(665, 'gear', 'Herstellerreferenz', 'Manufacturer reference', 'EagleBurgmann® Typ 13')}
  <text x="40" y="925" font-size="22" font-style="italic" fill="${INK}">Bild nur zur Visualisierung  |  Image for illustration purposes only</text>
  <path d="M0 960 H975 L945 ${H} H0 Z" fill="${yellow}"/>
  <path d="M1005 945 H${W} V${H} H965 Z" fill="${NAVY}"/>
</svg>`;

fs.mkdirSync(OUT, { recursive: true });
const rows = readProducts().filter((p) => p.seal_series === 'Typ 13 / 13N');
for (const p of rows) {
  const png = svgToPng(svg(p, await photo(p.material_combination)), W);
  await sharp(png).webp({ quality: 86 }).toFile(`${OUT}/${p.sap_article_number}.webp`);
}
console.log(rows.length, 'article images');
