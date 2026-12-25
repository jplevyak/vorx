// ============================================================================
// deterministic world seed, macro-terrain (oceans, islands, continents) & biomes
// The only place the height of the land is worked out. The GPU, which makes the rock (W_DENS),
// is given it for each column of a chunk by groundMap() in water.js.
// ============================================================================
import { keep } from '../engine/quality.js';
import { clamp, floor, hypot, max, min, mix, pow, sstep } from '../engine/math.js';
import { levelLand } from './cities.js';
import { relief } from './relief.js';
import { chainH, islandH } from './shores.js';
import { carveLand } from './water.js';
import { ARCHIPELAGO_R, INNER_R, RING_R, ringMid, ringOf } from './rings.js';

export const FIRST_SEED = 20261207; // the world everybody begins in
// what a world is made like: 0 as they first were, 1 with beaches and headlands (shores.js), 2 with its capitals where its own land is fit for them (seat in cities.js) and the north's old road (roads.js), 3 with the south's, 4 with the west's, 5 with the east's
export const NEWEST = 5, kindOf = (v) => (+v >= 2 ? Math.min(NEWEST, Math.floor(+v)) : v && v !== '0' ? 1 : 0);
let seed = (typeof self !== 'undefined' && self.__WORX_SEED) ? (self.__WORX_SEED >>> 0) : FIRST_SEED;
let shores = (typeof self !== 'undefined' && self.__WORX_SHORES !== undefined) ? self.__WORX_SHORES : NEWEST;
if (!(typeof self !== 'undefined' && self.__WORX_SEED)) {
  try {
    const s = parseInt(localStorage.vorxSeed, 10);
    if (Number.isFinite(s) && s > 0) { seed = s >>> 0; shores = kindOf(localStorage.vorxShores); } // a world begun before there was a choice has the old ones
    else beginWorld(seed);
  } catch {}
}

export const WORLD_SEED = seed >>> 0;
export const SHORES = shores; // what this one is made like (kindOf)
// which world to make the next time the page loads
export function beginWorld(s = (Math.random() * 0x7fffffff) | 1, kind = NEWEST) { keep('vorxSeed', s >>> 0); keep('vorxShores', kind); }

