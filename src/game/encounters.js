// ============================================================================
// Destroyable Spawner Structures, Group Mob Subtypes, Solitary Giants & Elites
// ============================================================================

export const SPAWNER_DEFS = [
  {
    kind: 0, id: 'junk_totem', name: 'Junk Totem', icon: '💀',
    mat: 15, seed: 0.42, hp: 180, weakTo: 'slash', maxActive: 3, interval: 19,
    subtypes: ['goblin_grunt', 'goblin_grunt', 'goblin_slinger', 'goblin_brute'],
    drops: { wood: 6, copper_ore: 3, bone: 4, sinew: 3 },
  },
  {
    kind: 1, id: 'rift_brazier', name: 'Summoning Brazier', icon: '🔥',
    mat: 17, seed: 0.42, hp: 240, weakTo: 'blunt', maxActive: 3, interval: 20,
    subtypes: ['cinder_imp', 'cinder_imp', 'ash_stalker', 'brimstone_shaman'],
    drops: { void_salt: 3, mana_shard: 5, stone_brick: 3 },
  },
  {
    kind: 2, id: 'thorn_mound', name: 'Thorn Mound', icon: '🌿',
    mat: 17, seed: 0.88, hp: 220, weakTo: 'slash', maxActive: 3, interval: 20,
    subtypes: ['rootling', 'rootling', 'spore_spitter', 'briar_brute'],
    drops: { spirit_dew: 3, resin: 4, wood: 6, fiber: 6 },
  },
  {
    kind: 3, id: 'auto_hatch', name: 'Automaton Hatch', icon: '⚙️',
    mat: 18, seed: 0.42, hp: 340, weakTo: 'blunt', maxActive: 3, interval: 22,
    subtypes: ['rivet_hound', 'scrap_jack', 'heavy_loader'],
    drops: { steel_plate: 3, coal: 5, copper_wire: 3 },
  },
  {
    kind: 4, id: 'drone_pod', name: 'Drone Relay Pod', icon: '🛸',
    mat: 18, seed: 0.88, hp: 320, weakTo: 'blunt', maxActive: 3, interval: 22,
    subtypes: ['scout_skimmer', 'aegis_drone', 'sniper_node'],
    drops: { silicon: 4, optic_chip: 2, copper_wire: 3 },
  },
];

