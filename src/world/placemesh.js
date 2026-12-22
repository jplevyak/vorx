// ============================================================================
// the meshes of harbours and landmarks (places.js says where they stand, and what of them is solid)
// ============================================================================
import { Mesh, PI, TAU, abs, cos, floor, mix, rnd, rr, rseed, sin } from '../engine/math.js';
import { BARK, BOARD, CLOTH, POLE, ROPE, THATCH, board, log, partCode } from './carpentry.js';
import { AMBER, BRONZE, CERAMIC, CONCRETE, DARK, GLOW, IRON, LEAF, PLATE, ROUGH, RUNE, STEEL, sprig, tone } from './masonry.js';
import { block, gem, hoop, rod, turned } from './shapes.js';
import { DECK, LANDMARKS, MAST } from './places.js';

const X = 0, Y = 1, Z = 2;
// material and shade of what each people builds in: north, south, west, east, the war zones
export const PLACE_MAT = [[18, 0.42], [18, 0.88], [17, 0.42], [17, 0.88], [16, 0.42]];
export const LAMP_MAT = [18, 0.3], QUAY_MAT = [15, 0.42];

// the quay, its pier and landing stage, and the shed: the same everywhere, in timber
export function meshQuay() {
  rseed(4410); const m = new Mesh(), B = (g) => partCode(BOARD, g);
  const pile = (x, z, top = DECK - 0.1) => log(m, [x, -7, z], [x + rr(-0.05, 0.05), top, z], 0.17, Y, { part: BARK, sides: 8, rings: 3 });
  for (let i = 0; i < 45; i++) board(m, [rr(-0.05, 0.05), DECK - 0.05, 1.35 - i * 0.3], [8, 0.05, 0.143], B(X), { grain: X });
  for (let i = 0; i < 80; i++) board(m, [rr(-0.04, 0.04), DECK - 0.05, -12.15 - i * 0.3], [1.6, 0.05, 0.143], B(X), { grain: X });
  for (const z of [1.2, -3, -7.5, -11.8]) { board(m, [0, DECK - 0.22, z], [7.95, 0.12, 0.12], B(X), { grain: X }); for (const x of [-7.6, -3, 3, 7.6]) pile(x, z); }
  for (const x of [-1.4, 1.4]) { board(m, [x, DECK - 0.22, -24], [0.1, 0.12, 12], B(Z), { grain: Z }); for (let z = -15; z > -36.5; z -= 4.1) pile(x, z, z < -34 || (x < 0 && abs(z + 27.3) < 1) ? DECK + 0.75 : DECK - 0.1); }
  // up from the land, and the landing stage with its walks into the water and up to the pier
  const walk = (x0, x1, z0, z1, y0, y1) => { const n = floor(abs(z1 - z0) / 0.3); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; board(m, [(x0 + x1) / 2, mix(y0, y1, t) - 0.05, mix(z0, z1, t)], [(x1 - x0) / 2, 0.05, 0.143], B(X), { grain: X, tilt: -Math.atan2(y1 - y0, z1 - z0) }); } };
  walk(-3, 3, 1.4, 7.5, DECK, 0.7); walk(1.62, 4.2, -37, -31, -1.2, 0.9); walk(1.62, 4.2, -31, -26, 0.9, 0.9); walk(1.62, 4.2, -26, -21, 0.9, DECK);
  for (const z of [-21.5, -26, -31]) pile(4.1, z, z > -22 ? DECK + 0.7 : 1.7);
  m.tube([[4.1, DECK + 0.6, -21.5], [4.1, 1.85, -23.8], [4.1, 1.6, -26], [4.1, 1.42, -28.5], [4.1, 1.6, -31]], () => 0.03, 6, true, () => partCode(ROPE, Z));
  // the shed: posts, boarded on three sides, a thatched roof
  const y0 = DECK, y1 = 4.85;
  for (const [x, z] of [[-7.55, -10.35], [-7.55, -4.65], [-3.1, -10.35], [-3.1, -4.65]]) log(m, [x, y0 - 0.1, z], [x, y1, z], 0.13, Y, { part: POLE, sides: 8 });
  for (let i = 0; i < 9; i++) { const y = y0 + 0.16 + i * 0.29; board(m, [-7.55, y, -7.5], [0.04, 0.135, 2.95], B(Z), { grain: Z }); for (const z of [-10.35, -4.65]) board(m, [-5.35, y, z], [2.3, 0.135, 0.04], B(X), { grain: X }); }
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) board(m, [-5.35, y1 + 0.16 + 1.5 * (1 - (j + 0.5) / 5), -7.5 + s * (j + 0.5) * 0.7], [2.85, 0.11, 0.42], partCode(THATCH, X), { grain: X, tilt: s * 0.41 });
  log(m, [-8.2, y1 + 1.66, -7.5], [-2.5, y1 + 1.66, -7.5], 0.1, X, { part: POLE, sides: 7 });
  for (const [x, z] of [[-7.55, -7.5], [-3.1, -7.5]]) log(m, [x, y1 - 0.1, z], [x, y1 + 1.6, z], 0.1, Y, { part: POLE, sides: 7 });
  // cargo: barrels, chests, coils of rope
  for (const [x, z, y] of [[-6.8, -9.6, 0], [-6.0, -9.75, 0], [-6.4, -8.95, 0], [-6.4, -9.5, 0.92], [6.9, -10.9, 0], [6.1, -11.2, 0]]) turned(m, [x, y0 + y, z], [[0, 0], [0.29, 0], [0.37, 0.3], [0.37, 0.6], [0.29, 0.9], [0, 0.9]], partCode(BOARD, Y), { sides: 12 });
  for (const [x, z, s, yaw] of [[-6.8, -5.5, 0.42, 0.1], [-5.8, -5.4, 0.36, -0.3], [-6.7, -6.4, 0.34, 0.4], [6.9, -9.6, 0.4, 0.3]]) { board(m, [x, y0 + s, z], [s * 1.2, s, s], B(X), { yaw }); board(m, [x, y0 + s * 2.04, z], [s * 1.27, 0.03, s * 1.07], B(X), { yaw }); }
  for (const [x, z] of [[1.0, -13.4], [-1, -33]]) for (let k = 0; k < 3; k++) hoop(m, [x, y0 + 0.04 + k * 0.07, z], 0.34 - k * 0.03, 0.04, partCode(ROPE, X), { n: 16 });
  // the harbour bell on its post
  board(m, [2.5, y0 + 1.25, -10.5], [0.1, 1.25, 0.1], B(Y), { grain: Y }); board(m, [2.85, y0 + 2.4, -10.5], [0.5, 0.07, 0.07], B(X), { grain: X }); board(m, [2.72, y0 + 2.12, -10.5], [0.3, 0.045, 0.045], B(X), { grain: X, roll: 0.75 });
  turned(m, [3.12, y0 + 1.72, -10.5], [[0, 0.05], [0.24, 0], [0.24, 0.05], [0.17, 0.16], [0.14, 0.38], [0.06, 0.47], [0, 0.47]], 0.6, { sides: 14 }); // 0.6: iron, on timber
  m.tube([[3.12, y0 + 1.75, -10.5], [3.12, y0 + 1.3, -10.5]], () => 0.015, 5, true, () => partCode(ROPE, Y));
  return m;
}

