// ============================================================================
// harbours and landmarks: what stands along the sea lanes, where, and how solid it is. The meshes are in placemesh.js
// ============================================================================
// Where they stand is drawn from the seed and the lie of the land alone, so the chunk worker and the game agree on it
import { abs, atan2, cos, floor, hypot, max, min, mix, PI, sin } from '../engine/math.js';
import { chainIsles, chainName, hash2u, inlandOf, isleAt, rawH } from './terrain.js';
import { allDungeonChests, getDungeonSites, partHolders, unevenness } from './dungeons.js';
import { wrecksNear } from './wrecks.js';
import { RING_R, ringOf } from './rings.js';

export const FAR = 3200; // how far off a landmark or a lighthouse can be made out, m
export const DECK = 2.2; // height of a quay over the sea
// whose it is, by the way it lies from the start: 0 north, 1 south, 2 west, 3 east, 4 the war zones between
const KIND = [3, 4, 1, 4, 2, 4, 0, 4];
const WAY = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export const GIANT = 2; // how many times the size below the landmarks are built
export const LANDMARKS = [
  { name: 'The Twin Stacks', look: 8, h: 56, solid: [[-6, 0, 5.2, 3.4, 48], [7, 2, 4.4, 2.8, 56]], r: 13 },
  { name: 'The Sun Needle', look: 6.6, h: 62, solid: [[0, 0, 5.4, 0.8, 54], [0, 0, 7.2, 6.2, 1.6]], r: 9 },
  { name: 'The Black Claw', look: 10, h: 47, solid: [0, 1, 2, 3].map((k) => [8 * cos(k * PI / 2 + 0.4), 8 * sin(k * PI / 2 + 0.4), 2.6, 2.2, 14]).concat([[0, 0, 11.2, 10.2, 0.9]]), r: 12 },
  { name: 'The Elder Tree', look: 6.6, h: 58, solid: [[0, 0, 5.4, 3, 30]], r: 11 },
  { name: 'The Last Blade', look: 4.4, h: 52, solid: [[0, 0, 3, 3, 40]], r: 8 },
];
const WAR = { NE: 'Blight', SE: 'Thorn', SW: 'Shard', NW: 'Scorch' }, WAR_ENDS = ['haven', ' Quay', 'mouth', ' Landing', 'hithe', ' Roads'];
const NAMES = [
  ['Slagmouth', 'Rivet Quay', 'Ironhithe', 'Coldforge Landing', 'Cinderhaven', 'Anvil Roads'],
  ['Glasswater', 'Noonhaven', 'Prism Quay', 'White Sands Landing', 'Mirrormouth', 'Lattice Roads'],
  ['Ashmouth', 'Runehaven', 'Blackwater Quay', 'Emberhithe', 'Duskfall Landing', 'Obsidian Roads'],
  ['Mosshaven', 'Rootwater', 'Lotus Quay', 'Dewfall Landing', 'Greenmouth', 'Amber Roads'],
];

// a point of a place's own frame (x right, -z out to sea), in the world; and back
export const fromPlace = (p, x, z) => [p.x + cos(p.rot) * x + sin(p.rot) * z, p.z - sin(p.rot) * x + cos(p.rot) * z];
export const toPlace = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [cos(p.rot) * dx - sin(p.rot) * dz, sin(p.rot) * dx + cos(p.rot) * dz]; };

// From the middle of the lane beside a continent, straight at it until there is land: a shore with open water before it. side: 1 or -1, which flank
function landfall(way, side, r) {
  const lane = way * PI / 4 + side * PI / 8; let a = lane, low = 1e9;
  for (let k = -60; k <= 60; k++) { const b = lane + k * 0.005, v = inlandOf(cos(b) * r, sin(b) * r, r); if (v < low) { low = v; a = b; } }
  if (low > -1200) return null;
  const dx = sin(a) * side, dz = -cos(a) * side, x0 = cos(a) * r, z0 = sin(a) * r, far = min(3000, r * 0.3);
  for (let d = 0; d < far; d += 8) if (rawH(x0 + dx * d, z0 + dz * d) > 1.9 && !isleAt(x0 + dx * d, z0 + dz * d)) { while (d > 0 && rawH(x0 + dx * d, z0 + dz * d) > 1.9) d -= 0.5; return { x: x0 + dx * d, z: z0 + dz * d, dx, dz }; }
  return null;
}
const slopeAt = (x, z, e) => [(rawH(x + e, z) - rawH(x - e, z)) / (2 * e), (rawH(x, z + e) - rawH(x, z - e)) / (2 * e)];

