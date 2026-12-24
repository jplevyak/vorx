// ============================================================================
// Procedural Civilization-Tier Dungeons, Building Complexes & Mazes
// ============================================================================
import { abs, cos, floor, hypot, max, mix, PI, qAxis, round, sin } from '../engine/math.js';
import { cityAt } from './cities.js';
import { rawH as landH, WORLD_SEED } from './terrain.js';
import { RING_R } from './rings.js';
import { onPlace } from './places.js';
import { getSanctumForge } from '../game/sanctums.js';

// Deterministic lightweight PRNG for dungeon layout generation
function makeRng(seed) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Compute 24 deterministic rare Sanctum Complex sites (4 civs x 3 rings x 2 sites per ring)
// Placed on guaranteed dry, relatively flat land inside each civilization's cardinal wedge.
const CIV_ANGLES = {
  north: -PI * 0.5, // -Z
  south: PI * 0.5,  // +Z
  east: 0,          // +X
  west: PI,         // -X
};
// well inside each ring, clear of the seas at its edges
const RING_RADII = Object.fromEntries([1, 2, 3].map((k) => [k, [mix(RING_R[k - 1], RING_R[k], 0.25), mix(RING_R[k - 1], RING_R[k], 0.75)]]));

const SITES_IN = { 1: 4, 2: 6, 3: 8 }; // how many each people has in each ring
let cachedSites = null;

// how far the ground rises and falls over a site R metres about x, z
export function unevenness(x, z, R) {
  let lo = landH(x, z), hi = lo;
  for (let k = 0; k < 16; k++) { const a = k * PI / 8, r = k & 1 ? R : R * 0.55, y = landH(x + cos(a) * r, z + sin(a) * r); if (y < lo) lo = y; if (y > hi) hi = y; }
  return hi - lo;
}
export function getDungeonSites() {
  if (cachedSites) return cachedSites;
  const sites = [];
  const civs = ['west', 'east', 'north', 'south'];
  const rng = makeRng((WORLD_SEED * 7919) | 0);
  for (const civ of civs) {
    const baseAng = CIV_ANGLES[civ];
    for (let ring = 1; ring <= 3; ring++) {
      const [rMin, rMax] = RING_RADII[ring];
      const forge = getSanctumForge(civ, ring);
      const many = SITES_IN[ring];
      for (let idx = 0; idx < many; idx++) {
        let bestX = 0, bestZ = 0, bestY = 8, bestScore = -1e9;
        // Sample 32 candidates in this civ/ring sub-wedge to find dry, relatively flat ground
        const angOff = (((idx * 0.618 + 0.2) % 1) - 0.5) * 0.52, rLo = mix(rMin, rMax, idx / many), rHi = mix(rMin, rMax, (idx + 1) / many); // each has a strip of the ring to itself
        for (let t = 0; t < 32; t++) {
          const r = rLo + (rHi - rLo) * rng();
          const a = baseAng + angOff + (rng() - 0.5) * 0.12;
          const x = round(cos(a) * r);
          const z = round(sin(a) * r);
          const h = landH(x, z);
          if (h < 4.5 || h > 23.0) continue;
          const sl = max(
            abs(landH(x + 6, z) - landH(x - 6, z)),
            abs(landH(x, z + 6) - landH(x, z - 6)),
            abs(landH(x + 12, z) - landH(x - 12, z)),
            abs(landH(x, z + 12) - landH(x, z - 12)),
          );
          let score = 20 - sl * 2.5 - abs(h - 10.5) * 0.4;
          if (score > bestScore) score -= max(0, unevenness(x, z, (ring * 2 + 3) * 2.8) - 2) * 6; // no cliff through its walls
          if (score > bestScore) { bestScore = score; bestX = x; bestZ = z; bestY = h; }
        }
        // No dry ground there: look over the rest of that people's land in this ring, with draws of its own so the other sites stay put
        const rng2 = makeRng((WORLD_SEED * 104729 + sites.length * 7907) | 0);
        for (let t = 0; t < 1200 && bestScore < (t < 400 ? 8 : -1e8); t++) {
          if (t === 0 && bestScore > -1e8) break;
          const r = rMin + (rMax - rMin) * rng2(), a = baseAng + (rng2() - 0.5) * 1.3, x = round(cos(a) * r), z = round(sin(a) * r);
          const half = (ring + 1.5) * 4, hs = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([u, v]) => landH(x + u * half, z + v * half)), lo = Math.min(...hs), hi = max(...hs);
          if (lo < 3.5 || hi > 23 || sites.some((s) => hypot(s.x - x, s.z - z) < 120)) continue;
          const score = 20 - (hi - lo) * 1.6 - abs(hs[0] - 10.5) * 0.4;
          if (score > bestScore) { bestScore = score; bestX = x; bestZ = z; bestY = hs[0]; }
        }
        // Fallback if unlucky in wedge
        if (bestScore < -1e8) {
          const r = (rMin + rMax) * 0.5;
          bestX = round(cos(baseAng + angOff) * r);
          bestZ = round(sin(baseAng + angOff) * r);
          bestY = max(5.0, landH(bestX, bestZ));
        }
        sites.push({
          siteId: `${civ}_r${ring}_${idx}`,
          civ,
          ring,
          idx,
          x: bestX,
          y: bestY,
          z: bestZ,
          sanctumId: forge.id,
          name: forge.name,
          dungeonName: forge.dungeonName,
          icon: forge.icon,
          archetype: forge.archetype,
          mat: forge.mat,
          seed: forge.seed,
          gridN: ring === 1 ? 5 : ring === 2 ? 7 : 9,
          cellSize: 4.0,
        });
      }
    }
  }
  cachedSites = sites;
  return sites;
}