// 2D hash (returns 0..1)
export function hash2u(ix, iz, s = 0) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul((WORLD_SEED + s) | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function vn2(x, z, s = 0) {
  const ix = floor(x), iz = floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  const a = mix(hash2u(ix, iz, s), hash2u(ix + 1, iz, s), fx);
  const b = mix(hash2u(ix, iz + 1, s), hash2u(ix + 1, iz + 1, s), fx);
  return mix(a, b, fz);
}

export function fbm2(x, z, oct = 4, s = 0) {
  let a = 0.5, sum = 0, qx = x, qz = z;
  for (let i = 0; i < oct; i++) {
    sum += a * vn2(qx, qz, s + i * 19);
    qx = qx * 2.03 + 17.1;
    qz = qz * 2.03 + 31.7;
    a *= 0.5;
  }
  return sum / (1 - 2 * a);
}

// Macro-terrain height (metres, 0 = sea level, -44 = deep ocean floor, up to +38 = highland peaks).
// Combines:
//  1) Continental shelf noise (~800 m wavelength) -> large multi-chunk landmasses & open oceans
//  2) Archipelago / island noise (~240 m wavelength) -> scattered islands in the ocean
//  3) Rolling hills + ridged highland mountains on inland continents
//  4) A gentle coastal starter landmass near (0, 0) so spawn is always scenic dry shore facing ocean + nearby islands
export const isStarterZone = (x, z) => hypot(x, z) < ARCHIPELAGO_R;

// Where the continents lie: the metres in from the sea lanes that part them (below 0: in a lane; thousands below: the middle of one, always open water). One continent to each of the eight
// compass points in every ring; a winding lane runs outward between each pair, and a belt of sea lies along each ring's edge
const LANE_S = 0.382683, LANE_C = 0.92388; // of 22.5 degrees
const LF = [0, 0, 0, 0, 0]; // set by inlandOf: how far along the nearest lane, how far to its side, which lane it is (0..7); then which of the eight ways the continent lies, and its ring
const warpX = (x, z, k) => (fbm2(x * 0.00022, z * 0.00022, 2, 1201) - 0.5) * 2 * k, warpZ = (x, z, k) => (fbm2(x * 0.00022 + 9.1, z * 0.00022 + 4.7, 2, 1229) - 0.5) * 2 * k;
export function inlandOf(x, z, r) {
  const k = min(r * 0.16, 1500), mx = x + warpX(x, z, k), mz = z + warpZ(x, z, k);
  const ax = Math.abs(mx), az = Math.abs(mz), m = hypot(mx, mz);
  LF[0] = max(ax, az) * LANE_C + min(ax, az) * LANE_S; LF[1] = max(ax, az) * LANE_S - min(ax, az) * LANE_C; LF[2] = (mx > 0 ? 1 : 0) + (mz > 0 ? 2 : 0) + (ax > az ? 4 : 0);
  LF[3] = (Math.round(Math.atan2(mz, mx) / (Math.PI / 4)) + 8) % 8; LF[4] = max(1, ringOf(m));
  const mid = Math.abs(LF[1]), lane = mid - clamp(r * 0.1, 160, 750) - max(0, 150 - mid) * 40;
  return min(lane, min(m - ARCHIPELAGO_R - 150, min(Math.abs(m - RING_R[1]) - 500, min(Math.abs(m - RING_R[2]) - 700, RING_R[3] - 500 - m))));
}

// Island chains in the sea lanes: five islands and then a gap, first to one side of a lane and then the other, never in the middle of it
export const ISLE_STEP = 360, CHAIN = 7; // metres from island to island; steps from the start of a chain to the start of the next
const ISLE_LO = 7, ISLE_HI = 74, ISLE = [0, 0, 0];
// island s of a lane: how far along it, how far to its side, its radius; or null in a gap
function isleOf(lane, s) {
  const g = floor(s / CHAIN), j = s - g * CHAIN; if (j > 4 || s < ISLE_LO || s > ISLE_HI) return null;
  const along = (s + 0.5 + (hash2u(lane, s, 98000) - 0.5) * 0.3) * ISLE_STEP, room = clamp(along * 0.1, 160, 750) - 150;
  const r = min(mix(50, 90, hash2u(lane, s, 98001)) + (j === 2 ? 35 : 0), room * 0.34);
  const wave = Math.sin(j * 0.9 + hash2u(lane, g, 98101) * 6.2831853) * 0.7 + (hash2u(lane, s, 98002) - 0.5) * 0.6;
  ISLE[0] = along; ISLE[1] = (150 + room * 0.5 + wave * (room * 0.5 - 1.2 * r)) * (hash2u(lane, g, 98100) < 0.5 ? -1 : 1); ISLE[2] = r;
  return ISLE;
}
// how much of an island chain is at x, z (0..1). inlandOf() must just have been asked about the same place
function isleHere(x, z) {
  const s = floor(LF[0] / ISLE_STEP); let f = 0, bend = -1;
  if (s < ISLE_LO - 1 || s > ISLE_HI + 1) return 0;
  for (let i = s - 1; i <= s + 1; i++) {
    const q = isleOf(LF[2], i); if (!q) continue;
    const d = hypot(LF[0] - q[0], LF[1] - q[1]) / q[2]; if (d > 1.8) continue;
    if (bend < 0) bend = fbm2(x * 0.014, z * 0.014, 2, 1301);
    f = max(f, sstep(1.3, 0.6, d + (bend - 0.5) * 0.9));
  }
  return f;
}
// the same island as it stands in new worlds: its height, or -99 well away from one
const EDGE = 0.93, WIND = 1.2; // where the water's edge lies, in radii; how much its bends steepen what is measured
function isleH(x, z) {
  const s0 = floor(LF[0] / ISLE_STEP); let s = -90, lee = 0, tall = 0, bend = -1;
  if (s0 < ISLE_LO - 1 || s0 > ISLE_HI + 1) return -99;
  for (let i = s0 - 1; i <= s0 + 1; i++) {
    const q = isleOf(LF[2], i); if (!q) continue;
    const u = LF[0] - q[0], v = LF[1] - q[1], d = hypot(u, v); if (d > q[2] * 1.7 + 120) continue;
    if (bend < 0) bend = fbm2(x * 0.014, z * 0.014, 2, 1301);
    const at = (EDGE * q[2] - d - (bend - 0.5) * 0.9 * q[2]) / WIND;
    if (at > s) { // the biggest, with the mast, is never a cay
      s = at; lee = (q[1] > 0 ? -v : v) / (d + 1e-6); const h = hash2u(LF[2], i, 98200); tall = i - floor(i / CHAIN) * CHAIN === 2 ? mix(0.56, 0.75, h) : h < 0.42 ? 0.4 : h < 0.8 ? mix(0.46, 0.58, hash2u(LF[2], i, 98201)) : 0.74;
    }
  }
  return s > -90 ? chainH(x, z, s, lee, tall) : -99;
}
export function isleAt(x, z) { inlandOf(x, z, hypot(x, z)); return isleHere(x, z); }
// the islands of chain g of a lane, in the world: x, z, radius
export function chainIsles(lane, g) {
  const out = [];
  for (let s = g * CHAIN; s < g * CHAIN + 5; s++) {
    const q = isleOf(lane, s); if (!q) continue;
    const big = q[0] * LANE_C + q[1] * LANE_S, small = q[0] * LANE_S - q[1] * LANE_C, mx = (lane & 4 ? big : small) * (lane & 1 ? 1 : -1), mz = (lane & 4 ? small : big) * (lane & 2 ? 1 : -1), r = q[2];
    let x = mx, z = mz; for (let i = 0; i < 80; i++) { const k = min(hypot(x, z) * 0.16, 1500), nx = mx - warpX(x, z, k), nz = mz - warpZ(x, z, k); x = (x + nx) / 2; z = (z + nz) / 2; } // the winding of the lanes undone
    out.push([x, z, r]);
  }
  return out;
}
const ISLES_A = ['Lantern', 'Gull', 'Drowned', 'Copper', 'Whistling', 'Seven Bell', 'Heron', 'Saltwife', 'Candle', 'Broken', 'Windward'], ISLES_B = ['Isles', 'Steps', 'Keys', 'Stones', 'Skerries', 'Beads', 'Sisters', 'Crumbs', 'Rests', 'Teeth'];
export const chainName = (lane, g) => { const n = lane * 10 + g - 1; return `The ${ISLES_A[n % 11]} ${ISLES_B[n % 10]}`; };

// The land before fresh water has cut its beds into it. What decides where things of the land itself lie (caves, dungeons, the spawn) goes by this
export const THIN = 0.18; // how much rarer islands are in the outer part of the archipelago
export function rawH(x, z) {
  if (!SHORES) return firstH(x, z);
  const d = hypot(x, z), k = sstep(ARCHIPELAGO_R - 110, ARCHIPELAGO_R - 60, d); // the two meet in deep water
  if (k >= 1) { const h = firstH(x, z); return offshore ? clamp(max(h, isleH(x, z)), -46, 39) : h; }
  return clamp(k > 0 ? mix(islandH(x, z, d), firstH(x, z), k) : islandH(x, z, d), -46, 39);
}
// all of the land but the new shores. In the first worlds an island may be cut off sheer 60 m inside the edge; that is left as it was
let offshore = false; // whether it was in a sea lane, where new worlds have islands of their own (isleH)
function firstH(x, z) {
  // Subtle domain warp for organic coastlines
  const wx = (fbm2(x * 0.0022, z * 0.0022, 3, 11) - 0.5) * 140;
  const wz = (fbm2(x * 0.0022 + 5.2, z * 0.0022 + 1.3, 3, 29) - 0.5) * 140;
  const qx = x + wx, qz = z + wz;

  // Continentalness (0..1): > 0.50 becomes large landmass
  let cont = fbm2(qx * 0.00115, qz * 0.00115, 4, 101);
  const d0 = hypot(x, z);
  let open = 0, isle = 0, own = 0; offshore = false; // own: how much the land has the shape of its people's country (relief.js)
  if (d0 > ARCHIPELAGO_R - (SHORES ? 120 : 60)) { const w = inlandOf(x, z, d0); own = sstep(0, 260, w); open = sstep(-1200, -3000, w); cont = min(cont + mix(-0.32, 0.11, sstep(-130, 450, w)), mix(1, 0.4, open)); if (w < 0) { if (SHORES) offshore = true; else isle = isleHere(x, z); } }
  // Castaway Archipelago (r < ARCHIPELAGO_R): open sea ringed with tropical islands around a central starter island
  const archFade = sstep(ARCHIPELAGO_R + 80, ARCHIPELAGO_R - 60, d0);
  cont = mix(cont, 0.28, archFade);
  cont = max(cont, 0.62 * sstep(115, 45, d0));

  // Outer ocean island chains + denser starting islands, from 120 m out
  const islN = fbm2(qx * 0.0044, qz * 0.0044, 3, 211);
  const islMask = sstep(0.64, 0.78, islN) * sstep(0.56, 0.44, cont) * (1 - open);
  const archN = fbm2(qx * 0.0068, qz * 0.0068, 3, 211) - THIN * sstep(INNER_R, INNER_R + 280, d0);
  const archIsl = sstep(0.54, 0.68, archN) * sstep(ARCHIPELAGO_R - 30, ARCHIPELAGO_R - 140, d0) * sstep(95, 155, d0);

  // Combined land factor (0 = deep ocean, 0.5 = coastline, 1 = deep inland)
  const land = clamp(mix(cont, max(cont, 0.65), max(islMask, archIsl, isle)), 0, 1);

  // Ocean bathymetry vs coastal shelf vs inland relief
  if (land < 0.49) {
    // Sea floor drops smoothly from 0 at 0.49 down to ~-42 in open ocean
    const t = sstep(0.49, 0.26, land);
    const floorN = (fbm2(x * 0.012, z * 0.012, 3, 307) - 0.5) * 7.5;
    return -0.6 - t * 40.0 + floorN * (0.25 + 0.75 * t);
  }

  const inland = sstep(0.49, 0.80, land);
  const beach = sstep(0.49, 0.55, land);
  const ridgeRaw = 1 - Math.abs(fbm2(qx * 0.0052, qz * 0.0052, 3, 503) * 2 - 1);
  const ridges = pow(max(ridgeRaw, 0), 2.1);
  const detail = (fbm2(x * 0.032, z * 0.032, 2, 607) - 0.5) * 2.2;

  const high = ridges * sstep(0.18, 0.65, inland), way = LF[3], ring = LF[4];
  let up = own < 1 ? inland * (8.5 + fbm2(x * 0.0075, z * 0.0075, 4, 401) * 15.0 + high * 18.0) : 0;
  if (own > 0) up = mix(up, relief(way, ring, x, z, qx, qz, inland, high), own);
  const h = beach * 2.4 + up + detail * beach * (1 - 0.4 * own);
  return clamp(h, -46, 39);
}
// the land as it is, with the beds of lakes and streams (water.js)
export const landH = (x, z) => carveLand(levelLand(rawH(x, z), x, z), x, z);

// The place to arrive at in the middle of a ring, dir a unit vector: the dry, fairly level ground nearest to it
export function ringCentre(dx, dz, ring, taken = () => false) { // taken(x, z): whether something stands there
  const d = ringMid(ring), cx = dx * d, cz = dz * d; if (!ring) return findSpawn();
  for (let r = 0; r < 3000; r += 20) for (let k = 0, n = max(1, Math.ceil(r / 8)); k < n; k++) {
    const a = k / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r), h = rawH(x, z);
    if (h < 3 || h > 24 || landH(x, z) < h - 0.2 || taken(x, z)) continue;
    if (Math.abs(rawH(x + 5, z) - rawH(x - 5, z)) < 3 && Math.abs(rawH(x, z + 5) - rawH(x, z - 5)) < 3) return [x, z];
  }
  return [Math.round(cx), Math.round(cz)];
}

