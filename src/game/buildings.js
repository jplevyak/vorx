// ============================================================================
// modular building pieces, snap-point solver & solid OBB/ramp SDF collision
// ============================================================================
import { HULLS, inBoat } from './boats.js';
import { abs, atan2, ceil, clamp, cos, hypot, max, min, PI, qAxis, qMul, sin } from '../engine/math.js';

export const BGRID = 3.0; // 3 m modular grid

export const STRUCT_MAT_IDS = new Set(['foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar']);
export const isMaterialPiece = (id) => STRUCT_MAT_IDS.has(id);

// resist: taken off every blow; res: how much of each type gets through what is left (siege.js), 1 if not listed
export const BUILD_MATERIALS = [
  { id: 'wood',      name: 'Logs',            icon: '🪵', axis: 'neutral', mat: 15, seed: 0.42, hp: 100, resist: 0.00, res: { slash: 1.3, fire: 1.5, acid: 1.2, poison: 0.2, bleed: 0.3 }, unlockItem: null,          desc: 'Hewn palm/timber logs (Thatch for roofs · 100 HP).' },
  { id: 'stone',     name: 'Stone Masonry',   icon: '🧱', axis: 'neutral', mat: 16, seed: 0.42, hp: 260, resist: 0.25, res: { slash: 0.6, pierce: 0.7, blunt: 1.4, fire: 0.6, electric: 0.5, acid: 1.4, poison: 0.2, bleed: 0.3 }, unlockItem: 'stone',       desc: 'Fortified dressed stone blocks (260 HP · 25% dmg resist).' },
  { id: 'steel',     name: 'Iron Steel',      icon: '🔩', axis: 'tech',    mat: 18, seed: 0.42, hp: 550, resist: 0.50, res: { slash: 0.7, pierce: 0.8, fire: 0.8, electric: 1.4, acid: 1.6, poison: 0.2, bleed: 0.3 }, unlockItem: 'steel_plate', desc: 'North Iron Dominion heavy armor plate (550 HP · 50% resist).' },
  { id: 'solaris',   name: 'Solaris Alloy',   icon: '💠', axis: 'tech',    mat: 18, seed: 0.88, hp: 700, resist: 0.62, res: { blunt: 1.3, fire: 0.5, acid: 1.2, holy: 0.5, poison: 0.2, bleed: 0.3 }, unlockItem: 'silicon',     desc: 'South Solaris white photonic composite (700 HP · 62% resist).' },
  { id: 'obsidian',  name: 'Obsidian Rune',   icon: '🟣', axis: 'magic',   mat: 17, seed: 0.42, hp: 520, resist: 0.48, res: { blunt: 1.3, fire: 0.5, arcane: 0.4, holy: 1.5, dark: 0.4, poison: 0.2, bleed: 0.3 }, unlockItem: 'void_salt',   desc: 'West Obsidian Conclave warded basalt (520 HP · 48% resist).' },
  { id: 'heartwood', name: 'Heartwood',       icon: '🌿', axis: 'magic',   mat: 17, seed: 0.88, hp: 480, resist: 0.42, res: { blunt: 0.8, slash: 1.2, holy: 0.5, dark: 1.4, poison: 0.2, bleed: 0.3 }, unlockItem: 'spirit_dew',  regen: 6, desc: 'East Verdant self-repairing spirit timber (480 HP · +6 HP/s).' },
];
export const BUILD_MAT_MAP = Object.fromEntries(BUILD_MATERIALS.map((m) => [m.id, m]));

// the ways a piece may be paid for
export const costsOf = (piece) => [piece.cost, ...(piece.alt || [])];
// what a skilled builder may have left over: a plain material, never a machine's one part or a carried canoe
export const spareOf = (cost, items) => Object.keys(cost).find((id) => items[id]?.kind === 'mat') || null;
// the way of paying that can be met, or else the one nearest to it
export function costNow(piece, player) {
  if (!piece.alt) return piece.cost;
  const all = costsOf(piece), met = (c) => Object.entries(c).reduce((s, [id, n]) => s + min(1, player.countItem(id) / n), 0) / Object.keys(c).length;
  return all.find((c) => player.hasIngredients(c)) || all.reduce((a, c) => (met(c) > met(a) + 1e-9 ? c : a));
}

export function costForMaterial(piece, matId = 'wood') {
  if (!piece || !isMaterialPiece(piece.id)) return piece?.cost || {};
  const scale = piece.id === 'pillar' ? 1 : piece.id === 'foundation' || piece.id === 'ramp' ? 3 : 2;
  switch (matId) {
    case 'stone':     return { stone: scale + 1 };
    case 'steel':     return { steel_plate: Math.max(1, scale - 1), copper_ingot: 1 };
    case 'solaris':   return { steel_plate: Math.max(1, scale - 1), silicon: 1 };
    case 'obsidian':  return { stone_brick: Math.max(1, scale), void_salt: 1 };
    case 'heartwood': return { wood: scale + 1, spirit_dew: 1 };
    default:          return piece.id === 'roof' ? { fiber: 4, wood: 1 } : { wood: scale };
  }
}

