// ============================================================================
// Blows and how to meet them: an enemy draws back before it strikes, and you may step away, block, or parry
// ============================================================================
import { hypot, max, min } from '../engine/math.js';

// ---- theirs. wind: seconds they draw back, by role; slam: of those that strike the ground. creep: how fast they still come on meanwhile; reach: how much farther than their arm a blow begun still lands
export const BLOW = { wind: 0.4, brute: 0.7, slam: 0.8, creep: 0.25, reach: 1.05, drawn: 0.3, swing: 0.42 }; // drawn: the part of the picture of a blow in which the arm goes back
export const windOf = (m) => (m.special === 'slam' ? BLOW.slam : m.role === 'brute' ? BLOW.brute : BLOW.wind);
// m.wind: seconds left of it. Returns 'draws' as it begins, 'hold', or 'lands' when the blow falls
export function stepBlow(m, dt) {
  if (!(m.wind > 0)) { m.wind = m.windDur = windOf(m); return 'draws'; }
  m.wind -= dt; if (m.wind > 0) return 'hold';
  m.wind = 0; m.swingDur = BLOW.swing; m.swingT = BLOW.swing * (1 - BLOW.drawn); m.atkT = max(0.3, m.cd - m.windDur); return 'lands';
}
export const drawn = (m) => BLOW.drawn * (1 - m.wind / m.windDur); // how far into the picture it is

// ---- yours. arc: how much you must face it (cosine); parry: seconds after you raise it in which a blow is turned aside; again: seconds between one such chance and the next
// cost: stamina for each point of harm; open: seconds your guard is broken; heavy: what is left of a block against a ram, a slam or a blast; pace: of your walk
export const GUARD = { arc: 0.35, parry: 0.22, again: 0.55, cost: 0.9, shieldCost: 0.45, open: 1.2, heavy: 0.5, pace: 0.55, reel: 1.6, reelBig: 0.6, big: 600, hurt: 1.4, near: 6 };
export const SHIELDS = { oh_buckler: 0.75, oh_iron_kite: 0.88, oh_aegis: 0.92 };
const QUICK = { oh_dagger: 0.12 }; // seconds more to parry in
const ARMS = { sword2h: 0.6, sword1h: 0.5, staff: 0.5, spear: 0.45, mace: 0.45, axe: 0.45, hammer: 0.45, pick: 0.4 };
// what share of a blow is kept off with this in the hands
export function coverOf(def, offhand) {
  const shield = !def?.twoHanded && SHIELDS[offhand]; return { share: shield || ARMS[def?.wclass] || 0.25, shield: !!shield, parry: GUARD.parry + ((!def?.twoHanded && QUICK[offhand]) || 0) };
}

export function createGuard() {
  let held = false, up = false, since = 9, rested = 9, chance = false, open = 0;
  return {
    get up() { return up; }, get open() { return open; },
    // each frame: want: is the button down; free: are your hands
    step(dt, want, free) {
      open = max(0, open - dt); since += dt; rested += dt;
      if (want && !held) { chance = rested >= GUARD.again; since = rested = 0; } held = want; up = want && free && open <= 0;
    },
    // A blow from `from` { x, z } at you, at { x, z } looking along fx, fz. Returns { take: the harm that gets by, cost: stamina, did: '' | 'blocks' | 'parries' | 'breaks' }
    meet(amount, from, you, cover, stamina, heavy = false) {
      const dx = from.x - you.x, dz = from.z - you.z, d = hypot(dx, dz), l = hypot(you.fx, you.fz) || 1;
      if (!up || (d > 0.3 && (dx * you.fx + dz * you.fz) / (d * l) < GUARD.arc)) return { take: amount, cost: 0, did: '' };
      if (chance && !heavy && since <= cover.parry) return { take: 0, cost: 0, did: 'parries' };
      const kept = cover.share * (heavy ? GUARD.heavy : 1), cost = amount * (cover.shield ? GUARD.shieldCost : GUARD.cost);
      if (stamina < cost) { open = GUARD.open; up = false; return { take: amount * (1 - kept * 0.5), cost: stamina, did: 'breaks' }; }
      return { take: amount * (1 - kept), cost, did: 'blocks' };
    },
  };
}
// one whose blow was turned aside reels: it can do nothing, and is hurt the more
export function reel(m) { m.wind = 0; m.swingT = 0; m.reel = m.stun = max(m.stun || 0, m.maxHp >= GUARD.big ? GUARD.reelBig : GUARD.reel); }
export const lean = (m) => 0.4 * min(1, m.reel * 4); // how far back it leans meanwhile
