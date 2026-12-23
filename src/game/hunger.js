// ============================================================================
// hunger: how long food keeps you going, what is eaten by itself, and what going without does
// ============================================================================
import { clamp, max } from '../engine/math.js';

// full: seconds on a full bar; most: as much as can be eaten ahead; low: hungry, and the moment food is eaten by itself;
// grace: seconds with nothing left before it hurts; floor: share of health that hunger alone never takes
export const FED = { full: 600, most: 1050, low: 90, start: 300, respawn: 300, grace: 60, hurt: 0.5, floor: 0.2 };

// seconds each food keeps you going. Anything not listed (drinks, potions, poultices) fills nobody and is never eaten by itself
export const MEALS = {
  raw_meat: 60, raw_fish: 60, raw_crab: 60, raw_lobster: 60, raw_octopus: 60, raw_cuttlefish: 60, berries: 90, coconut: 120,
  frostroot: 90, prickly_pear: 90, ember_pepper: 60, glowcap: 60,
  // fruit tides you over; nuts last longer
  mango: 90, papaya: 105, macadamia: 150, orange: 80, pomegranate: 85, almond: 140, apricot: 75, apple: 90, plum: 80, cherry: 60, peach: 85, walnut: 150, hazelnut: 140, chestnut: 120,
  cooked_meat: 240, cooked_fish: 240, cooked_crab: 240, cooked_lobster: 240, cooked_octopus: 240, cooked_cuttlefish: 240,
  meal_skewer: 360, meal_broth: 360, meal_chowder: 360,
  meal_frost: 360, meal_cactus: 360, meal_ember: 360, meal_glow: 360,
  meal_mango: 360, meal_orchard: 360,
  meal_stew: 600, meal_roast: 600, meal_chestnut: 600,
  meal_warfeast: 960, meal_banquet: 960,
};

// the best food in a bag that has not been put by, or null
export function bestFood(bag, saved, items) {
  const worth = (id) => MEALS[id] * 1000 + (items[id].buff?.maxHp || 0);
  let best = null;
  for (const id in MEALS) if (bag[id] > 0 && !saved.includes(id) && (!best || worth(id) > worth(best))) best = id;
  return best;
}

// time passes: returns 'hungry' or 'starving' at the moment it begins, else null
export function tickHunger(s, dt, working) {
  const was = s.fed;
  s.fed = max(0, s.fed - dt * (working ? 1.5 : 1));
  if (s.fed > 0) { s.starve = 0; return was > FED.low && s.fed <= FED.low ? 'hungry' : null; }
  s.starve += dt;
  const least = s.maxHealth * FED.floor;
  if (s.starve > FED.grace && s.health > least) s.health = max(least, s.health - FED.hurt * dt);
  return was > 0 ? 'starving' : null;
}

export function cleanHunger(s, data) {
  s.fed = Number.isFinite(data.fed) ? clamp(data.fed, 0, FED.most) : FED.full;
  s.starve = Number.isFinite(data.starve) ? max(0, data.starve) : 0;
  s.savedFood = Array.isArray(data.savedFood) ? data.savedFood.filter((id) => Object.hasOwn(MEALS, id)) : [];
}