// Find a natural, scenic coastal beach/meadow spawn point for any WORLD_SEED
let spawn = null;
export const findSpawn = () => (spawn ||= seekSpawn());
function seekSpawn() {
  let best = null, bestScore = -1e9;
  for (let r = 0; r <= 240; r += 8) {
    const steps = r === 0 ? 1 : max(8, floor((r * 6.283) / 10));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * 6.2831853;
      const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
      const b = biomeAt(x, z, rawH(x, z));
      if (b.h < 2.2 || b.h > 6.0) continue;
      // check gentle slope
      const sx = Math.abs(rawH(x + 4, z) - rawH(x - 4, z));
      const sz = Math.abs(rawH(x, z + 4) - rawH(x, z - 4));
      if (sx > 2.4 || sz > 2.4) continue;
      // prefer scenic shore near both ocean and forested hills
      let score = -r * 0.15 - b.mystic * 4 + b.moist * 3;
      if (SHORES) { if (b.h > 3.4) continue; for (let k = 0; k < 8; k++) if (rawH(x + 30 * Math.cos(k * 0.785398), z + 30 * Math.sin(k * 0.785398)) < -0.5) { score += 20; break; } } // on a beach, in sight of the water
      if (score > bestScore) { bestScore = score; best = [x, z]; }
    }
    if (best && r >= 40 && (!SHORES || bestScore > 0)) break;
  }
  return best || [0, 0];
}

