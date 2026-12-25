// ============================================================================
// the shores of the starting islands, and of those in the sea lanes: soft beaches, low rocks and headlands
// ============================================================================
// Everything here goes by one length: how far in from the water's edge a place is (below 0: how far out). What the shore is like changes along it, and how high the
// land behind it climbs from one island to the next. Worlds begun before these keep the islands they had (SHORES in terrain.js)
import { exp, hypot, max, min, mix, sstep } from '../engine/math.js';
import { fbm2 } from './terrain.js';
import { ARCHIPELAGO_R, INNER_R } from './rings.js';

const EDGE = 0.582, STEP = 5; // the value of the island noise at the water's edge; metres over which its slope is taken
const HOME = 66;              // how far the island you wake on reaches, more or less
const THIN = 0.145;           // how much rarer islands are in the outer part
// above 0 on land. Steepness has no meaning yet: the slope of the noise differs from place to place
const field = (x, z, wx, wz) => { const d = hypot(x, z); return fbm2((x + wx) * 0.0068, (z + wz) * 0.0068, 3, 211) - EDGE - THIN * sstep(INNER_R, INNER_R + 280, d) - 0.3 * sstep(155, 95, d) - 0.4 * sstep(ARCHIPELAGO_R - 150, ARCHIPELAGO_R - 40, d); };
const S = [0, 0, 0]; // metres in from the edge, and which way the sea lies
export function shoreAt(x, z, d0) {
  const wx = (fbm2(x * 0.0022, z * 0.0022, 3, 11) - 0.5) * 140, wz = (fbm2(x * 0.0022 + 5.2, z * 0.0022 + 1.3, 3, 29) - 0.5) * 140;
  const f = field(x, z, wx, wz), gx = (field(x + STEP, z, wx, wz) - f) / STEP, gz = (field(x, z + STEP, wx, wz) - f) / STEP, g = hypot(gx, gz);
  let s = f / hypot(g, 0.0022, f / (f > 0 ? 75 : 260)); S[1] = -gx / (g + 0.003); S[2] = -gz / (g + 0.003); // neither way on the crest between two seas. The small number: the tops of little islands, where the noise lies flat, are not far inland
  if (d0 < 180) { // home
    const h = HOME + (fbm2(x * 0.014, z * 0.014, 2, 1487) - 0.5) * 56 - d0, k = max(0, 12 - Math.abs(h - s)) / 12; if (h > s) { S[1] = x / (d0 + 1e-6); S[2] = z / (d0 + 1e-6); } s = max(h, s) + k * k * 3;
  }
  S[0] = s; return S;
}
// what kind of shore: how much of it is rock, and how much a headland (the rest is beach)
export function kindAt(x, z, out, d0) {
  const c = fbm2(x * 0.0085, z * 0.0085, 2, 1493) + 0.07 * out * sstep(120, 400, d0) - 0.12 * sstep(110, 40, d0); // headlands stand more to the open sea; the first beach is a beach
  return [sstep(0.485, 0.525, c), sstep(0.6, 0.625, c)];
}
export function islandH(x, z, d0) {
  const [s, ox, oz] = shoreAt(x, z, d0), [rock, head] = kindAt(x, z, (ox * x + oz * z) / (d0 + 1e-6), d0); return profile(x, z, s, rock, head, fbm2(x * 0.0036 + 3.1, z * 0.0036, 2, 1499));
}
// an island of the chains in the sea lanes. lee: how squarely this is the side that ships come by (-1..1), where there is always a beach; tall: what kind it is (0.36 a cay, 0.5 hills, 0.75 a peak)
export function chainH(x, z, s, lee, tall) {
  const c = fbm2(x * 0.0085, z * 0.0085, 2, 1493) + 0.02 - 0.3 * sstep(0.45, 0.85, lee);
  return profile(x, z, s, sstep(0.485, 0.525, c), sstep(0.6, 0.625, c), tall) - 12 * sstep(66, 88, -s);
}
// the height of the land s metres in from the water's edge
function profile(x, z, s, rock, head, tall) {
  const rough = fbm2(x * 0.032, z * 0.032, 2, 607) - 0.5;
  if (s <= 0) {
    const d = -s, floorN = (fbm2(x * 0.012, z * 0.012, 3, 307) - 0.5) * 7.5, deep = sstep(20, 62, d);
    const beach = 0.07 * d + 0.4 * sstep(12, 24, d), ledge = 1.3 * sstep(0, 3, d) + 0.11 * d, sheer = 7 * sstep(0, 6, d) + 0.35 * d;
    return -mix(mix(beach, ledge, rock), sheer, head) - deep * 34 + floorN * (0.12 * sstep(4, 24, d) + 0.88 * deep);
  }
  // how high the land behind it climbs: low cays, hills, and here and there a peak
  const hill = mix(mix(2.5, 11, sstep(0.36, 0.56, tall)), 21, sstep(0.6, 0.72, tall));
  const climb = sstep(0, 1, max(0, s - 11) / 38), knoll = (fbm2(x * 0.0135, z * 0.0135, 3, 401) - 0.35) * 5 * sstep(12, 36, s);
  const beach = 0.075 * min(s, 20) + 0.03 * max(0, s - 20);
  const n = fbm2(x * 0.09, z * 0.09, 2, 1511), ledge = (0.7 + 0.9 * n) * sstep(0, 1.8, s) + 1.1 * sstep(0, 2, s - 3 - 9 * n) + 0.05 * s;
  const face = (7 + 6 * sstep(0.35, 0.65, tall) + 5 * n) * (1 - exp(-s / 4.5)), sheer = min(face, 2.9 * s);
  return mix(mix(beach, ledge, rock), sheer, head) + hill * climb * mix(1, 0.7, head) + knoll + rough * mix(0.35, 1.6, max(rock, sstep(10, 30, s))) * sstep(0, 8, s);
}
