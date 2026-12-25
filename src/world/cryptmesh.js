// ============================================================================
// the meshes of the western capital, Gravendeep: black glass, old stone and bronze, and light that comes out of letters. citymesh.js takes them in with the others
// ============================================================================
import { PI, TAU, cos, mix, rr, sin } from '../engine/math.js';
import { BRONZE, DRY, GLOW, ROUGH, RUNE, VEIL } from './masonry.js';
import { block, gem, hoop, rod, turned } from './shapes.js';

const GLASS = 0.1;
const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.06) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
// a line of letters cut into a face at z, looking along s: strokes, no two alike
export const letters = (m, x0, x1, y, z, s, h, n, aux = RUNE) => { for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + 0.5) / n), w = (x1 - x0) / n * 0.3; B(m, x - 0.022 * h * 4, x + 0.022 * h * 4, y - h / 2, y + h / 2, z - 0.02, z + 0.02, aux, 0.004); for (let k = 0; k < 2; k++) block(m, [x + rr(-0.3, 0.6) * w, y + rr(-0.35, 0.35) * h, z + s * 0.002], [w * rr(0.4, 0.9), 0.05 * h, 0.02], aux, { bev: 0.004, roll: rr(-0.9, 0.9) }); } };
export const skull = (m, x, y, z, k) => { turned(m, [x, y, z], [[0, -0.5 * k], [0.26 * k, -0.42 * k], [0.3 * k, -0.1 * k], [0.46 * k, 0.05 * k], [0.44 * k, 0.4 * k], [0, 0.6 * k]], DRY, { sides: 9 }); for (const s of [-1, 1]) block(m, [x + s * 0.17 * k, y + 0.08 * k, z + 0.4 * k], [0.1 * k, 0.09 * k, 0.08 * k], RUNE, { bev: 0.02 }); B(m, x - 0.2 * k, x + 0.2 * k, y - 0.42 * k, y - 0.3 * k, z + 0.15 * k, z + 0.32 * k, GLASS, 0.01); };
const flags = (m, h, n, y0, old) => { const w = h * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B(m, -h + i * w + 0.03, -h + (i + 1) * w - 0.03, y0, 0.06 - rr(0, 0.02), -h + j * w + 0.03, -h + (j + 1) * w - 0.03, (i * 3 + j * 5) % 7 ? (old && (i * 5 + j * 11) % 4 === 1 ? ROUGH : DRY) : GLASS, 0.03); B(m, -h, h, y0 - 0.3, 0.015, -h, h, GLASS, 0.02); };
// a facing of coursed stone, ribbed at its ends, with a niche and something in it
function facing(m, H, far) {
  B(m, -3, 3, -0.3, H, -0.55, -0.22, GLASS, 0.02); if (far) { B(m, -3, 3, 0, H, -0.3, -0.08, DRY, 0.04); for (const x of [-2.75, 2.75]) B(m, x - 0.25, x + 0.25, 0, H, -0.3, 0.1, GLASS, 0.04); return; }
  const rows = H > 5 ? 9 : 4, h = H / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) { const x0 = -2.5 + i * 1.25 - (r & 1 ? 0.3 : 0) + (i ? 0 : r & 1 ? 0.3 : 0), x1 = -2.5 + (i + 1) * 1.25 - (r & 1 && i < 3 ? 0.3 : 0), niche = H > 5 && (r === 2 || r === 3) && (i === 1 || i === 2); if (!niche) B(m, x0 + 0.015, x1 - 0.015, r * h + 0.015, (r + 1) * h - 0.015, -0.3, -0.1 + rr(0, 0.05), DRY, 0.03); }
  for (const x of [-2.75, 2.75]) { B(m, x - 0.25, x + 0.25, 0, H, -0.3, 0.12, GLASS, 0.05); B(m, x - 0.34, x + 0.34, 0, 0.5, -0.3, 0.2, DRY, 0.05); }
  B(m, -3, 3, 0, 0.32, -0.3, 0.06, GLASS, 0.04); if (H < 5) return;
  B(m, -3, 3, H - 0.5, H, -0.3, 0.16, GLASS, 0.05); B(m, -1.5, 1.5, 4.45, 4.7, -0.3, 0.1, GLASS, 0.03); B(m, -1.4, 1.4, 2.1, 2.24, -0.3, 0.12, GLASS, 0.03); skull(m, -0.6, 2.72, -0.2, 0.6); skull(m, 0.35, 2.7, -0.22, 0.55); letters(m, -1.35, 1.35, 4.95, -0.02, 1, 0.26, 7);
}
// the ground above a stair: all of a plot 24 by 48 but the hole
const about = (m) => { for (const [a, b, c, d] of [[-12, -6, -24, 12], [6, 12, -24, 12], [-12, 12, 12, 24]]) B(m, a + 0.02, b - 0.02, -0.5, 0.06, c + 0.02, d - 0.02, DRY, 0.03); };
const lampPost = (m, far, k, lit) => {
  turned(m, [0, -0.3, 0], [[0.42 * k, 0], [0.42 * k, 0.4], [0.2 * k, 0.6], [0.11 * k, 0.9], [0.1 * k, 1.45], [0.2 * k, 1.55]], (q) => (q < 2 ? DRY : BRONZE), { sides: far ? 6 : 12 });
  turned(m, [0, 1.2, 0], [[0, 0], [0.3 * k, 0.05], [0.42 * k, 0.24], [0.36 * k, 0.26], [0, 0.2]], BRONZE, { sides: far ? 6 : 14 }); if (!far) for (let q = 0; q < 4; q++) { const a = q * PI / 2; rod(m, [0.4 * k * cos(a), 1.42, 0.4 * k * sin(a)], [0.12 * k * cos(a), 2.15, 0.12 * k * sin(a)], 0.022, BRONZE, { sides: 5 }); }
  if (lit) { gem(m, [0, 1.68, 0], 0.2 * k, 0.34, GLOW, { sides: 7 }); gem(m, [0.1, 1.58, 0.08], 0.11 * k, 0.2, RUNE, { sides: 5 }); } else gem(m, [0, 1.5, 0], 0.16 * k, 0.14, GLASS, { sides: 6 });
};
function great(m, far, lit) {
  turned(m, [0, -0.4, 0], [[1.7, 0], [1.7, 0.7], [1.3, 0.9], [1.3, 1.2], [0.55, 1.6], [0.45, 3.6], [0.9, 4.1]], (q) => (q < 3 ? DRY : GLASS), { sides: far ? 8 : 16 }); turned(m, [0, 3.7, 0], [[0, 0], [0.9, 0.1], [1.5, 0.9], [1.35, 0.95], [0, 0.7]], BRONZE, { sides: far ? 8 : 20 });
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; rod(m, [1.42 * cos(a), 4.6, 1.42 * sin(a)], [0.3 * cos(a), 7.2, 0.3 * sin(a)], 0.07, BRONZE, { sides: 6 }); if (!far) skull(m, 1.0 * cos(a), 1.45, 1.0 * sin(a), 0.6); } hoop(m, [0, 7.1, 0], 0.36, 0.08, BRONZE, { n: 14 });
  if (lit) { gem(m, [0, 5.4, 0], 0.62, 1.15, GLOW, { sides: 9 }); for (let k = 0; k < 3; k++) gem(m, [0.6 * cos(k * 2.1), 4.95, 0.6 * sin(k * 2.1)], 0.26, 0.5, RUNE, { sides: 5 }); } else gem(m, [0, 4.7, 0], 0.6, 0.4, GLASS, { sides: 7 });
}
const flame = (m, aux) => { rod(m, [0, 0, 0], [0, 4.6, 0], 0.13, BRONZE, { sides: 7 }); hoop(m, [0, 5.3, 0], 0.8, 0.07, BRONZE, { dir: [0, 0, 1], n: 18 }); gem(m, [0, 5.3, 0], 0.42, 0.62, aux, { sides: 7 }); };
const gate = (m, far, on) => {
  for (const s of [-1, 1]) { B(m, s * 7.5 - 1.5, s * 7.5 + 1.5, -1, 13, -1.4, 1.4, GLASS, 0.25); B(m, s * 7.5 - 1.8, s * 7.5 + 1.8, -1, 1.4, -1.8, 1.8, DRY, 0.2); if (!far) { for (const y of [4, 7.5, 11]) B(m, s * 7.5 - 1.65, s * 7.5 + 1.65, y - 0.18, y + 0.18, -1.55, 1.55, BRONZE, 0.05); for (let k = 0; k < 5; k++) letters(m, s * 7.5 - 0.5, s * 7.5 + 0.5, 2.6 + k * 2, 1.42, 1, 1.1, 1); } }
  for (let k = 0; k < 9; k++) { const a = (k + 0.5) / 9 * PI; block(m, [7.4 * cos(a), 12.4 + 3.4 * sin(a), 0], [1.5, 1.35, 1.4], k === 4 ? (on ? GLOW : DRY) : GLASS, { roll: a - PI / 2, bev: 0.2 }); }
  if (on) B(m, -6, 6, 0, 13.4, -0.06, 0.06, VEIL, 0.02);
};
const stoneDoor = (m, far) => {
  for (const s of [-1, 1]) { B(m, s > 0 ? 0.04 : -5, s > 0 ? 5 : -0.04, 0, 9, -0.28, 0.28, GLASS, 0.05); if (!far) { for (const y of [0.4, 4.5, 8.6]) B(m, s > 0 ? 0.2 : -4.9, s > 0 ? 4.9 : -0.2, y - 0.18, y + 0.18, -0.34, 0.34, BRONZE, 0.04); for (const z of [-1, 1]) for (const y of [2.4, 6.6]) letters(m, s * 2.6 - 1.6, s * 2.6 + 1.6, y, z * 0.29, z, 1.1, 4); } }
  for (const z of [-1, 1]) turned(m, [0, 4.5, z * 0.3], [[0, 0], [1.3, 0], [1.3, 0.12], [0.9, 0.16], [0, 0.1]], (k) => (k < 3 ? BRONZE : RUNE), { sides: far ? 10 : 24, dir: [0, 0, z] });
};

