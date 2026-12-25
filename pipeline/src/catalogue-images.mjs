// Turns the renders of blender/catalogue.py into every seal picture of the site.
// Run from pipeline/: node src/catalogue-images.mjs <render folder with light/, navy/ and yellow/>
import fs from 'node:fs';
import sharp from 'sharp';

const SRC = process.argv[2] ?? '03_working/catalogue';
const IMG = '../public/img';
const COMBOS = ['CAR-CER-NBR', 'CAR-SIC-FKM', 'SIC-SIC-FKM', 'TC-TC-EPDM'];
const SPRINGS = ['single', 'multi', 'conical', 'cylindrical', 'wave'];
const SHADOW = [30, 32, 37];

// Parts keep the renderer's colours with a little more contrast.
const tone = (v) => { const x = Math.min(1, v * 1.05); return x + 0.32 * (x * x * (3 - 2 * x) - x); };
// The page colour each ground stands for.
const PAGE = { light: [255, 255, 255], navy: [6, 58, 122], yellow: [248, 195, 0] };
const smooth = (x) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
const cache = new Map();

// Transparent picture of the parts with the shadow and mirror image they really cast. The ground is compared with the
// same ground without parts, and only the difference is kept, so nothing but the page colour is left at the edges.
async function cutout(name, room = 'light') {
  const key = `${room}/${name}`;
  if (cache.has(key)) return cache.get(key);
  const raw = async (kind) => sharp(`${SRC}/${key}${kind}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data: a, info: { width: w, height: h } } = await raw('');
  const m = (await raw('.mask')).data;
  const e = await sharp(`${SRC}/${key}.empty.png`).removeAlpha().blur(w / 100).raw().toBuffer();
  const page = PAGE[room];
  const out = Buffer.alloc(w * h * 4);
  const box = { x0: w, y0: h, x1: 0, y1: 0 };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const k = m[i * 4 + 3] / 255;
    if (k > 0.5) { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); }
    // Ground: page colour times what the parts do to the light, as the thinnest layer that gives this colour.
    const fade = smooth(Math.min(x, w - 1 - x) / (w * 0.05)) * smooth(y / (h * 0.07)) * smooth((h - 1 - y) / (h * (room === 'light' ? 0.09 : 0.24)));
    const want = [0, 1, 2].map((c) => page[c] * (1 + (Math.min(1.6, a[i * 4 + c] / Math.max(8, e[i * 3 + c])) - 1) * fade));
    let s = 0;
    if (k < 1) for (let c = 0; c < 3; c++) s = Math.max(s, want[c] < page[c] ? 1 - want[c] / page[c] : (Math.min(255, want[c]) - page[c]) / (256 - page[c]));
    s = Math.max(0, s - 0.012) / 0.988;
    const alpha = k + s * (1 - k);
    if (alpha < 0.004) continue;
    for (let c = 0; c < 3; c++) {
      const part = k > 0.02 ? Math.min(255, Math.max(0, (a[i * 4 + c] - (1 - k) * e[i * 3 + c]) / k)) : 0;
      const ground = s ? Math.min(255, Math.max(0, (want[c] - page[c] * (1 - s)) / s)) : 0;
      out[i * 4 + c] = Math.round((255 * tone(part / 255) * k + ground * s * (1 - k)) / alpha);
    }
    out[i * 4 + 3] = Math.round(alpha * 255);
  }
  const png = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 3 }).toBuffer();
  const res = { png, box, w, h };
  cache.set(key, res);
  return res;
}

// The picture on a w x h canvas: the parts (without their shadow) fill `scale` of it.
async function place(name, w, h, { room, scale = 0.92, dy = 0, cx = 0.5 } = {}) {
  const { png, box, w: W, h: H } = await cutout(name, room);
  const f = Math.min(w * scale / (box.x1 - box.x0), h * scale / (box.y1 - box.y0));
  const sw = Math.round(W * f), sh = Math.round(H * f);
  const left = Math.round(w * cx - (box.x0 + box.x1) / 2 * f), top = Math.round(h * (0.5 + dy) - (box.y0 + box.y1) / 2 * f);
  const l = Math.max(0, -left), t = Math.max(0, -top);
  const part = await sharp(png).resize(sw, sh).png().toBuffer();
  const input = await sharp(part).extract({ left: l, top: t, width: Math.min(sw - l, w - Math.max(0, left)), height: Math.min(sh - t, h - Math.max(0, top)) }).png().toBuffer();
  // Shadows that reach the border of the picture run out softly instead of being cut.
  const px = await sharp({ create: { width: w, height: h, channels: 4, background: '#0000' } }).composite([{ input, left: Math.max(0, left), top: Math.max(0, top) }]).raw().toBuffer();
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) px[i] *= smooth(Math.min(x, w - 1 - x) / (w * 0.035)) * smooth(Math.min(y, h - 1 - y) / (h * 0.035));
  return sharp(px, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

const flat = async (name, w, h, file, { bg = 'studio', ...where } = {}) => {
  const back = bg === 'white' ? '<rect width="100%" height="100%" fill="#fff"/>'
    : '<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#e6eaef"/><stop offset=".5" stop-color="#f3f5f7"/><stop offset="1" stop-color="#e3e7ec"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>';
  const base = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${back}</svg>`);
  await sharp(base).composite([{ input: await place(name, w, h, where) }]).removeAlpha().webp({ quality: 86 }).toFile(file);
};
const clear = async (name, w, h, file, where) => sharp(await place(name, w, h, where)).webp({ quality: 82, alphaQuality: 70, effort: 6 }).toFile(file);

