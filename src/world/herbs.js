// ============================================================================
// herbs: the food plant of each region, and what it looks like
// ============================================================================
import { Mesh, PI, TAU, cos, max, mix, rr, rseed, sin } from '../engine/math.js';
import { CELLS, LeafMesh, leafStrip } from './foliage.js';

// in the order of their meshes. r: how near you have to aim; reach: room it needs; lo, hi: heights it grows at
export const HERBS = [
  { home: 'north', item: 'frostroot', name: 'Frostroot', r: 0.5, mid: 0.2, reach: 0.4, lo: 1.8, hi: 30, qty: 2 },
  { home: 'south', item: 'prickly_pear', name: 'Prickly Pear Cactus', r: 0.65, mid: 0.5, reach: 0.6, lo: 1.8, hi: 24, qty: 2 },
  { home: 'west', item: 'ember_pepper', name: 'Ember Pepper Bush', r: 0.6, mid: 0.4, reach: 0.5, lo: 1.8, hi: 26, qty: 2 },
  { home: 'east', item: 'glowcap', name: 'Glowcap Mushrooms', r: 0.5, mid: 0.2, reach: 0.4, lo: 1.6, hi: 26, qty: 2 },
];

// what a part is made of (aux, read as mat 25 in wgsl.js)
const PAD = 0, FRUIT = 0.1, SPINE = 0.2, ROOT = 0.3, CROWN = 0.4, PEPPER = 0.5, TWIG = 0.6, STALK = 0.7, CAP = 0.8, SPOT = 0.9;

// an egg with radii r about c, turned by yaw about the vertical after leaning by lean towards its own x
function blob(m, c, r, aux, { yaw = 0, lean = 0, N = 12, M = 8, from = 0 } = {}) {
  const put = (x, y, z) => {
    const a = x * cos(lean) + y * sin(lean), b = y * cos(lean) - x * sin(lean);
    return m.v(c[0] + a * cos(yaw) + z * sin(yaw), c[1] + b, c[2] - a * sin(yaw) + z * cos(yaw), aux);
  };
  const g = [];
  for (let i = 0; i <= M; i++) {
    const th = mix(from, PI, i / M) , row = []; // from the bottom (0) to the top
    for (let k = 0; k < N; k++) { const ph = k / N * TAU; row.push(put(r[0] * sin(th) * cos(ph), -r[1] * cos(th), r[2] * sin(th) * sin(ph))); }
    g.push(row);
  }
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][j], g[i][j]); }
}

function frostroot(m, lm) { // a swollen root half out of the ground under a rosette of stiff, pale leaves
  for (const [x, z, s] of [[0, 0, 1], [0.26, 0.12, 0.7], [-0.12, 0.26, 0.6]]) {
    blob(m, [x, 0.05 * s, z], [0.13 * s, 0.14 * s, 0.13 * s], ROOT, { N: 14 });
    blob(m, [x, 0.17 * s, z], [0.05 * s, 0.05 * s, 0.05 * s], CROWN, { N: 8, M: 5 });
    for (let i = 0, n = s === 1 ? 8 : 6; i < n; i++) {
      const a = i * 2.39996 + x * 9, L = rr(0.30, 0.42) * s, up = mix(1.3, 0.55, i / n), dx = cos(a), dz = sin(a);
      leafStrip(lm, { path: (u) => [x + dx * L * u * 0.8, 0.17 * s + L * (up * u - 0.75 * u * u), z + dz * L * u * 0.8], yaw: a, width: L * 0.55, sag: -0.04 * s, roll: rr(-0.2, 0.2), cell: CELLS.ear[0], segs: 4, aux: (u) => 0.25 + 0.7 * u });
    }
  }
}

