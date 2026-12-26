// ============================================================================
// Destroyable Spawner Structures, Group Mob Subtypes, Solitary Giants & Elites
// ============================================================================

import { RING_R, ringMid } from '../world/rings.js';

// How much of what is dangerous there is, by how far out you are: little where you first come ashore, more across the first ring, and the most in the third.
// Of each: where the first ring begins, where it ends, and at the middle of the second and the third; beyond that as there. war: how much more in the war zones between two peoples
export const MENACE = { packs: [0.1, 0.3, 0.45, 0.65], nests: [0.35, 0.7, 0.9, 1], lone: [0.35, 0.7, 0.9, 1], cats: [0.35, 0.8, 1, 1], war: 1.25 };
const AT = [RING_R[0], RING_R[1], ringMid(2), ringMid(3)];
export function menace(what, card) {
  const m = MENACE[what]; let v = m[3]; if (card.dist <= AT[0]) v = m[0]; else for (let i = 1; i < 4; i++) if (card.dist < AT[i]) { v = m[i - 1] + (m[i] - m[i - 1]) * (card.dist - AT[i - 1]) / (AT[i] - AT[i - 1]); break; }
  return Math.min(1, v * (card.dominant === 'warzone' ? MENACE.war : 1));
}

// later: who joins them from the second ring on, and from the third. rich: what more there is in one of the third
export const SPAWNER_DEFS = [
  {
    kind: 0, id: 'junk_totem', name: 'Junk Totem', icon: '💀',
    mat: 15, seed: 0.42, hp: 180, weakTo: 'slash', fam: 'plant', maxActive: 3, interval: 19,
    subtypes: ['goblin_grunt', 'goblin_grunt', 'goblin_slinger', 'goblin_brute'],
    drops: { wood: 6, ore_copper: 3, bone: 4, sinew: 3 },
  },
  {
    kind: 1, id: 'rift_brazier', name: 'Summoning Brazier', icon: '🔥',
    mat: 17, seed: 0.42, hp: 240, weakTo: 'blunt', fam: 'ember', maxActive: 3, interval: 20,
    subtypes: ['cinder_imp', 'cinder_imp', 'ash_stalker', 'brimstone_shaman'], later: { 2: ['hex_lantern'], 3: ['void_reaver', 'grave_caller'] }, rich: { obsidian: 5, mana_core: 1 },
    drops: { void_salt: 3, mana_shard: 5, stone_brick: 3 },
  },
  {
    kind: 2, id: 'thorn_mound', name: 'Thorn Mound', icon: '🌿',
    mat: 17, seed: 0.88, hp: 220, weakTo: 'slash', fam: 'plant', maxActive: 3, interval: 20,
    subtypes: ['rootling', 'rootling', 'spore_spitter', 'briar_brute'], later: { 2: ['bramble_lynx'], 3: ['choir_bloom', 'burst_pod'] }, rich: { spirit_dew: 3, root_heart: 1 },
    drops: { spirit_dew: 3, resin: 4, wood: 6, fiber: 6 },
  },
  {
    kind: 3, id: 'auto_hatch', name: 'Automaton Hatch', icon: '⚙️',
    mat: 18, seed: 0.42, hp: 340, weakTo: 'blunt', fam: 'construct', maxActive: 3, interval: 22,
    subtypes: ['rivet_hound', 'scrap_jack', 'heavy_loader'], later: { 2: ['arc_welder', 'mortar_crab'], 3: ['fission_husk', 'boiler_ram'] }, rich: { ore_tungsten: 4, uranium_rod: 1 },
    drops: { steel_plate: 3, coal: 5, copper_wire: 3 },
  },
  {
    kind: 4, id: 'drone_pod', name: 'Drone Relay Pod', icon: '🛸',
    mat: 18, seed: 0.88, hp: 320, weakTo: 'blunt', fam: 'drone', maxActive: 3, interval: 22,
    subtypes: ['scout_skimmer', 'aegis_drone', 'sniper_node'], later: { 2: ['glass_mantis'], 3: ['corona_drone', 'beam_lancer'] }, rich: { prism_panel: 2, optic_chip: 2 },
    drops: { silicon: 4, optic_chip: 2, copper_wire: 3 },
  },
  {
    kind: 5, id: 'brood_hive', name: 'Chitin Brood Hive', icon: '🦂',
    mat: 15, seed: 0.25, hp: 230, weakTo: 'blunt', fam: 'insect', maxActive: 3, interval: 19,
    subtypes: ['acid_beetle', 'swarm_wasp', 'horned_scarab'], rich: { hide: 4, mana_shard: 4 },
    drops: { hide: 4, sinew: 3, resin: 4, bone: 3 },
  },
];

// who comes out of a nest in this ring; the last of them leads
export const nestlings = (def, ring = 1) => [...def.subtypes.slice(0, -1), ...[2, 3].flatMap((r) => (ring >= r && def.later?.[r]) || []), def.subtypes[def.subtypes.length - 1]];

