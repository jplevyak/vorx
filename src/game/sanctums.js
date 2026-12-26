// ============================================================================
// Fixed World Sanctum Forges (Uncraftable Creation Stations) & Tiered Recipes
// ============================================================================

export const SANCTUM_FORGES = {
  // West — Obsidian Veil (Occult / Arcane Magic)
  west_r1: {
    id: 'west_r1', civ: 'west', ring: 1, archetype: 0, mat: 17, seed: 0.42,
    icon: '🌊', name: 'Runic Scrying Pond',
    dungeonName: 'Obsidian Rune-Labyrinth',
    desc: 'A glowing obsidian basin inside a West Ring 1 catacomb maze. Crafts Tier-1 Western Wands & Staves.',
  },
  west_r2: {
    id: 'west_r2', civ: 'west', ring: 2, archetype: 1, mat: 17, seed: 0.55,
    icon: '🩸', name: 'Bloodstone Infusion Altar',
    dungeonName: 'Bloodstone Cloister Complex',
    desc: 'A rune-carved slab in a West Ring 2 cloister. Channels Crimson Ashwood & Blood-Quartz into Tier-2 Wands, Staves & Hexbows.',
  },
  west_r3: {
    id: 'west_r3', civ: 'west', ring: 3, archetype: 2, mat: 17, seed: 0.70,
    icon: '⬛', name: 'Abyssal Reliquary Box',
    dungeonName: 'Abyssal Citadel Labyrinth',
    desc: 'A levitating obsidian puzzle-box in a West Capital maze. Forges Masterwork Void-Heart Staves, Wands & Runic Weapons.',
  },

  // East — Verdant Communion (Nature / Spirit Magic)
  east_r1: {
    id: 'east_r1', civ: 'east', ring: 1, archetype: 0, mat: 17, seed: 0.85,
    icon: '💧', name: 'Dew-Spring Pool',
    dungeonName: 'Briar-Stone Labyrinth',
    desc: 'A bioluminescent mossy basin in an East Ring 1 ruin maze. Crafts Dew-Spring Wands & Thorn Arrows.',
  },
  east_r2: {
    id: 'east_r2', civ: 'east', ring: 2, archetype: 1, mat: 17, seed: 0.82,
    icon: '🌿', name: 'Heartwood Seed-Table',
    dungeonName: 'Overgrown Grove Complex',
    desc: 'A living root altar in an East Ring 2 temple complex. Crafts Heartwood Prism Staves & Verdant Longbows.',
  },
  east_r3: {
    id: 'east_r3', civ: 'east', ring: 3, archetype: 0, mat: 17, seed: 0.92,
    icon: '🌳', name: 'World-Root Crown Well',
    dungeonName: 'World-Root Sanctum Maze',
    desc: 'An ancient glowing canopy well in an East Capital sanctum. Crafts World-Root Staves, Warbows & Mauls.',
  },

  // North — Iron Dominion (Heavy Kinetic Tech)
  north_r1: {
    id: 'north_r1', civ: 'north', ring: 1, archetype: 3, mat: 18, seed: 0.35,
    icon: '⚙️', name: 'Field Munitions Press',
    dungeonName: 'Scrap-Iron Outpost Complex',
    desc: 'A riveted hydraulic press inside a North Ring 1 bunker. Crafts Heavy Crossbows & Rivet Revolvers.',
  },
  north_r2: {
    id: 'north_r2', civ: 'north', ring: 2, archetype: 3, mat: 18, seed: 0.55,
    icon: '🔧', name: 'Foundry Ordnance Lathe',
    dungeonName: 'Iron Foundry Bunker Complex',
    desc: 'A precision heavy-arms gantry in a North Ring 2 foundry. Crafts Dominion Scatterguns, Autocannons & Steel Ordnance.',
  },
  north_r3: {
    id: 'north_r3', civ: 'north', ring: 3, archetype: 3, mat: 18, seed: 0.70,
    icon: '☢️', name: 'Fission Rail-Forge',
    dungeonName: 'Reactor Ordnance Citadel',
    desc: 'A shielded nuclear weapons forge in a North Capital citadel. Crafts Dominion Rail Rifles, Siege Arbalests & Fission Ordnance.',
  },

  // South — Solaris Lattice (Photonic / Energy Tech)
  south_r1: {
    id: 'south_r1', civ: 'south', ring: 1, archetype: 1, mat: 18, seed: 0.82,
    icon: '💠', name: 'Quartz Focusing Bench',
    dungeonName: 'Quartz Cloister Maze',
    desc: 'A crystalline optics bench in a South Ring 1 cloister. Crafts Solaris Prism Arrows & early Photonic gear.',
  },
  south_r2: {
    id: 'south_r2', civ: 'south', ring: 2, archetype: 1, mat: 18, seed: 0.85,
    icon: '⚡', name: 'Photonic Calibration Table',
    dungeonName: 'Concentric Lattice Maze',
    desc: 'A holographic lens rig in a South Ring 2 mirror-maze. Crafts Solaris Arc Carbines, Laser Rifles & Photonic Cells.',
  },
  south_r3: {
    id: 'south_r3', civ: 'south', ring: 3, archetype: 2, mat: 18, seed: 0.95,
    icon: '☀️', name: 'Quantum Lattice Chamber',
    dungeonName: 'Grand Prism Spire-Complex',
    desc: 'A floating prism forge-chamber in a South Capital labyrinth. Crafts Solaris Plasma Cannons, Sabres, Lances & Quantum Cells.',
  },
};

