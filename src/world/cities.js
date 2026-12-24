// ============================================================================
// The capitals of the third ring: where they lie, how the land is levelled for them, what stands in them and how solid it is.
// Pure, and the same in the page and the worker. The meshes are in citymesh.js; what happens in them is in game/conquest.js
// ============================================================================
import { abs, floor, hypot, max, min, mix, sstep } from '../engine/math.js';
import { getDungeonSites } from './dungeons.js';
import { placesNear } from './places.js';
import { RING_R } from './rings.js';
import { hash2u, rawH } from './terrain.js';

export const HALF = 212, SKIRT = 90; // the level ground reaches this far from the middle, and as much further it slopes back into the land
export const WALL = 186, WALK = 14; // how far out the middle of the outer wall is; how high its walk
export const FLOOR = 0.06; // the paving, over the levelled ground

const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
// the solid parts of each kind in its own frame: [x0, x1, y0, y1, z0, z1], and with a seventh a slope rising along z from the height y0 to y1. r: how far it reaches, for culling
export const KINDS = {
  slab: { r: 17, solid: [] },
  wall: { r: 11, solid: [[-6, 6, -3, WALK, -4, 4], [-6, 6, WALK, 15.5, 3.2, 4]] },
  drain: { r: 11, solid: [[-6, -1.5, -3, WALK, -4, 4], [1.5, 6, -3, WALK, -4, 4], [-1.5, 1.5, 2.6, WALK, -4, 4], [-6, 6, WALK, 15.5, 3.2, 4]] },
  tower: { r: 19, solid: [[-8, 8, -3, 26, -8, 8]] },
  gate: { r: 28, solid: [[-18, -5, -3, WALK, -8, 8], [5, 18, -3, WALK, -8, 8], [-5, 5, 9, WALK, -8, 8], [-18, -9, WALK, 25, -2, 8], [9, 18, WALK, 25, -2, 8], [-9, 9, WALK, 15.5, 7.2, 8]] },
  bars: { r: 8, solid: [[-5, 5, -1, 9, -0.3, 0.3]] },
  stair: { r: 18, solid: [[-2, 2, 0, WALK, -16, 12, 1], [-2, 2, -1, WALK, 11.6, 16]] },
  barrack: { r: 16, solid: [[-13, 13, -2, 6.4, -6, 6], [-13, 13, 6.4, 8, -3, 3]] },
  hall: { r: 34, solid: [[-22, 22, -2, 17, -13, 13], [13, 19, 17, 40, -10, -4]] },
  // the keep is hollow: the silo, with the rocket in the middle, four piers to hide behind, and one door
  keep: { r: 74, solid: [[-30, -24, -3, 34, -30, 30], [24, 30, -3, 34, -30, 30], [-30, 30, -3, 34, -30, -24], [-30, -5, -3, 34, 24, 30], [5, 30, -3, 34, 24, 30], [-5, 5, 9, 34, 24, 30], [-30, 30, 30, 34, -30, 30], [-14, 14, 34, 96, -14, 14], [-9, 9, 96, 128, -9, 9],
    [-4.2, 4.2, -1, 28, -4.2, 4.2], [-5.4, 5.4, -1, 28, -2.4, 2.4], [-2.4, 2.4, -1, 28, -5.4, 5.4], ...[[-15, -15], [15, -15], [-15, 15], [15, 15]].map(([x, z]) => [x - 1.7, x + 1.7, -1, 30, z - 1.7, z + 1.7])] },
  furnace: { r: 6, solid: [[-2.6, 2.6, -1, 5, -2.6, 2.6]] },
  breaker: { r: 3, solid: [[-1.3, 1.3, -1, 2.9, -0.6, 0.6]] },
  vent: { r: 3, solid: [[-0.9, 0.9, -1, 2.6, -0.7, 0.7]] },
  gun: { r: 4, solid: [[-1.5, 1.5, -1, 1.5, -1.5, 1.5]] },
  barrel: { r: 4, solid: [] },
  cooler: { r: 13, solid: [[-11, 11, -1, 34, -7, 7], [-7, 7, -1, 34, -11, 11], [-9.4, 9.4, -1, 34, -9.4, 9.4]] },
  ladle: { r: 15, solid: [[-12, -9, -1, 22, -5, 5], [9, 12, -1, 22, -5, 5], [-4, 4, -1, 9, -4, 4], [-12, 12, 19, 22, -5, 5]] },
  command: { r: 15, solid: [[-11, 11, -1, 6, -8, -7.3], [-11, -10.3, -1, 6, -8, 8], [10.3, 11, -1, 6, -8, 8], [-11, -2, -1, 6, 7.3, 8], [2, 11, -1, 6, 7.3, 8], [-2, 2, 3.4, 6, 7.3, 8], [-11, 11, 5.4, 6, -8, 8]] },
  desk: { r: 3, solid: [[-1.5, 1.5, -1, 1.85, -0.6, 0.6]] },
  winch: { r: 2, solid: [[-0.8, 0.8, -1, 1.5, -0.6, 0.6]] },
  bunk: { r: 2, solid: [[-0.75, 0.75, -1, 0.55, -1.2, 1.2]] },
  lamp: { r: 7, solid: [[-0.25, 0.25, -1, 7, -0.25, 0.25]] },
  crates: { r: 4, solid: [[-2.2, 0.2, -1, 2.2, -1.1, 1.1], [0.2, 2.2, -1, 1.1, -1, 1]] },
  barrier: { r: 3, solid: [[-2.4, 2.4, -1, 1.25, -0.5, 0.5]] },
  beacon: { r: 6, solid: [] },
};

