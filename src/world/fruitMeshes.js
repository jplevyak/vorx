// ============================================================================
// fruitMeshes: the five kinds of fruit tree, and the fruit that hangs in them
// ============================================================================
import { Mesh, PI, TAU, cos, hypot, mix, pow, rr, rseed, sin } from '../engine/math.js';
import { CELLS, LeafMesh, leafStrip } from './foliage.js';
import { buildWeberPennTree } from './meshes.js';
import { FRUITS } from './fruits.js';

const SHAPES = {
  orchard: { seed: 811, height: 1.55, baseRadius: 0.17, trunkTaper: 0.3, trunkSegs: 6, flare: 0.5, trunkSides: 8, lobes: 4, lobeDepth: 0.1, cells: CELLS.oval, leafSize: 0.72,
    shape: 7, baseSize: 0.66, branches: 5, branchLen: 1.9, branchRadRatio: 0.5, downAngle: 0.95, attractionUp: 0.3, leaders: 4, leaderLen: 1.8, subBranches: 4, subLen: 0.85, twigs: 5 },
  willowy: { seed: 823, height: 1.6, baseRadius: 0.16, trunkTaper: 0.3, trunkSegs: 6, flare: 0.45, trunkSides: 8, lobes: 4, lobeDepth: 0.1, cells: CELLS.long, leafSize: 0.82,
    shape: 7, baseSize: 0.64, branches: 5, branchLen: 1.8, branchRadRatio: 0.5, downAngle: 0.8, attractionUp: 0.4, leaders: 4, leaderLen: 2.1, subBranches: 4, subLen: 0.85, twigs: 5 },
  grand: { seed: 839, height: 2.7, baseRadius: 0.32, trunkTaper: 0.34, trunkSegs: 7, flare: 0.65, trunkSides: 9, lobes: 5, lobeDepth: 0.14, cells: CELLS.long, leafSize: 1.12,
    shape: 7, baseSize: 0.66, branches: 6, branchLen: 3.2, branchRadRatio: 0.46, downAngle: 0.86, attractionUp: 0.4, leaders: 4, leaderLen: 3.4, subBranches: 4, subLen: 1.4, twigs: 5 },
  shrub: { seed: 853, height: 0.5, baseRadius: 0.15, trunkTaper: 0.2, trunkSegs: 4, flare: 0.3, trunkSides: 7, lobes: 3, lobeDepth: 0.1, cells: CELLS.oval, leafSize: 0.62,
    shape: 7, baseSize: 0.5, branches: 4, branchLen: 1.7, branchRadRatio: 0.34, downAngle: 0.85, attractionUp: 0.5, leaders: 5, leaderLen: 2.0, subBranches: 4, subLen: 0.65, twigs: 4 },
};

// a bare stem ringed with old leaf scars, a crown of long-stalked lobed leaves, and the fruit close under it
function papayaTree(lod) {
  const m = new Mesh(), lm = new LeafMesh(), H = 3.75, at = (t) => [0.22 * t * t, H * t - 0.15 * (1 - t), 0.1 * sin(t * PI)], N = lod ? 5 : 16;
  rseed(877);
  m.tube(Array.from({ length: N + 1 }, (_, k) => at(k / N)), (k) => mix(0.15, 0.085, k / N) * (!lod && k & 1 ? 0.93 : 1.04), lod ? 5 : 9, true, () => -0.5);
  const top = at(1), n = lod === 2 ? 9 : 17;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), a = i * 2.39996, up = mix(-0.15, 1.25, pow(u, 0.8)), L = mix(0.95, 0.65, u) * rr(0.9, 1.1), W = mix(0.95, 0.6, u), dx = cos(a), dz = sin(a), y0 = top[1] - 0.45 * (1 - u);
    const e = [top[0] + dx * L * cos(up), y0 + L * sin(up), top[2] + dz * L * cos(up)], mid = [mix(top[0], e[0], 0.55), mix(y0, e[1], 0.55) + 0.06, mix(top[2], e[2], 0.55)];
    if (lod < 2) m.tube([[top[0], y0, top[2]], mid, e], (k) => 0.018 - 0.005 * k, 3, false, () => -0.95);
    leafStrip(lm, { path: (t) => { const s = (t - 0.35) * W; return [e[0] + dx * s * 0.94, e[1] + s * 0.12 - 0.42 * s * s / W - 0.25 * Math.max(0, s), e[2] + dz * s * 0.94]; }, yaw: a, width: W * (lod === 2 ? 1.25 : 1), sag: 0.07 * W, roll: rr(-0.15, 0.15), cell: CELLS.papaya[0], segs: lod ? 2 : 5, aux: () => mix(0.45, 0.85, u) });
  }
  m.leaves = lm.build();
  m.twigs = Array.from({ length: 13 }, (_, i) => { const a = i * 2.39996, y = H - 0.42 - 0.052 * i, r = 0.2 - 0.004 * i; return [0.2 + cos(a) * r, y, 0.02 + sin(a) * r]; });
  return m;
}
export const meshFruitTree = (shape, lod = 0) => (shape === 'papaya' ? papayaTree(lod) : buildWeberPennTree(SHAPES[shape], lod));

