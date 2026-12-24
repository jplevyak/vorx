// ============================================================================
// masonry: building pieces in stone, steel, Solaris alloy, obsidian and heartwood, and the walls of dungeons
// ============================================================================
// They fill the same room as the wooden ones (buildingPieceD in buildings.js). The codes say what a part is made of: see materials 16 to 18 in wgsl.js
import { PI, TAU, Mesh, abs, cos, floor, max, rnd, round, rr, rseed, sin } from '../engine/math.js';
import { BARK, BOARD, DAUB, POLE, board, log, partCode } from './carpentry.js';
import { block, bolt, corrugated, gem, glyph, hoop, pipe, plate, rod, spin, turned } from './shapes.js';

export const MORTAR = -60 / 127, SLATE = -62 / 127, IRON = 0.95; // stone (16). Single blocks take -6 to -56, each a shade of its own
export const tone = () => -(6 + floor(rnd() * 51)) / 127;
export const BRONZE = 0.4, ROUGH = -0.12, DRY = -0.2, RUNE = -0.35, LEAF = -0.95, FOLIAGE = -1, WILT = -0.87, BLIGHT = -0.82, VEIL = 0.6, POTION = 0.7, GLOW = 1; // obsidian and heartwood (17)
export const PLATE = 0.1, STEEL = 0.31, COPPER = 0.5, CONCRETE = -0.12, DARK = -0.3, CELL = -0.38, CERAMIC = -0.42, AMBER = 0.85, SCREEN = 0.953, INLET = -0.9; // steel and alloy (18)
const X = 0, Y = 1, Z = 2, SLOPE = 3, PITCH = 0.4534;
const roofAt = (s, lift) => [1.56 - s * 1.52 + lift * 0.899, -1.54 + s * 3.12 + lift * 0.438]; // s: 0 at the ridge, 1 at the eave
const onRoof = (s, lift) => (a, b, t) => [a, ...roofAt(s + b / 3.47, lift + t)];

// courses of dressed blocks, the joints of each clear of those below
export function ashlar(m, x0, x1, y0, y1, T, { rows, len = 0.75, z = 0, yaw = 0, bev = 0.013, rough = 0.01 }) {
  const H = (y1 - y0) / rows, W = x1 - x0, n = max(1, round(W / len));
  for (let r = 0; r < rows; r++) {
    const cuts = [x0]; for (let i = 1; i <= n + (r & 1) - 1; i++) cuts.push(x0 + W * (i - (r & 1) / 2) / n + rr(-0.09, 0.09) * W / n); cuts.push(x1);
    for (let i = 0; i < cuts.length - 1; i++) block(m, spin([(cuts[i] + cuts[i + 1]) / 2, y0 + H * (r + 0.5), z], yaw), [(cuts[i + 1] - cuts[i]) / 2 - 0.006, H / 2 - 0.006, T / 2 + rr(-rough, rough)], tone(), { bev, yaw });
  }
  board(m, spin([(x0 + x1) / 2, (y0 + y1) / 2, z], yaw), [W / 2 - 0.02, (y1 - y0) / 2 - 0.02, T / 2 - 0.025], MORTAR, { yaw });
}
// overlapping courses of tiles down a roof; point: how far the lower edge comes to a point
function tiles(m, aux, { courses = 8, n = 9, th = 0.012, point = 0, lap = 0.6, jit = 0.02 } = {}) {
  const L = 3.5 / courses, W = 3.06 / n;
  for (let j = 0; j < courses; j++) for (let i = 0; i < n + (j & 1); i++) {
    const a = max(-1.53, -1.53 + (i - (j & 1) / 2) * W) + 0.004, b = -1.53 + Math.min(n, i + 1 - (j & 1) / 2) * W - 0.004, l = L * (1 + lap * 0.5) + rr(-jit, jit), k = (b - a) * 0.5 * Math.min(1, point * 2), y = l - L * point;
    const at = onRoof(j / courses * 0.985, 0.02), out = [[a, -0.02], [b, -0.02], [b, y], ...(point ? [[b - k, l], [a + k + 0.001, l]] : []), [a, y]];
    plate(m, out, th, (x, s, t) => at(x, s, t + max(0, s) * 0.11), typeof aux === 'function' ? aux() : aux);
  }
}
function rafters(m, aux, under, o = {}) {
  for (const x of [-1.36, 0, 1.36]) block(m, [x, ...roofAt(0.5, -0.13)], [0.06, 0.055, 1.68], aux, { tilt: PITCH, bev: 0.012 });
  board(m, [0, ...roofAt(0.5, -0.045)], [1.52, 0.04, 1.71], under, { tilt: PITCH, ...o });
}
// a hexagonal column of basalt
const column = (m, x, z, y0, y1, r) => turned(m, [x, y0, z], [[0, 0], [r, 0], [r, y1 - y0 - 0.03], [r * 0.82, y1 - y0], [0, y1 - y0]], rr(0, 0.1), { sides: 6, flat: true, phase: PI / 6 });
// a spray of leaves
export function sprig(m, c, s, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr(-0.4, 0.4), up = rr(0.2, 0.9), l = s * rr(0.7, 1.2), w = l * 0.26, dx = cos(a), dz = sin(a);
    plate(m, [[0, 0], [l * 0.4, -w], [l, 0], [l * 0.4, w]], 0.003, (u, v, t) => [c[0] + dx * u * cos(up) - dz * v - dx * t * sin(up), c[1] + u * sin(up) * (1 - u / l * 0.5) + t * cos(up), c[2] + dz * u * cos(up) + dx * v - dz * t * sin(up)], LEAF);
  }
}
const living = (m, pts, r, grain = Y, sides = 8) => { m.tube(pts, (k) => r * (1 - 0.35 * k / pts.length) * (1 + 0.08 * sin(k * 2.7)), sides, true, () => partCode(BARK, grain)); };

