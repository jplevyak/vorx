import { LV } from "../engine/quality.js";
import {
  sin, cos, sqrt, min, max, abs, floor, ceil, PI, pow, atan2, hypot, exp, round,
  TAU, rnd, rr, rseed, clamp, mix, sstep, fbm, qRand,
  Mesh, icosphere, surfaceNetsAll, sampler3,
} from "../engine/math.js";
import { CELLS, LeafMesh, buildLeafCards, leafCard, leafStrip, sprayCard } from "./foliage.js";

// ---------------------------------------------------------------- procedural meshes
export function meshChunk(sd, sub = 2, det = sub > 2) {
  if (LV > 1 && sub > 1) sub--; // Low: a quarter of the triangles
  rseed(100 + sd);
  const pl = []; for (let i = 0; i < 4; i++) { const q = qRand(); pl.push([q[0], q[1], q[2], rr(0.8, 0.98)]); const l = hypot(q[0], q[1], q[2]) || 1; pl[i][0] /= l; pl[i][1] /= l; pl[i][2] /= l; }
  return icosphere(sub, (x, y, z) => {
    let r = 1 + (fbm(x * 1.6 + sd, y * 1.6, z * 1.6, 2) - 0.5) * 0.9 + (det ? (fbm(x * 4 + sd, y * 4, z * 4, 2) - 0.5) * 0.25 : 0);
    let px = x * r, py = y * r * 0.8, pz = z * r;
    for (const p of pl) { const d = px * p[0] + py * p[1] + pz * p[2] - p[3]; if (d > 0) { px -= p[0] * d; py -= p[1] * d; pz -= p[2] * d; } }
    return [px, py, pz];
  });
}
export function meshLathe(prof, seg, lump, ribs = 0) {
  const m = new Mesh(), rings = [];
  for (const [r, h, ao] of prof) { const ring = []; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, rl = r * (1 + lump * (fbm(cos(a) * 1.5 + h * 2, h * 3, sin(a) * 1.5, 2) - 0.5) + 0.07 * cos(ribs * a + h * 1.5)); ring.push(m.v(cos(a) * rl, h, sin(a) * rl, ao)); } rings.push(ring); }
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < seg; s++) { const s2 = (s + 1) % seg; m.quad(rings[k][s], rings[k + 1][s], rings[k + 1][s2], rings[k][s2]); }
  return m;
}
export function meshCoral(fan, lo = LV > 1) {
  rseed(200 + fan);
  const m = new Mesh();
  const nrm = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
  const br = (p, d, r, len, depth) => {
    const pts = [p]; let q = p;
    for (let i = 0; i < 3; i++) { d = nrm([d[0] + rr(-0.3, 0.3), d[1] + rr(-0.1, 0.3), d[2] + (fan ? rr(-0.05, 0.05) : rr(-0.3, 0.3))]); q = [q[0] + d[0] * len / 3, q[1] + d[1] * len / 3, q[2] + d[2] * len / 3]; pts.push(q); }
    if (!depth) pts.push([q[0] + d[0] * r * 1.6, q[1] + d[1] * r * 1.6, q[2] + d[2] * r * 1.6]);
    if (lo) m.tube(depth ? [pts[0], pts[3]] : [pts[0], pts[3], pts[4]], (k) => (k > 1 ? r * 0.36 : r * (1 - 0.22 * k)) * 1.25, 3, true, (k) => clamp(1 - (depth + 1 - k) / 5, 0, 1));
    else m.tube(pts, (k) => k > 3 ? r * 0.36 : r * (1 - 0.22 * k / 3), fan ? 5 : 6, true, (k) => clamp(1 - (depth + 1 - k / 3) / 5, 0, 1));
    if (depth > 0) { const n = 2 + (rnd() < 0.5); for (let i = 0; i < n; i++) br(q, nrm([d[0] + rr(-0.8, 0.8), d[1] + rr(-0.1, 0.5), d[2] + (fan ? rr(-0.08, 0.08) : rr(-0.8, 0.8))]), r * 0.78, len * 0.8, depth - 1); }
  };
  const n0 = fan ? 1 : 2 + (rnd() * 2 | 0);
  for (let i = 0; i < n0; i++) br([rr(-0.08, 0.08), 0, rr(-0.08, 0.08)], nrm([rr(-0.5, 0.5), 1, fan ? 0 : rr(-0.5, 0.5)]), fan ? 0.06 : 0.08, fan ? 0.5 : 0.45, 3);
  return m;
}
export function meshTubes() {
  rseed(210);
  const m = new Mesh();
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, r0 = rr(0, 0.28), h = rr(0.45, 1.1), rad = rr(0.07, 0.12), lean = rr(0.05, 0.3), pts = [];
    for (let k = 0; k <= 4; k++) pts.push([cos(a) * (r0 + lean * k / 4 * h), h * k / 4, sin(a) * (r0 + lean * k / 4 * h)]);
    m.tube(pts, (k) => rad * (0.8 + 0.25 * k / 4), 12, false, (k) => 0.35 + 0.65 * k / 4);
    // rim + dark throat
    const e = pts[4], n = m.p.length / 3, c = m.v(e[0], e[1] - rad * 1.2, e[2], 0.05);
    for (let s2 = 0; s2 < 12; s2++) m.tri(n - 12 + s2, n - 12 + (s2 + 1) % 12, c);
  }
  return m;
}
// stone whale fluke: SDF of tapered capsules -> surface nets
export function meshFluke() {
  const C = [];
  const chain = (pts, zs) => { for (let i = 0; i < pts.length - 1; i++) C.push([...pts[i], ...pts[i + 1], zs]); };
  chain([[0, -1.6, 3.7, 1.2], [0, 1.8, 2.35, 0.98], [0, 4.6, 1.0, 0.76], [0, 6.9, 0.1, 0.6]], 0.8);
  chain([[0, 6.6, 0.1, 0.72], [1.9, 7.9, 0, 0.98], [3.9, 8.8, -0.1, 0.9], [5.7, 9.8, -0.25, 0.64], [7.0, 11.2, -0.4, 0.38], [7.7, 12.8, -0.55, 0.2], [7.9, 14.1, -0.65, 0.1]], 0.18);
  chain([[0, 6.6, 0.1, 0.72], [-1.7, 8.3, 0.05, 0.96], [-3.3, 9.7, -0.05, 0.88], [-4.7, 11.2, -0.2, 0.64], [-5.6, 12.9, -0.4, 0.38], [-6.0, 14.6, -0.5, 0.2], [-5.9, 15.9, -0.6, 0.1]], 0.18);
  const sdf = (x, y, z) => {
    let d = 1e9;
    for (const c of C) {
      const zs = c[8], pz = z / zs, az = c[2] / zs, bz = c[6] / zs;
      const bax = c[4] - c[0], bay = c[5] - c[1], baz = bz - az, pax = x - c[0], pay = y - c[1], paz = pz - az;
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      const e = (hypot(pax - bax * h, pay - bay * h, paz - baz * h) - mix(c[3], c[7], h)) * zs;
      const k = 0.45, hh = max(k - abs(d - e), 0) / k;
      d = min(d, e) - hh * hh * k * 0.25;
    }
    return d;
  };
  const vs = 0.09, ox = -7.6, oy = -2.6, oz = -2.2, nx = 186, ny = 216, nz = 76, D = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[x + nx * (y + ny * z)] = -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  const sn = surfaceNetsAll(D, nx, ny, nz), smp = sampler3(D, nx, ny, nz);
  const vb = new ArrayBuffer(sn.nv * 16), f = new Float32Array(vb), s = new Int8Array(vb);
  for (let k = 0; k < sn.nv; k++) {
    const x = sn.pos[k * 3], y = sn.pos[k * 3 + 1], z = sn.pos[k * 3 + 2], e = 0.7;
    let ax = smp(x - e, y, z) - smp(x + e, y, z), ay = smp(x, y - e, z) - smp(x, y + e, z), az = smp(x, y, z - e) - smp(x, y, z + e);
    const l = hypot(ax, ay, az) || 1;
    f[k * 4] = ox + x * vs; f[k * 4 + 1] = oy + y * vs; f[k * 4 + 2] = oz + z * vs;
    s[k * 16 + 12] = round(ax / l * 127); s[k * 16 + 13] = round(ay / l * 127); s[k * 16 + 14] = round(az / l * 127); s[k * 16 + 15] = 127;
  }
  return { vb, ib: new Uint32Array(sn.idx), nv: sn.nv };
}
// sunken ship (bow at +x): keel with stem and stern posts, curved ribs, hull planking with a breach,
// raised stern castle with transom, deck remnants, two masts with yards, bowsprit
export function meshShip() {
  rseed(220);
  const m = new Mesh(), Lh = 17, B = 5.6, Dp = 7.6;
  const hb = (x) => B * pow(max(1 - pow(abs(x / Lh), x < 0 ? 3.6 : 2.6), 0), 0.5);
  const dp = (x) => Dp * (1 - 0.36 * pow(abs(x / Lh), 2.5));
  const sheer = (x) => 0.5 + (x > 0 ? 3.0 : 3.8) * pow(abs(x / Lh), 2.2);
  const pt = (x, ph, off = 0) => { const b = hb(x) + off, d = dp(x) + off, s = sheer(x); return [x, s - (d + s) * pow(max(cos(ph), 0), 0.66), b * Math.sign(ph) * pow(abs(sin(ph)), 0.8)]; };
  const out = (p) => { const l = hypot(p[1] + 0.5, p[2] * 1.3) || 1; return [0, (p[1] + 0.5) / l, p[2] * 1.3 / l]; };
  const up = () => [0, 1, 0];
  const keel = [];
  for (let i = 0; i <= 44; i++) { const x = mix(-Lh - 1.0, Lh + 2.4, i / 44), e = max(abs(x) / Lh - 0.78, 0) * 4.2; keel.push([x, -dp(clamp(x, -Lh, Lh)) - 0.3 + e * e * e * 4.2, 0]); }
  m.sweep(keel, 0.55, 0.95, up);
  for (let x = -Lh + 0.7; x < Lh - 0.3; x += 0.8) {
    const a0 = rnd() < 0.1 ? rr(-0.9, -0.2) : -PI / 2, a1 = rnd() < 0.1 ? rr(0.2, 0.9) : PI / 2, pts = [];
    for (let i = 0; i <= 16; i++) pts.push(pt(x, mix(a0, a1, i / 16)));
    m.sweep(pts, 0.24, 0.3, out);
  }
  const holeX = rr(-6, 2), holeS = rnd() < 0.5 ? 1 : -1;
  const BR = [[holeX, holeS * 0.8, 3.2, 0.42], [7, -holeS * 0.95, 2.4, 0.34], [12, holeS * 0.5, 1.7, 0.28], [-11, -holeS * 0.55, 2.1, 0.3]];
  const holed = (x, ph) => { for (const h of BR) { const a = (x - h[0]) / h[2], b = (ph - h[1]) / h[3]; if (a * a + b * b < 1 + 0.45 * sin(x * 3.1 + ph * 9)) return true; } return false; };
  const NS = 14, xs = []; for (let x = -Lh + 0.35; x <= Lh - 0.3; x += 0.85) xs.push(x);
  for (let j = 0; j < NS; j++) {
    const p0 = mix(-1.5, 1.5, j / NS), p1 = mix(-1.5, 1.5, (j + 1) / NS), sg = p0 + p1 < 0 ? -1 : 1, lo = sg < 0 ? p1 : p0, hi = sg < 0 ? p0 : p1;
    let pv = null;
    for (const x of xs) {
      const cu = [m.v(...pt(x, lo, 0.27)), m.v(...pt(x, hi, 0.14)), m.v(...pt(x, lo, 0.1)), m.v(...pt(x, hi, 0.1))];
      if (pv && !holed(x - 0.42, (p0 + p1) / 2)) {
        if (sg > 0) { m.quad(pv[0], pv[1], cu[1], cu[0]); m.quad(pv[2], cu[2], cu[3], pv[3]); }
        else { m.quad(pv[0], cu[0], cu[1], pv[1]); m.quad(pv[2], pv[3], cu[3], cu[2]); }
      }
      pv = cu;
    }
  }
  for (const sgn of [-1, 1]) {
    let pts = []; for (let x = -Lh + 0.6; x <= Lh - 0.6; x += 1) pts.push(pt(x, sgn * PI / 2, 0.2)); m.sweep(pts, 0.3, 0.28, up);
    // stern castle bulwarks
    for (let j = 0; j < 3; j++) { pts = []; for (let x = -Lh + 0.4; x <= -Lh + 8.5 - j; x += 0.9) pts.push([x, sheer(x) + 0.55 + j * 0.86, sgn * (max(hb(x), 2.6) + 0.15)]); m.sweep(pts, 0.82, 0.09, () => [0, 0, sgn]); }
  }
  // transom
  for (let y = -3; y < sheer(-Lh) + 3; y += 0.86) { const w = max(1.2, 2.9 * sstep(-4.5, 1.5, y)); if (rnd() < 0.9) m.sweep([[-Lh + 0.35, y, -w], [-Lh + 0.35, y, w]], 0.82, 0.1, () => [1, 0, 0]); }
  for (let x = -Lh + 2; x < Lh - 2; x += rr(1.8, 3.2)) m.sweep([[x, sheer(x) - 0.25, -hb(x)], [x, sheer(x) - 0.2, 0], [x, sheer(x) - 0.25, hb(x)]], 0.26, 0.26, up);
  for (let z = -3.9; z <= 3.9; z += 0.62) { let x = -Lh + rr(1, 5); while (x < Lh - 4) { const x1 = min(x + rr(3, 9), Lh - 3.5); if (rnd() < 0.6) { const pts = []; for (let xx = x; xx <= x1; xx += 1) if (hb(xx) > abs(z) + 0.3) pts.push([xx, sheer(xx) - 0.05, z]); if (pts.length > 1) m.sweep(pts, 0.56, 0.07, up); } x = x1 + rr(0.5, 3); } }
  // foremast with yard, broken main mast, bowsprit
  m.sweep([[7, -Dp + 0.6, 0], [7.1, 1, 0], [7.4, 8, 0.3], [7.8, 15, 0.8]], (k) => 0.62 - k * 0.1, (k) => 0.62 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[7.5, 9.5, -5.2], [7.5, 9.6, 0.3], [7.5, 9.2, 5.6]], 0.26, 0.26, up);
  m.sweep([[7.7, 13.2, -3.2], [7.7, 13.3, 3.6]], 0.2, 0.2, up);
  m.sweep([[-3, -Dp + 0.6, 0], [-3.2, 1, 0.2], [-3.9, 6, 1.0], [-5.2, 9.5, 2.6]], (k) => 0.74 - k * 0.1, (k) => 0.74 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[Lh + 1.4, 2.6, 0], [Lh + 8, 5.2, 0.2]], 0.34, 0.34, up);
  return m;
}
// manta ray: span along x (half span = 1), nose +z; aux = span coordinate for the flap animation
export function meshManta() {
  const m = new Mesh(), NU = 72, M = 22, rings = [];
  for (let j = 0; j <= NU; j++) {
    const u = j / NU * 2 - 1, au = abs(u);
    let zl = 0.52 - 0.74 * pow(au, 1.35) + 0.07 * exp(-pow((au - 0.13) / 0.05, 2)) - 0.05 * exp(-pow(au / 0.05, 2)) - 0.08 * pow(au, 5);
    const zt = -0.5 + 0.3 * pow(au, 0.8) + 0.02 - 0.08 * pow(au, 5);
    if (zl < zt + 0.004) zl = zt + 0.004;
    const th = 0.08 * pow(1 - au, 1.15) + 0.004 + 0.12 * exp(-pow(u / 0.2, 2)), ring = [];
    for (let k = 0; k < M; k++) { const a = k / M * TAU; ring.push(m.v(u, th * sin(a) * (0.62 + 0.38 * cos(a)), mix(zt, zl, 0.5 + 0.5 * cos(a)), u)); }
    rings.push(ring);
  }
  for (let j = 0; j < NU; j++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const tail = []; for (let i = 0; i <= 8; i++) tail.push([0, 0, -0.42 - i * 0.19]);
  const n0 = m.p.length / 3;
  m.tube(tail, (k) => 0.016 * (1 - k / 9), 4, true);
  for (let k = n0; k < m.aux.length; k++) m.aux[k] = 0;
  for (const sx of [-1, 1]) { // cephalic fins
    const n1 = m.p.length / 3;
    m.tube([[sx * 0.12, -0.02, 0.48], [sx * 0.135, -0.05, 0.6], [sx * 0.115, -0.09, 0.69], [sx * 0.085, -0.125, 0.74]], (k) => 0.045 * (1 - k / 4.4), 6, true);
    for (let k = n1; k < m.aux.length; k++) m.aux[k] = sx * 0.1;
  }
  return m;
}
// shared by the dolphin and tuna: a smooth torso through (half height, half width) knots, nose at +x, and flat fin strips
function torso(m, KX, KH, KW, NR = 30, NK = 18) {
  const cr = (A, u) => { const i = min(floor(u), A.length - 2), t = u - i, p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  const at = (x) => { let u = 0; while (u < KX.length - 2 && x < KX[u + 1]) u++; const t = (KX[u] - x) / (KX[u] - KX[u + 1]); return [cr(KH, u + t), cr(KW, u + t)]; };
  const x0 = KX[0], x1 = KX[KX.length - 1], rings = [];
  for (let i = 0; i < NR; i++) {
    const x = x0 - (x0 - x1) * pow(i / (NR - 1), 1.1), [h, w] = at(x), r = [];
    for (let k = 0; k < NK; k++) { const a = k / NK * TAU; r.push(m.v(x, sin(a) * h, cos(a) * w, 0)); }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  return at;
}
function finStrip(m, F, B, P, bend, rows = 5, aux = 0) {
  const row = (j) => { const t = j / rows, k = sin(PI * t); return [F, B].map((q, e) => [0, 1, 2].map((c) => q[c] + (P[c] - q[c]) * t + bend[c] * k * (1 + 0.6 * e))); };
  for (let j = 0; j < rows; j++) {
    const [f0, b0] = row(j), [f1, b1] = row(j + 1), au = aux || j / rows, ad = aux || (j + 1) / rows;
    const q = [m.v(...f0, au), m.v(...b0, au), m.v(...b1, ad), m.v(...f1, ad)];
    if (j === rows - 1) { const tp = m.v(...P, aux || 1); m.tri(q[0], q[1], tp); m.tri(q[1], q[0], tp); } else { m.quad(q[0], q[1], q[2], q[3]); m.quad(q[0], q[3], q[2], q[1]); }
  }
}
function eyes(m, at, x, f, R) {
  for (const sd of [-1, 1]) {
    const [h, w] = at(x), cx = x, cy = f * h, cz = sd * (w * sqrt(1 - f * f) + 0.003), N = 8, M = 6, g = [];
    for (let i = 0; i <= M; i++) { const th = i / M * PI, r = []; for (let k = 0; k < N; k++) { const ph = k / N * TAU; r.push(m.v(cx + R * cos(th), cy + R * sin(th) * sin(ph), cz + R * sin(th) * cos(ph), -1)); } g.push(r); }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  }
}
// barracuda, nose at +x, long and slim with an underbite and two widely spaced dorsals. kind 0 great (1.6 m), 1 chevron (1 m)
export function meshBarracuda(kind) {
  const m = new Mesh();
  const at = torso(m, [0.8, 0.72, 0.6, 0.3, 0, -0.3, -0.55, -0.7], [0.008, 0.03, 0.055, 0.075, 0.075, 0.06, 0.03, 0.018], [0.008, 0.025, 0.045, 0.058, 0.055, 0.04, 0.02, 0.01], 26, 14);
  finStrip(m, [0.12, 0.07, 0], [0.04, 0.07, 0], [0.02, 0.15, 0], [0.02, 0, 0], 3);                          // first dorsal
  finStrip(m, [-0.34, 0.06, 0], [-0.46, 0.05, 0], [-0.5, 0.14, 0], [0.02, 0, 0], 3);                        // second dorsal
  finStrip(m, [-0.32, -0.055, 0], [-0.44, -0.05, 0], [-0.48, -0.13, 0], [0.02, 0, 0], 3);                   // anal
  for (const sd of [-1, 1]) finStrip(m, [0.26, -0.05, sd * 0.04], [0.18, -0.05, sd * 0.045], [0.14, -0.11, sd * 0.1], [0.02, 0, sd * 0.01], 3);
  finStrip(m, [-0.64, 0.008, 0], [-0.72, 0.008, 0], [-0.9, 0.17, 0], [0.04, 0, 0], 4, 0.6);                 // forked tail
  finStrip(m, [-0.64, -0.008, 0], [-0.72, -0.008, 0], [-0.9, -0.17, 0], [0.04, 0, 0], 4, 0.6);
  eyes(m, at, 0.62, 0.3, 0.016);
  return m;
}
// bottlenose dolphin, about 2.6 m long, nose at +x. Flukes are horizontal and beat up and down. aux -1: eyes
export function meshDolphin() {
  const m = new Mesh();
  const at = torso(m, [1, 0.93, 0.82, 0.62, 0.3, 0, -0.3, -0.58, -0.8, -0.92], [0.008, 0.03, 0.085, 0.125, 0.145, 0.14, 0.1, 0.06, 0.03, 0.012], [0.008, 0.035, 0.07, 0.1, 0.115, 0.1, 0.07, 0.04, 0.02, 0.01], 36);
  finStrip(m, [0.12, 0.13, 0], [-0.12, 0.12, 0], [-0.12, 0.34, 0], [0.04, 0.02, 0], 6);                      // dorsal, swept back
  for (const sd of [-1, 1]) {
    finStrip(m, [0.4, -0.08, sd * 0.08], [0.22, -0.08, sd * 0.09], [0.2, -0.26, sd * 0.3], [0.05, 0, sd * 0.02], 5);   // flippers
    finStrip(m, [-0.82, 0, sd * 0.01], [-0.98, 0, sd * 0.01], [-1.08, 0.015, sd * 0.4], [0.02, 0, 0], 5);     // flukes
  }
  eyes(m, at, 0.6, 0.15, 0.022);
  return m;
}
// yellowfin tuna, about 1.3 m long, nose at +x. aux 1 on the yellow finlets and fins, -1 the eyes
export function meshTuna() {
  const m = new Mesh();
  const at = torso(m, [0.7, 0.62, 0.45, 0.2, -0.05, -0.3, -0.5, -0.62], [0.01, 0.05, 0.1, 0.13, 0.115, 0.07, 0.03, 0.02], [0.01, 0.04, 0.07, 0.085, 0.075, 0.045, 0.02, 0.012], 24, 14);
  finStrip(m, [0.12, 0.12, 0], [-0.02, 0.12, 0], [-0.06, 0.28, 0], [0.04, 0.01, 0], 4, 0.8);              // first dorsal
  finStrip(m, [-0.12, 0.1, 0], [-0.25, 0.1, 0], [-0.38, 0.24, 0], [0.05, 0, 0], 4, 0.8);                  // second dorsal and anal fin
  finStrip(m, [-0.1, -0.1, 0], [-0.24, -0.1, 0], [-0.38, -0.2, 0], [0.05, 0, 0], 4, 0.8);
  for (let j = 0; j < 7; j++) { const x = -0.4 - j * 0.03; for (const s of [1, -1]) finStrip(m, [x, s * (0.04 - j * 0.003), 0], [x - 0.025, s * (0.035 - j * 0.003), 0], [x - 0.05, s * (0.075 - j * 0.004), 0], [0.01, 0, 0], 1, 1); }
  for (const sd of [-1, 1]) finStrip(m, [0.22, -0.08, sd * 0.05], [0.12, -0.08, sd * 0.06], [0.06, -0.17, sd * 0.2], [0.03, 0, sd * 0.02], 3);
  finStrip(m, [-0.56, 0.01, 0], [-0.64, 0.01, 0], [-0.82, 0.3, 0], [0.06, 0, 0], 4);                       // lunate tail
  finStrip(m, [-0.56, -0.01, 0], [-0.64, -0.01, 0], [-0.82, -0.3, 0], [0.06, 0, 0], 4);
  eyes(m, at, 0.5, 0.25, 0.022);
  return m;
}
// blacktip reef shark, about 1.8 m long, nose at +x. aux: 0..1 toward the black fin tips, -1 the eyes and mouth, -0.5 gill slits
export function meshShark() {
  const m = new Mesh();
  // body profile (half height, half width) by x, smoothed through the knots with Catmull-Rom
  const KX = [0.8, 0.72, 0.55, 0.3, 0, -0.3, -0.55, -0.72], KH = [0.012, 0.05, 0.095, 0.12, 0.115, 0.08, 0.05, 0.035], KW = [0.012, 0.05, 0.085, 0.1, 0.095, 0.065, 0.04, 0.02];
  const cr = (A, u) => { const i = min(floor(u), A.length - 2), t = u - i, p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  const at = (x) => { let u = 0; while (u < KX.length - 2 && x < KX[u + 1]) u++; const t = (KX[u] - x) / (KX[u] - KX[u + 1]); return [cr(KH, u + t), cr(KW, u + t)]; };
  const NR = 30, NK = 18, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = 0.8 - 1.52 * pow(i / (NR - 1), 1.1), [h, w] = at(x), r = [];
    for (let k = 0; k < NK; k++) { const a = k / NK * TAU; r.push(m.v(x, sin(a) * h, cos(a) * w, 0)); }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // point on the body surface at x, height fraction f (-1..1) and side s, pushed out by o
  const surf = (x, f, s, o) => { const [h, w] = at(x), y = f * h; return [x, y, s * (w * sqrt(max(1 - f * f, 0)) + o), ]; };
  // a flat fin as a strip of rows from the leading edge F and trailing edge B up to the tip P (both sides), swept by `bend`
  const fin = (F, B, P, bend, rows = 6) => {
    const row = (j) => { const t = j / rows, k = sin(PI * t); return [0, 1].map((e) => { const q = e ? B : F; return [q[0] + (P[0] - q[0]) * t + bend[0] * k * (1 + 0.6 * e), q[1] + (P[1] - q[1]) * t + bend[1] * k * (1 + 0.6 * e), q[2] + (P[2] - q[2]) * t + bend[2] * k * (1 + 0.6 * e)]; }); };
    for (let j = 0; j < rows; j++) {
      const [f0, b0] = row(j), [f1, b1] = row(j + 1), au = j / rows, ad = (j + 1) / rows;
      const q = [m.v(...f0, au), m.v(...b0, au), m.v(...b1, ad), m.v(...f1, ad)];
      if (j === rows - 1) { const tp = m.v(...P, 1); m.tri(q[0], q[1], tp); m.tri(q[1], q[0], tp); } else { m.quad(q[0], q[1], q[2], q[3]); m.quad(q[0], q[3], q[2], q[1]); }
    }
  };
  fin([0.16, 0.11, 0], [-0.17, 0.1, 0], [-0.1, 0.35, 0], [0.04, 0.02, 0]);                  // first dorsal
  fin([-0.46, 0.05, 0], [-0.62, 0.04, 0], [-0.54, 0.13, 0], [0.01, 0.005, 0], 3);            // second dorsal
  for (const sd of [-1, 1]) fin([0.32, -0.07, sd * 0.07], [0.12, -0.08, sd * 0.09], [0.04, -0.2, sd * 0.34], [0.05, 0, sd * 0.03], 5); // pectorals
  fin([-0.7, 0.035, 0], [-0.86, 0.02, 0], [-1.02, 0.3, 0], [0.03, 0.02, 0]);                 // tail, upper lobe
  fin([-0.7, -0.035, 0], [-0.86, 0.02, 0], [-0.92, -0.15, 0], [0.02, -0.01, 0], 4);          // lower lobe
  { const a = m.v(-0.7, 0.035, 0, 0), b = m.v(-0.86, 0.02, 0, 0), c = m.v(-0.7, -0.035, 0, 0); m.tri(a, b, c); m.tri(a, c, b); }
  // eyes: small dark spheres on each side of the snout
  for (const sd of [-1, 1]) {
    const [cx, cy, cz] = surf(0.58, 0.3, sd, 0.004), R = 0.024, N = 8, M = 6, g = [];
    for (let i = 0; i <= M; i++) { const th = i / M * PI, r = []; for (let k = 0; k < N; k++) { const ph = k / N * TAU; r.push(m.v(cx + R * cos(th), cy + R * sin(th) * sin(ph), cz + R * sin(th) * cos(ph), -1)); } g.push(r); }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  }
  // mouth: a dark crescent under the snout, sweeping back at the corners
  { const pts = [];
    for (let j = 0; j <= 12; j++) { const u = j / 12 * 2 - 1, x0 = 0.62 - 0.12 * u * u, [h, w] = at(x0), z = u * w * 0.75; pts.push([x0, -h * sqrt(max(1 - (z / w) ** 2, 0)) - 0.003, z]); }
    for (let j = 0; j < 12; j++) { const a = pts[j], b = pts[j + 1], d = 0.012; const q = [m.v(a[0], a[1], a[2], -1), m.v(b[0], b[1], b[2], -1), m.v(b[0] - d, b[1], b[2], -1), m.v(a[0] - d, a[1], a[2], -1)]; m.quad(q[0], q[1], q[2], q[3]); m.quad(q[0], q[3], q[2], q[1]); } }
  // five gill slits on each side
  for (const sd of [-1, 1]) for (let j = 0; j < 5; j++) {
    const x = 0.34 - j * 0.045, p = [0.6, 0.3, 0, -0.3, -0.5].map((f) => surf(x - f * 0.01, f, sd, 0.003));
    for (let k = 0; k < 4; k++) { const a = p[k], b = p[k + 1], d = 0.007; const q = [m.v(...a, -0.5), m.v(...b, -0.5), m.v(b[0] - d, b[1], b[2], -0.5), m.v(a[0] - d, a[1], a[2], -0.5)]; m.quad(q[0], q[1], q[2], q[3]); m.quad(q[0], q[3], q[2], q[1]); }
  }
  return m;
}
// tall, flat reef fishes, nose at +x: 0 Moorish idol (long snout, streamer dorsal fin), 1 butterflyfish (round disc)
export function meshReef(kind) {
  const m = new Mesh();
  const KX = kind ? [0.36, 0.3, 0.12, -0.08, -0.25, -0.34] : [0.52, 0.34, 0.22, 0, -0.2, -0.3, -0.34];
  const KH = kind ? [0.01, 0.07, 0.26, 0.27, 0.14, 0.04] : [0.012, 0.04, 0.18, 0.32, 0.2, 0.07, 0.03];
  const KW = kind ? [0.01, 0.03, 0.05, 0.05, 0.03, 0.012] : [0.012, 0.025, 0.05, 0.055, 0.04, 0.02, 0.01];
  const cr = (A, u) => { const i = min(floor(u), A.length - 2), t = u - i, p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  const NR = LV > 1 ? 8 : 14, NK = LV > 1 ? 6 : 10, n = KX.length, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = KX[0] + (KX[n - 1] - KX[0]) * i / (NR - 1); let u = 0; while (u < n - 2 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]), h = max(cr(KH, q), 0.008), w = max(cr(KW, q), 0.008), r = [];
    for (let k = 0; k < NK; k++) { const a = k / NK * TAU; r.push(m.v(x, sin(a) * h, cos(a) * w)); }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  const T = (a, b, c) => { m.tri(m.v(...a), m.v(...b), m.v(...c)); m.tri(m.v(...a), m.v(...c), m.v(...b)); };
  if (kind === 0) {
    T([0.12, 0.3, 0], [-0.62, 0.86, 0], [-0.2, 0.22, 0]); T([0.12, 0.3, 0], [0.02, 0.55, 0], [-0.62, 0.86, 0]); // streamer dorsal
    T([0.0, -0.3, 0], [-0.18, -0.46, 0], [-0.2, -0.2, 0]);                                                      // anal
    T([-0.3, 0.02, 0], [-0.55, 0.24, 0], [-0.46, 0, 0]); T([-0.3, -0.02, 0], [-0.46, 0, 0], [-0.55, -0.24, 0]); T([-0.3, 0.02, 0], [-0.46, 0, 0], [-0.3, -0.02, 0]);
  } else {
    T([0.14, 0.25, 0], [-0.08, 0.4, 0], [-0.26, 0.17, 0]);                                                      // dorsal
    T([0.08, -0.25, 0], [-0.1, -0.38, 0], [-0.24, -0.15, 0]);                                                   // anal
    T([-0.3, 0.05, 0], [-0.5, 0.14, 0], [-0.5, -0.14, 0]); T([-0.3, -0.05, 0], [-0.3, 0.05, 0], [-0.5, -0.14, 0]);   // rounded tail
  }
  T([0.12, -0.06, 0.04], [0.02, -0.14, 0.1], [0.06, -0.04, 0.05]); T([0.12, -0.06, -0.04], [0.02, -0.14, -0.1], [0.06, -0.04, -0.05]); // pectorals
  return m;
}
// seafloor crawlers, aux = how much a vertex moves with the walking legs (0 body, -1 eyes). 0 crab (walks sideways, +x is the
// claw end), 1 spiny lobster (walks forward, long antennae). About 0.4 m across.
// sea bird (0 gull, 1 pelican, 2 cormorant), about one unit from tail to bill tip, flying along +z with its wings
// along x. aux (normal.w) is 0 on the body and runs 0 -> +-1 from a wing's root to its tip (vsBird flaps by it).
// 9 flying bird species (0=Gull, 1=Pelican, 2=Cormorant, 3=Crow, 4=Raven, 5=Condor, 6=Hawk, 7=Eagle, 8=Ibis)
export function meshBird(kind) {
  const m = new Mesh(), zero = () => 0;
  // body, neck, head and bill as one tube: [z, y, radius]
  const B = [
    // 0: Herring Gull
    [[-0.45, 0, 0.03], [-0.32, 0, 0.075], [-0.12, -0.01, 0.1], [0.08, 0, 0.09], [0.22, 0.03, 0.06], [0.31, 0.05, 0.065], [0.39, 0.05, 0.05], [0.41, 0.048, 0.022], [0.52, 0.04, 0.006]],
    // 1: Brown Pelican
    [[-0.45, 0, 0.04], [-0.3, 0, 0.1], [-0.1, -0.01, 0.13], [0.1, 0.02, 0.11], [0.2, 0.08, 0.07], [0.3, 0.12, 0.075], [0.36, 0.12, 0.05], [0.38, 0.115, 0.032], [0.7, 0.085, 0.026], [0.95, 0.06, 0.012]],
    // 2: Cormorant
    [[-0.5, 0, 0.03], [-0.34, 0, 0.065], [-0.12, -0.01, 0.085], [0.1, 0, 0.07], [0.26, 0.02, 0.045], [0.42, 0.04, 0.035], [0.52, 0.05, 0.045], [0.57, 0.05, 0.03], [0.59, 0.05, 0.016], [0.69, 0.04, 0.006]],
    // 3: Crow (compact corvid)
    [[-0.42, 0, 0.03], [-0.28, 0, 0.078], [-0.10, -0.01, 0.095], [0.08, 0, 0.085], [0.20, 0.03, 0.06], [0.29, 0.05, 0.062], [0.36, 0.05, 0.044], [0.39, 0.045, 0.024], [0.50, 0.036, 0.006]],
    // 4: Raven (heavier body & stout bill)
    [[-0.48, 0, 0.036], [-0.32, 0, 0.092], [-0.11, -0.01, 0.115], [0.10, 0.01, 0.105], [0.24, 0.04, 0.072], [0.34, 0.06, 0.074], [0.42, 0.06, 0.052], [0.46, 0.055, 0.030], [0.60, 0.042, 0.008]],
    // 5: Condor (massive broad body, naked head & hooked vulture beak)
    [[-0.54, 0, 0.045], [-0.36, 0, 0.125], [-0.12, -0.02, 0.16], [0.12, 0.01, 0.145], [0.28, 0.05, 0.085], [0.40, 0.07, 0.062], [0.48, 0.07, 0.058], [0.55, 0.06, 0.032], [0.64, 0.025, 0.010]],
    // 6: Red-Tailed Hawk (sleek raptor, hooked beak)
    [[-0.46, 0, 0.032], [-0.30, 0, 0.085], [-0.10, -0.01, 0.105], [0.09, 0.01, 0.098], [0.22, 0.04, 0.068], [0.32, 0.06, 0.068], [0.39, 0.06, 0.048], [0.44, 0.05, 0.024], [0.51, 0.022, 0.008]],
    // 7: Bald / Golden Eagle (powerful raptor, bold hooked beak)
    [[-0.50, 0, 0.04], [-0.34, 0, 0.105], [-0.12, -0.01, 0.13], [0.11, 0.01, 0.12], [0.25, 0.05, 0.082], [0.36, 0.07, 0.082], [0.44, 0.07, 0.058], [0.50, 0.06, 0.032], [0.59, 0.024, 0.010]],
    // 8: Ibis (slender outstretched neck & long decurved wading bill)
    [[-0.44, 0, 0.028], [-0.28, 0, 0.070], [-0.08, -0.01, 0.090], [0.10, 0.01, 0.072], [0.28, 0.03, 0.036], [0.46, 0.05, 0.034], [0.54, 0.055, 0.044], [0.60, 0.05, 0.020], [0.76, 0.022, 0.012], [0.92, -0.045, 0.006]],
  ][kind];
  m.tube(B.map((p) => [0, p[1], p[0]]), (k) => B[k][2], 8, true, zero);
  // tail fan
  const tw = [0.13, 0.12, 0.09, 0.15, 0.17, 0.22, 0.20, 0.23, 0.10][kind];
  const tl = [0.27, 0.22, 0.30, 0.26, 0.34, 0.32, 0.30, 0.34, 0.20][kind];
  const z0 = B[0][0] + 0.06;
  m.quad(m.v(-0.04, 0, z0, 0), m.v(0.04, 0, z0, 0), m.v(tw, 0, z0 - tl, 0), m.v(-tw, 0, z0 - tl, 0));
  // wings: span W per side, root chord C, swept back at the tip by SW
  const W  = [1.15, 1.05, 0.85, 0.92, 1.18, 1.62, 1.16, 1.46, 1.04][kind];
  const C  = [0.30, 0.36, 0.27, 0.31, 0.35, 0.45, 0.36, 0.40, 0.29][kind];
  const SW = [0.24, 0.06, 0.12, 0.10, 0.08, 0.04, 0.08, 0.06, 0.16][kind];
  const broad = kind === 1 || kind === 4 || kind === 5 || kind === 6 || kind === 7;
  const NS = 10;
  for (const s of [1, -1]) {
    let prev = null;
    for (let j = 0; j <= NS; j++) {
      const u = j / NS, x = s * (0.07 + (W - 0.07) * u), le = 0.12 - SW * u * u;
      const ch = broad ? C * (1 - 0.28 * u * u * u) : C * (1 - 0.8 * u * u) + 0.03;
      const y = 0.04 * sin(PI * u) * (kind === 0 || kind === 8 ? 1 : 0.4), a = s * u;
      const st = [m.v(x, y, le, a), m.v(x, y - 0.01, le - ch, a)];
      if (prev) { if (s > 0) m.quad(prev[0], st[0], st[1], prev[1]); else m.quad(prev[0], prev[1], st[1], st[0]); }
      prev = st;
    }
  }
  return m;
}
// sea shells, about one unit across: 0 a ribbed scallop (a dome, convex side up, open below; aux runs 0 -> 1 out from
// the hinge), 1 a whelk (a cone along +y with a whorl wound round it five times, open at the bottom; aux is the place
// across the whorl, 0 -> 1, for its band), 2 a cowrie, 3 a moon snail (see below).
export function meshShell(kind) {
  const m = new Mesh();
  if (kind === 0) {
    const NR = 8, NA = 18, apex = m.v(0, 0.24, -0.4, 0), rows = [];
    for (let i = 1; i <= NR; i++) {
      const r = i / NR, row = [];
      for (let j = 0; j <= NA; j++) { const a = (j / NA * 2 - 1) * 1.15; row.push(m.v(r * sin(a) * 0.9, 0.22 * (1 - r * r) + 0.02 + 0.03 * r * abs(sin(a * 9)), r * cos(a) - 0.4, r)); }
      rows.push(row);
    }
    for (let j = 0; j < NA; j++) m.tri(apex, rows[0][j + 1], rows[0][j]);
    for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NA; j++) m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  } else if (kind === 1) {
    const NT = 48, NU = 18, rows = [];
    for (let i = 0; i <= NT; i++) {
      const t = i / NT, R = 0.34 * pow(1 - t, 1.05) + 0.004, row = [];
      for (let j = 0; j <= NU; j++) {
        const a = j / NU * TAU, gw = (t * 5 - a / TAU + 10) % 1, r = R * (0.78 + 0.22 * pow(sin(PI * gw), 0.6));
        row.push(m.v(r * cos(a), t * 1.05 - 0.4, r * sin(a), gw));
      }
      rows.push(row);
    }
    for (let i = 0; i < NT; i++) for (let j = 0; j < NU; j++) m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
  } else if (kind === 2) {
    // cowrie: a glossy egg along z, high-domed above and flat below; aux 0 on the base -> 1 on the crown
    const NL = 16, NA = 24, rows = [];
    for (let i = 0; i <= NL; i++) {
      const th = i / NL * PI, s = sin(th), zz = 0.5 * cos(th), row = [];
      for (let j = 0; j <= NA; j++) { const a = j / NA * TAU, sa = sin(a); row.push(m.v(0.31 * s * cos(a), (sa > 0 ? 0.34 : 0.06) * s * sa + 0.06 * s, zz, 0.5 + 0.5 * sa)); }
      rows.push(row);
    }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  } else {
    // moon snail: a round tube wound in a flat, widening spiral (three turns, a low spire at the middle), open at its
    // mouth; aux runs 0 -> 1 from the apex to the mouth
    const N = 60, TURNS = 3, b = Math.log(2.3) / TAU, R1 = 0.4, pts = [];
    for (let k = 0; k <= N; k++) { const th = k / N * TURNS * TAU, R = R1 * Math.exp(b * (th - TURNS * TAU)), r = 0.62 * R; pts.push([R * cos(th), r + 0.22 * (1 - R / R1), R * sin(th)]); }
    m.tube(pts, (k) => 0.62 * R1 * Math.exp(b * (k / N - 1) * TURNS * TAU), 14, false, (k) => k / N);
  }
  return m;
}
// palm tree, about 8 m tall: a ringed trunk curving over towards +x, and a crown of drooping fronds with jagged edges
// (leaflets). aux (normal.w) < 0 on the trunk, and runs 0 -> 1 from a frond's base to its tip.
export function meshPalm() {
  const m = new Mesh(), H = 8, N = 12, pts = [];
  for (let k = 0; k <= N; k++) { const t = k / N; pts.push([1.5 * t * t, H * t, 0]); }
  m.tube(pts, (k) => 0.19 * (1 - 0.3 * k / N) + 0.13 * max(0, 1 - k / 1.5), 9, true, (k) => -0.2 - 0.6 * k / N);
  const top = pts[N], lm = new LeafMesh();
  rseed(77);
  for (let f = 0, NF = 15; f < NF; f++) {
    // golden-angle spiral: young upright fronds in the middle, older ones arching out and down
    const a = f * 2.39996 + rr(-0.15, 0.15), up = mix(0.75, -0.05, f / (NF - 1)) + rr(-0.06, 0.06), L = rr(3.3, 4.3), dx = cos(a), dz = sin(a);
    leafStrip(lm, {
      path: (u) => [top[0] + dx * (0.08 + L * u * (1 - 0.1 * u)), top[1] + 0.06 + L * (up * u - 0.62 * u * u), top[2] + dz * (0.08 + L * u * (1 - 0.1 * u))],
      yaw: a, width: 1.55, sag: 0.3, roll: rr(-0.3, 0.3), cell: CELLS.palm[f & 1], segs: 8, aux: (u) => 0.05 + 0.9 * u,
    });
  }
  m.leaves = lm.build();
  return m;
}
// crabs (0) and lobsters (1): sculpted carapaces, articulated claws with open pincers, jointed legs, segmented lobster tail
export function meshCrawler(kind) {
  const m = new Mesh();
  const sgn = Math.sign;
  const segLeg = (pts, rads, sides = 6, w0 = 0.25, w1 = 1) =>
    m.tube(pts, (k) => rads[min(k, rads.length - 1)], sides, true, (k) => w0 + (w1 - w0) * k / max(pts.length - 1, 1));
  const addEye = (cx, cy, cz, r) => {
    const N = 8, M = 6, g = [];
    for (let i = 0; i <= M; i++) {
      const th = i / M * PI, row = [];
      for (let k = 0; k < N; k++) {
        const ph = k / N * TAU;
        row.push(m.v(cx + r * cos(th), cy + r * sin(th) * sin(ph), cz + r * sin(th) * cos(ph), -1));
      }
      g.push(row);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  };
  const addClaw = (ptsArm, palmC, dirX, dirZ, s, scale = 1) => {
    // arm segments
    segLeg(ptsArm, [0.024 * scale, 0.03 * scale, 0.032 * scale], 7, 0.1, 0.22);
    // bulky flattened claw palm (ellipsoid)
    const NP = 10, NK = 10, rings = [];
    const ang = atan2(dirZ, dirX), ca = cos(ang), sa = sin(ang);
    const L = 0.13 * scale, W = 0.052 * scale, H = 0.038 * scale;
    for (let i = 0; i < NP; i++) {
      const u = i / (NP - 1), lx = (u - 0.35) * L;
      const pf = sin(PI * pow(u, 0.78));
      const row = [];
      for (let k = 0; k < NK; k++) {
        const a = k / NK * TAU, ly = sin(a) * H * pf, lz = cos(a) * W * pf;
        row.push(m.v(palmC[0] + lx * ca - lz * sa, palmC[1] + ly, palmC[2] + lx * sa + lz * ca, 0.28 + 0.12 * u));
      }
      rings.push(row);
    }
    for (let i = 0; i < NP - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
    // two curved open pincer fingers (lower fixed + upper movable dactyl)
    const tipBase = [palmC[0] + ca * L * 0.52, palmC[1], palmC[2] + sa * L * 0.52];
    const inX = -sa * s, inZ = ca * s;
    segLeg([
      [tipBase[0], tipBase[1] - 0.012 * scale, tipBase[2]],
      [tipBase[0] + (ca * 0.065 + inX * 0.025) * scale, tipBase[1] - 0.014 * scale, tipBase[2] + (sa * 0.065 + inZ * 0.025) * scale],
      [tipBase[0] + (ca * 0.115 + inX * 0.055) * scale, tipBase[1] - 0.006 * scale, tipBase[2] + (sa * 0.115 + inZ * 0.055) * scale],
    ], [0.022 * scale, 0.015 * scale, 0.005 * scale], 6, 0.32, 0.42);
    segLeg([
      [tipBase[0], tipBase[1] + 0.014 * scale, tipBase[2]],
      [tipBase[0] + (ca * 0.062 - inX * 0.012) * scale, tipBase[1] + 0.028 * scale, tipBase[2] + (sa * 0.062 - inZ * 0.012) * scale],
      [tipBase[0] + (ca * 0.115 + inX * 0.032) * scale, tipBase[1] + 0.012 * scale, tipBase[2] + (sa * 0.115 + inZ * 0.032) * scale],
    ], [0.02 * scale, 0.014 * scale, 0.005 * scale], 6, 0.32, 0.42);
  };

  if (kind === 0) {
    // --- CRAB: broad, domed, scalloped carapace
    const NR = 18, NK = 20, rings = [];
    for (let i = 0; i < NR; i++) {
      const t = i / (NR - 1); // 0 front (+x) to 1 rear (-x)
      const x = 0.17 - 0.33 * t;
      const wBase = 0.25 * pow(max(sin(PI * pow(t, 0.72)), 0), 0.52) * (1 - 0.18 * t);
      const hUp = 0.088 * pow(max(sin(PI * pow(t, 0.82)), 0), 0.55);
      const hLo = 0.032 * pow(max(sin(PI * pow(t, 0.85)), 0), 0.5);
      const row = [];
      for (let k = 0; k < NK; k++) {
        const a = k / NK * TAU, c = cos(a), s = sin(a);
        const cc = sgn(c) * pow(abs(c), 0.78), sc = sgn(s) * pow(abs(s), 0.75);
        // subtle marginal spines along front-lateral rim
        const rim = exp(-((sc / 0.18) ** 2)) * (t > 0.1 && t < 0.65 ? 1 : 0);
        const tooth = 1 + 0.065 * rim * max(0, sin(t * 28));
        const groove = s > 0 ? -0.008 * exp(-(((t - 0.48) / 0.12) ** 2)) * (0.4 + 0.6 * exp(-((cc / 0.25) ** 2))) : 0;
        const y = (s >= 0 ? hUp : hLo) * sc + groove;
        const z = wBase * cc * tooth * (s < 0 ? 0.82 + 0.18 * (1 + sc) : 1);
        row.push(m.v(x, y, z, 0));
      }
      rings.push(row);
    }
    for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }

    for (const s of [-1, 1]) {
      // 4 pairs of jointed arched walking legs
      for (let j = 0; j < 4; j++) {
        const x = 0.065 - j * 0.062, dx = (j - 1.3) * 0.055;
        const reach = 1.0 - abs(j - 1.2) * 0.1;
        segLeg([
          [x, -0.005, s * 0.18],
          [x + dx * 0.4, 0.065, s * (0.31 * reach)],
          [x + dx * 0.85, 0.025, s * (0.42 * reach)],
          [x + dx * 1.15, -0.095, s * (0.46 * reach)],
        ], [0.022, 0.019, 0.014, 0.005], 6, 0.3, 1);
      }
      // articulated chelipeds (claws) curving inward in front
      addClaw(
        [[0.12, -0.005, s * 0.14], [0.22, 0.005, s * 0.24], [0.30, 0.01, s * 0.23]],
        [0.32, 0.015, s * 0.21], 0.85, -s * 0.52, s, 1.05,
      );
      // eye stalks + glossy eyes
      segLeg([[0.155, 0.032, s * 0.062], [0.185, 0.088, s * 0.075]], [0.011, 0.009], 6, 0, 0);
      addEye(0.19, 0.098, s * 0.078, 0.019);
    }
  } else {
    // --- LOBSTER: cephalothorax with rostrum + 6 overlapping abdomen plates + fanned tail + front claws + sweeping antennae
    const NK = 16;
    // 1) cephalothorax (x: +0.34 -> -0.05)
    const cRings = [], CN = 12;
    for (let i = 0; i < CN; i++) {
      const t = i / (CN - 1), x = 0.34 - 0.39 * t;
      const w = 0.095 * pow(max(sin(PI * pow(0.08 + 0.84 * t, 0.7)), 0), 0.55) * (0.45 + 0.65 * sstep(0, 0.3, t));
      const h = 0.085 * pow(max(sin(PI * pow(0.08 + 0.84 * t, 0.72)), 0), 0.55) * (0.4 + 0.7 * sstep(0, 0.28, t));
      const row = [];
      for (let k = 0; k < NK; k++) {
        const a = k / NK * TAU, c = cos(a), s = sin(a);
        const ridge = s > 0.4 ? 1 + 0.07 * exp(-((c / 0.35) ** 2)) : 1;
        row.push(m.v(x, (s >= 0 ? h : h * 0.62) * s * ridge, w * c, 0));
      }
      cRings.push(row);
    }
    for (let i = 0; i < CN - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(cRings[i][k], cRings[i + 1][k], cRings[i + 1][k2], cRings[i][k2]); }
    // pointed rostrum horn
    segLeg([[0.30, 0.032, 0], [0.39, 0.042, 0], [0.44, 0.035, 0]], [0.022, 0.012, 0.003], 5, 0, 0);

    // 2) 6 overlapping curved abdomen (tail) segments (x: -0.04 -> -0.50)
    const segs = 6;
    for (let sg = 0; sg < segs; sg++) {
      const u0 = sg / segs, u1 = (sg + 1.08) / segs;
      const x0 = -0.03 - u0 * 0.46, x1 = -0.03 - u1 * 0.46;
      const sRings = [];
      for (let j = 0; j < 3; j++) {
        const f = j / 2, x = mix(x0, x1, f), u = mix(u0, u1, f);
        const flare = 1 + 0.08 * f; // each plate flares slightly at its trailing edge to overlap the next
        const w = (0.082 * (1 - 0.42 * u)) * flare;
        const h = (0.072 * (1 - 0.45 * u)) * flare;
        const yOff = -0.035 * u * u;
        const row = [];
        for (let k = 0; k < NK; k++) {
          const a = k / NK * TAU, c = cos(a), s = sin(a);
          row.push(m.v(x, yOff + (s >= 0 ? h : h * 0.5) * s, w * c, 0));
        }
        sRings.push(row);
      }
      for (let j = 0; j < 2; j++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(sRings[j][k], sRings[j + 1][k], sRings[j + 1][k2], sRings[j][k2]); }
    }

    // 3) 5-blade fanned tail (telson + 4 uropods)
    for (const [ang, len, wid] of [[0, 0.16, 0.042], [0.38, 0.16, 0.038], [-0.38, 0.16, 0.038], [0.74, 0.14, 0.034], [-0.74, 0.14, 0.034]]) {
      const ca = cos(ang), sa = sin(ang), sx = -sa, sz = ca;
      const bx = -0.49, by = -0.022, bz = sa * 0.025;
      const p0 = [bx, by, bz], p1 = [bx - ca * len * 0.55, by - 0.008, bz + sa * len * 0.55], p2 = [bx - ca * len, by - 0.015, bz + sa * len];
      const v0 = m.v(p0[0] - sx * wid * 0.4, p0[1], p0[2] - sz * wid * 0.4, 0);
      const v1 = m.v(p0[0] + sx * wid * 0.4, p0[1], p0[2] + sz * wid * 0.4, 0);
      const v2 = m.v(p1[0] - sx * wid, p1[1], p1[2] - sz * wid, 0);
      const v3 = m.v(p1[0] + sx * wid, p1[1], p1[2] + sz * wid, 0);
      const v4 = m.v(p2[0] - sx * wid * 0.55, p2[1], p2[2] - sz * wid * 0.55, 0);
      const v5 = m.v(p2[0] + sx * wid * 0.55, p2[1], p2[2] + sz * wid * 0.55, 0);
      m.quad(v0, v2, v3, v1); m.quad(v2, v4, v5, v3);
    }

    for (const s of [-1, 1]) {
      // 4 pairs of jointed walking legs
      for (let j = 0; j < 4; j++) {
        const x = 0.17 - j * 0.068;
        segLeg([
          [x, -0.02, s * 0.075],
          [x + 0.03, 0.015, s * 0.19],
          [x + 0.04, -0.025, s * 0.30],
          [x + 0.04, -0.10, s * 0.34],
        ], [0.016, 0.013, 0.01, 0.004], 6, 0.35, 1);
      }
      // prominent front lobster claws (chelipeds)
      addClaw(
        [[0.22, -0.015, s * 0.075], [0.34, -0.01, s * 0.14], [0.44, -0.005, s * 0.15]],
        [0.48, 0.0, s * 0.14], 0.94, -s * 0.32, s, 1.15,
      );
      // long sweeping whip antennae + shorter antennules
      segLeg([[0.32, 0.03, s * 0.025], [0.54, 0.12, s * 0.12], [0.85, 0.15, s * 0.25], [1.22, 0.10, s * 0.34]], [0.014, 0.009, 0.005, 0.002], 5, 0.12, 0.55);
      segLeg([[0.34, 0.025, s * 0.015], [0.48, 0.07, s * 0.06], [0.60, 0.08, s * 0.08]], [0.008, 0.005, 0.002], 4, 0.1, 0.35);
      // eyes on short stalks
      segLeg([[0.31, 0.035, s * 0.045], [0.345, 0.068, s * 0.062]], [0.01, 0.009], 6, 0, 0);
      addEye(0.352, 0.074, s * 0.066, 0.017);
    }
  }
  return m;
}
// boxfish, nose at +x: a rigid, rounded box with small fins that mostly just flutter
export function meshBoxfish() {
  const m = new Mesh();
  const KX = [0.4, 0.34, 0.2, 0, -0.2, -0.34, -0.4], KH = [0.06, 0.17, 0.23, 0.24, 0.22, 0.15, 0.04], KW = [0.05, 0.14, 0.2, 0.21, 0.19, 0.12, 0.03];
  const cr = (A, u) => { const i = min(floor(u), A.length - 2), t = u - i, p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  const NR = LV > 1 ? 10 : 16, NK = LV > 1 ? 8 : 16, n = KX.length, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = KX[0] + (KX[n - 1] - KX[0]) * i / (NR - 1); let u = 0; while (u < n - 2 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]), h = max(cr(KH, q), 0.01), w = max(cr(KW, q), 0.01), r = [];
    for (let k = 0; k < NK; k++) { const a = k / NK * TAU, c = cos(a), s = sin(a); r.push(m.v(x, Math.sign(s) * pow(abs(s), 0.5) * h, Math.sign(c) * pow(abs(c), 0.5) * w)); }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  const T = (a, b, c) => { m.tri(m.v(...a), m.v(...b), m.v(...c)); m.tri(m.v(...a), m.v(...c), m.v(...b)); };
  T([-0.05, 0.22, 0], [-0.2, 0.3, 0], [-0.24, 0.2, 0]);                                                        // dorsal
  T([-0.05, -0.22, 0], [-0.2, -0.3, 0], [-0.24, -0.2, 0]);                                                     // anal
  T([-0.38, 0.03, 0], [-0.62, 0.14, 0], [-0.62, -0.14, 0]); T([-0.38, -0.03, 0], [-0.38, 0.03, 0], [-0.62, -0.14, 0]); // tail
  T([0.14, -0.04, 0.2], [0.06, -0.1, 0.3], [0.1, 0.04, 0.22]); T([0.14, -0.04, -0.2], [0.06, -0.1, -0.3], [0.1, 0.04, -0.22]);
  return m;
}
// Sea turtles (0 green, 1 leatherback, 2 hawksbill), nose at +x, in metres. aux: 0 shell, 0.5..1 skin (0.5 + half the flap
// weight: the flipper tips move most), -1 eyes, -0.5 the line of the mouth
export function meshTurtle(sp) {
  const m = new Mesh(), sgn = Math.sign;
  const P = [
    { L: 1.05, W: 0.58, Hu: 0.27, Hl: 0.065, ridges: 0, teeth: 0, tail: 0.08, head: { len: 0.32, r: 0.105, beak: 0, drop: 0.0 }, ff: { len: 0.62, c: 0.24, th: 0.038 }, rf: { len: 0.24, c: 0.15 } },
    { L: 1.72, W: 0.56, Hu: 0.31, Hl: 0.06, ridges: 1, teeth: 0, tail: 0.22, head: { len: 0.34, r: 0.115, beak: 0.2, drop: 0.01 }, ff: { len: 0.96, c: 0.25, th: 0.036 }, rf: { len: 0.34, c: 0.17 } },
    { L: 0.90, W: 0.48, Hu: 0.22, Hl: 0.06, ridges: 2, teeth: 1, tail: 0.07, head: { len: 0.34, r: 0.084, beak: 1, drop: 0.045 }, ff: { len: 0.52, c: 0.20, th: 0.034 }, rf: { len: 0.20, c: 0.13 } }][sp];
  const hl = P.L / 2, ex = LV > 1 ? 0.65 : 1;
  const planW = (t) => P.W * pow(max(sin(PI * pow(t, sp === 1 ? 0.85 : 0.72)), 0), sp === 1 ? 0.72 : 0.6) * (sp === 1 ? 1 - 0.3 * t : 1);
  // anatomical scute layout on dorsal shell: t in [0..1] front->back, u = |cc| in [0..1] spine->rim
  // returns [seamDist, ramp (for imbricated overlapping scutes)]
  const scuteAt = (t, u) => {
    const vEdge = 0.31 + 0.045 * cos((t - 0.05) * 5 * TAU);
    const mEdge = 0.81;
    let dSeam;
    let ramp = 0;
    if (u < vEdge) {
      const ft = (t - 0.05) * 5.5;
      const f = ft - floor(ft);
      dSeam = min(vEdge - u, min(f, 1 - f) / 5.5);
      ramp = f;
    } else if (u < mEdge) {
      const ft = (t - 0.14) * 5.5;
      const f = ft - floor(ft);
      dSeam = min(min(u - vEdge, mEdge - u), min(f, 1 - f) / 5.5);
      ramp = f;
    } else {
      const ft = t * 11.5;
      const f = ft - floor(ft);
      dSeam = min(u - mEdge, min(f, 1 - f) / 11.5);
      ramp = f * 0.5;
    }
    return [dSeam, ramp];
  };
  // --- shell: rings from front to back with 3D ridges (leatherback / hawksbill / green keel) & 3D scutes
  const NR = round(56 * ex), NK = round(48 * ex) & ~1, rings = [];
  for (let i = 0; i < NR; i++) {
    const t = i / (NR - 1), x = hl - P.L * t; let w = planW(t);
    const hu = P.Hu * pow(max(sin(PI * pow(t, 0.8)), 0), 0.55), hb = P.Hl * pow(max(sin(PI * pow(t, 0.8)), 0), 0.5);
    if (P.teeth && t > 0.68) w *= i % 2 ? 1.09 : 0.96; // strongly serrated rear margin on hawksbill
    const r = [];
    for (let k = 0; k < NK; k++) {
      const a = k / NK * TAU, c = cos(a), s = sin(a), cc = sgn(c) * pow(abs(c), 0.72), sc = sgn(s) * pow(abs(s), 0.72);
      let y = (s >= 0 ? hu : hb) * sc, z = w * cc;
      if (s < 0) z *= 0.72 + 0.28 * pow(1 + sc, 2);
      z *= 1 + 0.055 * exp(-((sc / 0.1) ** 2));
      if (s > 0.02) {
        const u = abs(cc), dom = hu / P.Hu;
        if (P.ridges === 1) {
          // Leatherback: 7 sharp, prominent longitudinal keel ridges
          for (const f of [0, 0.27, -0.27, 0.54, -0.54, 0.80, -0.80]) {
            const dr = abs(cc - f) / 0.068;
            y += 0.044 * exp(-(dr * dr)) * (1 - 0.25 * abs(f)) * dom;
          }
        } else {
          // Green (0) & Hawksbill (2): 3D sculpted anatomical scutes + dorsal/lateral ridges
          const [dSeam, ramp] = scuteAt(t, u);
          const plate = sstep(0.0, 0.045, dSeam);
          const dome = 0.015 * plate * dom;
          const keel = (P.ridges === 2 ? 0.028 : 0.014) * exp(-((u / 0.11) ** 2)) * dom;
          const latRidge = P.ridges === 2 ? 0.016 * exp(-(((u - 0.54) / 0.10) ** 2)) * dom : 0;
          const shingle = P.ridges === 2 ? 0.015 * ramp * plate * dom : 0;
          y += dome + keel + latRidge + shingle;
        }
      }
      r.push(m.v(x, y, z, 0));
    }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // --- a tube along a spine of points with a flattened section (flippers, tail); `wgt` is how much it moves
  const nrm = (v) => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const tube = (pts, chord, thick, wgt) => {
    const NS = LV > 1 ? 6 : 8, rg = [];
    for (let j = 0; j < pts.length; j++) {
      const s = j / (pts.length - 1), T = nrm([pts[min(j + 1, pts.length - 1)][0] - pts[max(j - 1, 0)][0], pts[min(j + 1, pts.length - 1)][1] - pts[max(j - 1, 0)][1], pts[min(j + 1, pts.length - 1)][2] - pts[max(j - 1, 0)][2]]);
      let C = [1 - T[0] * T[0], -T[0] * T[1], -T[0] * T[2]]; if (hypot(...C) < 0.2) C = [0, 0, 1]; C = nrm(C);
      const N = [T[1] * C[2] - T[2] * C[1], T[2] * C[0] - T[0] * C[2], T[0] * C[1] - T[1] * C[0]], c = chord(s) / 2, th = thick(s) / 2, r = [];
      for (let k = 0; k < NS; k++) { const a = k / NS * TAU, u = cos(a) * c, v = sin(a) * th; r.push(m.v(pts[j][0] + C[0] * u + N[0] * v, pts[j][1] + C[1] * u + N[1] * v, pts[j][2] + C[2] * u + N[2] * v, min(0.5 + 0.5 * wgt * s, 1))); }
      rg.push(r);
    }
    for (let j = 0; j < rg.length - 1; j++) for (let k = 0; k < NS; k++) { const k2 = (k + 1) % NS; m.quad(rg[j][k], rg[j + 1][k], rg[j + 1][k2], rg[j][k2]); }
    const e = pts[pts.length - 1], tp = m.v(e[0], e[1], e[2], min(0.5 + 0.5 * wgt, 1)), l = rg[rg.length - 1];
    for (let k = 0; k < NS; k++) m.tri(l[k], tp, l[(k + 1) % NS]);
  };
  const spine = (root, dir, len, droop, n = 14) => Array.from({ length: n }, (_, j) => { const s = j / (n - 1); return [root[0] + dir[0] * len * s, root[1] + dir[1] * len * s - droop * len * s * s, root[2] + dir[2] * len * s]; });
  for (const sd of [-1, 1]) {
    // front flippers: graceful hydrofoil wings that sweep forward slightly at the shoulder, then curve back cleanly to a tapered tip
    const fr = [hl - P.L * 0.24, -0.015, sd * planW(0.24) * 0.82];
    const fPts = Array.from({ length: 16 }, (_, j) => {
      const s = j / 15;
      const sweepX = (0.14 * sin(PI * s * 0.85) - 0.52 * s * s) * P.ff.len;
      const spanZ = sd * (0.94 * s - 0.10 * s * s) * P.ff.len;
      const droopY = (-0.06 * s - 0.08 * s * s) * P.ff.len;
      return [fr[0] + sweepX, fr[1] + droopY, fr[2] + spanZ];
    });
    tube(fPts, (s) => P.ff.c * (0.62 + 0.45 * sin(PI * pow(s, 0.75))) * (1 - 0.72 * pow(s, 2.6)) + 0.01, (s) => P.ff.th * (1 - 0.58 * s) + 0.005, 1);
    const rr_ = [hl - P.L * 0.80, -0.015, sd * planW(0.80) * 0.58], rd = nrm([-0.78, -0.04, sd * 0.62]);
    tube(spine(rr_, rd, P.rf.len, 0.04, 10), (s) => P.rf.c * (0.68 + 0.36 * sin(PI * s * 0.88)) * (1 - 0.72 * pow(s, 2.8)) + 0.01, (s) => 0.020 * (1 - 0.55 * s) + 0.005, 0.28);
  }
  tube(spine([-hl + 0.03, 0.0, 0], [-1, -0.05, 0], P.tail, 0, 6), (s) => 0.05 * (1 - 0.85 * s) + 0.004, (s) => 0.05 * (1 - 0.85 * s) + 0.004, 0);
  // --- stout muscular neck + larger, blocky sea-turtle skull (superellipse section with flat crown, broad cheeks, strong jaw)
  const x0 = hl - 0.06, NH = round(20 * ex), NHK = round(18 * ex) & ~1, hr = [], B = P.head;
  const radW = (u) => {
    const neck = 0.72 + 0.36 * sstep(0.12, 0.42, u);
    const snout = 1 - pow(max(u - 0.58, 0) / 0.42, 1.9) * (0.58 + 0.24 * B.beak);
    return B.r * neck * snout;
  };
  const radH = (u) => {
    const neck = 0.70 + 0.35 * sstep(0.14, 0.44, u);
    const snout = 1 - pow(max(u - 0.60, 0) / 0.40, 2.0) * (0.52 + 0.22 * B.beak);
    return B.r * 0.90 * neck * snout;
  };
  const yc = (u) => 0.005 + 0.018 * sin(PI * u) - B.drop * pow(u, 3) * 1.6 - 0.045 * B.beak * pow(u, 4);
  for (let j = 0; j < NH; j++) {
    const u = j / (NH - 1), x = x0 + B.len * u, r = [];
    const rw = radW(u), rh = radH(u);
    // blocky superellipse exponent in the skull (0.58..0.64), rounder on the neck
    const sq = mix(0.88, 0.60, sstep(0.20, 0.50, u));
    for (let k = 0; k < NHK; k++) {
      const a = k / NHK * TAU, ca = cos(a), sa = sin(a);
      const bx = sgn(ca) * pow(abs(ca), sq), by = sgn(sa) * pow(abs(sa), sq);
      const brow = sa > 0.25 ? 1 + 0.09 * exp(-(((u - 0.58) / 0.20) ** 2)) : 1;
      const flatCrown = sa > 0.55 ? 0.94 : 1;
      const strongJaw = sa < -0.25 ? 0.88 : 1;
      r.push(m.v(x, yc(u) + rh * by * brow * flatCrown * strongJaw, rw * bx, 0.5));
    }
    hr.push(r);
  }
  for (let j = 0; j < NH - 1; j++) for (let k = 0; k < NHK; k++) { const k2 = (k + 1) % NHK; m.quad(hr[j][k], hr[j][k2], hr[j + 1][k2], hr[j + 1][k]); }
  { const tp = m.v(x0 + B.len + 0.014 + 0.014 * B.beak, yc(1) - 0.005 - 0.01 * B.beak, 0, 0.5), l = hr[NH - 1]; for (let k = 0; k < NHK; k++) m.tri(l[(k + 1) % NHK], tp, l[k]); }
  // glossy dark eyes seated cleanly under the blocky brow ridge
  const eu = 0.62;
  for (const sd of [-1, 1]) {
    const R = 0.017 + 0.005 * (1 - B.beak), cx = x0 + B.len * eu, cy = yc(eu) + radH(eu) * 0.24, cz = sd * (radW(eu) * 0.90), N = 10, M = 6, g = [];
    for (let i = 0; i <= M; i++) { const th = i / M * PI, r = []; for (let k = 0; k < N; k++) { const ph = k / N * TAU; r.push(m.v(cx + R * cos(th), cy + R * sin(th) * sin(ph), cz + R * sin(th) * cos(ph) * 0.78, -1)); } g.push(r); }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  }
  return m;
}
export function meshFish() {
  const m = new Mesh();
  // body profile through the knots (Catmull-Rom), 12 rings of 10 sides (6 on Low)
  const KX = [0.5, 0.3, 0.05, -0.22, -0.34], KH = [0.01, 0.13, 0.17, 0.09, 0.035], KW = [0.01, 0.05, 0.065, 0.03, 0.012];
  const cr = (A, u) => { const i = min(floor(u), A.length - 2), t = u - i, p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
  const NR = LV > 1 ? 7 : 12, NK = LV > 1 ? 6 : 10, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = 0.5 - 0.84 * i / (NR - 1); let u = 0; while (u < 3 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]), h = max(cr(KH, q), 0.008), w = max(cr(KW, q), 0.008), r = [];
    for (let k = 0; k < NK; k++) { const a = k / NK * TAU; r.push(m.v(x, sin(a) * h, cos(a) * w)); }
    rings.push(r);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // flat fins, seen from both sides: forked tail, dorsal, and a pectoral on each side
  const T = (a, b, c) => { m.tri(m.v(...a), m.v(...b), m.v(...c)); m.tri(m.v(...a), m.v(...c), m.v(...b)); };
  T([-0.33, 0, 0], [-0.56, 0.2, 0], [-0.46, 0.02, 0]); T([-0.33, 0, 0], [-0.46, -0.02, 0], [-0.56, -0.2, 0]); T([-0.33, 0, 0], [-0.46, 0.02, 0], [-0.46, -0.02, 0]);
  T([0.14, 0.16, 0], [-0.1, 0.3, 0], [-0.17, 0.12, 0]);
  for (const sd of [-1, 1]) T([0.2, -0.04, sd * 0.05], [0.04, -0.1, sd * 0.15], [0.1, -0.05, sd * 0.06]);
  return m;
}

// jellyfish: scalloped translucent bell (aux 0..0.4) + 4 ruffled oral arms & 12 trailing tentacles (aux -0.05..-1)
export function meshJelly() {
  const m = new Mesh();
  const seg = 24;
  const prof = [
    [0.001, 0.56, 0.0],
    [0.14, 0.54, 0.05],
    [0.29, 0.47, 0.12],
    [0.41, 0.35, 0.20],
    [0.48, 0.20, 0.28],
    [0.50, 0.06, 0.36],
    [0.47, 0.00, 0.40],
    [0.40, 0.08, 0.26],
    [0.26, 0.20, 0.12],
    [0.001, 0.25, 0.02],
  ];
  const rings = [];
  for (let k = 0; k < prof.length; k++) {
    const [r0, y0, aux] = prof[k];
    const ring = [];
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * TAU;
      const scallop = k >= 4 && k <= 7 ? 1 + 0.06 * cos(a * 8) : 1;
      const yScallop = k === 6 ? -0.03 * cos(a * 8) : 0;
      ring.push(m.v(cos(a) * r0 * scallop, y0 + yScallop, sin(a) * r0 * scallop, aux));
    }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++) {
    for (let s = 0; s < seg; s++) {
      const s2 = (s + 1) % seg;
      m.quad(rings[k][s], rings[k + 1][s], rings[k + 1][s2], rings[k][s2]);
    }
  }

  // 4 ruffled oral arms hanging from the inner bell center
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * TAU + 0.4;
    const dx = cos(ang), dz = sin(ang);
    const sx = -dz, sz = dx;
    const steps = 14, len = 1.65;
    let prev = null;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const y = 0.18 - u * len;
      const w = 0.095 * (1 - 0.72 * u) * (0.75 + 0.35 * sin(u * 22 + i * 1.7));
      const r = 0.08 + 0.05 * sin(u * 9 + i);
      const cx = dx * r, cz = dz * r;
      const aux = -0.05 - 0.85 * u;
      const a = m.v(cx - sx * w, y, cz - sz * w, aux);
      const b = m.v(cx + sx * w, y, cz + sz * w, aux);
      if (prev) m.quad(prev[0], a, b, prev[1]);
      prev = [a, b];
    }
  }

  // 12 slender trailing tentacles around the bell margin
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU;
    const r = 0.38 + (i & 1 ? 0.05 : -0.03);
    const len = 1.85 + (i % 3) * 0.35;
    const pts = [];
    const steps = 12;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const rr0 = r * (1 - 0.25 * u) + 0.03 * sin(u * 10 + i * 2.1);
      pts.push([cos(ang) * rr0, 0.04 - u * len, sin(ang) * rr0]);
    }
    m.tube(pts, (k) => 0.016 * (1 - 0.65 * k / steps), 4, false, (k) => -0.05 - 0.95 * k / steps);
  }
  return m;
}

