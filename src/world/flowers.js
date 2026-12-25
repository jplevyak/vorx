// ============================================================================
// flowers: what blooms where, how common it is, and how each is built
// ============================================================================
import { Mesh, PI, TAU, abs, cos, hypot, max, min, mix, pow, rr, rseed, sin } from '../engine/math.js';
import { buildingPieceD } from '../game/buildings.js';
import { BOATS } from '../game/boats.js';
import { trunkOf } from './trunks.js';

export const RARITY = { common: 12, uncommon: 4, rare: 0.9 };
const PL = 'plains', FO = 'forest', MT = 'mountains', CO = 'coast';
// home: the region ('isles' is the starting archipelago, tier 0); tiers: its rings; sub: kinds of country there
// drift: how many grow together, over spread metres. on: climbs or sits on these trees instead of growing in the ground
// tints: its colours; throat: at the foot of the petals; eye: the middle; glow: how it shines at night
export const FLOWERS = [
  // --- the starting islands: tropical
  { id: 'moth_orchid', name: 'Moth Orchid', home: 'isles', tiers: [0], sub: [FO, MT, PL, CO], rarity: 'common', form: 'orchid', drift: [2, 5], spread: 1.6, tints: ['#f6eef4', '#f2a6cf', '#c8388f'], throat: '#f7d36a', eye: '#b3124f' },
  { id: 'hibiscus', name: 'Hibiscus', home: 'isles', tiers: [0], sub: [FO, MT, PL], rarity: 'common', form: 'hibiscus', drift: [1, 3], spread: 2.4, tints: ['#e02418', '#ff7a5c', '#ffc928'], throat: '#7d0a1c', eye: '#ffd84a' },
  { id: 'beach_lily', name: 'Beach Spider Lily', home: 'isles', tiers: [0], sub: [CO, PL], rarity: 'uncommon', form: 'spider', drift: [3, 7], spread: 1.8, tints: ['#fbfbf4', '#f4f7ee', '#fbf3e6'], throat: '#d9ecc4', eye: '#f0b429' },
  { id: 'blue_vanda', name: 'Blue Vanda', home: 'isles', tiers: [0], sub: [FO, MT, PL, CO], rarity: 'uncommon', form: 'vanda', on: ['palms', 'fanPalms'], tints: ['#5a48d8', '#7d5ce6', '#3f5fe0'], throat: '#d8d0ff', eye: '#3a0f78' },
  { id: 'bougainvillea', name: 'Bougainvillea', home: 'isles', tiers: [0], sub: [FO, MT, PL, CO], rarity: 'uncommon', form: 'bougainvillea', on: ['palms', 'fanPalms'], tints: ['#e0188a', '#f2431f', '#b026c9'], throat: '#f7a6cf', eye: '#fff6d8' },
  { id: 'ghost_orchid', name: 'Ghost Orchid', home: 'isles', tiers: [0], sub: [FO, MT, PL, CO], rarity: 'rare', form: 'ghost', on: ['palms', 'fanPalms'], tints: ['#eef7ea', '#e6f5f0', '#f6fbef'], throat: '#b9dfae', eye: '#8fc98a', glow: 0.12 },
  // --- north, the Iron Dominion: moor and alpine
  { id: 'calluna', name: 'Calluna Heather', home: 'north', tiers: [1, 2, 3], sub: [PL, MT, FO], rarity: 'common', form: 'heather', drift: [12, 26], spread: 4.6, far: 110, tints: ['#a24ab0', '#c56aa8', '#8a3f9e'], throat: '#6a2a70', eye: '#f0d8e8' },
  { id: 'crocus', name: 'Crocus', home: 'north', tiers: [1, 2], sub: [PL, FO, CO], rarity: 'uncommon', form: 'crocus', drift: [7, 15], spread: 1.7, tints: ['#7a3fd0', '#f2b21c', '#efe8f8'], throat: '#e6d8ff', eye: '#ff8a12' },
  { id: 'snowdrop', name: 'Snowdrop', home: 'north', tiers: [1, 2, 3], sub: [FO, MT], rarity: 'uncommon', form: 'snowdrop', drift: [7, 14], spread: 1.5, tints: ['#f8fbf8', '#f2f8f4', '#fafcf6'], throat: '#cfe6c4', eye: '#5f9e4a' },
  { id: 'edelweiss', name: 'Edelweiss', home: 'north', tiers: [2, 3], sub: [MT], rarity: 'rare', form: 'edelweiss', drift: [2, 4], spread: 0.9, tints: ['#f2f3ea', '#eef0e4', '#f6f4ea'], throat: '#d8dcc6', eye: '#d8b83a' },
  { id: 'fission_lily', name: 'Fission Lily', home: 'north', tiers: [3], sub: [PL, FO, MT], rarity: 'rare', form: 'lily', drift: [1, 3], spread: 1.2, tints: ['#7dff5a', '#b4ff4a', '#58f08a'], throat: '#f4ffd0', eye: '#e8ff60', glow: 1 },
  // --- south, the Solaris Lattice: desert after rain
  { id: 'desert_poppy', name: 'Desert Poppy', home: 'south', tiers: [1, 2, 3], sub: [PL, CO, FO], rarity: 'common', form: 'poppy', drift: [8, 18], spread: 3.6, tints: ['#ff9a14', '#ffc21e', '#ff7a1e'], throat: '#e04a08', eye: '#ffe27a' },
  { id: 'wild_tulip', name: 'Wild Tulip', home: 'south', tiers: [1, 2], sub: [PL, FO], rarity: 'uncommon', form: 'tulip', drift: [4, 10], spread: 1.8, tints: ['#d81a1a', '#f7c41c', '#f07a98'], throat: '#f6e08a', eye: '#1c1420' },
  { id: 'desert_rose', name: 'Desert Rose', home: 'south', tiers: [1, 2, 3], sub: [PL, MT, CO], rarity: 'uncommon', form: 'adenium', drift: [1, 2], spread: 2.2, tints: ['#f0417c', '#fa86ab', '#d81f52'], throat: '#fff2ea', eye: '#ffd98a' },
  { id: 'sun_lily', name: 'Sun Lily', home: 'south', tiers: [2, 3], sub: [PL, FO, MT], rarity: 'rare', form: 'lily', drift: [1, 3], spread: 1.2, tints: ['#ffd24a', '#ffe9a0', '#ffb62e'], throat: '#fff8d8', eye: '#ff8a1a', glow: 0.7 },
  // --- west, the Obsidian Conclave: ash and dark woods
  { id: 'red_spider_lily', name: 'Red Spider Lily', home: 'west', tiers: [1, 2, 3], sub: [PL, FO, CO, MT], rarity: 'common', form: 'lycoris', drift: [6, 14], spread: 2.6, tints: ['#e0101c', '#f02a1a', '#c40a2c'], throat: '#8a0414', eye: '#ffb0a0' },
  { id: 'black_rose', name: 'Black Rose', home: 'west', tiers: [1, 2, 3], sub: [FO, PL], rarity: 'uncommon', form: 'rose', drift: [1, 3], spread: 2.4, tints: ['#3a0614', '#2a0620', '#4c0a12'], throat: '#12020a', eye: '#c08a2a' },
  { id: 'moonflower', name: 'Moonflower Vine', home: 'west', tiers: [1, 2, 3], sub: [FO, MT, PL], rarity: 'uncommon', form: 'moonflower', on: ['pines', 'oaks'], tints: ['#d9d6ff', '#e8e2ff', '#c4d2ff'], throat: '#9a86e0', eye: '#fff4c0', glow: 0.35 },
  { id: 'ember_lily', name: 'Ember Lily', home: 'west', tiers: [2, 3], sub: [PL, MT, FO], rarity: 'rare', form: 'lily', drift: [1, 3], spread: 1.2, tints: ['#ff5a14', '#ff3a1e', '#ff8a1e'], throat: '#ffd060', eye: '#2a0806', glow: 0.8 },
  // --- east, the Verdant Communion: woodland and meadow
  { id: 'bluebell', name: 'Bluebell', home: 'east', tiers: [1, 2], sub: [FO], rarity: 'common', form: 'bluebell', drift: [12, 26], spread: 4.2, tints: ['#4a50d8', '#6a5ae0', '#3f66d0'], throat: '#8a90f0', eye: '#e8e6c0' },
  { id: 'daffodil', name: 'Daffodil', home: 'east', tiers: [1, 2, 3], sub: [PL, CO, MT], rarity: 'common', form: 'daffodil', drift: [7, 16], spread: 3, tints: ['#ffdc24', '#fff4c8', '#ffe95a'], throat: '#ffe24a', eye: '#ff9410' },
  { id: 'wild_rose', name: 'Wild Rose', home: 'east', tiers: [1, 2, 3], sub: [PL, FO, MT], rarity: 'uncommon', form: 'rose', drift: [1, 4], spread: 2.8, tints: ['#f283a8', '#fbf1ea', '#d0142c'], throat: '#f8d8b0', eye: '#f2c230' },
  { id: 'climbing_rose', name: 'Climbing Rose', home: 'east', tiers: [1, 2, 3], sub: [PL, FO, MT, CO], rarity: 'common', form: 'climbing_rose', on: ['oaks'], tints: ['#f7a4b8', '#fdf3e4', '#e03048'], throat: '#f8d8b0', eye: '#f2c230' },
  { id: 'wisteria', name: 'Wisteria', home: 'east', tiers: [2, 3], sub: [PL, FO, MT, CO], rarity: 'uncommon', form: 'wisteria', on: ['oaks'], tints: ['#9a7ae8', '#c6a6f4', '#e6dcfa'], throat: '#f0e6ff', eye: '#f6e27a' },
  { id: 'star_lotus', name: 'Star Lotus', home: 'east', tiers: [3], sub: [PL, FO, MT, CO], rarity: 'rare', form: 'lotus', drift: [1, 3], spread: 1.4, tints: ['#58f0e0', '#8ab8ff', '#b08aff'], throat: '#f4fffc', eye: '#fff0a0', glow: 1 },
  // --- the war zones: what comes up in broken ground
  { id: 'field_poppy', name: 'Field Poppy', home: 'warzone', tiers: [1, 2, 3], sub: [PL, FO, CO, MT], rarity: 'common', form: 'poppy', drift: [9, 20], spread: 4.2, tints: ['#e01410', '#f0301a', '#c40c14'], throat: '#180608', eye: '#141014' },
  { id: 'peace_lily', name: 'Truce Lily', home: 'warzone', tiers: [1, 2, 3], sub: [PL, FO, CO, MT], rarity: 'rare', form: 'lily', drift: [1, 2], spread: 0.9, tints: ['#fdfdf8', '#f8f6ff', '#fffaf0'], throat: '#d8f0c8', eye: '#ffb020' },
];
// one mesh for each kind, or for each kind and tree it can climb: host = 'oaks0', 'palms0'...
export const FLOWER_MESHES = FLOWERS.flatMap((f, k) => (f.on && !['vanda', 'ghost'].includes(f.form)
  ? f.on.flatMap((t) => (t === 'oaks' ? [0, 1] : t === 'pines' ? [2] : [0]).map((v) => ({ k, host: t, v })))
  : [{ k, host: null, v: 0 }]));