// walls of any size, so that dungeons can have them larger
const WALLS = {
  stone(m, W, H, T) { ashlar(m, -W / 2, W / 2, 0, H, T - 0.02, { rows: round(H / 0.43) }); },
  steel(m, W, H, T) {
    const w = W / 2, n = round(W / 1.5), b = (W - 0.14 * (n + 1)) / n, t = T / 2;
    for (const y of [0.08, H - 0.08]) block(m, [0, y, 0], [w - 0.005, 0.08, t], STEEL);
    for (let i = 0; i <= n; i++) block(m, [-w + 0.07 + i * (b + 0.14), H / 2, 0], [0.066, H / 2 - 0.006, t * 1.02], STEEL);
    for (let i = 0; i < n; i++) {
      const x0 = -w + 0.14 + i * (b + 0.14), x = x0 + b / 2;
      corrugated(m, x0, x0 + b, 1.08, H - 0.14, 0, 7, T * 0.34, 0.2);
      block(m, [x, 0.62, 0], [b / 2, 0.47, t * 0.62], PLATE, { bev: 0.012 }); block(m, [x, 1.12, 0], [b / 2, 0.05, t * 0.86], STEEL, { bev: 0.012 });
      for (const s of [-1, 1]) for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { // gussets, bolted on
        const px = x + u * b / 2, py = v ? H - 0.16 : 1.17; plate(m, [[0, 0], [-u * 0.2, 0], [0, v ? -0.2 : 0.2]], 0.014, (p, q, k) => [px + p, py + q, s * (t * 0.72 + k)], STEEL);
        bolt(m, [px - u * 0.05, py + (v ? -0.06 : 0.06), s * (t * 0.72 + 0.016)], [0, 0, s], 0.022, COPPER);
      }
    }
  },
  solaris(m, W, H, T) {
    const w = W / 2, t = T / 2, p = (x0, x1, y0, y1, k = 1) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [(x1 - x0) / 2 - 0.012, (y1 - y0) / 2 - 0.012, t * k], 0, { bev: 0.05 });
    for (const s of [-1, 1]) block(m, [s * (w - 0.1), H / 2, 0], [0.1, H / 2 - 0.004, t], 0.3, { bev: 0.05 });
    const n = round(W / 1.5), b = (W - 0.4) / n;
    for (let i = 0; i < n; i++) { const x = -w + 0.2 + i * b; p(x, x + b, 0, 0.62, 0.95); p(x, x + b, 0.7, i & 1 ? 2.36 : 1.7, 0.86); p(x, x + b, i & 1 ? 2.36 : 1.7, H, 0.86); }
    board(m, [0, 0.66, 0], [w - 0.19, 0.022, t * 0.8], GLOW); board(m, [0, H / 2, 0], [w - 0.15, H / 2 - 0.04, t * 0.55], DARK);
  },
  obsidian(m, W, H, T) {
    const n = round(W / 0.3), s = W / n, r = s / 1.732;
    for (let i = 0; i < n; i++) column(m, -W / 2 + (i + 0.5) * s, rr(-0.012, 0.012), 0, H - 0.02 - (i % 3) * 0.02, r);
    for (const y of [0.12, H - 0.17]) block(m, [0, y, 0], [W / 2 - 0.004, y < 1 ? 0.12 : 0.16, T / 2 + 0.016], 0.05, { bev: 0.03 });
    const k = round(W / 0.5); for (const f of [0, PI]) for (let i = 0; i < k; i++) glyph(m, [(i + 0.5 - k / 2) * 0.5, H - 0.17, (f ? -1 : 1) * (T / 2 + 0.016)], 0.085, f, RUNE, i + (f ? 3 : 0));
  },
  heartwood(m, W, H, T) {
    const n = round(W / 0.34), s = W / n;
    for (let i = 0; i < n; i++) log(m, [-W / 2 + (i + 0.5) * s, 0, rr(-0.01, 0.01)], [-W / 2 + (i + 0.5) * s + rr(-0.03, 0.03), H - rr(0, 0.05), rr(-0.01, 0.01)], s * 0.53, Y, { sides: 9, rings: 5, rough: 0.14, taper: i & 1 ? 0.14 : -0.1, bow: 0.008 });
    board(m, [0, H / 2, 0], [W / 2 - 0.06, H / 2 - 0.06, T * 0.16], partCode(DAUB, Y));
    for (const f of [-1, 1]) for (const [y, a] of [[0.75, 0.16], [H - 0.7, -0.2]]) { // a vine woven in and out, leaves where it comes forward
      const N = n * 2; living(m, Array.from({ length: N + 1 }, (_, k) => [-W / 2 + 0.05 + (W - 0.1) * k / N, y + a * sin(k * 0.8 + f), f * (T * 0.5 + 0.018 * cos(k * PI / 2))]), 0.036, X, 6);
      for (let i = 1; i < n; i += 3) { const k = i * 2; sprig(m, [-W / 2 + W * k / N, y + a * sin(k * 0.8 + f), f * (T * 0.5 + 0.03)], 0.13, 4); }
    }
    for (const f of [-1, 1]) for (const i of [2, n - 3]) turned(m, [-W / 2 + (i + 0.5) * s, H * 0.5 + f * 0.2, f * s * 0.44], [[0.055, 0], [0.05, 0.03], [0, 0.045]], RUNE, { sides: 8, dir: [0, 0, f], smooth: true }); // sap shining in a knot
  },
};
const jambs = (m, f) => { for (const s of [-1, 1]) f(s); };

