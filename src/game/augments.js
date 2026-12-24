// ============================================================================
// Milestone 10: 7-Layer Augment Stack, Rare-Combo Crafting & Named Synergies
// ============================================================================
import { addResist } from './damage.js';

export const MAX_RINGS = 10;
export const MAX_PIERCINGS = 10;
export const MAX_TATTOOS = 10;

export const AUG_SLOT_META = [
  { id: 'head',     label: 'Head',                 ico: '⛑️' },
  { id: 'body',     label: 'Body',                 ico: '🦺' },
  { id: 'legs',     label: 'Legs',                 ico: '👖' },
  { id: 'feet',     label: 'Feet',                 ico: '🥾' },
  { id: 'socket',   label: 'Weapon / Tool Socket', ico: '🔩' },
  { id: 'offhand',  label: 'Off-Hand',             ico: '🛡' },
  { id: 'piercing', label: 'Piercing',             ico: '💎', hiddenUntilDiscovered: true },
  { id: 'implant',  label: 'Implant / Blessing',   ico: '🧬', hiddenUntilDiscovered: true },
  { id: 'relic',    label: 'Carried Relic',        ico: '🏺', hiddenUntilDiscovered: true },
];

export const AUGMENTS = {
  // Armor: Head, Body, Legs, Feet. alt: other ways to pay for it, in the goods of another land; soft: takes a treatment (coats.js)
  arm_frond_hood: {
    id: 'arm_frond_hood', slot: 'head', name: 'Woven Frond Hat', icon: '👒', axis: 'neutral', load: 0,
    cost: { frond: 3, fiber: 3 }, soft: true,
    desc: 'A broad hat of plaited palm: +8 Max HP.',
    fx: { maxHp: 8, resist: { electric: 0.05 } },
  },
  arm_hide_hood: {
    id: 'arm_hide_hood', slot: 'head', name: 'Forager Hide Hood', icon: '🪖', axis: 'neutral', load: 0,
    cost: { hide: 3, fiber: 4 }, soft: true,
    desc: 'Supple wilderness hood: +15 Max HP & +10 Max STA.',
    fx: { maxHp: 15, maxSta: 10, resist: { ice: 0.10 } },
  },
  arm_sol_visor: {
    id: 'arm_sol_visor', slot: 'head', name: 'Solaris Glass Visor', icon: '🥽', axis: 'tech', load: 1.0,
    cost: { silicon: 4, copper_wire: 2 },
    desc: 'Smoked southern glass on a wire frame: +30 Max HP & 10% damage reduction.',
    fx: { maxHp: 30, dmgReduce: 0.10, resist: { fire: 0.15, electric: 0.10, holy: 0.10 } },
  },
  arm_enh_goggles: {
    id: 'arm_enh_goggles', slot: 'head', name: 'Solaris Enhancement Goggles', icon: '🥽', axis: 'tech', load: 1.5,
    cost: { glass: 2, silicon: 4, copper_wire: 4, optic_chip: 1 },
    desc: 'V: on, 3 times nearer, off. They see in the dark, and frame living things with their health and what hurts them. Burns a Photonic Cell every 25 seconds. +15 Max HP.',
    fx: { maxHp: 15, resist: { electric: 0.05 } },
  },
  arm_ash_hood: {
    id: 'arm_ash_hood', slot: 'head', name: 'Ashen Conclave Hood', icon: '🎭', axis: 'magic', load: 1.0,
    cost: { hide: 3, void_salt: 2, brimstone_crystal: 1 },
    desc: 'Western hood cured in brimstone smoke: +30 Max HP & 10% damage reduction.',
    fx: { maxHp: 30, dmgReduce: 0.10, resist: { fire: 0.20, dark: 0.10 } },
  },
  arm_steel_helm: {
    id: 'arm_steel_helm', slot: 'head', name: 'Iron Dominion Greathelm', icon: '⛑️', axis: 'tech', load: 1.0,
    cost: { steel_plate: 3, copper_wire: 2 },
    desc: 'Heavy riveted helm: +40 Max HP & 12% damage reduction.',
    fx: { maxHp: 40, dmgReduce: 0.12, resist: { slash: 0.10, ballistic: 0.10 } },
  },
  arm_spirit_crown: {
    id: 'arm_spirit_crown', slot: 'head', name: 'Verdant Spirit Circlet', icon: '👑', axis: 'magic', load: 1.0,
    cost: { mana_shard: 3, spirit_dew: 1 },
    desc: 'Eastern resonance crown: +40 Max MP & +2.5 MP/s regen.',
    fx: { maxMp: 40, mpRegen: 2.5, resist: { dark: 0.15, arcane: 0.10 } },
  },
  arm_frond_vest: {
    id: 'arm_frond_vest', slot: 'body', name: 'Woven Frond Vest', icon: '🎽', axis: 'neutral', load: 0,
    cost: { frond: 5, fiber: 5 }, soft: true,
    desc: 'Fronds plaited three deep: +15 Max HP & 4% damage reduction.',
    fx: { maxHp: 15, dmgReduce: 0.04, resist: { electric: 0.05 } },
  },
  arm_hide_vest: {
    id: 'arm_hide_vest', slot: 'body', name: 'Reinforced Hide Vest', icon: '🦺', axis: 'neutral', load: 0,
    cost: { hide: 4, sinew: 2 }, alt: [{ hide: 5, fiber: 8 }], soft: true,
    desc: 'Stitched leather jerkin: +30 Max HP & 8% damage reduction.',
    fx: { maxHp: 30, dmgReduce: 0.08, resist: { slash: 0.10, ice: 0.15 } },
  },
  arm_sol_vest: {
    id: 'arm_sol_vest', slot: 'body', name: 'Solaris Ceramic Vest', icon: '🥋', axis: 'tech', load: 1.5,
    cost: { silicon: 6, copper_ingot: 3, hide: 3 },
    desc: 'Fired southern plates on a hide backing: +50 Max HP & 15% damage reduction.',
    fx: { maxHp: 50, dmgReduce: 0.15, resist: { fire: 0.15, electric: 0.15, ballistic: 0.15 } },
  },
  arm_bark_vest: {
    id: 'arm_bark_vest', slot: 'body', name: 'Living-Bark Jerkin', icon: '🪵', axis: 'magic', load: 1.5,
    cost: { wood: 8, resin: 3, spirit_dew: 2 },
    desc: 'Eastern bark that closes over its own cuts: +50 Max HP, 14% damage reduction & +0.5 HP/s.',
    fx: { maxHp: 50, hpRegen: 0.5, dmgReduce: 0.14, resist: { poison: 0.15, pierce: 0.15 } },
  },
  arm_plate_cuirass: {
    id: 'arm_plate_cuirass', slot: 'body', name: 'Heavy Steel Cuirass', icon: '🦾', axis: 'tech', load: 1.5,
    cost: { steel_plate: 5, mech_frame: 1 },
    desc: 'Iron Dominion chestplate: +65 Max HP & 18% damage reduction.',
    fx: { maxHp: 65, dmgReduce: 0.18, resist: { slash: 0.15, pierce: 0.15, ballistic: 0.20 } },
  },
  arm_obsidian_robe: {
    id: 'arm_obsidian_robe', slot: 'body', name: 'Obsidian Conclave Mantle', icon: '🧥', axis: 'magic', load: 1.5,
    cost: { mana_core: 1, void_salt: 1, hide: 3 },
    desc: 'Rune-woven mantle: +55 Max MP & +15% spell power.',
    fx: { maxMp: 55, spellMult: 0.15, resist: { arcane: 0.20, dark: 0.20, fire: 0.10 } },
  },
  arm_frond_skirt: {
    id: 'arm_frond_skirt', slot: 'legs', name: 'Woven Frond Leggings', icon: '🩳', axis: 'neutral', load: 0,
    cost: { frond: 3, fiber: 3 }, soft: true,
    desc: 'Light and airy: +10 Max STA & +3% move speed.',
    fx: { maxSta: 10, moveMult: 0.03, resist: { electric: 0.05 } },
  },
  arm_hide_greaves: {
    id: 'arm_hide_greaves', slot: 'legs', name: 'Trail Hide Leggings', icon: '👖', axis: 'neutral', load: 0,
    cost: { hide: 3, fiber: 3 }, soft: true,
    desc: 'Flexible scout leggings: +20 Max STA & +6% move speed.',
    fx: { maxSta: 20, moveMult: 0.06, resist: { bleed: 0.10 } },
  },
  arm_servo_greaves: {
    id: 'arm_servo_greaves', slot: 'legs', name: 'Solaris Exo-Greaves', icon: '🦿', axis: 'tech', load: 1.2,
    cost: { steel_plate: 3, optic_chip: 1 }, alt: [{ silicon: 4, copper_wire: 3, hide: 2 }],
    desc: 'Assisted kinetic greaves: +35 Max STA & +12% move speed.',
    fx: { maxSta: 35, moveMult: 0.12, resist: { electric: 0.15 } },
  },
  arm_bark_leggings: {
    id: 'arm_bark_leggings', slot: 'legs', name: 'Living-Bark Greaves', icon: '🌿', axis: 'magic', load: 1.0,
    cost: { wood: 6, root_heart: 1, mana_shard: 2 },
    desc: 'Eastern regenerative greaves: +30 Max HP & +1.5 HP/s regen.',
    fx: { maxHp: 30, hpRegen: 1.5, resist: { poison: 0.20, acid: 0.10 } },
  },
  arm_hide_boots: {
    id: 'arm_hide_boots', slot: 'feet', name: 'Leather Trail Boots', icon: '🥾', axis: 'neutral', load: 0,
    cost: { hide: 2, sinew: 2 }, alt: [{ hide: 3, fiber: 6 }], soft: true,
    desc: 'Sturdy hiking boots: +10% move speed & +15 Max STA.',
    fx: { moveMult: 0.10, maxSta: 15, resist: { acid: 0.10 } },
  },
  arm_mag_boots: {
    id: 'arm_mag_boots', slot: 'feet', name: 'Magnetic Thruster Boots', icon: '🧲', axis: 'tech', load: 1.0,
    cost: { steel_plate: 2, copper_wire: 3 }, alt: [{ silicon: 3, copper_wire: 4, hide: 2 }],
    desc: 'High-traction industrial boots: +16% move speed & +25 Max STA.',
    fx: { moveMult: 0.16, maxSta: 25, resist: { electric: 0.20 } },
  },
  arm_wind_sandals: {
    id: 'arm_wind_sandals', slot: 'feet', name: 'Wind-Step Sandals', icon: '🪽', axis: 'magic', load: 1.0,
    cost: { moth_wing: 1, fiber: 4, mana_shard: 2 },
    desc: 'Featherlight arcane treads: +18% move speed & -25% glider MP.',
    fx: { moveMult: 0.18, gliderMult: 0.75 },
  },

  // Weapon / Tool Sockets
  thermal_lens: {
    id: 'thermal_lens', slot: 'socket', name: 'Thermal Beam Lens', icon: '🔥', axis: 'tech', load: 1.5,
    cost: { slag_lens: 1, photonic_paste: 1, copper_ingot: 2 },
    desc: 'Rare N+S combo socket: +30% tool & hunting damage.',
    fx: { toolMult: 0.30 },
  },
  runestone_edge: {
    id: 'runestone_edge', slot: 'socket', name: 'Obsidian Runestone', icon: '🟣', axis: 'magic', load: 1.5,
    cost: { void_salt: 1, mana_shard: 3 },
    desc: 'Western inscribed socket: +25% spell & crystal power.',
    fx: { spellMult: 0.25, toolMult: 0.12 },
  },
  hydraulic_core: {
    id: 'hydraulic_core', slot: 'socket', name: 'Living Hydraulic Core', icon: '🌰', axis: 'neutral', load: 0,
    cost: { root_heart: 1, copper_ingot: 2 },
    desc: 'Zero-interference N+E hybrid: +22% tool damage & +15 Max STA.',
    fx: { toolMult: 0.22, maxSta: 15 },
  },

  // Off-Hand (disabled while wielding 2-handed weapons or tools)
  oh_bone_dirk: {
    id: 'oh_bone_dirk', slot: 'offhand', name: 'Bone Off-Hand Dirk', icon: '🔪', axis: 'neutral', load: 0,
    cost: { bone: 3, sinew: 2 },
    desc: 'Quick starter off-hand dagger: +12% melee dmg & +6% move speed (1H only).',
    fx: { toolMult: 0.12, moveMult: 0.06 },
  },
  oh_buckler: {
    id: 'oh_buckler', slot: 'offhand', name: 'Timber Buckler', icon: '🛡', axis: 'neutral', load: 0,
    cost: { wood: 6, copper_ingot: 2 }, alt: [{ wood: 6, hide: 2, shell_scallop: 2 }, { wood: 8, hide: 4 }],
    desc: 'Sturdy off-hand shield: +25 Max HP & 5% damage reduction. Block to keep off 75% (1H only).',
    fx: { maxHp: 25, dmgReduce: 0.05, resist: { blunt: 0.10, pierce: 0.10 } },
  },
  oh_iron_kite: {
    id: 'oh_iron_kite', slot: 'offhand', name: 'Dominion Iron Kite Shield', icon: '🛡️', axis: 'tech', load: 1.0,
    cost: { steel_plate: 3, copper_ingot: 2 },
    desc: 'North heavy tower shield: +40 Max HP & 8% damage reduction. Block to keep off 88% (1H only).',
    fx: { maxHp: 40, dmgReduce: 0.08, resist: { blunt: 0.10, pierce: 0.15, ballistic: 0.15 } },
  },
  oh_dagger: {
    id: 'oh_dagger', slot: 'offhand', name: 'Obsidian Parrying Dagger', icon: '🗡️', axis: 'magic', load: 0.8,
    cost: { stone_brick: 3, mana_shard: 2, void_salt: 1 },
    desc: 'Swift West off-hand blade: +18% melee dmg, +10% move speed & half as long again to parry (1H only).',
    fx: { toolMult: 0.18, moveMult: 0.10 },
  },
  oh_fang_dagger: {
    id: 'oh_fang_dagger', slot: 'offhand', name: 'Verdant Spirit Stiletto', icon: '🌿', axis: 'magic', load: 0.8,
    cost: { spirit_dew: 1, bone: 3, mana_shard: 2 },
    desc: 'East off-hand stiletto: +24% melee dmg, +12% speed & +1.5 HP/s (1H only).',
    fx: { toolMult: 0.24, moveMult: 0.12, hpRegen: 1.5 },
  },
  oh_aegis: {
    id: 'oh_aegis', slot: 'offhand', name: 'Aegis Energy Buckler', icon: '💠', axis: 'tech', load: 1.0,
    cost: { steel_plate: 3, copper_wire: 3, optic_chip: 1 }, alt: [{ silicon: 6, copper_wire: 4, optic_chip: 1 }],
    desc: 'Solaris deflector shield: +45 Max HP, +20 Max STA & 10% dmg reduction. Block to keep off 92% (1H only).',
    fx: { maxHp: 45, maxSta: 20, dmgReduce: 0.10, resist: { fire: 0.20, electric: 0.20, arcane: 0.15 } },
  },

  // Rings (expandable up to 10)
  ring_solar: {
    id: 'ring_solar', slot: 'ring', name: 'Solar Charge Ring', icon: '☀️', axis: 'tech', load: 1.2,
    cost: { copper_wire: 3, static_quartz: 1 },
    desc: 'Southern photovoltaic band: +18% harvesting & +20 Max STA.',
    fx: { toolMult: 0.18, maxSta: 20 },
  },
  ring_ash: {
    id: 'ring_ash', slot: 'ring', name: 'Ash-Bound Signet', icon: '💍', axis: 'magic', load: 1.2,
    cost: { void_salt: 1, mana_core: 1 },
    desc: 'Western demon-forged ring: +28% spell power & +25 Max MP.',
    fx: { spellMult: 0.28, maxMp: 25, resist: { fire: 0.15, dark: 0.10 } },
  },
  ring_faraday: {
    id: 'ring_faraday', slot: 'ring', name: 'Micro-Faraday Band', icon: '⚖️', axis: 'neutral', load: 0,
    cost: { relay_pin: 2, static_quartz: 1 }, alt: [{ copper_wire: 6, silicon: 2 }],
    desc: 'Rare war-zone combo: reduces Tech/Magic Interference by 28%.',
    fx: { interfReduce: 0.28, resist: { electric: 0.20 } },
  },

  // Piercings
  pierce_optic: {
    id: 'pierce_optic', slot: 'piercing', name: 'Optical Micro-Stud', icon: '👁', axis: 'tech', load: 1.0,
    cost: { photonic_paste: 1, copper_wire: 2 },
    desc: 'Southern brow stud: +10 m ranged hunting reach & +12% tool dmg.',
    fx: { rangeAdd: 10, toolMult: 0.12 },
  },
  pierce_spirit: {
    id: 'pierce_spirit', slot: 'piercing', name: 'Spirit Bone Bead', icon: '🦴', axis: 'magic', load: 1.0,
    cost: { spirit_dew: 1, bone: 2 },
    desc: 'Eastern spirit stud: +4 MP/s passive regen & +20 Max MP.',
    fx: { mpRegen: 4, maxMp: 20, resist: { poison: 0.10 } },
  },

  // Body Tattoos
  tat_luminous: {
    id: 'tat_luminous', slot: 'tattoo', name: 'Luminous Moth-Ink Tattoo', icon: '🦋', axis: 'magic', load: 1.2,
    cost: { moth_wing: 1, mana_shard: 3 },
    desc: 'Glowing dusk ink: +30 Max MP & +18% spell efficiency.',
    fx: { maxMp: 30, spellMult: 0.18 },
  },
  tat_iron: {
    id: 'tat_iron', slot: 'tattoo', name: 'Iron-Vein Etching', icon: '🛡', axis: 'tech', load: 1.0,
    cost: { slag_lens: 1, copper_ingot: 2 },
    desc: 'Metallic sub-dermal weave: +35 Max HP & +1 HP/s regen.',
    fx: { maxHp: 35, hpRegen: 1.0, resist: { bleed: 0.15, slash: 0.05 } },
  },
  tat_ink: {
    id: 'tat_ink', slot: 'tattoo', name: 'Sea-Ink Tattoo', icon: '🐙', axis: 'neutral', load: 0,
    cost: { ink_sac: 3, bone: 1 },
    desc: 'Eight arms round the ribs, pricked in with a bone: uses 25% less breath under water & +15 Max STA.',
    fx: { o2Save: 0.25, maxSta: 15 },
  },

  // Implants / Permanent Blessings
  imp_servo: {
    id: 'imp_servo', slot: 'implant', name: 'Hydraulic Tendon Implant', icon: '🦾', axis: 'tech', load: 1.5,
    cost: { mech_frame: 1, copper_wire: 3 },
    desc: 'Northern/Southern cybernetic assist: +18% move speed & +35 Max STA.',
    fx: { moveMult: 0.18, maxSta: 35 },
  },
  bless_verdant: {
    id: 'bless_verdant', slot: 'implant', name: 'Verdant Ancestor Blessing', icon: '🌿', axis: 'magic', load: 1.5,
    cost: { spirit_dew: 1, root_heart: 1, mana_shard: 3 },
    desc: 'Eastern sanctuary blessing: +45 Max HP & +2.2 HP/s regen.',
    fx: { maxHp: 45, hpRegen: 2.2, resist: { poison: 0.20, holy: 0.20 } },
  },

  // Carried Passive Relics
  relic_veil: {
    id: 'relic_veil', slot: 'relic', name: 'Veil-Sight Vial', icon: '🔮', axis: 'magic', load: 1.2,
    cost: { void_salt: 1, spirit_dew: 1 },
    desc: 'Rare W+E combo relic: +20% spell power & +3 MP/s regen.',
    fx: { spellMult: 0.20, mpRegen: 3, resist: { dark: 0.15, holy: 0.15 } },
  },
  relic_gyro: {
    id: 'relic_gyro', slot: 'relic', name: 'Zero-G Glider Trim', icon: '🪂', axis: 'neutral', load: 0,
    cost: { static_quartz: 1, moth_wing: 1 },
    desc: 'Rare S+W combo relic: halves Mana Glider drain & +12% speed.',
    fx: { gliderMult: 0.5, moveMult: 0.12 },
  },
  relic_compass: {
    id: 'relic_compass', slot: 'relic', name: 'Magnetic Ore Compass', icon: '🧭', axis: 'tech', load: 1.0,
    cost: { relay_pin: 1, copper_ingot: 2 },
    desc: 'Northern surveyor relic: +25% rock & crystal harvest damage.',
    fx: { toolMult: 0.25 },
  },
};