export const MOB_DEFS = {
  // Group 1 — Scrap-Goblins (Junk Totem)
  goblin_grunt:     { name: 'Scrap-Goblin',      role: 'melee',    mesh: 'goblin', mat: 6,  seed: 0.35, scale: 0.88, hp: 48,  dmg: 9,  speed: 6.4, atkRange: 2.3, aggroR: 28, cd: 1.3, weakTo: 'slash',  drops: { bone: 1, sinew: 1, copper_ore: 1 } },
  goblin_slinger:   { name: 'Goblin Slinger',    role: 'ranged',   mesh: 'goblin', mat: 6,  seed: 0.65, scale: 0.82, hp: 38,  dmg: 8,  speed: 5.8, atkRange: 17,  aggroR: 32, cd: 2.2, weakTo: 'pierce', drops: { stone: 2, sinew: 1, fiber: 2 } },
  goblin_brute:     { name: 'Scrap-Brute',       role: 'brute',    mesh: 'golem',  mat: 15, seed: 0.42, scale: 0.72, hp: 115, dmg: 17, speed: 4.5, atkRange: 2.8, aggroR: 26, cd: 1.9, weakTo: 'slash',  drops: { copper_ore: 2, hide: 2, bone: 2 } },

  // Group 2 — Cinder-Imps (Summoning Brazier · West)
  cinder_imp:       { name: 'Cinder-Imp',        role: 'ranged',   mesh: 'imp',    mat: 17, seed: 0.42, scale: 0.95, hp: 52,  dmg: 11, speed: 6.2, atkRange: 18,  aggroR: 32, cd: 2.1, weakTo: 'pierce', hoverY: 1.3, drops: { mana_shard: 1, void_salt: 1 } },
  ash_stalker:      { name: 'Ash-Stalker',       role: 'melee',    mesh: 'goblin', mat: 17, seed: 0.42, scale: 1.02, hp: 72,  dmg: 14, speed: 7.0, atkRange: 2.5, aggroR: 30, cd: 1.2, weakTo: 'blunt',  drops: { void_salt: 1, bone: 2 } },
  brimstone_shaman: { name: 'Brimstone Shaman',  role: 'healer',   mesh: 'imp',    mat: 17, seed: 0.20, scale: 1.22, hp: 85,  dmg: 12, speed: 5.0, atkRange: 16,  aggroR: 32, cd: 2.8, weakTo: 'pierce', hoverY: 1.6, drops: { mana_shard: 2, void_salt: 2 } },

  // Group 3 — Briar-Kin (Thorn Mound · East)
  rootling:         { name: 'Rootling',          role: 'melee',    mesh: 'goblin', mat: 17, seed: 0.88, scale: 0.84, hp: 50,  dmg: 10, speed: 6.6, atkRange: 2.3, aggroR: 28, cd: 1.2, weakTo: 'slash',  drops: { wood: 2, resin: 1, fiber: 2 } },
  spore_spitter:    { name: 'Spore-Spitter',     role: 'ranged',   mesh: 'goblin', mat: 17, seed: 0.88, scale: 0.92, hp: 56,  dmg: 10, speed: 5.2, atkRange: 18,  aggroR: 30, cd: 2.3, weakTo: 'slash',  drops: { spirit_dew: 1, resin: 2 } },
  briar_brute:      { name: 'Briar-Brute',       role: 'brute',    mesh: 'golem',  mat: 17, seed: 0.88, scale: 0.88, hp: 145, dmg: 18, speed: 4.4, atkRange: 3.0, aggroR: 26, cd: 1.9, weakTo: 'slash',  drops: { wood: 4, spirit_dew: 2, resin: 2 } },

  // Group 4 — Iron Scrap-Jacks (Automaton Hatch · North)
  rivet_hound:      { name: 'Rivet-Hound',       role: 'melee',    mesh: 'goblin', mat: 18, seed: 0.42, scale: 0.96, hp: 90,  dmg: 16, speed: 7.4, atkRange: 2.5, aggroR: 32, cd: 1.1, weakTo: 'blunt',  drops: { coal: 2, copper_ore: 2 } },
  scrap_jack:       { name: 'Scrap-Jack',        role: 'melee',    mesh: 'walker', mat: 18, seed: 0.42, scale: 0.78, hp: 135, dmg: 20, speed: 5.5, atkRange: 2.8, aggroR: 30, cd: 1.5, weakTo: 'blunt',  drops: { steel_plate: 1, coal: 2 } },
  heavy_loader:     { name: 'Heavy Loader',      role: 'brute',    mesh: 'walker', mat: 18, seed: 0.42, scale: 1.05, hp: 220, dmg: 28, speed: 4.0, atkRange: 3.3, aggroR: 28, cd: 2.2, weakTo: 'blunt',  drops: { steel_plate: 2, copper_wire: 2 } },

  // Group 5 — Solaris Drones (Drone Relay Pod · South)
  scout_skimmer:    { name: 'Scout-Skimmer',     role: 'ranged',   mesh: 'drone',  mat: 18, seed: 0.88, scale: 0.95, hp: 78,  dmg: 14, speed: 7.2, atkRange: 20,  aggroR: 34, cd: 1.8, weakTo: 'blunt',  hoverY: 2.0, drops: { silicon: 2, copper_wire: 1 } },
  aegis_drone:      { name: 'Aegis-Drone',       role: 'healer',   mesh: 'drone',  mat: 18, seed: 0.88, scale: 1.15, hp: 120, dmg: 12, speed: 5.6, atkRange: 18,  aggroR: 32, cd: 2.6, weakTo: 'blunt',  hoverY: 2.2, drops: { silicon: 2, optic_chip: 1 } },
  sniper_node:      { name: 'Sniper-Node',       role: 'ranged',   mesh: 'drone',  mat: 18, seed: 0.88, scale: 1.05, hp: 92,  dmg: 24, speed: 5.0, atkRange: 28,  aggroR: 38, cd: 2.7, weakTo: 'pierce', hoverY: 2.6, drops: { optic_chip: 1, silicon: 3 } },

  // Ring 1 Solitary Roamers (Sub-Biome-Specific Predators & Guardians)
  scrap_hulk:       { name: 'Ironhide Scrap-Hulk', role: 'solitary', mesh: 'beast',   mat: 18, seed: 0.42, scale: 1.15, hp: 165, dmg: 19, speed: 5.6, atkRange: 3.1, aggroR: 30, cd: 1.8, weakTo: 'pierce', drops: { coal: 3, copper_ore: 3, hide: 2, bone: 2 } },
  mirror_strider:   { name: 'Mirror-Strider',      role: 'ranged',   mesh: 'strider', mat: 18, seed: 0.88, scale: 1.12, hp: 140, dmg: 17, speed: 6.2, atkRange: 22,  aggroR: 34, cd: 2.0, weakTo: 'blunt',  drops: { silicon: 3, copper_wire: 2, sinew: 2 } },
  ash_hound:        { name: 'Ash-Hound Alpha',     role: 'solitary', mesh: 'beast',   mat: 17, seed: 0.42, scale: 1.05, hp: 145, dmg: 18, speed: 7.2, atkRange: 2.8, aggroR: 32, cd: 1.4, weakTo: 'pierce', drops: { void_salt: 2, hide: 2, raw_meat: 2 } },
  moss_stag:        { name: 'Moss-Stag Guardian',  role: 'solitary', mesh: 'beast',   mat: 17, seed: 0.88, scale: 1.20, hp: 175, dmg: 20, speed: 6.0, atkRange: 3.2, aggroR: 28, cd: 1.7, weakTo: 'slash',  drops: { spirit_dew: 2, antler: 2, hide: 2, raw_meat: 2 } },
  alpha_wolf:       { name: 'Alpha Timber Wolf',   role: 'solitary', mesh: 'beast',   mat: 15, seed: 0.20, scale: 1.08, hp: 150, dmg: 18, speed: 7.4, atkRange: 2.8, aggroR: 32, cd: 1.3, weakTo: 'slash',  drops: { hide: 3, sinew: 2, bone: 2, raw_meat: 2 } },

  // Solitary Giants (Ring 2–3 Roamers & Rare Elites with signature abilities)
  siege_walker:       { name: 'Siege-Walker',       role: 'solitary', special: 'barrage',  mesh: 'walker',  mat: 18, seed: 0.42, scale: 1.45, hp: 380,  dmg: 34, speed: 4.3, atkRange: 3.8, aggroR: 36, cd: 2.3, weakTo: 'blunt',  drops: { steel_plate: 4, mech_frame: 1, uranium_rod: 1 } },
  prism_sentinel:     { name: 'Prism Sentinel',     role: 'ranged',   special: 'tribeam',  mesh: 'drone',   mat: 18, seed: 0.88, scale: 1.65, hp: 340,  dmg: 30, speed: 5.6, atkRange: 28,  aggroR: 38, cd: 2.2, weakTo: 'blunt',  hoverY: 2.8, drops: { optic_chip: 3, silicon: 6, mana_core: 1 } },
  obsidian_golem:     { name: 'Obsidian Golem',     role: 'solitary', special: 'slam',     mesh: 'golem',   mat: 17, seed: 0.42, scale: 1.38, hp: 420,  dmg: 36, speed: 4.1, atkRange: 4.2, aggroR: 34, cd: 2.4, weakTo: 'blunt',  drops: { void_salt: 4, mana_core: 1, stone_brick: 6 } },
  briar_warden:       { name: 'Briar-Warden',       role: 'solitary', special: 'regen',    mesh: 'golem',   mat: 17, seed: 0.88, scale: 1.42, hp: 390,  dmg: 32, speed: 4.4, atkRange: 4.0, aggroR: 34, cd: 2.2, weakTo: 'slash',  drops: { spirit_dew: 4, resin: 6, wood: 10 } },

  // Ring 3 Capital Guardians (Rare Boss-Class Endgame Encounters)
  fission_colossus:   { name: '👑 Fission Colossus',   role: 'solitary', special: 'barrage5', mesh: 'walker',  mat: 18, seed: 0.42, scale: 2.15, hp: 950,  dmg: 46, speed: 4.6, atkRange: 4.8, aggroR: 44, cd: 2.1, weakTo: 'blunt',  drops: { uranium_rod: 3, steel_plate: 8, mech_frame: 2 } },
  solaris_archon:     { name: '👑 Solaris Archon',     role: 'ranged',   special: 'tribeam5', mesh: 'strider', mat: 18, seed: 0.88, scale: 2.25, hp: 860,  dmg: 42, speed: 6.4, atkRange: 34,  aggroR: 46, cd: 2.0, weakTo: 'blunt',  drops: { optic_chip: 5, silicon: 10, mana_core: 2 } },
  abyssal_gatekeeper: { name: '👑 Abyssal Gatekeeper', role: 'solitary', special: 'slam',     mesh: 'golem',   mat: 17, seed: 0.42, scale: 2.05, hp: 1020, dmg: 48, speed: 4.5, atkRange: 5.0, aggroR: 44, cd: 2.2, weakTo: 'blunt',  drops: { void_salt: 6, mana_core: 3, stone_brick: 10 } },
  planar_elder:       { name: '👑 Planar Elder',       role: 'solitary', special: 'regen5',   mesh: 'golem',   mat: 17, seed: 0.88, scale: 2.10, hp: 940,  dmg: 44, speed: 4.7, atkRange: 4.8, aggroR: 44, cd: 2.1, weakTo: 'slash',  drops: { spirit_dew: 6, mana_core: 3, resin: 10 } },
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
    // Diagonal War-Zone Margins: mix the two adjacent civilizations' creatures!
    const m = card.marginName || '';
    const isNE = m.startsWith('NE'), isNW = m.startsWith('NW'), isSE = m.startsWith('SE');
    if (card.ring === 1) {
      const pair = isNE ? ['scrap_hulk', 'moss_stag'] : isNW ? ['scrap_hulk', 'ash_hound'] : isSE ? ['mirror_strider', 'moss_stag'] : ['mirror_strider', 'ash_hound'];
      return r < 0.5 ? pair[0] : pair[1];
    }
    const pair = isNE ? ['siege_walker', 'briar_warden'] : isNW ? ['siege_walker', 'obsidian_golem'] : isSE ? ['prism_sentinel', 'briar_warden'] : ['prism_sentinel', 'obsidian_golem'];
    return r < 0.5 ? pair[0] : pair[1];
  }
  if (card.ring === 1) {
    if (card.dominant === 'north') return subBiome === 'forest' && r < 0.45 ? 'alpha_wolf' : 'scrap_hulk';
    if (card.dominant === 'south') return 'mirror_strider';
    if (card.dominant === 'west') return 'ash_hound';
    if (card.dominant === 'east') return subBiome === 'mountains' && r < 0.4 ? 'alpha_wolf' : 'moss_stag';
  }
  if (card.ring >= 3 && r < 0.38) {
    // Rare Capital Guardians (Boss-Class)
    if (card.dominant === 'north') return 'fission_colossus';
    if (card.dominant === 'south') return 'solaris_archon';
    if (card.dominant === 'west') return 'abyssal_gatekeeper';
    return 'planar_elder';
  }
  // Ring 2–3: heavy solitary giants (with occasional Ring 1 alpha in lowland sub-biomes)
  if (card.dominant === 'north') return subBiome === 'mountains' || r < 0.72 ? 'siege_walker' : 'scrap_hulk';
  if (card.dominant === 'south') return subBiome === 'mountains' || r < 0.72 ? 'prism_sentinel' : 'mirror_strider';
  if (card.dominant === 'west') return subBiome === 'mountains' || r < 0.72 ? 'obsidian_golem' : 'ash_hound';
  return subBiome === 'mountains' || r < 0.72 ? 'briar_warden' : 'moss_stag';
}

