// ============================================================================
// fresh water: lakes, pools, and the streams that run from them down to the sea
// ============================================================================
// Drawn from the seed and the lie of the land alone, so the chunk worker and the game agree on it. All of it is
// made of `reaches`: capsules [x, z, level, radius, x, z, level, radius]. The land is cut down to a bed inside each one and
// to a bank around it, by carveLand(). landH() has it in, rawH() does not
import { CHK, TAU, clamp, cos, floor, hypot, max, min, mix, sin } from '../engine/math.js';
import { cavesNear } from './caves.js';
import { SKIRT, cityAt, fromCity, levelLand } from './cities.js';
import { isInsideDungeon } from './dungeons.js';
import { onRoad } from './roads.js';
import { memo } from './memo.js';
import { biomeAt, findSpawn, hash2u, isStarterZone, landH, rawH } from './terrain.js';

const CELL = 170, TILE = 32; // metres between chances of a lake or pool; the grid the reaches are looked up on
export const BANK = 8; // how far beyond the water its banks can be cut
const BED = 0.2; // no bed goes lower than this: below nought is the sea
const GREAT = 4; // cells a side of the squares that may each hold one great lake
const STEP = 7, LONGEST = 40, CUT = 2.4; // metres and number of a stream's steps; how high a hump it will cut through
const WANDER = (LONGEST + 2) * STEP + 110, FARTHEST = WANDER + 110; // no stream gets further than this from the edge of its lake (the last of it may be a step aside into another lake), or from its cell
export const deepest = (r) => clamp(0.28 * r + 0.1, 0.55, 4.2);
export const bank = (o) => 0.6 * o + 0.3 * o * o;

// nearest point of a reach: [how far along, how far off, the radius there, the level there]
const R4 = [0, 0, 0, 0];
function onReach(s, x, z) {
  const bx = s[4] - s[0], bz = s[5] - s[1], t = clamp(((x - s[0]) * bx + (z - s[1]) * bz) / max(bx * bx + bz * bz, 1e-4), 0, 1);
  R4[0] = t; R4[1] = hypot(x - s[0] - bx * t, z - s[1] - bz * t); R4[2] = mix(s[3], s[7], t); R4[3] = mix(s[2], s[6], t);
  return R4;
}

// ---------------------------------------------------------------- where it lies
const still = memo('still'), running = memo('running');
const near = (s, x, z) => { const q = onReach(s, x, z); return q[1] - q[2]; };
const clearOf = (x, z, r, roads) => !isInsideDungeon(x, z, r + 4, roads) && !cityAt(x, z, r + SKIRT + 6), caved = (x, z, r) => cavesNear(x, z, r + 45).length > 0; // caves are slow to find: ask about them last

let spring; // the pool on the first island, so there is always water within a short walk of where you start
function firstPool() {
  if (spring !== undefined) return spring;
  const [sx, sz] = findSpawn(); let best = null, top = -1e9;
  spring = null;
  for (let d = 26; d <= 110; d += 6) for (let k = 0; k < 20; k++) {
    const a = k / 20 * TAU, x = sx + cos(a) * d, z = sz + sin(a) * d, h = rawH(x, z);
    if (h < 3 || h > 15) continue;
    let lo = h, hi = h;
    for (let q = 0; q < 10; q++) { const y = rawH(x + cos(q * TAU / 10) * 8, z + sin(q * TAU / 10) * 8); lo = min(lo, y); hi = max(hi, y); }
    const score = -(hi - lo) * 6 - Math.abs(d - 45) * 0.25 - (lo < 2.2 ? 50 : 0);
    if (score > top) { top = score; best = [x, z]; }
  }
  if (best) spring = [round1(best[0]), round1(best[1])];
  return spring;
}
const round1 = (v) => Math.round(v * 10) / 10;

// a lake or pool as round reaches run together, or null if the ground will not hold one there
function basin(x, z, r, h, tilt, lowest = 2, fine = 2) {
  const parts = [[x, z, r]], n = r > 11 ? 4 : 2, a0 = h(40) * TAU;
  for (let k = 0; k < n; k++) { const a = a0 + (k + h(41 + k) * 0.7) / n * TAU, q = r * mix(0.45, 0.68, h(46 + k)), d = r * mix(0.5, 0.8, h(51 + k)); parts.push([x + cos(a) * d, z + sin(a) * d, q]); }
  let lo = 1e9, hi = -1e9, out = null;
  for (const p of parts) for (let k = 0, m = max(16, Math.ceil(p[2] * fine)); k < m; k++) {
    const a = k / m * TAU, px = p[0] + cos(a) * (p[2] + 1.2), pz = p[1] + sin(a) * (p[2] + 1.2);
    if (parts.some((q) => q !== p && hypot(px - q[0], pz - q[1]) < q[2] + 0.6)) continue; // that is inside another part
    const y = rawH(px, pz); if (y < lo) { lo = y; out = [px, pz]; } hi = max(hi, y);
    if (lo < lowest || hi > 26 || hi - lo > tilt) return null;
  }
  const L = lo - 0.35;
  return { x, z, r, level: L, tilt: hi - lo, out, reach: r * 1.5, segs: parts.map((p) => [p[0], p[1], L, p[2], p[0], p[1], L, p[2]]) };
}

