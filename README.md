# Vorx

A first-person procedural survival, base-building, and factory automation game built in **pure WebGPU** (no external 3D engine), inspired by *Valheim*, *Satisfactory*, *The Planet Crafter*, and *Astroneer*.

All game state persists client-side in browser **IndexedDB** with JSON export/import.

**Play online:** https://jplevyak.github.io/vorx/ (auto-deployed from `main` via GitHub Pages)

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
| `E` | Open machine config, Storage Crate, or Tier-2 Workbench |
| `Tab` / `I` | Inventory & hand-crafting |
| `G` / `Z C` / `R` (`Shift+R`) | Build mode (`SNAP`/`GRID`/`FREE`) / Cycle piece / Rotate `90°` (`15°`) |
| `- =` / `V + Arrows` / `X` (`RMB`) | Elevation / Lock & nudge hologram / Dismantle (or cancel belt) |
| `N` / `M` / `[ ]` / `H` | Minimap / World map / Adjust time of day / Perf HUD |

## Architecture

- `src/shaders/wgsl.js` — Custom WGSL compute/render shaders (voxel terrain density, triplanar PBR, ocean swell & underwater rays, animated fauna, Fresnel build hologram, power cables, conveyor chevrons, bloom & ACES post).
- `src/world/` — Deterministic seeded macro-terrain (`terrain.js`), Surface Nets chunking & biome fauna/flora (`world.js`), and procedural meshes (`meshes.js`).
- `src/game/` — Player vitals/inventory (`player.js`), items & Tier-1/Tier-2 recipes (`items.js`), modular buildings, machine IN/OUT ports, spline belts & power graph (`buildings.js`), and chunk-independent factory simulation (`factory.js`).
- `src/engine/` & `src/ui/` — Math, quality tiers, procedural Web Audio SFX, IndexedDB persistence, and HUD/modals.

## Roadmap

- [x] **Milestone 1 — WebGPU Core & HUD**: Pure WebGPU renderer, chunk streamer, ocean/underwater rendering, first-person HP/Stamina/Mana HUD, hotbar, minimap, and solid collision.
- [x] **Milestone 2 — Procedural World & Biomes**: Seeded oceans, islands, and continents across 5 regions (Coral Shallows, Coastal Beach, Temperate Forest, Alpine Highlands, Mystic Crystal Grove), varied pines/oaks/crystals, and dynamic day–night cycle with starry skies.
- [x] **Milestone 3 — Survival, Gathering & Persistence**: Raycast harvesting, 27-slot inventory, hand-crafting, held Torch & Mana Focus lighting, procedural SFX, and IndexedDB auto-save with JSON export/import.
- [x] **Milestone 4 — Base Building & Biome Fauna**: Modular structures with `SNAP`/`GRID`/`FREE` modes, hologram lock & nudge, OBB/ramp collision, Mana Lanterns, and huntable land & ocean fauna (rabbits, deer, shore crabs, snow hares, wolves, snow leopards, jellyfish, turtles, fish).
- [x] **Milestone 5 — Factory Automation, Power & Logistics**: Wind Generators, Power Poles with auto-connecting sagging catenary power lines and connected grid simulation, Auto-Miners, Smelters, Constructors, Storage Crates, color-coded IN/OUT machine ports, rubberband spline conveyor belts with live moving cargo, and Tier-2 Workbench forging & permanent upgrades.
- [x] **Milestone 6 — Exploration, Combat/Magic & Polish**:
  - Craftable **Sailing Raft** (`⛵`) for ocean traversal and **Mana Glider** (`🪂`) for highland gliding.
  - Active Mana spells (**Arcane Bolt**, **Light Orb**, **Harvest Pulse**), territorial predators (Timber Wolves & Snow Leopards), underwater breath bar (`O₂`), and safe shore respawn.
  - **Research Hub** (`📡`) 4-tier progression terminal, **Conveyor Splitter** (`🔀`) round-robin routing, and expanded procedural Web Audio SFX.

## License

MIT — built on the pure WebGPU rendering and shader foundation of [abyssal-garden](https://github.com/maksymiliandendura/abyssal-garden) (see [LICENSE](LICENSE)).