// In the second ring the parts of the peoples' tools (TOOLS in factory.js) lie in the middle room of every other complex, in a strongbox beside the forge
const PART2 = { east: 'part_gang', north: 'part_roller', south: 'part_disc', west: 'part_wire' };
// and in the third, in those whose master carries no part: a chart to that people's capital, and what is of use there. Eyes are lit with chips and wire,
// lamps with shards, and thorns part for the dew (conquest.js); the gates of the north ask for nothing but force
const FOR_CITY = { north: [['tungsten_plate', 2], ['iron_slug', 40], ['tonic_resin', 3]], south: [['optic_chip', 4], ['copper_wire', 12], ['prism_panel', 2]], west: [['mana_shard', 12], ['obsidian_slab', 4], ['void_alloy', 1]], east: [['spirit_dew', 6], ['laminate', 2], ['resin', 6]] };
export function dungeonChest(s) {
  if (s.ring === 3 ? !(s.idx % 2) : s.ring !== 2 || s.idx % 2) return null;
  const x = s.x + 4.3, z = s.z + 4.3;
  if (s.ring === 3) return (s.chest ||= { id: `dungeon:${s.siteId}`, name: s.name, x: s.x, z: s.z, ring: 3, goods: FOR_CITY[s.civ], chart: s.civ, box: { x, y: landH(x, z), z, yaw: PI * 0.75 } });
  return (s.chest ||= { id: `dungeon:${s.siteId}`, name: s.name, x: s.x, z: s.z, ring: 2, part: PART2[s.civ], box: { x, y: landH(x, z), z, yaw: PI * 0.75 } });
}
// In the third the master of every other complex carries the part, and gives it up when beaten. guard: who that is
const PART3 = { east: 'part_shuttle', north: 'part_ram', south: 'part_emitter', west: 'part_ember' };
const MASTERS = { east: 'planar_elder', north: 'fission_colossus', south: 'solaris_archon', west: 'abyssal_gatekeeper' };
export const heldPart = (s) => (s.ring === 3 && s.idx % 2 === 0 ? PART3[s.civ] : null);
export const partHolders = () => getDungeonSites().filter(heldPart).map((s) => ({ id: `guard:${s.siteId}`, name: s.name, x: s.x, z: s.z, ring: 3, part: heldPart(s), guard: MASTERS[s.civ] }));
export const allDungeonChests = () => getDungeonSites().map(dungeonChest).filter(Boolean);

