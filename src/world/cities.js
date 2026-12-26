// ============================================================================
// The capitals of the third ring: where they lie, how the land is levelled for them, what stands in them and how solid it is.
// Pure, and the same in the page and the worker. The meshes are in citymesh.js; what happens in them is in game/conquest.js
// ============================================================================
import { CHK, abs, floor, hypot, max, min, mix, sstep } from '../engine/math.js';
import { getDungeonSites } from './dungeons.js';
import { placesNear } from './places.js';
import { RING_R } from './rings.js';
import { FIRST_SEED, SHORES, WORLD_SEED, hash2u, rawH } from './terrain.js';

export const HALF = 212, SKIRT = 90; // the level ground reaches this far from the middle, and as much further it slopes back into the land
export const WALL = 186, WALK = 14; // how far out the middle of the outer wall is; how high its walk
export const FLOOR = 0.06; // the paving, over the levelled ground

const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
// a floor h across each way from the middle, from y0 to y1, with a hole for a lift at x, z; and a parapet round one, open to the west for as much as gap each way
const pierced = (h, y0, y1, x, z, r = 3) => [[-h, h, y0, y1, z + r, h], [-h, h, y0, y1, -h, z - r], [-h, x - r, y0, y1, z - r, z + r], [x + r, h, y0, y1, z - r, z + r]].filter((s) => s[1] > s[0] && s[5] > s[4]);
const rim = (h, y0, y1, gap = 0) => [[-h, h, y0, y1, -h, 1 - h], [-h, h, y0, y1, h - 1, h], [h - 1, h, y0, y1, -h, h], ...(gap ? [[-h, 1 - h, y0, y1, -h, -gap], [-h, 1 - h, y0, y1, gap, h]] : [[-h, 1 - h, y0, y1, -h, h]])];
export const HALL_PIERS = [[-30, 4], [16, 4], [16, -26], [0, -26], [34, 34], [-34, 34], [36, -30], [-16, 30]];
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
  // the tower of the south. base: its first storey, a hall 24 high with the garden on top at 40; mid: from there the observatory's floor at 74 and the summit at 104. Each has a hole where a lift goes up
  base: { r: 69, solid: [[-48, -44, -3, 24, -48, 18], [-48, -44, -3, 24, 22, 48], [-48, -44, -3, 14, 18, 22], [-48, -44, 19, 24, 18, 22], [44, 48, -3, 24, -48, 48], [-48, 48, -3, 24, -48, -44], [-48, -5, -3, 24, 44, 48], [5, 48, -3, 24, 44, 48], [-5, 5, 9, 24, 44, 48],
    ...pierced(48, 24, 40, -30, -30), ...rim(48, 40, 41.2, 2.5), ...HALL_PIERS.map(([x, z]) => [x - 1.8, x + 1.8, -1, 24, z - 1.8, z + 1.8])] },
  mid: { r: 50, solid: [[-26, 26, 0, 30, -26, 26], ...pierced(34, 30, 34, 0, -30), ...rim(34, 34, 35.2), [-26, -24, 34, 50, -26, 26], [24, 26, 34, 50, -26, 26], [-26, 26, 34, 50, 24, 26], [-26, -3, 34, 50, -26, -24], [3, 26, 34, 50, -26, -24], [-3, 3, 41, 50, -26, -24], ...pierced(26, 50, 60, 18, 0), ...pierced(30, 60, 64, 18, 0), ...rim(30, 64, 65.2), [-5, 5, 34, 46, -5, 5]] },
  crown: { r: 44, solid: [[-29.5, -26.5, 0, 22, -29.5, -26.5], [26.5, 29.5, 0, 22, -29.5, -26.5], [-29.5, -26.5, 0, 22, 26.5, 29.5], [26.5, 29.5, 0, 22, 26.5, 29.5]] },
  pylon: { r: 18, solid: [[-12, 12, -43, 0, -12, 12], [-12, 12, 0, 1.2, -12, -11], [-12, 12, 0, 1.2, 11, 12], [-12, -11, 0, 1.2, -12, 12]] },
  bridge: { r: 17, solid: [[-16.3, 16.3, -0.4, 0, -2.5, 2.5]] },
  lift: { r: 5, solid: [[-3, 3, -0.4, 0.1, -3, 3], [2.3, 2.9, 0, 1.35, 2.3, 2.9]] },
  mirror: { r: 2, solid: [[-0.75, 0.75, -0.5, 2.05, -0.75, 0.75]] },
  eye: { r: 2, solid: [[-0.8, 0.8, -0.5, 1.9, -0.8, 0.8]] },
  lantern: { r: 3, solid: [[-0.9, 0.9, -0.5, 2.6, -0.9, 0.9]] },
  sunglass: { r: 3, solid: [[-1.2, 1.2, -0.5, 3.4, -1.2, 1.2]] },
  planter: { r: 4, solid: [[-2, 2, -0.5, 4, -2, 2]] },
  glasshouse: { r: 16, solid: [[-13, 13, -1, 7, -6, 6]] },
  dish: { r: 5, solid: [[-0.4, 0.4, -1, 4.5, -0.4, 0.4]] },
  // the city under the west. pave, flag, lining: what its ground, floors and walls are faced with; the rock behind them is solid of itself (delved below)
  pave: { r: 17, solid: [] }, flag: { r: 9, solid: [] }, lining: { r: 4, solid: [] }, lining4: { r: 4, solid: [] },
  steps: { r: 16, solid: [[-6, 6, 0, 14, -14, 14, 1], [-6, 6, -1, 14, 13.8, 14.4]] },
  barrow: { r: 29, solid: [[-13, -6, -1, 12, -25, 12], [6, 13, -1, 12, -25, 12], [-13, -5, -1, 12, 12, 24], [5, 13, -1, 12, 12, 24], [-13, 13, 0, 12, -25, -24], [-13, 13, 9, 12, -25, 24], [-9, 9, 12, 17, -20, 18], [-5, 5, 17, 22, -14, 12]] },
  robbed: { r: 28, solid: [[-9, -6, -1, 3.5, -24, 8], [6, 9, -1, 2.2, -24, 11], [-9, 9, 0, 4.5, -25, -24]] },
  portal: { r: 7, solid: [[-6.5, -5, -0.5, 10.5, -0.8, 0.8], [5, 6.5, -0.5, 10.5, -0.8, 0.8], [-6.5, 6.5, 9, 10.5, -0.8, 0.8]] },
  stele: { r: 2, solid: [[-0.8, 0.8, -0.5, 2.6, -0.4, 0.4]] },
  namering: { r: 2, solid: [[-0.8, 0.8, -0.5, 1.7, -0.8, 0.8]] },
  mouth: { r: 2, solid: [[-0.9, 0.9, -0.5, 2.9, -0.7, 0.7]] },
  soullamp: { r: 2, solid: [[-0.45, 0.45, -0.5, 2.2, -0.45, 0.45]] },
  greatlamp: { r: 4, solid: [[-1.5, 1.5, -0.5, 6, -1.5, 1.5]] },
  brazier: { r: 3, solid: [[-0.8, 0.8, -0.5, 2.2, -0.8, 0.8]] },
  sarcophagus: { r: 3, solid: [[-1, 1, -0.5, 1.3, -1.8, 1.8]] },
  column: { r: 3, solid: [[-1.1, 1.1, -0.5, 10, -1.1, 1.1]] },
  pillar: { r: 5, solid: [[-2, 2, -0.5, 22, -2, 2]] },
  tomb: { r: 7, solid: [[-4, 4, -1, 6, -5, 5]] },
  obelisk: { r: 3, solid: [[-0.9, 0.9, -1, 12, -0.9, 0.9]] },
  graves: { r: 6, solid: [[-3.6, -2.6, -1, 1.2, -0.2, 0.2], [-0.5, 0.5, -1, 1.5, -0.2, 0.2], [2.6, 3.6, -1, 1, -0.2, 0.2], [-2.1, -1.1, -1, 1.1, 2.8, 3.2], [1.1, 2.1, -1, 1.3, 2.8, 3.2]] },
  chapel: { r: 15, solid: [[-11, 11, -1, 6, -8, -7.3], [-11, -10.3, -1, 6, -8, 8], [10.3, 11, -1, 6, -8, 8], [-11, -2, -1, 6, 7.3, 8], [2, 11, -1, 6, 7.3, 8], [-2, 2, 3.4, 6, 7.3, 8], [-11, 11, 5.4, 9, -8, 8]] },
  dwelling: { r: 8, solid: [[-5, 5, -1, 6, -4, 4], [-4, 3, 6, 10, -3, 3]] },
  temple: { r: 14, solid: [[-9, 9, -1, 11, -7, -6], [-9, 9, 11, 14, -7, 7], ...[-8, 8].flatMap((x) => [-2, 5.8].map((z) => [x - 1, x + 1, -1, 11, z - 1, z + 1])), [-4, -2.4, -1, 11, 5, 6.6], [2.4, 4, -1, 11, 5, 6.6]] },
  deadgate: { r: 11, solid: [[-9, -6, -1, 17, -1.5, 1.5], [6, 9, -1, 17, -1.5, 1.5], [-9, 9, 13, 17, -1.5, 1.5]] },
  // the living city of the east: hedges for walls, houses in trees and walks from bough to bough, a heart-tree to each district and the world-tree over all
  turf: { r: 17, solid: [] },
  hedge: { r: 11, solid: [[-6, 6, -3, 10, -2, 2]] },
  gaphedge: { r: 11, solid: [[-6, -1.6, -3, 10, -2, 2], [1.6, 6, -3, 10, -2, 2], [-1.6, 1.6, 2.7, 10, -2, 2]] },
  bower: { r: 23, solid: [[-18, -5, -3, 11, -2.6, 2.6], [5, 18, -3, 11, -2.6, 2.6], [-5, 5, 9, 12, -2.6, 2.6]] },
  treehome: { r: 14, solid: [[-2.6, 2.6, -1, 22, -2.6, 2.6]] },
  longhall: { r: 14, solid: [[-9, 9, -1, 6.5, -5, 5]] },
  stall: { r: 5, solid: [[-2.2, 2.2, -1, 1.1, -0.9, 0.9]] },
  rootstair: { r: 17, solid: [[-2, 2, 0, 12, -12, 12, 1], [-2, 2, -1, 12, 11.8, 12.5]] },
  deck: { r: 16, solid: [[-6, 6, 11.4, 12, -6, 6], [-1.7, 1.7, -1, 26, -1.7, 1.7]] },
  walk: { r: 13, solid: [[-12.2, 12.2, 11.5, 12, -2, 2]] },
  hearttree: { r: 24, solid: [[-2.8, 2.8, -1, 24, -2.8, 2.8]] },
  knot: { r: 4, solid: [[-1.2, 1.2, -1, 2.1, -1.2, 1.2]] },
  cord: { r: 5, solid: [[-0.9, 0.9, -1, 1.7, -0.9, 0.9]] },
  spring: { r: 4, solid: [[-1.6, 1.6, -1, 1.2, -1.6, 1.6]] },
  bloom: { r: 5, solid: [] },
  // hollow, with one door
  worldtree: { r: 100, solid: [[-30, -22, -3, 40, -30, 30], [22, 30, -3, 40, -30, 30], [-30, 30, -3, 40, -30, -22], [-30, -5, -3, 40, 22, 30], [5, 30, -3, 40, 22, 30], [-5, 5, 9, 40, 22, 30], [-30, 30, 28, 44, -30, 30], [-17, 17, 44, 112, -17, 17], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a > 0 ? 15 : -22, a > 0 ? 22 : -15, -1, 28, b > 0 ? 15 : -22, b > 0 ? 22 : -15])] },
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

