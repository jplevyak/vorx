// ============================================================================
// Lore Codex: Four Fallen Civilizations, Great War logs & Cultural Mastery
// ============================================================================
export const CIV_META = {
  north: { id: 'north', name: 'Iron Dominion', dir: 'N', icon: '⚙️', axis: 'Tech (Muscle)', color: '#f59e0b' },
  south: { id: 'south', name: 'Solaris Lattice', dir: 'S', icon: '☀️', axis: 'Tech (Precision)', color: '#38bdf8' },
  west:  { id: 'west',  name: 'Obsidian Conclave', dir: 'W', icon: '🔮', axis: 'Magic (Dominion)', color: '#c084fc' },
  east:  { id: 'east',  name: 'Verdant Communion', dir: 'E', icon: '🌿', axis: 'Magic (Harmony)', color: '#4ade80' },
};

export const CASTAWAY_JOURNALS = [
  { id: 'cast1', civ: 'castaway', ring: 0, title: 'Salt-Stained Journal — Day 14', drops: { frond: 2, stone: 2 },
    text: 'Woke on this palm shore with nothing at all. Fallen fronds lashed to beach stones made a crude axe. Do NOT linger on the sand after dark—giant coconut crabs crawl out of the brush when the sun sets.' },
  { id: 'cast2', civ: 'castaway', ring: 0, title: 'Weathered Log — Day 31', drops: { frond: 2, fiber: 2 },
    text: 'Lashed a raft from palm timber and sailed three islands out. Still endless lagoons... yet on clear nights I swear I saw rust-red towers far to the North and cold white glints due South.' },
  { id: 'cast3', civ: 'castaway', ring: 0, title: 'Torn Diary Page — Day 47', drops: { stone: 2, fiber: 2 },
    text: 'Found another castaway’s bones on the eastern reef with a shard of violet glass wedged in the ribs. Whoever built this world before us wielded wonders—and tore each other apart.' },
  { id: 'cast4', civ: 'castaway', ring: 0, title: 'Charred Note — Day 62', drops: { wood: 2, frond: 2 },
    text: 'The horizon isn’t empty. Four dead civilizations lie past these islands—North, South, East, West. One tried to climb into the stars on iron fire; another tried to step through the sky itself.' },
  { id: 'cast5', civ: 'castaway', ring: 0, title: 'Faded Ledger — Day 79', drops: { fiber: 3, stone: 2 },
    text: 'If you find my bones, weave a proper pack before sailing past the outer islands. The beasts on the distant continents do not wait for nightfall the way the coconut crabs do.' },
  { id: 'cast6', civ: 'castaway', ring: 0, title: 'Final Entry — Day 94', drops: { wood: 3, fiber: 3 },
    text: 'There IS a way off this planet. Neither the northern muscle nor the southern light could escape alone—and the western arches fell silent without the eastern spirits. Sail far, traveler.' },
  { id: 'cast7', civ: 'castaway', ring: 0, title: 'Water-Stained Cargo List', drops: { frond: 2, fiber: 3 },
    text: 'Washed up in a sealed tube: “Out of the North, steel and iron. Out of the South, glass. Out of the West, tar and acid. Out of the East, planks.” Four hands wrote on it, and all four signed. They must have been friends once.' },
];

