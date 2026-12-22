// ============================================================================
// carriers: a food bag, a flask and a medicine kit, each worn in a slot of its own and used by itself when needed
// ============================================================================
// An item with `carrier` is one: slots (kinds of thing it holds), stack (of each), sips (of water), boost (it keeps a bonus
// going from what is in it), drip (seconds in which it gathers a sip by itself). Medicine kits go by the path: a magic one
// takes no tech and the other way round
import { ITEMS } from './items.js';
import { MEALS } from './hunger.js';

export const CARRY = {
  food: { name: 'Food Bag', icon: '🧺', holds: 'food', empty: 'Weave a Foraging Pouch by hand' },
  drink: { name: 'Water Bottle', icon: '💧', holds: 'drinks', empty: 'Make a Coconut Flask by hand' },
  kit: { name: 'Medicine', icon: '⚕️', holds: 'medicine', empty: 'Make a Salve Pouch (magic) or a First-Aid Tin (tech) at a workbench' },
};
// when a kit is used by itself: share of health or mana it has to fall below, and seconds between uses
export const KIT = { health: 0.45, mana: 0.2, boost: 0.8, every: 8, wound: 8 }; // wound: damage still to come from poison and the like that is worth a remedy

// does this kind of thing go in that carrier?
export function fits(def, bag) {
  if (!def || !bag || def.kind !== 'food') return false;
  if (bag.carrier === 'food') return MEALS[def.id] > 0;
  if (bag.carrier === 'drink') return def.buffSlot === 'drink';
  return def.med === true && (def.axis === 'neutral' || bag.axis === 'neutral' || def.axis === bag.axis);
}
export const emptyCarry = () => ({ food: null, drink: null, kit: null });
export const room = (worn, id) => {
  const bag = ITEMS[worn.id], n = worn.items[id] || 0;
  return n || Object.keys(worn.items).length < bag.slots ? bag.stack - n : 0;
};

// the best medicine in a kit for one of 'healHp' or 'healMp': the smallest that makes good what is missing, or else the biggest
export function remedy(worn, key, missing) {
  let best = null;
  for (const id in worn.items) {
    const v = ITEMS[id][key] || 0, b = best ? ITEMS[best][key] : 0; if (v < 20) continue;
    if (!best || (b < missing ? v > b : v >= missing && v < b)) best = id;
  }
  return best;
}
// something in a carrier with a bonus for a slot that has none: the longest lasting
export const booster = (worn, slot, saved = []) => Object.keys(worn.items).filter((id) => ITEMS[id].buffSlot === slot && !saved.includes(id)).sort((a, b) => (ITEMS[b].buffDur || 0) - (ITEMS[a].buffDur || 0))[0] || null;

export function cleanCarry(data) {
  const out = emptyCarry();
  for (const k in out) {
    const d = data?.[k], bag = d && ITEMS[d.id]; if (bag?.carrier !== k) continue;
    const w = out[k] = { id: d.id, items: {} };
    if (bag.sips) w.water = Math.min(bag.sips, Math.max(0, d.water | 0));
    for (const [id, n] of Object.entries(d.items || {})) if (fits(ITEMS[id], bag) && n > 0) { const r = Math.min(n | 0, room(w, id)); if (r > 0) w.items[id] = r; }
  }
  return out;
}