// the tower of the south, in an open court of glass and mirrors. Light is led from a lantern by mirrors, an eighth of a turn at a time, into an eye, and what is named after that opens (beams.js)
const GARDEN = 40, OBSERVATORY = 74, SUMMIT = 104;
function meridian() {
  const P = [], put = (kind, u, v, turn = 0, id = null, up = 0, more = {}) => P.push({ kind, u, v, turn, id, up, ...more });
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (max(abs(i), abs(j)) > 1) put('slab', i * 24, j * 24, (i * 3 + j * 5) & 3);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) put('slab', i * 24, j * 24, 0);
  put('base', 0, 0); put('mid', 0, 0, 0, null, GARDEN); put('crown', 0, 0, 0, null, SUMMIT); put('pylon', -92, 0, 0, null, GARDEN); put('bridge', -64, 0, 0, 'bridge', GARDEN);
  put('bars', 0, 46, 0, 'door'); put('winch', 8, 41.5, 2, 'door-winch', 0, { lifts: 'door' }); put('stair', -64, 20, 1);
  const lift = (id, u, v, from, to) => { put('lift', u, v, 0, id, from, { to, gate: id }); put('lift', u, v, 0, `${id}-top`, to, { to: from, gate: id }); };
  lift('lift1', -30, -30, 0, GARDEN); lift('lift2', 0, -30, GARDEN, OBSERVATORY); lift('lift3', 18, 0, OBSERVATORY, SUMMIT);
  // a stage: its lantern, its mirrors [u, v, how each stands at first], and its eyes [id, u, v, turn, what it opens]
  const stage = (n, up, [u, v, t], mirrors, eyes) => { put('lantern', u, v, t, `lantern${n}`, up); mirrors.forEach(([a, b, k], i) => put('mirror', a, b, 0, `m${n}${i}`, up, { first: k })); for (const [id, a, b, q, gate] of eyes) put('eye', a, b, q, id, up, { gate }); };
  stage(1, 0, [-110, 130, 1], [[-50, 130, 0], [-50, 170, 1], [-10, 170, 2], [40, 170, 1], [40, 130, 3]], [['eye1', -10, 51, 0, 'door']]);
  stage(2, 0, [0, 40, 2], [[0, 18, 0], [30, 18, 3], [30, -10, 1], [-12, -10, 0], [-12, -36, 2], [-30, 18, 1]], [['eye2', -22, -36, 1, 'lift1']]);
  stage(3, GARDEN, [-41, 38, 1], [[-32, 38, 2], [38, 38, 3], [38, 12, 0], [44, 12, 2], [44, -14, 1], [38, -14, 0], [38, -38, 1]], [['eye3', -32, -8, 0, 'bridge'], ['eye4', 8, -38, 1, 'lift2']]);
  stage(4, OBSERVATORY, [-21, -19, 1], [[12, -19, 1], [12, -10, 2], [-14, -10, 0], [-14, 16, 1], [10, 16, 3], [-14, -19, 0]], [['eye5', 10, 5, 0, 'lift3']]);
  // the posts of the wards
  put('command', 78, 100, 3); const post = (ward, up, [a, b, t], [c, d, q], [e, f], tag = `${ward}-`) => { put('desk', a, b, t, `${tag}desk`, up, { ward }); put('bunk', c, d, q, `${tag}bunk`, up, { ward }); put('beacon', e, f, 0, `${tag}beacon`, up, { ward }); };
  post('court', 0, [85, 100, 3], [84, 108.5, 1], [78, 100]); P[P.length - 1].up = 6;
  post('hall', 0, [38, -41, 0], [41, -20, 0], [30, -40]); post('garden', GARDEN, [-100, 0, 1], [-96, -8, 1], [-100, 8]); post('observatory', OBSERVATORY, [-8, 22, 2], [21, 19, 0], [-20, 20]);
  put('desk', 0, -26, 0, 'summit-desk', SUMMIT, { ward: 'summit' });
  for (const [i, [u, v]] of [[-22, 0], [22, -8], [0, 24], [0, -17]].entries()) put('sunglass', u, v, 0, `sun${i + 1}`, SUMMIT, { ward: 'summit' });
  for (const [u, v] of [[38, 0], [-20, 44], [10, 44], [-38, -42], [24, -44], [-42, 24]]) put('planter', u, v, 0, null, GARDEN);
  // the court about it
  for (const [u, v] of [[-80, 150], [-120, 150], [-150, 110], [-100, 104], [-170, 170], [80, 150], [120, 150], [130, 110], [160, 80], [170, 170], [-110, 60], [-160, 60], [110, 60], [84, 186], [-90, 190]]) put('glasshouse', u, v, 0);
  for (const u of [-168, -140, -112, 84, 112, 140, 168]) for (const v of [-160, -132, -104, -76, -20, 10]) if (u !== -112 || v < -30) put('dish', u, v, 0);
  for (const u of [-70, -42, -14, 14, 42, 66]) for (const v of [-160, -132, -104, -76]) put('dish', u, v, 0);
  for (const s of [-1, 1]) for (const v of [62, 86, 112, 150, 190]) put('lamp', s * 18, v, 0); for (const [u, v] of [[-64, 90], [62, 74], [-132, 130], [100, 130], [140, 40], [-140, 34], [62, -60], [-62, -60]]) put('lamp', u, v, 0);
  for (const [u, v] of [[-24, 40], [24, 40], [-40, 12], [40, 6], [-40, -14], [26, -40], [-6, 6]]) put('lamp', u, v, 0, null, 0, { inside: true }); for (const [u, v] of [[-20, -4], [20, -20], [18, 21], [-3, 8]]) put('lamp', u, v, 0, null, OBSERVATORY, { inside: true });
  for (const [u, v] of [[44, 26], [-28, 45], [30, -45], [-45, -24]]) put('lamp', u, v, 0, null, GARDEN);
  for (const [u, v, t] of [[-26, 100, 0], [26, 120, 0], [58, 140, 1], [-70, 112, 0], [4, 76, 0]]) put('barrier', u, v, t);
  return P;
}
const TIERS = [
  { id: 'court', name: 'The Mirror Court', opens: 'door', desk: 'court-desk', bunk: 'court-bunk',
    guard: men([['c1', 'mirror_sentry', -4, 66, 1, 'The Door-Warden'], ['c2', 'mirror_sentry', 62, 96], ['c3', 'glass_mantis', -60, 144], ['c4', 'glass_mantis', 24, 150], ['c5', 'veil_drone', -28, 118], ['c6', 'veil_drone', 60, 120], ['c7', 'corona_drone', -96, 122], ['c8', 'mirror_strider', 100, 134], ['c9', 'veil_drone', -76, 60]]) },
  { id: 'hall', name: 'The Lens Hall', desk: 'hall-desk', bunk: 'hall-bunk',
    guard: men([['l1', 'mirror_sentry', 28, -34, 2, 'The Lens-Keeper'], ['l2', 'mirror_sentry', -22, -20], ['l3', 'glass_mantis', 6, -14], ['l4', 'veil_drone', -36, 22], ['l5', 'veil_drone', 38, 22], ['l6', 'corona_drone', 22, 8], ['l7', 'glass_mantis', -8, 14]]) },
  { id: 'garden', name: 'The Hanging Garden', desk: 'garden-desk', bunk: 'garden-bunk', up: GARDEN,
    guard: men([['h1', 'mirror_sentry', -91, 0, 2, 'The Gardener of Glass'], ['h2', 'veil_drone', 30, 32], ['h3', 'veil_drone', -36, -20], ['h4', 'glass_mantis', 36, -26], ['h5', 'mirror_sentry', 10, 34], ['h6', 'corona_drone', 32, 6], ['h7', 'glass_mantis', -38, 6]]) },
  { id: 'observatory', name: 'The Observatory', desk: 'observatory-desk', bunk: 'observatory-bunk', up: OBSERVATORY,
    guard: men([['o1', 'prism_sentinel', -14, 4, 1, 'The Astronomer'], ['o2', 'mirror_sentry', 6, -16], ['o3', 'mirror_sentry', 0, 14], ['o4', 'veil_drone', -18, -14], ['o5', 'veil_drone', 14, 10], ['o6', 'glass_mantis', 18, -14]]) },
  { id: 'summit', name: 'The Summit', desk: 'summit-desk', up: SUMMIT, guard: men([['heliarch', 'heliarch', 0, -9], ['z1', 'mirror_sentry', -10, -14], ['z2', 'mirror_sentry', 10, -14]]) },
];