const TIERS = {
  stone: {
    foundation(m) {
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const y = -1.8 + r * 0.42, a = (r + k) & 1 ? 1.5 : 1.16; ashlar(m, -a, a, y, y + 0.42, 0.34, { rows: 1, len: 1, z: 1.325, yaw: k * PI / 2, bev: 0.016 }); }
      flags(m, 0.06);
    },
    floor(m) { flags(m, 0.05); board(m, [0, -0.12, 0], [1.46, 0.03, 1.46], MORTAR); for (const x of [-1.2, 0, 1.2]) block(m, [x, -0.175, 0], [0.11, 0.045, 1.48], tone()); },
    doorway(m) {
      jambs(m, (s) => ashlar(m, s < 0 ? -1.5 : 0.625, s < 0 ? -0.625 : 1.5, 0, 2.36, 0.27, { rows: 6, len: 0.58 }));
      for (let i = -3; i <= 3; i++) block(m, [i * 0.43, 2.68, 0], [0.209, 0.315, i ? 0.135 : 0.155], tone(), { bev: 0.022, warp: (x, y, z) => [x + (abs(i) === 3 && x * i > 0 ? 0 : (i * 0.055 + (x > 0 ? 0.0275 : -0.0275)) * y / 0.315), y, z] }); // a flat arch, every joint leaning on the keystone
      board(m, [0, 2.68, 0], [1.46, 0.28, 0.1], MORTAR);
    },
    door(m) {
      for (let i = 0; i < 5; i++) block(m, [0.128 + i * 0.241, 1.17, 0], [0.118, 1.165, 0.04], partCode(BOARD, Y), { bev: 0.008 });
      for (const y of [0.4, 1.17, 1.94]) for (const s of [-1, 1]) { block(m, [0.56, y, s * 0.045], [0.54, 0.04, 0.012], IRON, { bev: 0.006 }); for (let i = 0; i < 5; i++) bolt(m, [0.128 + i * 0.235, y, s * 0.057], [0, 0, s], 0.018, IRON); }
      for (const s of [-1, 1]) hoop(m, [1.03, 1.36, s * 0.085], 0.075, 0.012, IRON, { dir: [0, 0, 1], n: 12 });
    },
    ramp(m) {
      for (let i = 0; i < 10; i++) {
        const z0 = -1.5, z1 = 1.5 - i * 0.3; jambs(m, (s) => { const n = max(1, round((z1 - z0) / 0.85)); for (let k = 0; k < n; k++) { const l = (z1 - z0) / n; block(m, [s * 1.33, i * 0.3 + 0.148, z0 + (k + 0.5) * l], [0.165, 0.144, l / 2 - 0.005], tone()); } });
        for (const s of [-1, 1]) block(m, [s * 0.58, i * 0.3 + 0.148, z1 - 0.2], [0.578, 0.144, 0.2], tone());
      }
      board(m, [0, 1.47, -1.42], [1.2, 1.46, 0.06], MORTAR);
    },
    roof(m) { rafters(m, partCode(POLE, SLOPE), partCode(BOARD, X)); tiles(m, () => SLATE, { courses: 9, n: 9, th: 0.011 }); for (let i = 0; i < 5; i++) block(m, [-1.224 + i * 0.612, 1.565, -1.5], [0.3, 0.035, 0.1], SLATE, { tilt: 0.1, bev: 0.02 }); },
    pillar(m) {
      for (const [y, h, r] of [[0.07, 0.07, 0.22], [0.18, 0.04, 0.195], [2.93, 0.07, 0.22], [2.82, 0.04, 0.195]]) block(m, [0, y, 0], [r, h, r], tone(), { bev: 0.02 });
      for (let i = 0; i < 4; i++) turned(m, [0, 0.22 + i * 0.64, 0], [[0.16, 0], [0.18, 0.015], [0.178, 0.625], [0.16, 0.64]], tone(), { sides: 8, flat: true, phase: PI / 8 });
    },
  },
  steel: {
    foundation(m) {
      block(m, [0, -1, 0], [1.44, 0.8, 1.44], CONCRETE, { bev: 0.04 });
      for (let k = 0; k < 4; k++) { for (const [y, h] of [[-0.12, 0.12], [-1.68, 0.1]]) block(m, spin([0, y, 1.45], k * PI / 2), [1.5, h, 0.05], STEEL, { yaw: k * PI / 2 }); block(m, spin([1.42, -0.95, 1.42], k * PI / 2), [0.085, 0.72, 0.085], STEEL); for (const x of [-1.1, -0.37, 0.37, 1.1]) bolt(m, spin([x, -0.13, 1.5], k * PI / 2), spin([0, 0, 1], k * PI / 2), 0.032, COPPER); }
      deck(m, 0.02);
    },
    floor(m) { deck(m, 0.02); for (const x of [-1.3, 0, 1.3]) { block(m, [x, -0.14, 0], [0.018, 0.09, 1.47], STEEL, { bev: 0.004 }); for (const y of [-0.05, -0.225]) block(m, [x, y, 0], [0.075, 0.014, 1.47], STEEL, { bev: 0.004 }); } },
    doorway(m) {
      jambs(m, (s) => { block(m, [s * 1.06, 1.5, 0], [0.435, 1.495, 0.1], PLATE, { bev: 0.012 }); for (const x of [0.69, 1.43]) block(m, [s * x, 1.5, 0], [0.066, 1.497, 0.145], STEEL); for (const z of [-1, 1]) for (const y of [0.3, 1.1, 1.9]) bolt(m, [s * 0.69, y, z * 0.145], [0, 0, z], 0.024, COPPER); });
      block(m, [0, 2.68, 0], [0.63, 0.315, 0.11], PLATE, { bev: 0.012 }); block(m, [0, 2.42, 0], [0.63, 0.06, 0.15], STEEL); block(m, [0, 2.92, 0], [1.49, 0.075, 0.148], STEEL);
      for (const z of [-1, 1]) { block(m, [0, 2.68, z * 0.13], [0.16, 0.05, 0.03], STEEL, { bev: 0.012 }); board(m, [0, 2.665, z * 0.16], [0.13, 0.022, 0.006], AMBER); }
    },
    door(m) {
      block(m, [0.61, 1.17, 0], [0.6, 1.16, 0.035], PLATE, { bev: 0.015 });
      for (const s of [-1, 1]) {
        for (const x of [0.06, 1.16]) block(m, [x, 1.17, s * 0.045], [0.045, 1.14, 0.02], STEEL, { bev: 0.008 }); for (const y of [0.06, 0.78, 2.28]) block(m, [0.61, y, s * 0.045], [0.52, 0.045, 0.02], STEEL, { bev: 0.008 });
        hoop(m, [0.61, 1.2, s * 0.1], 0.2, 0.016, COPPER, { dir: [0, 0, 1], n: 16 }); for (let k = 0; k < 3; k++) rod(m, [0.61 - 0.19 * cos(k * PI / 3), 1.2 - 0.19 * sin(k * PI / 3), s * 0.1], [0.61 + 0.19 * cos(k * PI / 3), 1.2 + 0.19 * sin(k * PI / 3), s * 0.1], 0.012, COPPER, { sides: 6 }); rod(m, [0.61, 1.2, s * 0.03], [0.61, 1.2, s * 0.12], 0.035, STEEL);
        hoop(m, [0.61, 1.82, s * 0.04], 0.15, 0.022, STEEL, { dir: [0, 0, 1], n: 16 }); turned(m, [0.61, 1.82, s * 0.034], [[0.145, 0], [0, 0.006]], AMBER, { sides: 14, dir: [0, 0, s] });
      }
      for (const y of [0.35, 1.99]) rod(m, [0.02, y - 0.1, 0], [0.02, y + 0.1, 0], 0.05, COPPER);
    },
    ramp(m) {
      for (const s of [-1, 1]) { block(m, [s * 1.42, 1.42, 0.02], [0.03, 0.14, 2.06], STEEL, { tilt: PI / 4, bev: 0.01 }); block(m, [s * 1.42, 1.43, -1.42], [0.05, 1.42, 0.05], STEEL); pipe(m, [[s * 1.42, 0.02, 0.9], [s * 1.42, 1.5, -1.38]], 0.025, STEEL, 6, 1); }
      for (let i = 0; i < 10; i++) { const y = (i + 1) * 0.297, z = 1.35 - i * 0.3; block(m, [0, y - 0.02, z], [1.4, 0.02, 0.155], PLATE, { bev: 0.006 }); block(m, [0, y - 0.05, z + 0.145], [1.4, 0.05, 0.012], COPPER, { bev: 0.004 }); }
    },
    roof(m) {
      rafters(m, STEEL, DARK); board(m, [0, ...roofAt(0.5, 0.02)], [1.53, 0.02, 1.74], 0.2, { tilt: PITCH });
      for (let i = 0; i < 7; i++) block(m, [-1.5 + i * 0.5, ...roofAt(0.5, 0.05)], [0.018, 0.035, 1.74], STEEL, { tilt: PITCH, bev: 0.006 }); block(m, [0, 1.585, -1.49], [1.53, 0.03, 0.12], STEEL, { tilt: 0.15 });
      for (const s of [0.12, 0.5, 0.88]) for (let i = 0; i < 6; i++) bolt(m, [-1.25 + i * 0.5, ...roofAt(s, 0.04)], [0, 0.899, 0.438], 0.022, COPPER);
    },
    pillar(m) {
      block(m, [0, 1.5, 0], [0.022, 1.46, 0.15], STEEL, { bev: 0.005 }); for (const z of [-1, 1]) block(m, [0, 1.5, z * 0.155], [0.16, 1.46, 0.022], STEEL, { bev: 0.006 });
      for (const y of [0.025, 2.975]) block(m, [0, y, 0], [0.22, 0.025, 0.22], STEEL, { bev: 0.008 }); for (const y of [0.9, 2.1]) for (const s of [-1, 1]) block(m, [s * 0.08, y, 0], [0.065, 0.012, 0.135], STEEL, { bev: 0.003 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(m, [a * 0.18, 0.05, b * 0.18], [0, 1, 0], 0.026, COPPER);
    },
  },
  solaris: {
    foundation(m) {
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) block(m, spin([s * 0.75, -1.05, 1.35], k * PI / 2), [0.735, 0.74, 0.14], 0, { yaw: k * PI / 2, bev: 0.05 });
      board(m, [0, -0.25, 0], [1.47, 0.03, 1.47], GLOW); board(m, [0, -1, 0], [1.4, 0.8, 1.4], DARK); pads(m);
    },
    floor(m) { pads(m); board(m, [0, -0.13, 0], [1.46, 0.03, 1.46], DARK); block(m, [0, -0.19, 0], [1.2, 0.03, 1.2], 0.3, { bev: 0.02 }); },
    doorway(m) {
      jambs(m, (s) => { block(m, [s * 1.07, 1.5, 0], [0.42, 1.494, 0.13], 0, { bev: 0.05 }); block(m, [s * 0.66, 1.18, 0], [0.034, 1.18, 0.15], 0.3, { bev: 0.015 }); for (const z of [-1, 1]) board(m, [s * 0.75, 1.25, z * 0.128], [0.012, 1.05, 0.006], GLOW); });
      block(m, [0, 2.68, 0], [0.64, 0.31, 0.13], 0, { bev: 0.05 }); for (const z of [-1, 1]) board(m, [0, 2.46, z * 0.128], [0.5, 0.012, 0.006], GLOW);
    },
    door(m) {
      for (const [x, w] of [[0.31, 0.295], [0.91, 0.295]]) block(m, [x, 1.17, 0], [w, 1.16, 0.045], 0, { bev: 0.03 }); board(m, [0.61, 1.17, 0], [0.01, 1.12, 0.035], GLOW);
      for (const s of [-1, 1]) { block(m, [0.61, 1.17, s * 0.05], [0.12, 0.2, 0.014], 0.3, { bev: 0.02 }); turned(m, [0.61, 1.17, s * 0.062], [[0.06, 0], [0.05, 0.01], [0, 0.01]], GLOW, { sides: 6, dir: [0, 0, s] }); }
    },
    ramp(m) {
      for (const s of [-1, 1]) block(m, [s * 1.4, 1.33, -0.07], [0.08, 0.16, 2.0], 0, { tilt: PI / 4, bev: 0.04 }); block(m, [0, 0.72, -1.36], [1.2, 0.72, 0.1], 0.2, { bev: 0.04 });
      for (let i = 0; i < 10; i++) { const y = (i + 1) * 0.297, z = 1.35 - i * 0.3; block(m, [0, y - 0.04, z], [1.42, 0.04, 0.155], 0, { bev: 0.02 }); board(m, [0, y - 0.04, z + 0.152], [1.3, 0.01, 0.008], GLOW); }
    },
    roof(m) {
      rafters(m, 0.3, DARK); block(m, [0, ...roofAt(0.5, 0.01)], [1.53, 0.03, 1.74], 0, { tilt: PITCH, bev: 0.02 });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) block(m, [-1 + i, ...roofAt(0.18 + j * 0.32, 0.05)], [0.475, 0.016, 0.53], CELL, { tilt: PITCH, bev: 0.01 }); block(m, [0, 1.585, -1.49], [1.53, 0.035, 0.1], 0, { bev: 0.03 });
    },
    pillar(m) { turned(m, [0, 0, 0], [[0, 0], [0.22, 0], [0.22, 0.14], [0.15, 0.24], [0.14, 1.4], [0.115, 1.42], [0.115, 1.48], [0.14, 1.5], [0.15, 2.76], [0.22, 2.86], [0.22, 3], [0, 3]], (k) => (k === 5 ? GLOW : k < 3 || k > 8 ? 0.3 : 0), { sides: 12 }); },
  },
  obsidian: {
    foundation(m) {
      for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const [x, , z] = spin([-1.34 + i * 0.3, 0, 1.335], k * PI / 2); column(m, x, z, -1.8, -0.18, 0.172); }
      board(m, [0, -1, 0], [1.3, 0.8, 1.3], 0); slab(m);
    },
    floor(m) { slab(m); for (const x of [-1.2, 1.2]) block(m, [x, -0.2, 0], [0.12, 0.04, 1.47], 0.05); },
    doorway(m) {
      jambs(m, (s) => { for (let i = 0; i < 3; i++) column(m, s * (0.79 + i * 0.28), 0, 0, 2.4, 0.163); block(m, [s * 1.06, 0.12, 0], [0.435, 0.12, 0.155], 0.05, { bev: 0.03 }); for (const f of [0, PI]) for (let i = 0; i < 3; i++) glyph(m, [s * 0.79, 0.75 + i * 0.5, (f ? -1 : 1) * 0.145], 0.09, f, RUNE, i + (s > 0 ? 2 : 0)); });
      block(m, [0, 2.69, 0], [1.494, 0.3, 0.152], 0.05, { bev: 0.04 }); for (const s of [-1, 1]) { gem(m, [0, 2.7, s * 0.14], 0.11, 0.17, GLOW); for (const x of [-1.1, -0.65, 0.65, 1.1]) glyph(m, [x, 2.7, s * 0.152], 0.11, s > 0 ? 0 : PI, RUNE, floor(x * 4 + 9)); }
    },
    door(m) {
      block(m, [0.61, 1.17, 0], [0.6, 1.16, 0.05], 0, { bev: 0.03 });
      for (const s of [-1, 1]) { for (const y of [0.34, 2.0]) block(m, [0.61, y, s * 0.052], [0.58, 0.05, 0.012], BRONZE, { bev: 0.006 }); hoop(m, [0.61, 1.17, s * 0.055], 0.36, 0.018, BRONZE, { dir: [0, 0, 1], n: 20 }); for (let i = 0; i < 4; i++) glyph(m, [0.61 + 0.24 * cos(i * PI / 2 + 0.78), 1.17 + 0.24 * sin(i * PI / 2 + 0.78), s * 0.052], 0.065, s > 0 ? 0 : PI, RUNE, i); gem(m, [0.61, 1.17, s * 0.06], 0.06, 0.09, GLOW, { sides: 5 }); }
    },
    ramp(m) {
      for (let i = 0; i < 10; i++) { const y = (i + 1) * 0.297, z = 1.35 - i * 0.3; block(m, [0, y - 0.09, z - 0.02], [1.48, 0.09, 0.17], 0.04, { bev: 0.025 }); if (i) for (const s of [-1, 1]) column(m, s * 1.3, z, 0, y - 0.15, 0.172); for (const x of [-0.9, 0.9]) if (i & 1) board(m, [x, y - 0.08, z + 0.152], [0.2, 0.01, 0.006], RUNE); }
      for (let i = 0; i < 8; i++) column(m, -1.0 + i * 0.29, -1.34, 0, 2.8, 0.165);
    },
    roof(m) { rafters(m, 0.05, 0.1); tiles(m, () => rr(0, 0.1), { courses: 7, n: 8, th: 0.014, point: 0.5 }); block(m, [0, 1.565, -1.49], [1.53, 0.045, 0.1], 0.05, { bev: 0.03 }); for (const x of [-1.2, 0, 1.2]) gem(m, [x, 1.66, -1.49], 0.05, 0.12, RUNE, { sides: 5 }); },
    pillar(m) {
      for (const y of [0.09, 2.91]) block(m, [0, y, 0], [0.22, 0.09, 0.22], 0.05, { bev: 0.035 });
      turned(m, [0, 0.16, 0], [[0.19, 0], [0.16, 0.16], [0.145, 1.1], [0.175, 1.15], [0.175, 1.5], [0.145, 1.55], [0.16, 2.5], [0.19, 2.68]], 0, { sides: 6, flat: true }); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; glyph(m, [0.154 * sin(a), 1.485, 0.154 * cos(a)], 0.075, a, RUNE, i); }
    },
  },
  heartwood: {
    foundation(m) {
      board(m, [0, -0.95, 0], [1.28, 0.82, 1.28], partCode(DAUB, X));
      for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const a = spin([-1.32 + i * 0.36, -1.82, 1.33], k * PI / 2), b = spin([-1.32 + i * 0.36 + rr(-0.05, 0.05), -0.1, 1.33], k * PI / 2); log(m, a, b, 0.175, Y, { sides: 7, rings: 3, rough: 0.16, taper: 0.1 }); }
      for (let k = 0; k < 4; k++) { const f = (p) => spin(p, k * PI / 2); living(m, [[-1.45, -0.2, 1.46], [-0.7, -0.75, 1.52], [0.1, -0.8, 1.5], [0.7, -1.3, 1.53], [1.1, -1.85, 1.5]].map(f), 0.07, X); sprig(m, f([-0.7, -0.68, 1.54]), 0.16, 5); }
      grown(m);
    },
    floor(m) { grown(m); for (const x of [-1.15, 0, 1.15]) log(m, [x, -0.19, -1.46], [x, -0.19, 1.46], 0.1, Z, { sides: 8, rough: 0.14, bow: 0.01 }); },
    doorway(m) {
      jambs(m, (s) => { for (let i = 0; i < 3; i++) log(m, [s * (0.79 + i * 0.28), 0, 0], [s * (0.79 + i * 0.28), 2.95 - i * 0.02, 0], 0.155, Y, { sides: 9, rings: 5, rough: 0.14 }); board(m, [s * 1.06, 1.45, 0], [0.4, 1.4, 0.05], partCode(DAUB, Y)); for (const f of [-1, 1]) { living(m, [[s * 0.8, 0.05, f * 0.15], [s * 0.72, 1.2, f * 0.17], [s * 0.74, 2.1, f * 0.16], [s * 0.45, 2.5, f * 0.15], [0, 2.62, f * 0.14]], 0.06); sprig(m, [s * 0.72, 2.2, f * 0.19], 0.17, 5); } });
      for (const y of [2.49, 2.82]) log(m, [-0.7, y, 0], [0.7, y, 0], 0.16, X, { sides: 9, rough: 0.12 }); for (const f of [-1, 1]) { turned(m, [0, 2.66, f * 0.15], [[0.09, 0], [0.08, 0.03], [0, 0.05]], RUNE, { sides: 9, dir: [0, 0, f], smooth: true }); sprig(m, [0, 2.8, f * 0.17], 0.15, 5); }
    },
    door(m) {
      for (let i = 0; i < 4; i++) block(m, [0.158 + i * 0.301, 1.17, 0], [0.146, 1.16, 0.036], partCode(BOARD, Y), { bev: 0.012 }); board(m, [0.61, 1.17, 0], [0.58, 1.12, 0.016], RUNE);
      for (const s of [-1, 1]) { living(m, [[0.03, 0.2, s * 0.05], [0.5, 0.45, s * 0.06], [0.95, 1.05, s * 0.06], [0.8, 1.6, s * 0.06], [0.3, 1.95, s * 0.05], [0.03, 2.1, s * 0.05]], 0.04); sprig(m, [0.9, 1.4, s * 0.08], 0.11, 4); hoop(m, [1.06, 1.12, s * 0.08], 0.07, 0.014, partCode(POLE, Y), { dir: [0, 0, 1], n: 10 }); }
    },
    ramp(m) {
      for (const x of [-1.2, 1.2]) { log(m, [x, -0.12, 1.45], [x, 2.7, -1.37], 0.15, SLOPE, { rings: 6, rough: 0.14, bow: 0.02 }); living(m, [[x, 0, -1.3], [x * 1.08, 0.9, -1.1], [x, 1.7, -0.6]], 0.09); sprig(m, [x * 1.1, 0.95, -1.05], 0.2, 5); }
      for (let i = 0; i < 10; i++) { const y = (i + 1) * 0.297, z = 1.35 - i * 0.3; block(m, [rr(-0.02, 0.02), y - 0.035, z], [1.46, 0.035, 0.165], partCode(BOARD, X), { bev: 0.02, yaw: rr(-0.01, 0.01) }); log(m, [-1.4, y - 0.1, z], [1.4, y - 0.1, z], 0.06, X, { sides: 6, rings: 3 }); }
    },
    roof(m) { rafters(m, partCode(BARK, SLOPE), partCode(BOARD, X)); tiles(m, () => LEAF, { courses: 8, n: 9, th: 0.006, point: 0.85, lap: 1.1, jit: 0.05 }); log(m, [-1.54, 1.57, -1.5], [1.54, 1.57, -1.5], 0.08, X, { sides: 8, rough: 0.16 }); for (const x of [-1, 0.1, 1.1]) sprig(m, [x, 1.62, -1.49], 0.2, 5); },
    pillar(m) {
      log(m, [0, 0, 0], [0, 3, 0], 0.15, Y, { sides: 10, rings: 7, rough: 0.14, taper: 0.05 }); for (const o of [0, PI]) living(m, Array.from({ length: 13 }, (_, i) => [0.165 * cos(i * 0.6 + o), i * 0.245 + 0.02, 0.165 * sin(i * 0.6 + o)]), 0.045, Y, 6);
      for (const [a, y] of [[0.4, 1.1], [2.6, 1.9], [4.6, 2.6]]) sprig(m, [0.18 * cos(a), y, 0.18 * sin(a)], 0.16, 5);
    },
  },
};
// what is underfoot, in each
function flags(m, h) { const c = [-1.5, -0.62, 0.45, 1.5]; for (let j = 0; j < 3; j++) { const o = rr(-0.16, 0.16); for (let i = 0; i < 3; i++) { const a = c[i] + (i ? o : 0), b = c[i + 1] + (i < 2 ? o : 0); block(m, [(a + b) / 2, -h + rr(-0.004, 0.004), -1 + j], [(b - a) / 2 - 0.006, h, 0.494], tone(), { bev: 0.02 }); } } }
function deck(m, h) { for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) { block(m, [x, -h, z], [0.742, h, 0.742], PLATE, { bev: 0.01 }); for (let k = 0; k < 4; k++) bolt(m, [x + (k & 1 ? 0.66 : -0.66), -0.002, z + (k & 2 ? 0.66 : -0.66)], [0, 1, 0], 0.02, COPPER); } }
function pads(m) { for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) block(m, [x, -0.05, z], [0.735, 0.05, 0.735], 0, { bev: 0.025 }); board(m, [0, -0.06, 0], [1.46, 0.035, 1.46], GLOW); }
function slab(m) {
  for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) block(m, [x, -0.09, z], [0.744, 0.09, 0.744], rr(0, 0.1), { bev: 0.025 });
  for (let k = 0; k < 4; k++) { board(m, spin([0, 0, 0.8], k * PI / 2), [0.8, 0.004, 0.014], RUNE, { yaw: k * PI / 2 }); board(m, spin([0, 0, 0.5], k * PI / 2 + PI / 4), [0.5, 0.004, 0.01], RUNE, { yaw: k * PI / 2 + PI / 4 }); }
}
function grown(m) { for (let i = 0; i < 9; i++) block(m, [rr(-0.01, 0.01), -0.045, -1.333 + i * 0.3333], [1.485, 0.045, 0.158], partCode(BOARD, X), { bev: 0.02, yaw: rr(-0.006, 0.006) }); board(m, [0, -0.06, 0], [1.46, 0.02, 1.46], RUNE); }

const DUNGEON = { wall: (k) => (m) => WALLS[k](m, 4, 3.4, 0.6), pillar: (k) => TIERS[k].pillar };
export const isMasonry = (type) => { const [k, ...p] = type.split('_'), q = p.join('_'); return !!TIERS[k] && (q === 'wall' || q in TIERS[k]); };
// type: the material, then the piece, as in stone_wall; or a wall for a dungeon of that material
export function meshMasonry(type) {
  const [k, p] = type.split('_'), m = new Mesh(); rseed(300 + Object.keys(TIERS).indexOf(k) * 41 + p.length * 7);
  if (p === 'wall') WALLS[k](m, 3, 3, 0.28); else TIERS[k][p](m);
  return m;
}
export function meshDungeon(k, part) { const m = new Mesh(); rseed(700 + Object.keys(TIERS).indexOf(k)); DUNGEON[part](k)(m); return m; }