// fam: whose resistances it has (damage.js), with its own in res; atk: the type it strikes with; bolt: of what it throws, if that differs
export const MOB_DEFS = {
  // Group 1 — Scrap-Goblins (Junk Totem)
  goblin_grunt:     { name: 'Scrap-Goblin',      role: 'melee',    mesh: 'goblin', mat: 6,  seed: 0.35, scale: 0.88, hp: 48,  dmg: 9,  speed: 6.4, atkRange: 2.3, aggroR: 28, cd: 1.3, weakTo: 'slash', fam: 'humanoid', atk: 'slash',  drops: { bone: 1, sinew: 1, ore_copper: 1 } },
  goblin_slinger:   { name: 'Goblin Slinger',    role: 'ranged',   mesh: 'slinger', mat: 6,  seed: 0.65, scale: 0.82, hp: 38,  dmg: 8,  speed: 5.8, atkRange: 17,  aggroR: 32, cd: 2.2, weakTo: 'pierce', fam: 'humanoid', atk: 'blunt', drops: { stone: 2, sinew: 1, fiber: 2 } },
  goblin_brute:     { name: 'Scrap-Brute',       role: 'brute',    mesh: 'brute',  mat: 15, seed: 0.42, scale: 0.72, hp: 115, dmg: 17, speed: 4.5, atkRange: 2.8, aggroR: 26, cd: 1.9, weakTo: 'slash', fam: 'humanoid', atk: 'blunt',  drops: { ore_copper: 2, hide: 2, bone: 2 } },

  // Group 2 — Cinder-Imps (Summoning Brazier · West)
  cinder_imp:       { name: 'Cinder-Imp',        role: 'ranged',   mesh: 'cinder',    mat: 17, seed: 0.42, scale: 0.95, hp: 52,  dmg: 11, speed: 6.2, atkRange: 18,  aggroR: 32, cd: 2.1, weakTo: 'pierce', fam: 'ember', atk: 'fire', hoverY: 1.3, drops: { mana_shard: 1, void_salt: 1 } },
  ash_stalker:      { name: 'Ash-Stalker',       role: 'melee',    mesh: 'stalker', mat: 17, seed: 0.42, scale: 1.02, hp: 72,  dmg: 14, speed: 7.0, atkRange: 2.5, aggroR: 30, cd: 1.2, weakTo: 'blunt', fam: 'ember', atk: 'slash',  drops: { void_salt: 1, bone: 2 } },
  brimstone_shaman: { name: 'Brimstone Shaman',  role: 'healer',   mesh: 'shaman',    mat: 17, seed: 0.20, scale: 1.22, hp: 85,  dmg: 12, speed: 5.0, atkRange: 16,  aggroR: 32, cd: 2.8, weakTo: 'pierce', fam: 'ember', atk: 'fire', hoverY: 1.6, drops: { mana_shard: 2, void_salt: 2 } },

  // Group 3 — Briar-Kin (Thorn Mound · East)
  rootling:         { name: 'Rootling',          role: 'melee',    mesh: 'rootling', mat: 17, seed: 0.88, scale: 0.84, hp: 50,  dmg: 10, speed: 6.6, atkRange: 2.3, aggroR: 28, cd: 1.2, weakTo: 'slash', fam: 'plant', atk: 'slash',  drops: { wood: 2, resin: 1, fiber: 2 } },
  spore_spitter:    { name: 'Spore-Spitter',     role: 'ranged',   mesh: 'spitter', mat: 17, seed: 0.88, scale: 0.92, hp: 56,  dmg: 10, speed: 5.2, atkRange: 18,  aggroR: 30, cd: 2.3, weakTo: 'slash', fam: 'plant', atk: 'poison',  drops: { spirit_dew: 1, resin: 2 } },
  briar_brute:      { name: 'Briar-Brute',       role: 'brute',    mesh: 'briar',  mat: 17, seed: 0.88, scale: 0.88, hp: 145, dmg: 18, speed: 4.4, atkRange: 3.0, aggroR: 26, cd: 1.9, weakTo: 'slash', fam: 'plant', atk: 'pierce',  drops: { wood: 4, spirit_dew: 2, resin: 2 } },

  // Group 4 — Iron Scrap-Jacks (Automaton Hatch · North)
  rivet_hound:      { name: 'Rivet-Hound',       role: 'melee',    mesh: 'rivet', mat: 18, seed: 0.42, scale: 0.96, hp: 90,  dmg: 16, speed: 7.4, atkRange: 2.5, aggroR: 32, cd: 1.1, weakTo: 'blunt', fam: 'construct', atk: 'pierce',  drops: { coal: 2, ore_copper: 2 } },
  scrap_jack:       { name: 'Scrap-Jack',        role: 'melee',    mesh: 'jack', mat: 18, seed: 0.42, scale: 0.78, hp: 135, dmg: 20, speed: 5.5, atkRange: 2.8, aggroR: 30, cd: 1.5, weakTo: 'blunt', fam: 'construct', atk: 'slash',  drops: { steel_plate: 1, coal: 2 } },
  heavy_loader:     { name: 'Heavy Loader',      role: 'brute',    mesh: 'loader', mat: 18, seed: 0.42, scale: 1.05, hp: 220, dmg: 28, speed: 4.0, atkRange: 3.3, aggroR: 28, cd: 2.2, weakTo: 'blunt', fam: 'construct', atk: 'blunt',  drops: { steel_plate: 2, copper_wire: 2 } },

  // Group 5 — Solaris Drones (Drone Relay Pod · South)
  scout_skimmer:    { name: 'Scout-Skimmer',     role: 'ranged',   mesh: 'skimmer',  mat: 18, seed: 0.88, scale: 0.95, hp: 78,  dmg: 14, speed: 7.2, atkRange: 20,  aggroR: 34, cd: 1.8, weakTo: 'blunt', fam: 'drone', atk: 'electric',  hoverY: 2.0, drops: { silicon: 2, copper_wire: 1 } },
  aegis_drone:      { name: 'Aegis-Drone',       role: 'healer',   mesh: 'aegis',  mat: 18, seed: 0.88, scale: 1.15, hp: 120, dmg: 12, speed: 5.6, atkRange: 18,  aggroR: 32, cd: 2.6, weakTo: 'blunt', fam: 'drone', atk: 'electric',  hoverY: 2.2, drops: { silicon: 2, optic_chip: 1 } },
  sniper_node:      { name: 'Sniper-Node',       role: 'ranged',   mesh: 'node',  mat: 18, seed: 0.88, scale: 1.05, hp: 92,  dmg: 24, speed: 5.0, atkRange: 28,  aggroR: 38, cd: 2.7, weakTo: 'pierce', fam: 'drone', atk: 'ballistic', hoverY: 2.6, drops: { optic_chip: 1, silicon: 3 } },

  // Those of the outer rings, out of the same nests (`later`)
  arc_welder:       { name: 'Arc-Welder',        role: 'healer',   mesh: 'welder',  mat: 18, seed: 0.42, scale: 0.95, hp: 130, dmg: 15, speed: 5.0, atkRange: 14,  aggroR: 30, cd: 2.6, weakTo: 'pierce', fam: 'construct', atk: 'electric', res: { electric: 0.6 }, drops: { steel_plate: 1, copper_wire: 3 } },
  mortar_crab:      { name: 'Mortar-Crab',       role: 'ranged',   mesh: 'mortar',  mat: 18, seed: 0.42, scale: 1.00, hp: 150, dmg: 22, speed: 3.8, atkRange: 26,  aggroR: 36, cd: 3.0, weakTo: 'blunt', fam: 'construct', atk: 'ballistic', drops: { steel_plate: 1, iron_fitting: 2, coal: 2 } },
  fission_husk:     { name: 'Fission Husk',      role: 'brute',    mesh: 'husk',    mat: 18, seed: 0.42, scale: 1.05, hp: 250, dmg: 29, speed: 4.8, atkRange: 3.0, aggroR: 30, cd: 1.9, weakTo: 'blunt', fam: 'construct', atk: 'fire', res: { fire: 0.3 }, drops: { ore_tungsten: 1, steel_plate: 1, coal: 3 } },
  glass_mantis:     { name: 'Glass Mantis',      role: 'melee',    mesh: 'mantis',  mat: 18, seed: 0.88, scale: 1.05, hp: 105, dmg: 19, speed: 7.6, atkRange: 2.7, aggroR: 32, cd: 1.2, weakTo: 'blunt', fam: 'drone', atk: 'slash', drops: { silicon: 3, glass: 2 } },
  corona_drone:     { name: 'Corona Drone',      role: 'ranged',   mesh: 'corona',  mat: 18, seed: 0.88, scale: 1.10, hp: 130, dmg: 21, speed: 6.2, atkRange: 24,  aggroR: 36, cd: 2.2, weakTo: 'pierce', fam: 'drone', atk: 'holy', res: { holy: 0.4, dark: 1.3 }, hoverY: 2.2, drops: { optic_chip: 1, silicon: 3, prism_panel: 1 } },
  hex_lantern:      { name: 'Hex-Lantern',       role: 'ranged',   mesh: 'lantern', mat: 17, seed: 0.42, scale: 1.05, hp: 95,  dmg: 16, speed: 5.8, atkRange: 20,  aggroR: 32, cd: 2.0, weakTo: 'blunt', fam: 'shadow', atk: 'arcane', res: { arcane: 0.5 }, hoverY: 1.2, drops: { void_salt: 2, mana_shard: 2, blood_quartz: 1 } },
  void_reaver:      { name: 'Void-Reaver',       role: 'melee',    mesh: 'reaver',  mat: 17, seed: 0.42, scale: 1.05, hp: 170, dmg: 26, speed: 6.2, atkRange: 3.1, aggroR: 32, cd: 1.6, weakTo: 'slash', fam: 'shadow', atk: 'dark', drops: { void_salt: 3, mana_shard: 3, obsidian: 1 } },
  bramble_lynx:     { name: 'Bramble-Lynx',      role: 'melee',    mesh: 'lynx',    mat: 17, seed: 0.88, scale: 1.05, hp: 95,  dmg: 16, speed: 8.0, atkRange: 2.5, aggroR: 32, cd: 1.1, weakTo: 'slash', fam: 'plant', atk: 'bleed', drops: { resin: 2, hide: 1, fiber: 3 } },
  choir_bloom:      { name: 'Choir-Bloom',       role: 'healer',   mesh: 'choir',   mat: 17, seed: 0.88, scale: 1.10, hp: 150, dmg: 15, speed: 4.4, atkRange: 17,  aggroR: 30, cd: 2.6, weakTo: 'slash', fam: 'plant', atk: 'poison', drops: { spirit_dew: 3, resin: 3 } },

  // the third ring's own, with a trick each (foes.js)
  boiler_ram:       { name: 'Boiler-Ram',        role: 'brute',    special: 'charges', mesh: 'ram',    mat: 18, seed: 0.42, scale: 1.10, hp: 230, dmg: 27, speed: 4.6, atkRange: 2.9, aggroR: 34, cd: 2.0, weakTo: 'blunt', fam: 'construct', atk: 'blunt', drops: { steel_plate: 2, ore_tungsten: 1, coal: 3 } },
  beam_lancer:      { name: 'Beam-Lancer',       role: 'ranged',   special: 'ray',     mesh: 'lancer', mat: 18, seed: 0.88, scale: 1.10, hp: 125, dmg: 27, speed: 4.8, atkRange: 30,  aggroR: 38, cd: 2.4, weakTo: 'blunt', fam: 'drone', atk: 'fire', drops: { optic_chip: 1, prism_panel: 1, silicon: 2 } },
  grave_caller:     { name: 'Grave-Caller',      role: 'ranged',   special: 'raises',  mesh: 'caller', mat: 17, seed: 0.42, scale: 1.08, hp: 140, dmg: 18, speed: 4.6, atkRange: 18,  aggroR: 32, cd: 2.6, weakTo: 'holy', fam: 'shadow', atk: 'dark', drops: { void_salt: 3, bone: 3, mana_shard: 2 } },
  burst_pod:        { name: 'Burst-Pod',         role: 'melee',    special: 'bursts',  mesh: 'pod',    mat: 17, seed: 0.88, scale: 1.00, hp: 60,  dmg: 30, speed: 6.4, atkRange: 2.4, aggroR: 30, cd: 1.5, weakTo: 'pierce', fam: 'plant', atk: 'poison', drops: { resin: 2, fiber: 3, spirit_dew: 1 } },

  // small ones that come only in swarms (swarm.js)
  scrap_mite:       { name: 'Scrap-Mite',        role: 'melee',    mesh: 'mortar',  mat: 18, seed: 0.42, scale: 0.36, hp: 20,  dmg: 4,  speed: 6.8, atkRange: 1.6, aggroR: 32, cd: 1.3, weakTo: 'electric', fam: 'construct', atk: 'pierce', drops: { iron_fitting: 1 } },

  // Ring 1 Solitary Roamers (Sub-Biome-Specific Predators & Guardians)
  scrap_hulk:       { name: 'Ironhide Scrap-Hulk', role: 'solitary', mesh: 'hulk',   mat: 18, seed: 0.42, scale: 1.15, hp: 165, dmg: 19, speed: 5.6, atkRange: 3.1, aggroR: 30, cd: 1.8, weakTo: 'pierce', fam: 'construct', atk: 'blunt', drops: { coal: 3, ore_copper: 3, hide: 2, bone: 2 } },
  mirror_strider:   { name: 'Mirror-Strider',      role: 'ranged',   mesh: 'strider', mat: 18, seed: 0.88, scale: 1.12, hp: 140, dmg: 17, speed: 6.2, atkRange: 22,  aggroR: 34, cd: 2.0, weakTo: 'blunt', fam: 'drone', atk: 'electric',  drops: { silicon: 3, copper_wire: 2, sinew: 2 } },
  ash_hound:        { name: 'Ash-Hound Alpha',     role: 'solitary', mesh: 'hound',   mat: 17, seed: 0.42, scale: 1.05, hp: 145, dmg: 18, speed: 7.2, atkRange: 2.8, aggroR: 32, cd: 1.4, weakTo: 'pierce', fam: 'ember', atk: 'fire', drops: { void_salt: 2, hide: 2, raw_meat: 2 } },
  moss_stag:        { name: 'Moss-Stag Guardian',  role: 'solitary', mesh: 'stag',   mat: 17, seed: 0.88, scale: 1.20, hp: 175, dmg: 20, speed: 6.0, atkRange: 3.2, aggroR: 28, cd: 1.7, weakTo: 'slash', fam: 'beast', atk: 'pierce', res: { holy: 0.7, dark: 1.2 },  drops: { spirit_dew: 2, antler: 2, hide: 2, raw_meat: 2 } },
  alpha_wolf:       { name: 'Alpha Timber Wolf',   role: 'solitary', mesh: 'wolf',   mat: 15, seed: 0.20, scale: 1.08, hp: 150, dmg: 18, speed: 7.4, atkRange: 2.8, aggroR: 32, cd: 1.3, weakTo: 'slash', fam: 'beast', atk: 'bleed', res: { ice: 0.7 },  drops: { hide: 3, sinew: 2, bone: 2, raw_meat: 2 } },

  // Solitary Giants (Ring 2–3 Roamers & Rare Elites with signature abilities)
  siege_walker:       { name: 'Siege-Walker',       role: 'solitary', special: 'barrage',  mesh: 'siege',  mat: 18, seed: 0.42, scale: 1.45, hp: 380,  dmg: 34, speed: 4.3, atkRange: 3.8, aggroR: 36, cd: 2.3, weakTo: 'blunt', fam: 'construct', atk: 'blunt', bolt: 'ballistic',  drops: { steel_plate: 4, mech_frame: 1, uranium_rod: 1 } },
  prism_sentinel:     { name: 'Prism Sentinel',     role: 'ranged',   special: 'tribeam',  mesh: 'sentinel',   mat: 18, seed: 0.88, scale: 1.65, hp: 340,  dmg: 30, speed: 5.6, atkRange: 28,  aggroR: 38, cd: 2.2, weakTo: 'blunt', fam: 'drone', atk: 'fire', res: { holy: 0.6 },  hoverY: 2.8, drops: { optic_chip: 3, silicon: 6, mana_core: 1 } },
  obsidian_golem:     { name: 'Obsidian Golem',     role: 'solitary', special: 'slam',     mesh: 'golem',   mat: 17, seed: 0.42, scale: 1.38, hp: 420,  dmg: 36, speed: 4.1, atkRange: 4.2, aggroR: 34, cd: 2.4, weakTo: 'blunt', fam: 'stone', atk: 'blunt',  drops: { void_salt: 4, mana_core: 1, stone_brick: 6 } },
  briar_warden:       { name: 'Briar-Warden',       role: 'solitary', special: 'regen',    mesh: 'briar',   mat: 17, seed: 0.88, scale: 1.42, hp: 390,  dmg: 32, speed: 4.4, atkRange: 4.0, aggroR: 34, cd: 2.2, weakTo: 'slash', fam: 'plant', atk: 'pierce',  drops: { spirit_dew: 4, resin: 6, wood: 10 } },

  // Group 6 — Chitin Brood Hive Insects & Arachnids (small -> giant)
  acid_beetle:        { name: 'Acid Beetle',          role: 'melee',    mesh: 'beetle',  mat: 6,  seed: 0.35, scale: 0.62, hp: 52,   dmg: 11, speed: 7.2, atkRange: 2.2, aggroR: 28, cd: 1.1, weakTo: 'blunt', fam: 'insect', atk: 'acid', res: { acid: 0 },  drops: { resin: 1, bone: 1, sinew: 1 } },
  swarm_wasp:         { name: 'Swarm Wasp',           role: 'ranged',   mesh: 'wasp',  mat: 15, seed: 0.42, scale: 0.58, hp: 42,   dmg: 10, speed: 7.8, atkRange: 17,  aggroR: 32, cd: 1.8, weakTo: 'slash', fam: 'insect', atk: 'poison',  hoverY: 2.0, drops: { resin: 2, sinew: 1 } },
  horned_scarab:      { name: 'Horned Scarab',        role: 'brute',    mesh: 'scarab',  mat: 18, seed: 0.42, scale: 1.05, hp: 165,  dmg: 22, speed: 4.8, atkRange: 2.8, aggroR: 28, cd: 1.8, weakTo: 'blunt', fam: 'insect', atk: 'pierce',  drops: { ore_copper: 2, resin: 2, bone: 2 } },
  dread_scorpion:     { name: 'Dread Scorpion',       role: 'solitary', special: 'barrage',  mesh: 'scorpion',  mat: 15, seed: 0.25, scale: 1.45, hp: 270,  dmg: 26, speed: 5.5, atkRange: 3.4, aggroR: 34, cd: 1.7, weakTo: 'blunt', fam: 'insect', atk: 'poison',  drops: { silicon: 3, resin: 4, bone: 4, sinew: 3 } },
  broodmother:        { name: 'Broodmother Arachnid', role: 'solitary', special: 'barrage',  mesh: 'spider',  mat: 17, seed: 0.42, scale: 1.85, hp: 440,  dmg: 32, speed: 5.2, atkRange: 3.8, aggroR: 36, cd: 1.9, weakTo: 'slash', fam: 'insect', atk: 'pierce', bolt: 'poison',  drops: { void_salt: 4, resin: 6, sinew: 5, mana_shard: 3 } },

  // Snakes & Giant Serpents (small -> giant)
  sand_viper:         { name: 'Sand Viper',           role: 'melee',    mesh: 'viper', mat: 15, seed: 0.42, scale: 0.62, hp: 45,   dmg: 14, speed: 7.6, atkRange: 2.4, aggroR: 26, cd: 1.1, weakTo: 'slash', fam: 'serpent', atk: 'poison',  drops: { hide: 1, raw_meat: 1, sinew: 1 } },
  moss_adder:         { name: 'Moss Adder',           role: 'melee',    mesh: 'adder', mat: 6,  seed: 0.40, scale: 0.66, hp: 50,   dmg: 14, speed: 7.4, atkRange: 2.4, aggroR: 26, cd: 1.1, weakTo: 'slash', fam: 'serpent', atk: 'poison',  drops: { hide: 1, raw_meat: 1, resin: 1 } },
  cinder_cobra:       { name: 'Spitting Cinder-Cobra',role: 'ranged',   mesh: 'cobra', mat: 17, seed: 0.42, scale: 0.96, hp: 115,  dmg: 18, speed: 6.2, atkRange: 19,  aggroR: 32, cd: 1.8, weakTo: 'pierce', fam: 'serpent', atk: 'fire', res: { fire: 0.2 }, drops: { void_salt: 2, hide: 2, raw_meat: 2 } },
  giant_basilisk:     { name: 'Giant Basilisk',       role: 'solitary', special: 'barrage',  mesh: 'basilisk', mat: 17, seed: 0.88, scale: 2.10, hp: 460,  dmg: 36, speed: 5.4, atkRange: 4.2, aggroR: 36, cd: 2.0, weakTo: 'pierce', fam: 'serpent', atk: 'pierce', bolt: 'acid', drops: { spirit_dew: 4, hide: 6, bone: 6, mana_core: 1 } },

  // Gloom Moth: night hunter of the western woods (flight in moth.js)
  gloom_moth:         { name: 'Gloom Moth',           role: 'swoop',    nocturnal: true,     mesh: 'moth',    mat: 21, seed: 0.42, scale: 1.35, hp: 130,  dmg: 20, speed: 7.0, atkRange: 2.1, aggroR: 28, cd: 1.5, weakTo: 'pierce', fam: 'shadow', atk: 'dark', drops: { void_salt: 2, mana_shard: 2, fiber: 6, sinew: 2 } },
  // Dragons & Wyverns (aerial predators & Ring 3 mountain apex boss)
  ash_wyvern:         { name: 'Ash-Wing Wyvern',      role: 'ranged',   special: 'tribeam',  mesh: 'wyvern',  mat: 17, seed: 0.42, scale: 1.45, hp: 420,  dmg: 34, speed: 7.2, atkRange: 28,  aggroR: 42, cd: 2.1, weakTo: 'pierce', fam: 'dragon', atk: 'fire', hoverY: 3.4, drops: { void_salt: 4, hide: 6, bone: 5, mana_shard: 4 } },
  elder_dragon:       { name: '👑 Elder Dragon',       role: 'solitary', special: 'barrage5', mesh: 'dragon',  mat: 17, seed: 0.42, scale: 2.35, hp: 1150, dmg: 52, speed: 6.8, atkRange: 5.2, aggroR: 50, cd: 2.0, weakTo: 'pierce', fam: 'dragon', atk: 'slash', bolt: 'fire', hoverY: 4.4, drops: { mana_core: 4, void_salt: 8, steel_plate: 6, spirit_dew: 6 } },

  // Mythical Beasts (Griffins & War-Zone Chimeras)
  crag_griffin:       { name: 'Crag Griffin',         role: 'solitary', special: 'barrage',  mesh: 'griffin',  mat: 15, seed: 0.42, scale: 1.28, hp: 245,  dmg: 25, speed: 7.4, atkRange: 3.2, aggroR: 36, cd: 1.6, weakTo: 'pierce', fam: 'beast', atk: 'slash', bolt: 'ice', res: { electric: 1.2 }, hoverY: 1.8, drops: { hide: 4, bone: 4, sinew: 4, raw_meat: 3 } },
  war_chimera:        { name: 'War-Zone Chimera',     role: 'solitary', special: 'barrage',  mesh: 'chimera',  mat: 17, seed: 0.42, scale: 1.58, hp: 480,  dmg: 36, speed: 6.6, atkRange: 3.8, aggroR: 38, cd: 1.8, weakTo: 'slash', fam: 'beast', atk: 'slash', bolt: 'fire', res: { fire: 0.6 },  drops: { void_salt: 4, steel_plate: 4, mana_core: 1, hide: 5 } },

  // Ring 3 Capital Guardians (Rare Boss-Class Endgame Encounters)
  fission_colossus:   { name: '👑 Fission Colossus',   role: 'solitary', special: 'barrage5', mesh: 'colossus',  mat: 18, seed: 0.42, scale: 2.15, hp: 950,  dmg: 46, speed: 4.6, atkRange: 4.8, aggroR: 44, cd: 2.1, weakTo: 'blunt', fam: 'construct', atk: 'blunt', bolt: 'fire', res: { fire: 0.4 },  drops: { uranium_rod: 3, steel_plate: 8, mech_frame: 2 } },
  // Ironhold's own (world/cities.js): met nowhere else
  shield_trooper:     { name: 'Shield-Trooper',       role: 'melee',    special: 'shield',   mesh: 'trooper', mat: 18, seed: 0.42, scale: 1.12, hp: 210,  dmg: 26, speed: 4.6, atkRange: 2.9, aggroR: 32, cd: 1.9, weakTo: 'blunt', fam: 'construct', atk: 'electric', drops: { steel_plate: 2, copper_wire: 2, iron_fitting: 1 } },
  line_mender:        { name: 'Line-Mender',          role: 'healer',   special: 'aura',     mesh: 'mender',  mat: 18, seed: 0.42, scale: 1.05, hp: 170,  dmg: 16, speed: 4.8, atkRange: 15,  aggroR: 30, cd: 2.4, weakTo: 'blunt', fam: 'construct', atk: 'electric', drops: { copper_wire: 4, steel_plate: 1, mech_frame: 1 } },
  iron_marshal:       { name: '👑 The Marshal of Ironhold', role: 'solitary', special: 'barrage5', mesh: 'marshal', mat: 18, seed: 0.42, scale: 1.75, hp: 4500, dmg: 44, speed: 4.4, atkRange: 4.4, aggroR: 46, cd: 2.2, weakTo: 'blunt', fam: 'construct', atk: 'blunt', bolt: 'ballistic', res: { fire: 0.7 }, drops: { steel_plate: 10, tungsten_plate: 2, uranium_rod: 2, mech_frame: 2 } },
  // Meridian's own
  mirror_sentry:      { name: 'Mirror-Sentry',        role: 'melee',    special: 'mirror',   mesh: 'sentry', mat: 18, seed: 0.88, scale: 1.1, hp: 190,  dmg: 25, speed: 5.0, atkRange: 3.0, aggroR: 30, cd: 1.7, weakTo: 'blunt', fam: 'drone', atk: 'slash', bolt: 'fire', drops: { silicon: 4, glass: 3, optic_chip: 1 } },
  veil_drone:         { name: 'Veil-Drone',           role: 'ranged',   special: 'veil',     mesh: 'veil',   mat: 18, seed: 0.88, scale: 1.0, hp: 95,   dmg: 17, speed: 6.6, atkRange: 20,  aggroR: 28, cd: 2.3, weakTo: 'pierce', fam: 'drone', atk: 'electric', hoverY: 1.6, drops: { optic_chip: 1, silicon: 2, copper_wire: 2 } },
  heliarch:           { name: '👑 The Heliarch of Meridian', role: 'ranged', special: 'tribeam5', mesh: 'heliarch', mat: 18, seed: 0.88, scale: 1.7, hp: 4350, dmg: 38, speed: 5.4, atkRange: 26, aggroR: 46, cd: 2.4, weakTo: 'blunt', fam: 'drone', atk: 'holy', bolt: 'fire', res: { holy: 0.4, fire: 0.6, dark: 1.3 }, drops: { photonic_lattice: 3, optic_chip: 5, mana_core: 1 } },
  // Gravendeep's own
  tomb_guard:         { name: 'Tomb-Guard',           role: 'melee',    special: 'rises',    mesh: 'tombguard', mat: 17, seed: 0.42, scale: 1.12, hp: 175, dmg: 25, speed: 4.6, atkRange: 3.0, aggroR: 24, cd: 1.8, weakTo: 'blunt', fam: 'shadow', atk: 'slash', bolt: 'dark', res: { pierce: 0.6, holy: 1.6 }, drops: { bone: 3, copper_ingot: 1, void_salt: 1 } },
  wraith:             { name: 'Wraith',               role: 'melee',    special: 'shade',    mesh: 'wraith',    mat: 17, seed: 0.42, scale: 1.05, hp: 105, dmg: 21, speed: 5.4, atkRange: 2.7, aggroR: 24, cd: 1.7, weakTo: 'holy', fam: 'shadow', atk: 'dark', hoverY: 0.35, drops: { void_salt: 2, mana_shard: 2 } },
  gate_lord:          { name: '👑 The Last Gatekeeper', role: 'solitary', special: 'slam',    mesh: 'gatelord',  mat: 17, seed: 0.42, scale: 1.9, hp: 4500, dmg: 42, speed: 4.9, atkRange: 4.9, aggroR: 46, cd: 2.2, weakTo: 'holy', fam: 'shadow', atk: 'dark', res: { dark: 0.5 }, drops: { void_alloy: 2, mana_core: 3, void_salt: 6 } },
  // Elderbough's own
  blight_singer:      { name: 'Blighted Singer',      role: 'healer',   special: 'sings',    mesh: 'singer',    mat: 17, seed: 0.88, scale: 1.1, hp: 105, dmg: 17, speed: 4.6, atkRange: 16, aggroR: 28, cd: 2.6, weakTo: 'slash', fam: 'spirit', atk: 'dark', drops: { spirit_dew: 2, resin: 1 } },
  root_strangler:     { name: 'Root-Strangler',       role: 'melee',    special: 'burrows',  mesh: 'strangler', mat: 17, seed: 0.88, scale: 1.15, hp: 150, dmg: 23, speed: 6.2, atkRange: 2.8, aggroR: 26, cd: 1.6, weakTo: 'fire', fam: 'plant', atk: 'blunt', drops: { wood: 4, resin: 2, root_heart: 1 } },
  hollow_elder:       { name: '👑 The Hollow Elder',   role: 'solitary', special: 'slam',     mesh: 'hollow',    mat: 17, seed: 0.88, scale: 1.95, hp: 4650, dmg: 42, speed: 4.6, atkRange: 4.9, aggroR: 46, cd: 2.2, weakTo: 'fire', fam: 'plant', atk: 'blunt', drops: { spirit_dew: 6, root_heart: 3, mana_core: 2 } },
  sun_image:          { name: 'The Heliarch?',        role: 'ranged',                        mesh: 'heliarch', mat: 18, seed: 0.88, scale: 1.7, hp: 70,  dmg: 14, speed: 5.4, atkRange: 26,  aggroR: 46, cd: 2.4, weakTo: 'blunt', fam: 'drone', atk: 'holy', bolt: 'fire', drops: {} },
  solaris_archon:     { name: '👑 Solaris Archon',     role: 'ranged',   special: 'tribeam5', mesh: 'archon', mat: 18, seed: 0.88, scale: 2.25, hp: 860,  dmg: 42, speed: 6.4, atkRange: 34,  aggroR: 46, cd: 2.0, weakTo: 'blunt', fam: 'drone', atk: 'holy', res: { holy: 0.3, dark: 1.3 },  drops: { optic_chip: 5, silicon: 10, mana_core: 2 } },
  abyssal_gatekeeper: { name: '👑 Abyssal Gatekeeper', role: 'solitary', special: 'slam',     mesh: 'gatekeeper',   mat: 17, seed: 0.42, scale: 2.05, hp: 1020, dmg: 48, speed: 4.5, atkRange: 5.0, aggroR: 44, cd: 2.2, weakTo: 'blunt', fam: 'shadow', atk: 'dark', res: { arcane: 0.7 },  drops: { void_salt: 6, mana_core: 3, stone_brick: 10 } },
  planar_elder:       { name: '👑 Planar Elder',       role: 'solitary', special: 'regen5',   mesh: 'elder',   mat: 17, seed: 0.88, scale: 2.10, hp: 940,  dmg: 44, speed: 4.7, atkRange: 4.8, aggroR: 44, cd: 2.1, weakTo: 'slash', fam: 'spirit', atk: 'arcane',  drops: { spirit_dew: 6, mana_core: 3, resin: 10 } },
};

