import sharp from 'sharp';

async function gray(input, w, h) {
  return sharp(input).resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer();
}

/** Mean absolute grey difference (0..255) of a rectangle between two images, both normalised to w x h. */
export async function regionDiff(a, b, rect, w = 1418, h = 1132) {
  const [A, B] = await Promise.all([gray(a, w, h), gray(b, w, h)]);
  let sum = 0, n = 0;
  for (let y = rect.y; y < rect.y + rect.h; y++)
    for (let x = rect.x; x < rect.x + rect.w; x++) { sum += Math.abs(A[y * w + x] - B[y * w + x]); n++; }
  return sum / n;
}

/** Full-frame diff outside masked rectangles; returns mean abs diff and fraction of pixels differing by > tol. */
export async function maskedDiff(a, b, masks = [], tol = 24, w = 1418, h = 1132) {
  const [A, B] = await Promise.all([gray(a, w, h), gray(b, w, h)]);
  const inMask = (x, y) => masks.some((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h);
  let sum = 0, n = 0, bad = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (inMask(x, y)) continue;
      const d = Math.abs(A[y * w + x] - B[y * w + x]);
      sum += d; n++; if (d > tol) bad++;
    }
  return { mean: sum / n, badFraction: bad / n };
}
