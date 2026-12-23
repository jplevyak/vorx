import { sin, cos, sqrt, max, pow, exp, PI, TAU, Mesh } from '../engine/math.js';
import { crv, loft, smooth, sweepRings } from './crawlers.js';

// ---------------------------------------------------------------- moray, octopus, cuttlefish
// Face towards +x. Each vertex carries a part code in aux (code / 127), read by vsMoray, vsOctopus and vsCuttle in wgsl.js:
//   0 body · 1..112 arms, 14 to an arm, root 1 + 14 k -> tip 14 + 14 k · -1..-30 a moray's lower jaw, hinge -> tip · -40 teeth, -41 those of the lower jaw
//   118..122 fin, root -> edge · -127 eyes
export const MORAY = 0, OCTOPUS = 1, CUTTLE = 2;
export const ARM = { n: 8, root: 0.055, y: 0.06, len: 0.66 }; // the arms of an octopus lie straight out in the mesh; the shader curls them

const LEVEL = { s: [0, 0, 1], u: [0, 1, 0] };
// a body along x: P rows of [x, y, half width, half height], n rings
const hull = (m, P, n, sides, sec, code = () => 0) => loft(m, Array.from({ length: n }, (_, i) => { const t = i / (n - 1), [x, y, w, h] = crv(P, t * (P.length - 1)); return { c: [x, y, 0], ...LEVEL, w: max(w, 0.001), h: max(h, 0.001), a: code(t) }; }), sides, sec);
function eye(m, [x, y, z], r, flat) {
  const s = Math.sign(z), N = 7;
  loft(m, Array.from({ length: N }, (_, i) => { const th = 0.12 + (PI - 0.24) * i / (N - 1); return { c: [x, y, z - s * r * flat * cos(th)], s: [1, 0, 0], u: [0, 1, 0], w: r * sin(th), h: r * sin(th), a: -127 }; }), 12);
}
const taper = (r, end) => (t) => { const q = r * (1 - (1 - end) * pow(t, 0.8)); return [q, q]; };