export const meshIndex = (k, host, v) => FLOWER_MESHES.findIndex((m) => m.k === k && (m.host === null || (m.host === host && m.v === v)));

// those that grow at a place, with the weight of each
// how likely a patch of ground is to have any: where only a rare flower could grow, there is mostly nothing
export const bloomOdds = (list) => 0.8 * min(1, list.reduce((n, e) => n + e.w, 0) / RARITY.common);
const regionOf = (card) => (card.ring === 0 ? 'isles' : card.dominant);
export function bloomsAt(card, sub, climbing = false) {
  const home = regionOf(card), out = [];
  FLOWERS.forEach((f, k) => { if (f.home === home && !!f.on === climbing && f.tiers.includes(card.ring) && f.sub.includes(sub)) out.push({ k, w: RARITY[f.rarity] }); });
  return out;
}
export function pickBloom(list, r) {
  let t = r * list.reduce((n, e) => n + e.w, 0);
  for (const e of list) if ((t -= e.w) < 0) return e.k;
  return list.length ? list[list.length - 1].k : -1;
}
export const FLOWER_FAR = 75; // metres, unless it says otherwise
export const seedOf = (k, r) => (k + 0.03 + 0.94 * r) / FLOWERS.length; // the instance's seed says its kind and colour

// hides flowers under anything built; live: 0 once the tree it grew on is gone. Returns whether any changed
export function clearFlowers(list, buildings) {
  let changed = false;
  for (let i = 0; i < list.n; i++) {
    const o = i * 12, d = list.data, x = d[o], y = d[o + 1] + 0.2, z = d[o + 2];
    const s = list.live[i] && !buildings.some((b) => !BOATS[b.type] && b.type !== 'tank' && b.type !== 'motorbike' && b.type !== 'hovercar' && b.type !== 'strider' && b.type !== 'carpet' && (b.type === 'conveyor' || (abs(b.x - x) < 5 && abs(b.z - z) < 5)) && buildingPieceD(b, x, y, z) > -0.25) ? list.sizes[i] : 0;
    if (d[o + 3] !== s) { d[o + 3] = s; changed = true; }
  }
  return changed;
}