export function rollStars(rng, ring = 1) {
  const p2 = ring >= 3 ? 0.07 : ring === 2 ? 0.04 : 0.02;
  const p1 = ring >= 3 ? 0.22 : ring === 2 ? 0.14 : 0.08;
  if (rng < p2) return 2;
  if (rng < p2 + p1) return 1;
  return 0;
}

export function starStats(def, stars, ring = 1) {
  const ringMult = 1 + Math.max(0, ring - 1) * 0.35;
  const hpMult = (stars === 2 ? 2.4 : stars === 1 ? 1.6 : 1.0) * ringMult;
  const dmgMult = (stars === 2 ? 1.7 : stars === 1 ? 1.35 : 1.0) * (1 + Math.max(0, ring - 1) * 0.22);
  const scMult = stars === 2 ? 1.28 : stars === 1 ? 1.14 : 1.0;
  const dropMult = stars === 2 ? 4 : stars === 1 ? 2 : 1;
  const prefix = stars === 2 ? '★★ ' : stars === 1 ? '★ ' : '';
  return {
    name: `${prefix}${def.name}`,
    maxHp: Math.round(def.hp * hpMult),
    dmg: Math.round(def.dmg * dmgMult),
    scale: def.scale * scMult,
    dropMult,
  };
}

// Choose a solitary roamer for a Ring 1–3 chunk based on cardinal direction, ring & sub-biome
export function pickSolitaryMob(card, subBiome, r) {
  if (!card || card.ring <= 0) return null;
  if (card.dominant === 'warzone') {
    const m = card.marginName || '';
    const isNE = m.startsWith('NE'), isNW = m.startsWith('NW'), isSE = m.startsWith('SE');
    if (card.ring >= 2 && r < 0.36) return 'war_chimera';
    if (card.ring === 1) {
      const pair = isNE ? ['scrap_hulk', 'moss_adder'] : isNW ? ['scrap_hulk', 'cinder_cobra'] : isSE ? ['dread_scorpion', 'moss_stag'] : ['sand_viper', 'ash_hound'];
      return r < 0.5 ? pair[0] : pair[1];
    }
    const pair = isNE ? ['siege_walker', 'briar_warden'] : isNW ? ['siege_walker', 'ash_wyvern'] : isSE ? ['prism_sentinel', 'giant_basilisk'] : ['broodmother', 'obsidian_golem'];
    return r < 0.5 ? pair[0] : pair[1];
  }
  if (card.ring === 1) {
    if (subBiome === 'mountains' && r < 0.42) return 'crag_griffin';
    if (card.dominant === 'north') return subBiome === 'forest' && r < 0.45 ? 'alpha_wolf' : 'scrap_hulk';
    if (card.dominant === 'south') return subBiome === 'plains' ? (r < 0.45 ? 'dread_scorpion' : 'sand_viper') : 'mirror_strider';
    if (card.dominant === 'west' && subBiome === 'forest' && r < 0.6) return 'gloom_moth';
    if (card.dominant === 'west') return r < 0.48 ? 'cinder_cobra' : 'ash_hound';
    return subBiome === 'coast' || r < 0.35 ? 'moss_adder' : 'moss_stag';
  }
  if (card.ring >= 3 && r < 0.42) {
    if (subBiome === 'mountains' && r < 0.18) return 'elder_dragon';
    if (card.dominant === 'north') return 'fission_colossus';
    if (card.dominant === 'south') return 'solaris_archon';
    if (card.dominant === 'west') return 'abyssal_gatekeeper';
    return 'planar_elder';
  }
  if (card.ring >= 3) r = (r - 0.42) / 0.58; // the rest is shared out as in the second ring
  // Ring 2–3: mix heavy solitary giants, wyverns, basilisks & broodmothers by sub-biome
  if (subBiome === 'mountains' && r < 0.38) return 'ash_wyvern';
  if (card.dominant === 'north') return subBiome === 'mountains' || r < 0.70 ? 'siege_walker' : 'crag_griffin';
  if (card.dominant === 'south') return subBiome === 'plains' && r < 0.42 ? 'dread_scorpion' : 'prism_sentinel';
  if (card.dominant === 'west' && subBiome === 'forest' && r >= 0.42 && r < 0.8) return 'gloom_moth';
  if (card.dominant === 'west') return subBiome === 'forest' && r < 0.42 ? 'broodmother' : 'obsidian_golem';
  return (subBiome === 'coast' || subBiome === 'forest') && r < 0.42 ? 'giant_basilisk' : 'briar_warden';
}

