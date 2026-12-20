import { sin, cos, sqrt, min, max, abs, PI, hypot, exp, TAU, mix, sstep, clamp, Mesh, surfaceNetsAll } from "../engine/math.js";

// The player's bare right hand and forearm, palm down, fingers towards -z, thumb on the left (-x), wrist at z = 0.03.
// Skin is the surface of a soft blend of bones and muscles; fist = 0 hangs loose, 1 is clenched.
// aux: < 0.3 sleeve, 0.35..0.9 skin (darker in folds), 1 finger nails
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// [knuckle, bone lengths, radii at the joints, bend of each joint loose and clenched, turn towards the thumb]
const FINGERS = [
  { k: [-0.0305, 0.008, -0.062], l: [0.043, 0.026, 0.017], r: [0.0112, 0.0094, 0.0085, 0.0070], a: [0.36, 0.48, 0.25], b: [1.36, 1.72, 0.95], yaw: 0.07 },
  { k: [-0.0095, 0.012, -0.067], l: [0.047, 0.030, 0.018], r: [0.0115, 0.0097, 0.0088, 0.0072], a: [0.46, 0.60, 0.30], b: [1.40, 1.75, 0.95], yaw: 0.02 },
  { k: [0.0115, 0.009, -0.062], l: [0.044, 0.028, 0.018], r: [0.0108, 0.0092, 0.0083, 0.0069], a: [0.56, 0.70, 0.34], b: [1.42, 1.75, 0.95], yaw: -0.04 },
  { k: [0.0305, 0.002, -0.052], l: [0.034, 0.020, 0.016], r: [0.0096, 0.0081, 0.0073, 0.0062], a: [0.62, 0.72, 0.36], b: [1.42, 1.70, 0.95], yaw: -0.13 },
];
// thumb: base, knuckle, joint, tip; loose along the side of the hand, clenched across the fingers
const THUMB = [[[-0.020, -0.010, 0.012], [-0.046, -0.012, -0.026], [-0.056, -0.012, -0.056], [-0.054, -0.013, -0.078]],
  [[-0.020, -0.012, 0.012], [-0.046, -0.022, -0.026], [-0.040, -0.039, -0.058], [-0.018, -0.044, -0.071]]];
const THUMB_R = [0.0165, 0.0128, 0.0110, 0.0086];

function skeleton(fist) {
  const bones = [], nails = [];
  for (const F of FINGERS) {
    const dir = [-sin(F.yaw * (1 - fist * 0.6)), 0, -cos(F.yaw * (1 - fist * 0.6))];
    let p = F.k, a = -0.06;
    const chain = [];
    for (let j = 0; j < 3; j++) {
      a += mix(F.a[j], F.b[j], fist);
      const d = [dir[0] * cos(a), -sin(a), dir[2] * cos(a)], q = add(p, d, F.l[j]);
      chain.push({ a: p, b: q, ra: F.r[j], rb: F.r[j + 1] });
      if (j === 2) nails.push({ p: add(p, d, F.l[j] * 0.80), d, up: [dir[0] * sin(a), cos(a), dir[2] * sin(a)], r: F.r[3], w: 0.0060 * F.r[3] / 0.0070 });
      p = q;
    }
    bones.push(chain);
  }
  const T = THUMB[0].map((p, i) => p.map((c, j) => mix(c, THUMB[1][i][j], fist)));
  const th = [0, 1, 2].map((i) => ({ a: T[i], b: T[i + 1], ra: THUMB_R[i], rb: THUMB_R[i + 1] }));
  const d = unit(add(T[3], T[2], -1)), up = unit(mix3([-0.80, 0.60, 0], [-0.25, -0.35, -0.9], fist));
  nails.push({ p: add(T[2], d, 0.0185), d, up: unit(add(up, d, -(up[0] * d[0] + up[1] * d[1] + up[2] * d[2]))), r: 0.0088, w: 0.0078 });
  return { fingers: bones, thumb: th, nails };
}
const mix3 = (a, b, t) => a.map((c, j) => mix(c, b[j], t));
// distance to a round cone, near enough
const capsule = (x, y, z, c) => {
  const bx = c.b[0] - c.a[0], by = c.b[1] - c.a[1], bz = c.b[2] - c.a[2], px = x - c.a[0], py = y - c.a[1], pz = z - c.a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hypot(px - bx * t, py - by * t, pz - bz * t) - (c.ra + (c.rb - c.ra) * t);
};
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };

const WRIST = [0.002, -0.002, 0.030], ELBOW = [0.052, -0.062, 0.300]; // the forearm carries on in line with the hand: a firm wrist
const along = (t, d = [0, 0, 0]) => WRIST.map((c, j) => mix(c, ELBOW[j], t) + d[j]);
const ARM_R = [0.0172, 0.0330];
function field(S) {
  const palm = FINGERS.map((F, i) => ({ a: [-0.016 + 0.0105 * i, -0.004, 0.012], b: add(F.k, [0, -0.003, 0.004], 1), ra: 0.0150, rb: F.r[0] + 0.0012 }));
  const heel = [{ a: [0.019, -0.014, 0.010], b: [0.027, -0.010, -0.034], ra: 0.0130, rb: 0.0110 }, { a: [-0.018, -0.013, 0.008], b: [-0.034, -0.013, -0.020], ra: 0.0150, rb: 0.0140 }];
  const arm = [-1, 1].map((s) => ({ a: [WRIST[0] + s * 0.0115, WRIST[1], WRIST[2] - 0.012], b: [ELBOW[0] + s * 0.016, ELBOW[1], ELBOW[2]], ra: ARM_R[0], rb: ARM_R[1] }));
  // the muscles that close the fist and lift the wrist: full below the elbow, all sinew by the wrist
  const muscle = [
    [0.16, 0.50, 0.95, [-0.027, 0.013, 0], 0.008, 0.028, 0.024], // thumb side, the one that stands out most
    [0.20, 0.55, 0.95, [0.004, 0.021, 0], 0.007, 0.023, 0.022], // along the top
    [0.18, 0.52, 0.95, [0.028, 0.006, 0], 0.008, 0.025, 0.023], // outer edge
    [0.16, 0.50, 0.95, [0.000, -0.022, 0], 0.010, 0.028, 0.025], // underneath
  ].flatMap(([s, m, t, d, r0, r1, r2]) => { const a = along(s, d.map((c) => c * 0.5)), b = along(m, d), c = along(t, d); return [{ a, b, ra: r0, rb: r1 }, { a: b, b: c, ra: r1, rb: r2 }]; });
  const ulna = { a: [0.0185, -0.0045, 0.045], b: [0.0195, -0.0085, 0.051], ra: 0.0082, rb: 0.0082 };
  return (x, y, z) => {
    let d = smin(capsule(x, y, z, arm[0]), capsule(x, y, z, arm[1]), 0.022);
    if (z > 0.05) for (const c of muscle) d = smin(d, capsule(x, y, z, c), 0.0055);
    if (z > 0.06 && d > 0.02) return d;
    d = smin(d, capsule(x, y, z, ulna), 0.030);
    // cords running up from the wrist between the muscles
    if (z > 0.03 && z < 0.16) { const t = (z - 0.03) / 0.13, c = along(t * 0.48), w = sin(PI * t); if (y > c[1]) for (const u of [-0.010, 0.001, 0.011]) d -= 0.0013 * w * exp(-(((x - c[0] - u * (1 + 0.5 * t)) / 0.0030) ** 2)); }
    let p = 1;
    for (const c of palm) p = smin(p, capsule(x, y, z, c), 0.009);
    for (const c of heel) p = smin(p, capsule(x, y, z, c), 0.012);
    d = smin(d, p, 0.022);
    if (z < 0.055) {
      // thumb muscle blends widely into the palm, its tip not at all
      d = smin(d, capsule(x, y, z, S.thumb[0]), 0.016);
      d = smin(d, smin(capsule(x, y, z, S.thumb[1]), capsule(x, y, z, S.thumb[2]), 0.004), 0.0035);
      let f = 1;
      for (const [a, b, c] of S.fingers) {
        const base = smin(d, capsule(x, y, z, a), 0.0075) - d; // only the root melts into the hand
        const tip = smin(capsule(x, y, z, a), smin(capsule(x, y, z, b), capsule(x, y, z, c), 0.0030), 0.0030);
        f = min(f, min(tip, d + base));
      }
      d = min(d, f);
      // tendons over the back of the hand, and a knuckle at the end of each
      if (y > 0) for (let i = 0; i < 4; i++) {
        const k = FINGERS[i].k, t = clamp((z - k[2]) / (0.015 - k[2]), 0, 1), cx = mix(k[0], -0.008 + 0.005 * i, t);
        d -= 0.0011 * exp(-(((x - cx) / 0.0032) ** 2)) * sin(PI * t) + 0.0016 * exp(-((x - k[0]) ** 2 + (z - k[2]) ** 2) / 0.00005);
      }
    }
    return d;
  };
}