export const SANCTUM_FORGE_LIST = Object.values(SANCTUM_FORGES);

export function getSanctumForge(civ, ring) {
  const r = Math.max(1, Math.min(3, ring | 0));
  return SANCTUM_FORGES[`${civ}_r${r}`] || SANCTUM_FORGES.west_r1;
}

// Recipes craftable ONLY at Fixed Sanctum Forges (matching civ, ring <= station.ring)
export const SANCTUM_RECIPES = [
  // --- WEST: Obsidian Veil (Wood x Crystal Wands, Staves & Occult Arms) ---
  { id: 'sf_wand_ash',     civ: 'west',  ring: 1, out: 'wand_ash_brimstone',      count: 1, cost: { ash_timber: 3, brimstone_crystal: 2, mana_shard: 1 }, desc: '1H Fire Wand (42 dmg · 7 MP · pairs w/ Shield)' },
  { id: 'sf_staff_ash',    civ: 'west',  ring: 1, out: 'staff_ash_runed',         count: 1, cost: { ash_timber: 5, brimstone_crystal: 3, void_salt: 2 }, desc: '2H Fire Staff (78 dmg · 18 m light)' },
  { id: 'sf_brim_arrow',   civ: 'west',  ring: 1, out: 'brimstone_arrow',         count: 12, cost: { ash_timber: 1, brimstone_crystal: 1, feather: 2 }, desc: '12× Brimstone Fire Arrows (+32 Fire)' },
  { id: 'sf_wand_crimson', civ: 'west',  ring: 2, out: 'wand_crimson_blood',      count: 1, cost: { crimson_timber: 3, blood_quartz: 2, void_salt: 2 }, desc: '1H Siphon Wand (68 Bleed · +6 HP/hit · 8 MP)' },
  { id: 'sf_staff_hex',    civ: 'west',  ring: 2, out: 'staff_obsidian_hex',      count: 1, cost: { crimson_timber: 5, blood_quartz: 3, mana_core: 1 }, desc: '2H Tri-Bolt Staff (3×52 Dark fan · 24 m light)' },
  { id: 'sf_obsidian_spear', civ: 'west', ring: 2, out: 'obsidian_spear', count: 1, cost: { crimson_timber: 3, obsidian_slab: 2, sinew: 1 }, desc: '1H Runed Spear (102 Dark · 9.2 m reach)' },
  { id: 'sf_ash_bow',      civ: 'west',  ring: 2, out: 'ashwood_recurve',         count: 1, cost: { crimson_timber: 4, sinew: 3, blood_quartz: 2 }, desc: '2H Arcane Recurve Bow (64 + Arrow dmg)' },
  { id: 'sf_pick_west', civ: 'west', ring: 2, out: 'deep_pick', count: 1, cost: { obsidian_slab: 4, wood: 2, sinew: 1 }, desc: '2H Pick for third-ring rock, ore & crystal (110 rock dmg)' },
  { id: 'sf_axe_west', civ: 'west', ring: 2, out: 'great_axe', count: 1, cost: { obsidian_slab: 4, wood: 2, sinew: 1 }, desc: '2H Axe for third-ring trees (105 tree dmg)' },
  { id: 'sf_wand_void',    civ: 'west',  ring: 3, out: 'wand_petrified_void',     count: 1, cost: { petrified_wood: 3, void_heart: 2, mana_core: 1 }, desc: '1H Void-Heart Wand (88 Dark · 0.20s · 8 MP)' },
  { id: 'sf_staff_abyss',  civ: 'west',  ring: 3, out: 'staff_abyssal_sovereign', count: 1, cost: { petrified_wood: 5, void_alloy: 4, mana_core: 2 }, desc: '2H Capital Staff (215 Dark · 5.5 m Rift Nova AoE)' },
  { id: 'sf_runic_xbow',   civ: 'west',  ring: 3, out: 'runic_crossbow',          count: 1, cost: { petrified_wood: 4, void_alloy: 3, mana_core: 1, sinew: 2 }, desc: '2H Runic Crossbow (200 + Bolt dmg)' },
  { id: 'sf_obs_sword',    civ: 'west',  ring: 3, out: 'obsidian_greatsword',     count: 1, cost: { obsidian_slab: 4, void_alloy: 4, mana_core: 2 }, desc: '2H Capital Obsidian Greatsword (205 Arcane)' },
  { id: 'sf_void_bolt',    civ: 'west',  ring: 3, out: 'void_bolt',               count: 18, cost: { void_heart: 1, void_salt: 1, feather: 2 }, desc: '18× Runic Void Bolts (+68 Dark)' },

  // --- EAST: Verdant Communion (Living Wood x Crystal Wands, Staves & Spirit Bows) ---
  { id: 'sf_wand_dew',     civ: 'east',  ring: 1, out: 'wand_verdant_dew',        count: 1, cost: { wood: 3, spirit_dew: 2, mana_shard: 1 }, desc: '1H Spirit Wand (40 Holy · +4 HP/hit · 7 MP)' },
  { id: 'sf_thorn_arrow',  civ: 'east',  ring: 1, out: 'thorn_arrow',             count: 12, cost: { wood: 1, resin: 1, feather: 2 }, desc: '12× Heartwood Thorn Arrows (+26 Poison)' },
  { id: 'sf_staff_prism',  civ: 'east',  ring: 2, out: 'staff_heartwood_prism',   count: 1, cost: { ironwood_log: 4, astral_prism: 2, spirit_dew: 2 }, desc: '2H Prism Staff (3×46 Holy fan · +6 HP/hit)' },
  { id: 'sf_heartwood_spear', civ: 'east', ring: 2, out: 'heartwood_spear', count: 1, cost: { ironwood_log: 3, spirit_dew: 2, sinew: 1 }, desc: '1H Living Spear (100 Pierce · 9.2 m reach · +3 HP per hit)' },
  { id: 'sf_verdant_bow',  civ: 'east',  ring: 2, out: 'verdant_longbow',         count: 1, cost: { plank: 4, sinew: 3, spirit_dew: 2 }, desc: '2H Spirit Longbow (62 + Arrow dmg)' },
  { id: 'sf_pick_east', civ: 'east', ring: 2, out: 'deep_pick', count: 1, cost: { plank: 4, wood: 2, sinew: 1 }, desc: '2H Pick for third-ring rock, ore & crystal (110 rock dmg)' },
  { id: 'sf_axe_east', civ: 'east', ring: 2, out: 'great_axe', count: 1, cost: { plank: 4, wood: 2, sinew: 1 }, desc: '2H Axe for third-ring trees (105 tree dmg)' },
  { id: 'sf_staff_crown',  civ: 'east',  ring: 3, out: 'staff_worldroot_crown',   count: 1, cost: { worldroot_bough: 5, astral_prism: 3, root_heart: 1 }, desc: '2H Capital Crown Staff (195 Holy · 5 m Nova · +12 HP)' },
  { id: 'sf_world_bow',    civ: 'east',  ring: 3, out: 'worldroot_warbow',        count: 1, cost: { laminate: 5, root_heart: 1, spirit_dew: 2, sinew: 3 }, desc: '2H Capital Living Warbow (66 + Arrow dmg)' },
  { id: 'sf_heart_maul',   civ: 'east',  ring: 3, out: 'heartwood_maul',          count: 1, cost: { laminate: 5, root_heart: 1, spirit_dew: 2 }, desc: '2H Capital Heartwood Maul (200 Blunt · +8 HP/hit)' },
  { id: 'sf_spirit_arrow', civ: 'east',  ring: 3, out: 'spirit_arrow',            count: 15, cost: { worldroot_bough: 1, spirit_dew: 1, feather: 2 }, desc: '15× Astral Spirit Arrows (+54 Holy)' },

  // --- NORTH: Iron Dominion (High-Tier Kinetic Firearms & Siege Tech) ---
  { id: 'sf_heavy_xbow',   civ: 'north', ring: 1, out: 'heavy_crossbow',          count: 1, cost: { iron_fitting: 3, board: 2, sinew: 2 }, desc: '2H Iron-Crank Crossbow (96 + Bolt dmg)' },
  { id: 'sf_revolver',     civ: 'north', ring: 1, out: 'rivet_revolver',          count: 1, cost: { steel_plate: 2, copper_ingot: 2, coal: 2 }, desc: '1H Rivet Revolver (62 + Slug dmg · pairs w/ Shield)' },
  { id: 'sf_iron_slug',    civ: 'north', ring: 1, out: 'iron_slug',               count: 20, cost: { copper_ingot: 1, coal: 1 }, desc: '20× Dominion Kinetic Slugs (+22 Ballistic)' },
  { id: 'sf_steel', civ: 'north', ring: 2, out: 'steel_plate', count: 2, cost: { ore_iron: 2, coal: 2 }, desc: '2× Heavy Steel Plate, far quicker than under a Trip Hammer' },
  { id: 'sf_scattergun',   civ: 'north', ring: 2, out: 'scattergun',              count: 1, cost: { steel_plate: 3, ironwood_log: 2, coal: 2 }, desc: '2H Dominion Scattergun (5-pellet spread · Slugs)' },
  { id: 'sf_autocannon',   civ: 'north', ring: 2, out: 'autocannon',              count: 1, cost: { steel_sheet: 5, mech_frame: 1, copper_wire: 2 }, desc: '2H Heavy Autocannon (56 + Slug dmg · rapid)' },
  { id: 'sf_steel_bolt',   civ: 'north', ring: 2, out: 'steel_bolt',              count: 15, cost: { steel_plate: 1, feather: 2 }, desc: '15× Dominion Steel Bolts (+38 Pierce)' },
  { id: 'sf_pick_north', civ: 'north', ring: 2, out: 'deep_pick', count: 1, cost: { steel_sheet: 4, wood: 2, sinew: 1 }, desc: '2H Pick for third-ring rock, ore & crystal (110 rock dmg)' },
  { id: 'sf_axe_north', civ: 'north', ring: 2, out: 'great_axe', count: 1, cost: { steel_sheet: 4, wood: 2, sinew: 1 }, desc: '2H Axe for third-ring trees (105 tree dmg)' },
  { id: 'sf_fission_rod', civ: 'north', ring: 3, out: 'uranium_rod', count: 1, cost: { steel_plate: 1, coal: 2, acid: 1 }, desc: 'Enriched Fission Fuel Rod' },
  { id: 'sf_rail_rifle',   civ: 'north', ring: 3, out: 'rail_rifle',              count: 1, cost: { tungsten_plate: 4, mech_frame: 2, uranium_rod: 1, copper_wire: 3 }, desc: '2H Capital Rail Rifle (330 + Slug dmg · 95 m sniper)' },
  { id: 'sf_arbalest',     civ: 'north', ring: 3, out: 'siege_arbalest',          count: 1, cost: { tungsten_plate: 3, mech_frame: 1, plank: 3, sinew: 3 }, desc: '2H Capital Siege Arbalest (260 + Bolt dmg)' },
  { id: 'sf_greataxe',     civ: 'north', ring: 3, out: 'dominion_greataxe',       count: 1, cost: { steel_plate: 5, coal: 3, ironwood_log: 2 }, desc: '2H Capital Dominion Greataxe (220 Slash)' },
  { id: 'sf_fission_slug', civ: 'north', ring: 3, out: 'fission_slug',            count: 30, cost: { uranium_rod: 1, steel_plate: 1 }, desc: '30× Uranium Rail Slugs (+58 Ballistic)' },
  { id: 'sf_uranium_bolt', civ: 'north', ring: 3, out: 'uranium_bolt',            count: 18, cost: { uranium_rod: 1, steel_plate: 1, feather: 2 }, desc: '18× Fission-Core Siege Bolts (+76 Pierce)' },

  // --- SOUTH: Solaris Lattice (High-Tier Photonic / Energy Firearms & Optics) ---
  { id: 'sf_quartz_arrow', civ: 'south', ring: 1, out: 'quartz_arrow',            count: 12, cost: { wood: 1, silicon: 1, feather: 2 }, desc: '12× Solaris Prism Arrows (+28 Electric)' },
  { id: 'sf_arc_carbine',  civ: 'south', ring: 1, out: 'arc_carbine',             count: 1, cost: { silicon: 3, copper_wire: 3, copper_ingot: 2 }, desc: '2H Solaris Arc Carbine (48 + Cell dmg · 0.24s)' },
  { id: 'sf_energy_cell',  civ: 'south', ring: 1, out: 'energy_cell',             count: 24, cost: { silicon: 1, copper_wire: 1 }, desc: '24× Solaris Photonic Cells (+24 Electric)' },
  { id: 'sf_chip', civ: 'south', ring: 2, out: 'optic_chip', count: 2, cost: { silicon: 3, copper_wire: 3, acid: 1 }, desc: '2× Photonic Chip, etched with acid' },
  { id: 'sf_laser_rifle',  civ: 'south', ring: 2, out: 'laser_rifle',             count: 1, cost: { optic_chip: 2, prism_panel: 2, astral_prism: 1, copper_wire: 3 }, desc: '2H Solaris Laser Rifle (50 + Cell dmg · 0.18s)' },
  { id: 'sf_crystal_bolt', civ: 'south', ring: 2, out: 'crystal_bolt',            count: 14, cost: { astral_prism: 1, copper_wire: 1, feather: 2 }, desc: '14× Resonant Crystal Bolts (+42 Ice)' },
  { id: 'sf_pick_south', civ: 'south', ring: 2, out: 'deep_pick', count: 1, cost: { prism_panel: 4, wood: 2, sinew: 1 }, desc: '2H Pick for third-ring rock, ore & crystal (110 rock dmg)' },
  { id: 'sf_axe_south', civ: 'south', ring: 2, out: 'great_axe', count: 1, cost: { prism_panel: 4, wood: 2, sinew: 1 }, desc: '2H Axe for third-ring trees (105 tree dmg)' },
  { id: 'sf_plasma_lance', civ: 'south', ring: 3, out: 'plasma_lance',            count: 1, cost: { photonic_lattice: 4, optic_chip: 2, mech_frame: 1, mana_core: 1 }, desc: '2H Capital Plasma Cannon (250 + Cell dmg · 6 m splash)' },
  { id: 'sf_sol_blade',    civ: 'south', ring: 3, out: 'solaris_blade',           count: 1, cost: { photonic_lattice: 3, astral_prism: 2, steel_plate: 1 }, desc: '1H Capital Photonic Sabre (108 Slash)' },
  { id: 'sf_sol_lance',    civ: 'south', ring: 3, out: 'solaris_lance',           count: 1, cost: { silicon: 3, optic_chip: 2, astral_prism: 2, copper_wire: 2 }, desc: '1H Capital Photonic Lance (128 Pierce · 9.8 m)' },
  { id: 'sf_quantum_cell', civ: 'south', ring: 3, out: 'quantum_cell',            count: 36, cost: { optic_chip: 1, mana_core: 1 }, desc: '36× Quantum Plasma Cells (+64 Fire)' },
];

export function recipesForSanctum(civ, ring) {
  return SANCTUM_RECIPES.filter((r) => r.civ === civ && r.ring <= ring);
}
