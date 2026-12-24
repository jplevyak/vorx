// ============================================================================
// How each enemy spends its time, and how it hunts, apart from what it fights with (its role)
// ============================================================================
import { TAU, cos, hypot, max, min, sin } from '../engine/math.js';

export const STYLE = {
  rivet_hound: 'pack', bramble_lynx: 'pack', ash_hound: 'pack', alpha_wolf: 'pack',
  scout_skimmer: 'pack', ash_stalker: 'stalker', glass_mantis: 'stalker', sand_viper: 'buried', moss_adder: 'buried', mortar_crab: 'buried',
  sniper_node: 'skirmisher', hex_lantern: 'skirmisher', spore_spitter: 'skirmisher', arc_welder: 'skirmisher', goblin_slinger: 'skirmisher',
  crag_griffin: 'territorial', mirror_strider: 'territorial', cinder_cobra: 'territorial', moss_stag: 'territorial',
  heavy_loader: 'guard', prism_sentinel: 'guard', obsidian_golem: 'guard', briar_warden: 'guard',
  siege_walker: 'roamer', scrap_hulk: 'roamer', dread_scorpion: 'roamer', void_reaver: 'roamer', giant_basilisk: 'roamer', ash_wyvern: 'roamer',
};
// those that come with two lesser ones of their kind
export const FOLLOWERS = { ash_hound: { name: 'Ash-Hound', drops: { hide: 1, raw_meat: 1 } }, alpha_wolf: { name: 'Timber Wolf', drops: { hide: 1, raw_meat: 1 } } };
export const LESSER = { n: 2, hp: 0.45, dmg: 0.6, scale: 0.82 };

// Only those out in the open, or of a nest: a raid, a dungeon and a capital have their own ways
export const styleOf = (m) => (m.raid || m.apart || m.raised || (m.spawnerId && !/^(spw|sol):/.test(m.spawnerId)) ? null : m.clutch ? 'swarm' : STYLE[m.mobId] || null);

export const GUARD = { sees: 0.55, leash: 26, far: 45, sore: 6, wakes: 8, mends: 0.05 }; // sees: of the usual range; leash: m from its post, or far while it is sore from a blow; wakes: this near, it turns on you even going home, if it is not far to go; mends: of its health a second
export const ROAM = { least: 15, most: 45, pace: 0.4 };

// A guard's mind, each step: whether it is after you, and whether it is on its way home
export function stepGuard(m, dt, dYou) {
  m.post ||= [m.x, m.z];
  if (m.wasHp !== undefined && m.hp < m.wasHp - 0.5 && !(m.maulT > 0)) { // your blow, not a rival's
    m.sore = GUARD.sore; m.homing = false;
  }
  m.sore = max(0, (m.sore || 0) - dt); const off = hypot(m.x - m.post[0], m.z - m.post[1]);
  if ((m.aggro || m.foe) && off > (m.sore > 0 ? GUARD.far : GUARD.leash)) { m.aggro = false; m.homing = true; }
  if (m.homing && (off < 1.5 || (dYou < GUARD.wakes && off < GUARD.leash - 6))) m.homing = false;
  if (m.homing && m.foe && hypot(m.foe.x - m.x, m.foe.z - m.z) > 4) m.foe = null; // nor is it drawn off by others
  if (!m.aggro && !(m.sore > 0) && !(m.maulT > 0)) m.hp = min(m.maxHp, m.hp + m.maxHp * GUARD.mends * dt);
  m.wasHp = m.hp;
}
// Where one that is after nobody walks to: [x, z, speed], or null to stand. dry(x, z): ground for it
export function stroll(m, style, dt, dry, rnd = Math.random) {
  m.post ||= [m.x, m.z];
  if (style === 'guard' || style === 'territorial') return hypot(m.x - m.post[0], m.z - m.post[1]) > 1.2 ? [m.post[0], m.post[1], 0.7] : null;
  if (style !== 'roamer') return null;
  if (m.rest > 0) { m.rest -= dt; return null; }
  const w = m.way;
  if (w) {
    const d = hypot(w[0] - m.x, w[1] - m.z); w[2] += dt; if (d < w[3] - 0.3) { w[3] = d; w[2] = 0; } // w: x, z, seconds without coming nearer, the nearest yet
    if (d > 1.5 && w[2] < 1.5) return [w[0], w[1], ROAM.pace];
    m.way = null; m.rest = w[2] < 1.5 ? 1.5 + rnd() * 4 : 0.2; return null;
  }
  for (let k = 0; k < 6; k++) { const a = rnd() * TAU, r = ROAM.least + rnd() * (ROAM.most - ROAM.least), x = m.post[0] + cos(a) * r, z = m.post[1] + sin(a) * r; if (dry(x, z)) { m.way = [x, z, 0, 1e9]; break; } }
  return null;
}