export const AUG_LIST = Object.values(AUGMENTS);

export function augmentFitsSlot(aug, slotId) {
  if (!aug) return false;
  if (aug.slot === 'ring') return slotId === 'ring' || slotId === 'rings' || /^ring\d+$/.test(slotId);
  if (aug.slot === 'piercing') return slotId === 'piercing' || slotId === 'piercings' || /^piercing\d+$/.test(slotId);
  if (aug.slot === 'tattoo') return slotId === 'tattoo' || slotId === 'tattoos' || /^tattoo\d+$/.test(slotId);
  return aug.slot === slotId;
}

export function computeAugmentBonuses(equipped, { twoHanded = false } = {}) {
  const out = {
    maxHp: 0, maxSta: 0, maxMp: 0,
    hpRegen: 0, mpRegen: 0,
    moveMult: 1, toolMult: 1, spellMult: 1,
    rangeAdd: 0, interfReduce: 0, gliderMult: 1, dmgReduce: 0, o2Save: 0, resist: {},
    techLoad: 0, magicLoad: 0,
    synergies: [],
  };
  const ids = new Set();
  const applyAug = (augId) => {
    const a = AUGMENTS[augId];
    if (!a) return;
    ids.add(a.id);
    if (a.axis === 'tech') out.techLoad += a.load || 0;
    else if (a.axis === 'magic') out.magicLoad += a.load || 0;
    const f = a.fx || {};
    if (f.maxHp) out.maxHp += f.maxHp;
    if (f.maxSta) out.maxSta += f.maxSta;
    if (f.maxMp) out.maxMp += f.maxMp;
    if (f.hpRegen) out.hpRegen += f.hpRegen;
    if (f.mpRegen) out.mpRegen += f.mpRegen;
    if (f.moveMult) out.moveMult += f.moveMult;
    if (f.toolMult) out.toolMult += f.toolMult;
    if (f.spellMult) out.spellMult += f.spellMult;
    if (f.rangeAdd) out.rangeAdd += f.rangeAdd;
    if (f.interfReduce) out.interfReduce += f.interfReduce;
    if (f.gliderMult) out.gliderMult *= f.gliderMult;
    if (f.dmgReduce) out.dmgReduce = Math.min(0.65, out.dmgReduce + f.dmgReduce);
    if (f.o2Save) out.o2Save = Math.min(0.6, out.o2Save + f.o2Save);
    if (f.resist) addResist(out.resist, f.resist);
  };
  if (equipped) {
    for (const [k, v] of Object.entries(equipped)) {
      if (k === 'offhand' && twoHanded) continue; // off-hand inactive while wielding 2H
      if (Array.isArray(v)) {
        for (const id of v) applyAug(id);
      } else if (v) {
        applyAug(v);
      }
    }
  }

  // Named Catalyst / Set Synergies
  if (ids.has('thermal_lens') && ids.has('ring_solar')) {
    out.toolMult += 0.22;
    out.synergies.push('⚡ Photonic Overdrive (+22% Tool/Hunt Dmg)');
  }
  if (ids.has('runestone_edge') && ids.has('relic_veil')) {
    out.spellMult += 0.25;
    out.mpRegen += 2;
    out.synergies.push('🔮 Veil Harmonic (+25% Spell Power, +2 MP/s)');
  }
  if (ids.has('ring_faraday') && ids.has('hydraulic_core')) {
    out.interfReduce += 0.35;
    out.synergies.push('⚖ Equilibrium Circuit (-35% Extra Interference)');
  }
  if (ids.has('tat_luminous') && ids.has('bless_verdant')) {
    out.maxHp += 30;
    out.maxMp += 30;
    out.synergies.push('🌿 Spirit Walker (+30 Max HP & +30 Max MP)');
  }
  out.interfReduce = Math.min(0.85, out.interfReduce);
  return out;
}