// pine / conifer tree (0: dense tall spruce, 1: fuller gnarled highland pine, 2: bare weathered dead pine snag)
// ---------------------------------------------------------------- Weber-Penn parametric tree/bush generator (inspired by Bloodwyn/gptree)
// shape: 0 conical, 1 spherical, 2 hemispherical, 3 cylindrical, 4 tapered-cyl, 5 flame, 6 inv-conical, 7 tend-flame
function wpShapeRatio(shape, ratio) {
  const r = clamp(ratio, 0, 1);
  if (shape === 0) return 0.2 + 0.8 * r;
  if (shape === 1) return 0.2 + 0.8 * sin(PI * r);
  if (shape === 2) return 0.2 + 0.8 * sin(0.5 * PI * r);
  if (shape === 3) return 1.0;
  if (shape === 4) return 0.5 + 0.5 * r;
  if (shape === 5) return r <= 0.7 ? (r / 0.7) : ((1.0 - r) / 0.3);
  if (shape === 6) return 1.0 - 0.8 * r;
  if (shape === 7) return 0.5 + 0.5 * (r <= 0.7 ? (r / 0.7) : ((1.0 - r) / 0.3));
  return 1.0;
}

// Tapered tube with analytic root buttress flare & sinusoidal lobes (TreeModel.h: Flare / GetLobeFactor)
function flutedTube(m, pts, radFn, sides, auxFn, flare = 0, lobes = 0, lobeDepth = 0) {
  const rings = [];
  let ux = 0.31, uy = 0.9, uz = 0.3;
  const last = pts.length - 1;
  for (let k = 0; k <= last; k++) {
    const z = last > 0 ? k / last : 0;
    const p = pts[k], a = pts[max(k - 1, 0)], b = pts[min(k + 1, last)];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    const tl = hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    let sx = uy * tz - uz * ty, sy = uz * tx - ux * tz, sz = ux * ty - uy * tx;
    const sl = hypot(sx, sy, sz) || 1;
    sx /= sl; sy /= sl; sz /= sl;
    ux = ty * sz - tz * sy; uy = tz * sx - tx * sz; uz = tx * sy - ty * sx;
    const flareMul = flare > 0 ? 1 + flare * (pow(100, max(0, 1 - 8 * z)) - 1) / 100 : 1;
    const baseR = radFn(k, z) * flareMul;
    const lobeFade = lobes > 0 ? max(0, 1 - z * 3.2) : 0;
    const aux = auxFn(k, z);
    const ring = [];
    for (let s = 0; s < sides; s++) {
      const an = (s / sides) * TAU;
      const r = baseR * (1 + lobeDepth * lobeFade * sin(lobes * an));
      ring.push(m.v(
        p[0] + (sx * cos(an) + ux * sin(an)) * r,
        p[1] + (sy * cos(an) + uy * sin(an)) * r,
        p[2] + (sz * cos(an) + uz * sin(an)) * r,
        aux,
      ));
    }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++) {
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides;
      m.quad(rings[k][s], rings[k][s2], rings[k + 1][s2], rings[k + 1][s]);
    }
  }
  const e = pts[last], c = m.v(e[0], e[1], e[2], auxFn(last, 1));
  const rEnd = rings[last];
  for (let s = 0; s < sides; s++) m.tri(rEnd[s], rEnd[(s + 1) % sides], c);
}

