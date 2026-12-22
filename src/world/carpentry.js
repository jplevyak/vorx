// ============================================================================
// carpentry: logs, boards, rope and thatch, and the huts, raft and furniture made of them
// ============================================================================
// Every part is marked with what it is and which way its grain runs; wgsl.js (material 15, "carpentry") draws it from that
import { PI, TAU, abs, cos, hypot, Mesh, mix, rnd, rr, rseed, sin } from '../engine/math.js';

export const BARK = 0, POLE = 1, BOARD = 2, END = 3, ROPE = 4, THATCH = 5, DAUB = 6, CLOTH = 7;
// grain along x, y, z, or down a slope: 45 degrees for bark, the pitch of a roof for the rest. For cloth it picks the dye: cream, red, blue, ochre
const X = 0, Y = 1, Z = 2, SLOPE = 3;
export const partCode = (part, grain) => -(65 + part * 4 + grain) / 127;

// a box with its middle at c and half sizes h, turned by yaw (about y), then tilt (about its own x) and roll (about its own z).
// broken: how much of its +x end is snapped off on the slant. endAux: what the two ends of axis `grain` are marked as
export function board(m, c, h, aux, { yaw = 0, tilt = 0, roll = 0, broken = 0, grain = X, endAux = aux } = {}) {
  const P = (x, y, z) => {
    const x1 = x * cos(roll) - y * sin(roll), y1 = x * sin(roll) + y * cos(roll), y2 = y1 * cos(tilt) - z * sin(tilt), z2 = y1 * sin(tilt) + z * cos(tilt);
    return [c[0] + x1 * cos(yaw) + z2 * sin(yaw), c[1] + y2, c[2] - x1 * sin(yaw) + z2 * cos(yaw)];
  };
  const [a, b, d] = h, e = a * (1 - broken);
  const v = [[-a, -b, -d], [a, -b, -d], [a, b, -d], [-a, b, -d], [-a, -b, d], [e, -b, d], [e, b, d], [-a, b, d]].map((p) => P(...p));
  [[0, 4, 7, 3], [1, 2, 6, 5], [0, 1, 5, 4], [3, 7, 6, 2], [0, 3, 2, 1], [4, 5, 6, 7]].forEach((f, k) => m.quad(...f.map((i) => m.v(...v[i], k >> 1 === grain ? endAux : aux))));
}
const plank = (m, c, h, grain, o = {}) => board(m, c, h, partCode(o.part ?? BOARD, grain), { grain, endAux: partCode(END, grain), ...o });

// a tree trunk from a to b: not quite round nor straight, the cut ends pale within a rim of bark
export function log(m, a, b, r, grain, { part = BARK, sides = 10, taper = 0.06, rough = 0.07, bow = 0.012, rings = 4, ends = true } = {}) {
  const d = b.map((v, i) => v - a[i]), L = hypot(...d), t = d.map((v) => v / L), side = abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let s = [side[1] * t[2] - side[2] * t[1], side[2] * t[0] - side[0] * t[2], side[0] * t[1] - side[1] * t[0]]; const sl = hypot(...s); s = s.map((v) => v / sl);
  const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
  const lump = Array.from({ length: sides }, () => 1 + rr(-rough, rough) * 0.6), ph = rnd() * TAU, aux = partCode(part, grain), rows = [];
  const at = (k, j, f) => { // ring k, corner j, at f of the radius
    const q = k / (rings - 1), off = bow * L * sin(q * PI), an = j / sides * TAU, R = r * f * (1 - taper * q) * lump[j % sides] * (1 + rough * 0.5 * sin(q * 5 + ph + an * 2));
    return a.map((v, i) => v + d[i] * q + (s[i] * cos(ph) + u[i] * sin(ph)) * off + (s[i] * cos(an) + u[i] * sin(an)) * R);
  };
  for (let k = 0; k < rings; k++) rows.push(Array.from({ length: sides }, (_, j) => m.v(...at(k, j, 1), aux)));
  for (let k = 0; k < rings - 1; k++) for (let j = 0; j < sides; j++) { const n = (j + 1) % sides; m.quad(rows[k][j], rows[k][n], rows[k + 1][n], rows[k + 1][j]); }
  for (const k of ends ? [0, rings - 1] : []) {
    const ring = (f, code) => Array.from({ length: sides }, (_, j) => m.v(...at(k, j, f), code)), wood = partCode(END, grain), rim = [ring(1, aux), ring(0.88, aux)], cut = ring(0.88, wood), mid = m.v(...at(k, 0, 0), wood);
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides;
      if (k) { m.quad(rim[0][j], rim[0][n], rim[1][n], rim[1][j]); m.tri(cut[j], cut[n], mid); } else { m.quad(rim[0][j], rim[1][j], rim[1][n], rim[0][n]); m.tri(cut[j], mid, cut[n]); }
    }
  }
}
const pole = (m, a, b, r, grain, o = {}) => log(m, a, b, r, grain, { part: POLE, sides: 7, rough: 0.05, rings: 3, ...o });

