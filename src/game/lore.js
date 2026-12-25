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

// The four who signed the cargo list (cast7), one of each people. Their pages are found in order, wherever one looks: two in the first ring, two further out, and the last only in the capital.
// In the margin of each but the last is a note about something hard to come by. find: what; where: the same in plain words
export const SIGNERS = {
  north: { who: 'Eigil', of: 'brother of Volund the smith' }, south: { who: 'Dunya', of: 'sister of Shahra the storyteller' },
  west: { who: 'Nim', of: 'pupil of Myrddin' }, east: { who: 'Yu', of: 'who mixes the medicines' },
};
export const LAST_PAGE = 5;
export const PAGES = [
  { id: 'np1', civ: 'north', ring: 1, page: 1, title: 'A Count of Feathers',
    text: 'Four hundred and six gull feathers, sorted by weight. My brother Volund says a wing is only a hinge that wants to leave. The foreman asked what they were for. Pillows, I said. Dunya, send glass, the thin kind. Do not write down why.',
    find: 'ore_iron', note: 'Dunya wants to know what iron looks like before it is iron. Red-brown, I told her, like a dog asleep in the slag.', where: 'the boulders of the north' },
  { id: 'np2', civ: 'north', ring: 1, page: 2, title: 'The Marshal’s Welcome',
    text: 'The Marshal has given Volund the best forge in Ironhold: forty hands, a silver hammer, a lock on the door. He may make anything he likes, so long as the Marshal likes it. I am let in one day in ten, with my pillows.',
    find: 'slag_lens', note: 'The foundry throws out its clouded glass. Polish one, and it will bring a far hill close. The sea carries them off, and brings them back.', where: 'some northern ruins of ring 1, the north-west war zone, and flotsam' },
  { id: 'np3', civ: 'north', ring: 2, page: 3, title: 'The Loose Stone',
    text: 'The glass has stopped. The same week, the Marshal walked straight to the stone where we hid the drawings. Four of us knew that stone. They have cut the tendons of my brother’s legs, so that he will stay. Dunya, who did you tell?',
    find: 'relay_pin', note: 'The wrecks along both our borders are full of bent relay pins. Nobody goes back for them. I went.', where: 'ruins in the north-east and north-west war zones, and flotsam' },
  { id: 'np4', civ: 'north', ring: 2, page: 4, title: 'Yes to Everything',
    text: 'Volund works sitting down now. The Marshal wants a thing to drop fire on the South from above the sky, and Volund says yes to everything. He has asked me for more feathers. It does not need feathers. I counted them out and said nothing.',
    find: 'ore_tungsten', note: 'The ore he needs is dull and grey and heavier than it looks. Only the far north has it, where the rock is as hard as the Marshal.', where: 'the rock of the north, ring 3' },
  { id: 'np5', civ: 'north', ring: 3, page: 5, title: 'Three Knocks',
    text: 'He left at shift change, in the nose of the Marshal’s own weapon, and dropped nothing on anyone. Each night the relay brings me his hammer: three knocks and a pause. He is past the moon and cannot see his way. One glass could show him. I was too proud to ask her.' },
  { id: 'sp1', civ: 'south', ring: 1, page: 1, title: 'And Then?',
    text: 'Each night my sister Shahra tells the Heliarch a story and stops before the end, and so there is a morning. My part is small. I sit at the foot of the bed and ask: and then? Tonight it was a fisherman, who pulled up a jar, and inside the jar was',
    find: 'photonic_paste', note: 'Shahra paints her eyelids with lens paste, so that he can see her wink from across the room. The old mirror stations have pots of it.', where: 'some southern ruins of ring 1, and the south-west war zone' },
  { id: 'sp2', civ: 'south', ring: 1, page: 2, title: 'Names Changed',
    text: 'Eigil wants thin glass and will not say why, so it must be wonderful. Nim sends acid with rude labels. Yu sends planks, and cakes wrapped in leaves. I give them all to Shahra for her stories, with the names changed. The Heliarch likes the smith best. He keeps asking whether',
    find: 'optic_chip', note: 'If Eigil wants glass that thinks, it grows in our crystals: one in twenty by the shore, and every one of them further in.', where: 'a few southern crystals in ring 1, all of them from ring 2' },
  { id: 'sp3', civ: 'south', ring: 2, page: 3, title: 'The Nine Hundredth Night',
    text: 'Shahra lost her voice, and he turned to me. I had nothing, so I told him a true thing: a smith, a wing, a loose stone in a wall. Nobody leaves this world before the Heliarch does. He wrote to the Marshal that night. By noon the glass ships were stopped, and I',
    find: 'static_quartz', note: 'There is a quartz that hums when somebody nearby has told a secret. I have had to move mine out of the bedroom.', where: 'some southern ruins of ring 1, and the south-east war zone' },
  { id: 'sp4', civ: 'south', ring: 2, page: 4, title: 'Eleven Letters',
    text: 'Eigil asks who I told. I have written the answer eleven times and burned it eleven times. Meanwhile I grind a lens in secret, a finger’s width a month. It would show a lost man his way from anywhere. I have only to tell Eigil that it was',
    find: 'astral_prism', note: 'My lens needs a crystal that splits one light into seven. Ours have them, away from the coast. So do Yu’s, but I would have to write and ask.', where: 'the crystals of the south and the east, from ring 2' },
  { id: 'sp5', civ: 'south', ring: 3, page: 5, title: 'The Last Night',
    text: 'I will finish this one. Shahra is dead. The Heliarch has outlived everyone who could tell him a story, and sits at the Summit waiting for somebody to say “and then?” My lens is up there with him. Take it to Eigil. Tell him it was me, and that I am sorry. The end.' },
  { id: 'wp1', civ: 'west', ring: 1, page: 1, title: 'The Closing Word',
    text: 'My master Myrddin can talk to stones, kings and weather, and cannot find his own spectacles. Today he taught me the word that closes any door. I asked for the one that opens them. That one is harder, he said, and he had forgotten it.',
    find: 'moth_wing', note: 'The master reads by the light of moths. When they die he presses them in books, and forgets which books.', where: 'some western ruins of ring 1, and the south-west war zone' },
  { id: 'wp2', civ: 'west', ring: 1, page: 2, title: 'A Promise, Signed',
    text: 'Yu asks: if somebody drank the light of another world, would our arch hold the way open until she came back? Yes, says the master, if someone stands at it and does not leave. I said that I would stand there. I signed my name.',
    find: 'brimstone_crystal', note: 'Acid for Dunya again. It starts as brimstone, and there is brimstone only near our shore. Further in, the stone has other ideas.', where: 'the rock and crystals of the west, ring 1 only' },
  { id: 'wp3', civ: 'west', ring: 2, page: 3, title: 'Good Morning',
    text: 'Something on the far side has learned his voice. Some mornings it is the one that wishes me good morning. He has asked me to use the closing word on him, while he is still the one asking. I have told the others he is travelling.',
    find: 'blood_quartz', note: 'The red quartz has begun to beat in time with him. You find it where the brimstone stops.', where: 'the rock and crystals of the west, from ring 2' },
  { id: 'wp4', civ: 'west', ring: 2, page: 4, title: 'Seven Doors',
    text: 'It is done. Seven doors, and him behind the last, holding up a lamp so that I could see the lock. When I came home there was a letter from Yu on the step, a day old. It said: Tonight. Be at the arch.',
    find: 'void_heart', note: 'In the far west the stone has hearts in it now, black ones. Each weighs about as much as a thing you cannot take back.', where: 'the rock and crystals of the west, ring 3' },
  { id: 'wp5', civ: 'west', ring: 3, page: 5, title: 'The Opening Word',
    text: 'He guards the gate still, and puts out every lamp, because light is how the other one finds its way. He is only doing as I asked. I know the opening word now. Any word will do, from someone who came back. I never went back. Go down, and wish him good morning.' },
  { id: 'ep1', civ: 'east', ring: 1, page: 1, title: 'Soup',
    text: 'The Lady Heng wants a drink that lets her hear the moon. So far I have made a very good soup. Somebody has written on my wall: NEEDS PEACHES. That was the Monkey. There is always a Monkey.',
    find: 'resin', note: 'The secret of a good soup is resin. All our trees weep it. Below, scratched: THAT IS NOT SOUP. THAT IS VARNISH.', where: 'the trees of the east, and pines anywhere' },
  { id: 'ep2', civ: 'east', ring: 1, page: 2, title: 'Enough for Four',
    text: 'It works. One sip, and the choir heard another world breathing. A body cannot follow, but a listener can go and come back, if a door is held open. Nim has promised to stand at hers. I made enough for four. Below, scratched: NEVER MAKE ENOUGH FOR FOUR.',
    find: 'spirit_dew', note: 'For the light, use dew. Our crystals always have some in the morning. The trees have it too, if you ask nicely.', where: 'the crystals and trees of the east, more of it further out' },
  { id: 'ep3', civ: 'east', ring: 2, page: 3, title: 'Like a Lamp Upstairs',
    text: 'There are iron ships on the river, and the groves are burning. Heng said somebody must ask the other worlds for help, tonight. She drank all four cups, so that none of us would have to go. She went up like a lamp being carried upstairs.',
    find: 'ironwood_log', note: 'It is our ironwood they come for, the tall pines of the second ring. It has broken two of their saws already. Good.', where: 'pines in ring 2, outside the west' },
  { id: 'ep4', civ: 'east', ring: 2, page: 4, title: 'Two Places',
    text: 'The door was shut. I write to Nim each month to ask why. Heng’s body sits in the Heart and breathes, and the roots are growing into it. Something answers when you speak. It is not her. Below, scratched small: THE RABBIT STILL SETS TWO PLACES.',
    find: 'worldroot_bough', note: 'The oldest trees all share one root. In the third ring any of them will give you a bough, except in Nim’s country, where they have turned to stone.', where: 'any tree in ring 3, outside the west' },
  { id: 'ep5', civ: 'east', ring: 3, page: 5, title: 'Which Way Is Down',
    text: 'On clear nights I see her light, and I pound the bowl so she will know which way is down. What sits in the Heart holds the one seed that could root a door on her side. Let it rest. Then find Nim’s arch. I am not angry. I only want it open.' },
];
// what is told of them at the end of each way out
export const PARTINGS = {
  tech: 'Past the outer moon the lens finds it, very small: three knocks and a pause. You knock back. And then?',
  magic: 'The arch holds, and this time somebody is standing at it. Far off, a light stops, turns, and starts back down the stairs.',
};