// a great lake, 100 to 200 m across, wide enough to be worth a boat; or null
const great = memo('great');
export function greatOf(I, J) {
  const key = `${I},${J}`; if (great.has(key)) return great.get(key);
  const h = (k) => hash2u(I, J, 85000 + k), S = GREAT * CELL, few = []; let b = null;
  if (h(0) < 0.85) for (let t = 0; t < 60; t++) {
    const r = mix(68, 36, Math.floor(t / 15) / 3), e = (r * 1.5 + 40) / S, x = (I + mix(e, 1 - e, h(100 + t * 2))) * S, z = (J + mix(e, 1 - e, h(101 + t * 2))) * S;
    if (isStarterZone(x * (1 - r * 1.6 / hypot(x, z)), z * (1 - r * 1.6 / hypot(x, z))) || rawH(x, z) < 3 || !clearOf(x, z, r * 1.5)) continue;
    const c = basin(x, z, r, h, 11, 2.2, 0.35); if (c) few.push([c.tilt - r * 0.06, x, z, r]);
  }
  few.sort((a, c) => a[0] - c[0]);
  for (let k = 0; k < few.length && !b; k++) if (!caved(few[k][1], few[k][2], few[k][3] * 1.5)) b = basin(few[k][1], few[k][2], few[k][3], h, 11.5, 1.9);
  if (b) { // the highest ground well inside it stays dry, if it stands high enough
    let best = null, top = b.level + 1.4;
    for (let k = 0; k < 40; k++) { const a = h(300 + k) * TAU, d = b.r * 0.5 * Math.sqrt(h(350 + k)), x = b.x + cos(a) * d, z = b.z + sin(a) * d, y = rawH(x, z); if (y > top) { top = y; best = [x, z]; } }
    if (best) { const R = b.r * mix(0.16, 0.24, h(2)); b.isle = [...best, R]; b.segs.push([best[0], best[1], b.level, -R, best[0], best[1], b.level, -R]); }
  }
  great.set(key, b);
  return b;
}
const greatNear = (x, z, r) => { // the great lake within r of a place
  const S = GREAT * CELL;
  for (let J = floor((z - r - 110) / S); J <= floor((z + r + 110) / S); J++) for (let I = floor((x - r - 110) / S); I <= floor((x + r + 110) / S); I++) { const b = greatOf(I, J); if (b && hypot(b.x - x, b.z - z) < b.r * 1.5 + r) return b; }
  return null;
};

export function stillOf(i, j) {
  const key = `${i},${j}`; if (still.has(key)) return still.get(key);
  const h = (k) => hash2u(i, j, 83000 + k), first = firstPool(); let b = null;
  if (first && floor(first[0] / CELL) === i && floor(first[1] / CELL) === j) for (let r = 6.5; r > 3 && !b; r -= 0.7) b = basin(first[0], first[1], r, h, 9, 1.4);
  const G = greatOf(floor(i / GREAT), floor(j / GREAT)); if (!b && G && floor(G.x / CELL) === i && floor(G.z / CELL) === j) b = G;
  const [sx, sz] = findSpawn();
  const isle = isStarterZone((i + 0.5) * CELL, (j + 0.5) * CELL);
  for (let t = 0; t < (isle ? 40 : 14) && !b; t++) {
    const u = h(100 + t * 2), v = h(101 + t * 2), big = !isle && h(1) < 0.55 && t < 9;
    const r = big ? mix(13, 25, h(2)) : mix(4.5, 8.5, h(3)), edge = (r * 1.5 + BANK + 2) / CELL, x = (i + mix(edge, 1 - edge, u)) * CELL, z = (j + mix(edge, 1 - edge, v)) * CELL;
    if (t === 0 && h(0) > (isStarterZone(x, z) ? 0.95 : 0.35 + 0.55 * biomeAt(x, z, 0).moist)) break; // drier country has less of it
    const y = rawH(x, z);
    if (y < 2.6 || y > 23 || hypot(x - sx, z - sz) < r * 1.5 + 22 || (first && hypot(x - first[0], z - first[1]) < r * 1.5 + 45) || !clearOf(x, z, r * 1.5) || greatNear(x, z, r * 1.5 + 25)) continue;
    b = basin(x, z, r, h, big ? 5.5 : 3.5); if (b && caved(x, z, r * 1.5)) b = null;
  }
  still.set(key, b);
  return b;
}

