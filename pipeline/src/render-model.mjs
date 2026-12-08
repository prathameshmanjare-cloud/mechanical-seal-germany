// Node wrapper: product row (or family+materials) -> Blender spec -> transparent PNG cutout.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveMaterials } from './materials.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
const SCRIPT = path.resolve(here, '../blender/build_seal.py');
export const SCRIPT_SHA = crypto.createHash('sha256').update(fs.readFileSync(SCRIPT)).digest('hex').slice(0, 12);

const FAMILY_CLASS = { SS: 'SS', MS: 'MS', CS: 'CS', CY: 'CY', WS: 'WS' };

/** Builds the Blender spec. Geometry proportions are nominal until the catalogue drawing is approved. */
export function buildSpec(product, construction, { out, res = 1400, samples = 96 } = {}) {
  const m = resolveMaterials(product);
  if (m.status === 'BLOCKED' || m.status === 'NEEDS_REVIEW') return { blocked: true, status: m.status, flags: m.flags };
  if (!FAMILY_CLASS[construction]) return { blocked: true, status: 'MODEL_PENDING', flags: [`no scene for construction ${construction}`] };
  const strip = ({ code, label, approval, assumed, ...rest }) => rest;
  const spec = {
    family: FAMILY_CLASS[construction],
    d: parseFloat(product.shaft_diameter_mm),
    seat_od: product.stationary_seat_od_mm ? parseFloat(product.stationary_seat_od_mm) : undefined,
    materials: {
      rotating: m.slots.rotating && strip(m.slots.rotating),
      stationary: m.slots.stationary && strip(m.slots.stationary),
      secondary: strip(m.slots.secondary),
    },
    res, samples, out,
    geometry_status: 'NOMINAL_PROPORTIONS',
  };
  if (!(spec.d > 0)) return { blocked: true, status: 'NEEDS_REVIEW', flags: ['no shaft diameter'] };
  return { spec, flags: m.flags, hash: crypto.createHash('sha256').update(JSON.stringify({ ...spec, out: 0 }) + SCRIPT_SHA).digest('hex').slice(0, 16) };
}

export function renderCutout(built, workDir) {
  fs.mkdirSync(workDir, { recursive: true });
  const specFile = path.join(workDir, `${built.hash}.json`);
  fs.writeFileSync(specFile, JSON.stringify(built.spec));
  const stamp = built.spec.out + '.hash';
  if (fs.existsSync(built.spec.out) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === built.hash) return { cached: true, out: built.spec.out };
  execFileSync(BLENDER, ['-b', '-P', SCRIPT, '--', specFile], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  fs.writeFileSync(stamp, built.hash);
  return { cached: false, out: built.spec.out };
}
