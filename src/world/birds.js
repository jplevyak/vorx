import { sin, cos, min, max, abs, PI, pow, mix, sstep, Mesh } from "../engine/math.js";
import { loft, crv, unit, sweepRings, smooth } from "./crawlers.js";
import { hull, eye } from "./fish.js";

// ---------------------------------------------------------------- birds
// Part codes in aux (code / 127), read by vsBird and fsBird in wgsl.js:
//   0 body · 4..64 a flight feather, across it from its leading to its trailing edge · 100 small feathers over the wing's arm
//   -2..-30 a tail feather, across it · -40 legs and feet · -50 bill · -64..-127 eyes, rim -> pupil
// 0 gull, 1 pelican, 2 cormorant, 3 crow, 4 raven, 5 condor, 6 hawk, 7 eagle, 8 ibis, 9 sandpiper, 10 dove, 11 grouse.
// Flying along +z, wings along x.
//   W half the wing span, C its depth, point 1 for a sharp swept wing, 0 for a broad one with spread tip feathers
//   g girth, head [z, y, radius], neck radius, bill [length, half height, droop, hook], tail [length, half angle, wedge]
//   stand: for those that land (flocks.js): [length of leg, how far the body tilts up, then the neck]
export const BIRDS = [
  { W: 1.15, C: 0.27, point: 1.0, g: 1.00, head: [0.300, 0.044, 0.050], neck: 0.054, bill: [0.150, 0.0160, 0.004, 0.010], tail: [0.23, 0.30, -0.02], leg: 0.10, stand: [0.19, 0.14, 0.80] },
  { W: 1.22, C: 0.33, point: 0.35, g: 1.28, head: [0.290, 0.120, 0.052], neck: 0.060, bill: [0.560, 0.0190, 0.045, 0.010], tail: [0.18, 0.42, 0.10], leg: 0.10 },
  { W: 0.86, C: 0.25, point: 0.7, g: 0.88, head: [0.520, 0.050, 0.038], neck: 0.037, bill: [0.130, 0.0120, 0.000, 0.012], tail: [0.28, 0.24, 0.25], leg: 0.08 },
  { W: 0.92, C: 0.30, point: 0.3, g: 0.96, head: [0.275, 0.045, 0.053], neck: 0.057, bill: [0.125, 0.0200, 0.012, 0.002], tail: [0.26, 0.32, 0.10], leg: 0, stand: [0.17, 0.40, 0.35] },
  { W: 1.18, C: 0.33, point: 0.35, g: 1.16, head: [0.330, 0.054, 0.061], neck: 0.074, bill: [0.165, 0.0270, 0.016, 0.008], tail: [0.33, 0.34, 0.42], leg: 0, stand: [0.19, 0.38, 0.35] },
  { W: 1.62, C: 0.45, point: 0.0, g: 1.55, head: [0.430, 0.060, 0.044], neck: 0.044, bill: [0.125, 0.0220, 0.006, 0.026], tail: [0.31, 0.36, 0.04], leg: 0.10 },
  { W: 1.16, C: 0.36, point: 0.1, g: 1.10, head: [0.285, 0.047, 0.059], neck: 0.066, bill: [0.085, 0.0200, 0.006, 0.030], tail: [0.27, 0.52, 0.04], leg: 0.07 },
  { W: 1.46, C: 0.40, point: 0.0, g: 1.30, head: [0.345, 0.062, 0.069], neck: 0.078, bill: [0.130, 0.0310, 0.006, 0.038], tail: [0.32, 0.46, 0.18], leg: 0.09 },
  { W: 1.04, C: 0.27, point: 0.55, g: 0.86, head: [0.500, 0.056, 0.037], neck: 0.029, bill: [0.400, 0.0130, 0.110, 0.000], tail: [0.17, 0.34, 0.00], leg: 0.34, stand: [0.46, 0.30, 1.05] },
  { W: 0.80, C: 0.20, point: 0.9, g: 0.95, head: [0.285, 0.062, 0.046], neck: 0.047, bill: [0.230, 0.0095, 0.018, 0.000], tail: [0.15, 0.30, 0.00], leg: 0.12, stand: [0.25, 0.18, 0.60] },
  { W: 0.85, C: 0.26, point: 0.6, g: 1.06, head: [0.270, 0.064, 0.044], neck: 0.052, bill: [0.070, 0.0100, 0.004, 0.006], tail: [0.34, 0.22, 0.30], leg: 0, stand: [0.12, 0.30, 0.75] },
  { W: 0.80, C: 0.30, point: 0.2, g: 1.45, head: [0.275, 0.080, 0.052], neck: 0.064, bill: [0.060, 0.0140, 0.006, 0.010], tail: [0.20, 0.36, 0.05], leg: 0, stand: [0.15, 0.22, 0.95] },
];
const NSTEP = [[0, 0.50], [0.30, 0.88], [0.60, 1], [0.80, 0.96], [0.93, 0.66], [1, 0.16]], NSTEP_FAR = [[0, 0.7], [0.7, 1], [1, 0.4]];
// one feather: a thin blade from root r to tip t, half width w, lying in the plane of its side vector sd; code(a) across it
function feather(m, r, t, w, sd, { droop = 0, tilt = 0, slot = 0, code }) {
  const rows = (m.far ? NSTEP_FAR : NSTEP).map(([k, q]) => {
    const hw = w * q * (1 - slot * sstep(0.35, 0.62, k)), c = r.map((v, j) => mix(v, t[j], k)); c[1] += droop * k * k;
    return [-1, 0, 1].map((a) => m.v(c[0] + sd[0] * a * hw, c[1] + sd[1] * a * hw + a * tilt + (a ? 0 : 0.0025), c[2] + sd[2] * a * hw, code((a + 1) / 2) / 127));
  });
  const dn = t.map((v, j) => v - r[j]), down = dn[2] * sd[0] - dn[0] * sd[2] > 0; // upper side out
  for (let i = 0; i < rows.length - 1; i++) for (const k of [0, 1]) { const q = [rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]]; if (down) q.reverse(); m.quad(...q); }
}
function wing(m, s, { W, C, point: p }) {
  const P = (a, b) => a.map((v, i) => mix(v, b[i], p)), k = C;
  // bone: shoulder, elbow, wrist, hand. tips: where the feathers end, from the body out to the wing tip. [x, z], broad | sharp
  const bone = [[0.030, 0.100], P([0.20 * W, 0.115], [0.18 * W, 0.135]), P([0.42 * W, 0.160], [0.42 * W, 0.195]), P([0.62 * W, 0.135], [0.64 * W, 0.130])];
  const tips = [[0.050, 0.10 - 0.95 * k], P([0.18 * W, 0.10 - 1.02 * k], [0.18 * W, 0.12 - 0.98 * k]), P([0.40 * W, 0.11 - 1.04 * k], [0.38 * W, 0.15 - 1.02 * k]), P([0.60 * W, 0.11 - 1.08 * k], [0.56 * W, 0.12 - 1.00 * k]),
    P([0.78 * W, 0.08 - 0.86 * k], [0.73 * W, 0.06 - 0.86 * k]), P([0.93 * W, 0.06 - 0.40 * k], [0.90 * W, 0.00 - 0.66 * k]), P([1.00 * W, 0.110], [1.00 * W, -0.060 - 0.40 * k]), P([0.95 * W, 0.215], [0.99 * W, -0.020 - 0.28 * k])];
  const B = (u) => { const [x, z] = crv(bone, u * 3); return [s * x, 0.036, z]; }, T = (u) => { const [x, z] = crv(tips, u * 7); return [s * x, 0.030, z]; };
  const n = m.far ? 8 : 24, gap = 1 / (n - 1);
  for (let j = 0; j < n; j++) {
    const u = j * gap, r = B(min(u * 1.12, 1)), t = T(u), a = T(max(u - gap, 0)), b = T(min(u + gap, 1)), d = unit(t.map((v, i) => v - r[i]));
    const sd = [s * -d[2] * s, 0, d[0]], sg = sd[0] * s < 0 ? -1 : 1; // towards the wing tip
    const step = abs((b[0] - a[0]) * sd[0] + (b[2] - a[2]) * sd[2]) / (j && j < n - 1 ? 2 : 1), far = sstep(0.60, 0.74, u);
    feather(m, r, t, min(max(step * 0.82, 0.030 * (m.far ? 2.2 : 1)), m.far ? 0.2 : 0.06), sd.map((v) => v * sg), {
      droop: mix(-0.022, 0.010 + 0.02 * (1 - p), far), tilt: 0.0035, slot: (1 - p) * 0.50 * far, code: (c) => 64 - 60 * c,
    });
  }
  // the arm: thick and rounded in front, thinning over the roots of the flight feathers
  const R = 16;
  loft(m, Array.from({ length: R }, (_, i) => {
    const t = i / (R - 1), q = B(t * 0.985), e = T(min(t * 0.80, 1)), d = unit(e.map((v, j) => (j === 1 ? 0 : v - q[j]))), len = Math.hypot(e[0] - q[0], e[2] - q[2]), cov = mix(0.56, 0.30, t) * (1 - 0.65 * sstep(0.82, 1, t)), f = -0.040 * (1 - 0.5 * t);
    const lo = len * cov, c = q.map((v, j) => v + d[j] * (f + lo) / 2);
    return { c: [c[0], 0.036, c[2]], s: d.map((v) => -v), u: [0, 1, 0], w: max((lo - f) / 2, 0.004), h: mix(0.034, 0.012, sstep(0, 1, t)) * (1 - 0.5 * sstep(0.9, 1, t)), a: 100 };
  }), 16, (a) => { const x = cos(a); return [x, sin(a) * (0.16 + 0.84 * pow((1 + x) / 2, 0.8))]; });
}
// a bill along its own axis from p; ax 2: pointing along +z, 0: along +x
function bill(m, p, [len, h, droop, hook], wide, ax = 2) {
  const N = 12, F = ax ? { s: [1, 0, 0] } : { s: [0, 0, 1] };
  loft(m, Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1), c = [0, p[1] - droop * t * t - hook * pow(t, 5), 0]; c[ax] = p[0] + len * (t - 0.10 * hook / 0.03 * pow(t, 8));
    const q = h * (1 - 0.62 * t) * (1 - 0.86 * pow(t, 10));
    return { c, ...F, u: [0, 1, 0], w: q * wide(t), h: q, a: -50 };
  }), 10);
}
// where the legs of a standing bird leave its body: [height, along]
export const hipOf = (K) => [-0.060 * K.g, -0.03];
// a wing laid along the body, its tip over the tail, and a leg to stand on. The wing: 100 to the tips of its coverts, 45 from there on
function standing(m, s, kind, { g, stand: [leg] }) {
  const P = [[0.135, 0.046 * g, 0.004, 0.012, 0.020 * g], [0.060, 0.066 * g, 0.004, 0.024, 0.054 * g], [-0.080, 0.070 * g, 0.006, 0.025, 0.060 * g], [-0.220, 0.052 * g, 0.014, 0.018, 0.042 * g], [-0.360, 0.026 * g, 0.022, 0.011, 0.024], [-0.480, 0.010, 0.022, 0.004, 0.006]];
  const R = Array.from({ length: 17 }, (_, i) => { const [z, x, y, w, h] = crv(P, i / 16 * 5); return { c: [s * x, y, z], s: [s, 0, 0], u: [0, 1, 0], w, h, a: i < 9 ? 100 : 45 }; });
  R.splice(9, 0, { ...R[9], a: 100, c: R[9].c.map((v, j) => v + (j === 2 ? 0.0005 : 0)) });
  const far = m.far; m.far = false; loft(m, R, far ? 6 : 12); m.far = far;
  const [hy, hz] = hipOf({ g }), x = s * 0.034 * g, y1 = hy - leg, r = kind === 8 ? 0.0095 : 0.0085, toe = min(0.075, 0.035 + leg * 0.14);
  loft(m, sweepRings(smooth([[x, hy + 0.012, hz], [x, hy - leg * 0.42, hz - 0.018 - leg * 0.06], [x, y1 + 0.02, hz], [x, y1 + 0.006, hz + 0.004]], far ? 5 : 9), [1, 0, 0], (t) => { const q = r * mix(1.5, 0.9, sstep(0, 0.5, t)); return [q, q]; }, () => -40), far ? 5 : 7);
  if (!far) for (const a of [-0.42, 0, 0.42, PI]) { const n = a === PI ? 0.5 : 1, at = (t, y) => [x + sin(a) * toe * n * t, y1 + y, hz + 0.004 + cos(a) * toe * n * t]; loft(m, sweepRings([at(0, 0.006), at(0.5, 0.007), at(1, 0.002)], [0, 1, 0], (t) => [r * mix(0.8, 0.3, t), r * mix(0.6, 0.2, t)], () => -40), 5); }
  if (!far && !kind) loft(m, sweepRings([[x, y1 + 0.005, hz + 0.004], [x, y1 + 0.003, hz + toe * 0.85]], [0, 1, 0], (t) => [0.003 + 0.026 * t, 0.0015], () => -40), 6); // web
}
export function meshBird(kind, far = false, stand = false) {
  const m = new Mesh(), K = BIRDS[kind], { g, neck: nr, head: [hz, hy, hr], leg } = K;
  m.far = far;
  const shag = kind === 4 ? 1.12 : 1, z1 = hz - hr * 0.95, zn = mix(0.17, z1, 0.5), yn = mix(0.0, hy, 0.52);
  const knots = [[-0.400, 0.006, -0.012, 0.012], [-0.355, 0.024, -0.032, 0.034 * g], [-0.240, 0.050 * g, -0.064 * g, 0.060 * g], [-0.100, 0.070 * g, -0.092 * g, 0.083 * g], [0.040, 0.076 * g, -0.098 * g, 0.090 * g], [0.135, 0.072 * g, -0.076 * g, 0.074 * g],
    [zn, yn + nr, yn - nr * 1.08 * shag, nr], [z1, hy + hr * 0.78, hy - max(hr * 0.86, nr * 0.9) * shag, max(hr * 0.84, nr * 0.86)], [hz, hy + hr, hy - hr * 0.92, hr * 0.92], [hz + hr * 0.62, hy + hr * 0.78, hy - hr * 0.74, hr * 0.70], [hz + hr * 1.02, hy + hr * 0.30, hy - hr * 0.44, hr * 0.36], [hz + hr * 1.12, hy + hr * 0.04, hy - hr * 0.22, hr * 0.14]];
  hull(m, knots, 44, far ? 14 : 18, { ax: 1 });
  bill(m, [hz + hr * 0.72, hy - hr * 0.04], K.bill, kind === 1 ? (t) => 1.15 + 1.3 * t : kind === 8 ? () => 0.95 : () => 0.72);
  if (kind === 1) loft(m, Array.from({ length: 14 }, (_, i) => { // hanging all along under the bill
    const t = i / 13, v = 0.05 + 0.86 * t, q = 0.005 + 0.030 * pow(sin(PI * pow(min(0.04 + 0.96 * t, 1), 0.6)), 0.8);
    return { c: [0, hy - 0.002 - 0.045 * v * v - 0.010 * (1 - v) - q * 0.85, hz + 0.037 + 0.56 * v], s: [1, 0, 0], u: [0, 1, 0], w: q * 0.55 + 0.004, h: q, a: -50 };
  }), 10); // throat pouch
  if (kind === 5) loft(m, sweepRings([[0, 0.030, 0.215], [0, 0.036, 0.245], [0, 0.042, 0.275], [0, 0.045, 0.295]], [0, 1, 0], (t) => [0.058 + 0.034 * sin(PI * min(t * 1.15, 1)), 0.056 + 0.032 * sin(PI * min(t * 1.15, 1))], () => 0), 14, (a) => [cos(a) * (1 + 0.06 * sin(a * 9)), sin(a) * (1 + 0.06 * sin(a * 9))]); // ruff
  for (const s of [-1, 1]) {
    eye(m, [s * hr * 0.70, hy + hr * 0.26, hz + hr * 0.34], hr * (kind === 6 || kind === 7 ? 0.21 : 0.18), [s, 0.10, 0.42], 0.75);
    if (stand) { standing(m, s, kind, K); continue; }
    wing(m, s, K);
    if (leg && !far) { // legs folded back under the tail
      const z0 = kind === 6 || kind === 7 ? -0.10 : -0.20, y0 = -0.055 * g, x = s * 0.030 * g, e = [x * 0.9, kind === 8 ? -0.020 : y0 - 0.004, z0 - leg - (kind === 8 ? 0.06 : 0)], r = 0.0075 * (kind > 4 && kind < 8 ? 1.7 : 1);
      loft(m, sweepRings(smooth([[x, y0 * 0.7, z0 + 0.06], [x, y0, z0], e], 8), [0, 1, 0], (t) => [mix(r * 1.5, r, t), mix(r * 1.5, r, t)], () => -40), 6);
      for (const a of [-0.35, 0, 0.35]) loft(m, sweepRings(smooth([e, [e[0] + sin(a) * 0.035, e[1] - 0.004, e[2] - 0.035], [e[0] + sin(a) * 0.060, e[1] - 0.014, e[2] - 0.066]], 5), [0, 1, 0], (t) => [r * mix(0.85, 0.25, t), r * mix(0.7, 0.25, t)], () => -40), 5);
      if (kind < 3) loft(m, sweepRings([e, [e[0], e[1] - 0.005, e[2] - 0.030], [e[0], e[1] - 0.012, e[2] - 0.058]], [0, 1, 0], (t) => [0.004 + 0.020 * t, 0.0015], () => -40), 6); // webs
    }
  }
  const [tl, ta, wedge] = K.tail, nt = far ? 5 : 12;
  for (let j = 0; j < nt; j++) {
    const q = j / (nt - 1) * 2 - 1, a = q * ta, len = tl * (1 - wedge * abs(q) * (wedge > 0.3 ? 1 : abs(q))), d = [sin(a), 0, -cos(a)], r = [q * 0.020, 0.002 - 0.004 * abs(q), -0.345];
    feather(m, r, r.map((v, i) => v + d[i] * (len + 0.055)), max(0.026, (tl * ta * 2 / nt) * 0.85) * (far ? 1.3 : 1), [cos(a), 0, sin(a)], { tilt: q < 0 ? 0.0025 : -0.0025, droop: -0.01 * abs(q), code: (c) => -2 - 28 * c });
  }
  return m;
}

