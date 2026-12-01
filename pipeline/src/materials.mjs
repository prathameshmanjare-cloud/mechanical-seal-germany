// Resolves a product row to render slots. Never guesses: ambiguity returns NEEDS_REVIEW.
import fs from 'node:fs';
const lib = JSON.parse(fs.readFileSync(new URL('../02_models/materials.json', import.meta.url), 'utf8'));
const norm = (v) => (v || '').trim().toUpperCase();

/**
 * Returns { status: 'OK'|'NEEDS_REVIEW'|'BLOCKED', slots, flags[] }
 * slots: { rotating, stationary, secondary } each { code, ...appearance } | null
 * Orientation rule: first face in material_combination is the ROTATING (seal head) face, second the STATIONARY seat.
 */
export function resolveMaterials(p) {
  const flags = [];
  const rot = norm(p.rotating_face_material);
  const sta = norm(p.stationary_face_material);
  const sec = norm(p.secondary_seal_material);
  const slots = { rotating: null, stationary: null, secondary: null };

  const face = (code, which) => {
    if (!code) return null;
    const m = lib.faces[code];
    if (!m) { flags.push(`unknown ${which} face material "${code}"`); return null; }
    if (m.approval !== 'APPROVED') flags.push(`${which} face ${code} appearance not yet approved`);
    return { code, ...m };
  };
  slots.rotating = face(rot, 'rotating');
  slots.stationary = face(sta, 'stationary');
  if (sec) {
    const m = lib.elastomers[sec];
    if (!m) flags.push(`unknown secondary seal "${sec}"`);
    else {
      if (m.approval !== 'APPROVED') flags.push(`secondary ${sec} appearance not yet approved`);
      slots.secondary = { code: sec, ...m };
    }
  } else {
    flags.push('secondary seal missing in source: rendered black elastomer by default, no copy statement');
    slots.secondary = { code: null, ...lib.elastomers.NBR, assumed: true };
  }

  // Combination order must agree with the separate columns, otherwise face order is ambiguous.
  const combo = (p.material_combination || '').split('/').map(norm).filter(Boolean);
  if (combo.length && rot && sta && (combo[0] !== rot || combo[1] !== sta)) flags.push('material_combination order disagrees with face columns');
  if (rot && rot === sta && rot === 'CAR') flags.push('both faces carbon: unusual pairing');

  let status = 'OK';
  if (flags.some((f) => /disagrees|unknown|both faces/.test(f))) status = 'NEEDS_REVIEW';
  else if (flags.some((f) => /not yet approved/.test(f))) status = 'BLOCKED';
  if (!slots.stationary && !slots.rotating) status = 'NEEDS_REVIEW';
  return { status, slots, flags };
}