export const BUILD_PIECES = [
  { id: 'foundation', name: 'Foundation', icon: '🧱', mat: 16, defaultMat: 'stone', cost: { stone: 3 }, snap: 'floor', cat: 'struct', desc: 'Level 3×3 m base anchoring cleanly into sloped terrain. Press [T] to change material.' },
  { id: 'floor', name: 'Floor', icon: '🪵', mat: 15, defaultMat: 'wood', cost: { wood: 2 }, snap: 'floor', cat: 'struct', desc: '3×3 m structural deck snapping to foundations, walls & ramps. Press [T] for material.' },
  { id: 'wall', name: 'Wall', icon: '🟫', mat: 15, defaultMat: 'wood', cost: { wood: 2 }, snap: 'wall', cat: 'struct', desc: 'Solid 3×3 m structural wall. Press [T] to switch Wood / Stone / Steel / Solaris / Obsidian / Heartwood.' },
  { id: 'doorway', name: 'Arch / Doorway', icon: '⛩', mat: 15, defaultMat: 'wood', cost: { wood: 2 }, snap: 'wall', cat: 'struct', desc: 'Walk-through framed log arch/doorway. Snap a Door inside it; [T] changes material.' },
  { id: 'door', name: 'Door', icon: '🚪', mat: 15, defaultMat: 'wood', cost: { wood: 2 }, snap: 'door', cat: 'struct', desc: 'Hinged door snapping into Arches/Doorways. Press [E] to open/close; [T] changes material.' },
  { id: 'crude_bed', name: 'Crude Frond Bed', icon: '🌿', mat: 15, cost: { frond: 4, fiber: 6 }, snap: 'prop', cat: 'struct', desc: 'Woven palm-frond & fiber sleeping mat: press [E] to set your respawn point & sleep through the night.' },
  { id: 'bed', name: 'Timber Bed', icon: '🛏️', mat: 15, cost: { board: 4, fiber: 6, hide: 2 }, snap: 'prop', cat: 'struct', desc: 'Press [E] to set your respawn point & sleep through the night until dawn.' },
  { id: 'ramp', name: 'Ramp', icon: '📐', mat: 15, defaultMat: 'wood', cost: { wood: 3 }, snap: 'floor', cat: 'struct', desc: 'Sloped 3 m ramp connecting floor levels. Press [T] to change material.' },
  { id: 'roof', name: 'Thatch / Sloped Roof', icon: '🏠', mat: 15, defaultMat: 'wood', cost: { fiber: 4, wood: 1 }, snap: 'roof', cat: 'struct', desc: 'Fiber thatch roof (starter) or upgraded sloped roof. Press [T] to change material.' },
  { id: 'pillar', name: 'Pillar', icon: '🏛', mat: 15, defaultMat: 'wood', cost: { wood: 1 }, snap: 'corner', cat: 'struct', desc: 'Corner support column for upper stories. Press [T] to change material.' },
  { id: 'workbench', name: 'Workbench', icon: '🛠', mat: 15, cost: { wood: 4, stone: 2 }, snap: 'prop', cat: 'struct', desc: 'Press [E] to make copper gear, wire, staffs, crossbows & permanent character upgrades.' },
  { id: 'campfire', name: 'Campfire (Cook T1)', icon: '🔥', mat: 16, cost: { wood: 4, stone: 4 }, snap: 'prop', cat: 'struct', cookTier: 1, desc: 'Tier-1 Cooking Apparatus: press [E] to roast meat, make broth & tea, and smelt copper (+16 m night light). Rain puts it out unless it has a roof.' },
  { id: 'hearth', name: 'Iron Hearth (Cook T2)', icon: '🍲', mat: 16, cost: { stone_brick: 4, copper_ingot: 3, wood: 4 }, alt: [{ stone_brick: 4, iron_fitting: 2, wood: 4 }], snap: 'prop', cat: 'struct', cookTier: 2, desc: 'Tier-2 Cooking Apparatus: press [E] to simmer hearty stews, glazes & herbal infusions.' },
  { id: 'culinary_forge', name: 'Culinary Forge (Cook T3)', icon: '🍳', mat: 18, cost: { steel_plate: 3, copper_wire: 2, mana_core: 1, stone_brick: 4 }, snap: 'prop', cat: 'struct', cookTier: 3, desc: 'Tier-3 Arcane Kitchen: press [E] to craft 4–5 ingredient cardinal feasts & vitality elixirs.' },
  { id: 'lantern', name: 'Mana Lantern', icon: '🏮', mat: 17, cost: { wood: 2, mana_shard: 1 }, snap: 'prop', cat: 'struct', desc: 'Arcane post casting a 20 m night light.' },
  // Milestone 5 & 6: Factory, Power, Arcane & Traversal
  { id: 'generator', name: 'Wind Generator (+40W)', icon: '⚡', mat: 18, cost: { wood: 4, stone: 3, copper_ingot: 2, copper_wire: 4 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Generates about +40 W, more in a strong wind and less in a calm; auto-links poles & machines within 20–26 m.' },
  { id: 'pole', name: 'Power Pole (Relay)', icon: '🔌', mat: 18, cost: { wood: 2, copper_wire: 1 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Auto-chains electrical lines up to 26 m & feeds machines within 20 m.' },
  { id: 'miner', name: 'Auto-Miner (-10W)', icon: '⛏', mat: 18, cost: { wood: 4, stone: 4 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Extracts Stone, Copper Ore, or Mana Shards (1 OUT port, [E] configure).' },
  { id: 'smelter', name: 'Smelter (-12W)', icon: '🔥', mat: 18, cost: { stone: 4, wood: 2 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Smelts Copper Ingots, Stone Bricks & Roasted Meat (1 IN → 1 OUT).' },
  { id: 'assembler', name: 'Constructor (-15W)', icon: '⚙', mat: 18, cost: { wood: 4, stone: 3 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Automates Copper Wire, Mana Cores, Mech Frames & Elixirs (2 IN → 1 OUT).' },
  { id: 'storage', name: 'Storage Crate', icon: '📦', mat: 15, cost: { wood: 4, stone: 2 }, snap: 'prop', cat: 'factory', machine: true, desc: '500-item inline buffer crate (1 IN → 1 OUT, [E] deposit/collect).' },
  { id: 'splitter', name: 'Belt Splitter', icon: '🔀', mat: 18, cost: { wood: 2, copper_ingot: 2 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Routes 1 IN port across up to 3 OUT ports in round-robin order.' },
  { id: 'conveyor', name: 'Conveyor Belt', icon: '➡', mat: 19, cost: { wood: 2, stone: 1 }, snap: 'belt', cat: 'factory', machine: true, desc: 'Click OUT port then IN port to rubberband curved/sloped item belts.' },
  { id: 'hub', name: 'Research Hub', icon: '📡', mat: 18, cost: { stone: 4, wood: 4, mana_shard: 2 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Press [E] to unlock global Research Tiers (belt speed, wind, glider, vitals).' },
  { id: 'spire', name: 'Mana Spire (+35% Aura)', icon: '🔮', mat: 17, cost: { stone_brick: 3, mana_core: 1, mana_shard: 3 }, snap: 'prop', cat: 'factory', machine: true, desc: 'Wireless 16 m aura: +35% machine overclock, +18 MP/s regen & 26 m light.' },
  { id: 'faraday_wall', name: 'Faraday Shield Wall', icon: '🛡', mat: 18, cost: { copper_ingot: 2, copper_wire: 2 }, snap: 'wall', cat: 'factory', desc: 'Blocks 65% of nearby Tech/Magic environmental interference within 10 m.' },
  { id: 'raft', name: 'Log Raft', icon: '⛵', mat: 15, cost: { wood: 8, fiber: 4 }, snap: 'prop', cat: 'factory', desc: 'Lashed log raft, for the sea or a lake — place on water & press [E] to sail out of the archipelago. Rides up and down every wave, and rough seas slow it. Its square sail is good with the wind behind and poor across it, and it drifts sideways; against the wind, reef and row.' },
  // Milestone 11: North — Iron Dominion (Heavy Industry, Tanks, Fission & Orbital Boosters)
  { id: 'fission', name: 'Fission Reactor (+220W)', icon: '☢️', mat: 18, cost: { steel_plate: 6, copper_wire: 4, uranium_rod: 1 }, snap: 'prop', cat: 'north', machine: true, desc: 'Heavy Northern nuclear reactor generating +220 W across your power grid.' },
  { id: 'turret', name: 'Gun Emplacement (-20W)', icon: '🎯', mat: 18, cost: { steel_plate: 4, copper_wire: 2, iron_fitting: 2 }, snap: 'prop', cat: 'north', machine: true, desc: 'Automated bunker autocannon (-20 W) that fires at enemies, and at wolves and leopards hunting you or your animals, within 28 m. Leaves peaceful ones, and any you are taming, alone.' },
  { id: 'tank', name: 'Armored Tank', icon: '🚜', mat: 18, cost: { steel_sheet: 10, mech_frame: 2, coal: 4, iron_fitting: 6 }, snap: 'prop', cat: 'north', desc: 'Press [E] to drive tracked heavy war-rig & fire 160-dmg cannon shells.' },
  { id: 'motorbike', name: 'Motorbike', icon: '🏍️', mat: 18, cost: { mech_frame: 1, steel_sheet: 4, iron_fitting: 6, hide: 4 }, alt: [{ mech_frame: 2, steel_plate: 8, hide: 6 }], snap: 'prop', cat: 'north', desc: 'Press [E] to ride: 86 km/h on hard ground, less on sand and in woods, very little in snow. Burns Coal or Charcoal from your pack, and every enemy about hears it.' },
  { id: 'booster', name: 'Orbital Booster', icon: '🚀', mat: 18, cost: { launch_core: 1, steel_sheet: 8, tungsten_plate: 6, mech_frame: 3, uranium_rod: 2 }, snap: 'prop', cat: 'north', machine: true, desc: 'North Capstone, built round the Launch Core kept in the silo of Ironhold, the capital of the north: launches local orbital/lunar surveys (pair with South Star-Drive).' },
  // Milestone 12: South — Solaris Lattice (Solar, Precision Lasers, Autonomous Drones & Star-Drive)
  { id: 'solar', name: 'Solar Array (+85W)', icon: '☀️', mat: 18, cost: { prism_panel: 3, copper_wire: 3, steel_plate: 2 }, alt: [{ prism_panel: 4, copper_wire: 6, sun_quartz: 2 }], snap: 'prop', cat: 'south', machine: true, desc: 'Solaris photovoltaic array rated +85 W at noon: more under a clear sky, far less under heavy cloud, none at night.' },
  { id: 'drone_hub', name: 'Drone Hub (-25W)', icon: '🛸', mat: 18, cost: { optic_chip: 2, prism_panel: 2, copper_wire: 4, mech_frame: 1 }, snap: 'prop', cat: 'south', machine: true, desc: 'Deploys an autonomous orbiting Solaris drone that zaps enemies, and predators hunting you or your animals, & gathers silicon/ore.' },
  { id: 'stardrive', name: 'Star-Drive Core', icon: '🌌', mat: 18, cost: { star_lens: 1, photonic_lattice: 6, mech_frame: 2, mana_core: 1 }, snap: 'prop', cat: 'south', machine: true, desc: 'South Capstone, built round the Star Lens kept at the summit of Meridian, the capital of the south: quantum interstellar navigation & warp core (pair with North Booster).' },
  { id: 'hovercar', name: 'Hovercar', icon: '🛸', mat: 18, cost: { mech_frame: 1, prism_panel: 4, optic_chip: 2, copper_wire: 6 }, alt: [{ mech_frame: 2, sun_quartz: 2, silicon: 8, copper_wire: 12 }], snap: 'prop', cat: 'south', desc: 'Press [E] to ride: 72 km/h over land and shallow water, sliding wide in its turns. No good on steep ground or in a storm. Charges by itself beside a live power line, slowly in the sun, or from Photonic Cells in your pack.' },
  // Milestone 13: Magic Axis — West (Obsidian Conclave) & East (Verdant Communion)
  { id: 'alembic', name: 'Alchemical Alembic', icon: '⚗️', mat: 17, cost: { stone_brick: 3, mana_shard: 3, void_salt: 1, glass: 2 }, alt: [{ stone: 6, copper_ingot: 4, mana_shard: 3 }], snap: 'prop', cat: 'magic', machine: true, desc: 'West Alchemy: distils Clear Spirit from berries and essences from the plants of each region over a wood fire, brews potions & transmutes Mana Cores. Needs no power.' },
  { id: 'plan_gate', name: 'Planetary Gate', icon: '🌀', mat: 17, cost: { gate_keystone: 1, obsidian_slab: 6, void_alloy: 4, mana_core: 2, void_salt: 2 }, snap: 'prop', cat: 'magic', machine: true, desc: 'West Capstone, built round the Gate Keystone kept in the vault under Gravendeep, the capital of the west: instant teleport between your placed Gates (pair with East Altar).' },
  { id: 'sanctuary', name: 'Spirit Sanctuary', icon: '🌳', mat: 17, cost: { wood: 8, mana_shard: 4, spirit_dew: 1 }, snap: 'prop', cat: 'magic', machine: true, desc: 'East Shrine: 20 m peace & renewal aura (+6 HP/s, +12 MP/s, repels predators).' },
  { id: 'scrying_dish', name: 'Dew Scrying Dish', icon: '🥣', mat: 17, cost: { laminate: 2, mana_shard: 6, spirit_dew: 3, shell_scallop: 4 }, snap: 'prop', cat: 'magic', desc: 'East Magic: pour in 2 Spirit Dew and the map shows the land about it, with nests, herds, prowlers and coming raids, for 5 minutes.' },
  { id: 'scrying_mirror', name: 'Obsidian Scrying Mirror', icon: '🪞', mat: 17, cost: { obsidian_slab: 4, void_alloy: 2, mana_core: 2 }, snap: 'prop', cat: 'magic', desc: 'West Magic: shows a place you have been to, as it is now. 20 Mana to open and 4 a second. You cannot see what is behind you meanwhile, and a blow breaks the view.' },
  { id: 'strider', name: 'Obsidian Strider', icon: '🕷️', mat: 17, cost: { obsidian_slab: 6, ember_glass: 2, mana_core: 3, void_salt: 4 }, alt: [{ obsidian: 16, mana_core: 4, crimson_timber: 6 }], snap: 'prop', cat: 'magic', desc: 'Press [E] to ride: a throne on six legs of black glass. 40 km/h on the flat, straight up any cliff, and through rivers on its toes. It walks on your Mana, and climbing takes more.' },
  { id: 'carpet', name: 'Flying Carpet', icon: '🧞', mat: 15, cost: { laminate: 2, spirit_dew: 6, mana_core: 1, fiber: 24 }, alt: [{ spirit_dew: 10, mana_core: 3, hide: 8, fiber: 40 }], snap: 'prop', cat: 'magic', desc: 'Press [E] to fly: 50 km/h over everything, up to 40 m above the ground, rising and falling with where you look. Drinks a drop of Spirit Dew about every 80 seconds. Rain grounds it, archers and flyers can reach you, and it goes over no capital that is not yours.' },
  { id: 'planar_altar', name: 'Planar Altar', icon: '✨', mat: 17, cost: { world_seed: 1, stone_brick: 6, laminate: 6, plank: 4, mana_core: 2, spirit_dew: 2 }, snap: 'prop', cat: 'magic', machine: true, desc: 'East Capstone, grown from the Seed of the World-Tree kept in the heart of Elderbough, the capital of the east: communes with distant planes of existence (pair with West Gate).' },
  { id: 'torch_post', name: 'Standing Torch', icon: '🔥', mat: 15, cost: { wood: 2, fiber: 1, resin: 1 }, snap: 'prop', cat: 'struct', desc: 'A pitch torch on a stake: warm light for 18 m. Burns on through rain.' },
  { id: 'outrigger', name: 'Outrigger Canoe', icon: '🛶', mat: 15, cost: { board: 4, wood: 4, fiber: 10, resin: 2 }, alt: [{ board: 4, wood: 4, fiber: 16, coconut: 4 }], snap: 'prop', cat: 'factory', desc: 'Slim hull between two floats: quick to turn, the fastest to row, and steadier than a raft. Its crab-claw sail is fastest across the wind and points well up into it.' },
  { id: 'longship', name: 'Longship', icon: '🚢', mat: 15, cost: { board: 14, fiber: 16, hide: 6, copper_ingot: 6 }, alt: [{ board: 14, fiber: 16, hide: 6, iron_fitting: 4 }], snap: 'prop', cat: 'factory', desc: 'Long keeled hull under a great square sail: very fast before the wind, fair across it, poor against it. Steady, and at home in a storm. Slow to turn and to row, and needs deeper water.' },
  { id: 'canoe', name: 'Canoe', icon: '🛶', mat: 15, cost: { canoe: 1 }, snap: 'prop', cat: 'factory', desc: 'Light enough to carry: goes on lakes, down streams and along the shore. Swamps in a rough sea.' },
  { id: 'clipper', name: 'Clipper', icon: '⛵', mat: 15, cost: { board: 24, fiber: 24, tar: 4, steel_sheet: 8 }, alt: [{ board: 24, fiber: 24, tar: 4, prism_panel: 6, astral_prism: 3 }, { board: 16, fiber: 24, tar: 4, crimson_timber: 10, blood_quartz: 4 }, { plank: 14, fiber: 24, resin: 10, spirit_dew: 6, astral_prism: 3 }], snap: 'prop', cat: 'factory', desc: 'Two masts of square sail and a jib on a long hull: a quarter faster than a longship, best with the wind behind and to one side, and fair upwind. Built from what any people of the second ring can give.' },
  { id: 'foilship', name: 'Foilship', icon: '⛵', mat: 15, cost: { board: 24, fiber: 30, tungsten_plate: 10, uranium_rod: 2 }, alt: [{ board: 24, fiber: 30, photonic_lattice: 12, astral_prism: 4 }, { board: 12, fiber: 30, petrified_wood: 12, void_alloy: 8 }, { board: 12, fiber: 30, laminate: 14, astral_prism: 6 }], snap: 'prop', cat: 'factory', desc: 'Twin hulls that rise out of the water on wings as it gathers speed: the fastest boat there is. Its wing sails point closest to the wind and are fastest across it, slower straight before it. Built from what any people of the third ring can give.' },
  // the tools of the four peoples (TOOLS in factory.js). cost: with goods traded from the other lands; alt: from the people's own land alone, at a high price
  { id: 'shaving_horse', name: 'Shaving Horse', icon: '🪚', mat: 15, cost: { part_froe: 1, wood: 8, fiber: 4 }, snap: 'prop', cat: 'factory', machine: true, desc: 'East: splits a log into 2 Riven Boards, six times what a Hand Froe gets. Needs no power (1 IN → 1 OUT).' },
  { id: 'trip_hammer', name: 'Trip Hammer (-14W)', icon: '🔨', mat: 18, cost: { part_cam: 1, stone: 6, copper_ingot: 4, wood: 6 }, snap: 'prop', cat: 'factory', machine: true, desc: 'North: beats Iron Ore into Iron Fittings and Steel Plate. Steel comes quicker on Charcoal (1 IN → 1 OUT).' },
  { id: 'sand_kiln', name: 'Sand Kiln', icon: '🏺', mat: 18, cost: { part_lens: 1, stone_brick: 8, stone: 6 }, snap: 'prop', cat: 'factory', machine: true, desc: 'South: melts Glass and refines Silicon from stone. Three times the yield on Charcoal. Needs no power (1 IN → 1 OUT).' },
  { id: 'ash_retort', name: 'Ash Retort', icon: '⚗️', mat: 18, cost: { part_coil: 1, copper_ingot: 4, stone: 8 }, snap: 'prop', cat: 'factory', machine: true, desc: 'West: bakes wood into Charcoal and Tar, and distils Acid from Brimstone Crystal. Needs no power (1 IN → 1 OUT).' },
  { id: 'sash_saw', name: 'Water Sash Saw', icon: '🪚', mat: 15, cost: { part_gang: 1, board: 10, iron_fitting: 6, tar: 3 }, alt: [{ part_gang: 1, board: 40, cured_timber: 6, astral_prism: 3 }], snap: 'prop', cat: 'factory', machine: true, desc: 'East, Ring 2: saws Ironwood into Heartwood Planks, and a log into 4 boards. A water wheel drives it: build it within 8 m of a stream, pool or lake (1 IN → 1 OUT).' },
  { id: 'rolling_mill', name: 'Band Saw & Rolling Mill (-30W)', icon: '🛞', mat: 18, cost: { part_roller: 1, steel_plate: 4, glass: 2, acid: 4 }, alt: [{ part_roller: 1, steel_plate: 16, frost_steel: 6, mech_frame: 4 }], snap: 'prop', cat: 'factory', machine: true, desc: 'North, Ring 2: rolls Steel Sheet, gets twice the steel from the same ore as a Trip Hammer, draws wire, saws planks (1 IN → 1 OUT).' },
  { id: 'prism_saw', name: 'Prism Table Saw (-24W)', icon: '💠', mat: 18, cost: { part_disc: 1, plank: 4, steel_plate: 3, acid: 3 }, alt: [{ part_disc: 1, silicon: 20, sun_quartz: 6, optic_chip: 3, astral_prism: 3 }], snap: 'prop', cat: 'factory', machine: true, desc: 'South, Ring 2: cuts Prism Panels and Photonic Chips (1 IN → 1 OUT).' },
  { id: 'wire_saw', name: 'Obsidian Wire Saw', icon: '➰', mat: 18, cost: { part_wire: 1, iron_fitting: 6, glass: 3, stone_brick: 6 }, alt: [{ part_wire: 1, stone_brick: 24, ember_glass: 6, blood_quartz: 7 }], snap: 'prop', cat: 'factory', machine: true, desc: 'West, Ring 2: cuts Obsidian Slabs, and 3 bricks from 2 stone. Needs no power (1 IN → 1 OUT).' },
  { id: 'living_loom', name: 'Living Loom', icon: '🌿', mat: 15, cost: { part_shuttle: 1, plank: 10, steel_sheet: 4, obsidian_slab: 4 }, alt: [{ part_shuttle: 1, plank: 30, cured_timber: 14, worldroot_bough: 10, astral_prism: 6 }], snap: 'prop', cat: 'factory', machine: true, desc: 'East, Ring 3: weaves World-Root Laminate, for warbows and the fastest hulls. It is alive, and needs no power (1 IN → 1 OUT).' },
  { id: 'fission_press', name: 'Fission Press (-60W)', icon: '🗜️', mat: 18, cost: { part_ram: 1, steel_sheet: 10, prism_panel: 3, obsidian_slab: 4 }, alt: [{ part_ram: 1, steel_sheet: 24, frost_steel: 14, mech_frame: 4, uranium_rod: 3 }], snap: 'prop', cat: 'factory', machine: true, desc: 'North, Ring 3: presses Tungsten Plate, and 2 Fission Rods where a forge makes 1 (1 IN → 1 OUT).' },
  { id: 'laser_cutter', name: 'Laser Cutter (-45W)', icon: '🔦', mat: 18, cost: { part_emitter: 1, prism_panel: 6, steel_sheet: 4, plank: 4 }, alt: [{ part_emitter: 1, prism_panel: 18, sun_quartz: 14, optic_chip: 8, astral_prism: 8 }], snap: 'prop', cat: 'factory', machine: true, desc: 'South, Ring 3: cuts Photonic Lattice, and etches chips without acid (1 IN → 1 OUT).' },
  { id: 'void_crucible', name: 'Void Crucible', icon: '🕳️', mat: 18, cost: { part_ember: 1, obsidian_slab: 8, steel_sheet: 4, prism_panel: 2 }, alt: [{ part_ember: 1, obsidian_slab: 24, ember_glass: 14, blood_quartz: 8, void_heart: 5 }], snap: 'prop', cat: 'factory', machine: true, desc: 'West, Ring 3: melts Void Alloy and condenses Mana Cores. Needs no power (1 IN → 1 OUT).' },
].map((p, idx) => ({ ...p, idx }));

export const PIECE_MAP = Object.fromEntries(BUILD_PIECES.map((p) => [p.id, p]));

// Power mast attachment heights for auto-connecting catenary power lines
export const POWER_MAST_Y = {
  generator: 4.15,
  fission: 4.75,
  solar: 2.35,
  pole: 3.72,
  miner: 2.38,
  trip_hammer: 2.42,
  rolling_mill: 2.52,
  prism_saw: 2.22,
  fission_press: 2.62,
  laser_cutter: 2.32,
  smelter: 3.32,
  assembler: 1.98,
  turret: 2.15,
  drone_hub: 1.85,
};
// where its wires are made fast. The drone hub's mast stands at a corner, clear of the pad
export const mastOf = (b) => { const o = b.type === 'drone_hub' ? -0.95 : 0, c = cos(b.rot || 0), s = sin(b.rot || 0); return [b.x + o * (c + s), b.y + POWER_MAST_Y[b.type], b.z + o * (c - s)]; };
export const isPowerNode = (type) => POWER_MAST_Y[type] !== undefined;
const isPowerRelay = (type) => type === 'generator' || type === 'fission' || type === 'solar' || type === 'pole';

// Deterministic auto-connect power network graph & per-grid power stats
export function computePowerLinks(buildings, powerGen, powerUse) {
  const nodes = [];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (isPowerNode(b.type)) nodes.push(b);
  }
  const links = [];
  const seen = new Set();
  const addLink = (a, b) => {
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (seen.has(k)) return;
    seen.add(k);
    links.push({ a, b, powered: false });
  };

  // 1) Relays (generators & poles) auto-link to up to 3 nearest relays within 26 m
  const relays = nodes.filter((n) => isPowerRelay(n.type));
  for (let i = 0; i < relays.length; i++) {
    const a = relays[i];
    const cands = [];
    for (let j = 0; j < relays.length; j++) {
      if (i === j) continue;
      const b = relays[j];
      const d = hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (d <= 26) cands.push([d, b]);
    }
    cands.sort((u, v) => u[0] - v[0]);
    for (let k = 0; k < min(3, cands.length); k++) addLink(a, cands[k][1]);
  }

  // 2) Consumers (miner / smelter / assembler) auto-link to nearest relay within 20 m
  //    (or nearest other consumer within 12 m if no relay is in range)
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    if (isPowerRelay(a.type)) continue;
    let best = null, bestD = 20;
    for (let j = 0; j < relays.length; j++) {
      const r = relays[j];
      const d = hypot(a.x - r.x, a.y - r.y, a.z - r.z);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (!best) {
      bestD = 12;
      for (let j = 0; j < nodes.length; j++) {
        const o = nodes[j];
        if (o === a || isPowerRelay(o.type)) continue;
        const d = hypot(a.x - o.x, a.y - o.y, a.z - o.z);
        if (d < bestD) { bestD = d; best = o; }
      }
    }
    if (best) addLink(a, best);
  }

  // 3) Connected components -> independent power grid stats per network
  const adj = new Map();
  for (const n of nodes) adj.set(n.id, []);
  for (const lk of links) {
    adj.get(lk.a.id).push(lk.b);
    adj.get(lk.b.id).push(lk.a);
  }
  const visited = new Set();
  const nodeGrid = new Map();
  let totalGen = 0, totalDemand = 0;
  for (const n of nodes) {
    if (visited.has(n.id)) continue;
    const comp = [];
    const stack = [n];
    visited.add(n.id);
    while (stack.length) {
      const cur = stack.pop();
      comp.push(cur);
      for (const nb of adj.get(cur.id)) {
        if (!visited.has(nb.id)) { visited.add(nb.id); stack.push(nb); }
      }
    }
    let g = 0, dm = 0;
    for (const c of comp) {
      if (powerGen && powerGen[c.type]) g += powerGen[c.type];
      if (powerUse && powerUse[c.type]) dm += powerUse[c.type];
    }
    const eff = dm === 0 ? (g > 0 ? 1 : 0) : g <= 0 ? 0 : min(1, g / dm);
    const info = { gen: g, demand: dm, eff, size: comp.length };
    for (const c of comp) nodeGrid.set(c.id, info);
    totalGen += g;
    totalDemand += dm;
  }
  for (const lk of links) {
    const g = nodeGrid.get(lk.a.id);
    lk.powered = Boolean(g && g.gen > 0);
  }
  const totalEff = totalDemand === 0 ? (totalGen > 0 ? 1 : 0) : totalGen <= 0 ? 0 : min(1, totalGen / totalDemand);
  return { links, nodeGrid, totalGen, totalDemand, totalEff };
}

// Preview auto-connect targets for a candidate power node before placement
export function previewPowerTargets(buildings, type, x, y, z) {
  if (!isPowerNode(type)) return [];
  const targets = [];
  if (isPowerRelay(type)) {
    const cands = [];
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!isPowerNode(b.type)) continue;
      const maxD = isPowerRelay(b.type) ? 26 : 20;
      const d = hypot(b.x - x, b.y - y, b.z - z);
      if (d <= maxD) cands.push([d, b]);
    }
    cands.sort((u, v) => u[0] - v[0]);
    for (let k = 0; k < min(4, cands.length); k++) targets.push(cands[k][1]);
  } else {
    let best = null, bestD = 20;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!isPowerRelay(b.type)) continue;
      const d = hypot(b.x - x, b.y - y, b.z - z);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) targets.push(best);
  }
  return targets;
}

// Sagging catenary power cable segments between two 3D mast points
export function catenarySegments(p0, p1) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const dist = hypot(dx, dy, dz);
  if (dist < 0.4) return [];
  const sag = clamp(dist * 0.065, 0.22, 1.85);
  const nSeg = clamp(ceil(dist / 1.15), 3, 24);
  const pts = [];
  for (let i = 0; i <= nSeg; i++) {
    const t = i / nSeg;
    pts.push([
      p0[0] + dx * t,
      p0[1] + dy * t - sag * 4 * t * (1 - t),
      p0[2] + dz * t,
    ]);
  }
  const segs = [];
  for (let i = 0; i < nSeg; i++) {
    const a = pts[i], b = pts[i + 1];
    const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
    const yaw = atan2(-vx, -vz);
    const pitch = atan2(vy, hypot(vx, vz) || 1);
    const q = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch));
    segs.push({ x: (a[0] + b[0]) * 0.5, y: (a[1] + b[1]) * 0.5, z: (a[2] + b[2]) * 0.5, q });
  }
  return segs;
}

// Explicit machine IN / OUT conveyor attachment ports in local building space
// Local +z = back (inputs), local -z = front (outputs); dx/dz = outward port normal
export const MACHINE_PORTS = {
  miner: [
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  smelter: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  shaving_horse: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  trip_hammer: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  sand_kiln: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  ash_retort: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  sash_saw: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  rolling_mill: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  prism_saw: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  wire_saw: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  living_loom: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  fission_press: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  laser_cutter: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  void_crucible: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  assembler: [
    { kind: 'in', lx: -0.58, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN L' },
    { kind: 'in', lx: 0.58, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN R' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  storage: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 0.98, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -0.98, dx: 0, dz: -1, label: 'OUT' },
  ],
  splitter: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 0.85, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -0.85, dx: 0, dz: -1, label: 'OUT F' },
    { kind: 'out', lx: -0.85, ly: 0.42, lz: 0, dx: -1, dz: 0, label: 'OUT L' },
    { kind: 'out', lx: 0.85, ly: 0.42, lz: 0, dx: 1, dz: 0, label: 'OUT R' },
  ],
};

export function getBuildingPorts(b) {
  const out = [];
  const def = PIECE_MAP[b.type];
  const name = def ? def.name.replace(/\s*\(.*?\)/, '') : b.type;
  if (b.type === 'conveyor') {
    if (Array.isArray(b.pts) && b.pts.length >= 2) {
      const p0 = b.pts[0], p1 = b.pts[1];
      const d0 = hypot(p1[0] - p0[0], p1[2] - p0[2]) || 1;
      out.push({ building: b, kind: 'in', x: p0[0], y: p0[1], z: p0[2], dx: -(p1[0] - p0[0]) / d0, dz: -(p1[2] - p0[2]) / d0, label: 'Belt IN' });
      const pe = b.pts[b.pts.length - 1], pp = b.pts[b.pts.length - 2];
      const de = hypot(pe[0] - pp[0], pe[2] - pp[2]) || 1;
      out.push({ building: b, kind: 'out', x: pe[0], y: pe[1], z: pe[2], dx: (pe[0] - pp[0]) / de, dz: (pe[2] - pp[2]) / de, label: 'Belt OUT' });
    } else {
      const c = cos(b.rot), s = sin(b.rot);
      out.push({ building: b, kind: 'in', x: b.x + 1.5 * s, y: b.y + 0.28, z: b.z + 1.5 * c, dx: s, dz: c, label: 'Belt IN' });
      out.push({ building: b, kind: 'out', x: b.x - 1.5 * s, y: b.y + 0.28, z: b.z - 1.5 * c, dx: -s, dz: -c, label: 'Belt OUT' });
    }
    return out;
  }
  const ports = MACHINE_PORTS[b.type];
  if (!ports) return out;
  const c = cos(b.rot), s = sin(b.rot);
  for (let i = 0; i < ports.length; i++) {
    const p = ports[i];
    out.push({
      building: b,
      kind: p.kind,
      x: b.x + p.lx * c + p.lz * s,
      y: b.y + p.ly,
      z: b.z - p.lx * s + p.lz * c,
      dx: p.dx * c + p.dz * s,
      dz: -p.dx * s + p.dz * c,
      label: `${name} ${p.label}`,
    });
  }
  return out;
}

export function findNearestPort(buildings, wx, wy, wz, wantKind = null, excludeId = null, maxDist = 2.1) {
  let best = null, bestD = maxDist;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.id === excludeId) continue;
    const ports = getBuildingPorts(b);
    for (let j = 0; j < ports.length; j++) {
      const pt = ports[j];
      if (wantKind && pt.kind !== wantKind) continue;
      const d = hypot(pt.x - wx, (pt.y - wy) * 0.85, pt.z - wz);
      if (d < bestD) { bestD = d; best = pt; }
    }
  }
  return best;
}

// Smooth cubic Hermite spline for rubberband conveyor belts from p0 (out dir d0) to p1 (into dir -d1)
export function buildBeltSpline(p0, d0, p1, d1) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const dist = hypot(dx, dy, dz);
  if (dist < 1.0) return null;
  const hdist = hypot(dx, dz) || 1;
  // Auto-orient free ground endpoints along the chord
  const s0x = d0 ? d0[0] : dx / hdist, s0z = d0 ? d0[2] : dz / hdist;
  // At p1, if d1 is the outward normal of an IN port, belt enters opposite to d1 (-d1)
  const e1x = d1 ? -d1[0] : dx / hdist, e1z = d1 ? -d1[2] : dz / hdist;
  const tanLen = clamp(dist * 0.45, 1.0, 9.0);
  const m0x = s0x * tanLen, m0y = dy * 0.25, m0z = s0z * tanLen;
  const m1x = e1x * tanLen, m1y = dy * 0.25, m1z = e1z * tanLen;

  const evalH = (t) => {
    const t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return [
      h00 * p0[0] + h10 * m0x + h01 * p1[0] + h11 * m1x,
      h00 * p0[1] + h10 * m0y + h01 * p1[1] + h11 * m1y,
      h00 * p0[2] + h10 * m0z + h01 * p1[2] + h11 * m1z,
    ];
  };

  // Estimate arc length
  let arcLen = 0;
  let prev = p0;
  for (let i = 1; i <= 16; i++) {
    const cur = evalH(i / 16);
    arcLen += hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]);
    prev = cur;
  }
  if (arcLen > 36) return null; // cap single run at 36 m

  const nSeg = clamp(ceil(arcLen / 1.45), 1, 24);
  const pts = [];
  for (let i = 0; i <= nSeg; i++) pts.push(evalH(i / nSeg));

  const segs = [];
  for (let i = 0; i < nSeg; i++) {
    const a = pts[i], b = pts[i + 1];
    const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
    const yaw = atan2(-vx, -vz);
    const pitch = atan2(vy, hypot(vx, vz) || 1);
    const q = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch));
    segs.push({
      x: (a[0] + b[0]) * 0.5,
      y: (a[1] + b[1]) * 0.5 - 0.16,
      z: (a[2] + b[2]) * 0.5,
      q,
      yaw,
    });
  }
  const units = max(1, ceil(arcLen / 3.0));
  return {
    pts,
    segs,
    length: arcLen,
    cost: { wood: max(2, units), stone: max(1, ceil(units * 0.5)) },
  };
}