// what a part is made of: up to 0.6 skin, from the bottom up; then husk and stalk. Always above 0: below is wood (mat 27 in wgsl.js)
const HUSK = 0.75, STALK = 0.95;

// a solid of revolution hung by its top at c: r(u) its radius and height h, u from the bottom
function body(m, c, h, r, far, { N = 9, M = 6, lean = 0, yaw = 0, aux = (u) => 0.03 + 0.55 * u } = {}) {
  if (far) { N = 5; M = 3; }
  const g = [];
  for (let i = 0; i <= M; i++) {
    const u = 0.5 - 0.5 * cos(PI * i / M), q = r(u), row = [];
    for (let k = 0; k < N; k++) {
      const p = k / N * TAU, x = q * cos(p), z = q * sin(p), y = (u - 1) * h, a = x * cos(lean) - y * sin(lean);
      row.push(m.v(c[0] + a * cos(yaw) + z * sin(yaw), c[1] + x * sin(lean) + y * cos(lean), c[2] - a * sin(yaw) + z * cos(yaw), aux(u)));
    }
    g.push(row);
  }
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][j], g[i][j]); }
}
const egg = (R, k = 1) => (u) => R * pow(Math.max(0, 1 - pow(Math.abs(2 * u - 1), 2)), 0.5) * mix(1, k, u); // k: how much slimmer towards the top
const stalk = (m, a, b, far) => { if (!far) m.tube([a, b], 0.007, 3, false, () => STALK); };

