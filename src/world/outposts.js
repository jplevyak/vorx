// ============================================================================
// The outposts of the third ring: where they lie, what stands in them and how solid it is. Found from the land alone, so the game and those who make its chunks agree.
// Each is a small city to the rest of the game (cities.js, game/conquest.js): it has parts, a ward with its guards, and a gate; but the land under it is left as it was
// ============================================================================
import { abs, floor, hypot, max, min } from '../engine/math.js';
import { HALF, KINDS, allCities, outOf } from './cities.js';
import { getDungeonSites } from './dungeons.js';
import { outcropsNear } from './outcrops.js';
import { allPlaces } from './places.js';
import { onRoad, roadOf } from './roads.js';
import { RING_R } from './rings.js';
import { hash2u, landH, rawH } from './terrain.js';
import { isWet } from './water.js';

export const MANY = 24, REACH = 24; // of one people; how much ground one takes up, from its middle
const GRID = 440, SAMPLE = 560; // squares looked at for a site, and those the walk from which is to be made shorter

const { bunk, crates, lamp, barrier, beacon } = KINDS;
// the solid parts of each kind in its own frame, as in cities.js. level: it stands at the height of the highest ground under it; those that share a name stand at one height. wide: half its size each way
export const OUT_KINDS = {
  bunk, crates, lamp, barrier, beacon,
  derrick: { r: 7, high: 52, solid: [...[[-2.9, -1.9], [1.9, 2.9]].flatMap(([a, b]) => [[a, b, -3, 36, -2.9, -1.9], [a, b, -3, 36, 1.9, 2.9]]), [-0.7, 0.7, -3, 36, -0.7, 0.7], [-4.4, 4.4, 34.5, 46, -4.4, 4.4]] },
  boiler: { r: 6, high: 15, wide: [2, 4], solid: [[-2.2, 2.2, -3, 4.4, -4.2, 3.6], [-0.8, 0.8, 4, 14, -3.6, -2]] },
  main: { r: 4, high: 2, wide: [3, 0.5], solid: [[-3, 3, 0.1, 1.1, -0.5, 0.5]] },
  sump: { r: 3, high: 2, wide: [1.6, 1], solid: [[-1.6, 3, -2, 1.3, -0.9, 0.9]] },
  valve: { r: 2, high: 2, solid: [[-0.55, 0.55, -1, 1.75, -0.55, 0.55]] },
  hut: { r: 6, high: 5, wide: [3.5, 2.7], solid: [[-3.5, 3.5, -3, 0.1, -2.7, 2.7], [-3.5, 3.5, 0, 3.4, -2.7, -2.4], [-3.5, -3.2, 0, 3.4, -2.7, 2.7], [3.2, 3.5, 0, 3.4, -2.7, 2.7], [-3.5, -0.9, 0, 3.4, 2.4, 2.7], [0.9, 3.5, 0, 3.4, 2.4, 2.7], [-0.9, 0.9, 2.5, 3.4, 2.4, 2.7], [-3.8, 3.8, 3.3, 3.8, -3, 3]] },
  plates: { r: 4, high: 6, solid: [[-3, 3, -4, 5, -0.3, 0.3]] },
  corner: { r: 3, high: 9, solid: [[-1.2, 1.2, -4, 7.4, -1.2, 1.2]] },
  bars: { r: 4, high: 6, solid: [[-3, 3, -3, 4.6, -0.25, 0.25]] }, // the gate, until it is broken
  crane: { r: 13, high: 17, wide: [3, 3], solid: [[-3.6, -2.4, -4, 11, -3.6, -2.4], [2.4, 3.6, -4, 11, -3.6, -2.4], [-3.6, -2.4, -4, 11, 2.4, 3.6], [2.4, 3.6, -4, 11, 2.4, 3.6], [-3.8, 3.8, 10.4, 14, -3.8, 3.8]] },
  siding: { r: 12, high: 2, wide: [1.6, 11], solid: [[-1.7, 1.7, -4, 0.05, -11, 11]] },
  wagon: { r: 5, high: 4, solid: [[-1.7, 1.7, 0.2, 3.1, -3.7, 3.7]] },
  mast: { r: 4, high: 47, solid: [[-0.8, 0.8, -3, 41, -0.8, 0.8]] },
};
const FALLEN = [[-0.8, 0.8, -3, 3.4, -0.8, 0.8]]; // what is left of a mast that has been pulled down
const HUT = (u, v, turn) => { const o = { x: u, z: v, turn }, at = (x, z) => outOf(o, x, z); return [['hut', u, v, turn], ['bunk', ...at(-2.3, -0.9), turn, 'bunk', { level: 'hut', up: 0.1, ward: 'post' }], ['beacon', u, v, 0, 'beacon', { level: 'hut', up: 3.6, ward: 'post' }], ['box', ...at(1.9, -1.7), turn, null, { level: 'hut', up: 0.1 }]]; };
const men = (l) => l.map(([id, mob, u, v, stars = 0]) => ({ id, mob, u, v, stars }));
const PLANS = {
  station: { name: 'Pumping Station', jobs: ['valve1', 'valve2', 'valve3'], gates: {},
    guard: men([['husk', 'fission_husk', 4, 4], ['weld', 'arc_welder', -1, 5], ['j1', 'scrap_jack', -7, 8], ['j2', 'scrap_jack', 2, 11]]),
    parts: [['derrick', 0, -9, 0], ['boiler', 9, -3, 0], ['main', 3.6, -2, 0, null, { level: 'main' }], ['main', -2.4, -2, 0, null, { level: 'main' }], ['sump', -7, -2, 0, null, { level: 'main' }],
      ['valve', 9, 2.6, 0, 'valve1'], ['valve', -4.6, -9, 3, 'valve2'], ['valve', -9, 4, 0, 'valve3'], ...HUT(-12, -8, 1), ['lamp', 4, 7, 0], ['crates', 11, 7, 1], ['crates', -14, 2, 0], ['barrier', -4, 14, 0], ['barrier', 4, 14, 0], ['barrier', 15, 2, 1]] },
  fort: { name: 'Rail Fort', jobs: ['mast'], gates: { gate: { name: 'The Fort Gate', hp: 1800 } },
    guard: men([['load', 'heavy_loader', 0, 3], ['c1', 'mortar_crab', -4, -8], ['c2', 'mortar_crab', 4, -10], ['j1', 'scrap_jack', 3, 8]]),
    parts: [...[-12, -6, 6, 12].map((u) => ['plates', u, 12, 0]), ...[-12, -6, 0, 6, 12].map((u) => ['plates', u, -12, 0]), ...[-9, -3, 3, 9].flatMap((v) => [['plates', -15, v, 1], ['plates', 15, v, 1]]), ...[[-15, 12], [15, 12], [-15, -12], [15, -12]].map(([u, v]) => ['corner', u, v, 0]),
      ['bars', 0, 12, 0, 'gate'], ['crane', 9.4, -5.4, 0], ['siding', -9, 0, 0], ['wagon', -9, -4, 0, null, { level: 'siding' }], ['mast', 0, -6, 0, 'mast'], ...HUT(10.4, 5, 3), ['lamp', 4, 10, 0], ['crates', -4.4, 1, 1], ['barrier', -5, 18, 0], ['barrier', 5, 17, 0]] },
};
const NAMES = {
  north: { station: ['Cinder Well', 'Blackwater', 'Old Thirst', 'Number Nine', 'Rust Hollow', 'Deepdraw', 'Ashford Lift', 'The Long Stroke', 'Kettle Rise', 'Saltsump', 'Grindle Bore', 'Last Pressure'],
    fort: ['Anvil Halt', 'Coldrail', 'Sleeper Gate', 'Fort Buffer', 'Slagcross', 'Iron Siding', 'Hammer Junction', 'The Turntable', 'Fort Couple', 'Greyspur', 'Tallow Points', 'End of Steel'] },
};
// raw goods, and never what is made of them
const GOODS = [[['ore_tungsten', 6], ['coal', 14]], [['ore_iron', 16], ['ore_copper', 12]], [['ore_tungsten', 4], ['ore_iron', 10], ['resin', 6]], [['coal', 18], ['ore_copper', 14]]];

