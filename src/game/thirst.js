// ============================================================================
// thirst: how long water lasts you, what quenches it, and what going without does
// ============================================================================
import { clamp, max } from '../engine/math.js';

// as FED in hunger.js, but sooner felt. sip: seconds a mouthful from a flask is worth; gulp: a drink at the water's edge
export const WET = { full: 480, low: 75, start: 300, respawn: 240, grace: 45, hurt: 0.6, floor: 0.2, sip: 90, gulp: 240 };

// seconds of water in what you eat and drink. Anything not listed is dry
export const JUICE = {
  coconut: 150, prickly_pear: 100, orange: 80, papaya: 80, mango: 60, peach: 60, pomegranate: 60, plum: 45, apple: 45, apricot: 40, cherry: 40, berries: 30, frostroot: 20,
  meal_broth: 150, meal_chowder: 100, meal_stew: 90, meal_cactus: 70, meal_glow: 60, meal_mango: 50, meal_orchard: 40, meal_banquet: 120, meal_warfeast: 60,
  drink_tea: 240, drink_press: 240, drink_infuse: 280, drink_marrow: 240, drink_consomme: 360,
  mana_elixir: 40, pot_fury: 40, pot_aether: 40, pot_ironbark: 40, ward_potion: 40,
};
const JUICY = 40; // enough water in it to be worth eating for that alone

// what to eat out of a pack for its water: the least filling thing that is juicy enough and not put by, or null
export function juiciest(bag, saved, meals) {
  let best = null; const worth = (id) => JUICE[id] / (meals[id] + 30);
  for (const id in JUICE) if (JUICE[id] >= JUICY && meals[id] && meals[id] <= 120 && bag[id] > 0 && !saved.includes(id) && (!best || worth(id) > worth(best))) best = id;
  return best;
}

// time passes: returns 'thirsty' or 'parched' at the moment it begins, else null. heat: 0..1, how hot the place is
export function tickThirst(s, dt, working, heat = 0) {
  const was = s.wet;
  s.wet = max(0, s.wet - dt * (working ? 1.6 : 1) * (1 + 0.6 * heat));
  if (s.wet > 0) { s.parch = 0; return was > WET.low && s.wet <= WET.low ? 'thirsty' : null; }
  s.parch += dt;
  const least = s.maxHealth * WET.floor;
  if (s.parch > WET.grace && s.health > least) s.health = max(least, s.health - WET.hurt * dt);
  return was > 0 ? 'parched' : null;
}

export function cleanThirst(s, data) {
  s.wet = Number.isFinite(data.wet) ? clamp(data.wet, 0, WET.full) : WET.full;
  s.parch = Number.isFinite(data.parch) ? max(0, data.parch) : 0;
}