// Reusable Weber-Penn procedural tree builder with native LOD (0 = full, 1 = mid, 2 = far/shadow)
export function buildWeberPennTree(P, lod = 0) {
  const m = new Mesh();
  rseed(P.seed);
  const H = P.height;
  const baseR = P.baseRadius;
  const trunkSegs = lod === 0 ? (P.trunkSegs || 10) : lod === 1 ? 6 : 4;
  const trunkSides = lod === 0 ? (P.trunkSides || 9) : lod === 1 ? 6 : 5;
  const barkAux = P.barkAux || ((_, z) => -0.25 - 0.65 * z);

  // 1) Level-0 trunk spline with root embed (-0.18 m), curve/curveBack & gentle wander
  const leanX = P.leanX ?? rr(-0.25, 0.25);
  const leanZ = P.leanZ ?? rr(-0.25, 0.25);
  const curve = P.trunkCurve || 0;
  const curveBack = P.trunkCurveBack || 0;
  const trunkAt = (t) => {
    const cBend = curveBack ? mix(curve, curveBack, clamp((t - 0.4) / 0.2, 0, 1)) : curve;
    return [
      leanX * t * t + sin(t * PI) * (P.swayX ?? 0.14) + cBend * t * t,
      H * t,
      leanZ * t * t + (cos(t * PI) - 1) * (P.swayZ ?? 0.08),
    ];
  };
  const sampleTrunk = (t) => trunkAt(clamp(t, 0, 1)); // exact curve, so branches attach at the same place at every LOD
  const tPts = [];
  for (let k = 0; k <= trunkSegs; k++) tPts.push(trunkAt(k / trunkSegs));
  tPts[0][1] = -0.18;
  flutedTube(
    m, tPts,
    (_, z) => baseR * (1 - (P.trunkTaper ?? 0.78) * z),
    trunkSides, barkAux,
    P.flare ?? 0.55,
    lod < 2 ? (P.lobes ?? 5) : 0,
    P.lobeDepth ?? 0.14,
  );
  if (P.snappedTip) {
    const top = tPts[trunkSegs];
    m.tube([top, [top[0] + 0.08, top[1] + 0.75, top[2] - 0.05]], (k) => (k ? 0.015 : 0.07), lod === 0 ? 5 : 4, true, () => -0.92);
  }

  // 2) Level-1 (and Level-2) Weber-Penn branches along crown [baseSize..1]
  const foliage = P.foliage || 'cards';
  const baseFrac = P.baseSize ?? 0.35;

  if (foliage === 'bough') {
    // Conifer tiered spiral whorls shaped by wpShapeRatio. Every LOD grows the same boughs; needle sprays are thinned
    // and enlarged by buildLeafCards.
    const tiers = P.tiers || 11, cards = [];
    for (let ti = 0; ti < tiers; ti++) {
      const f = ti / (tiers - 1); // 0 bottom -> 1 apex
      const origin = sampleTrunk(baseFrac + f * (0.96 - baseFrac));
      const ratio = 1 - f, shape = wpShapeRatio(P.shape ?? 0, ratio);
      const boughs = max(5, round((P.boughsPerTier || 8) * (0.55 + 0.45 * ratio)));
      const baseLen = (P.boughLen || 3.1) * pow(shape, P.shapePow ?? 0.82) * (ti === 0 ? 0.88 : 1);
      for (let b = 0; b < boughs; b++) {
        const a = (b / boughs) * TAU + ti * (P.rotate ?? 2.399) + rr(-0.22, 0.22);
        const L = baseLen * rr(0.82, 1.20), y0 = rr(-0.22, 0.22);
        const dx = cos(a), dz = sin(a), out = [dx, 0, dz];
        const droop = (P.droop ?? 0.34) * rr(0.75, 1.25) * (1 - 0.52 * f);
        const lift = (P.lift ?? 0.05) + (P.attractionUp ?? 0.18) * f;
        const at = (u) => [origin[0] + dx * L * u, origin[1] + y0 + lift * L * u - droop * L * u * u, origin[2] + dz * L * u];
        if (lod < 2) m.tube(lod ? [at(0), at(0.9)] : [at(0), at(0.5), at(0.95)], (k) => (k ? (k === 1 && !lod ? 0.03 : 0.01) : 0.05) * (0.5 + 0.5 * shape), 3, false, () => -0.5);
        const n = max(4, round(L * 2.8));
        for (let k = 0; k < n; k++) {
          const u = mix(0.1, 0.8, k / (n - 1)), side = k === n - 1 ? 0 : (k & 1) ? 1 : -1;
          const a2 = a + side * rr(0.55, 0.85), slope = lift - 2 * droop * u;
          const size = (0.82 + 0.55 * shape) * rr(0.9, 1.15) * (side ? 1 - 0.25 * u : 1);
          cards.push(sprayCard(at(u), [cos(a2), slope + rr(-0.25, 0.1), sin(a2)], size, side * rr(0.3, 1.0) + rr(-0.25, 0.25), out, clamp(0.18 + 0.62 * u + rr(-0.1, 0.12), 0, 1), ti * 32 + b));
        }
      }
    }
    // Pointed leader
    const top = sampleTrunk(1);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.399, h = -0.75 + 0.1 * k, w = 0.75 - 0.08 * k;
      cards.push({ ...sprayCard([top[0], top[1] + h, top[2]], [cos(a) * w, 0.9, sin(a) * w], 0.95, rr(-0.4, 0.4), [cos(a), 0, sin(a)], 0.75, 9999), fixed: true });
    }
    m.leaves = buildLeafCards(cards, lod, CELLS.pine);
    return m;
  }

  // Broadleaf / snag branching with phyllotaxis spiral + phototropism (attractionUp).
  // The skeleton is grown in full at every LOD (same random draws, same limbs); LODs only differ in what they emit.
  const leafy = foliage === 'cards';
  const nTrunkLimbs = P.branches || 6;
  const nLimbs = nTrunkLimbs + (P.leaders || 0); // leaders climb from the fork and carry the crown top
  const rotStep = P.rotate ?? 2.39996; // golden angle phyllotaxis
  const attract = P.attractionUp ?? 0.35;
  const barkA = P.branchAux ?? -0.5, subA = P.branchAux ?? -0.6;
  const limbSides = lod === 0 ? 6 : lod === 1 ? 4 : 3;
  const cards = [];
  const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
  let az = rr(0, TAU);
  for (let i = 0; i < nLimbs; i++) {
    const leader = i >= nTrunkLimbs;
    const f = leader ? 1 : nTrunkLimbs > 1 ? i / (nTrunkLimbs - 1) : 1;
    const p0 = sampleTrunk(leader ? 0.97 : baseFrac + f * (1 - baseFrac));
    const ratio = 1 - f;
    az += rotStep + rr(-0.22, 0.22);
    const dx = cos(az), dz = sin(az);
    const len = (leader ? P.leaderLen : (P.branchLen || 3.4) * wpShapeRatio(P.shape ?? 2, ratio)) * rr(0.84, 1.16);
    const down = leader ? rr(0.22, 0.42) : (P.downAngle ?? 0.72) + rr(-0.15, 0.15) - 0.22 * f;
    const rise1 = len * 0.48 * cos(down);
    const spread1 = len * 0.48 * sin(down);
    const p1 = [p0[0] + dx * spread1, p0[1] + rise1, p0[2] + dz * spread1];
    // Phototropism curves outer segment upward
    const rise2 = len * 0.52 * clamp(cos(down) + attract * 0.45, -0.35, 0.95);
    const spread2 = len * 0.52 * sin(down);
    const p2 = [p1[0] + dx * spread2, p1[1] + rise2, p1[2] + dz * spread2];
    const r0 = baseR * (P.branchRadRatio ?? 0.45) * (0.65 + 0.35 * ratio);
    m.tube([p0, p1, p2], (k) => r0 * (1 - 0.36 * k), limbSides, true, () => barkA);

    const nSub = P.subBranches ?? 2;
    if (!leafy) {
      // Bare snag: short broken forks at the limb's elbow
      for (let si = 0; si < nSub; si++) {
        const a2 = az + ((si & 1) ? 1 : -1) * rr(0.48, 0.88);
        const l2 = len * rr(0.42, 0.62);
        const bEnd = [p1[0] + cos(a2) * l2 * 0.82, p1[1] + l2 * clamp(cos(down) + attract * 0.55, -0.25, 0.9), p1[2] + sin(a2) * l2 * 0.82];
        if (lod < 2) m.tube([p1, bEnd], (k) => r0 * (k ? 0.22 : 0.58), 4, true, () => subA);
      }
      continue;
    }
    // Level 2: side branches along the outer limb (the last one continues its tip).
    // Level 3: twigs along each side branch. Leaf cards grow only from twigs.
    const nTwigs = P.twigs ?? 5;
    for (let si = 0; si < nSub; si++) {
      const t = mix(0.46, 1, si / max(1, nSub - 1)), tip = si === nSub - 1;
      const e0 = t < 0.5 ? p0 : p1, e1 = t < 0.5 ? p1 : p2, lt = t < 0.5 ? t * 2 : t * 2 - 1;
      const q0 = e0.map((v, k) => mix(v, e1[k], lt));
      const a2 = az + (tip ? rr(-0.3, 0.3) : ((si & 1) ? 1 : -1) * rr(0.55, 1.25));
      const l2 = (P.subLen ?? 1.7) * rr(0.78, 1.22) * (1.15 - 0.3 * t);
      const dir = unit([cos(a2), leader ? rr(0.2, 1.1) : rr(0.02, 0.62), sin(a2)]);
      const q1 = q0.map((v, k) => v + dir[k] * l2);
      const r1 = r0 * (1 - 0.64 * t) * 0.62;
      if (lod < 2) m.tube([q0, q1], (k) => r1 * (k ? 0.12 : 1), lod === 0 ? 4 : 3, false, () => subA);
      for (let ti = 0; ti < nTwigs; ti++) {
        const u = mix(0.55, 1, ti / max(1, nTwigs - 1)); // the inner half stays bare, leaving gaps between clumps
        const g0 = q0.map((v, k) => mix(v, q1[k], u));
        const td = unit([dir[0] * 0.6 + rr(-1, 1), dir[1] * 0.6 + rr(-0.35, 0.5), dir[2] * 0.6 + rr(-1, 1)]); // wide, flat sprays
        const tl = rr(0.45, 0.85);
        const g1 = g0.map((v, k) => v + td[k] * tl);
        if (lod === 0) { // pointed 3-triangle sliver
          const e = [0, 1, 2].map((k) => m.v(g0[0] + cos(k * TAU / 3) * 0.02, g0[1] + (k === 1 ? 0.02 : -0.01), g0[2] + sin(k * TAU / 3) * 0.02, subA));
          const tp = m.v(...g1, subA);
          for (let k = 0; k < 3; k++) m.tri(e[k], e[(k + 1) % 3], tp);
        }
        for (let ci = 0; ci < 3; ci++) cards.push(leafCard(g0.map((v, k) => mix(v, g1[k], 0.3 + 0.35 * ci)), td, rr(0.58, 0.82), i * nSub + si));
      }
    }
  }
  if (leafy) m.leaves = buildLeafCards(cards, lod);
  return m;
}