export function meshReef(kind, far = false) {
  const m = new Mesh(); m.far = far;
  if (kind === MORAY) {
    // nose at x = 0, the rest of it behind; the head is deep, the nape deeper, and the tail runs out flat
    const P = [[-0.002, 0.008, 0.012, 0.010], [-0.016, 0.011, 0.034, 0.027], [-0.06, 0.017, 0.047, 0.042], [-0.12, 0.022, 0.056, 0.060], [-0.21, 0.020, 0.065, 0.082], [-0.38, 0.012, 0.070, 0.098], [-0.65, 0, 0.066, 0.092], [-1.1, 0, 0.060, 0.082], [-1.7, 0, 0.046, 0.066], [-2.2, 0, 0.026, 0.044], [-2.42, 0, 0.003, 0.008]];
    loft(m, Array.from({ length: 56 }, (_, i) => { const t = i / 55, [x, y, w, h] = crv(P, pow(t, 0.9) * 10); return { c: [x, y, 0], ...LEVEL, w: max(w, 0.001), h: max(h, 0.001), a: 0, x }; }), 20, (a, t) => {
      const y = sin(a), x = crv(P, pow(t, 0.9) * 10)[0], lip = 1 - Math.min(max((-x - 0.13) / 0.1, 0), 1); return [cos(a), y < 0 ? y * (1 - 0.72 * lip) : y]; // flat along the roof of the mouth
    });
    const J = [[-0.20, -0.030, 0.040, 0.034], [-0.14, -0.026, 0.044, 0.028], [-0.08, -0.020, 0.041, 0.024], [-0.035, -0.014, 0.032, 0.019], [-0.012, -0.010, 0.010, 0.009]];
    hull(m, J, 14, 14, (a) => { const y = sin(a); return [cos(a), y > 0 ? y * 0.3 : y]; }, (t) => -1 - 29 * t);
    // one fin from the nape to the tip of the tail
    const n = far ? 12 : 48; let was = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = -0.34 - 2.1 * t, [, y, , h] = crv(P, 5 + 5 * Math.min(max((-x - 0.38) / 2.04, 0), 1)), hi = 0.062 * sqrt(Math.min(t * 7, 1)) * (1 - 0.45 * t);
      const now = [m.v(x, y + h * 0.9 - 0.004, 0, 118 / 127), m.v(x - 0.02, y + h * 0.95 + hi, 0, 122 / 127)];
      if (was) m.quad(was[0], was[1], now[1], now[0]); was = now;
    }
    for (const s of [-1, 1]) {
      eye(m, [-0.072, 0.034, s * 0.045], 0.0125, 0.7);
      if (far) continue;
      loft(m, sweepRings([[-0.012, 0.018, s * 0.012], [0.004, 0.026, s * 0.015], [0.018, 0.030, s * 0.018]], [0, 1, 0], () => [0.0035, 0.0035], () => 0), 6); // nostrils
      for (let i = 0; i < 7; i++) {
        const x = -0.022 - 0.017 * i, z = s * (0.022 + 0.0028 * i), L = 0.017 - 0.0012 * i;
        for (const [y, d, c] of [[0.002, -1, -40], [-0.010, 1, -41]]) loft(m, sweepRings([[x, y, z], [x - 0.003, y + d * L * 0.6, z], [x - 0.007, y + d * L, z]], [1, 0, 0], (t) => [0.0032 * (1 - 0.9 * t), 0.0032 * (1 - 0.9 * t)], () => c), 5);
      }
    }
  } else if (kind === OCTOPUS) {
    // on y = 0: a low head between the roots of the arms, a big soft bag behind it
    const P = [[0.105, 0.062, 0.02, 0.02], [0.085, 0.075, 0.065, 0.050], [0.04, 0.098, 0.082, 0.074], [-0.02, 0.118, 0.074, 0.072], [-0.06, 0.128, 0.074, 0.070], [-0.13, 0.150, 0.112, 0.100], [-0.22, 0.168, 0.136, 0.120], [-0.31, 0.168, 0.118, 0.104], [-0.375, 0.158, 0.066, 0.060], [-0.395, 0.154, 0.006, 0.006]];
    hull(m, P, 40, 24, (a, t) => { const y = sin(a); return [cos(a), (y < 0 ? y * 0.82 : y) + 0.05 * exp(-(((t - 0.6) / 0.2) ** 2)) * sin(a * 3)]; });
    for (const s of [-1, 1]) {
      loft(m, sweepRings([[0.030, 0.120, s * 0.046], [0.034, 0.158, s * 0.054], [0.034, 0.184, s * 0.057], [0.034, 0.194, s * 0.057]], [1, 0, 0], (t) => { const q = [0.040, 0.036, 0.029, 0.008][Math.round(t * 3)]; return [q, q]; }, () => 0), 12); // raised eyes
      eye(m, [0.036, 0.171, s * 0.071], 0.019, 0.75);
    }
    for (let k = 0; k < ARM.n; k++) {
      const az = (k + 0.5) / ARM.n * TAU, d = [cos(az), 0, sin(az)], path = Array.from({ length: 14 }, (_, i) => { const q = ARM.root + ARM.len * i / 13; return [d[0] * q, ARM.y, d[2] * q]; });
      loft(Object.assign(Object.create(m), { far: false }), sweepRings(path, [0, 1, 0], taper(0.044, 0.05), (t) => 1 + 14 * k + 13 * t), far ? 5 : 10);
    }
  } else {
    // a flat shield of a body with a frill all round it, the head tucked under its front edge
    const P = [[0.215, 0.012, 0.012, 0.010], [0.20, 0.010, 0.080, 0.052], [0.15, 0.006, 0.122, 0.072], [0.02, 0, 0.150, 0.084], [-0.15, 0, 0.146, 0.080], [-0.32, 0, 0.108, 0.060], [-0.44, 0, 0.056, 0.032], [-0.50, 0, 0.008, 0.006]], sec = (a) => { const y = sin(a); return [cos(a), y < 0 ? y * 0.8 : y]; };
    hull(m, P, 30, 24, sec);
    hull(m, [[0.12, -0.006, 0.07, 0.05], [0.22, -0.008, 0.076, 0.056], [0.29, -0.010, 0.078, 0.058], [0.36, -0.018, 0.058, 0.046], [0.42, -0.026, 0.040, 0.034], [0.45, -0.028, 0.010, 0.010]], 18, 18, sec);
    const n = far ? 14 : 44;
    for (const s of [-1, 1]) {
      let was = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = 0.17 - 0.66 * t, u = Array.from({ length: 41 }, (_, q) => 1 + q * 0.15).find((q) => crv(P, q)[0] <= x) ?? 7, w = crv(P, Math.min(u, 7))[2], o = 0.052 * sqrt(max(sin(PI * Math.min(t * 0.92 + 0.08, 1)), 0.05));
        const now = [m.v(x, 0, s * w * 0.93, 118 / 127), m.v(x - 0.012, 0, s * (w + o * 0.5), 120 / 127), m.v(x - 0.022, 0, s * (w + o), 122 / 127)];
        if (was) for (const q of [0, 1]) m.quad(was[q], was[q + 1], now[q + 1], now[q]); was = now;
      }
      eye(m, [0.285, 0.008, s * 0.070], 0.027, 0.6);
    }
    for (let k = 0; k < 8; k++) { // eight arms held together like the fingers of a hand, drooping a little
      const s = k % 2 ? 1 : -1, r = k >> 1, z = s * (0.010 + 0.011 * r), y = -0.004 - 0.014 * r, L = 0.25 + 0.022 * r;
      const path = smooth([[0.38, y - 0.012, z], [0.38 + L * 0.35, y - 0.016, z * 1.35], [0.38 + L * 0.7, y - 0.042, z * 1.3], [0.38 + L, y - 0.085, z * 0.8]], 14);
      loft(Object.assign(Object.create(m), { far: false }), sweepRings(path, [0, 1, 0], taper(0.0185, 0.12), (t) => 1 + 14 * k + 13 * t), far ? 4 : 8);
    }
  }
  return m;
}