// The flowers in view, sorted by mesh and by whether they are near enough to need the detailed one, for drawing in one go.
// see: { x, y, z, f, r, u (the way you look, right and up), tx, ty (half the view's width and height at 1 m), det }
export const MAX_SHOWN = 8000, NEAR = 15;
export function createShow() {
  const groups = FLOWER_MESHES.flatMap(() => [[], []]), data = new Float32Array(MAX_SHOWN * 12), draws = [];
  return {
    data, draws, n: 0, // draws: [mesh, 0 near or 1 far, first, how many]
    gather(chunks, see) {
      const { x, y, z, f, r, u, tx, ty, det } = see;
      for (const g of groups) g.length = 0;
      for (const c of chunks) c.flowers.forEach((list, k) => {
        const D = list.data, size = FLOWER_MESHES[k].host ? 5 : 1;
        for (let o = 0; o < D.length; o += 12) {
          const s = D[o + 3]; if (!s) continue;
          const R = size * s, dx = D[o] - x, dy = D[o + 1] + R * 0.5 - y, dz = D[o + 2] - z, d = hypot(dx, dy, dz);
          if (d > D[o + 10] * det) continue;
          const w = dx * f[0] + dy * f[1] + dz * f[2];
          if (w < -R || abs(dx * r[0] + dy * r[1] + dz * r[2]) > max(w, 0) * tx + R * 1.5 || abs(dx * u[0] + dy * u[1] + dz * u[2]) > max(w, 0) * ty + R * 1.5) continue;
          groups[k * 2 + (d > (NEAR + size) * max(det, 0.6) ? 1 : 0)].push(D, o);
        }
      });
      draws.length = 0; let n = 0;
      groups.forEach((g, i) => {
        const first = n;
        for (let j = 0; j < g.length && n < MAX_SHOWN; j += 2, n++) for (let e = 0; e < 12; e++) data[n * 12 + e] = g[j][g[j + 1] + e];
        if (n > first) draws.push([i >> 1, i & 1, first, n - first]);
      });
      this.n = n;
    },
  };
}