// aux < 0 = bark trunk (aux < -0.78 = bleached silver-grey deadwood), aux 0..1 = inner shaded bough -> sunlit outer needle tips
export function meshPine(variant = 0, lod = 0) {
  if (variant === 2) {
    // Bare dead pine snag: slightly leaning fluted trunk, jagged broken top, crooked skeletal limbs
    return buildWeberPennTree({
      seed: 733, height: 9.4, baseRadius: 0.32, trunkTaper: 0.78, trunkSegs: 10, trunkSides: 7,
      leanX: 0.48, leanZ: -0.22, swayX: 0.14, swayZ: 0.10, flare: 0.42, lobes: 4, lobeDepth: 0.10,
      barkAux: () => -0.92, branchAux: -0.92, snappedTip: true,
      foliage: 'none', shape: 0, baseSize: 0.24, branches: 10, branchLen: 2.3, branchRadRatio: 0.26,
      downAngle: 1.45, attractionUp: -0.15, subBranches: 1,
    }, lod);
  }
  return buildWeberPennTree({
    seed: variant ? 419 : 313,
    height: variant ? 11.2 : 12.0,
    baseRadius: variant ? 0.36 : 0.32,
    trunkTaper: 0.85, trunkSegs: 11, trunkSides: 8,
    leanX: variant ? 0.35 : 0.14, leanZ: variant ? -0.18 : 0.08,
    flare: 0.48, lobes: 5, lobeDepth: 0.12,
    foliage: 'bough', shape: 0, shapePow: variant ? 0.72 : 0.85,
    baseSize: variant ? 0.23 : 0.15,
    tiers: variant ? 13 : 16, boughsPerTier: variant ? 8 : 9,
    boughLen: variant ? 3.35 : 3.0, droop: 0.34, lift: 0.04, attractionUp: 0.12,
  }, lod);
}

// oak tree (variant 0: broad spreading meadow oak, variant 1: taller gnarled woodland oak)
// The returned mesh is the wood; its .leaves holds the matching leaf-card buffers (see foliage.js)
export function meshOak(variant = 0, lod = 0) {
  return buildWeberPennTree({
    seed: variant ? 617 : 521,
    height: variant ? 4.4 : 3.6,
    baseRadius: variant ? 0.46 : 0.52,
    trunkTaper: 0.36, trunkSegs: 8, trunkSides: 10,
    flare: 0.75, lobes: 6, lobeDepth: 0.18,
    // shape 7 rather than 5 (flame): 5 is zero at both ends of the crown, which collapsed the first and last limbs
    foliage: 'cards', shape: variant ? 7 : 2,
    baseSize: variant ? 0.68 : 0.65,
    branches: variant ? 6 : 7, branchLen: variant ? 4.4 : 4.9, branchRadRatio: 0.46,
    downAngle: variant ? 0.68 : 0.82, attractionUp: 0.42,
    leaders: 4, leaderLen: variant ? 4.7 : 3.9,
    subBranches: 4, subLen: variant ? 1.75 : 2.0, twigs: 6,
  }, lod);
}

// mana crystal cluster: 6 faceted hexagonal prisms radiating from a base (aux 0 base -> 1 glowing tip)
export function meshCrystal() {
  const m = new Mesh();
  const shards = [
    [0, 0, 0, 0, 0, 2.1, 0.28],
    [0.24, 0, 0.14, 0.32, 0.20, 1.55, 0.21],
    [-0.22, 0, 0.18, -0.36, 0.26, 1.40, 0.19],
    [0.06, 0, -0.26, 0.12, -0.40, 1.30, 0.18],
    [-0.28, 0, -0.16, -0.48, -0.28, 1.05, 0.16],
    [0.32, 0, -0.18, 0.52, -0.25, 0.92, 0.14],
  ];
  for (const [ox, oy, oz, tx, tz, len, rad] of shards) {
    const l = hypot(tx, 1, tz);
    const uy = 1 / l, ux = tx / l, uz = tz / l;
    let rx = uz, ry = 0, rz = -ux;
    const rl = hypot(rx, rz) || 1;
    if (rl < 0.01) { rx = 1; rz = 0; } else { rx /= rl; rz /= rl; }
    const fx = uy * rz - uz * ry, fy = uz * rx - ux * rz, fz = ux * ry - uy * rx;
    const pt = (h, a, r) => [
      ox + ux * h + (rx * cos(a) + fx * sin(a)) * r,
      oy + uy * h + (ry * cos(a) + fy * sin(a)) * r,
      oz + uz * h + (rz * cos(a) + fz * sin(a)) * r,
    ];
    const h0 = 0, h1 = len * 0.76, h2 = len;
    const tipP = [ox + ux * h2, oy + uy * h2, oz + uz * h2];
    for (let s = 0; s < 6; s++) {
      const a0 = (s / 6) * TAU, a1 = ((s + 1) / 6) * TAU;
      // hard-edged facets: dedicated vertices per face
      const b0 = m.v(...pt(h0, a0, rad), 0.0);
      const b1 = m.v(...pt(h0, a1, rad), 0.0);
      const t0 = m.v(...pt(h1, a0, rad * 0.78), 0.75);
      const t1 = m.v(...pt(h1, a1, rad * 0.78), 0.75);
      m.quad(b0, b1, t1, t0);
      const p0 = m.v(...pt(h1, a0, rad * 0.78), 0.78);
      const p1 = m.v(...pt(h1, a1, rad * 0.78), 0.78);
      const ptTip = m.v(tipP[0], tipP[1], tipP[2], 1.0);
      m.tri(p0, p1, ptTip);
    }
  }
  return m;
}

// ---------------------------------------------------------------- modular building meshes
function addBox(m, cx, cy, cz, w, h, d, aux = 0) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - h / 2, y1 = cy + h / 2;
  const z0 = cz - d / 2, z1 = cz + d / 2;
  const face = (a, b, c, e) => m.quad(m.v(...a, aux), m.v(...b, aux), m.v(...c, aux), m.v(...e, aux));
  face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // +Y top
  face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); // -Y bottom
  face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // +Z front
  face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); // -Z back
  face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // +X right
  face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // -X left
}