// NSEW Cardinal Civilization Influence & Radial Progression Rings
// North (-z): Iron Dominion | South (+z): Solaris Lattice | West (-x): Obsidian Conclave | East (+x): Verdant Communion
// Diagonals (NE/NW/SE/SW) beyond 450 m: War-Zone Margins (overlapping culture & sparse large ruins)
export function cardinalAt(x, z) {
  const dist = hypot(x, z);
  const ring = ringOf(dist);
  const ringF = sstep(ARCHIPELAGO_R - 60, ARCHIPELAGO_R + 200, dist);
  if (dist < 1e-3 || ringF <= 0.001) {
    return { dist, ring: 0, wN: 0, wS: 0, wE: 0, wW: 0, warZone: 0, dominant: 'neutral', civName: 'Castaway Archipelago', marginName: '' };
  }
  const nx = x / dist, nz = z / dist; // North = (0, -1), South = (0, 1), East = (1, 0), West = (-1, 0)
  const rawN = max(0, -nz), rawS = max(0, nz), rawE = max(0, nx), rawW = max(0, -nx);
  const wN = pow(rawN, 2.2) * ringF;
  const wS = pow(rawS, 2.2) * ringF;
  const wE = pow(rawE, 2.2) * ringF;
  const wW = pow(rawW, 2.2) * ringF;
  // Diagonal war-zone factor peaks at 45° diagonals (|nx| ≈ |nz| ≈ 0.707)
  const diag = clamp(min(Math.abs(nx), Math.abs(nz)) * 1.4142, 0, 1);
  const warZone = sstep(0.58, 0.88, diag) * ringF;

  let dominant = 'neutral';
  let civName = 'Neutral Origin';
  let marginName = '';
  if (warZone > 0.52) {
    dominant = 'warzone';
    marginName =
      nz < 0 && nx > 0 ? 'NE Blighted Ironwood' :
      nz < 0 && nx <= 0 ? 'NW Scorched Trenches' :
      nz >= 0 && nx > 0 ? 'SE Overgrown Arrays' :
      'SW Shattered Glass';
    civName = `${marginName} (War Zone)`;
  } else {
    const mx = max(wN, max(wS, max(wE, wW)));
    const tier = ring === 1 ? 'Fringe' : ring === 2 ? 'Heartland' : 'Capital';
    if (mx === wN) { dominant = 'north'; civName = `Iron Dominion ${tier}`; }
    else if (mx === wS) { dominant = 'south'; civName = `Solaris Lattice ${tier}`; }
    else if (mx === wW) { dominant = 'west'; civName = `Obsidian Conclave ${tier}`; }
    else { dominant = 'east'; civName = `Verdant Communion ${tier}`; }
  }
  return { dist, ring, wN, wS, wE, wW, warZone, dominant, civName, marginName };
}