// ---------------------------------------------------------------- building them
// aux says the part (mat 26 in wgsl.js): 0..0.8 along a petal, 0.9 the eye, -0.2..-0.7 leaf and stem, -0.95 wood
const EYE = 0.9, STEM = -0.3, WOOD = -0.95;
let rough = false; // building the plain version, for a distance
const unit = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s];
const frame = (axis) => { const A = unit(axis), B = unit(cross(A, abs(A[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [A, B, cross(A, B)]; };

// a ring of petals about axis. open: angle from the axis at foot and tip; tip: 0 round, 1 pointed
function petals(m, c, axis, { n = 5, L, W, open = [0.5, 1.4], rows = 3, a0 = 0, tip = 0.3, fold = 0.15, from = 0, foot = 0.004, arc = TAU, wave = 0 }) {
  const [A, B, C] = frame(axis);
  if (rough) rows = rows > 3 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const ph = a0 + i / n * arc, R = B.map((b, k) => b * cos(ph) + C[k] * sin(ph)), T = B.map((b, k) => -b * sin(ph) + C[k] * cos(ph));
    let p = along(c, R, foot), prev = null;
    for (let r = 0; r <= rows; r++) {
      const u = r / rows, th = mix(open[0], open[1], u), dir = A.map((a, k) => a * cos(th) + R[k] * sin(th)), nrm = A.map((a, k) => a * sin(th) - R[k] * cos(th));
      const w = rough && r === rows ? W * 0.42 : W * 0.5 * max(r === rows ? 0.22 * (1 - tip) : 0.12, pow(sin(PI * min(1, pow(u * 0.9 + 0.06, mix(1.25, 0.8, tip)))), 0.75)), aux = mix(from, 0.8, u), wv = wave * W * u * sin(i * 2.3 + r * 2);
      const row = (rough ? [-1, 1] : [-1, 0, 1]).map((e) => { const q = along(along(p, T, e * w), nrm, (e ? fold * w : 0) + e * wv); return m.v(q[0], q[1], q[2], aux); });
      if (prev) for (let e = 1; e < row.length; e++) m.quad(prev[e - 1], prev[e], row[e], row[e - 1]);
      prev = row; p = along(p, dir, L / rows);
    }
  }
}
const eye = (m, c, axis, r, len) => { if (rough) return; const [A] = frame(axis); m.tube([c, along(c, A, len * 0.6), along(c, A, len)], (k) => [r, r * 1.05, r * 0.5][k], 5, true, () => EYE); };
const stem = (m, pts, r0, r1 = r0, aux = STEM, sides = 4) => { const q = rough ? pts.filter((_, i) => i === 0 || i === pts.length - 1 || i % (pts.length > 8 ? 3 : 2) === 0) : pts; m.tube(q, (k) => mix(r0, r1, k / (q.length - 1)), rough ? 3 : sides, false, () => aux); };
// a leaf from b, heading yaw, rising by up and drooping; 4 quads
function leaf(m, b, yaw, L, W, { up = 0.5, droop = 0.6, tone = rr(0.25, 0.6), tip = 0.7, rows = 3 } = {}) {
  const d = [cos(yaw), 0, sin(yaw)], s = [-sin(yaw), 0, cos(yaw)]; let prev = null;
  if (rough) { // one folded diamond
    const at = (u, e, y = 0) => m.v(b[0] + d[0] * L * u + s[0] * W * 0.5 * e, b[1] + L * (up * u - droop * u * u) + y, b[2] + d[2] * L * u + s[2] * W * 0.5 * e, -(tone + 0.12 * u));
    const a = at(0, 0), l = at(0.45, -1), r = at(0.45, 1), t = at(1, 0); m.tri(a, r, l); m.tri(l, r, t); return;
  }
  for (let r = 0; r <= rows; r++) {
    const u = r / rows, w = W * 0.5 * max(0.06, pow(sin(PI * pow(u * 0.94 + 0.04, mix(1.1, 0.7, tip))), 0.8)), c = [b[0] + d[0] * L * u, b[1] + L * (up * u - droop * u * u), b[2] + d[2] * L * u];
    const row = [-1, 0, 1].map((e) => m.v(c[0] + s[0] * w * e, c[1] + (e ? w * 0.25 : 0), c[2] + s[2] * w * e, -(tone + 0.12 * u)));
    if (prev) { m.quad(prev[0], row[0], row[1], prev[1]); m.quad(prev[1], row[1], row[2], prev[2]); }
    prev = row;
  }
}
const straps = (m, n, L, W, o = {}) => { for (let i = 0; i < n; i++) leaf(m, [0, -0.02, 0], i * 2.39996 + rr(-0.3, 0.3), L * rr(0.75, 1.1), W, { up: rr(1.1, 1.9), droop: rr(0.9, 1.4), tip: 0.9, rows: 4, ...o }); };
const bend = (b, yaw, H, out, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [b[0] + cos(yaw) * out * t * t, b[1] + H * t, b[2] + sin(yaw) * out * t * t]; });

const roseHead = (m, c, ax, s) => {
  petals(m, c, ax, { n: 4, L: 0.06 * s, W: 0.05 * s, open: [0.35, -0.1], rows: 3, tip: 0, fold: 0.5, from: 0.1 });
  if (!rough) petals(m, c, ax, { n: 5, L: 0.07 * s, W: 0.066 * s, open: [0.75, 0.3], rows: 3, a0: 0.5, tip: 0, fold: 0.45, from: 0.12 });
  petals(m, c, ax, { n: 5, L: 0.078 * s, W: 0.08 * s, open: [1.15, 1.0], rows: 3, a0: 1.1, tip: 0, fold: 0.3, from: 0.15 });
};
const orchidHead = (m, c, ax, s, narrow = false) => {
  const top = -PI / 2, w = narrow ? 0.35 : 1;
  petals(m, c, ax, { n: 3, L: 0.072 * s, W: 0.046 * s * w, open: [1.1, 1.5], a0: top, tip: 0.5, from: 0.2 });
  petals(m, along(c, unit(ax), 0.004), ax, { n: 2, L: 0.078 * s, W: 0.088 * s * w, open: [1.0, 1.4], a0: 0, tip: narrow ? 1 : 0.1, from: 0.2 });
  petals(m, along(c, unit(ax), 0.006), ax, { n: 1, L: (narrow ? 0.15 : 0.05) * s, W: 0.036 * s, open: narrow ? [0.7, 2.2] : [0.3, 1.2], a0: PI / 2, tip: 0.4, from: 0 });
  eye(m, c, ax, 0.011 * s, 0.026 * s);
};

// a plant that winds up a trunk. each(p, out, yaw, t, j) sets its flowers; out points away from the tree
function climber(m, host, v, { top, strands = 4, wind = 0.5, gap = 0.16, leafL = 0.11, leafW = 0.08, bloom = 4, wood = 0.014 }, each) {
  const at = trunkOf(host, v);
  for (let s = 0; s < strands; s++) {
    const a0 = s / strands * TAU + rr(-0.3, 0.3), way = s & 1 ? -1 : 1, H = top * rr(0.72, 1), n = Math.round(H / gap), pts = [];
    const place = (y, off) => { const c = at(y), a = a0 + way * wind * y + 0.22 * sin(y * 3 + s * 2), r = c[2] + off; return [c[0] + cos(a) * r, y, c[1] + sin(a) * r, a]; };
    for (let j = 0; j <= n; j++) pts.push(place(j / n * H, 0.015).slice(0, 3));
    stem(m, pts, wood, wood * 0.35, WOOD, 4);
    for (let j = 1; j <= n; j++) for (let q = 0; q < 2; q++) {
      const y = (j - rr(0, 1)) / n * H, p = place(y, 0.02), a = p[3] + rr(-1.1, 1.1);
      leaf(m, p, a, leafL * rr(0.8, 1.25), leafW * rr(0.8, 1.2), { up: rr(0.1, 0.7), droop: rr(0.5, 1), tip: 0.4, rows: 2 });
      if ((j * 2 + q + s) % bloom === 0) { const b = place(y, 0.07), out = [cos(b[3]), rr(0.05, 0.6), sin(b[3])]; stem(m, [place(y, 0.01).slice(0, 3), b.slice(0, 3)], 0.004); each(b.slice(0, 3), unit(out), b[3], y / top, j); }
    }
  }
}

const FORMS = {
  orchid(m) {
    for (let i = 0; i < 6; i++) leaf(m, [0, 0, 0], i * 2.4, rr(0.24, 0.34), 0.085, { up: 0.7, droop: 0.75, tip: 0.2, tone: 0.5 });
    for (const [yaw, H, out] of [[-0.5, 0.66, 0.34], [0.6, 0.54, 0.30], [0.05, 0.78, 0.26]]) {
      const at = (t) => [cos(yaw) * out * t * t, H * sin(t * 2.0) / sin(1.571), sin(yaw) * out * t * t];
      stem(m, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.007, 0.003);
      for (let j = 0; j < 6; j++) { const p = at(mix(0.48, 1, j / 5)), a = yaw + (j & 1 ? 0.75 : -0.75); orchidHead(m, along(p, [cos(a), 0.1, sin(a)], 0.025), [cos(a), 0.12, sin(a)], mix(1, 0.72, j / 5)); }
    }
  },
  vanda(m) {
    for (let i = 0; i < 10; i++) leaf(m, [0.02, 0.03 * i, 0], (i & 1 ? 1.3 : -1.3) + rr(-0.2, 0.2), 0.26, 0.035, { up: 0.6, droop: 0.9, tip: 0.6 });
    for (let i = 0; i < 5; i++) stem(m, bend([0.02, 0, 0], rr(-1, 1), -rr(0.25, 0.5), rr(0.05, 0.2), 3), 0.006, 0.003, -0.6, 3); // air roots
    for (const yaw of [-0.6, 0.5]) { const pts = bend([0.02, 0.18, 0], yaw, 0.34, 0.24); stem(m, pts, 0.006, 0.003); for (let j = 0; j < 8; j++) { const t = mix(0.4, 1, j / 7), a = yaw + j * 2.4, d = [cos(a) * 0.7 + 0.5, 0.15, sin(a)]; orchidHead(m, along([cos(yaw) * 0.24 * t * t + 0.02, 0.18 + 0.34 * t, sin(yaw) * 0.24 * t * t], unit(d), 0.04), d, 0.85); } }
  },
  ghost(m) {
    for (let i = 0; i < 11; i++) stem(m, bend([0.01, 0, 0], i * 0.5 - 2.6, rr(-0.35, 0.3), rr(0.06, 0.2), 4), 0.006, 0.002, -0.55, 3); // no leaves, only roots
    for (const [yaw, o] of [[-0.35, 0.34], [0.45, 0.26]]) { const p = [cos(yaw) * o, 0.06, sin(yaw) * o]; stem(m, [[0, 0, 0], [p[0] * 0.5, 0.11, p[2] * 0.5], p], 0.004, 0.002); orchidHead(m, p, [cos(yaw), 0.05, sin(yaw)], 1.9, true); }
  },
  bush(m, { H = 0.8, R = 0.42, n = 7, leafL = 0.12, leafW = 0.08, per = 9, blooms = 2, wood = 0.013 }, each) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rr(-0.35, 0.35), h = H * rr(0.7, 1), r = R * rr(0.5, 1), at = (t) => [cos(a) * r * pow(t, 1.4), h * t, sin(a) * r * pow(t, 1.4)];
      stem(m, [0, 0.35, 0.7, 1].map(at), wood, wood * 0.4, WOOD);
      for (let j = 0; j < per; j++) { const p = at(mix(0.25, 1, j / (per - 1))); leaf(m, p, a + j * 2.4, leafL * rr(0.8, 1.2), leafW, { up: rr(0.2, 0.8), droop: 0.7, tip: 0.5, rows: 2 }); }
      for (let j = 0; j < blooms; j++) { const p = at(1 - 0.28 * j), y = a + (j ? rr(1, 2) : rr(-0.4, 0.4)), d = unit([cos(y), rr(0.5, 1.3), sin(y)]), c = along(p, d, 0.07); stem(m, [p, c], 0.005, 0.004); each(c, d); }
    }
  },
  hibiscus(m) {
    FORMS.bush(m, { H: 0.95, R: 0.5, n: 8, leafL: 0.14, leafW: 0.1, per: 10 }, (c, d) => {
      petals(m, c, d, { L: 0.115, W: 0.115, open: [0.6, 1.35], tip: 0, wave: 0.12, a0: c[0] * 20 });
      m.tube([c, along(c, d, 0.1)], () => 0.005, 4, false, () => 0.5); eye(m, along(c, d, 0.085), d, 0.011, 0.04);
    });
  },
  rose(m) { FORMS.bush(m, { H: 0.85, R: 0.45, n: 8, leafL: 0.085, leafW: 0.06, per: 12, blooms: 2, wood: 0.009 }, (c, d) => roseHead(m, c, d, rr(0.95, 1.25))); },
  adenium(m) { // a swollen grey stem with flowers at the ends of bare twigs
    m.tube([[0, -0.05, 0], [0, 0.08, 0], [0.01, 0.2, 0], [0.02, 0.32, 0.01]], (k) => [0.10, 0.12, 0.08, 0.045][k], 9, true, () => WOOD);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, pts = bend([0.02, 0.27, 0], a, rr(0.2, 0.38), rr(0.14, 0.26), 3), p = pts[3]; stem(m, pts, 0.022, 0.011, WOOD, 5);
      for (let j = 0; j < 5; j++) leaf(m, p, a + j * 1.26, 0.1, 0.035, { up: 0.5, droop: 0.4, tip: 0.1, rows: 2 });
      for (let j = 0; j < 2; j++) { const d = unit([cos(a + j * 2.5), 1.4, sin(a + j * 2.5)]), c = along(p, d, 0.05); petals(m, c, d, { L: 0.062, W: 0.052, open: [0.35, 1.45], tip: 0.2, a0: j }); eye(m, c, d, 0.007, 0.018); }
    }
  },
  heather(m) { // a wiry mound, every twig crowded with tiny bells
    for (let i = 0; i < 30; i += rough ? 2 : 1) {
      const a = i * 2.39996, r = 0.30 * Math.sqrt(i / 30), H = mix(0.5, 0.34, i / 30) * rr(0.85, 1.12), out = r * 0.7 + rr(0, 0.05), b = [cos(a) * r, 0, sin(a) * r], at = (t) => [b[0] + cos(a) * out * t * t, H * t, b[2] + sin(a) * out * t * t];
      m.tube([at(0), at(0.45)], (k) => 0.005 + 0.004 * k, 3, false, () => -0.7);
      m.tube([0.36, 0.5, 0.8, 1].map(at), (k) => [0.005, 0.008, 0.006, 0.001][k], 3, false, (k) => 0.3 + 0.15 * k);
      for (let j = 0; j < 17; j += rough ? 4 : 1) { const u = j / 16, p = at(mix(0.36, 0.98, u)), y = j * 2.4 + i, w = mix(0.013, 0.007, u) * (rough ? 2 : 1), d = unit([cos(y), 0.5, sin(y)]), q = along(p, d, mix(0.036, 0.015, u)), t = [-sin(y) * w, 0, cos(y) * w]; m.tri(m.v(p[0], p[1] - 0.006, p[2], 0.35), m.v(q[0] + t[0], q[1], q[2] + t[2], rr(0.5, 0.8)), m.v(q[0] - t[0], q[1] + 0.01, q[2] - t[2], rr(0.5, 0.8))); }
    }
  },
  snowdrop(m) {
    straps(m, 6, 0.3, 0.02, { tone: 0.45 });
    for (let i = 0; i < 4; i++) { const a = i * 1.7, H = rr(0.34, 0.44), p = [cos(a) * 0.09, H, sin(a) * 0.09], q = [cos(a) * 0.15, H - 0.04, sin(a) * 0.15]; stem(m, [[cos(a) * 0.02, 0, sin(a) * 0.02], [cos(a) * 0.06, H * 0.8, sin(a) * 0.06], p, q], 0.005, 0.002); petals(m, q, [0.1 * cos(a), -1, 0.1 * sin(a)], { n: 3, L: 0.07, W: 0.042, open: [0.6, 0.25], tip: 0.3, fold: 0.5, from: 0.3 }); eye(m, q, [0, -1, 0], 0.011, 0.04); }
  },
  bluebell(m) {
    straps(m, 7, 0.34, 0.026, { tone: 0.3 });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1, H = rr(0.46, 0.6), at = (t) => [cos(a) * 0.16 * pow(t, 3), H * sin(t * 1.75), sin(a) * 0.16 * pow(t, 3)]; stem(m, [0, 0.3, 0.6, 0.8, 1].map(at), 0.006, 0.002);
      for (let j = 0; j < 8; j++) { const p = at(mix(0.5, 1, j / 7)), y = a + (j & 1 ? 0.8 : -0.8), q = [p[0] + cos(y) * 0.035, p[1] - 0.01, p[2] + sin(y) * 0.035]; petals(m, q, [cos(y) * 0.4, -1, sin(y) * 0.4], { n: 5, L: 0.048, W: 0.026, open: [0.5, 1.1], rows: 2, tip: 0.6, fold: 0.3, from: 0.25, foot: 0.006 }); }
    }
  },
  crocus(m) {
    straps(m, 7, 0.2, 0.012, { tone: 0.35 });
    for (let i = 0; i < 3; i++) { const a = i * 2.2, c = [cos(a) * 0.06, rr(0.13, 0.19), sin(a) * 0.06], d = [cos(a) * 0.15, 1, sin(a) * 0.15]; stem(m, [[c[0] * 0.5, 0, c[2] * 0.5], c], 0.008, 0.01, 0.1); for (const o of [0, 1]) petals(m, c, d, { n: 3, L: 0.12, W: 0.066, open: [0.5, 0.05 + 0.2 * o], a0: o * PI / 3 + a, tip: 0.25, fold: 0.5 }); eye(m, along(c, [0, 1, 0], 0.02), d, 0.007, 0.075); }
  },
  tulip(m) {
    for (let i = 0; i < 4; i++) leaf(m, [0, 0, 0], i * 1.8, rr(0.26, 0.36), 0.065, { up: 1.5, droop: 1, tip: 0.6, rows: 4, tone: 0.5 });
    for (let i = 0; i < 2; i++) { const a = i * 2.6, pts = bend([0, 0, 0], a, rr(0.42, 0.54), 0.08), c = pts[4], d = [cos(a) * 0.2, 1, sin(a) * 0.2]; stem(m, pts, 0.008, 0.007); for (const o of [0, 1]) petals(m, c, d, { n: 3, L: 0.13, W: 0.088, open: [0.75, -0.02 + 0.14 * o], a0: o * PI / 3, tip: 0.55, fold: 0.5, rows: 4 }); eye(m, along(c, [0, 1, 0], 0.01), d, 0.009, 0.05); }
  },
  poppy(m) {
    for (let i = 0; i < 9; i++) leaf(m, [0, 0, 0], i * 2.4, rr(0.14, 0.24), 0.035, { up: 1, droop: 0.9, tip: 0.8, rows: 2 });
    for (let i = 0; i < 4; i++) { const a = i * 1.9, pts = bend([0, 0, 0], a, rr(0.42, 0.62), rr(0.06, 0.15)), c = pts[4], d = unit([cos(a) * 0.45, 1, sin(a) * 0.45]); stem(m, pts, 0.005, 0.004); petals(m, c, d, { n: 4, L: 0.082, W: 0.105, open: [0.95, 0.75], a0: i, tip: 0, fold: 0.3, wave: 0.1 }); eye(m, c, d, 0.014, 0.026); }
  },
  daffodil(m) {
    straps(m, 8, 0.4, 0.024, { tone: 0.4 });
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + 0.4, H = rr(0.44, 0.56), c = [cos(a) * 0.1, H, sin(a) * 0.1], d = [cos(a), 0.15, sin(a)]; stem(m, [[0, 0, 0], [cos(a) * 0.03, H * 0.6, sin(a) * 0.03], [cos(a) * 0.06, H, sin(a) * 0.06], c], 0.007, 0.005); petals(m, c, d, { n: 6, L: 0.072, W: 0.05, open: [1.2, 1.45], tip: 0.6 }); const A = unit(d); m.tube([c, along(c, A, 0.035), along(c, A, 0.05)], (k) => [0.016, 0.021, 0.030][k], 9, false, () => EYE); }
  },
  spider(m, arch = false) {
    if (arch) { for (let i = 0; i < 4; i++) leaf(m, [0, 0, 0], i * 1.7, 0.16, 0.018, { up: 0.8, droop: 0.7 }); } else straps(m, 9, 0.5, 0.05, { tone: 0.5 });
    const H = arch ? 0.62 : 0.5; stem(m, [[0, 0, 0], [0.01, H * 0.5, 0], [0, H, 0]], 0.010, 0.007);
    for (let i = 0; i < (arch ? 6 : 5); i++) {
      const a = i / (arch ? 6 : 5) * TAU, d = unit([cos(a), arch ? 0.45 : 0.6, sin(a)]), c = along([0, H, 0], d, arch ? 0.03 : 0.07); stem(m, [[0, H, 0], c], 0.005);
      petals(m, c, d, { n: 6, L: arch ? 0.10 : 0.125, W: arch ? 0.018 : 0.015, open: arch ? [0.5, 2.6] : [0.7, 1.9], rows: 4, tip: 0.8, from: 0.1 });
      for (let j = 0; j < 6; j++) { const y = j * 1.05 + i, e = unit([d[0] + cos(y) * 0.35, d[1] + 0.35 + sin(y) * 0.2, d[2] + sin(y) * 0.35]), q = along(c, e, arch ? 0.10 : 0.075), z = along(q, [d[0] * 0.3, 1, d[2] * 0.3], arch ? 0.06 : 0.015); m.tube([c, q, z], (k) => [0.0022, 0.002, 0.004][k], 3, false, (k) => (k === 2 ? EYE : 0.6)); }
    }
  },
  lycoris: (m) => FORMS.spider(m, true),
  lily(m) {
    const pts = bend([0, 0, 0], 0.4, 0.72, 0.06, 5); stem(m, pts, 0.011, 0.007);
    for (let i = 0; i < 16; i++) { const t = mix(0.08, 0.85, i / 15); leaf(m, [cos(0.4) * 0.06 * t * t, 0.72 * t, sin(0.4) * 0.06 * t * t], i * 2.4, mix(0.2, 0.1, t), 0.032, { up: 0.5, droop: 0.6, tip: 0.8, rows: 2 }); }
    for (let i = 0; i < 4; i++) { const a = i * TAU / 3, d = unit(i < 3 ? [cos(a), 0.45, sin(a)] : [0.15, 1, 0.1]), c = along(pts[5], d, 0.09); stem(m, [pts[5], c], 0.006, 0.005); petals(m, c, d, { n: 6, L: 0.16, W: 0.058, open: [0.25, 1.9], rows: 5, a0: i, tip: 0.7, fold: 0.3 }); for (let j = 0; j < 5; j++) { const q = along(c, unit(d.map((x, k) => x + 0.25 * [cos(j * 1.26), 0, sin(j * 1.26)][k])), 0.1); m.tube([c, q, along(q, [0, 1, 0], 0.012)], (k) => [0.002, 0.002, 0.006][k], 3, true, (k) => (k ? EYE : 0.2)); } }
  },
  edelweiss(m) {
    for (let i = 0; i < 9; i++) leaf(m, [0, 0, 0], i * 2.4, rr(0.10, 0.16), 0.025, { up: 0.8, droop: 0.6, tone: 0.65 });
    for (let i = 0; i < 5; i++) { const a = i * 2.4, pts = bend([0, 0, 0], a, rr(0.22, 0.32), 0.08, 3), c = pts[3], d = [cos(a) * 0.25, 1, sin(a) * 0.25]; stem(m, pts, 0.005, 0.004, -0.6); petals(m, c, d, { n: 9, L: 0.062, W: 0.022, open: [1.3, 1.5], tip: 0.7, from: 0.3 }); petals(m, along(c, [0, 1, 0], 0.004), d, { n: 6, L: 0.036, W: 0.018, open: [1.1, 1.4], a0: 0.3, tip: 0.6, from: 0.4, rows: 2 }); for (let j = 0; j < 5; j++) eye(m, [c[0] + cos(j * 1.26) * 0.011, c[1], c[2] + sin(j * 1.26) * 0.011], d, 0.007, 0.012); }
  },
  lotus(m) {
    for (let i = 0; i < 6; i++) { const a = i * 1.05, c = [cos(a) * 0.24, 0.1 + 0.05 * (i & 1), sin(a) * 0.24]; stem(m, [[0, 0, 0], c], 0.006); petals(m, c, [cos(a) * 0.2, 1, sin(a) * 0.2], { n: 7, L: 0.11, W: 0.12, open: [1.35, 1.45], rows: 2, tip: 0, fold: 0, from: 0 }); }
    for (let k = m.aux.length - 1; k >= 0; k--) if (m.aux[k] >= 0) m.aux[k] = -0.45 - 0.2 * m.aux[k]; // its pads are leaves
    stem(m, [[0, 0, 0], [0, 0.4, 0]], 0.010, 0.009);
    for (const [n, L, t, a0] of [[8, 0.17, 1.35, 0], [8, 0.16, 0.95, 0.39], [7, 0.135, 0.55, 0.2], [5, 0.1, 0.2, 0]]) petals(m, [0, 0.4, 0], [0, 1, 0], { n, L, W: 0.06, open: [t + 0.25, t - 0.1], a0, tip: 0.8, fold: 0.45, rows: 4 });
    eye(m, [0, 0.4, 0], [0, 1, 0], 0.022, 0.05);
  },
  bougainvillea(m, host, v) {
    climber(m, host, v, { top: host === 'palms' ? 4.2 : 3.4, strands: 4, gap: 0.19, bloom: 2 }, (c, d, yaw, t, j) => {
      for (let i = 0; i < 3; i++) { const a = yaw + (i - 1) * 0.9, q = along(c, unit([cos(a), rr(-0.3, 0.8), sin(a)]), 0.05); petals(m, q, [cos(a), 0.4, sin(a)], { n: 3, L: 0.066, W: 0.058, open: [0.6, 0.9], rows: 2, a0: j + i, tip: 0.6, fold: 0.3, from: 0.3 }); eye(m, q, [cos(a), 0.4, sin(a)], 0.004, 0.02); }
    });
  },
  climbing_rose(m, host, v) { climber(m, host, v, { top: 3.2, strands: 6, gap: 0.15, leafL: 0.17, leafW: 0.13, bloom: 5 }, (c, d) => roseHead(m, c, d, rr(0.9, 1.25))); },
  moonflower(m, host, v) {
    climber(m, host, v, { top: host === 'pines' ? 4.6 : 3, strands: 4, gap: 0.2, leafL: 0.15, leafW: 0.14, bloom: 5, wood: 0.010 }, (c, d) => { petals(m, c, d, { n: 5, L: 0.12, W: 0.11, open: [0.12, 1.75], rows: 5, tip: 0.1, fold: 0.1 }); eye(m, along(c, d, 0.03), d, 0.005, 0.03); });
  },
  wisteria(m, host, v) {
    climber(m, host, v, { top: 3.3, strands: 4, gap: 0.2, leafL: 0.22, leafW: 0.08, bloom: 2, wood: 0.024 }, (c, d, yaw, t) => {
      if (t < 0.34) return;
      const L = rr(0.4, 0.75), b = along(c, [cos(yaw), 0.2, sin(yaw)], rr(0.08, 0.3)); stem(m, [c, b, [b[0], b[1] - L, b[2]]], 0.005, 0.002);
      for (let j = 0; j < 30; j += rough ? 2 : 1) { const u = j / 29, a = j * 2.4, r = 0.085 * (1 - 0.85 * u) + 0.008, q = [b[0] + cos(a) * r, b[1] - L * u, b[2] + sin(a) * r]; petals(m, q, [cos(a), -0.3, sin(a)], { n: 3, L: 0.062 * (1.1 - 0.5 * u), W: 0.06, open: [0.9, 1.3], rows: 1, a0: 0.5, tip: 0, from: 0.3 + 0.2 * u }); }
    });
  },
};
export function meshFlower({ k, host, v }, far = false) {
  const m = new Mesh();
  rough = far;
  rseed(1200 + k);
  FORMS[FLOWERS[k].form](m, host, v);
  rough = false;
  return m;
}