// the fortress of the north, its gate to the south, whence you come. A part: [kind, u east, v south, quarter turns, id]. Turned 0 its front (z) is to the south, 1 east, 2 north, 3 west
function ironhold() {
  const P = [], put = (kind, u, v, turn = 0, id = null, up = 0, more = {}) => P.push({ kind, u, v, turn, id, up, ...more });
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) put('slab', i * 24, j * 24, (i * 3 + j * 5) & 3);
  for (let k = -15; k <= 15; k++) {
    const a = k * 12;
    if (abs(k) > 1) { put('wall', a, WALL, 0); put('wall', a, 60, 0); }
    put('wall', a, -WALL, 2); put('wall', WALL, a, 1); put(a === 132 ? 'drain' : 'wall', -WALL, a, 3);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) put('tower', s * (WALL + 8), t * (WALL + 8), 0);
  for (const a of [-90, 90]) { put('tower', a, WALL + 8, 0); put('tower', a, -WALL - 8, 2); put('tower', WALL + 8, a, 1); put('tower', -WALL - 8, a, 3); put('tower', a, 68, 0); }
  put('gate', 0, WALL, 0); put('bars', 0, WALL + 4, 0, 'gate'); put('gate', 0, 60, 0); put('bars', 0, 64, 0, 'inner');
  put('stair', 40, 180, 3); put('stair', -40, 180, 1); put('stair', 150, 180, 1); put('stair', 148, 54, 1);
  // the Gate Ward: streets of barracks about a parade ground, on which the command post stands
  for (const v of [84, 104, 142, 162]) for (const u of [30, 62, 94, 126]) for (const s of [-1, 1]) {
    const yard = (s > 0 && u < 94 && v > 90 && v < 150) || (s < 0 && u === 94 && v > 90 && v < 150) || (s < 0 && u === 126 && v === 142);
    if (!yard) put('barrack', s * u, v, v === 84 || v === 142 ? 2 : 0);
  }
  const post = (u, v, turn, ward, tag = `${ward}-`) => { // a command post, its door to the front, with what is in it
    const at = (x, z) => [u + COS[turn] * x + SIN[turn] * z, v - SIN[turn] * x + COS[turn] * z];
    put('command', u, v, turn); put('desk', ...at(0, -7), turn, `${tag}desk`, 0, { ward }); put('bunk', ...at(8.5, -6), (turn + 2) & 3, `${tag}bunk`, 0, { ward }); put('beacon', u, v, 0, `${tag}beacon`, 6, { ward });
  };
  const gun = (u, v, ward, turn) => { put('gun', u, v, turn); put('barrel', u, v, turn, `${ward}-gun`, 1.5, { ward }); };
  post(50, 123, 3, 'gate', ''); gun(0, 116, 'gate', 0);
  put('winch', 11, 174.5, 2, 'winch', 0, { lifts: 'gate' }); put('winch', 11, 71.5, 0, 'inner-winch', 0, { lifts: 'inner', needs: 'gate' }); put('winch', -11, 48.5, 2, 'inner-winch2', 0, { lifts: 'inner' });
  for (const [u, v, t] of [[-88, 104, 0], [-99, 112, 1], [-92, 138, 0], [-104, 128, 1], [-126, 138, 0], [-150, 118, 1], [28, 104, 0], [32, 143, 0], [150, 96, 1], [158, 150, 0], [-160, 88, 1], [-160, 92, 0], [160, 120, 1]]) put('crates', u, v, t);
  for (const [u, v, t] of [[-5, 150, 0], [5, 128, 0], [-4, 106, 0], [5, 88, 0], [24, 116, 1], [24, 130, 1], [72, 112, 0], [-24, 118, 1], [-60, 128, 0], [90, 120, 1], [-140, 128, 1]]) put('barrier', u, v, t);
  for (const v of [76, 94, 114, 134, 152, 170]) for (const s of [-1, 1]) put('lamp', s * 11, v, 0);
  for (const u of [28, 78, 110, 145]) for (const s of [-1, 1]) put('lamp', s * u, 116.5, 0);
  // behind the second wall: the foundries to the west, the reactor's halls to the east, housing to the north, and in the middle the keep over the silo
  for (const [u, v] of [[-128, 24], [-128, -18], [-128, -60], [-70, 24]]) { put('hall', u, v, 0); put('hall', -u, v, 2); }
  put('keep', 0, -52, 0); put('bars', 0, -25, 0, 'silo');
  post(-70, -18, 1, 'foundry'); post(70, -18, 3, 'reactor'); put('ladle', -72, -58, 0); put('cooler', 72, -58, 0);
  [[-97, 3], [-97, -39], [-168, -20]].forEach(([u, v], i) => { put('furnace', u, v, i < 2 ? 1 : 0, `furnace${i + 1}`, 0, { ward: 'foundry' }); put('breaker', -u, v, i < 2 ? 3 : 0, `breaker${i + 1}`, 0, { ward: 'reactor' }); });
  gun(-38, 30, 'foundry', 0); gun(38, 30, 'reactor', 0);
  put('vent', -22.6, -52, 1, 'vent1', 0, { ward: 'silo' }); put('vent', 22.6, -52, 3, 'vent2', 0, { ward: 'silo' }); put('vent', 0, -74.6, 0, 'vent3', 0, { ward: 'silo' });
  put('desk', 14, -73.6, 0, 'silo-desk', 0, { ward: 'silo' });
  for (const [u, v, t] of [[-48, 46, 0], [48, 46, 0], [-160, 40, 1], [160, 40, 1], [-110, -84, 0], [110, -84, 0], [-46, -70, 1], [46, -70, 1], [-172, -50, 0], [172, -50, 0]]) put('crates', u, v, t);
  for (const [u, v, t] of [[-46, 6, 1], [46, 6, 1], [-12, 6, 0], [12, 6, 0], [-88, -72, 0], [88, -72, 0]]) put('barrier', u, v, t);
  for (const s of [-1, 1]) for (const [u, v] of [[16, 40], [38, -4], [38, -46], [38, -88], [96, 44], [98, -20], [98, -82], [160, 4], [160, -44]]) put('lamp', s * u, v, 0);  for (const v of [-112, -132, -152]) for (const u of [18, 50, 82, 114, 146]) for (const s of [-1, 1]) put('barrack', s * u, v, 0);
  return P;
}
// who holds a ward: { id, mob, u, v, stars, name, still }. jobs: what in it has to be worked before it can fall, and what is so until then
const men = (l) => l.map(([id, mob, u, v, stars = 0, name, still]) => ({ id, mob, u, v, stars, name, still }));
const mirrored = (l) => l.map(([id, mob, u, ...m]) => [`r-${id}`, mob, -u, ...m]);
const YARD = [['guard1', 'shield_trooper', -52, -28], ['guard2', 'shield_trooper', -52, -8], ['j1', 'scrap_jack', -101, 8], ['h1', 'rivet_hound', -100, 47], ['h2', 'rivet_hound', -40, 2], ['m1', 'mortar_crab', -168, 20], ['j2', 'scrap_jack', -164, -28]];
const WARDS = [
  { id: 'gate', name: 'The Gate Ward', opens: 'gate', desk: 'desk', bunk: 'bunk',
    guard: men([['captain', 'heavy_loader', 40, 123, 1, 'The Gate-Captain'], ['p1', 'arc_welder', 38, 110], ['p2', 'scrap_jack', 38, 136], ['p3', 'scrap_jack', 70, 123],
      ['g1', 'scrap_jack', -6, 166], ['g2', 'scrap_jack', 6, 160], ['a1', 'rivet_hound', 0, 138], ['a2', 'rivet_hound', -3, 96],
      ['w1', 'mortar_crab', -70, 123], ['w2', 'rivet_hound', -112, 124], ['e1', 'mortar_crab', 110, 123], ['e2', 'shield_trooper', 146, 106], ['gunner', 'scrap_jack', 0, 113, 0, 'Gunner', true]]) },
  { id: 'foundry', name: 'The Foundry', desk: 'foundry-desk', bunk: 'foundry-bunk', jobs: ['furnace1', 'furnace2', 'furnace3'], remakes: 35,
    guard: men([['f-master', 'heavy_loader', -56, -18, 2, 'The Forge-Master'], ...YARD, ['f-mend', 'line_mender', -88, -18], ['f-husk', 'fission_husk', -97, -60], ['f-gunner', 'scrap_jack', -35, 32, 0, 'Gunner', true]]) },
  { id: 'reactor', name: 'The Reactor', desk: 'reactor-desk', bunk: 'reactor-bunk', jobs: ['breaker1', 'breaker2', 'breaker3'], veils: 0.15,
    guard: men([['r-warden', 'fission_husk', 56, -18, 2, 'The Reactor-Warden'], ...mirrored(YARD), ['r-mend', 'line_mender', 88, -18], ['r-husk', 'fission_husk', 97, -60], ['r-gunner', 'scrap_jack', 35, 32, 0, 'Gunner', true]]) },
  { id: 'silo', name: 'The Silo', desk: 'silo-desk', guard: men([['marshal', 'iron_marshal', 0, -40], ['s1', 'shield_trooper', -13, -34], ['s2', 'shield_trooper', 13, -34]]) },
];
// gates: those with hp can be beaten down; the silo's opens by itself once its two keepers have lost their wards
const GATES = { gate: { name: 'The Main Gate', hp: 2400 }, inner: { name: 'The Inner Gate', hp: 3200 }, silo: { name: 'The Silo Door', needs: ['foundry', 'reactor'] } };
const MADE = { north: { name: 'Ironhold', title: 'Capital of the Iron Dominion', way: [0, -1], mat: [18, 0.42], plan: ironhold, wards: WARDS, gates: GATES } };