// Signed distance (> 0 inside solid, < 0 outside) to an axis-aligned box centered at (cx, cy, cz) with half-extents (hx, hy, hz)
function boxD(lx, ly, lz, cx, cy, cz, hx, hy, hz) {
  const dx = abs(lx - cx) - hx;
  const dy = abs(ly - cy) - hy;
  const dz = abs(lz - cz) - hz;
  const out = hypot(max(dx, 0), max(dy, 0), max(dz, 0));
  const inn = min(max(dx, max(dy, dz)), 0);
  return -(out + inn);
}

// a boat, from a point in its own frame: deck, mast, and what floats beside it
function boatD(type, x, y, z) {
  if (type === 'canoe') return boxD(x, y, z, 0, 0.06, 0, 0.38, 0.2, 2.0);
  if (type === 'outrigger') {
    const hull = max(boxD(x, y, z, 0, 0, 0, 0.42, 0.22, 2.3), boxD(x, y, z, 0, 2.05, -0.7, 0.2, 1.95, 0.2));
    return max(hull, boxD(abs(x), y, z, 1.7, 0.06, 0, 0.16, 0.16, 1.8));
  }
  if (type === 'clipper') return max(boxD(x, y, z, 0, 0.05, 0, 1.35, 0.75, 5), boxD(x, y, z, 0, 3.7, -2.2, 0.25, 3.2, 0.25), boxD(x, y, z, 0, 3.7, 1.5, 0.25, 3.2, 0.25));
  if (type === 'foilship') return max(boxD(x, y, z, 0, 0.32, 0.3, 2.3, 0.38, 2.9), boxD(abs(x), y, z, 2.4, 0.2, 0, 0.4, 0.6, 4.8), boxD(abs(x), y, z, 2.4, 3.8, -1.2, 0.22, 3.1, 0.22));
  if (type === 'longship') return max(boxD(x, y, z, 0, 0, 0, 1.15, 0.54, 3.5), boxD(x, y, z, 0, 3.6, -0.5, 0.25, 3.2, 0.25));
  if (type === 'hulk' || type === 'raider') return max(boxD(x, y, z, 0, 0, 0, 1.35, 0.54, 4), boxD(x, y, z, 0, type === 'hulk' ? 1.3 : 3.8, -0.5, 0.25, type === 'hulk' ? 0.8 : 3.3, 0.25));
  return max(boxD(x, y, z, 0, 0.14, 0, 1.35, 0.22, 2.05), boxD(x, y, z, 0, 2.05, -0.65, 0.34, 1.95, 0.34));
}

