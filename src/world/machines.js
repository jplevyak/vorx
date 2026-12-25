// ============================================================================
// machines: factory and power machines, magical works, the lantern, and what the fallen peoples left behind
// ============================================================================
// Ports stand where MACHINE_PORTS puts them and wires meet at POWER_MAST_Y (both in buildings.js). For the codes see masonry.js
import { PI, TAU, Mesh, abs, cos, rr, rseed, sin } from '../engine/math.js';
import { BOARD, POLE, board, log, partCode } from './carpentry.js';
import { AMBER, BRONZE, CELL, CERAMIC, CONCRETE, COPPER, DARK, GLOW, INLET, IRON, PLATE, POTION, ROUGH, RUNE, SCREEN, STEEL, VEIL, ashlar, sprig, tone } from './masonry.js';
import { block, bolt, gem, glyph, hoop, pipe, plate, rod, spin, turned } from './shapes.js';

const X = 0, Y = 1, Z = 2, SPIN = -0.6; // SPIN: turned about (0, 4.15) by the shader
const wood = (grain) => partCode(BOARD, grain);
const four = (f) => { for (let k = 0; k < 4; k++) f(k * PI / 2, k); };
const sides = (f) => { for (const s of [-1, 1]) f(s); };
const octagon = (r, p = PI / 8) => Array.from({ length: 8 }, (_, i) => [r * cos(i * PI / 4 + p), r * sin(i * PI / 4 + p)]);
const slab8 = (m, y, h, r, aux, taper = 0.97) => plate(m, octagon(r), h, (a, b, t) => [a, y + t, b], aux, taper);

// where a belt goes in or comes out: a framed mouth with rollers, its rim lit. at: how far out its face is, along yaw from [x, 0, z]
function port(m, x, at, yaw, rim, frame = STEEL, dark = DARK) {
  const P = (a, b, c) => spin([x + a, 0.42 + b, at + c], yaw), o = { yaw, bev: 0.015 };
  sides((s) => {
    block(m, P(0, s * 0.195, -0.12), [0.31, 0.045, 0.12], frame, o); block(m, P(s * 0.265, 0, -0.12), [0.045, 0.15, 0.12], frame, o);
    board(m, P(0, s * 0.14, -0.012), [0.2, 0.013, 0.018], rim, { yaw }); board(m, P(s * 0.208, 0, -0.012), [0.013, 0.14, 0.018], rim, { yaw });
    bolt(m, P(s * 0.265, 0.195, 0), spin([0, 0, 1], yaw), 0.018, COPPER);
  });
  board(m, P(0, 0, -0.2), [0.22, 0.15, 0.01], dark, { yaw }); for (const c of [-0.07, -0.15]) rod(m, P(-0.2, -0.11, c), P(0.2, -0.11, c), 0.028, frame, { sides: 7 });
}
// a stack of china discs on a pin, the live end glowing
const insulator = (m, x, y, z, s = 1) => { turned(m, [x, y, z], [[0, 0], [0.07, 0], [0.035, 0.045], [0.07, 0.06], [0.035, 0.105], [0.06, 0.12], [0.03, 0.16], [0, 0.16]].map(([r, h]) => [r * s, h * s]), CERAMIC, { sides: 9 }); turned(m, [x, y + 0.155 * s, z], [[0.035 * s, 0], [0.03 * s, 0.05 * s], [0, 0.06 * s]], AMBER, { sides: 8 }); };
const gauge = (m, p, dir, r = 0.08) => { turned(m, p, [[r, 0], [r, 0.04], [r * 0.82, 0.05]], COPPER, { sides: 12, dir }); turned(m, p, [[r * 0.82, 0.035], [0, 0.036]], SCREEN, { sides: 12, dir }); };
const louvres = (m, c, w, n, step, yaw, aux, tilt = 0.5) => { for (let i = 0; i < n; i++) block(m, [c[0], c[1] + (i - (n - 1) / 2) * step, c[2]], [w, step * 0.12, step * 0.5], aux, { yaw, tilt, bev: 0.005 }); };