export function findNearestDungeon(civ, ring, fromX = 0, fromZ = 0) {
  const sites = getDungeonSites().filter((s) => (!civ || s.civ === civ) && (!ring || s.ring === ring));
  let best = null, bestD = 1e9;
  for (const s of sites) {
    const d = hypot(s.x - fromX, s.z - fromZ);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function isInsideDungeon(x, z, pad = 3.0) {
  const sites = getDungeonSites();
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    const half = s.gridN * s.cellSize * 0.5 + pad;
    if (abs(x - s.x) < half && abs(z - s.z) < half) return true;
  }
  return onPlace(x, z, pad) || !!cityAt(x, z, pad); // nor where a harbour, a landmark or a capital stands
}

// Generate a deterministic maze + central sanctum chamber for any dungeon site overlapping this chunk
export function buildDungeonInChunk({
  X0, Z0, X1, Z1, dungeonWalls, dungeonPillars, sanctumForges, nodes, solitarySpawns, addBox,
}) {
  const sites = getDungeonSites();
  for (const site of sites) {
    // Only build the site in the chunk that owns its center (sites are <= 36m across, chunks are 64m)
    if (site.x < X0 || site.x >= X1 || site.z < Z0 || site.z >= Z1) continue;
    const N = site.gridN;
    const cs = site.cellSize; // 4m per maze cell
    const halfSpan = (N * cs) * 0.5;
    const ox = site.x - halfSpan;
    const oz = site.z - halfSpan;
    const mid = floor(N / 2);

    // each people builds in its own material: steel in the north, Solaris alloy in the south, obsidian in the west, heartwood in the east
    const wallMat = site.civ === 'north' || site.civ === 'south' ? 18 : 17;
    const wallSeed = site.civ === 'south' || site.civ === 'east' ? 0.88 : 0.42;

    // 1) Recursive backtracker maze on N x N grid (horizontal & vertical walls)
    const hWalls = Array.from({ length: N + 1 }, () => new Uint8Array(N).fill(1));
    const vWalls = Array.from({ length: N }, () => new Uint8Array(N + 1).fill(1));
    const vis = Array.from({ length: N }, () => new Uint8Array(N));
    const rng = makeRng((site.x * 73856093 ^ site.z * 19349663 ^ site.ring * 83492791) | 0);

    const stack = [[mid, 0]]; // Start carving from the south entrance so path to center is always guaranteed
    vis[0][mid] = 1;
    while (stack.length) {
      const [cx, cz] = stack[stack.length - 1];
      const dirs = [];
      if (cx > 0 && !vis[cz][cx - 1]) dirs.push([-1, 0]);
      if (cx < N - 1 && !vis[cz][cx + 1]) dirs.push([1, 0]);
      if (cz > 0 && !vis[cz - 1][cx]) dirs.push([0, -1]);
      if (cz < N - 1 && !vis[cz + 1][cx]) dirs.push([0, 1]);
      if (!dirs.length) { stack.pop(); continue; }
      const [dx, dz] = dirs[floor(rng() * dirs.length)];
      const nx = cx + dx, nz = cz + dz;
      if (dx === 1) vWalls[cz][cx + 1] = 0;
      else if (dx === -1) vWalls[cz][cx] = 0;
      else if (dz === 1) hWalls[cz + 1][cx] = 0;
      else if (dz === -1) hWalls[cz][cx] = 0;
      vis[nz][nx] = 1;
      stack.push([nx, nz]);
    }

    // Open entrance gate on perimeter (south side center) and clear central 3x3 (or 1x1 for R1) Sanctum Room
    hWalls[0][mid] = 0;
    const roomR = site.ring >= 2 ? 1 : 0;
    for (let rz = mid - roomR; rz <= mid + roomR; rz++) {
      for (let rx = mid - roomR; rx <= mid + roomR; rx++) {
        if (rx < mid + roomR) vWalls[rz][rx + 1] = 0;
        if (rz < mid + roomR) hWalls[rz + 1][rx] = 0;
      }
    }
    // Add 2 extra loops in Ring 2–3 complexes so combat movement inside has flanking paths
    for (let k = 0; k < site.ring + 1; k++) {
      const rx = 1 + floor(rng() * max(1, N - 2));
      const rz = 1 + floor(rng() * max(1, N - 2));
      if (rng() < 0.5) hWalls[rz][rx] = 0; else vWalls[rz][rx] = 0;
    }

    // Helper to place a wall segment adapted to local terrain height + solid box collider
    const qX = qAxis(0, 1, 0, 0);
    const qZ = qAxis(0, 1, 0, PI * 0.5);
    const pushWall = (wx, wz, isVert) => {
      const wy = landH(wx, wz) - 0.55;
      const q = isVert ? qZ : qX;
      dungeonWalls.push(wx, wy, wz, 1.0, q[0], q[1], q[2], q[3], wallMat, wallSeed, 1, 0);
      if (isVert) addBox(wx - 0.34, wy, wz - 2.0, wx + 0.34, wy + 3.4, wz + 2.0);
      else addBox(wx - 2.0, wy, wz - 0.34, wx + 2.0, wy + 3.4, wz + 0.34);
    };

    for (let rz = 0; rz <= N; rz++) {
      for (let rx = 0; rx < N; rx++) {
        if (!hWalls[rz][rx]) continue;
        pushWall(ox + (rx + 0.5) * cs, oz + rz * cs, false);
      }
    }
    for (let rz = 0; rz < N; rz++) {
      for (let rx = 0; rx <= N; rx++) {
        if (!vWalls[rz][rx]) continue;
        pushWall(ox + rx * cs, oz + (rz + 0.5) * cs, true);
      }
    }

    // 2) Corner & Entrance Pillars (tall glowing beacons so the complex is recognizable from afar)
    const corners = [
      [ox, oz], [ox + N * cs, oz], [ox, oz + N * cs], [ox + N * cs, oz + N * cs],
      [ox + mid * cs, oz], [ox + (mid + 1) * cs, oz], // flanking the entrance gate
    ];
    for (const [px, pz] of corners) {
      const py = landH(px, pz) - 0.4;
      dungeonPillars.push(px, py, pz, 1.35, qX[0], qX[1], qX[2], qX[3], wallMat, wallSeed, 1, 0);
    }

    // 3) Centerpiece Fixed Sanctum Forge (uncraftable creation object!)
    const fx = ox + (mid + 0.5) * cs;
    const fz = oz + (mid + 0.5) * cs;
    const fy = landH(fx, fz);
    const arch = site.archetype | 0;
    const instIdx = sanctumForges[arch].length / 12;
    sanctumForges[arch].push(fx, fy - 0.05, fz, 1.15, qX[0], qX[1], qX[2], qX[3], site.mat, site.seed, 1, 0);
    addBox(fx - 1.1, fy - 0.2, fz - 1.1, fx + 1.1, fy + 1.5, fz + 1.1);
    nodes.push({
      id: `sf:${site.siteId}`,
      siteId: site.siteId,
      sanctumId: site.sanctumId,
      civ: site.civ,
      ring: site.ring,
      archetype: arch,
      name: `${site.icon} ${site.name}`,
      dungeonName: site.dungeonName,
      type: 'sanctum_forge',
      x: fx, y: fy + 1.0, z: fz,
      r: 2.2, h: 2.2, hp: 99999, maxHp: 99999,
      drops: {}, bufKind: 'sanctumForges', variant: arch, instIdx,
      sphRefs: [], capRefs: [], dead: false,
    });

    // 4) Sanctum Guardians (1–2 elite defenders stationed in the complex)
    const guardPool = {
      west:  ['cinder_imp', 'obsidian_golem', 'abyssal_gatekeeper'],
      east:  ['briar_brute', 'briar_warden', 'planar_elder'],
      north: ['scrap_jack', 'siege_walker', 'fission_colossus'],
      south: ['scout_skimmer', 'prism_sentinel', 'solaris_archon'],
    };
    const gId = guardPool[site.civ]?.[site.ring - 1] || 'scrap_jack';
    solitarySpawns.push({
      id: `sg:${site.siteId}:0`,
      mobId: gId,
      x: fx + 3.0, z: fz - 2.5,
      ring: site.ring,
      part: heldPart(site),
      spawned: false,
    });
    if (site.ring >= 2) {
      const gSub = guardPool[site.civ]?.[0] || 'scrap_jack';
      solitarySpawns.push({
        id: `sg:${site.siteId}:1`,
        mobId: gSub,
        x: fx - 3.5, z: fz + 3.0,
        ring: site.ring,
        spawned: false,
      });
    }
    // and in the third, more of its people about the maze
    if (site.ring === 3) HALLS[site.civ].forEach((mobId, k) => { const [u, v] = [[-3, -3], [3, -2], [-2, 3]][k]; solitarySpawns.push({ id: `sg:${site.siteId}:${k + 2}`, mobId, x: fx + u * cs, z: fz + v * cs, ring: 3, spawned: false }); });
  }
}
const HALLS = { north: ['fission_husk', 'arc_welder', 'mortar_crab'], south: ['glass_mantis', 'corona_drone', 'aegis_drone'], west: ['grave_caller', 'void_reaver', 'hex_lantern'], east: ['burst_pod', 'choir_bloom', 'bramble_lynx'] };