export function meshBuilding(type) {
  const m = new Mesh();
  const logSeg = (a, b, r, aux = 0, segs = 8) => m.tube([a, b], () => r, segs, true, () => aux);
  if (type === 'log_wall') {
    // 9 stacked horizontal round logs with slight notched corner overhang + vertical corner log posts
    const N = 9, r = 0.172;
    for (let i = 0; i < N; i++) {
      const y = 0.165 + i * 0.334;
      const ov = (i & 1) ? 1.56 : 1.50;
      logSeg([-ov, y, 0], [ov, y, 0], r, (i & 1) ? 0.0 : 0.18, 8);
    }
    logSeg([-1.42, 0.02, 0], [-1.42, 2.98, 0], 0.145, 0.22, 8);
    logSeg([+1.42, 0.02, 0], [+1.42, 2.98, 0], 0.145, 0.22, 8);
  } else if (type === 'log_doorway') {
    // Stacked round logs flanking a 1.24 m x 2.35 m arched log opening + full-width header logs + round jamb posts
    for (let i = 0; i < 7; i++) {
      const y = 0.165 + i * 0.334;
      const ov = (i & 1) ? 1.56 : 1.50;
      logSeg([-ov, y, 0], [-0.64, y, 0], 0.170, (i & 1) ? 0.0 : 0.18, 8);
      logSeg([+0.64, y, 0], [+ov, y, 0], 0.170, (i & 1) ? 0.0 : 0.18, 8);
    }
    logSeg([-1.54, 2.50, 0], [1.54, 2.50, 0], 0.175, 0.0, 8);
    logSeg([-1.50, 2.83, 0], [1.50, 2.83, 0], 0.172, 0.18, 8);
    logSeg([-0.64, 0.02, 0], [-0.64, 2.46, 0], 0.135, 0.22, 8);
    logSeg([+0.64, 0.02, 0], [+0.64, 2.46, 0], 0.135, 0.22, 8);
    logSeg([-1.42, 0.02, 0], [-1.42, 2.98, 0], 0.142, 0.22, 8);
    logSeg([+1.42, 0.02, 0], [+1.42, 2.98, 0], 0.142, 0.22, 8);
  } else if (type === 'log_door') {
    // 5 vertical lashed round split-logs pivoting from x = 0 across x = 0..1.22 m + round cross-braces
    for (let i = 0; i < 5; i++) {
      const x = 0.125 + i * 0.242;
      logSeg([x, 0.02, 0], [x, 2.32, 0], 0.118, (i & 1) ? 0.0 : 0.18, 8);
    }
    logSeg([0.04, 0.42, 0.08], [1.18, 0.42, 0.08], 0.062, 0.22, 7);
    logSeg([0.04, 1.92, 0.08], [1.18, 1.92, 0.08], 0.062, 0.22, 7);
    logSeg([0.10, 0.46, 0.08], [1.12, 1.88, 0.08], 0.052, 0.22, 7);
    logSeg([0.04, 0.42, -0.08], [1.18, 0.42, -0.08], 0.062, 0.22, 7);
    logSeg([0.04, 1.92, -0.08], [1.18, 1.92, -0.08], 0.062, 0.22, 7);
    addBox(m, 1.04, 1.12, 0, 0.08, 0.22, 0.26, 0.22); // rustic wooden latch handle
  } else if (type === 'log_floor') {
    // 10 parallel round deck logs resting on two transverse round joist logs
    for (let i = 0; i < 10; i++) {
      const z = -1.35 + i * 0.30;
      logSeg([-1.50, -0.11, z], [1.50, -0.11, z], 0.148, (i & 1) ? 0.0 : 0.18, 8);
    }
    logSeg([-1.25, -0.26, -1.48], [-1.25, -0.26, 1.48], 0.125, 0.22, 8);
    logSeg([+1.25, -0.26, -1.48], [+1.25, -0.26, 1.48], 0.125, 0.22, 8);
  } else if (type === 'log_foundation') {
    // Log-crib piling foundation: 4 thick corner pilings + stacked horizontal log crib + round log deck
    for (const sx of [-1.36, 1.36]) for (const sz of [-1.36, 1.36]) logSeg([sx, -1.78, sz], [sx, -0.04, sz], 0.20, 0.22, 8);
    for (let r = 0; r < 5; r++) {
      const y = -1.58 + r * 0.34;
      const aux = (r & 1) ? 0.0 : 0.18;
      logSeg([-1.52, y, -1.36], [1.52, y, -1.36], 0.165, aux, 8);
      logSeg([-1.52, y, +1.36], [1.52, y, +1.36], 0.165, aux, 8);
      logSeg([-1.36, y + 0.14, -1.52], [-1.36, y + 0.14, 1.52], 0.165, aux, 8);
      logSeg([+1.36, y + 0.14, -1.52], [+1.36, y + 0.14, 1.52], 0.165, aux, 8);
    }
    for (let i = 0; i < 9; i++) {
      const z = -1.28 + i * 0.32;
      logSeg([-1.48, -0.10, z], [1.48, -0.10, z], 0.155, (i & 1) ? 0.0 : 0.18, 8);
    }
  } else if (type === 'log_pillar') {
    // Thick vertical round timber log column with subtle flared base & top capital collar
    m.tube([[0, 0.0, 0], [0, 0.22, 0], [0, 1.5, 0], [0, 2.78, 0], [0, 3.0, 0]], (k) => [0.22, 0.185, 0.172, 0.180, 0.21][k], 10, true, () => 0.08);
  } else if (type === 'log_ramp') {
    // 10 round horizontal log steps rising from (z=+1.48, y=0.14) to (z=-1.48, y=2.86) on two sloped log stringers
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      const y = f * 2.92;
      const z = 1.48 - f * 2.96;
      logSeg([-1.48, y, z], [1.48, y, z], 0.155, (i & 1) ? 0.0 : 0.18, 8);
    }
    logSeg([-1.36, 0.08, 1.48], [-1.36, 2.84, -1.48], 0.145, 0.22, 8);
    logSeg([+1.36, 0.08, 1.48], [+1.36, 2.84, -1.48], 0.145, 0.22, 8);
  } else if (type === 'log_roof') {
    // Fiber Thatch Roof: 4 round log rafters + ridge & eave poles underneath overlapping golden thatch tiers (aux = 0.35)
    for (const sx of [-1.40, -0.47, 0.47, 1.40]) {
      logSeg([sx, -0.08, 1.56], [sx, 1.42, -1.50], 0.105, 0.18, 8);
    }
    logSeg([-1.54, 1.42, -1.50], [1.54, 1.42, -1.50], 0.115, 0.22, 8); // ridge pole
    logSeg([-1.54, -0.06, 1.54], [1.54, -0.06, 1.54], 0.115, 0.22, 8); // eave pole
    // 4 overlapping layered palm-thatch tiers sloping down the roof
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers, f1 = (t + 1) / tiers;
      const zHi = -1.54 + f0 * 3.12;
      const zLo = -1.54 + f1 * 3.12 + 0.10; // slight shingle overhang
      const yHi = 1.56 - f0 * 1.52;
      const yLo = 1.56 - f1 * 1.52 - 0.04;
      const th = 0.16;
      const x0 = -1.55, x1 = 1.55;
      const face = (a, b, c, e) => m.quad(m.v(...a, 0.35), m.v(...b, 0.35), m.v(...c, 0.35), m.v(...e, 0.35));
      face([x0, yLo, zLo], [x1, yLo, zLo], [x1, yHi, zHi], [x0, yHi, zHi]); // top thatch slope
      face([x0, yHi - th, zHi], [x1, yHi - th, zHi], [x1, yLo - th, zLo], [x0, yLo - th, zLo]); // underside
      face([x0, yLo - th, zLo], [x1, yLo - th, zLo], [x1, yLo, zLo], [x0, yLo, zLo]); // thick thatch lip
      face([x0, yHi - th, zHi], [x1, yHi - th, zHi], [x1, yHi, zHi], [x0, yHi, zHi]);
      face([x1, yLo - th, zLo], [x1, yHi - th, zHi], [x1, yHi, zHi], [x1, yLo, zLo]);
      face([x0, yLo, zLo], [x0, yHi, zHi], [x0, yHi - th, zHi], [x0, yLo - th, zLo]);
    }
  } else if (type === 'foundation') {
    // Sturdy dressed stone foundation with deep skirt (-1.8..0.0) and subtle top trim
    addBox(m, 0, -0.95, 0, 3.0, 1.7, 3.0, 0);
    addBox(m, 0, -0.05, 0, 3.04, 0.10, 3.04, 0.3);
  } else if (type === 'floor') {
    addBox(m, 0, -0.102, 0, 2.984, 0.22, 2.984, 0);
    // Joist trim beams underneath
    addBox(m, -1.35, -0.22, 0, 0.16, 0.14, 2.94, 0.2);
    addBox(m, 1.35, -0.22, 0, 0.16, 0.14, 2.94, 0.2);
  } else if (type === 'wall') {
    addBox(m, 0, 1.5, 0, 2.98, 2.98, 0.24, 0);
    // Frame posts & top/bottom rails (inset slightly to prevent coplanar Z-fighting at corners/roofs)
    addBox(m, -1.41, 1.5, 0, 0.18, 2.996, 0.30, 0.2);
    addBox(m, 1.41, 1.5, 0, 0.18, 2.996, 0.30, 0.2);
    addBox(m, 0, 2.92, 0, 2.99, 0.16, 0.30, 0.2);
    addBox(m, 0, 0.08, 0, 2.99, 0.16, 0.30, 0.2);
  } else if (type === 'doorway') {
    // Left & right wall panels + header lintel (open 1.24 m x 2.35 m doorway)
    addBox(m, -1.06, 1.5, 0, 0.88, 3.0, 0.24, 0);
    addBox(m, 1.06, 1.5, 0, 0.88, 3.0, 0.24, 0);
    addBox(m, 0, 2.68, 0, 1.26, 0.64, 0.24, 0);
    // Door frame trim
    addBox(m, -0.62, 1.18, 0, 0.10, 2.36, 0.32, 0.25);
    addBox(m, 0.62, 1.18, 0, 0.10, 2.36, 0.32, 0.25);
    addBox(m, 0, 2.38, 0, 1.36, 0.12, 0.32, 0.25);
  } else if (type === 'door') {
    // Hinged timber door leaf pivoting from left edge (x = 0) across x = 0..1.22 m
    addBox(m, 0.61, 1.17, 0, 1.22, 2.34, 0.10, 0);          // main plank leaf
    addBox(m, 0.61, 0.34, 0, 1.18, 0.14, 0.14, 0.2);        // lower cross-brace
    addBox(m, 0.61, 1.98, 0, 1.18, 0.14, 0.14, 0.2);        // upper cross-brace
    addBox(m, 0.12, 0.34, 0, 0.24, 0.09, 0.16, 0.55);       // lower iron hinge strap
    addBox(m, 0.12, 1.98, 0, 0.24, 0.09, 0.16, 0.55);       // upper iron hinge strap
    addBox(m, 1.05, 1.08, 0, 0.08, 0.22, 0.22, 0.55);       // iron latch handle (both sides)
  } else if (type === 'crude_bed') {
    // Castaway woven palm-frond & fiber sleeping mat bordered by lashed twigs + rolled fiber bolster pillow
    addBox(m, 0, 0.08, 0, 1.24, 0.14, 2.06, 0.35);           // thick woven golden-tan frond pallet
    addBox(m, 0, 0.17, 0.06, 1.14, 0.08, 1.88, 0.35);        // layered fiber mat top
    // Lashed side & end twig rails
    logSeg([-0.62, 0.07, -1.02], [-0.62, 0.07, 1.02], 0.055, 0.18, 7);
    logSeg([+0.62, 0.07, -1.02], [+0.62, 0.07, 1.02], 0.055, 0.18, 7);
    logSeg([-0.64, 0.07, -1.02], [+0.64, 0.07, -1.02], 0.055, 0.22, 7);
    logSeg([-0.64, 0.07, +1.02], [+0.64, 0.07, +1.02], 0.055, 0.22, 7);
    // Rolled woven fiber bolster pillow at head (-Z)
    logSeg([-0.46, 0.24, -0.78], [+0.46, 0.24, -0.78], 0.115, 0.35, 9);
  } else if (type === 'bed') {
    // Sturdy timber bed: 4 corner posts, headboard, footboard, frame & woven bedding + pillow
    for (const sx of [-0.62, 0.62]) {
      addBox(m, sx, 0.56, -1.04, 0.12, 1.12, 0.12, 0.2);    // headboard posts
      addBox(m, sx, 0.38, 1.04, 0.12, 0.76, 0.12, 0.2);     // footboard posts
    }
    addBox(m, 0, 0.78, -1.04, 1.26, 0.52, 0.08, 0);         // headboard panel
    addBox(m, 0, 0.48, 1.04, 1.26, 0.30, 0.08, 0);          // footboard panel
    addBox(m, 0, 0.28, 0, 1.28, 0.16, 2.10, 0.2);           // timber bedframe
    addBox(m, 0, 0.46, 0.10, 1.16, 0.22, 1.76, 0.05);       // woven mattress & blanket
    addBox(m, 0, 0.60, -0.78, 0.96, 0.16, 0.38, 0.55);      // plump bolster pillow
  } else if (type === 'ramp') {
    // Stepped/sloped wooden ramp rising from (z=+1.48, y=0) to (z=-1.48, y=2.985) — inset cleanly from walls/floors
    const steps = 10;
    const zSpan = 2.96;
    const stepD = zSpan / steps;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps, f1 = (i + 1) / steps;
      const yTop = f1 * 2.985;
      const zMid = zSpan * 0.5 - (f0 + f1) * zSpan * 0.5;
      addBox(m, 0, yTop * 0.5 + 0.004, zMid, 2.96, yTop - 0.008, stepD - 0.002, 0);
    }
    // Side stringers
    for (const sx of [-1.42, 1.42]) {
      const face = (a, b, c, e) => m.quad(m.v(...a, 0.2), m.v(...b, 0.2), m.v(...c, 0.2), m.v(...e, 0.2));
      face([sx, 0.01, 1.48], [sx, 0.01, -1.48], [sx, 2.98, -1.48], [sx, 0.25, 1.48]);
    }
  } else if (type === 'roof') {
    // Pitched roof slab rising from (z=+1.58, y=0.025) to (z=-1.52, y=1.55) with sloped underside (zero wall Z-fighting)
    const x0 = -1.53, x1 = 1.53, th = 0.20;
    const yLo = 0.025, yHi = 1.55, zLo = 1.58, zHi = -1.52;
    const face = (a, b, c, e) => m.quad(m.v(...a, 0), m.v(...b, 0), m.v(...c, 0), m.v(...e, 0));
    face([x0, yLo, zLo], [x1, yLo, zLo], [x1, yHi, zHi], [x0, yHi, zHi]); // top slope
    face([x0, yHi - th, zHi], [x1, yHi - th, zHi], [x1, yLo - th, zLo], [x0, yLo - th, zLo]); // sloped underside
    face([x0, yHi - th, zHi], [x1, yHi - th, zHi], [x1, yHi, zHi], [x0, yHi, zHi]); // ridge cap
    face([x0, yLo - th, zLo], [x1, yLo - th, zLo], [x1, yLo, zLo], [x0, yLo, zLo]); // eave cap
    face([x1, yLo - th, zLo], [x1, yHi - th, zHi], [x1, yHi, zHi], [x1, yLo, zLo]); // +X
    face([x0, yLo, zLo], [x0, yHi, zHi], [x0, yHi - th, zHi], [x0, yLo - th, zLo]); // -X
  } else if (type === 'pillar') {
    addBox(m, 0, 1.5, 0, 0.34, 3.0, 0.34, 0);
    addBox(m, 0, 0.12, 0, 0.44, 0.24, 0.44, 0.25);
    addBox(m, 0, 2.88, 0, 0.44, 0.24, 0.44, 0.25);
  } else if (type === 'workbench') {
    // Sturdy crafting table: 4 legs + shelf + heavy top + mini anvil/vise block
    addBox(m, 0, 0.90, 0, 1.85, 0.14, 1.0, 0);
    addBox(m, 0, 0.30, 0, 1.60, 0.08, 0.80, 0.15);
    for (const sx of [-0.78, 0.78]) for (const sz of [-0.38, 0.38]) addBox(m, sx, 0.44, sz, 0.14, 0.88, 0.14, 0.2);
    addBox(m, 0.52, 1.06, 0.05, 0.42, 0.18, 0.26, 0.5);
  } else if (type === 'lantern') {
    // Timber post + hanging bracket + glowing crystal lantern core (aux = 1.0)
    addBox(m, 0, 0.55, 0, 0.20, 1.10, 0.20, 0);
    addBox(m, 0, 0.08, 0, 0.42, 0.16, 0.42, 0);
    addBox(m, 0, 1.52, 0, 0.44, 0.10, 0.44, 0);
    addBox(m, 0, 1.30, 0, 0.30, 0.36, 0.30, 1.0); // glowing crystal core
  } else if (type === 'generator') {
    // Wind / Mana Turbine Generator: heavy base, tall mast, nacelle, glowing core, 3 spinning rotor blades (aux = -0.6)
    addBox(m, 0, 0.20, 0, 1.35, 0.40, 1.35, 0.1);
    addBox(m, 0, 2.20, 0, 0.44, 3.80, 0.44, 0.15);
    addBox(m, 0, 4.15, 0.05, 0.72, 0.68, 1.05, 0.45);
    addBox(m, 0, 4.15, 0.62, 0.34, 0.34, 0.24, 0.85); // warm amber-gold electric dynamo hub
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * TAU;
      const dx = cos(a), dy = sin(a);
      const sx = -dy, sy = dx;
      const L = 2.05, w0 = 0.18, w1 = 0.07;
      const hx = 0, hy = 4.15, hz = 0.74;
      const v0 = m.v(hx - sx * w0, hy - sy * w0, hz, -0.6);
      const v1 = m.v(hx + sx * w0, hy + sy * w0, hz, -0.6);
      const v2 = m.v(hx + dx * L + sx * w1, hy + dy * L + sy * w1, hz + 0.05, -0.6);
      const v3 = m.v(hx + dx * L - sx * w1, hy + dy * L - sy * w1, hz + 0.05, -0.6);
      m.quad(v0, v1, v2, v3); m.quad(v0, v3, v2, v1);
    }
  } else if (type === 'pole') {
    // Industrial Power Pole / Pylon: heavy footing, tapered steel mast, copper cross-arm, glowing cyan insulator
    addBox(m, 0, 0.18, 0, 0.62, 0.36, 0.62, 0.1);
    addBox(m, 0, 1.90, 0, 0.22, 3.45, 0.22, 0.15);
    addBox(m, 0, 3.32, 0, 0.96, 0.14, 0.18, 0.45); // copper cross-arm
    addBox(m, -0.42, 3.46, 0, 0.14, 0.18, 0.14, 0.85); // left amber electric insulator
    addBox(m, 0.42, 3.46, 0, 0.14, 0.18, 0.14, 0.85);  // right amber electric insulator
    addBox(m, 0, 3.72, 0, 0.28, 0.26, 0.28, 0.85);     // top amber electric beacon
  } else if (type === 'miner') {
    // Auto-Miner drill rig: 4 heavy legs, main housing, central drill shaft, glowing status core, amber OUT port (-z)
    addBox(m, 0, 1.45, 0, 1.55, 1.05, 1.55, 0.15);
    addBox(m, 0, 1.98, 0, 1.20, 0.22, 1.20, 0.45); // copper-orange trim cap
    addBox(m, 0, 2.22, 0, 0.42, 0.32, 0.42, 1.0);  // glowing status beacon
    for (const sx of [-0.72, 0.72]) for (const sz of [-0.72, 0.72]) addBox(m, sx, 0.55, sz, 0.24, 1.10, 0.24, 0.1);
    addBox(m, 0, 0.45, 0, 0.46, 0.90, 0.46, 0.45); // drill head
    addBox(m, 0, 0.42, -0.92, 0.62, 0.48, 0.30, 0.1);   // OUT collar
    addBox(m, 0, 0.42, -1.04, 0.44, 0.30, 0.14, 0.85);  // glowing amber OUT rim
  } else if (type === 'smelter') {
    // Industrial Smelter: furnace body, chimney, upper molten firebox, green IN port (+z), amber OUT port (-z)
    addBox(m, 0, 0.95, 0, 1.75, 1.90, 1.75, 0.15);
    addBox(m, 0.35, 2.55, -0.25, 0.58, 1.45, 0.58, 0.1); // chimney
    addBox(m, 0.35, 3.28, -0.25, 0.68, 0.14, 0.68, 0.45);
    addBox(m, 0, 1.24, 0.90, 0.86, 0.54, 0.12, 0.85); // upper glowing molten firebox
    addBox(m, 0, 0.42, 0.96, 0.62, 0.48, 0.24, 0.1);  // IN collar (+z)
    addBox(m, 0, 0.42, 1.06, 0.44, 0.30, 0.12, -0.90);// glowing emerald IN rim
    addBox(m, 0, 0.42, -0.96, 0.62, 0.48, 0.24, 0.1); // OUT collar (-z)
    addBox(m, 0, 0.42, -1.06, 0.44, 0.30, 0.12, 0.85);// glowing amber OUT rim
  } else if (type === 'assembler') {
    // Constructor / Assembler: fabrication bed, gantry, 2 green IN ports (+z L/R), 1 amber OUT port (-z)
    addBox(m, 0, 0.45, 0, 2.15, 0.90, 1.75, 0.15);
    addBox(m, -0.88, 1.35, 0, 0.28, 1.05, 1.45, 0.45);
    addBox(m, 0.88, 1.35, 0, 0.28, 1.05, 1.45, 0.45);
    addBox(m, 0, 1.82, 0, 2.05, 0.26, 0.62, 0.15);
    addBox(m, 0, 1.02, 0, 0.92, 0.22, 0.92, 1.0); // glowing fabrication pad
    for (const sx of [-0.58, 0.58]) {
      addBox(m, sx, 0.42, 0.96, 0.56, 0.46, 0.24, 0.1);   // IN collar
      addBox(m, sx, 0.42, 1.06, 0.38, 0.28, 0.12, -0.90); // glowing emerald IN rim
    }
    addBox(m, 0, 0.42, -0.96, 0.62, 0.48, 0.24, 0.1);   // OUT collar
    addBox(m, 0, 0.42, -1.06, 0.44, 0.30, 0.12, 0.85);  // glowing amber OUT rim
  } else if (type === 'storage') {
    // Reinforced storage crate with iron corner framing + IN (+z) / OUT (-z) ports
    addBox(m, 0, 0.72, 0, 1.65, 1.44, 1.65, 0);
    addBox(m, 0, 1.44, 0, 1.74, 0.12, 1.74, 0.5);
    addBox(m, 0, 0.08, 0, 1.74, 0.16, 1.74, 0.5);
    for (const sx of [-0.82, 0.82]) for (const sz of [-0.82, 0.82]) addBox(m, sx, 0.72, sz, 0.14, 1.44, 0.14, 0.5);
    addBox(m, 0, 0.42, 0.88, 0.58, 0.46, 0.20, 0.5);    // IN collar
    addBox(m, 0, 0.42, 0.96, 0.40, 0.28, 0.10, -0.90);  // glowing emerald IN rim
    addBox(m, 0, 0.42, -0.88, 0.58, 0.46, 0.20, 0.5);   // OUT collar
    addBox(m, 0, 0.42, -0.96, 0.40, 0.28, 0.10, 0.85);  // glowing amber OUT rim
  } else if (type === 'splitter') {
    // Conveyor Splitter: compact routing housing with 1 green IN (+z) and 3 amber OUT (-z, -x, +x)
    addBox(m, 0, 0.44, 0, 1.48, 0.88, 1.48, 0.15);
    addBox(m, 0, 0.90, 0, 1.15, 0.10, 1.15, 0.45);
    addBox(m, 0, 0.98, 0, 0.36, 0.10, 0.36, 1.0); // cyan routing status node
    // IN (+z)
    addBox(m, 0, 0.42, 0.78, 0.58, 0.46, 0.18, 0.1);
    addBox(m, 0, 0.42, 0.85, 0.40, 0.28, 0.10, -0.90);
    // OUT Front (-z)
    addBox(m, 0, 0.42, -0.78, 0.58, 0.46, 0.18, 0.1);
    addBox(m, 0, 0.42, -0.85, 0.40, 0.28, 0.10, 0.85);
    // OUT Left (-x) & Right (+x)
    for (const sx of [-1, 1]) {
      addBox(m, sx * 0.78, 0.42, 0, 0.18, 0.46, 0.58, 0.1);
      addBox(m, sx * 0.85, 0.42, 0, 0.10, 0.28, 0.40, 0.85);
    }
  } else if (type === 'hub') {
    // Research Hub / Milestone Terminal: steel console deck, dual screens, glowing holographic dish & beacon
    addBox(m, 0, 0.45, 0, 2.05, 0.90, 1.85, 0.15);
    addBox(m, 0, 0.94, 0, 1.80, 0.12, 1.60, 0.45);
    addBox(m, 0, 1.38, -0.45, 1.45, 0.78, 0.16, 0.1);
    addBox(m, 0, 1.40, -0.35, 1.18, 0.54, 0.08, 1.0); // glowing cyan terminal display
    addBox(m, 0.65, 2.15, -0.45, 0.22, 1.65, 0.22, 0.15); // comms mast
    addBox(m, 0.65, 3.05, -0.45, 0.52, 0.34, 0.52, 1.0);  // glowing orbital beacon
  } else if (type === 'spire') {
    // Mana Spire: dark stone plinth, 4 tapered ribs, tall glowing arcane crystal obelisk (aux = 1.0)
    addBox(m, 0, 0.22, 0, 1.15, 0.44, 1.15, 0.05);
    addBox(m, 0, 0.56, 0, 0.86, 0.28, 0.86, 0.15);
    for (const sx of [-0.38, 0.38]) for (const sz of [-0.38, 0.38]) addBox(m, sx, 1.35, sz, 0.14, 1.65, 0.14, 0.1);
    addBox(m, 0, 2.25, 0, 0.52, 2.25, 0.52, 1.0); // glowing central mana crystal
    addBox(m, 0, 3.55, 0, 0.28, 0.55, 0.28, 1.0); // crystal apex tip
  } else if (type === 'faraday_wall') {
    // 3x3 m Copper-Mesh Faraday Shield Wall (steel frame + copper grounding lattice + amber bus bar)
    addBox(m, 0, 1.5, 0, 2.98, 2.98, 0.18, 0.12);
    for (const sx of [-1.42, 0, 1.42]) addBox(m, sx, 1.5, 0, 0.14, 3.0, 0.26, 0.45);
    for (const sy of [0.12, 1.5, 2.88]) addBox(m, 0, sy, 0, 3.0, 0.14, 0.26, 0.45);
    addBox(m, 0, 2.72, 0, 2.6, 0.08, 0.30, 0.85); // glowing grounding bus bar
  } else if (type === 'raft') {
    // Sailing Raft: 5 lashed hull logs, deck planks, stern tiller, tall mast & high-cut canvas sail (clear forward sightline!)
    for (const sx of [-1.05, -0.52, 0, 0.52, 1.05]) addBox(m, sx, 0.02, 0, 0.42, 0.32, 3.95, 0);
    addBox(m, 0, 0.22, 0, 2.55, 0.12, 3.35, 0.2);       // lashed deck planks
    addBox(m, 0, 0.42, 1.55, 0.16, 0.52, 0.42, 0.5);    // stern rudder post
    addBox(m, 0, 2.15, -0.65, 0.16, 3.85, 0.16, 0.2);   // forward mast (clear of helm)
    addBox(m, 0, 3.92, -0.65, 2.45, 0.12, 0.12, 0.2);   // upper yardarm
    addBox(m, 0, 2.18, -0.65, 2.35, 0.10, 0.10, 0.2);   // high-cut lower boom (well above 1.65 m eye height)
    addBox(m, 0, 3.05, -0.78, 2.25, 1.72, 0.08, -0.35); // billowing cream canvas sail above sightline
  } else if (type === 'fission') {
    // Iron Dominion Fission Reactor: heavy concrete/steel base, containment dome, twin cooling stacks & glowing amber-cyan core
    addBox(m, 0, 0.45, 0, 3.3, 0.9, 3.3, 0.12);
    addBox(m, 0, 2.15, 0, 2.4, 2.5, 2.4, 0.18);
    addBox(m, 0, 3.55, 0, 2.6, 0.32, 2.6, 0.45); // copper hazard collar
    addBox(m, 0, 4.35, 0, 1.45, 1.35, 1.45, 0.12); // upper cooling stack
    addBox(m, 0, 4.82, 0, 0.52, 0.34, 0.52, 0.85); // amber electric mast beacon
    for (const sx of [-1.25, 1.25]) addBox(m, sx, 2.0, 0, 0.32, 1.6, 0.8, 0.85); // glowing core vents
  } else if (type === 'turret') {
    // Automated Gun Emplacement: armored octagonal bunker base, rotating turret housing & twin autocannon barrels
    addBox(m, 0, 0.55, 0, 1.9, 1.1, 1.9, 0.12);
    addBox(m, 0, 1.45, 0, 1.25, 0.72, 1.35, 0.45);
    addBox(m, -0.26, 1.52, -1.25, 0.18, 0.18, 1.65, 0.15); // left barrel
    addBox(m, 0.26, 1.52, -1.25, 0.18, 0.18, 1.65, 0.15);  // right barrel
    addBox(m, 0, 2.05, 0, 0.34, 0.28, 0.34, 0.85); // amber sensor / power mast
  } else if (type === 'tank') {
    // Drivable Armored Tank: heavy tracks left/right, sloped armored hull, turret & main cannon barrel (-z forward)
    for (const sx of [-1.22, 1.22]) {
      addBox(m, sx, 0.42, 0, 0.62, 0.78, 4.05, 0.08); // heavy tracks
      addBox(m, sx, 0.84, 0, 0.68, 0.12, 3.85, 0.45); // copper mudguard
    }
    addBox(m, 0, 0.78, 0, 2.05, 0.76, 3.55, 0.18);   // main armored hull
    addBox(m, 0, 1.48, 0.15, 1.55, 0.68, 1.85, 0.15);// turret
    addBox(m, 0, 1.54, -1.75, 0.26, 0.26, 2.45, 0.45);// main heavy cannon barrel
    addBox(m, 0, 1.92, 0.35, 0.45, 0.24, 0.45, 0.85);// commander cupola beacon
  } else if (type === 'booster') {
    // Orbital Heavy-Lift Booster: blast pad, gantry tower, multi-stage rocket core & 4 strap-on boosters
    addBox(m, 0, 0.35, 0, 3.6, 0.7, 3.6, 0.1);
    addBox(m, 0, 4.1, 0, 1.35, 6.8, 1.35, -0.42);   // main white-steel stage (static, outside blade spin range)
    addBox(m, 0, 7.8, 0, 0.92, 1.1, 0.92, 0.45);    // payload fairing cone
    for (const [sx, sz] of [[-1.05, 0], [1.05, 0], [0, -1.05], [0, 1.05]]) {
      addBox(m, sx, 2.4, sz, 0.58, 3.6, 0.58, 0.18); // 4 heavy strap-on boosters
      addBox(m, sx, 0.52, sz, 0.46, 0.32, 0.46, 0.85); // glowing thruster bells
    }
    addBox(m, -1.55, 3.8, -1.35, 0.36, 7.2, 0.36, 0.45); // launch gantry mast
  } else if (type === 'solar') {
    // Solaris Mirror Array: sleek white-alloy pedestal, dual photovoltaic mirror wings & amber power node
    addBox(m, 0, 0.22, 0, 1.4, 0.44, 1.4, -0.42);
    addBox(m, 0, 1.15, 0, 0.36, 1.6, 0.36, 0.15);
    addBox(m, 0, 1.95, 0, 3.25, 0.12, 2.35, 0.12);   // dark photovoltaic panel backing
    addBox(m, 0, 2.02, 0, 3.05, 0.06, 2.15, 1.0);    // glowing cyan photonic solar cells
    addBox(m, 0, 2.35, 0, 0.32, 0.24, 0.32, 0.85);   // amber electric bus node
  } else if (type === 'drone_hub') {
    // Autonomous Solaris Drone Pad: octagonal white-ceramic launch pad, ring lights & comms mast
    addBox(m, 0, 0.28, 0, 2.6, 0.56, 2.6, -0.42);
    addBox(m, 0, 0.60, 0, 1.85, 0.10, 1.85, 1.0);    // glowing cyan landing pad
    addBox(m, -1.1, 1.15, -1.1, 0.26, 1.35, 0.26, 0.15);
    addBox(m, -1.1, 1.88, -1.1, 0.36, 0.24, 0.36, 0.85); // amber power mast
  } else if (type === 'stardrive') {
    // Solaris Quantum Star-Drive Core: white-ceramic cradle, twin photonic rings & floating warp core
    addBox(m, 0, 0.38, 0, 2.8, 0.76, 2.8, -0.42);
    for (const sx of [-1.15, 1.15]) addBox(m, sx, 1.85, 0, 0.32, 2.6, 0.65, -0.42);
    addBox(m, 0, 3.25, 0, 2.6, 0.32, 0.65, 0.45);
    addBox(m, 0, 1.85, 0, 1.15, 1.15, 1.15, 1.0);    // glowing quantum warp core
  } else if (type === 'alembic') {
    // Western Alchemical Alembic: dark obsidian bench, twin glowing reagent retorts & condenser coil
    addBox(m, 0, 0.48, 0, 1.75, 0.96, 1.25, 0.12);
    addBox(m, -0.45, 1.32, 0, 0.54, 0.72, 0.54, 1.0); // glowing distillation vessel
    addBox(m, 0.45, 1.22, 0, 0.42, 0.52, 0.42, 1.0);  // secondary flask
    addBox(m, 0, 1.65, 0, 1.05, 0.12, 0.12, 0.25);    // condenser bridge
  } else if (type === 'plan_gate') {
    // Western Planetary Gate: monumental obsidian portal arch with glowing rune keystone & shimmer plane
    addBox(m, 0, 0.28, 0, 4.4, 0.56, 1.35, 0.08);
    addBox(m, -1.75, 2.45, 0, 0.72, 4.3, 0.82, 0.12);
    addBox(m, 1.75, 2.45, 0, 0.72, 4.3, 0.82, 0.12);
    addBox(m, 0, 4.55, 0, 4.2, 0.72, 0.92, 0.12);
    addBox(m, 0, 4.55, 0, 0.72, 0.88, 1.08, 1.0);     // glowing arcane keystone
    addBox(m, 0, 2.35, 0, 2.65, 3.45, 0.08, 1.0);     // glowing portal veil
  } else if (type === 'sanctuary') {
    // Eastern Spirit Sanctuary: standing-stone circle & levitating central spirit crystal
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      addBox(m, cos(a) * 1.25, 1.15, sin(a) * 1.25, 0.36, 2.3, 0.32, 0.08);
    }
    addBox(m, 0, 0.35, 0, 1.15, 0.7, 1.15, 0.12);
    addBox(m, 0, 1.65, 0, 0.48, 1.15, 0.48, 1.0);     // levitating spirit beacon
  } else if (type === 'planar_altar') {
    // Eastern Planar Communion Altar: stepped sanctum plinth, 4 tuning spires & radiant planar prism
    addBox(m, 0, 0.35, 0, 3.0, 0.7, 3.0, 0.1);
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.15, 1.15]) {
      addBox(m, sx, 1.55, sz, 0.34, 2.2, 0.34, 0.15);
      addBox(m, sx, 2.75, sz, 0.26, 0.42, 0.26, 1.0); // glowing tuning forks
    }
    addBox(m, 0, 2.35, 0, 0.88, 1.45, 0.88, 1.0);     // central planar prism
  } else if (type === 'campfire') {
    // Tier-1 Campfire: stone ring, crossed split logs & glowing central ember flame
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      addBox(m, cos(a) * 0.62, 0.14, sin(a) * 0.62, 0.32, 0.28, 0.30, 0.15);
    }
    addBox(m, 0, 0.16, 0, 0.82, 0.14, 0.18, 0.35);
    addBox(m, 0, 0.20, 0, 0.18, 0.14, 0.82, 0.35);
    addBox(m, 0, 0.42, 0, 0.36, 0.48, 0.36, 1.0); // glowing flame core
  } else if (type === 'hearth') {
    // Tier-2 Iron Hearth & Cauldron: masonry oven base, side chimney & simmering iron cauldron
    addBox(m, 0, 0.46, 0, 1.85, 0.92, 1.35, 0.15);
    addBox(m, -0.58, 1.55, -0.22, 0.52, 1.55, 0.52, 0.12); // stone chimney flue
    addBox(m, 0.22, 1.15, 0.05, 0.78, 0.52, 0.78, 0.28);   // hanging iron cauldron
    addBox(m, 0.22, 0.55, 0.66, 0.65, 0.38, 0.12, 1.0);    // glowing firebox grate
  } else if (type === 'culinary_forge') {
    // Tier-3 Arcane Culinary Forge: sleek steel/arcane chef counter, twin glowing induction burners & hood
    addBox(m, 0, 0.50, 0, 2.25, 1.00, 1.40, 0.18);
    addBox(m, -0.55, 1.05, 0, 0.68, 0.12, 0.68, 1.0);  // glowing induction burner L
    addBox(m, 0.55, 1.05, 0, 0.68, 0.12, 0.68, 1.0);   // glowing induction burner R
    addBox(m, 0, 1.35, -0.52, 2.15, 0.85, 0.18, 0.22); // backsplash panel
    addBox(m, 0, 2.18, -0.10, 2.20, 0.36, 1.10, 0.16); // overhead extractor hood
  } else if (type === 'conveyor') {
    // 3 m modular conveyor belt carrying items from +z -> -z
    addBox(m, 0, 0.22, 0, 0.86, 0.12, 3.0, 0.85); // moving belt surface (aux = 0.85)
    addBox(m, -0.49, 0.28, 0, 0.12, 0.24, 3.0, 0.15); // left rail
    addBox(m, 0.49, 0.28, 0, 0.12, 0.24, 3.0, 0.15);  // right rail
    for (const sz of [-1.2, 1.2]) {
      addBox(m, -0.44, 0.10, sz, 0.12, 0.20, 0.14, 0.1);
      addBox(m, 0.44, 0.10, sz, 0.12, 0.20, 0.14, 0.1);
    }
  }
  return m;
}

