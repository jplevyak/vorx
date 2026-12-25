// ============================================================================
// the meshes of the west's old road: seven doorways, each more closed than the last, and what stands between them. roadmesh.js takes them in with the others
// ============================================================================
import { PI, TAU, cos, rr, sin } from '../engine/math.js';
import { BRONZE, DRY, GLOW, ROUGH, RUNE } from './masonry.js';
import { block, gem, hoop, pipe, plate, rod, turned } from './shapes.js';
import { UNDER, letters, skull } from './cryptmesh.js';
import { AJAR, STEP } from './roads.js';

const GLASS = 0.1, L = STEP / 2 + 0.04;
const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.06) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
const kerb = (m, s, z0, z1) => B(m, s * 2.35 - 0.22, s * 2.35 + 0.22, -0.8, 0.22, z0, z1, GLASS, 0.06);
const flagged = (m, far, gone, lean) => { if (far && !lean) { B(m, -2.1, 2.1, -0.6, 0.06, -L, L, DRY, 0.03); return; } for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { if (gone && rr(0, 1) < gone) continue; block(m, [-1.6 + i * 1.07 + rr(-0.03, 0.03), -0.1 + rr(-0.02, 0.01), -L + (j + 0.5) * 2 * L / 5], [0.5, 0.15, 0.57], (i * 3 + j) % 7 ? DRY : ROUGH, { bev: 0.04, yaw: lean ? rr(-0.3, 0.3) : 0, tilt: rr(-lean, lean), roll: rr(-lean, lean) }); } };
const hood = (m, far) => {
  const N = far ? 8 : 18; B(m, -1.1, 1.1, -1.5, 0.7, -1, 1, GLASS, 0.1); B(m, -0.95, 0.95, 0.7, 0.95, -0.85, 0.85, DRY, 0.05);
  turned(m, [0, 0.9, 0], [[0.8, 0], [0.72, 0.3], [0.56, 1.5], [0.5, 2.5], [0.62, 3], [0.4, 3.4], [0.36, 3.7], [0.3, 4], [0.12, 4.25], [0, 4.28]], ROUGH, { sides: N, smooth: true }); if (far) return;
  turned(m, [0, 4.5, 0.2], [[0, -0.3], [0.24, -0.24], [0.27, 0], [0.18, 0.24], [0, 0.3]], GLASS, { sides: 12 }); // nothing in the hood
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2; pipe(m, [[0.52 * cos(a), 3.6, 0.52 * sin(a)], [0.52 * cos(a), 2.6, 0.5 * sin(a)], [0.74 * cos(a + 0.05), 1.1, 0.74 * sin(a + 0.05)]], 0.06, ROUGH, 5, 3); } for (const s of [-1, 1]) pipe(m, [[s * 0.55, 3.5, 0.1], [s * 0.62, 2.9, 0.42], [s * 0.1, 2.7, 0.66]], 0.13, ROUGH, 7, 4);
};
const frame = (m, far, n) => {
  for (const s of [-1, 1]) {
    B(m, s * 2.9 - 0.7, s * 2.9 + 0.7, -2, 6, -0.75, 0.75, DRY, 0.12); B(m, s * 2.9 - 0.85, s * 2.9 + 0.85, -2, 0.8, -0.95, 0.95, GLASS, 0.1); B(m, s * 2.9 - 0.8, s * 2.9 + 0.8, 5.2, 5.6, -0.85, 0.85, GLASS, 0.06);
    if (!far) for (const z of [-1, 1]) for (let k = 0; k < 4; k++) letters(m, s * 2.9 - 0.4, s * 2.9 + 0.4, 1.6 + k * 0.95, z * 0.77, z, 0.6, 1);
  }
  if (far) { B(m, -3.6, 3.6, 5.9, 7.2, -0.8, 0.8, GLASS, 0.2); } else for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * PI; block(m, [2.9 * cos(a), 5.9 + 1.5 * sin(a), 0], [0.62, 0.62, 0.8], k === 3 ? BRONZE : GLASS, { roll: a - PI / 2, bev: 0.09 }); }
  for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.42; gem(m, [x, 8.35 - 0.05 * (k - (n - 1) / 2) ** 2, 0], 0.11, 0.24, RUNE, { sides: 5 }); } // its number
};
const leaf = (m, far, s, a) => { // hung at the jamb on side s, open by a; it swings towards the city
  const P = (d, y, t) => [s * (2.2 - d * cos(a)) + t * sin(a), y, d * sin(a) + t * cos(a) * s], put = (d0, d1, y0, y1, h, aux) => block(m, P((d0 + d1) / 2, (y0 + y1) / 2, 0), [(d1 - d0) / 2, (y1 - y0) / 2, h], aux, { yaw: s * a, bev: 0.04 });
  put(0.02, 2.17, 0.05, 5.85, 0.13, GLASS); for (const y of [0.5, 2.9, 5.3]) put(0.05, 2.12, y - 0.12, y + 0.12, 0.17, BRONZE); if (far) return; for (const y of [1.4, 3.8]) put(0.5, 1.7, y, y + 0.7, 0.16, ROUGH); const h = P(1.85, 2.4, 0.24); hoop(m, h, 0.16, 0.035, BRONZE, { dir: [sin(a), 0, cos(a)], n: 12 });
};
const door = (n) => (m, far) => {
  frame(m, far, n); const [l, r] = AJAR[n - 1];
  if (l === null) { if (!far) for (const s of [-1, 1]) block(m, [s * 1.9 + 0.4, 0.05, 3.4 + s], [1.05, 0.13, 2.7], GLASS, { yaw: s * 0.5 + 0.2, roll: 0.05 * s, bev: 0.05 }); return; } // off its hinges and lying in the grass
  leaf(m, far, -1, l); leaf(m, far, 1, r);
  if (n === 4 && !far) for (let k = 0; k < 9; k++) hoop(m, [-1.4 + k * 0.32, 2.6 - 0.75 * (1 - ((k - 4) / 4) ** 2), -0.35], 0.17, 0.04, BRONZE, { dir: k & 1 ? [0, 1, 0.3] : [0, 0.3, 1], n: 10 });
  if (n > 5) for (const y of n > 6 ? [1.1, 2.4, 3.7, 5] : [2.4]) B(m, -2.6, 2.6, y - 0.17, y + 0.17, -0.5, -0.22, BRONZE, 0.05);
  if (n > 6) { for (const z of [-1, 1]) turned(m, [0, 3.05, z * 0.45], [[0, 0], [0.95, 0], [0.95, 0.1], [0.65, 0.14], [0, 0.08]], (k) => (k < 3 ? BRONZE : RUNE), { sides: far ? 10 : 24, dir: [0, 0, z] }); if (!far) for (const y of [0.6, 1.75, 4.35, 5.4]) letters(m, -1.9, 1.9, y, -0.24, -1, 0.5, 9); }
};
export const DOORS = {
  flags(m, far) { flagged(m, far, 0, 0); for (const s of [-1, 1]) kerb(m, s, -L, L); },
  sunk(m, far) { flagged(m, far, 0.25, 0.14); kerb(m, 1, -L, 0.6); block(m, [-2.6, 0, 0.8], [0.22, 0.4, 1.5], GLASS, { yaw: 0.25, roll: 0.3, bev: 0.06 }); },
  sparse(m, far) { flagged(m, far, 0.55, 0.03); kerb(m, -1, -1.4, L); },
  slab(m, far) { B(m, -2, 2, -0.5, 0.06, -L, L, GLASS, 0.08); for (const z of [-2.1, 2.1]) B(m, -1.5, 1.5, -4.5, -0.4, z - 0.4, z + 0.4, DRY, 0.1); if (!far) for (const s of [-1, 1]) B(m, s * 1.7 - 0.06, s * 1.7 + 0.06, 0.04, 0.09, -L, L, BRONZE, 0.01); },
  ...Object.fromEntries(AJAR.map((_, i) => [`door${i + 1}`, door(i + 1)])),
  darklamp: UNDER.soullamp, heldlamp: UNDER.soullamp, heldlamp_lit: UNDER.soullamp_lit, tombs: UNDER.graves,
  hooded: hood,
  needle(m, far) { B(m, -1.1, 1.1, -1, 0.9, 5.4, 7.6, DRY, 0.1); turned(m, [0, 0.62, 5], [[0, 0], [1.05, 0], [0.95, 4.6], [0, 4.6]], GLASS, { sides: 4, dir: [0, 0, -1], phase: PI / 4, flat: true }); turned(m, [0.35, 0.42, -0.4], [[0, 0], [0.92, 0.1], [0.72, 5], [0, 6]], GLASS, { sides: 4, dir: [0.12, -0.03, -1], phase: PI / 4, flat: true }); if (!far) { for (let k = 0; k < 5; k++) block(m, [rr(-1.3, 1.5), 0.05, rr(-0.8, 0.6)], [rr(0.1, 0.3), 0.12, rr(0.1, 0.25)], GLASS, { yaw: rr(0, 3), tilt: 0.3, bev: 0.04 }); for (let k = 0; k < 4; k++) hoop(m, [0, 0.62, 4.2 - k * 1.05], 1, 0.035, RUNE, { dir: [0, 0, 1], n: 4 }); } },
  // seven stones that hold seven demons; one is cracked, and there the ground is burnt
  wards(m, far) {
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, x = 4.2 * cos(a), z = 4.2 * sin(a), y = -a + PI / 2; if (k === 2) { block(m, [x, 0.4, z], [0.55, 0.9, 0.26], ROUGH, { yaw: y, roll: 0.2, bev: 0.08 }); block(m, [x * 1.3, 0.12, z * 1.3], [0.5, 0.2, 0.7], ROUGH, { yaw: y + 0.5, tilt: 0.2, bev: 0.08 }); } else { block(m, [x, 0.9, z], [0.55, 1.7, 0.28], k & 1 ? ROUGH : GLASS, { yaw: y, bev: 0.09 }); if (!far) block(m, [x * 0.93, 1.7, z * 0.93], [0.1, 0.42, 0.03], GLOW, { yaw: y, bev: 0.01 }); } }
    hoop(m, [0, 0.03, 0], 3.2, 0.07, BRONZE, { n: far ? 14 : 42, sides: 4 }); if (far) return; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, b = (k + 3) / 7 * TAU; rod(m, [3.2 * cos(a), 0.04, 3.2 * sin(a)], [3.2 * cos(b), 0.04, 3.2 * sin(b)], 0.035, RUNE, { sides: 4 }); } for (let k = 0; k < 6; k++) { const a = 2 / 7 * TAU + rr(-0.25, 0.25), d = rr(2.6, 6); block(m, [d * cos(a), 0, d * sin(a)], [rr(0.3, 0.6), 0.05, rr(0.3, 0.6)], GLASS, { yaw: rr(0, 3), bev: 0.03 }); }
  },
  // the master's reading bench. His spectacles are on it, where he will have looked last
  bench(m, far) {
    for (const s of [-1, 1]) B(m, s * 1.1 - 0.16, s * 1.1 + 0.16, -0.8, 0.5, -0.3, 0.3, DRY, 0.05); B(m, -1.5, 1.5, 0.5, 0.66, -0.4, 0.4, DRY, 0.05); turned(m, [0, -0.8, 1.35], [[0.34, 0], [0.34, 0.95], [0.12, 1.1], [0.1, 1.7], [0.3, 1.82]], (k) => (k < 2 ? DRY : BRONZE), { sides: far ? 6 : 12 }); block(m, [0, 1.08, 1.35], [0.52, 0.035, 0.36], BRONZE, { tilt: 0.4, bev: 0.02 }); if (far) return;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) block(m, [s * 0.22, 1.13 + k * 0.013, 1.35], [0.2 - k * 0.012, 0.012, 0.27], DRY, { tilt: 0.4, roll: s * (0.1 + k * 0.05), bev: 0.004 }); for (const s of [-1, 1]) { hoop(m, [s * 0.1 + 0.75, 0.69, 0.05], 0.075, 0.011, BRONZE, { n: 16, sides: 5 }); rod(m, [s * 0.175 + 0.75, 0.69, 0.05], [s * 0.15 + 0.75, 0.69, 0.28], 0.008, BRONZE, { sides: 4 }); } rod(m, [0.725, 0.69, 0.05], [0.775, 0.69, 0.05], 0.009, BRONZE, { sides: 4 });
    for (const [x, y, z] of [[-0.9, 0.67, 0.1], [-0.7, 0.67, -0.15], [0.2, 1.24, 1.5]]) for (const s of [-1, 1]) plate(m, [[0, 0], [0.09, 0.05], [0.07, -0.05]], 0.004, (a, b, t) => [x + s * a, y + 0.01 + a * 0.3 + t, z + b], ROUGH);
  },
  // Nim's house, with a letter on the step
  house(m, far) {
    const h = [1.9, 3.3, 2.5]; B(m, -3, 3, -1.5, 0.1, -2.5, 2.5, DRY, 0.05); B(m, -3, -2.5, 0, h[1], -2.5, 2.5, ROUGH, 0.12); B(m, 2.5, 3, 0, h[0], -2.5, 2.5, ROUGH, 0.12); B(m, -3, 3, 0, h[2], -2.5, -2, ROUGH, 0.12); B(m, -3, -0.6, 0, h[1], 2, 2.5, ROUGH, 0.12); B(m, 0.6, 3, 0, h[0], 2, 2.5, ROUGH, 0.12); B(m, -0.8, 0.8, 2.4, 2.75, 1.95, 2.55, GLASS, 0.06); block(m, [0.35, 1.2, 1.6], [0.62, 1.15, 0.07], BRONZE, { yaw: 0.9, bev: 0.03 }); B(m, -0.9, 0.9, -0.8, 0.24, 2.5, 3.3, DRY, 0.05);
    for (let k = 0; k < 4; k++) rod(m, [-2.7, h[1], -2 + k * 1.2], [2.7 - k * 0.9, 1.9 + k * 0.45, -2 + k * 1.2], 0.09, DRY, { sides: 6 }); B(m, -2.4, -1.3, 0, 1.6, -2, -1.4, DRY, 0.08); B(m, -2.2, -1.5, 0.2, 0.9, -1.45, -1.35, GLASS, 0.02); if (far) return;
    B(m, 1.1, 2.2, 0.1, 0.85, -1.6, -0.9, BRONZE, 0.05); block(m, [0.3, 0.255, 2.95], [0.19, 0.008, 0.12], -0.95, { yaw: 0.4, bev: 0.003 }); gem(m, [0.3, 0.268, 2.95], 0.035, 0.01, GLOW, { sides: 8 }); for (let k = 0; k < 4; k++) block(m, [rr(-1.4, 2.2), 0.15, rr(-1, 1.4)], [0.2, 0.05, 0.14], k & 1 ? BRONZE : ROUGH, { yaw: rr(0, 3), bev: 0.02 }); skull(m, -1.8, 1.9, -1.7, 0.4);
  },
};
