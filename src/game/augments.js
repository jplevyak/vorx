// ============================================================================
// Milestone 10: 7-Layer Augment Stack, Rare-Combo Crafting & Named Synergies
// ============================================================================
export const AUG_SLOT_META = [
  { id: 'socket',   label: 'Weapon / Tool Socket', ico: '🔩' },
  { id: 'ring1',    label: 'Ring Slot 1',          ico: '💍' },
  { id: 'ring2',    label: 'Ring Slot 2',          ico: '💍' },
  { id: 'piercing', label: 'Piercing Conduit',     ico: '💎' },
  { id: 'tattoo',   label: 'Body Tattoo',          ico: '🖋' },
  { id: 'implant',  label: 'Implant / Blessing',   ico: '🧬' },
  { id: 'relic',    label: 'Carried Relic',        ico: '🏺' },
];

export const AUGMENTS = {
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

  // Rings (equip in ring1 or ring2)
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
    fx: { spellMult: 0.28, maxMp: 25 },
  },
  ring_faraday: {
    id: 'ring_faraday', slot: 'ring', name: 'Micro-Faraday Band', icon: '⚖️', axis: 'neutral', load: 0,
    cost: { relay_pin: 2, static_quartz: 1 },
    desc: 'Rare war-zone combo: reduces Tech/Magic Interference by 28%.',
    fx: { interfReduce: 0.28 },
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
    fx: { mpRegen: 4, maxMp: 20 },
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
    fx: { maxHp: 35, hpRegen: 1.0 },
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
    fx: { maxHp: 45, hpRegen: 2.2 },
  },

  // Carried Passive Relics
  relic_veil: {
    id: 'relic_veil', slot: 'relic', name: 'Veil-Sight Vial', icon: '🔮', axis: 'magic', load: 1.2,
    cost: { void_salt: 1, spirit_dew: 1 },
    desc: 'Rare W+E combo relic: +20% spell power & +3 MP/s regen.',
    fx: { spellMult: 0.20, mpRegen: 3 },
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
  if (aug.slot === 'ring') return slotId === 'ring1' || slotId === 'ring2';
  return aug.slot === slotId;
}

export function computeAugmentBonuses(equipped) {
  const out = {
    maxHp: 0, maxSta: 0, maxMp: 0,
    hpRegen: 0, mpRegen: 0,
    moveMult: 1, toolMult: 1, spellMult: 1,
    rangeAdd: 0, interfReduce: 0, gliderMult: 1,
    techLoad: 0, magicLoad: 0,
    synergies: [],
  };
  const ids = new Set();
  for (const augId of Object.values(equipped || {})) {
    const a = AUGMENTS[augId];
    if (!a) continue;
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