const rank = (i, j) => hash2u(i, j, 83900);
// the stream out of a cell's lake or pool, as reaches, or null. Of two that would meet, the one of lower rank gives way
export function streamOf(i, j) {
  const key = `${i},${j}`; if (running.has(key)) return running.get(key);
  running.set(key, null);
  const s = trace(i, j); running.set(key, s);
  return s;
}
function trace(i, j) {
  const b = stillOf(i, j); if (!b) return null;
  const h = (k) => hash2u(i, j, 83400 + k), mine = rank(i, j), [sx, sz] = findSpawn();
  if (h(0) > 0.8 && !(spring && b.x === spring[0])) return null; // some have no way out
  // the other water within reach of a place, looked up cell by cell as the stream gets there: working out all that lies about, and what that might meet in turn, is slow
  const lakes = [], runs = [], others = function* (x, z) {
    for (let dj = -3, n = 0; dj <= 3; dj++) for (let di = -3; di <= 3; di++, n++) {
      if (!di && !dj) continue;
      const I = i + di, J = j + dj, off = hypot(max(I * CELL - x, 0, x - (I + 1) * CELL), max(J * CELL - z, 0, z - (J + 1) * CELL)); if (off > FARTHEST) continue;
      const o = stillOf(I, J); if (!o) continue;
      const d = hypot(o.x - x, o.z - z) - o.reach;
      if (d < 20) yield* (lakes[n] ||= o.segs.filter((s) => s[3] > 0));
      if (d < WANDER && rank(I, J) > mine) yield* (runs[n] ||= streamOf(I, J) || NONE);
    }
  };
  const dir0 = [b.out[0] - b.x, b.out[1] - b.z], l0 = hypot(...dir0), pts = [];
  let along = 0, dx = dir0[0] / l0, dz = dir0[1] / l0, x = b.out[0], z = b.out[1], L = b.level, r = clamp(b.r * 0.11 + 0.7, 1.35, 2.3), end = null;
  pts.push([x - dx * 2.5, z - dz * 2.5, L, r]);
  for (let n = 0; n < LONGEST && !end; n++) {
    let bx = 0, bz = 0, low = 1e9, by = 0;
    for (let k = -4; k <= 4; k++) { // the way down, wandering a little and never turning back
      const a = k * 0.3, ux = dx * cos(a) - dz * sin(a), uz = dx * sin(a) + dz * cos(a), y = rawH(x + ux * STEP, z + uz * STEP), cost = y + Math.abs(k) * 0.05 + sin(n * 0.95 + h(1) * 9) * k * 0.13;
      if (cost < low) { low = cost; bx = ux; bz = uz; by = y; }
    }
    const px = x + bx * STEP, pz = z + bz * STEP;
    if (by > L + CUT || pts.some((p, q) => q < pts.length - 3 && hypot(p[0] - px, p[1] - pz) < 14) || (n > 1 && b.segs.some((s) => near(s, px, pz) < 8))) { end = 'sink'; break; }
    if (hypot(px - sx, pz - sz) < 9 || !clearOf(px, pz, 8, false) || caved(px, pz, 8)) return null;
    if (onRoad(px, pz, 6) && (onRoad(px, pz, 5, true) || ++along > 4)) return null; // it may cross an old road, but not run down it
    r = min(r + 0.05, 3.4);
    const side = min(rawH(px - bz * (r + 1), pz + bx * (r + 1)), rawH(px + bz * (r + 1), pz - bx * (r + 1)));
    let next = min(L - 0.02, min(by, side) - 0.3);
    for (const s of others(px, pz)) {
      const q = onReach(s, px, pz); if (q[1] > q[2] + r + 5) continue;
      if (q[3] > L + 0.05) return null; // it would drain the other
      const t = q[0]; pts.push([mix(s[0], s[4], t), mix(s[1], s[5], t), q[3], min(r, q[2])]); end = 'join'; break;
    }
    if (end) break;
    if (by < 0.45) { pts.push([px, pz, max(0.3, min(L, next)), r + 0.6], [px + bx * STEP, pz + bz * STEP, 0.25, r + 1.6]); end = 'sea'; break; }
    next = max(next, 0.35);
    pts.push([px, pz, next, r]); x = px; z = pz; L = next; dx = bx; dz = bz;
  }
  if (pts.length < 4) return null;
  if (end !== 'join' && end !== 'sea') { // it gathers in a last pool where the ground stops falling
    const q = pts[pts.length - 1], R = 4.2; let lo = q[2] + 0.35;
    for (let k = 0; k < 12; k++) lo = min(lo, rawH(q[0] + cos(k * TAU / 12) * (R + 1), q[1] + sin(k * TAU / 12) * (R + 1)));
    if (lo < 0.8 || [...others(q[0], q[1])].some((s) => near(s, q[0], q[1]) < R + 6)) return null;
    q[2] = lo - 0.35; q[3] = R; pts.push([q[0] + dx, q[1] + dz, q[2], R]);
  }
  // rounded off where it turns, and never quite the same width twice
  const line = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) for (const t of k ? [0.25, 0.75] : [0.75]) line.push(pts[k].map((v, n) => mix(v, pts[k + 1][n], t)));
  line.push(pts[pts.length - 1]);
  for (let k = 2; k < line.length - 2; k++) line[k][3] *= mix(0.84, 1.14, h(10 + k));
  const last = line.length - 1, floorL = line[last][2];
  for (let k = 2; k < last; k++) { // brim-full nowhere: below its lower bank all the way, and never running up
    const p = line[k], q = line[k + 1], o = line[k - 1], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = -(q[1] - o[1]) / l, nz = (q[0] - o[0]) / l, w = p[3] + 1;
    p[2] = min(p[2], o[2], rawH(p[0], p[1]) - 0.3, rawH(p[0] + nx * w, p[1] + nz * w) - 0.3, rawH(p[0] - nx * w, p[1] - nz * w) - 0.3);
    if (p[2] < floorL) { if (end === 'join' || p[2] < floorL - 0.6) { if (end !== 'sea') return null; } p[2] = floorL; }
  }
  for (let k = last - 1; k > 0; k--) line[k][2] = min(line[k][2], line[k + 1][2] + (end === 'join' && k > last - 8 ? 0.22 : 0.5) * hypot(line[k][0] - line[k + 1][0], line[k][1] - line[k + 1][1])); // no steeper than the banks can hold: the bed is cut back instead
  if (line[0][2] > line[1][2] + 1.5) return null; // too great a fall from the lip
  return line.slice(1).map((p, k) => [...line[k], ...p]);
}

