// ============================================================================
// mounts: how anything you ride goes over the ground, or will not: water, cliffs, walls, edges and falls (horse.js, motorbike.js)
// ============================================================================
// h: { x, y, z, yaw, speed, air, vy }, `yaw` along (sin, cos). L, its limits: ford: deepest water, m; step: highest thing it climbs at once; drop: the drop it will not
// go over; nose: how far before its middle it is stopped; chest: how high what stops it is; eye: how high the rider's head is
// e: floor(x, y, z): what it would stand on there, no more than a step above y, or null; water(x, z, y): its depth; bar(x, y, z): that point is in something solid;
// cliff(x, z, nx, nz, y): too steep to go up; ready(x, z): the land there is loaded and may be entered
import { abs, cos, sin } from '../engine/math.js';

// why it will not go to (x, z), `step` metres off: 'land' | 'deep' | 'steep' | 'wall' | 'drop', or ''
export function whyNot(h, x, z, step, e, L) {
  if (!e.ready(x, z)) return 'land'; const deep = e.water(x, z, h.y); if (deep > L.ford && deep > e.water(h.x, h.z, h.y) - 1e-4) return 'deep';
  if (!h.air && e.cliff(h.x, h.z, x, z, h.y)) return 'steep';
  const dir = Math.sign(step) || 1, sx = sin(h.yaw) * dir * L.nose, sz = cos(h.yaw) * dir * L.nose;
  if ((e.bar(x + sx, h.y + L.chest, z + sz) && !e.bar(h.x + sx, h.y + L.chest, h.z + sz)) || e.bar(x, h.y + L.chest, z) || (e.bar(x, h.y + L.eye + 0.1, z) && !e.bar(h.x, h.y + L.eye + 0.1, h.z))) return 'wall';
  const g = e.floor(x, h.y, z); if (g === null) return h.air ? '' : 'drop';
  return g > h.y + L.step + 1.3 * abs(step) ? 'wall' : !h.air && g < h.y - L.drop ? 'drop' : '';
}
// on by `step` metres the way it faces, or along what is in the way. Returns { went: metres, s: how far aside it had to turn, stopped: why it did not go straight on }
export function goOn(h, step, e, L) {
  const out = { went: 0, s: 0, stopped: '' }; if (abs(step) < 1e-6) return out;
  for (const s of [0, 0.45, -0.45, 0.9, -0.9]) {
    const a = h.yaw + s, k = cos(s), x = h.x + sin(a) * step * k, z = h.z + cos(a) * step * k, no = whyNot(h, x, z, step, e, L); if (no) { out.stopped ||= no; continue; }
    h.x = x; h.z = z; out.went = step * k; out.s = s; return out;
  }
  return out;
}
// down on to the ground, or through the air to it. Returns the speed it came down with, or 0
export function settle(h, dt, e, fall = 15) {
  const g = e.floor(h.x, h.y, h.z) ?? -1e9; if (g > 1e8) { h.air = false; h.vy = 0; return 0; } // in the rock to its back: it stays as it is, until it steps out
  if (!h.air && g < h.y - 0.6) { h.air = true; h.vy = h.vy || 0; } // over an edge
  if (!h.air) { if (g > -1e8) h.y += (g - h.y) * (1 - Math.exp(-dt * 16)); return 0; }
  h.vy -= fall * dt; h.y += h.vy * dt; if (h.vy >= 0 || h.y > g) return 0;
  const hit = -h.vy; h.y = g; h.air = false; h.vy = 0; return hit;
}