export const LORE_ENTRIES = [
  ...CASTAWAY_JOURNALS,
  ...PAGES,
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
  const pool = LORE_ENTRIES.filter((e) => e.civ === card.dominant && !e.margin && !e.page);
  if (!pool.length) return LORE_ENTRIES[0];
  const exact = pool.filter((e) => e.ring === card.ring), of = exact.length ? exact : pool;
  return of[Math.floor(seedHash * of.length) % of.length];
}

// the page of that people's signer to be found next, read: the ids of what has been. In a ruin of a ring, or in the capital, where any may lie; or null
export function nextPage(civ, read, ring, capital = false) {
  const p = PAGES.find((q) => q.civ === civ && !read.includes(q.id));
  return p && (capital || (p.page < LAST_PAGE && p.ring <= ring)) ? p : null;
}
// what a ruin turns out to hold when it is read: the next page, or else something of its people's not read yet, or else what it was made with
export function loreIn(id, ring, read) {
  const e = LORE_MAP[id]; if (!e || e.margin || e.civ === 'castaway') return e;
  const old = LORE_ENTRIES.filter((q) => q.civ === e.civ && !q.margin && !q.page && q.ring <= ring && !read.includes(q.id));
  return nextPage(e.civ, read, ring) || old.find((q) => q.ring === ring) || old[0] || e;
}
export const loreTitle = (e) => (e.page ? `${SIGNERS[e.civ].who}: ${e.title}` : e.title);

