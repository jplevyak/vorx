// ============================================================================
// item definitions & hand-crafting recipes
// ============================================================================
export const MOB_RESIST = {
  shoreCrab:   { blunt: 1.6,  slash: 0.55, pierce: 0.65, arcane: 1.0,  weak: 'Blunt',          resist: 'Slash / Pierce' },
  coconutCrab: { blunt: 1.6,  slash: 0.60, pierce: 0.70, arcane: 1.1,  weak: 'Blunt',          resist: 'Slash / Pierce' },
  lizard:      { blunt: 1.0,  slash: 1.1,  pierce: 1.4,  arcane: 1.0,  weak: 'Pierce',         resist: 'None' },
  wolf:        { blunt: 0.75, slash: 1.4,  pierce: 1.25, arcane: 1.1,  weak: 'Slash / Pierce', resist: 'Blunt' },
  leopard:     { blunt: 0.7,  slash: 1.0,  pierce: 1.45, arcane: 1.3,  weak: 'Pierce / Arcane',resist: 'Blunt' },
  deer:        { blunt: 0.75, slash: 1.0,  pierce: 1.5,  arcane: 1.0,  weak: 'Pierce',         resist: 'Blunt' },
  rabbit:      { blunt: 1.0,  slash: 1.0,  pierce: 1.5,  arcane: 1.0,  weak: 'Pierce',         resist: 'None' },
};

export const DMG_TYPE_META = {
  slash:  { label: 'Slash',  icon: '⚔️', color: '#f87171' },
  blunt:  { label: 'Blunt',  icon: '🔨', color: '#fbbf24' },
  pierce: { label: 'Pierce', icon: '🎯', color: '#38bdf8' },
  arcane: { label: 'Arcane', icon: '✦',  color: '#c084fc' },
};

export const UNIQUE_WEAPONS_BY_CIV = {
  north: 'uniq_worldbreaker',
  south: 'uniq_sunsplitter',
  west:  'uniq_ashreaver',
  east:  'uniq_thornpiercer',
  war:   'uniq_whisperbow',
};

