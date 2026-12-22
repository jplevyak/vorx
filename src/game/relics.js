// ============================================================================
// What the unique relics, and the weapons that heal, do on striking a living thing
// ============================================================================
import { strike } from './status.js';

export const SHOCK_R = 6, SHOCK_SHARE = 0.45, FLARE = 55;

// Returns hit(def, node, dmg, s, near): `dmg` got through to `node` (an animal, an enemy or a nest); s: the player's state;
// near(r): the other creatures within r of it, each with `hurt(amount)`. Gives back the damage in all, and what to say of it.
// A nest has no life or spirit to drain
export function createRelics(rnd = Math.random) {
  let combo = 0;
  return (def, node, dmg, s, near) => {
    let note = '';
    const alive = node.type !== 'spawner' && dmg > 0;
    const heal = (n) => { s.health = Math.min(s.maxHealth, s.health + n); };
    if (def.special === 'silent_crit' && rnd() < 0.35) { dmg *= 2; note = ' · 🌙 CRIT 2×!'; }
    else if (def.special === 'solar_flare') {
      combo = (combo + 1) % 3;
      if (combo === 0) {
        const more = strike(node, FLARE, 'arcane').dmg;
        dmg += more; s.stamina = Math.min(s.maxStamina, s.stamina + 15); note = ` · ☀️ SOLAR FLARE +${more}!`;
      }
    } else if (def.special === 'soul_leech' && alive) {
      const n = Math.max(1, Math.round(dmg * 0.2)); heal(n); note = ` · 🩸 +${n} HP`;
    } else if (def.special === 'verdant_drain' && alive) {
      s.mana = Math.min(s.maxMana, s.mana + 18); heal(8); note = ' · 🌿 +18 MP +8 HP';
    } else if (def.special === 'shockwave') {
      const all = near(SHOCK_R); for (const o of all) o.hurt(SHOCK_SHARE);
      if (all.length) note = ` · ⚡ SHOCKWAVE (${all.length} hit)`;
    }
    if (def.healOnHit && alive) { heal(def.healOnHit); note += ` · +${def.healOnHit} HP`; }
    return { dmg, note };
  };
}
