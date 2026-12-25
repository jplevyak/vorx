// ============================================================================
// Wren's chart case, standing in the sand where a new game begins, with the diary in it (goals.js)
// ============================================================================
import { Mesh, abs, cos, hypot, max, sin } from '../engine/math.js';
import { CLOTH, ROPE, partCode } from './carpentry.js';
import { hoop, turned } from './shapes.js';

const LEATHER = partCode(CLOTH, 1), CORD = partCode(ROPE, 0), IRON = 0.5, LEAN = [0.34, 0.9, 0.2];
export function meshCase() {
  const m = new Mesh(), up = (t) => { const l = hypot(...LEAN); return LEAN.map((v) => v / l * t); };
  turned(m, [0, -0.25, 0], [[0, 0], [0.1, 0], [0.1, 1.02], [0, 1.02]], LEATHER, { sides: 18, dir: LEAN });
  turned(m, [0, -0.25, 0].map((v, i) => v + up(1)[i]), [[0.112, -0.09], [0.116, 0.03], [0.1, 0.07], [0.03, 0.09], [0, 0.09]], IRON, { sides: 18, dir: LEAN });
  for (const t of [0.42, 0.78]) hoop(m, [0, -0.25, 0].map((v, i) => v + up(t)[i]), 0.106, 0.012, IRON, { dir: LEAN, n: 18, sides: 5 });
  m.tube([0, 1, 2, 3, 4, 5, 6].map((k) => { const p = up(0.42 + k * 0.06), b = sin(k / 6 * Math.PI) * 0.17; return [p[0] + b, p[1] - 0.25 - b * 0.7, p[2] + b * 0.3]; }), () => 0.012, 5, true, () => CORD); // to carry it by
  return m;
}

// Where it stands: some steps ahead, in full view, of someone at x, z who looks along yaw, on ground that is dry and nearly level if it can be
export function caseSpot(x, z, yaw, landH) {
  let best = null, least = 1e9;
  for (const d of [5, 6]) for (const a of [-0.3, 0.3, -0.12, 0.12, 0.45, -0.45, 1, -1, 1.6, -1.6]) {
    const px = x + sin(yaw + a) * d, pz = z - cos(yaw + a) * d, h = landH(px, pz), bad = abs(h - landH(x, z)) * 0.4 + max(0, abs(a) - 0.3) * 3 + (h < 0.7 ? 9 : 0);
    if (bad < least) { least = bad; best = [px, h, pz]; }
  }
  return best;
}
export function caseOnRay([cx, cy, cz], o, d, far) {
  const p = [cx + 0.15 - o[0], cy + 0.45 - o[1], cz + 0.08 - o[2]], u = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
  return u > 0.1 && u < far && hypot(...p) ** 2 - u * u < 0.28 ? u : 0;
}