// what they cut into quays and the walls of forges, by ring: where the part (p) of a tool (t) lies. at: the place; far: how far and which way; who: whoever carries it
const CUT = {
  north: [(q) => `Volund’s ${q.p}, for ${q.t}, is under ${q.at}, ${q.far}. He says it still wants to turn.`,
    (q) => `For ${q.t} you want the ${q.p}. It is by ${q.at}, ${q.far}, where the Marshal never looks: at the floor.`,
    (q) => `The ${q.who} of ${q.at}, ${q.far}, carries the ${q.p}, for ${q.t}. Volund built him. Volund is sorry.`],
  south: [(q) => `Once there was a ${q.p} that lay under ${q.at}, ${q.far}, and longed to be ${q.t}. And then?`,
    (q) => `The ${q.p} was hidden by ${q.at}, ${q.far}. Whoever found it would have ${q.t}, and whoever did not`,
    (q) => `Each night the ${q.who} of ${q.at}, ${q.far}, counts his treasures: one ${q.p}, for ${q.t}. He has never got to two.`],
  west: [(q) => `The ${q.p}, for ${q.t}, is under ${q.at}, ${q.far}. The master put it there so as not to lose it. He lost it.`,
    (q) => `By ${q.at}, ${q.far}, is the ${q.p}, for ${q.t}. I have shut no door on it.`,
    (q) => `The ${q.who} of ${q.at}, ${q.far}, carries the ${q.p}, for ${q.t}. He was polite once. Wish him good morning.`],
  east: [(q) => `The ${q.p}, for ${q.t}, is asleep under ${q.at}, ${q.far}. Below, scratched: NOT UNDER THE BED. I LOOKED.`,
    (q) => `By ${q.at}, ${q.far}, is the ${q.p}, for ${q.t}. I left a cake with it. Below, scratched: NO CAKE.`,
    (q) => `The ${q.who} of ${q.at}, ${q.far}, keeps the ${q.p}, for ${q.t}. Go gently if you can. Below, scratched: OR QUICKLY.`],
};
export const cutBy = (civ, ring, q) => `${SIGNERS[civ].who}: “${CUT[civ][ring - 1]({ ...q, t: `${/^[AEIOU]/.test(q.t) ? 'an' : 'a'} ${q.t}` })}”`;