export const LORE_ENTRIES = [
  ...CASTAWAY_JOURNALS,
  // North — Iron Dominion
  { id: 'n1', civ: 'north', ring: 1, title: 'Stamped Slag Ledger', drops: { ore_copper: 4, slag_lens: 1 },
    text: 'Foundry Shift 412: Coal seams run deep beneath the northern ridge. Forge thick, forge heavy—anything lighter than six-inch plate cracks under artillery.' },
  { id: 'n2', civ: 'north', ring: 2, title: 'Armored Division Orders', drops: { copper_ingot: 3, mech_frame: 1 },
    text: 'Tracked siege-walkers are holding the NW trenches. Keep the blast furnaces roaring; the Western demons melt when pinned under flak.' },
  { id: 'n3', civ: 'north', ring: 3, title: 'Silo 09 Orbital Telemetry', drops: { mech_frame: 2, copper_ingot: 4 },
    text: 'Heavy-Lift Booster reached lunar orbit again, but our relay computers drift blind past the outer moon. Without Solaris star-charts, we are caged in this system.' },
  { id: 'n4', civ: 'north', ring: 1, title: 'Harbour Toll Sheet', drops: { iron_fitting: 4, coal: 4 },
    text: 'Outbound: forty crates of fittings, to the Conclave and the Communion. Inbound: Solaris glass, Conclave acid. Without those two the rolling mills do not get built, so the Solaris glass goes through untaxed.' },
  { id: 'n5', civ: 'north', ring: 2, title: 'Blockade Order 7', drops: { steel_plate: 2, frostroot: 3 },
    text: 'No glass from the South, no acid from the West. Foundries will quench plate in distilled Frostroot instead. It takes six times the coal and the crews curse it. Whoever ends this war, buy glass.' },

  // South — Solaris Lattice
  { id: 's1', civ: 'south', ring: 1, title: 'Mirror Array Calibration', drops: { copper_wire: 4, photonic_paste: 1, static_quartz: 1 },
    text: 'Photonic Node 17: Efficiency is survival. One focused solar beam replaces a hundred Northern coal-burners—if only the northern ash clouds would clear.' },
  { id: 's2', civ: 'south', ring: 2, title: 'Autonomous Swarm Log', drops: { copper_wire: 4, copper_ingot: 2 },
    text: 'Sentinel laser drones neutralized three inbound rifts along the SW glass border. Warning: residual arcane fields are scrambling micro-circuitry within 40 meters.' },
  { id: 's3', civ: 'south', ring: 3, title: 'Star-Drive Blueprint Fragment', drops: { copper_wire: 6, mech_frame: 1 },
    text: 'The interstellar navigation core is complete—zero drift across forty light-years. Yet our ultralight launch frames shear apart at Mach 6. We needed Northern steel.' },
  { id: 's4', civ: 'south', ring: 1, title: 'Import Manifest, Quay 3', drops: { glass: 3, silicon: 3 },
    text: 'Received: Northern steel plate, Eastern heartwood, Conclave acid in sealed jars. Paid in clear glass. Analysis: buying costs one ninth of making do. Recommend we stay on good terms with everyone.' },
  { id: 's5', civ: 'south', ring: 2, title: 'Shortage Protocol', drops: { silicon: 4, prickly_pear: 3 },
    text: 'Trade routes closed. Substitute for steel, plank and acid: glass and silicon, fused in the kiln and cooled in cactus balm. Yield poor. Saw frames also need crystal prisms now. Efficiency has never been lower.' },

  // West — Obsidian Conclave
  { id: 'w1', civ: 'west', ring: 1, title: 'Alchemist’s Marginalia', drops: { mana_shard: 4, void_salt: 1, moth_wing: 1 },
    text: 'Never brew near active copper coils. Iron hum and stray voltage sour the alembic and turn a clean binding draught into volatile slag.' },
  { id: 'w2', civ: 'west', ring: 2, title: 'Amphitheater Binding Seal', drops: { mana_shard: 4, mana_core: 1 },
    text: 'Seven ash-demons bound to the western perimeter. If the ward-stones crack, do not flee toward the tech lines—their interference shatters containment.' },
  { id: 'w3', civ: 'west', ring: 3, title: 'Planetary Gate Theorem', drops: { mana_core: 2, mana_shard: 4 },
    text: 'Our obsidian arches step cleanly to any shore on this planet, yet collapse whenever aimed beyond the sky. Only the Eastern mystics can hear the other planes.' },
  { id: 'w4', civ: 'west', ring: 1, title: 'Debts of the Salt-Broker', drops: { void_salt: 2, brimstone_crystal: 2 },
    text: 'Owed to me: iron straps from the Dominion, glass from the Lattice. Owed by me: tar and acid to both. We despise one another, and not one of us could raise a saw without the other three.' },
  { id: 'w5', civ: 'west', ring: 2, title: 'Recipe Written in Anger', drops: { obsidian: 2, ember_pepper: 3 },
    text: 'The iron ships are burned. Then let obsidian do the work of iron: soften it in the retort with void salt and the spirit of ember pepper. A month of labour for what one barrel of tar used to buy.' },

  // East — Verdant Communion
  { id: 'e1', civ: 'east', ring: 1, title: 'Whispering Root-Stone', drops: { wood: 6, spirit_dew: 1, root_heart: 1 },
    text: 'Listen before shaping. Stone yields to patience, beasts answer calm minds, and living wood remembers the rain long after the fires pass.' },
  { id: 'e2', civ: 'east', ring: 2, title: 'Sanctuary Echo-Crystal', drops: { mana_shard: 4, hide: 2, sinew: 2 },
    text: 'The iron machines from the north deafen the spirit-groves with static. Our elders etched resonance tattoos to shield the mind from their clamor.' },
  { id: 'e3', civ: 'east', ring: 3, title: 'Planar Choir Transcription', drops: { mana_core: 2, antler: 1 },
    text: 'We have spoken across the veil and drunk the light of distant planes—yet a living body cannot cross without an anchor. The Conclave’s arches were the missing half.' },
  { id: 'e4', civ: 'east', ring: 1, title: 'Song of the Four Boats', drops: { board: 6, resin: 2 },
    text: 'One boat brings iron, and one brings glass, and one brings tar that smells of smoke. We send them home with planks. No land grows everything; that is why there are boats.' },
  { id: 'e5', civ: 'east', ring: 2, title: 'The Year No Boats Came', drops: { resin: 3, glowcap: 3 },
    text: 'We steeped ironwood in resin and glowcap venom until it rang like metal, and built our saws from that. It cost a grove. The elders planted another, and left a lamp burning at the harbour.' },

  // Diagonal War-Zone Margins
  { id: 'wz_ne', civ: 'north', ring: 1, margin: 'NE', title: 'NE Blighted Ironwood Wreck', drops: { copper_ingot: 2, relay_pin: 2, root_heart: 1 },
    text: 'A Northern siege-hull strangled in metallic briar-vines. Neither steel nor forest won this border.' },
  { id: 'wz_nw', civ: 'west', ring: 1, margin: 'NW', title: 'NW Scorched Trench Plate', drops: { ore_copper: 3, relay_pin: 2, slag_lens: 1 },
    text: 'Artillery craters fused into black glass by infernal fire. Tech and magic collided here until both fell silent.' },
  { id: 'wz_se', civ: 'east', ring: 1, margin: 'SE', title: 'SE Overgrown Solar Relay', drops: { copper_wire: 3, static_quartz: 1, spirit_dew: 1 },
    text: 'Shattered Solaris mirrors tangled in singing roots. Stray drones still orbit the broken spirit-stones.' },
  { id: 'wz_sw', civ: 'south', ring: 1, margin: 'SW', title: 'SW Shattered Glass Shard', drops: { photonic_paste: 1, void_salt: 1, moth_wing: 1 },
    text: 'Laser-scarred basalt and melted lenses—where precision optics met unbound Western demons.' },
];

export const LORE_MAP = Object.fromEntries(LORE_ENTRIES.map((e) => [e.id, e]));

export function pickLoreForLocation(card, seedHash) {
  if (card.dominant === 'warzone') {
    const tag = card.marginName.slice(0, 2); // NE, NW, SE, SW
    const m = LORE_ENTRIES.find((e) => e.margin === tag);
    if (m) return m;
  }
  const pool = LORE_ENTRIES.filter((e) => e.civ === card.dominant && !e.margin);
  if (!pool.length) return LORE_ENTRIES[0];
  const exact = pool.filter((e) => e.ring === card.ring), of = exact.length ? exact : pool;
  return of[Math.floor(seedHash * of.length) % of.length];
}