// the levellest dry ground well inland, near the middle of that people's third ring, with nothing else standing there
export function seat(civ) {
  const M = MADE[civ], [dx, dz] = M.way, h = (k) => hash2u(k, dx * 3 + dz * 7, 99100), all = getDungeonSites().filter((s) => s.civ === civ && s.ring === 3), tried = [];
  const r0 = mix(RING_R[2], RING_R[3], 0.34), r1 = mix(RING_R[2], RING_R[3], 0.66);
  for (let t = 0; t < 700; t++) {
    const r = mix(r0, r1, h(t * 2)), a = (h(t * 2 + 1) - 0.5) * 0.62, x = floor(dx * r - dz * r * a), z = floor(dz * r + dx * r * a), y = rawH(x, z);
    if (y < 7 || y > 22 || all.some((s) => max(abs(s.x - x), abs(s.z - z)) < HALF + SKIRT + 40)) continue;
    let lo = y, hi = y, sum = 0, n = 0;
    for (let k = 0; k < 8 && lo > 3; k++) { const v = rawH(x + (k % 3 - 1) * 200 || x + 200, z + (floor(k / 3) - 1) * 200); lo = min(lo, v); hi = max(hi, v); }
    if (lo <= 3) continue;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const v = rawH(x + i * 58, z + j * 58); lo = min(lo, v); hi = max(hi, v); sum += v; n++; }
    if (lo > 2.5) tried.push([hi - lo, x, z, sum / n]);
  }
  tried.sort((a, b) => a[0] - b[0]);
  for (const [, x, z, y] of tried) if (!placesNear(x, z, HALF + 140).length) return { x, z, y: max(8, min(20, y)) };
  return null;
}
// what seat() finds, kept here because it takes a tenth of a second and would be asked for in the middle of a walk (a test holds the two together)
const SEATS = { north: { x: 2555, z: -21348, y: 20 } };
const built = new Map();
export function cityOf(civ) {
  if (built.has(civ)) return built.get(civ);
  built.set(civ, null); // while it is sought there is none
  const at = MADE[civ] && (SEATS[civ] || seat(civ)); if (!at) return null;
  const c = { id: `city:${civ}`, civ, type: 'city', ring: 3, name: MADE[civ].name, title: MADE[civ].title, mat: MADE[civ].mat, wards: MADE[civ].wards, gates: MADE[civ].gates, ...at };
  built.set(civ, c); return c;
}
const partsOfCity = new WeakMap();
// its parts with their place in the world, and by id those that something is done with
export function cityParts(c) {
  let P = partsOfCity.get(c); if (P) return P;
  P = MADE[c.civ].plan().map((p) => ({ ...p, x: c.x + p.u, y: c.y + p.up, z: c.z + p.v }));
  partsOfCity.set(c, P); return P;
}
export const partOf = (c, id) => cityParts(c).find((p) => p.id === id);