// Signed distance (> 0 inside solid) for a single placed building piece { type, x, y, z, rot }
export function buildingPieceD(b, px, py, pz) {
  if (b.type === 'conveyor' && Array.isArray(b.segs) && b.segs.length) {
    let best = -1e3;
    for (let i = 0; i < b.segs.length; i++) {
      const s = b.segs[i];
      const dx = px - s.x, dy = py - s.y, dz = pz - s.z;
      if (dx * dx + dy * dy + dz * dz > 3.5) continue;
      const cs = cos(s.yaw), sn = sin(s.yaw);
      const lx = dx * cs - dz * sn;
      const lz = dx * sn + dz * cs;
      const d = boxD(lx, dy, lz, 0, 0.18, 0, 0.55, 0.24, 0.85);
      if (d > best) best = d;
    }
    return best;
  }

  // Quick bounding sphere reject
  const dx = px - b.x, dy = py - b.y, dz = pz - b.z;
  if (HULLS[b.type]) return dx * dx + dy * dy + dz * dz > HULLS[b.type].reach ** 2 ? -1e3 : boatD(b.type, ...inBoat(b, dx, dy, dz));
  if (dx * dx + dy * dy + dz * dz > 20) return -1e3;

  // Transform world point into piece local space (inverse Y rotation by b.rot)
  const c = cos(b.rot), s = sin(b.rot);
  const lx = dx * c - dz * s;
  const ly = dy;
  const lz = dx * s + dz * c;

  switch (b.type) {
    case 'foundation':
      return boxD(lx, ly, lz, 0, -0.75, 0, 1.5, 0.75, 1.5);
    case 'floor':
      return boxD(lx, ly, lz, 0, -0.12, 0, 1.5, 0.12, 1.5);
    case 'wall':
    case 'faraday_wall':
      return boxD(lx, ly, lz, 0, 1.5, 0, 1.5, 1.5, 0.14);
    case 'doorway': {
      // Left jamb, right jamb, top lintel (leaves 1.24 m wide x 2.35 m tall open doorway)
      const dL = boxD(lx, ly, lz, -1.06, 1.5, 0, 0.44, 1.5, 0.14);
      const dR = boxD(lx, ly, lz, 1.06, 1.5, 0, 0.44, 1.5, 0.14);
      const dT = boxD(lx, ly, lz, 0, 2.68, 0, 0.65, 0.32, 0.14);
      return max(dL, max(dR, dT));
    }
    case 'door': {
      if (b.open) return -1e3; // walk cleanly through open door
      return boxD(lx, ly, lz, 0.61, 1.17, 0, 0.61, 1.17, 0.10);
    }
    case 'crude_bed':
      return boxD(lx, ly, lz, 0, 0.22, 0, 0.64, 0.22, 1.06);
    case 'bed':
      return boxD(lx, ly, lz, 0, 0.42, 0, 0.68, 0.42, 1.12);
    case 'ramp': {
      // Solid wedge rising from y=0 at z=+1.5 to y=3.0 at z=-1.5
      const dBox = boxD(lx, ly, lz, 0, 1.5, 0, 1.5, 1.5, 1.5);
      // Plane: y <= 1.5 - z  (normal = (0, 1, 1) / sqrt(2))
      const dSlope = (1.5 - lz - ly) * 0.70710678;
      return min(dBox, dSlope);
    }
    case 'roof': {
      // Sloped slab rising from y=0 at z=+1.5 to y=1.5 at z=-1.5 (thickness ~0.22 m)
      const dBox = boxD(lx, ly, lz, 0, 0.75, 0, 1.5, 0.85, 1.5);
      const planeY = 0.75 - lz * 0.5;
      const dSlab = 0.14 - abs(ly - planeY) * 0.8944;
      return min(dBox, dSlab);
    }
    case 'pillar':
      return boxD(lx, ly, lz, 0, 1.5, 0, 0.2, 1.5, 0.2);
    case 'workbench':
      return boxD(lx, ly, lz, 0, 0.5, 0, 0.9, 0.5, 0.5);
    case 'campfire':
      return boxD(lx, ly, lz, 0, 0.45, 0, 0.85, 0.45, 0.85);
    case 'hearth':
      return boxD(lx, ly, lz, 0, 0.95, 0, 1.0, 0.95, 0.75);
    case 'culinary_forge':
      return boxD(lx, ly, lz, 0, 1.15, 0, 1.18, 1.15, 0.75);
    case 'torch_post':
      return boxD(lx, ly, lz, 0, 0.8, 0, 0.1, 0.8, 0.1);
    case 'lantern':
      return boxD(lx, ly, lz, 0, 0.7, 0, 0.22, 0.7, 0.22);
    case 'generator':
      return boxD(lx, ly, lz, 0, 1.8, 0, 0.75, 1.8, 0.75);
    case 'pole':
      return boxD(lx, ly, lz, 0, 1.85, 0, 0.25, 1.85, 0.25);
    case 'miner':
      return boxD(lx, ly, lz, 0, 1.2, 0, 0.95, 1.2, 0.95);
    case 'smelter':
      return boxD(lx, ly, lz, 0, 1.15, 0, 0.95, 1.15, 0.95);
    case 'shaving_horse':
      return boxD(lx, ly, lz, 0, 0.5, 0, 1.1, 0.5, 0.9);
    case 'trip_hammer':
    case 'sand_kiln':
    case 'ash_retort':
    case 'sash_saw':
    case 'rolling_mill':
    case 'prism_saw':
    case 'wire_saw':
    case 'living_loom':
    case 'fission_press':
    case 'laser_cutter':
    case 'void_crucible':
      return boxD(lx, ly, lz, 0, 0.95, 0, 1.0, 0.95, 0.95);
    case 'assembler':
      return boxD(lx, ly, lz, 0, 1.0, 0, 1.15, 1.0, 0.95);
    case 'storage':
      return boxD(lx, ly, lz, 0, 0.75, 0, 0.9, 0.75, 0.9);
    case 'splitter':
      return boxD(lx, ly, lz, 0, 0.48, 0, 0.82, 0.48, 0.82);
    case 'hub':
      return boxD(lx, ly, lz, 0, 1.25, 0, 1.05, 1.25, 0.95);
    case 'spire':
      return boxD(lx, ly, lz, 0, 1.85, 0, 0.55, 1.85, 0.55);
    case 'fission':
      return boxD(lx, ly, lz, 0, 2.3, 0, 1.75, 2.3, 1.75);
    case 'turret':
      return boxD(lx, ly, lz, 0, 1.15, 0, 1.0, 1.15, 1.0);
    case 'tank':
      return boxD(lx, ly, lz, 0, 1.05, 0, 1.55, 1.05, 2.15);
    case 'motorbike':
      return RIDDEN.b === b ? -1e3 : boxD(lx, ly, lz, 0, 0.55, 0, 0.32, 0.55, 1.0);
    case 'strider':
      return RIDDEN.b === b ? -1e3 : boxD(lx, ly, lz, 0, 0.85, 0, 0.55, 0.6, 0.8);
    case 'carpet':
      return RIDDEN.b === b ? -1e3 : boxD(lx, ly, lz, 0, 0, 0, 0.75, 0.05, 1.2);
    case 'hovercar':
      return RIDDEN.b === b ? -1e3 : boxD(lx, ly, lz, 0, 0.5, 0, 0.85, 0.45, 1.4);
    case 'booster':
      return boxD(lx, ly, lz, 0, 3.8, 0, 1.85, 3.8, 1.85);
    case 'solar':
      return boxD(lx, ly, lz, 0, 1.25, 0, 1.65, 1.25, 1.45);
    case 'drone_hub':
      return boxD(lx, ly, lz, 0, 0.95, 0, 1.35, 0.95, 1.35);
    case 'stardrive':
      return boxD(lx, ly, lz, 0, 1.85, 0, 1.45, 1.85, 1.45);
    case 'alembic':
      return boxD(lx, ly, lz, 0, 1.05, 0, 0.95, 1.05, 0.95);
    case 'plan_gate':
      return boxD(lx, ly, lz, 0, 2.5, 0, 2.2, 2.5, 0.65);
    case 'sanctuary':
      return boxD(lx, ly, lz, 0, 1.5, 0, 1.4, 1.5, 1.4);
    case 'scrying_mirror':
      return boxD(lx, ly, lz, 0, 1.15, 0, 0.72, 1.15, 0.3);
    case 'scrying_dish':
      return boxD(lx, ly, lz, 0, 0.5, 0, 0.62, 0.5, 0.62);
    case 'planar_altar':
      return boxD(lx, ly, lz, 0, 2.1, 0, 1.55, 2.1, 1.55);
    case 'conveyor':
      return boxD(lx, ly, lz, 0, 0.24, 0, 0.55, 0.24, 1.5);
    default:
      return -1e3;
  }
}

