// Single source of truth for the locked SAP Parts layout.
// Coordinates are in the approved master's 2x space (viewBox 1418 x 1132, aspect 5:4,
// measured from the artwork rectangle of the approved screenshot).
// TEMPLATE_VERSION must be bumped on ANY change here; every export records it.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { esc, fitLine, fitWrapped, autoBold } from './text.mjs';

export const TEMPLATE_VERSION = '1.1.0';
export const VIEW = { w: 1418, h: 1132 };
export const DISCLAIMER = 'Bild nur zur Visualisierung | Image for illustration purposes only';

const here = path.dirname(fileURLToPath(import.meta.url));
export const LOGO_PATH = path.resolve(here, '../00_sources/logo/SAP_Parts_Original_Approved_Logo.jpg');
/** SHA-256 of the approved logo file. Build fails if the asset ever changes. */
export const LOGO_SHA256 = 'cfcfb8dadb2e23c3be7cc53ff05ab1829db0082492add31b46cf6b7108aed5cb';

export const BOX = {
  logo: { x: 54, y: 22, w: 276, h: 108 },
  product: { x: 44, y: 330, w: 662, h: 700 }, // product cutout is fitted (contain) inside this box
  banner: { x1: 722, x2: 1386, y1: 353, y2: 459, skew: 26 },
  rows: { x: 768, w: 617, h: 100, ys: [506, 618, 730], blueY: 846, blueH: 122 },
  text: { x: 915, maxW: 450 },
  icon: { cx: 835 },
};

const C = {
  navy: '#081532',
  ink: '#0a1530',
  grey: '#6a6a70',
  blue1: '#0f7ccd',
  blue2: '#01509d',
  cyan: '#1a85ed',
  row: '#e5e7f4',
  line: '#0f6cc4',
};

const ICONS = {
  // 24-unit line icons (lucide, ISC licence) except stack/ring/cylinder/box drawn for this layout
  stack:
    '<ellipse cx="12" cy="4" rx="4" ry="1.6"/><ellipse cx="12" cy="9" rx="6" ry="2"/><ellipse cx="12" cy="14.5" rx="8" ry="2.4"/><ellipse cx="12" cy="20" rx="10" ry="2.6"/>',
  gear:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  layers:
    '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  ring: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.5"/>',
  cylinder:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
};
export const ICON_KEYS = Object.keys(ICONS);

const icon = (key, cx, cy, stroke) =>
  `<g transform="translate(${cx - 38.4} ${cy - 38.4}) scale(3.2)" fill="none" stroke="${stroke}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</g>`;

let logoUri;
export function logoDataUri() {
  if (!logoUri) {
    const buf = fs.readFileSync(LOGO_PATH);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    if (sha !== LOGO_SHA256) {
      throw new Error(`Logo asset hash mismatch: ${sha}`);
    }
    logoUri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  }
  return logoUri;
}

function textLines(lines, size, x, cy, fill) {
  const lh = size * 1.14;
  const first = cy - ((lines.length - 1) * lh) / 2 + size * 0.35;
  return lines
    .map((runs, i) => {
      const spans = runs
        .map((r) => `<tspan font-weight="${r.b ? 700 : 400}" xml:space="preserve">${esc(r.t)}</tspan>`)
        .join('');
      return `<text x="${x}" y="${(first + i * lh).toFixed(1)}" font-size="${size}" fill="${fill}">${spans}</text>`;
    })
    .join('\n    ');
}

function banner(text) {
  const { x1, x2, y1, y2, skew } = BOX.banner;
  const r = 6; // corner rounding via stroke-linejoin
  const pts = `${x1 + skew + r},${y1 + r} ${x2 + r - 0},${y1 + r} ${x2 - skew + r - 0},${y2 - r} ${x1 + r},${y2 - r}`;
  const lines = fitWrapped(`**${text}**`, { maxWidth: 560, maxLines: 1, size: 36, minSize: 26 });
  const s = lines.size;
  return `<polygon points="${pts}" fill="url(#bannerGrad)" stroke="url(#bannerGrad)" stroke-width="${r * 2}" stroke-linejoin="round"/>
    <text x="${x1 + skew + 24}" y="${((y1 + y2) / 2 + s * 0.35).toFixed(1)}" font-size="${s}" font-weight="700" fill="#fff">${esc(text)}</text>`;
}

function rows(slots) {
  const R = BOX.rows;
  let svg = '';
  slots.forEach((slot, i) => {
    if (!slot) return; // missing source data: omit the statement, keep geometry fixed
    const blue = i === 3;
    const y = blue ? R.blueY : R.ys[i];
    const h = blue ? R.blueH : R.h;
    const fit = fitWrapped(autoBold(slot.text), { maxWidth: BOX.text.maxW, maxLines: 2, size: 35, minSize: 26 });
    svg += `<rect x="${R.x}" y="${y}" width="${R.w}" height="${h}" rx="${blue ? 22 : 16}" fill="${blue ? 'url(#bannerGrad)' : C.row}"/>
    ${icon(slot.icon, BOX.icon.cx, y + h / 2, blue ? '#fff' : C.line)}
    ${textLines(fit.lines, fit.size, BOX.text.x, y + h / 2, blue ? '#fff' : C.ink)}\n    `;
  });
  return svg;
}

