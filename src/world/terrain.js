// ============================================================================
// deterministic world seed, macro-terrain (oceans, islands, continents) & biomes
// Uses 32-bit integer hashing that matches WGSL u32 math bit-for-bit so CPU
// (props, collision, maps) and GPU (W_DENS) agree everywhere in the world.
// ============================================================================
import { keep } from '../engine/quality.js';
import { clamp, floor, hypot, max, min, mix, pow, sstep } from '../engine/math.js';

let seed = 20261207;
try {
  const s = parseInt(localStorage.vorxSeed, 10);
  if (Number.isFinite(s) && s > 0) seed = s >>> 0;
  else keep('vorxSeed', seed);
} catch {}

export const WORLD_SEED = seed >>> 0;

// Bit-identical 2D hash in JS and WGSL (returns 0..1)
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
export function landH(x, z) {
  // Subtle domain warp for organic coastlines
  const wx = (fbm2(x * 0.0022, z * 0.0022, 3, 11) - 0.5) * 140;
  const wz = (fbm2(x * 0.0022 + 5.2, z * 0.0022 + 1.3, 3, 29) - 0.5) * 140;
  const qx = x + wx, qz = z + wz;

  // Continentalness (0..1): > 0.50 becomes large landmass
  let cont = fbm2(qx * 0.00115, qz * 0.00115, 4, 101);
  // Guarantee a welcoming starter peninsula/island near (-30, 0) with open ocean to the east (+x)
  const dHome = hypot(x + 28, z);
  const dBay = hypot(x - 115, z - 10);
  cont = max(cont, 0.60 * sstep(165, 55, dHome));
  cont -= 0.24 * sstep(130, 35, dBay);

  // Island chains in open ocean (~240m cells)
  const islN = fbm2(qx * 0.0044, qz * 0.0044, 3, 211);
  const islMask = sstep(0.64, 0.78, islN) * sstep(0.56, 0.44, cont);

  // Combined land factor (0 = deep ocean, 0.5 = coastline, 1 = deep inland)
  const land = clamp(mix(cont, max(cont, 0.66), islMask), 0, 1);

  // Ocean bathymetry vs coastal shelf vs inland relief
  if (land < 0.49) {
    // Sea floor drops smoothly from 0 at 0.49 down to ~-42 in open ocean
    const t = sstep(0.49, 0.26, land);
    const floorN = (fbm2(x * 0.012, z * 0.012, 3, 307) - 0.5) * 7.5;
    return -0.6 - t * 40.0 + floorN * (0.25 + 0.75 * t);
  }

  const inland = sstep(0.49, 0.80, land);
  const beach = sstep(0.49, 0.55, land);
  const hills = fbm2(x * 0.0075, z * 0.0075, 4, 401);
  const ridgeRaw = 1 - Math.abs(fbm2(qx * 0.0052, qz * 0.0052, 3, 503) * 2 - 1);
  const ridges = pow(max(ridgeRaw, 0), 2.1);
  const detail = (fbm2(x * 0.032, z * 0.032, 2, 607) - 0.5) * 2.2;

  const h = beach * 2.4 + inland * (8.5 + hills * 15.0 + ridges * 18.0 * sstep(0.18, 0.65, inland)) + detail * beach;
  return clamp(h, -46, 39);
}

// Find a natural, scenic coastal beach/meadow spawn point for any WORLD_SEED
export function findSpawn() {
  let best = null, bestScore = -1e9;
  for (let r = 0; r <= 240; r += 8) {
    const steps = r === 0 ? 1 : max(8, floor((r * 6.283) / 10));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * 6.2831853;
      const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
      const b = biomeAt(x, z);
      if (b.h < 2.2 || b.h > 6.0) continue;
      // check gentle slope
      const sx = Math.abs(landH(x + 4, z) - landH(x - 4, z));
      const sz = Math.abs(landH(x, z + 4) - landH(x, z - 4));
      if (sx > 2.4 || sz > 2.4) continue;
      // prefer scenic shore near both ocean and forested hills
      const score = -r * 0.15 - b.mystic * 4 + b.moist * 3;
      if (score > bestScore) { bestScore = score; best = [x, z]; }
    }
    if (best && r >= 40) break;
  }
  return best || [0, 0];
}

// NSEW Cardinal Civilization Influence & Radial Progression Rings
// North (-z): Iron Dominion | South (+z): Solaris Lattice | West (-x): Obsidian Conclave | East (+x): Verdant Communion
// Diagonals (NE/NW/SE/SW) beyond 450 m: War-Zone Margins (overlapping culture & sparse large ruins)
export function cardinalAt(x, z) {
  const dist = hypot(x, z);
  const ring = dist < 400 ? 0 : dist < 1400 ? 1 : dist < 3000 ? 2 : 3;
  const ringF = sstep(320, 620, dist);
  if (dist < 1e-3 || ringF <= 0.001) {
    return { dist, ring: 0, wN: 0, wS: 0, wE: 0, wW: 0, warZone: 0, dominant: 'neutral', civName: 'Neutral Origin', marginName: '' };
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

// Region/Biome parameters at (x, z)
// moist: 0..1 (higher = lush meadows/forests, lower = drier sand/steppe)
// mystic: 0..1 (>0.55 = Mystic Crystal Grove / glowing purple seabed)
// temp: 0..1 (higher = warmer tropical palms, lower = temperate pines/alpine)
export function biomeAt(x, z) {
  const h = landH(x, z);
  const card = cardinalAt(x, z);
  let moist = fbm2(x * 0.0018, z * 0.0018, 3, 709);
  let temp = fbm2(x * 0.0014, z * 0.0014, 3, 811);
  let mystic = sstep(0.60, 0.76, fbm2(x * 0.0028, z * 0.0028, 3, 919));
  // Subtle cardinal biome modulation: North cooler, South sunnier/drier, East lusher, West more arcane
  temp = clamp(temp - card.wN * 0.25 + card.wS * 0.25, 0, 1);
  moist = clamp(moist + card.wE * 0.28 - card.wS * 0.18 - card.warZone * 0.22, 0, 1);
  mystic = clamp(mystic + card.wW * 0.32 + card.wE * 0.14 - card.wN * 0.15, 0, 1);
  return { h, moist, temp, mystic, card };
}

export function regionName(x, z) {
  const { h, moist, mystic, card } = biomeAt(x, z);
  let base;
  if (h < -14) base = mystic > 0.5 ? 'Abyssal Crystal Trench' : 'Deep Ocean';
  else if (h < 0.2) base = mystic > 0.5 ? 'Mystic Reef' : 'Coral Shallows';
  else if (h < 3.0) base = 'Coastal Beach';
  else if (mystic > 0.55) base = 'Mystic Crystal Grove';
  else if (h > 25) base = 'Alpine Peaks';
  else if (h > 15) base = 'Rocky Highlands';
  else base = moist > 0.48 ? 'Temperate Forest' : 'Sunlit Meadows';
  return card.ring > 0 ? `${card.civName} · ${base}` : base;
}
