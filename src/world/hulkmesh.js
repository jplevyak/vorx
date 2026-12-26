// ============================================================================
// The ships met at sea (game/seafare.js): one adrift with nobody aboard, and the boat of the raiders
// ============================================================================
import { Mesh, PI, sin } from '../engine/math.js';
import { BOARD, CLOTH, POLE, ROPE, board, partCode } from './carpentry.js';
import { addHull, addSail } from './meshes.js';

const B = (g) => partCode(BOARD, g), P = (g) => partCode(POLE, g), CREAM = partCode(CLOTH, 0), RED = partCode(CLOTH, 1), IRON = 0.5;
const hull = (m) => { addHull(m, { len: 5.2, beam: 1.6, keel: -0.7, gun: 1.0, sheer: 0.75, deck: 0.5 }); for (const z of [-3, -1.6, 1.4, 2.9]) board(m, [0, 0.53, z], [1.3 - Math.abs(z) * 0.16, 0.025, 0.12], B(0)); };

// the mast has gone by the board, and hangs over the side with what is left of its sail
export function meshHulk() {
  const m = new Mesh(); hull(m);
  m.tube([[0, 0.5, -0.5], [0.03, 1.4, -0.5], [0.02, 2.05, -0.46]], (k) => [0.13, 0.12, 0.09][k], 10, true, () => P(1));
  for (const [x, z, h] of [[0.05, -0.5, 0.35], [-0.05, -0.42, 0.22]]) m.tube([[x, 2, z], [x * 1.6, 2 + h, z]], (k) => [0.05, 0.012][k], 5, true, () => P(1)); // splintered
  m.tube([[-0.3, 0.62, -0.9], [1.6, 1.18, 0.7], [3.9, 0.15, 2.6]], (k) => [0.11, 0.1, 0.06][k], 9, true, () => P(1)); m.tube([[2.2, 1.0, -0.4], [2.9, 0.75, 1.75], [3.4, 0.1, 3.7]], (k) => [0.045, 0.06, 0.045][k], 7, true, () => P(0));
  const N = 9, at = (i, j) => { const u = i / N, v = j / N; return [mix2(2.25, 3.35, u) - v * (1.15 + 0.35 * sin(u * 9)), mix2(0.97, 0.16, u) - 0.12 * v + 0.07 * sin(u * 14 + v * 5) - 0.25 * sin(v * PI) * u, mix2(-0.25, 3.5, u) - v * 0.5]; }; // the sail, over the rail and trailing in the water
  const g = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => m.v(...at(i, j), CREAM)));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if ((i * 7 + j * 5) % 11 && !(j > 6 && i % 3 === 1)) { const q = [g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]]; m.quad(...q); m.quad(...q.reverse()); }
  for (const p of [[[0, 1.95, -0.5], [0.7, 1.2, -2], [0.2, 1.4, -4.6]], [[0, 1.95, -0.5], [-1.0, 0.75, 0.6], [-1.5, 1.02, 1.6]], [[1.6, 1.2, 0.7], [1.75, 0.2, 0.9], [1.72, -0.6, 1.2]]]) m.tube(p, () => 0.018, 5, true, () => partCode(ROPE, 1));
  for (const [x, z, yaw, l] of [[-0.6, -2.2, 0.5, 0.6], [0.5, -3.1, -0.9, 0.45], [-0.7, 1.9, 1.3, 0.5]]) board(m, [x, 0.57, z], [l, 0.016, 0.075], B(1), { yaw, broken: 0.3 });
  board(m, [0, 0.55, 5.18], [0.04, 0.85, 0.24], B(1), { grain: 1 });
  return m;
}
const mix2 = (a, b, k) => a + (b - a) * k;

// long, low, with a ram at the bow, shields of iron along the sides and a red pennant
export function meshRaider() {
  const m = new Mesh(); hull(m);
  m.tube([[0, 1.5, -4.9], [0, 2.1, -5.5], [0, 2.5, -5.4], [0, 2.4, -5.05]], (k) => [0.15, 0.13, 0.11, 0.05][k], 8, true, () => P(1)); m.tube([[0, 0.1, -4.6], [0, 0.0, -5.9]], (k) => [0.2, 0.04][k], 8, true, () => IRON);
  for (const s of [-1, 1]) { for (const z of [-2.6, -1.3, 0, 1.3, 2.6]) { const b = 1.6 * (1 - (Math.abs(z) / 5.2) ** 2.4) ** 0.8; m.tube([[s * (b - 0.02), 0.95, z], [s * (b + 0.09), 0.95, z]], (k) => [0.38, 0.33][k], 12, true, () => (z ? IRON : RED)); } m.tube([[s * 0.5, 1.4, -4.6], [s * 0.85, 1.9, -5.0]], (k) => [0.07, 0.01][k], 6, true, () => IRON); }
  m.tube([[0, 0.5, -0.5], [0, 7.1, -0.5]], (k) => [0.13, 0.07][k], 10, true, () => P(1)); m.tube([[-2.15, 6.54, -0.62], [0, 6.58, -0.62], [2.15, 6.54, -0.62]], (k) => [0.05, 0.075, 0.05][k], 8, true, () => P(0));
  addSail(m, -0.72, 4.1, 6.5, 3.4, -0.45);
  for (const s of [0, 1]) { const a = m.v(0, 7.05, -0.5, RED), b = m.v(0, 6.7, -0.5, RED), c = m.v(0.1, 6.85, 1.1, RED); if (s) m.tri(a, b, c); else m.tri(c, b, a); }
  for (const z of [-4.6, 4.8]) m.tube([[0, 6.95, -0.5], [0, 1.6, z]], () => 0.016, 4, true, () => partCode(ROPE, 1));
  m.tube([[1.4, 1.5, 3.6], [1.62, 0.5, 3.9], [1.7, -0.75, 4.25]], (k) => [0.045, 0.05, 0.13][k], 8, true, () => P(1));
  return m;
}