// turns of rope wound about a pole that runs along `grain` at c, w wide. The shader draws the turns
function lash(m, c, r, w, grain, sides = 10) {
  const e = [0, 0, 0], aux = partCode(ROPE, grain); e[grain] = w / 2;
  m.tube([c.map((v, i) => v - e[i] * 1.02), c.map((v, i) => v - e[i] * 0.9), c.map((v, i) => v + e[i] * 0.9), c.map((v, i) => v + e[i] * 1.02)], (k) => (k % 3 ? r : r * 0.9), sides, false, () => aux);
}
const stay = (m, a, b, r = 0.012) => m.tube([a, b], () => r, 4, true, () => partCode(ROPE, abs(b[1] - a[1]) > abs(b[2] - a[2]) ? Y : Z));

// palm thatch over a slope from the ridge (z -1.54, y 1.56) to the eave (z 1.58, y 0.04): overlapping courses of tufts with ragged ends
function thatch(m) {
  const aux = partCode(THATCH, SLOPE), COURSES = 7, TUFTS = 15, W = 1.55, at = (s, lift) => [1.56 - s * 1.52 + lift * 0.894, -1.54 + s * 3.12 + lift * 0.447];
  for (let j = 0; j < COURSES; j++) for (let i = 0; i < TUFTS; i++) {
    const x0 = -W + 2 * W * i / TUFTS, x1 = x0 + 2 * W / TUFTS, s0 = Math.max(0, j / COURSES - 0.03), up = rr(0.045, 0.085), edge = [];
    for (let k = 0; k < 3; k++) { const s = (j + 1) / COURSES + rr(-0.012, 0.045), x = mix(x0, x1, k / 2) + (k === 1 ? rr(-0.02, 0.02) : 0); edge.push([x, ...at(s, up - 0.03 * (k !== 1))], [x, ...at(s - 0.01, 0)]); }
    const top = [x0, (x0 + x1) / 2, x1].map((x) => [x, ...at(s0, 0.012)]), v = (p) => m.v(...p, aux);
    for (let k = 0; k < 2; k++) {
      m.quad(v(edge[k * 2]), v(edge[k * 2 + 2]), v(top[k + 1]), v(top[k]));
      m.quad(v(edge[k * 2 + 1]), v(edge[k * 2 + 3]), v(edge[k * 2 + 2]), v(edge[k * 2])); // the cut ends of the fronds
    }
    m.tri(v(edge[0]), v(top[0]), v(edge[1])); m.tri(v(edge[4]), v(edge[5]), v(top[2]));
  }
  const a = at(0, -0.1), b = at(1, -0.1), c = at(0, 0.012), d = at(1, 0.012), q = (...p) => m.quad(...p.map((r) => m.v(...r, aux))); // the underside, and the gable ends
  q([-W, ...a], [W, ...a], [W, ...b], [-W, ...b]); q([-W, ...b], [W, ...b], [W, ...d], [-W, ...d]); q([-W, ...a], [-W, ...c], [W, ...c], [W, ...a]);
  q([W, ...b], [W, ...a], [W, ...c], [W, ...d]); q([-W, ...d], [-W, ...c], [-W, ...a], [-W, ...b]);
}

