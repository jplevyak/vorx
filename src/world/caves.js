// ============================================================================
// caves: passages the sea has cut into steep shores, each opening on a half-drowned chamber with a dry ledge at the back
// ============================================================================
// Drawn from the seed and the lie of the land alone, like wrecks.js. The rock is hollowed out by dens() in wgsl.js, from the spheres strung along `path`
import { CHK, PI, TAU, abs, clamp, cos, floor, hypot, max, min, mix, sin } from '../engine/math.js';
import { isInsideDungeon } from './dungeons.js';
import { memo } from './memo.js';
import { ARCHIPELAGO_R } from './rings.js';
import { kindAt, shoreAt } from './shores.js';
import { SHORES, findSpawn, hash2u, rawH as landH } from './terrain.js';
import { wrecksNear } from './wrecks.js';

const CELL = 260, ODDS = 0.8, REACH = 62, BED = -3.4; // metres between chances; share that may hold one; the most one can span; depth of the sea bed at the mouth
export const SQUASH = 1.4; // floors are flatter than roofs by this much
const floorAt = (c, x, y, z) => { while (caveD(c, x, y, z) > 0 && y > -9) y -= 0.02; return y; }; // the floor under a point in the hollow
const roofed = (x, z, r, h) => { for (let k = 0; k < 8; k++) if (landH(x + r * cos(k * PI / 4), z + r * sin(k * PI / 4)) < h) return false; return landH(x, z) >= h; };