// Choose a spawner kind for a Ring 1–3 chunk based on cardinal direction & sub-biome
export function pickSpawnerKind(card, subBiome, r) {
  if (!card || card.ring <= 0) return -1;
  if (card.dominant === 'west') return r < 0.22 && card.ring === 1 ? 0 : 1; // Summoning Brazier
  if (card.dominant === 'east') return r < 0.22 && card.ring === 1 ? 0 : 2; // Thorn Mound
  if (card.dominant === 'north') return card.ring >= 2 ? 3 : (subBiome === 'mountains' || r < 0.45 ? 3 : 0); // Automaton Hatch / Junk Totem
  if (card.dominant === 'south') return card.ring >= 2 ? 4 : (r < 0.50 ? 4 : 0); // Drone Relay Pod / Junk Totem
  // Diagonal War-Zone Margins: mix the two neighboring civilizations' spawner families!
  const m = card.marginName || '';
  if (m.startsWith('NE')) return r < 0.5 ? 3 : 2; // North Hatch + East Thorn Mound
  if (m.startsWith('NW')) return r < 0.5 ? 3 : 1; // North Hatch + West Brazier
  if (m.startsWith('SE')) return r < 0.5 ? 4 : 2; // South Pod + East Thorn Mound
  return r < 0.5 ? 4 : 1;                         // South Pod + West Brazier
}
