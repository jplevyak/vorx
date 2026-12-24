// ============================================================================
// Taking a capital, ward by ward: who still holds it, what may be opened, what has been won. Pure; main.js acts on what it says
// ============================================================================
import { hypot } from '../engine/math.js';

const WAKE = 72; // metres from which a guard stands to its post

// kept in the save, per people: down: guards beaten; won: wards taken; open: gates raised from within
export const freshWar = () => ({ down: [], won: [], open: [] });
export function readWars(data) {
  const out = {}, ids = (l) => (Array.isArray(l) ? [...new Set(l.filter((v) => typeof v === 'string'))] : []);
  for (const [k, v] of Object.entries(data && typeof data === 'object' ? data : {})) if (['north', 'south', 'east', 'west'].includes(k) && v && typeof v === 'object') out[k] = { down: ids(v.down), won: ids(v.won), open: ids(v.open) };
  return out;
}
export const holds = (war, ward) => ward.guard.filter((g) => !war.down.includes(g.id));
export const isOpen = (city, war, id) => war.open.includes(id) || city.wards.some((w) => w.opens === id && war.won.includes(w.id));

// each frame, near a city: posts: Map of guard id to the creature that is it. spawn(guard) gives the creature or null. Returns the guards that have fallen since
export function standGuard(city, war, posts, x, z, spawn) {
  const fell = [];
  for (const w of city.wards) {
    if (war.won.includes(w.id)) continue;
    for (const g of w.guard) {
      const m = posts.get(g.id);
      if (m) { if (m.dead || m.left) { posts.delete(g.id); if (m.hp <= 0 && !war.down.includes(g.id)) { war.down.push(g.id); fell.push(g); } } continue; }
      if (war.down.includes(g.id) || hypot(city.x + g.u - x, city.z + g.v - z) > WAKE) continue;
      const n = spawn(g); if (n) posts.set(g.id, n);
    }
  }
  return fell;
}
// using the desk of a ward: { won } or { left: how many still hold it }
export function takeWard(city, war, deskId) {
  const w = city.wards.find((q) => q.desk === deskId); if (!w) return null;
  if (war.won.includes(w.id)) return { ward: w, had: true };
  const left = holds(war, w).length; if (left) return { ward: w, left };
  war.won.push(w.id); return { ward: w, won: true };
}
export const SPOILS = { gate: { steel_plate: 8, mech_frame: 2, copper_wire: 6 } };
