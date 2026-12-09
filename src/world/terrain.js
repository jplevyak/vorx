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
  const land = clamp(max(cont, 0.44 + islMask * 0.22), 0, 1);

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

// Region/Biome parameters at (x, z)
// moist: 0..1 (higher = lush meadows/forests, lower = drier sand/steppe)
// mystic: 0..1 (>0.55 = Mystic Crystal Grove / glowing purple seabed)
// temp: 0..1 (higher = warmer tropical palms, lower = temperate pines/alpine)
export function biomeAt(x, z) {
  const h = landH(x, z);
  const moist = fbm2(x * 0.0018, z * 0.0018, 3, 709);
  const temp = fbm2(x * 0.0014, z * 0.0014, 3, 811);
  const mystic = sstep(0.60, 0.76, fbm2(x * 0.0028, z * 0.0028, 3, 919));
  return { h, moist, temp, mystic };
}

export function regionName(x, z) {
  const { h, moist, mystic } = biomeAt(x, z);
  if (h < -14) return mystic > 0.5 ? 'Abyssal Crystal Trench' : 'Deep Ocean';
  if (h < 0.2) return mystic > 0.5 ? 'Mystic Reef' : 'Coral Shallows';
  if (h < 3.0) return 'Coastal Beach';
  if (mystic > 0.55) return 'Mystic Crystal Grove';
  if (h > 25) return 'Alpine Peaks';
  if (h > 15) return 'Rocky Highlands';
  return moist > 0.48 ? 'Temperate Forest' : 'Sunlit Meadows';
}
