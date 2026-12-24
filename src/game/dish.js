// ============================================================================
// The Dew Scrying Dish of the East: it shows the land about it on the map, and what lives there, for a while
// ============================================================================
import { ceil, hypot, max } from '../engine/math.js';
import { MOB_DEFS, SPAWNER_DEFS } from './encounters.js';

export const DISH = { cost: { spirit_dew: 2 }, lasts: 300, land: 1400, life: 480 }; // seconds; how far it shows the land, and what lives in it, in m
const HERDS = { deer: ['🦌', 'Deer'], turkey: ['🦃', 'Turkeys'] }, BEASTS = { wolf: '🐺', leopard: '🐆' };

// the chunks [i, j] of `size` m whose middle is within r of x, z, the nearest first
export function chunksAbout(x, z, r, size) {
  const out = [], n = ceil(r / size) + 1, ci = Math.floor(x / size), cj = Math.floor(z / size), off = ([i, j]) => hypot((i + 0.5) * size - x, (j + 0.5) * size - z);
  for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) if (off([i, j]) <= r) out.push([i, j]);
  return out.sort((a, b) => off(a) - off(b));
}

// what the water shows of a chunk: { id, icon, name, x, z, n, foe }. Herds and packs are one each, in their middle. id: of what is gone when it is destroyed
export function sightsOf({ nodes = [], fauna = [], solitarySpawns = [] }) {
  const out = nodes.filter((n) => n.type === 'spawner' && !n.dead).map((n) => ({ id: n.id, icon: SPAWNER_DEFS[n.spawnerKind].icon, name: SPAWNER_DEFS[n.spawnerKind].name, x: n.x, z: n.z, n: 1, foe: true }));
  for (const s of solitarySpawns) out.push({ id: s.id, icon: '⚠️', name: MOB_DEFS[s.mobId].name, x: s.x, z: s.z, n: 1, foe: true });
  const groups = new Map();
  for (const f of fauna) { if (f.dead || !(HERDS[f.kind] || BEASTS[f.kind])) continue; const k = f.pack || f.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(f); }
  for (const l of groups.values()) {
    const f = l[0], herd = HERDS[f.kind]; if (herd && l.length < 2) continue;
    out.push({ id: f.id, icon: herd ? herd[0] : BEASTS[f.kind], name: herd ? herd[1] : (l.find((q) => q.leader) || f).name.split(' · ')[0], x: l.reduce((s, q) => s + q.ax, 0) / l.length, z: l.reduce((s, q) => s + q.az, 0) / l.length, n: l.length, foe: !herd });
  }
  return out;
}

// marks of the same thing within `near` m of each other as one, and those most worth a name first: prowlers, nests, packs, herds
export function gathered(marks, near = 75) {
  const out = [];
  for (const m of marks) { const o = out.find((q) => q.name === m.name && hypot(q.x - m.x, q.z - m.z) < near); if (o) o.n += m.n; else out.push({ ...m }); }
  const rank = (m) => (m.icon === '⚠️' ? 0 : !m.foe ? 3 : Object.values(BEASTS).includes(m.icon) ? 2 : 1); return out.sort((a, b) => rank(a) - rank(b));
}

export const readVision = (v) => (v && [v.x, v.z, v.left].every(Number.isFinite) && v.left > 0 ? { x: v.x, z: v.z, left: Math.min(v.left, DISH.lasts) } : null);
export const minutes = (s) => `${max(1, ceil(s / 60))} min`;
