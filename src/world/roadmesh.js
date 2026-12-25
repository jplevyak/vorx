// ============================================================================
// the meshes of what lies along the old roads (roads.js says where, and what of it is solid), each for near by and for a distance. z runs along the road
// ============================================================================
import { Mesh, PI, TAU, cos, rr, rseed, sin } from '../engine/math.js';
import { AMBER, CONCRETE, COPPER, DARK, PLATE, STEEL } from './masonry.js';
import { block, bolt, hoop, pipe, plate, rod, turned } from './shapes.js';
import { PIECES, STEP } from './roads.js';

const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.05) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
const L = STEP / 2 + 0.04, GAUGE = 0.85, RAIL = 0.24;
const rail = (m, x, z0, z1) => { B(m, x - 0.045, x + 0.045, 0.1, RAIL, z0, z1, STEEL, 0.015); B(m, x - 0.1, x + 0.1, 0.08, 0.11, z0, z1, COPPER, 0.01); };
const bed = (m) => block(m, [0, -0.2, 0], [1.55, 0.2, L], DARK, { bev: 0.16 });
const sleepers = (m, n, far, odd = 0) => { for (let i = 0; i < n; i++) { const z = -L + (i + 0.5) * 2 * L / n; if (odd && rr(0, 1) < odd) continue; block(m, [odd ? rr(-0.3, 0.3) : 0, 0.05, z], [1.35, 0.075, 0.13], i % 3 ? DARK : -0.17, { bev: 0.025, yaw: odd ? rr(-0.4, 0.4) : rr(-0.02, 0.02) }); if (!far && !odd) for (const s of [-1, 1]) bolt(m, [s * (GAUGE + 0.14), 0.13, z], [0, 1, 0], 0.035, COPPER); } };
// a wheel standing across x
const wheel = (m, x, y, z, r, far) => { turned(m, [x, y, z], [[0, -0.09], [r, -0.09], [r, 0.03], [r * 1.1, 0.03], [r * 1.1, 0.09], [0, 0.09]], STEEL, { sides: far ? 10 : 22, dir: [x > 0 ? -1 : 1, 0, 0] }); if (!far) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; rod(m, [x * 1.03, y, z], [x * 1.03, y + r * 0.85 * sin(a), z + r * 0.85 * cos(a)], 0.05, COPPER, { sides: 5 }); } };
// a man of iron, his feet at y: the suit without anyone in it, or the Marshal himself in stone and steel. s: how large
function figure(m, y, s, far, eaten) {
  const P = (x, h, z) => [x * s, y + h * s, z * s], N = far ? 7 : 16, C = eaten ? CONCRETE : PLATE;
  for (const q of [-1, 1]) {
    turned(m, P(q * 0.17, 0, 0), [[0, 0], [0.14 * s, 0], [0.12 * s, 0.12 * s], [0.1 * s, 0.45 * s], [0.13 * s, 0.55 * s], [0.14 * s, 0.95 * s], [0, 0.95 * s]], C, { sides: N }); block(m, P(q * 0.17, 0.06, 0.09), [0.1 * s, 0.06 * s, 0.17 * s], STEEL, { bev: 0.03 * s });
    if (eaten && q > 0) continue; // on the side the steam blows on, the shoulder and the arm are gone
    turned(m, P(q * 0.4, 1.47, 0), [[0, -0.16 * s], [0.17 * s, -0.12 * s], [0.2 * s, 0], [0.14 * s, 0.11 * s], [0, 0.14 * s]], STEEL, { sides: N }); rod(m, P(q * 0.42, 1.4, 0), P(q * 0.4, 1.08, 0.08), 0.085 * s, C, { sides: far ? 6 : 10 }); rod(m, P(q * 0.4, 1.08, 0.08), P(q * 0.12, 1.02, 0.34), 0.075 * s, C, { sides: far ? 6 : 10 });
  }
  if (eaten) { // half a breastplate, and behind it ribs
    plate(m, [[-0.3, 0.92], [0.02, 0.9], [-0.05, 1.12], [0.05, 1.3], [-0.02, 1.56], [-0.3, 1.52]], 0.06 * s, (a, b, t) => P(a, b, 0.14).map((v, i) => v + (i === 2 ? t : 0)), C); plate(m, [[-0.28, 0.9], [0.26, 0.9], [0.2, 1.2], [0.24, 1.5], [-0.28, 1.54]], 0.05 * s, (a, b, t) => P(a, b, -0.14).map((v, i) => v + (i === 2 ? t : 0)), C);
    for (let k = 0; k < 5; k++) pipe(m, [P(-0.05, 0.98 + k * 0.12, 0.15), P(0.2, 0.97 + k * 0.12, 0.12), P(0.27, 0.99 + k * 0.12, 0), P(0.18, 1 + k * 0.12, -0.13)], 0.018 * s, COPPER, 5, 3); rod(m, P(0.06, 0.9, -0.02), P(0.02, 1.6, -0.02), 0.045 * s, COPPER, { sides: 6 });
  } else { block(m, P(0, 1.24, 0), [0.28 * s, 0.33 * s, 0.17 * s], C, { bev: 0.09 * s }); block(m, P(0, 1.3, 0.16), [0.17 * s, 0.19 * s, 0.04 * s], STEEL, { bev: 0.03 * s }); block(m, P(0, 0.95, 0), [0.24 * s, 0.09 * s, 0.17 * s], COPPER, { bev: 0.03 * s }); }
  turned(m, P(0, 1.6, 0), [[0.1 * s, -0.04 * s], [0.15 * s, 0], [0.16 * s, 0.14 * s], [0.13 * s, 0.26 * s], [0.05 * s, 0.33 * s], [0, 0.34 * s]], C, { sides: N }); block(m, P(0, 1.7, 0.14), [0.1 * s, 0.018 * s, 0.03 * s], DARK, { bev: 0.005 }); block(m, P(0, 1.95, -0.02), [0.02 * s, 0.05 * s, 0.14 * s], STEEL, { bev: 0.01 * s });
}
const MAKE = {
  track(m, far) { bed(m); if (far) B(m, -1.3, 1.3, 0, 0.09, -L, L, DARK); else sleepers(m, 8, far); for (const s of [-1, 1]) rail(m, s * GAUGE, -L, L); },
  torn(m, far) {
    bed(m); sleepers(m, 7, far, 0.3); rail(m, -GAUGE, -L, 1.2);
    pipe(m, [[GAUGE, 0.18, -L], [GAUGE, 0.2, -1.2], [GAUGE + 0.12, 0.62, 0.5], [GAUGE + 0.5, 1.6, 1.5], [GAUGE + 1.1, 2.4, 1.6]], 0.07, STEEL, 5, far ? 2 : 5); pipe(m, [[-GAUGE, 0.18, 1.2], [-GAUGE - 0.3, 0.3, 2], [-GAUGE - 1.1, 0.12, 2.9]], 0.065, STEEL, 5, 3);
  },
  bare(m, far) { bed(m); sleepers(m, 8, far, 0.25); rail(m, -GAUGE, -L, L); if (!far) block(m, [GAUGE + 0.75, 0.05, 0.4], [0.05, 0.07, 1.9], STEEL, { yaw: 0.22, bev: 0.015 }); },
  hang(m, far) { for (const s of [-1, 1]) rail(m, s * GAUGE, -L, L); for (const z of [-2.5, -1.7, 0.4, 2.1]) block(m, [0, 0.04, z], [1.35, 0.075, 0.13], DARK, { bev: 0.025, roll: z === 0.4 ? 0.12 : 0 }); if (!far) for (const z of [-2.5, 2.1]) for (const s of [-1, 1]) B(m, s * 1.1 - 0.12, s * 1.1 + 0.12, -3.5, 0, z - 0.12, z + 0.12, STEEL); },
  signal(m, far) {
    B(m, -0.4, 0.4, -1, 0.5, -0.4, 0.4, CONCRETE, 0.1); rod(m, [0, 0.4, 0], [0, 7.6, 0], 0.13, STEEL, { sides: far ? 6 : 10, r1: 0.09 }); B(m, -1.1, 0.2, 6.5, 6.66, -0.07, 0.07, STEEL);
    turned(m, [-0.95, 5.75, 0], [[0, 0], [0.2, 0], [0.24, 0.12], [0.24, 0.6], [0.32, 0.66], [0.08, 0.85], [0, 0.85]], (k) => (k === 2 ? AMBER : DARK), { sides: far ? 6 : 12 }); block(m, [0.5, 6.95, 0], [0.62, 0.2, 0.04], COPPER, { roll: -0.5, bev: 0.02 });
    if (far) return; block(m, [0, 1.9, 0.15], [0.34, 0.24, 0.03], PLATE, { bev: 0.02 }); for (const x of [-0.27, 0.27]) for (const y of [1.74, 2.06]) bolt(m, [x, y, 0.18], [0, 0, 1], 0.03, COPPER); for (let k = 0; k < 9; k++) B(m, -0.2, 0.2, 2.6 + k * 0.4, 2.64 + k * 0.4, -0.16, -0.12, STEEL, 0.01);
  },
  // a travelling crane on four legs, its arm out towards the sea and broken off, the hook on the ground
  crane(m, far) {
    for (const x of [-3, 3]) for (const z of [-3, 3]) { B(m, x - 0.8, x + 0.8, -2, 0.6, z - 0.8, z + 0.8, CONCRETE, 0.15); B(m, x - 0.35, x + 0.35, 0.6, 10.6, z - 0.35, z + 0.35, STEEL, 0.08); }
    for (const s of [-3, 3]) for (const y of [0.9, 5.6]) { for (const q of [-1, 1]) { rod(m, [s, y, -3 * q], [s, y + 4.4, 3 * q], 0.12, COPPER, { sides: 6 }); if (y > 1) rod(m, [-3 * q, y, s], [3 * q, y + 4.4, s], 0.12, COPPER, { sides: 6 }); } }
    B(m, -3.8, 3.8, 10.4, 11.1, -3.8, 3.8, STEEL, 0.1); B(m, -2.4, 2.4, 11.1, 14, -3.2, 1.8, PLATE, 0.25); B(m, -1.7, 1.7, 12.2, 13.2, 1.7, 1.86, AMBER, 0.03); B(m, -2.7, 2.7, 14, 14.3, -3.5, 2.1, DARK, 0.1); B(m, -1.8, 1.8, 11.3, 13.3, -4.9, -3.1, CONCRETE, 0.2);
    for (const x of [-0.7, 0.7]) { rod(m, [x, 13.4, -2], [x, 16.4, -9], 0.16, STEEL, { sides: 6 }); rod(m, [x, 14.8, -2], [x, 16.6, -9], 0.12, STEEL, { sides: 6 }); if (!far) for (let k = 0; k < 6; k++) rod(m, [x, 13.5 + k * 0.5, -2.3 - k * 1.15], [-x, 14.95 + k * 0.28, -2.9 - k * 1.1], 0.06, COPPER, { sides: 5 }); }
    for (const x of [-0.7, 0.7]) pipe(m, [[x, 16.4, -9], [x, 16.2, -10.4], [x * 0.8, 14.6, -11.2], [x * 0.6, 12.6, -11.3]], 0.13, STEEL, 6, 3); rod(m, [0, 16.4, -9], [0.3, 4, -9.4], 0.035, DARK, { sides: 4 }); hoop(m, [0.3, 3.5, -9.4], 0.42, 0.11, STEEL, { dir: [1, 0, 0], from: 0.6, to: 5.2, n: 12 });
  },
  booth(m, far) {
    B(m, -2, 2, -1.5, 3.2, -2, 2, CONCRETE, 0.15); B(m, -2.35, 2.35, 3.2, 3.7, -2.35, 2.35, PLATE, 0.1); B(m, -2.06, 2.06, 1.7, 2.2, -1.5, 1.5, DARK, 0.03); B(m, -1.5, 1.5, 1.7, 2.2, -2.06, 2.06, DARK, 0.03);
    B(m, -3, -2, -1, 1.2, 1.4, 2.4, CONCRETE, 0.1); rod(m, [-2.5, 1.1, 1.9], [-7.4, 2.9, 2.5], 0.1, STEEL, { sides: 7 }); block(m, [-8.6, 0.5, 3.6], [1.5, 0.09, 0.09], COPPER, { yaw: 0.5, bev: 0.03 }); // the bar across the way, snapped
    if (far) return; for (let k = 0; k < 4; k++) { const t = 0.15 + k * 0.23; hoop(m, [-2.5 - 4.9 * t, 1.1 + 1.8 * t, 1.9 + 0.6 * t], 0.12, 0.03, AMBER, { dir: [-4.9, 1.8, 0.6], n: 10, sides: 4 }); }
    for (const s of [-1, 1]) for (const y of [0.5, 2.8]) for (let k = -2; k <= 2; k++) { bolt(m, [k * 0.8, y, s * 2], [0, 0, s], 0.06, COPPER); bolt(m, [s * 2, y, k * 0.8], [s, 0, 0], 0.06, COPPER); }
    block(m, [2.05, 1.0, 0], [0.04, 0.5, 0.36], STEEL, { bev: 0.02 }); turned(m, [0.9, 3.7, 0.7], [[0.3, 0], [0.34, 0.1], [0.34, 0.5], [0.1, 0.62], [0, 0.62]], DARK, { sides: 12 });
  },
  teeth(m) { for (const x of [-2.6, 0, 2.6]) { const w = x ? 0.86 : 0.8; block(m, [x, 0.2, 0], [w, 1.25, w], CONCRETE, { bev: 0.08, yaw: x * 0.1, warp: (a, b, c) => { const k = b > 0 ? 0.32 : 1; return [a * k, b, c * k]; } }); rod(m, [x, 1.3, 0], [x + 0.12, 1.75, 0.05], 0.035, COPPER, { sides: 5 }); } },
  // a siege walker down on its belly: two legs under it, two thrown out, its turret looking at the ground
  walker(m, far) {
    const N = far ? 7 : 14;
    block(m, [0, 2.6, 0], [2.7, 1.9, 4.6], PLATE, { bev: 0.7 }); block(m, [0, 1.1, 0], [2.2, 1, 3.9], DARK, { bev: 0.4 }); B(m, -2.9, 2.9, 2.3, 2.75, -3.4, 3.4, STEEL, 0.12);
    turned(m, [0, 4.4, -0.4], [[2.1, 0], [2.1, 0.5], [1.9, 0.6], [1.75, 1.8], [1.2, 2.5], [0, 2.6]], (k) => (k < 2 ? STEEL : PLATE), { sides: far ? 8 : 20 }); B(m, -0.8, 0.8, 5.2, 6.2, 0.9, 1.75, STEEL, 0.12);
    for (const s of [-1, 1]) { rod(m, [s * 0.42, 5.7, 1.4], [s * 0.46, 3.9, 6.6], 0.24, STEEL, { sides: far ? 6 : 12 }); rod(m, [s * 0.46, 3.95, 6.45], [s * 0.47, 3.7, 7.2], 0.33, DARK, { sides: far ? 6 : 12 }); }
    const leg = (x, z, out, fwd, high) => { const s = x < 0 ? -1 : 1, K = [x + s * out * 0.55, high, z + fwd * 0.5], E = [x + s * out, 0.15, z + fwd]; turned(m, [x, 2.4, z], [[0, -0.6], [0.85, -0.6], [0.95, 0], [0.85, 0.6], [0, 0.6]], STEEL, { sides: N, dir: [s, 0, 0] }); rod(m, [x, 2.4, z], K, 0.5, PLATE, { sides: N, r1: 0.4 }); turned(m, K, [[0, -0.5], [0.56, -0.45], [0.62, 0], [0.56, 0.45], [0, 0.5]], COPPER, { sides: N, dir: [0, 0, 1] }); rod(m, K, E, 0.38, PLATE, { sides: N, r1: 0.26 }); block(m, E, [0.95, 0.22, 0.95], STEEL, { bev: 0.1, yaw: fwd * 0.2, roll: s * 0.12 }); if (!far) rod(m, [x + s * 0.4, 3, z + 0.4], [K[0], K[1] + 0.35, K[2] + 0.4], 0.1, COPPER, { sides: 7 }); };
    leg(2.6, 3, 4.2, 1.2, 4.3); leg(-2.6, 3, 5.4, 2.4, 2.4); leg(2.6, -3, 3.4, -1.4, 3.7); leg(-2.6, -3, 3.2, 0.4, 4.6);
    block(m, [2.35, 2.9, -1.2], [0.5, 0.95, 1.15], DARK, { bev: 0.4 }); // where it was struck
    if (far) return; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; plate(m, [[-0.22, 0], [0.22, 0], [0.05, 0.75]], 0.03, (p, q, t) => [2.75 + 0.28 * q + t, 2.9 + (0.9 + q * 0.4) * sin(a) + p * cos(a), -1.2 + (1.1 + q * 0.4) * cos(a) - p * sin(a)], COPPER); }
    for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) bolt(m, [s * 2.9, 2.52, k * 0.8], [s, 0, 0], 0.07, COPPER); for (const x of [-0.9, 0.9]) { block(m, [x, 3.3, 4.55], [0.42, 0.16, 0.1], DARK, { bev: 0.03 }); hoop(m, [x, 1.9, 4.5], 0.32, 0.07, STEEL, { dir: [0, 0, 1], n: 14 }); }
    for (let k = 0; k < 3; k++) pipe(m, [[-0.9 + k * 0.9, 4.2, -4.2], [-1 + k, 5.1, -4.6], [-1.3 + k * 1.3, 4.8, -5.5], [-1.4 + k * 1.5, 3.2 - k * 0.6, -6]], 0.09, k === 1 ? COPPER : DARK, 6);
  },
  // the forge train: a furnace on wheels, with a hearth where another engine has its firebox
  engine(m, far) {
    const N = far ? 9 : 26; B(m, -1.55, 1.55, 0.95, 1.45, -7.2, 7.2, DARK, 0.08); block(m, [0, 0.75, 7.5], [1.75, 0.62, 0.5], STEEL, { bev: 0.12, warp: (a, b, c) => [a * (c > 0 ? 0.35 : 1), b, c] });
    turned(m, [0, 2.75, -2.6], [[0, 0], [1.42, 0], [1.42, 7.6], [1.5, 7.6], [1.5, 9], [1.25, 9.35], [0, 9.45]], (k) => (k > 2 ? STEEL : PLATE), { sides: N, dir: [0, 0, 1] }); for (const z of [-1.6, 0.6, 2.8]) hoop(m, [0, 2.75, z], 1.45, 0.08, COPPER, { dir: [0, 0, 1], n: far ? 10 : 28 });
    turned(m, [0, 4, 5.2], [[0.5, 0], [0.42, 0.3], [0.42, 1.4], [0.72, 2.1], [0.72, 2.4], [0.5, 2.4], [0.45, 1.6]], STEEL, { sides: far ? 8 : 18 }); turned(m, [0, 4.1, 1.6], [[0.55, 0], [0.5, 0.5], [0.2, 0.85], [0, 0.88]], COPPER, { sides: far ? 8 : 18 });
    B(m, -1.7, 1.7, 1.45, 4.5, -7.2, -3, PLATE, 0.12); B(m, -1.95, 1.95, 4.5, 4.85, -7.5, -2.7, STEEL, 0.12); for (const s of [-1, 1]) { B(m, s * 1.72 - 0.05, s * 1.72 + 0.05, 2.9, 4, -6.4, -4, DARK, 0.02); for (const z of [-5.9, -3.9, -1.2, 0.9, 3]) wheel(m, s * 1.3, 0.72, z, z > -2 ? 0.86 : 0.62, far); B(m, s * 1.5 - 0.06, s * 1.5 + 0.06, 0.62, 0.8, -1.4, 3.3, STEEL, 0.03); turned(m, [s * 1.5, 1, 4.5], [[0, 0], [0.42, 0], [0.42, 1.6], [0, 1.6]], STEEL, { sides: far ? 7 : 16, dir: [0, 0, 1] }); }
    turned(m, [0, 2.75, 6.7], [[0, 0], [0.95, 0], [0.95, 0.12], [0.3, 0.2], [0, 0.2]], DARK, { sides: N, dir: [0, 0, 1] });
    if (far) return; for (const x of [-1, 1]) pipe(m, [[x * 1.2, 3.7, -2.8], [x * 1.45, 3.85, 0], [x * 1.45, 3.7, 3], [x * 1.3, 2.4, 4.8]], 0.09, COPPER, 7); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; bolt(m, [1.38 * cos(a), 2.75 + 1.38 * sin(a), 6.62], [0, 0, 1], 0.06, COPPER); }
    turned(m, [0, 3.5, 6.75], [[0.12, 0], [0.3, 0.05], [0.3, 0.4], [0.24, 0.42]], (k) => (k === 2 ? AMBER : STEEL), { sides: 14, dir: [0, 0, 1] });
  },
  wagon(m, far) {
    B(m, -1.2, 1.2, 0.7, 1, -3.5, 3.5, DARK, 0.06); for (const s of [-1, 1]) { plate(m, [[-3.6, 1], [3.6, 1], [3.7, 3.1], [-3.7, 3.1]], 0.07, (a, b, t) => [s * (1.15 + (b - 1) * 0.26) + t, b, a], PLATE); plate(m, [[-1.15, 1], [1.15, 1], [1.7, 3.1], [-1.7, 3.1]], 0.07, (a, b, t) => [a, b, s * (3.55 + (b - 1) * 0.05) + t], PLATE); B(m, s * 1.7 - 0.1, s * 1.7 + 0.1, 2.98, 3.16, -3.75, 3.75, STEEL, 0.03); for (const z of [-2.5, 2.5]) wheel(m, s * 1.05, 0.5, z, 0.5, far); }
    B(m, -1.1, 1.1, 1, 1.1, -3.5, 3.5, DARK); for (let k = 0; k < (far ? 5 : 16); k++) block(m, [rr(-0.9, 0.9), rr(1.3, 1.75), rr(-3, 3)], [rr(0.25, 0.5), rr(0.2, 0.4), rr(0.25, 0.5)], k % 4 ? -0.3 : COPPER, { yaw: rr(0, 3), tilt: rr(-0.5, 0.5), bev: 0.1 }); // ore, never smelted
    if (!far) for (const s of [-1, 1]) for (const z of [-2.4, 0, 2.4]) block(m, [s * 1.5, 2, z], [0.06, 1.05, 0.12], STEEL, { roll: -s * 0.25, bev: 0.03 });
  },
  // the Marshal, his hands on the grip of a sword; the vent beside him has been at his left side for years
  statue(m, far) {
    B(m, -3, 3, -2, 0.5, -3, 3, CONCRETE, 0.1); B(m, -2.6, 2.6, 0.5, 1, -2.6, 2.6, CONCRETE, 0.1); B(m, -2.1, 2.1, 1, 2.8, -1.9, 1.9, PLATE, 0.12); B(m, -2.25, 2.25, 2.6, 2.85, -2.05, 2.05, STEEL, 0.06); block(m, [0, 1.8, 1.92], [1.4, 0.4, 0.04], COPPER, { bev: 0.02 });
    figure(m, 2.8, 4.4, far, true); rod(m, [-0.3, 2.9, 1.65], [-0.45, 7.2, 1.6], 0.16, STEEL, { sides: 6, r1: 0.2 }); B(m, -1.15, 0.25, 6.9, 7.15, 1.45, 1.75, COPPER, 0.05); rod(m, [-0.45, 7.1, 1.6], [-0.48, 8, 1.58], 0.12, DARK, { sides: 8 });
    plate(m, [[-1.5, 3.2], [1.1, 4.4], [1, 9.2], [-1.35, 9.4]], 0.09, (a, b, t) => [a, b, -1.05 - (9.4 - b) * 0.12 + t], DARK); // the cloak
    if (far) return; for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) bolt(m, [s * 2.1, 2.2, z], [s, 0, 0], 0.09, COPPER); for (let k = 0; k < 6; k++) block(m, [rr(2, 4), 0.6 - k * 0.09, rr(-1.6, 1.8)], [rr(0.15, 0.45), 0.06, rr(0.15, 0.4)], COPPER, { yaw: rr(0, 3), tilt: rr(-0.3, 0.3), bev: 0.02 }); // what has fallen from it
  },
  // a steam main come up out of the ground, its elbow burst; z is the way it blows
  vent(m, far) {
    const N = far ? 7 : 16; B(m, -1, 1, -1, 0.35, -1, 1, CONCRETE, 0.12); m.tube([[0, -0.6, -0.4], [0, 0.6, -0.4], [0, 1.05, -0.28], [0, 1.35, 0.05], [0, 1.6, 0.4]], () => 0.34, N, false, () => COPPER); hoop(m, [0, 0.45, -0.4], 0.38, 0.09, STEEL, { n: N }); hoop(m, [0, 1.58, 0.38], 0.36, 0.07, DARK, { dir: [0, 0.55, 0.83], n: N });
    rod(m, [0.3, 0.75, -0.4], [0.95, 0.75, -0.4], 0.06, STEEL, { sides: 7 }); hoop(m, [0.95, 0.75, -0.4], 0.36, 0.045, COPPER, { dir: [1, 0, 0], n: far ? 8 : 20 });
    if (far) return; for (const a of [0, PI / 2]) rod(m, [0.95, 0.75 + 0.34 * sin(a), -0.4 + 0.34 * cos(a)], [0.95, 0.75 - 0.34 * sin(a), -0.4 - 0.34 * cos(a)], 0.03, STEEL, { sides: 5 }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; plate(m, [[-0.16, 0], [0.16, 0], [0.04, 0.5]], 0.025, (p, q, t) => [(0.34 + q * 0.5) * cos(a) - p * sin(a), 1.6 + (0.34 + q * 0.5) * sin(a) * 0.8 + p * cos(a) + q * 0.35, 0.42 + q * 0.5 - (0.34 + q * 0.5) * sin(a) * 0.55 + t], COPPER); }
  },
  // the graves of the line: a length of rail stood on end for each, and a helmet on it
  markers(m, far) { for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 2.9 + rr(-0.2, 0.2), z = (((i / 3) | 0) - 1) * 3.2 + rr(-0.2, 0.2), a = rr(-0.13, 0.13), h = rr(1.05, 1.3); rod(m, [x, -0.6, z], [x + a, h, z], 0.07, STEEL, { sides: 5 }); block(m, [x + a * 0.7, h * 0.72, z + 0.07], [0.2, 0.12, 0.02], COPPER, { bev: 0.01, roll: -a }); if (i !== 4 && i !== 6) turned(m, [x + a, h - 0.05, z], [[0.2, -0.02], [0.17, 0.02], [0.16, 0.12], [0.08, 0.22], [0, 0.23]], PLATE, { sides: far ? 6 : 14 }); else if (!far) turned(m, [x + 0.45, 0.06, z + 0.3], [[0.2, -0.02], [0.17, 0.02], [0.16, 0.12], [0.08, 0.22], [0, 0.23]], PLATE, { sides: 14, dir: [0.8, 0.5, 0.2] }); if (!far) block(m, [x, 0.0, z + 1], [0.5, 0.12, 0.95], CONCRETE, { bev: 0.08 }); } },
  armour(m, far) { B(m, -0.5, 0.5, -0.8, 0.12, -0.45, 0.45, CONCRETE, 0.06); figure(m, 0.12, 1.12, far, false); rod(m, [0.14, 0.1, 0.42], [0.14, 2.75, 0.4], 0.028, STEEL, { sides: 6 }); turned(m, [0.14, 2.7, 0.4], [[0.03, 0], [0.09, 0.1], [0, 0.5]], COPPER, { sides: 4 }); },
};
export const ROAD_KINDS = Object.keys(PIECES);
export function meshRoad(kind, far) { rseed(6200 + ROAD_KINDS.indexOf(kind) * 23); rr(0, 1); const m = new Mesh(); MAKE[kind](m, far); return m; }