export const ITEMS = {
  hands:          { id: 'hands',          name: 'Hands',                 icon: '✊', kind: 'tool',  wclass: 'fist',     dmgType: 'blunt',  atkSpeed: 0.25, staCost: 5,  tier: 0, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 8,  rockDmg: 8,  crystalDmg: 10, huntDmg: 12, desc: 'Bare hands. Gather fallen fronds, stones & plants to craft your first tools.' },
  crude_axe:      { id: 'crude_axe',      name: 'Crude Frond Axe',       icon: '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21L8.5 16.5L11.8 13.4L15.6 8.2L19 4.2" fill="none" stroke="#3f6a22" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.4 20.6L8.8 16.2L12.1 13.1L15.8 8L18.8 4.4" fill="none" stroke="#6ea83b" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.2 5.2L8.4 4.1L5.2 6.8L6.1 10.6L9.8 12.1L13.8 10.2L14.5 6.8Z" fill="#7c8289" stroke="#3d4248" stroke-width="1.1" stroke-linejoin="round"/><path d="M8.4 4.4L5.6 6.8L7.2 8.9L11.6 7.4Z" fill="#a8aeb5"/><path d="M12.6 7.1L16.4 9.5M11.6 9.1L15.2 11.4" stroke="#84cc16" stroke-width="1.8" stroke-linecap="round"/></svg>', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.36, staCost: 7,  tier: 0, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 21, rockDmg: 10, crystalDmg: 12, huntDmg: 24, desc: 'Lashed grey stone & green palm-stick axe. Chops palms at half the speed of a Stone Axe.' },
  axe:            { id: 'axe',            name: 'Stone Axe',             icon: '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20.5L18.5 5.5" fill="none" stroke="#6b4423" stroke-width="3.0" stroke-linecap="round"/><path d="M5.4 20.1L18.2 5.9" fill="none" stroke="#9c6a3c" stroke-width="1.2" stroke-linecap="round"/><path d="M13.5 7.2L8.8 3.8C6.6 5.4 5.2 7.8 5.2 10.6L10.8 11.4L14.8 9.2Z" fill="#8b9198" stroke="#3f454c" stroke-width="1.1" stroke-linejoin="round"/><path d="M8.8 4.2C7.0 5.6 5.9 7.6 5.8 9.8L9.6 8.2L12.6 7.4Z" fill="#bcc2c9"/><path d="M12.8 6.8L16.2 9.4M11.7 8.4L15.1 10.9" stroke="#c89d66" stroke-width="1.6" stroke-linecap="round"/></svg>', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.34, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 42, rockDmg: 12, crystalDmg: 16, huntDmg: 28, desc: 'Two-handed Tier-1 axe. Fells Fringe timber efficiently (Slash).' },
  pickaxe:        { id: 'pickaxe',        name: 'Stone Pickaxe',         icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.34, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 14, rockDmg: 38, crystalDmg: 36, huntDmg: 22, desc: 'Two-handed Tier-1 pickaxe. Mines boulders, Fringe ore veins & crystals (Pierce).' },
  copper_axe:     { id: 'copper_axe',     name: 'Copper Axe',            icon: '🪓', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 70, rockDmg: 18, crystalDmg: 24, huntDmg: 45, desc: 'Two-handed Tier-2 axe for Heartland timber & 2× chopping power (Slash).' },
  copper_pickaxe: { id: 'copper_pickaxe', name: 'Copper Pickaxe',        icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 20, rockDmg: 72, crystalDmg: 70, huntDmg: 34, desc: 'Two-handed Tier-2 pick for Heartland ore veins & 2× mining power (Pierce).' },
  antler_pickaxe: { id: 'antler_pickaxe', name: 'Antler Pickaxe',        icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 18, rockDmg: 55, crystalDmg: 52, huntDmg: 32, desc: 'Two-handed Tier-2 reinforced antler pick for hard highland & Heartland stone.' },

  // 1-Handed Swords (Slash — fast, pairs with Off-Hand Shields & Daggers)
  copper_sword:   { id: 'copper_sword',   name: 'Copper Shortsword',     icon: '🗡️', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.27, staCost: 6,  tier: 2, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 18, rockDmg: 10, crystalDmg: 14, huntDmg: 48, desc: '1H agile blade (48 Slash · 0.27s). Pairs with Off-Hand Shields & Daggers.' },
  steel_sword:    { id: 'steel_sword',    name: 'Dominion Arming Sword', icon: '⚔️', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.27, staCost: 7,  tier: 3, axis: 'tech',    load: 1.5, maxStack: 1, treeDmg: 24, rockDmg: 14, crystalDmg: 18, huntDmg: 78, desc: 'North 1H steel sword (78 Slash · 0.27s). Pairs with Shields & Daggers.' },
  solaris_blade:  { id: 'solaris_blade',  name: 'Solaris Photonic Sabre',icon: '💠', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.23, staCost: 6,  tier: 4, axis: 'tech',    load: 2.0, maxStack: 1, treeDmg: 30, rockDmg: 22, crystalDmg: 34, huntDmg: 118, desc: 'South Capital 1H photonic sabre (118 Slash · 0.23s). Blazing fast 1H edge.' },

  // 2-Handed Swords & Battleaxes (Slash — heavy cleave, 2H)
  heavy_sword:    { id: 'heavy_sword',    name: 'Iron Greatsword',       icon: '🗡️', kind: 'tool',  wclass: 'sword2h',  dmgType: 'slash',  atkSpeed: 0.46, staCost: 11, tier: 3, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 42, rockDmg: 22, crystalDmg: 24, huntDmg: 98, desc: 'North 2H steel greatsword (98 Slash · 0.46s heavy cleave).' },
  obsidian_greatsword: { id: 'obsidian_greatsword', name: 'Obsidian Greatsword', icon: '🟣', kind: 'tool', wclass: 'sword2h', dmgType: 'arcane', atkSpeed: 0.46, staCost: 11, tier: 4, axis: 'magic', load: 3, maxStack: 1, twoHanded: true, treeDmg: 40, rockDmg: 30, crystalDmg: 58, huntDmg: 145, desc: 'West Capital 2H runed greatsword (145 Arcane · 0.46s). Cleaves through armor.' },
  battle_axe:     { id: 'battle_axe',     name: 'Copper Battleaxe',      icon: '🪓', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.44, staCost: 10, tier: 2, axis: 'tech',    load: 1.5, maxStack: 1, twoHanded: true, treeDmg: 62, rockDmg: 16, crystalDmg: 22, huntDmg: 72, desc: '2H forged war-axe (72 Slash · 0.44s). Heavy overhead chop.' },
  dominion_greataxe: { id: 'dominion_greataxe', name: 'Dominion Greataxe', icon: '🪓', kind: 'tool', wclass: 'axe',   dmgType: 'slash',  atkSpeed: 0.50, staCost: 13, tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, twoHanded: true, treeDmg: 95, rockDmg: 28, crystalDmg: 30, huntDmg: 142, desc: 'North Capital 2H executioner axe (142 Slash · 0.50s).' },

  // Maces & Warhammers (Blunt — crushes armored shells & stone)
  stone_club:     { id: 'stone_club',     name: 'Stone War-Club',        icon: '🏏', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.36, staCost: 8,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 14, rockDmg: 26, crystalDmg: 20, huntDmg: 36, desc: '1H heavy stone cudgel (36 Blunt · 0.36s). Crushes armored crabs.' },
  copper_mace:    { id: 'copper_mace',    name: 'Flanged Copper Mace',   icon: '🔨', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.35, staCost: 8,  tier: 2, axis: 'tech',    load: 1, maxStack: 1, treeDmg: 16, rockDmg: 34, crystalDmg: 28, huntDmg: 60, desc: '1H flanged mace (60 Blunt · 0.35s). Pairs with Off-Hand Shields.' },
  steel_warhammer:{ id: 'steel_warhammer',name: 'Dominion Warhammer',    icon: '⚒️', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.52, staCost: 12, tier: 3, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 24, rockDmg: 64, crystalDmg: 45, huntDmg: 115, desc: 'North 2H crushing hammer (115 Blunt · 0.52s). Shatters shells & boulders.' },
  heartwood_maul: { id: 'heartwood_maul', name: 'Heartwood Spirit Maul', icon: '🌿', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.48, staCost: 11, tier: 4, axis: 'magic',   load: 2.5, maxStack: 1, twoHanded: true, treeDmg: 30, rockDmg: 58, crystalDmg: 52, huntDmg: 138, healOnHit: 8, desc: 'East Capital 2H living maul (138 Blunt · +8 HP per hit).' },

  // Spears & Lances (Pierce — extended melee reach, 1H pairs with Shields!)
  bone_spear:     { id: 'bone_spear',     name: 'Bone Hunting Spear',    icon: '🔱', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.33, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, range: 8.5, treeDmg: 14, rockDmg: 12, crystalDmg: 16, huntDmg: 58, desc: '1H spear (58 Pierce · 8.5 m reach). Pairs with Shields.' },
  copper_spear:   { id: 'copper_spear',   name: 'Copper War-Pike',       icon: '🔱', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.33, staCost: 7,  tier: 2, axis: 'tech',    load: 1, maxStack: 1, range: 9.0, treeDmg: 16, rockDmg: 18, crystalDmg: 20, huntDmg: 78, desc: '1H reinforced pike (78 Pierce · 9 m reach). Pairs with Shields.' },
  solaris_lance:  { id: 'solaris_lance',  name: 'Solaris Photonic Lance',icon: '⚡', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.30, staCost: 8,  tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, range: 9.8, treeDmg: 22, rockDmg: 28, crystalDmg: 44, huntDmg: 128, desc: 'South Capital 1H photonic lance (128 Pierce · 9.8 m reach).' },

  // Bows (Fast Ranged Pierce) & Crossbows (Heavy Slow Ranged Pierce)
  hunter_bow:     { id: 'hunter_bow',     name: "Hunter's Bow",          icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', atkSpeed: 0.27, staCost: 6,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, range: 26, treeDmg: 8, rockDmg: 6, crystalDmg: 10, huntDmg: 56, desc: 'Fast 2H hunting bow (56 Pierce · 0.27s · 26 m reach).' },
  verdant_longbow:{ id: 'verdant_longbow',name: 'Verdant Spirit Longbow',icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', atkSpeed: 0.23, staCost: 6,  tier: 3, axis: 'magic',   load: 1.5, maxStack: 1, twoHanded: true, range: 38, treeDmg: 10, rockDmg: 8, crystalDmg: 18, huntDmg: 90, desc: 'East fast spirit-wood bow (90 Pierce · 0.23s · 38 m reach).' },
  heavy_crossbow: { id: 'heavy_crossbow', name: 'Iron-Crank Crossbow',   icon: '🎯', kind: 'tool',  wclass: 'crossbow', dmgType: 'pierce', atkSpeed: 0.68, staCost: 9,  tier: 2, axis: 'tech',    load: 1.5, maxStack: 1, twoHanded: true, range: 36, treeDmg: 10, rockDmg: 14, crystalDmg: 16, huntDmg: 112, desc: 'Heavy slow 2H crossbow (112 Pierce · 0.68s · 36 m high impact).' },
  siege_arbalest: { id: 'siege_arbalest', name: 'Dominion Siege Arbalest',icon: '🎯', kind: 'tool', wclass: 'crossbow', dmgType: 'pierce', atkSpeed: 0.78, staCost: 11, tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, twoHanded: true, range: 48, treeDmg: 14, rockDmg: 24, crystalDmg: 24, huntDmg: 175, desc: 'North Capital slow 2H arbalest (175 Pierce · 0.78s · 48 m).' },

  // Firearms & Energy Weapons
  autocannon:     { id: 'autocannon',     name: 'Heavy Autocannon',      icon: '🔫', kind: 'gun',   wclass: 'gun',      dmgType: 'pierce', atkSpeed: 0.24, staCost: 0,  tier: 3, axis: 'tech',    load: 4, maxStack: 1, twoHanded: true, treeDmg: 18, rockDmg: 30, crystalDmg: 28, huntDmg: 85, range: 38, desc: 'North 2H kinetic repeater firing shells up to 38 m (85 Pierce).' },
  laser_rifle:    { id: 'laser_rifle',    name: 'Solaris Laser Rifle',   icon: '⚡', kind: 'laser', wclass: 'gun',      dmgType: 'arcane', atkSpeed: 0.18, staCost: 0,  tier: 4, axis: 'tech',    load: 4, maxStack: 1, twoHanded: true, treeDmg: 22, rockDmg: 42, crystalDmg: 60, huntDmg: 96, range: 55, desc: 'South 2H photonic beam rifle (55 m reach, 96 Arcane).' },

  // Unique Uncraftable One-Off Relic Weapons (Found ONLY in Ancient Ruins)
  uniq_sunsplitter:  { id: 'uniq_sunsplitter',  name: '☀️ Sunsplitter',        icon: '☀️', kind: 'tool', wclass: 'sword1h', dmgType: 'slash',  atkSpeed: 0.23, staCost: 5,  unique: true, axis: 'tech',    load: 1.5, maxStack: 1, treeDmg: 36, rockDmg: 24, crystalDmg: 48, huntDmg: 132, special: 'solar_flare',  desc: 'UNIQUE RELIC (Uncraftable): South 1H solar sabre (132 Slash). Every 3rd hit erupts for +55 Arcane dmg & +15 STA.' },
  uniq_ashreaver:    { id: 'uniq_ashreaver',    name: '🩸 Ashreaver',          icon: '🩸', kind: 'tool', wclass: 'axe',     dmgType: 'slash',  atkSpeed: 0.45, staCost: 10, unique: true, axis: 'magic',   load: 2.0, maxStack: 1, twoHanded: true, treeDmg: 85, rockDmg: 28, crystalDmg: 40, huntDmg: 158, special: 'soul_leech',   desc: 'UNIQUE RELIC (Uncraftable): West 2H demon-forged greataxe (158 Slash). Drains 20% of damage dealt as Health.' },
  uniq_worldbreaker: { id: 'uniq_worldbreaker', name: '⚡ Worldbreaker',       icon: '⚡', kind: 'tool', wclass: 'mace',    dmgType: 'blunt',  atkSpeed: 0.54, staCost: 12, unique: true, axis: 'tech',    load: 2.0, maxStack: 1, twoHanded: true, treeDmg: 40, rockDmg: 95, crystalDmg: 65, huntDmg: 165, special: 'shockwave',    desc: 'UNIQUE RELIC (Uncraftable): North 2H seismic maul (165 Blunt). Deals 45% AoE shockwave damage within 6 m.' },
  uniq_thornpiercer: { id: 'uniq_thornpiercer', name: '🌿 Thornpiercer',       icon: '🌿', kind: 'tool', wclass: 'spear',   dmgType: 'pierce', atkSpeed: 0.29, staCost: 6,  unique: true, axis: 'magic',   load: 1.5, maxStack: 1, range: 10.5, treeDmg: 26, rockDmg: 20, crystalDmg: 42, huntDmg: 125, special: 'verdant_drain', desc: 'UNIQUE RELIC (Uncraftable): East 1H living spear (125 Pierce · 10.5 m). Restores +18 MP & +8 HP on every hit.' },
  uniq_whisperbow:   { id: 'uniq_whisperbow',   name: '🌙 Whisperwind Recurve',icon: '🌙', kind: 'tool', wclass: 'bow',     dmgType: 'pierce', atkSpeed: 0.19, staCost: 0,  unique: true, axis: 'neutral', load: 0,   maxStack: 1, twoHanded: true, range: 46, treeDmg: 12, rockDmg: 10, crystalDmg: 22, huntDmg: 110, special: 'silent_crit',  desc: 'UNIQUE RELIC (Uncraftable): War-Zone recurve bow (110 Pierce · 0.19s · 46 m). 0 Stamina cost & 35% double-dmg crit.' },

  hammer:         { id: 'hammer',         name: 'Build Hammer',          icon: '🔨', kind: 'build', wclass: 'hammer',   dmgType: 'blunt',  atkSpeed: 0.32, staCost: 6,  axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 10, rockDmg: 10, crystalDmg: 10, huntDmg: 12, desc: 'Two-handed builder. Constructs structures, machines, belts & rafts.' },
  staff:          { id: 'staff',          name: 'Mana Focus',            icon: '✦',  kind: 'mana',  wclass: 'staff',    dmgType: 'arcane', atkSpeed: 0.34, staCost: 0,  axis: 'magic',   load: 3, maxStack: 1, treeDmg: 10, rockDmg: 18, crystalDmg: 50, huntDmg: 36, desc: 'Channels Mana spells ([R] switch) & harvests crystals.' },
  arcane_conduit: { id: 'arcane_conduit', name: 'Arcane Conduit',        icon: '🔮', kind: 'mana',  wclass: 'staff',    dmgType: 'arcane', atkSpeed: 0.30, staCost: 0,  axis: 'magic',   load: 5, maxStack: 1, treeDmg: 16, rockDmg: 28, crystalDmg: 95, huntDmg: 48, lightR: 22, desc: 'Tier-2 staff: boosted spells, 22 m light & fast crystal harvest.' },
  torch:          { id: 'torch',          name: 'Torch',                 icon: '🔥', kind: 'tool',  wclass: 'torch',    dmgType: 'blunt',  atkSpeed: 0.30, staCost: 5,  axis: 'neutral', load: 0, maxStack: 1, treeDmg: 10, rockDmg: 8, crystalDmg: 10, huntDmg: 16, desc: 'Emits warm flickering firelight above water.' },

  frond:          { id: 'frond',          name: 'Palm Frond',            icon: '🌴', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Fallen palm frond. Combine with Stone for a Crude Axe, or weave into a Crude Bag.' },
  wood:           { id: 'wood',           name: 'Logs',                  icon: '🪵', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Palm & timber logs felled with an axe. Used for Log Rafts, walls, doors & tools.' },
  resin:          { id: 'resin',          name: 'Pine Resin',            icon: '🍯', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Flammable amber sap harvested from Pine trees on outer continents. Used for torches.' },
  bag_crude:      { id: 'bag_crude',      name: 'Crude Frond Bag',       icon: '🎒', kind: 'bag',  bagTier: 1, axis: 'neutral', load: 0, maxStack: 1, desc: 'Woven palm-frond pouch: expands your hotbar from 2 to all 10 hotkey slots (1–0)!' },
  bag_woven:      { id: 'bag_woven',      name: 'Woven Hide Pack',       icon: '🎒', kind: 'bag',  bagTier: 2, axis: 'neutral', load: 0, maxStack: 1, desc: 'Stitched hide pack: unlocks 2 full hotbar sets (20 quick slots).' },
  bag_satchel:    { id: 'bag_satchel',    name: "Explorer's Satchel",    icon: '🎒', kind: 'bag',  bagTier: 3, axis: 'neutral', load: 0, maxStack: 1, desc: 'Reinforced expedition satchel: unlocks 4 full hotbar sets (40 quick slots).' },
  bag_grand:      { id: 'bag_grand',      name: 'Grandmaster Pack',      icon: '🎒', kind: 'bag',  bagTier: 4, axis: 'neutral', load: 0, maxStack: 1, desc: 'Masterwork multi-pouch harness: unlocks all 8 hotbar sets (80 quick slots).' },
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

  // Tiered Cooked Meals (Max-Stat Buff Slot) & Infusions (Regen-Speed Buff Slot)
  meal_skewer:   { id: 'meal_skewer',   name: 'Seared Skewer',            icon: '🍢', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 35,  healSta: 40,  healMp: 0,   buffSlot: 'meal',  buffDur: 180, buff: { maxHp: 20, maxSta: 15 }, desc: 'T1 Campfire meal: +35 HP, +40 STA & +20 Max HP / +15 Max STA (3m).' },
  meal_broth:    { id: 'meal_broth',    name: 'Charred Bone Broth',       icon: '🥣', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 25,  healSta: 45,  healMp: 15,  buffSlot: 'meal',  buffDur: 180, buff: { maxSta: 25, maxMp: 15 }, desc: 'T1 Campfire broth: +25 HP, +45 STA & +25 Max STA / +15 Max MP (3m).' },
  drink_tea:     { id: 'drink_tea',     name: 'Wild Berry Tea',           icon: '🍵', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 20,  healSta: 35,  healMp: 20,  buffSlot: 'drink', buffDur: 180, buff: { hpRegen: 1.5, staRegenMult: 0.35 }, desc: 'T1 Campfire tea: +1.5 HP/s & +35% Stamina regen (3m).' },
  meal_stew:     { id: 'meal_stew',     name: "Hunter's Bone Stew",       icon: '🍲', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 65,  healSta: 65,  healMp: 15,  buffSlot: 'meal',  buffDur: 300, buff: { maxHp: 45, maxSta: 35 }, desc: 'T2 Hearth stew: +65 HP/STA & +45 Max HP / +35 Max STA (5m).' },
  meal_roast:    { id: 'meal_roast',    name: 'Crystal-Glazed Roast',     icon: '🍖', kind: 'food', axis: 'magic',   load: 0, maxStack: 40, healHp: 55,  healSta: 45,  healMp: 55,  buffSlot: 'meal',  buffDur: 300, buff: { maxHp: 35, maxMp: 45 }, desc: 'T2 Hearth roast: +55 HP/MP & +35 Max HP / +45 Max MP (5m).' },
  drink_infuse:  { id: 'drink_infuse',  name: 'Arcane Herb Infusion',     icon: '🫖', kind: 'food', axis: 'magic',   load: 0, maxStack: 40, healHp: 25,  healSta: 40,  healMp: 65,  buffSlot: 'drink', buffDur: 300, buff: { mpRegenMult: 0.60, staRegenMult: 0.35 }, desc: 'T2 Hearth brew: +60% Mana regen & +35% Stamina regen (5m).' },
  drink_marrow:  { id: 'drink_marrow',  name: 'Spiced Marrow Tonic',      icon: '🍺', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 50,  healSta: 55,  healMp: 15,  buffSlot: 'drink', buffDur: 300, buff: { hpRegen: 4.0, staRegenMult: 0.55 }, desc: 'T2 Hearth tonic: +4.0 HP/s & +55% Stamina regen (5m).' },
  meal_warfeast: { id: 'meal_warfeast', name: 'Dominion War-Feast',       icon: '🥩', kind: 'food', axis: 'tech',    load: 0, maxStack: 40, healHp: 110, healSta: 110, healMp: 30,  buffSlot: 'meal',  buffDur: 480, buff: { maxHp: 85, maxSta: 70 }, desc: 'T3 Forge feast: +110 HP/STA & +85 Max HP / +70 Max STA (8m).' },
  meal_banquet:  { id: 'meal_banquet',  name: 'Astral Convergence Banquet',icon: '🍽️', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 120, healSta: 100, healMp: 120, buffSlot: 'meal',  buffDur: 480, buff: { maxHp: 70, maxSta: 60, maxMp: 80 }, desc: 'T3 Forge banquet: +70 Max HP, +60 Max STA & +80 Max MP (8m).' },
  drink_consomme:{ id: 'drink_consomme',name: 'Verdant Dew Consommé',     icon: '🍸', kind: 'food', axis: 'magic',   load: 0, maxStack: 40, healHp: 90,  healSta: 90,  healMp: 90,  buffSlot: 'drink', buffDur: 480, buff: { hpRegen: 8.0, staRegenMult: 0.90, mpRegenMult: 0.90 }, desc: 'T3 Forge elixir: +8 HP/s, +90% STA regen & +90% MP regen (8m).' },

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
  { id: 'r_crude_axe', out: 'crude_axe', count: 1, cost: { frond: 2, stone: 2 }, desc: 'First tool: chop palm trees for timber & fiber' },
  { id: 'r_bag_crude', out: 'bag_crude', count: 1, cost: { frond: 4, fiber: 4, wood: 2 }, desc: 'Unlocks all 10 hotkey boxes (1–0)' },
  { id: 'r_bag_woven', out: 'bag_woven', count: 1, cost: { hide: 4, fiber: 6, wood: 4 }, desc: 'Unlocks 2 hotkey bars (↑/↓ switch)' },
  { id: 'r_bag_satchel', out: 'bag_satchel', count: 1, cost: { hide: 6, sinew: 4, copper_ingot: 3 }, desc: 'Unlocks 4 hotkey bars' },
  { id: 'r_bag_grand', out: 'bag_grand', count: 1, cost: { steel_plate: 4, mana_core: 1, hide: 6, copper_wire: 4 }, desc: 'Unlocks all 8 hotkey bars' },
  { id: 'r_axe', out: 'axe', count: 1, cost: { wood: 3, stone: 2 }, desc: 'Chops trees quickly' },
  { id: 'r_pickaxe', out: 'pickaxe', count: 1, cost: { wood: 3, stone: 3 }, desc: 'Mines boulders, ore & crystals' },
  { id: 'r_hammer', out: 'hammer', count: 1, cost: { wood: 4, stone: 3 }, desc: 'Base building tool' },
  { id: 'r_torch', out: 'torch', count: 1, cost: { wood: 2, fiber: 1, resin: 2 }, desc: 'Pine-resin torch for night light' },
  { id: 'r_cook_meat', out: 'cooked_meat', count: 1, cost: { raw_meat: 1, wood: 1 }, desc: '+45 HP, +50 STA' },
  { id: 'r_spear', out: 'bone_spear', count: 1, cost: { wood: 2, bone: 2, sinew: 1 }, desc: '1H Pierce spear (58 dmg, 8.5 m)' },
  { id: 'r_club', out: 'stone_club', count: 1, cost: { wood: 2, stone: 3 }, desc: '1H Blunt club (36 dmg, crushes crabs)' },
  { id: 'r_copper_sword', out: 'copper_sword', count: 1, cost: { copper_ingot: 2, wood: 1, sinew: 1 }, desc: '1H Slash shortsword (48 dmg, fast)' },
  { id: 'r_copper_mace', out: 'copper_mace', count: 1, cost: { copper_ingot: 3, wood: 2 }, desc: '1H Blunt flanged mace (60 dmg)' },
  { id: 'r_copper_spear', out: 'copper_spear', count: 1, cost: { copper_ingot: 2, wood: 3, sinew: 1 }, desc: '1H Pierce war-pike (78 dmg, 9 m)' },
  { id: 'r_battle_axe', out: 'battle_axe', count: 1, cost: { copper_ingot: 4, wood: 2, sinew: 1 }, desc: '2H Slash battleaxe (72 dmg)' },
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
  { id: 'wb_bow', out: 'hunter_bow', count: 1, cost: { wood: 3, sinew: 2, bone: 2 }, desc: 'Fast 2H hunting bow (56 Pierce · 26 m)' },
  { id: 'wb_crossbow', out: 'heavy_crossbow', count: 1, cost: { copper_ingot: 3, wood: 3, sinew: 2 }, desc: 'Slow heavy 2H crossbow (112 Pierce · 36 m)' },
  { id: 'wb_verdant_bow', out: 'verdant_longbow', count: 1, cost: { wood: 4, sinew: 3, spirit_dew: 1 }, desc: 'East fast spirit bow (90 Pierce · 38 m)' },
  { id: 'wb_steel_sword', out: 'steel_sword', count: 1, cost: { steel_plate: 2, copper_ingot: 1, wood: 1 }, desc: 'North 1H steel sword (78 Slash · pairs w/ shield)' },
  { id: 'wb_warhammer', out: 'steel_warhammer', count: 1, cost: { steel_plate: 3, wood: 2, coal: 1 }, desc: 'North 2H crushing warhammer (115 Blunt)' },
  { id: 'wb_greataxe', out: 'dominion_greataxe', count: 1, cost: { steel_plate: 5, coal: 3, wood: 2 }, desc: 'North Capital 2H greataxe (142 Slash)' },
  { id: 'wb_arbalest', out: 'siege_arbalest', count: 1, cost: { steel_plate: 4, mech_frame: 1, sinew: 3 }, desc: 'North Capital slow arbalest (175 Pierce · 48 m)' },
  { id: 'wb_solaris_blade', out: 'solaris_blade', count: 1, cost: { silicon: 3, optic_chip: 2, steel_plate: 1 }, desc: 'South Capital 1H photonic sabre (118 Slash)' },
  { id: 'wb_solaris_lance', out: 'solaris_lance', count: 1, cost: { silicon: 3, optic_chip: 2, copper_wire: 2 }, desc: 'South Capital 1H lance (128 Pierce · 9.8 m)' },
  { id: 'wb_obs_sword', out: 'obsidian_greatsword', count: 1, cost: { stone_brick: 4, mana_core: 2, void_salt: 2 }, desc: 'West Capital 2H greatsword (145 Arcane)' },
  { id: 'wb_heart_maul', out: 'heartwood_maul', count: 1, cost: { wood: 6, root_heart: 1, spirit_dew: 2 }, desc: 'East Capital 2H maul (138 Blunt · +8 HP/hit)' },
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

export const COOKING_RECIPES = [
  // Tier 1: Campfire (2 ingredients)
  { id: 'ck_skewer',   tier: 1, out: 'meal_skewer',    count: 2, cost: { raw_meat: 1, berries: 2 }, desc: '+35 HP/40 STA · +20 Max HP, +15 Max STA (3m)' },
  { id: 'ck_broth',    tier: 1, out: 'meal_broth',     count: 2, cost: { bone: 1, fiber: 2 }, desc: '+25 HP/45 STA · +25 Max STA, +15 Max MP (3m)' },
  { id: 'ck_tea',      tier: 1, out: 'drink_tea',      count: 2, cost: { berries: 3, fiber: 2 }, desc: 'Regen Tonic: +1.5 HP/s & +35% STA Regen (3m)' },
  // Tier 2: Iron Hearth & Cauldron (3 ingredients)
  { id: 'ck_stew',     tier: 2, out: 'meal_stew',      count: 2, cost: { raw_meat: 2, bone: 1, berries: 2 }, desc: '+65 HP/STA · +45 Max HP, +35 Max STA (5m)' },
  { id: 'ck_roast',    tier: 2, out: 'meal_roast',     count: 2, cost: { raw_meat: 2, mana_shard: 2, fiber: 2 }, desc: '+55 HP/MP · +35 Max HP, +45 Max MP (5m)' },
  { id: 'ck_infuse',   tier: 2, out: 'drink_infuse',   count: 2, cost: { berries: 3, mana_shard: 2, fiber: 2 }, desc: 'Regen Tonic: +60% MP Regen & +35% STA Regen (5m)' },
  { id: 'ck_marrow',   tier: 2, out: 'drink_marrow',   count: 2, cost: { bone: 2, berries: 2, fiber: 2 }, desc: 'Regen Tonic: +4.0 HP/s & +55% STA Regen (5m)' },
  // Tier 3: Arcane Culinary Forge (4–5 cardinal ingredients)
  { id: 'ck_warfeast', tier: 3, out: 'meal_warfeast',  count: 2, cost: { raw_meat: 3, bone: 2, void_salt: 1, berries: 3 }, desc: '+110 HP/STA · +85 Max HP, +70 Max STA (8m)' },
  { id: 'ck_banquet',  tier: 3, out: 'meal_banquet',   count: 2, cost: { raw_meat: 2, spirit_dew: 1, void_salt: 1, mana_shard: 2, root_heart: 1 }, desc: '+120 HP/MP · +70 Max HP, +60 Max STA, +80 Max MP (8m)' },
  { id: 'ck_consomme', tier: 3, out: 'drink_consomme', count: 2, cost: { spirit_dew: 2, berries: 3, root_heart: 1, fiber: 2 }, desc: 'Regen Elixir: +8 HP/s, +90% STA & +90% MP Regen (8m)' },
];

export function makeStack(id, count = 1) {
  const def = ITEMS[id];
  if (!def) return null;
  return { id: def.id, count: def.maxStack === 1 ? 1 : count };
}