// ---------------------------------------------------------------- where
const inNorth = (x, z) => z < 0 && -z > abs(x), R0 = RING_R[2] + 700, R1 = RING_R[3] - 700;
// Those squares of dry level ground, clear of the sea and of all that stands there already, that take the most from the way to the nearest place, one after another
function seek(civ) {
  const land = [], open = [], n = floor(R1 / GRID), taken = [...allPlaces(), ...getDungeonSites(), ...allCities(), ...(roadOf(civ)?.pieces || [])].filter((p) => inNorth(p.x, p.z * 1.4) && hypot(p.x, p.z) > R0 - 4000);
  const off = (x, z) => { let d = 1e9; for (const p of taken) d = min(d, hypot(p.x - x, p.z - z) - (p.type === 'city' ? HALF : 0)); return d; };
  for (let j = -n; j < 0; j++) for (let i = -n; i <= n; i++) {
    const x = floor((i + hash2u(i, j, 99400)) * GRID), z = floor((j + hash2u(i, j, 99401)) * GRID), r = hypot(x, z); if (r < R0 || r > R1 || !inNorth(x, z)) continue;
    const y = rawH(x, z); if (y < 1) continue; const d = off(x, z); if (hash2u(i, j, 99402) < (GRID / SAMPLE) ** 2) land.push([x, z, d]);
    if (y < 4 || y > 27 || d < 420 || abs(x) > -z * 0.94) continue;
    open.push([x, z, 0]);
  }
  const won = ([x, z]) => { let w = 0; for (const s of land) { const dx = s[0] - x, dz = s[1] - z; if (abs(dx) < s[2] && abs(dz) < s[2]) w += max(0, s[2] - hypot(dx, dz)); } return w; };
  const out = []; for (const o of open) o[2] = won(o); open.sort((a, b) => a[2] - b[2]);
  while (out.length < MANY && open.length) {
    // what a square takes off the way only ever grows less as others are chosen: the best of old is looked at again, and put back in its place if it is best no more
    const o = open.pop(), [x, z] = o; o[2] = won(o); if (open.length && o[2] < open[open.length - 1][2]) { let k = open.length; while (k && open[k - 1][2] > o[2]) k--; open.splice(k, 0, o); continue; }
    if (out.some((p) => hypot(p.x - x, p.z - z) < 500) || !dry(x, z) || !flat(x, z) || onRoad(x, z, REACH + 20)) continue;
    out.push({ x, z }); for (const s of land) s[2] = min(s[2], hypot(s[0] - x, s[1] - z));
  }
  return out.map((p, i) => make(civ, i, p.x, p.z));
}
const dry = (x, z) => { for (let k = 0; k < 8; k++) if (rawH(x + 80 * Math.cos(k * Math.PI / 4), z + 80 * Math.sin(k * Math.PI / 4)) < 2.5) return false; return true; };
const flat = (x, z) => { let lo = 99, hi = -99; for (let a = -20; a <= 20; a += 5) for (let b = -20; b <= 20; b += 5) { const y = rawH(x + a, z + b); lo = min(lo, y); hi = max(hi, y); if (hi - lo > 3) return false; } return true; }; // no ledge through its walls
// Streams and rocks are slow to find, so they are only looked for once somebody comes near: then the outpost settles on the nearest ground that is clear of them, no further off than SHIFT
const SHIFT = 120, ASIDE = [[0, 0], ...[45, 80, 118].flatMap((d, n) => Array.from({ length: 8 }, (_, k) => [d * Math.cos((k + n / 3) * Math.PI / 4), d * Math.sin((k + n / 3) * Math.PI / 4)]))].map((p) => p.map(Math.round));
function settle(x0, z0) {
  let next = null;
  for (const [a, b] of ASIDE) {
    const x = x0 + a, z = z0 + b; if ((a || b) && (rawH(x, z) < 3.5 || !flat(x, z) || !dry(x, z) || onRoad(x, z, REACH + 20))) continue;
    if ([[0, 0], [14, 14], [-14, 14], [14, -14], [-14, -14]].some(([u, v]) => isWet(x + u, z + v, 12))) continue;
    if (!outcropsNear(x, z, 16).length) return [x, z]; next ||= [x, z];
  }
  return next || [x0, z0];
}
function make(civ, i, x0, z0) {
  const kind = i % 2 ? 'fort' : 'station', P = PLANS[kind], turn = floor(hash2u(i, 3, 99403) * 4), o = { id: `outpost:${civ}:${i}`, type: 'outpost', civ, kind, ring: 3, turn, name: NAMES[civ][kind][i >> 1], title: P.name, mat: [18, 0.42], gates: P.gates };
  const spin = (u, v) => outOf({ x: 0, z: 0, turn }, u, v); // the whole of it is turned one of four ways
  o.wards = [{ id: 'post', name: o.name, jobs: P.jobs, guard: P.guard.map((g) => { const [u, v] = spin(g.u, g.v); return { ...g, u, v }; }) }]; o.goods = GOODS[floor(hash2u(i, 4, 99403) * GOODS.length)];
  let parts = null, box = null, x = x0, z = z0, set = false; const y = rawH(x0, z0);
  o.settle = () => { if (!set) { set = true; [x, z] = settle(x0, z0); } return o; };
  // where each part stands is not asked for until you are near, for the streams have to be known for it
  const lay = (known = null) => {
    if (parts) return parts; o.settle(); const heights = {}, all = P.parts.map(([k, u, v, t, id = null, more]) => { const [a, b] = spin(u, v); return { kind: k, x: x + a, z: z + b, turn: (t + turn) & 3, id, up: 0, ...more }; });
    const ground = (p) => { const [w, l] = OUT_KINDS[p.kind]?.wide || [0, 0]; let y = landH(p.x, p.z); if (w) for (const s of [-1, 1]) for (const q of [-1, 0, 1]) y = max(y, landH(...outOf(p, s * w, q * l))); return y; };
    if (known) { parts = all.filter((p) => p.kind !== 'box'); parts.forEach((p, i) => { p.y = known.ys[i]; }); box = known.box; return parts; }
    for (const p of all) if (OUT_KINDS[p.kind]?.wide) { const k = p.level || p.kind; heights[k] = max(heights[k] ?? -99, ground(p)); }
    for (const p of all) { p.y = (heights[p.level || p.kind] ?? landH(p.x, p.z)) + p.up; if (p.kind === 'box') box = { x: p.x, y: p.y, z: p.z, yaw: p.turn * Math.PI / 2 }; }
    return (parts = all.filter((p) => p.kind !== 'box'));
  };
  Object.defineProperties(o, { x: { get: () => x, enumerable: true }, z: { get: () => z, enumerable: true }, y: { get: () => (set ? rawH(x, z) : y) }, ready: { get: () => !!parts }, parts: { get: lay }, box: { get: () => { lay(); return box; } } });
  // to be worked out elsewhere, and taken over from there: where it settled and how high each of its parts stands
  o.plan = () => { lay(); return { x, z, ys: parts.map((p) => p.y), box }; };
  o.adopt = (p) => { if (parts) return; set = true; x = p.x; z = p.z; lay(p); };
  o.ground = landH;
  o.depth = (px, py, pz, open = () => false) => {
    if (abs(px - x) > REACH + 6 || abs(pz - z) > REACH + 6) return -1e3; let best = -1e3;
    for (const p of lay()) {
      const K = OUT_KINDS[p.kind], dx = px - p.x, dz = pz - p.z; if (dx * dx + dz * dz > (K.r + 2) ** 2 || (p.kind === 'bars' && open(p.id))) continue;
      const c = COS[p.turn], s = SIN[p.turn], u = c * dx - s * dz, v = s * dx + c * dz, h = py - p.y;
      for (const b of p.kind === 'mast' && open(p.id) ? FALLEN : K.solid) { const d = min(u - b[0], b[1] - u, h - b[2], b[3] - h, v - b[4], b[5] - v); if (d > best) best = d; }
    }
    return best;
  };
  o.roof = (px, py, pz) => lay().some((p) => { if (p.kind !== 'hut') return false; const dx = px - p.x, dz = pz - p.z, h = py - p.y; return abs(COS[p.turn] * dx - SIN[p.turn] * dz) < 3.3 && abs(SIN[p.turn] * dx + COS[p.turn] * dz) < 2.6 && h > 0 && h < 3.4; });
  return o;
}
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1], NONE = [], sought = new Map(); let left = new Set();
const sites = (civ) => { let l = sought.get(civ); if (!l) { sought.set(civ, NONE); sought.set(civ, l = NAMES[civ] ? seek(civ) : NONE); } return l; };
// those of them where the player lived before there were any are left out of that world
export const livedOn = (spots) => sites('north').filter((o) => spots.some((b) => hypot(b.x - o.x, b.z - o.z) < SHIFT + 80) && (o.settle(), spots.some((b) => max(abs(b.x - o.x), abs(b.z - o.z)) < REACH * 2))).map((o) => o.id);
export const leaveOut = (ids) => { left = new Set(ids); };
export const allOutposts = () => sites('north').filter((o) => !left.has(o.id));
export const outpostById = (id) => allOutposts().find((o) => o.id === id) || null;
const near = (x, z) => inNorth(x, z) && x * x + z * z > (RING_R[2] + 400) ** 2 && x * x + z * z < RING_R[3] ** 2;
const by = (o, x, z, r) => abs(o.x - x) < r + SHIFT && abs(o.z - z) < r + SHIFT && abs(o.settle().x - x) < r && abs(o.z - z) < r;
// the outpost whose ground, and pad about it, x, z is on
export function outpostAt(x, z, pad = 0) { if (near(x, z)) for (const o of sites('north')) if (by(o, x, z, REACH + pad) && !left.has(o.id)) return o; return null; }
// the same for those who make the land, whom nobody tells what is left out: nothing grows there either way. Asked for every tree
export function onOutpost(x, z, pad = 0) { if (near(x, z)) for (const o of sites('north')) if (by(o, x, z, 19 + pad)) return true; return false; }
export const outpostsNear = (x, z, r) => (hypot(x, z) + r < R0 ? NONE : allOutposts().filter((o) => hypot(o.x - x, o.z - z) < r));