export const UNDER = {
  pave(m, far) { if (far) B(m, -12, 12, -1.2, 0.06, -12, 12, DRY, 0.02); else flags(m, 12, 6, -0.4, true); }, flag(m, far) { if (far) B(m, -6, 6, -0.6, 0.06, -6, 6, DRY, 0.02); else flags(m, 6, 4, -0.4); },
  lining: (m, far) => facing(m, 10, far), lining4: (m, far) => facing(m, 4, far),
  steps(m, far) { const n = far ? 14 : 42; for (let k = 0; k < n; k++) { const z = -14 + 28 * k / n, y = 14 * (k + 0.5) / n; B(m, -6, 6, y - 0.9, y + 0.05, z, z + 28 / n + 0.12, k % 7 ? DRY : GLASS, 0.03); } },
  barrow(m, far) {
    about(m); for (const s of [-1, 1]) { B(m, s > 0 ? 6 : -13, s > 0 ? 13 : -6, -1, 11, -25, 12, DRY, 0.3); B(m, s > 0 ? 5 : -13, s > 0 ? 13 : -5, -1, 11, 12, 24, DRY, 0.3); }
    B(m, -13, 13, 0, 11, -25, -24, DRY, 0.2); B(m, -13.4, 13.4, 9, 12, -25.4, 24.4, GLASS, 0.4); B(m, -9, 9, 12, 16.4, -20, 18, DRY, 0.3); B(m, -9.4, 9.4, 16, 17, -20.4, 18.4, GLASS, 0.3); B(m, -5, 5, 17, 21.4, -14, 12, DRY, 0.3); B(m, -5.4, 5.4, 21, 22, -14.4, 12.4, GLASS, 0.3); gem(m, [0, 23.6, -1], 1.2, 2.2, RUNE, { sides: 6 });
    if (far) return; for (const s of [-1, 1]) { for (const x of [6.4, 9.2, 12]) { B(m, s * x - 0.5, s * x + 0.5, 0, 9, 24, 24.7, GLASS, 0.1); B(m, s * x - 0.7, s * x + 0.7, 0, 0.8, 24, 24.9, DRY, 0.08); } for (let k = 0; k < 9; k++) B(m, s * 13 - 0.35, s * 13 + 0.35, 0, 9, -22 + k * 5.4 - 0.5, -22 + k * 5.4 + 0.5, GLASS, 0.1); for (let z = -21; z <= 20; z += 8) skull(m, s * 5.75, 6.4, z, 0.7); }
    letters(m, -9, 9, 10.4, 24.42, 1, 1.5, 13); skull(m, 0, 14.2, 18, 2.6); for (const z of [-22, 24]) B(m, -5.95, 5.95, 8.7, 9, z - 0.6, z, BRONZE, 0.05);
  },
  robbed(m, far) {
    about(m); for (const [x0, x1, l] of [[-9, -6, [3.5, 3.2, 2.7, 3.4, 1.9]], [6, 9, [2.2, 1.6, 2.1, 1.3, 0.8]]]) l.forEach((h, k) => B(m, x0, x1, -0.6, h, -24 + k * (x0 < 0 ? 6.4 : 7), -24 + (k + 1) * (x0 < 0 ? 6.4 : 7) - 0.05, k & 1 ? GLASS : ROUGH, 0.2)); B(m, -9, 9, -0.2, 4.5, -25, -24, ROUGH, 0.2);
    if (far) return; for (const [x, z, a, s] of [[-10.5, 15, 0.5, 0.7], [9.7, 17, 1.2, 0.9], [-8, 20, 2, 0.5], [10.4, 6, 0.3, 0.6], [4, 22, 0.8, 0.45]]) block(m, [x, s * 0.4, z], [s, s * 0.6, s * 0.8], x > 9 ? GLASS : ROUGH, { yaw: a, tilt: 0.2, bev: 0.1 }); block(m, [8.8, 1.4, 14], [0.5, 3, 0.5], GLASS, { tilt: 1.2, bev: 0.08 }); rod(m, [-5.5, 0, 12.4], [-5.2, 2.4, 12.2], 0.06, BRONZE, { sides: 5 });
  },
  portal(m, far) { for (const s of [-1, 1]) { B(m, s * 5.75 - 0.75, s * 5.75 + 0.75, -0.3, 9.2, -0.8, 0.8, DRY, 0.12); if (!far) for (const z of [-1, 1]) for (const y of [2, 4.4, 6.8]) letters(m, s * 5.75 - 0.4, s * 5.75 + 0.4, y, z * 0.81, z, 0.9, 1); } B(m, -6.5, 6.5, 9, 10.5, -0.85, 0.85, GLASS, 0.15); if (!far) for (const z of [-1, 1]) skull(m, 0, 9.7, z * 0.75, 1); },
  gatestone: stoneDoor,
  rubble(m, far) { for (let k = 0; k < (far ? 14 : 46); k++) { const y = (k / (far ? 14 : 46)) ** 0.8 * 8.6, s = rr(0.6, 1.25) * (far ? 1.6 : 1); block(m, [rr(-4.3, 4.3), y, rr(-0.7, 0.7)], [s, s * 0.6, s * 0.75], k % 4 ? DRY : GLASS, { yaw: rr(0, 3), tilt: rr(-0.4, 0.4), bev: 0.14 }); } B(m, -4.9, 4.9, 0, 8.6, -0.35, 0.35, GLASS, 0.1); },
  stele(m, far) { B(m, -0.95, 0.95, -0.4, 0.3, -0.45, 0.45, GLASS, 0.05); B(m, -0.75, 0.75, 0.25, 2.2, -0.22, 0.22, ROUGH, 0.06); turned(m, [0, 2.2, -0.2], [[0, 0], [0.75, 0], [0.75, 0.4], [0, 0.4]], ROUGH, { sides: far ? 8 : 20, dir: [0, 0, 1] }); if (far) return; letters(m, -0.55, 0.55, 2.2, 0.23, 1, 0.3, 4, BRONZE); for (let k = 0; k < 5; k++) letters(m, -0.6, 0.6, 1.75 - k * 0.28, 0.225, 1, 0.16, 8, GLASS); },
  stele_read(m, far) { UNDER.stele(m, far); letters(m, -0.55, 0.55, 2.2, 0.25, 1, 0.32, 4); },
  namering(m, far) { turned(m, [0, -0.3, 0], [[0.8, 0], [0.8, 0.4], [0.5, 0.55], [0.42, 1.1], [0.72, 1.35], [0.72, 1.5], [0, 1.5]], (k) => (k < 2 ? DRY : GLASS), { sides: far ? 8 : 20 }); hoop(m, [0, 1.26, 0], 0.56, 0.08, BRONZE, { n: far ? 12 : 26 }); if (!far) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; block(m, [0.56 * cos(a), 1.36, 0.56 * sin(a)], [0.05, 0.03, 0.12], k % 2 ? RUNE : GLASS, { yaw: PI / 2 - a, bev: 0.01 }); } gem(m, [0, 1.36, 0], 0.2, 0.16, RUNE, { sides: 6 }); },
  mouth(m, far) { B(m, -0.9, 0.9, -0.3, 0.4, -0.7, 0.7, GLASS, 0.08); B(m, -0.72, 0.72, 0.35, 2.9, -0.62, 0.3, DRY, 0.12); if (far) return; turned(m, [0, 1.75, 0.26], [[0.62, 0], [0.6, 0.14], [0.42, 0.3], [0, 0.36]], DRY, { sides: 18, dir: [0, 0, 1] }); block(m, [0, 1.52, 0.56], [0.26, 0.15, 0.07], RUNE, { bev: 0.05 }); for (const s of [-1, 1]) { block(m, [s * 0.24, 1.95, 0.53], [0.12, 0.05, 0.06], GLASS, { bev: 0.02, roll: s * 0.25 }); block(m, [s * 0.24, 2.05, 0.55], [0.16, 0.035, 0.07], DRY, { bev: 0.02, roll: s * 0.3 }); } B(m, -0.05, 0.05, 1.66, 1.92, 0.56, 0.68, DRY, 0.02); hoop(m, [0, 1.75, 0.3], 0.66, 0.05, BRONZE, { dir: [0, 0, 1], n: 26 }); },
  soullamp: (m, far) => lampPost(m, far, 1, false), soullamp_lit: (m, far) => lampPost(m, far, 1, true), brazier: (m, far) => lampPost(m, far, 1.8, false), brazier_lit: (m, far) => lampPost(m, far, 1.8, true), greatlamp: (m, far) => great(m, far, false), greatlamp_lit: (m, far) => great(m, far, true),
  sarcophagus(m, far) { B(m, -1.05, 1.05, -0.3, 0.25, -1.85, 1.85, GLASS, 0.06); B(m, -0.9, 0.9, 0.2, 0.95, -1.7, 1.7, DRY, 0.06); B(m, -1, 1, 0.95, 1.12, -1.8, 1.8, GLASS, 0.05); if (far) return; turned(m, [0, 1.16, 1.2], [[0, -0.1], [0.2, 0], [0.2, 0.12], [0, 0.24]], DRY, { sides: 10 }); block(m, [0, 1.18, 0.35], [0.34, 0.14, 0.62], DRY, { bev: 0.1 }); block(m, [0, 1.15, -0.85], [0.26, 0.1, 0.72], DRY, { bev: 0.09 }); letters(m, -0.7, 0.7, 0.58, 1.705, 1, 0.34, 5); letters(m, -0.7, 0.7, 0.58, -1.705, -1, 0.34, 5); rod(m, [0, 1.34, 0.75], [0, 1.28, -0.95], 0.035, BRONZE, { sides: 5 }); },
  column(m, far) { turned(m, [0, -0.3, 0], [[1.15, 0], [1.15, 0.7], [0.8, 1], [0.72, 8.8], [1.15, 9.6], [1.15, 10.5]], (k) => (k < 2 || k > 3 ? GLASS : DRY), { sides: far ? 7 : 12, flat: true }); if (!far) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.26; block(m, [0.78 * cos(a), 4.8, 0.78 * sin(a)], [0.022, 1.5, 0.03], k % 3 ? GLASS : RUNE, { yaw: PI / 2 - a, bev: 0.01 }); } },
  pillar(m, far) { turned(m, [0, -1, 0], [[3, 0], [2.2, 1.6], [1.7, 5], [1.45, 10], [1.8, 17], [2.8, 21], [4.4, 25]], DRY, { sides: far ? 7 : 11, flat: true, phase: 0.4 }); if (!far) for (let k = 0; k < 5; k++) { const a = k * 1.9; gem(m, [1.7 * cos(a), 2.4 + k * 0.5, 1.7 * sin(a)], 0.22, 0.6, k % 2 ? RUNE : GLASS, { sides: 5 }); } },
  tomb(m, far) { B(m, -4.4, 4.4, -1, 0.5, -5.4, 5.4, GLASS, 0.1); B(m, -3.8, 3.8, 0.4, 4.6, -4.8, 4.8, ROUGH, 0.12); B(m, -4.2, 4.2, 4.6, 5.1, -5.2, 5.2, GLASS, 0.1); B(m, -2.8, 2.8, 5.1, 6, -4.2, 4.2, ROUGH, 0.2); if (far) return; for (const x of [-3.3, -1.5, 1.5, 3.3]) turned(m, [x, 0.5, 5], [[0.34, 0], [0.26, 0.3], [0.24, 3.8], [0.38, 4.1]], ROUGH, { sides: 9 }); B(m, -1.1, 1.1, 0.5, 3.4, 4.75, 4.95, GLASS, 0.05); letters(m, -1.6, 1.6, 4.86, 5.21, 1, 0.34, 6); for (const s of [-1, 1]) block(m, [s * 0.55, 1.9, 4.97], [0.04, 0.3, 0.04], BRONZE, { bev: 0.01 }); },
  obelisk(m, far) { B(m, -1.1, 1.1, -1, 0.7, -1.1, 1.1, DRY, 0.08); block(m, [0, 5.8, 0], [0.8, 5.2, 0.8], GLASS, { bev: 0.06, warp: (x, y, z) => [x * (1 - (y + 5.2) * 0.03), y, z * (1 - (y + 5.2) * 0.03)] }); gem(m, [0, 11.2, 0], 0.62, 0.9, RUNE, { sides: 4, phase: PI / 4 }); if (!far) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) letters(m, -0.3, 0.3, 2 + k * 1.5, s * 0.8 * (1 - (0.7 + k * 1.5) * 0.03), s, 0.9, 1); },
  graves(m, far) { for (const [x, z, h, a] of [[-3.1, 0, 1.2, 0.06], [0, 0, 1.5, -0.05], [3.1, 0, 1, 0.12], [-1.6, 3, 1.1, -0.1], [1.6, 3, 1.3, 0.04]]) { block(m, [x, h * 0.42, z], [0.45, h * 0.6, 0.13], x === 0 || far ? GLASS : ROUGH, { roll: a, bev: 0.05 }); if (!far) block(m, [x, 0, z + 1.1], [0.5, 0.1, 0.9], ROUGH, { bev: 0.08 }); } },
  chapel(m, far) {
    B(m, -11, 11, -1, 6, -8, -7.3, DRY); for (const s of [-1, 1]) { B(m, s > 0 ? 10.3 : -11, s > 0 ? 11 : -10.3, -1, 6, -8, 8, DRY); B(m, s > 0 ? 2 : -11, s > 0 ? 11 : -2, -1, 6, 7.3, 8, DRY); } B(m, -2, 2, 3.4, 6, 7.3, 8, GLASS); B(m, -11.4, 11.4, 5.4, 6.3, -8.4, 8.4, GLASS, 0.1); B(m, -9, 9, 6.3, 7.7, -6, 6, DRY, 0.2); B(m, -6, 6, 7.7, 9, -3.6, 3.6, GLASS, 0.2);
    if (far) return; for (const x of [-9.4, -6.2, 6.2, 9.4]) B(m, x - 0.4, x + 0.4, 0, 5.4, 8, 8.5, GLASS, 0.08); letters(m, -1.8, 1.8, 4.6, 8.02, 1, 0.8, 5); for (const s of [-1, 1]) for (const z of [-4, 0, 4]) { B(m, s * 10.25 - 0.05, s * 10.25 + 0.05, 1.4, 4, z - 0.7, z + 0.7, RUNE, 0.02); } for (const z of [-1, 2.4]) for (const s of [-1, 1]) { B(m, s * 5 - 2.4, s * 5 + 2.4, 0.3, 0.45, z - 0.3, z + 0.3, BRONZE, 0.03); for (const x of [-2, 2]) B(m, s * 5 + x - 0.1, s * 5 + x + 0.1, 0, 0.32, z - 0.25, z + 0.25, GLASS, 0.02); } skull(m, 0, 4.2, -7.1, 1.2);
  },
  dwelling(m, far) {
    B(m, -5, 5, -1, 6, -4, 4, DRY, 0.2); B(m, -5.3, 5.3, 5.7, 6.1, -4.3, 4.3, GLASS, 0.08); B(m, -4, 3, 6, 9.7, -3, 3, DRY, 0.2); B(m, -4.3, 3.3, 9.6, 10, -3.3, 3.3, GLASS, 0.08); if (far) return;
    B(m, 1.2, 2.9, 0, 2.9, 3.94, 4.06, GLASS, 0.03); for (const [x, y, z] of [[-3.2, 2, 4], [-0.9, 2, 4], [-3.2, 4.4, 4], [-0.9, 4.4, 4], [2, 4.6, 4], [-2.5, 7.8, 3], [0.6, 7.8, 3]]) { B(m, x - 0.5, x + 0.5, y - 0.75, y + 0.75, z - 0.03, z + 0.05, GLASS, 0.02); B(m, x - 0.62, x + 0.62, y - 0.92, y - 0.75, z - 0.05, z + 0.16, DRY, 0.03); } B(m, -3.65, -2.75, 1.4, 2.6, 4.04, 4.08, (rr(0, 1) < 0.5 ? RUNE : GLASS), 0.01); rod(m, [3.4, 2.6, 4], [3.4, 2.7, 4.8], 0.04, BRONZE, { sides: 5 }); gem(m, [3.4, 2.4, 4.75], 0.13, 0.2, BRONZE, { sides: 5 });
  },
  temple(m, far) {
    B(m, -9, 9, -1, 11, -7, -6, DRY, 0.1); B(m, -9.6, 9.6, 11, 12.4, -7.6, 7.6, GLASS, 0.2); B(m, -7, 7, 12.4, 14, -5.4, 5.4, DRY, 0.2); gem(m, [0, 15.6, 0], 0.9, 1.7, RUNE, { sides: 6 });
    for (const [x, z] of [[-8, -2], [8, -2], [-8, 5.8], [8, 5.8], [-3.2, 5.8], [3.2, 5.8]]) turned(m, [x, -0.3, z], [[1.05, 0], [1.05, 0.7], [0.72, 1], [0.64, 10.2], [1.05, 11.3]], (k) => (k < 2 ? GLASS : DRY), { sides: far ? 7 : 14 }); if (far) return; letters(m, -8, 8, 11.7, 7.62, 1, 0.9, 13); skull(m, 0, 8.2, -5.9, 2); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) letters(m, s * 5 - 1.2, s * 5 + 1.2, 3 + k * 1.3, -5.98, 1, 0.8, 4);
  },
  deadgate: (m, far) => gate(m, far, false), livegate: (m, far) => gate(m, far, true),
  lectern(m) { B(m, -1.4, 1.4, -0.2, 0.25, -0.55, 0.55, GLASS, 0.05); B(m, -0.5, 0.5, 0.2, 1.1, -0.35, 0.35, DRY, 0.06); block(m, [0, 1.3, 0.02], [1.15, 0.07, 0.62], GLASS, { tilt: 0.35, bev: 0.03 }); for (const s of [-1, 1]) block(m, [s * 0.42, 1.42, 0.02], [0.4, 0.045, 0.48], DRY, { tilt: 0.35, roll: -s * 0.08, bev: 0.02 }); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) block(m, [s * 0.42, 1.55 - k * 0.075, -0.22 + k * 0.2], [0.28, 0.008, 0.03], RUNE, { tilt: 0.35, bev: 0.003 }); for (const s of [-1, 1]) { rod(m, [s * 1.2, 0.2, -0.3], [s * 1.2, 1.55, -0.3], 0.05, BRONZE, { sides: 6 }); gem(m, [s * 1.2, 1.72, -0.3], 0.09, 0.17, GLOW, { sides: 6 }); } },
  cradle(m) { B(m, -1.4, 1.4, -0.2, 0.3, -0.55, 0.55, GLASS, 0.05); turned(m, [0, 0.25, 0], [[0.5, 0], [0.34, 0.2], [0.3, 0.75], [0.55, 0.95], [0, 0.95]], DRY, { sides: 12 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; rod(m, [0.45 * cos(a), 1.15, 0.45 * sin(a)], [0.2 * cos(a), 1.75, 0.2 * sin(a)], 0.04, BRONZE, { sides: 5 }); } block(m, [0, 1.5, 0], [0.24, 0.24, 0.17], GLOW, { roll: PI / 4, bev: 0.05 }); },
  cot(m) { B(m, -0.75, 0.75, -0.2, 0.3, -1.2, 1.2, DRY, 0.06); B(m, -0.68, 0.68, 0.3, 0.5, -1.12, 1.12, BRONZE, 0.08); B(m, -0.45, 0.45, 0.48, 0.64, -1.05, -0.65, DRY, 0.07); },
  flame: (m) => flame(m, RUNE), flame_won: (m) => flame(m, GLOW),
};
const near = 80;
export const UNDER_FINE = { pave: 40, flag: 34, lining: 34, lining4: 34, lectern: 60, cot: 60, stele: 45, namering: 50, mouth: 60, soullamp: 40, sarcophagus: 34, column: 45, graves: 40 };
export const UNDER_SEEN = { flag: 130, lining: 120, lining4: 120, pave: 760, steps: 160, portal: 160, namering: near, mouth: near, stele: 120, stele_read: 120, soullamp: 130, brazier: 120, sarcophagus: 70, column: 130, pillar: 200, dwelling: 200, temple: 220, greatlamp: 220, deadgate: 160, graves: 190, tomb: 1400, obelisk: 1400, chapel: 1400 };