// wild turkey, feet on y = 0, facing +x. Codes as above, and: 1..28 and 29..56 left and right leg, hip -> toe
// 70 folded wing · 80 the beard · -2..-30 a tail feather, across it
export function meshTurkey(far = false) {
  const m = new Mesh();
  m.far = far;
  const F = { s: [0, 0, 1], u: [0, 1, 0] };
  hull(m, [[-0.400, 0.500, 0.480, 0.020], [-0.350, 0.540, 0.420, 0.075], [-0.230, 0.610, 0.335, 0.148], [-0.060, 0.650, 0.290, 0.188], [0.110, 0.655, 0.315, 0.180], [0.225, 0.640, 0.390, 0.126], [0.300, 0.610, 0.470, 0.064], [0.320, 0.570, 0.520, 0.020]], 30, far ? 18 : 26);
  // neck and small bare head
  const N = [[0.200, 0.540, 0.094], [0.268, 0.600, 0.068], [0.305, 0.680, 0.044], [0.318, 0.765, 0.034], [0.335, 0.835, 0.032], [0.362, 0.872, 0.037], [0.398, 0.876, 0.034], [0.424, 0.866, 0.020], [0.432, 0.862, 0.008]], nn = 26;
  const path = Array.from({ length: nn }, (_, i) => crv(N, i / (nn - 1) * 8));
  loft(m, sweepRings(path.map(([x, y]) => [x, y, 0]), [0, 0, 1], (t) => { const r = path[Math.round(t * (nn - 1))][2]; return [r, r * 0.92]; }, () => 0), 16);
  bill(m, [0.412, 0.862], [0.052, 0.0115, 0.006, 0.006], () => 0.8, 0);
  if (!far) {
    loft(m, sweepRings(smooth([[0.418, 0.880, 0.004], [0.440, 0.876, 0.012], [0.448, 0.852, 0.016], [0.446, 0.825, 0.017]], 8), [0, 0, 1], (t) => [0.0065 * (1 - 0.5 * t), 0.0065 * (1 - 0.5 * t)], () => 0), 7); // snood over the bill
    loft(m, Array.from({ length: 10 }, (_, i) => { const t = i / 9, r = 0.004 + 0.024 * sin(PI * pow(t, 0.7)); return { c: [mix(0.402, 0.352, t), mix(0.850, 0.735, t), 0], ...F, w: r * 0.42, h: r, a: 0 }; }), 10); // wattle
    loft(m, sweepRings(smooth([[0.290, 0.500, 0], [0.330, 0.440, 0], [0.335, 0.350, 0]], 7), [0, 0, 1], (t) => [0.012 * (1 - 0.5 * t), 0.010 * (1 - 0.6 * t)], () => 80), 6); // beard
  }
  // raised tail: two rows of broad feathers fanned out behind
  for (const [n, len, x0, w] of far ? [[9, 0.46, -0.335, 0.055]] : [[18, 0.46, -0.335, 0.040], [14, 0.27, -0.300, 0.038]]) for (let j = 0; j < n; j++) {
    const q = j / (n - 1) * 2 - 1, a = q * 1.42, d = unit([-0.42 - 0.1 * cos(a), cos(a) * 0.92, sin(a) * 1.02]), r = [x0, 0.520, 0.03 * q];
    feather(m, r, r.map((v, i) => v + d[i] * len), w, unit([0, -sin(a), cos(a)]), { code: (c) => -2 - 28 * c });
    const k = m.p.length / 3, per = (far ? 3 : 6) * 3; for (let i = k - per; i < k; i++) m.p[i * 3] += ((i - k + per) % 3 - 1) * 0.004; // lap them
  }
  for (const s of [-1, 1]) {
    eye(m, [0.383, 0.880, s * 0.030], 0.0085, [0.2, 0.1, s], 0.8);
    const wr = 16;
    loft(m, Array.from({ length: wr }, (_, i) => { // folded wing
      const t = i / (wr - 1), q = pow(sin(PI * min(max(0.06 + 0.90 * pow(t, 0.8), 0), 1)), 0.6);
      return { c: [mix(0.175, -0.370, t), mix(0.520, 0.455, t * t), s * (0.172 - 0.135 * pow(abs(t - 0.28) / 0.72, 2.2))], s: unit([0, 0.12, s]), u: unit([0, 1, -0.12 * s]), w: 0.026 * q + 0.003, h: 0.112 * q + 0.004, a: 70 };
    }), 14);
    const c0 = s < 0 ? 1 : 29, leg = (t) => c0 + 27 * min(max(t, 0), 1), z = s * 0.088;
    const J = [[0.000, 0.400, 0.072], [0.030, 0.320, 0.060], [0.020, 0.245, 0.030], [-0.030, 0.185, 0.0165], [-0.028, 0.150, 0.0125], [0.002, 0.050, 0.0115], [0.008, 0.014, 0.0125]], jn = 20;
    const jp = Array.from({ length: jn }, (_, i) => crv(J, i / (jn - 1) * 6)), h = (y) => 1 - y / 0.40;
    loft(m, sweepRings(jp.map(([x, y]) => [x, y, z]), [1, 0, 0], (t) => { const r = jp[Math.round(t * (jn - 1))][2]; return [r * 0.85, r]; }, (t) => leg(h(jp[Math.round(t * (jn - 1))][1]))), 10);
    for (const [a, len] of far ? [[0, 0.085]] : [[-0.5, 0.078], [0, 0.092], [0.5, 0.078], [PI, 0.040]]) loft(m, sweepRings(smooth([[0.004, 0.018, z], [0.004 + cos(a) * len * 0.5, 0.013, z + sin(a) * len * 0.5], [0.004 + cos(a) * len, 0.005, z + sin(a) * len]], far ? 3 : 8), [0, 1, 0], (t) => [0.0095 * (1 - 0.65 * t), 0.0085 * (1 - 0.65 * t)], () => c0 + 27), far ? 4 : 7);
  }
  return m;
}
