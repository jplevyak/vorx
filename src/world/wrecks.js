// ============================================================================
// wrecks: sailing ships that ran aground off the beaches, and the strongbox each still holds
// ============================================================================
// Where they lie is drawn from the seed and the lie of the land alone, so the chunk worker and the game agree on it. The mesh is meshShip in meshes.js
import { abs, acos, atan2, CHK, clamp, cos, floor, hypot, max, min, mix, PI, pow, qAxis, qMul, qRot, sin } from '../engine/math.js';
import { hash2u, rawH as landH } from './terrain.js';

// the hull in its own frame: bow at +x, waterline at y 0. Half-length, half-width, depth of the keel
export const HULL = { L: 17, beam: 5.6, depth: 7.6 };
export const hullBeam = (x) => HULL.beam * pow(max(1 - pow(abs(x / HULL.L), x < 0 ? 3.6 : 2.6), 0), 0.5);
export const hullDepth = (x) => HULL.depth * (1 - 0.36 * pow(abs(x / HULL.L), 2.5));
export const hullSheer = (x) => 0.5 + (x > 0 ? 3.0 : 3.8) * pow(abs(x / HULL.L), 2.2); // height of the deck's edge
// holes in the planking: x, angle round from the keel, half-length, half-angle
export const BREACH = [[-2, 0.86, 3.2, 0.42], [7, -0.95, 2.4, 0.34], [12, 0.5, 1.7, 0.28], [-11, -0.55, 2.1, 0.3]];
const MASTS = [[7.1, 0.1, 0.36], [-3.3, 0.5, 0.42]], REACH = 27; // x, z, half-thickness; nothing of it is further than this from its middle
const CELL = 440, ODDS = 0.6, SUNK = [-4.2, -2.2]; // metres between chances; share that hold one; depth of the sea bed under it

const found = new Map();
function wreckOf(i, j) {
  const key = `${i},${j}`; if (found.has(key)) return found.get(key);
  const h = (k) => hash2u(i, j, 91000 + k); let w = null;
  for (let k = 0; k < 40 && !w && h(0) < ODDS; k++) {
    let x = (i + h(2 + k * 2)) * CELL, z = (j + h(3 + k * 2)) * CELL, y = landH(x, z); const want = (SUNK[0] + SUNK[1]) / 2;
    for (let q = 0; q < 6 && abs(y - want) > 0.5; q++) { // shallows are narrow: go down (or up) the slope to them
      const gx = (landH(x + 1, z) - landH(x - 1, z)) / 2, gz = (landH(x, z + 1) - landH(x, z - 1)) / 2, g = hypot(gx, gz) + 1e-3, go = clamp((want - y) / g, -14, 14) / g;
      x += gx * go; z += gz * go; y = landH(x, z);
    }
    const cx = x - floor(x / CHK) * CHK, cz = z - floor(z / CHK) * CHK;
    if (y < SUNK[0] || y > SUNK[1] || floor(x / CELL) !== i || floor(z / CELL) !== j || min(cx, cz) < 14 || max(cx, cz) > CHK - 14) continue; // it is drawn with the chunk that holds its middle
    const gx = landH(x + 6, z) - landH(x - 6, z), gz = landH(x, z + 6) - landH(x, z - 6), a = atan2(gx, gz) + (h(90) < 0.5 ? PI : 0); // lies along the shore
    const along = (d) => landH(x + cos(a) * d, z - sin(a) * d);
    if (hypot(gx, gz) / 12 > 0.8 || [-14, -7, 7, 14].some((d) => abs(along(d) - y) > 2)) continue;
    const roll = mix(0.10, 0.26, h(91)) * (h(92) < 0.5 ? -1 : 1), pitch = clamp((along(13) - along(-13)) / 26, -0.1, 0.1) + mix(-0.03, 0.03, h(93));
    w = { id: `wreck:${key}`, x, y: y + 6.1, z, bed: y, yaw: a, q: qMul(qAxis(0, 1, 0, a), qMul(qAxis(0, 0, 1, pitch), qAxis(1, 0, 0, roll))) };
    const c = fromHull(w, -2, 0, 0), bed = landH(c[0], c[2]); w.box = { x: c[0], y: bed, z: c[2], yaw: a + 0.5 }; // inside the big breach, on the sand that has filled the hold
  }
  found.set(key, w);
  return w;
}
export function wrecksNear(x, z, r) {
  const out = [];
  for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) { const w = wreckOf(i, j); if (w && hypot(w.x - x, w.z - z) <= r) out.push(w); }
  return out;
}
export const fromHull = (w, x, y, z) => { const p = qRot(w.q, x, y, z); return [p[0] + w.x, p[1] + w.y, p[2] + w.z]; };
export const toHull = (w, x, y, z) => qRot([-w.q[0], -w.q[1], -w.q[2], w.q[3]], x - w.x, y - w.y, z - w.z);

const holed = (x, ph) => BREACH.some((h) => ((x - h[0]) / h[2]) ** 2 + ((ph - h[1]) / h[3]) ** 2 < 0.8);
// how deep a point is in its timbers, negative outside: the planking, but not its holes; the deck; the masts; the stern
export function wreckD(w, px, py, pz) {
  const far = hypot(px - w.x, py - w.y, pz - w.z); if (far > REACH) return -1e3;
  const [x, y, z] = toHull(w, px, py, pz), { L } = HULL; let best = -2;
  for (const [mx, mz, r] of MASTS) if (y < 9) best = max(best, r - hypot(x - mx, z - mz));
  if (abs(x) > L + 0.4) return best;
  const s = hullSheer(x), d = hullDepth(x), b = hullBeam(x), c = clamp((s - y) / (d + s), 0, 1), ph = acos(pow(c, 1 / 0.66)), edge = b * pow(sin(ph), 0.8);
  if (y > -d - 0.4 && y < s + 0.2) {
    const slope = clamp(abs((s + y) / d) * 0.5 + 0.5, 0.5, 1), skin = 0.22 - abs(abs(z) - edge - 0.1) * slope; // measured sideways, then leaned to the planks
    if (!holed(x, ph * (z < 0 ? -1 : 1))) best = max(best, skin);
  }
  if (abs(z) < b && x > -L + 2 && x < L - 3) best = max(best, 0.16 - abs(y - s + 0.14)); // the deck still bears
  if (abs(x + L - 0.35) < 1 && y > -3 && y < s + 2.6 && abs(z) < 2.9) best = max(best, 0.15 - abs(x + L - 0.35));
  if (x < -L + 7 && y > s - 0.1 && y < s + 2.4) best = max(best, 0.12 - abs(abs(z) - max(b, 2.6) - 0.15));
  return best;
}