// the booster is in two pieces, as it leaves one of them behind (endings.js)
const pad = (m) => {
  slab8(m, 0.25, 0.25, 1.95, CONCRETE, 0.96); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; block(m, [1.35 * cos(a), 0.52, 1.35 * sin(a)], [0.36, 0.02, 0.05], COPPER, { yaw: -a }); }
  const g = [-1.5, -1.3]; for (const [a, b] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) rod(m, [g[0] + a, 0.5, g[1] + b], [g[0] + a, 7.5, g[1] + b], 0.028, STEEL, { sides: 6 }); // the gantry
  for (let i = 0; i < 14; i++) { const y = 0.6 + i * 0.49, s = i & 1 ? 1 : -1; for (const d of [-0.16, 0.16]) { rod(m, [g[0] - 0.16 * s, y, g[1] + d], [g[0] + 0.16 * s, y + 0.49, g[1] + d], 0.013, STEEL, { sides: 4 }); rod(m, [g[0] + d, y, g[1] - 0.16 * s], [g[0] + d, y + 0.49, g[1] + 0.16 * s], 0.013, STEEL, { sides: 4 }); } } for (const y of [3.4, 5.6]) { block(m, [-0.98, y, -0.85], [0.42, 0.03, 0.1], COPPER, { yaw: -0.72 }); } block(m, [g[0], 7.53, g[1]], [0.22, 0.04, 0.22], STEEL); turned(m, [g[0], 7.57, g[1]], [[0.07, 0], [0.07, 0.1], [0, 0.14]], AMBER, { sides: 10 });
};
const rocket = (m) => {
  turned(m, [0, 0.95, 0], [[0.5, 0], [0.66, 0.15], [0.66, 2.6], [0.69, 2.62], [0.69, 2.74], [0.66, 2.76], [0.66, 5.2], [0.69, 5.22], [0.69, 5.34], [0.6, 5.4]], (k) => (k === 3 || k === 7 ? COPPER : k === 0 ? STEEL : CERAMIC), { sides: 22 }); turned(m, [0, 6.35, 0], [[0.6, 0], [0.62, 0.4], [0.58, 0.95], [0.44, 1.45], [0.22, 1.85], [0, 2.02]], CERAMIC, { sides: 22, smooth: true }); turned(m, [0, 0.55, 0], [[0.42, 0], [0.3, 0.25], [0.2, 0.42]], DARK, { sides: 16, smooth: true }); turned(m, [0, 0.6, 0], [[0.36, 0], [0, 0.02]], AMBER, { sides: 16 });
  four((yaw) => { const P = (r, y) => spin([r, y, 0], yaw), p = P(1.02, 0); turned(m, [p[0], 0.95, p[2]], [[0.2, 0], [0.28, 0.1], [0.28, 2.7], [0.22, 3.15], [0.1, 3.45], [0, 3.52]], (k) => (k === 1 ? PLATE : STEEL), { sides: 14 }); turned(m, [p[0], 0.55, p[2]], [[0.25, 0], [0.18, 0.2], [0.12, 0.42]], COPPER, { sides: 12, smooth: true }); turned(m, [p[0], 0.58, p[2]], [[0.22, 0], [0, 0.02]], AMBER, { sides: 12 }); for (const y of [1.5, 3.3]) block(m, P(0.74, y), [0.1, 0.05, 0.12], STEEL, { yaw }); const q = yaw + PI / 4; plate(m, [[0.62, 0.95], [1.05, 0.8], [1.05, 1.1], [0.62, 1.9]], 0.02, (a, b, t) => spin([a, b, t], q), COPPER); });
  for (let k = 0; k < 3; k++) turned(m, [0.645 * sin(k * 2.09), 7.0, 0.645 * cos(k * 2.09)], [[0.11, -0.03], [0.1, 0.0], [0, 0.0]], SCREEN, { sides: 12, dir: [sin(k * 2.09), 0, cos(k * 2.09)] });
};
const gateFrame = (m) => {
  for (const [y, w, d] of [[0.1, 2.18, 0.7], [0.29, 1.98, 0.56], [0.47, 1.8, 0.45]]) for (let i = 0; i < 4; i++) block(m, [(i - 1.5) * w / 2, y, 0], [w / 4 - 0.005, 0.095, d], 0.04, { bev: 0.025 });
  const N = 15, R = 1.62, cy = 2.5; for (let i = 0; i < N; i++) { const a = -0.62 + (i + 0.5) / N * (PI + 1.24), top = i === 7; block(m, [R * cos(a), cy + R * sin(a) * 1.16, 0], [0.31, 0.215, top ? 0.45 : 0.33 + (i & 1) * 0.04], 0, { roll: a, bev: 0.04 }); if (!top) sides((s) => glyph(m, [R * cos(a), cy + R * sin(a) * 1.16, s * (0.332 + (i & 1) * 0.04)], 0.11, s > 0 ? 0 : PI, RUNE, i)); else sides((s) => { gem(m, [0, cy + R * 1.16, s * 0.46], 0.17, 0.26, GLOW); hoop(m, [0, cy + R * 1.16, s * 0.45], 0.22, 0.022, BRONZE, { dir: [0, 0, 1] }); }); }
  sides((s) => { block(m, [s * 1.42, 0.95, 0], [0.34, 0.42, 0.42], 0.05, { bev: 0.05 }); for (const z of [-0.5, 0.5]) { turned(m, [s * 1.9, 0.18, z], [[0.14, 0], [0.11, 0.2], [0.08, 0.7], [0.13, 0.75], [0.1, 0.82], [0, 0.82]], 0.05, { sides: 6, flat: true }); gem(m, [s * 1.9, 1.2, z], 0.08, 0.16, GLOW); } });
};
const MADE = {
  lantern(m) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; block(m, [0.13 * cos(a), 0.06, 0.13 * sin(a)], [0.08, 0.065, 0.075], ROUGH, { yaw: -a, bev: 0.03 }); } // stones about its foot
    log(m, [0, -0.2, 0], [0.01, 1.06, 0], 0.07, Y, { part: POLE, sides: 8, rings: 4 }); for (const y of [0.98, 1.03]) hoop(m, [0.008, y, 0], 0.072, 0.012, BRONZE, { n: 10, sides: 5 });
    turned(m, [0, 1.06, 0], [[0, 0], [0.1, 0.01], [0.165, 0.045], [0.165, 0.07], [0, 0.07]], BRONZE, { sides: 6, flat: true }); turned(m, [0, 1.5, 0], [[0, 0], [0.19, 0], [0.19, 0.02], [0.07, 0.11], [0.03, 0.12], [0.03, 0.15], [0, 0.15]], BRONZE, { sides: 6, flat: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(m, [0.145 * cos(a), 1.12, 0.145 * sin(a)], [0.145 * cos(a), 1.51, 0.145 * sin(a)], 0.009, BRONZE, { sides: 5 }); }
    hoop(m, [0, 1.69, 0], 0.045, 0.01, BRONZE, { dir: [1, 0, 0], n: 10, sides: 5 }); gem(m, [0, 1.31, 0], 0.085, 0.165, GLOW); for (const [x, z, h] of [[0.07, 0.03, 0.09], [-0.05, 0.06, 0.07], [-0.01, -0.075, 0.08]]) gem(m, [x, 1.18, z], 0.03, h, GLOW, { sides: 5 });
  },
  hearth(m) {
    ashlar(m, -0.925, 0.925, 0.0, 0.16, 1.35, { rows: 1, len: 0.62 }); block(m, [0, 0.84, 0], [0.94, 0.07, 0.69], tone(), { bev: 0.03 });
    ashlar(m, -0.925, 0.925, 0.16, 0.77, 0.33, { rows: 3, len: 0.5, z: -0.5 });
    ashlar(m, -0.33, 0.67, 0.16, 0.77, 0.65, { rows: 3, len: 0.5, z: -0.59, yaw: PI / 2 }); ashlar(m, -0.33, 0.67, 0.16, 0.77, 0.23, { rows: 3, len: 0.5, z: 0.805, yaw: PI / 2 });
    for (let r = 0; r < 5; r++) sides((s) => { const o = s * 0.131, [x, z] = r & 1 ? [o, 0] : [0, o]; block(m, [-0.58 + x, 1.043 + r * 0.265, -0.22 + z], r & 1 ? [0.126, 0.127, 0.255] : [0.255, 0.127, 0.126], tone(), { bev: 0.022 }); });
    block(m, [-0.58, 2.27, -0.22], [0.32, 0.05, 0.32], tone());
    m.tube([[0.22, 0.92, 0.05], [0.22, 1.00, 0.05], [0.22, 1.22, 0.05], [0.22, 1.38, 0.05], [0.22, 1.42, 0.05]], (k) => [0.24, 0.36, 0.41, 0.36, 0.39][k], 18, true, () => IRON);
    hoop(m, [0.22, 1.41, 0.05], 0.38, 0.022, IRON, { n: 18 }); hoop(m, [0.22, 1.4, 0.05], 0.4, 0.014, IRON, { dir: [0, 0, 1], n: 14, from: 0.0, to: PI });
    m.tube([[0.22, 0.15, 0.22], [0.22, 0.20, 0.22], [0.22, 0.23, 0.22]], (k) => [0.40, 0.32, 0.10][k], 12, true, () => -0.8);
    for (const [x0, y0, z0, x1, y1, z1, r] of [[-0.12, 0.24, 0.12, 0.58, 0.25, 0.22, 0.06], [-0.10, 0.24, 0.40, 0.56, 0.24, 0.34, 0.06], [0.06, 0.32, 0.46, 0.34, 0.36, 0.06, 0.055]]) m.tube([[x0, y0, z0], [x1, y1, z1]], () => r, 8, true, () => -0.6);
  },
  culinary_forge(m) {
    block(m, [0, 0.06, 0], [1.06, 0.06, 0.6], DARK); block(m, [0, 0.52, 0], [1.1, 0.4, 0.66], STEEL); block(m, [0, 0.96, 0], [1.15, 0.04, 0.71], STEEL, { bev: 0.015 });
    for (let i = 0; i < 4; i++) { const x = -0.81 + i * 0.54; block(m, [x, 0.5, 0.67], [0.25, 0.34, 0.015], PLATE, { bev: 0.012 }); rod(m, [x - 0.13, 0.76, 0.715], [x + 0.13, 0.76, 0.715], 0.013, COPPER, { sides: 6 }); }
    sides((s) => { turned(m, [s * 0.55, 1.0, 0.05], [[0.33, 0], [0.33, 0.015], [0, 0.015]], DARK, { sides: 24 }); for (const r of [0.28, 0.19, 0.09]) hoop(m, [s * 0.55, 1.016, 0.05], r, 0.012, GLOW, { n: 24, sides: 5 }); });
    turned(m, [-0.55, 1.03, 0.05], [[0, 0], [0.21, 0], [0.23, 0.03], [0.23, 0.24], [0.245, 0.25], [0.21, 0.25], [0.2, 0.18], [0, 0.18]], COPPER, { sides: 18 }); sides((s) => hoop(m, [-0.55 + s * 0.25, 1.2, 0.05], 0.045, 0.011, STEEL, { n: 10, sides: 5 }));
    block(m, [0, 1.4, -0.58], [1.08, 0.42, 0.04], PLATE); rod(m, [-1, 1.66, -0.5], [1, 1.66, -0.5], 0.014, COPPER, { sides: 6 });
    for (let i = 0; i < 5; i++) { const x = -0.2 + i * 0.26; rod(m, [x, 1.65, -0.49], [x, 1.38, -0.49], 0.012, STEEL, { sides: 6 }); if (i & 1) block(m, [x, 1.31, -0.49], [0.05, 0.08, 0.008], STEEL, { bev: 0.004 }); else turned(m, [x, 1.32, -0.49], [[0, 0], [0.055, 0.01], [0.075, 0.05]], STEEL, { sides: 10, dir: [0, 0, 1], smooth: true }); }
    sides((s) => block(m, [s * 1.04, 1.5, -0.56], [0.04, 0.54, 0.05], STEEL)); plate(m, [[-0.62, 2.0], [0.44, 2.0], [0.44, 2.1], [-0.1, 2.36], [-0.62, 2.36]], 1.1, (a, b, t) => [t, b, a], STEEL, 0.97); board(m, [0, 1.995, -0.05], [0.8, 0.008, 0.03], GLOW); gauge(m, [0.85, 1.5, -0.54], [0, 0, 1]);
  },
  storage(m) {
    const w = 0.8; board(m, [0, 0.74, 0], [0.74, 0.66, 0.74], wood(Y));
    four((yaw) => { for (let i = 0; i < 5; i++) board(m, spin([-0.64 + i * 0.32, 0.72, 0.755], yaw), [0.153, 0.62, 0.03], wood(Y), { yaw, grain: Y }); for (const y of [0.1, 1.36]) block(m, spin([0, y, 0.8], yaw), [0.82, 0.075, 0.045], wood(X), { yaw, bev: 0.012 }); block(m, spin([w, 0.73, w], yaw), [0.065, 0.7, 0.065], IRON * 0.55, { yaw, bev: 0.012 }); for (const x of [-0.7, 0.7]) for (const y of [0.1, 1.36]) bolt(m, spin([x, y, 0.845], yaw), spin([0, 0, 1], yaw), 0.022, 0.5); });
    for (const yaw of [PI / 2, -PI / 2]) block(m, spin([0, 0.73, 0.8], yaw), [0.8, 0.06, 0.025], wood(X), { yaw, roll: 0.72, bev: 0.01 });
    for (let i = 0; i < 5; i++) board(m, [0, 1.43, -0.67 + i * 0.335], [0.84, 0.03, 0.162], wood(X)); for (const x of [-0.5, 0.5]) block(m, [x, 1.465, 0], [0.04, 0.012, 0.84], 0.5, { bev: 0.004 });
    port(m, 0, 1.01, 0, INLET, 0.5, 0.5); port(m, 0, 1.01, PI, AMBER, 0.5, 0.5);
  },
  generator(m) {
    slab8(m, 0.16, 0.16, 0.74, CONCRETE); turned(m, [0, 0.32, 0], [[0.36, 0], [0.36, 0.06], [0.25, 0.07], [0.24, 0.5], [0.15, 3.3], [0.19, 3.31], [0.19, 3.42], [0, 3.42]], (k) => (k < 2 || k > 3 ? STEEL : CERAMIC), { sides: 16 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bolt(m, [0.31 * cos(a), 0.38, 0.31 * sin(a)], [0, 1, 0], 0.028, COPPER); } for (const y of [1.3, 2.4]) hoop(m, [0, y, 0], 0.235 - y * 0.026, 0.016, STEEL, { n: 16 });
    block(m, [0, 0.78, 0.235], [0.1, 0.24, 0.02], STEEL, { bev: 0.03 }); sides((s) => rod(m, [s * 0.09, 0.5, -0.27], [s * 0.09, 3.7, -0.2], 0.011, STEEL, { sides: 5 })); for (let i = 0; i < 13; i++) rod(m, [-0.09, 0.6 + i * 0.24, -0.27 + i * 0.0052], [0.09, 0.6 + i * 0.24, -0.27 + i * 0.0052], 0.009, STEEL, { sides: 5 });
    turned(m, [0, 4.15, -0.62], [[0, 0], [0.14, 0.02], [0.26, 0.2], [0.31, 0.5], [0.3, 0.95], [0.24, 1.16], [0.2, 1.2], [0, 1.2]], CERAMIC, { sides: 14, dir: [0, 0, 1], smooth: true }); block(m, [0, 3.82, 0], [0.2, 0.1, 0.24], STEEL); hoop(m, [0, 4.15, 0.575], 0.215, 0.026, AMBER, { dir: [0, 0, 1] });
    plate(m, [[-0.58, 4.3], [-0.2, 4.42], [-0.62, 4.86], [-0.78, 4.86]], 0.018, (a, b, t) => [t, b, a], COPPER); louvres(m, [0.3, 4.15, -0.1], 0.2, 4, 0.08, PI / 2, STEEL);
    turned(m, [0, 4.15, 0.6], [[0.2, 0], [0.2, 0.16], [0.13, 0.3], [0, 0.36]], SPIN, { sides: 14, dir: [0, 0, 1], smooth: true });
    for (let b = 0; b < 3; b++) { // blades: thick and twisted at the root, thin at the tip
      const a = b / 3 * TAU, N = 6, rows = [];
      for (let k = 0; k <= N; k++) { const t = k / N, r = 0.12 + 1.95 * t, w = k === 0 ? 0.06 : 0.21 * (1 - 0.72 * t), tw = 0.75 * (1 - t) ** 1.5 + 0.08, h = 0.045 * (1 - 0.85 * t); rows.push([[-w * 0.45, 0], [0.1 * w, h], [w, 0], [0.1 * w, -h]].map(([c, d]) => { const s = c * cos(tw) - d * sin(tw), q = c * sin(tw) + d * cos(tw); return m.v(r * cos(a) - s * sin(a), 4.15 + r * sin(a) + s * cos(a), 0.72 + q + 0.05 * t, SPIN); })); }
      for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; m.quad(rows[k][j], rows[k + 1][j], rows[k + 1][n], rows[k][n]); } m.quad(...rows[N].reverse());
    }
  },
  pole(m) {
    turned(m, [0, 0, 0], [[0, 0], [0.31, 0], [0.31, 0.14], [0.2, 0.34], [0, 0.34]], CONCRETE, { sides: 8, flat: true }); turned(m, [0, 0.3, 0], [[0.17, 0], [0.17, 0.05], [0.12, 0.06], [0.075, 3.2], [0, 3.22]], STEEL, { sides: 10 });
    for (let i = 0; i < 9; i++) rod(m, [(i & 1 ? -1 : 1) * 0.07, 1.0 + i * 0.24, 0], [(i & 1 ? -1 : 1) * 0.22, 1.0 + i * 0.24, 0], 0.012, STEEL, { sides: 5 }); // climbing irons
    block(m, [0, 3.3, 0], [0.5, 0.045, 0.045], COPPER, { bev: 0.012 }); sides((s) => { rod(m, [s * 0.36, 3.28, 0], [s * 0.05, 2.9, 0], 0.018, STEEL, { sides: 6 }); insulator(m, s * 0.42, 3.34, 0, 0.9); }); insulator(m, 0, 3.5, 0, 1.1); block(m, [0, 2.45, 0.13], [0.1, 0.15, 0.07], STEEL); turned(m, [0, 2.45, 0.2], [[0.03, 0], [0.02, 0.015], [0, 0.015]], AMBER, { sides: 8, dir: [0, 0, 1] });
  },
  miner(m) {
    four((yaw) => { const p = (x, y, z) => spin([x, y, z], yaw); rod(m, p(0.78, 0.04, 0.78), p(0.6, 1.15, 0.6), 0.075, STEEL, { sides: 8 }); rod(m, p(0.72, 0.4, 0.72), p(0.66, 0.8, 0.66), 0.1, COPPER, { sides: 8 }); slab(m, p(0.78, 0.03, 0.78)); if (abs(p(0, 0, 1)[2] + 1) > 0.1) pipe(m, [p(-0.72, 0.45, 0.72), p(0.62, 1.1, 0.62)], 0.022, STEEL, 6, 1); block(m, p(0, 1.45, 0.72), [0.5, 0.32, 0.03], 0.2, { yaw, bev: 0.02 }); });
    block(m, [0, 1.45, 0], [0.75, 0.46, 0.75], PLATE, { bev: 0.06 }); for (const y of [1.02, 1.9]) block(m, [0, y, 0], [0.79, 0.05, 0.79], STEEL); louvres(m, [0.76, 1.46, 0], 0.4, 6, 0.09, PI / 2, STEEL); louvres(m, [-0.76, 1.46, 0], 0.4, 6, 0.09, -PI / 2, STEEL);
    turned(m, [0, 1.95, 0], [[0.36, 0], [0.36, 0.14], [0.28, 0.2], [0.16, 0.2], [0.14, 0.3], [0, 0.3]], COPPER, { sides: 14 }); turned(m, [0, 2.22, 0], [[0.12, 0], [0.12, 0.08], [0.06, 0.15], [0, 0.16]], GLOW, { sides: 12 }); pipe(m, [[-0.45, 1.92, -0.4], [-0.45, 2.35, -0.4], [-0.45, 2.5, -0.55]], 0.07, DARK, 8);
    rod(m, [0, 0.05, 0], [0, 1.05, 0], 0.07, STEEL); turned(m, [0, -0.12, 0], [[0, 0], [0.13, 0.2], [0.1, 0.26], [0, 0.27]], COPPER, { sides: 8, flat: true }); // drill, and the screw up its shaft
    { const N = 30; let a0 = null; for (let i = 0; i <= N; i++) { const a = i / N * TAU * 2.5, y = 0.1 + i / N * 0.85, r = 0.23, v = (q, h) => m.v(q * cos(a), y + h, q * sin(a), STEEL), a1 = [v(0.06, 0.02), v(r, 0.02), v(0.06, -0.02), v(r, -0.02)]; if (a0) { m.quad(a0[0], a1[0], a1[1], a0[1]); m.quad(a0[2], a0[3], a1[3], a1[2]); m.quad(a0[1], a1[1], a1[3], a0[3]); } a0 = a1; } }
    plate(m, [[0.35, 0.2], [1.0, 0.2], [1.0, 0.64], [0.6, 1.02], [0.35, 1.02]], 0.28, (a, b, t) => [t, b, -a], STEEL); gauge(m, [0.3, 1.5, 0.75], [0, 0, 1], 0.1); port(m, 0, 1.12, PI, AMBER);
  },
  smelter(m) {
    block(m, [0, 0.1, 0], [0.93, 0.1, 0.93], CONCRETE, { bev: 0.04 }); turned(m, [0, 0.2, 0], [[0.84, 0], [0.84, 0.1], [0.8, 0.12], [0.8, 1.2], [0.74, 1.45], [0.46, 1.68], [0.3, 1.72], [0, 1.72]], (k) => (k < 2 ? STEEL : PLATE), { sides: 18 });
    for (const y of [0.78, 1.4]) { hoop(m, [0, y, 0], 0.81, 0.032, COPPER, { n: 24 }); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; if (sin(a) < 0.75) bolt(m, [0.835 * cos(a), y, 0.835 * sin(a)], [cos(a), 0, sin(a)], 0.024, STEEL); } }
    block(m, [0, 1.16, 0.76], [0.4, 0.3, 0.12], STEEL, { bev: 0.04 }); board(m, [0, 1.16, 0.885], [0.31, 0.21, 0.004], AMBER); for (let i = 0; i < 5; i++) rod(m, [-0.24 + i * 0.12, 0.94, 0.9], [-0.24 + i * 0.12, 1.38, 0.9], 0.016, DARK, { sides: 6 }); block(m, [0, 1.49, 0.86], [0.44, 0.035, 0.1], STEEL); // the fire behind its bars
    turned(m, [0.35, 1.6, -0.25], [[0.27, 0], [0.24, 0.3], [0.21, 1.5], [0.28, 1.52], [0.28, 1.64], [0.2, 1.66], [0.18, 1.5]], (k) => (k > 1 && k < 5 ? COPPER : DARK), { sides: 14 }); hoop(m, [0.35, 2.35, -0.25], 0.23, 0.02, STEEL, { n: 14 });
    rod(m, [0, 1.85, 0], [0, 3.12, 0], 0.035, STEEL); rod(m, [0, 2.6, 0], [0.3, 2.6, -0.2], 0.018, STEEL, { sides: 6 }); insulator(m, 0, 3.1, 0); sides((s) => pipe(m, [[s * 0.6, 1.62, 0.2], [s * 0.86, 1.5, 0.2], [s * 0.88, 0.8, 0.25], [s * 0.82, 0.25, 0.25]], 0.05, COPPER, 8)); gauge(m, [0.68, 1.5, 0.45], [0.7, 0.3, 0.6]);
    port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.8, 0.8]) block(m, [0, 0.42, z], [0.3, 0.22, 0.12], STEEL);
  },
  shaving_horse(m) { // a log to split, the froe standing in it; a bench with a foot clamp and drawknife; finished boards
    board(m, [0, 0.42, 0], [0.3, 0.2, 0.86], wood(Z)); port(m, 0, 1.12, 0, INLET, 0.5, 0.5); port(m, 0, 1.12, PI, AMBER, 0.5, 0.5);
    board(m, [0.12, 0.76, 0], [0.95, 0.045, 0.17], wood(X)); for (const x of [-0.7, 0.92]) sides((s) => log(m, [x, 0, s * 0.36], [x * 0.97, 0.74, s * 0.1], 0.04, Y, { part: POLE, sides: 7 }));
    log(m, [0.42, 0.2, 0], [0.3, 1.12, 0], 0.035, Y, { part: POLE, sides: 7 }); board(m, [0.29, 1.14, 0], [0.07, 0.07, 0.2], wood(Z)); log(m, [0.43, 0.24, -0.26], [0.43, 0.24, 0.26], 0.03, Z, { part: POLE, sides: 7 });
    board(m, [-0.02, 0.86, 0], [0.42, 0.016, 0.08], wood(X), { roll: 0.09 }); block(m, [0.0, 0.93, 0.0], [0.03, 0.006, 0.2], 0.5, { bev: 0.003 }); sides((s) => log(m, [0.0, 0.93, s * 0.2], [0.13, 0.95, s * 0.24], 0.018, X, { part: POLE, sides: 6 }));
    log(m, [-0.78, 0, 0.3], [-0.78, 0.86, 0.3], 0.2, Y, { sides: 12 }); block(m, [-0.78, 0.9, 0.3], [0.24, 0.05, 0.012], 0.5, { bev: 0.004 }); log(m, [-0.99, 0.86, 0.3], [-0.99, 1.32, 0.3], 0.024, Y, { part: POLE, sides: 7 });
    for (let i = 0; i < 6; i++) board(m, [0.84 + rr(-0.02, 0.02), 0.04 + i * 0.05, 0.55 + rr(-0.03, 0.03)], [0.13, 0.018, 0.4], wood(Z), { yaw: rr(-0.06, 0.06) });
    for (let i = 0; i < 9; i++) block(m, [rr(-0.5, 0.6), 0.012, rr(-0.5, 0.5)], [0.05, 0.004, 0.015], wood(X), { yaw: rr(0, 3), bev: 0.002 });
  },
  trip_hammer(m) { // a beam on a pivot, its head over the anvil and its tail under the camshaft
    block(m, [0, 0.1, 0], [0.98, 0.1, 0.93], CONCRETE, { bev: 0.04 }); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.8, 0.8]) block(m, [0, 0.42, z], [0.3, 0.22, 0.14], STEEL);
    block(m, [-0.6, 0.4, 0], [0.2, 0.2, 0.24], DARK, { bev: 0.04 }); block(m, [-0.6, 0.66, 0], [0.24, 0.06, 0.17], STEEL); board(m, [-0.6, 0.735, 0], [0.12, 0.014, 0.07], AMBER);
    sides((s) => { plate(m, [[-0.2, 0.2], [0.34, 0.2], [0.18, 1.32], [-0.06, 1.32]], 0.07, (a, b, t) => [a, b, s * 0.3 + t * s], PLATE); bolt(m, [0.06, 1.12, s * 0.38], [0, 0, s], 0.06, COPPER); });
    rod(m, [0.06, 1.12, -0.36], [0.06, 1.12, 0.36], 0.05, COPPER, { sides: 10 }); block(m, [0.04, 1.12, 0], [0.76, 0.085, 0.1], STEEL, { roll: 0.09 });
    block(m, [-0.6, 0.98, 0], [0.15, 0.21, 0.16], DARK, { bev: 0.03 }); hoop(m, [-0.3, 1.09, 0], 0.13, 0.02, COPPER, { dir: [1, 0, 0], n: 14 });
    sides((s) => block(m, [0.74, 0.55, s * 0.42], [0.09, 0.4, 0.05], STEEL)); rod(m, [0.74, 0.86, -0.6], [0.74, 0.86, 0.6], 0.055, COPPER, { sides: 10 });
    turned(m, [0.74, 0.86, -0.1], [[0.13, 0], [0.13, 0.2], [0, 0.2]], STEEL, { sides: 12, dir: [0, 0, 1] }); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; block(m, [0.74 + 0.15 * cos(a), 0.86 + 0.15 * sin(a), 0], [0.05, 0.05, 0.08], COPPER, { roll: a }); }
    turned(m, [0.74, 0.86, 0.5], [[0.32, 0], [0.32, 0.07], [0.26, 0.09], [0, 0.09]], PLATE, { sides: 18, dir: [0, 0, 1] });
    rod(m, [0.06, 1.3, -0.3], [0.06, 2.3, 0], 0.035, STEEL); rod(m, [0.06, 1.3, 0.3], [0.06, 2.3, 0], 0.035, STEEL); insulator(m, 0.03, 2.26, 0); gauge(m, [0.06, 0.8, 0.375], [0, 0, 1], 0.08);
  },
  sand_kiln(m) { // a white beehive of a furnace, the lens held over its crown
    block(m, [0, 0.1, 0], [0.95, 0.1, 0.93], CONCRETE, { bev: 0.04 }); turned(m, [0, 0.2, 0], [[0.82, 0], [0.84, 0.3], [0.8, 0.66], [0.66, 1.0], [0.42, 1.24], [0.2, 1.33], [0.2, 1.42], [0.14, 1.42], [0.14, 1.3]], CERAMIC, { sides: 22, smooth: true });
    for (const [y, r] of [[0.32, 0.845], [0.86, 0.81], [1.22, 0.65]]) hoop(m, [0, y, 0], r, 0.022, COPPER, { n: 26 });
    block(m, [0.78, 0.66, 0], [0.09, 0.25, 0.27], STEEL, { bev: 0.04 }); board(m, [0.875, 0.66, 0], [0.004, 0.17, 0.19], AMBER); for (let i = 0; i < 3; i++) rod(m, [0.89, 0.5, -0.12 + i * 0.12], [0.89, 0.82, -0.12 + i * 0.12], 0.012, DARK, { sides: 5 });
    pipe(m, [[-0.8, 0.3, 0.3], [-0.95, 1.1, 0.22], [-0.72, 1.86, 0.1], [-0.3, 2.02, 0]], 0.028, COPPER); hoop(m, [0, 2.02, 0], 0.3, 0.035, COPPER, { n: 24, dir: [0, 0.75, 0.66] }); turned(m, [0, 1.994, -0.023], [[0, 0], [0.2, 0.012], [0.285, 0.035], [0.2, 0.06], [0, 0.072]], SCREEN, { sides: 24, dir: [0, 0.75, 0.66] });
    for (let i = 0; i < 4; i++) turned(m, [-0.72 + (i & 1) * 0.17, 0.2, -0.78 + (i >> 1) * 0.17], [[0, 0], [0.06, 0], [0.065, 0.12], [0.03, 0.17], [0.03, 0.22], [0, 0.22]], SCREEN, { sides: 10 });
    port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.84, 0.84]) block(m, [0, 0.42, z], [0.3, 0.22, 0.12], STEEL);
  },
  ash_retort(m) { // a sealed pot over a fire, and a swan's neck to the cooling tub
    block(m, [0, 0.1, 0], [0.97, 0.1, 0.93], CONCRETE, { bev: 0.04 }); turned(m, [-0.38, 0.2, 0], [[0.52, 0], [0.52, 0.5], [0.46, 0.56], [0, 0.56]], DARK, { sides: 12, flat: true }); board(m, [-0.38, 0.45, 0.515], [0.17, 0.12, 0.012], AMBER);
    turned(m, [-0.38, 0.76, 0], [[0.4, 0], [0.47, 0.2], [0.44, 0.46], [0.27, 0.64], [0.12, 0.72], [0.12, 0.84], [0, 0.84]], COPPER, { sides: 20, smooth: true }); hoop(m, [-0.38, 1.0, 0], 0.475, 0.025, STEEL, { n: 22 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; bolt(m, [-0.38 + 0.47 * cos(a), 0.88, 0.47 * sin(a)], [cos(a), 0, sin(a)], 0.022, STEEL); }
    pipe(m, [[-0.38, 1.56, 0], [-0.3, 1.86, 0], [0.1, 1.84, 0], [0.46, 1.5, 0], [0.55, 1.12, 0]], 0.06, COPPER, 10, 5); turned(m, [0.55, 0.2, 0], [[0.33, 0], [0.36, 0.4], [0.34, 0.78], [0.29, 0.78], [0.29, 0.7], [0, 0.7]], CERAMIC, { sides: 16 }); for (const y of [0.36, 0.84]) hoop(m, [0.55, y, 0], 0.36, 0.018, STEEL, { n: 20 });
    { const c = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 3; c.push([0.55 + 0.19 * cos(a), 1.2 - i * 0.008, 0.19 * sin(a)]); } pipe(m, c, 0.026, DARK, 6, 1); }
    pipe(m, [[0.88, 0.5, 0], [0.99, 0.48, 0], [0.99, 0.36, 0]], 0.022, COPPER); gauge(m, [-0.38, 1.24, 0.42], [0, 0.4, 1], 0.075);
    port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.8, 0.8]) block(m, [0, 0.42, z], [0.3, 0.22, 0.14], STEEL);
  },
  sash_saw(m) { // a tall frame with the blades strung in it, a log on the carriage, and the wheel that lifts them
    board(m, [0, 0.42, 0], [0.3, 0.2, 0.86], wood(Z)); port(m, 0, 1.12, 0, INLET, 0.5, 0.5); port(m, 0, 1.12, PI, AMBER, 0.5, 0.5);
    sides((s) => { board(m, [s * 0.5, 1.05, 0], [0.07, 1.05, 0.09], wood(Y)); board(m, [s * 0.5, 0.06, 0], [0.08, 0.06, 0.7], wood(Z)); board(m, [s * 0.5, 0.5, 0.34], [0.045, 0.5, 0.045], wood(Y), { tilt: -0.55 }); });
    board(m, [0, 2.1, 0], [0.68, 0.08, 0.1], wood(X)); for (const y of [1.78, 0.74]) board(m, [0, y, 0], [0.42, 0.045, 0.05], wood(X));
    for (const x of [-0.16, 0, 0.16]) { block(m, [x, 1.26, 0], [0.006, 0.5, 0.055], 0.5, { bev: 0.002 }); for (let i = 0; i < 14; i++) block(m, [x, 0.82 + i * 0.068, 0.062], [0.005, 0.016, 0.014], 0.5, { bev: 0.002, tilt: 0.6 }); }
    sides((s) => board(m, [s * 0.3, 0.8, 0], [0.05, 0.05, 0.95], wood(Z))); log(m, [0, 1.03, 0.12], [0, 1.05, 0.95], 0.17, Z, { sides: 12 }); for (const x of [-0.24, -0.08, 0.08, 0.24]) board(m, [x, 1.02, -0.5], [0.07, 0.15, 0.42], wood(Z));
    { const x = 0.86, y = 0.86, R = 0.74; sides((s) => { for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * TAU; board(m, [x + s * 0.11, y + R * cos(a), R * sin(a)], [0.02, 0.05, R * 0.27], wood(Z), { tilt: a }); } for (let k = 0; k < 3; k++) { const a = k / 3 * PI; board(m, [x + s * 0.11, y, 0], [0.018, R, 0.035], wood(Y), { tilt: a }); } });
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; board(m, [x, y + (R + 0.05) * cos(a), (R + 0.05) * sin(a)], [0.12, 0.11, 0.014], wood(X), { tilt: a }); } log(m, [0.4, y, 0], [1.04, y, 0], 0.05, X, { part: POLE, sides: 9 }); }
    rod(m, [0.57, 0.9, 0.12], [0.3, 1.76, 0.06], 0.02, 0.5); for (let i = 0; i < 5; i++) board(m, [-0.84 + rr(-0.02, 0.02), 0.05 + i * 0.06, -0.1 + rr(-0.03, 0.03)], [0.14, 0.026, 0.6], wood(Z), { yaw: rr(-0.03, 0.03) });
  },
  rolling_mill(m) { // two rolls in a heavy stand with a sheet between them; behind, the band saw on its two wheels
    block(m, [0, 0.1, 0], [0.99, 0.1, 0.93], CONCRETE, { bev: 0.04 }); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.8, 0.8]) block(m, [0, 0.42, z], [0.3, 0.22, 0.14], STEEL);
    sides((s) => { block(m, [-0.32 + s * 0.44, 0.78, -0.12], [0.08, 0.6, 0.24], PLATE, { bev: 0.04 }); rod(m, [-0.32 + s * 0.44, 1.36, -0.12], [-0.32 + s * 0.44, 1.56, -0.12], 0.05, COPPER, { sides: 10 }); hoop(m, [-0.32 + s * 0.44, 1.54, -0.12], 0.11, 0.016, COPPER, { n: 14 }); for (const y of [0.5, 1.2]) bolt(m, [-0.32 + s * 0.53, y, 0.02], [s, 0, 0], 0.035, COPPER); });
    for (const y of [0.76, 1.05]) turned(m, [-0.7, y, -0.12], [[0.13, 0], [0.13, 0.76], [0, 0.76]], STEEL, { sides: 18, dir: [1, 0, 0] }); board(m, [-0.32, 0.905, -0.12], [0.3, 0.01, 0.62], PLATE); for (const z of [-0.56, 0.34]) turned(m, [-0.62, 0.86, z], [[0.035, 0], [0.035, 0.6], [0, 0.6]], STEEL, { sides: 10, dir: [1, 0, 0] });
    block(m, [0.62, 0.62, 0.3], [0.2, 0.42, 0.2], DARK, { bev: 0.04 }); block(m, [0.8, 1.3, 0.38], [0.07, 0.62, 0.07], STEEL);
    for (const y of [0.92, 1.72]) { turned(m, [0.54, y, 0.24], [[0.27, 0], [0.27, 0.07], [0.22, 0.08], [0.2, 0.05], [0, 0.05]], COPPER, { sides: 22, dir: [0, 0, 1] }); rod(m, [0.54, y, 0.2], [0.54, y, 0.4], 0.04, STEEL); block(m, [0.68, y, 0.39], [0.16, 0.035, 0.03], STEEL); }
    sides((s) => block(m, [0.54 + s * 0.272, 1.32, 0.275], [0.004, 0.42, 0.03], SCREEN, { bev: 0.001 })); block(m, [0.42, 1.2, 0.27], [0.32, 0.02, 0.24], PLATE);
    rod(m, [-0.32, 1.38, -0.34], [0, 2.4, 0], 0.035, STEEL); rod(m, [0.8, 1.9, 0.38], [0, 2.4, 0], 0.03, STEEL); insulator(m, 0, 2.36, 0); gauge(m, [-0.32, 1.28, 0.125], [0, 0, 1], 0.09);
  },
  prism_saw(m) { // a white table with a disc of crystal teeth standing in it, and a lamp over the cut
    block(m, [0, 0.44, 0], [0.84, 0.42, 0.72], CERAMIC, { bev: 0.07 }); block(m, [0, 0.06, 0], [0.92, 0.06, 0.82], STEEL, { bev: 0.02 }); block(m, [0, 0.9, 0], [0.98, 0.045, 0.86], PLATE, { bev: 0.02 }); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.84, 0.84]) block(m, [0, 0.42, z], [0.3, 0.22, 0.12], STEEL);
    turned(m, [-0.018, 0.92, 0], [[0, 0], [0.38, 0], [0.38, 0.018], [0, 0.018]], STEEL, { sides: 32, dir: [1, 0, 0] }); turned(m, [-0.03, 0.92, 0], [[0.12, 0], [0.12, 0.044], [0, 0.044]], COPPER, { sides: 16, dir: [1, 0, 0] });
    for (let k = 0; k < 18; k++) { const a = (k + 0.5) / 18 * PI; gem(m, [-0.009, 0.94 + 0.4 * sin(a), 0.4 * cos(a)], 0.024, 0.055, SCREEN, { dir: [0, sin(a), cos(a)], sides: 4 }); }
    block(m, [0.42, 0.985, 0], [0.03, 0.045, 0.78], COPPER, { bev: 0.01 }); board(m, [0.2, 0.96, 0.32], [0.17, 0.014, 0.3], SCREEN); board(m, [-0.44, 0.965, -0.25], [0.24, 0.016, 0.34], CELL, { yaw: 0.12 }); board(m, [-0.46, 0.998, -0.22], [0.22, 0.014, 0.32], CELL, { yaw: -0.08 });
    pipe(m, [[-0.82, 0.9, 0.62], [-0.86, 1.6, 0.5], [-0.5, 1.94, 0.2], [-0.05, 1.8, 0.05]], 0.03, COPPER); turned(m, [-0.04, 1.82, 0.05], [[0.05, 0], [0.15, 0.13], [0.13, 0.13], [0, 0.07]], CERAMIC, { sides: 16, dir: [0, -1, 0] }); gem(m, [-0.04, 1.73, 0.05], 0.045, 0.05, AMBER);
    rod(m, [0.8, 0.9, 0], [0, 2.1, 0], 0.03, STEEL); rod(m, [-0.8, 0.9, 0], [0, 2.1, 0], 0.03, STEEL); insulator(m, 0, 2.06, 0); for (let i = 0; i < 3; i++) turned(m, [0.45 + i * 0.14, 0.66, 0.725], [[0.04, 0], [0.04, 0.025], [0, 0.03]], i ? AMBER : INLET, { sides: 10, dir: [0, 0, 1] });
  },
  wire_saw(m) { // a block of obsidian under a loop of wire that runs over four wheels
    block(m, [0, 0.1, 0], [0.97, 0.1, 0.93], CONCRETE, { bev: 0.04 }); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.8, 0.8]) block(m, [0, 0.42, z], [0.3, 0.22, 0.14], DARK);
    block(m, [0, 0.52, 0], [0.42, 0.06, 0.5], STEEL, { bev: 0.02 }); block(m, [0, 0.36, 0], [0.2, 0.16, 0.3], DARK); block(m, [0, 0.86, 0.04], [0.32, 0.28, 0.4], DARK, { bev: 0.07, yaw: 0.04 }); block(m, [0, 0.86, -0.42], [0.31, 0.27, 0.025], DARK, { bev: 0.01 });
    sides((s) => { block(m, [s * 0.8, 0.98, 0], [0.06, 0.82, 0.09], DARK, { bev: 0.03 }); block(m, [s * 0.8, 0.22, 0], [0.1, 0.05, 0.3], STEEL); for (const y of [0.98, 1.66]) { turned(m, [s * 0.66, y, -0.035], [[0.15, 0], [0.13, 0.03], [0.15, 0.06], [0, 0.06]], COPPER, { sides: 20, dir: [0, 0, 1] }); rod(m, [s * 0.66, y, 0], [s * 0.8, y, 0], 0.028, STEEL); } rod(m, [s * 0.812, 0.98, -0.005], [s * 0.812, 1.66, -0.005], 0.008, GLOW, { sides: 5 }); });
    rod(m, [-0.66, 0.832, -0.005], [0.66, 0.832, -0.005], 0.008, GLOW, { sides: 5 }); rod(m, [-0.66, 1.812, -0.005], [0.66, 1.812, -0.005], 0.008, GLOW, { sides: 5 }); block(m, [0, 1.98, 0], [0.9, 0.06, 0.1], DARK, { bev: 0.03 });
    rod(m, [0.98, 1.66, 0], [0.84, 1.66, 0], 0.03, COPPER); turned(m, [0.9, 1.66, 0], [[0.24, 0], [0.24, 0.04], [0.19, 0.05], [0, 0.03]], STEEL, { sides: 18, dir: [1, 0, 0] }); rod(m, [0.95, 1.84, 0.02], [1.08, 1.84, 0.02], 0.02, COPPER);
    turned(m, [-0.34, 1.98, 0.02], [[0, 0], [0.12, 0], [0.13, 0.04], [0.13, 0.22], [0.06, 0.28], [0.05, 0.32], [0, 0.32]], CERAMIC, { sides: 14 }); pipe(m, [[-0.24, 2.04, 0.08], [-0.05, 1.7, 0.12], [-0.02, 1.2, 0.08]], 0.014, COPPER);
  },
  living_loom(m) { // two saplings bent together into a frame, threads of green wood between them, and the cloth they make
    board(m, [0, 0.42, 0], [0.3, 0.2, 0.86], wood(Z)); port(m, 0, 1.12, 0, INLET, 0.5, 0.5); port(m, 0, 1.12, PI, AMBER, 0.5, 0.5);
    sides((s) => { const p = [[0.74, -0.1, 0], [0.8, 0.6, 0.05], [0.72, 1.25, 0], [0.5, 1.8, -0.04], [0.16, 2.12, 0], [-0.2, 2.2, 0.03]].map(([x, y, z]) => [s * x, y, z * s]); for (let i = 0; i < 5; i++) log(m, p[i], p[i + 1], 0.105 - i * 0.014, Y, { part: POLE, sides: 9 });
      for (const [x, z] of [[1.0, 0.4], [1.02, -0.36], [0.6, 0.5], [0.62, -0.52]]) log(m, [s * 0.77, 0.24, 0], [s * x, -0.06, z], 0.05, X, { part: POLE, sides: 7 });
      for (const [a, b] of [[[0.79, 1.0, 0.03], [1.0, 1.4, 0.18]], [[0.66, 1.5, 0], [0.92, 1.9, -0.16]], [[0.4, 1.92, 0], [0.55, 2.3, 0.14]]]) { log(m, a.map((v, i) => (i ? v : v * s)), b.map((v, i) => (i ? v : v * s)), 0.024, Y, { part: POLE, sides: 6 }); gem(m, b.map((v, i) => (i ? v : v * s)), 0.045, 0.1, INLET, { sides: 5 }); } });
    for (const y of [1.72, 0.72]) log(m, [-0.7, y, 0], [0.7, y, 0], 0.045, X, { part: POLE, sides: 8 }); for (let i = 0; i < 17; i++) board(m, [-0.48 + i * 0.06, 1.22, (i & 1 ? 1 : -1) * 0.022], [0.011, 0.5, 0.005], wood(Y));
    for (let i = 0; i < 6; i++) board(m, [0, 0.8 + i * 0.055, 0], [0.52, 0.025, 0.034], wood(X)); board(m, [0.12, 1.2, 0.05], [0.24, 0.035, 0.05], wood(X)); sides((s) => gem(m, [0.12 + s * 0.27, 1.2, 0.05], 0.035, 0.07, INLET, { dir: [s, 0, 0], sides: 5 }));
    for (let i = 0; i < 6; i++) board(m, [-0.8 + rr(-0.02, 0.02), 0.03 + i * 0.04, 0.62], [0.17, 0.017, 0.24], wood(i & 1 ? X : Z), { yaw: rr(-0.05, 0.05) });
  },
  fission_press(m) { // four columns, a crown with the ram in it, and a white-hot billet on the bed
    block(m, [0, 0.12, 0], [0.99, 0.12, 0.93], CONCRETE, { bev: 0.04 }); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.76, 0.76]) block(m, [0, 0.42, z], [0.3, 0.22, 0.18], STEEL);
    block(m, [0, 0.5, 0], [0.7, 0.28, 0.56], DARK, { bev: 0.05 }); block(m, [0, 0.82, 0], [0.5, 0.05, 0.42], STEEL, { bev: 0.015 }); turned(m, [0, 0.87, 0], [[0.2, 0], [0.21, 0.03], [0.2, 0.09], [0, 0.1]], AMBER, { sides: 18 });
    for (const x of [-0.62, 0.62]) for (const z of [-0.46, 0.46]) { rod(m, [x, 0.24, z], [x, 2.02, z], 0.075, STEEL, { sides: 12 }); for (const y of [0.8, 1.62, 2.24]) turned(m, [x, y, z], [[0.12, 0], [0.12, 0.09], [0, 0.09]], COPPER, { sides: 6, flat: true }); }
    block(m, [0, 1.98, 0], [0.82, 0.24, 0.64], PLATE, { bev: 0.07 }); turned(m, [0, 1.04, 0], [[0, 0], [0.24, 0], [0.24, 0.12], [0.17, 0.16], [0.17, 0.72], [0, 0.72]], STEEL, { sides: 20 }); block(m, [0, 1.42, 0], [0.74, 0.055, 0.56], DARK, { bev: 0.02 });
    sides((s) => { board(m, [s * 0.826, 1.98, 0], [0.006, 0.1, 0.36], AMBER); pipe(m, [[s * 0.84, 0.3, 0.2], [s * 0.96, 0.7, 0.2], [s * 0.96, 1.6, 0.2], [s * 0.82, 1.86, 0.2]], 0.045, COPPER); turned(m, [s * 0.86, 0.24, -0.5], [[0.12, 0], [0.12, 0.62], [0.05, 0.72], [0, 0.72]], CERAMIC, { sides: 14 }); });
    turned(m, [0, 2.22, 0], [[0.28, 0], [0.26, 0.16], [0.1, 0.24], [0, 0.24]], CONCRETE, { sides: 18 }); insulator(m, 0, 2.46, 0); gauge(m, [0.3, 1.98, 0.645], [0, 0, 1], 0.09); gauge(m, [-0.3, 1.98, 0.645], [0, 0, 1], 0.09);
  },
  laser_cutter(m) { // a white bed, a gantry on rails, and a thread of light down to the panel
    block(m, [0, 0.4, 0], [0.88, 0.32, 0.74], CERAMIC, { bev: 0.09 }); block(m, [0, 0.06, 0], [0.8, 0.06, 0.7], DARK); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.84, 0.84]) block(m, [0, 0.42, z], [0.3, 0.22, 0.12], STEEL);
    block(m, [0, 0.76, 0], [0.9, 0.045, 0.78], PLATE, { bev: 0.015 }); board(m, [0, 0.825, 0], [0.56, 0.014, 0.5], CELL); for (let i = 0; i < 4; i++) { hoop(m, [-0.3 + (i & 1) * 0.6, 0.842, -0.24 + (i >> 1) * 0.48], 0.15, 0.008, GLOW, { n: 6, sides: 4 }); }
    sides((s) => { block(m, [s * 0.8, 0.84, 0], [0.05, 0.035, 0.74], COPPER, { bev: 0.01 }); block(m, [s * 0.8, 1.22, 0.1], [0.06, 0.38, 0.12], CERAMIC, { bev: 0.03 }); board(m, [s * 0.862, 1.22, 0.1], [0.004, 0.26, 0.03], GLOW); });
    block(m, [0, 1.62, 0.1], [0.88, 0.09, 0.14], CERAMIC, { bev: 0.035 }); rod(m, [-0.74, 1.62, 0.26], [0.74, 1.62, 0.26], 0.022, STEEL); block(m, [0.3, 1.58, 0.3], [0.11, 0.17, 0.09], STEEL, { bev: 0.02 }); turned(m, [0.3, 1.42, 0.3], [[0.08, 0], [0.06, 0.1], [0.025, 0.2], [0, 0.2]], COPPER, { sides: 14, dir: [0, -1, 0] });
    rod(m, [0.3, 0.84, 0.3], [0.3, 1.23, 0.3], 0.009, GLOW, { sides: 6 }); gem(m, [0.3, 0.85, 0.3], 0.03, 0.03, AMBER); pipe(m, [[0.3, 1.74, 0.28], [0.2, 1.98, 0.16], [-0.3, 1.96, 0.1], [-0.55, 1.7, 0.1]], 0.026, DARK);
    turned(m, [0, 1.71, 0.02], [[0.12, 0], [0.09, 0.1], [0.05, 0.44], [0, 0.45]], CERAMIC, { sides: 12 }); insulator(m, 0, 2.16, 0); block(m, [-0.52, 1.0, -0.62], [0.2, 0.14, 0.03], DARK, { tilt: -0.3 }); board(m, [-0.52, 1.004, -0.655], [0.17, 0.11, 0.004], SCREEN, { tilt: -0.3 });
  },
  void_crucible(m) { // three claws of black glass about a bowl, and over it a dark fire caught in rings
    slab8(m, 0.1, 0.1, 1.0, DARK, 0.95); slab8(m, 0.27, 0.07, 0.8, CONCRETE, 0.95); port(m, 0, 1.12, 0, INLET); port(m, 0, 1.12, PI, AMBER); for (const z of [-0.76, 0.76]) block(m, [0, 0.42, z], [0.3, 0.22, 0.18], DARK, { bev: 0.03 });
    turned(m, [0, 0.34, 0], [[0.3, 0], [0.22, 0.12], [0.26, 0.24], [0.52, 0.42], [0.62, 0.7], [0.58, 0.74], [0.52, 0.7], [0.4, 0.56], [0, 0.5]], DARK, { sides: 9, flat: true }); hoop(m, [0, 1.06, 0], 0.6, 0.022, COPPER, { n: 27 }); turned(m, [0, 0.93, 0], [[0.47, 0], [0, 0.012]], GLOW, { sides: 18 });
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 6, c = cos(a), n = sin(a), p = [[0.8, 0.2, 0.12], [0.92, 0.8, 0.1], [0.86, 1.4, 0.075], [0.6, 1.9, 0.05], [0.3, 2.1, 0.02]]; m.tube(p.map(([r, y]) => [r * c, y, r * n]), (i) => p[i][2], 5, true, () => DARK); for (const [r, y] of [[0.99, 0.55], [0.99, 0.95]]) gem(m, [r * c, y, r * n], 0.035, 0.08, GLOW, { sides: 4 }); }
    gem(m, [0, 1.52, 0], 0.15, 0.27, GLOW, { sides: 6 }); hoop(m, [0, 1.52, 0], 0.36, 0.022, COPPER, { dir: [0.3, 1, 0.2], n: 28 }); hoop(m, [0, 1.52, 0], 0.44, 0.016, STEEL, { dir: [-0.6, 0.7, 0.4], n: 28 });
    for (let i = 0; i < 5; i++) block(m, [-0.78 + (i % 2) * 0.12, 0.23 + (i >> 1) * 0.05, 0.62], [0.055, 0.022, 0.11], STEEL, { bev: 0.008 });
  },
  assembler(m) {
    block(m, [0, 0.07, 0], [1.06, 0.07, 0.86], DARK); block(m, [0, 0.46, 0], [1.04, 0.34, 0.84], PLATE, { bev: 0.04 }); block(m, [0, 0.84, 0], [1.1, 0.06, 0.9], STEEL);
    sides((s) => { for (const z of [-0.55, 0.55]) block(m, [s * 0.9, 1.32, z], [0.08, 0.44, 0.08], STEEL); block(m, [s * 0.9, 1.74, 0], [0.1, 0.07, 0.7], COPPER); pipe(m, [[s * 1.0, 0.7, -0.3], [s * 1.04, 1.2, -0.3], [s * 0.9, 1.66, -0.3]], 0.035, DARK, 7); gauge(m, [s * 0.75, 0.5, 0.84], [0, 0, 1], 0.07); });
    block(m, [0, 1.84, 0.02], [0.96, 0.07, 0.09], STEEL); block(m, [0, 1.84, -0.2], [0.96, 0.03, 0.03], STEEL); block(m, [0.16, 1.74, 0], [0.16, 0.12, 0.17], COPPER, { bev: 0.03 }); rod(m, [0.16, 1.64, 0], [0.16, 1.34, 0], 0.045, STEEL); turned(m, [0.16, 1.2, 0], [[0, 0], [0.02, 0.01], [0.06, 0.14], [0, 0.15]], GLOW, { sides: 8 }); // the working head
    pipe(m, [[-0.6, 1.92, 0], [-0.3, 2.02, 0], [0.16, 1.86, 0]], 0.025, DARK, 6); block(m, [0, 0.91, 0], [0.5, 0.025, 0.5], DARK); hoop(m, [0, 0.94, 0], 0.4, 0.016, GLOW, { n: 28 }); four((yaw) => board(m, spin([0, 0.937, 0.2], yaw), [0.008, 0.003, 0.17], GLOW, { yaw }));
    turned(m, [0, 0.94, 0], [[0.15, 0], [0.15, 0.05], [0.1, 0.06], [0.1, 0.14], [0, 0.14]], COPPER, { sides: 12 }); insulator(m, 0, 1.88, 0.02, 0.6); block(m, [-0.62, 1.1, 0.62], [0.2, 0.13, 0.03], STEEL, { tilt: -0.5 }); board(m, [-0.62, 1.115, 0.648], [0.16, 0.09, 0.006], SCREEN, { tilt: -0.5 });
    sides((s) => port(m, s * 0.58, 1.12, 0, INLET)); port(m, 0, 1.12, PI, AMBER);
  },
  splitter(m) {
    block(m, [0, 0.06, 0], [0.7, 0.06, 0.7], DARK); block(m, [0, 0.45, 0], [0.68, 0.36, 0.68], PLATE, { bev: 0.05 }); slab8(m, 0.86, 0.04, 0.62, STEEL); turned(m, [0, 0.9, 0], [[0.3, 0], [0.3, 0.04], [0.2, 0.07], [0, 0.07]], COPPER, { sides: 16 }); hoop(m, [0, 0.95, 0], 0.16, 0.02, GLOW);
    four((yaw, k) => { port(m, 0, 0.9, yaw, k ? AMBER : INLET); rod(m, spin([0.68, 0.08, 0.68], yaw), spin([0.68, 0.84, 0.68], yaw), 0.045, STEEL, { sides: 7 }); plate(m, [[0.34, -0.05], [0.5, 0], [0.34, 0.05]], 0.008, (a, b, t) => spin([b, 0.905 + t, k ? a : 0.84 - a], yaw), k ? AMBER : INLET); });
  },
  conveyor(m) { belt(m, 3); },
  hub(m) {
    block(m, [0, 0.06, 0], [1.0, 0.06, 0.9], DARK); plate(m, [[-0.88, 0.1], [0.82, 0.1], [0.88, 0.72], [0.4, 0.98], [-0.88, 0.98]], 1.0, (a, b, t) => [t, b, a], PLATE, 0.985); block(m, [0, 0.86, 0.66], [0.82, 0.02, 0.22], STEEL, { tilt: 0.5 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) board(m, [-0.5 + i * 0.09, 0.945 - r * 0.045, 0.56 + r * 0.082], [0.034, 0.012, 0.03], (i * 7 + r * 5) % 11 ? DARK : AMBER, { tilt: 0.5 });
    block(m, [0, 1.42, -0.42], [0.76, 0.4, 0.05], STEEL, { tilt: -0.1 }); board(m, [0, 1.425, -0.362], [0.69, 0.33, 0.006], SCREEN, { tilt: -0.1 }); sides((s) => { block(m, [s * 0.98, 1.32, -0.28], [0.22, 0.28, 0.03], STEEL, { yaw: -s * 0.6 }); board(m, [s * 0.965, 1.32, -0.246], [0.17, 0.22, 0.006], SCREEN, { yaw: -s * 0.6 }); rod(m, [s * 0.4, 0.96, -0.46], [s * 0.4, 1.1, -0.46], 0.04, STEEL); });
    rod(m, [0.65, 0.95, -0.62], [0.65, 2.75, -0.62], 0.045, STEEL, { r1: 0.03 }); for (const y of [1.6, 2.2]) block(m, [0.65, y, -0.62], [0.07, 0.04, 0.07], COPPER); const d = [-0.5, 0.75, 0.45]; turned(m, [0.6, 2.72, -0.56], [[0, 0], [0.22, 0.04], [0.38, 0.13], [0.48, 0.26], [0.46, 0.26], [0.36, 0.15], [0.2, 0.07], [0, 0.05]], CERAMIC, { sides: 20, dir: d, smooth: true }); rod(m, [0.6, 2.72, -0.56], [0.39, 3.04, -0.37], 0.012, STEEL, { sides: 5 }); gem(m, [0.37, 3.07, -0.355], 0.05, 0.07, GLOW); // the dish
    block(m, [-0.7, 1.15, -0.7], [0.2, 0.2, 0.1], STEEL); louvres(m, [-0.7, 1.15, -0.81], 0.15, 4, 0.08, PI, STEEL);
  },
  spire(m) {
    for (const [y, h, r] of [[0.1, 0.1, 0.62], [0.29, 0.09, 0.52], [0.46, 0.08, 0.42]]) turned(m, [0, y - h, 0], [[0, 0], [r, 0], [r, h * 1.6], [r - 0.04, h * 2], [0, h * 2]], 0.05, { sides: 6, flat: true });
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; glyph(m, [0.452 * sin(a + PI / 6), 0.29, 0.452 * cos(a + PI / 6)], 0.07, a + PI / 6, RUNE, i); }
    four((yaw) => { pipe(m, [[0.36, 0.5, 0], [0.5, 0.9, 0], [0.46, 1.5, 0], [0.3, 2.0, 0], [0.34, 2.3, 0]].map((p) => spin(p, yaw + PI / 4)), (k) => 0.075 - k * 0.0033, 0.05, 6); hoop(m, spin([0.46, 1.5, 0], yaw + PI / 4), 0.065, 0.016, BRONZE, { n: 10, sides: 5 }); });
    turned(m, [0, 0.56, 0], [[0, 0], [0.16, 0.1], [0.27, 0.75], [0.25, 1.9], [0.12, 2.75], [0, 3.2]], GLOW, { sides: 6, flat: true }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; gem(m, [0.25 * cos(a), 0.62, 0.25 * sin(a)], 0.06, rr(0.18, 0.34), GLOW, { sides: 5, dir: [cos(a) * 0.5, 1, sin(a) * 0.5] }); }
    for (const [y, r] of [[1.3, 0.36], [2.45, 0.32]]) hoop(m, [0, y, 0], r, 0.02, BRONZE, { dir: [0.12, 1, 0.1], n: 24 });
  },
  faraday_wall(m) {
    for (const y of [0.07, 1.5, 2.93]) block(m, [0, y, 0], [1.49, 0.065, 0.13], STEEL); for (const x of [-1.42, 0, 1.42]) block(m, [x, 1.5, 0], [0.07, 1.495, 0.136], STEEL);
    board(m, [0, 1.5, 0], [1.4, 1.4, 0.02], DARK); for (const z of [-0.045, 0.045]) { for (let i = 0; i < 16; i++) board(m, [-1.35 + i * 0.18, 1.5, z], [0.009, 1.4, 0.009], COPPER); for (let i = 0; i < 16; i++) board(m, [0, 0.15 + i * 0.18, z], [1.4, 0.009, 0.009], COPPER); }
    sides((s) => { board(m, [0, 2.72, s * 0.1], [1.3, 0.022, 0.012], AMBER); for (const x of [-1.42, 0, 1.42]) for (const y of [0.07, 1.5, 2.93]) bolt(m, [x, y, s * 0.134], [0, 0, s], 0.034, COPPER); });
  },
  fission(m) {
    slab8(m, 0.2, 0.2, 1.78, CONCRETE); turned(m, [0, 0.4, 0], [[1.36, 0], [1.36, 0.5], [1.22, 0.52], [1.22, 2.1], [1.3, 2.12], [1.3, 2.32], [1.2, 2.34]], (k) => (k === 4 || k === 5 ? COPPER : k < 2 ? CONCRETE : PLATE), { sides: 24 });
    turned(m, [0, 2.74, 0], Array.from({ length: 8 }, (_, i) => [1.2 * cos(i * 0.2), 1.05 * sin(i * 0.2)]), CONCRETE, { sides: 24, smooth: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; block(m, [1.25 * cos(a), 1.72, 1.25 * sin(a)], [0.05, 0.8, 0.08], STEEL, { yaw: -a }); m.tube(Array.from({ length: 7 }, (_, k) => [1.215 * cos(k * 0.22) * cos(a), 2.74 + 1.065 * sin(k * 0.22), 1.215 * cos(k * 0.22) * sin(a)]), () => 0.03, 5, false, () => STEEL); }
    sides((s) => { board(m, [s * 1.23, 1.75, 0], [0.03, 0.5, 0.26], AMBER); louvres(m, [s * 1.29, 1.75, 0], 0.28, 7, 0.15, s * PI / 2, STEEL, 0.35); });
    for (const [x, z] of [[-1.2, 1.2], [1.2, 1.2], [0, -1.42]]) { turned(m, [x, 0.4, z], [[0.36, 0], [0.3, 0.5], [0.24, 1.3], [0.25, 1.8], [0.29, 2.2], [0.25, 2.2], [0.21, 1.8]], CONCRETE, { sides: 14, smooth: true }); pipe(m, [[x, 0.62, z], [x * 0.9, 0.8, z * 0.8], [x * 0.6, 0.8, z * 0.6]], 0.09, COPPER, 8); }
    turned(m, [0, 3.72, 0], [[0.34, 0], [0.34, 0.16], [0.12, 0.2], [0.09, 0.75], [0, 0.76]], STEEL, { sides: 12 }); insulator(m, 0, 4.45, 0, 1.7); block(m, [0, 0.95, 1.36], [0.34, 0.5, 0.05], STEEL); hoop(m, [0, 1.0, 1.44], 0.14, 0.018, COPPER, { dir: [0, 0, 1], n: 14 }); board(m, [0, 1.36, 1.42], [0.2, 0.03, 0.006], AMBER);
  },
  turret(m) {
    slab8(m, 0.42, 0.42, 1.02, CONCRETE, 0.9); for (let i = 0; i < 8; i++) { const a = (i + 0.0) / 8 * TAU; block(m, [0.92 * sin(a), 0.5, 0.92 * cos(a)], [0.3, 0.26, 0.035], PLATE, { yaw: a, tilt: -0.1 }); sides((s) => bolt(m, [0.955 * sin(a) + s * 0.22 * cos(a), 0.6, 0.955 * cos(a) - s * 0.22 * sin(a)], [sin(a), 0.1, cos(a)], 0.025, COPPER)); }
    turned(m, [0, 0.84, 0], [[0.74, 0], [0.74, 0.1], [0.66, 0.12], [0.62, 0.22], [0, 0.22]], (k) => (k < 2 ? COPPER : STEEL), { sides: 24 });
    plate(m, [[-0.66, 1.08], [0.6, 1.08], [0.66, 1.4], [0.42, 1.82], [-0.35, 1.82], [-0.72, 1.36]], 0.55, (a, b, t) => [t, b, a], PLATE, 0.94); sides((s) => block(m, [s * 0.63, 1.38, 0.1], [0.12, 0.2, 0.3], STEEL, { bev: 0.03 }));
    sides((s) => { const x = s * 0.24; rod(m, [x, 1.5, -0.6], [x, 1.5, -1.0], 0.11, STEEL, { sides: 12 }); rod(m, [x, 1.5, -0.95], [x, 1.5, -2.0], 0.052, STEEL, { sides: 10 }); turned(m, [x, 1.5, -1.84], [[0.052, 0], [0.085, 0.02], [0.085, 0.2], [0.05, 0.22], [0.034, 0.22], [0.034, 0.1]], DARK, { sides: 10, dir: [0, 0, -1] }); for (let i = 0; i < 3; i++) hoop(m, [x, 1.5, -1.12 - i * 0.12], 0.06, 0.014, COPPER, { dir: [0, 0, 1], n: 10, sides: 5 }); });
    turned(m, [0, 1.82, 0], [[0.17, 0], [0.15, 0.1], [0.13, 0.12], [0.13, 0.2], [0.15, 0.22], [0.1, 0.3], [0, 0.31]], (k) => (k === 2 ? AMBER : STEEL), { sides: 14 }); pipe(m, [[0.3, 1.5, 0.62], [0.32, 1.2, 0.8], [0.3, 0.9, 0.78]], 0.05, DARK, 7);
  },
  tank(m) {
    const loop = [[-1.98, 0.42], [-1.72, 0.14], [1.72, 0.12], [1.98, 0.46], [1.7, 0.8], [-1.72, 0.8]]; // the run of a track, seen from the side: z, y
    sides((s) => {
      const x = s * 1.22; plate(m, loop.map(([z, y]) => [z * 0.97, 0.46 + (y - 0.46) * 0.86]), 0.2, (a, b, t) => [x + t, b, a], DARK);
      for (let i = 0; i < loop.length; i++) { const [z0, y0] = loop[i], [z1, y1] = loop[(i + 1) % 6], L = Math.hypot(z1 - z0, y1 - y0), n = Math.round(L / 0.17); for (let k = 0; k < n; k++) board(m, [x, y0 + (y1 - y0) * (k + 0.5) / n, z0 + (z1 - z0) * (k + 0.5) / n], [0.3, 0.035, L / n * 0.4], STEEL, { tilt: -Math.atan2(y1 - y0, z1 - z0) }); }
      for (let i = 0; i < 6; i++) { const z = -1.45 + i * 0.58, r = i === 0 || i === 5 ? 0.2 : 0.25; turned(m, [x + s * 0.17, i % 5 ? 0.4 : 0.47, z], [[r, 0], [r, 0.07], [r * 0.75, 0.08], [r * 0.7, 0.04], [r * 0.3, 0.05], [r * 0.25, 0.1], [0, 0.1]], (k) => (k < 1 ? DARK : k > 3 ? COPPER : STEEL), { sides: 14, dir: [s, 0, 0] }); }
      block(m, [x, 0.89, 0], [0.34, 0.02, 1.95], PLATE); block(m, [x + s * 0.32, 0.78, 0], [0.012, 0.12, 1.7], PLATE); block(m, [x, 1.0, 0.9], [0.2, 0.1, 0.4], STEEL, { bev: 0.03 }); pipe(m, [[s * 0.8, 0.95, 1.55], [s * 0.8, 1.12, 1.75], [s * 0.8, 1.12, 2.0]], 0.07, DARK, 8);
      turned(m, [s * 0.72, 0.98, -1.5], [[0.09, 0], [0.1, 0.1], [0.08, 0.11]], STEEL, { sides: 12, dir: [0, 0.1, -1] }); turned(m, [s * 0.72, 0.98, -1.5], [[0.08, 0.1], [0, 0.11]], AMBER, { sides: 12, dir: [0, 0.1, -1] });
    });
    plate(m, [[-1.95, 0.72], [-1.5, 0.36], [1.7, 0.36], [1.85, 0.7], [1.7, 1.14], [-0.95, 1.16]], 0.9, (a, b, t) => [t, b, a], PLATE); louvres(m, [0, 1.17, 1.3], 0.6, 1, 0.1, 0, STEEL); for (let i = 0; i < 6; i++) block(m, [0, 1.165, 0.98 + i * 0.12], [0.6, 0.02, 0.035], DARK, { tilt: 0.5 });
    turned(m, [0, 1.14, 0.15], [[0.8, 0], [0.8, 0.06], [0.7, 0.07]], COPPER, { sides: 22 }); plate(m, [[-0.62, -0.95], [0.62, -0.95], [0.84, -0.3], [0.78, 0.75], [0.5, 1.0], [-0.5, 1.0], [-0.78, 0.75], [-0.84, -0.3]], 0.29, (a, b, t) => [a, 1.49 + t, b + 0.15], PLATE, 0.8); block(m, [0, 1.5, -0.85], [0.26, 0.2, 0.16], STEEL, { bev: 0.05 });
    rod(m, [0, 1.52, -0.9], [0, 1.54, -2.85], 0.095, STEEL, { sides: 14, r1: 0.075 }); rod(m, [0, 1.53, -1.5], [0, 1.535, -1.95], 0.12, STEEL, { sides: 14 }); turned(m, [0, 1.54, -2.72], [[0.08, 0], [0.125, 0.02], [0.125, 0.22], [0.08, 0.24], [0.055, 0.24], [0.055, 0.1]], DARK, { sides: 14, dir: [0, 0, -1] });
    turned(m, [0.32, 1.78, 0.4], [[0.26, 0], [0.26, 0.1], [0.2, 0.14], [0, 0.15]], STEEL, { sides: 16 }); turned(m, [-0.3, 1.78, 0.35], [[0.1, 0], [0.1, 0.14], [0.06, 0.18], [0, 0.19]], (k) => (k === 0 ? AMBER : STEEL), { sides: 12 }); rod(m, [-0.5, 1.7, 0.9], [-0.55, 2.9, 1.05], 0.01, STEEL, { sides: 4 }); block(m, [0, 1.5, 1.2], [0.5, 0.16, 0.16], 0.2, { bev: 0.03 });
  },
  booster(m) { pad(m); rocket(m); },
  solar(m) {
    slab8(m, 0.14, 0.14, 0.76, CERAMIC); turned(m, [0, 0.28, 0], [[0.34, 0], [0.3, 0.1], [0.13, 0.2], [0.1, 1.3], [0.1, 2.0], [0, 2.0]], CERAMIC, { sides: 14 }); hoop(m, [0, 0.42, 0], 0.3, 0.014, GLOW); rod(m, [-1.5, 1.9, 0], [1.5, 1.9, 0], 0.05, STEEL); insulator(m, 0, 2.16, 0, 0.95); // two wings on an axle, leaning to the sun
    sides((s) => {
      const O = { tilt: 0.2 }, at = (x, y, z) => [x, 1.97 + y * cos(0.2) - z * sin(0.2), y * sin(0.2) + z * cos(0.2)]; block(m, at(s * 0.89, 0, 0), [0.75, 0.035, 1.17], CERAMIC, { ...O, bev: 0.02 });
      for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) block(m, at(s * 0.89 + (i - 0.5) * 0.72, 0.04, -0.855 + j * 0.57), [0.345, 0.012, 0.272], CELL, { ...O, bev: 0.008 }); for (const x of [0.4, 1.38]) block(m, at(s * x, -0.07, 0), [0.03, 0.04, 1.05], STEEL, O); rod(m, at(s * 0.4, -0.1, 0.8), [s * 0.1, 1.2, 0.05], 0.02, STEEL, { sides: 6 }); rod(m, at(s * 0.4, -0.1, -0.8), [s * 0.1, 1.2, -0.05], 0.02, STEEL, { sides: 6 });
    });
  },
  drone_hub(m) {
    slab8(m, 0.2, 0.2, 1.36, CERAMIC, 0.95); slab8(m, 0.46, 0.07, 1.2, PLATE); slab8(m, 0.56, 0.03, 1.12, DARK); for (const r of [1.0, 0.62]) hoop(m, [0, 0.595, 0], r, 0.016, GLOW, { n: 32, sides: 5 });
    sides((s) => block(m, [s * 0.2, 0.6, 0], [0.05, 0.012, 0.3], CERAMIC, { bev: 0.004 })); block(m, [0, 0.6, 0], [0.16, 0.012, 0.05], CERAMIC, { bev: 0.004 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; turned(m, [1.1 * cos(a), 0.59, 1.1 * sin(a)], [[0.045, 0], [0.04, 0.05], [0, 0.06]], i & 1 ? AMBER : GLOW, { sides: 8 }); block(m, [1.24 * cos(a), 0.21, 1.24 * sin(a)], [0.02, 0.1, 0.2], 0.2, { yaw: -a }); }
    turned(m, [-0.95, 0.5, -0.95], [[0.16, 0], [0.16, 0.2], [0.07, 0.28], [0.05, 1.3], [0, 1.31]], STEEL, { sides: 10 }); insulator(m, -0.95, 1.75, -0.95); turned(m, [-0.95, 1.5, -0.88], [[0, 0], [0.12, 0.03], [0.19, 0.1]], CERAMIC, { sides: 14, dir: [0.6, 0.4, 0.6], smooth: true }); block(m, [0.98, 0.75, -0.98], [0.2, 0.2, 0.14], STEEL, { yaw: -PI / 4 }); board(m, [0.88, 0.8, -0.88], [0.14, 0.1, 0.01], SCREEN, { yaw: -PI / 4 });
  },
  stardrive(m) {
    slab8(m, 0.18, 0.18, 1.46, CERAMIC, 0.95); slab8(m, 0.5, 0.14, 1.1, PLATE, 0.85); hoop(m, [0, 0.375, 0], 1.22, 0.02, GLOW, { n: 32 });
    sides((s) => { plate(m, [[0.75, 0.4], [1.3, 0.4], [1.42, 1.5], [1.36, 2.5], [1.12, 2.5]], 0.22, (a, b, t) => [s * a, b, t], CERAMIC, 0.94); plate(m, [[1.36, 2.46], [1.12, 2.46], [0.45, 3.2], [0.45, 3.42], [0.85, 3.4]], 0.18, (a, b, t) => [s * a, b, t], CERAMIC, 0.94); sides((f) => pipe(m, [[s * 1.0, 0.6, f * 0.22], [s * 1.28, 1.5, f * 0.23], [s * 1.2, 2.4, f * 0.2]], 0.016, GLOW, 5)); block(m, [s * 1.0, 1.85, 0], [0.16, 0.12, 0.12], COPPER, { bev: 0.03 }); rod(m, [s * 0.9, 1.85, 0], [s * 0.6, 1.85, 0], 0.07, STEEL, { r1: 0.02 }); });
    turned(m, [0, 3.2, 0], [[0.5, 0.02], [0.5, 0.22], [0.3, 0.3], [0, 0.3]], COPPER, { sides: 16 }); turned(m, [0, 3.22, 0], [[0, -0.5], [0.12, -0.2], [0.42, 0]], STEEL, { sides: 12 }); turned(m, [0, 0.62, 0], [[0.5, 0], [0.4, 0.12], [0.12, 0.35], [0, 0.6]], STEEL, { sides: 14 });
    turned(m, [0, 1.85, 0], Array.from({ length: 11 }, (_, i) => [0.4 * sin(i * PI / 10), -0.4 * cos(i * PI / 10)]), GLOW, { sides: 18, smooth: true }); hoop(m, [0, 1.85, 0], 0.62, 0.035, CERAMIC, { dir: [0.3, 1, 0.2], n: 32 }); hoop(m, [0, 1.85, 0], 0.74, 0.028, COPPER, { dir: [-0.5, 0.6, 0.7], n: 32 }); hoop(m, [0, 1.85, 0], 0.52, 0.016, GLOW, { dir: [0.8, 0.3, -0.5], n: 28 });
  },
  alembic(m) {
    sides((s) => { block(m, [s * 0.7, 0.42, 0], [0.12, 0.42, 0.5], 0.05, { bev: 0.04 }); sides((f) => glyph(m, [s * 0.822, 0.5 + f * 0.17, 0], 0.11, s * PI / 2, RUNE, s + f + 3)); }); block(m, [0, 0.9, 0], [0.9, 0.065, 0.62], 0, { bev: 0.035 }); block(m, [0, 0.3, 0], [0.62, 0.03, 0.42], wood(X)); for (const z of [-0.6, 0.6]) board(m, [0, 0.9, z * 1.03], [0.84, 0.014, 0.006], BRONZE);
    const flask = (x, z, s, aux, y = 1.12) => { turned(m, [x, y, z], [[0, 0], [0.2, 0.03], [0.29, 0.16], [0.28, 0.3], [0.16, 0.44], [0.065, 0.54], [0.055, 0.75], [0.075, 0.77], [0, 0.77]].map((p) => p.map((v) => v * s)), aux, { sides: 16, smooth: true }); hoop(m, [x, y + 0.6 * s, z], 0.068 * s, 0.014, BRONZE, { n: 12, sides: 5 }); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; rod(m, [x + 0.24 * s * cos(a), 0.965, z + 0.24 * s * sin(a)], [x + 0.21 * s * cos(a), y + 0.06 * s, z + 0.21 * s * sin(a)], 0.012, BRONZE, { sides: 5 }); } hoop(m, [x, y + 0.06 * s, z], 0.22 * s, 0.013, BRONZE, { n: 14, sides: 5 }); };
    flask(-0.45, 0, 1, POTION); flask(0.5, 0.08, 0.74, GLOW, 1.08); turned(m, [-0.45, 0.965, 0], [[0.1, 0], [0.09, 0.04], [0.04, 0.1], [0, 0.12]], GLOW, { sides: 10 }); // a blue flame under it
    pipe(m, [[-0.45, 1.86, 0], [-0.4, 2.02, 0], [-0.2, 2.0, 0], [0.05, 1.82, 0]], 0.035, BRONZE, 8); m.tube(Array.from({ length: 41 }, (_, i) => [0.05 + 0.13 * cos(i * 0.5 + 1.57), 1.82 - i * 0.017, 0.13 * sin(i * 0.5) - 0.0]), () => 0.018, 6, true, () => BRONZE); pipe(m, [[0.05, 1.14, 0.1], [0.2, 1.1, 0.1], [0.44, 1.5, 0.08], [0.5, 1.64, 0.08]], 0.02, BRONZE, 6);
    for (const [x, z, s, a] of [[0.05, 0.42, 0.28, POTION], [0.22, 0.45, 0.2, RUNE], [-0.75, 0.42, 0.24, RUNE], [0.75, -0.4, 0.3, POTION]]) turned(m, [x, 0.965, z], [[0, 0], [0.22, 0], [0.24, 0.1], [0.22, 0.4], [0.09, 0.55], [0.08, 0.75], [0.1, 0.78], [0, 0.78]].map((p) => p.map((v) => v * s)), a, { sides: 10 }); block(m, [-0.1, 0.36, 0.1], [0.16, 0.035, 0.12], wood(X), { yaw: 0.3 }); block(m, [-0.08, 0.43, 0.1], [0.15, 0.03, 0.11], BRONZE, { yaw: 0.1 });
  },
  plan_gate(m) {
    gateFrame(m);
    plate(m, [...Array.from({ length: 19 }, (_, i) => { const a = -0.45 + i / 18 * (PI + 0.9); return [1.33 * cos(a), 2.5 + 1.58 * sin(a)]; }), [-1.09, 0.56], [1.09, 0.56]], 0.03, (a, b, t) => [a, b, t], VEIL);
  },
  sanctuary(m) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, h = [2.35, 1.9, 2.2, 1.75, 2.4, 2.0][i]; monolith(m, 1.2 * cos(a), 1.2 * sin(a), 0.2, h, 0.14, -a, i); }
    turned(m, [0, 0, 0], [[0, 0], [0.62, 0], [0.6, 0.22], [0.5, 0.26], [0.48, 0.6], [0.56, 0.64], [0.54, 0.74], [0.3, 0.68], [0, 0.66]], ROUGH, { sides: 10, flat: true }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; pipe(m, [[1.1 * cos(a), -0.05, 1.1 * sin(a)], [0.75 * cos(a + 0.2), 0.12, 0.75 * sin(a + 0.2)], [0.52 * cos(a + 0.1), 0.45, 0.52 * sin(a + 0.1)], [0.5 * cos(a), 0.78, 0.5 * sin(a)]], (k) => 0.06 - k * 0.003, partCode(0, Y), 6); sprig(m, [0.52 * cos(a), 0.76, 0.52 * sin(a)], 0.22, 5); }
    gem(m, [0, 1.65, 0], 0.24, 0.6, GLOW); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5; gem(m, [0.42 * cos(a), 1.5 + (i & 1) * 0.3, 0.42 * sin(a)], 0.05, 0.14, GLOW, { sides: 5 }); } hoop(m, [0, 0.69, 0], 0.4, 0.016, RUNE);
  },
  planar_altar(m) {
    for (const [y, r] of [[0.1, 1.52], [0.3, 1.24], [0.5, 0.96]]) slab8(m, y, 0.098, r, 0.05, 0.96); hoop(m, [0, 0.6, 0], 0.72, 0.016, RUNE, { n: 32, sides: 5 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; glyph(m, [1.146 * sin(a), 0.3, 1.146 * cos(a)], 0.075, a, RUNE, i); }
    four((yaw, k) => { const P = (r, y, o = 0) => spin([r, y, o], yaw + PI / 4); turned(m, P(1.2, 0.35), [[0.2, 0], [0.16, 0.2], [0.1, 0.3], [0.09, 1.2], [0.13, 1.25], [0.13, 1.32], [0, 1.34]], 0, { sides: 6, flat: true }); sides((s) => pipe(m, [P(1.2, 1.66), P(1.2, 1.78, s * 0.13), P(1.18, 2.1, s * 0.16), P(1.1, 2.75, s * 0.1)], 0.032, BRONZE, 7)); gem(m, P(1.19, 2.14), 0.075, 0.2, GLOW, { sides: 5 }); sprig(m, P(1.28, 0.42), 0.2, 4 + (k & 1)); }); // tuning forks
    turned(m, [0, 0.58, 0], [[0.45, 0], [0.4, 0.12], [0.2, 0.3], [0.17, 0.7], [0.36, 0.95], [0.34, 1.0], [0, 0.94]], BRONZE, { sides: 12 }); gem(m, [0, 2.4, 0], 0.4, 0.75, GLOW, { sides: 8 }); for (const [r, d] of [[0.62, [0.2, 1, 0.1]], [0.72, [-0.6, 0.8, 0.3]]]) hoop(m, [0, 2.4, 0], r, 0.018, BRONZE, { dir: d, n: 32 });
  },
  scrying_dish(m) { // three roots grown up about a bowl of still, shining water
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; block(m, [0.44 * cos(a), 0.05, 0.44 * sin(a)], [0.15, 0.06, 0.11], ROUGH, { yaw: -a, bev: 0.035 }); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, P = (r, y, o) => [r * cos(a + o), y, r * sin(a + o)]; pipe(m, [P(0.5, 0.04, 0), P(0.24, 0.28, 0.5), P(0.2, 0.52, 1.1), P(0.4, 0.76, 1.6), P(0.6, 0.97, 1.8), P(0.53, 1.07, 1.95)], (k) => 0.075 - k * 0.004, 0, 7); }
    turned(m, [0, 0.62, 0], [[0, 0], [0.2, 0.02], [0.42, 0.12], [0.55, 0.28], [0.58, 0.34], [0.53, 0.34], [0.49, 0.26], [0, 0.24]], BRONZE, { sides: 28, smooth: true }); turned(m, [0, 0.62, 0], [[0.51, 0.292], [0.3, 0.3], [0, 0.302]], VEIL, { sides: 28 });
    hoop(m, [0, 0.965, 0], 0.555, 0.014, GLOW, { n: 32, sides: 5 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; glyph(m, [0.55 * cos(a), 0.8, 0.55 * sin(a)], 0.05, PI / 2 - a, RUNE, i); }
  },
  scrying_mirror(m) { // a tall plate of black glass between two carved horns, on a stepped foot
    for (const [y, w, d] of [[0.07, 0.72, 0.42], [0.2, 0.56, 0.3]]) block(m, [0, y, 0], [w, 0.065, d], 0.05, { bev: 0.03 });
    const rim = (r, h) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [r * cos(a), 1.3 + h * sin(a)]; });
    plate(m, rim(0.5, 0.94), 0.05, (a, b, t) => [a, b, t], 0.05); sides((s) => plate(m, rim(0.43, 0.86), 0.008, (a, b, t) => [a, b, s * 0.054 + t], VEIL)); m.tube(Array.from({ length: 41 }, (_, i) => [0.5 * cos(i / 40 * TAU), 1.3 + 0.94 * sin(i / 40 * TAU), 0]), () => 0.045, 8, false, () => BRONZE);
    sides((s) => { pipe(m, [[s * 0.44, 0.22, 0], [s * 0.64, 0.7, 0], [s * 0.68, 1.4, 0], [s * 0.56, 2.05, 0], [s * 0.3, 2.42, 0], [s * 0.12, 2.5, 0]], (k) => 0.085 - k * 0.0032, 0.05, 7); for (let i = 0; i < 4; i++) sides((f) => glyph(m, [s * (0.63 + 0.05 * sin(i)), 0.75 + i * 0.32, f * 0.085], 0.05, f > 0 ? 0 : PI, RUNE, i + (s > 0 ? 0 : 3))); });
    gem(m, [0, 2.42, 0], 0.07, 0.15, GLOW);
  },
  motorbike(m) { // its nose at -z, as the tank's
    const wheel = (z, w) => {
      hoop(m, [0, 0.34, z], 0.285, 0.056 * w, DARK, { dir: [1, 0, 0], n: 30, sides: 9 }); hoop(m, [0, 0.34, z], 0.236, 0.02, STEEL, { dir: [1, 0, 0], n: 26, sides: 6 }); rod(m, [-0.09, 0.34, z], [0.09, 0.34, z], 0.045, STEEL, { sides: 12 });
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, b = a + (k & 1 ? 0.5 : -0.5), s = k & 1 ? 1 : -1; rod(m, [s * 0.045, 0.34 + 0.04 * sin(b), z + 0.04 * cos(b)], [0, 0.34 + 0.232 * sin(a), z + 0.232 * cos(a)], 0.0045, STEEL, { sides: 4 }); }
      for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; block(m, [0, 0.34 + 0.34 * sin(a), z + 0.34 * cos(a)], [0.036 * w, 0.011, 0.016], DARK, { tilt: PI / 2 - a, bev: 0.004 }); }
    };
    wheel(-0.76, 0.95); wheel(0.7, 1.15);
    // the frame: a loop under the engine, the spine, the stays to the back wheel
    pipe(m, [[0, 0.93, -0.42], [0, 0.6, -0.36], [0, 0.26, -0.2], [0, 0.22, 0.2], [0, 0.42, 0.36], [0, 0.76, 0.3]], 0.024, PLATE, 9, 6); rod(m, [0, 0.92, -0.42], [0, 0.78, 0.32], 0.032, PLATE, { sides: 9 });
    sides((s) => {
      rod(m, [s * 0.05, 0.74, 0.3], [s * 0.1, 0.34, 0.7], 0.014, PLATE, { sides: 7 }); rod(m, [s * 0.05, 0.3, 0.28], [s * 0.1, 0.34, 0.7], 0.02, PLATE, { sides: 7 });
      for (let k = 0; k < 9; k++) hoop(m, [s * 0.1, 0.42 + k * 0.026, 0.62 - k * 0.013], 0.028, 0.006, STEEL, { n: 10, sides: 5 }); // the spring over it
      // the fork and what is on it
      rod(m, [s * 0.085, 0.34, -0.76], [s * 0.085, 0.98, -0.47], 0.02, STEEL, { sides: 10 }); rod(m, [s * 0.085, 0.52, -0.678], [s * 0.085, 0.99, -0.466], 0.029, PLATE, { sides: 10 });
      pipe(m, [[0, 1.02, -0.45], [s * 0.12, 1.07, -0.44], [s * 0.26, 1.08, -0.38], [s * 0.4, 1.03, -0.26]], 0.013, STEEL, 8, 5); rod(m, [s * 0.29, 1.073, -0.355], [s * 0.42, 1.022, -0.243], 0.02, DARK, { sides: 9 }); pipe(m, [[s * 0.27, 1.07, -0.4], [s * 0.36, 1.05, -0.36], [s * 0.41, 1.03, -0.3]], 0.006, STEEL, 5, 3);
      rod(m, [s * 0.05, 0.27, 0.08], [s * 0.25, 0.27, 0.08], 0.016, DARK, { sides: 7 }); // where your feet go
      block(m, [s * 0.155, 0.56, 0.66], [0.055, 0.13, 0.17], ROUGH, { bev: 0.03 }); for (const z of [0.58, 0.74]) board(m, [s * 0.213, 0.58, z], [0.004, 0.12, 0.012], BRONZE); // saddlebags
    });
    for (const y of [0.78, 0.97]) block(m, [0, y, y > 0.9 ? -0.475 : -0.562], [0.115, 0.018, 0.035], STEEL, { tilt: -0.42, bev: 0.008 });
    // mudguards
    for (const [z, a0, a1, w] of [[-0.76, 0.5, 2.5, 0.06], [0.7, 0.2, 2.6, 0.075]]) for (let k = 0; k < 12; k++) { const a = a0 + (a1 - a0) * (k + 0.5) / 12; block(m, [0, 0.34 + 0.395 * sin(a), z + 0.395 * cos(a)], [w, 0.006, 0.4 * (a1 - a0) / 23], PLATE, { tilt: PI / 2 - a, bev: 0.003 }); }
    // the engine: a crankcase, one finned cylinder leaning forward, a firebox behind it, and the pipe
    turned(m, [-0.1, 0.37, 0.0], [[0.1, 0], [0.145, 0.02], [0.145, 0.18], [0.1, 0.2], [0, 0.2]], STEEL, { sides: 20, dir: [1, 0, 0] }); turned(m, [0.1, 0.37, 0.0], [[0.075, 0], [0.07, 0.025], [0, 0.026]], COPPER, { sides: 16, dir: [1, 0, 0] });
    const lean = -0.26, up = (t) => [0, 0.48 + t * cos(lean), -0.03 + t * sin(lean)]; turned(m, up(0), [[0.062, 0], [0.062, 0.24], [0.075, 0.25], [0.07, 0.3], [0, 0.31]], STEEL, { sides: 14, dir: [0, cos(lean), sin(lean)] });
    for (let k = 0; k < 8; k++) turned(m, up(0.03 + k * 0.026), [[0.1, 0], [0.1, 0.009], [0.06, 0.01]], PLATE, { sides: 16, dir: [0, cos(lean), sin(lean)] });
    turned(m, [0, 0.4, 0.2], [[0.09, 0], [0.105, 0.02], [0.105, 0.2], [0.07, 0.24], [0, 0.245]], PLATE, { sides: 16 }); for (let k = 0; k < 3; k++) sides((s) => board(m, [s * 0.105, 0.45 + k * 0.045, 0.2], [0.004, 0.012, 0.04], AMBER)); // the fire, through its louvres
    pipe(m, [[0.05, 0.7, -0.12], [0.14, 0.62, -0.2], [0.15, 0.3, -0.12], [0.15, 0.24, 0.1], [0.16, 0.27, 0.45]], 0.022, COPPER, 9, 6); turned(m, [0.16, 0.27, 0.42], [[0.022, 0], [0.045, 0.06], [0.05, 0.44], [0.034, 0.5], [0.028, 0.44]], STEEL, { sides: 14, dir: [0, 0.12, 1] });
    // tank, saddle, lamps
    plate(m, [[-0.4, 0.9], [-0.36, 1.03], [-0.18, 1.09], [0.02, 1.0], [0.1, 0.86], [-0.05, 0.82], [-0.3, 0.84]], 0.125, (a, b, t) => [t, b, a], COPPER, 0.72); turned(m, [0, 1.075, -0.18], [[0.04, 0], [0.04, 0.025], [0, 0.03]], STEEL, { sides: 12 });
    plate(m, [[0.02, 0.87], [0.1, 0.92], [0.3, 0.88], [0.5, 0.95], [0.54, 0.9], [0.34, 0.8], [0.1, 0.82]], 0.13, (a, b, t) => [t, b, a], DARK, 0.75); for (const [x, z] of [[0.07, 0.42], [-0.07, 0.42]]) for (let k = 0; k < 5; k++) hoop(m, [x, 0.7 + k * 0.024, z], 0.022, 0.005, STEEL, { n: 9, sides: 4 });
    turned(m, [0, 0.93, -0.5], [[0.03, 0], [0.09, 0.05], [0.1, 0.12], [0.1, 0.15]], PLATE, { sides: 18, dir: [0, 0, -1], smooth: true }); turned(m, [0, 0.93, -0.64], [[0.09, 0], [0.06, 0.015], [0, 0.02]], AMBER, { sides: 18, dir: [0, 0, -1] }); hoop(m, [0, 0.93, -0.648], 0.096, 0.009, COPPER, { dir: [0, 0, 1], n: 20 });
    gauge(m, [0, 1.05, -0.47], [0, 0.8, 0.6], 0.05); block(m, [0, 0.615, 1.005], [0.035, 0.022, 0.018], AMBER, { bev: 0.006 });
    rod(m, [-0.06, 0.27, 0.14], [-0.3, 0.01, 0.2], 0.012, STEEL, { sides: 6 }); // its stand
  },
  hovercar(m) { // its nose at -z
    const hull = [[-1.42, 0.5], [-1.2, 0.34], [1.05, 0.32], [1.34, 0.46], [1.3, 0.72], [0.95, 0.8], [-0.75, 0.74], [-1.32, 0.6]];
    plate(m, hull, 0.62, (a, b, t) => [t, b, a], CERAMIC, 0.9); plate(m, hull.map(([z, y]) => [z * 0.94, 0.42 + (y - 0.5) * 0.34]), 0.66, (a, b, t) => [t, b, a], PLATE, 0.96);
    sides((s) => {
      // a pod fore and aft on each side, a ring of light beneath
      for (const z of [-0.88, 0.86]) {
        turned(m, [s * 0.76, 0.2, z], [[0.22, 0], [0.26, 0.05], [0.26, 0.2], [0.18, 0.3], [0, 0.33]], (k) => (k < 1 ? DARK : CERAMIC), { sides: 22, smooth: false }); hoop(m, [s * 0.76, 0.19, z], 0.19, 0.022, GLOW, { n: 24, sides: 6 }); hoop(m, [s * 0.76, 0.42, z], 0.235, 0.012, COPPER, { n: 24, sides: 5 });
        pipe(m, [[s * 0.76, 0.46, z], [s * 0.7, 0.6, z * 0.96], [s * 0.52, 0.64, z * 0.86]], 0.06, PLATE, 9, 6); rod(m, [s * 0.52, 0.4, z * 0.8], [s * 0.7, 0.36, z * 0.93], 0.03, STEEL, { sides: 8 });
        block(m, [s * 0.76, 0.09, z], [0.05, 0.09, 0.05], STEEL, { bev: 0.015 }); block(m, [s * 0.76, 0.012, z], [0.1, 0.012, 0.13], STEEL, { bev: 0.006 }); // its feet
      }
      plate(m, [[-0.62, 0.5], [0.62, 0.5], [0.56, 0.62], [-0.56, 0.62]], 0.05, (a, b, t) => [s * 0.69 + t, b, a], CERAMIC); board(m, [s * 0.745, 0.56, 0], [0.006, 0.014, 0.5], GLOW);
      plate(m, [[-0.55, 0.74], [0.5, 0.78], [0.62, 0.98], [0.3, 0.92], [-0.45, 0.86]], 0.035, (a, b, t) => [s * 0.52 + t, b, a], CERAMIC); // the sides of the cockpit
      plate(m, [[0.85, 0.72], [1.36, 0.78], [1.5, 1.2], [1.32, 1.2]], 0.022, (a, b, t) => [s * 0.46 + t, b, a], CERAMIC); // fins
      turned(m, [s * 0.42, 0.58, -1.3], [[0.055, 0], [0.07, 0.03], [0.06, 0.05], [0, 0.055]], (k) => (k > 1 ? AMBER : STEEL), { sides: 14, dir: [0, 0, -1] });
      block(m, [s * 0.25, 0.55, 1.3], [0.12, 0.03, 0.05], GLOW, { bev: 0.01 }); pipe(m, [[s * 0.5, 0.95, -0.52], [s * 0.42, 1.16, -0.68], [0, 1.22, -0.76]], 0.012, COPPER, 7, 6);
    });
    block(m, [0, 1.2, 1.4], [0.48, 0.016, 0.1], CERAMIC, { bev: 0.008 }); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) block(m, [(i - 1) * 0.3, 0.795 + k * 0.012, 0.72 + k * 0.3], [0.135, 0.008, 0.13], CELL, { tilt: 0.12, bev: 0.004 }); // what drinks the sun
    for (let i = 0; i < 3; i++) block(m, [(i - 1) * 0.3, 0.71 - 0.0 * i, -0.98], [0.135, 0.008, 0.16], CELL, { tilt: -0.24, bev: 0.004 });
    // the seat, and what is before it
    block(m, [0, 0.8, 0.12], [0.24, 0.05, 0.22], DARK, { bev: 0.03 }); block(m, [0, 1.02, 0.36], [0.23, 0.22, 0.045], DARK, { tilt: 0.2, bev: 0.03 });
    block(m, [0, 0.88, -0.6], [0.46, 0.09, 0.12], PLATE, { tilt: 0.35, bev: 0.03 }); board(m, [0, 0.965, -0.52], [0.2, 0.05, 0.006], SCREEN, { tilt: -0.75 }); hoop(m, [0, 0.99, -0.36], 0.13, 0.014, DARK, { dir: [0, 0.7, 0.7], n: 22, from: 0.5, to: PI * 2 - 0.5 }); rod(m, [0, 0.9, -0.5], [0, 0.99, -0.36], 0.018, STEEL, { sides: 8 });
  },
  strider(m) { // the throne alone, its nose at -z: its legs are drawn each by itself (meshStriderLeg, game/strider.js)
    const hull = [[-0.86, 0.6], [-0.62, 0.44], [0.6, 0.42], [0.82, 0.62], [0.62, 0.78], [-0.6, 0.78]];
    plate(m, hull, 0.4, (a, b, t) => [t, b, a], 0.05, 0.62); sides((s) => { pipe(m, hull.concat([hull[0]]).map(([z, y]) => [s * (0.4 - 0.1 * abs(y - 0.6)), y, z * 0.97]), 0.018, BRONZE, 14, 5); for (const z of [-0.5, 0, 0.5]) { orb(m, [s * 0.42, 0.62, z], 0.135, 0.05); hoop(m, [s * 0.5, 0.62, z], 0.09, 0.014, BRONZE, { dir: [1, 0, 0], n: 18 }); gem(m, [s * 0.55, 0.62, z], 0.04, 0.05, GLOW, { dir: [1, 0, 0] }); } for (let i = 0; i < 2; i++) glyph(m, [s * 0.408, 0.61, i * 0.5 - 0.25], 0.075, PI / 2, RUNE, i + 2); });
    // the throne: its seat, its arms, a tall back of blades with a stone set in it
    block(m, [0, 0.86, 0.12], [0.32, 0.08, 0.3], 0.05, { bev: 0.03 }); block(m, [0, 0.955, 0.1], [0.25, 0.03, 0.23], VEIL, { bev: 0.025 });
    sides((s) => { block(m, [s * 0.34, 1.0, 0.08], [0.045, 0.16, 0.26], 0.05, { bev: 0.02 }); block(m, [s * 0.34, 1.175, 0.02], [0.06, 0.025, 0.34], BRONZE, { bev: 0.012 }); gem(m, [s * 0.34, 1.23, -0.27], 0.045, 0.06, GLOW); });
    for (let i = -2; i <= 2; i++) { const h = 1.95 - abs(i) * 0.2, x = i * 0.15; plate(m, [[x - 0.072, 0.8], [x + 0.072, 0.8], [x + 0.072 + i * 0.02, h - 0.22], [x + i * 0.05, h], [x - 0.072 + i * 0.02, h - 0.22]], 0.04, (a, b, t) => [a, b, 0.42 + t + (b - 0.8) * 0.14 - abs(i) * 0.02], 0.05, 0.5); }
    gem(m, [0, 1.62, 0.48], 0.075, 0.13, GLOW); glyph(m, [0, 1.3, 0.432], 0.1, 0, RUNE, 4);
    // its brow: two horns, and the light it sees by
    sides((s) => pipe(m, [[s * 0.16, 0.7, -0.68], [s * 0.3, 0.86, -0.92], [s * 0.32, 1.06, -1.06], [s * 0.24, 1.22, -1.06]], (k) => 0.05 - k * 0.0035, 0.05, 11, 7)); gem(m, [0, 0.62, -0.88], 0.07, 0.1, GLOW, { dir: [0, 0, -1] });
  },
  carpet(m) { // its front at -z; the shader weaves the pattern, and sends the waves along it
    const RUG = partCode(8, 0), TASSEL = partCode(7, 3), nx = 12, nz = 24, W = 0.72, L = 1.18; for (const f of [1, -1]) { const at = Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => m.v((i / nx * 2 - 1) * W, f * 0.012, (j / nz * 2 - 1) * L, RUG))); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [at[j][i], at[j + 1][i], at[j + 1][i + 1], at[j][i + 1]]; m.quad(...(f > 0 ? q : q.reverse())); } }
    sides((s) => { for (let j = 0; j < nz; j++) rod(m, [s * W, 0, (j / nz * 2 - 1) * L], [s * W, 0, ((j + 1) / nz * 2 - 1) * L], 0.016, TASSEL, { sides: 5 }); });
    for (const e of [-1, 1]) for (let i = 0; i < 25; i++) { const x = (i / 24 * 2 - 1) * (W - 0.02), l = 0.13 + rr(-0.015, 0.02); rod(m, [x, 0, e * L], [x + rr(-0.01, 0.01), 0, e * (L + l)], 0.008, TASSEL, { sides: 4 }); }
  },
};
// a standing stone, rough and leaning a little, moss at its foot
function monolith(m, x, z, w, h, d, yaw, k, cut = true) {
  const lean = 0.05 * sin(k * 2.3), rows = [], N = 6, S = 8;
  for (let j = 0; j <= N; j++) { const t = j / N, f = (1 - 0.28 * t * t) * (j === N ? 0.72 : 1); rows.push(Array.from({ length: S }, (_, i) => { const a = (i + 0.5) / S * TAU, q = 1 + 0.12 * sin(i * 3.1 + j * 1.7 + k), p = spin([w * 1.15 * Math.sign(cos(a)) * abs(cos(a)) ** 0.6 * f * q + lean * t * h, 0, d * 1.15 * Math.sign(sin(a)) * abs(sin(a)) ** 0.6 * f * q], yaw); return [x + p[0], t * h * (j === N ? 1 + 0.04 * sin(i + k) : 1) - 0.05, z + p[2]]; })); }
  const v = (p) => m.v(...p, ROUGH), ids = rows.map((r) => r.map(v)); for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const n = (i + 1) % S; m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][n], ids[j][n]); }
  const top = rows[N].map(v); for (let i = 1; i < S - 1; i++) m.tri(top[0], top[i + 1], top[i]);
  if (cut) sides((s) => { for (let i = 0; i < 3; i++) { const y = h * (0.35 + i * 0.17), p = spin([lean * y, 0, s * d * 1.17 * (1 - 0.28 * (y / h) ** 2)], yaw); glyph(m, [x + p[0], y, z + p[2]], h * 0.045, yaw + (s > 0 ? 0 : PI), RUNE, k + i); } }); sprig(m, [x + w, 0.04, z + d], 0.2, 4);
}
// a belt on rollers between two rails, L long; h: the height of its top
function belt(m, L, y = 0.22) {
  board(m, [0, y, 0], [0.42, 0.045, L / 2], AMBER); sides((s) => { block(m, [s * 0.49, y + 0.04, 0], [0.045, 0.11, L / 2], PLATE, { bev: 0.015 }); block(m, [s * 0.49, y + 0.155, 0], [0.06, 0.015, L / 2], PLATE, { bev: 0.006 }); });
  const n = Math.round(L / 0.55); for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * L / n; rod(m, [-0.5, y - 0.09, z], [0.5, y - 0.09, z], 0.04, PLATE, { sides: 7 }); sides((s) => bolt(m, [s * 0.535, y + 0.04, z], [s, 0, 0], 0.024, PLATE)); }
  if (L > 2) for (const z of [-1.2, 1.2]) sides((s) => block(m, [s * 0.44, 0.07, z], [0.05, 0.07, 0.07], PLATE)); else block(m, [0, 0.05, 0], [0.46, 0.04, 0.08], PLATE);
}
const slab = (m, p) => block(m, p, [0.15, 0.03, 0.15], STEEL, { bev: 0.012 });