// the city whose ground (and pad about it) x, z is on. Asked for every column of land there is, so it must cost nothing anywhere else
const NEAR = RING_R[2] + 1500;
export function cityAt(x, z, pad = 0) {
  if (x * x + z * z < NEAR * NEAR) return null;
  const civ = abs(x) > abs(z) ? (x > 0 ? 'east' : 'west') : z > 0 ? 'south' : 'north'; if (!MADE[civ]) return null;
  const c = cityOf(civ); return c && max(abs(x - c.x), abs(z - c.z)) < HALF + pad ? c : null;
}
export const allCities = () => Object.keys(MADE).map(cityOf).filter(Boolean);
export function citiesNear(x, z, r) { return hypot(x, z) + r < NEAR ? [] : allCities().filter((c) => hypot(c.x - x, c.z - z) < r); }
// the land as it is made level for a city
export function levelLand(h, x, z) {
  const c = cityAt(x, z, SKIRT); if (!c) return h;
  const d = max(abs(x - c.x), abs(z - c.z)); return d <= HALF ? c.y : mix(c.y, h, sstep(HALF, HALF + SKIRT, d));
}

// for groundMap(): 1 on a city's level ground, 7 thirty metres outside it, 99 further off
export const fromCity = (x, z) => { const c = cityAt(x, z, 30); return c ? 1 + max(0, max(abs(x - c.x), abs(z - c.z)) - HALF) * 0.2 : 99; };

