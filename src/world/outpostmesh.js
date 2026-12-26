// ============================================================================
// the meshes of the outposts' parts (outposts.js says where they stand, and what of them is solid), each for near by and for a distance
// ============================================================================
import { Mesh, PI, TAU, cos, rr, rseed, sin } from '../engine/math.js';
import { AMBER, CONCRETE, COPPER, DARK, PLATE, STEEL } from './masonry.js';
import { block, bolt, gem, hoop, pipe, rod, turned } from './shapes.js';
import { meshCity } from './citymesh.js';
import { meshRoad } from './roadmesh.js';

const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.05) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
// four legs that lean in as they rise, from half width a at y0 to b at y1, braced n times
function lattice(m, a, b, y0, y1, n, r, far, aux = STEEL) {
  const w = (t) => a + (b - a) * t, y = (t) => y0 + (y1 - y0) * t;
  for (const s of [-1, 1]) for (const q of [-1, 1]) rod(m, [s * a, y0, q * a], [s * b, y1, q * b], r, aux, { sides: far ? 4 : 8 });
  for (let k = 0; k < n; k++) {
    const t = k / n, u = (k + 1) / n, c = w(t), d = w(u);
    for (const s of [-1, 1]) { rod(m, [s * c, y(t), -c * s], [s * d, y(u), d * s], r * 0.5, COPPER, { sides: far ? 3 : 5 }); rod(m, [-c * s, y(t), s * c], [d * s, y(u), s * d], r * 0.5, COPPER, { sides: far ? 3 : 5 }); if (!far) { rod(m, [s * d, y(u), -d], [s * d, y(u), d], r * 0.55, aux, { sides: 5 }); rod(m, [-d, y(u), s * d], [d, y(u), s * d], r * 0.55, aux, { sides: 5 }); } }
  }
}
const wheel = (m, y, z, r, far, aux) => { hoop(m, [0, y, z], r, 0.05, aux, { dir: [0, 0, 1], n: far ? 10 : 22, sides: far ? 4 : 6 }); for (let k = 0; k < 4; k++) rod(m, [0, y, z], [r * cos(k * TAU / 4), y + r * sin(k * TAU / 4), z], 0.035, aux, { sides: 5 }); };
const valve = (m, far, shut) => {
  B(m, -0.5, 0.5, -1, 0.25, -0.5, 0.5, CONCRETE, 0.08); turned(m, [0, 0.2, 0], [[0.32, 0], [0.32, 0.12], [0.2, 0.2], [0.2, 0.8], [0.34, 0.9], [0.34, 1.35], [0.2, 1.5], [0, 1.5]], (k) => (k < 2 || k === 4 ? STEEL : COPPER), { sides: far ? 8 : 18 });
  rod(m, [0, 1.2, 0.3], [0, 1.2, 0.62], 0.05, STEEL, { sides: 6 }); wheel(m, 1.2, 0.62, 0.42, far, shut ? DARK : AMBER); gem(m, [0, 1.82, 0], 0.09, 0.12, shut ? 0.935 : AMBER, { sides: 6 });
};
const plates = (m, far) => {
  B(m, -3, 3, -4, 0.5, -0.45, 0.45, CONCRETE, 0.1); B(m, -3, 3, 0.4, 4.8, -0.16, 0.16, PLATE, 0.03); B(m, -3, 3, 4.75, 5, -0.3, 0.3, STEEL, 0.04);
  for (const x of [-2.9, 0, 2.9]) { B(m, x - 0.16, x + 0.16, 0.3, 4.9, -0.34, 0.34, STEEL, 0.04); if (far) continue; for (const y of [1, 2, 3, 4]) for (const s of [-1, 1]) bolt(m, [x, y, s * 0.34], [0, 0, s], 0.05, COPPER); }
  if (far) return; for (const x of [-1.45, 1.45]) for (const s of [-1, 1]) { B(m, x - 1.2, x + 1.2, 2.5, 2.62, s * 0.2 - 0.05, s * 0.2 + 0.05, STEEL, 0.02); B(m, x - 1.1, x + 1.1, 0.7, 2.3, s * 0.17 - 0.03, s * 0.17 + 0.03, x * s > 0 ? 0.2 : DARK, 0.02); } for (let k = 0; k < 7; k++) rod(m, [-2.7 + k * 0.9, 4.95, 0], [-2.7 + k * 0.9, 5.45, 0], 0.045, STEEL, { sides: 4, r1: 0.01 });
};
const beaconArm = (m, y, far, k = 1) => { rod(m, [-1.9 * k, y, 0], [1.9 * k, y, 0], 0.1 * k, STEEL, { sides: 6 }); for (const s of [-1, 1]) { gem(m, [s * 1.9 * k, y - 0.45 * k, 0], 0.3 * k, 0.42 * k, AMBER, { sides: far ? 5 : 8 }); block(m, [s * 1.05 * k, y + 0.5 * k, 0], [0.7 * k, 0.24 * k, 0.05 * k], s > 0 ? COPPER : PLATE, { roll: s * 0.45, bev: 0.02 }); } };
const MAKE = {
  // the tower over the well: a tank on its head, and the beam that lifted the rods
  derrick(m, far) {
    for (const s of [-1, 1]) for (const q of [-1, 1]) B(m, s * 2.6 - 0.7, s * 2.6 + 0.7, -3, 0.5, q * 2.6 - 0.7, q * 2.6 + 0.7, CONCRETE, 0.12);
    lattice(m, 2.6, 2.3, 0.4, 35.5, 8, 0.3, far); turned(m, [0, -1, 0], [[0.75, 0], [0.75, 1.5], [0.5, 1.7], [0.42, 36]], (k) => (k < 2 ? STEEL : COPPER), { sides: far ? 6 : 14 });
    turned(m, [0, 35, 0], [[0, 0], [3.2, 0.7], [4.6, 1.8], [4.6, 9], [4.9, 9.4], [3.5, 11.6], [0.7, 13], [0, 13]], (k) => (k === 3 ? PLATE : k === 4 ? COPPER : STEEL), { sides: far ? 10 : 24 }); rod(m, [0, 47.5, 0], [0, 50.6, 0], 0.12, STEEL, { sides: 5 }); gem(m, [0, 51.2, 0], 0.7, 1, AMBER, { sides: far ? 5 : 8 });
    if (far) return; hoop(m, [0, 38.4, 0], 4.67, 0.11, COPPER, { n: 32 }); hoop(m, [0, 42.4, 0], 4.67, 0.11, COPPER, { n: 32 }); hoop(m, [0, 35.7, 0], 4.9, 0.06, STEEL, { n: 32 }); for (let k = 0; k < 14; k++) { const a = k * TAU / 14; rod(m, [4.9 * cos(a), 34.6, 4.9 * sin(a)], [4.9 * cos(a), 35.7, 4.9 * sin(a)], 0.04, STEEL, { sides: 4 }); } turned(m, [0, 34.5, 0], [[0, 0], [5, 0], [5, 0.14], [0, 0.14]], DARK, { sides: 24 });
    for (let k = 0; k < 62; k++) rod(m, [-0.3, 0.8 + k * 0.54, 2.62 - k * 0.005], [0.3, 0.8 + k * 0.54, 2.62 - k * 0.005], 0.025, STEEL, { sides: 4 }); for (const s of [-0.3, 0.3]) rod(m, [s, 0.4, 2.64], [s, 34.5, 2.3], 0.035, STEEL, { sides: 4 });
  },
  // a boiler on its side, its fire to the front, and the stack
  boiler(m, far) {
    for (const z of [-2.8, 0, 2.6]) B(m, -1.7, 1.7, -3, 0.9, z - 0.4, z + 0.4, CONCRETE, 0.08); turned(m, [0, 2.3, -4], [[0, 0], [1.2, 0.1], [1.9, 0.6], [2, 1.1], [2, 6.4], [1.9, 6.9], [1.3, 7.3], [0, 7.4]], (k) => (k === 3 ? PLATE : STEEL), { sides: far ? 10 : 26, dir: [0, 0, 1] });
    B(m, -0.7, 0.7, 1.2, 2.5, 3.2, 3.5, DARK, 0.05); B(m, -0.5, 0.5, 1.4, 1.75, 3.42, 3.55, AMBER, 0.02); turned(m, [0, 3.8, -2.8], [[0.95, 0], [0.75, 0.6], [0.6, 9.4], [0.85, 9.7], [0.85, 10.1], [0.6, 10.1], [0.5, 8.6]], (k) => (k === 3 ? COPPER : k > 4 ? DARK : STEEL), { sides: far ? 8 : 18 });
    turned(m, [0, 4.2, 0.9], [[0.6, 0], [0.6, 0.55], [0.35, 0.9], [0, 1]], COPPER, { sides: far ? 6 : 14 });
    if (far) return; for (const z of [-2.7, -0.9, 0.9, 2.4]) hoop(m, [0, 2.3, z], 2.04, 0.07, COPPER, { dir: [0, 0, 1], n: 28 }); for (let k = 0; k < 14; k++) { const a = k * TAU / 14; bolt(m, [1.6 * cos(a), 2.3 + 1.6 * sin(a), 3.22], [0, 0, 1], 0.06, COPPER); }
    pipe(m, [[1.9, 2.6, 1.6], [2.5, 2.6, 1.6], [2.6, 1.4, 1.6], [2.6, -0.6, 1.6]], 0.18, COPPER, 9, 4); hoop(m, [0.95, 2.9, 3.35], 0.24, 0.045, STEEL, { dir: [0, 0, 1], n: 14 });
  },
  main(m, far) { pipe(m, [[-3, 0.65, 0], [3, 0.65, 0]], 0.42, PLATE, far ? 7 : 16, 1); for (const x of [-2.9, 0, 2.9]) turned(m, [x - 0.09, 0.65, 0], [[0, 0], [0.55, 0], [0.55, 0.18], [0, 0.18]], COPPER, { sides: far ? 7 : 16, dir: [1, 0, 0] }); for (const x of [-1.6, 1.6]) B(m, x - 0.18, x + 0.18, -2, 0.4, -0.42, 0.42, CONCRETE, 0.05); },
  sump(m, far) { B(m, -1.6, 0.9, -2, 0.35, -0.9, 0.9, CONCRETE, 0.1); pipe(m, [[1.9, 0.65, 0], [0.4, 0.65, 0], [-0.4, 0.4, 0], [-0.5, -1.4, 0]], 0.42, PLATE, far ? 7 : 16, 4); if (!far) { hoop(m, [-0.5, 0.36, 0], 0.62, 0.08, COPPER, { n: 20 }); for (let k = 0; k < 6; k++) bolt(m, [-0.5 + 0.62 * cos(k), 0.42, 0.62 * sin(k)], [0, 1, 0], 0.05, STEEL); } },
  valve: (m, far) => valve(m, far, false), valve_shut: (m, far) => valve(m, far, true),
  // where they slept: iron over a floor of concrete, the doorway open
  hut(m, far) {
    B(m, -3.6, 3.6, -3, 0.1, -2.8, 2.8, CONCRETE, 0.08); for (const s of [-1, 1]) B(m, s * 3.35 - 0.15, s * 3.35 + 0.15, 0.05, 3.35, -2.7, 2.7, PLATE, 0.03); B(m, -3.5, 3.5, 0.05, 3.35, -2.7, -2.4, PLATE, 0.03); for (const s of [-1, 1]) B(m, s > 0 ? 0.9 : -3.5, s > 0 ? 3.5 : -0.9, 0.05, 3.35, 2.4, 2.7, PLATE, 0.03); B(m, -0.95, 0.95, 2.5, 3.35, 2.4, 2.7, STEEL, 0.03);
    B(m, -3.85, 3.85, 3.3, 3.55, -3.05, 3.05, DARK, 0.06); block(m, [0, 3.68, 0], [3.4, 0.14, 1.6], STEEL, { bev: 0.06 }); B(m, -0.9, 0.9, -1.4, -0.2, 2.8, 3.5, CONCRETE, 0.06); if (far) return;
    for (const s of [-1, 1]) { B(m, s * 0.98 - 0.09, s * 0.98 + 0.09, 0.05, 2.6, 2.34, 2.78, STEEL, 0.03); block(m, [s * 2.2, 1.9, 2.72], [0.45, 0.3, 0.04], AMBER, { bev: 0.02 }); for (const y of [1.55, 2.25]) B(m, s * 2.2 - 0.55, s * 2.2 + 0.55, y - 0.05, y + 0.05, 2.68, 2.8, STEEL, 0.02); for (const x of [-3.4, 3.4]) for (const y of [0.5, 1.6, 2.7]) bolt(m, [x, y, s * 2.71], [0, 0, s], 0.05, COPPER); }
    turned(m, [2.4, 3.4, -1.4], [[0.18, 0], [0.18, 1.3], [0.3, 1.4], [0.3, 1.55], [0, 1.6]], DARK, { sides: 10 });
  },
  plates, corner(m, far) { B(m, -1.3, 1.3, -4, 0.8, -1.3, 1.3, CONCRETE, 0.12); B(m, -1.1, 1.1, 0.7, 6.6, -1.1, 1.1, PLATE, 0.06); B(m, -1.4, 1.4, 6.5, 7.2, -1.4, 1.4, STEEL, 0.08); for (const s of [-1, 1]) for (const q of [-1, 1]) { B(m, s * 1.05 - 0.16, s * 1.05 + 0.16, 0.6, 6.6, q * 1.05 - 0.16, q * 1.05 + 0.16, STEEL, 0.03); B(m, s * 1.1 - 0.25, s * 1.1 + 0.25, 7.1, 7.7, q * 1.1 - 0.25, q * 1.1 + 0.25, STEEL, 0.04); } for (const s of [-1, 1]) { B(m, -0.6, 0.6, 4.6, 4.95, s * 1.1 - 0.06, s * 1.1 + 0.06, AMBER, 0.02); B(m, s * 1.1 - 0.06, s * 1.1 + 0.06, 4.6, 4.95, -0.6, 0.6, AMBER, 0.02); } if (!far) for (const s of [-1, 1]) for (const y of [1.6, 3, 5.8]) for (const x of [-0.6, 0, 0.6]) { bolt(m, [x, y, s * 1.1], [0, 0, s], 0.06, COPPER); bolt(m, [s * 1.1, y, x], [s, 0, 0], 0.06, COPPER); } },
  bars(m, far) {
    for (const s of [-1, 1]) { B(m, s > 0 ? 0.04 : -2.95, s > 0 ? 2.95 : -0.04, -0.2, 4.6, -0.14, 0.14, 0.2, 0.03); rod(m, [s * 0.15, 0.3, 0.2], [s * 2.8, 4.3, 0.2], 0.12, STEEL, { sides: 6 }); for (const y of [0.3, 2.3, 4.3]) B(m, s > 0 ? 0.06 : -2.9, s > 0 ? 2.9 : -0.06, y - 0.14, y + 0.14, -0.24, 0.24, STEEL, 0.03); if (!far) for (const y of [0.3, 2.3, 4.3]) for (let k = 0; k < 4; k++) for (const q of [-1, 1]) bolt(m, [s * (0.5 + k * 0.7), y, q * 0.24], [0, 0, q], 0.06, COPPER); }
    B(m, -1.1, 1.1, 1.6, 1.95, 0.2, 0.42, COPPER, 0.04);
  },
  // broken: one leaf hangs by a corner, the other lies in the way in
  bars_down(m) { block(m, [-2.75, 1.9, -0.9], [0.14, 2.2, 1.4], 0.2, { roll: 0.2, bev: 0.03 }); block(m, [1.4, 0.16, -2.6], [1.4, 0.13, 2.2], 0.2, { yaw: 0.35, bev: 0.03 }); rod(m, [0.6, 0.34, -4.2], [2.4, 0.34, -0.8], 0.11, STEEL, { sides: 6 }); block(m, [0.4, 0.12, 1.2], [0.5, 0.1, 0.3], STEEL, { yaw: 0.8, bev: 0.03 }); },
  siding(m, far) {
    block(m, [0, -1.9, 0], [1.7, 1.86, 11.1], DARK, { bev: 0.2 }); const n = far ? 0 : 30; for (let k = 0; k < n; k++) block(m, [rr(-0.03, 0.03), 0, -10.7 + k * 0.738], [1.3, 0.07, 0.13], k % 3 ? DARK : -0.17, { bev: 0.02, yaw: rr(-0.03, 0.03) });
    for (const s of [-0.85, 0.85]) B(m, s - 0.05, s + 0.05, 0.05, 0.2, -11, 11, STEEL, 0.015); for (const z of [-10.8, 10.8]) { B(m, -1.3, 1.3, 0.7, 1.15, z - 0.2, z + 0.2, z > 0 ? AMBER : STEEL, 0.05); for (const s of [-0.85, 0.85]) B(m, s - 0.15, s + 0.15, -0.5, 1, z - 0.18, z + 0.18, STEEL, 0.03); }
  },
  // the tall mast that passed word from one to the next
  mast(m, far) { B(m, -1, 1, -3, 0.5, -1, 1, CONCRETE, 0.12); lattice(m, 0.8, 0.45, 0.4, 41, 13, 0.13, far); rod(m, [0, 40.5, 0], [0, 45, 0], 0.13, STEEL, { sides: 6 }); gem(m, [0, 45.6, 0], 0.7, 1, AMBER, { sides: far ? 5 : 8 }); for (const y of [21, 31, 41]) beaconArm(m, y, far, 1.9); if (!far) { B(m, -0.45, 0.45, 0.5, 1.7, 0.75, 1.15, STEEL, 0.05); rod(m, [0, 1.3, 1.15], [0.32, 1.95, 1.35], 0.05, COPPER, { sides: 6 }); gem(m, [0.34, 2, 1.36], 0.08, 0.1, AMBER, { sides: 6 }); } },
  mast_down(m, far) {
    B(m, -1, 1, -3, 0.5, -1, 1, CONCRETE, 0.12); lattice(m, 0.75, 0.68, 0.4, 3.4, 1, 0.1, far); // and the rest of it across the yard
    const t = new Mesh(); lattice(t, 0.62, 0.36, 0, 15, 6, 0.09, far); beaconArm(t, 11, far); fold(m, t, PI / 2 + 0.15, [0, 2.9, 0.8]);
  },
};
// one mesh laid into another, tipped over towards +z by a and set at p
function fold(m, t, a, p) {
  const c = cos(a), s = sin(a), n = m.p.length / 3;
  for (let k = 0; k < t.p.length; k += 3) m.v(t.p[k] + p[0], t.p[k + 1] * c - t.p[k + 2] * s + p[1], t.p[k + 1] * s + t.p[k + 2] * c + p[2], t.aux[k / 3]);
  for (const i of t.i) m.i.push(i + n);
}
const OF_CITY = ['bunk', 'crates', 'lamp', 'barrier', 'beacon', 'won'], OF_ROAD = ['crane', 'wagon'];
export const OUTPOST_KINDS = [...Object.keys(MAKE), ...OF_CITY, ...OF_ROAD];
export function meshOutpost(kind, far) { if (OF_CITY.includes(kind)) return meshCity(kind, far); if (OF_ROAD.includes(kind)) return meshRoad(kind, far); rseed(7300 + OUTPOST_KINDS.indexOf(kind) * 19); rr(0, 1); const m = new Mesh(); MAKE[kind](m, far); return m; }
export const FINE = { derrick: 110, mast: 110, crane: 90, boiler: 90, hut: 70, plates: 70, corner: 70, bars: 70, siding: 60, wagon: 60, main: 55, sump: 55, valve: 55, valve_shut: 55, bunk: 40, crates: 50, barrier: 50 };
export const SEEN = { derrick: 1500, mast: 1500, crane: 1300, boiler: 1000, hut: 700, plates: 900, corner: 900, bars: 900, siding: 400, wagon: 500, main: 320, sump: 260, valve: 200, bunk: 60, crates: 260, lamp: 420, barrier: 260, beacon: 420 };