function pear(m) { // flat pads growing out of each other's rims, with fruit along the top ones
  const pad = (x, y, z, yaw, lean, h, depth) => {
    const tx = sin(lean) * cos(yaw), tz = -sin(lean) * sin(yaw), ty = cos(lean), c = [x + tx * h * 0.9, y + ty * h * 0.9, z + tz * h * 0.9];
    blob(m, c, [h * 0.74, h, h * 0.17], PAD, { yaw, lean, N: 18, M: 12 });
    const at = (a, out) => { // a point on the rim, a from the top
      const u = sin(a) * h * 0.74 * out, v = cos(a) * h * out;
      return [c[0] + (u * cos(lean) + v * sin(lean)) * cos(yaw), c[1] + v * cos(lean) - u * sin(lean), c[2] - (u * cos(lean) + v * sin(lean)) * sin(yaw)];
    };
    for (let i = 0; i < 22; i++) { // spines, in tufts on both faces
      const a = rr(0, TAU), q = Math.sqrt(rr(0, 0.75)), p = at(a, q), s = i & 1 ? 1 : -1, o = h * 0.17 * Math.sqrt(max(0, 1 - q * q)), n = [sin(yaw) * s, 0, cos(yaw) * s];
      const b = [p[0] + n[0] * o * 0.9, p[1], p[2] + n[2] * o * 0.9];
      m.tube([b, [b[0] + n[0] * 0.05 + rr(-0.02, 0.02), b[1] + rr(-0.015, 0.03), b[2] + n[2] * 0.05 + rr(-0.02, 0.02)]], (k) => 0.004 - 0.003 * k, 3, false, () => SPINE);
    }
    if (depth) for (const a of depth === 2 ? [-0.75, 0.65] : [rr(-0.5, 0.5)]) { const p = at(a, 0.93); pad(...p, yaw + rr(-0.5, 0.5), lean + a * 0.75, h * rr(0.72, 0.84), depth - 1); }
    if (depth < 2) for (let k = depth ? 1 : -1; k <= 1; k += depth ? 2 : 1) { const p = at(k * 0.5 + (depth ? 0.5 : 0), 1.05); blob(m, p, [0.034, 0.05, 0.034], FRUIT, { yaw, lean: lean + k * 0.4, N: 8, M: 6 }); }
  };
  pad(0, -0.04, 0, 0.3, 0.05, 0.24, 2);
  pad(0.16, -0.04, 0.2, 1.7, -0.25, 0.19, 1);
}

function pepper(m, lm) { // a low bush of dark leaves hung with glowing peppers
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + rr(-0.3, 0.3), H = rr(0.5, 0.72), R = rr(0.16, 0.32), dx = cos(a), dz = sin(a), top = [dx * R, H, dz * R];
    const on = (t) => [top[0] * t * t, H * t, top[2] * t * t];
    m.tube([on(0), on(0.5), on(1)], (k) => 0.016 - 0.005 * k, 5, true, () => TWIG);
    for (let j = 0; j < 8; j++) {
      const t = mix(0.3, 1, j / 7), b = on(t), y = a + j * 2.4, L = rr(0.17, 0.25), ex = cos(y), ez = sin(y);
      leafStrip(lm, { path: (u) => [b[0] + ex * L * u, b[1] + L * (0.45 * u - 0.7 * u * u), b[2] + ez * L * u], yaw: y, width: L * 0.62, sag: 0.02, roll: rr(-0.3, 0.3), cell: CELLS.ear[0], segs: 3, aux: (u) => 0.2 + 0.5 * t + 0.25 * u });
    }
    for (let j = 0; j < 2; j++) {
      const b = on(0.72 + 0.26 * j), y = a + 1.2 + j * 2.6, x = b[0] + cos(y) * 0.07, z = b[2] + sin(y) * 0.07, L = rr(0.10, 0.15);
      m.tube([b, [x, b[1] + 0.02, z], [x, b[1] - 0.02, z]], () => 0.006, 4, true, () => TWIG);
      m.tube([0, 0.12, 0.4, 0.75, 1].map((t) => [x + cos(y) * 0.05 * t * t, b[1] - 0.015 - L * t, z + sin(y) * 0.05 * t * t]), (k) => [0.013, 0.025, 0.024, 0.014, 0.003][k], 7, true, () => PEPPER);
    }
  }
}

function glowcap(m) { // a clump of mushrooms with shining caps
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39996, d = 0.10 * Math.sqrt(i) + 0.02 * i, H = mix(0.40, 0.12, i / 6) * rr(0.9, 1.1), R = H * rr(0.34, 0.44), x = cos(a) * d, z = sin(a) * d, lx = cos(a) * 0.12 * H, lz = sin(a) * 0.12 * H;
    m.tube([[x, -0.03, z], [x + lx * 0.3, H * 0.4, z + lz * 0.3], [x + lx, H, z + lz]], (k) => R * [0.30, 0.20, 0.17][k], 8, false, () => STALK);
    const c = [x + lx, H - R * 0.1, z + lz];
    blob(m, c, [R, R * 0.78, R], CAP, { N: 16, M: 7, from: PI * 0.5 });
    m.tube([[c[0], c[1] + R * 0.14, c[2]], [c[0], c[1], c[2]]], (k) => R * (k ? 0.99 : 0.2), 16, false, () => SPOT); // gills
    for (let k = 0; k < 6; k++) { const p = k * 2.4 + i, t = rr(0.25, 0.75), s = sin(t * PI / 2); blob(m, [c[0] + cos(p) * R * s, c[1] + R * 0.78 * cos(t * PI / 2), c[2] + sin(p) * R * s], [R * 0.11, R * 0.06, R * 0.11], SPOT, { N: 6, M: 4 }); }
  }
}

export function meshHerb(k) {
  const m = new Mesh(), lm = new LeafMesh();
  rseed(900 + k);
  [frostroot, pear, pepper, glowcap][k](m, lm);
  if (lm.n) m.leaves = lm.build();
  return m;
}