export function meshBeltSeg() {
  // 1.65 m modular curved/sloped spline conveyor segment (+z -> -z)
  const m = new Mesh();
  addBox(m, 0, 0.18, 0, 0.86, 0.12, 1.65, 0.85);   // glowing scrolling chevron deck
  addBox(m, -0.49, 0.23, 0, 0.12, 0.22, 1.65, 0.15); // left steel rail
  addBox(m, 0.49, 0.23, 0, 0.12, 0.22, 1.65, 0.15);  // right steel rail
  addBox(m, 0, 0.06, 0, 0.94, 0.10, 0.18, 0.1);      // center cross-brace
  return m;
}

export function meshCableSeg() {
  // 1.25 m slender power cable segment along local Z (overlaps slightly along catenary curves)
  const m = new Mesh();
  addBox(m, 0, 0, 0, 0.055, 0.055, 1.25, 0.5);
  return m;
}

export function meshRuin(kind = 0) {
  // Procedural ruins & ancient archives for the Four Fallen Civilizations + War-Zone wreckage
  const m = new Mesh();
  if (kind === 0) {
    // North — Iron Dominion: heavy riveted steel bunker, broken smokestack & amber warning beacon
    addBox(m, 0, 0.9, 0, 4.4, 2.0, 3.6, 0.15);
    addBox(m, 0, 2.05, 0, 4.7, 0.35, 3.9, 0.1);
    addBox(m, 1.35, 3.4, -0.8, 1.05, 2.8, 1.05, 0.15); // heavy smokestack
    addBox(m, 1.35, 4.8, -0.8, 1.22, 0.22, 1.22, 0.45);
    addBox(m, -1.2, 2.45, 1.1, 0.55, 0.65, 0.55, 0.85); // glowing amber archive terminal
    addBox(m, 0, 0.55, 1.85, 1.4, 1.1, 0.28, 0.45); // blast door frame
  } else if (kind === 1) {
    // South — Solaris Lattice: geometric white-steel glass spire, tilted solar mirror & cyan holo-core
    addBox(m, 0, 0.35, 0, 3.4, 0.7, 3.4, 0.15);
    addBox(m, 0, 3.2, 0, 1.1, 5.6, 1.1, -0.42); // sleek pale alloy spire (static)
    addBox(m, 1.8, 1.65, 0.4, 1.8, 0.14, 1.4, 0.45); // broken solar collector wing
    addBox(m, -1.6, 1.2, -0.5, 1.4, 0.14, 1.1, 0.45);
    addBox(m, 0, 1.45, 0.72, 0.62, 0.85, 0.24, 1.0); // glowing cyan holo-archive
    addBox(m, 0, 6.2, 0, 0.45, 0.65, 0.45, 1.0); // apex photonic beacon
  } else if (kind === 2) {
    // West — Obsidian Conclave: fractured dark basalt gate arch & glowing arcane keystone
    addBox(m, 0, 0.28, 0, 4.8, 0.56, 2.2, 0.08);
    addBox(m, -1.75, 2.5, 0, 0.85, 4.4, 0.95, 0.12); // left obsidian pillar
    addBox(m, 1.75, 2.5, 0, 0.85, 4.4, 0.95, 0.12);  // right obsidian pillar
    addBox(m, 0, 4.65, 0, 4.5, 0.78, 1.05, 0.12);    // lintel arch
    addBox(m, 0, 4.55, 0, 0.72, 0.92, 1.18, 1.0);    // glowing rune keystone
    addBox(m, 0, 1.05, 0.55, 0.65, 0.95, 0.65, 1.0); // glowing alchemical lectern
  } else if (kind === 3) {
    // East — Verdant Communion: ancient standing-stone circle & levitating spirit crystal
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const h = 2.6 + (i % 2) * 1.1;
      addBox(m, cos(a) * 2.15, h * 0.5, sin(a) * 2.15, 0.62, h, 0.52, 0.05);
    }
    addBox(m, 0, 0.45, 0, 1.35, 0.9, 1.35, 0.15); // central altar stone
    addBox(m, 0, 1.95, 0, 0.55, 1.35, 0.55, 1.0); // levitating spirit crystal
  } else {
    // War-Zone Margin: blasted hull shard & sparking mixed-tech/arcane wreckage
    addBox(m, 0, 0.45, 0, 3.6, 0.9, 2.4, 0.1);
    addBox(m, -0.7, 1.35, -0.3, 1.4, 1.5, 1.2, 0.45);
    addBox(m, 0.9, 1.05, 0.4, 1.2, 0.9, 0.9, 0.15);
    addBox(m, 0.1, 1.25, 0.75, 0.48, 0.48, 0.48, 0.85); // sparking salvage core
  }
  return m;
}

export function meshSanctumForge(archetype = 0) {
  // Rare uncraftable Fixed World Creation Stations (0=Pond/Pool, 1=Altar/Table, 2=Reliquary/Quantum Box, 3=Tech Lathe/Rail-Forge)
  const m = new Mesh();
  if (archetype === 0) {
    // 0: Runic Scrying Pond / Dew-Spring Pool / World-Root Crown Well
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      addBox(m, cos(a) * 1.15, 0.34, sin(a) * 1.15, 0.92, 0.68, 0.42, 0.12);
    }
    addBox(m, 0, 0.18, 0, 2.0, 0.36, 2.0, 0.18); // basin floor
    addBox(m, 0, 0.48, 0, 1.85, 0.14, 1.85, 0.98); // glowing scrying/spring liquid surface
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      addBox(m, cos(a) * 1.25, 1.05, sin(a) * 1.25, 0.24, 0.95, 0.24, 0.85); // glowing rune pillars
    }
  } else if (archetype === 1) {
    // 1: Bloodstone Infusion Altar / Heartwood Seed-Table / Quartz & Photonic Calibration Table
    addBox(m, 0, 0.16, 0, 2.4, 0.32, 1.6, 0.12); // stepped dais
    addBox(m, -0.78, 0.65, 0, 0.38, 0.85, 0.95, 0.20); // left pedestal
    addBox(m, 0.78, 0.65, 0, 0.38, 0.85, 0.95, 0.20); // right pedestal
    addBox(m, 0, 1.12, 0, 2.15, 0.24, 1.25, 0.32); // carved altar/table slab
    addBox(m, 0, 1.38, 0, 1.35, 0.12, 0.72, 0.96); // glowing rune inlay / optic emitter
    addBox(m, 0, 1.88, 0, 0.42, 0.56, 0.42, 1.0); // floating arcane/photonic focus crystal
  } else if (archetype === 2) {
    // 2: Abyssal Reliquary Box / Quantum Lattice Chamber (levitating puzzle-cube on arcane dais)
    addBox(m, 0, 0.20, 0, 2.2, 0.40, 2.2, 0.10); // base plinth
    for (const sx of [-0.88, 0.88]) for (const sz of [-0.88, 0.88]) {
      addBox(m, sx, 1.05, sz, 0.22, 1.55, 0.22, 0.22); // 4 containment pylons
    }
    addBox(m, 0, 1.48, 0, 0.96, 0.96, 0.96, 0.25); // levitating reliquary/quantum box
    addBox(m, 0, 1.48, 0, 1.06, 0.22, 1.06, 0.98); // glowing equatorial rune/lattice band
    addBox(m, 0, 1.48, 0, 0.22, 1.06, 1.06, 0.98); // glowing meridian band
  } else {
    // 3: Field Munitions Press / Foundry Ordnance Lathe / Fission Rail-Forge (heavy industrial gantry)
    addBox(m, 0, 0.22, 0, 2.5, 0.44, 1.7, 0.14); // steel bedplate
    addBox(m, -0.95, 1.25, -0.45, 0.36, 1.85, 0.36, 0.25); // left hydraulic column
    addBox(m, 0.95, 1.25, -0.45, 0.36, 1.85, 0.36, 0.25); // right hydraulic column
    addBox(m, 0, 2.15, -0.45, 2.35, 0.34, 0.52, 0.30); // overhead gantry beam
    addBox(m, 0, 0.92, 0.12, 1.65, 0.45, 0.95, 0.35); // precision lathe / ordnance anvil
    addBox(m, 0, 1.52, -0.25, 0.72, 0.46, 0.46, 0.95); // glowing induction/fission press core
  }
  return m;
}

export function meshImp() {
  // Bound Western Ash-Imp: compact winged ember spirit (mat 18, aux 0.85 molten glow + dark horns)
  const m = new Mesh();
  addBox(m, 0, 0, 0, 0.44, 0.52, 0.38, 0.85);       // glowing ember torso
  addBox(m, 0, 0.42, 0, 0.32, 0.30, 0.32, 0.85);    // head
  for (const sx of [-0.14, 0.14]) addBox(m, sx, 0.65, 0, 0.08, 0.22, 0.08, 0.1); // horns
  for (const sx of [-0.46, 0.46]) addBox(m, sx, 0.12, 0.12, 0.48, 0.34, 0.06, 0.45); // ember wings
  return m;
}

export function meshDrone() {
  // Sleek hovering Solaris autonomous scout/defense drone (white-alloy chassis + 4 wings + glowing cyan optic)
  const m = new Mesh();
  addBox(m, 0, 0, 0, 0.72, 0.28, 0.72, -0.42);
  addBox(m, 0, 0, -0.42, 0.32, 0.20, 0.18, 1.0); // glowing cyan optic eye
  for (const sx of [-0.62, 0.62]) for (const sz of [-0.55, 0.55]) {
    addBox(m, sx, 0.06, sz, 0.44, 0.08, 0.24, 0.15);
    addBox(m, sx, 0.12, sz, 0.22, 0.06, 0.22, 1.0); // rotor glow
  }
  return m;
}

export function meshSpellOrb() {
  // Glowing arcane bolt / floating light orb (UV sphere, aux = 1.0)
  const m = new Mesh();
  const s = 0.24, N = 12, M = 8, g = [];
  for (let i = 0; i <= M; i++) {
    const th = (i / M) * PI, row = [];
    for (let k = 0; k < N; k++) {
      const ph = (k / N) * TAU;
      row.push(m.v(s * sin(th) * cos(ph), s * cos(th), s * sin(th) * sin(ph), 1.0));
    }
    g.push(row);
  }
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]);
  }
  return m;
}

export function meshBeltItem() {
  const m = new Mesh();
  addBox(m, 0, 0.20, 0, 0.36, 0.36, 0.36, 0.45);
  addBox(m, 0, 0.39, 0, 0.22, 0.06, 0.22, 1.0);
  return m;
}