// Second argument: convert only the page header pictures whose name matches.
const ONLY = process.argv[3] && new RegExp(process.argv[3]);
for (const d of ['seals', 'seals/photo', 'seals/hero', 'seals/menu', 'spring', 'home/studio']) fs.mkdirSync(`${IMG}/${d}`, { recursive: true });
const has = (n, room = 'light') => !(ONLY && room === 'light') && fs.existsSync(`${SRC}/${room}/${n}.mask.png`);

for (const s of SPRINGS) for (const c of COMBOS) if (has(`${s}-${c}`)) await clear(`${s}-${c}`, 1203, 762, `${IMG}/spring/${s}-${c.toLowerCase()}.webp`);

const types = fs.readdirSync(`${SRC}/light`).filter((f) => f.endsWith('.mask.png')).map((f) => f.slice(0, -9)).filter((n) => !/-[A-Z]/.test(n));
const pictures = [...types.map((n) => [n, n]), ...SPRINGS.map((s) => [`${s}-CAR-CER-NBR`, s])].filter(([n]) => has(n));
for (const [n, file] of pictures) {
  await clear(n, 1203, 762, `${IMG}/seals/${file}.webp`);
  await flat(n, 1120, 608, `${IMG}/seals/photo/${file}.webp`, { scale: 0.88 });
}

// Page headers: the seal on blue ground.
for (const f of fs.readdirSync(`${SRC}/navy`).filter((x) => x.endsWith('.mask.png'))) {
  const n = f.slice(0, -9);
  if (ONLY && !ONLY.test(n)) continue;
  await clear(n, 1200, 900, `${IMG}/seals/hero/${n.replace('-CAR-CER-NBR', '')}.webp`, { room: 'navy', scale: 0.74, dy: 0.03 });
}

if (ONLY) process.exit();

// Category pictures named in the catalogue data (articles, search and links use these).
const CATEGORY = {
  'spring-mechanical-seals': 'spring_group', 'bellows-mechanical-seals': 'bellows_group', 'cartridge-mechanical-seals': 'cartridge', 'hygienic-mechanical-seals': 'hygienic',
  'special-mechanical-seals': 'cartridge_cutaway', 'stationary-seal-seats': 'seats', 'mechanical-seal-components': 'components', other: 'other',
};
for (const [file, n] of Object.entries(CATEGORY)) if (has(n)) {
  await flat(n, 1200, 900, `${IMG}/category/${file}.webp`);
  await flat(n, 800, 600, `${IMG}/category/clean/${file}.webp`, { bg: 'white' });
}

// Menu cards: an open card shows the left half of the picture, so the seal body stands there.
const MENU = {
  P003: ['single-CAR-CER-NBR'], P009: ['metal_bellows'], P014: ['cartridge', 0.68, 0.36], P019: ['hygienic'], P023: ['cartridge_cutaway', 0.68, 0.36],
  P029: ['seat_press'], P035: ['multi-CAR-SIC-FKM'], P210: ['conical-CAR-CER-NBR'],
};
for (const [id, [n, scale = 0.96, cx = 0.5]] of Object.entries(MENU)) if (has(n)) await flat(n, 960, 720, `${IMG}/seals/menu/${id}.webp`, { scale, cx, dy: -0.04 });

if (has('spring_group')) await flat('spring_group', 1120, 608, `${IMG}/home/menu/seal.webp`);
if (has('cartridge')) await clear('cartridge', 520, 520, `${IMG}/404/cartridge-seal.webp`);
// Closing call above the footer.
if (has('conical-CAR-CER-NBR', 'yellow')) await clear('conical-CAR-CER-NBR', 1500, 900, `${IMG}/seals/closing.webp`, { room: 'yellow', scale: 0.74 });
// Type 13 / 13N: home page studio and the article pictures (src/render-type13.mjs).
for (const c of COMBOS) if (has(`multi-${c}`)) {
  await clear(`multi-${c}`, 1500, 739, `${IMG}/home/studio/${c.toLowerCase()}.webp`, { scale: 0.94 });
  await sharp((await cutout(`multi-${c}`)).png).png().toFile(`00_sources/seal_photos/type13-render/${c.replace(/SIC/g, 'SiC')}.png`);
}
console.log(pictures.length, 'seal pictures');