// the city under the west, in a mound of the dead. Its halls are dug out of the rock: [u0, u1, v0, v1, floor, roof, left rough?]. Where two of them touch there is a way through
const CRYPT = -14, DEEP = -28;
const DELVED = [[36, 72, -6, 6, CRYPT, 6], [-36, 36, -12, 12, CRYPT, -4], [-36, -12, -36, -12, CRYPT, -4], [12, 36, -36, -12, CRYPT, -4], [-36, -12, 12, 36, CRYPT, -4], [12, 36, 12, 36, CRYPT, -4], [-30, -18, -72, -36, CRYPT, 6], // the two open to the sky reach well above the ground, or one would stand on the air over them
  [-48, -36, -6, 6, CRYPT, -4], [-84, -48, -6, 6, DEEP, -4], [-192, -84, -72, 72, DEEP, -6, 1], [-84, -60, 54, 66, DEEP, -18], [-60, 12, 36, 84, DEEP, -18], [-48, -24, 84, 108, DEEP, -18], [-12, 12, 84, 108, DEEP, -18],
  [-144, -132, -96, -72, DEEP, -18], [-174, -102, -168, -96, DEEP, -6, 1]];
// the ways through: a little box over each seam, as wide and high as the narrower of the two
function seams(H) {
  const out = [];
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) {
    const a = H[i], b = H[j], q = [max(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), min(a[3], b[3]), max(a[4], b[4]), min(a[5], b[5]), a[6] || b[6] ? 2 : 0], k = q[0] === q[1] ? 0 : q[2] === q[3] ? 2 : -1;
    if (k < 0 || q[2 - k] >= q[3 - k] || q[4] >= q[5]) continue; q[k] -= 4; q[k + 1] += 4; out.push(q);
  }
  return out;
}
function gravendeep() {
  const P = [], put = (kind, u, v, turn = 0, id = null, up = 0, more = {}) => P.push({ kind, u, v, turn, id, up, ...more });
  const open = (u, v, h) => DELVED.some((q) => u > q[0] && u < q[1] && v > q[2] && v < q[3] && h > q[4] && h < q[5]);
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (!((i === 2 || i === 3) && j === 0) && !(i === -1 && (j === -2 || j === -3))) put('pave', i * 24, j * 24, (i * 3 + j * 5) & 3);
  // floors and walls of the dressed halls: a slab of wall wherever the rock is behind it
  for (const [u0, u1, v0, v1, y0, y1, rough] of DELVED) {
    if (rough) { for (let u = u0 + 6; u < u1; u += 12) for (let v = v0 + 6; v < v1; v += 12) if (abs((u * 7 + v * 13) % 5) < 2 || abs(v) < 7 || abs(u + 138) < 7) put('flag', u, v, abs(u + v) / 6 & 3, null, y0); continue; }
    for (let u = u0 + 6; u < u1; u += 12) for (let v = v0 + 6; v < v1; v += 12) put('flag', u, v, abs(u + v) / 6 & 3, null, y0);
    for (let y = y0, H = 10; y < min(y1, 0); y += H) {
      const to = y < CRYPT && y1 > CRYPT ? CRYPT : min(y1, 0), h = y + 2; H = to - y < 10 ? 4 : 10; const kind = H < 10 ? 'lining4' : 'lining'; // a stair down through two storeys has a joint at the floor of the upper
      for (let u = u0 + 3; u < u1; u += 6) { if (!open(u, v0 - 1, h)) put(kind, u, v0, 0, null, y); if (!open(u, v1 + 1, h)) put(kind, u, v1, 2, null, y); }
      for (let v = v0 + 3; v < v1; v += 6) { if (!open(u0 - 1, v, h)) put(kind, u0, v, 1, null, y); if (!open(u1 + 1, v, h)) put(kind, u1, v, 3, null, y); }
    }
  }
  put('barrow', 60, 0, 1); put('steps', 58, 0, 1, null, CRYPT); put('robbed', -24, -60, 2); put('steps', -24, -58, 2, null, CRYPT); put('steps', -62, 0, 1, null, DEEP);
  // the doors that ask for a name, each with the ring that is turned to one and the mouth it is spoken to; and the robbers' way, choked with rubble
  const door = (id, u, v, turn, up, r, m, q, frame = true) => { put('bars', u, v, turn, id, up); if (frame) put('portal', u, v, turn, null, up); put('namering', ...r, q, `${id}-ring`, up, { door: id }); put('mouth', ...m, q, `${id}-mouth`, up, { door: id }); };
  door('barrow', 82, 0, 1, 0, [88, 8.5], [88, -8.5], 1, false); door('names', -42, 0, 1, CRYPT, [-33, 9], [-33, -9], 1); door('tombs', -72, 60, 3, DEEP, [-88, 51], [-88, 69], 3);
  put('bars', -138, -84, 0, 'vault', DEEP); put('portal', -138, -84, 0, null, DEEP); put('bars', -24, -37.6, 0, 'rubble', CRYPT); put('portal', -24, -37.6, 0, null, CRYPT);
  const lords = (id, up, l) => l.forEach(([u, v, t], k) => put('stele', u, v, t, `${id}-lord${k}`, up, { door: id, lord: k }));
  lords('barrow', 0, [[128, 52, 2], [152, -74, 0], [-66, 112, 1], [30, -128, 0]]); lords('names', CRYPT, [[-34.4, -24, 1], [24, -34.4, 0], [-24, 34.4, 2], [34.4, 24, 3]]); lords('tombs', DEEP, [[-90, -62, 3], [-184, -62, 1], [-184, 60, 1], [-128, 64, 2]]);
  const post = (ward, up, [a, b, t], [c, d, q], [e, f, h = 0]) => { put('desk', a, b, t, `${ward}-desk`, up, { ward }); put('bunk', c, d, q, `${ward}-bunk`, up, { ward }); put('beacon', e, f, 0, `${ward}-beacon`, up + h, { ward }); };
  put('chapel', 112, -34, 0); post('field', 0, [112, -41, 0], [120.5, -40, 2], [112, -34, 9]); post('crypt', CRYPT, [30, -18, 3], [15, -33.5, 0], [30, -30]); put('temple', -138, 0, 1, null, DEEP); post('deep', DEEP, [-142.5, 0, 1], [-140, -3.8, 0], [-126, 0, 0]); post('tombs', DEEP, [9.5, 60, 3], [9.8, 40, 0], [6, 66]);
  put('deadgate', -138, -158, 0, 'gate-of-worlds', DEEP); put('desk', -138, -152, 0, 'vault-desk', DEEP, { ward: 'vault' });
  // lamps: [u, v] of the small ones, the three great ones of the deep city, and the four braziers the Gatekeeper puts out
  const lamps = (ward, up, l) => l.forEach(([u, v], k) => put('soullamp', u, v, 0, `${ward}-lamp${k + 1}`, up, { ward }));
  lamps('crypt', CRYPT, [[31, 8], [4, -9], [-29, 9.5], [-15, -30], [33, -33], [-15, 33], [15, 15]]); lamps('deep', DEEP, [[-90, 9], [-96, -46], [-130, 46], [-186, -44], [-152, -66], [-186, 20]]); lamps('tombs', DEEP, [[-56, 54], [-36, 104], [-20, 42], [0, 104], [4, 78], [-40, 80]]);
  [[-112, -30], [-172, -14], [-154, 50]].forEach(([u, v], k) => put('greatlamp', u, v, 0, `great${k + 1}`, DEEP, { ward: 'deep' })); [[-160, -114], [-116, -114], [-160, -148], [-116, -148]].forEach(([u, v], k) => put('brazier', u, v, 0, `brazier${k + 1}`, DEEP, { ward: 'vault' }));
  // the streets of the deep city, the kings' tombs, the crypt
  for (const [u, v, t] of [[-98, -20, 1], [-98, 22, 1], [-98, 40, 1], [-114, 22, 3], [-114, 40, 3], [-112, -50, 0], [-128, -50, 0], [-128, -32, 2], [-154, -22, 0], [-154, 24, 0], [-172, -32, 1], [-172, -52, 1], [-172, 36, 1], [-172, 54, 1], [-140, 60, 2], [-114, 58, 0], [-108, -66, 2]]) put('dwelling', u, v, t, null, DEEP);
  for (const [u, v] of [[-100, 4], [-160, 8], [-140, -20], [-138, 32], [-186, 2], [-158, -128], [-118, -128], [-150, -160], [-126, -160]]) put('pillar', u, v, 0, null, DEEP);
  for (const u of [-24, -8, 8, 24]) for (const s of [-1, 1]) put('column', u, s * 7, 0, null, CRYPT); for (const u of [-48, -32, -16, 0]) for (const v of [50, 70]) put('column', u, v, 0, null, DEEP);
  for (const [u, v, t] of [[-16, -20, 0], [-31, -18, 0], [18, -20, 0], [-16, 20, 0], [-31, 28, 0], [18, 28, 0], [30, 31, 1], [0, 8.4, 1], [0, -4, 1]]) put('sarcophagus', u, v, t, null, CRYPT);
  for (const [u, v, t] of [[-48, 40, 0], [-40, 40, 0], [-32, 40, 0], [-8, 40, 0], [-24, 78, 0], [-12, 78, 0], [-52, 78, 0], [-44, 98, 1], [-30, 92, 1], [-30, 100, 1], [-8, 92, 1], [8, 92, 1], [-8, 100, 1], [-24, 60, 1], [-8, 60, 1]]) put('sarcophagus', u, v, t, null, DEEP);
  // the field of the dead above
  for (const v of [-14, 14]) for (const u of [104, 124, 144, 164, 184]) put('obelisk', u, v, 0);
  for (const [u, v, t] of [[128, 62, 2], [152, -84, 0], [-76, 112, 1], [30, -138, 0], [80, 56, 2], [170, 70, 2], [88, -84, 0], [180, -50, 3], [60, 100, 2], [110, 130, 2], [-20, 70, 2], [-90, 40, 1], [-90, -20, 1], [-80, -110, 1], [-150, 80, 1], [-150, -60, 1], [-140, 10, 1], [-20, -170, 0], [80, -160, 0], [0, 160, 2], [-110, 170, 2], [160, 160, 2], [150, -150, 0], [-160, -150, 1]]) put('tomb', u, v, t);
  for (const u of [-180, -120, -50, 0, 50, 100, 140, 180]) for (const v of [-190, -110, -70, 40, 84, 140, 188]) if ((u * 3 + v) % 7 !== 0 && P.every((p) => p.kind === 'pave' || p.up < 0 || max(abs(p.u - u), abs(p.v - v)) > 13)) put('graves', u, v, abs(u + v) / 10 & 3);
  for (const [u, v] of [[96, 10], [96, -10], [120, -24], [104, -24]]) put('soullamp', u, v, 0, null, 0, { ward: 'field' });
  return P;
}
const RESTS = [
  { id: 'field', name: 'The Field of the Dead', opens: 'barrow', desk: 'field-desk', bunk: 'field-bunk',
    guard: men([['f1', 'tomb_guard', 96, 2, 1, 'The Door-Warden'], ['f2', 'tomb_guard', 112, -20], ['f3', 'ash_stalker', 134, 40], ['f4', 'ash_stalker', 146, -62], ['f5', 'hex_lantern', 60, 44], ['f6', 'hex_lantern', 70, -56], ['f7', 'void_reaver', -56, 100], ['f8', 'void_reaver', 28, -118], ['f9', 'obsidian_golem', 170, 4]]) },
  { id: 'crypt', name: 'The Hall of Names', desk: 'crypt-desk', bunk: 'crypt-bunk', up: CRYPT,
    guard: men([['h1', 'tomb_guard', 26, -22, 2, 'The Keeper of Names'], ['h2', 'tomb_guard', -28, 3], ['h3', 'tomb_guard', 0, 0], ['h4', 'wraith', -22, -24], ['h5', 'wraith', 22, 22], ['h6', 'wraith', -24, 22], ['h7', 'hex_lantern', 14, 2]]) },
  { id: 'deep', name: 'The Deep City', desk: 'deep-desk', bunk: 'deep-bunk', up: DEEP, jobs: ['great1', 'great2', 'great3'], remakes: 35,
    guard: men([['d1', 'void_reaver', -134, 3, 2, 'The Lamp-Queller'], ['d2', 'tomb_guard', -106, 0], ['d3', 'wraith', -112, -38], ['d4', 'wraith', -120, 30], ['d5', 'wraith', -164, -40], ['d6', 'wraith', -160, 40], ['d7', 'hex_lantern', -150, 34], ['d8', 'tomb_guard', -164, 0], ['d9', 'obsidian_golem', -138, -56]]) },
  { id: 'tombs', name: 'The Kings’ Rest', desk: 'tombs-desk', bunk: 'tombs-bunk', up: DEEP,
    guard: men([['k1', 'tomb_guard', 3, 60, 2, 'The King’s Champion'], ['k2', 'tomb_guard', -40, 60], ['k3', 'tomb_guard', -24, 66], ['k4', 'wraith', -36, 96], ['k5', 'wraith', 0, 97], ['k6', 'wraith', -24, 44], ['k7', 'void_reaver', -8, 66]]) },
  { id: 'vault', name: 'The Vault of the Gate', desk: 'vault-desk', up: DEEP, guard: men([['keeper', 'gate_lord', -138, -140], ['v1', 'tomb_guard', -148, -120], ['v2', 'tomb_guard', -128, -120]]) },
];
// by: what has to have been said at the door (conquest.js, LORDS)
const SEALS = { barrow: { name: 'The Barrow Door', hp: 2600, by: 'said-barrow' }, rubble: { name: 'The Choked Passage', hp: 900 }, names: { name: 'The Door of Names', hp: 3200, by: 'said-names' }, tombs: { name: 'The Kings’ Door', hp: 3200, by: 'said-tombs' }, vault: { name: 'The Vault Door', needs: ['deep', 'tombs'] } };
// by: the eye that has to be lit
const LIGHTS = { door: { name: 'The Glass Door', hp: 2600, by: 'eye1' }, lift1: { name: 'The Garden Lift', by: 'eye2' }, bridge: { name: 'The Bridge of Light', by: 'eye3' }, lift2: { name: 'The Observatory Lift', by: 'eye4' }, lift3: { name: 'The Summit Lift', by: 'eye5', needs: ['garden', 'observatory'] } };
// the city of the east, its gate to the west. A district is healed by cutting the knots that choke its heart-tree and carrying living water to it (conquest.js)
function elderbough() {
  const P = [], put = (kind, u, v, turn = 0, id = null, up = 0, more = {}) => P.push({ kind, u, v, turn, id, up, ...more });
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) put('turf', i * 24, j * 24, (i * 3 + j * 5) & 3);
  const gate = (id, u, v, turn) => { put('bower', u, v, turn); put('bars', u, v, turn, id, 0, { sinks: true }); };
  for (let k = -15; k <= 15; k++) { const a = k * 12; put('hedge', a, -WALL, 2); put('hedge', a, WALL, 0); put('hedge', WALL, a, 1); if (abs(k) > 1) { put(a === 132 ? 'gaphedge' : 'hedge', -WALL, a, 3); put('hedge', -66, a, 3); } }
  for (let a = -60; a <= 180; a += 12) if (abs(a - 12) > 12) for (const s of [-1, 1]) put('hedge', a, s * 66, s < 0 ? 2 : 0); for (let a = -60; a <= 60; a += 12) if (abs(a) > 12) put('hedge', 90, a, 1);
  gate('gate', -WALL, 0, 3); gate('plaza', -66, 0, 3); gate('weavers', 12, -66, 2); gate('choir', 12, 66, 0); gate('nursery', 90, 0, 1);
  put('worldtree', 12, 0, 3); put('bars', -14, 0, 3, 'heart', 0, { sinks: true }); put('desk', 31, 0, 3, 'heart-desk', 0, { ward: 'heart' });
  [[0, -11], [0, 11], [24, -11], [24, 11]].forEach(([u, v], k) => put('cord', u, v, 0, `cord${k + 1}`, 0, { ward: 'heart' }));
  // the walks: up from the market, over the hedge to the weavers' rows and on to the nursery; and over the other to the choir
  for (const [u, v] of [[-96, -120], [-36, -120], [24, -120], [108, -120], [108, -36], [-96, 120], [-36, 120]]) put('deck', u, v, 0);
  for (const u of [-78, -54, -18, 6, 42, 66, 90]) put('walk', u, -120, 0); for (const v of [-102, -78, -54]) put('walk', 108, v, 1); for (const u of [-78, -54]) put('walk', u, 120, 0);
  put('rootstair', -96, -102, 2); put('rootstair', 24, -138, 0); put('rootstair', 126, -36, 3); put('rootstair', -96, 102, 0); put('rootstair', -36, 138, 2);
  // heart-trees, their knots, a bed under each, and the springs: none in the nursery, where the ground is dead
  const heart = (ward, u, v, turn, knots, [a, b, t]) => { put('hearttree', u, v, turn, `${ward}-desk`, 0, { ward }); knots.forEach(([x, z], k) => put('knot', x, z, k & 3, `${ward}-knot${k + 1}`, 0, { ward })); put('bunk', a, b, t, `${ward}-bunk`, 0, { ward }); };
  heart('market', -126, -52, 0, [[-138, -34], [-108, -38]], [-134, -58, 0]); heart('weavers', 122, -150, 0, [[96, -158], [140, -92], [60, -92]], [130, -158, 0]);
  heart('choir', 112, 130, 2, [[84, 156], [142, 104], [44, 100]], [104, 138, 2]); heart('nursery', 154, 34, 3, [[136, 12], [168, -14], [118, 44]], [164, 42, 3]);
  put('spring', -126, 92, 0, 'spring1', 0); put('spring', -38, -92, 0, 'spring2', 0); put('spring', -30, 98, 0, 'spring3', 0); put('spring', 64, 40, 0, 'spring4', 0);
  // lamps down the two avenues and in the lanes, and stalls in the market
  const lamp = (ward, l) => l.forEach(([u, v]) => put('lamp', u, v, 0, null, 0, { ward }));
  lamp('market', [[-170, 9], [-170, -9], [-140, 9], [-140, -9], [-108, 9], [-108, -9], [-82, 9], [-82, -9], [-112, -56], [-140, 80], [-84, -90], [-84, 90], [-160, 128]]);
  lamp('weavers', [[3, -84], [21, -84], [3, -104], [21, -104], [108, -140], [136, -140], [-50, -86], [66, -106]]); lamp('choir', [[3, 84], [21, 84], [3, 110], [21, 110], [98, 122], [126, 122], [-44, 88], [60, 112]]);
  lamp('nursery', [[104, 9], [104, -9], [130, 9], [130, -9], [144, 24], [164, 24], [170, -40]]); lamp('heart', [[-28, 10], [-28, -10], [-50, 10], [-50, -10], [54, 48], [70, -30], [74, 9]]);
  for (const v of [-24, 24]) for (const u of [-160, -148, -102, -90]) put('stall', u, v, v < 0 ? 0 : 2); for (const [u, v, t] of [[-150, 60, 1], [-150, 72, 1], [-104, 66, 3], [-104, 78, 3]]) put('stall', u, v, t);
  // and wherever there is room, houses: in the trees, and long halls among them
  const REACH = { turf: 0, hedge: 6, gaphedge: 7, bower: 18, worldtree: 36, treehome: 9, longhall: 11, stall: 4, rootstair: 12, deck: 7, walk: 10, hearttree: 14, knot: 6, spring: 7, bunk: 4, lamp: 2, cord: 0, bars: 0, desk: 0, bloom: 0 };
  const lane = (u, v) => (abs(v) < 12 && abs(u - 12) > 20) || (abs(u - 12) < 12 && abs(v) > 30), room = (u, v, r) => max(abs(u), abs(v)) < 176 && !lane(u, v) && P.every((p) => !REACH[p.kind] || max(abs(p.u - u), abs(p.v - v)) > REACH[p.kind] + r);
  for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const h = (k) => hash2u(i * 3 + k, j * 5 - k, 7717), u = floor(i * 23 + (h(0) - 0.5) * 10), v = floor(j * 23 + (h(1) - 0.5) * 10), hall = h(2) < 0.3; if (room(u, v, hall ? 9 : 5)) put(hall ? 'longhall' : 'treehome', u, v, floor(h(3) * 4)); }
  for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) { const h = (k) => hash2u(i * 7 + k, j * 11 - k, 7719), u = floor(i * 15 + (h(0) - 0.5) * 9), v = floor(j * 15 + (h(1) - 0.5) * 9); if (h(2) < 0.6 && room(u, v, 2)) put('bloom', u, v, floor(h(3) * 4)); }
  return P;
}
const GROVES = [
  { id: 'market', name: 'The Root Market', opens: 'plaza', desk: 'market-desk', bunk: 'market-bunk', jobs: ['market-knot1', 'market-knot2'], spring: 'spring1',
    guard: men([['m1', 'briar_brute', -112, -66, 1, 'The Toll-Keeper'], ['m2', 'blight_singer', -122, -38], ['m3', 'rootling', -150, 6], ['m4', 'rootling', -146, -8], ['m5', 'bramble_lynx', -110, 30], ['m6', 'spore_spitter', -92, 44], ['m7', 'root_strangler', -128, 80], ['m8', 'bramble_lynx', -160, 104], ['m9', 'spore_spitter', -100, 2]]) },
  { id: 'weavers', name: 'The Weavers’ Rows', desk: 'weavers-desk', bunk: 'weavers-bunk', jobs: ['weavers-knot1', 'weavers-knot2', 'weavers-knot3'], remakes: 35, spring: 'spring2',
    guard: men([['w1', 'briar_warden', 112, -140, 1, 'The Loom-Warden'], ['w2', 'root_strangler', 12, -96], ['w3', 'root_strangler', 82, -106], ['w4', 'blight_singer', 54, -98], ['w5', 'bramble_lynx', 40, -106], ['w6', 'bramble_lynx', 140, -108], ['w7', 'rootling', -20, -100], ['w8', 'spore_spitter', 146, -86]]) },
  { id: 'choir', name: 'The Choir Court', desk: 'choir-desk', bunk: 'choir-bunk', jobs: ['choir-knot1', 'choir-knot2', 'choir-knot3'], remakes: 35, spring: 'spring3',
    guard: men([['c1', 'blight_singer', 108, 118, 2, 'The First Voice'], ['c2', 'blight_singer', 80, 142], ['c3', 'blight_singer', 128, 112], ['c4', 'briar_brute', 98, 118], ['c5', 'briar_brute', 40, 112], ['c6', 'choir_bloom', 12, 94], ['c7', 'briar_brute', 126, 142], ['c8', 'spore_spitter', 146, 90]]) },
  { id: 'nursery', name: 'The High Nursery', desk: 'nursery-desk', bunk: 'nursery-bunk', jobs: ['nursery-knot1', 'nursery-knot2', 'nursery-knot3'], remakes: 35, spring: 'spring4',
    guard: men([['n1', 'briar_warden', 144, 26, 2, 'The Withered Nurse'], ['n2', 'root_strangler', 110, 0], ['n3', 'root_strangler', 130, 30], ['n4', 'root_strangler', 160, 6], ['n5', 'blight_singer', 170, 22], ['n6', 'bramble_lynx', 160, -30], ['n7', 'choir_bloom', 128, -14]]) },
  { id: 'heart', name: 'The Heart of the World-Tree', desk: 'heart-desk', guard: men([['elder', 'hollow_elder', 18, 0], ['e1', 'root_strangler', 4, -9], ['e2', 'root_strangler', 4, 9]]) },
];
// asks: what a hedge will part for: living water in your hands, or an offering of the dew it is made from
const THORNS = { gate: { name: 'The Hedge Gate', hp: 2400, asks: true }, plaza: { name: 'The Thorns of the Court', hp: 2600, asks: true }, weavers: { name: 'The Weavers’ Thorns', hp: 2600, asks: true }, choir: { name: 'The Choir’s Thorns', hp: 2600, asks: true }, nursery: { name: 'The Nursery Thorns', hp: 2600, asks: true }, heart: { name: 'The Bark Door', needs: ['weavers', 'choir', 'nursery'] } };
const MADE = { north: { name: 'Ironhold', title: 'Capital of the Iron Dominion', way: [0, -1], mat: [18, 0.42], plan: ironhold, wards: WARDS, gates: GATES, prize: { item: 'launch_core', piece: 'booster', cap: 'north', last: 'silo' } },
  south: { name: 'Meridian', title: 'Capital of the Solaris Lattice', way: [0, 1], mat: [18, 0.88], plan: meridian, wards: TIERS, gates: LIGHTS, prize: { item: 'star_lens', piece: 'stardrive', cap: 'south', last: 'summit' } },
  west: { name: 'Gravendeep', title: 'Capital of the Obsidian Conclave', way: [-1, 0], mat: [17, 0.42], plan: gravendeep, wards: RESTS, gates: SEALS, delved: DELVED, rise: [12, 39, 34, 34], prize: { item: 'gate_keystone', piece: 'plan_gate', cap: 'west', last: 'vault' } },
  east: { name: 'Elderbough', title: 'Capital of the Verdant Communion', way: [1, 0], mat: [17, 0.88], plan: elderbough, wards: GROVES, gates: THORNS, prize: { item: 'world_seed', piece: 'planar_altar', cap: 'east', last: 'heart' } } };