// ---------------------------------------------------------------- looking it up
const tiles = new Map();
const NONE = [];
let lastKey = NaN, lastTile = NONE;
const HIGH = 30; // nothing above this is near water: saves looking
function tileAt(tx, tz) {
  const key = tx * 1048576 + tz; if (key === lastKey) return lastTile;
  let t = tiles.get(key);
  if (!t) {
    t = NONE;
    const x0 = tx * TILE, z0 = tz * TILE, x1 = x0 + TILE, z1 = z0 + TILE, ci = floor((x0 + TILE / 2) / CELL), cj = floor((z0 + TILE / 2) / CELL);
    for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) {
      const b = stillOf(i, j); if (!b) continue;
      const far = hypot(max(x0 - b.x, 0, b.x - x1), max(z0 - b.z, 0, b.z - z1)) - b.reach > WANDER;
      for (const s of far ? b.segs : b.segs.concat(streamOf(i, j) || [])) {
        const r = max(Math.abs(s[3]), s[7]) + BANK;
        if (min(s[0], s[4]) - r < x1 && max(s[0], s[4]) + r > x0 && min(s[1], s[5]) - r < z1 && max(s[1], s[5]) + r > z0) { if (t === NONE) t = []; t.push(s); }
      }
    }
    if (tiles.size > 20000) tiles.clear();
    tiles.set(key, t);
  }
  lastKey = key; lastTile = t;
  return t;
}
const reachesAt = (x, z) => tileAt(floor(x / TILE), floor(z / TILE));

// the land with its beds and banks cut into it
export function carveLand(h, x, z) {
  if (h < BED || h > HIGH) return h;
  const t = reachesAt(x, z); let y = h, isle = -99;
  for (let k = 0; k < t.length; k++) {
    const q = onReach(t[k], x, z), o = q[1] - q[2];
    if (q[2] < 0) { isle = max(isle, q[3] + 2.4 * (1 - (q[1] / q[2]) ** 2)); continue; } // an island: a mound the water goes round
    if (o >= BANK) continue;
    y = min(y, o > 0 ? q[3] + bank(o) : max(q[3] - deepest(q[2]) * (1 - (q[1] / q[2]) ** 2), BED));
  }
  return min(h, max(y, isle));
}

