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
  hands:          { id: 'hands',          name: 'Hands',                 icon: '✊', kind: 'tool',  wclass: 'fist',     dmgType: 'blunt',  atkSpeed: 0.25, staCost: 5,  tier: 0, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 8,  rockDmg: 8,  crystalDmg: 10, huntDmg: 4, reach: 2.6, desc: 'Bare hands. Gather fallen fronds, stones & plants to craft your first tools. Poor for hunting: weak, and only at arm\'s length.' },
  crude_axe:      { id: 'crude_axe',      name: 'Crude Frond Axe',       icon: '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21L8.5 16.5L11.8 13.4L15.6 8.2L19 4.2" fill="none" stroke="#3f6a22" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.4 20.6L8.8 16.2L12.1 13.1L15.8 8L18.8 4.4" fill="none" stroke="#6ea83b" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.2 5.2L8.4 4.1L5.2 6.8L6.1 10.6L9.8 12.1L13.8 10.2L14.5 6.8Z" fill="#7c8289" stroke="#3d4248" stroke-width="1.1" stroke-linejoin="round"/><path d="M8.4 4.4L5.6 6.8L7.2 8.9L11.6 7.4Z" fill="#a8aeb5"/><path d="M12.6 7.1L16.4 9.5M11.6 9.1L15.2 11.4" stroke="#84cc16" stroke-width="1.8" stroke-linecap="round"/></svg>', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.36, staCost: 7,  tier: 0, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 21, rockDmg: 10, crystalDmg: 12, huntDmg: 24, reach: 3.2, desc: 'Lashed grey stone & green palm-stick axe. Chops palms at half the speed of a Stone Axe.' },
  axe:            { id: 'axe',            name: 'Stone Axe',             icon: '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20.5L18.5 5.5" fill="none" stroke="#6b4423" stroke-width="3.0" stroke-linecap="round"/><path d="M5.4 20.1L18.2 5.9" fill="none" stroke="#9c6a3c" stroke-width="1.2" stroke-linecap="round"/><path d="M13.5 7.2L8.8 3.8C6.6 5.4 5.2 7.8 5.2 10.6L10.8 11.4L14.8 9.2Z" fill="#8b9198" stroke="#3f454c" stroke-width="1.1" stroke-linejoin="round"/><path d="M8.8 4.2C7.0 5.6 5.9 7.6 5.8 9.8L9.6 8.2L12.6 7.4Z" fill="#bcc2c9"/><path d="M12.8 6.8L16.2 9.4M11.7 8.4L15.1 10.9" stroke="#c89d66" stroke-width="1.6" stroke-linecap="round"/></svg>', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.34, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 42, rockDmg: 12, crystalDmg: 16, huntDmg: 28, reach: 3.2, desc: 'Two-handed Tier-1 axe. Fells Fringe timber efficiently (Slash).' },
  pickaxe:        { id: 'pickaxe',        name: 'Stone Pickaxe',         icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.34, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 14, rockDmg: 38, crystalDmg: 36, huntDmg: 22, reach: 3.2, desc: 'Two-handed Tier-1 pickaxe. Mines boulders, Fringe ore veins & crystals (Pierce).' },
  copper_axe:     { id: 'copper_axe',     name: 'Copper Axe',            icon: '🪓', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 70, rockDmg: 18, crystalDmg: 24, huntDmg: 45, reach: 3.2, desc: 'Two-handed Tier-2 axe for Heartland timber & 2× chopping power (Slash).' },
  copper_pickaxe: { id: 'copper_pickaxe', name: 'Copper Pickaxe',        icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 20, rockDmg: 72, crystalDmg: 70, huntDmg: 34, reach: 3.2, desc: 'Two-handed Tier-2 pick for Heartland ore veins & 2× mining power (Pierce).' },
  antler_pickaxe: { id: 'antler_pickaxe', name: 'Antler Pickaxe',        icon: '⛏', kind: 'tool',  wclass: 'pick',     dmgType: 'pierce', atkSpeed: 0.32, staCost: 7,  tier: 2, axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 18, rockDmg: 55, crystalDmg: 52, huntDmg: 32, reach: 3.2, desc: 'Two-handed Tier-2 reinforced antler pick for hard highland & Heartland stone.' },

  // 1-Handed Swords (Slash — fast, pairs with Off-Hand Shields & Daggers)
  copper_sword:   { id: 'copper_sword',   name: 'Copper Shortsword',     icon: '🗡️', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.27, staCost: 6,  tier: 2, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 18, rockDmg: 10, crystalDmg: 14, huntDmg: 48, reach: 3.6, desc: '1H agile blade (48 Slash · 0.27s). Pairs with Off-Hand Shields & Daggers.' },
  steel_sword:    { id: 'steel_sword',    name: 'Dominion Arming Sword', icon: '⚔️', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.27, staCost: 7,  tier: 3, axis: 'tech',    load: 1.5, maxStack: 1, treeDmg: 24, rockDmg: 14, crystalDmg: 18, huntDmg: 78, reach: 3.6, desc: 'North 1H steel sword (78 Slash · 0.27s). Pairs with Shields & Daggers.' },
  solaris_blade:  { id: 'solaris_blade',  name: 'Solaris Photonic Sabre',icon: '💠', kind: 'tool',  wclass: 'sword1h',  dmgType: 'slash',  atkSpeed: 0.23, staCost: 6,  tier: 4, axis: 'tech',    load: 2.0, maxStack: 1, treeDmg: 30, rockDmg: 22, crystalDmg: 34, huntDmg: 118, reach: 3.6, desc: 'South Capital 1H photonic sabre (118 Slash · 0.23s). Blazing fast 1H edge.' },

  // 2-Handed Swords & Battleaxes (Slash — heavy cleave, 2H)
  heavy_sword:    { id: 'heavy_sword',    name: 'Iron Greatsword',       icon: '🗡️', kind: 'tool',  wclass: 'sword2h',  dmgType: 'slash',  atkSpeed: 0.46, staCost: 11, tier: 3, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 42, rockDmg: 22, crystalDmg: 24, huntDmg: 98, reach: 4.2, desc: 'North 2H steel greatsword (98 Slash · 0.46s heavy cleave).' },
  obsidian_greatsword: { id: 'obsidian_greatsword', name: 'Obsidian Greatsword', icon: '🟣', kind: 'tool', wclass: 'sword2h', dmgType: 'arcane', atkSpeed: 0.46, staCost: 11, tier: 4, axis: 'magic', load: 3, maxStack: 1, twoHanded: true, treeDmg: 40, rockDmg: 30, crystalDmg: 58, huntDmg: 145, reach: 4.2, desc: 'West Capital 2H runed greatsword (145 Arcane · 0.46s). Cleaves through armor.' },
  battle_axe:     { id: 'battle_axe',     name: 'Copper Battleaxe',      icon: '🪓', kind: 'tool',  wclass: 'axe',      dmgType: 'slash',  atkSpeed: 0.44, staCost: 10, tier: 2, axis: 'tech',    load: 1.5, maxStack: 1, twoHanded: true, treeDmg: 62, rockDmg: 16, crystalDmg: 22, huntDmg: 72, reach: 4.2, desc: '2H forged war-axe (72 Slash · 0.44s). Heavy overhead chop.' },
  dominion_greataxe: { id: 'dominion_greataxe', name: 'Dominion Greataxe', icon: '🪓', kind: 'tool', wclass: 'axe',   dmgType: 'slash',  atkSpeed: 0.50, staCost: 13, tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, twoHanded: true, treeDmg: 95, rockDmg: 28, crystalDmg: 30, huntDmg: 142, reach: 4.2, desc: 'North Capital 2H executioner axe (142 Slash · 0.50s).' },

  // Maces & Warhammers (Blunt — crushes armored shells & stone)
  stone_club:     { id: 'stone_club',     name: 'Stone War-Club',        icon: '🏏', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.36, staCost: 8,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, treeDmg: 14, rockDmg: 26, crystalDmg: 20, huntDmg: 36, reach: 3.6, desc: '1H heavy stone cudgel (36 Blunt · 0.36s). Crushes armored crabs.' },
  copper_mace:    { id: 'copper_mace',    name: 'Flanged Copper Mace',   icon: '🔨', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.35, staCost: 8,  tier: 2, axis: 'tech',    load: 1, maxStack: 1, treeDmg: 16, rockDmg: 34, crystalDmg: 28, huntDmg: 60, reach: 3.6, desc: '1H flanged mace (60 Blunt · 0.35s). Pairs with Off-Hand Shields.' },
  steel_warhammer:{ id: 'steel_warhammer',name: 'Dominion Warhammer',    icon: '⚒️', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.52, staCost: 12, tier: 3, axis: 'tech',    load: 2, maxStack: 1, twoHanded: true, treeDmg: 24, rockDmg: 64, crystalDmg: 45, huntDmg: 115, reach: 4.2, desc: 'North 2H crushing hammer (115 Blunt · 0.52s). Shatters shells & boulders.' },
  heartwood_maul: { id: 'heartwood_maul', name: 'Heartwood Spirit Maul', icon: '🌿', kind: 'tool',  wclass: 'mace',     dmgType: 'blunt',  atkSpeed: 0.48, staCost: 11, tier: 4, axis: 'magic',   load: 2.5, maxStack: 1, twoHanded: true, treeDmg: 30, rockDmg: 58, crystalDmg: 52, huntDmg: 138, reach: 4.2, healOnHit: 8, desc: 'East Capital 2H living maul (138 Blunt · +8 HP per hit).' },

  // Spears & Lances (Pierce — extended melee reach, 1H pairs with Shields!)
  wooden_spear: { id: 'wooden_spear', name: 'Sharpened Spear', icon: '🔱', kind: 'tool', wclass: 'spear', dmgType: 'pierce', atkSpeed: 0.4, staCost: 6, tier: 0, axis: 'neutral', load: 0, maxStack: 1, range: 6.5, treeDmg: 5, rockDmg: 4, crystalDmg: 5, huntDmg: 26, desc: 'First spear (26 Pierce · 6.5 m reach): twice as far as an axe. Good against deer and wolves.' },
  bone_spear:     { id: 'bone_spear',     name: 'Bone Hunting Spear',    icon: '🔱', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.33, staCost: 7,  tier: 1, axis: 'neutral', load: 0, maxStack: 1, range: 8.5, treeDmg: 14, rockDmg: 12, crystalDmg: 16, huntDmg: 58, desc: '1H spear (58 Pierce · 8.5 m reach). Pairs with Shields.' },
  copper_spear:   { id: 'copper_spear',   name: 'Copper War-Pike',       icon: '🔱', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.33, staCost: 7,  tier: 2, axis: 'tech',    load: 1, maxStack: 1, range: 9.0, treeDmg: 16, rockDmg: 18, crystalDmg: 20, huntDmg: 78, desc: '1H reinforced pike (78 Pierce · 9 m reach). Pairs with Shields.' },
  heartwood_spear: { id: 'heartwood_spear', name: 'Heartwood Thornspear', icon: '🌿', kind: 'tool', wclass: 'spear', dmgType: 'pierce', atkSpeed: 0.32, staCost: 7, tier: 2, axis: 'magic', load: 1, maxStack: 1, range: 9.2, treeDmg: 16, rockDmg: 16, crystalDmg: 24, huntDmg: 88, healOnHit: 3, desc: 'East 1H living spear (88 Pierce · 9.2 m reach · +3 HP per hit). Pairs with Shields.' },
  obsidian_spear: { id: 'obsidian_spear', name: 'Obsidian Hexspear', icon: '🟣', kind: 'tool', wclass: 'spear', dmgType: 'arcane', atkSpeed: 0.32, staCost: 7, tier: 2, axis: 'magic', load: 1, maxStack: 1, range: 9.2, treeDmg: 14, rockDmg: 18, crystalDmg: 34, huntDmg: 92, desc: 'West 1H runed spear (92 Arcane · 9.2 m reach). Pairs with Shields.' },
  steel_pike: { id: 'steel_pike', name: 'Dominion Long Pike', icon: '🔱', kind: 'tool', wclass: 'spear', dmgType: 'pierce', atkSpeed: 0.42, staCost: 9, tier: 3, axis: 'tech', load: 2, maxStack: 1, range: 10.2, treeDmg: 20, rockDmg: 22, crystalDmg: 22, huntDmg: 124, twoHanded: true, desc: 'North 2H steel pike (124 Pierce · 10.2 m reach). The longest that can be forged.' },
  solaris_lance:  { id: 'solaris_lance',  name: 'Solaris Photonic Lance',icon: '⚡', kind: 'tool',  wclass: 'spear',    dmgType: 'pierce', atkSpeed: 0.30, staCost: 8,  tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, range: 9.8, treeDmg: 22, rockDmg: 28, crystalDmg: 44, huntDmg: 128, desc: 'South Capital 1H photonic lance (128 Pierce · 9.8 m reach).' },

  // Bows (Fast Ranged Pierce — consume Arrows crafted with Feathers)
  sling:          { id: 'sling',          name: 'Fibre Sling',           icon: '🪢', kind: 'tool',  wclass: 'sling',    dmgType: 'blunt',  ammoType: 'stone', projSpd: 30, grav: 9, atkSpeed: 0.62, staCost: 5,  tier: 0, axis: 'neutral', load: 0,   maxStack: 1, range: 26, treeDmg: 2,  rockDmg: 2,  crystalDmg: 3,  huntDmg: 16, desc: 'First hunting weapon (20 Blunt · 0.62s). Hurls Stones from your pack; aim a little high.' },
  crude_bow:      { id: 'crude_bow',      name: 'Crude Driftwood Bow',   icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', ammoType: 'arrow', projSpd: 36, grav: 7.5, atkSpeed: 0.34, staCost: 5,  tier: 0, axis: 'neutral', load: 0,   maxStack: 1, twoHanded: true, range: 30, treeDmg: 6,  rockDmg: 4,  crystalDmg: 6,  huntDmg: 26, desc: 'Starter 2H driftwood bow (26 + Arrow dmg · 0.34s). Uses Arrows.' },
  hunter_bow:     { id: 'hunter_bow',     name: "Hunter's Bow",          icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', ammoType: 'arrow', projSpd: 44, grav: 6.2, atkSpeed: 0.27, staCost: 6,  tier: 1, axis: 'neutral', load: 0,   maxStack: 1, twoHanded: true, range: 42, treeDmg: 8,  rockDmg: 6,  crystalDmg: 10, huntDmg: 46, desc: 'Ring 1 fast 2H hunting bow (46 + Arrow dmg · 0.27s). Uses Arrows.' },
  verdant_longbow:{ id: 'verdant_longbow',name: 'Verdant Spirit Longbow',icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', ammoType: 'arrow', projSpd: 52, grav: 4.8, atkSpeed: 0.23, staCost: 6,  tier: 2, axis: 'magic',   load: 1.5, maxStack: 1, twoHanded: true, range: 54, treeDmg: 10, rockDmg: 8,  crystalDmg: 18, huntDmg: 74, desc: 'East Ring 2 spirit-wood bow (74 + Arrow dmg · 0.23s). Uses Arrows.' },
  ashwood_recurve:{ id: 'ashwood_recurve',name: 'Ashwood Hexbow',        icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'arcane', ammoType: 'arrow', projSpd: 54, grav: 4.5, atkSpeed: 0.24, staCost: 7,  tier: 3, axis: 'magic',   load: 2.0, maxStack: 1, twoHanded: true, range: 58, treeDmg: 10, rockDmg: 10, crystalDmg: 24, huntDmg: 92, desc: 'West Ring 2/3 runic recurve (92 + Arrow dmg · Arcane). Uses Arrows.' },
  worldroot_warbow:{ id: 'worldroot_warbow',name: 'World-Root Warbow',   icon: '🏹', kind: 'tool',  wclass: 'bow',      dmgType: 'pierce', ammoType: 'arrow', projSpd: 60, grav: 3.8, atkSpeed: 0.21, staCost: 6,  tier: 4, axis: 'magic',   load: 2.5, maxStack: 1, twoHanded: true, range: 68, treeDmg: 14, rockDmg: 12, crystalDmg: 28, huntDmg: 118, desc: 'East Capital 2H living warbow (118 + Arrow dmg · 0.21s). Uses Arrows.' },

  // Crossbows (Heavy Slow Ranged Pierce — consume Bolts crafted with Feathers)
  light_crossbow: { id: 'light_crossbow', name: 'Timber Crossbow',       icon: '🎯', kind: 'tool',  wclass: 'crossbow', dmgType: 'pierce', ammoType: 'bolt',  projSpd: 54, grav: 3.8, atkSpeed: 0.56, staCost: 7,  tier: 1, axis: 'neutral', load: 0.5, maxStack: 1, twoHanded: true, range: 46, treeDmg: 8,  rockDmg: 10, crystalDmg: 12, huntDmg: 68, desc: 'Ring 1 2H timber crossbow (68 + Bolt dmg · 0.56s). Uses Bolts.' },
  heavy_crossbow: { id: 'heavy_crossbow', name: 'Iron-Crank Crossbow',   icon: '🎯', kind: 'tool',  wclass: 'crossbow', dmgType: 'pierce', ammoType: 'bolt',  projSpd: 62, grav: 3.0, atkSpeed: 0.66, staCost: 9,  tier: 2, axis: 'tech',    load: 1.5, maxStack: 1, twoHanded: true, range: 56, treeDmg: 10, rockDmg: 14, crystalDmg: 16, huntDmg: 96, desc: 'Ring 2 heavy 2H crossbow (96 + Bolt dmg · 0.66s). Uses Bolts.' },
  runic_crossbow: { id: 'runic_crossbow', name: 'Obsidian Runebow',      icon: '🎯', kind: 'tool',  wclass: 'crossbow', dmgType: 'arcane', ammoType: 'bolt',  projSpd: 66, grav: 2.6, atkSpeed: 0.62, staCost: 9,  tier: 3, axis: 'magic',   load: 2.2, maxStack: 1, twoHanded: true, range: 62, treeDmg: 12, rockDmg: 18, crystalDmg: 28, huntDmg: 128, desc: 'West Capital 2H runic arbalest (128 + Bolt dmg · Arcane). Uses Bolts.' },
  siege_arbalest: { id: 'siege_arbalest', name: 'Dominion Siege Arbalest',icon: '🎯', kind: 'tool', wclass: 'crossbow', dmgType: 'pierce', ammoType: 'bolt',  projSpd: 72, grav: 2.2, atkSpeed: 0.76, staCost: 11, tier: 4, axis: 'tech',    load: 2.5, maxStack: 1, twoHanded: true, range: 72, treeDmg: 14, rockDmg: 24, crystalDmg: 24, huntDmg: 152, desc: 'North Capital slow 2H arbalest (152 + Bolt dmg · 0.76s). Uses Bolts.' },

  // Tech Firearms & Energy Weapons (Ring 2 & Ring 3 North/South Tech — consume Slugs / Cells)
  rivet_revolver: { id: 'rivet_revolver', name: 'Rivet Revolver',        icon: '🔫', kind: 'gun',   wclass: 'gun',      dmgType: 'pierce', ammoType: 'slug',  projSpd: 68, grav: 1.4, atkSpeed: 0.30, staCost: 0,  tier: 2, axis: 'tech',    load: 2.0, maxStack: 1, twoHanded: false, range: 44, treeDmg: 10, rockDmg: 16, crystalDmg: 14, huntDmg: 62, desc: 'North Ring 2 1H sidearm (62 + Slug dmg · pairs w/ Shield). Uses Slugs.' },
  scattergun:     { id: 'scattergun',     name: 'Dominion Scattergun',   icon: '🔫', kind: 'gun',   wclass: 'gun',      dmgType: 'pierce', ammoType: 'slug',  projSpd: 60, grav: 1.8, pellets: 5, spread: 0.085, atkSpeed: 0.62, staCost: 0, tier: 2, axis: 'tech', load: 2.8, maxStack: 1, twoHanded: true, range: 32, treeDmg: 16, rockDmg: 22, crystalDmg: 18, huntDmg: 30, desc: 'North Ring 2 2H shotgun firing 5 pellets (5×30 + Slug dmg). Uses Slugs.' },
  arc_carbine:    { id: 'arc_carbine',    name: 'Solaris Arc Carbine',   icon: '⚡', kind: 'laser', wclass: 'gun',      dmgType: 'arcane', ammoType: 'cell',  projSpd: 82, grav: 0,   atkSpeed: 0.24, staCost: 0,  tier: 2, axis: 'tech',    load: 2.5, maxStack: 1, twoHanded: true, range: 52, treeDmg: 14, rockDmg: 22, crystalDmg: 32, huntDmg: 64, desc: 'South Ring 2 2H pulse carbine (64 + Cell dmg · 0.24s). Uses Energy Cells.' },
  autocannon:     { id: 'autocannon',     name: 'Heavy Autocannon',      icon: '🔫', kind: 'gun',   wclass: 'gun',      dmgType: 'pierce', ammoType: 'slug',  projSpd: 72, grav: 1.2, atkSpeed: 0.20, staCost: 0,  tier: 3, axis: 'tech',    load: 4.0, maxStack: 1, twoHanded: true, range: 56, treeDmg: 18, rockDmg: 30, crystalDmg: 28, huntDmg: 76, desc: 'North Ring 3 2H rapid kinetic repeater (76 + Slug dmg · 0.20s). Uses Slugs.' },
  rail_rifle:     { id: 'rail_rifle',     name: 'Dominion Rail Rifle',   icon: '🔫', kind: 'gun',   wclass: 'gun',      dmgType: 'pierce', ammoType: 'slug',  projSpd: 125, grav: 0,  atkSpeed: 0.85, staCost: 0,  tier: 4, axis: 'tech',    load: 4.5, maxStack: 1, twoHanded: true, range: 95, treeDmg: 24, rockDmg: 48, crystalDmg: 42, huntDmg: 175, desc: 'North Capital 2H hyper-velocity sniper railgun (175 + Slug dmg · 95 m). Uses Slugs.' },
  laser_rifle:    { id: 'laser_rifle',    name: 'Solaris Laser Rifle',   icon: '⚡', kind: 'laser', wclass: 'gun',      dmgType: 'arcane', ammoType: 'cell',  projSpd: 98, grav: 0,   atkSpeed: 0.18, staCost: 0,  tier: 3, axis: 'tech',    load: 4.0, maxStack: 1, twoHanded: true, range: 72, treeDmg: 22, rockDmg: 42, crystalDmg: 60, huntDmg: 86, desc: 'South Ring 3 2H photonic beam rifle (86 + Cell dmg · 0.18s). Uses Energy Cells.' },
  plasma_lance:   { id: 'plasma_lance',   name: 'Solaris Plasma Cannon', icon: '⚡', kind: 'laser', wclass: 'gun',      dmgType: 'arcane', ammoType: 'cell',  projSpd: 58, grav: 0,   splash: 6.0, atkSpeed: 0.78, staCost: 0, tier: 4, axis: 'tech', load: 4.8, maxStack: 1, twoHanded: true, range: 68, treeDmg: 28, rockDmg: 52, crystalDmg: 70, huntDmg: 155, desc: 'South Capital 2H plasma cannon (155 + Cell dmg · 6 m AoE splash). Uses Energy Cells.' },

  // Unique Uncraftable One-Off Relic Weapons (Found ONLY in Ancient Ruins)
  uniq_sunsplitter:  { id: 'uniq_sunsplitter',  name: '☀️ Sunsplitter',        icon: '☀️', kind: 'tool', wclass: 'sword1h', dmgType: 'slash',  atkSpeed: 0.23, staCost: 5,  unique: true, axis: 'tech',    load: 1.5, maxStack: 1, treeDmg: 36, rockDmg: 24, crystalDmg: 48, huntDmg: 132, reach: 3.6, special: 'solar_flare',  desc: 'UNIQUE RELIC (Uncraftable): South 1H solar sabre (132 Slash). Every 3rd hit erupts for +55 Arcane dmg & +15 STA.' },
  uniq_ashreaver:    { id: 'uniq_ashreaver',    name: '🩸 Ashreaver',          icon: '🩸', kind: 'tool', wclass: 'axe',     dmgType: 'slash',  atkSpeed: 0.45, staCost: 10, unique: true, axis: 'magic',   load: 2.0, maxStack: 1, twoHanded: true, treeDmg: 85, rockDmg: 28, crystalDmg: 40, huntDmg: 158, reach: 4.2, special: 'soul_leech',   desc: 'UNIQUE RELIC (Uncraftable): West 2H demon-forged greataxe (158 Slash). Drains 20% of damage dealt as Health.' },
  uniq_worldbreaker: { id: 'uniq_worldbreaker', name: '⚡ Worldbreaker',       icon: '⚡', kind: 'tool', wclass: 'mace',    dmgType: 'blunt',  atkSpeed: 0.54, staCost: 12, unique: true, axis: 'tech',    load: 2.0, maxStack: 1, twoHanded: true, treeDmg: 40, rockDmg: 95, crystalDmg: 65, huntDmg: 165, reach: 4.2, special: 'shockwave',    desc: 'UNIQUE RELIC (Uncraftable): North 2H seismic maul (165 Blunt). Deals 45% AoE shockwave damage within 6 m.' },
  uniq_thornpiercer: { id: 'uniq_thornpiercer', name: '🌿 Thornpiercer',       icon: '🌿', kind: 'tool', wclass: 'spear',   dmgType: 'pierce', atkSpeed: 0.29, staCost: 6,  unique: true, axis: 'magic',   load: 1.5, maxStack: 1, range: 10.5, treeDmg: 26, rockDmg: 20, crystalDmg: 42, huntDmg: 125, special: 'verdant_drain', desc: 'UNIQUE RELIC (Uncraftable): East 1H living spear (125 Pierce · 10.5 m). Restores +18 MP & +8 HP on every hit.' },
  uniq_whisperbow:   { id: 'uniq_whisperbow',   name: '🌙 Whisperwind Recurve',icon: '🌙', kind: 'tool', wclass: 'bow',     dmgType: 'pierce', ammoType: 'arrow', projSpd: 64, grav: 3.2, atkSpeed: 0.19, staCost: 0,  unique: true, axis: 'neutral', load: 0,   maxStack: 1, twoHanded: true, range: 70, treeDmg: 12, rockDmg: 10, crystalDmg: 22, huntDmg: 110, special: 'silent_crit',  desc: 'UNIQUE RELIC (Uncraftable): War-Zone recurve bow (110 + Arrow dmg · 0.19s). 0 Stamina cost & 35% double-dmg crit.' },

  hammer:         { id: 'hammer',         name: 'Build Hammer',          icon: '🔨', kind: 'build', wclass: 'hammer',   dmgType: 'blunt',  atkSpeed: 0.32, staCost: 6,  axis: 'neutral', load: 0, maxStack: 1, twoHanded: true, treeDmg: 10, rockDmg: 10, crystalDmg: 10, huntDmg: 12, reach: 3.2, desc: 'Two-handed builder. Constructs structures, machines, belts & rafts.' },
  staff:          { id: 'staff',          name: 'Mana Focus',            icon: '✦',  kind: 'mana',  wclass: 'staff',    dmgType: 'arcane', atkSpeed: 0.34, staCost: 0,  tier: 1, axis: 'magic',   load: 3, maxStack: 1, twoHanded: true, treeDmg: 10, rockDmg: 18, crystalDmg: 50, huntDmg: 36, spellDmg: 55, mpCost: 14, desc: 'Channels Mana spells ([R] switch) & harvests crystals.' },
  arcane_conduit: { id: 'arcane_conduit', name: 'Arcane Conduit',        icon: '🔮', kind: 'mana',  wclass: 'staff',    dmgType: 'arcane', atkSpeed: 0.30, staCost: 0,  tier: 2, axis: 'magic',   load: 5, maxStack: 1, twoHanded: true, treeDmg: 16, rockDmg: 28, crystalDmg: 95, huntDmg: 48, spellDmg: 82, mpCost: 14, lightR: 22, desc: 'Tier-2 staff: boosted spells, 22 m light & fast crystal harvest.' },

  // Western & Eastern Magic Wands (1H Fast Casting — pair with Shields/Off-hands) & Staves (2H Heavy Spellcraft)
  wand_ash_brimstone:   { id: 'wand_ash_brimstone',   name: 'Ashwood Brimstone Wand',  icon: '🪄', kind: 'wand',  wclass: 'wand',  dmgType: 'arcane', projSpd: 58, atkSpeed: 0.24, staCost: 0, mpCost: 7,  tier: 1, axis: 'magic', load: 2.0, maxStack: 1, twoHanded: false, range: 38, treeDmg: 8,  rockDmg: 12, crystalDmg: 34, huntDmg: 42, spellDmg: 42, boltMat: 20, desc: 'West R1 1H wand (42 Fire-Arcane · 7 MP · pairs w/ Shield). Crafted at Runic Scrying Pond.' },
  staff_ash_runed:      { id: 'staff_ash_runed',      name: 'Runed Ashwood Staff',     icon: '🔥', kind: 'mana',  wclass: 'staff', dmgType: 'arcane', projSpd: 54, atkSpeed: 0.44, staCost: 0, mpCost: 12, tier: 1, axis: 'magic', load: 3.5, maxStack: 1, twoHanded: true,  range: 46, treeDmg: 12, rockDmg: 20, crystalDmg: 65, huntDmg: 48, spellDmg: 78, boltMat: 20, lightR: 18, desc: 'West R1 2H staff (78 Fire-Arcane · 12 MP · 18 m light). Crafted at Runic Scrying Pond.' },
  wand_crimson_blood:   { id: 'wand_crimson_blood',   name: 'Crimson Blood-Quartz Wand',icon: '🪄', kind: 'wand', wclass: 'wand',  dmgType: 'arcane', projSpd: 64, atkSpeed: 0.22, staCost: 0, mpCost: 8,  tier: 2, axis: 'magic', load: 3.0, maxStack: 1, twoHanded: false, range: 44, treeDmg: 10, rockDmg: 16, crystalDmg: 48, huntDmg: 68, spellDmg: 68, siphonHp: 6, boltMat: 20, desc: 'West R2 1H siphon wand (68 Arcane · +6 HP/hit · 8 MP). Crafted at Bloodstone Altar.' },
  staff_obsidian_hex:   { id: 'staff_obsidian_hex',   name: 'Obsidian Hex-Staff',      icon: '🔮', kind: 'mana',  wclass: 'staff', dmgType: 'arcane', projSpd: 60, atkSpeed: 0.48, staCost: 0, mpCost: 15, tier: 2, axis: 'magic', load: 4.5, maxStack: 1, twoHanded: true,  range: 52, treeDmg: 16, rockDmg: 26, crystalDmg: 105, huntDmg: 64, spellDmg: 52, pellets: 3, spread: 0.09, boltMat: 20, lightR: 24, desc: 'West R2 2H tri-bolt staff (3×52 Arcane fan · 15 MP · 24 m light). Crafted at Bloodstone Altar.' },
  wand_petrified_void:  { id: 'wand_petrified_void',  name: 'Petrified Void-Heart Wand',icon: '🪄', kind: 'wand', wclass: 'wand',  dmgType: 'arcane', projSpd: 74, atkSpeed: 0.20, staCost: 0, mpCost: 8,  tier: 3, axis: 'magic', load: 4.0, maxStack: 1, twoHanded: false, range: 54, treeDmg: 14, rockDmg: 22, crystalDmg: 68, huntDmg: 104, spellDmg: 104, boltMat: 17, desc: 'West R3 1H void wand (104 Arcane · 0.20s · 8 MP · pairs w/ Shield). Crafted at Abyssal Reliquary.' },
  staff_abyssal_sovereign:{ id: 'staff_abyssal_sovereign', name: 'Abyssal Sovereign Staff', icon: '🌑', kind: 'mana', wclass: 'staff', dmgType: 'arcane', projSpd: 56, atkSpeed: 0.52, staCost: 0, mpCost: 18, tier: 4, axis: 'magic', load: 5.5, maxStack: 1, twoHanded: true, range: 64, treeDmg: 22, rockDmg: 36, crystalDmg: 145, huntDmg: 92, spellDmg: 165, splash: 5.5, boltMat: 20, lightR: 30, desc: 'West Capital 2H staff (165 Arcane · 5.5 m Rift Nova splash · 30 m light). Crafted at Abyssal Reliquary.' },
  wand_verdant_dew:     { id: 'wand_verdant_dew',     name: 'Dew-Spring Wand',         icon: '🪄', kind: 'wand',  wclass: 'wand',  dmgType: 'arcane', projSpd: 56, atkSpeed: 0.24, staCost: 0, mpCost: 7,  tier: 1, axis: 'magic', load: 2.0, maxStack: 1, twoHanded: false, range: 38, treeDmg: 8,  rockDmg: 12, crystalDmg: 34, huntDmg: 40, spellDmg: 40, siphonHp: 4, boltMat: 17, desc: 'East R1 1H spirit wand (40 Arcane · +4 HP/hit · 7 MP). Crafted at Dew-Spring Pool.' },
  staff_heartwood_prism:{ id: 'staff_heartwood_prism',name: 'Heartwood Prism Staff',   icon: '🌿', kind: 'mana',  wclass: 'staff', dmgType: 'arcane', projSpd: 62, atkSpeed: 0.44, staCost: 0, mpCost: 13, tier: 2, axis: 'magic', load: 4.0, maxStack: 1, twoHanded: true,  range: 52, treeDmg: 16, rockDmg: 24, crystalDmg: 100, huntDmg: 60, spellDmg: 46, pellets: 3, spread: 0.08, siphonHp: 6, boltMat: 17, lightR: 24, desc: 'East R2 2H prism staff (3×46 Arcane fan · +6 HP/hit · 13 MP). Crafted at Heartwood Seed-Table.' },
  staff_worldroot_crown:{ id: 'staff_worldroot_crown',name: 'World-Root Crown Staff',  icon: '🌳', kind: 'mana',  wclass: 'staff', dmgType: 'arcane', projSpd: 58, atkSpeed: 0.48, staCost: 0, mpCost: 15, tier: 4, axis: 'magic', load: 5.0, maxStack: 1, twoHanded: true,  range: 62, treeDmg: 24, rockDmg: 32, crystalDmg: 140, huntDmg: 88, spellDmg: 148, splash: 5.0, siphonHp: 12, boltMat: 17, lightR: 32, desc: 'East Capital 2H staff (148 Arcane · 5 m Verdant Nova · +12 HP/hit). Crafted at World-Root Crown Well.' },
  bucket:         { id: 'bucket',         name: 'Wooden Bucket',         icon: '🪣', kind: 'tool',  wclass: 'bucket',   dmgType: 'blunt',  atkSpeed: 0.50, staCost: 4,  axis: 'neutral', load: 0, maxStack: 1, treeDmg: 0, rockDmg: 0, crystalDmg: 0, huntDmg: 0, desc: 'Fill it at the water, then throw: four good splashes to put out fires.' },
  torch:          { id: 'torch',          name: 'Torch',                 icon: '🔥', kind: 'tool',  wclass: 'torch',    dmgType: 'blunt',  atkSpeed: 0.30, staCost: 5,  axis: 'neutral', load: 0, maxStack: 1, treeDmg: 10, rockDmg: 8, crystalDmg: 10, huntDmg: 16, reach: 2.8, desc: 'Emits warm flickering firelight above water.' },

  frond:          { id: 'frond',          name: 'Palm Frond',            icon: '🌴', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Fallen palm frond. Combine with Stone for a Crude Axe, or weave into a Crude Bag.' },
  wood:           { id: 'wood',           name: 'Logs',                  icon: '🪵', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Palm & timber logs felled with an axe. Used for Log Rafts, walls, doors & tools.' },
  ash_timber:     { id: 'ash_timber',     name: 'Charred Ashwood',       icon: '🪵', kind: 'mat',  axis: 'magic',   load: 0, maxStack: 99, desc: 'West Ring 1 scorched timber from Deadwood & Ash-Oaks. Carves Tier-1 Wands & Staves.' },
  ironwood_log:   { id: 'ironwood_log',   name: 'Ironwood Timber',       icon: '🪵', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Ring 2 dense highland spruce timber. Reinforces heavy bows, crossbows & staves.' },
  crimson_timber: { id: 'crimson_timber', name: 'Crimson Ashwood',       icon: '🪵', kind: 'mat',  axis: 'magic',   load: 1, maxStack: 99, desc: 'West Ring 2 rune-veined crimson heartwood. Channels Tier-2 Bloodstone Wands & Staves.' },
  worldroot_bough:{ id: 'worldroot_bough',name: 'World-Root Bough',      icon: '🌳', kind: 'mat',  axis: 'magic',   load: 1, maxStack: 99, desc: 'Ring 3 ancient living bough from World-Root Oaks. Crafts Capital Staves & Warbows.' },
  petrified_wood: { id: 'petrified_wood', name: 'Abyssal Petrified Wood',icon: '🖤', kind: 'mat',  axis: 'magic',   load: 2, maxStack: 99, desc: 'West Ring 3 obsidian-hardened ancient timber. Crafts Masterwork Abyssal Wands & Staves.' },
  brimstone_crystal:{ id: 'brimstone_crystal', name: 'Brimstone Crystal',icon: '🔥', kind: 'mat',  axis: 'magic',   load: 0, maxStack: 99, desc: 'West Ring 1 fiery amber-sulfide crystal. Ignites Tier-1 Wands & Staves.' },
  blood_quartz:   { id: 'blood_quartz',   name: 'Crimson Blood-Quartz',  icon: '♦️', kind: 'mat',  axis: 'magic',   load: 1, maxStack: 99, desc: 'West Ring 2 resonant crimson gem. Grants life-siphon & multi-bolt channeling.' },
  astral_prism:   { id: 'astral_prism',   name: 'Astral Prism Crystal',  icon: '💠', kind: 'mat',  axis: 'magic',   load: 1, maxStack: 99, desc: 'East/South Ring 2 refracting crystal prism. Splits spells & beams into harmonic fans.' },
  void_heart:     { id: 'void_heart',     name: 'Abyssal Void-Heart',    icon: '🌑', kind: 'mat',  axis: 'magic',   load: 2, maxStack: 40, desc: 'West Capital ultra-dense dark crystal. Powers Rift Nova Masterwork Staves & Wands.' },
  resin:          { id: 'resin',          name: 'Pine Resin',            icon: '🍯', kind: 'mat',  axis: 'neutral', load: 0, maxStack: 99, desc: 'Flammable amber sap harvested from Pine trees on outer continents. Used for torches.' },
  bag_crude:      { id: 'bag_crude',      name: 'Crude Frond Bag',       icon: '🎒', kind: 'bag',  bagTier: 1, axis: 'neutral', load: 0, maxStack: 1, desc: 'Woven palm-frond pouch: expands your hotbar from 2 to all 10 hotkey slots (1–0)!' },
  bag_woven:      { id: 'bag_woven',      name: 'Woven Hide Pack',       icon: '🎒', kind: 'bag',  bagTier: 2, axis: 'neutral', load: 0, maxStack: 1, desc: 'Stitched hide pack: unlocks 2 full hotbar sets (20 quick slots).' },
  bag_satchel:    { id: 'bag_satchel',    name: "Explorer's Satchel",    icon: '🎒', kind: 'bag',  bagTier: 3, axis: 'neutral', load: 0, maxStack: 1, desc: 'Reinforced expedition satchel: unlocks 4 full hotbar sets (40 quick slots).' },
  bag_grand:      { id: 'bag_grand',      name: 'Grandmaster Pack',      icon: '🎒', kind: 'bag',  bagTier: 4, axis: 'neutral', load: 0, maxStack: 1, desc: 'Masterwork multi-pouch harness: unlocks all 8 hotbar sets (80 quick slots).' },
  fiber: { id: 'fiber', name: 'Plant Fiber', icon: '🌿', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Tough foliage fibers for rope, torches & sails.' },
  stone: { id: 'stone', name: 'Stone', icon: '🪨', kind: 'mat', ammoType: 'stone', ammoDmg: 4, axis: 'neutral', load: 0, maxStack: 99, desc: 'Quarried rock for foundations, tools & bricks. A Sling throws it.' },
  board: { id: 'board', name: 'Riven Board', icon: '🟫', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Split along the grain, so it is light and strong. For hulls and good furniture. A Hand Froe wastes most of the log; an eastern Shaving Horse does not.' },
  ore_iron: { id: 'ore_iron', name: 'Iron Ore', icon: '🟤', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Red-brown ore from the slag boulders of the Iron Dominion, in the north. Only a Trip Hammer can work it.' },
  iron_fitting: { id: 'iron_fitting', name: 'Iron Fittings', icon: '⛓️', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Nails, straps and rivets, beaten out under a northern Trip Hammer.' },
  glass: { id: 'glass', name: 'Clear Glass', icon: '🫙', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Melted in a southern Sand Kiln. For solar panels, stills and lenses.' },
  charcoal: { id: 'charcoal', name: 'Charcoal', icon: '◼️', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Wood baked without air in a western Ash Retort. Burns hotter than coal: the kiln and the hammer both do better on it.' },
  tar: { id: 'tar', name: 'Wood Tar', icon: '🛢️', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Black and sticky, drawn off in a western Ash Retort. Keeps the sea out of a hull, and burns well.' },
  acid: { id: 'acid', name: 'Brimstone Acid', icon: '🧪', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Distilled from Brimstone Crystal in a western Ash Retort. Etches chips and cleans metal.' },
  part_froe: { id: 'part_froe', name: 'Dew-Tempered Froe Blade', icon: '🪓', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'An eastern blade that finds the grain by itself. The heart of a Shaving Horse.' },
  part_cam: { id: 'part_cam', name: 'Dominion Camshaft', icon: '⚙️', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'A northern shaft with four worn steel lobes. The heart of a Trip Hammer.' },
  part_lens: { id: 'part_lens', name: 'Solaris Burner Lens', icon: '🔆', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'A southern lens that gathers heat as well as light. The heart of a Sand Kiln.' },
  part_coil: { id: 'part_coil', name: 'Basalt Condenser Coil', icon: '🌀', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'A western coil of black glass, cold to the touch. The heart of an Ash Retort.' },
  plank: { id: 'plank', name: 'Heartwood Plank', icon: '🟧', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Sawn true from Ironwood, and stiffer than any board. An eastern Sash Saw gets two from a log; a northern band saw, one.' },
  steel_sheet: { id: 'steel_sheet', name: 'Rolled Steel Sheet', icon: '🔲', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Steel plate rolled thin and even in a northern mill. For hulls, armour and machines.' },
  prism_panel: { id: 'prism_panel', name: 'Prism Panel', icon: '💠', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Glass and silicon cut together on a southern Prism Saw. Takes in light from any side.' },
  obsidian: { id: 'obsidian', name: 'Raw Obsidian', icon: '🪨', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Black glass from the runic pillars of the western Heartland. It shatters under a hammer; only a Wire Saw can shape it.' },
  obsidian_slab: { id: 'obsidian_slab', name: 'Obsidian Slab', icon: '⬛', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Cut and polished on a western Wire Saw. Holds a rune, or an edge.' },
  part_gang: { id: 'part_gang', name: 'Heartwood Gang Blade', icon: '🪚', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'Three eastern blades in one living frame. The heart of a Sash Saw.' },
  part_roller: { id: 'part_roller', name: 'Foundry Band & Rollers', icon: '🛞', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'A northern band of saw steel, wound on two hardened rollers. The heart of a Rolling Mill.' },
  part_disc: { id: 'part_disc', name: 'Prism-Toothed Disc', icon: '📀', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'A southern saw disc set with crystal teeth. The heart of a Prism Saw.' },
  part_wire: { id: 'part_wire', name: 'Void-Grit Wire', icon: '➰', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'A western loop of wire that never seems to wear. The heart of a Wire Saw.' },
  laminate: { id: 'laminate', name: 'World-Root Laminate', icon: '🌿', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Living wood grown together in layers on an eastern Living Loom. It bends like a bow and never splits.' },
  ore_tungsten: { id: 'ore_tungsten', name: 'Tungsten Ore', icon: '🌑', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Dull grey and very heavy, from the fission bulkheads of the northern Capital. No hammer can work it; a Fission Press can.' },
  tungsten_plate: { id: 'tungsten_plate', name: 'Tungsten Plate', icon: '🛡️', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Pressed at white heat in a northern Fission Press. The hardest plate there is.' },
  photonic_lattice: { id: 'photonic_lattice', name: 'Photonic Lattice', icon: '🔷', kind: 'mat', axis: 'tech', load: 0, maxStack: 99, desc: 'Cut to a hair by a southern Laser Cutter. Light runs through it as through a wire.' },
  void_alloy: { id: 'void_alloy', name: 'Void Alloy', icon: '🟣', kind: 'mat', axis: 'magic', load: 0, maxStack: 99, desc: 'Steel and Void-Heart, melted together in a western Void Crucible. It weighs less than it should.' },
  part_shuttle: { id: 'part_shuttle', name: 'Living Shuttle', icon: '🧬', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'An eastern shuttle that still puts out leaves. The heart of a Living Loom.' },
  part_ram: { id: 'part_ram', name: 'Colossus Ram', icon: '🗜️', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'The great piston of a Fission Colossus. The heart of a Fission Press.' },
  part_emitter: { id: 'part_emitter', name: 'Archon Emitter', icon: '🔦', kind: 'oddity', axis: 'tech', load: 0, maxStack: 9, desc: 'The eye of a Solaris Archon, still warm. The heart of a Laser Cutter.' },
  part_ember: { id: 'part_ember', name: 'Gatekeeper Ember', icon: '🕯️', kind: 'oddity', axis: 'magic', load: 0, maxStack: 9, desc: 'A western ember that burns black. The heart of a Void Crucible.' },
  froe: { id: 'froe', name: 'Hand Froe & Wedges', icon: '🪓', kind: 'oddity', axis: 'neutral', load: 0, maxStack: 1, desc: 'A stone blade and wooden wedges for splitting logs. Keep it in your pack to make Riven Boards by hand: 3 logs to a board.' },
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
  feather: { id: 'feather', name: 'Feather', icon: '🪶', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Bird plumage harvested from turkeys, seabirds & raptors. Fletches arrows & crossbow bolts.' },
  antler: { id: 'antler', name: 'Antler', icon: '🦌', kind: 'mat', axis: 'neutral', load: 0, maxStack: 99, desc: 'Stag antler for picks, conduits & amulets.' },

  // Arrows (crafted with Feathers — Ring 0..3 & Civilization variants)
  flint_arrow:     { id: 'flint_arrow',     name: 'Flint Arrow',           icon: '➶', kind: 'ammo', ammoType: 'arrow', ammoDmg: 12, dmgType: 'pierce', mat: 15, tier: 0, axis: 'neutral', load: 0, maxStack: 99, desc: 'Ring 0/1 stone-tipped arrow (+12 Pierce dmg). Crafted with Feathers.' },
  copper_arrow:    { id: 'copper_arrow',    name: 'Copper Broadhead',      icon: '➶', kind: 'ammo', ammoType: 'arrow', ammoDmg: 24, dmgType: 'pierce', mat: 18, tier: 1, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 1/2 North forged copper arrow (+24 Pierce dmg).' },
  thorn_arrow:     { id: 'thorn_arrow',     name: 'Heartwood Thorn Arrow', icon: '➶', kind: 'ammo', ammoType: 'arrow', ammoDmg: 26, dmgType: 'pierce', mat: 17, tier: 1, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 1/2 East resin-barbed arrow (+26 Pierce dmg).' },
  quartz_arrow:    { id: 'quartz_arrow',    name: 'Solaris Prism Arrow',   icon: '➶', kind: 'ammo', ammoType: 'arrow', ammoDmg: 28, dmgType: 'arcane', mat: 17, tier: 2, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 1/2 South silicon-prism arrow (+28 Arcane dmg).' },
  brimstone_arrow: { id: 'brimstone_arrow', name: 'Brimstone Fire Arrow',  icon: '🔥', kind: 'ammo', ammoType: 'arrow', ammoDmg: 32, dmgType: 'arcane', mat: 20, tier: 2, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 1/2 West void-salt fire arrow (+32 Arcane dmg).' },
  spirit_arrow:    { id: 'spirit_arrow',    name: 'Astral Spirit Arrow',   icon: '✨', kind: 'ammo', ammoType: 'arrow', ammoDmg: 54, dmgType: 'pierce', mat: 17, tier: 3, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 3 East spirit-dew war arrow (+54 Pierce dmg).' },
  abyssal_arrow:   { id: 'abyssal_arrow',   name: 'Abyssal Void Arrow',    icon: '🟣', kind: 'ammo', ammoType: 'arrow', ammoDmg: 58, dmgType: 'arcane', mat: 20, tier: 3, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 3 West void-forged arrow (+58 Arcane dmg).' },

  // Crossbow Bolts (crafted with Feathers — Ring 1..3 & Civilization variants)
  copper_bolt:     { id: 'copper_bolt',     name: 'Copper Quarrel Bolt',   icon: '➹', kind: 'ammo', ammoType: 'bolt',  ammoDmg: 18, dmgType: 'pierce', mat: 18, tier: 1, axis: 'neutral', load: 0, maxStack: 99, desc: 'Ring 1 heavy crossbow bolt (+18 Pierce dmg). Crafted with Feathers.' },
  steel_bolt:      { id: 'steel_bolt',      name: 'Dominion Steel Bolt',   icon: '➹', kind: 'ammo', ammoType: 'bolt',  ammoDmg: 38, dmgType: 'pierce', mat: 18, tier: 2, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 2 North armor-piercing steel bolt (+38 Pierce dmg).' },
  crystal_bolt:    { id: 'crystal_bolt',    name: 'Resonant Crystal Bolt', icon: '💎', kind: 'ammo', ammoType: 'bolt',  ammoDmg: 42, dmgType: 'arcane', mat: 17, tier: 2, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 2 South/East mana-crystal bolt (+42 Arcane dmg).' },
  void_bolt:       { id: 'void_bolt',       name: 'Runic Void Bolt',       icon: '🟣', kind: 'ammo', ammoType: 'bolt',  ammoDmg: 68, dmgType: 'arcane', mat: 20, tier: 3, axis: 'magic',   load: 0, maxStack: 99, desc: 'Ring 3 West obsidian-void siege bolt (+68 Arcane dmg).' },
  uranium_bolt:    { id: 'uranium_bolt',    name: 'Fission-Core Siege Bolt',icon: '☢️', kind: 'ammo', ammoType: 'bolt', ammoDmg: 76, dmgType: 'pierce', mat: 18, tier: 3, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 3 North depleted-uranium siege bolt (+76 Pierce dmg).' },

  // Tech Firearm Ammunition (Ring 2–3 North Kinetic Slugs & South Photonic Cells)
  iron_slug:       { id: 'iron_slug',       name: 'Dominion Kinetic Slugs',icon: '🔘', kind: 'ammo', ammoType: 'slug',  ammoDmg: 22, dmgType: 'pierce', mat: 18, tier: 2, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 2 North powder-charged slugs (+22 Pierce) for Revolvers, Scatterguns & Autocannons.' },
  fission_slug:    { id: 'fission_slug',    name: 'Uranium Rail Slugs',    icon: '☢️', kind: 'ammo', ammoType: 'slug',  ammoDmg: 58, dmgType: 'pierce', mat: 18, tier: 3, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 3 North hyper-dense uranium slugs (+58 Pierce) for Rail Rifles & Autocannons.' },
  energy_cell:     { id: 'energy_cell',     name: 'Solaris Photonic Cell', icon: '🔋', kind: 'ammo', ammoType: 'cell',  ammoDmg: 24, dmgType: 'arcane', mat: 17, tier: 2, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 2 South silicon capacitor cell (+24 Arcane) for Arc Carbines & Laser Rifles.' },
  quantum_cell:    { id: 'quantum_cell',    name: 'Quantum Plasma Cell',   icon: '⚡', kind: 'ammo', ammoType: 'cell',  ammoDmg: 64, dmgType: 'arcane', mat: 17, tier: 3, axis: 'tech',    load: 0, maxStack: 99, desc: 'Ring 3 South high-yield photonic cell (+64 Arcane) for Laser Rifles & Plasma Cannons.' },

  berries: { id: 'berries', name: 'Wild Berries', icon: '🫐', kind: 'food', axis: 'neutral', load: 0, maxStack: 50, healHp: 15, healSta: 25, healMp: 0, desc: 'Foraged snack restoring minor HP & Stamina.' },
  raw_meat: { id: 'raw_meat', name: 'Raw Meat', icon: '🥩', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 12, healSta: 15, healMp: 0, desc: 'Fresh game; roast it over a fire or in a Smelter for 3× value.' },
  cooked_meat: { id: 'cooked_meat', name: 'Roasted Meat', icon: '🍖', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 45, healSta: 50, healMp: 0, buffSlot: 'meal', buffDur: 240, buff: { maxHp: 10 }, desc: 'Roasted over a fire: +45 HP, +50 STA & +10 Max HP (4m).' },
  coconut: { id: 'coconut', name: 'Coconut', icon: '🥥', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 18, healSta: 35, healMp: 0, desc: 'Found under coconut palms, or felled with one. Cracked open by hand.' },
  raw_fish: { id: 'raw_fish', name: 'Raw Fish', icon: '🐟', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 10, healSta: 15, healMp: 0, desc: 'Caught by swimming down to a school. Far better cooked over a fire.' },
  canoe: { id: 'canoe', name: 'Canoe', icon: '🛶', kind: 'boat', axis: 'neutral', load: 0, maxStack: 1, desc: 'Hide stretched over a light frame. Click on water to set it down, [E] to get in, [R] to pick it up again.' },
  // Medicine of the two paths. Magic goes in salve pouches, tech in first-aid kits
  salve: { id: 'salve', name: 'Resin Salve', icon: '🫙', kind: 'food', med: true, axis: 'magic', load: 0, maxStack: 20, healHp: 55, healSta: 0, healMp: 15, desc: 'Berries and resin, set glowing with mana. Closes wounds.' },
  dressing: { id: 'dressing', name: 'Field Dressing', icon: '🩹', kind: 'food', med: true, axis: 'tech', load: 0, maxStack: 20, healHp: 60, healSta: 10, healMp: 0, desc: 'Clean fibre bound with copper wire. Stops bleeding at once.' },
  ward_potion: { id: 'ward_potion', name: 'Warding Potion', icon: '🧿', kind: 'food', med: true, axis: 'magic', load: 1, maxStack: 20, healHp: 40, healSta: 0, healMp: 40, buffSlot: 'med', buffDur: 180, buff: { dmgReduce: 0.12, mpRegenMult: 0.5 }, desc: 'A skin of light: 12% less damage taken & +50% Mana regen (3m).' },
  stim: { id: 'stim', name: 'Combat Stim', icon: '💉', kind: 'food', med: true, axis: 'tech', load: 1, maxStack: 20, healHp: 50, healSta: 60, healMp: 0, buffSlot: 'med', buffDur: 180, buff: { toolMult: 0.15, maxSta: 30 }, desc: 'Straight to the heart: 15% more damage & +30 Max STA (3m).' },
  // Carriers, each worn in a slot of its own (carriers.js)
  bag_forage: { id: 'bag_forage', name: "Foraging Pouch", icon: '👝', kind: 'carrier', carrier: 'food', axis: 'neutral', load: 0, maxStack: 1, slots: 2, stack: 5, desc: 'Holds 2 kinds of food, 5 of each. You eat out of it when you get hungry.' },
  bag_provision: { id: 'bag_provision', name: "Provision Satchel", icon: '🧺', kind: 'carrier', carrier: 'food', axis: 'neutral', load: 0, maxStack: 1, slots: 4, stack: 10, boost: true, desc: 'Holds 4 kinds of food, 10 of each, and keeps a meal bonus going.' },
  bag_hamper: { id: 'bag_hamper', name: "Insulated Hamper", icon: '🍱', kind: 'carrier', carrier: 'food', axis: 'neutral', load: 0, maxStack: 1, slots: 6, stack: 15, boost: true, desc: 'Holds 6 kinds of food, 15 of each, and keeps a meal bonus going.' },
  bag_larder: { id: 'bag_larder', name: "Bottomless Larder", icon: '🏺', kind: 'carrier', carrier: 'food', axis: 'neutral', load: 0, maxStack: 1, slots: 8, stack: 40, boost: true, desc: 'Bigger inside than out: 8 kinds of food, 40 of each, and keeps a meal bonus going.' },
  flask_coconut: { id: 'flask_coconut', name: "Coconut Flask", icon: '🥥', kind: 'carrier', carrier: 'drink', axis: 'neutral', load: 0, maxStack: 1, slots: 0, stack: 0, sips: 2, desc: 'Holds 2 mouthfuls of fresh water. You drink from it when you get thirsty.' },
  flask_skin: { id: 'flask_skin', name: "Waterskin", icon: '🫗', kind: 'carrier', carrier: 'drink', axis: 'neutral', load: 0, maxStack: 1, slots: 1, stack: 3, sips: 5, desc: 'Holds 5 mouthfuls of water, and one kind of drink.' },
  flask_canteen: { id: 'flask_canteen', name: "Copper Canteen", icon: '🧴', kind: 'carrier', carrier: 'drink', axis: 'neutral', load: 0, maxStack: 1, slots: 2, stack: 6, sips: 9, boost: true, desc: 'Holds 9 mouthfuls of water and 2 kinds of drink, and keeps a drink bonus going.' },
  flask_condenser: { id: 'flask_condenser', name: "Condenser Flask", icon: '🥤', kind: 'carrier', carrier: 'drink', axis: 'tech', load: 1, maxStack: 1, slots: 3, stack: 12, sips: 16, boost: true, drip: 45, desc: 'Holds 16 mouthfuls and 3 kinds of drink, and draws water out of the air by itself. Keeps a drink bonus going.' },
  flask_spring: { id: 'flask_spring', name: "Everspring Gourd", icon: '🍶', kind: 'carrier', carrier: 'drink', axis: 'magic', load: 1, maxStack: 1, slots: 3, stack: 12, sips: 16, boost: true, drip: 45, desc: 'Holds 16 mouthfuls and 3 kinds of drink. A spring rises in it by itself. Keeps a drink bonus going.' },
  kit_salve: { id: 'kit_salve', name: "Salve Pouch", icon: '👛', kind: 'carrier', carrier: 'kit', axis: 'magic', load: 0, maxStack: 1, slots: 2, stack: 4, desc: 'Holds 2 kinds of salve or potion, 4 of each, used by themselves when you are badly hurt.' },
  kit_bandolier: { id: 'kit_bandolier', name: "Potion Bandolier", icon: '🎽', kind: 'carrier', carrier: 'kit', axis: 'magic', load: 1, maxStack: 1, slots: 4, stack: 8, boost: true, desc: 'Holds 4 kinds of salve or potion, 8 of each. Tops up Mana too, and wards you once you are hurt.' },
  kit_alchemist: { id: 'kit_alchemist', name: "Alchemist's Case", icon: '⚗️', kind: 'carrier', carrier: 'kit', axis: 'magic', load: 1, maxStack: 1, slots: 6, stack: 20, boost: true, desc: 'Holds 6 kinds of salve or potion, 20 of each. Tops up Mana too, and wards you once you are hurt.' },
  kit_tin: { id: 'kit_tin', name: "First-Aid Tin", icon: '🧰', kind: 'carrier', carrier: 'kit', axis: 'tech', load: 0, maxStack: 1, slots: 2, stack: 4, desc: 'Holds 2 kinds of dressing or stim, 4 of each, used by themselves when you are badly hurt.' },
  kit_medkit: { id: 'kit_medkit', name: "Med-Kit", icon: '⛑️', kind: 'carrier', carrier: 'kit', axis: 'tech', load: 1, maxStack: 1, slots: 4, stack: 8, boost: true, desc: 'Holds 4 kinds of dressing or stim, 8 of each. Gives you a stim once you are hurt.' },
  kit_injector: { id: 'kit_injector', name: "Auto-Injector", icon: '🦾', kind: 'carrier', carrier: 'kit', axis: 'tech', load: 1, maxStack: 1, slots: 6, stack: 20, boost: true, desc: 'Holds 6 kinds of dressing or stim, 20 of each. Gives you a stim once you are hurt.' },
  frostroot: { id: 'frostroot', name: 'Frostroot', icon: '🥔', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 12, healSta: 20, healMp: 0, desc: 'Grows in the north. Filling, but tough raw: cook it with meat at a campfire.' },
  prickly_pear: { id: 'prickly_pear', name: 'Prickly Pear', icon: '🌵', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 10, healSta: 35, healMp: 0, desc: 'Picked from cactus in the south. Cook it with fish at a campfire.' },
  ember_pepper: { id: 'ember_pepper', name: 'Ember Pepper', icon: '🌶️', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 5, healSta: 40, healMp: 0, desc: 'Grows on bushes in the west, and burns on the tongue. Cook it with meat at a campfire.' },
  glowcap: { id: 'glowcap', name: 'Glowcap', icon: '🍄', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 8, healSta: 10, healMp: 25, desc: 'A shining mushroom of the east. Cook it with coconut at a campfire.' },
  mango: { id: 'mango', name: 'Mango', icon: '🥭', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 16, healSta: 35, healMp: 0, desc: 'Sweet and dripping, from the islands. Grill it with fish at a campfire.' },
  papaya: { id: 'papaya', name: 'Papaya', icon: '🍈', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 24, healSta: 25, healMp: 0, desc: 'A big soft island fruit that settles the stomach.' },
  macadamia: { id: 'macadamia', name: 'Macadamia Nuts', icon: '🥥', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 12, healSta: 30, healMp: 0, desc: 'Rich island nuts. They keep hunger off for a good while.' },
  orange: { id: 'orange', name: 'Orange', icon: '🍊', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 14, healSta: 45, healMp: 0, desc: 'Grows in the hot south. Quick energy; press it with pomegranate at a campfire.' },
  pomegranate: { id: 'pomegranate', name: 'Pomegranate', icon: '🍅', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 20, healSta: 20, healMp: 20, desc: 'A southern fruit packed with ruby seeds. Press it with oranges at a campfire.' },
  almond: { id: 'almond', name: 'Almonds', icon: '🥜', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 10, healSta: 30, healMp: 0, desc: 'Dry, filling nuts of the south.' },
  apricot: { id: 'apricot', name: 'Apricot', icon: '🍑', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 14, healSta: 30, healMp: 0, desc: 'A small golden stone fruit of the south.' },
  apple: { id: 'apple', name: 'Apple', icon: '🍎', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 16, healSta: 30, healMp: 0, desc: 'Crisp and plain. Bake it with hazelnuts at a campfire.' },
  plum: { id: 'plum', name: 'Plum', icon: '🍇', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 15, healSta: 30, healMp: 0, desc: 'A dark, sharp stone fruit. Roast it with meat and chestnuts on an iron hearth.' },
  cherry: { id: 'cherry', name: 'Cherries', icon: '🍒', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 10, healSta: 25, healMp: 5, desc: 'A sweet handful from the eastern woods.' },
  peach: { id: 'peach', name: 'Peach', icon: '🍑', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 20, healSta: 30, healMp: 0, desc: 'Soft and fragrant, from eastern meadows.' },
  walnut: { id: 'walnut', name: 'Walnuts', icon: '🌰', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 14, healSta: 30, healMp: 5, desc: 'Fat nuts of the eastern woods, good on a long walk.' },
  hazelnut: { id: 'hazelnut', name: 'Hazelnuts', icon: '🌰', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 10, healSta: 30, healMp: 0, desc: 'Hardy northern nuts. Bake them with apples at a campfire.' },
  chestnut: { id: 'chestnut', name: 'Chestnuts', icon: '🌰', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 12, healSta: 25, healMp: 0, desc: 'From the ash-woods of the west, in spiny burrs. Roast them with meat and plums on an iron hearth.' },
  cooked_fish: { id: 'cooked_fish', name: 'Grilled Fish', icon: '🍤', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 40, healSta: 55, healMp: 0, buffSlot: 'meal', buffDur: 240, buff: { maxHp: 10 }, desc: 'Grilled over a fire: +40 HP, +55 STA & +10 Max HP (4m).' },
  poultice: { id: 'poultice', name: 'Hide Poultice', icon: '🩹', kind: 'food', med: true, axis: 'neutral', load: 0, maxStack: 20, healHp: 65, healSta: 15, healMp: 0, desc: 'Soothing bandage for rapid combat recovery.' },
  mana_elixir: { id: 'mana_elixir', name: 'Mana Elixir', icon: '🧪', kind: 'food', med: true, axis: 'magic', load: 1, maxStack: 20, healHp: 15, healSta: 10, healMp: 50, desc: 'Distilled tonic restoring Mana & minor HP.' },
  pot_fury: { id: 'pot_fury', name: 'Demon-Blood Draught', icon: '🔴', kind: 'food', med: true, axis: 'magic', load: 1, maxStack: 20, healHp: 45, healSta: 70, healMp: 30, desc: 'Western alchemical brew: surges HP, Stamina & Mana.' },
  pot_aether: { id: 'pot_aether', name: 'Distilled Aether Flask', icon: '🟣', kind: 'food', med: true, axis: 'magic', load: 1, maxStack: 20, healHp: 25, healSta: 25, healMp: 120, desc: 'High-potency Western alembic flask restoring +120 Mana.' },
  pot_ironbark: { id: 'pot_ironbark', name: 'Verdant Bark Tonic', icon: '🟢', kind: 'food', med: true, axis: 'magic', load: 1, maxStack: 20, healHp: 115, healSta: 50, healMp: 25, desc: 'Eastern living-sap draught restoring massive Health.' },

  // Tiered Cooked Meals (Max-Stat Buff Slot) & Infusions (Regen-Speed Buff Slot)
  meal_skewer:   { id: 'meal_skewer',   name: 'Seared Skewer',            icon: '🍢', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 35,  healSta: 40,  healMp: 0,   buffSlot: 'meal',  buffDur: 360, buff: { maxHp: 20, maxSta: 15 }, desc: 'T1 Campfire meal: +35 HP, +40 STA & +20 Max HP / +15 Max STA (6m).' },
  meal_broth:    { id: 'meal_broth',    name: 'Charred Bone Broth',       icon: '🥣', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 25,  healSta: 45,  healMp: 15,  buffSlot: 'meal',  buffDur: 360, buff: { maxHp: 10, maxSta: 25, maxMp: 15 }, desc: 'T1 Campfire broth: +25 HP, +45 STA & +10 Max HP / +25 Max STA / +15 Max MP (6m).' },
  meal_chowder:  { id: 'meal_chowder',  name: 'Coconut Fish Chowder',     icon: '🥘', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 40,  healSta: 45,  healMp: 0,   buffSlot: 'meal',  buffDur: 360, buff: { maxHp: 25, maxSta: 10 }, desc: 'T1 Campfire chowder: +40 HP, +45 STA & +25 Max HP / +10 Max STA (6m).' },
  meal_frost: { id: 'meal_frost', name: 'Frostroot Hotpot', icon: '🍲', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 45, healSta: 35, healMp: 0, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 35, dmgReduce: 0.15 }, desc: 'T1 Campfire meal: +45 HP, +35 STA & +35 Max HP, 15% less damage taken (6m). From the north, where the machines hit hard.' },
  meal_cactus: { id: 'meal_cactus', name: 'Prickly Pear Fish Grill', icon: '🌮', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 35, healSta: 60, healMp: 0, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 20, staSave: 0.35 }, desc: 'T1 Campfire meal: +35 HP, +60 STA & +20 Max HP, 35% less stamina used (6m). From the south, for crossing long stretches of desert.' },
  meal_ember: { id: 'meal_ember', name: 'Ember Pepper Curry', icon: '🍛', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 35, healSta: 50, healMp: 0, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 20, toolMult: 0.18 }, desc: 'T1 Campfire meal: +35 HP, +50 STA & +20 Max HP, 18% more weapon & tool damage (6m). From the west, with a fire that carries into your arm.' },
  meal_glow: { id: 'meal_glow', name: 'Glowcap Soup', icon: '🥣', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 45, healSta: 30, healMp: 40, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 20, hpRegen: 1.5, o2Save: 0.35 }, desc: 'T1 Campfire meal: +45 HP, +30 STA & +20 Max HP, +1.5 HP/s, 35% less air used (6m). From the east, for wading its marshes and diving off them.' },
  meal_mango: { id: 'meal_mango', name: 'Mango-Glazed Fish', icon: '🍣', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 40, healSta: 50, healMp: 0, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 20, maxSta: 20 }, desc: 'T1 Campfire meal: +40 HP, +50 STA & +20 Max HP / +20 Max STA (6m).' },
  meal_orchard: { id: 'meal_orchard', name: 'Baked Apples & Hazelnuts', icon: '🥧', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 40, healSta: 45, healMp: 0, buffSlot: 'meal', buffDur: 360, buff: { maxHp: 25, hpRegen: 1.0 }, desc: 'T1 Campfire meal: +40 HP, +45 STA & +25 Max HP / +1 HP/s (6m).' },
  drink_press: { id: 'drink_press', name: 'Pomegranate & Orange Press', icon: '🧃', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 20, healSta: 50, healMp: 15, buffSlot: 'drink', buffDur: 180, buff: { staRegenMult: 0.50 }, desc: 'T1 Regen Tonic: +50% STA Regen (3m).' },
  meal_chestnut: { id: 'meal_chestnut', name: 'Chestnut & Plum Roast', icon: '🍗', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 70, healSta: 60, healMp: 0, buffSlot: 'meal', buffDur: 600, buff: { maxHp: 55, maxSta: 25 }, desc: 'T2 Hearth meal: +70 HP, +60 STA & +55 Max HP / +25 Max STA (10m).' },
  drink_tea:     { id: 'drink_tea',     name: 'Wild Berry Tea',           icon: '🍵', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 20,  healSta: 35,  healMp: 20,  buffSlot: 'drink', buffDur: 180, buff: { hpRegen: 1.5, staRegenMult: 0.35 }, desc: 'T1 Campfire tea: +1.5 HP/s & +35% Stamina regen (3m).' },
  meal_stew:     { id: 'meal_stew',     name: "Hunter's Bone Stew",       icon: '🍲', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 65,  healSta: 65,  healMp: 15,  buffSlot: 'meal',  buffDur: 600, buff: { maxHp: 45, maxSta: 35 }, desc: 'T2 Hearth stew: +65 HP/STA & +45 Max HP / +35 Max STA (10m).' },
  meal_roast:    { id: 'meal_roast',    name: 'Crystal-Glazed Roast',     icon: '🍖', kind: 'food', axis: 'magic',   load: 0, maxStack: 40, healHp: 55,  healSta: 45,  healMp: 55,  buffSlot: 'meal',  buffDur: 600, buff: { maxHp: 35, maxMp: 45 }, desc: 'T2 Hearth roast: +55 HP/MP & +35 Max HP / +45 Max MP (10m).' },
  drink_infuse:  { id: 'drink_infuse',  name: 'Arcane Herb Infusion',     icon: '🫖', kind: 'food', axis: 'magic',   load: 0, maxStack: 40, healHp: 25,  healSta: 40,  healMp: 65,  buffSlot: 'drink', buffDur: 300, buff: { mpRegenMult: 0.60, staRegenMult: 0.35 }, desc: 'T2 Hearth brew: +60% Mana regen & +35% Stamina regen (5m).' },
  drink_marrow:  { id: 'drink_marrow',  name: 'Spiced Marrow Tonic',      icon: '🍺', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 50,  healSta: 55,  healMp: 15,  buffSlot: 'drink', buffDur: 300, buff: { hpRegen: 4.0, staRegenMult: 0.55 }, desc: 'T2 Hearth tonic: +4.0 HP/s & +55% Stamina regen (5m).' },
  meal_warfeast: { id: 'meal_warfeast', name: 'Dominion War-Feast',       icon: '🥩', kind: 'food', axis: 'tech',    load: 0, maxStack: 40, healHp: 110, healSta: 110, healMp: 30,  buffSlot: 'meal',  buffDur: 960, buff: { maxHp: 85, maxSta: 70 }, desc: 'T3 Forge feast: +110 HP/STA & +85 Max HP / +70 Max STA (16m).' },
  meal_banquet:  { id: 'meal_banquet',  name: 'Astral Convergence Banquet',icon: '🍽️', kind: 'food', axis: 'neutral', load: 0, maxStack: 40, healHp: 120, healSta: 100, healMp: 120, buffSlot: 'meal',  buffDur: 960, buff: { maxHp: 70, maxSta: 60, maxMp: 80 }, desc: 'T3 Forge banquet: +70 Max HP, +60 Max STA & +80 Max MP (16m).' },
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
  // Junk washed up in crates (world/flotsam.js). It is good for nothing
  soggy_boot:     { id: 'soggy_boot', name: 'Soggy Boot', icon: '🥾', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'One boot, the left. Something has been living in it.' },
  cracked_bottle: { id: 'cracked_bottle', name: 'Cracked Bottle', icon: '🍾', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'Whatever message it carried has washed out.' },
  rusted_tin:     { id: 'rusted_tin', name: 'Rusted Tin', icon: '🥫', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'No label, and a hole in the bottom.' },
  frayed_rope:    { id: 'frayed_rope', name: 'Frayed Rope', icon: '🪢', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'Rotten right through; it comes apart in your hands.' },
  broken_compass: { id: 'broken_compass', name: 'Broken Compass', icon: '🧭', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'The needle points at you, wherever you stand.' },
  pulped_book:    { id: 'pulped_book', name: 'Pulped Book', icon: '📕', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'The pages have set into one solid block.' },
  bent_spoon:     { id: 'bent_spoon', name: 'Bent Spoon', icon: '🥄', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'It has had a hard life.' },
  snapped_oar:    { id: 'snapped_oar', name: 'Snapped Oar', icon: '🛶', kind: 'junk', axis: 'neutral', load: 0, maxStack: 40, desc: 'Half an oar is no use to a boat.' },
};

// what a recipe is made at. A campfire has to be alight
export const STATIONS = {
  hand: { name: 'By hand', icon: '✋', types: [] },
  fire: { name: 'Campfire or Hearth', icon: '🔥', types: ['campfire', 'hearth', 'culinary_forge'] },
  bench: { name: 'Workbench', icon: '🛠', types: ['workbench'] },
};
export const STATION_REACH = 6; // metres
// the kinds of station that can be used from a place
export function stationsNear(buildings, x, y, z) {
  const near = new Set(['hand']);
  for (const b of buildings) {
    if (b.out || Math.hypot(b.x - x, b.y - y, b.z - z) > STATION_REACH) continue;
    for (const k in STATIONS) if (STATIONS[k].types.includes(b.type)) near.add(k);
  }
  return near;
}

// at: the station it needs; none means by hand. tool: what must be in the pack, and is not used up
export const RECIPES = [
  { id: 'r_crude_axe', out: 'crude_axe', count: 1, cost: { frond: 2, stone: 2 }, desc: 'First tool: chop palm trees for timber & fiber' },
  { id: 'r_bag_crude', out: 'bag_crude', count: 1, cost: { frond: 4, fiber: 4, wood: 2 }, desc: 'Unlocks all 10 hotkey boxes (1–0)' },
  { id: 'r_bag_woven', out: 'bag_woven', count: 1, cost: { hide: 4, fiber: 6, wood: 4 }, desc: 'Unlocks 2 hotkey bars (↑/↓ switch)' },
  { id: 'r_bag_satchel', at: 'bench', out: 'bag_satchel', count: 1, cost: { hide: 6, sinew: 4, copper_ingot: 3 }, desc: 'Unlocks 4 hotkey bars' },
  { id: 'r_bag_grand', at: 'bench', out: 'bag_grand', count: 1, cost: { steel_plate: 4, mana_core: 1, hide: 6, copper_wire: 4 }, desc: 'Unlocks all 8 hotkey bars' },
  { id: 'r_bag_forage', out: 'bag_forage', count: 1, cost: { frond: 3, fiber: 5 }, desc: 'Food bag: 2 kinds of food, eaten when hungry' },
  { id: 'r_bag_provision', at: 'bench', out: 'bag_provision', count: 1, cost: { hide: 4, sinew: 2, copper_ingot: 1 }, desc: 'Food bag: 4 kinds, and keeps a meal bonus going' },
  { id: 'r_flask_coconut', out: 'flask_coconut', count: 1, cost: { coconut: 2, fiber: 3 }, desc: 'Water bottle: 2 mouthfuls, drunk when thirsty' },
  { id: 'r_flask_skin', out: 'flask_skin', count: 1, cost: { hide: 3, sinew: 1 }, desc: 'Water bottle: 5 mouthfuls and a drink' },
  { id: 'r_flask_canteen', at: 'bench', out: 'flask_canteen', count: 1, cost: { copper_ingot: 4, hide: 1 }, desc: 'Water bottle: 9 mouthfuls, 2 drinks, keeps a bonus going' },
  { id: 'r_kit_salve', at: 'bench', out: 'kit_salve', count: 1, cost: { hide: 2, fiber: 4, mana_shard: 1 }, desc: '✦ Medicine: 2 kinds of salve or potion' },
  { id: 'r_kit_tin', at: 'bench', out: 'kit_tin', count: 1, cost: { copper_ingot: 3, fiber: 3 }, desc: '⚙ Medicine: 2 kinds of dressing or stim' },
  { id: 'r_salve', out: 'salve', count: 2, cost: { berries: 2, resin: 1, mana_shard: 1 }, desc: '+55 HP, +15 MP' },
  { id: 'r_dressing', out: 'dressing', count: 2, cost: { fiber: 4, hide: 1, copper_wire: 1 }, desc: '+60 HP, +10 STA' },
  { id: 'r_axe', out: 'axe', count: 1, cost: { wood: 3, stone: 2 }, desc: 'Chops trees quickly' },
  { id: 'r_pickaxe', out: 'pickaxe', count: 1, cost: { wood: 3, stone: 3 }, desc: 'Mines boulders, ore & crystals' },
  { id: 'r_hammer', out: 'hammer', count: 1, cost: { wood: 4, stone: 3 }, desc: 'Base building tool' },
  { id: 'r_froe', out: 'froe', count: 1, cost: { wood: 3, stone: 3, fiber: 2 }, desc: 'Splits logs into Riven Boards' },
  { id: 'r_board', tool: 'froe', out: 'board', count: 1, cost: { wood: 3 }, desc: 'Split by hand: slow going, and wasteful' },
  { id: 'r_torch_tar', out: 'torch', count: 1, cost: { wood: 2, fiber: 1, tar: 1 }, desc: 'Tar torch for night light' },
  { id: 'r_torch', out: 'torch', count: 1, cost: { wood: 2, fiber: 1, resin: 2 }, desc: 'Pine-resin torch for night light' },
  { id: 'r_canoe', out: 'canoe', count: 1, cost: { wood: 8, hide: 2, resin: 2 }, desc: 'A boat you can carry, for lakes and streams' },
  { id: 'r_bucket', out: 'bucket', count: 1, cost: { wood: 3, fiber: 2 }, desc: 'Carries water to put out fires' },
  { id: 'r_cook_meat', at: 'fire', out: 'cooked_meat', count: 1, cost: { raw_meat: 1 }, desc: '+45 HP, +50 STA · +10 Max HP (4m)' },
  { id: 'r_cook_fish', at: 'fire', out: 'cooked_fish', count: 1, cost: { raw_fish: 1 }, desc: '+40 HP, +55 STA · +10 Max HP (4m)' },
  { id: 'r_sling', out: 'sling', count: 1, cost: { fiber: 5 }, desc: 'First hunting weapon: hurls Stones up to 26 m' },
  { id: 'r_crude_bow', out: 'crude_bow', count: 1, cost: { wood: 3, fiber: 3 }, desc: 'Starter 2H driftwood bow (uses Arrows)' },
  { id: 'r_flint_arrow', out: 'flint_arrow', count: 8, cost: { wood: 1, stone: 1, feather: 2 }, desc: '8× Flint Arrows (+12 Pierce dmg)' },
  { id: 'r_light_crossbow', at: 'bench', out: 'light_crossbow', count: 1, cost: { wood: 4, sinew: 2, stone: 2 }, desc: 'Ring 1 heavy timber crossbow (uses Bolts)' },
  { id: 'r_copper_bolt', at: 'bench', out: 'copper_bolt', count: 8, cost: { wood: 1, copper_ingot: 1, feather: 2 }, desc: '8× Copper Quarrel Bolts (+18 Pierce dmg)' },
  { id: 'r_wooden_spear', out: 'wooden_spear', count: 1, cost: { wood: 2, stone: 1, fiber: 1 }, desc: 'First spear (26 Pierce, 6.5 m)' },
  { id: 'r_spear', out: 'bone_spear', count: 1, cost: { wood: 2, bone: 2, sinew: 1 }, desc: '1H Pierce spear (58 dmg, 8.5 m)' },
  { id: 'r_club', out: 'stone_club', count: 1, cost: { wood: 2, stone: 3 }, desc: '1H Blunt club (36 dmg, crushes crabs)' },
  { id: 'r_copper_sword', at: 'bench', out: 'copper_sword', count: 1, cost: { copper_ingot: 2, wood: 1, sinew: 1 }, desc: '1H Slash shortsword (48 dmg, fast)' },
  { id: 'r_copper_mace', at: 'bench', out: 'copper_mace', count: 1, cost: { copper_ingot: 3, wood: 2 }, desc: '1H Blunt flanged mace (60 dmg)' },
  { id: 'r_copper_spear', at: 'bench', out: 'copper_spear', count: 1, cost: { copper_ingot: 2, wood: 3, sinew: 1 }, desc: '1H Pierce war-pike (78 dmg, 9 m)' },
  { id: 'r_battle_axe', at: 'bench', out: 'battle_axe', count: 1, cost: { copper_ingot: 4, wood: 2, sinew: 1 }, desc: '2H Slash battleaxe (72 dmg)' },
  { id: 'r_antler_pick', at: 'bench', out: 'antler_pickaxe', count: 1, cost: { wood: 3, antler: 2, sinew: 1 }, desc: 'Strong antler mining pick' },
  { id: 'r_poultice', out: 'poultice', count: 1, cost: { hide: 2, berries: 2 }, desc: '+65 HP healing wrap' },
  { id: 'r_staff', at: 'bench', out: 'staff', count: 1, cost: { wood: 3, mana_shard: 3 }, desc: 'Channels Mana & harvests crystals' },
  { id: 'r_elixir', at: 'fire', out: 'mana_elixir', count: 1, cost: { mana_shard: 2, berries: 2 }, desc: '+50 MP, +15 HP' },
  { id: 'r_ingot', at: 'fire', out: 'copper_ingot', count: 1, cost: { ore_copper: 1, wood: 1 }, desc: 'Smelted copper bar' },
  { id: 'r_wire', at: 'bench', out: 'copper_wire', count: 2, cost: { copper_ingot: 1 }, desc: 'Conductive factory wiring' },
  { id: 'r_mana_core', at: 'bench', out: 'mana_core', count: 1, cost: { mana_shard: 2, copper_wire: 2 }, desc: 'High-tier energy core' },
];

export const WORKBENCH_RECIPES = [
  { id: 'wb_bow', out: 'hunter_bow', count: 1, cost: { wood: 3, sinew: 2, bone: 2 }, desc: 'Ring 1 fast 2H hunting bow (46 + Arrow dmg)' },
  { id: 'wb_crossbow', out: 'heavy_crossbow', count: 1, cost: { iron_fitting: 3, board: 2, sinew: 2 }, desc: 'Ring 2 heavy 2H crossbow (96 + Bolt dmg)' },
  // Basic Ring 1–2 Arrows, Crossbow Bolts & Tech Ammo (High-tier Magic Wands/Staves & Ring 2–3 Tech Firearms require Fixed Sanctum Forges!)
  { id: 'wb_copper_arrow', out: 'copper_arrow', count: 10, cost: { wood: 1, copper_ingot: 1, feather: 2 }, desc: '10× North/Ring 1–2 Copper Broadhead Arrows (+24 Pierce)' },
  { id: 'wb_thorn_arrow', out: 'thorn_arrow', count: 10, cost: { wood: 1, resin: 1, feather: 2 }, desc: '10× East/Ring 1–2 Heartwood Thorn Arrows (+26 Pierce)' },
  { id: 'wb_quartz_arrow', out: 'quartz_arrow', count: 10, cost: { wood: 1, silicon: 1, feather: 2 }, desc: '10× South/Ring 1–2 Solaris Prism Arrows (+28 Arcane)' },
  { id: 'wb_brimstone_arrow', out: 'brimstone_arrow', count: 10, cost: { wood: 1, void_salt: 1, feather: 2 }, desc: '10× West/Ring 1–2 Brimstone Fire Arrows (+32 Arcane)' },
  { id: 'wb_steel_bolt', out: 'steel_bolt', count: 12, cost: { steel_plate: 1, feather: 2 }, desc: '12× North Ring 2 Dominion Steel Bolts (+38 Pierce)' },
  { id: 'wb_crystal_bolt', out: 'crystal_bolt', count: 10, cost: { mana_shard: 1, copper_wire: 1, feather: 2 }, desc: '10× South/East Ring 2 Crystal Bolts (+42 Arcane)' },
  { id: 'wb_iron_slug', out: 'iron_slug', count: 16, cost: { copper_ingot: 1, coal: 1 }, desc: '16× North Ring 2 Kinetic Slugs (+22 Pierce)' },
  { id: 'wb_energy_cell', out: 'energy_cell', count: 20, cost: { silicon: 1, copper_wire: 1 }, desc: '20× South Ring 2 Solaris Photonic Cells (+24 Arcane)' },
  { id: 'wb_steel_pike', out: 'steel_pike', count: 1, cost: { steel_plate: 2, wood: 4, sinew: 1 }, desc: 'North 2H long pike (124 Pierce · 10.2 m reach)' },
  { id: 'wb_steel_sword', out: 'steel_sword', count: 1, cost: { steel_plate: 2, copper_ingot: 1, wood: 1 }, desc: 'North 1H steel sword (78 Slash · pairs w/ shield)' },
  { id: 'wb_warhammer', out: 'steel_warhammer', count: 1, cost: { steel_plate: 3, wood: 2, coal: 1 }, desc: 'North 2H crushing warhammer (115 Blunt)' },
  { id: 'wb_conduit', out: 'arcane_conduit', count: 1, cost: { mana_core: 1, copper_ingot: 2, antler: 1 }, desc: 'Tier-2 Mana staff (95 crystal dmg, 22 m light)' },
  { id: 'wb_copper_axe', out: 'copper_axe', count: 1, cost: { copper_ingot: 3, wood: 2, sinew: 1 }, desc: 'Forged Copper Axe (70 tree dmg)' },
  { id: 'wb_copper_pick', out: 'copper_pickaxe', count: 1, cost: { copper_ingot: 3, wood: 2, sinew: 1 }, desc: 'Forged Copper Pickaxe (72 rock dmg)' },
  { id: 'wb_frame', out: 'mech_frame', count: 1, cost: { copper_ingot: 2, stone_brick: 2 }, desc: 'Heavy industrial chassis' },
  { id: 'wb_sword', out: 'heavy_sword', count: 1, cost: { steel_plate: 3, coal: 2, wood: 2 }, desc: 'Northern heavy steel greatsword (92 melee dmg)' },
  { id: 'wb_hamper', out: 'bag_hamper', count: 1, cost: { steel_plate: 2, hide: 4, silicon: 2 }, desc: 'Food bag: 6 kinds, 15 of each, keeps a meal bonus going' },
  { id: 'wb_larder', out: 'bag_larder', count: 1, cost: { mana_core: 2, spirit_dew: 2, root_heart: 1, hide: 6 }, desc: 'Food bag: 8 kinds, 40 of each, keeps a meal bonus going' },
  { id: 'wb_condenser', out: 'flask_condenser', count: 1, cost: { steel_plate: 2, optic_chip: 1, copper_wire: 4, glass: 3 }, desc: '⚙ Water bottle: 16 mouthfuls, fills itself, 3 drinks' },
  { id: 'wb_spring', out: 'flask_spring', count: 1, cost: { spirit_dew: 3, mana_core: 1, root_heart: 1 }, desc: '✦ Water bottle: 16 mouthfuls, fills itself, 3 drinks' },
  { id: 'wb_bandolier', out: 'kit_bandolier', count: 1, cost: { hide: 4, sinew: 2, mana_core: 1 }, desc: '✦ Medicine: 4 kinds of salve or potion, 8 of each' },
  { id: 'wb_alchemist', out: 'kit_alchemist', count: 1, cost: { void_salt: 2, spirit_dew: 2, mana_core: 2, glass: 4 }, desc: '✦ Medicine: 6 kinds of salve or potion, 20 of each' },
  { id: 'wb_medkit', out: 'kit_medkit', count: 1, cost: { steel_plate: 2, copper_wire: 2, silicon: 1 }, desc: '⚙ Medicine: 4 kinds of dressing or stim, 8 of each' },
  { id: 'wb_injector', out: 'kit_injector', count: 1, cost: { steel_plate: 2, optic_chip: 2, mech_frame: 1 }, desc: '⚙ Medicine: 6 kinds of dressing or stim, 20 of each' },
  { id: 'wb_stim', out: 'stim', count: 2, cost: { silicon: 1, copper_wire: 1, berries: 2 }, desc: '+50 HP, +60 STA · 15% more damage, +30 Max STA (3m)' },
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
  { id: 'al_ward', out: 'ward_potion', count: 2, cost: { spirit_dew: 1, mana_shard: 2, berries: 2 }, desc: '+40 HP/MP · 12% less damage, +50% MP Regen (3m)' },
  { id: 'al_core', out: 'mana_core', count: 1, cost: { mana_shard: 3, void_salt: 1 }, desc: 'Alchemical Mana Core transmutation' },
];

export const COOKING_RECIPES = [
  // Tier 1: Campfire (2 ingredients)
  { id: 'ck_skewer',   tier: 1, out: 'meal_skewer',    count: 2, cost: { raw_meat: 1, berries: 2 }, desc: '+35 HP/40 STA · +20 Max HP, +15 Max STA (6m)' },
  { id: 'ck_broth',    tier: 1, out: 'meal_broth',     count: 2, cost: { bone: 1, fiber: 2 }, desc: '+25 HP/45 STA · +10 Max HP, +25 Max STA, +15 Max MP (6m)' },
  { id: 'ck_chowder',  tier: 1, out: 'meal_chowder',   count: 2, cost: { raw_fish: 2, coconut: 1 }, desc: '+40 HP/45 STA · +25 Max HP, +10 Max STA (6m)' },
  { id: 'ck_frost', tier: 1, out: 'meal_frost', count: 2, cost: { frostroot: 2, raw_meat: 1 }, desc: '+45 HP/35 STA · +35 Max HP, 15% less damage taken (6m)' },
  { id: 'ck_cactus', tier: 1, out: 'meal_cactus', count: 2, cost: { prickly_pear: 2, raw_fish: 1 }, desc: '+35 HP/60 STA · +20 Max HP, 35% less stamina used (6m)' },
  { id: 'ck_ember', tier: 1, out: 'meal_ember', count: 2, cost: { ember_pepper: 2, raw_meat: 1 }, desc: '+35 HP/50 STA · +20 Max HP, 18% more weapon & tool damage (6m)' },
  { id: 'ck_glow', tier: 1, out: 'meal_glow', count: 2, cost: { glowcap: 2, coconut: 1 }, desc: '+45 HP/30 STA · +20 Max HP, +1.5 HP/s, 35% less air used (6m)' },
  { id: 'ck_mango', tier: 1, out: 'meal_mango', count: 2, cost: { mango: 2, raw_fish: 1 }, desc: '+40 HP/50 STA · +20 Max HP, +20 Max STA (6m)' },
  { id: 'ck_orchard', tier: 1, out: 'meal_orchard', count: 2, cost: { apple: 2, hazelnut: 2 }, desc: '+40 HP/45 STA · +25 Max HP, +1 HP/s (6m)' },
  { id: 'ck_press', tier: 1, out: 'drink_press', count: 2, cost: { pomegranate: 1, orange: 2 }, desc: 'Regen Tonic: +50% STA Regen (3m)' },
  { id: 'ck_tea',      tier: 1, out: 'drink_tea',      count: 2, cost: { berries: 3, fiber: 2 }, desc: 'Regen Tonic: +1.5 HP/s & +35% STA Regen (3m)' },
  // Tier 2: Iron Hearth & Cauldron (3 ingredients)
  { id: 'ck_stew',     tier: 2, out: 'meal_stew',      count: 2, cost: { raw_meat: 2, bone: 1, berries: 2 }, desc: '+65 HP/STA · +45 Max HP, +35 Max STA (10m)' },
  { id: 'ck_chestnut', tier: 2, out: 'meal_chestnut', count: 2, cost: { raw_meat: 2, chestnut: 2, plum: 2 }, desc: '+70 HP/60 STA · +55 Max HP, +25 Max STA (10m)' },
  { id: 'ck_roast',    tier: 2, out: 'meal_roast',     count: 2, cost: { raw_meat: 2, mana_shard: 2, fiber: 2 }, desc: '+55 HP/MP · +35 Max HP, +45 Max MP (10m)' },
  { id: 'ck_infuse',   tier: 2, out: 'drink_infuse',   count: 2, cost: { berries: 3, mana_shard: 2, fiber: 2 }, desc: 'Regen Tonic: +60% MP Regen & +35% STA Regen (5m)' },
  { id: 'ck_marrow',   tier: 2, out: 'drink_marrow',   count: 2, cost: { bone: 2, berries: 2, fiber: 2 }, desc: 'Regen Tonic: +4.0 HP/s & +55% STA Regen (5m)' },
  // Tier 3: Arcane Culinary Forge (4–5 cardinal ingredients)
  { id: 'ck_warfeast', tier: 3, out: 'meal_warfeast',  count: 2, cost: { raw_meat: 3, bone: 2, void_salt: 1, berries: 3 }, desc: '+110 HP/STA · +85 Max HP, +70 Max STA (16m)' },
  { id: 'ck_banquet',  tier: 3, out: 'meal_banquet',   count: 2, cost: { raw_meat: 2, spirit_dew: 1, void_salt: 1, mana_shard: 2, root_heart: 1 }, desc: '+120 HP/MP · +70 Max HP, +60 Max STA, +80 Max MP (16m)' },
  { id: 'ck_consomme', tier: 3, out: 'drink_consomme', count: 2, cost: { spirit_dew: 2, berries: 3, root_heart: 1, fiber: 2 }, desc: 'Regen Elixir: +8 HP/s, +90% STA & +90% MP Regen (8m)' },
];

export function makeStack(id, count = 1) {
  const def = ITEMS[id];
  if (!def) return null;
  return { id: def.id, count: def.maxStack === 1 ? 1 : count };
}
