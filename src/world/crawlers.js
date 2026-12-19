import { sin, cos, sqrt, min, max, abs, floor, PI, pow, hypot, exp, TAU, mix, sstep, Mesh } from "../engine/math.js";

// ---------------------------------------------------------------- crabs, lobsters and the coconut crab
// Standing on y = 0, face towards +x, about 0.8 m across the legs. Each vertex carries a part code in aux (code / 127),
// read by crawlPose in wgsl.js:
//   0 body · 1..112 walking legs, 28 to a leg, front to back, hip -> toe · -1..-30 claw arm, shoulder -> wrist
//   -31..-60 palm and fixed finger · -61..-90 movable finger · -91..-115 antennae, root -> tip · -120..-127 eyes
export const CRAB = 0, LOBSTER = 1, COCONUT = 2;

// claw joints of the side z < 0 [0] and z > 0 [1]: s shoulder, e elbow, w wrist, f towards the finger tips, k size.
// The lobster has a crusher and a cutter, the coconut crab a bigger left claw.
const ARMS = [
  { s: [0.085, 0.088, 0.085], e: [0.150, 0.100, 0.168], w: [0.205, 0.100, 0.158], f: [0.84, -0.16, -0.52], k: [1, 1.1], wide: [1, 1] },
  { s: [0.215, 0.068, 0.045], e: [0.300, 0.085, 0.120], w: [0.375, 0.072, 0.130], f: [0.97, -0.10, -0.20], k: [1.28, 1.22], wide: [1.18, 0.82] },
  { s: [0.130, 0.130, 0.060], e: [0.215, 0.185, 0.165], w: [0.300, 0.130, 0.165], f: [0.80, -0.32, -0.50], k: [1.22, 1.45], wide: [1.05, 1.12] },
];
export const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const along = (p, ...dv) => p.map((c, j) => dv.reduce((t, [d, v]) => t + d * v[j], c));
// frame of one claw: wrist o, f forward, u the way the finger opens, r sideways; h is the finger's hinge
export function clawFrame(kind, side) {
  const A = ARMS[kind], s = side ? 1 : -1, m = (p) => [p[0], p[1], p[2] * s], k = A.k[side];
  const f = unit(m(A.f)), tilt = kind === LOBSTER ? [0.0, 0.35, -s] : [0.12, 1, 0.22 * s]; // lobster claws lie flat and open inwards
  const r = unit(cross(f, tilt)), u = cross(r, f), o = m(A.w);
  return { k, wide: A.wide[side], f, u, r, o, s: m(A.s), e: m(A.e), h: along(o, [0.088 * k, f], [0.020 * k, u]) };
}

const cr = (A, u) => { // Catmull-Rom through numbers
  const i = max(min(floor(u), A.length - 2), 0), t = u - i, p1 = A[i], p2 = A[i + 1], p0 = A[max(i - 1, 0)], p3 = A[min(i + 2, A.length - 1)];
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
};
export const crv = (P, u) => P[0].map((_, j) => cr(P.map((p) => p[j]), u));