// The outer starting islands grow a little of what the land beyond them does: which people's land that is, or null
export function isleWay(x, z) {
  const d = hypot(x, z); if (d < INNER_R || d >= ARCHIPELAGO_R) return null;
  return Math.abs(x) > Math.abs(z) ? (x > 0 ? 'east' : 'west') : z > 0 ? 'south' : 'north';
}

// Region/Biome parameters at (x, z)
// moist: 0..1 (higher = lush meadows/forests, lower = drier sand/steppe)
// mystic: 0..1 (>0.55 = Mystic Crystal Grove / glowing purple seabed)
// temp: 0..1 (higher = warmer tropical palms, lower = temperate pines/alpine)
export function biomeAt(x, z, h = landH(x, z)) {
  const card = cardinalAt(x, z);
  if (card.dist < ARCHIPELAGO_R) {
    return { h, moist: 0.72, temp: 0.92, mystic: 0, card };
  }
  let moist = fbm2(x * 0.0018, z * 0.0018, 3, 709);
  let temp = fbm2(x * 0.0014, z * 0.0014, 3, 811);
  let mystic = sstep(0.60, 0.76, fbm2(x * 0.0028, z * 0.0028, 3, 919));
  // Subtle cardinal biome modulation: North cooler, South sunnier/drier, East lusher, West more arcane
  temp = clamp(temp - card.wN * 0.25 + card.wS * 0.25, 0, 1);
  moist = clamp(moist + card.wE * 0.28 - card.wS * 0.18 - card.warZone * 0.22, 0, 1);
  mystic = clamp(mystic + card.wW * 0.32 + card.wE * 0.14 - card.wN * 0.15, 0, 1);
  return { h, moist, temp, mystic, card };
}