function productLayer(product) {
  const b = BOX.product;
  if (!product) {
    return `<g id="product-placeholder"><rect x="${b.x + 40}" y="${b.y + 40}" width="${b.w - 80}" height="${b.h - 80}" rx="24" fill="none" stroke="#9aa6bb" stroke-width="4" stroke-dasharray="18 14"/>
    <text x="${b.x + b.w / 2}" y="${b.y + b.h / 2}" font-size="26" font-weight="700" fill="#9aa6bb" text-anchor="middle">PRODUCT RENDER PLACEHOLDER</text></g>`;
  }
  const scale = Math.min(b.w / product.w, b.h / product.h);
  const w = product.w * scale;
  const h = product.h * scale;
  const x = b.x + (b.w - w) / 2;
  const y = b.y + b.h - h; // sits on the floor line
  return `<ellipse cx="${b.x + b.w / 2}" cy="${b.y + b.h - 8}" rx="${(w * 0.46).toFixed(0)}" ry="26" fill="url(#floor)"/>
    <image id="product" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" href="${product.href}"/>`;
}

/**
 * kind: 'category' | 'product'
 * content: { title, subtitle:[runs], bannerText, rows:[4 x {icon,text}|null] }
 * opts.product: { href, w, h } | null
 */
export function buildSvg(kind, content, opts = {}) {
  const { x: tx } = { x: 440 };
  const title = fitLine([{ t: content.title, b: true }], { maxWidth: 950, size: 62, minSize: 40 });
  const subRuns = content.subtitleRuns;
  const subSize = fitLine(subRuns, { maxWidth: 950, size: 40, minSize: 28 });
  const sub = subRuns
    .map((r) => `<tspan font-weight="${r.b ? 700 : 400}" xml:space="preserve">${esc(r.t)}</tspan>`)
    .join('');
  const L = BOX.logo;
  const disclaimer =
    kind === 'product'
      ? `<text id="disclaimer" x="1385" y="1066" font-size="26" font-style="italic" fill="#2a3346" text-anchor="end" font-family="Montserrat">${esc(DISCLAIMER)}</text>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW.w} ${VIEW.h}" width="${VIEW.w}" height="${VIEW.h}" font-family="Montserrat" data-template="${kind}" data-template-version="${TEMPLATE_VERSION}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e9f6"/><stop offset="0.5" stop-color="#f4f4fc"/><stop offset="1" stop-color="#e9ecf8"/></linearGradient>
    <linearGradient id="bannerGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.blue1}"/><stop offset="1" stop-color="${C.blue2}"/></linearGradient>
    <radialGradient id="floor" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#0f1b4d" stop-opacity="0.28"/><stop offset="1" stop-color="#0f1b4d" stop-opacity="0"/></radialGradient>
  </defs>
  <rect id="background" width="${VIEW.w}" height="${VIEW.h}" fill="url(#bg)"/>
  <g id="accents">
    <polygon points="1175,0 1418,0 1418,98" fill="#cfe0f6"/>
    <polygon points="1236,0 1418,0 1418,70" fill="${C.blue2}"/>
    <polygon points="0,982 452,1132 0,1132" fill="#dfe9f8"/>
    <polygon points="0,1040 300,1132 0,1132" fill="#016fc6"/>
  </g>
  <g id="brand">
    <rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" fill="#fabe00"/>
    <image id="logo" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" preserveAspectRatio="none" href="${logoDataUri()}"/>
    <line x1="371" y1="42" x2="371" y2="98" stroke="#4a4f5c" stroke-width="2"/>
    <text x="405" y="60" font-size="23" font-weight="600" fill="${C.grey}">MECHANICAL SEALS</text>
    <text x="405" y="89" font-size="23" font-weight="600" fill="${C.grey}">INDUSTRIAL SOLUTIONS</text>
  </g>
  <g id="titles">
    <text id="title" x="${tx}" y="195" font-size="${title}" font-weight="700" fill="${C.navy}">${esc(content.title)}</text>
    <rect x="${tx}" y="226" width="180" height="5" rx="2.5" fill="${C.cyan}"/>
    <text id="subtitle" x="${tx}" y="280" font-size="${subSize}" fill="${C.ink}">${sub}</text>
  </g>
  <g id="product-layer">
    ${productLayer(opts.product)}
  </g>
  <g id="banner">
    ${banner(content.bannerText)}
  </g>
  <g id="rows">
    ${rows(content.rows)}
  </g>
  ${disclaimer}
</svg>`;
}