// closed skin over rings {c centre, s side, u up, w half width, h half height, a code}; sec(angle) shapes the cross-section
export function loft(m, R, NK = 12, sec = null) {
  if (m.far) { // the mesh for a distance: half the rings, half the sides
    NK = max(4, NK >> 1);
    if (R.length > 5) R = R.filter((_, i) => i === R.length - 1 || !(i % (R.length > 12 ? 3 : 2)));
  }
  const L = R[R.length - 1].c, d = L.map((c, j) => c - R[0].c[j]), fwd = cross(R[0].s, R[0].u), flip = d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2] < 0;
  const q = (a, b, c, e) => flip ? m.quad(a, e, c, b) : m.quad(a, b, c, e);
  const rows = R.map((g, i) => Array.from({ length: NK }, (_, k) => {
    const a = k / NK * TAU, [x, y] = sec ? sec(a, i / (R.length - 1)) : [cos(a), sin(a)];
    return m.v(...along(g.c, [x * g.w, g.s], [y * g.h, g.u]), g.a / 127);
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; q(rows[i][k], rows[i][k2], rows[i + 1][k2], rows[i + 1][k]); }
  for (const e of [0, R.length - 1]) {
    const c = m.v(...R[e].c, R[e].a / 127);
    for (let k = 0; k < NK; k++) { const a = rows[e][k], b = rows[e][(k + 1) % NK]; if ((e === 0) !== flip) m.tri(c, b, a); else m.tri(c, a, b); }
  }
}
// rings along a path: size(t) -> [half width, half height], code(t), t = 0..1 along it
export function sweepRings(path, up, size, code) {
  const n = path.length - 1;
  return path.map((c, i) => {
    const a = path[max(i - 1, 0)], b = path[min(i + 1, n)], t = unit(b.map((v, j) => v - a[j]));
    const s = unit(cross(t, up)), u = cross(s, t), [w, h] = size(i / n);
    return { c, s, u, w, h, a: code(i / n) };
  });
}
export const smooth = (P, n) => Array.from({ length: n }, (_, i) => crv(P, i / (n - 1) * (P.length - 1)));

// a limb in hard segments: each swells a little and pinches in at its joints. J joints, r radius at each joint
function jointed(m, J, r, up, code, { flat = 1, sides = 8 } = {}) {
  const len = J.slice(1).map((p, i) => hypot(...p.map((c, j) => c - J[i][j]))), tot = len.reduce((a, b) => a + b, 0), path = [], rad = [], at = [];
  let d = 0;
  for (let i = 0; i < len.length; i++) {
    const last = i === len.length - 1;
    for (const [t, k] of last ? [[0.04, 0.8], [0.14, 1.02], [0.35, 1], [0.6, 1], [0.82, 1], [1, 1]] : [[i ? 0.04 : 0, 0.8], [0.14, 1.0], [0.5, 1.06], [0.86, 1.1], [0.97, 0.84]]) {
      path.push(J[i].map((c, j) => mix(c, J[i + 1][j], t) + (last && j === 1 ? -sin(PI * t) * len[i] * -0.08 : 0)));
      rad.push(mix(r[i], r[i + 1], t) * k); at.push((d + t * len[i]) / tot);
    }
    d += len[i];
  }
  const n = path.length - 1;
  loft(m, sweepRings(path, up, (t) => { const q = rad[Math.round(t * n)]; return [q / flat, q * flat]; }, (t) => code(at[Math.round(t * n)])), sides);
}
function ball(m, c, r, a, N = 10, M = 7) {
  loft(m, Array.from({ length: M }, (_, i) => { const th = mix(0.12, PI - 0.12, i / (M - 1)); return { c: [c[0] - r * cos(th), c[1], c[2]], s: [0, 0, 1], u: [0, 1, 0], w: r * sin(th), h: r * sin(th), a }; }), N);
}
const legs = (m, s, L) => L.forEach(({ hip, az, reach, rise, r, flat }, j) => {
  const dx = sin(az) * reach, dz = s * cos(az) * reach, at = (t, y) => [hip[0] + dx * t, y, s * hip[1] + dz * t];
  jointed(m, [at(0, hip[2]), at(0.46, rise), at(0.64, rise * 0.90), at(0.90, rise * 0.34), at(1, 0.002)], r, [0, 1, 0], (t) => 1 + 28 * j + 27 * min(t, 1), { flat });
});
// arm, palm with the fixed finger, and the movable finger
function claw(m, kind, side) {
  const C = clawFrame(kind, side), { k, wide, f, u, o } = C, q = (a, b) => along(o, [a * k, f], [b * k, u]);
  const rr = kind === COCONUT ? 1.25 : 1;
  jointed(m, [C.s, C.e, o], [0.020 * rr, 0.027 * rr, 0.021 * rr], [0, 1, 0], (t) => -1 - 29 * t);
  // [along, up, half width, half height]
  const P = kind === LOBSTER
    ? [[-0.014, 0, 0.015, 0.017], [0.008, 0.001, 0.023, 0.030], [0.040, 0.002, 0.029, 0.041], [0.075, 0.000, 0.028, 0.042], [0.100, -0.012, 0.022, 0.030], [0.125, -0.022, 0.016, 0.019], [0.155, -0.022, 0.012, 0.013], [0.182, -0.012, 0.007, 0.007], [0.196, -0.003, 0.002, 0.002]]
    : [[-0.014, 0, 0.016, 0.017], [0.006, 0.001, 0.025, 0.028], [0.034, 0.003, 0.034, 0.040], [0.066, 0.002, 0.034, 0.042], [0.092, -0.011, 0.025, 0.028], [0.114, -0.019, 0.016, 0.017], [0.138, -0.018, 0.011, 0.012], [0.158, -0.010, 0.006, 0.007], [0.170, -0.001, 0.002, 0.002]];
  const n = 30, bite = (t) => kind === LOBSTER ? (side ? 0.05 : 0.12) * (t > 0.55 ? sin(t * (side ? 130 : 75)) : 0) : 0.10 * (t > 0.6 ? sin(t * 85) : 0);
  const palm = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), [a, b, w, h] = crv(P, t * (P.length - 1)); return { c: q(a, b), s: C.r, u, w: max(w * k * wide, 0.001), h: max(h * k * (1 + bite(t)), 0.001), a: -31 - 29 * t }; });
  loft(m, palm, 14);
  const D = kind === LOBSTER
    ? [[0.074, 0.018, 0.015], [0.092, 0.027, 0.017], [0.120, 0.033, 0.016], [0.150, 0.027, 0.012], [0.178, 0.012, 0.007], [0.194, 0.000, 0.002]]
    : [[0.070, 0.020, 0.015], [0.088, 0.031, 0.017], [0.110, 0.034, 0.014], [0.134, 0.026, 0.010], [0.156, 0.010, 0.006], [0.168, -0.004, 0.002]];
  const nd = 18, fin = smooth(D, nd);
  loft(m, sweepRings(fin.map((p) => q(p[0], p[1])), u, (t) => { const r = fin[Math.round(t * (nd - 1))][2] * k; return [r * 0.85 * wide, r * (1 + bite(0.6 + 0.4 * t) * 0.8)]; }, (t) => -61 - 29 * t), 10);
}
function eyeOn(m, root, tip, r) {
  const d = unit(tip.map((c, j) => c - root[j]));
  loft(m, sweepRings([root, along(root, [0.5 * hypot(...tip.map((c, j) => c - root[j])), d]), tip], [0.1, 0.1, 1], () => [r * 0.55, r * 0.55], () => 0), 8);
  ball(m, along(tip, [r * 0.5, d]), r, -127);
}
const whip = (m, P, r, n = 16) => loft(m, sweepRings(smooth(P, n), [0, 1, 0.01], (t) => { const q = r * (1 - 0.92 * t); return [q, q]; }, (t) => -91 - 24 * t), 6);