// what the fallen peoples left: 0 iron bunker, 1 broken spire, 2 cracked gate, 3 stone circle, 4 wreckage of their last war
const RUINS = [
  (m) => {
    plate(m, [[-2.3, 0], [2.3, 0], [1.95, 1.95], [-1.95, 1.95]], 1.75, (a, b, t) => [a, b, t], CONCRETE, 0.94); block(m, [0.1, 2.06, 0], [2.15, 0.13, 1.8], PLATE, { roll: 0.02, bev: 0.04 }); for (let i = 0; i < 4; i++) block(m, [-1.7 + i * 1.1, 1.0, 1.72], [0.07, 1.0, 0.09], STEEL, { tilt: -0.04 });
    block(m, [0, 0.62, 1.84], [0.72, 0.64, 0.07], STEEL, { bev: 0.04 }); block(m, [0.22, 0.58, 1.98], [0.5, 0.55, 0.05], PLATE, { yaw: -0.32 }); hoop(m, [0.22, 0.62, 2.07], 0.17, 0.02, COPPER, { dir: [0.3, 0, 1], n: 16 }); for (const [x, w] of [[-1.2, 0.35], [1.25, 0.3]]) { board(m, [x, 1.4, 1.76], [w, 0.07, 0.04], DARK); block(m, [x, 1.52, 1.82], [w + 0.08, 0.03, 0.1], STEEL); }
    turned(m, [1.35, 2.1, -0.8], [[0.6, 0], [0.5, 0.3], [0.44, 1.6], [0.5, 1.62], [0.5, 1.74], [0.43, 1.76], [0.4, 2.3]], (k) => (k > 2 && k < 5 ? COPPER : PLATE), { sides: 14 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; plate(m, [[-0.16, 0], [0.16, 0], [rr(-0.1, 0.1), rr(0.15, 0.6)]], 0.02, (u, v, t) => [1.35 + (0.4 + t) * cos(a) - u * sin(a), 4.38 + v, -0.8 + (0.4 + t) * sin(a) + u * cos(a)], PLATE); } // the torn top of its stack
    block(m, [-1.2, 2.42, 1.1], [0.3, 0.24, 0.22], STEEL, { bev: 0.04 }); board(m, [-1.2, 2.45, 1.325], [0.23, 0.15, 0.008], AMBER); for (let i = 0; i < 9; i++) block(m, [rr(-2.4, 2.4), 0.12, rr(2.0, 2.5) * (i & 1 ? 1 : -1)], [rr(0.1, 0.3), rr(0.07, 0.16), rr(0.1, 0.25)], CONCRETE, { yaw: i, roll: rr(-0.4, 0.4), bev: 0.04 });
    for (let i = 0; i < 5; i++) pipe(m, [[-2.0 + i * 0.1, 1.85, -1.2 + i * 0.3], [-2.2, 2.2, -1.2 + i * 0.3], [-2.5 - i * 0.04, 2.25 + i * 0.05, -1.1 + i * 0.3]], 0.018, DARK, 5, 2);
  },
  (m) => {
    slab8(m, 0.2, 0.2, 1.85, 0, 0.95); slab8(m, 0.52, 0.12, 1.35, 0.2, 0.92); hoop(m, [0, 0.42, 0], 1.55, 0.02, GLOW, { n: 36 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, H = [6.2, 4.6, 5.5][i]; plate(m, [[0.12, 0.6], [0.95, 0.6], [0.62, 2.4], [0.36, H], [0.2, H - 0.4]], 0.16, (u, v, t) => spin([u, v, t], a), i ? 0 : CERAMIC, 0.8); sides((s) => pipe(m, [[0.75, 0.8, s * 0.165], [0.5, 2.4, s * 0.15], [0.32, H - 0.7, s * 0.135]].map((p) => spin(p, a)), 0.014, GLOW, 5, 2)); } // three blades of a spire, one snapped short
    turned(m, [0, 0.64, 0], [[0.3, 0], [0.22, 0.2], [0.2, 0.5], [0, 0.5]], 0.3, { sides: 12 }); turned(m, [0, 1.2, 0], [[0, 0], [0.18, 0.2], [0.18, 0.9], [0, 1.1]], GLOW, { sides: 6, flat: true }); gem(m, [0.02, 6.35, 0.02], 0.16, 0.34, GLOW);
    for (const [x, y, z, yaw, r] of [[1.75, 1.0, 0.5, 0.3, 0.45], [-1.7, 0.75, -0.6, 2.2, -0.6]]) { block(m, [x, y, z], [0.85, 0.04, 0.65], CERAMIC, { yaw, roll: r, bev: 0.02 }); for (const u of [-0.42, 0.42]) block(m, [x + u * cos(yaw) * cos(r) - 0.04 * sin(r) * cos(yaw), y + u * sin(r) + 0.045 * cos(r), z - u * sin(yaw) * cos(r)], [0.38, 0.012, 0.58], CELL, { yaw, roll: r, bev: 0.006 }); rod(m, [x, 0.1, z], [x, y, z], 0.05, 0.3); }
    for (let i = 0; i < 8; i++) plate(m, [[0, 0], [rr(0.15, 0.4), 0.05], [0.1, rr(0.2, 0.5)]], 0.03, (u, v, t) => spin([1.6 + u, 0.06 + t + v * 0.15, v], i * 0.8 + 0.3), 0);
  },
  (m) => {
    for (let i = 0; i < 5; i++) block(m, [-1.92 + i * 0.96, 0.13 + (i === 3 ? -0.04 : 0), 0], [0.47, 0.14, 1.05], 0.04, { yaw: i === 3 ? 0.05 : 0, bev: 0.04 }); for (let i = 0; i < 4; i++) block(m, [-1.5 + i, 0.4, 0], [0.49, 0.13, 0.78], 0.06, { bev: 0.04 });
    sides((s) => { for (let i = 0; i < 5; i++) { block(m, [s * 1.75 + rr(-0.03, 0.03), 0.98 + i * 0.82, rr(-0.03, 0.03)], [0.42 - i * 0.015, 0.405, 0.46 - i * 0.012], rr(0, 0.1), { yaw: rr(-0.05, 0.05), bev: 0.05 }); sides((f) => glyph(m, [s * 1.75, 1.0 + i * 0.82, f * 0.49], 0.17, f > 0 ? 0 : PI, RUNE, i + (s > 0 ? 2 : 5))); } });
    for (const [x, w] of [[-1.45, 0.78], [1.3, 0.92]]) block(m, [x, 5.02, 0], [w, 0.34, 0.52], 0.05, { roll: x < 0 ? -0.02 : 0.03, bev: 0.06 }); gem(m, [-0.15, 4.95, 0], 0.4, 0.62, GLOW); // its lintel has parted about the keystone
    block(m, [1.35, 0.72, 0.95], [0.4, 0.2, 0.3], 0.02, { yaw: 0.7, roll: 0.3, bev: 0.05 }); turned(m, [0, 0.52, 0.45], [[0.3, 0], [0.22, 0.1], [0.14, 0.2], [0.13, 0.65], [0.3, 0.8], [0.3, 0.86], [0, 0.86]], 0.03, { sides: 6, flat: true }); gem(m, [0, 1.68, 0.45], 0.13, 0.22, GLOW);
    for (let i = 0; i < 9; i++) turned(m, [rr(-2.4, 2.4), -0.1, rr(1.0, 1.7) * (i & 1 ? 1 : -1)], [[0.2, 0], [0.18, rr(0.2, 0.7)], [0, rr(0.75, 1)]], 0.05, { sides: 6, flat: true, dir: [rr(-0.5, 0.5), 1, rr(-0.5, 0.5)] });
  },
  (m) => {
    for (let i = 0; i < 7; i++) { if (i === 5) { block(m, [2.1 * cos(i / 7 * TAU), 0.26, 2.1 * sin(i / 7 * TAU)], [1.2, 0.26, 0.34], ROUGH, { yaw: 0.6, roll: 0.05, bev: 0.12 }); continue; } const a = i / 7 * TAU; monolith(m, 2.15 * cos(a), 2.15 * sin(a), 0.34, 2.5 + (i % 3) * 0.55, 0.22, PI / 2 - a, i); } // one has fallen
    { const a0 = 0, a1 = TAU / 7, p = [0, 1, 2].map((k) => [2.15 * cos(a0), 2.6, 2.15 * sin(a0)][k] * 0.5 + [2.15 * cos(a1), 2.95, 2.15 * sin(a1)][k] * 0.5); block(m, [p[0], p[1], p[2]], [1.15, 0.17, 0.26], ROUGH, { yaw: Math.atan2(-(sin(a1) - sin(a0)), cos(a1) - cos(a0)), roll: 0.28, bev: 0.08 }); }
    turned(m, [0, -0.1, 0], [[0, 0], [0.8, 0], [0.76, 0.5], [0.6, 0.55], [0.62, 0.9], [0.5, 1.0], [0, 0.97]], ROUGH, { sides: 9, flat: true }); hoop(m, [0, 0.905, 0], 0.38, 0.02, RUNE); gem(m, [0, 1.95, 0], 0.28, 0.68, GLOW);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pipe(m, [[1.7 * cos(a), -0.06, 1.7 * sin(a)], [1.1 * cos(a + 0.2), 0.1, 1.1 * sin(a + 0.2)], [0.72 * cos(a + 0.1), 0.4, 0.72 * sin(a + 0.1)], [0.55 * cos(a), 0.92, 0.55 * sin(a)]], (k) => 0.09 - k * 0.005, partCode(0, Y), 6); sprig(m, [0.6 * cos(a), 0.9, 0.6 * sin(a)], 0.28, 5); }
  },
  (m) => {
    const R = 1.15; for (let i = 0; i < 9; i++) { const a = 0.15 + i * 0.3, l = [1.6, 1.5, 1.7, 1.3, 1.75, 1.1, 1.5, 1.2, 0.8][i]; block(m, [-0.4 + rr(-0.1, 0.1), 0.2 + R * sin(a), R * cos(a)], [l, 0.19, 0.035], i % 3 ? PLATE : DARK, { tilt: -a - PI / 2 + PI, bev: 0.015 }); } // half a hull, its ribs showing
    for (let k = 0; k < 5; k++) hoop(m, [-1.8 + k * 0.75, 0.2, 0], R - 0.1, 0.05, STEEL, { dir: [1, 0, 0], n: 14, from: -0.1, to: PI - 0.3 * (k & 1) }); turned(m, [1.35, 0.55, 0.35], [[0.5, 0], [0.5, 0.5], [0.4, 0.75], [0.28, 0.8], [0.22, 0.3]], (k) => (k > 1 ? DARK : COPPER), { sides: 14, dir: [1, 0.25, 0.3] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; block(m, [1.4 + 0.02 * i, 0.6 + 0.5 * cos(a), 0.36 + 0.5 * sin(a)], [0.22, 0.03, 0.05], STEEL, { roll: 0.25, yaw: -0.25 }); } plate(m, [[0, 0], [1.3, 0.1], [0.9, 0.7], [0.2, 0.55]], 0.03, (a, b, t) => [0.2 + a, 1.15 + t + a * 0.35, -0.9 + b], PLATE);
    gem(m, [0.1, 0.85, 0.5], 0.2, 0.34, AMBER, { dir: [0.4, 1, 0.2] }); for (let i = 0; i < 5; i++) pipe(m, [[0.1, 0.7, 0.45], [rr(-0.5, 0.6), rr(0.9, 1.4), rr(0.6, 1.1)], [rr(-0.9, 0.9), 0.04, rr(1.2, 1.7)]], 0.022, i & 1 ? DARK : COPPER, 5, 5); for (let i = 0; i < 8; i++) block(m, [rr(-2, 2), 0.05, rr(0.9, 1.7) * (i & 1 ? 1 : -1)], [rr(0.08, 0.35), 0.02, rr(0.06, 0.25)], i & 1 ? PLATE : COPPER, { yaw: i, roll: rr(-0.3, 0.3), tilt: rr(-0.3, 0.3), bev: 0.005 });
  },
];
// the four kinds of forge that stand at the heart of a dungeon: 0 pool, 1 table, 2 reliquary, 3 press. Their materials differ (game/sanctums.js),
// so they keep to codes that all of them have: plain below 0.3, trim at 0.4, and light
const FORGES = [
  (m) => {
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; block(m, [1.12 * cos(a), 0.3, 1.12 * sin(a)], [0.17, 0.32, 0.345], 0.05, { yaw: -a, bev: 0.035 }); block(m, [1.12 * cos(a), 0.65, 1.12 * sin(a)], [0.22, 0.05, 0.36], 0.2, { yaw: -a, bev: 0.025 }); glyph(m, [1.295 * cos(a), 0.32, 1.295 * sin(a)], 0.13, PI / 2 - a, GLOW, i); }
    turned(m, [0, 0, 0], [[1.0, 0.1], [0, 0.1]], 0, { sides: 20 }); turned(m, [0, 0, 0], [[0.98, 0.54], [0.5, 0.55], [0, 0.56]], POTION, { sides: 24 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 10, p = [1.42 * cos(a), 0, 1.42 * sin(a)]; turned(m, p, [[0, 0], [0.2, 0], [0.16, 0.16], [0.1, 0.2], [0.085, 1.3], [0.14, 1.4], [0.14, 1.46], [0, 1.46]], 0.05, { sides: 6, flat: true }); hoop(m, [p[0], 1.22, p[2]], 0.1, 0.02, 0.4, { n: 12, sides: 5 }); gem(m, [p[0], 1.68, p[2]], 0.09, 0.2, GLOW); }
    for (let i = 0; i < 3; i++) hoop(m, [0, 0.565, 0], 0.25 + i * 0.25, 0.012, 0.4, { n: 24, sides: 4 });
  },
  (m) => {
    for (const [y, w, d] of [[0.07, 1.22, 0.82], [0.21, 1.08, 0.68]]) block(m, [0, y, 0], [w, 0.07, d], 0.05, { bev: 0.03 });
    sides((s) => { plate(m, [[-0.46, 0.28], [0.46, 0.28], [0.5, 1.02], [-0.5, 1.02]], 0.15, (a, b, t) => [s * 0.76 + t, b, a], 0.1); hoop(m, [s * 0.92, 0.65, 0], 0.2, 0.02, 0.4, { dir: [1, 0, 0] }); gem(m, [s * 0.93, 0.65, 0], 0.07, 0.12, GLOW); });
    block(m, [0, 1.13, 0], [1.1, 0.1, 0.64], 0.05, { bev: 0.035 }); hoop(m, [0, 1.235, 0], 0.46, 0.02, GLOW, { n: 32 }); hoop(m, [0, 1.235, 0], 0.53, 0.014, 0.4, { n: 32 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; board(m, [0.23 * cos(a), 1.234, 0.23 * sin(a)], [0.2, 0.005, 0.01], GLOW, { yaw: -a }); } sides((s) => { for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) glyph(m, [x, 1.13, s * 0.642], 0.06, s > 0 ? 0 : PI, GLOW, Math.round(x * 5 + 9)); });
    gem(m, [0, 1.95, 0], 0.22, 0.42, GLOW); sides((s) => { pipe(m, [[s * 0.92, 1.2, 0], [s * 0.95, 1.7, 0], [s * 0.6, 2.15, 0], [s * 0.3, 2.1, 0]], (k) => 0.05 - k * 0.0025, 0.4, 7); });
  },
  (m) => {
    slab8(m, 0.12, 0.12, 1.2, 0.05, 0.96); slab8(m, 0.32, 0.08, 0.98, 0.15, 0.94); hoop(m, [0, 0.405, 0], 0.7, 0.02, GLOW, { n: 32 });
    four((yaw) => { const P = (r, y) => spin([r, y, 0], yaw + PI / 4); pipe(m, [P(1.02, 0.22), P(1.16, 0.8), P(1.1, 1.5), P(0.86, 2.15), P(0.62, 2.3)], (k) => 0.09 - k * 0.0035, 0.08, 7); gem(m, P(0.56, 2.32), 0.06, 0.12, GLOW, { sides: 5 }); hoop(m, P(1.12, 1.4), 0.085, 0.02, 0.4, { n: 12, sides: 5 }); });
    const c = 0.2; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (abs(x) + abs(y) + abs(z) > 1) block(m, [x * 0.31, 1.45 + y * 0.31, z * 0.31], [0.145, 0.145, 0.145], (x + y + z) & 1 ? c : 0.05, { bev: 0.025 }); block(m, [0, 1.45, 0], [0.37, 0.37, 0.37], GLOW, { bev: 0.05 }); // a box of boxes, the light inside showing between
  },
  (m) => {
    block(m, [0, 0.1, 0], [1.25, 0.1, 0.85], 0.05, { bev: 0.03 }); block(m, [0, 0.36, 0.05], [1.1, 0.16, 0.66], 0.1, { bev: 0.04 }); for (const x of [-1.1, 1.1]) for (const z of [-0.7, 0.7]) bolt(m, [x, 0.2, z], [0, 1, 0], 0.05, 0.4);
    sides((s) => { turned(m, [s * 0.92, 0.2, -0.42], [[0.22, 0], [0.22, 0.14], [0.14, 0.18], [0.14, 1.1], [0.18, 1.14], [0.18, 1.24], [0.09, 1.26], [0.09, 1.8], [0, 1.8]], (k) => (k === 6 || k === 7 ? 0.31 : k > 3 ? 0.4 : 0.1), { sides: 14 }); pipe(m, [[s * 1.06, 0.5, -0.42], [s * 1.22, 0.8, -0.35], [s * 1.2, 1.5, -0.3], [s * 1.0, 1.95, -0.42]], 0.035, 0.4, 7); });
    block(m, [0, 2.13, -0.42], [1.18, 0.17, 0.25], 0.12, { bev: 0.04 }); block(m, [0, 1.9, -0.36], [0.3, 0.12, 0.22], 0.31, { bev: 0.03 }); rod(m, [0, 1.8, -0.3], [0, 1.5, -0.3], 0.12, 0.31, { sides: 14 }); turned(m, [0, 1.2, -0.3], [[0, 0], [0.14, 0.02], [0.2, 0.3], [0, 0.31]], GLOW, { sides: 14 }); // the ram, hot from the last blow
    block(m, [0, 0.66, 0], [0.5, 0.15, 0.34], 0.31, { bev: 0.03 }); block(m, [0, 0.87, -0.1], [0.72, 0.07, 0.3], 0.31, { bev: 0.02 }); rod(m, [-0.5, 0.99, -0.1], [0.5, 0.99, -0.1], 0.05, GLOW); for (const x of [-0.66, 0.66]) rod(m, [x * 0.75, 0.99, -0.1], [x * 1.15, 0.99, -0.1], 0.1, 0.4, { sides: 12 });
    block(m, [0.75, 0.9, 0.45], [0.2, 0.14, 0.03], 0.31, { tilt: -0.5 }); board(m, [0.75, 0.915, 0.48], [0.15, 0.09, 0.006], SCREEN, { tilt: -0.5 }); for (let i = 0; i < 3; i++) rod(m, [-0.9 + i * 0.1, 0.5, 0.5], [-0.9 + i * 0.1, 0.82, 0.6], 0.016, 0.4, { sides: 6 });
  },
];
const orb = (m, c, r, aux) => turned(m, c, Array.from({ length: 9 }, (_, i) => [r * sin(i / 8 * PI), -r * cos(i / 8 * PI)]), aux, { sides: 14, smooth: true });
const ready = (seed, f, ...a) => { const m = new Mesh(); rseed(seed); f(m, ...a); return m; };
export const isMachine = (type) => type in MADE;
export const meshPad = () => ready(951, pad), meshRocket = () => ready(952, rocket), meshGateFrame = () => ready(953, gateFrame);
export const meshMachine = (type) => ready(500 + Object.keys(MADE).indexOf(type) * 13, MADE[type]);
// a leg of the obsidian strider, up +y from its upper joint: 0 the thigh, 1 the shin, which comes to a point
const striderLeg = (m, part) => {
  if (!part) { turned(m, [0, 0, 0], [[0.05, 0], [0.095, 0.1], [0.075, 0.5], [0.06, 1.4], [0.045, 1.5]], 0.05, { sides: 7, flat: true }); for (const y of [0.16, 1.32]) hoop(m, [0, y, 0], 0.088 - y * 0.018, 0.013, BRONZE, { n: 14 }); for (let i = 0; i < 3; i++) hoop(m, [0, 0.5 + i * 0.2, 0], 0.076 - i * 0.004, 0.006, RUNE, { n: 12 }); orb(m, [0, 1.5, 0], 0.082, 0.05); return; }
  turned(m, [0, 0, 0], [[0.045, 0], [0.085, 0.16], [0.06, 0.75], [0.034, 1.55], [0.003, 2.05]], 0.05, { sides: 6, flat: true }); hoop(m, [0, 0.16, 0], 0.088, 0.011, BRONZE, { n: 14 }); for (const a of [0, PI]) plate(m, [[0.04, 0.2], [0.13, 0.34], [0.05, 0.95]], 0.012, (x, y, t) => [x * cos(a), y, t], 0.05, 0.4); rod(m, [0, 1.52, 0], [0, 1.62, 0], 0.037, GLOW, { sides: 6 });
};
export const meshStriderLeg = (part) => ready(870 + part, striderLeg, part);
export const meshRuin = (kind = 0) => ready(820 + kind, RUINS[kind]);
export const meshSanctumForge = (kind = 0) => ready(840 + kind, FORGES[kind]);
export const meshBeltSeg = () => ready(1, belt, 1.65, 0.18);
