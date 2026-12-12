// ============================================================================
// item definitions & hand-crafting recipes
// ============================================================================
export const ITEMS = {
  hands: { id: 'hands', name: 'Hands', icon: '✊', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, treeDmg: 14, rockDmg: 10, crystalDmg: 12, huntDmg: 14, desc: 'Bare hands for basic gathering.' },
  axe: { id: 'axe', name: 'Stone Axe', icon: '🪓', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 38, rockDmg: 12, crystalDmg: 16, huntDmg: 28, desc: 'Two-handed axe. Fells trees efficiently.' },
  pickaxe: { id: 'pickaxe', name: 'Stone Pickaxe', icon: '⛏', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 14, rockDmg: 38, crystalDmg: 36, huntDmg: 22, desc: 'Two-handed pickaxe. Mines boulders, ore veins & crystals.' },
  copper_axe: { id: 'copper_axe', name: 'Copper Axe', icon: '🪓', kind: 'tool', axis: 'tech', load: 2, maxStack: 1, twoHanded: true, treeDmg: 70, rockDmg: 18, crystalDmg: 24, huntDmg: 45, desc: 'Two-handed Tier-2 axe with 2× chopping power.' },
  copper_pickaxe: { id: 'copper_pickaxe', name: 'Copper Pickaxe', icon: '⛏', kind: 'tool', axis: 'tech', load: 2, maxStack: 1, twoHanded: true, treeDmg: 20, rockDmg: 72, crystalDmg: 70, huntDmg: 34, desc: 'Two-handed Tier-2 pick with 2× mining power.' },
  bone_spear: { id: 'bone_spear', name: 'Bone Hunting Spear', icon: '🔱', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, treeDmg: 14, rockDmg: 12, crystalDmg: 16, huntDmg: 58, desc: 'Balanced spear for close-range hunting.' },
  heavy_sword: { id: 'heavy_sword', name: 'Iron Greatsword', icon: '🗡️', kind: 'tool', axis: 'tech', load: 2, maxStack: 1, twoHanded: true, treeDmg: 42, rockDmg: 22, crystalDmg: 24, huntDmg: 92, desc: 'Two-handed Northern steel blade with massive melee cleave (92 dmg).' },
  autocannon: { id: 'autocannon', name: 'Heavy Autocannon', icon: '🔫', kind: 'gun', axis: 'tech', load: 4, maxStack: 1, twoHanded: true, treeDmg: 18, rockDmg: 30, crystalDmg: 28, huntDmg: 85, range: 38, desc: 'Two-handed Northern kinetic repeater firing shells up to 38 m.' },
  laser_rifle: { id: 'laser_rifle', name: 'Solaris Laser Rifle', icon: '⚡', kind: 'laser', axis: 'tech', load: 4, maxStack: 1, twoHanded: true, treeDmg: 22, rockDmg: 42, crystalDmg: 60, huntDmg: 96, range: 55, desc: 'Two-handed Southern photonic beam rifle (55 m reach, 96 dmg).' },
  hunter_bow: { id: 'hunter_bow', name: "Hunter's Bow", icon: '🏹', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, treeDmg: 8, rockDmg: 6, crystalDmg: 10, huntDmg: 62, range: 24, desc: 'Ranged bow (24 m reach) for hunting wildlife.' },
  antler_pickaxe: { id: 'antler_pickaxe', name: 'Antler Pickaxe', icon: '⛏', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 18, rockDmg: 55, crystalDmg: 52, huntDmg: 32, desc: 'Two-handed reinforced antler pick for hard highland stone.' },
  hammer: { id: 'hammer', name: 'Build Hammer', icon: '🔨', kind: 'build', axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 10, rockDmg: 10, crystalDmg: 10, huntDmg: 12, desc: 'Two-handed builder. Constructs structures, machines, belts & rafts.' },
  staff: { id: 'staff', name: 'Mana Focus', icon: '✦', kind: 'mana', axis: 'magic', load: 3, maxStack: 1, treeDmg: 10, rockDmg: 18, crystalDmg: 50, huntDmg: 36, desc: 'Channels Mana spells ([R] switch) & harvests crystals.' },
  arcane_conduit: { id: 'arcane_conduit', name: 'Arcane Conduit', icon: '🔮', kind: 'mana', axis: 'magic', load: 5, maxStack: 1, treeDmg: 16, rockDmg: 28, crystalDmg: 95, huntDmg: 48, lightR: 22, desc: 'Tier-2 staff: boosted spells, 22 m light & fast crystal harvest.' },
  torch: { id: 'torch', name: 'Torch', icon: '🔥', kind: 'tool', axis: 'neutral', load: 0, maxStack: 1, treeDmg: 10, rockDmg: 8, crystalDmg: 10, huntDmg: 16, desc: 'Emits warm flickering firelight above water.' },

  wood: { id: 'wood', name: 'Wood', icon: '🪵', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Timber harvested from pines, oaks & palms.' },
  fiber: { id: 'fiber', name: 'Plant Fiber', icon: '🌿', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Tough foliage fibers for rope, torches & sails.' },
  stone: { id: 'stone', name: 'Stone', icon: '🪨', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Quarried rock for foundations, tools & bricks.' },
  ore_copper: { id: 'ore_copper', name: 'Copper Ore', icon: '🟠', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Raw metallic ore from highlands & Auto-Miners.' },
  copper_ingot: { id: 'copper_ingot', name: 'Copper Ingot', icon: '🟧', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Refined copper bar smelted for gear & industry.' },
  copper_wire: { id: 'copper_wire', name: 'Copper Wire', icon: '〰️', kind: 'mat', axis: 'tech', load: 1, maxStack: 99, desc: 'Conductive coil used in electronics & research.' },
  stone_brick: { id: 'stone_brick', name: 'Stone Brick', icon: '🧱', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Kiln-fired masonry block for heavy frames & spires.' },
  coal: { id: 'coal', name: 'Coal', icon: '⚫', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Dense Northern fossil fuel for blast furnaces, steel & tanks.' },
  steel_plate: { id: 'steel_plate', name: 'Heavy Steel Plate', icon: '🔩', kind: 'mat', axis: 'tech', load: 1, maxStack: 99, desc: 'Thick riveted Iron Dominion armor plating for bunkers, tanks & boosters.' },
  uranium_rod: { id: 'uranium_rod', name: 'Fission Fuel Rod', icon: '☢️', kind: 'mat', axis: 'tech', load: 2, maxStack: 40, desc: 'Enriched nuclear fuel assembly powering Fission Reactors & orbital boosters.' },
  silicon: { id: 'silicon', name: 'Refined Silicon', icon: '💠', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Ultra-pure Southern quartz wafer for solar arrays & micro-chips.' },
  optic_chip: { id: 'optic_chip', name: 'Photonic Micro-Chip', icon: '💾', kind: 'mat', axis: 'tech', load: 1, maxStack: 99, desc: 'Miniaturized Solaris optical processor for drones, lasers & star-drives.' },
  mana_shard: { id: 'mana_shard', name: 'Mana Shard', icon: '💎', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Crystallized arcane energy from Mystic Groves.' },
  mana_core: { id: 'mana_core', name: 'Mana Core', icon: '🔮', kind: 'mat', axis: 'magic', load: 2, maxStack: 99, desc: 'Stabilized high-density arcane core.' },
  mech_frame: { id: 'mech_frame', name: 'Mech Frame', icon: '⚙️', kind: 'mat', axis: 'tech', load: 2, maxStack: 99, desc: 'Heavy industrial chassis for advanced tech.' },
  hide: { id: 'hide', name: 'Hide', icon: '🧶', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Animal pelt for poultices, tunics & gliders.' },
  sinew: { id: 'sinew', name: 'Sinew', icon: '🧵', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Strong tendon cord for bows, forged tools & gear.' },
  bone: { id: 'bone', name: 'Bone', icon: '🦴', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Dense bone for hunting spears & bows.' },
  antler: { id: 'antler', name: 'Antler', icon: '🦌', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Stag antler for picks, conduits & amulets.' },

  berries: { id: 'berries', name: 'Wild Berries', icon: '🫐', kind: 'food', axis: 'neutral', load: 0, maxStack: 50, healHp: 15, healSta: 25, healMp: 0, desc: 'Foraged snack restoring minor HP & Stamina.' },
  raw_meat: { id: 'raw_meat', name: 'Raw Meat', icon: '🥩', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 12, healSta: 15, healMp: 0, desc: 'Fresh game; roast in a Smelter or by hand for 3× value.' },
  cooked_meat: { id: 'cooked_meat', name: 'Roasted Meat', icon: '🍖', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 45, healSta: 50, healMp: 0, desc: 'Hearty meal restoring HP & Stamina.' },
  poultice: { id: 'poultice', name: 'Hide Poultice', icon: '🩹', kind: 'food', axis: 'neutral', load: 0, maxStack: 20, healHp: 65, healSta: 15, healMp: 0, desc: 'Soothing bandage for rapid combat recovery.' },
  mana_elixir: { id: 'mana_elixir', name: 'Mana Elixir', icon: '🧪', kind: 'food', axis: 'magic', load: 1, maxStack: 20, healHp: 15, healSta: 10, healMp: 50, desc: 'Distilled tonic restoring Mana & minor HP.' },
  pot_fury: { id: 'pot_fury', name: 'Demon-Blood Draught', icon: '🔴', kind: 'food', axis: 'magic', load: 1, maxStack: 20, healHp: 45, healSta: 70, healMp: 30, desc: 'Western alchemical brew: surges HP, Stamina & Mana.' },
  pot_aether: { id: 'pot_aether', name: 'Distilled Aether Flask', icon: '🟣', kind: 'food', axis: 'magic', load: 1, maxStack: 20, healHp: 25, healSta: 25, healMp: 120, desc: 'High-potency Western alembic flask restoring +120 Mana.' },
  pot_ironbark: { id: 'pot_ironbark', name: 'Verdant Bark Tonic', icon: '🟢', kind: 'food', axis: 'magic', load: 1, maxStack: 20, healHp: 115, healSta: 50, healMp: 25, desc: 'Eastern living-sap draught restoring massive Health.' },

  // Milestone 10: Obscure / "Useless" Oddities (unlock rare augments & hidden synergies when paired)
  slag_lens:      { id: 'slag_lens',      name: 'Cracked Slag Lens',     icon: '🔍', kind: 'oddity', axis: 'tech',    load: 0, maxStack: 40, desc: 'Cloudy Northern furnace glass. Seems like scrap—unless polished with Southern optics.' },
  photonic_paste: { id: 'photonic_paste', name: 'Solaris Photonic Paste',icon: '🧴', kind: 'oddity', axis: 'tech',    load: 0, maxStack: 40, desc: 'Iridescent Southern lens compound; useless alone, prized for optical augments.' },
  void_salt:      { id: 'void_salt',      name: 'Dormant Void Salt',     icon: '🧂', kind: 'oddity', axis: 'magic',   load: 0, maxStack: 40, desc: 'Inert Western ash-salt that awakens when paired with Eastern Spirit Dew or Mana.' },
  spirit_dew:     { id: 'spirit_dew',     name: 'Spirit Dew',            icon: '💧', kind: 'oddity', axis: 'magic',   load: 0, maxStack: 40, desc: 'Luminous Eastern sanctuary condensation used in blessings & veiled relics.' },
  relay_pin:      { id: 'relay_pin',      name: 'Corroded Relay Pin',    icon: '📌', kind: 'oddity', axis: 'neutral', load: 0, maxStack: 40, desc: 'Bent war-zone salvage; pairs with Static Quartz to dampen Tech/Magic interference.' },
  static_quartz:  { id: 'static_quartz',  name: 'Static Quartz',         icon: '⚡', kind: 'oddity', axis: 'tech',    load: 0, maxStack: 40, desc: 'Humming crystalline shard from Solaris ruins.' },
  root_heart:     { id: 'root_heart',     name: 'Calcified Root-Heart',  icon: '🌰', kind: 'oddity', axis: 'neutral', load: 0, maxStack: 40, desc: 'Dense fossilized heartwood; bridges nature and machinery without interference.' },
  moth_wing:      { id: 'moth_wing',      name: 'Pale Moth Wing',        icon: '🦋', kind: 'oddity', axis: 'magic',   load: 0, maxStack: 40, desc: 'Delicate dusk-wing curiosity used in luminous tattoo ink & glider trims.' },
};

export const RECIPES = [
  { id: 'r_axe', out: 'axe', count: 1, cost: { wood: 3, stone: 2 }, desc: 'Chops trees quickly' },
  { id: 'r_pickaxe', out: 'pickaxe', count: 1, cost: { wood: 3, stone: 3 }, desc: 'Mines boulders, ore & crystals' },
  { id: 'r_hammer', out: 'hammer', count: 1, cost: { wood: 4, stone: 3 }, desc: 'Base building tool' },
  { id: 'r_torch', out: 'torch', count: 1, cost: { wood: 2, fiber: 1 }, desc: 'Light source for night' },
  { id: 'r_cook_meat', out: 'cooked_meat', count: 1, cost: { raw_meat: 1, wood: 1 }, desc: '+45 HP, +50 STA' },
  { id: 'r_spear', out: 'bone_spear', count: 1, cost: { wood: 2, bone: 2, sinew: 1 }, desc: 'High hunting damage (58)' },
  { id: 'r_antler_pick', out: 'antler_pickaxe', count: 1, cost: { wood: 3, antler: 2, sinew: 1 }, desc: 'Strong antler mining pick' },
  { id: 'r_poultice', out: 'poultice', count: 1, cost: { hide: 2, berries: 2 }, desc: '+65 HP healing wrap' },
  { id: 'r_staff', out: 'staff', count: 1, cost: { wood: 3, mana_shard: 3 }, desc: 'Channels Mana & harvests crystals' },
  { id: 'r_elixir', out: 'mana_elixir', count: 1, cost: { mana_shard: 2, berries: 2 }, desc: '+50 MP, +15 HP' },
  { id: 'r_copper_axe', out: 'copper_axe', count: 1, cost: { wood: 4, ore_copper: 4 }, desc: '2× tree chopping power' },
  { id: 'r_copper_pick', out: 'copper_pickaxe', count: 1, cost: { wood: 4, ore_copper: 5 }, desc: '2× rock & crystal mining' },
  { id: 'r_ingot', out: 'copper_ingot', count: 1, cost: { ore_copper: 1, wood: 1 }, desc: 'Smelted copper bar' },
  { id: 'r_wire', out: 'copper_wire', count: 2, cost: { copper_ingot: 1 }, desc: 'Conductive factory wiring' },
  { id: 'r_mana_core', out: 'mana_core', count: 1, cost: { mana_shard: 2, copper_wire: 2 }, desc: 'High-tier energy core' },
];

export const WORKBENCH_RECIPES = [
  { id: 'wb_bow', out: 'hunter_bow', count: 1, cost: { wood: 3, sinew: 2, bone: 2 }, desc: 'Ranged hunting bow (24 m range, 62 dmg)' },
  { id: 'wb_conduit', out: 'arcane_conduit', count: 1, cost: { mana_core: 1, copper_ingot: 2, antler: 1 }, desc: 'Tier-2 Mana staff (95 crystal dmg, 22 m light)' },
  { id: 'wb_copper_axe', out: 'copper_axe', count: 1, cost: { copper_ingot: 3, wood: 2, sinew: 1 }, desc: 'Forged Copper Axe (70 tree dmg)' },
  { id: 'wb_copper_pick', out: 'copper_pickaxe', count: 1, cost: { copper_ingot: 3, wood: 2, sinew: 1 }, desc: 'Forged Copper Pickaxe (72 rock dmg)' },
  { id: 'wb_frame', out: 'mech_frame', count: 1, cost: { copper_ingot: 2, stone_brick: 2 }, desc: 'Heavy industrial chassis' },
  { id: 'wb_sword', out: 'heavy_sword', count: 1, cost: { steel_plate: 3, coal: 2, wood: 2 }, desc: 'Northern heavy steel greatsword (92 melee dmg)' },
  { id: 'wb_cannon', out: 'autocannon', count: 1, cost: { steel_plate: 4, mech_frame: 1, copper_wire: 2 }, desc: 'Kinetic autocannon firing 38 m shells (85 dmg)' },
  { id: 'wb_laser', out: 'laser_rifle', count: 1, cost: { optic_chip: 2, silicon: 3, copper_wire: 3 }, desc: 'Southern precision photonic laser rifle (55 m, 96 dmg)' },
  { id: 'wb_glider', upgrade: 'glider', icon: '🪂', name: 'Mana Glider', cost: { hide: 4, sinew: 2, mana_core: 1 }, desc: 'Hold SPACE while falling to glide using Mana' },
  { id: 'wb_tunic', upgrade: 'tunic', icon: '🦺', name: 'Leather Tunic', cost: { hide: 4, sinew: 2 }, desc: 'Permanent +50 Max HP & full heal' },
  { id: 'wb_satchel', upgrade: 'satchel', icon: '🎒', name: "Hunter's Satchel", cost: { hide: 4, copper_wire: 2 }, desc: 'Permanent +50 Max Stamina & +35% regen' },
  { id: 'wb_amulet', upgrade: 'amulet', icon: '🧿', name: 'Mana Amulet', cost: { mana_core: 1, copper_wire: 2, antler: 1 }, desc: 'Permanent +60 Max Mana & +50% regen' },
];

export const RESEARCH_TIERS = [
  { id: 't1', name: 'Tier 1: Belt Overclock', icon: '⚡', cost: { copper_ingot: 4, copper_wire: 4 }, desc: 'All Conveyor Belts run +45% faster' },
  { id: 't2', name: 'Tier 2: Wind Mastery', icon: '🌀', cost: { stone_brick: 4, copper_wire: 4, mana_shard: 4 }, desc: 'Wind Generators output +60 W (up from +40 W)' },
  { id: 't3', name: 'Tier 3: Arcane Aether', icon: '🪂', cost: { mana_core: 2, copper_wire: 4 }, desc: 'Unlocks Mana Gliding & cuts spell Mana cost by 25%' },
  { id: 't4', name: 'Tier 4: Master Surveyor', icon: '👑', cost: { mech_frame: 2, mana_core: 2 }, desc: 'Permanent +30 Max HP/STA/MP & +20% sailing/sprint speed' },
];

export const SPELLS = [
  { id: 'bolt', name: 'Arcane Bolt', icon: '☄️', cost: 14, desc: 'Ranged mana projectile (55–80 dmg)' },
  { id: 'orb', name: 'Light Orb', icon: '💡', cost: 18, desc: 'Floating 60 s beacon light' },
  { id: 'pulse', name: 'Harvest Pulse', icon: '🌀', cost: 22, desc: '8 m AoE crystal/rock/tree shockwave' },
  { id: 'summon', name: 'Bind Ash-Imp (W)', icon: '😈', cost: 28, desc: 'Summons a bound Western Ash-Imp for 45 s to attack predators' },
  { id: 'briar', name: 'Verdant Mend (E)', icon: '🌿', cost: 24, desc: 'Eastern nature renewal: +45 HP, +40 STA & calms predators 10 s' },
  { id: 'mind', name: 'Mind Sight (E)', icon: '👁', cost: 20, desc: 'Eastern psionic scan locating nearest ruin, crystal & predator' },
];

export const ALCHEMY_RECIPES = [
  { id: 'al_fury', out: 'pot_fury', count: 2, cost: { raw_meat: 1, void_salt: 1, mana_shard: 2 }, desc: '+45 HP, +70 STA, +30 MP' },
  { id: 'al_aether', out: 'pot_aether', count: 2, cost: { mana_shard: 3, berries: 2 }, desc: '+120 MP, +25 HP/STA' },
  { id: 'al_bark', out: 'pot_ironbark', count: 2, cost: { wood: 2, spirit_dew: 1, berries: 2 }, desc: '+115 HP, +50 STA' },
  { id: 'al_core', out: 'mana_core', count: 1, cost: { mana_shard: 3, void_salt: 1 }, desc: 'Alchemical Mana Core transmutation' },
];

export function makeStack(id, count = 1) {
  const def = ITEMS[id];
  if (!def) return null;
  return { id: def.id, count: def.maxStack === 1 ? 1 : count };
}
