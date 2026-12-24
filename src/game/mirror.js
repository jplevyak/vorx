// ============================================================================
// The Obsidian Scrying Mirror of the West: a live view of somewhere you have been, while you stand blind before the glass
// ============================================================================
import { PI, atan2, cos, hypot, max, sin } from '../engine/math.js';
import { landClear } from './sight.js';

export const MIRROR = { cost: 20, drain: 4, near: 80 }; // mana to open it, and for each second; places nearer than this are not worth a look
const BACK = { landmark: 75, harbor: 48, isles: 40, forge: 34, bed: 15, home: 15 }, UP = 9; // how far off, and how high, each is seen from

// Where to look at p { x, z, kind, y } from: { x, y, z, yaw, pitch }. From the highest ground about it that has a clear view, with the sun's side or not
export function viewOf(landH, p) {
  const d = BACK[p.kind] || 20, foot = p.y ?? max(landH(p.x, p.z), 0); let best = null;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 2 * PI, x = p.x + cos(a) * d, z = p.z + sin(a) * d, h = max(landH(x, z), 0), y = h + UP, clear = landClear(landH, { x, y, z }, p.x, foot + 4, p.z, 6);
    const good = (clear ? 100 : 0) + (landH(x, z) > 0.5 ? 10 : 0) - Math.abs(h - foot) * 0.5; // level with it is best: from a peak one sees only roofs
    if (!best || good > best.good) best = { good, x, y, z };
  }
  const aim = foot + (p.kind === 'landmark' ? 22 : 3); return { x: best.x, y: best.y, z: best.z, yaw: atan2(p.x - best.x, -(p.z - best.z)), pitch: atan2(aim - best.y, d) };
}

// the places it can show from x, z, nearest first, each once: [{ id, name, kind, x, z, y }] with their distance
export function placesFor(list, x, z) {
  const seen = new Set();
  return list.map((p) => ({ ...p, dist: hypot(p.x - x, p.z - z) })).filter((p) => p.dist > MIRROR.near && !seen.has(p.id) && seen.add(p.id)).sort((a, b) => a.dist - b.dist);
}