function findHarbor(way, side, ring, h) {
  const r0 = RING_R[ring - 1], w = RING_R[ring] - r0;
  for (let t = 0; t < 40; t++) {
    const s = landfall(way, side, r0 + w * mix(0.16, 0.56, (h(1) + t * 0.618) % 1)); if (!s) continue;
    const [gx, gz] = slopeAt(s.x, s.z, 10), g = hypot(gx, gz); if (g < 0.02) continue;
    const p = { x: s.x, z: s.z, y: 0, rot: atan2(gx / g, gz / g) }, at = (x, z) => rawH(...fromPlace(p, x, z));
    if ([[0, 3], [0, 6]].some(([x, z]) => at(x, z) < 1.3 || at(x, z) > 5)) continue; // you can walk on to it
    if ([-8, 0, 8].some((x) => at(x, -11) > 1.6 || at(x, -5) > 1.95 || at(x, 0) > 2.9)) continue; // the shore keeps below the boards
    if ([-7, 0, 7].some((x) => at(x, -24) > -1.4 || at(x, -31) > -2.2 || at(x, -40) > -2.5 || at(x, -55) > -2.5)) continue; // and boats can lie at its pier
    if (wrecksNear(p.x, p.z, 75).length) continue;
    return p;
  }
  return null;
}
function findLandmark(way, side, ring, h) {
  const R = LANDMARKS[KIND[way]].r * GIANT;
  const r0 = RING_R[ring - 1], w = RING_R[ring] - r0; let best = null, top = -1e9;
  for (let t = 0; t < 12; t++) {
    const s = landfall(way, side, r0 + w * mix(0.6, 0.88, (h(2) + t * 0.618) % 1)); if (!s) continue;
    for (let k = 0; k < 24; k++) { // the highest ground near that shore which is level enough
      const d = 60 + 340 * h(100 + t * 50 + k), o = (h(130 + t * 50 + k) - 0.5) * 300, x = floor(s.x + s.dx * d + s.dz * o), z = floor(s.z + s.dz * d - s.dx * o), y = rawH(x, z);
      if (y < 5 || y > 34) continue;
      const [gx, gz] = slopeAt(x, z, 16), v = y - hypot(gx, gz) * 40 - d * 0.02 - max(0, unevenness(x, z, R) - 4) * 6; // and no cliff under it
      if (v < top || hypot(gx, gz) > 0.35 || getDungeonSites().some((q) => hypot(q.x - x, q.z - z) < 95)) continue;
      top = v; best = { x, z, y, rot: atan2(s.dx, s.dz) };
    }
    if (best && t > 4) break;
  }
  return best;
}

// At the foot of each great landmark of the first ring its people left a strongbox, and in it the part that their tool is built around (TOOLS in factory.js)
const PARTS = ['part_cam', 'part_lens', 'part_coil', 'part_froe'];
function footBox(p) {
  const d = LANDMARKS[p.kind].r * GIANT - 1.5; let best = null, low = 1e9;
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * 2 * PI, x = p.x + cos(a) * d, z = p.z + sin(a) * d, y = rawH(x, z), [gx, gz] = slopeAt(x, z, 1.5), v = hypot(gx, gz) + abs(y - p.y) * 0.03;
    if (y > 2 && v < low && placeD(p, x, y + 0.5, z) < -0.8) { low = v; best = { x, y, z, yaw: -a + PI / 2 }; }
  }
  return best;
}
// the landmarks and dungeons near a place that have one
export const chestsNear = (x, z, r) => [...placesNear(x, z, r + 30).filter((p) => p.part), ...allDungeonChests()].filter((p) => p.box && hypot(p.box.x - x, p.box.z - z) <= r);
// the nearest place where a part is to be had: { name, x, z, part, and box or guard }
export function partNearest(part, x, z) {
  const all = [...allDungeonChests(), ...partHolders()]; for (let way = 0; way < 8; way += 2) for (const side of [-1, 1]) all.push(placeOf(1, way, side, 1));
  return all.filter((p) => (p?.box || p?.guard) && p.part === part).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0] || null;
}

