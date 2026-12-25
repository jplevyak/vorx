// ============================================================================
// The old roads: from a landing on the shore to the gate of a capital, and what is left along them of the people who made them.
// Found from the land alone, so the game and those who make its chunks agree; only in worlds begun since there were any (kindOf in terrain.js)
// ============================================================================
import { abs, atan2, cos, floor, hypot, max, min, mix, qRot, sin } from '../engine/math.js';
import { HALF, cityOf, levelLand } from './cities.js';
import { getDungeonSites } from './dungeons.js';
import { SHORES, hash2u, landH, rawH } from './terrain.js';
import { placesNear } from './places.js';
import { RING_R } from './rings.js';

export const STEP = 6; // one length of track, m
const GRID = 24, SPAN = 110; // squares of the map the way is sought on, and how many of them out from the gate
const FARTHEST = SPAN * GRID * 1.5;

// how far open the two leaves of each of the west's seven doorways stand, left and right, in radians; null: they are off their hinges
export const AJAR = [[null, null], [1.9, 1.75], [1.25, 1.1], [0.8, 0.75], [0, 0.65], [0, 0], [0, 0]];
const jambs = [[-3.7, -2.2, -2, 6, -0.8, 0.8], [2.2, 3.7, -2, 6, -0.8, 0.8], [-3.7, 3.7, 5.85, 7.6, -0.8, 0.8]];
const leafOf = (s, a) => (a === null ? [] : a ? [0.35, 1.05, 1.8].map((d) => { const x = s * (2.2 - d * cos(a)), z = d * sin(a), h = 0.2 + 0.2 * abs(cos(a)), v = 0.2 + 0.2 * sin(a); return [x - h, x + h, -0.5, 5.85, z - v, z + v]; }) : [[min(-0.1, s * 2.25), max(0.1, s * 2.25), -0.5, 5.85, -0.35, 0.3]]);
// the solid parts of each kind in its own frame: [x0, x1, y0, y1, z0, z1]; z runs along the road to the gate. r: how much ground it wants, h: how high it is
export const PIECES = {
  track: { r: 3, h: 1, solid: [] }, torn: { r: 3, h: 3, solid: [] }, bare: { r: 3, h: 1, solid: [] }, hang: { r: 3, h: 1, solid: [] },
  signal: { r: 2.5, h: 9, solid: [[-0.4, 0.4, -1, 7.6, -0.4, 0.4]] },
  crane: { r: 9, h: 17, solid: [[-3.6, -2.4, -2, 11, -3.6, -2.4], [2.4, 3.6, -2, 11, -3.6, -2.4], [-3.6, -2.4, -2, 11, 2.4, 3.6], [2.4, 3.6, -2, 11, 2.4, 3.6], [-3.8, 3.8, 10.4, 14, -3.8, 3.8]] },
  booth: { r: 5, h: 5, solid: [[-2, 2, -1.5, 3.7, -2, 2]] },
  teeth: { r: 4.5, h: 2, solid: [[-3.4, -1.8, -1, 1.2, -0.8, 0.8], [-0.8, 0.8, -1, 1.2, -0.8, 0.8], [1.8, 3.4, -1, 1.2, -0.8, 0.8]] },
  walker: { r: 12, h: 9, solid: [[-2.7, 2.7, 0, 5, -4.6, 4.6], [-1.8, 1.8, 5, 6.9, -2.4, 1.6], [-7, -2.7, -1, 3.4, 2, 4], [2.7, 7, -1, 3.4, 2, 4], [-7, -2.7, -1, 3.4, -4, -2], [2.7, 7, -1, 3.4, -4, -2]] },
  engine: { r: 10, h: 8, solid: [[-1.7, 1.7, 0, 4.4, -7.4, 7.6], [-1.9, 1.9, 4.4, 5.4, -7.4, -3.2]] },
  wagon: { r: 6, h: 5, solid: [[-1.7, 1.7, 0.2, 3.1, -3.7, 3.7]] },
  statue: { r: 7, h: 13, solid: [[-3, 3, -2, 1, -3, 3], [-2.2, 2.2, 1, 2.8, -2.2, 2.2], [-1.5, 1.5, 2.8, 11, -1, 1.2]] },
  vent: { r: 3, h: 3, solid: [[-1, 1, -1, 1.1, -1, 1]] },
  markers: { r: 6, h: 2, solid: [] },
  armour: { r: 1.6, h: 3, solid: [[-0.45, 0.45, -0.5, 2.3, -0.4, 0.4]] },
  // the south's
  pave: { r: 3, h: 1, solid: [] }, heaved: { r: 3, h: 1, solid: [] }, worn: { r: 3, h: 1, solid: [] }, span: { r: 3, h: 1, solid: [] },
  helio: { r: 6, h: 17, solid: [[-1.6, 1.6, -2, 1.2, -1.6, 1.6], [-0.6, 0.6, 1.2, 11.5, -0.6, 0.6]] },
  glassman: { r: 1.8, h: 4, solid: [[-0.45, 0.45, -1, 3.2, -0.45, 0.45]] }, frame: { r: 1.8, h: 4, solid: [[-0.45, 0.45, -1, 3.2, -0.45, 0.45]] }, fallen: { r: 2.4, h: 1, solid: [] },
  watcher: { r: 1.8, h: 4, solid: [[-0.45, 0.45, -1, 3.2, -0.45, 0.45]] },
  lampost: { r: 1.5, h: 5, solid: [[-0.25, 0.25, -1, 4.4, -0.25, 0.25]] },
  mast: { r: 13, h: 5, solid: [[-1.5, 1.5, -0.5, 3, -11, 6], [-1.7, 1.7, -2, 1.6, 8.6, 12]] },
  pool: { r: 8.5, h: 2, solid: [[-7, 7, -2, 0.8, -7, -6], [-7, 7, -2, 0.8, 6, 7], [-7, -6, -2, 0.8, -6, 6], [6, 7, -2, 0.8, -6, -1.6], [6, 7, -2, 0.8, 1.6, 6]] },
  jar: { r: 1.5, h: 2, solid: [[-0.6, 0.6, -0.5, 1, -0.9, 0.9]] },
  stage: { r: 10.5, h: 7, solid: [[-4, 4, -3, 0.9, -4, 4], [-3.7, -3.3, 0.9, 5, -3.7, -3.3], [3.3, 3.7, 0.9, 5, -3.7, -3.3], [-1.5, 1.5, 0.9, 1.6, -2.9, -0.9]] },
  // the west's
  flags: { r: 3, h: 1, solid: [] }, sunk: { r: 3, h: 1, solid: [] }, sparse: { r: 3, h: 1, solid: [] }, slab: { r: 3, h: 1, solid: [] },
  ...Object.fromEntries(AJAR.map(([l, r], i) => [`door${i + 1}`, { r: 5, h: 9, solid: [...jambs, ...leafOf(-1, l), ...leafOf(1, r)] }])),
  darklamp: { r: 1.4, h: 3, solid: [[-0.4, 0.4, -0.5, 1.9, -0.4, 0.4]] }, heldlamp: { r: 1.4, h: 3, solid: [[-0.4, 0.4, -0.5, 1.9, -0.4, 0.4]] },
  hooded: { r: 2.2, h: 6, solid: [[-1.1, 1.1, -1.5, 0.95, -1, 1], [-0.6, 0.6, 0.95, 5, -0.6, 0.6]] },
  needle: { r: 8, h: 3, solid: [[-0.8, 0.8, -0.5, 1.4, 0.4, 5.4], [-0.6, 1.4, -0.5, 1.1, -5.6, -0.4], [-1.1, 1.1, -1, 0.9, 5.4, 7.6]] },
  wards: { r: 6.5, h: 3, solid: Array.from({ length: 7 }, (_, k) => { const x = 4.2 * cos(k / 3.5 * Math.PI), z = 4.2 * sin(k / 3.5 * Math.PI); return [x - 0.4, x + 0.4, -0.8, k === 2 ? 1.2 : 2.6, z - 0.4, z + 0.4]; }) },
  bench: { r: 3, h: 2, solid: [[-1.5, 1.5, -0.8, 0.66, -0.4, 0.4], [-0.3, 0.3, -0.8, 1, 1.05, 1.65]] },
  house: { r: 6, h: 4, solid: [[-3, -2.5, -1.5, 3.3, -2.5, 2.5], [2.5, 3, -1.5, 1.9, -2.5, 2.5], [-3, 3, -1.5, 2.5, -2.5, -2], [-3, -0.6, -1.5, 3.3, 2, 2.5], [0.6, 3, -1.5, 1.9, 2, 2.5], [-3, 3, -1.5, 0.1, -2.5, 2.5], [-0.9, 0.9, -1, 0.24, 2.5, 3.3]] },
  tombs: { r: 5.5, h: 2, solid: [[-3.6, -2.6, -1, 1.2, -0.2, 0.2], [-0.5, 0.5, -1, 1.5, -0.2, 0.2], [2.6, 3.6, -1, 1, -0.2, 0.2], [-2.1, -1.1, -1, 1.1, 2.8, 3.2], [1.1, 2.1, -1, 1.3, 2.8, 3.2]] },
  // the east's
  rootway: { r: 3, h: 1, solid: [] }, lifted: { r: 3, h: 1, solid: [] }, stepping: { r: 3, h: 1, solid: [] }, rootspan: { r: 3, h: 1, solid: [] },
  moongate: { r: 5.5, h: 10, solid: [[-3.7, -2.4, -1, 5, -0.6, 0.6], [2.4, 3.7, -1, 5, -0.6, 0.6]] },
  ...Object.fromEntries(['goodtree', 'halftree', 'sicktree'].map((k) => [k, { r: 2.4, h: 9, solid: [[-0.45, 0.45, -0.5, 6, -0.45, 0.45]] }])),
  ...Object.fromEntries(['shrine', 'sickshrine'].map((k) => [k, { r: 2, h: 3, solid: [[-0.95, 0.95, -0.8, 0.4, -0.8, 0.8], [-0.7, 0.7, 0.4, 2.1, -0.6, 0.1]] }])),
  ...Object.fromEntries(['podlamp', 'sickpod'].map((k) => [k, { r: 1.2, h: 4, solid: [[-0.15, 0.15, -0.5, 3, -0.15, 0.15]] }])),
  strangled: { r: 6.5, h: 10, solid: [[-3.4, 3.4, -1.5, 0.15, -2.6, 2.6], [-3.2, -2.8, -1, 3, -2.4, 2.4], [2.8, 3.2, -1, 2.7, -2.4, 2.4], [-3, 3, -1, 3, -2.4, -2], [-3, -0.7, -1, 3, 2, 2.4], [0.7, 3, -1, 2.1, 2, 2.4], [-1.3, 0.1, 3.4, 7, -1.5, -0.1]] },
  saw: { r: 4, h: 4, solid: [[-0.15, 0.15, -0.5, 3.6, -1.5, 1.5], [-3.6, -0.4, -0.5, 2.3, -0.9, 0.9]] }, ironwood: { r: 5, h: 12, solid: [[-1.2, 1.2, -1, 8.4, -1.2, 1.2]] }, stumps: { r: 6, h: 1.5, solid: [] },
  monkey: { r: 1.6, h: 3, solid: [[-0.5, 0.5, -0.7, 2, -0.5, 0.5]] }, table: { r: 3.5, h: 1.5, solid: [[-0.95, 0.95, -0.6, 0.48, -0.95, 0.95], [1.6, 2.2, -0.4, 0.5, 0.6, 1.2]] }, pilgrim: { r: 1.6, h: 3, solid: [[-0.5, 0.5, -0.5, 1.7, -0.5, 0.5]] },
  burner: { r: 4, h: 5, solid: [[-1.2, 1.2, -1, 0.9, -1.2, 1.2], [-1.3, 1.3, 0.9, 3.6, -0.15, 0.15]] },
};
// what stands by the road of each people: [how much of the way to the gate, kind, how far to the side (0: whichever is leveller), more]. lie: how far it leans with the ground, 0 to 1
const beside = (at, kind, side, more = {}) => ({ at, kind, side, ...more });
const ROWS = Array.from({ length: 8 }, (_, i) => [-1, 1].map((s) => beside(0.88 + i * 0.012, 'armour', s * 4.6, { turn: -s * Math.PI / 2, roll: i === 5 && s > 0 ? 1.5 : i === 2 && s < 0 ? 0.16 : 0, lift: i === 5 && s > 0 ? 0.3 : 0 }))).flat();
// the mirrors along the south's causeway: at first more frames than glass, and before the gate those that still turn to whoever comes
const glass = () => Array.from({ length: 18 }, (_, i) => [-1, 1].map((s) => { const r = hash2u(i, s, 99310), t = 0.1 + i * 0.041; return beside(t, r < 0.42 - t * 0.4 ? 'fallen' : r < 0.95 - t * 0.7 ? 'frame' : 'glassman', s * 4.2, { turn: -s * Math.PI / 2 + (r - 0.5) * 0.5, lean: r < 0.3 ? 0.1 : 0 }); })).flat();
const WATCHERS = Array.from({ length: 6 }, (_, i) => [-1, 1].map((s) => beside(0.865 + i * 0.022, 'watcher', s * 4.4, { turn: -s * Math.PI / 2 }))).flat();
const ALONG = {
  north: () => [
    beside(0.03, 'crane', 8.5), beside(0.09, 'signal', 3.4, { lean: 0.12 }), beside(0.14, 'wagon', -5.5, { roll: 1.42, lift: 1, turn: 0.4, lie: 1 }),
    beside(0.2, 'booth', 5.4), beside(0.2, 'teeth', -6.4), beside(0.215, 'teeth', -8.2), beside(0.25, 'signal', -3.4),
    beside(0.31, 'walker', 15, { turn: 2.2, roll: 0.24, lift: -1.45, lie: 1 }), beside(0.37, 'markers', -9, { lie: 1 }),
    beside(0.45, 'wagon', 3.6, { turn: 0.55, roll: 0.3, lift: -0.35, lie: 1 }), beside(0.462, 'wagon', -4.4, { turn: -0.9, roll: -1.4, lift: 1, lie: 1 }), beside(0.48, 'engine', 6.8, { turn: 0.42, roll: 0.5, lift: -0.75, lie: 1 }), beside(0.5, 'signal', -3.6, { lean: 0.5 }),
    beside(0.56, 'ruin', 0, { r: 7 }), beside(0.61, 'signal', 3.4),
    beside(0.66, 'statue', 9, { turn: -Math.PI / 2 }), beside(0.66, 'vent', 9, { by: 5.2, turn: Math.PI }),
    beside(0.71, 'markers', 9, { lie: 1 }), beside(0.725, 'markers', -9, { lie: 1 }), beside(0.76, 'walker', -14, { turn: -0.7, roll: -0.3, lift: -0.9, lie: 1 }), beside(0.77, 'signal', 3.4, { lean: 0.2 }),
    beside(0.82, 'booth', 5.4), beside(0.82, 'booth', -5.4, { turn: Math.PI }), beside(0.832, 'teeth', 7), beside(0.832, 'teeth', -7), beside(0.85, 'teeth', 9), beside(0.85, 'teeth', -9), ...ROWS,
  ],
  south: () => [
    beside(0.035, 'helio', 8, { turn: Math.PI }), beside(0.075, 'lampost', -3.6), ...glass(),
    beside(0.17, 'mast', 0, { off: 19, turn: 0.5, lift: -0.65, lie: 1 }), beside(0.23, 'lampost', 3.6), beside(0.3, 'pool', 0, { off: 14, lie: 1 }),
    beside(0.4, 'burner', 0, { off: 13, turn: 0.3 }), beside(0.45, 'lampost', -3.6), beside(0.5, 'pool', 0, { off: 14, turn: Math.PI / 2, lie: 1, holds: 'jar' }),
    beside(0.575, 'ruin', 0, { r: 7 }), beside(0.65, 'stage', 0, { off: 16, faces: true }), beside(0.7, 'lampost', 3.6), beside(0.76, 'mast', 0, { off: 19, turn: -0.6, lift: -0.65, lie: 1 }),
    beside(0.84, 'lampost', 3.6), beside(0.84, 'lampost', -3.6), ...WATCHERS,
  ],
  // seven doorways over the way, one after another; before the last a lamp is held up for whoever turns the lock, and goes out if you come near it
  west: () => [
    ...[0.06, 0.18, 0.31, 0.45, 0.59, 0.73, 0.92].map((at, i) => beside(at, `door${i + 1}`, 0, { on: true })),
    ...[0.09, 0.13, 0.22, 0.27, 0.35, 0.4, 0.49, 0.54, 0.63, 0.68, 0.77, 0.82].map((at, i) => beside(at, 'darklamp', i & 1 ? -3.4 : 3.4, { lean: i % 5 === 3 ? 0.5 : 0 })),
    beside(0.115, 'needle', 0, { off: 14, turn: 0.6, lie: 1 }), beside(0.2, 'tombs', 0, { off: 12, lie: 1 }), beside(0.25, 'bench', 0, { off: 8, faces: true }), beside(0.38, 'wards', 0, { off: 14, lie: 1 }),
    beside(0.52, 'ruin', 0, { r: 7 }), beside(0.56, 'tombs', 0, { off: 12, lie: 1 }), beside(0.66, 'house', 0, { off: 13, faces: true }), beside(0.7, 'needle', 0, { off: 14, turn: -0.8, lie: 1 }),
    ...Array.from({ length: 6 }, (_, i) => [-1, 1].map((s) => beside(0.785 + i * 0.02, 'hooded', s * 6, { turn: s * Math.PI / 2 }))).flat(), // with their backs to the way
    beside(0.92, 'heldlamp', 2.9, { by: -3 }),
  ],
  // the trees and the lamps are well at the shore and sick at the gate
  east: () => [
    beside(0.05, 'moongate', 0, { on: true }), ...Array.from({ length: 15 }, (_, i) => [-1, 1].map((s) => { const r = hash2u(i, s, 99320), t = 0.09 + i * 0.049 + s * 0.006, q = t + (r - 0.5) * 0.25; return beside(t, q < 0.42 ? 'goodtree' : q < 0.62 ? 'halftree' : 'sicktree', s * (5 + r * 1.6), { turn: r * 6 }); })).flat(),
    ...[0.075, 0.17, 0.27, 0.37, 0.47, 0.57, 0.67, 0.77].map((t, i) => beside(t, t < 0.5 ? 'podlamp' : 'sickpod', i & 1 ? -2.8 : 2.8, { turn: i & 1 ? 0 : Math.PI })),
    beside(0.12, 'shrine', 3.4, { faces: true }), beside(0.2, 'monkey', -3.4, { faces: true }), beside(0.33, 'shrine', -3.4, { faces: true }), beside(0.25, 'strangled', 0, { off: 16, faces: true }),
    beside(0.4, 'ironwood', 0, { off: 16, by: 2.9 }), beside(0.4, 'saw', 0, { beside: 'ironwood', iron: true }), beside(0.44, 'stumps', 0, { off: 15, lie: 1 }), beside(0.5, 'ruin', 0, { r: 7, off: 13 }),
    beside(0.54, 'shrine', 3.4, { faces: true }), beside(0.6, 'table', 0, { off: 11, turn: 0.8 }), beside(0.68, 'strangled', 0, { off: 16, faces: true }), beside(0.72, 'sickshrine', -3.4, { faces: true }), beside(0.81, 'sickshrine', 3.4, { faces: true }),
    ...Array.from({ length: 7 }, (_, i) => [-1, 1].map((s) => beside(0.835 + i * 0.021, 'pilgrim', s * (3.6 + (i % 3) * 0.7), { turn: -s * 0.12 }))).flat(), // all of them turned to the gate
  ],
};
export const SINCE = { north: 2, south: 3, west: 4, east: 5 }, TOWARDS = { north: [0, 1], south: [0, 1], west: [1, 0], east: [-1, 0] }; // and on which side of its capital it comes in // from which kind of world on (kindOf)
const BED = { north: { whole: 'track', torn: 'torn', bare: 'bare', hang: 'hang' }, south: { whole: 'pave', torn: 'heaved', bare: 'worn', hang: 'span' }, west: { whole: 'flags', torn: 'sunk', bare: 'sparse', hang: 'slab' }, east: { whole: 'rootway', torn: 'lifted', bare: 'stepping', hang: 'rootspan' } }; // what the way is made of: whole, broken, half gone, and over a stream
export const TORN = { north: [[0.115, 0.135], [0.295, 0.32], [0.44, 0.5], [0.75, 0.775]], south: [[0.15, 0.2], [0.33, 0.42], [0.73, 0.78]], west: [[0.08, 0.14], [0.36, 0.41], [0.64, 0.72]], east: [[0.24, 0.28], [0.38, 0.45], [0.65, 0.98]] }; // where the way itself is broken

