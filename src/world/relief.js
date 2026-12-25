// ============================================================================
// the shape of the land: each people's country has its own
// ============================================================================
// North: stepped plateaus with quarried edges. South: dunes, with flat-topped rocks standing out of them. West: high black ground cut by gorges.
// East: broad soft hills. The war zones between: craters and broken steps. All of it larger from ring to ring. The starting islands are left as they were.
// Heights are metres above the beach; `inland` runs from 0 at the shore to 1 deep inside, and everything here comes down to nothing with it.
import { abs, exp, floor, hypot, max, min, mix, pow, sstep } from '../engine/math.js';
import { fbm2, hash2u, landH } from './terrain.js';

export const STEEP = 1.5; // rise over run that cannot be walked up (56 degrees)
const EASY = (x, z) => sstep(0.52, 0.6, fbm2(x * 0.013, z * 0.013, 2, 1409)); // where an edge falls away gently enough to be a way up: every hundred metres or so

// v in steps of H, each step level but for a little, with a cliff of width w (a share of the step) at its edge
const steps = (v, H, w) => { const t = v / H, n = floor(t), u = t - n; return H * (n + 0.14 * u + 0.86 * sstep(1 - w, 1, u)); };
const hillsAt = (x, z) => fbm2(x * 0.0075, z * 0.0075, 4, 401);

function north(x, z, qx, qz, inland, ridges, ring) {
  const v = inland * (8 + hillsAt(x, z) * 11 + ridges * 19), H = 5.5 + ring * 1.7;
  return mix(v, steps(v, H, mix(0.07, 0.85, EASY(x, z))), sstep(2.5, 6, v));
}

const WIND = [0.8, 0.6]; // the way the dunes travel
function south(x, z, qx, qz, inland, ridges, ring) {
  const far = sstep(0.12, 0.4, inland), easy = EASY(x, z);
  // rocks: flat on top, a second storey on the largest
  const m = fbm2(qx * 0.0062, qz * 0.0062, 3, 1423), T = 0.62, soft = mix(0.016, 0.1, easy);
  const rock = sstep(T - soft, T + 0.004, m) * far, upper = sstep(T + 0.09, T + 0.108, m) * far;
  // dunes: a long rise on the windward side and a short steep slip face, their crests wandering
  const L = 52 + ring * 14, along = x * WIND[0] + z * WIND[1] + (fbm2(x * 0.0055, z * 0.0055, 2, 1433) - 0.5) * 150, u = along / L - floor(along / L), across = z * WIND[0] - x * WIND[1];
  const crest = u < 0.8 ? sstep(0, 0.8, u) : 1 - sstep(0.8, 1, u), field = sstep(0.3, 0.42, fbm2(qx * 0.0034 + 7, qz * 0.0034, 2, 1439));
  const dune = crest * (3.4 + ring * 1.7) * mix(0.4, 1.4, fbm2(across * 0.018, floor(along / L) * 0.37 + u * 0.37, 2, 1447)) * field * far * (1 - rock);
  const v = inland * (5 + hillsAt(x, z) * 8) + dune, top = 11.5 + ring * 3 + (m - T) * 12 + upper * (4 + ring * 1.5);
  return mix(v, max(v, top), rock);
}

function west(x, z, qx, qz, inland, ridges, ring) {
  let v = inland * (11 + hillsAt(x, z) * 9 + ridges * 15); const easy = EASY(x, z);
  v = mix(v, steps(v, 11 + ring, mix(0.06, 0.9, easy)), 0.75 * sstep(5, 9, v));
  // outcrops: thin blades of rock on the high ground
  const b = 1 - abs(fbm2(x * 0.026, z * 0.026, 2, 1451) * 2 - 1); v += pow(max(b, 0), 9) * (4 + ring) * sstep(11, 17, v) * sstep(0.5, 0.62, fbm2(x * 0.012, z * 0.012, 2, 1453));
  // gorges: they wind, meet, and have level floors
  const g = abs(fbm2(qx * 0.005, qz * 0.005, 3, 1459) - 0.5), wide = 0.018 + 0.006 * ring;
  const cut = 1 - sstep(wide, wide + mix(0.022, 0.12, easy), g), bed = 2.5 + v * 0.1;
  return mix(v, min(v, bed), cut * sstep(0.2, 0.45, inland));
}

function east(x, z, qx, qz, inland, ridges, ring) {
  return inland * (6.5 + sstep(0.22, 0.8, fbm2(x * 0.0048, z * 0.0048, 2, 1471)) * (17 + ring) + sstep(0.25, 0.75, fbm2(x * 0.0105, z * 0.0105, 2, 1481)) * 8 + ridges * 5);
}

function war(x, z, qx, qz, inland, ridges, ring) {
  let v = inland * (8 + hillsAt(x, z) * 10 + ridges * 9); v = mix(v, steps(v, 6 + ring, mix(0.08, 0.9, EASY(x, z))), 0.6 * sstep(3, 7, v));
  const C = 40 + ring * 8, i0 = floor(x / C), j0 = floor(z / C); let pit = 0, rim = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    if (hash2u(i, j, 1487) > 0.62) continue;
    const r = mix(5, 9 + ring * 3.5, hash2u(i, j, 1489) ** 2), d = hypot(x - (i + 0.2 + 0.6 * hash2u(i, j, 1493)) * C, z - (j + 0.2 + 0.6 * hash2u(i, j, 1499)) * C) / r;
    if (d < 1) pit = max(pit, r * 0.36 * (1 - d * d)); if (d < 2) rim = max(rim, r * 0.13 * exp(-(((d - 1) / 0.32) ** 2)));
  }
  return v + (rim - min(pit, max(v - 1.5, 0))) * sstep(0.1, 0.3, inland);
}

const LAND_OF = [east, war, south, war, west, war, north, war]; // by the eight ways, eastward and then round by south
export const relief = (way, ring, x, z, qx, qz, inland, ridges) => LAND_OF[way](x, z, qx, qz, inland, ridges, ring);

// Cliffs stop whoever walks into them: takes a step from x, z to nx, nz and gives back as much of it as can be made, sliding along the foot.
// Ground near the sea never stops anyone, so nobody is left in the water
const SHORE = 3.2, E = 0.5, STEP = [0, 0];
// how steep the land is, as rise over run measured `e` to each side; 0 where it never stops anyone
export const steepness = (x, z, e = E) => (landH(x, z) < SHORE ? 0 : hypot(landH(x + e, z) - landH(x - e, z), landH(x, z + e) - landH(x, z - e)) / (2 * e));
export function upCliff(x, z, nx, nz, steep = STEEP) {
  STEP[0] = nx; STEP[1] = nz;
  const y = landH(nx, nz); if (y < SHORE || y <= landH(x, z)) return STEP;
  const gx = (landH(nx + E, nz) - landH(nx - E, nz)) / (2 * E), gz = (landH(nx, nz + E) - landH(nx, nz - E)) / (2 * E), g = hypot(gx, gz);
  if (g < steep) return STEP;
  const up = ((nx - x) * gx + (nz - z) * gz) / (g * g); if (up <= 0) return STEP;
  STEP[0] = nx - gx * up; STEP[1] = nz - gz * up;
  if (landH(STEP[0], STEP[1]) > landH(x, z) + 0.02 + steep * hypot(STEP[0] - x, STEP[1] - z)) { STEP[0] = x; STEP[1] = z; } // a corner
  return STEP;
}
