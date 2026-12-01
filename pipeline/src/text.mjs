// Font loading, text measurement and wrapping. Fonts are the locked copies in 01_templates/fonts.
import opentype from 'opentype.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const FONT_DIR = path.resolve(here, '../01_templates/fonts');
export const FONT_FILES = {
  400: 'Montserrat_400Regular.ttf',
  600: 'Montserrat_600SemiBold.ttf',
  700: 'Montserrat_700Bold.ttf',
  '400i': 'Montserrat_400Regular_Italic.ttf',
};
export const fontPaths = () => Object.values(FONT_FILES).map((f) => path.join(FONT_DIR, f));

const cache = {};
const font = (w) => {
  if (!cache[w]) {
    const b = fs.readFileSync(path.join(FONT_DIR, FONT_FILES[w]));
    cache[w] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  }
  return cache[w];
};

export const width = (text, size, weight = 400) => font(weight).getAdvanceWidth(text, size);

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "Classic **spring design**" -> [{t:'Classic', b:false},{t:'spring',b:true},...] */
export function tokenize(markup) {
  const out = [];
  let bold = false;
  for (const part of String(markup).split('**')) {
    for (const w of part.split(/\s+/).filter(Boolean)) out.push({ t: w, b: bold });
    bold = !bold;
  }
  return out;
}

/** Default emphasis when copy has no ** marks: last two words bold (one if only two), like the approved master. */
export function autoBold(text) {
  if (text.includes('**')) return text;
  const w = text.trim().split(/\s+/);
  if (w.length === 1) return `**${w[0]}**`;
  const k = w.length >= 3 ? 2 : 1;
  return `${w.slice(0, -k).join(' ')} **${w.slice(-k).join(' ')}**`;
}

/** Greedy wrap into lines of runs. Throws when copy cannot fit; QA must see that, never silent clipping. */
export function fitWrapped(markup, { maxWidth, maxLines, size, minSize }) {
  const toks = tokenize(markup);
  for (let s = size; s >= minSize; s--) {
    const space = width(' ', s, 400);
    const lines = [];
    let cur = [];
    let w = 0;
    for (const tk of toks) {
      const tw = width(tk.t, s, tk.b ? 700 : 400);
      if (cur.length && w + space + tw > maxWidth) {
        lines.push(cur);
        cur = [];
        w = 0;
      }
      w += (cur.length ? space : 0) + tw;
      cur.push(tk);
    }
    if (cur.length) lines.push(cur);
    if (lines.length <= maxLines && lines.every((l) => lineWidth(l, s) <= maxWidth)) {
      return { size: s, lines: lines.map(toRuns) };
    }
  }
  throw new Error(`Text does not fit (${maxLines} lines, >= ${minSize}px): "${markup}"`);
}

function lineWidth(line, s) {
  const space = width(' ', s, 400);
  return line.reduce((a, tk, i) => a + (i ? space : 0) + width(tk.t, s, tk.b ? 700 : 400), 0);
}

function toRuns(line) {
  const runs = [];
  for (const tk of line) {
    const last = runs[runs.length - 1];
    if (last && last.b === tk.b) last.t += ' ' + tk.t;
    else runs.push({ t: (runs.length ? ' ' : '') + tk.t, b: tk.b });
  }
  return runs;
}

/** Single-line fit: shrink font size until the string fits. */
export function fitLine(runs, { maxWidth, size, minSize }) {
  for (let s = size; s >= minSize; s--) {
    const w = runs.reduce((a, r) => a + width(r.t, s, r.b ? 700 : 400), 0);
    if (w <= maxWidth) return s;
  }
  throw new Error(`Line does not fit (>= ${minSize}px): "${runs.map((r) => r.t).join('')}"`);
}