export const LAMP_Y = 21.4;
const TX = 5.2, TZ = -4; // where on the quay the lighthouse stands
// a lighthouse in the manner of each people, 24 m high
export function meshLight(kind) {
  rseed(4500 + kind * 31); const m = new Mesh(), at = [TX, 0, TZ], o = { sides: 18 };
  const rail = (y, r, aux) => { hoop(m, [TX, y + 0.95, TZ], r, 0.05, aux, { n: 20, sides: 5 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; rod(m, [TX + r * cos(a), y, TZ + r * sin(a)], [TX + r * cos(a), y + 0.95, TZ + r * sin(a)], 0.035, aux, { sides: 5 }); } };
  const cage = (aux, cap) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(m, [TX + 1.15 * cos(a), 19.9, TZ + 1.15 * sin(a)], [TX + 1.15 * cos(a), 22.7, TZ + 1.15 * sin(a)], 0.07, aux, { sides: 6 }); } turned(m, [TX, 22.6, TZ], [[0, 0], [1.6, 0], [1.6, 0.18], [0.7, 0.9], [0.16, 1.3], [0.05, 2.2], [0, 2.2]], cap, o); };
  if (kind === 0) {
    turned(m, at, [[0, -7], [2.5, -7], [2.35, 3], [2.35, 3.3], [1.9, 3.5], [1.35, 18.8], [2, 19.4], [2, 19.8], [0, 19.8]], (k) => (k < 3 ? CONCRETE : k === 4 ? PLATE : STEEL), o);
    for (const y of [6.5, 10, 13.5, 17]) hoop(m, [TX, y, TZ], mix(1.9, 1.35, (y - 3.5) / 15.3) + 0.04, 0.1, STEEL, { n: 20 });
    rail(19.8, 1.9, STEEL); cage(STEEL, DARK);
  } else if (kind === 1) {
    turned(m, at, [[0, -7], [2.4, -7], [2.35, 2.6], [1.5, 6], [1.05, 12], [1.1, 17.6], [1.95, 19.4], [1.95, 19.8], [0, 19.8]], () => CERAMIC, { ...o, smooth: true });
    for (let k = 0; k < 3; k++) hoop(m, [TX, 8 + k * 3.4, TZ], 1.7 - k * 0.12, 0.07, 0.5, { n: 26, dir: [0.12 * (k - 1), 1, 0.1] });
    rail(19.8, 1.85, 0.5); cage(PLATE, PLATE);
  } else if (kind === 2) {
    turned(m, at, [[0, -7], [2.6, -7], [2.35, 1.5], [1.7, 9], [1.35, 17.5], [2.1, 19.5], [2.1, 19.8], [0, 19.8]], () => ROUGH, { sides: 6, flat: true });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; for (let j = 0; j < 4; j++) block(m, [TX + (1.94 - j * 0.16) * cos(a) * 0.95, 5 + j * 3, TZ + (1.94 - j * 0.16) * sin(a) * 0.95], [0.1, 0.7, 0.1], RUNE, { yaw: -a }); block(m, [TX + 2.0 * cos(a), 20.6, TZ + 2.0 * sin(a)], [0.16, 1.1, 0.16], ROUGH, { yaw: -a, tilt: 0 }); }
    cage(BRONZE, ROUGH);
  } else if (kind === 3) {
    const bark = partCode(BARK, Y);
    m.tube([[TX, -7, TZ], [TX, 0, TZ], [TX + 0.1, 6, TZ], [TX - 0.12, 12, TZ + 0.1], [TX, 17.5, TZ], [TX, 19.6, TZ]], (k) => [2.6, 2.25, 1.6, 1.3, 1.25, 1.9][k], 14, true, () => bark);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, y = 17.4 + rr(-1, 1); m.tube([[TX + cos(a), y, TZ + sin(a)], [TX + 2.2 * cos(a), y + 1.6, TZ + 2.2 * sin(a)], [TX + 2 * cos(a), y + 4, TZ + 2 * sin(a)], [TX + 1.1 * cos(a), 23, TZ + 1.1 * sin(a)]], (i) => [0.28, 0.2, 0.14, 0.07][i], 7, true, () => bark); for (let j = 0; j < 4; j++) sprig(m, [TX + 2.1 * cos(a + rr(-0.2, 0.2)), y + 1 + j * 1.1, TZ + 2.1 * sin(a + rr(-0.2, 0.2))], 0.75, 6); }
    turned(m, [TX, 22.6, TZ], [[0, 0], [1.6, 0], [1.2, 0.8], [0, 1.6]], bark, { sides: 9 });
  } else {
    turned(m, at, [[0, -7], [2.6, -7], [2.35, 2], [1.75, 11], [1.55, 18.6], [2.05, 19.3], [2.05, 19.8], [0, 19.8]], () => ROUGH, { sides: 16 });
    for (let i = 0; i < 90; i++) { const y = rr(2.4, 18), a = rnd() * TAU, r = mix(2.33, 1.55, (y - 2) / 16.6); block(m, [TX + r * cos(a), y, TZ + r * sin(a)], [0.1, 0.24, 0.4], tone(), { yaw: -a, bev: 0.03 }); } // old patches in its wall
    for (let i = 0; i < 7; i++) if (i !== 2 && i !== 5) { const a = i / 7 * TAU; block(m, [TX + 1.8 * cos(a), 20.2, TZ + 1.8 * sin(a)], [0.2, 0.42, 0.42], tone(), { yaw: -a }); }
    cage(IRON, IRON);
  }
  return m;
}
export function meshLamp() { const m = new Mesh(); gem(m, [TX, LAMP_Y, TZ], 0.62, 1.05, AMBER, { sides: 8 }); turned(m, [TX, LAMP_Y - 1.5, TZ], [[0.5, 0], [0.5, 0.2], [0.12, 0.4], [0.12, 0.6], [0, 0.6]], DARK, { sides: 10 }); return m; }