export function meshCrawler(kind, far = false) {
  const m = new Mesh();
  m.far = far;
  if (kind === CRAB) {
    // carapace: an outline seen from above (half of it, front to back), domed on top, shallower below
    const O = [[0.116, 0], [0.119, 0.030], [0.108, 0.052], [0.119, 0.074], [0.098, 0.104], [0.074, 0.134], [0.045, 0.156], [0.008, 0.163], [-0.038, 0.145], [-0.080, 0.106], [-0.110, 0.058], [-0.117, 0]];
    const HALF = far ? 11 : 44, NT = far ? 5 : 13, NB = far ? 2 : 7, YR = 0.112, N2 = HALF * 2;
    const rim = Array.from({ length: N2 }, (_, k) => {
      const s = k <= HALF ? 1 : -1, i = k <= HALF ? k : N2 - k, u = i / HALF * 11, [x, z] = crv(O, u);
      const t = u > 2.9 && u < 6.6 ? 1 + 0.045 * pow(abs(sin((u - 2.9) / 3.7 * PI * 4)), 0.6) : 1; // teeth along the front sides
      return [x * t, z * s * t];
    });
    const top = (x, z, r) => {
      const b = (cx, cz, w) => exp(-((x - cx) ** 2 + (abs(z) - cz) ** 2) / (w * w));
      return YR + 0.064 * pow(max(1 - pow(r, 2.6), 0), 0.72) + (1 - r) * (0.012 * b(0.035, 0, 0.035) + 0.011 * b(-0.02, 0.085, 0.045) + 0.007 * b(0.06, 0.06, 0.03) - 0.012 * b(0.005, 0.040, 0.016) - 0.008 * b(-0.035, 0.030, 0.014));
    };
    const ring = (r, y) => rim.map(([x, z]) => { const px = x * r, pz = z * r; return m.v(px, y(px, pz, r), pz, 0); });
    const rows = [];
    for (let i = 1; i <= NT; i++) rows.push(ring(sin(i / NT * PI / 2), top));
    for (let i = NB; i >= 1; i--) rows.push(ring(0.985 * sin((i - 0.35) / NB * PI / 2), (x, z, r) => YR - 0.006 - 0.050 * pow(max(1 - r * r, 0), 0.6)));
    const t0 = m.v(0, top(0, 0, 0), 0, 0), b0 = m.v(0, YR - 0.056, 0, 0);
    for (let k = 0; k < N2; k++) {
      const k2 = (k + 1) % N2;
      m.tri(t0, rows[0][k2], rows[0][k]); m.tri(b0, rows[rows.length - 1][k], rows[rows.length - 1][k2]);
      for (let i = 0; i < rows.length - 1; i++) m.quad(rows[i][k], rows[i][k2], rows[i + 1][k2], rows[i + 1][k]);
    }
    for (const s of [-1, 1]) {
      legs(m, s, [
        { hip: [0.060, 0.105, 0.092], az: 0.62, reach: 0.265, rise: 0.170, r: [0.019, 0.023, 0.018, 0.013, 0.002], flat: 1.28 },
        { hip: [0.020, 0.115, 0.092], az: 0.18, reach: 0.305, rise: 0.188, r: [0.020, 0.025, 0.019, 0.014, 0.002], flat: 1.28 },
        { hip: [-0.025, 0.108, 0.092], az: -0.28, reach: 0.300, rise: 0.182, r: [0.020, 0.025, 0.019, 0.014, 0.002], flat: 1.28 },
        { hip: [-0.065, 0.085, 0.090], az: -0.80, reach: 0.240, rise: 0.158, r: [0.018, 0.022, 0.016, 0.012, 0.002], flat: 1.28 },
      ]);
      claw(m, CRAB, s > 0 ? 1 : 0);
      eyeOn(m, [0.098, 0.116, s * 0.050], [0.120, 0.146, s * 0.058], 0.0125);
      whip(m, [[0.108, 0.112, s * 0.022], [0.140, 0.128, s * 0.030], [0.170, 0.132, s * 0.044]], 0.0030, 8);
      loft(m, sweepRings([[0.096, 0.104, s * 0.014], [0.112, 0.094, s * 0.015], [0.108, 0.076, s * 0.014], [0.088, 0.066, s * 0.012]], [0, 0, s], (t) => [0.010, 0.012 * (1 - 0.4 * t)], () => 0), 8); // mouthparts
    }
  } else if (kind === LOBSTER) {
    // head and thorax in one shell with a groove across it, a horn between the eyes, and six jointed tail plates
    const P = [[0.345, 0.106, 0.004, 0.004], [0.318, 0.104, 0.016, 0.014], [0.285, 0.099, 0.034, 0.030], [0.230, 0.092, 0.051, 0.046], [0.150, 0.087, 0.064, 0.059], [0.070, 0.085, 0.070, 0.064], [0.000, 0.084, 0.067, 0.061], [-0.048, 0.083, 0.057, 0.053]];
    const belly = (a) => { const y = sin(a); return [cos(a) * (y < 0 ? 1 - 0.10 * y * y : 1), y < 0 ? y * 0.72 : y + 0.05 * pow(y, 12)]; };
    const NX = 34, F = { s: [0, 0, 1], u: [0, 1, 0] };
    loft(m, Array.from({ length: NX }, (_, i) => { const [x, y, w, h] = crv(P, i / (NX - 1) * 7), g = 1 - 0.07 * exp(-(((x - 0.125) / 0.010) ** 2)); return { c: [x, y, 0], ...F, w: w * g, h: h * g, a: 0 }; }), 24, belly);
    for (const s of [-1, 1]) loft(m, sweepRings([[0.262, 0.126, s * 0.022], [0.285, 0.130, s * 0.022], [0.303, 0.131, s * 0.021]], [0, 1, 0], (t) => [0.006 * (1 - 0.8 * t), 0.006 * (1 - 0.8 * t)], () => 0), 6);
    for (let i = 0; i < 6; i++) {
      const u = i / 6, x0 = -0.035 - 0.405 * u, w = mix(0.062, 0.038, u), h = mix(0.056, 0.032, u), y = mix(0.082, 0.052, u * u), L = 0.076;
      const rows = [[0, 0.84], [0.12, 0.92], [0.4, 0.98], [0.75, 1.03], [0.95, 1.04], [1, 0.97]];
      loft(m, rows.map(([t, k]) => ({ c: [x0 - t * L, y - 0.004 * t, 0], ...F, w: w * k, h: h * k, a: 0 })), 24, (a, t) => {
        const cy = sin(a), side = exp(-(((cy + 0.35) / 0.22) ** 2)) * sstep(0.2, 0.8, t); // plates hang down in points at the sides
        return [cos(a) * (1 + 0.05 * side), (cy < 0 ? cy * 0.62 : cy) - 0.30 * side];
      });
    }
    // tail fan: a centre blade and two to each side, ribbed and round-ended
    for (const [ang, len, wid, y] of [[0, 0.130, 0.027, 0.046], [0.36, 0.135, 0.029, 0.041], [-0.36, 0.135, 0.029, 0.041], [0.78, 0.125, 0.027, 0.036], [-0.78, 0.125, 0.027, 0.036]]) {
      const d = [-cos(ang), -0.16, sin(ang)], n = 10;
      loft(m, sweepRings(Array.from({ length: n }, (_, i) => along([-0.432, y, 0.016 * sin(ang)], [len * (i / (n - 1)), d])), [0, 1, 0], (t) => [wid * (0.35 + 0.65 * sstep(0, 0.45, t)) * sqrt(max(1 - pow(max(t - 0.62, 0) / 0.385, 2), 0.02)), 0.0055 * (1 - 0.55 * t)], () => 0), 18, (a) => [cos(a), sin(a) * (1 + 0.22 * cos(cos(a) * 14))]);
    }
    for (const s of [-1, 1]) {
      const r = [0.011, 0.012, 0.010, 0.007, 0.0015];
      legs(m, s, [
        { hip: [0.175, 0.046, 0.060], az: 0.52, reach: 0.235, rise: 0.112, r, flat: 1.1 }, { hip: [0.115, 0.050, 0.060], az: 0.20, reach: 0.245, rise: 0.118, r, flat: 1.1 },
        { hip: [0.055, 0.050, 0.060], az: -0.16, reach: 0.240, rise: 0.116, r, flat: 1.1 }, { hip: [-0.002, 0.046, 0.058], az: -0.52, reach: 0.220, rise: 0.106, r, flat: 1.1 },
      ]);
      claw(m, LOBSTER, s > 0 ? 1 : 0);
      whip(m, [[0.290, 0.100, s * 0.030], [0.350, 0.135, s * 0.070], [0.470, 0.215, s * 0.135], [0.640, 0.260, s * 0.215], [0.830, 0.235, s * 0.310], [1.000, 0.165, s * 0.385]], 0.0090, 26);
      for (const e of [0, 1]) whip(m, [[0.310, 0.108, s * 0.014], [0.365, 0.138 + 0.02 * e, s * (0.024 + 0.014 * e)], [0.440, 0.160 + 0.035 * e, s * (0.040 + 0.026 * e)]], 0.0034, 9);
      eyeOn(m, [0.282, 0.112, s * 0.026], [0.303, 0.126, s * 0.039], 0.0100);
    }
  } else {
    // coconut crab: a pear-shaped shell narrowing to a beak, and a big plated abdomen curled behind and below
    const P = [[0.232, 0.176, 0.003, 0.003], [0.212, 0.176, 0.014, 0.012], [0.180, 0.172, 0.036, 0.034], [0.135, 0.167, 0.054, 0.050], [0.095, 0.163, 0.056, 0.052], [0.045, 0.162, 0.078, 0.060], [-0.015, 0.160, 0.095, 0.062], [-0.065, 0.158, 0.088, 0.054], [-0.095, 0.155, 0.062, 0.040]];
    const F = { s: [0, 0, 1], u: [0, 1, 0] }, NX = 36;
    loft(m, Array.from({ length: NX }, (_, i) => { const [x, y, w, h] = crv(P, i / (NX - 1) * 8), g = 1 - 0.09 * exp(-(((x - 0.082) / 0.010) ** 2)); return { c: [x, y, 0], ...F, w: w * g, h: h * g, a: 0 }; }), 28,
      (a, t) => { const y = sin(a), gr = t > 0.5 ? 0.06 * exp(-((cos(a) / 0.10) ** 2)) : 0; return [cos(a), y < 0 ? y * 0.8 : y * (1 - gr)]; });
    const B = [[-0.060, 0.152, 0.050, 0.044], [-0.105, 0.156, 0.084, 0.072], [-0.165, 0.150, 0.102, 0.090], [-0.230, 0.130, 0.100, 0.088], [-0.285, 0.100, 0.076, 0.066], [-0.315, 0.074, 0.040, 0.036], [-0.325, 0.062, 0.006, 0.006]], NB = 40;
    loft(m, Array.from({ length: NB }, (_, i) => {
      const t = i / (NB - 1), [x, y, w, h] = crv(B, t * 6), g = t < 0.78 ? 1 + 0.055 * pow((t / 0.78 * 4) % 1, 2.5) : 1; // four plates, each lapping over the next
      return { c: [x, y, 0], ...F, w: w * g, h: h * g, a: 0 };
    }), 28, (a) => { const y = sin(a); return [cos(a), y < 0 ? y * 0.85 : y]; });
    for (const s of [-1, 1]) {
      legs(m, s, [
        { hip: [0.095, 0.045, 0.142], az: 0.66, reach: 0.390, rise: 0.262, r: [0.027, 0.034, 0.027, 0.019, 0.002], flat: 1.16 },
        { hip: [0.040, 0.060, 0.140], az: 0.10, reach: 0.420, rise: 0.274, r: [0.028, 0.036, 0.028, 0.020, 0.002], flat: 1.16 },
        { hip: [-0.020, 0.070, 0.138], az: -0.52, reach: 0.350, rise: 0.226, r: [0.023, 0.029, 0.022, 0.016, 0.002], flat: 1.16 },
      ]);
      claw(m, COCONUT, s > 0 ? 1 : 0);
      eyeOn(m, [0.188, 0.188, s * 0.022], [0.226, 0.206, s * 0.028], 0.0110);
      whip(m, [[0.195, 0.172, s * 0.034], [0.250, 0.215, s * 0.065], [0.330, 0.300, s * 0.110], [0.440, 0.335, s * 0.170], [0.560, 0.300, s * 0.235]], 0.0085, 20);
      whip(m, [[0.205, 0.176, s * 0.012], [0.250, 0.225, s * 0.022], [0.310, 0.235, s * 0.034]], 0.0050, 9);
    }
  }
  return m;
}