// Choose a spawner kind for a Ring 1–3 chunk based on cardinal direction & sub-biome
export function pickSpawnerKind(card, subBiome, r) {
  if (!card || card.ring <= 0) return -1;
  // Chitin Brood Hives appear in South Deserts, East Marshes/Forests & War Zones
  if ((card.dominant === 'south' && subBiome === 'plains' && r < 0.38) || (card.dominant === 'east' && subBiome === 'coast' && r < 0.40)) return 5;
  if (card.dominant === 'west') return r < 0.22 && card.ring === 1 ? 0 : 1; // Summoning Brazier
  if (card.dominant === 'east') return r < 0.22 && card.ring === 1 ? 0 : 2; // Thorn Mound
  if (card.dominant === 'north') return card.ring >= 2 ? 3 : (subBiome === 'mountains' || r < 0.45 ? 3 : 0); // Automaton Hatch / Junk Totem
  if (card.dominant === 'south') return card.ring >= 2 ? 4 : (r < 0.50 ? 4 : 0); // Drone Relay Pod / Junk Totem
  const m = card.marginName || '';
  if (r < 0.28) return 5; // Brood Hive in War-Zone battlefields
  if (m.startsWith('NE')) return r < 0.64 ? 3 : 2;
  if (m.startsWith('NW')) return r < 0.64 ? 3 : 1;
  if (m.startsWith('SE')) return r < 0.64 ? 4 : 2;
  return r < 0.64 ? 4 : 1;
}
