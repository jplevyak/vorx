# Worx

A first-person procedural survival, base-building, and factory automation game built in **pure WebGPU** (no external 3D engine), inspired by *Valheim*, *Satisfactory*, *The Planet Crafter*, and *Astroneer*.

All game state persists client-side in browser **IndexedDB** with JSON export/import. Three worlds are kept side by side; the pause menu switches between them, saving the one you leave.

**Play online:** https://plevyak.com/worx/ (auto-deployed from `main` via GitHub Pages)

## Quick Start

Requires a WebGPU-capable browser (Chrome, Edge, or recent Safari/Firefox with WebGPU enabled) and Node.js 18+.

```bash
npm install
npm run dev        # local dev server at http://127.0.0.1:8080/
npm run build      # single-file production bundle -> dist/index.html
```

## Controls

| Input | Action |
|---|---|
| `W A S D` / `Space` / `Shift` | Move / Jump (or swim up) / Sprint |
| `1–9` / Scroll | Select hotbar slot (`4` = Build Hammer) |
| `LMB` / `F` | Harvest, hunt, eat, place building, or anchor/connect belt |
| `RMB` / `B` (hold) | Block what is in front of you, for stamina: shields best, weapons half. Raise it just before a blow lands to parry, and the attacker reels |
| `E` at an Obsidian Scrying Mirror | See a place you have been to, live; 20 Mana, then 4 a second. Any step or blow ends it |
| `E` at a Dew Scrying Dish | Pour 2 Spirit Dew: for 5 minutes the map shows nests, herds, prowlers and tonight's raid |
| `V` with Enhancement Goggles on | On, 3× nearer, off. They see in the dark and show health and weaknesses; a Photonic Cell lasts 25 s |
| `LMB` / `E` with a glass | Raise or lower the Looking Tube (3×) or Spyglass (6×) / Mark the landmark you see on your map |
| `E` at a horse, great elk or camel / `Y` | Offer the fruit or berries in hand (three win a wild one over: stand still and let it come), ride, get down / Whistle for it. Horses are fastest; elk (North, East) take four helpings, climb steep hills and snow, and toss what is before them; camels (South) hardly tire or thirst and like sand. Riding: `W S` go where you look, `A D` turn, `Shift` gallop, `Space` jump. While you block, strike or shoot it keeps its line, so you can fight to the side; at a gallop it knocks down what is before it |
| `E` at a Motorbike | Ride: `W S` throttle and brake, it goes where you look, `A D` turn, `Shift` full throttle. Burns Coal or Charcoal from your pack; enemies hear it from twice as far, and are hurt if you run into them |
| `E` at a Hovercar | Ride, steered as the Motorbike is, over land and water up to 8 m deep. Charges beside a live power line, in the sun, or from Photonic Cells in your pack; slow in storms, and will not climb steep ground |
| `E` at an Obsidian Strider | Ride, steered the same way, up any cliff and through rivers up to 3 m deep. It walks on your Mana, and crawls without |
| `E` at a Flying Carpet | Fly: it goes where you look, up and down too. `Space` (Jump) rises, `C` (Dodge) sinks, `E` lands. Spirit Dew keeps it up; rain grounds it |
| `C` | Dodge the way you are moving, or back; heavy armour makes it shorter. Heavy weapons stagger enemies soonest |
| `E` | Open machine config, Storage Crate, or Tier-2 Workbench; pick fruit; plant the fruit or nut in hand |
| `Tab` / `I` / `J` | Inventory & Augments / Lore Codex |
| `` ` `` / `F1` | Developer Console (`creative`, `tp`, `give`, `capstones`, `fly`, …) |
| `G` / `Z C` / `R` (`Shift+R`) | Build mode (`SNAP`/`GRID`/`FREE`) / Cycle piece / Rotate `90°` (`15°`) |
| `- =` / `V + Arrows` / `X` (`RMB`) | Elevation / Lock & nudge hologram / Dismantle (or cancel belt); `X` twice on a trained animal lets it go |
| `1–8` / `X` with the map open | Mark the place where you stand, or change the mark there / Take off the mark you stand by |
| `N` / `M` / `[ ]` / `H` | Minimap / World map / Adjust time of day / Perf HUD |

## Architecture

- `src/shaders/wgsl.js` — Custom WGSL compute/render shaders (voxel terrain density, triplanar PBR, ocean swell & underwater rays, animated fauna, Fresnel build hologram, power cables, conveyor chevrons, bloom & ACES post).
- `src/world/` — Deterministic seeded macro-terrain (`terrain.js`), Surface Nets chunking & biome fauna/flora (`world.js`), the flowers of each region, tier and sub-biome (`flowers.js`), fruit and nut trees (`fruits.js`, `fruitMeshes.js`) and the orchards you plant (`planting.js`), drifting insect swarms, butterflies & fireflies (`insects.js`), flocks that land to walk and feed, and fly up when you come close (`flocks.js`), crates washed up on the beaches with junk, the odd useful thing and pieces of a map (`flotsam.js`), wrecked ships off the beaches (`wrecks.js`), sea caves (`caves.js`), wolves, hounds, stags and hulks, beetles, wasps, scorpions and spiders, goblins, rootlings, golems, briars and imps, walkers, striders and drones, serpents, dragons, the griffin and the chimera, the four guardians and the six nests, each on a skeleton the shader moves (`creatures.js`), huts, raft and furniture of logs, boards, rope and thatch (`carpentry.js`), the same in stone, steel, alloy, obsidian and heartwood (`masonry.js`), machines, ruins and forges (`machines.js`), all from a few shared shapes (`shapes.js`), and procedural meshes (`meshes.js`).
- `src/game/` — Player vitals/inventory (`player.js`), items & Tier-1/Tier-2 recipes (`items.js`), modular buildings, machine IN/OUT ports, spline belts & power graph (`buildings.js`), and chunk-independent factory simulation (`factory.js`).
- `src/engine/` & `src/ui/` — Math, quality tiers, procedural Web Audio SFX, IndexedDB persistence, and HUD/modals.

- `src/game/moth.js` — The Gloom Moth, a giant night hunter of the western forests: it circles, shrieks, dives, and is drawn to fires and light orbs.

## Roadmap

- [x] **Milestone 1 — WebGPU Core & HUD**: Pure WebGPU renderer, chunk streamer, ocean/underwater rendering, first-person HP/Stamina/Mana HUD, hotbar, minimap, and solid collision.
- [x] **Milestone 2 — Procedural World & Biomes**: Seeded oceans, islands, and continents across 5 regions (Coral Shallows, Coastal Beach, Temperate Forest, Alpine Highlands, Mystic Crystal Grove), varied pines/oaks/crystals, and dynamic day–night cycle with starry skies.
- [x] **Milestone 3 — Survival, Gathering & Persistence**: Raycast harvesting, 27-slot inventory, hand-crafting, held Torch & Mana Focus lighting, procedural SFX, and IndexedDB auto-save with JSON export/import.
- [x] **Milestone 4 — Base Building & Biome Fauna**: Modular structures with `SNAP`/`GRID`/`FREE` modes, hologram lock & nudge, OBB/ramp collision, Mana Lanterns, and huntable land & ocean fauna (rabbits, deer, shore crabs, snow hares, wolves, snow leopards, jellyfish, turtles, fish).
- [x] **Milestone 5 — Factory Automation, Power & Logistics**: Wind Generators, Power Poles with auto-connecting sagging catenary power lines and connected grid simulation, Auto-Miners, Smelters, Constructors, Storage Crates, color-coded IN/OUT machine ports, rubberband spline conveyor belts with live moving cargo, and Tier-2 Workbench forging & permanent upgrades.
- [x] **Milestone 6 — Exploration, Combat/Magic & Polish**:
  - Three craftable boats — **Log Raft** (`⛵`), nimble **Outrigger Canoe** (`🛶`), fast and steady **Longship** (`🚢`) — that heave, pitch, roll and heel on the wind-driven sea, with a wind gauge, 4-level sails, and rowing; **Mana Glider** (`🪂`) for highland gliding.
  - Active Mana spells (**Arcane Bolt**, **Light Orb**, **Harvest Pulse**), territorial predators (Timber Wolves & Snow Leopards), underwater breath bar (`O₂`), and safe shore respawn.
  - **Research Hub** (`📡`) 4-tier progression terminal, **Conveyor Splitter** (`🔀`) round-robin routing, **Mana Spire** (`🔮`), and expanded procedural Web Audio SFX.
- [x] **Milestone 7 — Developer Console & Creative Mode**: In-game console (`` ` `` / `F1`) with history, autocomplete, `creative` mode, `tp`/`fly`/`noclip`/`give`/`capstones`, and live telemetry overlay.
- [x] **Milestone 8 — NSEW Cardinal World & Lore Codex**: Radial rings (`0–3`), 4 fallen civilizations (North, South, East, West) with diagonal War-Zone margins, procedural ruin landmarks (`[E]` Scan Ancient Archive), 16-entry Lore Codex (`J`), and cardinal World Map overlays.
- [x] **Milestone 9 — Tech vs. Magic Resonance & Progressive UI**: Live Tech/Magic interference engine & HUD meter, rich item/build mouseover tooltips, search/axis filters, quick-stack, and Tech/Magic loadout presets.
- [x] **Milestone 10 — 7-Layer Augment Stack & Rare Synergies**: Obscure oddity drops, 15 rare-combo augments across 7 layers (Weapon Socket, Ring, Piercing, Tattoo, Implant, Blessing, Relic), 4 named synergies, and Faraday Shield Walls (`🛡`).
- [x] **Milestone 11 — North (Iron Dominion — Heavy Industry)**: Coal/steel/uranium chain, Heavy Greatsword, Autocannon, Fission Reactor (`☢️`), Gun Emplacement (`🎯`), drivable Armored Tank (`🚜`), and **Orbital Booster** (`🚀`) capstone.
- [x] **Milestone 12 — South (Solaris Lattice — Precision High-Tech)**: Silicon/optic chips, Laser Rifle, daylight- and cloud-scaled Solar Array (`☀️`), autonomous Drone Hub (`🛸`), and **Star-Drive Core** (`🌌`) capstone.
- [x] **Milestone 13 — West & East (Magic Axis)**: Alchemical Alembic (`⚗️`) & potions, Bind Ash-Imp / Verdant Mend / Mind Sight spells, **Planetary Gate** (`🌀`) fast travel, Spirit Sanctuary (`🌳`), and **Planar Altar** (`✨`) capstone.
- [x] **Milestone 14 — Dual Endgame Convergence & Victory**: Combine North + South capstones to launch the **Interstellar Starship**, or West + East capstones to cross the **Interplanar Gate**, with Victory & Ascension epilogue and New-Planet seed reset.
- [x] **Damage Types & Resistances**: 13 types in four groups — physical (slash, blunt, pierce, ballistic), elemental (fire, ice, electric), mystic (arcane, holy, dark) and affliction (poison, bleed, acid). Creatures resist by family with their own exceptions, enemies strike with types of their own, and armor, rings, meals and potions protect against particular ones (`src/game/damage.js`)
- [x] **Status Effects**: fire burns, ice slows, lightning stuns, poison and bleeding go on hurting (poison also stops healing), and acid leaves its victim taking 20% more damage. They work on you, on enemies and on wildlife; medicines and some food cure them, and water puts out a fire (`src/game/status.js`)
- [x] **Rivalries & the Leopard's Ambush**: enemies have sides (the four civilizations, goblins, the hive, wolves, serpents, dragons and other beasts), and rivals brought into one fight turn on each other; the loot is all yours only if at least 40% of the hurt was. Snow leopards live alone, away from the packs: one steals up behind you, stands still while you look at it, growls, springs once and runs.
- [x] **Ways of Hunting**: packs (wolves, lions, Rivet-Hounds, Bramble-Lynxes, Ash-Hounds, Scout-Skimmers) stand round you while one or two dart in, and run once their leader or half of them has fallen; guards (Heavy Loader, Prism Sentinel, Obsidian Golem, Briar-Warden) notice you late, keep to a post and mend there; stalkers (Ash-Stalker, Glass Mantis) come up behind you; Sand Vipers, Moss Adders and Mortar-Crabs lie buried; swarms of 6 to 10 (Seedlings, Drone-Wasps, Imp-Sparks, Scrap-Mites) pour out of nests at once, and are scattered by fire and torchlight, cold or a shock; skirmishers (Sniper-Node, Hex-Lantern, Spore-Spitter, Arc-Welder, Goblin Slinger) keep off and run when rushed, but tire; the territorial (Crag Griffin, Mirror-Strider, Cinder-Cobra, Moss-Stag) warn you before they charge; roamers (Siege-Walker, Scrap-Hulk, Dread Scorpion, Void-Reaver, Giant Basilisk, Ash-Wing Wyvern) walk their country.
- [x] **Wolves & Great Cats of Every Country**: timber, arctic, red, cinder, brindled and giant dire wolves; snow leopards, leopards, black panthers, clouded leopards, tigers and prides of lions, each with its own coat, size and strength, wild or trained.
- [x] **The Four Who Signed**: Eigil, Dunya, Nim and Yu, one of each people, left five pages each. Ruins give them up in order wherever one looks, the last lies in the capital, and each ending finishes two of the stories. A note in the margin of each page tells where something hard to come by is found, and what is cut into the quays and forges is in their hands; the codex keeps those, told from where you stand, and says which of the four to ask for what a tool wants from other lands ; the masters of the capitals have their own words for it as they fight (`src/game/lore.js`)
- [x] **Shores**: the starting islands, and the island chains in the sea lanes, have soft beaches with shallows before them, low rocky ledges, and headlands that fall sheer into deep water, on low cays, hills and a few peaks (`src/world/shores.js`). Mana crystals stand in the open on some headlands, where no sea cave holds them. A world begun before them keeps the islands it had: `vorxShores` in the browser and `shores` in a save say which
- [x] **Danger Grows With Distance**: wolf packs, nests, lone roamers and great cats are few where you first come ashore, more across the first ring, and thickest in the third; there are more in the war zones (`MENACE` in `src/game/encounters.js`). Nothing in the first ring has to come from an enemy: in the South, a few crystals (Quartz-Grown Solaris Relays) hold a photonic chip
- [x] **Trained Animals**: wear a timber wolf or snow leopard down to half its health, then offer it raw meat (`E`) until it is yours. Keep up to 3; they follow you or guard a place, fight what comes for you, defend a base in raids, grow stronger with each kill, and need feeding. What they bite often turns on them. One that goes down is up again at dawn; `X` twice lets one go (`src/game/pets.js`)
- [x] **Glowing Chests**: what falls more than 15 m from you, to your arrows, turrets or animals, leaves its loot in a glowing chest where it fell. Open it (`E`) within a day, or it fades (`src/game/loot.js`)
- [x] **Distilling**: the Alembic draws Clear Spirit from berries and an essence from each region's food plant, over a wood fire, and brews them into draughts against fire, ice, electricity and poison and a healing cordial
- [x] **Rigs**: each boat has a sail of its own that likes a wind of its own. The raft's square sail runs before the wind, and drifts sideways across it; the outrigger's crab claw is fastest across it and points well up; the longship runs, the clipper likes it behind and to one side, and the foilship's wing sails point closest of all (`rig` in `src/game/boats.js`)
- [x] **Met at Sea**: every four minutes or so under way, something lies ahead: wreckage to hook from the deck, an abandoned ship to board and search, a squall to go round or ride, and from the second ring outwards a raiding boat that gives chase (`src/game/seafare.js`)
- [x] **Outposts of the North**: twenty-four pumping stations and rail forts on the emptiest ground of the third ring, each with a few guards, one job, a strongbox of raw goods and a chart to the next. One that is taken stays taken, and is a bed. Every three weaken Ironhold by a step, up to four: a map of its wards, slower works, fewer guards, an open gate
- [x] **Touch Controls**: on a phone or tablet, a stick under the left thumb, looking about with the right, and buttons for Use, Act and Jump, with more that come up when they are wanted. A long press in the pack is a right click, Throw Away there takes two taps on a thing, and with Info on a tap on a thing, a recipe or a piece tells about it and does nothing else. The big map has zoom buttons (`+` and `-` on a keyboard) (`src/ui/touch.js`)
- [x] **Clearing Belts**: something the next machine will not have holds up a belt. Take Items in the panel of a belt or a splitter puts all that is on it in the pack (`src/game/factory.js`)
- [x] **Any Way First**: frond and hide armor from the starting islands takes a treatment made there: latex from papaya trees against electricity (south), shell lime against fire (west), coconut wax against poison (east) or bone plates (north). Better armor can be paid for in the goods of more than one land (`alt` in `src/game/augments.js`, `src/game/coats.js`)
- [x] **The Long Way Round**: the tools of the outer rings are meant to be built with goods from the other lands, but each can also be built from its own land alone, at a high price: a stand-in made in three machines, and rare finds (`alt` in `src/game/buildings.js`). Lore stones and a castaway's papers tell of the old trade
- [x] **Enemies of the Outer Rings**: from the second ring on the nests send out Arc-Welders and Mortar-Crabs (north), Glass Mantises (south), Hex-Lanterns (west) and Bramble-Lynxes (east), and in the third Fission Husks, Corona Drones, Void-Reavers and Choir-Blooms (`later` in `src/game/encounters.js`)
- [x] **Weapon Oils**: the same fire, frost and venom essences, brewed with fibre, make oils for whatever you strike with in the hand. For 3 minutes each blow does 30% more as fire, ice or poison, and burns, slows or poisons (`src/game/oils.js`)
- [x] **Night Raids**: away from the home islands, enemies seen gathering at dusk may come for your base that night. Fight them if you are near; if you are away, asleep or dead, your walls, powered turrets and drones, and campfires decide it, and you hear how it went. A raid on the base you sleep in wakes you as it arrives; press `E` at the bed again to sleep through. In the first ring your first base has three quiet nights, and one of fewer than 25 pieces draws only two common raiders. Walls that shut all round, with cliffs, rocks or deep water for a side if you like, hold raiders outside; through a gap or an open door they do twice the harm (`src/game/enclosure.js`). A raid can break only a few pieces of structure, never machines or crates, and **Enemies harm buildings** turns raids off (`src/game/raids.js`)
- [x] **Beds to Wake In**: the last 3 beds you used are remembered. After dying you wake at the next dawn in the newest one that still stands and has no fire by it, or else on the starting shore (`src/game/beds.js`)
- [x] **Life in the Sea**: shells to collect (`E`), most of them under water, and crabs and lobsters to take from the seabed and cook. Fusiliers, moorish idols, butterflyfish and tuna are caught as before. Reef sharks and barracudas leave you alone until you strike or crowd them, then fight back; a rare great white, never found among the home islands, needs no excuse. Leaving the water shakes them off (`src/game/sharks.js`, `src/world/shoal.js`). Moray eels lie in holes under stones, gape at you before they bite, and pull back in when hurt; octopuses take the colour of the seabed, and like cuttlefish they shoot off behind a cloud of ink unless you come slowly. Both are good to eat, and their ink makes a tattoo that saves breath (`src/game/reeflife.js`)
- [x] **Buildings Under Attack**: walls, doors and pillars stop enemies and predators, and structures stop their shots. Enemies already after you break what is in their way; each material resists some types of damage and fears others. Look at a damaged piece with the hammer and press `E` to repair it, or build in Heartwood, which mends itself. Machines and crates cannot be broken, and **Enemies harm buildings** in the menu turns it all off (`src/game/siege.js`)
- [x] **A First Hour That Teaches**: nine goals, one at a time, from the first axe to a ruin in another land, with the diary of Wren, a chart-maker cast away before you: each goal done frees the next page. Only in worlds begun since; **Goals** in the menu turns them off (`src/game/goals.js`)

### Still to come

Most worth doing first:

- [x] **A Proper Ending**: a scene for each way out: the launch seen from the ground and then from past the moon, and the arch opening with somebody standing in it. Each ends in a choice, to go on to a new world or to go home
- [x] **Someone Alive to Meet**: Wren, who wrote the diary, lies at the first harbour you reach in a patched boat and moves on every three days. They swap the goods of the four lands, and carry the old cargo list, which can be finished and signed
- [ ] **A Full Playthrough**: from the first beach to an ending, noting where it is dull, confusing or unfair, to set the balance and the pace

Smaller gaps:

- [ ] **Difficulty**: a peaceful mode and a harder one
- [ ] **Controls**: gamepad support, and keys that can be changed
- [ ] **Offline Play**: install it on a phone as an app, and play without a connection
- [ ] **Fishing With a Rod**: a rod and line, beside catching fish by hand
- [ ] **Photo Mode**: hide the display and move the camera freely

Not planned: multiplayer. Saves, enemies, machines and changes to the world would all have to be reworked, for a game that works well alone.

## License

MIT — built on the pure WebGPU rendering and shader foundation of [abyssal-garden](https://github.com/maksymiliandendura/abyssal-garden) (see [LICENSE](LICENSE)).