// one hanging at p, stalk end up. Somewhat larger than life, to be seen from a few metres off
const HANG = {
  round: (m, p, far, s) => { const R = 0.082 * s, t = [p[0], p[1] - 0.06, p[2]]; stalk(m, p, [t[0], t[1] - 0.02, t[2]], far); body(m, t, R * 1.85, (u) => egg(R)(u) + (u > 0.9 ? 0.15 * R : 0), far); },
  plum: (m, p, far, s) => { const R = 0.07 * s, t = [p[0], p[1] - 0.05, p[2]]; stalk(m, p, t, far); body(m, t, R * 2.5, egg(R), far); },
  cherry(m, p, far) { for (let i = 0; i < 3; i++) { const a = i * 2.1 + p[0] * 9, t = [p[0] + cos(a) * 0.045, p[1] - 0.12 - 0.02 * i, p[2] + sin(a) * 0.045]; stalk(m, p, t, far); body(m, t, 0.066, egg(0.036), far, { N: 7, M: 5 }); } },
  mango: (m, p, far) => { const t = [p[0], p[1] - 0.16, p[2]]; stalk(m, p, t, far); body(m, t, 0.25, egg(0.092, 1.15), far, { lean: 0.22, yaw: p[0] * 7, M: 7 }); },
  papaya: (m, p, far) => { body(m, p, 0.30, egg(0.10, 0.72), far, { lean: -0.12, yaw: -Math.atan2(p[2] - 0.02, p[0] - 0.2), M: 7 }); },
  almond: (m, p, far) => { for (const s of [-1, 1]) { const t = [p[0] + 0.035 * s, p[1] - 0.03, p[2]]; stalk(m, p, t, far); body(m, t, 0.115, egg(0.034, 0.8), far, { N: 7, M: 5, lean: 0.25 * s }); } },
  pomegranate(m, p, far) {
    const t = [p[0], p[1] - 0.04, p[2]], R = 0.098; stalk(m, p, t, far); body(m, t, R * 1.85, egg(R), far);
    if (!far) for (let i = 0; i < 6; i++) { // its crown, at the bottom as it hangs
      const a = i / 6 * TAU, y = t[1] - R * 1.8, w = 0.35, q = (b, r, yy) => m.v(t[0] + cos(b) * r, yy, t[2] + sin(b) * r, HUSK), A = q(a - w, 0.028, y), B = q(a + w, 0.028, y), C = q(a, 0.045, y - 0.05); m.tri(A, B, C); m.tri(A, C, B);
    }
  },
  string(m, p, far) { for (let i = 0; i < 6; i++) { const a = i * 2.4, t = [p[0] + cos(a) * 0.032, p[1] - 0.04 - i * 0.045, p[2] + sin(a) * 0.032]; body(m, t, 0.066, egg(0.034), far, { N: 6, M: 4 }); } stalk(m, p, [p[0], p[1] - 0.3, p[2]], far); },
  cluster(m, p, far) { // nuts in frilled husks
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + p[2] * 5, t = [p[0] + cos(a) * 0.045, p[1] - 0.05, p[2] + sin(a) * 0.045]; body(m, t, 0.09, egg(0.038, 0.9), far, { N: 7, M: 5 });
      if (!far) for (let k = 0; k < 5; k++) { const b = k / 5 * TAU, q = (c, r, y) => m.v(t[0] + cos(c) * r, t[1] + y, t[2] + sin(c) * r, HUSK), A = q(b - 0.55, 0.036, 0.005), B = q(b + 0.55, 0.036, 0.005), C = q(b, 0.058, -0.075); m.tri(A, B, C); m.tri(A, C, B); }
    }
  },
  burr(m, p, far) { // a ball of spines
    const R = 0.072, c = [p[0], p[1] - 0.04 - R, p[2]]; body(m, [c[0], c[1] + R, c[2]], R * 2, egg(R), far, { N: 7, M: 5 });
    if (!far) for (let i = 0; i < 46; i++) {
      const y = 1 - 2 * (i + 0.5) / 46, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = [cos(a) * q, y, sin(a) * q], s = [-sin(a) * 0.011, 0, cos(a) * 0.011], b = d.map((v, k) => c[k] + v * R * 0.9);
      const A = m.v(b[0] + s[0], b[1], b[2] + s[2], 0.3), B = m.v(b[0] - s[0], b[1], b[2] - s[2], 0.3), C = m.v(...d.map((v, k) => c[k] + v * R * 1.5), 0.58); m.tri(A, B, C); m.tri(A, C, B);
    }
  },
};
const COUNT = { orchard: 26, willowy: 26, grand: 40, shrub: 18, papaya: 13 };

// all the fruit of one tree, hung from twigs at the outside of its crown
export function meshFruit(k, far = false) {
  const f = FRUITS[k], twigs = meshFruitTree(f.shape, 2).twigs, m = new Mesh(), out = f.shape === 'papaya' ? 0 : 0.05;
  const spots = out ? [] : twigs;
  if (out) {
    rseed(900 + k);
    const size = Math.max(...twigs.map((p) => hypot(p[0], p[2])));
    const order = twigs.map((p) => ({ p, s: hypot(p[0], p[2]) / size - 0.10 * p[1] / size + rr(0, 0.55) })).sort((a, b) => b.s - a.s); // outside and low first
    for (const gap of [0.5, 0.3, 0.15]) for (const { p } of order) if (spots.length < COUNT[f.shape] && p[1] > 0.7 && !spots.some((q) => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < gap)) spots.push(p);
  }
  for (const p of spots) { const l = hypot(p[0], p[2]) || 1; HANG[f.hang](m, [p[0] + p[0] / l * out, p[1] - out * 0.6, p[2] + p[2] / l * out], far, f.size || 1); }
  return m;
}
