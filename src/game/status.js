// ============================================================================
// What a hit leaves behind: burning, chill, shock, poison, bleeding and corrosion
// ============================================================================
// Kept in `fx` on whoever was hit, be it a creature or the player's state: { burn: { rem, pool }, ... }.
// dot: this much of the damage that got through is done again over `dur` seconds, and a further hit adds to what is left.
// rest: how long before the same can take hold again. Creatures immune to the damage never get the effect, since none gets through.
import { GUARD } from './guard.js';
import { DMG_TYPE_META, resolveHit } from './damage.js';

export const STATUS = {
  burn:    { type: 'fire',     label: 'Burning',  dur: 4,   dot: 0.3 },
  chill:   { type: 'ice',      label: 'Chilled',  dur: 4,   pace: 0.6 },
  shock:   { type: 'electric', label: 'Shocked',  dur: 0.6, pace: 0.05, rest: 5 },
  poison:  { type: 'poison',   label: 'Poisoned', dur: 8,   dot: 0.5 },
  bleed:   { type: 'bleed',    label: 'Bleeding', dur: 5,   dot: 0.4 },
  corrode: { type: 'acid',     label: 'Corroded', dur: 6,   vuln: 0.2 },
};
export const STATUS_IDS = Object.keys(STATUS);
const BY_TYPE = Object.fromEntries(STATUS_IDS.map((id) => [STATUS[id].type, id]));
const ENDS = { chill: 'burn', burn: 'chill' }; // cold puts out a fire, and a fire thaws
export const statusIcon = (id) => DMG_TYPE_META[STATUS[id].type].icon;

export const has = (who, id) => (who.fx?.[id]?.rem || 0) > 0;
export const afflicted = (who) => STATUS_IDS.filter((id) => has(who, id));

// `dmg` of a type got through to `who`. Returns the effect if it has newly taken hold, or ''
export function inflict(who, type, dmg) {
  const id = BY_TYPE[type];
  if (!id || !(dmg > 0)) return '';
  const s = STATUS[id], fx = (who.fx ||= {}), was = fx[id];
  if (s.rest && was && (was.rem > 0 || was.rest > 0)) return '';
  const fresh = !has(who, id);
  fx[id] = { rem: s.dur, pool: (fresh ? 0 : was.pool) + dmg * (s.dot || 0), rest: s.rest || 0 };
  delete fx[ENDS[id]];
  return fresh ? id : '';
}

// Time passes: returns the damage done by what burns, poisons and bleeds
export function tickStatus(who, dt) {
  let dmg = 0;
  for (const id in who.fx) {
    const e = who.fx[id];
    if (e.rem > 0) {
      const d = e.pool * Math.min(1, dt / e.rem);
      e.pool -= d; dmg += d; e.rem = Math.max(0, e.rem - dt);
    } else e.rest -= dt;
    if (e.rem <= 0 && e.rest <= 0) delete who.fx[id];
  }
  return dmg;
}

// How fast it moves and acts, 1 being as ever; and what it takes of any damage
export const paceOf = (who) => Math.min(1, ...afflicted(who).map((id) => STATUS[id].pace ?? 1));
export const vulnOf = (who) => 1 + (has(who, 'corrode') ? STATUS.corrode.vuln : 0);
export const cure = (who, ids) => (ids || []).filter((id) => { const had = has(who, id); if (had) delete who.fx[id]; return had; });
export const statusText = (who) => afflicted(who).map((id) => `${statusIcon(id)} ${STATUS[id].label}`).join(' · ');

// A hit on a creature or a nest, with what it leaves behind. A nest is no living thing: nothing takes hold of it
export function strike(node, amount, type) {
  node.lastBlow = type; const hit = resolveHit(node.kind, amount * vulnOf(node) * (node.guard ?? 1) * (node.veil ?? 1) * (node.reel > 0 ? GUARD.hurt : 1), type); // guard, veil: a shield in the way, locked armour, or the field of a capital's reactor (conquest.js)
  const began = node.type === 'spawner' ? '' : inflict(node, type, hit.dmg);
  const stops = node.type === 'spawner' ? ((node.guard ?? 1) < 1 ? ' · 🛡️ Its warden guards it: bring that down first' : '') : node.special === 'charges' && node.bare > 0 ? ' · 🔥 Its firebox is open!' : node.special === 'shade' || node.mobId === 'gate_lord' ? ((node.guard ?? 1) < 1 ? ' · 🌑 The dark takes the blow' : '') : node.braced > 0 ? ' · 🛡️ Braced: wait a moment' : node.under ? ' · 🌱 It is under the ground' : node.sung ? ' · 🎵 The song holds it up' : node.mobId === 'hollow_elder' && node.locked ? ' · 🌳 The roots mend him' : (node.veil ?? 1) < 0.99 ? ' · ⚡ Shielded by the reactor' : (node.guard ?? 1) < 0.1 ? ' · 🔒 His armour is locked' : (node.guard ?? 1) < 1 ? ' · 🛡️ On the shield' : '';
  return { ...hit, note: stops + (began ? ` · ${statusIcon(began)} ${STATUS[began].label}!` : '') };
}
