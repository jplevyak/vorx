// ============================================================================
// Weapon oils: for a while, what you strike with in the hand does some harm of another kind as well
// ============================================================================
import { DMG_TYPE_META } from './damage.js';
import { strike } from './status.js';

export const OIL_SHARE = 0.3; // of the weapon's own blow, before what the creature makes of either kind

// It keeps to whatever you strike with, not to one blade. Shots carry the harm of their ammunition, and staffs and bare hands take none
export const takesOil = (def) => def?.kind === 'tool' && !def.ammoType && def.id !== 'hands' && def.wclass !== 'bucket';

// A blow of `amount` with `def` on an animal, an enemy or a nest: what the oil adds, and what to say of it
export function oilHit(oil, def, node, amount) {
  if (!oil || !takesOil(def)) return { dmg: 0, note: '' };
  const m = DMG_TYPE_META[oil.type], h = strike(node, amount * OIL_SHARE, oil.type);
  return { dmg: h.dmg, note: h.mult <= 0 ? ` · ${m.icon} no effect` : ` · ${m.icon} +${h.dmg}${h.note}` };
}

// The oil from a save, or null
export function cleanOil(o, items) {
  const def = items[o?.id], rem = Number(o?.rem);
  return def?.kind === 'oil' && rem > 0 ? { id: def.id, type: def.oil, rem: Math.min(rem, def.oilDur) } : null;
}
