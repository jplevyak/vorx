// ============================================================================
// The light of the southern capital: from each lantern along the floor, turned by mirrors, until a wall or an eye takes it. Pure
// ============================================================================
import { cos, hypot, round, sin } from '../engine/math.js';
import { cityD, cityParts } from './cities.js';

export const BEAM_Y = 1.05; // over the floor: chest high
const WAY = [[0, 1], [1, 0], [0, -1], [-1, 0]];
// which way light going du, dv leaves a mirror that stands at k eighths of a turn: null if it is thrown straight back, and the same way if it meets the edge
export function mirrored(du, dv, k) {
  const a = k * Math.PI / 4, n = [sin(a), cos(a)], d = du * n[0] + dv * n[1]; if (Math.abs(d) > 0.99) return null;
  return [round(du - 2 * d * n[0]), round(dv - 2 * d * n[1])];
}
export const standsAt = (p, turns) => turns[p.id] ?? p.first;
// every lantern's light: [{ up, legs: [[x0, z0, x1, z1]], lit: an eye's id or null }]
export function trace(c, turns, open) {
  const parts = cityParts(c), out = [];
  for (const l of parts) {
    if (l.kind !== 'lantern') continue;
    let { x, z } = l, [du, dv] = WAY[l.turn], from = l; const legs = [], ray = { up: l.up, legs, lit: null };
    for (let k = 0; k < 14; k++) {
      let to = null, far = 240;
      for (const p of parts) if ((p.kind === 'mirror' || p.kind === 'eye') && p !== from && p.up === l.up) { const s = (p.x - x) * du + (p.z - z) * dv; if (s > 0.1 && s < far && hypot(p.x - x - du * s, p.z - z - dv * s) < 0.4) { to = p; far = s; } }
      let s = 1.1; while (s < far - (to ? 1.1 : 0) && cityD(c, x + du * s, c.y + l.up + BEAM_Y, z + dv * s, open) <= 0) s += 0.25;
      const met = to && s >= far - 1.1, end = met ? far : s; legs.push([x, z, x + du * end, z + dv * end]); if (!met) break;
      x = to.x; z = to.z; from = to;
      if (to.kind === 'eye') { const f = WAY[to.turn]; if (f[0] * du + f[1] * dv < -0.5) ray.lit = to.id; break; }
      const w = mirrored(du, dv, standsAt(to, turns)); if (!w) break; [du, dv] = w;
    }
    out.push(ray);
  }
  return out;
}
// is x, y, z in the light of one of them?
export function inLight(c, rays, x, y, z, r = 0.6) {
  return rays.some((q) => y > c.y + q.up + BEAM_Y - 1 && y < c.y + q.up + BEAM_Y + 0.8 && q.legs.some((l) => offLine(l, x, z) < r));
}
export function offLine([x0, z0, x1, z1], x, z) { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l)); return hypot(x - x0 - dx * t, z - z0 - dz * t); }