// what the second and third tools want is made with the tools of other peoples: with which
const MADE_WITH = { iron_fitting: 'trip_hammer', steel_plate: 'trip_hammer', steel_sheet: 'rolling_mill', glass: 'sand_kiln', prism_panel: 'prism_saw', tar: 'ash_retort', acid: 'ash_retort', obsidian_slab: 'wire_saw', board: 'shaving_horse', plank: 'sash_saw' };
// and whom each of the four sends you to for it (g)
const ASK = {
  north: { south: (g) => `For the ${g}, ask Dunya. I would, but we are not speaking.`, west: (g) => `For the ${g}, ask Nim. She will tell you it is dangerous. It is.` },
  south: { north: (g) => `For the ${g}, ask Eigil. Do not say who sent you.`, west: (g) => `For the ${g}, ask Nim. Do not read the label aloud.`, east: (g) => `For the ${g}, ask Yu, who will also give you lunch.` },
  west: { north: (g) => `For the ${g}, ask Eigil. He is kind, once you are past the feathers.`, south: (g) => `For the ${g}, ask Dunya. Be ready to hear a story.` },
  east: { north: (g) => `For the ${g}, ask Eigil. His people burned our grove. He did not.`, west: (g) => `For the ${g}, ask Nim. I have, every month. Perhaps she will answer you.` },
};
// for a tool of that people that costs this: [{ item, tool, civ, says }], one for each thing they do not make themselves. tools: TOOLS in factory.js
export function askFor(civ, cost, tools, nameOf) {
  return Object.keys(cost).filter((k) => MADE_WITH[k] && tools[MADE_WITH[k]].civ !== civ).map((item) => { const tool = MADE_WITH[item], to = tools[tool].civ; return { item, tool, civ: to, says: ASK[civ][to](nameOf(item)) }; });
}

// what the masters of the four capitals say: on seeing you (or being struck), as they shield themselves, as that is broken, both again, and as they fall. id: which of the garrison that is (cities.js)
export const MASTERS_SAY = {
  north: { id: 'marshal', who: 'The Marshal', says: ['You are not on the shift list.', 'Nobody leaves until I say so.', 'That valve. <em>He</em> fitted that valve.', 'Six-inch plate. He swore to me it had no weakness.', 'He swore it sitting down. He was smiling.', 'Every night, that knocking. Three, and a pause. Is he still…'] },
  south: { id: 'heliarch', who: 'The Heliarch', says: ['Sit. Begin. It has been so quiet.', 'And then?', 'No. That is not how it goes.', 'And then? And <em>then?</em>', 'She would have stopped there. She would have left me the morning.', 'Oh. So that is how it ends.'] },
  west: { id: 'keeper', who: 'The Gatekeeper', says: ['Nim? No. Put out that light, whoever you are.', 'Dark. Quickly. It sees by the lamps.', 'You do not know what you are letting in.', 'Seven doors. I held the lamp for her myself.', '<em>Good morning, Nim.</em> No. That was not me. That was not me.', 'Is it morning? Then tell her I have found my spectacles.'] },
  east: { id: 'elder', who: 'The Hollow Elder', says: ['We were told someone would come back. You are not her.', 'Drink. There was enough for four.', 'That was hers. We were keeping it warm.', 'She went up. We came in. The door was open on this side.', 'Somebody pounds a bowl at night. We do not know why it hurts.', 'Oh, that is lighter. Tell Yu it was very good soup.'] },
};
// the line a master (m) has come to, 0 to 4, or -1. Asked every frame; it remembers on m what has been said
export function lineOf(m) {
  if (!m.met) { if (!m.aggro && !(m.hp < m.maxHp)) return -1; m.met = true; return 0; }
  const was = !!m.wasShut; m.wasShut = !!m.locked;
  return was === m.wasShut ? -1 : m.locked ? m.locks * 2 - 1 : m.locks * 2;
}