const known = new Map();
// what: 0 a harbour, 1 a landmark; way 0..7 (eastward, then round by south); side -1 or 1; or null where there is no room for one
export function placeOf(what, way, side, ring) {
  const id = `${what ? 'landmark' : 'harbor'}:${WAY[way]}${ring}${side > 0 ? 'b' : 'a'}`; if (known.has(id)) return known.get(id);
  const h = (k) => hash2u(way * 2 + (side > 0 ? 1 : 0), ring * 2 + what, 97000 + k), kind = KIND[way], p = (what ? findLandmark : findHarbor)(way, side, ring, h);
  const n = (ring - 1) * 2 + (side > 0 ? 1 : 0);
  if (p) Object.assign(p, { id, type: what ? 'landmark' : 'harbor', kind, way: WAY[way], ring, name: what ? LANDMARKS[kind].name : kind === 4 ? WAR[WAY[way]] + WAR_ENDS[n] : NAMES[kind][n] });
  if (p && what && ring === 1 && kind < 4) { p.box = footBox(p); p.part = PARTS[kind]; }
  known.set(id, p);
  return p;
}
// the mast on the biggest island of a chain (terrain.js), and the strongbox at its foot; lane 0..7, g 1..10
export const MAST = 24;
export function mastOf(lane, g) {
  const id = `isles:${lane}-${g}`; if (known.has(id)) return known.get(id);
  const [cx, cz, r] = chainIsles(lane, g)[2]; let p = null, top = -1e9;
  for (let k = 0; k < 60; k++) { // high up, on fairly level ground
    const a = k * 2.39996, d = r * 0.7 * Math.sqrt(k / 60), x = cx + cos(a) * d, z = cz + sin(a) * d, y = rawH(x, z), [gx, gz] = slopeAt(x, z, 4), g1 = hypot(gx, gz), v = y - g1 * 25;
    if (y < 4 || g1 > 0.45 || v < top) continue;
    top = v; p = { x, z, y, rot: hash2u(lane, g, 98200) * 2 * PI };
  }
  if (p) {
    const [bx, bz] = fromPlace(p, 0.4, 2.4);
    Object.assign(p, { id, type: 'isles', kind: 4, ring: ringOf(hypot(p.x, p.z)), name: chainName(lane, g), box: { x: bx, y: rawH(bx, bz), z: bz, yaw: p.rot } });
  }
  known.set(id, p);
  return p;
}
let masts = null;
export const allMasts = () => (masts ||= Array.from({ length: 80 }, (_, i) => mastOf(floor(i / 10), i % 10 + 1)).filter(Boolean));
export function placeById(id) {
  const c = /^isles:([0-7])-([1-9]|10)$/.exec(id); if (c) return mastOf(+c[1], +c[2]);
  const m = /^(harbor|landmark):([NSEW]+)([1-3])([ab])$/.exec(id); return m && WAY.includes(m[2]) ? placeOf(m[1] === 'landmark' ? 1 : 0, WAY.indexOf(m[2]), m[4] === 'b' ? 1 : -1, +m[3]) : null;
}
export function allPlaces() { const out = []; for (let ring = 1; ring < 4; ring++) for (let way = 0; way < 8; way++) for (const side of [-1, 1]) for (const what of [0, 1]) { const p = placeOf(what, way, side, ring); if (p) out.push(p); } return out.concat(allMasts()); }
// those whose middle is within r of x, z. Only the lanes that could reach there are looked at, so the rest need not be worked out
export function placesNear(x, z, r) {
  const d = hypot(x, z), out = []; if (d + r < RING_R[0]) return out;
  const a = atan2(z, x), slack = 0.62 + r / max(d, 1);
  for (let ring = max(1, ringOf(d - r - 600)); ring <= ringOf(d + r + 600); ring++) for (let way = 0; way < 8; way++) for (const side of [-1, 1]) {
    const off = abs(((a - way * PI / 4 - side * PI / 8) % (2 * PI) + 3 * PI) % (2 * PI) - PI); if (off > slack) continue;
    for (const what of [0, 1]) { const p = placeOf(what, way, side, ring); if (p && hypot(p.x - x, p.z - z) <= r) out.push(p); }
  }
  for (const p of allMasts()) if (hypot(p.x - x, p.z - z) <= r) out.push(p);
  return out;
}
// is x, z on the ground one of these takes up? Nothing grows or lies there
const cells = new Map(), CELL = 64;
function nearCell(x, z) { const i = floor(x / CELL), j = floor(z / CELL), k = i * 100003 + j; let l = cells.get(k); if (!l) { if (cells.size > 4000) cells.clear(); cells.set(k, l = placesNear((i + 0.5) * CELL, (j + 0.5) * CELL, CELL * 0.71 + 60)); } return l; }
export function onPlace(x, z, pad = 0, near = pad < 15 ? nearCell(x, z) : placesNear(x, z, 45 + pad)) {
  return near.some((p) => { if (p.type === 'isles') return hypot(p.x - x, p.z - z) < 3.6 + pad; if (p.type === 'landmark') return hypot(p.x - x, p.z - z) < LANDMARKS[p.kind].r * GIANT + pad; const [u, v] = toPlace(p, x, z); return abs(u) < 9 + pad && v > -38 - pad && v < 7 + pad; });
}