export const RIDDEN = { b: null }; // the one you are on is not in your way
export function buildingsD(list, px, py, pz) {
  let best = -1e3;
  for (let i = 0; i < list.length; i++) {
    const d = buildingPieceD(list[i], px, py, pz);
    if (d > best) best = d;
  }
  return best;
}

// Compute placement { x, y, z, rot, snapped } for pieceId near raw hit point (hx, hy, hz)
// mode: 'snap' (magnetic snap to structures), 'grid' (global 1.5 m world grid), 'free' (unsnapped)
export function snapPlacement(pieceId, hx, hy, hz, userRot, buildings, mode = 'snap') {
  const def = PIECE_MAP[pieceId];
  if (!def) return { x: hx, y: hy, z: hz, rot: userRot, snapped: false };

  if (mode === 'free') {
    const y = pieceId === 'foundation' ? hy + 0.55 : hy;
    return { x: hx, y, z: hz, rot: userRot, snapped: false };
  }

  if (mode === 'grid') {
    const step = BGRID * 0.5; // 1.5 m half-grid so 3 m pieces align cleanly across the whole world
    const gx = Math.round(hx / step) * step;
    const gz = Math.round(hz / step) * step;
    const baseY = pieceId === 'foundation' ? hy + 0.55 : hy;
    const gy = Math.round(baseY / 0.5) * 0.5;
    const grot = Math.round(userRot / (PI * 0.5)) * (PI * 0.5);
    return { x: gx, y: gy, z: gz, rot: grot, snapped: true };
  }

  let best = null;
  let bestDist = pieceId === 'ramp' ? 2.25 : 1.65; // snap magnet radius (m)

  const tryCand = (cx, cy, cz, crot, distScale = 1) => {
    const d = hypot(cx - hx, (cy - hy) * 0.75, cz - hz) * distScale;
    if (d < bestDist) {
      bestDist = d;
      best = { x: cx, y: cy, z: cz, rot: crot, snapped: true };
    }
  };

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (hypot(b.x - hx, b.z - hz) > 6.5 || abs(b.y - hy) > 5.0) continue;
    const c = cos(b.rot), s = sin(b.rot);
    const localToWorld = (lx, ly, lz) => [b.x + lx * c + lz * s, b.y + ly, b.z - lx * s + lz * c];

    if (def.snap === 'floor') {
      const alignedRot = b.rot + Math.round((userRot - b.rot) / (PI * 0.5)) * (PI * 0.5);
      if (pieceId === 'ramp') {
        if (b.type === 'foundation' || b.type === 'floor') {
          for (const [lx, lz] of [[BGRID, 0], [-BGRID, 0], [0, BGRID], [0, -BGRID]]) {
            // Going UP from this floor/foundation (base at b.y)
            const [wx1, wy1, wz1] = localToWorld(lx, 0, lz);
            tryCand(wx1, wy1, wz1, alignedRot);
            // Leading UP ONTO this raised floor/foundation (top meets b.y, base at b.y - 3.0)
            const [wx2, wy2, wz2] = localToWorld(lx, -3.0, lz);
            tryCand(wx2, wy2, wz2, alignedRot);
          }
        } else if (b.type === 'ramp') {
          // Chain upward, downward, or side-by-side double-wide stairs
          const [wxU, wyU, wzU] = localToWorld(0, 3.0, -BGRID);
          tryCand(wxU, wyU, wzU, b.rot);
          const [wxD, wyD, wzD] = localToWorld(0, -3.0, BGRID);
          tryCand(wxD, wyD, wzD, b.rot);
          for (const lx of [-BGRID, BGRID]) {
            const [wxS, wyS, wzS] = localToWorld(lx, 0, 0);
            tryCand(wxS, wyS, wzS, b.rot);
          }
        }
      } else if (b.type === 'foundation' || b.type === 'floor' || b.type === 'ramp') {
        const yOff = b.type === 'ramp' ? 3.0 : 0;
        for (const [lx, lz] of [[BGRID, 0], [-BGRID, 0], [0, BGRID], [0, -BGRID]]) {
          const [wx, wy, wz] = localToWorld(lx, b.type === 'ramp' && lz < 0 ? yOff : 0, lz);
          tryCand(wx, wy, wz, alignedRot);
        }
      }
      if (b.type === 'wall' || b.type === 'doorway' || b.type === 'faraday_wall') {
        for (const ly of [0, 3.0]) {
          for (const lz of [-1.5, 1.5]) {
            const [wx, wy, wz] = localToWorld(0, ly, lz);
            tryCand(wx, wy, wz, pieceId === 'ramp' ? alignedRot : b.rot);
          }
        }
      }
    } else if (def.snap === 'wall') {
      if (b.type === 'foundation' || b.type === 'floor') {
        const edges = [
          [0, 0, -1.5, 0],
          [0, 0, 1.5, PI],
          [1.5, 0, 0, PI * 0.5],
          [-1.5, 0, 0, -PI * 0.5],
        ];
        for (const [lx, ly, lz, dr] of edges) {
          const [wx, wy, wz] = localToWorld(lx, ly, lz);
          tryCand(wx, wy, wz, b.rot + dr);
        }
      } else if (b.type === 'wall' || b.type === 'doorway' || b.type === 'faraday_wall') {
        const perp = abs(sin(userRot - b.rot)) > 0.5;
        if (perp) {
          // User rotated perpendicular -> snap cleanly to any of the 4 90-degree corners
          const cornerRot = cos(userRot - (b.rot + PI * 0.5)) >= 0 ? b.rot + PI * 0.5 : b.rot - PI * 0.5;
          for (const lx of [-1.5, 1.5]) {
            for (const lz of [-1.5, 1.5]) {
              const [wx, wy, wz] = localToWorld(lx, 0, lz);
              tryCand(wx, wy, wz, cornerRot);
            }
          }
        } else {
          // Parallel -> stack on top or extend inline
          tryCand(b.x, b.y + 3.0, b.z, b.rot);
          for (const lx of [-BGRID, BGRID]) {
            const [wx, wy, wz] = localToWorld(lx, 0, 0);
            tryCand(wx, wy, wz, b.rot);
          }
        }
      }
    } else if (def.snap === 'door') {
      if (b.type === 'doorway') {
        // Measure distance to doorway center (y + 1.2 m) so aiming anywhere at the frame snaps cleanly inside
        const dCenter = hypot(b.x - hx, (b.y + 1.2) - hy, b.z - hz);
        if (dCenter < 2.6 && dCenter < bestDist + 1.0) {
          bestDist = Math.min(bestDist, dCenter);
          const [wx, wy, wz] = localToWorld(-0.61, 0, 0);
          best = { x: wx, y: wy, z: wz, rot: b.rot, snapped: true };
        }
      }
    } else if (def.snap === 'roof') {
      if (b.type === 'wall' || b.type === 'doorway') {
        for (const lz of [-1.5, 1.5]) {
          const [wx, wy, wz] = localToWorld(0, 3.0, lz);
          tryCand(wx, wy, wz, userRot);
        }
      } else if (b.type === 'roof') {
        for (const [lx, ly, lz] of [[BGRID, 0, 0], [-BGRID, 0, 0], [0, 1.5, -BGRID], [0, -1.5, BGRID]]) {
          const [wx, wy, wz] = localToWorld(lx, ly, lz);
          tryCand(wx, wy, wz, b.rot);
        }
      }
    } else if (def.snap === 'belt') {
      if (b.type === 'conveyor' || b.type === 'miner' || b.type === 'smelter' || b.type === 'assembler' || b.type === 'storage') {
        for (const lz of [-BGRID, BGRID]) {
          const [wx, wy, wz] = localToWorld(0, 0, lz);
          tryCand(wx, wy, wz, b.rot);
        }
        for (const lx of [-BGRID, BGRID]) {
          const [wx, wy, wz] = localToWorld(lx, 0, 0);
          tryCand(wx, wy, wz, userRot);
        }
      }
    } else if (def.snap === 'corner') {
      if (b.type === 'foundation' || b.type === 'floor') {
        for (const [lx, lz] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) {
          const [wx, wy, wz] = localToWorld(lx, 0, lz);
          tryCand(wx, wy, wz, b.rot);
        }
      } else if (b.type === 'pillar') {
        tryCand(b.x, b.y + 3.0, b.z, b.rot);
      }
    }
  }

  if (best) return best;

  // Unsnapped terrain placement: foundation lifts slightly so its top is above sloped ground
  const y = pieceId === 'foundation' ? hy + 0.55 : hy;
  return { x: hx, y, z: hz, rot: userRot, snapped: false };
}
