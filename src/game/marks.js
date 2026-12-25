// ============================================================================
// Marks the player leaves on the map, each at the place where they stood: [{ x, z, kind, n }], the newest last. As many as they like
// ============================================================================
import { hypot } from '../engine/math.js';

export const MARKS = [ // in the order of the number keys
  { id: 'home', icon: '🏠', name: 'Home' }, { id: 'danger', icon: '💀', name: 'Danger' }, { id: 'ore', icon: '💎', name: 'Ore' }, { id: 'food', icon: '🍎', name: 'Food' },
  { id: 'water', icon: '💧', name: 'Water' }, { id: 'ruin', icon: '🏛️', name: 'Ruin' }, { id: 'boat', icon: '⛵', name: 'Boat' }, { id: 'flag', icon: '🚩', name: 'Flag' },
];
export const BY = 25; // m within which a mark is the one you stand by
const KIND = Object.fromEntries(MARKS.map((k) => [k.id, k]));
export const iconOf = (m) => KIND[m.kind].icon;
export const markName = (m) => `${KIND[m.kind].name} ${m.n}`;
const nextN = (marks, kind) => marks.reduce((n, m) => (m.kind === kind ? Math.max(n, m.n) : n), 0) + 1;

export function markBy(marks, x, z, far = BY) {
  let best = null, least = far;
  for (const m of marks) { const d = hypot(m.x - x, m.z - z); if (d <= least) { least = d; best = m; } }
  return best;
}
// puts one where you stand, or makes the one you stand by into another kind. Returns { mark, how: 'new', 'changed' or 'same' }
export function putMark(marks, x, z, kind) {
  const old = markBy(marks, x, z); if (old?.kind === kind) return { mark: old, how: 'same' };
  const n = nextN(marks, kind); if (old) { old.kind = kind; old.n = n; return { mark: old, how: 'changed' }; }
  const mark = { x: Math.round(x), z: Math.round(z), kind, n }; marks.push(mark); return { mark, how: 'new' };
}
// takes away the one you stand by, and returns it, or null
export function dropMark(marks, x, z) { const m = markBy(marks, x, z); if (m) marks.splice(marks.indexOf(m), 1); return m; }
export const readMarks = (d) => (Array.isArray(d) ? d : []).filter((m) => m && Number.isFinite(m.x) && Number.isFinite(m.z) && Object.hasOwn(KIND, m.kind) && m.n > 0).map(({ x, z, kind, n }) => ({ x, z, kind, n: n | 0 || 1 }));