export function meshHand(fist = 0, cell = 0.0027) {
  const m = new Mesh(), S = skeleton(fist), D = field(S);
  // the grid is even over the hand and gets long cells along the arm, whose axis the grid follows
  const x0 = -0.078, y0 = -0.098, z0 = -0.172, hz = 0.045, nx = Math.ceil(0.142 / cell), ny = Math.ceil(0.136 / cell);
  const nh = Math.ceil((hz - z0) / cell), na = 17, nz = nh + na;
  const zs = Array.from({ length: nz + 1 }, (_, k) => { if (k <= nh) return z0 + k * cell; const t = (k - nh) / (na - 1); return z0 + nh * cell + 0.235 * (0.25 * t + 0.75 * t * t); });
  const skew = (z) => max((z - 0.045) / (ELBOW[2] - 0.045), 0), at = (x, y, z) => { const k = skew(z), w = 1 + 0.28 * k; return [(x0 + x * cell) * w + ELBOW[0] * k, (y0 + y * cell + 0.030 * k) * w + ELBOW[1] * k, z]; };
  const G = new Float32Array(nx * ny * nz);
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
    const p = at(i, j, zs[k]);
    G[o] = -D(p[0], p[1], p[2]);
    // the surface is far off: skip ahead
    const skip = Math.floor((abs(G[o]) - 0.008) / (cell * 1.15));
    for (let q = 0; q < skip && i < nx - 1; q++) { i++; o++; G[o] = G[o - 1]; }
  }
  const { pos, idx, nv, ni } = surfaceNetsAll(G, nx, ny, nz), N = [];
  for (let v = 0; v < nv; v++) {
    const fz = pos[v * 3 + 2], k = Math.floor(fz), p = at(pos[v * 3], pos[v * 3 + 1], mix(zs[k], zs[k + 1], fz - k));
    const e = 0.0008, d = D(...p), n = unit([D(p[0] + e, p[1], p[2]) - d, D(p[0], p[1] + e, p[2]) - d, D(p[0], p[1], p[2] + e) - d]);
    for (let j = 0; j < 3; j++) p[j] -= n[j] * clamp(d, -cell, cell); // slide on to the true surface
    // how open the skin is to the light: the room in front of it
    const open = clamp(0.55 * D(...add(p, n, 0.006)) / 0.006 + 0.45 * D(...add(p, n, 0.016)) / 0.016, 0, 1);
    m.v(...p, 0.35 + 0.55 * open); N.push(n);
  }
  for (let i = 0; i < ni; i += 3) m.tri(idx[i], idx[i + 1], idx[i + 2]);
  // nails: thin curved plates lying on the last joints
  for (const L of S.nails) {
    const s = unit(cross(L.d, L.up)), NU = 8, NV = 8, g = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU * 2 - 1, v = j / NV * 2 - 1, ru = u * sqrt(1 - 0.36 * v * v), rv = v * sqrt(1 - 0.30 * u * u);
      const c = add(add(L.p, s, ru * L.w), L.d, rv * L.w * 1.02 + 0.0004);
      let t = 0.02; // drop on to the finger
      for (let it = 0; it < 7; it++) t -= D(...add(c, L.up, t));
      const edge = max(abs(u), abs(v)), n = unit(add(L.up, s, ru * 0.75));
      g.push(m.v(...add(c, L.up, t + (edge > 0.99 ? -0.0004 : 0.0005 + 0.0003 * v)), 1)); N.push(n);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j; m.quad(g[a], g[a + 1], g[a + NV + 2], g[a + NV + 1]); }
  }
  // torn sleeve
  // (its last ring lies far back, out of sight even in a punch)
  const ax = unit(add(ELBOW, WRIST, -1)), sx = unit(cross([0, 1, 0], ax)), sy = cross(ax, sx), R = 8, K = 40, rows = [];
  for (let i = 0; i < R; i++) rows.push(Array.from({ length: K }, (_, k) => {
    const a = k / K * TAU, t = (i < R - 1 ? mix(0.76, 1.12, i / (R - 2)) : 2.6) + (i ? 0 : 0.035 * sin(a * 3 + 1) + 0.022 * sin(a * 7) + 0.016 * sin(a * 13 + 2));
    const c = add(WRIST, add(ELBOW, WRIST, -1), t), r = mix(...ARM_R, min(t, 1.2)) + 0.0185 + 0.0016 * sin(a * 5 + i * 1.9) * sstep(0, 2, i);
    const p = add(add(c, sx, cos(a) * (r + mix(0.0115, 0.016, min(t, 1.2)))), sy, sin(a) * r); N.push(unit(add(add([0, 0, 0], sx, cos(a)), sy, sin(a) * 1.3)));
    return m.v(...p, 0.16);
  }));
  for (let i = 0; i < R - 1; i++) for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; m.quad(rows[i][k], rows[i][k2], rows[i + 1][k2], rows[i + 1][k]); }
  let q = 0;
  return m.build(() => N[q++]);
}
