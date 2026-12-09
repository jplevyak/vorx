// ============================================================================
// item definitions & hand-crafting recipes
// ============================================================================
export const ITEMS = {
  hands: { id: 'hands', name: 'Hands', icon: '✊', kind: 'tool', maxStack: 1, treeDmg: 14, rockDmg: 10, crystalDmg: 12, huntDmg: 14 },
  axe: { id: 'axe', name: 'Stone Axe', icon: '🪓', kind: 'tool', maxStack: 1, treeDmg: 38, rockDmg: 12, crystalDmg: 16, huntDmg: 28 },
  pickaxe: { id: 'pickaxe', name: 'Stone Pickaxe', icon: '⛏', kind: 'tool', maxStack: 1, treeDmg: 14, rockDmg: 38, crystalDmg: 36, huntDmg: 22 },
  copper_axe: { id: 'copper_axe', name: 'Copper Axe', icon: '🪓', kind: 'tool', maxStack: 1, treeDmg: 70, rockDmg: 18, crystalDmg: 24, huntDmg: 45 },
  copper_pickaxe: { id: 'copper_pickaxe', name: 'Copper Pickaxe', icon: '⛏', kind: 'tool', maxStack: 1, treeDmg: 20, rockDmg: 72, crystalDmg: 70, huntDmg: 34 },
  bone_spear: { id: 'bone_spear', name: 'Bone Hunting Spear', icon: '🔱', kind: 'tool', maxStack: 1, treeDmg: 14, rockDmg: 12, crystalDmg: 16, huntDmg: 58 },
  hunter_bow: { id: 'hunter_bow', name: "Hunter's Bow", icon: '🏹', kind: 'tool', maxStack: 1, treeDmg: 8, rockDmg: 6, crystalDmg: 10, huntDmg: 62, range: 24 },
  antler_pickaxe: { id: 'antler_pickaxe', name: 'Antler Pickaxe', icon: '⛏', kind: 'tool', maxStack: 1, treeDmg: 18, rockDmg: 55, crystalDmg: 52, huntDmg: 32 },
  hammer: { id: 'hammer', name: 'Build Hammer', icon: '🔨', kind: 'build', maxStack: 1, treeDmg: 10, rockDmg: 10, crystalDmg: 10, huntDmg: 12 },
  staff: { id: 'staff', name: 'Mana Focus', icon: '✦', kind: 'mana', maxStack: 1, treeDmg: 10, rockDmg: 18, crystalDmg: 50, huntDmg: 36 },
  arcane_conduit: { id: 'arcane_conduit', name: 'Arcane Conduit', icon: '🔮', kind: 'mana', maxStack: 1, treeDmg: 16, rockDmg: 28, crystalDmg: 95, huntDmg: 48, lightR: 22 },
  torch: { id: 'torch', name: 'Torch', icon: '🔥', kind: 'tool', maxStack: 1, treeDmg: 10, rockDmg: 8, crystalDmg: 10, huntDmg: 16 },

  wood: { id: 'wood', name: 'Wood', icon: '🪵', kind: 'mat', maxStack: 99 },
  fiber: { id: 'fiber', name: 'Plant Fiber', icon: '🌿', kind: 'mat', maxStack: 99 },
  stone: { id: 'stone', name: 'Stone', icon: '🪨', kind: 'mat', maxStack: 99 },
  ore_copper: { id: 'ore_copper', name: 'Copper Ore', icon: '🟠', kind: 'mat', maxStack: 99 },
  copper_ingot: { id: 'copper_ingot', name: 'Copper Ingot', icon: '🟧', kind: 'mat', maxStack: 99 },
  copper_wire: { id: 'copper_wire', name: 'Copper Wire', icon: '〰️', kind: 'mat', maxStack: 99 },
  stone_brick: { id: 'stone_brick', name: 'Stone Brick', icon: '🧱', kind: 'mat', maxStack: 99 },
  mana_shard: { id: 'mana_shard', name: 'Mana Shard', icon: '💎', kind: 'mat', maxStack: 99 },
  mana_core: { id: 'mana_core', name: 'Mana Core', icon: '🔮', kind: 'mat', maxStack: 99 },
  mech_frame: { id: 'mech_frame', name: 'Mech Frame', icon: '⚙️', kind: 'mat', maxStack: 99 },
  hide: { id: 'hide', name: 'Hide', icon: '🧶', kind: 'mat', maxStack: 99 },
  sinew: { id: 'sinew', name: 'Sinew', icon: '🧵', kind: 'mat', maxStack: 99 },
  bone: { id: 'bone', name: 'Bone', icon: '🦴', kind: 'mat', maxStack: 99 },
  antler: { id: 'antler', name: 'Antler', icon: '🦌', kind: 'mat', maxStack: 99 },

  berries: { id: 'berries', name: 'Wild Berries', icon: '🫐', kind: 'food', maxStack: 50, healHp: 15, healSta: 25, healMp: 0 },
  raw_meat: { id: 'raw_meat', name: 'Raw Meat', icon: '🥩', kind: 'food', maxStack: 40, healHp: 12, healSta: 15, healMp: 0 },
  cooked_meat: { id: 'cooked_meat', name: 'Roasted Meat', icon: '🍖', kind: 'food', maxStack: 40, healHp: 45, healSta: 50, healMp: 0 },
  poultice: { id: 'poultice', name: 'Hide Poultice', icon: '🩹', kind: 'food', maxStack: 20, healHp: 65, healSta: 15, healMp: 0 },
  mana_elixir: { id: 'mana_elixir', name: 'Mana Elixir', icon: '🧪', kind: 'food', maxStack: 20, healHp: 15, healSta: 10, healMp: 50 },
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
];

export function makeStack(id, count = 1) {
  const def = ITEMS[id];
  if (!def) return null;
  return { id: def.id, count: def.maxStack === 1 ? 1 : count };
}
