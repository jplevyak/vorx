// ============================================================================
// Who stands with whom. Those of different sides, brought into one fight, turn on each other as well as on you
// ============================================================================
import { floor, hypot, max, min } from '../engine/math.js';
import { MOB_DEFS } from './encounters.js';

const BY_FAMILY = { humanoid: 'goblins', construct: 'north', drone: 'south', ember: 'west', shadow: 'west', stone: 'west', plant: 'east', spirit: 'east', insect: 'hive', serpent: 'serpents', dragon: 'dragons' };
const BY_KIND = { wolf: 'wolves', alpha_wolf: 'wolves', leopard: 'leopards', coconutCrab: 'crabs', moss_stag: 'east', crag_griffin: 'griffins', war_chimera: 'chimeras' };
export const sideOf = (kind) => BY_KIND[kind] || BY_FAMILY[MOB_DEFS[kind]?.fam] || null;

// Raiders, a capital's and a dungeon's own, wardens, those who bear a part and those on the wing keep out of it
export const apart = (m) => !!(m.raid || m.part || m.apart || m.role === 'swoop' || (m.spawnerId && !/^(spw|sol):/.test(m.spawnerId)));
const side = (m) => m.side || sideOf(m.kind); // a breed may keep to itself (breeds.js)
export const rivals = (a, b) => { const p = side(a), q = side(b); return !!p && !!q && p !== q && !apart(a) && !apart(b); };
export const allies = (a, b) => side(a) === side(b) || !!(a.raid && b.raid); // whom a healer mends

export const NEAR = 45;  // m from you: farther off they let each other be
const NOTICE = 14, TOUCH = 6, HOLD = 20; // m: once one of them is roused; when neither is; and how far one goes after what it fights
const GRUDGE = 4;        // seconds it goes for you after you have hurt it
export const FAIR = 0.4; // the share of the hurt that has to be yours for all of the loot

const live = (o) => !!o && !o.dead && !o.gone && !o.down;
// What one does to another; the rest of the hurt it takes is yours. by: { x, z, … } as a foe
export function maul(m, dmg, by) {
  const was = m.hp; m.hp = max(0, m.hp - dmg); const did = was - m.hp;
  m.mauled = (m.mauled || 0) + did; if (m.seenHp !== undefined) m.seenHp -= did; m.mauler = by; m.maulT = 5;
}
export const yourShare = (m) => 1 - min(1, (m.mauled || 0) / m.maxHp);
export function spoils(m) {
  const s = yourShare(m); if (s >= FAIR) return m.drops;
  return Object.fromEntries(Object.entries(m.drops || {}).map(([id, n]) => [id, floor(n * s / FAIR)]).filter(([, n]) => n > 0));
}

// Every so often: whom each goes for. list: { m, foe, x, z, dP, roused, asleep }: m the one itself, foe how others hold on to it, dP how far it is from you.
// Returns those to be woken, having been on their rounds
export function quarrel(list, dt) {
  const woken = [];
  for (const a of list) {
    const { m } = a, mine = m.foe && m.foe.type !== 'pet';
    m.mauled = min(m.mauled || 0, m.maxHp - m.hp); // what has healed is forgotten
    if (m.seenHp !== undefined && m.hp < m.seenHp - 0.5) m.grudge = GRUDGE;
    m.seenHp = m.hp; m.grudge = max(0, (m.grudge || 0) - dt); m.maulT = max(0, (m.maulT || 0) - dt);
    if (m.role === 'healer' || m.special === 'bursts' || m.calm > 0) continue;
    if (m.foe && !mine && m.foeT > 0 && live(m.foe)) continue; // busy with an animal of yours
    if (m.grudge > 0 || a.dP > NEAR) { if (mine) m.foe = null; continue; }
    const hurt = m.maulT > 0 ? m.mauler : null;
    if (m.kind === 'leopard' && !m.pack && !hurt) { if (mine) m.foe = null; continue; } // it starts no brawls
    let best = null, near = 1e9;
    for (const b of list) {
      if (b === a || b.dP > NEAR || b.m.dead || b.m.hp <= 0 || !rivals(m, b.m)) continue;
      const d = hypot(b.x - a.x, b.z - a.z), held = b.foe === m.foe || b.foe === hurt;
      if (d > (held ? HOLD : a.roused || b.roused ? NOTICE : TOUCH) || (a.roused && d > a.dP * (held ? 1.4 : 0.9))) continue;
      const w = held ? d * 0.6 : d; if (w < near) { near = w; best = b; }
    }
    if (!best) { if (mine) m.foe = null; continue; }
    m.foe = best.foe; m.foeT = 1; m.foeR = HOLD + 2; if (a.asleep) woken.push(m);
  }
  return woken;
}