const found = memo('caves');
function caveOf(i, j) {
  const key = `${i},${j}`; if (found.has(key)) return found.get(key);
  const h = (k) => hash2u(i, j, 97000 + k); let c = null;
  for (let t = 0; t < 60 && !c && h(0) < ODDS; t++) {
    let x = (i + h(10 + t * 2)) * CELL, z = (j + h(11 + t * 2)) * CELL, y = landH(x, z);
    for (let q = 0; q < 6 && abs(y - BED) > 0.4; q++) { // go down (or up) the slope to the right depth
      const gx = (landH(x + 1, z) - landH(x - 1, z)) / 2, gz = (landH(x, z + 1) - landH(x, z - 1)) / 2, g = hypot(gx, gz) + 1e-3, go = clamp((BED - y) / g, -14, 14) / g;
      x += gx * go; z += gz * go; y = landH(x, z);
    }
    if (abs(y - BED) > 1 || floor(x / CELL) !== i || floor(z / CELL) !== j || hypot(x, z) < 130) continue; // none under the first island, where people build
    for (let k = 0; k < 8 && !c; k++) {
      const a = (k + h(5)) / 8 * TAU, dx = cos(a), dz = sin(a), bend = mix(-5, 5, h(6)), P = (d, s) => [x + dx * d - dz * s, z + dz * d + dx * s];
      const [cx, cz] = P(30, bend), [lx, lz] = P(38, bend * 1.3), [ox, oz] = P(-9, 0);
      const [sx, sz] = P(-5, 0);
      if (landH(ox, oz) > -3 || landH(sx, sz) > -2.4 || !roofed(cx, cz, 6, 8.6) || !roofed(lx, lz, 4.5, 9.4) || isInsideDungeon(cx, cz, 14) || wrecksNear(cx, cz, 60).length) continue;
      const dive = h(7) < 0.5, at = (d, s, py, r) => { const p = P(d, s); return [p[0], py, p[1], r]; }; // in half of them the passage dips under, and you must hold your breath
      const path = [at(-5, 0, -1.2, 3.1), at(9, bend * 0.2, dive ? -2.7 : -1.1, dive ? 2.2 : 2.7), at(19, bend * 0.6, dive ? -2.4 : -1.0, dive ? 2.3 : 2.8), [cx, 0.6, cz, 5.4], [lx, 3.4, lz, 3.8]], end = path[4], shape = { path };
      const gems = Array.from({ length: 7 }, (_, n) => { // crystals about the walls: the first three on the ledge, the others under water
        const [gx, gy, gz, r] = path[n < 3 ? 4 : 3], b = a + (n < 3 ? (n - 1) * 1.15 : (n - 4.5) * 0.9 + PI), d = r * 0.8, s = mix(0.45, 0.95, h(30 + n)); const px = gx + cos(b) * d, pz = gz + sin(b) * d; return { x: px, y: floorAt(shape, px, gy, pz) - 0.12, z: pz, s, seed: h(40 + n) };
      });
      c = { id: `cave:${key}`, x: cx, z: cz, mouth: [x, z], yaw: a, dive, path, gems, box: { x: end[0], y: floorAt(shape, end[0], end[1], end[2]), z: end[2], yaw: PI / 2 - a } };
    }
  }
  found.set(key, c);
  return c;
}
export function cavesNear(x, z, r) {
  const out = []; // the middle of a cave is about 30 m from its mouth, and its mouth is in its cell
  for (let j = floor((z - r - REACH) / CELL); j <= floor((z + r + REACH) / CELL); j++) for (let i = floor((x - r - REACH) / CELL); i <= floor((x + r + REACH) / CELL); i++) { if (hypot(max(i * CELL - x, 0, x - (i + 1) * CELL), max(j * CELL - z, 0, z - (j + 1) * CELL)) > r + 32) continue; const c = caveOf(i, j); if (c && hypot(c.x - x, c.z - z) <= r) out.push(c); }
  return out;
}
// Beaches leave the sea fewer cliffs to cut into. So among the starting islands of new worlds, where a cell has no cave, its crystals stand in the open: a handful
// together on a headland, or else on a rocky shore. { id, x, z, gems: [{ x, z, s, seed }] }
const LODE = 5, lodes = memo('lodes');
function lodeOf(i, j) {
  const key = `${i},${j}`; if (lodes.has(key)) return lodes.get(key);
  const h = (k) => hash2u(i, j, 97500 + k), [sx, sz] = findSpawn(); let c = null;
  if (!caveOf(i, j)) for (let t = 0; t < 160 && !c; t++) {
    const x = (i + h(t * 2)) * CELL, z = (j + h(t * 2 + 1)) * CELL, d = hypot(x, z); if (d < 100 || d > ARCHIPELAGO_R - 130 || hypot(x - sx, z - sz) < 60) continue;
    const y = landH(x, z); if (y < 2.5 || y > 26 || abs(landH(x + 2.5, z) - y) + abs(landH(x, z + 2.5) - y) > 2.2) continue;
    const [s, ox, oz] = shoreAt(x, z, d), [rock, head] = kindAt(x, z, (ox * x + oz * z) / d, d); if (s > 26 || (t < 80 ? head : rock) < 0.8 || cavesNear(x, z, 45).length) continue;
    c = { id: `lode:${key}`, x, z, gems: Array.from({ length: LODE }, (_, n) => { const a = n * 1.2566 + h(400 + n), r = n ? 1.3 + 1.1 * h(410 + n) : 0; return { x: x + cos(a) * r, z: z + sin(a) * r, s: n ? mix(0.45, 0.8, h(420 + n)) : 1, seed: h(430 + n) }; }) };
  }
  lodes.set(key, c); return c;
}
export function lodesNear(x, z, r) {
  const out = []; if (!SHORES || hypot(x, z) > ARCHIPELAGO_R + r) return out;
  for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) { const c = lodeOf(i, j); if (c && hypot(c.x - x, c.z - z) <= r) out.push(c); }
  return out;
}
// what hollows out chunk ci, cj: pairs of spheres [x, y, z, r], with the rock between them
export function caveCuts(ci, cj, margin) {
  const out = [], x = (ci + 0.5) * CHK, z = (cj + 0.5) * CHK, m = CHK / 2 + margin;
  for (const c of cavesNear(x, z, CHK)) for (let k = 0; k < c.path.length - 1; k++) { const a = c.path[k], b = c.path[k + 1], r = max(a[3], b[3]) + 3; if (min(a[0], b[0]) - r < x + m && max(a[0], b[0]) + r > x - m && min(a[2], b[2]) - r < z + m && max(a[2], b[2]) + r > z - m) out.push(...a, ...b); }
  return out;
}
// how far inside the hollow of a cave a point is, negative in the rock (dens() adds some roughness to walls and roof)
export function caveD(c, x, y, z) {
  let best = -1e3;
  for (let k = 0; k < c.path.length - 1; k++) {
    const a = c.path[k], b = c.path[k + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], h = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2), 0, 1), q = p.map((v, i) => v - d[i] * h);
    best = max(best, mix(a[3], b[3], h) - hypot(q[0], q[1] * (q[1] < 0 ? SQUASH : 1), q[2]));
  }
  return best;
}
// whether a point is in a cave, or in the uneven rock just round it: there the lie of the land above is no guide to where the ground is
export const inCave = (x, y, z) => y < 12 && cavesNear(x, z, REACH).some((c) => caveD(c, x, y, z) > -1.9);