const CELL = 12;
export const turnQ = (t) => [0, [0, Math.SQRT1_2, 1, Math.SQRT1_2][t], 0, [1, Math.SQRT1_2, 0, -Math.SQRT1_2][t]];
export const outOf = (p, x, z) => [p.x + COS[p.turn] * x + SIN[p.turn] * z, p.z - SIN[p.turn] * x + COS[p.turn] * z];
// the solids of a city by the cells they reach into
const grids = new WeakMap();
function gridOf(c) {
  let g = grids.get(c); if (g) return g; g = new Map();
  for (const p of cityParts(c)) for (const s of KINDS[p.kind].solid) {
    const a = outOf(p, s[0], s[4]), b = outOf(p, s[1], s[5]), e = { p, s, open: false };
    for (let i = floor((min(a[0], b[0]) - 1.5 - c.x) / CELL); i <= floor((max(a[0], b[0]) + 1.5 - c.x) / CELL); i++) for (let j = floor((min(a[1], b[1]) - 1.5 - c.z) / CELL); j <= floor((max(a[1], b[1]) + 1.5 - c.z) / CELL); j++) {
      const k = (i + 64) * 128 + j + 64; if (!g.has(k)) g.set(k, []); g.get(k).push(e);
    }
  }
  grids.set(c, g); return g;
}
// how deep a point is in its walls and floors; negative outside. open(id): whether the bars of that name are up
export function cityD(c, x, y, z, open = () => false) {
  const l = max(abs(x - c.x), abs(z - c.z)); if (l > HALF || y > c.y + 130) return -1e3;
  let best = l < 204 ? min(FLOOR + c.y - y, 204 - l) : -1e3;
  for (const { p, s } of gridOf(c).get((floor((x - c.x) / CELL) + 64) * 128 + floor((z - c.z) / CELL) + 64) || []) {
    if (p.kind === 'bars' && open(p.id)) continue;
    const dx = x - p.x, dz = z - p.z, u = COS[p.turn] * dx - SIN[p.turn] * dz, v = SIN[p.turn] * dx + COS[p.turn] * dz, h = y - p.y;
    let d = min(u - s[0], s[1] - u, v - s[4], s[5] - v);
    if (s[6]) { const top = mix(s[2], s[3], (v - s[4]) / (s[5] - s[4])); d = min(d, (top - h) * 0.9); } else d = min(d, h - s[2], s[3] - h);
    if (d > best) best = d;
  }
  return best;
}
// whether a wall stands between two points
export function cityBars(c, ax, ay, az, bx, by, bz, open) {
  const n = Math.ceil(hypot(bx - ax, by - ay, bz - az) / 0.45);
  for (let k = 1; k < n; k++) { const t = k / n; if (cityD(c, mix(ax, bx, t), mix(ay, by, t), mix(az, bz, t), open) > 0) return true; }
  return false;
}
// where a shot from a to b strikes, in steps too short to pass through bars; null if it goes free
export function cityStruck(c, ax, ay, az, bx, by, bz, open) {
  const n = Math.max(1, Math.ceil(hypot(bx - ax, by - ay, bz - az) / 0.25));
  for (let k = 1; k <= n; k++) { const t = k / n, x = mix(ax, bx, t), y = mix(ay, by, t), z = mix(az, bz, t); if (cityD(c, x, y, z, open) > 0) return [x, y, z]; }
  return null;
}
// a step for one who walks in a city: along a wall that is in the way, or round its corner. m keeps which way it turned
export function cityStep(c, m, ox, oz, r, open) {
  const free = (x, z) => cityD(c, x, c.y + 0.9, z, open) < -r;
  if (free(m.x, m.z) || !free(ox, oz)) return;
  const dx = m.x - ox, dz = m.z - oz, side = (m.round ||= 1);
  for (const s of [side, -side]) for (const a of [0.6, 1.2, 1.7, 2.3]) {
    const k = Math.cos(a), q = Math.sin(a) * s, x = ox + dx * k - dz * q, z = oz + dx * q + dz * k;
    if (free(x, z)) { m.x = x; m.z = z; m.round = s; return; }
  }
  m.x = ox; m.z = oz; m.round = -side;
}
const ROOMS = { command: [-10.3, 10.3, -7.3, 7.3, 5.4], drain: [-1.5, 1.5, -4, 4, 2.6], gate: [-5, 5, -8, 8, 9], keep: [-24, 24, -24, 30, 30] };
// under a roof there?
export function cityRoof(c, x, y, z) {
  return cityParts(c).some((p) => { const R = ROOMS[p.kind]; if (!R || abs(p.x - x) > 31 || abs(p.z - z) > 31) return false; const dx = x - p.x, dz = z - p.z, u = COS[p.turn] * dx - SIN[p.turn] * dz, v = SIN[p.turn] * dx + COS[p.turn] * dz; return u > R[0] && u < R[1] && v > R[2] && v < R[3] && y - p.y < R[4]; });
}
