// ============================================================================
// Taking a capital, ward by ward: who still holds it, what may be opened, what has been won. Pure; main.js acts on what it says
// ============================================================================
import { abs, atan2, cos, hypot, max, min, sin } from '../engine/math.js';

const WAKE = 72; // metres from which a guard stands to its post

// kept in the save, per people: down: guards beaten; won: wards taken; open: gates raised or broken; done: furnaces put out, breakers thrown; hurt: what each gate has taken; turns: how the mirrors stand (beams.js)
export const freshWar = () => ({ down: [], won: [], open: [], done: [], hurt: {}, turns: {} });
export function readWars(data) {
  const out = {}, ids = (l) => (Array.isArray(l) ? [...new Set(l.filter((v) => typeof v === 'string'))] : []);
  for (const [k, v] of Object.entries(data && typeof data === 'object' ? data : {})) if (['north', 'south', 'east', 'west'].includes(k) && v && typeof v === 'object') out[k] = { down: ids(v.down), won: ids(v.won), open: ids(v.open), done: ids(v.done), hurt: Object.fromEntries(Object.entries(v.hurt || {}).filter(([, n]) => Number.isFinite(n))), turns: Object.fromEntries(Object.entries(v.turns || {}).filter(([, n]) => [0, 1, 2, 3].includes(n))) };
  return out;
}
export const wardOf = (city, id) => city.wards.find((w) => w.id === id);
export const holds = (war, ward) => ward.guard.filter((g) => !war.down.includes(g.id));
export const undone = (war, ward) => (ward.jobs || []).filter((j) => !war.done.includes(j));
export const isOpen = (city, war, id) => war.open.includes(id) || city.wards.some((w) => w.opens === id && war.won.includes(w.id)) || lit(city.gates[id], war);
// a gate that opens by itself: its keepers have lost their wards, and light has reached its eye
const lit = (G, war) => !!(G && (G.needs || G.by)) && (G.needs || []).every((w) => war.won.includes(w)) && (!G.by || war.done.includes(G.by));

// each frame, near a city: posts: Map of guard id to the creature that is it, or to { until } while it is built again. spawn(guard) gives the creature or null.
// Returns the guards that have fallen for good since. A ward that remakes its own does so until its jobs are done
// up: how high over the streets you are: storeys keep to themselves
export function standGuard(city, war, posts, x, z, spawn, now = 0, up = 0) {
  const fell = [], drop = (g) => { posts.delete(g.id); if (!war.down.includes(g.id)) { war.down.push(g.id); fell.push(g); } };
  for (const w of city.wards) {
    if (war.won.includes(w.id)) continue;
    const left = undone(war, w).length, veil = w.veils && left ? 1 - (1 - w.veils) * left / w.jobs.length : 1;
    for (const g of w.guard) {
      const m = posts.get(g.id);
      if (m?.until !== undefined) { if (!left) drop(g); else if (now >= m.until) posts.delete(g.id); continue; }
      if (m) {
        m.veil = veil; if (abs(up - (w.up || 0)) > 34) { posts.delete(g.id); if (m.hp > 0) { m.dead = true; continue; } drop(g); continue; }
        if (m.dead || m.left) { if (m.hp > 0) posts.delete(g.id); else if (w.remakes && left) posts.set(g.id, { until: now + w.remakes }); else drop(g); }
        continue;
      }
      if (war.down.includes(g.id) || hypot(city.x + g.u - x, city.z + g.v - z) > WAKE || abs(up - (w.up || 0)) > 24) continue;
      const n = spawn(g, w); if (n) { n.veil = veil; posts.set(g.id, n); }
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
export const SPOILS = { gate: { steel_plate: 8, mech_frame: 2, copper_wire: 6 }, foundry: { steel_sheet: 8, tungsten_plate: 3 }, reactor: { uranium_rod: 3, copper_wire: 10 }, silo: { launch_core: 1, mech_frame: 2 },
  court: { prism_panel: 6, optic_chip: 2, silicon: 10 }, hall: { photonic_lattice: 2, optic_chip: 3 }, garden: { prism_panel: 6, mana_core: 1 }, observatory: { photonic_lattice: 4, optic_chip: 4 }, summit: { star_lens: 1, mana_core: 2 } };
export const FEED = { optic_chip: 2, copper_wire: 6 }; // what will light an eye without any light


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

// ---------------------------------------------------------------- the Heliarch: twice he hides behind a halo among three images of himself. A sun-glass turned on him burns it off
export const SUN = { rest: 7, reach: 62, width: 1.7, stun: 5, lasts: 0.9 };
export function stepHeliarch(m, dt) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt);
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; m.guard = 0.06; return 'split'; }
  m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return null;
}
// the sun thrown from x, z along dx, dz: those of the list it strikes
export const sunStrikes = (list, x, z, dx, dz) => { const l = hypot(dx, dz) || 1; return list.filter((m) => { const s = ((m.x - x) * dx + (m.z - z) * dz) / l; return !m.dead && s > 0 && s < SUN.reach && hypot(m.x - x - dx / l * s, m.z - z - dz / l * s) < SUN.width + (m.r || 0) * 0.5; }); };
export function sear(m) { const was = !!m.locked; m.locked = false; m.stun = SUN.stun; m.bared = SUN.stun + 2; m.guard = 1.5; return was; }
// a drone that bends light is seen only as it fires, when it has just been hit, in a beam, and in a glimmer now and then
export function unveiled(m, t, dt) {
  if (m.hp < (m.seenHp ?? m.hp) || m.swingT > 0 || m.stun > 0) m.shown = 1.6; m.seenHp = m.hp; m.shown = max(0, (m.shown || 0) - dt);
  return m.shown > 0 || (t * 0.7 + (m.cseed || 0) * 97) % 1 < 0.09;
}

// ---------------------------------------------------------------- a trooper behind its shield: it turns slowly, and lays itself open as it strikes
export const SHIELD = { turn: 1.5, arc: 1.05, keeps: 0.18 };
export function turnTo(yaw, to, most) { const d = atan2(sin(to - yaw), cos(to - yaw)); return yaw + max(-most, min(most, d)); }
export const shieldOf = (yaw, dx, dz, swinging) => (!swinging && cos(atan2(dx, dz) - yaw) > cos(SHIELD.arc) ? SHIELD.keeps : 1); // dx, dz: from it to who strikes