const MADE = [
  (m) => { // two chimneys and the works between them
    const stack = (x, z, r0, r1, h) => {
      turned(m, [x, 0, z], [[0, -9], [r0 * 1.12, -9], [r0 * 1.1, 3], [r0, 3.6], [r1, h - 3], [r1 * 1.16, h - 2.4], [r1 * 1.16, h], [r1 * 0.8, h], [r1 * 0.76, h - 3], [0, h - 3.2]], (k) => (k > 6 ? DARK : k === 5 || k === 2 ? STEEL : CONCRETE), { sides: 24 });
      for (let y = 9; y < h - 5; y += 7.5) hoop(m, [x, y, z], mix(r0, r1, (y - 3.6) / (h - 6.6)) + 0.08, 0.26, STEEL, { n: 26 });
      hoop(m, [x, h - 0.6, z], r1 * 1.2, 0.2, AMBER, { n: 26 });
    };
    stack(-6, 0, 5.2, 3.4, 48); stack(7, 2, 4.4, 2.8, 56);
    for (const [y, w] of [[16, 0.9], [29, 0.7]]) { block(m, [0.4, y, 1], [4, w, 1.1], PLATE); for (let i = -2; i < 3; i++) rod(m, [0.4 + i * 1.6 - 0.8, y - w, 0], [0.4 + i * 1.6 + 0.8, y + w, 0], 0.14, STEEL, { sides: 6 }); }
    for (const s of [-1, 1]) m.tube([[-6, 2, s * 6], [-6, 9, s * 5.6], [-3, 13, s * 4.4], [3, 13, s * 4 + 1], [6, 9, s * 5 + 2], [7, 1, s * 5.6 + 2]], () => 0.75, 12, true, () => 0.5);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; block(m, [-6 + 5.9 * cos(a), 2, 5.9 * sin(a)], [1.4, 11, 0.5], CONCRETE, { yaw: -a, bev: 0.1 }); }
  },
  (m) => { // a needle of white alloy, ringed, a crystal at its tip
    turned(m, [0, 0, 0], [[0, -9], [7.2, -9], [7.2, 1], [6.2, 1.6], [5.4, 2], [3.4, 13], [1.9, 32], [0.8, 54], [0, 55]], (k) => (k < 3 ? PLATE : CERAMIC), { sides: 8, flat: true });
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; m.tube([[6.8 * cos(a), -1, 6.8 * sin(a)], [5.6 * cos(a), 7, 5.6 * sin(a)], [3.6 * cos(a), 15, 3.6 * sin(a)], [2.6 * cos(a), 22, 2.6 * sin(a)]], (i) => [0.55, 0.42, 0.3, 0.1][i], 7, true, () => 0.5); }
    for (const [y, r, t] of [[26, 6.2, 0.16], [35, 5, -0.2], [43.5, 3.8, 0.24]]) { hoop(m, [0, y, 0], r, 0.3, 0.5, { n: 40, sides: 8, dir: [t, 1, t * 0.6] }); hoop(m, [0, y + 0.4, 0], r - 0.05, 0.1, 0.935, { n: 40, sides: 5, dir: [t, 1, t * 0.6] }); }
    gem(m, [0, 58, 0], 1.7, 3.6, 0.935, { sides: 6 });
  },
  (m) => { // four talons of obsidian closing on a stone that hangs between them
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + 0.4, P = [[8.6, -9], [8.2, 0], [9.2, 9], [9.8, 18], [8.8, 28], [6, 37], [2, 46]].map(([r, y], i) => [r * cos(a + i * 0.05), y, r * sin(a + i * 0.05)]);
      m.tube(P, (i) => [3, 2.6, 2.3, 2, 1.6, 1.1, 0.12][i], 7, true, () => ROUGH);
      for (let j = 1; j < 6; j++) { const p = P[j], q = P[j + 1]; for (let t = 0; t < 3; t++) { const f = t / 3, r = 0.93 * [2.6, 2.3, 2, 1.6, 1.1][j - 1]; block(m, [mix(p[0], q[0], f) - r * cos(a), mix(p[1], q[1], f), mix(p[2], q[2], f) - r * sin(a)], [0.2, 0.75, 0.34], RUNE, { yaw: -a }); } }
    }
    gem(m, [0, 27, 0], 3.1, 6, GLOW, { sides: 7 });
    for (const [y, r] of [[21, 4.6], [33, 3.6]]) hoop(m, [0, y, 0], r, 0.22, BRONZE, { n: 36, dir: [0.2, 1, -0.1] });
    turned(m, [0, 0, 0], [[0, -9], [11.4, -9], [11.2, 0.3], [10.2, 0.9], [0, 0.9]], ROUGH, { sides: 12, flat: true });
  },
  (m) => { // a tree older than any people
    const bark = partCode(BARK, Y), clump = (x, y, z, r) => { // foliage: a lumpy mass of leaf, with sprays about its edge
      const at = [], N = 9, M = 14; for (let i = 0; i <= N; i++) { at.push([]); for (let j = 0; j < M; j++) { const th = i / N * PI, ph = j / M * TAU, q = r * (0.86 + 0.2 * sin(x + ph * 3 + i * 1.7) * sin(th * 4 + y) + rr(-0.05, 0.05)); at[i].push(m.v(x + q * sin(th) * cos(ph), y + q * 0.62 * cos(th), z + q * sin(th) * sin(ph), LEAF)); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) m.quad(at[i][j], at[i][(j + 1) % M], at[i + 1][(j + 1) % M], at[i + 1][j]);
      for (let k = 0; k < 14; k++) { const a = rnd() * TAU, e = rr(-0.5, 0.9); sprig(m, [x + r * 0.95 * cos(a) * cos(e), y + r * 0.62 * sin(e), z + r * 0.95 * sin(a) * cos(e)], 1.7, 6); }
    };
    m.tube([[0, -9, 0], [0, 0, 0], [0.5, 6, 0.2], [-0.4, 15, 0.5], [0.4, 25, -0.3], [0, 34, 0], [0.5, 45, 0.4]], (k) => [7.4, 5.8, 4, 3.3, 2.7, 1.7, 0.4][k], 18, true, () => bark);
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + rr(-0.15, 0.15); m.tube([[2.4 * cos(a), 5, 2.4 * sin(a)], [5.2 * cos(a), 1.6, 5.2 * sin(a)], [8.6 * cos(a + 0.1), -0.4, 8.6 * sin(a + 0.1)], [11 * cos(a + 0.2), -3, 11 * sin(a + 0.2)]], (i) => [1.5, 1.2, 0.7, 0.3][i], 9, true, () => bark); }
    for (let k = 0; k < 11; k++) {
      const a = k * 2.39996, y = 19 + k * 1.75, L = mix(15, 7, k / 10), x = L * cos(a), z = L * sin(a);
      m.tube([[0, y, 0], [x * 0.35, y + 2.2, z * 0.35], [x * 0.75, y + 3.6, z * 0.75], [x, y + 6, z]], (i) => [1.25, 0.95, 0.6, 0.2][i], 9, true, () => bark); clump(x, y + 6.4, z, mix(7.2, 5, k / 10));
    }
    clump(0, 47, 0, 8.5); clump(1, 53, 0, 4.6);
  },
  (m) => { // a sword as tall as a tower, standing where it fell
    const cs = cos(0.09), sn = sin(0.09), T = (x, y, z) => [x * cs + y * sn, y * cs - x * sn, z], prism = (rows, aux) => { // a blade, thick in the middle and sharp at its edges
      const v = rows.map(([w, t, y]) => [[-w, 0], [-w * 0.3, t], [w * 0.3, t], [w, 0], [w * 0.3, -t], [-w * 0.3, -t]].map(([x, z]) => T(x, y, z)));
      for (let i = 0; i < v.length - 1; i++) for (let j = 0; j < 6; j++) { const n = (j + 1) % 6; m.quad(...[v[i][j], v[i][n], v[i + 1][n], v[i + 1][j]].map((p) => m.v(...p, aux(i)))); }
    };
    prism([[2.5, 0.75, -10], [2.7, 0.8, 0], [2.75, 0.85, 12], [2.5, 0.8, 13.2], [2.9, 0.9, 15], [3.2, 1, 36]], () => IRON);
    for (const s of [-1, 1]) { const P = [[0, 36.6], [3.5, 36.9], [6.5, 37.8], [8.4, 39.8]].map(([x, y]) => T(s * x, y, 0)); m.tube(P, (i) => [1.35, 1.15, 0.9, 0.35][i], 9, true, () => -0.15); }
    m.tube([T(0, 36.6, 0), T(0, 42, 0), T(0, 47.6, 0)], (i) => [0.95, 1.05, 0.85][i], 10, true, () => -0.1); for (let i = 0; i < 9; i++) hoop(m, T(0, 38.4 + i * 1.05, 0), 1.08, 0.16, IRON, { n: 14 });
    turned(m, T(0, 47.4, 0), [[0, 0], [1.2, 0.3], [1.7, 1.7], [1.2, 3.1], [0, 3.5]], -0.2, { sides: 10 });
    for (let i = 0; i < 34; i++) { const a = rnd() * TAU, r = rr(3, 7.4), s = rr(0.5, 1.5); block(m, [r * cos(a), rr(-0.7, 0.3), r * sin(a)], [s, s * rr(0.6, 1.1), s * 0.8], tone(), { yaw: rnd() * 3, tilt: rr(-0.5, 0.5), roll: rr(-0.4, 0.4), bev: 0.12 }); } // the ground it broke
  },
];
export function meshLandmark(kind) { rseed(4700 + kind * 53); const m = new Mesh(); MADE[kind](m); return m; }
// the mast that marks an island chain: a ship's, stepped in a crib of logs, with a yard, a long banner and a place for the lamp
export function meshMast() {
  rseed(4900); const m = new Mesh();
  log(m, [0, -2, 0], [0, MAST - 1.4, 0], 0.4, Y, { part: POLE, sides: 10, taper: 0.45, rings: 6 });
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const y = 0.05 + k * 0.36, L = 1.35 - k * 0.12; log(m, k & 1 ? [s * 0.62, y, -L] : [-L, y, s * 0.62], k & 1 ? [s * 0.62, y, L] : [L, y, s * 0.62], 0.19, k & 1 ? Z : X, { part: BARK, sides: 8, rings: 3 }); }
  for (const [y, w] of [[MAST - 3.2, 2.6], [MAST - 12.6, 2.1]]) log(m, [-w, y, 0.42], [w, y, 0.42], 0.13, X, { part: POLE, sides: 7 });
  const row = (i) => { const t = i / 14, y = mix(MAST - 3.3, MAST - 12.5, t), w = mix(2.3, 1.8, t); return [-1, -0.4, 0.4, 1].map((u) => [u * w, y, 0.46 + 0.5 * sin(t * PI) * (1 - u * u * 0.5) + 0.08 * sin(t * 17 + u * 3)]); };
  for (const back of [0, 1]) { const V = Array.from({ length: 15 }, (_, i) => row(i).map(([x, y, z]) => m.v(x, y, z - back * 0.03, partCode(CLOTH, Y)))); for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const q = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]]; m.quad(...(back ? q.reverse() : q)); } }
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; m.tube([[0, MAST - 4, 0], [3.2 * cos(a), MAST * 0.4, 3.2 * sin(a)], [5.6 * cos(a), -1.5, 5.6 * sin(a)]], () => 0.03, 5, true, () => partCode(ROPE, Y)); }
  for (let y = 1.9; y < MAST - 4; y += 0.55) log(m, [-0.42, y, 0], [0.42, y, 0], 0.035, X, { part: POLE, sides: 5, rings: 2 }); // rungs
  return m;
}
export const PLACE_MESHES = [meshQuay, meshLamp, ...[0, 1, 2, 3, 4].map((k) => () => meshLight(k)), ...LANDMARKS.map((_, k) => () => meshLandmark(k)), meshMast];
// which meshes make up a place, and what each is made of
export const partsOf = (p) => (p.type === 'isles' ? [[12, ...QUAY_MAT], [1, ...LAMP_MAT]] : p.type === 'landmark' ? [[7 + p.kind, ...PLACE_MAT[p.kind]]] : [[0, ...QUAY_MAT], [1, ...LAMP_MAT], [2 + p.kind, ...PLACE_MAT[p.kind]]]);
