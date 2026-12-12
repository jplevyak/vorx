// ============================================================================
// Lore Codex: Four Fallen Civilizations, Great War logs & Cultural Mastery
// ============================================================================
export const CIV_META = {
  north: { id: 'north', name: 'Iron Dominion', dir: 'N', icon: '⚙️', axis: 'Tech (Muscle)', color: '#f59e0b' },
  south: { id: 'south', name: 'Solaris Lattice', dir: 'S', icon: '☀️', axis: 'Tech (Precision)', color: '#38bdf8' },
  west:  { id: 'west',  name: 'Obsidian Conclave', dir: 'W', icon: '🔮', axis: 'Magic (Dominion)', color: '#c084fc' },
  east:  { id: 'east',  name: 'Verdant Communion', dir: 'E', icon: '🌿', axis: 'Magic (Harmony)', color: '#4ade80' },
};

export const LORE_ENTRIES = [
  // North — Iron Dominion
  { id: 'n1', civ: 'north', ring: 1, title: 'Stamped Slag Ledger', drops: { ore_copper: 4, slag_lens: 1 },
    text: 'Foundry Shift 412: Coal seams run deep beneath the northern ridge. Forge thick, forge heavy—anything lighter than six-inch plate cracks under artillery.' },
  { id: 'n2', civ: 'north', ring: 2, title: 'Armored Division Orders', drops: { copper_ingot: 3, mech_frame: 1 },
    text: 'Tracked siege-walkers are holding the NW trenches. Keep the blast furnaces roaring; the Western demons melt when pinned under flak.' },
  { id: 'n3', civ: 'north', ring: 3, title: 'Silo 09 Orbital Telemetry', drops: { mech_frame: 2, copper_ingot: 4 },
    text: 'Heavy-Lift Booster reached lunar orbit again, but our relay computers drift blind past the outer moon. Without Solaris star-charts, we are caged in this system.' },

  // South — Solaris Lattice
  { id: 's1', civ: 'south', ring: 1, title: 'Mirror Array Calibration', drops: { copper_wire: 4, photonic_paste: 1, static_quartz: 1 },
    text: 'Photonic Node 17: Efficiency is survival. One focused solar beam replaces a hundred Northern coal-burners—if only the northern ash clouds would clear.' },
  { id: 's2', civ: 'south', ring: 2, title: 'Autonomous Swarm Log', drops: { copper_wire: 4, copper_ingot: 2 },
    text: 'Sentinel laser drones neutralized three inbound rifts along the SW glass border. Warning: residual arcane fields are scrambling micro-circuitry within 40 meters.' },
  { id: 's3', civ: 'south', ring: 3, title: 'Star-Drive Blueprint Fragment', drops: { copper_wire: 6, mech_frame: 1 },
    text: 'The interstellar navigation core is complete—zero drift across forty light-years. Yet our ultralight launch frames shear apart at Mach 6. We needed Northern steel.' },

  // West — Obsidian Conclave
  { id: 'w1', civ: 'west', ring: 1, title: 'Alchemist’s Marginalia', drops: { mana_shard: 4, void_salt: 1, moth_wing: 1 },
    text: 'Never brew near active copper coils. Iron hum and stray voltage sour the alembic and turn a clean binding draught into volatile slag.' },
  { id: 'w2', civ: 'west', ring: 2, title: 'Amphitheater Binding Seal', drops: { mana_shard: 4, mana_core: 1 },
    text: 'Seven ash-demons bound to the western perimeter. If the ward-stones crack, do not flee toward the tech lines—their interference shatters containment.' },
  { id: 'w3', civ: 'west', ring: 3, title: 'Planetary Gate Theorem', drops: { mana_core: 2, mana_shard: 4 },
    text: 'Our obsidian arches step cleanly to any shore on this planet, yet collapse whenever aimed beyond the sky. Only the Eastern mystics can hear the other planes.' },

  // East — Verdant Communion
  { id: 'e1', civ: 'east', ring: 1, title: 'Whispering Root-Stone', drops: { wood: 6, spirit_dew: 1, root_heart: 1 },
    text: 'Listen before shaping. Stone yields to patience, beasts answer calm minds, and living wood remembers the rain long after the fires pass.' },
  { id: 'e2', civ: 'east', ring: 2, title: 'Sanctuary Echo-Crystal', drops: { mana_shard: 4, hide: 2, sinew: 2 },
    text: 'The iron machines from the north deafen the spirit-groves with static. Our elders etched resonance tattoos to shield the mind from their clamor.' },
  { id: 'e3', civ: 'east', ring: 3, title: 'Planar Choir Transcription', drops: { mana_core: 2, antler: 1 },
    text: 'We have spoken across the veil and drunk the light of distant planes—yet a living body cannot cross without an anchor. The Conclave’s arches were the missing half.' },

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
  const exact = pool.find((e) => e.ring === card.ring);
  return exact || pool[Math.floor(seedHash * pool.length) % pool.length];
}