// ---------------------------------------------------------------- kept in the save: none: those left out; seen: on your map; wars: how each stands, as for a city (conquest.js)
export const freshOutposts = () => ({ none: [], seen: [], wars: {} });
const texts = (l) => (Array.isArray(l) ? [...new Set(l.filter((v) => typeof v === 'string' && v.length < 40))] : []);
export function readOutposts(d) {
  const out = freshOutposts(); if (!d || typeof d !== 'object') return out; out.none = texts(d.none); out.seen = texts(d.seen);
  for (const [k, w] of Object.entries(d.wars && typeof d.wars === 'object' ? d.wars : {})) if (/^outpost:\w+:\d+$/.test(k) && w && typeof w === 'object') out.wars[k] = { down: texts(w.down), won: texts(w.won), open: texts(w.open), done: texts(w.done), hurt: Number.isFinite(w.hurt?.gate) ? { gate: w.hurt.gate } : {}, turns: {} };
  return out;
}
export const isTaken = (s, id) => !!s.wars[id]?.won.length;
export const takenOf = (s, civ) => Object.keys(s.wars).filter((id) => id.startsWith(`outpost:${civ}:`) && isTaken(s, id)).length;
// the nearest that is not yours and not on your map; or, once all are on it, none
export const nextOutpost = (s, x, z) => allOutposts().filter((o) => !isTaken(s, o.id) && !s.seen.includes(o.id)).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0] || null;