// Sub-biome lookup tables per (cardinal × ring × subBiome)
const SUB_BIOME_NAMES = {
  north: {
    1: { coast: 'Slag Shore', plains: 'Soot Steppe', forest: 'Ironpine Woods', mountains: 'Cinder Crags' },
    2: { coast: 'Rust Shoals', plains: 'Foundry Wastes', forest: 'Scorched Timberland', mountains: 'Ironclad Peaks' },
    3: { coast: 'Ash Quay', plains: 'Fission Flats', forest: 'Deadwood Basin', mountains: 'Citadel Spires' },
  },
  south: {
    1: { coast: 'Silica Beach', plains: 'Sunbleached Desert', forest: 'Mirror Oasis', mountains: 'Quartz Ridges' },
    2: { coast: 'Glass Flats', plains: 'Solaris Dunes', forest: 'Prismatic Basin', mountains: 'Ceramic Crags' },
    3: { coast: 'White-Gold Shore', plains: 'Photonic Expanse', forest: 'Lattice Gardens', mountains: 'Spire Highlands' },
  },
  west: {
    1: { coast: 'Ashen Coast', plains: 'Brimstone Flats', forest: 'Charred Grove', mountains: 'Basalt Ridges' },
    2: { coast: 'Obsidian Strand', plains: 'Cinder Craters', forest: 'Runic Mire', mountains: 'Volcanic Peaks' },
    3: { coast: 'Rift Shoals', plains: 'Necropolis Wastes', forest: 'Abyssal Hollow', mountains: 'Obsidian Spires' },
  },
  east: {
    1: { coast: 'Tidal Marsh', plains: 'Savanna Glade', forest: 'Mossy Canopy', mountains: 'Spirit Crags' },
    2: { coast: 'Root Estuary', plains: 'Amber Steppe', forest: 'Heartwood Canopy', mountains: 'Moonstone Peaks' },
    3: { coast: 'Lotus Shallows', plains: 'Astral Meadow', forest: 'World-Root Sanctum', mountains: 'Planar Heights' },
  },
  warzone: {
    1: { coast: 'Wreckage Shore', plains: 'Cratered Flats', forest: 'Blighted Thicket', mountains: 'Shell-Scarred Ridge' },
    2: { coast: 'No-Man\'s Strand', plains: 'Scorched Trenches', forest: 'Tangled Ironwood', mountains: 'Shattered Crags' },
    3: { coast: 'Ruined Quay', plains: 'Glassed Battlefield', forest: 'Ashen Barrens', mountains: 'Broken Bastion' },
  },
};

export function biomeSpec(x, z) {
  const b = biomeAt(x, z);
  const { h, moist, mystic, card } = b;
  const tier = card.ring;
  let subBiome = 'plains';
  if (h < 0.2) subBiome = 'ocean';
  else if (h < 5.0) subBiome = 'coast';
  else if (h >= 16.0) subBiome = 'mountains';
  else subBiome = moist >= 0.45 ? 'forest' : 'plains';

  let subName = 'Tropical Isle';
  if (card.dist < ARCHIPELAGO_R) {
    if (h < -14) subName = 'Deep Channel';
    else if (h < 0.2) subName = 'Coral Lagoon';
    else if (h < 3.0) subName = 'Palm Beach';
    else subName = 'Tropical Isle';
  } else if (subBiome === 'ocean') {
    subName = h < -14 ? (mystic > 0.5 ? 'Abyssal Crystal Trench' : 'Deep Ocean') : (mystic > 0.5 ? 'Mystic Reef' : 'Coral Shallows');
  } else {
    const tbl = SUB_BIOME_NAMES[card.dominant] || SUB_BIOME_NAMES.east;
    const rTbl = tbl[clamp(tier, 1, 3)] || tbl[1];
    subName = rTbl[subBiome] || 'Wilds';
  }
  return { ...b, tier, subBiome, subName };
}

export function regionName(x, z) {
  const sp = biomeSpec(x, z);
  if (sp.card.dist < ARCHIPELAGO_R) return `Castaway Archipelago · ${sp.subName}`;
  if (sp.card.dist > 2000 && isleAt(x, z) > 0) return `${chainName(LF[2], floor(LF[0] / ISLE_STEP / CHAIN))} · ${sp.subName}`;
  return sp.card.ring > 0 ? `${sp.card.civName} · ${sp.subName}` : sp.subName;
}