// the levellest dry ground well inland, near the middle of that people's third ring, with nothing else standing there
export function seat(civ) {
  const M = MADE[civ], [dx, dz] = M.way, h = (k) => hash2u(k, dx * 3 + dz * 7, 99100), all = getDungeonSites().filter((s) => s.civ === civ && s.ring === 3), tried = [];
  const [low, high, least, most] = M.rise || [7, 22, 8, 20]; // how high the land may lie, and between what heights it is levelled: a city underground is raised, so that its lowest halls are above the sea
  const r0 = mix(RING_R[2], RING_R[3], 0.34), r1 = mix(RING_R[2], RING_R[3], 0.66);
  for (let t = 0; t < 700; t++) {
    const r = mix(r0, r1, h(t * 2)), a = (h(t * 2 + 1) - 0.5) * 0.62, x = floor(dx * r - dz * r * a), z = floor(dz * r + dx * r * a), y = rawH(x, z);
    if (y < low || y > high || all.some((s) => max(abs(s.x - x), abs(s.z - z)) < HALF + SKIRT + 40)) continue;
    let lo = y, hi = y, sum = 0, n = 0;
    for (let k = 0; k < 8 && lo > 3; k++) { const v = rawH(x + (k % 3 - 1) * 200 || x + 200, z + (floor(k / 3) - 1) * 200); lo = min(lo, v); hi = max(hi, v); }
    if (lo <= 3) continue;
    for (let i = -5; i <= 5 && lo > 2.5; i++) for (let j = -5; j <= 5; j++) { const v = rawH(x + i * 58, z + j * 58); lo = min(lo, v); hi = max(hi, v); sum += v; n++; }
    if (lo > 2.5) tried.push([hi - lo, x, z, sum / n]);
  }
  tried.sort((a, b) => a[0] - b[0]);
  for (const [, x, z, y] of tried) if (!placesNear(x, z, HALF + 140).length) return { x, z, y: max(least, min(most, y)) };
  return null;
}
// what seat() finds in the first world (a test holds the two together). For a while every world had its capitals there, whatever land it had, and those begun then keep them
const SEATS = { north: { x: 2555, z: -21348, y: 20 }, south: { x: -5124, z: 20691, y: 15.354135362623653 }, west: { x: -22187, z: 3450, y: 34 }, east: { x: 22647, z: 3555, y: 8.396249443995417 } };
const built = new Map();
export function cityOf(civ) {
  if (built.has(civ)) return built.get(civ);
  built.set(civ, null); // while it is sought there is none
  const at = MADE[civ] && ((SHORES < 2 || WORLD_SEED === FIRST_SEED ? null : seat(civ)) || SEATS[civ]); if (!at) return null;
  const c = { id: `city:${civ}`, civ, type: 'city', ring: 3, name: MADE[civ].name, title: MADE[civ].title, mat: MADE[civ].mat, wards: MADE[civ].wards, gates: MADE[civ].gates, prize: MADE[civ].prize, delved: MADE[civ].delved && [...MADE[civ].delved, ...seams(MADE[civ].delved)], ...at };
  built.set(civ, c); return c;
}
const partsOfCity = new WeakMap();
// its parts with their place in the world, and by id those that something is done with
export function cityParts(c) {
  if (c.parts) return c.parts; let P = partsOfCity.get(c); if (P) return P;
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
// the halls dug under a city, by the same cells
const digs = new WeakMap();
function dugAt(c, x, z) {
  let g = digs.get(c);
  if (!g) { g = new Map(); for (const q of c.delved) for (let i = floor((q[0] - 2) / CELL); i <= floor((q[1] + 2) / CELL); i++) for (let j = floor((q[2] - 2) / CELL); j <= floor((q[3] + 2) / CELL); j++) { const k = (i + 64) * 128 + j + 64; if (!g.has(k)) g.set(k, []); g.get(k).push(q); } digs.set(c, g); }
  return g.get((floor((x - c.x) / CELL) + 64) * 128 + floor((z - c.z) / CELL) + 64) || [];
}
// how far inside one of its halls a point is; negative in the rock
export function delvedD(c, x, y, z) {
  let best = -2; const u = x - c.x, v = z - c.z, h = y - c.y;
  for (const q of dugAt(c, x, z)) { const d = min(u - q[0], q[1] - u, v - q[2], q[3] - v, h - q[4] - FLOOR, q[5] - h); if (d > best) best = d; }
  return best;
}
// down in its halls, or on the stairs to them? There the lie of the land above says nothing of where the ground is
export const isBelow = (c, x, y, z) => !!c?.delved && y < c.y - 0.4 && y > c.y - 40 && max(abs(x - c.x), abs(z - c.z)) < 204;
// what dens() in wgsl.js cuts out of chunk ci, cj for them: boxes [x, y, z, half width, half height, half depth, 0, kind]; -1: dressed, and cut wide enough for the facing; -2: left rough
export function cityCuts(ci, cj, margin) {
  const x = (ci + 0.5) * CHK, z = (cj + 0.5) * CHK, c = cityAt(x, z, CHK); if (!c?.delved) return [];
  const m = CHK / 2 + margin + 3, out = [];
  c.delved.forEach(([u0, u1, v0, v1, y0, y1, rough]) => {
    if (c.x + u0 > x + m || c.x + u1 < x - m || c.z + v0 > z + m || c.z + v1 < z - m) return; const e = rough ? 0 : 0.6, lo = c.y + y0 - e, hi = c.y + y1 + e;
    out.push(c.x + (u0 + u1) / 2, (lo + hi) / 2, c.z + (v0 + v1) / 2, (u1 - u0) / 2 + e, (hi - lo) / 2, (v1 - v0) / 2 + e, 0, rough === 1 ? -2 : -1);
  });
  return out;
}
// how deep a point is in its walls and floors; negative outside. open(id): whether the bars of that name are up
// (an outpost knows for itself: outposts.js)
export function cityD(c, x, y, z, open = () => false) {
  if (c.depth) return c.depth(x, y, z, open);
  const l = max(abs(x - c.x), abs(z - c.z)); if (l > HALF || y > c.y + 130) return -1e3;
  let best = l < 204 ? min(FLOOR + c.y - y, 204 - l) : -1e3; if (c.delved && best > -4) best = min(best, -delvedD(c, x, y, z));
  for (const { p, s } of gridOf(c).get((floor((x - c.x) / CELL) + 64) * 128 + floor((z - c.z) / CELL) + 64) || []) {
    if ((p.kind === 'bars' && open(p.id)) || (p.kind === 'bridge' && !open(p.id))) continue;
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
// a step for one who walks in a city: along a wall that is in the way, or round its corner. m keeps which way it turned; m.base: the height of the storey it is on, whose edge it does not step over
export function cityStep(c, m, ox, oz, r, open) {
  const y = m.base ?? c.ground?.(ox, oz) ?? c.y, free = (x, z) => cityD(c, x, y + 0.9, z, open) < -r && (c.ground || (!c.delved && y - c.y < 1) || cityD(c, x, y - 0.25, z, open) > -0.01);
  if (free(m.x, m.z) || !free(ox, oz)) return;
  const dx = m.x - ox, dz = m.z - oz, side = (m.round ||= 1);
  for (const s of [side, -side]) for (const a of [0.6, 1.2, 1.7, 2.3]) {
    const k = Math.cos(a), q = Math.sin(a) * s, x = ox + dx * k - dz * q, z = oz + dx * q + dz * k;
    if (free(x, z)) { m.x = x; m.z = z; m.round = s; return; }
  }
  m.x = ox; m.z = oz; m.round = -side;
}
const ROOMS = { command: [-10.3, 10.3, -7.3, 7.3, 5.4], drain: [-1.5, 1.5, -4, 4, 2.6], gate: [-5, 5, -8, 8, 9], keep: [-24, 24, -24, 30, 30], base: [-44, 44, -44, 48, 24], mid: [-24, 24, -26, 24, 50, 34], barrow: [-6, 6, -24, 24, 9], chapel: [-10.3, 10.3, -7.3, 7.3, 5.4], worldtree: [-22, 22, -22, 30, 28] };
// under a roof there?
export function cityRoof(c, x, y, z) {
  if (c.roof) return c.roof(x, y, z);
  if (isBelow(c, x, y + 1, z) && y < c.y - 5) return true;
  return cityParts(c).some((p) => { const R = ROOMS[p.kind]; if (!R || abs(p.x - x) > 49 || abs(p.z - z) > 49) return false; const dx = x - p.x, dz = z - p.z, u = COS[p.turn] * dx - SIN[p.turn] * dz, v = SIN[p.turn] * dx + COS[p.turn] * dz; return u > R[0] && u < R[1] && v > R[2] && v < R[3] && y - p.y < R[4] && y - p.y > (R[5] ?? -9); });
}