// the way from the gate down to the shore over the easiest ground, by the shortest path on a map of squares; in lengths of STEP from the shore to the gate
function wayTo(c) {
  const N = SPAN * 2 + 1, gx = c.x + TOWARDS[c.civ][0] * (HALF + 6), gz = c.z + TOWARDS[c.civ][1] * (HALF + 6), keep = [...getDungeonSites().filter((s) => hypot(s.x - gx, s.z - gz) < FARTHEST).map((s) => [s.x, s.z, s.gridN * s.cellSize * 0.75 + 20]), ...placesNear(gx, gz, FARTHEST).map((p) => [p.x, p.z, p.type === 'landmark' ? 60 : 55])];
  const X = (k) => gx + (k % N - SPAN) * GRID, Z = (k) => gz + (floor(k / N) - SPAN) * GRID, H = new Map(), h = (k) => { let v = H.get(k); if (v === undefined) H.set(k, v = rawH(X(k), Z(k))); return v; };
  const cost = new Float64Array(N * N).fill(1e18), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [];
  const push = (d, k) => { let i = heap.push([d, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i; for (const q of [i * 2 + 1, i * 2 + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  const start = SPAN * N + SPAN; let end = -1, far = 0; cost[start] = 0; push(0, start);
  while (heap.length) {
    const [d, k] = pop(); if (done[k]) continue; done[k] = 1;
    const i = k % N, j = floor(k / N), out = hypot(i - SPAN, j - SPAN) * GRID; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue;
    if (h(k) < 2.6 && [k - 1, k + 1, k - N, k + N].some((q) => h(q) < 0)) { if (out > far) { far = out; end = k; } if (out > 950) break; } // a shore far enough off to be worth a road; or else the farthest there is
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const q = k + a + b * N; if (q === k || done[q] || h(q) < 0.7) continue; const x = X(q), z = Z(q);
      if (max(abs(x - c.x), abs(z - c.z)) < HALF + 5 || keep.some((s) => hypot(s[0] - x, s[1] - z) < s[2])) continue;
      const l = hypot(a, b) * GRID; let s = 0, was = h(k), low = 1e9;
      for (let t = 1; t < 5; t++) { const y = t < 4 ? rawH(mix(X(k), x, t / 4), mix(Z(k), z, t / 4)) : h(q); s = max(s, abs(y - was) / l * 4); low = min(low, y); was = y; if (d + l * s * s * 60 > cost[q]) break; } // a ledge between two squares is as bad as a steep one
      const e = d + l * (1 + s * s * 60 + (low < 1.8 ? 0.6 : 0)); if (e < cost[q]) { cost[q] = e; from[q] = k; push(e, q); }
    }
  }
  if (end < 0) return null;
  let P = []; for (let k = end; k >= 0; k = from[k]) P.push([X(k), Z(k)]);
  for (let t = 0; t < 3; t++) P = P.map((p, i) => (i && i < P.length - 1 ? [0, 1].map((q) => (P[i - 1][q] + 2 * p[q] + P[i + 1][q]) / 4) : p));
  const [a, b] = P, l = hypot(a[0] - b[0], a[1] - b[1]) || 1; let to = [a[0] + (a[0] - b[0]) / l * 40, a[1] + (a[1] - b[1]) / l * 40]; // and on into the sea
  if (SHORES > 4 && rawH(...to) > 0) for (let k = 0, low = 1e9; k < 16; k++) { const t = k / 8 * Math.PI, q = [a[0] + cos(t) * 40, a[1] + sin(t) * 40], y = rawH(...q); if (y < low && (q[0] - a[0]) * (a[0] - b[0]) + (q[1] - a[1]) * (a[1] - b[1]) > -10) { low = y; to = q; } } // straight on is a spit: turn to the water (in the first worlds with roads they lie as they did)
  P.unshift(to);
  const out = [P[0]]; let [x, z] = P[0];
  for (let i = 1; i < P.length;) { const dx = P[i][0] - x, dz = P[i][1] - z, d = hypot(dx, dz); if (d < STEP) { i++; continue; } x += dx / d * STEP; z += dz / d * STEP; out.push([x, z]); }
  return out;
}
const roads = new Map();
// { civ, city, way: [x, z] from the shore to the gate, pieces: what stands by it, box }, or null
export function roadOf(civ) {
  if (roads.has(civ)) return roads.get(civ);
  roads.set(civ, null); if (!(SHORES >= SINCE[civ])) return null; // while it is sought there is none
  const city = cityOf(civ), way = city && wayTo(city); if (!way || way.length < 40) return null;
  const pieces = [], n = way.length;
  ALONG[civ]().forEach((p, i) => {
    const k = min(n - 2, max(1, floor(p.at * n))), [x, z] = way[k], dx = way[k + 1][0] - way[k - 1][0], dz = way[k + 1][1] - way[k - 1][1], l = hypot(dx, dz), fx = dx / l, fz = dz / l, by = p.by || 0;
    const r = p.r || PIECES[p.kind].r, at = (s) => [x + fz * s + fx * by, z - fx * s + fz * by];
    const rough = (s) => { const [a, b] = at(s), h = rawH(a, b); let w = h < 1.2 ? 50 : 0; for (const [u, v] of [[r, 0], [-r, 0], [0, r], [0, -r]]) w = max(w, abs(rawH(a + u * 0.7, b + v * 0.7) - h)); return w; };
    const off = p.off || 12, side = p.on ? 0 : p.beside ? pieces.find((q) => q.kind === p.beside)?.side ?? off : p.side || (rough(off) < rough(-off) ? off : -off), [px, pz] = at(side), yaw = atan2(fx, fz) + (p.faces ? -Math.sign(side) * Math.PI / 2 : p.turn || 0);
    if (rawH(px, pz) < 0.9 && !['crane', 'helio', 'moongate'].includes(p.kind)) return; // these may stand in the shallows
    pieces.push({ ...p, i, side, r, x: px, z: pz, yaw });
  });
  const X = way.map((p) => p[0]), Z = way.map((p) => p[1]), pad = 60;
  const road = { civ, city, way, pieces, box: [min(...X) - pad, max(...X) + pad, min(...Z) - pad, max(...Z) + pad] };
  roads.set(civ, road); return road;
}
const NEAR = RING_R[2] + 800;
const nearest = (x, z, pad = 0) => {
  if (SHORES < 2 || x * x + z * z < NEAR * NEAR) return null;
  const r = roadOf(abs(x) > abs(z) ? (x > 0 ? 'east' : 'west') : z > 0 ? 'south' : 'north'); return r && x > r.box[0] - pad && x < r.box[1] + pad && z > r.box[2] - pad && z < r.box[3] + pad ? r : null;
};
// is x, z on the ground a road takes up, or what stands by it? pieces: only the latter
export function onRoad(x, z, pad = 0, pieces = false) {
  const R = nearest(x, z, pad); if (!R) return false;
  if (!pieces) { const l = (3.2 + pad) * (3.2 + pad); for (const p of R.way) { const a = p[0] - x, b = p[1] - z; if (a * a + b * b < l) return true; } }
  for (const p of R.pieces) { const a = p.x - x, b = p.z - z, r = p.r + pad; if (a * a + b * b < r * r) return true; }
  return false;
}
// the ruin that lies by a road, if it is in this square of the land
export function roadRuin(x0, z0, size) { const p = nearest(x0 + size / 2, z0 + size / 2, size)?.pieces.find((q) => q.kind === 'ruin'); return p && p.x >= x0 && p.x < x0 + size && p.z >= z0 && p.z < z0 + size ? p : null; }

// ---------------------------------------------------------------- its parts as they lie, to be drawn and walked into
// the turn that brings y to up and z as near as may be to f
function facing(up, f) {
  const d = up[0] * f[0] + up[1] * f[1] + up[2] * f[2]; let z = f.map((v, i) => v - up[i] * d); const l = hypot(...z); z = z.map((v) => v / l);
  const x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]], y = up, t = x[0] + y[1] + z[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (y[1] > x[0] && y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  if (x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
const lean = (x, z, d, k) => { const gx = (landH(x + d, z) - landH(x - d, z)) / (2 * d) * k, gz = (landH(x, z + d) - landH(x, z - d)) / (2 * d) * k, l = hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
const rolled = (q, a) => { const s = sin(a / 2), c = cos(a / 2); return [q[0] * c + q[1] * s, q[1] * c - q[0] * s, q[2] * c + q[3] * s, q[3] * c - q[2] * s]; }; // turned about its own z
const laid = new Map();
// every part of a road: { kind, x, y, z, q, seed }. The streams that cross it have to be known for this, so it is not asked for until you are near
export function roadParts(R) {
  let L = laid.get(R.civ); if (L) return L; L = []; const n = R.way.length;
  const ends = R.way.map(([x, z]) => { const h = landH(x, z), was = levelLand(rawH(x, z), x, z); return [x, max(h, was - 0.35), z, was - h > 0.5]; });
  for (let i = 0; i < n - 1; i++) {
    const a = ends[i], b = ends[i + 1], t = i / n, r = hash2u(i, 7, 99300), broken = TORN[R.civ].some(([u, v]) => t > u && t < v); if (a[1] < -5) continue;
    const what = a[3] || b[3] || abs(a[1] - b[1]) > STEP * 0.8 ? 'hang' : r < (broken ? 0.45 : 0.05) ? 'torn' : r < (broken ? 0.7 : 0.17) ? 'bare' : r > 0.97 ? null : 'whole'; if (!what) continue; const kind = BED[R.civ][what];
    const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; L.push({ kind, x, y: (a[1] + b[1]) / 2, z, q: facing(lean(x, z, 1.5, what === 'hang' ? 0 : 1), [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((v) => v / hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))), seed: r });
  }
  for (const p of R.pieces) {
    if (p.kind === 'ruin') continue; const k = p.lie || 0, up = lean(p.x, p.z, 3, k); let y = landH(p.x, p.z);
    if (!k) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) y = min(y, landH(p.x + u * min(p.r, 4) * 0.5, p.z + v * min(p.r, 4) * 0.5) + 0.5); // what stands upright is sunk in on the high side
    L.push({ kind: p.kind, x: p.x, y: y + (p.lift || 0), z: p.z, q: rolled(facing(up, [sin(p.yaw), 0, cos(p.yaw)]), (p.roll || 0) + (p.lean || 0)), seed: hash2u(p.i, 9, 99300), ...(p.iron ? { mat: 18, pale: false } : null) });
    if (p.holds) { const o = L[L.length - 1], d = qRot(o.q, 1.6, 0.12, -1.4); L.push({ ...o, kind: p.holds, x: o.x + d[0], y: o.y + d[1], z: o.z + d[2] }); }
  }
  const [mat, pale] = { north: [18, false], south: [18, true], west: [17, false], east: [17, true] }[R.civ]; for (const p of L) { p.mat ??= mat; p.pale ??= pale; } // iron, white alloy, obsidian, heartwood
  laid.set(R.civ, L); return L;
}
// the roads within r of x, z
export const roadsNear = (x, z, r) => { const R = nearest(x, z, r); return R ? [R] : []; };
const solids = new Map(), CELL = 24;
function solidAt(R, x, z) {
  let g = solids.get(R.civ);
  if (!g) { g = new Map(); for (const p of roadParts(R)) { const K = PIECES[p.kind]; if (!K.solid.length) continue; const r = max(K.r, K.h) + 1; for (let i = floor((p.x - r) / CELL); i <= floor((p.x + r) / CELL); i++) for (let j = floor((p.z - r) / CELL); j <= floor((p.z + r) / CELL); j++) { const k = i * 100003 + j; if (!g.has(k)) g.set(k, []); g.get(k).push(p); } } solids.set(R.civ, g); }
  return g.get(floor(x / CELL) * 100003 + floor(z / CELL));
}
// how deep a point is in the iron and stone beside a road; negative outside
export function roadD(x, y, z) {
  const R = nearest(x, z), L = R && solidAt(R, x, z); if (!L) return -1e3; let best = -1e3;
  for (const p of L) { const [u, h, v] = qRot([-p.q[0], -p.q[1], -p.q[2], p.q[3]], x - p.x, y - p.y, z - p.z); for (const s of PIECES[p.kind].solid) best = max(best, min(u - s[0], s[1] - u, h - s[2], s[3] - h, v - s[4], s[5] - v)); }
  return best;
}