// Fresh water at a place: { level, vx, vz (metres a second), o (metres inside its edge, negative) }, or null. pad: how far past the edge to look
export function waterAt(x, z, pad = 0) {
  const t = reachesAt(x, z); if (t === NONE) return null;
  let w = 0, L = 0, vx = 0, vz = 0, edge = 1e9, dry = -1e9;
  for (let k = 0; k < t.length; k++) {
    const s = t[k], q = onReach(s, x, z), o = q[1] - q[2];
    if (q[2] < 0) { dry = max(dry, -q[2] - q[1]); continue; }
    if (o >= pad) continue;
    const u = (1 - (q[1] / (q[2] + pad)) ** 2) ** 2 + 1e-6, len = hypot(s[4] - s[0], s[5] - s[1]), fall = len > 1e-3 && s[3] < 4.1 ? 0.5 + 3.2 * Math.sqrt(max(0, s[2] - s[6]) / len) : 0;
    w += u; L += q[3] * u; edge = min(edge, o);
    if (fall) { vx += (s[4] - s[0]) / len * fall * u; vz += (s[5] - s[1]) / len * fall * u; }
  }
  return w && dry < pad ? { level: L / w, vx: vx / w, vz: vz / w, o: max(edge, dry) } : null;
}
export const isWet = (x, z, pad = 0) => { let wet = false; const t = reachesAt(x, z); for (let k = 0; k < t.length; k++) { const q = onReach(t[k], x, z); if (q[2] < 0) { if (-q[2] - q[1] >= pad) return false; } else if (q[1] < q[2] + pad) wet = true; } return wet; };

// the current over a place for a boat: which way it carries it (m/s), and how far towards the middle it should be nudged
export function current(x, z) {
  const w = waterAt(x, z, 1); if (!w || hypot(w.vx, w.vz) < 0.15) return null;
  const e = 0.4, at = (px, pz) => waterAt(px, pz, 2)?.o ?? 2, gx = at(x + e, z) - at(x - e, z), gz = at(x, z + e) - at(x, z - e), g = hypot(gx, gz) || 1, near = clamp(1 + w.o / 1.6, 0, 1);
  const out = max(0, (w.vx * gx + w.vz * gz) / g) * near; // what of it would set you on the bank
  return { vx: w.vx - gx / g * out, vz: w.vz - gz / g * out, inX: -gx / g * near, inZ: -gz / g * near };
}
// where a creature's feet are: on the land, or swimming with its back out of the water
export const footing = (x, z) => { const h = landH(x, z), w = h > 0 ? waterAt(x, z) : null; return w ? max(h, w.level - 0.55) : h; };

// The ground of nx by nz columns from ox, oz, `step` metres apart: for each the height of the land, and how far it is from fresh water (99: further than its banks reach). A city counts as water does: about it the rock lies smooth.
// The one source of it for dens() in wgsl.js, so what is seen and what the game reckons with cannot differ
export function groundMap(nx, nz, ox, oz, step) {
  const out = new Float32Array(nx * nz * 2);
  for (let j = 0, n = 0; j < nz; j++) for (let i = 0; i < nx; i++, n += 2) {
    const x = ox + i * step, z = oz + j * step, h = levelLand(rawH(x, z), x, z); let off = fromCity(x, z);
    if (h >= BED) for (const s of reachesAt(x, z)) { const q = onReach(s, x, z), o = q[1] - q[2]; if (q[2] >= 0 && o < BANK) off = min(off, o); }
    out[n] = carveLand(h, x, z); out[n + 1] = off;
  }
  return out;
}

// the surface over a chunk: { data: x, y, z, depth, vx, vz per vertex; ib }, or null
const FINE = 1, PAD = 1.3;
export function waterSurface(ci, cj, landAt) {
  const X0 = ci * CHK, Z0 = cj * CHK, N = CHK / FINE, id = new Int32Array((N + 1) * (N + 1)).fill(-2), data = [], ib = [];
  const at = (i, j) => {
    const k = i + (N + 1) * j; if (id[k] !== -2) return id[k];
    const x = X0 + i * FINE, z = Z0 + j * FINE, w = waterAt(x, z, PAD); if (!w) return id[k] = -1;
    data.push(x, w.level, z, w.level - landAt(x, z), w.vx, w.vz);
    return id[k] = data.length / 6 - 1;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    if (a >= 0 && b >= 0 && c >= 0) ib.push(a, c, b);
    if (b >= 0 && c >= 0 && d >= 0) ib.push(b, c, d);
  }
  return ib.length ? { data: new Float32Array(data), ib: new Uint32Array(ib) } : null;
}