// ---------------------------------------------------------------- land fauna: rabbits & deer (feet at y = 0, nose at +x)
export function meshRabbit() {
  const m = new Mesh();
  const sgn = Math.sign;
  const addSph = (cx, cy, cz, rx, ry, rz, aux, N = 10, M = 7) => {
    const g = [];
    for (let i = 0; i <= M; i++) {
      const th = (i / M) * PI, row = [];
      for (let k = 0; k < N; k++) {
        const ph = (k / N) * TAU;
        row.push(m.v(cx + rx * cos(th), cy + ry * sin(th) * sin(ph), cz + rz * sin(th) * cos(ph), aux));
      }
      g.push(row);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  };

  // plump crouched body (slightly arched back, fuller hindquarters)
  const NR = 14, NK = 14, rings = [];
  for (let i = 0; i < NR; i++) {
    const t = i / (NR - 1); // 0 front (+x) -> 1 rump (-x)
    const x = 0.21 - 0.44 * t;
    const w = 0.125 * pow(max(sin(PI * pow(t, 0.72)), 0), 0.55) * (0.82 + 0.34 * t);
    const h = 0.115 * pow(max(sin(PI * pow(t, 0.75)), 0), 0.55) * (0.85 + 0.28 * t);
    const yc = 0.165 + 0.03 * sin(t * PI);
    const row = [];
    for (let k = 0; k < NK; k++) {
      const a = (k / NK) * TAU;
      row.push(m.v(x, yc + sin(a) * h, cos(a) * w, 0));
    }
    rings.push(row);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }

  // head & soft snout
  addSph(0.24, 0.27, 0, 0.105, 0.088, 0.082, 0.05, 12, 8);
  addSph(0.325, 0.248, 0, 0.048, 0.038, 0.042, 0.05, 8, 6);
  // cute dark nose
  addSph(0.365, 0.252, 0, 0.014, 0.012, 0.015, -1, 6, 4);
  // fluffy cottontail (aux = -0.35 -> bright white)
  addSph(-0.245, 0.18, 0, 0.058, 0.058, 0.055, -0.35, 10, 6);

  for (const s of [-1, 1]) {
    // long expressive ears sweeping slightly back & out (aux = 0.18..0.30)
    m.tube([
      [0.20, 0.33, s * 0.036],
      [0.16, 0.43, s * 0.062],
      [0.11, 0.52, s * 0.078],
      [0.08, 0.56, s * 0.082],
    ], (k) => [0.028, 0.034, 0.028, 0.010][k], 6, true, (k) => 0.16 + 0.05 * k);
    // glossy dark eyes
    addSph(0.275, 0.295, s * 0.068, 0.017, 0.017, 0.014, -1, 8, 5);
    // front legs & paws (aux = 0.45..0.65)
    m.tube([
      [0.14, 0.14, s * 0.065],
      [0.17, 0.07, s * 0.068],
      [0.19, 0.02, s * 0.065],
      [0.23, 0.014, s * 0.065],
    ], (k) => [0.032, 0.024, 0.020, 0.018][k], 6, true, (k) => 0.42 + 0.08 * k);
    // strong bent hind legs & long hind feet (aux = 0.70..1.0)
    addSph(-0.11, 0.135, s * 0.088, 0.082, 0.075, 0.052, 0.65, 8, 6);
    m.tube([
      [-0.12, 0.12, s * 0.095],
      [-0.17, 0.045, s * 0.095],
      [-0.08, 0.018, s * 0.092],
      [-0.01, 0.015, s * 0.090],
    ], (k) => [0.036, 0.026, 0.024, 0.020][k], 6, true, (k) => 0.72 + 0.09 * k);
  }
  return m;
}

export function meshDeer(buck = 0) {
  const m = new Mesh();
  const addSph = (cx, cy, cz, rx, ry, rz, aux, N = 10, M = 7) => {
    const g = [];
    for (let i = 0; i <= M; i++) {
      const th = (i / M) * PI, row = [];
      for (let k = 0; k < N; k++) {
        const ph = (k / N) * TAU;
        row.push(m.v(cx + rx * cos(th), cy + ry * sin(th) * sin(ph), cz + rz * sin(th) * cos(ph), aux));
      }
      g.push(row);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  };

  // graceful torso (chest at +0.58, rump at -0.68, belly ~0.78, back ~1.22)
  const KX = [0.60, 0.42, 0.10, -0.24, -0.52, -0.70];
  const KH = [0.16, 0.25, 0.22, 0.21, 0.23, 0.12];
  const KW = [0.14, 0.21, 0.18, 0.18, 0.21, 0.12];
  const KY = [1.02, 1.00, 0.99, 1.01, 1.03, 1.04];
  const cr = (A, u) => {
    const i = min(floor(u), A.length - 2), t = u - i;
    const p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  };
  const NR = 20, NK = 16, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = KX[0] + (KX[KX.length - 1] - KX[0]) * (i / (NR - 1));
    let u = 0; while (u < KX.length - 2 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]);
    const h = max(cr(KH, q), 0.03), w = max(cr(KW, q), 0.03), yc = cr(KY, q);
    const row = [];
    for (let k = 0; k < NK; k++) {
      const a = (k / NK) * TAU;
      row.push(m.v(x, yc + sin(a) * h, cos(a) * w, 0));
    }
    rings.push(row);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // Rounded chest & rump end-caps so the deer torso is completely sealed
  const cFront = m.v(KX[0] + 0.06, KY[0], 0, 0);
  const cBack = m.v(KX[KX.length - 1] - 0.07, KY[KY.length - 1], 0, 0);
  for (let k = 0; k < NK; k++) {
    const k2 = (k + 1) % NK;
    m.tri(cFront, rings[0][k], rings[0][k2]);
    m.tri(rings[NR - 1][k], cBack, rings[NR - 1][k2]);
  }

  // slender arched neck (aux = 0.08..0.18 so neck/head can dip smoothly while grazing)
  m.tube([
    [0.44, 1.05, 0],
    [0.57, 1.24, 0],
    [0.67, 1.44, 0],
    [0.74, 1.58, 0],
  ], (k) => [0.155, 0.125, 0.100, 0.088][k], 10, true, (k) => 0.04 + 0.04 * k);

  // sculpted deer head & tapered muzzle
  addSph(0.80, 1.62, 0, 0.135, 0.105, 0.092, 0.18, 12, 8);
  m.tube([
    [0.84, 1.60, 0],
    [0.95, 1.56, 0],
    [1.06, 1.525, 0],
  ], (k) => [0.082, 0.058, 0.042][k], 10, true, () => 0.18);
  // dark nose
  addSph(1.08, 1.525, 0, 0.028, 0.025, 0.032, -1, 8, 5);

  // white-underside deer tail
  m.tube([
    [-0.66, 1.08, 0],
    [-0.75, 1.02, 0],
    [-0.79, 0.90, 0],
  ], (k) => [0.055, 0.048, 0.022][k], 6, true, () => -0.35);

  for (const s of [-1, 1]) {
    // alert cupped ears (aux = 0.25)
    m.tube([
      [0.74, 1.69, s * 0.068],
      [0.71, 1.79, s * 0.135],
      [0.69, 1.86, s * 0.175],
    ], (k) => [0.032, 0.044, 0.016][k], 6, true, () => 0.25);
    // glossy dark eyes
    addSph(0.855, 1.645, s * 0.078, 0.021, 0.021, 0.017, -1, 8, 5);

    // branching antlers on bucks (aux = -0.6 -> pale ivory bone)
    if (buck) {
      const a0 = [0.77, 1.71, s * 0.045];
      const a1 = [0.75, 1.88, s * 0.13];
      const a2 = [0.80, 2.04, s * 0.26];
      const a3 = [0.92, 2.16, s * 0.30];
      m.tube([a0, a1, a2, a3], (k) => [0.022, 0.019, 0.015, 0.007][k], 6, true, () => -0.6);
      // brow tine
      m.tube([a1, [0.87, 1.98, s * 0.16]], (k) => [0.015, 0.006][k], 5, true, () => -0.6);
      // upper fork tines
      m.tube([a2, [0.76, 2.22, s * 0.24]], (k) => [0.014, 0.006][k], 5, true, () => -0.6);
      m.tube([a2, [0.90, 2.18, s * 0.37]], (k) => [0.013, 0.006][k], 5, true, () => -0.6);
    }

    // slender front legs with shoulder -> knee -> fetlock -> dark hoof (aux = 0.50..1.0)
    m.tube([
      [0.42, 0.94, s * 0.125],
      [0.41, 0.60, s * 0.125],
      [0.42, 0.30, s * 0.120],
      [0.44, 0.06, s * 0.120],
      [0.45, 0.00, s * 0.120],
    ], (k) => [0.068, 0.044, 0.032, 0.028, 0.032][k], 7, true, (k) => 0.48 + 0.13 * k);

    // angled hind legs with thigh -> hock -> cannon -> dark hoof (aux = 0.50..1.0)
    m.tube([
      [-0.46, 0.96, s * 0.135],
      [-0.42, 0.66, s * 0.135],
      [-0.53, 0.38, s * 0.130],
      [-0.49, 0.06, s * 0.125],
      [-0.48, 0.00, s * 0.125],
    ], (k) => [0.088, 0.056, 0.036, 0.028, 0.032][k], 7, true, (k) => 0.48 + 0.13 * k);
  }
  return m;
}

// timber wolf (feet at y = 0, nose at +x): deep chest, pointed muzzle, alert ears, bushy tail
export function meshWolf() {
  const m = new Mesh();
  const addSph = (cx, cy, cz, rx, ry, rz, aux, N = 10, M = 7) => {
    const g = [];
    for (let i = 0; i <= M; i++) {
      const th = (i / M) * PI, row = [];
      for (let k = 0; k < N; k++) {
        const ph = (k / N) * TAU;
        row.push(m.v(cx + rx * cos(th), cy + ry * sin(th) * sin(ph), cz + rz * sin(th) * cos(ph), aux));
      }
      g.push(row);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  };

  // muscular lupine torso (deep chest +0.46, tucked waist, strong rump -0.56)
  const KX = [0.50, 0.32, 0.05, -0.22, -0.45, -0.58];
  const KH = [0.14, 0.21, 0.17, 0.15, 0.17, 0.10];
  const KW = [0.12, 0.16, 0.14, 0.13, 0.15, 0.09];
  const KY = [0.64, 0.62, 0.63, 0.65, 0.65, 0.65];
  const cr = (A, u) => {
    const i = min(floor(u), A.length - 2), t = u - i;
    const p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  };
  const NR = 18, NK = 14, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = KX[0] + (KX[KX.length - 1] - KX[0]) * (i / (NR - 1));
    let u = 0; while (u < KX.length - 2 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]);
    const h = max(cr(KH, q), 0.03), w = max(cr(KW, q), 0.03), yc = cr(KY, q);
    const row = [];
    for (let k = 0; k < NK; k++) { const a = (k / NK) * TAU; row.push(m.v(x, yc + sin(a) * h, cos(a) * w, 0)); }
    rings.push(row);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // Rounded chest & rump end-caps so the wolf torso is completely sealed
  const cFront = m.v(KX[0] + 0.05, KY[0], 0, 0);
  const cBack = m.v(KX[KX.length - 1] - 0.06, KY[KY.length - 1], 0, 0);
  for (let k = 0; k < NK; k++) {
    const k2 = (k + 1) % NK;
    m.tri(cFront, rings[0][k], rings[0][k2]);
    m.tri(rings[NR - 1][k], cBack, rings[NR - 1][k2]);
  }

  // thick furry neck + wolf head + pointed snout
  m.tube([[0.38, 0.66, 0], [0.54, 0.78, 0], [0.66, 0.85, 0]], (k) => [0.145, 0.125, 0.105][k], 10, true, (k) => 0.05 + 0.05 * k);
  addSph(0.71, 0.87, 0, 0.125, 0.105, 0.095, 0.16, 12, 8);
  m.tube([[0.76, 0.85, 0], [0.88, 0.825, 0], [0.97, 0.805, 0]], (k) => [0.068, 0.048, 0.032][k], 8, true, () => 0.16);
  addSph(0.985, 0.81, 0, 0.024, 0.020, 0.026, -1, 6, 4);

  // bushy trailing tail (aux = -0.35)
  m.tube([
    [-0.55, 0.66, 0],
    [-0.70, 0.58, 0],
    [-0.86, 0.44, 0],
    [-0.98, 0.36, 0],
  ], (k) => [0.048, 0.072, 0.068, 0.026][k], 7, true, () => -0.35);

  for (const s of [-1, 1]) {
    // pointed triangular ears
    m.tube([[0.68, 0.94, s * 0.055], [0.67, 1.03, s * 0.072], [0.66, 1.09, s * 0.080]], (k) => [0.038, 0.024, 0.008][k], 5, true, () => 0.22);
    // bright amber eyes (aux = -0.92)
    addSph(0.77, 0.895, s * 0.068, 0.017, 0.016, 0.014, -0.92, 8, 5);
    // front legs (aux = 0.48..1.0)
    m.tube([[0.34, 0.56, s * 0.105], [0.33, 0.32, s * 0.105], [0.35, 0.08, s * 0.102], [0.38, 0.00, s * 0.102]], (k) => [0.062, 0.042, 0.032, 0.036][k], 7, true, (k) => 0.48 + 0.17 * k);
    // hind legs (aux = 0.48..1.0)
    m.tube([[-0.38, 0.58, s * 0.115], [-0.36, 0.36, s * 0.115], [-0.46, 0.16, s * 0.110], [-0.41, 0.00, s * 0.110]], (k) => [0.078, 0.048, 0.034, 0.036][k], 7, true, (k) => 0.48 + 0.17 * k);
  }
  return m;
}

// snow leopard (feet at y = 0, nose at +x): lithe feline body, rounded broad head, very long thick balance tail
export function meshLeopard() {
  const m = new Mesh();
  const addSph = (cx, cy, cz, rx, ry, rz, aux, N = 10, M = 7) => {
    const g = [];
    for (let i = 0; i <= M; i++) {
      const th = (i / M) * PI, row = [];
      for (let k = 0; k < N; k++) {
        const ph = (k / N) * TAU;
        row.push(m.v(cx + rx * cos(th), cy + ry * sin(th) * sin(ph), cz + rz * sin(th) * cos(ph), aux));
      }
      g.push(row);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; m.quad(g[i][k], g[i + 1][k], g[i + 1][k2], g[i][k2]); }
  };

  // lithe, low-slung muscular feline torso
  const KX = [0.56, 0.36, 0.04, -0.28, -0.54, -0.68];
  const KH = [0.14, 0.19, 0.17, 0.16, 0.18, 0.11];
  const KW = [0.13, 0.17, 0.15, 0.14, 0.16, 0.10];
  const KY = [0.58, 0.56, 0.56, 0.57, 0.58, 0.58];
  const cr = (A, u) => {
    const i = min(floor(u), A.length - 2), t = u - i;
    const p0 = A[max(i - 1, 0)], p1 = A[i], p2 = A[i + 1], p3 = A[min(i + 2, A.length - 1)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  };
  const NR = 18, NK = 14, rings = [];
  for (let i = 0; i < NR; i++) {
    const x = KX[0] + (KX[KX.length - 1] - KX[0]) * (i / (NR - 1));
    let u = 0; while (u < KX.length - 2 && x < KX[u + 1]) u++;
    const q = u + (KX[u] - x) / (KX[u] - KX[u + 1]);
    const h = max(cr(KH, q), 0.03), w = max(cr(KW, q), 0.03), yc = cr(KY, q);
    const row = [];
    for (let k = 0; k < NK; k++) { const a = (k / NK) * TAU; row.push(m.v(x, yc + sin(a) * h, cos(a) * w, 0)); }
    rings.push(row);
  }
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  // Rounded chest & rump end-caps so the leopard torso is completely sealed
  const cFront = m.v(KX[0] + 0.05, KY[0], 0, 0);
  const cBack = m.v(KX[KX.length - 1] - 0.06, KY[KY.length - 1], 0, 0);
  for (let k = 0; k < NK; k++) {
    const k2 = (k + 1) % NK;
    m.tri(cFront, rings[0][k], rings[0][k2]);
    m.tri(rings[NR - 1][k], cBack, rings[NR - 1][k2]);
  }

  // muscular feline neck + broad rounded skull + short blunt muzzle
  m.tube([[0.46, 0.59, 0], [0.60, 0.66, 0], [0.72, 0.70, 0]], (k) => [0.14, 0.13, 0.115][k], 10, true, (k) => 0.05 + 0.05 * k);
  addSph(0.77, 0.72, 0, 0.125, 0.112, 0.115, 0.16, 12, 8);
  addSph(0.87, 0.69, 0, 0.068, 0.056, 0.062, 0.16, 10, 6);
  addSph(0.93, 0.695, 0, 0.022, 0.018, 0.025, -1, 6, 4);

  // iconic very long, thick, curving snow-leopard tail (aux = -0.35)
  m.tube([
    [-0.64, 0.59, 0],
    [-0.86, 0.50, 0],
    [-1.12, 0.34, 0],
    [-1.38, 0.24, 0],
    [-1.60, 0.30, 0],
  ], (k) => [0.055, 0.064, 0.066, 0.062, 0.042][k], 8, true, () => -0.35);

  for (const s of [-1, 1]) {
    // small rounded feline ears
    addSph(0.73, 0.825, s * 0.082, 0.032, 0.036, 0.024, 0.22, 8, 5);
    // pale green-gold eyes (aux = -0.92)
    addSph(0.835, 0.74, s * 0.068, 0.018, 0.017, 0.015, -0.92, 8, 5);
    // powerful padded legs
    m.tube([[0.38, 0.50, s * 0.12], [0.39, 0.28, s * 0.12], [0.41, 0.07, s * 0.118], [0.45, 0.00, s * 0.118]], (k) => [0.072, 0.052, 0.042, 0.048][k], 7, true, (k) => 0.48 + 0.17 * k);
    m.tube([[-0.44, 0.52, s * 0.125], [-0.42, 0.32, s * 0.125], [-0.52, 0.14, s * 0.120], [-0.46, 0.00, s * 0.120]], (k) => [0.084, 0.056, 0.042, 0.048][k], 7, true, (k) => 0.48 + 0.17 * k);
  }
  return m;
}

// First-person held tool / weapon viewmodel parts (grip at origin, +Y up shaft, -Z forward toward crosshair)
export const VM_PARTS = [
  'hand', 'haft', 'crude_haft', 'axe_head', 'crude_axe_head', 'pick_head', 'hammer_head',
  'sword_hilt', 'sword_blade', 'shortsword_blade', 'mace_head', 'spear_head',
  'staff_head', 'wand_shaft', 'wand_gem', 'torch_head', 'gun_body', 'bow_body', 'crossbow_body',
];

export function meshViewmodel(kind) {
  const m = new Mesh();
  const box = (x0, y0, z0, x1, y1, z1, ao = 0.85) => {
    const v = [
      m.v(x0, y0, z0, ao), m.v(x1, y0, z0, ao), m.v(x1, y1, z0, ao), m.v(x0, y1, z0, ao),
      m.v(x0, y0, z1, ao), m.v(x1, y0, z1, ao), m.v(x1, y1, z1, ao), m.v(x0, y1, z1, ao),
    ];
    m.quad(v[0], v[3], v[2], v[1]); // -Z
    m.quad(v[4], v[5], v[6], v[7]); // +Z
    m.quad(v[0], v[1], v[5], v[4]); // -Y
    m.quad(v[3], v[7], v[6], v[2]); // +Y
    m.quad(v[0], v[4], v[7], v[3]); // -X
    m.quad(v[1], v[2], v[6], v[5]); // +X
  };
  if (kind === 'hand') {
    // Seamless single-tube castaway forearm -> wrist -> palm -> knuckles (no disconnected wrist seam)
    m.tube([
      [0.038, -0.185, 0.27],  // upper forearm inside cuff
      [0.026, -0.125, 0.185], // mid forearm
      [0.014, -0.070, 0.105], // lower forearm
      [0.005, -0.028, 0.035], // wrist narrowing
      [0.001, -0.006, -0.010], // palm heel
      [-0.001, 0.008, -0.052], // wide palm / metacarpals
      [-0.002, 0.012, -0.088], // knuckle ridge
    ], (k) => [0.056, 0.050, 0.043, 0.035, 0.040, 0.044, 0.036][k], 12, true,
      (k) => [0.18, 0.56, 0.64, 0.68, 0.74, 0.80, 0.86][k]);
    // Tattered sleeve cuff wrap overlapping the upper forearm
    m.tube([[0.042, -0.20, 0.295], [0.031, -0.145, 0.215]], (k) => [0.062, 0.057][k], 12, true, () => 0.16);
    // Four distinct curled fingers + knuckles (index on left/-X to pinky on right/+X)
    const fingers = [
      { x: -0.030, w: 0.019, yTop: 0.044, zF: -0.106, len: 0.056 }, // index
      { x: -0.010, w: 0.020, yTop: 0.048, zF: -0.112, len: 0.060 }, // middle
      { x: +0.011, w: 0.019, yTop: 0.044, zF: -0.106, len: 0.056 }, // ring
      { x: +0.030, w: 0.017, yTop: 0.038, zF: -0.098, len: 0.048 }, // pinky
    ];
    for (const f of fingers) {
      const hw = f.w * 0.46;
      box(f.x - hw, f.yTop - 0.022, f.zF, f.x + hw, f.yTop, f.zF + 0.038, 0.86);
      box(f.x - hw * 0.94, f.yTop - f.len, f.zF + 0.004, f.x + hw * 0.94, f.yTop - 0.018, f.zF + 0.034, 0.62);
    }
    // Thumb rooted deep inside the palm (thenar eminence) so no flat cylinder cap protrudes, curving smoothly across fingers
    m.tube([
      [-0.012, -0.010, -0.012], // buried inside palm heel
      [-0.032, -0.008, -0.040], // fleshy thumb base emerging smoothly
      [-0.045,  0.004, -0.072], // outer thumb joint
      [-0.034,  0.016, -0.102], // wrapping over index finger
      [-0.006,  0.011, -0.110], // rounded thumb tip tucked in front
    ], (k) => [0.024, 0.021, 0.016, 0.014, 0.010][k], 10, true, (k) => 0.66 + 0.06 * k);
  } else if (kind === 'haft') {
    // Tapered wooden handle (ao = 0.08 for natural timber grain on mat 15)
    m.tube([[0, -0.16, 0], [0, 0.04, 0], [0, 0.24, 0], [0, 0.34, 0]], (k) => [0.022, 0.018, 0.020, 0.022][k], 8, true, () => 0.08);
  } else if (kind === 'crude_haft') {
    // Crooked fresh-cut green palm-branch stick + lashed frond twine at top (mat 6, aux > 0 = green)
    m.tube([
      [0.006, -0.16, 0.008], [-0.008, -0.02, -0.004], [0.010, 0.13, 0.006],
      [-0.006, 0.26, -0.004], [0.002, 0.36, 0.002],
    ], (k) => [0.024, 0.020, 0.022, 0.026, 0.018][k], 7, true, (k) => 0.28 + 0.08 * k);
    // Frond fiber lashing bands around the stone head socket
    box(-0.036, 0.255, -0.038, 0.036, 0.278, 0.038, 0.72);
    box(-0.034, 0.295, -0.036, 0.034, 0.315, 0.036, 0.78);
  } else if (kind === 'crude_axe_head') {
    // Rough knapped grey stone rock wedged into the green stick: multi-faceted cobble tapering to a chipped edge (-Z)
    const cx = 0, cy = 0.292, cz = -0.048;
    const rings = [
      // [zOff, rx, ry, yShift, jitterAmp]
      [+0.072, 0.024, 0.036, +0.004, 0.22], // rounded cobble butt (+Z)
      [+0.038, 0.044, 0.060, +0.002, 0.26], // thick rear belly
      [-0.012, 0.046, 0.070, -0.002, 0.24], // widest body lashed to stick
      [-0.068, 0.028, 0.076, -0.005, 0.20], // knapped bevel taper
      [-0.118, 0.008, 0.068, -0.008, 0.16], // rough chipped cutting edge (-Z)
    ];
    const NS = 8;
    const verts = rings.map(([zo, rx, ry, ys, jit], ri) => {
      const ring = [];
      for (let s = 0; s < NS; s++) {
        const a = (s / NS) * TAU + ri * 0.22;
        const bump = 1 + jit * sin(s * 2.7 + ri * 1.9) * cos(s * 1.3 - ri * 0.8);
        const x = cx + cos(a) * rx * bump;
        const y = cy + ys + sin(a) * ry * bump;
        const z = cz + zo + 0.007 * sin(s * 3.1 + ri * 2.3);
        ring.push(m.v(x, y, z, 0.72 + 0.06 * ri));
      }
      return ring;
    });
    // Back cobble tip (+Z) and front chipped tip (-Z)
    const backTip = m.v(cx + 0.003, cy + 0.004, cz + 0.088, 0.70);
    const frontTip = m.v(cx - 0.002, cy - 0.010, cz - 0.132, 0.98);
    for (let s = 0; s < NS; s++) {
      const s2 = (s + 1) % NS;
      m.tri(backTip, verts[0][s2], verts[0][s]);
      for (let ri = 0; ri < verts.length - 1; ri++) {
        m.quad(verts[ri][s], verts[ri][s2], verts[ri + 1][s2], verts[ri + 1][s]);
      }
      m.tri(frontTip, verts[verts.length - 1][s], verts[verts.length - 1][s2]);
    }
  } else if (kind === 'axe_head') {
    // Socket collar + flared curved cutting blade facing -Z
    box(-0.028, 0.25, -0.030, 0.028, 0.33, 0.034, 0.18);
    // Tapered wedge blade extending forward (-Z) and flaring vertically
    const b0 = m.v(-0.020, 0.255, -0.028, 0.22), b1 = m.v(0.020, 0.255, -0.028, 0.22);
    const b2 = m.v(0.020, 0.325, -0.028, 0.22), b3 = m.v(-0.020, 0.325, -0.028, 0.22);
    const e0 = m.v(-0.004, 0.205, -0.155, 0.30), e1 = m.v(0.004, 0.205, -0.155, 0.30);
    const e2 = m.v(0.004, 0.360, -0.145, 0.30), e3 = m.v(-0.004, 0.360, -0.145, 0.30);
    m.quad(b0, e0, e3, b3);
    m.quad(b1, b2, e2, e1);
    m.quad(b3, e3, e2, b2);
    m.quad(b0, b1, e1, e0);
    m.quad(e0, e1, e2, e3);
  } else if (kind === 'pick_head') {
    // Twin curved mining pick arms (-Z front beak, +Z rear spike)
    box(-0.026, 0.27, -0.030, 0.026, 0.33, 0.030, 0.18);
    m.tube([[0, 0.30, -0.02], [0, 0.295, -0.10], [0, 0.26, -0.18], [0, 0.21, -0.24]], (k) => [0.022, 0.017, 0.011, 0.003][k], 6, true, () => 0.26);
    m.tube([[0, 0.30, 0.02], [0, 0.295, 0.09], [0, 0.27, 0.15]], (k) => [0.022, 0.015, 0.006][k], 6, true, () => 0.22);
  } else if (kind === 'hammer_head') {
    // Builder's heavy forged steel mallet head
    box(-0.052, 0.255, -0.095, 0.052, 0.350, 0.085, 0.18);
    box(-0.056, 0.265, -0.102, 0.056, 0.340, -0.086, 0.32);
  } else if (kind === 'sword_hilt') {
    // Pommel + wooden grip + forged iron crossguard
    box(-0.026, -0.16, -0.026, 0.026, -0.12, 0.026, 0.55);
    m.tube([[0, -0.13, 0], [0, 0.04, 0]], () => 0.019, 8, true, () => 0.12);
    box(-0.095, 0.035, -0.028, 0.095, 0.068, 0.028, 0.55);
  } else if (kind === 'sword_blade') {
    // Broad tapered double-edged blade from crossguard up to tip
    const r0 = [m.v(-0.036, 0.068, 0, 0.22), m.v(0, 0.068, -0.016, 0.30), m.v(0.036, 0.068, 0, 0.22), m.v(0, 0.068, 0.016, 0.18)];
    const r1 = [m.v(-0.028, 0.42, 0, 0.24), m.v(0, 0.42, -0.012, 0.32), m.v(0.028, 0.42, 0, 0.24), m.v(0, 0.42, 0.012, 0.20)];
    const tip = m.v(0, 0.56, 0, 0.34);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      m.quad(r0[k], r0[k2], r1[k2], r1[k]);
      m.tri(r1[k], r1[k2], tip);
    }
  } else if (kind === 'shortsword_blade') {
    // Nimble 1H blade from crossguard up to tip
    const r0 = [m.v(-0.026, 0.068, 0, 0.22), m.v(0, 0.068, -0.012, 0.30), m.v(0.026, 0.068, 0, 0.22), m.v(0, 0.068, 0.012, 0.18)];
    const r1 = [m.v(-0.020, 0.30, 0, 0.24), m.v(0, 0.30, -0.009, 0.32), m.v(0.020, 0.30, 0, 0.24), m.v(0, 0.30, 0.009, 0.20)];
    const tip = m.v(0, 0.40, 0, 0.34);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      m.quad(r0[k], r0[k2], r1[k2], r1[k]);
      m.tri(r1[k], r1[k2], tip);
    }
  } else if (kind === 'mace_head') {
    // Heavy flanged mace / warhammer head with 4 radial flanges
    box(-0.044, 0.25, -0.044, 0.044, 0.365, 0.044, 0.18);
    box(-0.070, 0.265, -0.014, 0.070, 0.350, 0.014, 0.26);
    box(-0.014, 0.265, -0.070, 0.014, 0.350, 0.070, 0.26);
    box(-0.024, 0.365, -0.024, 0.024, 0.405, 0.024, 0.30);
  } else if (kind === 'spear_head') {
    // Extended spear shaft + long diamond piercing spearpoint along +Y
    m.tube([[0, 0.30, 0], [0, 0.50, 0]], () => 0.017, 7, true, () => 0.18);
    const r0 = [m.v(-0.028, 0.50, 0, 0.24), m.v(0, 0.50, -0.016, 0.32), m.v(0.028, 0.50, 0, 0.24), m.v(0, 0.50, 0.016, 0.20)];
    const tip = m.v(0, 0.72, 0, 0.34);
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      m.tri(r0[k], r0[k2], tip);
    }
  } else if (kind === 'crossbow_body') {
    // Stock + bolt rail along -Z + horizontal prod bow limbs along +/-X
    box(-0.024, -0.025, -0.26, 0.024, 0.026, 0.14, 0.18);
    m.tube([
      [-0.24, 0.018, -0.14], [-0.12, 0.020, -0.22], [0, 0.022, -0.24], [0.12, 0.020, -0.22], [0.24, 0.018, -0.14],
    ], (k) => [0.010, 0.016, 0.020, 0.016, 0.010][k], 6, true, () => 0.26);
    // Loaded bolt shaft resting in rail
    m.tube([[0, 0.036, -0.02], [0, 0.036, -0.32]], () => 0.008, 6, true, () => 0.32);
  } else if (kind === 'staff_head') {
    // Faceted glowing arcane crystal perched atop the staff
    const bot = m.v(0, 0.32, 0, 0.88), top = m.v(0, 0.47, 0, 1.0);
    const ring = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      ring.push(m.v(cos(a) * 0.056, 0.39, sin(a) * 0.056, 0.98));
    }
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6;
      m.tri(bot, ring[k2], ring[k]);
      m.tri(ring[k], ring[k2], top);
    }
  } else if (kind === 'wand_shaft') {
    // Sleek tapered 1H carved wooden wand pointing forward/upward with ornate collar
    m.tube([
      [0, -0.04, 0.04], [0, 0.00, 0.00], [0, 0.04, -0.06], [0, 0.09, -0.14], [0, 0.14, -0.22], [0, 0.19, -0.30],
    ], (k) => [0.020, 0.018, 0.015, 0.012, 0.010, 0.008][k], 8, true, () => 0.24);
    // Ornamental ring collar near crystal tip
    m.tube([[0, 0.165, -0.26], [0, 0.185, -0.29]], (k) => [0.017, 0.015][k], 8, true, () => 0.36);
  } else if (kind === 'wand_gem') {
    // Glowing faceted crystal focal point at tip of the wand
    const bot = m.v(0, 0.18, -0.29, 0.88), top = m.v(0, 0.24, -0.38, 1.0);
    const ring = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      ring.push(m.v(cos(a) * 0.026, 0.21 + sin(a) * 0.018, -0.335 + sin(a) * 0.010, 0.98));
    }
    for (let k = 0; k < 6; k++) {
      const k2 = (k + 1) % 6;
      m.tri(bot, ring[k2], ring[k]);
      m.tri(ring[k], ring[k2], top);
    }
  } else if (kind === 'torch_head') {
    // Wrappings + glowing ember/flame cone
    box(-0.032, 0.28, -0.032, 0.032, 0.34, 0.032, 0.85);
    m.tube([[0, 0.33, 0], [0, 0.38, 0], [0, 0.44, 0]], (k) => [0.036, 0.026, 0.006][k], 7, true, () => 1.0);
  } else if (kind === 'gun_body') {
    // Stock + receiver + long forward barrel (-Z)
    box(-0.026, -0.04, 0.02, 0.026, 0.035, 0.16, 0.16);
    box(-0.032, -0.01, -0.14, 0.032, 0.058, 0.05, 0.22);
    m.tube([[0, 0.032, -0.12], [0, 0.032, -0.36]], () => 0.018, 8, true, () => 0.28);
    // Top sight rail
    box(-0.012, 0.058, -0.11, 0.012, 0.076, 0.02, 0.45);
  } else if (kind === 'bow_body') {
    // Curved hunting bow limbs + grip
    m.tube([
      [0, -0.34, 0.08], [0, -0.18, -0.02], [0, 0, -0.04], [0, 0.18, -0.02], [0, 0.34, 0.08],
    ], (k) => [0.010, 0.016, 0.020, 0.016, 0.010][k], 7, true, () => 0.10);
  }
  return m;
}

// 2nd Palm type: shorter stout Fan Palm with broad starburst palmate fronds (mat 10: aux < 0 bark, aux > 0 foliage)
export function meshFanPalm() {
  const m = new Mesh(), H = 5.4, N = 10, pts = [];
  for (let k = 0; k <= N; k++) { const t = k / N; pts.push([-0.65 * sin(t * PI * 0.85), H * t, 0.35 * t]); }
  m.tube(pts, (k) => 0.28 * (1 - 0.22 * k / N) + 0.16 * max(0, 1 - k / 2), 9, true, (k) => -0.25 - 0.55 * k / N);
  const top = pts[N], lm = new LeafMesh();
  rseed(131);
  for (let f = 0, NF = 18; f < NF; f++) {
    const a = f * 2.39996 + rr(-0.14, 0.14), elev = mix(1.15, -0.12, f / (NF - 1)) + rr(-0.08, 0.08), L = rr(2.1, 2.8);
    const dx = cos(a), dz = sin(a), reach = L * 0.5 * cos(elev * 0.6);
    const p1 = [top[0] + dx * reach, top[1] + L * 0.45 * elev, top[2] + dz * reach];
    m.tube([top, p1], (k) => k ? 0.022 : 0.045, 4, true, () => -0.35); // petiole
    // Pleated circular blade; the atlas fan radiates from 29 % of its height, which sits on the petiole tip
    const S = L * 0.78, hub = 0.29, e1 = elev * 0.55;
    leafStrip(lm, {
      path: (u) => { const q = (u - hub) * S, o = max(0, u - hub); return [p1[0] + dx * q * cos(e1), p1[1] + q * sin(e1) - 0.75 * S * o * o, p1[2] + dz * q * cos(e1)]; },
      yaw: a, width: S, sag: 0.16 * S, roll: rr(-0.25, 0.25), cell: CELLS.fan[0], segs: 4, aux: (u) => 0.15 + 0.65 * u,
    });
  }
  m.leaves = lm.build();
  return m;
}

// Tropical Fern rosette (mat 6: aux < 0 fibrous crown, aux > 0 vibrant two-tier arching fronds)
export function meshFern() {
  const m = new Mesh();
  rseed(191);
  // Short fibrous crown extending slightly below y=0 so the base never floats on slopes
  m.tube([[0, -0.10, 0], [0, 0.08, 0], [0, 0.22, 0]], (k) => [0.13, 0.11, 0.06][k], 7, true, () => -0.35);
  const lm = new LeafMesh();
  const addTier = (count, aOff, lMin, lMax, y0, archUp, archDrop, width) => {
    for (let f = 0; f < count; f++) {
      const a = aOff + (f / count) * TAU + rr(-0.18, 0.18), L = rr(lMin, lMax), dx = cos(a), dz = sin(a);
      leafStrip(lm, {
        path: (u) => [dx * (0.03 + L * u), y0 + L * (archUp * u - archDrop * u * u), dz * (0.03 + L * u)],
        yaw: a, width, sag: 0.05, roll: rr(-0.25, 0.25), cell: CELLS.fern[0], segs: 5, aux: (u) => 0.12 + 0.73 * u,
      });
    }
  };
  // Outer sweeping fronds (peak ~0.68-0.90 m, tips stay ~0.40-0.55 m above ground)
  addTier(9, 0, 0.90, 1.32, 0.20, 0.82, 0.56, 0.62);
  // Inner upright fronds for full 3D rosette volume
  addTier(6, PI / 5, 0.65, 0.95, 0.22, 1.12, 0.52, 0.48);
  m.leaves = lm.build();
  return m;
}

// Tropical Elephant Ear plant: thick stalks topped with giant heart-shaped upright leaves (mat 10)
export function meshElephantEar() {
  const m = new Mesh(), lm = new LeafMesh();
  rseed(241);
  for (let f = 0, NF = 6; f < NF; f++) {
    const a = (f / NF) * TAU + rr(-0.22, 0.22), H = rr(1.15, 1.85), R = rr(0.45, 0.75);
    const dx = cos(a), dz = sin(a);
    const base = [dx * 0.06, 0, dz * 0.06];
    const top = [dx * R, H, dz * R];
    m.tube([base, [dx * R * 0.45, H * 0.58, dz * R * 0.45], top], (k) => [0.055, 0.042, 0.032][k], 6, true, () => 0.18);
    // Broad heart-shaped blade: the stalk joins 20 % up from the lobes, and the tip hangs outward
    const S = rr(1.05, 1.45), joint = 0.2, tilt = rr(0.15, 0.5);
    leafStrip(lm, {
      path: (u) => { const q = (u - joint) * S, o = max(0, u - joint); return [top[0] + dx * q * 0.92, top[1] + 0.02 - q * tilt - 0.45 * S * o * o, top[2] + dz * q * 0.92]; },
      yaw: a, width: S * 0.95, sag: -0.1 * S, roll: rr(-0.2, 0.2), cell: CELLS.ear[0], segs: 4, aux: (u) => 0.2 + 0.5 * u,
    });
  }
  m.leaves = lm.build();
  return m;
}

// Fallen Palm Frond lying on the ground (pickable by hand to craft Crude Axe & Crude Bag)
export function meshFallenFrond() {
  const m = new Mesh(), lm = new LeafMesh();
  const path = (u) => [-0.9 + 1.85 * u, 0.09 + 0.10 * sin(u * PI), 0];
  m.tube([path(0), path(0.3), path(0.6)], (k) => 0.028 - 0.009 * k, 4, true, () => -0.3); // woody midrib butt
  leafStrip(lm, { path, yaw: 0, width: 0.95, sag: 0.06, cell: CELLS.palm[0], segs: 6, aux: (u) => 0.12 + 0.75 * u });
  m.leaves = lm.build();
  return m;
}

// Tropical Island Lizard (feet at y = 0, nose at +x): slender torso, raised head, splayed legs, long curling tail
export function meshLizard() {
  const m = new Mesh();
  m.tube([
    [-0.78, 0.06, 0.10], [-0.50, 0.08, -0.04], [-0.24, 0.11, 0],
    [0.02, 0.14, 0], [0.24, 0.16, 0], [0.38, 0.20, 0], [0.50, 0.19, 0],
  ], (k) => [0.012, 0.024, 0.042, 0.068, 0.055, 0.056, 0.024][k], 7, true, (k) => k >= 5 ? 0.22 : 0.08);
  for (const s of [-1, 1]) {
    m.tube([[0.18, 0.13, s * 0.05], [0.22, 0.08, s * 0.14], [0.26, 0.00, s * 0.18]], (k) => [0.024, 0.018, 0.014][k], 5, true, () => 0.55);
    m.tube([[-0.14, 0.11, s * 0.05], [-0.18, 0.07, s * 0.15], [-0.14, 0.00, s * 0.19]], (k) => [0.026, 0.018, 0.014][k], 5, true, () => 0.55);
  }
  return m;
}