const box = (x, y, z, x0, x1, y0, y1, z0, z1) => min(x - x0, x1 - x, y - y0, y1 - y, z - z0, z1 - z);
const slope = (x, y, z, x0, x1, z0, z1, y0, y1) => { const top = mix(y0, y1, (z - z0) / (z1 - z0)); return min(x - x0, x1 - x, z - z0, z1 - z, (top - y) * 0.95, y - top + 0.4); }; // a sloping walk: y0 at z0
// how deep a point is in a place's timbers and stones; negative outside. hull: for a boat, which cannot pass between the piles
export function placeD(p, px, py, pz, hull = false) {
  if (p.type === 'isles') return py > p.y + MAST ? -1e3 : 0.5 - hypot(px - p.x, pz - p.z);
  if (p.type === 'landmark') {
    const M = LANDMARKS[p.kind], y = (py - p.y) / GIANT; if (hypot(px - p.x, pz - p.z) > 20 * GIANT || y > M.h) return -1e3;
    const [x, z] = toPlace(p, px, pz).map((v) => v / GIANT); let best = -1e3;
    for (const [cx, cz, r0, r1, top] of M.solid) best = max(best, min(mix(r0, r1, min(1, max(0, y / top))) - hypot(x - cx, z - cz), top - y));
    return best * GIANT;
  }
  if (hypot(px - p.x, pz - p.z) > 45 || py > 30) return -1e3;
  const [x, z] = toPlace(p, px, pz), y = py, low = hull ? -4 : DECK - 0.35;
  return max(
    box(x, y, z, -8, 8, low, DECK, -12, 1.5), box(x, y, z, -1.6, 1.6, low, DECK, -36, -12), // the quay and the pier
    slope(x, y, z, -3, 3, 1.4, 7.5, DECK, 0.7), // up from the land
    hull ? box(x, y, z, 1.6, 4.2, -4, 1, -37, -21) : max(slope(x, y, z, 1.6, 4.2, -37, -31, -1.2, 0.9), box(x, y, z, 1.6, 4.2, 0.5, 0.9, -31, -26), slope(x, y, z, 1.6, 4.2, -26, -21, 0.9, DECK)), // the landing stage
    2.35 - hypot(x - 5.2, z + 4), // the lighthouse
    box(x, y, z, -7.7, -7.4, DECK, 4.9, -10.5, -4.5), box(x, y, z, -7.7, -3, DECK, 4.9, -10.5, -10.2), box(x, y, z, -7.7, -3, DECK, 4.9, -4.8, -4.5), box(x, y, z, -8, -2.6, 4.8, 5.1, -10.8, -4.2), // the shed, open to the quay
    box(x, y, z, 2.3, 2.7, DECK, 4.6, -10.7, -10.3), // the bell's post
  );
}
export const bellOf = (p) => { const [x, z] = fromPlace(p, 2.5, -10.5); return [x, DECK + 1.6, z]; };
// where one steps ashore from a voyage, and where the boat is made fast: x, z, and the way it points
export const ashore = (p) => { const [x, z] = fromPlace(p, 0, -9); return [x, DECK, z]; };
export const berth = (p, len, wid) => { const [x, z] = fromPlace(p, -1.9 - wid, -30 + max(0, len - 6)); return [x, z, p.rot]; };
