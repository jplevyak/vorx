// ============================================================================
// Taking a capital, ward by ward: who still holds it, what may be opened, what has been won. Pure; main.js acts on what it says
// ============================================================================
import { atan2, cos, hypot, max, min, sin } from '../engine/math.js';

const WAKE = 72; // metres from which a guard stands to its post

// kept in the save, per people: down: guards beaten; won: wards taken; open: gates raised or broken; done: furnaces put out, breakers thrown; hurt: what each gate has taken
export const freshWar = () => ({ down: [], won: [], open: [], done: [], hurt: {} });
export function readWars(data) {
  const out = {}, ids = (l) => (Array.isArray(l) ? [...new Set(l.filter((v) => typeof v === 'string'))] : []);
  for (const [k, v] of Object.entries(data && typeof data === 'object' ? data : {})) if (['north', 'south', 'east', 'west'].includes(k) && v && typeof v === 'object') out[k] = { down: ids(v.down), won: ids(v.won), open: ids(v.open), done: ids(v.done), hurt: Object.fromEntries(Object.entries(v.hurt || {}).filter(([, n]) => Number.isFinite(n))) };
  return out;
}
export const wardOf = (city, id) => city.wards.find((w) => w.id === id);
export const holds = (war, ward) => ward.guard.filter((g) => !war.down.includes(g.id));
export const undone = (war, ward) => (ward.jobs || []).filter((j) => !war.done.includes(j));
export const isOpen = (city, war, id) => war.open.includes(id) || city.wards.some((w) => w.opens === id && war.won.includes(w.id)) || !!city.gates[id]?.needs?.every((w) => war.won.includes(w));

// each frame, near a city: posts: Map of guard id to the creature that is it, or to { until } while it is built again. spawn(guard) gives the creature or null.
// Returns the guards that have fallen for good since. A ward that remakes its own does so until its jobs are done
export function standGuard(city, war, posts, x, z, spawn, now = 0) {
  const fell = [], drop = (g) => { posts.delete(g.id); if (!war.down.includes(g.id)) { war.down.push(g.id); fell.push(g); } };
  for (const w of city.wards) {
    if (war.won.includes(w.id)) continue;
    const left = undone(war, w).length, veil = w.veils && left ? 1 - (1 - w.veils) * left / w.jobs.length : 1;
    for (const g of w.guard) {
      const m = posts.get(g.id);
      if (m?.until !== undefined) { if (!left) drop(g); else if (now >= m.until) posts.delete(g.id); continue; }
      if (m) {
        m.veil = veil;
        if (m.dead || m.left) { if (m.hp > 0) posts.delete(g.id); else if (w.remakes && left) posts.set(g.id, { until: now + w.remakes }); else drop(g); }
        continue;
      }
      if (war.down.includes(g.id) || hypot(city.x + g.u - x, city.z + g.v - z) > WAKE) continue;
      const n = spawn(g); if (n) { n.veil = veil; posts.set(g.id, n); }
    }
  }
  return fell;
}
// using the desk of a ward: { won }, or { left: how many still hold it }, or { had }
export function takeWard(city, war, deskId) {
  const w = city.wards.find((q) => q.desk === deskId); if (!w) return null;
  if (war.won.includes(w.id)) return { ward: w, had: true };
  const left = holds(war, w).length; if (left) return { ward: w, left };
  war.won.push(w.id); return { ward: w, won: true };
}
// a blow at a gate: { broke } once it gives way, or { left }; null if it cannot be beaten down
export function batterGate(city, war, id, dmg) {
  const G = city.gates[id]; if (!G?.hp || isOpen(city, war, id)) return null;
  war.hurt[id] = (war.hurt[id] || 0) + dmg; const left = G.hp - war.hurt[id];
  if (left > 0) return { left }; delete war.hurt[id]; war.open.push(id); return { broke: true };
}
export const SPOILS = { gate: { steel_plate: 8, mech_frame: 2, copper_wire: 6 }, foundry: { steel_sheet: 8, tungsten_plate: 3 }, reactor: { uranium_rod: 3, copper_wire: 10 }, silo: { launch_core: 1, mech_frame: 2 } };

// ---------------------------------------------------------------- the Marshal: twice, as he weakens, he locks his armour and calls his troopers. Steam from a vent he stands by strips it off him
export const VENT = { reach: 8.5, rest: 14, stun: 5 };
const LOCKS = [0.67, 0.34];
// m: the Marshal. Returns 'lock' when he does so (call his troopers), or null
export function stepMarshal(m, dt) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt);
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; m.guard = 0.06; return 'lock'; }
  m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return null;
}
// a vent opened at x, z: true if it caught him with his armour locked
export function scald(m, x, z) {
  if (!m || m.dead || hypot(m.x - x, m.z - z) > VENT.reach) return false;
  const was = !!m.locked; m.locked = false; m.stun = VENT.stun; m.bared = VENT.stun + 2; m.guard = 1.5; return was;
}

// ---------------------------------------------------------------- a trooper behind its shield: it turns slowly, and lays itself open as it strikes
export const SHIELD = { turn: 1.5, arc: 1.05, keeps: 0.18 };
export function turnTo(yaw, to, most) { const d = atan2(sin(to - yaw), cos(to - yaw)); return yaw + max(-most, min(most, d)); }
export const shieldOf = (yaw, dx, dz, swinging) => (!swinging && cos(atan2(dx, dz) - yaw) > cos(SHIELD.arc) ? SHIELD.keeps : 1); // dx, dz: from it to who strikes
