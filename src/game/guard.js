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
export function reel(m, secs = GUARD.reel) { m.wind = 0; m.swingT = 0; m.reel = m.stun = max(m.stun || 0, m.maxHp >= GUARD.big ? GUARD.reelBig : secs); }
export const lean = (m) => 0.4 * min(1, m.reel * 4); // how far back it leans meanwhile

// ---- stagger: the harm you do shakes them, by how heavy the weapon is, and when it comes to enough they reel. What there is of it fades if you let them be
export const SHAKE = { of: 0.35, once: 0.6, shot: 0.3, plain: 0.35, holds: 1.5, fades: 0.35, reel: 1.2, harder: 1.4, most: 3 }; // of: the part of their full life it takes; once: the most of that one blow can do; holds: seconds before it fades, and fades: the part of it a second after; harder: each time it takes that much more, up to most
const WEIGHT = { mace: 1, hammer: 1, sword2h: 0.75, axe: 0.65, staff: 0.5, pick: 0.5, sword1h: 0.45, spear: 0.4 };
export const weightOf = (def) => WEIGHT[def?.wclass] ?? SHAKE.plain;
const limitOf = (m) => m.maxHp * SHAKE.of * (m.steady || 1);
// now: seconds. How near it is to reeling, 0..1
export const shaken = (m, now) => (m.reel > 0 ? 1 : m.jolt > 0 ? max(0, min(1, m.jolt / limitOf(m) - max(0, now - m.joltAt - SHAKE.holds) * SHAKE.fades)) : 0);
// It was hurt by dmg: true if that sets it reeling
export function shake(m, dmg, weight, now) {
  if (m.reel > 0 || !(m.hp > 0) || !(dmg > 0) || !m.maxHp) return false;
  const lim = limitOf(m); m.jolt = shaken(m, now) * lim + min(lim * SHAKE.once, dmg * weight); m.joltAt = now; if (m.jolt < lim) return false;
  m.jolt = 0; m.steady = min(SHAKE.most, (m.steady || 1) * SHAKE.harder); reel(m, SHAKE.reel); m.aim = null; if (m.run) { m.run = null; m.runCd = 2; } return true;
}

// ---- dodging: a quick step the way you are going, or back. For its first moment nothing touches you; armour makes it shorter and dearer
export const DODGE = { lasts: 0.28, speed: 10.5, safe: 0.24, rest: 0.6, cost: 20, heavy: 0.4, slows: 0.35, bares: 0.4, dearer: 10 }; // heavy: the damage reduction at which armour is as heavy as it gets
export function createDodge() {
  let t = 0, safe = 0, rest = 0, x = 0, z = 0, speed = 0;
  return {
    get on() { return t > 0; }, get safe() { return safe > 0; }, get x() { return x * speed; }, get z() { return z * speed; }, get part() { return t / DODGE.lasts; },
    step(dt) { t = max(0, t - dt); safe = max(0, safe - dt); rest = max(0, rest - dt); },
    // dx, dz: which way; armour: 0..1, as damage reduction. Returns the stamina it takes, or 0 if you cannot
    go(dx, dz, armour, stamina) {
      const w = min(1, armour / DODGE.heavy), cost = DODGE.cost + DODGE.dearer * w, l = hypot(dx, dz); if (rest > 0 || stamina < cost || l < 1e-6) return 0;
      x = dx / l; z = dz / l; speed = DODGE.speed * (1 - DODGE.slows * w); t = DODGE.lasts; safe = DODGE.safe * (1 - DODGE.bares * w); rest = DODGE.rest; return cost;
    },
  };
}
