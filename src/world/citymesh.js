// ============================================================================
// the meshes of the capitals' parts (cities.js says where they stand, and what of them is solid), each for near by and for a distance
// ============================================================================
import { Mesh, PI, TAU, cos, mix, rr, rseed, sin } from '../engine/math.js';
import { AMBER, CERAMIC, CONCRETE, COPPER, DARK, PLATE, SCREEN, STEEL } from './masonry.js';
import { block, bolt, corrugated, gem, hoop, pipe, rod, turned } from './shapes.js';
import { WALK } from './cities.js';

const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.06) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
// rows of slit windows on a face at z, looking along s
const slits = (m, x0, x1, y, z, s, n, h = 0.5, w = 0.16) => { for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + 0.5) / n); block(m, [x, y, z], [w + 0.12, h + 0.12, 0.09], STEEL, { bev: 0.03 }); block(m, [x, y, z + s * 0.07], [w, h, 0.06], AMBER, { bev: 0.01 }); } };

const wallBody = (m, far, hole) => {
  if (hole) { B(m, -6, -1.5, -3, 4, -4, 4, CONCRETE); B(m, 1.5, 6, -3, 4, -4, 4, CONCRETE); B(m, -1.5, 1.5, 2.6, 4, -4, 4, CONCRETE); B(m, -6, 6, 4, WALK, -3.8, 3.8, PLATE); }
  else { B(m, -6, 6, -3, 4, -4, 4, CONCRETE); B(m, -6, 6, 4, WALK, -3.8, 3.8, PLATE); }
  B(m, -6, 6, WALK, 15.5, 3.2, 4, STEEL); B(m, -6, 6, WALK - 0.9, WALK, -4, 4, STEEL);
  if (far) return;
  for (const x of [-5.4, 0, 5.4]) for (const s of [-1, 1]) if (!hole || x) { block(m, [x, 7, s * 4.05], [0.42, 7, 0.35], STEEL, { bev: 0.08 }); block(m, [x, 1.2, s * 4.3], [0.62, 1.7, 0.6], CONCRETE, { bev: 0.15 }); }
  for (const s of [-1, 1]) for (const x of [-2.7, 2.7]) {
    for (const y of [6, 8.6, 11.2]) B(m, x - 2.1, x + 2.1, y - 1.15, y + 1.15, s > 0 ? 3.78 : -3.96, s > 0 ? 3.96 : -3.78, y === 8.6 ? 0.2 : PLATE, 0.05);
    for (const u of [-1.9, 1.9]) for (const y of [5.1, 7.7, 10.3, 12.1]) bolt(m, [x + u, y, s * 3.97], [0, 0, s], 0.07, COPPER);
  }
  slits(m, -5, 5, 12.4, 3.95, 1, 2, 0.32, 0.5); for (const x of [-3, 3]) { B(m, x - 1.1, x + 1.1, 15.5, 16.2, 3.25, 3.95, STEEL); }
  pipe(m, [[-6, 4.6, -4.15], [6, 4.6, -4.15]], 0.16, COPPER, 7, 1);
};
// inside the keep: the rocket on its stand, piers, a gallery of light and the ribs of the vault
function silo(m) {
  turned(m, [0, -0.1, 0], [[0, 0], [8.2, 0], [8.2, 0.22], [6.6, 0.3], [6.4, 0.16], [0, 0.16]], (k) => (k === 2 ? AMBER : DARK), { sides: 32 });
  turned(m, [0, 2.4, 0], [[2.6, -1.6], [3.4, -1.2], [2.2, 0], [4.4, 0.6], [4.4, 17], [3.7, 20.4], [2.2, 23.6], [0, 25.6]], (k) => (k < 2 ? DARK : k === 4 ? STEEL : k === 3 ? CERAMIC : COPPER), { sides: 28 });
  for (const y of [6, 11.5, 17]) hoop(m, [0, y, 0], 4.45, 0.14, y === 11.5 ? AMBER : STEEL, { n: 28 });
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; block(m, [5.1 * cos(a), 4.2, 5.1 * sin(a)], [1.3, 2.6, 0.16], STEEL, { yaw: -a, bev: 0.08 }); rod(m, [6.8 * cos(a), 0, 6.8 * sin(a)], [4.4 * cos(a), 9, 4.4 * sin(a)], 0.22, COPPER, { sides: 8 }); }
  for (const x of [-15, 15]) for (const z of [-15, 15]) { B(m, x - 1.7, x + 1.7, -0.5, 30, z - 1.7, z + 1.7, CONCRETE, 0.25); for (const y of [2.2, 7, 14, 21]) { B(m, x - 1.85, x + 1.85, y - 0.12, y + 0.12, z - 1.85, z + 1.85, STEEL, 0.04); } for (const s of [-1, 1]) { B(m, x - 0.25, x + 0.25, 3.4, 5.6, z + s * 1.72 - 0.05, z + s * 1.72 + 0.05, AMBER, 0.02); B(m, x + s * 1.72 - 0.05, x + s * 1.72 + 0.05, 3.4, 5.6, z - 0.25, z + 0.25, AMBER, 0.02); } }
  for (const s of [-1, 1]) for (const y of [9, 18]) { B(m, s * 23.9 - 0.15, s * 23.9 + 0.15, y, y + 0.35, -23, 23, AMBER, 0.03); B(m, -23, 23, y, y + 0.35, s * 23.9 - 0.15, s * 23.9 + 0.15, y > 10 || s < 0 ? AMBER : STEEL, 0.03); }
  for (let k = -3; k <= 3; k++) { B(m, k * 7 - 0.4, k * 7 + 0.4, 29, 30, -24, 24, STEEL, 0.08); for (const s of [-1, 1]) { B(m, s * 23.6 - 0.4, s * 23.6 + 0.4, 0, 30, k * 7 - 0.4, k * 7 + 0.4, STEEL, 0.08); } }
  for (const s of [-1, 1]) for (const [y, r] of [[4.4, 0.35], [5.4, 0.25]]) pipe(m, [[s * 23, y, -22], [s * 23, y, 22]], r, COPPER, 9, 1);
  for (let i = -4; i <= 4; i++) { B(m, i * 5.3 - 0.05, i * 5.3 + 0.05, 0.05, 0.075, -24, 24, STEEL, 0.005); B(m, -24, 24, 0.05, 0.075, i * 5.3 - 0.05, i * 5.3 + 0.05, STEEL, 0.005); }
}
// a furnace, a breaker or a vent, as it is while it works and after
const furnace = (m, far, hot) => { B(m, -2.6, 2.6, -1, 3.6, -2.6, 2.6, CONCRETE, 0.2); turned(m, [0, 3.6, 0], [[2.4, 0], [2, 1], [1, 1.6], [0.9, 7], [1.2, 7.3], [1.2, 8], [0.7, 8]], STEEL, { sides: far ? 8 : 18 }); B(m, -1.5, 1.5, 0.6, 2.9, 2.45, 2.75, STEEL, 0.06); B(m, -1.2, 1.2, 0.85, 2.6, 2.7, 2.8, hot ? AMBER : DARK, 0.02); if (far) return; for (let i = -2; i <= 2; i++) B(m, i * 0.5 - 0.05, i * 0.5 + 0.05, 0.8, 2.65, 2.78, 2.88, DARK, 0.01); for (const y of [0.2, 3.3]) B(m, -2.75, 2.75, y - 0.14, y + 0.14, -2.75, 2.75, STEEL, 0.05); hoop(m, [2, 1.7, 2.8], 0.36, 0.05, COPPER, { dir: [0, 0, 1], n: 16 }); rod(m, [2, 1.7, 2.6], [2, 1.7, 2.85], 0.08, COPPER, { sides: 8 }); };
const breaker = (m, far, live) => { B(m, -1.3, 1.3, -1, 2.9, -0.6, 0.6, 0.2, 0.08); B(m, -1.1, 1.1, 0.4, 2.6, 0.56, 0.66, DARK, 0.03); for (const x of [-0.7, 0.7]) { B(m, x - 0.16, x + 0.16, 1.9, 2.3, 0.64, 0.74, live ? SCREEN : DARK, 0.02); turned(m, [x, 2.9, 0], [[0.12, 0], [0.2, 0.1], [0.12, 0.2], [0.2, 0.3], [0.12, 0.4], [0.2, 0.5], [0.06, 0.7]], live ? AMBER : CERAMIC, { sides: 10 }); } const y = live ? 1.75 : 0.75; rod(m, [0, 1.25, 0.66], [0, y, 1.1], 0.06, COPPER, { sides: 8 }); rod(m, [-0.25, y, 1.1], [0.25, y, 1.1], 0.07, live ? AMBER : STEEL, { sides: 8 }); };
const MAKE = {
  slab(m, far) {
    if (far) { B(m, -12, 12, -1.2, 0.06, -12, 12, CONCRETE, 0.02); return; }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) B(m, -12 + i * 6 + 0.03, -6 + i * 6 - 0.03, -0.5, 0.06 - ((i * 5 + j * 3) % 4) * 0.006, -12 + j * 6 + 0.03, -6 + j * 6 - 0.03, (i + j * 2) % 5 ? CONCRETE : -0.17, 0.03);
    B(m, -12, 12, -1.2, 0.0, -12, 12, DARK, 0.02); B(m, -0.5, 0.5, 0.0, 0.075, 5.2, 6.8, STEEL, 0.02);
  },
  wall: (m, far) => wallBody(m, far, false),
  drain(m, far) { wallBody(m, far, true); if (far) return; for (const s of [-1, 1]) { B(m, -1.75, -1.5, -0.5, 2.8, s * 4 - 0.15, s * 4 + 0.15, STEEL); B(m, 1.5, 1.75, -0.5, 2.8, s * 4 - 0.15, s * 4 + 0.15, STEEL); B(m, -1.75, 1.75, 2.6, 2.9, s * 4 - 0.15, s * 4 + 0.15, STEEL); } rod(m, [-1.1, 0.1, 4], [-1.1, 1.7, 4.2], 0.05, STEEL, { sides: 6 }); rod(m, [1.0, 1.1, 4.1], [1.1, 2.6, 4], 0.05, STEEL, { sides: 6 }); },
  tower(m, far) {
    B(m, -8, 8, -3, 6, -8, 8, CONCRETE, 0.3); B(m, -7.4, 7.4, 6, 22, -7.4, 7.4, PLATE, 0.2); B(m, -8, 8, 22, 24.4, -8, 8, STEEL, 0.2); B(m, -6.2, 6.2, 24.4, 26, -6.2, 6.2, DARK, 0.2);
    for (const s of [-1, 1]) { rod(m, [s * 0.9, 27.2, 2], [s * 0.9, 27.9, 9.5], 0.32, STEEL, { sides: far ? 6 : 12 }); } turned(m, [0, 26, 0], [[3.4, 0], [3.4, 1], [2.4, 2.4], [0, 2.6]], STEEL, { sides: far ? 8 : 18 });
    if (far) { for (const s of [-1, 1]) { B(m, -5, 5, 18.6, 19.2, s * 7.45 - 0.05, s * 7.45 + 0.05, AMBER, 0.01); B(m, s * 7.45 - 0.05, s * 7.45 + 0.05, 18.6, 19.2, -5, 5, AMBER, 0.01); } return; }
    for (const a of [-1, 1]) for (const b of [-1, 1]) B(m, a * 7.5 - 0.6, a * 7.5 + 0.6, 5, 23, b * 7.5 - 0.6, b * 7.5 + 0.6, STEEL, 0.1);
    for (const y of [10.5, 16]) B(m, -7.6, 7.6, y - 0.25, y + 0.25, -7.6, 7.6, STEEL);
    for (const s of [-1, 1]) { slits(m, -6, 6, 19, s * 7.4, s, 5, 0.7, 0.3); slits(m, -6, 6, 13.4, s * 7.4, s, 3, 0.6, 0.2); for (const y of [13.4, 19]) for (let i = -2; i <= 2; i++) B(m, s * 7.45 - 0.08, s * 7.45 + 0.08, y - 0.6, y + 0.6, i * 2.4 - 0.25, i * 2.4 + 0.25, AMBER, 0.02); }
  },
  gate(m, far) {
    for (const s of [-1, 1]) {
      B(m, s > 0 ? 5 : -18, s > 0 ? 18 : -5, -3, WALK, -8, 8, CONCRETE, 0.25); B(m, s > 0 ? 9 : -18, s > 0 ? 18 : -9, WALK, 25, -2, 8, PLATE, 0.2); B(m, s > 0 ? 8.6 : -18.4, s > 0 ? 18.4 : -8.6, 22, 23.4, -2.4, 8.4, STEEL, 0.15);
      gem(m, [s * 13.5, 27, 3], 1.1, 1.8, AMBER, { sides: 8 }); B(m, s * 13.5 - 1.6, s * 13.5 + 1.6, 25, 25.6, 1.4, 4.6, DARK);
      if (!far) { slits(m, s * 13.5 - 3.6, s * 13.5 + 3.6, 18.5, 8, 1, 3, 1, 0.3); for (const z of [-7, 0, 7]) B(m, s * 5 - 0.35, s * 5 + 0.35, -1, 9, z - 0.6, z + 0.6, STEEL, 0.08); for (const x of [7, 11.5, 16]) block(m, [s * x, 6, 8.1], [0.6, 8, 0.5], STEEL, { bev: 0.12 }); for (let i = 0; i < 6; i++) B(m, s * (5.4 + i * 0.75) - 0.2, s * (5.4 + i * 0.75) + 0.2, 9.2, 10.2, 8, 8.12, i & 1 ? DARK : AMBER, 0.02); }
    }
    B(m, -5, 5, 9, WALK, -8, 8, PLATE, 0.15); B(m, -9, 9, WALK, 15.5, 7.2, 8, STEEL); B(m, -5.3, 5.3, 8.5, 9.4, 7.7, 8.4, STEEL);
    if (far) return;
    turned(m, [0, 12, 8], [[0, 0], [1.7, 0], [1.7, 0.25], [1.25, 0.3], [1.2, 0.1], [0, 0.1]], COPPER, { sides: 24, dir: [0, 0, 1] }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; block(m, [1.95 * cos(a), 12 + 1.95 * sin(a), 8.12], [0.3, 0.3, 0.12], COPPER, { roll: a, bev: 0.04 }); } // the cogwheel of the Dominion
    B(m, -0.5, 0.5, 11.3, 13, 8.1, 8.4, AMBER, 0.05);
  },
  bars(m, far) {
    const n = far ? 6 : 11; for (let i = 0; i < n; i++) { const x = mix(-4.7, 4.7, i / (n - 1)); B(m, x - 0.16, x + 0.16, -0.05, 9, -0.16, 0.16, STEEL, 0.04); if (!far) turned(m, [x, -0.05, 0], [[0, -0.02], [0.16, 0.3]], DARK, { sides: 6 }); }
    for (const y of [1, 3, 5, 7, 8.8]) B(m, -5, 5, y - 0.2, y + 0.2, -0.22, 0.22, y === 5 ? AMBER : STEEL, 0.05);
  },
  stair(m, far) {
    const n = far ? 10 : 56; for (let i = 0; i < n; i++) B(m, -2, 2, Math.max(-0.4, (i * WALK) / n - 1.6), ((i + 1) * WALK) / n, -16 + (i * 28) / n, -16 + ((i + 1) * 28) / n + 0.02, i & 1 ? CONCRETE : -0.15, 0.03);
    B(m, -2, 2, -1, WALK, 12, 16, CONCRETE); if (far) return;
    for (const k of [0.3, 0.55, 0.8]) B(m, -1.7, 1.7, -1, WALK * k - 1, -16 + 28 * k - 0.6, -16 + 28 * k + 0.6, CONCRETE, 0.1);
    for (let i = 0; i <= 9; i++) { const t = i / 9; rod(m, [-1.9, t * WALK, -16 + t * 28], [-1.9, t * WALK + 1.05, -16 + t * 28], 0.05, STEEL, { sides: 6 }); } rod(m, [-1.9, 1.05, -16], [-1.9, WALK + 1.05, 12], 0.05, STEEL, { sides: 6 });
  },
  barrack(m, far) {
    B(m, -13, 13, -2, 1.1, -6, 6, CONCRETE, 0.1); B(m, -12.8, 12.8, 1.1, 5.9, -5.8, 5.8, PLATE, 0.08); B(m, -13.2, 13.2, 5.9, 6.4, -6.2, 6.2, STEEL, 0.08); B(m, -13, 13, 6.4, 8, -3, 3, DARK, 0.15);
    if (far) { B(m, -11, 11, 3.2, 4, 5.8, 5.86, AMBER, 0.01); return; }
    for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) if (i % 4 !== 1 || s < 0) { const x = mix(-11.5, 11.5, i / 7); B(m, x - 0.8, x + 0.8, 2.9, 4.4, s * 5.8 - 0.1, s * 5.8 + 0.1, STEEL); B(m, x - 0.62, x + 0.62, 3.05, 4.25, s * 5.8 - 0.14, s * 5.8 + 0.14, (i * 7 + (s > 0 ? 1 : 3)) % 3 ? AMBER : DARK, 0.02); } for (let i = 0; i <= 6; i++) B(m, -13 + i * 4.333 - 0.18, -13 + i * 4.333 + 0.18, 1, 6, s * 5.95 - 0.15, s * 5.95 + 0.15, STEEL); B(m, s * 12.9 - 0.12, s * 12.9 + 0.12, 2.6, 4.6, -1.6, 1.6, STEEL); }
    for (const x of [-8.2, 4.9]) { B(m, x - 1, x + 1, 0, 2.8, 5.85, 6.05, STEEL); B(m, x - 0.8, x + 0.8, 0.05, 2.6, 5.98, 6.12, DARK); B(m, x - 1.3, x + 1.3, 2.9, 3.1, 5.8, 7, STEEL); }
    for (const x of [-9, 0.5, 9]) { turned(m, [x, 8, 0.6], [[0.42, 0], [0.42, 1.3], [0.62, 1.4], [0.62, 1.7], [0, 1.9]], STEEL, { sides: 10 }); B(m, x + 1.4, x + 3.2, 8, 9, -1.4, 0.8, 0.2); }
    pipe(m, [[-12, 6.4, 5.4], [-12, 7, 4.4], [12, 7, 4.4], [12, 6.4, 5.4]], 0.14, COPPER, 6, 2);
  },
  hall(m, far) {
    B(m, -22, 22, -2, 3, -13, 13, CONCRETE, 0.15); B(m, -21.7, 21.7, 3, 13, -12.7, 12.7, PLATE, 0.1); B(m, -22, 22, 12.6, 13.4, -13, 13, STEEL, 0.1);
    for (let i = 0; i < 4; i++) { const x = -22 + i * 11; for (let k = 0; k < (far ? 2 : 5); k++) { const n = far ? 2 : 5; B(m, x + 0.4 + (k * 10) / n, x + 10.8, 13.4 + (k * 3.6) / n, 13.4 + ((k + 1) * 3.6) / n, -12.6, 12.6, k & 1 ? DARK : STEEL, 0.03); } B(m, x + 10.7, x + 10.95, 13.8, 16.6, -12, 12, AMBER, 0.02); } // roof lights
    turned(m, [16, 13, -7], [[3, 0], [3, 3], [2.3, 5], [1.9, 24], [2.3, 24.6], [2.3, 27], [1.7, 27], [1.6, 24], [0, 24]], (k) => (k === 0 || k > 3 ? STEEL : CONCRETE), { sides: far ? 9 : 20 }); hoop(m, [16, 38.4, -7], 2.36, 0.18, AMBER, { n: far ? 9 : 22, sides: 4 });
    if (far) return;
    for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) B(m, -22 + i * 5.5 - 0.3, -22 + i * 5.5 + 0.3, 0, 13, s * 12.95 - 0.3, s * 12.95 + 0.3, STEEL); for (let i = 0; i < 8; i++) if (i !== 3 || s < 0) corrugated(m, -21.6 + i * 5.5, -16.6 + i * 5.5, 3.4, 7.4, s * 12.8, 9, 0.16, 0.2); for (let i = 0; i < 8; i++) { const x = -19.25 + i * 5.5; B(m, x - 2, x + 2, 8.4, 11.4, s * 12.75 - 0.1, s * 12.75 + 0.1, i % 3 ? AMBER : DARK, 0.03); B(m, x - 0.08, x + 0.08, 8.4, 11.4, s * 12.8 - 0.14, s * 12.8 + 0.14, STEEL, 0.02); } }
    B(m, -5.2, -0.3, 0, 7, 12.7, 13.2, DARK); pipe(m, [[20, 0, 13.6], [20, 9, 13.6], [16, 14.6, 8], [16, 16, -4]], 0.7, COPPER, 12, 4); for (const x of [-15, -9]) turned(m, [x, -1, 15], [[0, 0], [2, 0], [2, 7], [1.4, 8], [0, 8.4]], 0.2, { sides: 16 });
  },
  keep(m, far) { // the citadel, and the gantry over the silo
    for (const [x0, x1, z0, z1] of [[-30, -24, -30, 30], [24, 30, -30, 30], [-24, 24, -30, -24], [-24, -5, 24, 30], [5, 24, 24, 30]]) { B(m, x0, x1, -3, 12, z0, z1, CONCRETE, 0.2); const e = (v) => Math.max(-28, Math.min(28, v)); B(m, e(x0), e(x1), 12, 30, e(z0), e(z1), PLATE, 0.2); }
    B(m, -5, 5, 9, 12, 24, 30, CONCRETE, 0.1); B(m, -5, 5, 12, 30, 24, 28, PLATE, 0.1); for (const s of [-1, 1]) B(m, s * 5.6 - 0.6, s * 5.6 + 0.6, -0.5, 10, 29.6, 30.6, STEEL, 0.1); B(m, -6.2, 6.2, 9, 10.2, 29.6, 30.8, AMBER, 0.1);
    if (!far) silo(m); B(m, -30, 30, 29, 34, -30, 30, STEEL, 0.4); B(m, -14, 14, 34, 90, -14, 14, PLATE, 0.4); B(m, -16, 16, 58, 61, -16, 16, STEEL, 0.3); B(m, -16, 16, 88, 96, -16, 16, STEEL, 0.4); B(m, -9, 9, 96, 118, -9, 9, DARK, 0.3); B(m, -10, 10, 116, 120, -10, 10, STEEL, 0.3);
    rod(m, [0, 120, 0], [0, 142, 0], 0.7, STEEL, { sides: 8, r1: 0.15 }); gem(m, [0, 143.5, 0], 1.6, 2.6, AMBER, { sides: 8 });
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = cos(a), s = sin(a), L = (u, w) => [u * c + w * s, -u * s + w * c]; // on each side: buttresses, and light from within
      for (const u of [-24, -9, 9, 24]) { const [x, z] = L(u, 30.4); block(m, [x, 14, z], [1.6, 17, 1.8], STEEL, { yaw: a, bev: 0.3 }); }
      for (let i = 0; i < (far ? 3 : 9); i++) { const [x, z] = L(0, 14.05), y = mix(38, 86, (i + 0.5) / (far ? 3 : 9)); block(m, [x, y, z], [far ? 8 : 9, far ? 1.2 : 0.55, 0.12], AMBER, { yaw: a, bev: 0.02 }); }
      for (const u of [-13, 13]) { const [x, z] = L(u, 14.3); block(m, [x, 62, z], [1.1, 28, 0.9], STEEL, { yaw: a, bev: 0.2 }); }
      if (!far) for (let i = 0; i < 10; i++) { const [x, z] = L(mix(-22, 22, i / 9), 28.05); block(m, [x, 22, z], [0.7, 2.6, 0.2], i % 4 ? AMBER : DARK, { yaw: a, bev: 0.05 }); }
    }
    for (const [x, z] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) turned(m, [x, 34, z], [[4, 0], [4, 7], [2.6, 10], [0, 11]], STEEL, { sides: far ? 8 : 16 });
  },
  command(m, far) {
    B(m, -11, 11, -1, 6, -8, -7.3, PLATE); for (const s of [-1, 1]) { B(m, s > 0 ? 10.3 : -11, s > 0 ? 11 : -10.3, -1, 6, -8, 8, PLATE); B(m, s > 0 ? 2 : -11, s > 0 ? 11 : -2, -1, 6, 7.3, 8, PLATE); }
    B(m, -2, 2, 3.4, 6, 7.3, 8, STEEL); B(m, -11.3, 11.3, 5.4, 6.2, -8.3, 8.3, STEEL); if (far) return;
    B(m, -10.3, 10.3, 0.05, 0.075, -7.3, 7.3, DARK, 0.005); slits(m, 3, 10, 3, 8, 1, 3, 0.5, 0.6); slits(m, -10, -3, 3, 8, 1, 3, 0.5, 0.6);
    for (const x of [-7, 0, 7]) { B(m, x - 0.25, x + 0.25, 5, 5.42, -7.3, 7.3, STEEL); B(m, x - 1.4, x + 1.4, 4.9, 5.02, -0.25, 0.25, AMBER, 0.02); } for (const x of [-2.2, 2.2]) B(m, x - 0.25, x + 0.25, 0, 3.6, 7.2, 8.15, STEEL);
    for (const z of [-5, -1.5]) { B(m, -10.3, -9.3, 0, 2.3, z - 1.3, z + 1.3, 0.2); for (const y of [0.7, 1.4, 2.1]) B(m, -9.32, -9.24, y - 0.24, y + 0.24, z - 1.1, z + 1.1, STEEL); } B(m, -3, 3, 1.6, 3.6, -7.3, -7.1, SCREEN, 0.02); B(m, -3.2, 3.2, 1.4, 3.8, -7.32, -7.2, STEEL);
  },
  desk(m) { B(m, -1.5, 1.5, 0, 0.95, -0.5, 0.5, 0.2); block(m, [0, 1.05, 0], [1.5, 0.06, 0.6], STEEL, { tilt: 0.12 }); for (const x of [-0.95, 0, 0.95]) block(m, [x, 1.5, -0.32], [0.4, 0.3, 0.05], SCREEN, { tilt: -0.2, bev: 0.02 }); for (let i = 0; i < 12; i++) block(m, [-1.2 + i * 0.22, 1.13, 0.25], [0.05, 0.03, 0.05], i % 3 ? COPPER : AMBER, { bev: 0.01 }); },
  winch(m) { B(m, -0.8, 0.8, 0, 0.35, -0.6, 0.6, CONCRETE); for (const s of [-1, 1]) B(m, s * 0.62 - 0.08, s * 0.62 + 0.08, 0.3, 1.5, -0.35, 0.35, STEEL); rod(m, [-0.6, 1.05, 0], [0.6, 1.05, 0], 0.3, 0.2, { sides: 14 }); hoop(m, [0.86, 1.05, 0], 0.5, 0.05, COPPER, { dir: [1, 0, 0], n: 18 }); for (let k = 0; k < 3; k++) { const a = k / 3 * PI; rod(m, [0.86, 1.05 - 0.5 * cos(a), -0.5 * sin(a)], [0.86, 1.05 + 0.5 * cos(a), 0.5 * sin(a)], 0.035, COPPER, { sides: 6 }); } gem(m, [0, 1.7, 0], 0.12, 0.16, AMBER); },
  bunk(m) { for (const x of [-0.7, 0.7]) for (const z of [-1.15, 1.15]) rod(m, [x, 0, z], [x, 0.9, z], 0.045, STEEL, { sides: 6 }); B(m, -0.72, 0.72, 0.28, 0.36, -1.18, 1.18, STEEL); B(m, -0.66, 0.66, 0.36, 0.55, -1.1, 1.1, 0.24, 0.07); B(m, -0.45, 0.45, 0.53, 0.68, -1.05, -0.65, CONCRETE, 0.06); },
  lamp(m, far) { turned(m, [0, -0.5, 0], [[0.42, 0], [0.42, 0.9], [0.16, 1.1], [0.1, 7]], STEEL, { sides: far ? 5 : 10 }); B(m, -0.9, 0.9, 6.5, 6.7, -0.12, 0.12, STEEL, 0.02); for (const s of [-1, 1]) B(m, s * 0.75 - 0.3, s * 0.75 + 0.3, 6.15, 6.45, -0.18, 0.18, AMBER, 0.05); },
  crates(m) { for (const [x, y, z, s] of [[-1, 0.55, 0, 0.55], [-1, 1.65, 0.05, 0.54], [1.2, 0.55, 0, 0.55]]) { block(m, [x, y, z], [s * 2, s, s * 1.8], 0.2, { bev: 0.04 }); for (const u of [-0.8, 0.8]) B(m, x + u - 0.08, x + u + 0.08, y - s - 0.01, y + s + 0.02, z - s * 1.84, z + s * 1.84, STEEL, 0.02); } },
  barrier(m) { block(m, [0, 0.6, 0], [2.4, 0.65, 0.42], CONCRETE, { bev: 0.12 }); B(m, -2.4, 2.4, -0.4, 0.3, -0.5, 0.5, CONCRETE, 0.08); for (let i = 0; i < 6; i++) B(m, -2.2 + i * 0.8, -1.8 + i * 0.8, 0.75, 0.95, -0.45, 0.45, i & 1 ? DARK : AMBER, 0.01); },
  beacon(m, far, aux = AMBER) { rod(m, [0, 0, 0], [0, 5, 0], 0.16, STEEL, { sides: 8 }); gem(m, [0, 5.9, 0], 0.8, 1.2, aux, { sides: 8 }); hoop(m, [0, 5.1, 0], 0.75, 0.08, STEEL, { n: 14 }); },
  furnace: (m, far) => furnace(m, far, true), furnace_off: (m, far) => furnace(m, far, false), breaker: (m, far) => breaker(m, far, true), breaker_off: (m, far) => breaker(m, far, false),
  vent(m) { B(m, -0.9, 0.9, -1, 0.9, -0.7, 0.7, STEEL, 0.06); pipe(m, [[-0.4, 0.9, 0], [-0.4, 2.2, 0], [-0.4, 2.5, 0.7]], 0.3, COPPER, 12, 4); hoop(m, [0.45, 1.45, 0.55], 0.36, 0.055, AMBER, { dir: [0, 0, 1], n: 18 }); for (const a of [0, PI / 2]) rod(m, [0.45 - 0.36 * cos(a), 1.45 - 0.36 * sin(a), 0.55], [0.45 + 0.36 * cos(a), 1.45 + 0.36 * sin(a), 0.55], 0.03, AMBER, { sides: 6 }); rod(m, [0.45, 1.45, 0.2], [0.45, 1.45, 0.6], 0.06, STEEL, { sides: 8 }); rod(m, [0.45, 0.8, 0.2], [0.45, 1.5, 0.2], 0.12, COPPER, { sides: 8 }); },
  gun(m, far) { turned(m, [0, -0.5, 0], [[1.7, 0], [1.7, 1], [1.3, 1.5], [1.1, 1.9], [0, 2]], (k) => (k ? STEEL : CONCRETE), { sides: far ? 8 : 20 }); if (!far) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; bolt(m, [1.5 * cos(a), 0.55, 1.5 * sin(a)], [0, 1, 0], 0.09, COPPER); } },
  barrel(m, far) { B(m, -0.7, 0.7, 0, 1.15, -0.9, 0.7, PLATE, 0.1); for (const s of [-1, 1]) { rod(m, [s * 0.28, 0.6, 0.6], [s * 0.28, 0.65, 3], 0.1, DARK, { sides: far ? 6 : 10 }); turned(m, [s * 0.28, 0.65, 2.9], [[0.1, 0], [0.16, 0.05], [0.16, 0.35], [0.08, 0.35]], STEEL, { sides: 10, dir: [0, 0, 1] }); B(m, s * 0.95 - 0.25, s * 0.95 + 0.25, 0.1, 0.8, -0.6, 0.2, 0.2, 0.04); } B(m, -1.1, 1.1, 0.0, 1.5, 0.66, 0.78, STEEL, 0.03); B(m, -0.12, 0.12, 1.15, 1.35, -0.2, 0.2, AMBER, 0.02); },
  cooler(m, far) { turned(m, [0, -0.5, 0], [[11.5, 0], [11.5, 1.5], [9.6, 10], [8, 21], [7.9, 26], [8.6, 34], [8.1, 34], [7.4, 26], [7.4, 22]], (k) => (k < 1 ? STEEL : CONCRETE), { sides: far ? 14 : 36 }); hoop(m, [0, 33.6, 0], 8.7, 0.25, AMBER, { n: far ? 14 : 36, sides: 4 }); if (!far) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; block(m, [11.2 * cos(a), 1.6, 11.2 * sin(a)], [0.3, 2, 0.5], STEEL, { yaw: -a, bev: 0.06 }); } },
  ladle(m, far) { for (const s of [-1, 1]) { B(m, s * 10.5 - 1.5, s * 10.5 + 1.5, -1, 19, -5, -3.4, STEEL, 0.1); B(m, s * 10.5 - 1.5, s * 10.5 + 1.5, -1, 19, 3.4, 5, STEEL, 0.1); for (const y of [4, 9, 14]) B(m, s * 10.5 - 0.6, s * 10.5 + 0.6, y - 0.4, y + 0.4, -3.6, 3.6, PLATE, 0.06); } B(m, -12, 12, 19, 21.6, -5, 5, PLATE, 0.2); B(m, -2, 2, 21.6, 23, -2, 2, AMBER, 0.1); turned(m, [0, -0.3, 0], [[0, 0], [3.4, 0], [4, 1], [4.6, 8.6], [4.9, 9], [4.4, 9.2], [4, 8.2], [0, 8.2]], (k) => (k > 5 ? AMBER : k > 2 ? STEEL : DARK), { sides: far ? 10 : 24 }); for (const s of [-1, 1]) rod(m, [s * 4.6, 8, 0], [s * 1.6, 19, 0], 0.16, STEEL, { sides: 6 }); },
  won(m, far) { MAKE.beacon(m, far, 0.935); }, // the same light once the ward is yours
};
export const CITY_KINDS = Object.keys(MAKE);
export function meshCity(kind, far) { rseed(5100 + CITY_KINDS.indexOf(kind) * 17); rr(0, 1); const m = new Mesh(); MAKE[kind](m, far); return m; }
// which mesh is drawn for a part at a distance d; fine: how far the near ones are used
export const FINE = { slab: 46, desk: 60, winch: 60, bunk: 60, vent: 60, breaker: 60 };
export const SEEN = { furnace: 760, furnace_off: 760, gun: 300, barrel: 300, breaker: 190, breaker_off: 190, vent: 60, slab: 760, desk: 60, winch: 80, bunk: 60, crates: 190, barrier: 190, lamp: 190, stair: 760, barrack: 760, command: 760, drain: 3100, wall: 3100 };