// the wooden pieces. They fill the same room as the plain ones (see buildingPieceD in buildings.js), so that they fit together
const PIECES = {
  log_wall(m) {
    for (let i = 0; i < 9; i++) { const o = i & 1 ? 1.56 : 1.49, y = 0.17 + i * 0.333; log(m, [-o, y, 0], [o, y, 0], 0.178, X, i % 4 > 1 ? { taper: -0.06 } : {}); }
    board(m, [0, 1.5, 0], [1.44, 1.46, 0.055], partCode(DAUB, X)); // clay between the logs keeps the wind out
  },
  log_doorway(m) {
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const o = i & 1 ? 1.56 : 1.49, y = 0.17 + i * 0.333; log(m, [s * 0.66, y, 0], [s * o, y, 0], 0.176, X, { rings: 3 }); }
    for (const y of [2.5, 2.834]) log(m, [-1.54, y, 0], [1.54, y, 0], 0.178, X);
    for (const s of [-1, 1]) { board(m, [s * 1.06, 1.2, 0], [0.38, 1.16, 0.055], partCode(DAUB, X)); plank(m, [s * 0.665, 1.18, 0], [0.04, 1.18, 0.19], Y); }
    board(m, [0, 2.66, 0], [1.44, 0.28, 0.055], partCode(DAUB, X)); plank(m, [0, 2.335, 0], [0.70, 0.03, 0.19], X);
  },
  log_door(m) {
    for (let i = 0; i < 5; i++) plank(m, [0.128 + i * 0.241, 1.17 + rr(-0.008, 0.008), rr(-0.005, 0.005)], [0.118, 1.15, 0.032], Y);
    for (const z of [-0.055, 0.055]) {
      for (const y of [0.42, 1.92]) plank(m, [0.61, y, z], [0.57, 0.07, 0.022], X);
      plank(m, [0.61, 1.17, z], [0.86, 0.06, 0.018], X, { roll: 0.92 * Math.sign(z) });
    }
    for (const y of [0.42, 1.92]) lash(m, [0.03, y, 0], 0.085, 0.16, Y);
    pole(m, [1.06, 0.98, 0.1], [1.06, 1.3, 0.1], 0.022, Y); pole(m, [1.06, 0.98, -0.1], [1.06, 1.3, -0.1], 0.022, Y);
  },
  log_floor(m) {
    for (let i = 0; i < 10; i++) plank(m, [rr(-0.01, 0.01), -0.04 + rr(-0.006, 0.006), -1.35 + i * 0.3], [1.485, 0.045, 0.145], X, { yaw: rr(-0.003, 0.003) });
    for (const x of [-1.2, 0, 1.2]) log(m, [x, -0.2, -1.47], [x, -0.2, 1.47], 0.115, Z);
  },
  log_foundation(m) {
    for (let k = 0; k < 5; k++) {
      const y = -1.62 + k * 0.345;
      for (const s of [-1, 1]) { log(m, [-1.53, y, s * 1.33], [1.53, y, s * 1.33], 0.175, X); if (k < 4) log(m, [s * 1.33, y + 0.172, -1.53], [s * 1.33, y + 0.172, 1.53], 0.175, Z); }
    }
    board(m, [0, -0.95, 0], [1.3, 0.85, 1.3], partCode(DAUB, X)); // filled with earth
    for (let i = 0; i < 10; i++) plank(m, [0, -0.045 + rr(-0.006, 0.006), -1.35 + i * 0.3], [1.49 + rr(-0.02, 0.02), 0.045, 0.145], X, { yaw: rr(-0.003, 0.003) });
  },
  log_pillar(m) {
    log(m, [0, 0, 0], [0, 3, 0], 0.18, Y, { sides: 11, rings: 6, rough: 0.09, taper: 0.1, bow: 0.006 });
    for (const y of [0.3, 2.72]) lash(m, [0, y, 0], 0.2, 0.17, Y, 11);
  },
  log_ramp(m) {
    const N = 10;
    for (const x of [-1.2, 1.2]) log(m, [x, -0.14, 1.46], [x, 2.7, -1.38], 0.13, SLOPE, { rings: 5 });
    for (let i = 0; i < N; i++) { // steps, each on a bearer across the two long logs
      const y = (i + 1) / N * 2.97 - 0.15, z = 1.5 - (i + 0.5) / N * 3;
      plank(m, [rr(-0.01, 0.01), y - 0.035, z - 0.01], [1.46, 0.035, 0.17], X, { yaw: rr(-0.006, 0.006) });
      pole(m, [-1.36, y - 0.11, z], [1.36, y - 0.11, z], 0.045, X);
      for (const x of [-1.2, 1.2]) if (i % 3 === 1) lash(m, [x * 1.0, y - 0.11, z], 0.06, 0.2, X, 7);
    }
  },
  log_roof(m) {
    for (const x of [-1.38, -0.46, 0.46, 1.38]) pole(m, [x, -0.1, 1.5], [x, 1.35, -1.47], 0.07, SLOPE);
    for (const [y, z] of [[1.36, -1.46], [0.62, 0.03], [-0.08, 1.47]]) pole(m, [-1.53, y, z], [1.53, y, z], 0.065, X);
    for (const x of [-1.38, 1.38]) for (const [y, z] of [[1.34, -1.45], [-0.09, 1.47]]) lash(m, [x, y, z], 0.1, 0.16, X, 8);
    thatch(m);
    log(m, [-1.55, 1.57, -1.53], [1.55, 1.57, -1.53], 0.085, X, { part: THATCH, sides: 8, rough: 0.14, ends: false }); // a roll along the ridge
    for (const x of [-0.9, 0, 0.9]) lash(m, [x, 1.57, -1.53], 0.1, 0.07, X, 8);
  },
  raft(m) {
    // five trunks lashed to two cross poles, a deck of boards, a steering oar and a square sail set high enough to see under
    [-1.02, -0.52, 0, 0.5, 1.02].forEach((x, i) => {
      const r = [0.2, 0.225, 0.235, 0.22, 0.205][i], z0 = -1.9 - [0, 0.12, 0.2, 0.08, 0.02][i], z1 = 1.86 + [0.1, 0, 0.12, 0.04, 0.08][i];
      log(m, [x, 0.22 - r, z0], [x, 0.22 - r, z1], r, Z, { rings: 6, bow: 0.005, taper: i & 1 ? 0.12 : -0.1 });
      for (const z of [-1.68, 1.68]) lash(m, [x, 0.22 - r, z], r * 1.06 + 0.012, 0.13, Z, 11);
    });
    for (const z of [-1.68, 1.68]) pole(m, [-1.32, 0.26, z], [1.32, 0.26, z], 0.055, X);
    for (let i = 0; i < 10; i++) plank(m, [rr(-0.03, 0.03), 0.25, -1.4 + i * 0.31], [1.24 + rr(-0.05, 0.05), 0.028, 0.145], X, { yaw: rr(-0.012, 0.012) });
    pole(m, [0, 0.1, -0.65], [0, 4.08, -0.65], 0.078, Y, { sides: 9, taper: 0.32, rings: 5, bow: 0.004 });
    for (const x of [-0.17, 0.17]) plank(m, [x, 0.33, -0.65], [0.07, 0.055, 0.3], Z);
    lash(m, [0, 0.46, -0.65], 0.095, 0.16, Y);
    for (const [y, l, r] of [[3.92, 1.24, 0.048], [2.18, 1.2, 0.042]]) { pole(m, [-l, y, -0.74], [l, y, -0.74], r, X, { bow: 0.006 }); lash(m, [0, y, -0.69], 0.1, 0.12, Y, 8); }
    for (const x of [-1.1, 1.1]) { stay(m, [0, 3.98, -0.65], [x, 0.3, 1.66]); stay(m, [0, 3.98, -0.65], [x, 0.27, -0.2]); } // all abaft the sail, which swells forward
    // the oar rests in a crutch at the stern
    pole(m, [0.02, 1.16, 1.18], [0.1, -0.2, 2.42], 0.034, Z, { sides: 7 }); plank(m, [0.12, -0.34, 2.55], [0.016, 0.3, 0.12], Y, { tilt: -0.83 });
    for (const x of [-0.11, 0.2]) pole(m, [x, 0.2, 1.68], [x + (x > 0 ? 0.05 : -0.05), 0.82, 1.72], 0.034, Y);
    lash(m, [0.05, 0.6, 1.7], 0.055, 0.16, Z, 8);
  },
  crude_bed(m) {
    const reed = partCode(THATCH, Z);
    for (let i = 0; i < 7; i++) log(m, [-0.51 + i * 0.17, 0.1, -1.0], [-0.51 + i * 0.17, 0.1, 1.0], 0.1, Z, { part: THATCH, sides: 7, rough: 0.16, rings: 4, ends: false }); // bundles of fronds
    board(m, [0, 0.1, 0], [0.56, 0.06, 0.99], reed);
    for (const x of [-0.64, 0.64]) pole(m, [x, 0.07, -1.08], [x, 0.07, 1.08], 0.052, Z);
    for (const z of [-1.02, 1.02]) pole(m, [-0.72, 0.15, z], [0.72, 0.15, z], 0.048, X);
    for (const x of [-0.64, 0.64]) for (const z of [-1.02, 1.02]) lash(m, [x, 0.1, z], 0.085, 0.13, Z, 8);
    for (const z of [-0.45, 0.25]) board(m, [0, 0.185, z], [0.6, 0.016, 0.035], partCode(ROPE, X));
    log(m, [-0.46, 0.27, -0.76], [0.46, 0.27, -0.76], 0.115, X, { part: THATCH, sides: 9, rough: 0.1 });
  },
  bed(m) {
    for (const x of [-0.62, 0.62]) { pole(m, [x, 0, -1.04], [x, 1.16, -1.04], 0.06, Y, { sides: 8 }); pole(m, [x, 0, 1.04], [x, 0.78, 1.04], 0.06, Y, { sides: 8 }); plank(m, [x * 1.0, 0.3, 0], [0.035, 0.09, 1.0], Z); }
    for (let i = 0; i < 3; i++) plank(m, [0, 0.62 + i * 0.17, -1.04], [0.58, 0.078, 0.024], X);
    for (let i = 0; i < 2; i++) plank(m, [0, 0.42 + i * 0.16, 1.04], [0.58, 0.073, 0.024], X);
    const soft = (c, h, dye, n = 8, r = 0.35) => { // a stuffed shape: bulging in the middle, thin at the rim
      const g = [], aux = partCode(CLOTH, dye);
      for (const s of [1, -1]) { g.length = 0; for (let j = 0; j <= n; j++) { g.push([]); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, k = ((1 - u ** 6) * (1 - v ** 6)) ** r; g[j].push(m.v(c[0] + u * h[0], c[1] + s * h[1] * k + 0.006 * sin(u * 9 + v * 5), c[2] + v * h[2], aux)); } } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (s > 0) m.quad(g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]); else m.quad(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); }
    };
    soft([0, 0.42, 0], [0.585, 0.1, 1.0], 0); soft([0, 0.46, 0.3], [0.64, 0.1, 0.72], 1); soft([0, 0.46, -0.37], [0.645, 0.088, 0.1], 3); soft([0, 0.56, -0.76], [0.42, 0.085, 0.2], 0);
  },
  workbench(m) {
    for (let i = 0; i < 4; i++) plank(m, [rr(-0.01, 0.01), 0.93 + rr(-0.003, 0.003), -0.375 + i * 0.25], [0.93, 0.04, 0.121], X);
    for (const x of [-0.78, 0.78]) { for (const z of [-0.38, 0.38]) plank(m, [x, 0.445, z], [0.06, 0.445, 0.06], Y); plank(m, [x, 0.8, 0], [0.045, 0.07, 0.34], Z); plank(m, [x, 0.24, 0], [0.04, 0.05, 0.34], Z); }
    for (let i = 0; i < 3; i++) plank(m, [0, 0.31, -0.25 + i * 0.25], [0.84, 0.02, 0.115], X);
    // a vise, a mallet, and a billet of wood on the shelf
    for (const z of [0.5, 0.6]) board(m, [0.55, 0.9, z], [0.14, 0.09, 0.025], 0.5); m.tube([[0.55, 0.9, 0.48], [0.55, 0.9, 0.74]], () => 0.018, 7, true, () => 0.5); m.tube([[0.43, 0.9, 0.72], [0.67, 0.9, 0.72]], () => 0.011, 6, true, () => 0.5);
    pole(m, [-0.5, 0.995, 0.1], [-0.16, 0.995, 0.2], 0.018, X); plank(m, [-0.54, 1.02, 0.09], [0.05, 0.05, 0.09], Z, { yaw: -0.28 });
    log(m, [-0.5, 0.42, -0.1], [0.2, 0.42, -0.06], 0.085, X, { rings: 3 });
  },
};
export const isCarpentry = (type) => type in PIECES;
// the sail is left to meshes.js, which knows how the shader fills it
export function meshCarpentry(type) { const m = new Mesh(); rseed(900 + Object.keys(PIECES).indexOf(type) * 17); PIECES[type](m); return m; }
