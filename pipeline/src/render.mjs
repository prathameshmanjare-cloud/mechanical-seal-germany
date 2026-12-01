import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import { fontPaths } from './text.mjs';
import { buildSvg, VIEW, TEMPLATE_VERSION } from './template.mjs';

export const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

export async function loadProduct(file) {
  if (!file) return null;
  const buf = await sharp(file).trim().png().toBuffer();
  const m = await sharp(buf).metadata();
  return { href: `data:image/png;base64,${buf.toString('base64')}`, w: m.width, h: m.height };
}

export function svgToPng(svg, width = VIEW.w) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: fontPaths(), loadSystemFonts: false, defaultFontFamily: 'Montserrat' },
  });
  return r.render().asPng();
}

/** Returns { svg, png, webp, placeholder, svgSha, pngSha, templateVersion } */
export async function renderImage(kind, content, { productFile, width = VIEW.w, quality = 92 } = {}) {
  const product = await loadProduct(productFile);
  const svg = buildSvg(kind, content, { product });
  const png = svgToPng(svg, width);
  const webp = await sharp(png).toColorspace('srgb').webp({ quality, effort: 6 }).toBuffer();
  return { svg, png, webp, placeholder: !product, svgSha: sha256(svg), pngSha: sha256(png), templateVersion: TEMPLATE_VERSION };
}

export const write = (f, b) => fs.writeFileSync(f, b);

/** Release guard: images built with placeholder art may never enter 05_release. */
export function assertReleasable(result) {
  if (result.placeholder) throw new Error('Refusing release: image contains placeholder product art');
}