// Ground-foraging Wild Turkey (feet at y = 0, nose at +x): plump feathered body, arched red-wattled neck, upright tail fan
export function meshTurkey() {
  const m = new Mesh();
  // Plump body + arched neck + small head + beak (aux: 0.1 = bronze body, 0.65 = red head/wattle, 0.9 = tail fan)
  m.tube([
    [-0.30, 0.42, 0], [-0.10, 0.44, 0], [0.14, 0.48, 0],
    [0.28, 0.62, 0], [0.32, 0.80, 0], [0.38, 0.84, 0], [0.47, 0.80, 0],
  ], (k) => [0.14, 0.24, 0.22, 0.075, 0.058, 0.068, 0.016][k], 9, true, (k) => k >= 4 ? 0.65 : 0.10);
  // Dangling red wattle under beak
  m.tube([[0.36, 0.78, 0], [0.38, 0.68, 0]], (k) => k ? 0.022 : 0.030, 6, true, () => 0.68);
  // Upright semicircular fanned tail feathers (aux = 0.92)
  const hub = m.v(-0.28, 0.48, 0, 0.85);
  const rim = [];
  for (let s = -4; s <= 4; s++) {
    const a = (s / 4) * 1.15;
    rim.push(m.v(-0.44 - 0.08 * cos(a), 0.56 + 0.46 * cos(a), 0.44 * sin(a), 0.95));
  }
  for (let s = 0; s < rim.length - 1; s++) {
    m.tri(hub, rim[s], rim[s + 1]);
    m.tri(hub, rim[s + 1], rim[s]);
  }
  // Sturdy walking legs (aux = 0.40)
  for (const s of [-1, 1]) {
    m.tube([[0.02, 0.34, s * 0.10], [-0.02, 0.16, s * 0.11], [0.04, 0.0, s * 0.11]], (k) => [0.038, 0.024, 0.022][k], 6, true, () => 0.40);
  }
  return m;
}

// Abandoned Castaway Skeleton sitting slumped on the beach beside a weathered journal page
export function meshSkeleton() {
  const m = new Mesh();
  const box = (cx, cy, cz, sx, sy, sz, ao = 0.92) => {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const v = [
      m.v(cx - hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy + hy, cz - hz, ao), m.v(cx - hx, cy + hy, cz - hz, ao),
      m.v(cx - hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy + hy, cz + hz, ao), m.v(cx - hx, cy + hy, cz + hz, ao),
    ];
    m.quad(v[0], v[3], v[2], v[1]); m.quad(v[4], v[5], v[6], v[7]);
    m.quad(v[0], v[1], v[5], v[4]); m.quad(v[3], v[7], v[6], v[2]);
    m.quad(v[0], v[4], v[7], v[3]); m.quad(v[1], v[2], v[6], v[5]);
  };
  const ellip = (cx, cy, cz, rx, ry, rz, ao = 0.95, rings = 6, segs = 10) => {
    const top = m.v(cx, cy + ry, cz, ao);
    const bot = m.v(cx, cy - ry, cz, ao * 0.92);
    const rows = [];
    for (let r = 1; r < rings; r++) {
      const phi = (r / rings) * PI;
      const sp = sin(phi), cp = cos(phi);
      const row = [];
      for (let s = 0; s < segs; s++) {
        const th = (s / segs) * TAU;
        row.push(m.v(cx + cos(th) * sp * rx, cy + cp * ry, cz + sin(th) * sp * rz, ao * (0.94 + 0.06 * cp)));
      }
      rows.push(row);
    }
    for (let s = 0; s < segs; s++) {
      const s2 = (s + 1) % segs;
      m.tri(top, rows[0][s2], rows[0][s]);
      for (let r = 0; r < rows.length - 1; r++) {
        m.quad(rows[r][s], rows[r][s2], rows[r + 1][s2], rows[r + 1][s]);
      }
      m.tri(bot, rows[rows.length - 1][s], rows[rows.length - 1][s2]);
    }
  };
  // Curved vertebral spine
  m.tube([[0, 0.14, -0.05], [0, 0.34, -0.10], [0, 0.56, -0.07], [0, 0.72, 0.00]], (k) => [0.052, 0.044, 0.042, 0.032][k], 8, true, () => 0.92);
  // Sternum (front breastbone) + 5 pairs of curved tubular ribs arching around the torso
  m.tube([[0, 0.62, 0.08], [0, 0.48, 0.11], [0, 0.36, 0.10]], (k) => [0.026, 0.024, 0.018][k], 6, true, () => 0.94);
  for (let i = 0; i < 5; i++) {
    const y = 0.35 + i * 0.068;
    const w = 0.14 + sin((i / 4) * PI * 0.85 + 0.25) * 0.055;
    const zBack = -0.095 + i * 0.006;
    const zFront = 0.088 + (i >= 1 && i <= 3 ? 0.020 : -0.005);
    for (const s of [-1, 1]) {
      m.tube([
        [s * 0.02, y + 0.012, zBack],
        [s * w * 0.78, y + 0.006, zBack + 0.045],
        [s * w, y - 0.004, (zBack + zFront) * 0.5 + 0.02],
        [s * w * 0.62, y - 0.014, zFront - 0.01],
        [s * 0.018, y - 0.016, zFront],
      ], () => 0.014, 6, true, () => 0.95);
    }
  }
  // Curved collarbones (clavicles)
  for (const s of [-1, 1]) {
    m.tube([[s * 0.02, 0.64, 0.07], [s * 0.11, 0.65, 0.04], [s * 0.20, 0.62, -0.02]], () => 0.016, 6, true, () => 0.94);
  }
  // Rounded bleached cranium + tapered rounded jaw + subtle dark eye sockets
  ellip(0, 0.86, 0.05, 0.112, 0.124, 0.126, 0.98, 7, 12);
  ellip(0, 0.76, 0.115, 0.068, 0.052, 0.064, 0.95, 5, 10);
  ellip(-0.042, 0.84, 0.155, 0.026, 0.024, 0.018, 0.22, 4, 8);
  ellip(+0.042, 0.84, 0.155, 0.026, 0.024, 0.018, 0.22, 4, 8);
  // Rounded curved pelvis (left & right iliac wings)
  for (const s of [-1, 1]) {
    m.tube([
      [s * 0.02, 0.15, -0.05], [s * 0.13, 0.18, -0.02], [s * 0.16, 0.12, 0.06], [s * 0.07, 0.08, 0.08],
    ], (k) => [0.040, 0.048, 0.042, 0.032][k], 8, true, () => 0.91);
  }
  // Sprawled femurs & shins with rounded knee joints
  m.tube([[-0.12, 0.12, 0.08], [-0.26, 0.10, 0.48], [-0.22, 0.06, 0.88]], (k) => [0.040, 0.046, 0.034][k], 8, true, () => 0.92);
  m.tube([[0.12, 0.12, 0.08], [0.28, 0.11, 0.46], [0.36, 0.06, 0.84]], (k) => [0.040, 0.046, 0.034][k], 8, true, () => 0.92);
  // Arms resting on sand
  m.tube([[-0.19, 0.61, -0.02], [-0.34, 0.34, 0.10], [-0.42, 0.08, 0.28]], (k) => [0.034, 0.036, 0.028][k], 8, true, () => 0.92);
  m.tube([[0.19, 0.61, -0.02], [0.36, 0.32, 0.12], [0.44, 0.08, 0.34]], (k) => [0.034, 0.036, 0.028][k], 8, true, () => 0.92);
  // Tattered journal book resting beside the right hand
  box(0.56, 0.05, 0.42, 0.26, 0.06, 0.34, 0.65);
  return m;
}

// Destroyable Group-Mob Spawner Structures (0=Junk Totem, 1=Summoning Brazier, 2=Thorn Mound, 3=Automaton Hatch, 4=Drone Relay Pod)
export function meshSpawner(kind = 0) {
  const m = new Mesh();
  const box = (cx, cy, cz, sx, sy, sz, ao = 0.2) => {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const v = [
      m.v(cx - hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy + hy, cz - hz, ao), m.v(cx - hx, cy + hy, cz - hz, ao),
      m.v(cx - hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy + hy, cz + hz, ao), m.v(cx - hx, cy + hy, cz + hz, ao),
    ];
    m.quad(v[0], v[3], v[2], v[1]); m.quad(v[4], v[5], v[6], v[7]);
    m.quad(v[0], v[1], v[5], v[4]); m.quad(v[3], v[7], v[6], v[2]);
    m.quad(v[0], v[4], v[7], v[3]); m.quad(v[1], v[2], v[6], v[5]);
  };
  if (kind === 0) {
    // Junk Totem (Scrap-Goblin burrow totem): crooked timber post, lashed crossbars, glowing amber skull lantern
    m.tube([[0, 0, 0], [0.06, 1.1, -0.05], [-0.04, 2.3, 0.04], [0.02, 3.2, 0]], (k) => [0.22, 0.17, 0.14, 0.10][k], 8, true, () => 0.18);
    m.tube([[-1.05, 2.15, 0], [1.05, 2.25, 0]], () => 0.09, 7, true, () => 0.22);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.tube([[cos(a) * 0.95, 0, sin(a) * 0.95], [cos(a) * 0.45, 0.85, sin(a) * 0.45]], () => 0.08, 6, true, () => 0.12);
    }
    box(0, 2.55, 0, 0.48, 0.48, 0.48, 0.88); // glowing ember totem core
  } else if (kind === 1) {
    // Summoning Brazier (West Cinder-Imp nest): obsidian tripod bowl + pulsing rift crystal
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      m.tube([[cos(a) * 1.1, 0, sin(a) * 1.1], [cos(a) * 0.55, 1.4, sin(a) * 0.55]], () => 0.14, 6, true, () => 0.15);
    }
    m.tube([[0, 1.15, 0], [0, 1.55, 0]], (k) => k ? 0.95 : 0.55, 9, true, () => 0.22);
    box(0, 2.05, 0, 0.62, 0.78, 0.62, 0.92); // glowing rift core
  } else if (kind === 2) {
    // Thorn Mound (East Briar-Kin nest): gnarled root dome + glowing spore pod
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      m.tube([[cos(a) * 1.35, 0, sin(a) * 1.35], [cos(a) * 0.75, 1.25, sin(a) * 0.75], [cos(a) * 0.18, 2.1, sin(a) * 0.18]], (k) => [0.22, 0.16, 0.08][k], 6, true, () => 0.18);
    }
    box(0, 1.35, 0, 0.82, 0.82, 0.82, 0.88); // pulsing bioluminescent spore core
  } else if (kind === 3) {
    // Automaton Hatch (North Scrap-Jack bay): armored bunker frame + twin exhaust stacks + amber beacon
    box(0, 0.65, 0, 2.2, 1.3, 2.2, 0.18);
    box(0, 1.42, 0, 1.6, 0.28, 1.6, 0.30);
    m.tube([[-0.75, 1.3, -0.75], [-0.75, 2.6, -0.75]], () => 0.14, 7, true, () => 0.22);
    m.tube([[+0.75, 1.3, -0.75], [+0.75, 2.6, -0.75]], () => 0.14, 7, true, () => 0.22);
    box(0, 1.85, 0, 0.55, 0.55, 0.55, 0.90); // active assembly beacon
  } else if (kind === 4) {
    // Drone Relay Pod (South Solaris pod): sleek hexagonal spire + floating optic emitter
    m.tube([[0, 0, 0], [0, 0.5, 0], [0, 2.2, 0], [0, 2.6, 0]], (k) => [0.95, 0.65, 0.32, 0.48][k], 6, true, () => 0.22);
    box(0, 3.05, 0, 0.52, 0.52, 0.52, 0.92); // photonic emitter
  } else {
    // 5: Chitin Brood Hive (Insect / Arachnid nest): ribbed organic dome + glowing egg sacs
    m.tube([[0, 0, 0], [0, 0.7, 0], [0, 1.55, 0], [0, 2.15, 0]], (k) => [1.35, 1.15, 0.72, 0.26][k], 9, true, () => 0.20);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.tube([[cos(a) * 1.25, 0.1, sin(a) * 1.25], [cos(a) * 0.85, 0.95, sin(a) * 0.85], [cos(a) * 0.35, 1.8, sin(a) * 0.35]], (k) => [0.24, 0.18, 0.10][k], 6, true, () => 0.26);
      box(cos(a + 0.5) * 0.82, 0.55 + (i & 1) * 0.38, sin(a + 0.5) * 0.82, 0.34, 0.38, 0.34, 0.90);
    }
    box(0, 2.30, 0, 0.48, 0.48, 0.48, 0.92); // pulsing brood core
  }
  return m;
}

// Dynamic Encounter Mob Meshes ('goblin', 'golem', 'walker') — +Z forward, feet at y = 0
export function meshMob(kind = 'goblin') {
  const m = new Mesh();
  const box = (cx, cy, cz, sx, sy, sz, ao = 0.25) => {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const v = [
      m.v(cx - hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy - hy, cz - hz, ao), m.v(cx + hx, cy + hy, cz - hz, ao), m.v(cx - hx, cy + hy, cz - hz, ao),
      m.v(cx - hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy - hy, cz + hz, ao), m.v(cx + hx, cy + hy, cz + hz, ao), m.v(cx - hx, cy + hy, cz + hz, ao),
    ];
    m.quad(v[0], v[3], v[2], v[1]); m.quad(v[4], v[5], v[6], v[7]);
    m.quad(v[0], v[1], v[5], v[4]); m.quad(v[3], v[7], v[6], v[2]);
    m.quad(v[0], v[4], v[7], v[3]); m.quad(v[1], v[2], v[6], v[5]);
  };
  if (kind === 'goblin') {
    // Hunched agile scavenger / rootling / ash-stalker with pointy ears & club arm
    m.tube([[0, 0.55, -0.05], [0, 0.92, 0.08], [0, 1.18, 0.16]], (k) => [0.22, 0.25, 0.18][k], 8, true, () => 0.35);
    box(0, 1.32, 0.20, 0.34, 0.30, 0.34, 0.42); // head
    m.tube([[-0.16, 1.36, 0.18], [-0.42, 1.48, 0.10]], (k) => k ? 0.02 : 0.07, 5, true, () => 0.45); // left ear
    m.tube([[+0.16, 1.36, 0.18], [+0.42, 1.48, 0.10]], (k) => k ? 0.02 : 0.07, 5, true, () => 0.45); // right ear
    for (const s of [-1, 1]) {
      m.tube([[s * 0.16, 0.55, 0], [s * 0.20, 0.28, 0.06], [s * 0.18, 0.0, 0.02]], () => 0.075, 6, true, () => 0.28);
      m.tube([[s * 0.26, 0.98, 0.08], [s * 0.34, 0.68, 0.28], [s * 0.28, 0.52, 0.48]], () => 0.062, 6, true, () => 0.30);
    }
    m.tube([[0.28, 0.52, 0.48], [0.34, 0.85, 0.88]], (k) => k ? 0.09 : 0.04, 6, true, () => 0.18); // crude club
  } else if (kind === 'golem') {
    // Hulking broad-shouldered brute / Ward-Golem / Briar-Warden with massive fists & glowing chest rune
    m.tube([[0, 0.95, 0], [0, 1.65, 0.04], [0, 2.25, 0.06]], (k) => [0.46, 0.64, 0.42][k], 8, true, () => 0.20);
    box(0, 2.48, 0.12, 0.48, 0.46, 0.46, 0.28); // heavy head
    box(0, 1.68, 0.55, 0.32, 0.32, 0.14, 0.90); // glowing chest core
    for (const s of [-1, 1]) {
      m.tube([[s * 0.36, 0.95, 0], [s * 0.42, 0.46, 0.06], [s * 0.40, 0.0, 0.04]], (k) => [0.22, 0.20, 0.24][k], 7, true, () => 0.18);
      m.tube([[s * 0.68, 1.98, 0.04], [s * 0.84, 1.32, 0.24], [s * 0.72, 0.72, 0.42]], (k) => [0.22, 0.20, 0.26][k], 7, true, () => 0.22);
    }
  } else if (kind === 'strider') {
    // Tall reflective three-legged Solaris Mirror-Strider with hovering optic prism head
    m.tube([[0, 1.55, 0], [0, 2.25, 0.08], [0, 2.65, 0.14]], (k) => [0.28, 0.34, 0.18][k], 6, true, () => 0.24);
    box(0, 2.22, 0.42, 0.28, 0.22, 0.16, 0.92); // glowing photonic eye
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.52;
      const sx = cos(a), sz = sin(a);
      m.tube([[sx * 0.24, 1.60, sz * 0.24], [sx * 0.68, 0.92, sz * 0.68], [sx * 0.48, 0.0, sz * 0.48]], (k) => [0.10, 0.08, 0.05][k], 6, true, () => 0.22);
    }
  } else if (kind === 'beast') {
    // Muscular horned/armored solitary quadruped (Scrap-Hulk / Ash-Hound / Moss-Stag / Alpha Wolf)
    m.tube([[0, 0.85, -0.65], [0, 0.96, 0.0], [0, 1.05, 0.58]], (k) => [0.34, 0.42, 0.38][k], 9, true, () => 0.22);
    m.tube([[0, 1.06, 0.52], [0, 1.24, 0.82], [0, 1.18, 1.08]], (k) => [0.28, 0.24, 0.14][k], 8, true, () => 0.28);
    // Glowing eyes + twin swept horns/antlers
    box(-0.12, 1.28, 0.92, 0.08, 0.08, 0.08, 0.92);
    box(+0.12, 1.28, 0.92, 0.08, 0.08, 0.08, 0.92);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.14, 1.36, 0.78], [s * 0.44, 1.68, 0.66], [s * 0.58, 1.92, 0.82]], (k) => [0.06, 0.045, 0.02][k], 6, true, () => 0.35);
      // Fore & hind muscular legs
      m.tube([[s * 0.30, 0.95, 0.42], [s * 0.34, 0.48, 0.48], [s * 0.32, 0.0, 0.44]], (k) => [0.14, 0.11, 0.09][k], 6, true, () => 0.20);
      m.tube([[s * 0.28, 0.85, -0.46], [s * 0.32, 0.44, -0.52], [s * 0.30, 0.0, -0.44]], (k) => [0.14, 0.11, 0.09][k], 6, true, () => 0.20);
    }
    m.tube([[0, 0.92, -0.68], [0, 0.78, -1.06]], (k) => k ? 0.04 : 0.08, 6, true, () => 0.25); // tail
  } else if (kind === 'serpent') {
    // Undulating S-curved snake / giant basilisk with reared hooded head, glowing eyes & fangs
    m.tube([
      [0.00, 0.10, -1.65], [-0.28, 0.12, -1.20], [0.24, 0.15, -0.70],
      [-0.18, 0.18, -0.22], [0.06, 0.32, 0.22], [0.00, 0.68, 0.52],
      [0.00, 0.92, 0.68], [0.00, 0.88, 0.94],
    ], (k) => [0.04, 0.09, 0.14, 0.18, 0.19, 0.17, 0.20, 0.09][k], 8, true, (k) => k >= 6 ? 0.34 : 0.22);
    // Flared cobra/basilisk hood behind head
    box(0, 0.78, 0.54, 0.56, 0.34, 0.10, 0.32);
    // Glowing eyes & twin fangs
    box(-0.11, 0.96, 0.80, 0.07, 0.07, 0.07, 0.92);
    box(+0.11, 0.96, 0.80, 0.07, 0.07, 0.07, 0.92);
    m.tube([[-0.06, 0.82, 0.92], [-0.06, 0.68, 0.96]], (k) => k ? 0.01 : 0.03, 5, true, () => 0.95);
    m.tube([[+0.06, 0.82, 0.92], [+0.06, 0.68, 0.96]], (k) => k ? 0.01 : 0.03, 5, true, () => 0.95);
  } else if (kind === 'insect') {
    // Armored chitinous beetle / giant scorpion / broodmother arachnid: segmented body, 6 splayed legs, pincers & raised tail
    m.tube([[0, 0.42, -0.78], [0, 0.48, -0.24], [0, 0.44, 0.26], [0, 0.40, 0.62]], (k) => [0.30, 0.36, 0.28, 0.20][k], 8, true, () => 0.22);
    // Raised curved scorpion stinger tail over back
    m.tube([[0, 0.46, -0.78], [0, 0.88, -0.95], [0, 1.24, -0.58], [0, 1.28, -0.18]], (k) => [0.14, 0.11, 0.08, 0.03][k], 6, true, (k) => k === 3 ? 0.92 : 0.28);
    // Glowing compound eyes + forward pincers/mandibles
    box(-0.12, 0.48, 0.68, 0.08, 0.08, 0.08, 0.92);
    box(+0.12, 0.48, 0.68, 0.08, 0.08, 0.08, 0.92);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.20, 0.40, 0.52], [s * 0.48, 0.38, 0.82], [s * 0.28, 0.36, 1.06]], (k) => [0.09, 0.11, 0.05][k], 6, true, () => 0.28);
      // 3 articulated chitin legs per side
      for (const lz of [-0.42, 0.0, 0.38]) {
        m.tube([[s * 0.26, 0.42, lz], [s * 0.66, 0.56, lz + 0.08], [s * 0.82, 0.0, lz + 0.14]], (k) => [0.075, 0.060, 0.035][k], 5, true, () => 0.20);
      }
    }
  } else if (kind === 'dragon') {
    // Winged Wyvern / Elder Dragon: muscular scaly body, arched horned neck/head, spiked tail & huge outstretched bat-wings
    m.tube([
      [0, 0.72, -1.85], [0, 0.78, -1.10], [0, 0.92, -0.35], [0, 1.02, 0.35],
      [0, 1.32, 0.82], [0, 1.56, 1.18], [0, 1.50, 1.58],
    ], (k) => [0.06, 0.18, 0.34, 0.40, 0.24, 0.26, 0.13][k], 8, true, (k) => k >= 5 ? 0.30 : 0.22);
    // Glowing eyes + twin swept dragon horns
    box(-0.14, 1.64, 1.32, 0.09, 0.09, 0.09, 0.92);
    box(+0.14, 1.64, 1.32, 0.09, 0.09, 0.09, 0.92);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.14, 1.72, 1.12], [s * 0.34, 1.98, 0.82], [s * 0.42, 2.12, 0.58]], (k) => [0.07, 0.05, 0.02][k], 5, true, () => 0.38);
      // Hind clawed legs
      m.tube([[s * 0.30, 0.88, -0.25], [s * 0.38, 0.42, -0.35], [s * 0.34, 0.0, -0.18]], (k) => [0.15, 0.11, 0.09][k], 6, true, () => 0.20);
      // Wide bat-like dragon wings (|x| > 0.65 so GPU wingbeat shader flaps them!)
      m.tube([[s * 0.32, 1.12, 0.28], [s * 1.15, 1.48, 0.12], [s * 2.15, 1.28, -0.28]], (k) => [0.11, 0.08, 0.04][k], 6, true, () => 0.28);
      const w0 = m.v(s * 0.32, 1.08, 0.22, 0.24), w1 = m.v(s * 1.15, 1.44, 0.10, 0.26);
      const w2 = m.v(s * 2.15, 1.24, -0.26, 0.32), w3 = m.v(s * 1.45, 0.92, -0.82, 0.28);
      const w4 = m.v(s * 0.34, 0.88, -0.68, 0.22);
      m.quad(w0, w1, w3, w4); m.quad(w0, w4, w3, w1);
      m.tri(w1, w2, w3); m.tri(w1, w3, w2);
    }
  } else if (kind === 'mythic') {
    // Winged Griffin / War Chimera: lion body, swept feathered wings, horned/beaked head & barbed tail
    m.tube([[0, 0.86, -0.72], [0, 0.96, 0.0], [0, 1.08, 0.58], [0, 1.32, 0.92], [0, 1.24, 1.20]], (k) => [0.32, 0.38, 0.38, 0.26, 0.13][k], 8, true, () => 0.26);
    box(-0.12, 1.36, 1.02, 0.08, 0.08, 0.08, 0.92);
    box(+0.12, 1.36, 1.02, 0.08, 0.08, 0.08, 0.92);
    // Barbed manticore/chimera tail
    m.tube([[0, 0.92, -0.74], [0, 1.25, -1.12], [0, 1.48, -0.92]], (k) => [0.08, 0.06, 0.04][k], 6, true, (k) => k === 2 ? 0.90 : 0.28);
    for (const s of [-1, 1]) {
      m.tube([[s * 0.28, 0.92, 0.44], [s * 0.32, 0.46, 0.48], [s * 0.30, 0.0, 0.46]], (k) => [0.13, 0.10, 0.08][k], 6, true, () => 0.22);
      m.tube([[s * 0.26, 0.84, -0.48], [s * 0.30, 0.42, -0.54], [s * 0.28, 0.0, -0.46]], (k) => [0.13, 0.10, 0.08][k], 6, true, () => 0.22);
      // Swept back wings (|x| > 0.65 flaps cleanly in GPU shader!)
      const g0 = m.v(s * 0.30, 1.15, 0.28, 0.30), g1 = m.v(s * 1.45, 1.52, -0.10, 0.34);
      const g2 = m.v(s * 1.25, 1.05, -0.82, 0.28), g3 = m.v(s * 0.28, 0.98, -0.45, 0.24);
      m.quad(g0, g1, g2, g3); m.quad(g0, g3, g2, g1);
    }
  } else {
    // 'walker': Armored twin-legged industrial Scrap-Jack / Siege-Walker mech
    box(0, 1.65, 0, 1.15, 0.92, 1.25, 0.22); // armored chassis
    box(0, 1.72, 0.66, 0.52, 0.24, 0.14, 0.90); // glowing visor slit
    m.tube([[-0.65, 1.65, 0.20], [-0.65, 1.65, 1.15]], () => 0.10, 7, true, () => 0.30); // left cannon
    m.tube([[+0.65, 1.65, 0.20], [+0.65, 1.65, 1.15]], () => 0.10, 7, true, () => 0.30); // right cannon
    for (const s of [-1, 1]) {
      m.tube([[s * 0.44, 1.22, 0], [s * 0.56, 0.64, -0.18], [s * 0.48, 0.0, 0.08]], (k) => [0.16, 0.14, 0.18][k], 7, true, () => 0.18);
    }
  }
  return m;
}
