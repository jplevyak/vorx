// ============================================================================
// grass: one clump of blades per terrain vertex on meadow ground. The blades themselves are shaped in the vertex
// shader (W_SOLID vsGrass); here are the clump lists, the blade index buffer and the density settings.
// ============================================================================
import { CHK, abs, ceil, clamp, floor, max, min } from '../engine/math.js';
import { LV } from '../engine/quality.js';
import { buildingPieceD } from '../game/buildings.js';

// blades per clump (a clump covers one 0.75 m terrain cell), draw distance, distance at which half the blades are left
export const GRASS = [
  { blades: 120, range: 80, half: 10, width: 1 },
  { blades: 72, range: 60, half: 9, width: 1.25 },
  { blades: 32, range: 40, half: 8, width: 1.8 },
][LV] ?? { blades: 32, range: 40, half: 8, width: 1.8 };

export const GCELLS = 8, GCELLW = CHK / GCELLS; // culling cells per chunk side
export const GRASS_STRIDE = 16; // position f32x3, normal + presence snorm8x4

// Blade k uses vertices k*8 .. k*8+6: three left/right pairs going up, then the tip. Nearer levels use more of them.
const BLADE = [[0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6], [0, 1, 2, 1, 3, 2, 2, 3, 6], [0, 1, 6]];
export function grassIndices() {
  const ib = [], lods = [];
  for (const t of BLADE) {
    lods.push({ first: ib.length, per: t.length });
    for (let k = 0; k < GRASS.blades; k++) for (const i of t) ib.push(k * 8 + i);
  }
  if (ib.length & 1) ib.push(0);
  return { ib: Uint16Array.from(ib), lods };
}

// blades per clump still standing at distance d (the shader uses the same curve)
export const grassBlades = (d, det = 1) => {
  const q = d / (GRASS.half * det);
  return d >= GRASS.range * det ? 0 : min(GRASS.blades, ceil(GRASS.blades / (1 + q * q)));
};

// Collects the clumps of a chunk, sorted by culling cell. `skip(x, y, z)` leaves ground bare.
// The limits only drop what the shader's meadow mask would zero anyway.
export function packGrass(T, ci, cj, skip) {
  const { wp, wn, core } = T, X0 = ci * CHK, Z0 = cj * CHK, nC = GCELLS * GCELLS;
  const start = new Uint32Array(nC + 1), lo = new Float32Array(nC).fill(1e9), hi = new Float32Array(nC).fill(-1e9);
  const keep = [], cell = [];
  for (const k of core) {
    const x = wp[k], y = wp[k + 1], z = wp[k + 2];
    if (y < 2.2 || y > 22.5 || wn[k + 1] < 0.58 || skip(x, y, z)) continue;
    const c = clamp(floor((x - X0) / GCELLW), 0, GCELLS - 1) + GCELLS * clamp(floor((z - Z0) / GCELLW), 0, GCELLS - 1);
    keep.push(k); cell.push(c); start[c + 1]++;
    lo[c] = min(lo[c], y); hi[c] = max(hi[c], y);
  }
  for (let c = 0; c < nC; c++) start[c + 1] += start[c];
  const n = keep.length, data = new ArrayBuffer(n * GRASS_STRIDE), f = new Float32Array(data), i8 = new Int8Array(data), at = start.slice();
  for (let i = 0; i < n; i++) {
    const k = keep[i], o = at[cell[i]]++;
    f[o * 4] = wp[k]; f[o * 4 + 1] = wp[k + 1]; f[o * 4 + 2] = wp[k + 2];
    for (let j = 0; j < 3; j++) i8[o * 16 + 12 + j] = Math.round(wn[k + j] * 127);
    i8[o * 16 + 15] = 127;
  }
  return { n, data: new Uint8Array(data), start, lo, hi };
}

// Marks clumps under or against placed structures as absent, and all others as present. Returns whether any changed.
export function clearGrass(g, ci, cj, buildings) {
  const f = new Float32Array(g.data.buffer), i8 = new Int8Array(g.data.buffer), X0 = ci * CHK, Z0 = cj * CHK, R = 5;
  const bare = new Set();
  for (const b of buildings) {
    if (b.type === 'raft' || b.type === 'tank') continue; // vehicles move
    for (const p of b.type === 'conveyor' && b.segs?.length ? b.segs : [b]) {
      if (p.x < X0 - R || p.x > X0 + CHK + R || p.z < Z0 - R || p.z > Z0 + CHK + R) continue;
      const c0 = max(0, floor((p.x - R - X0) / GCELLW)), c1 = min(GCELLS - 1, floor((p.x + R - X0) / GCELLW));
      const r0 = max(0, floor((p.z - R - Z0) / GCELLW)), r1 = min(GCELLS - 1, floor((p.z + R - Z0) / GCELLW));
      for (let r = r0; r <= r1; r++) {
        for (let i = g.start[r * GCELLS + c0]; i < g.start[r * GCELLS + c1 + 1]; i++) {
          const x = f[i * 4], y = f[i * 4 + 1], z = f[i * 4 + 2];
          if (abs(x - p.x) < R && abs(z - p.z) < R && buildingPieceD(b, x, y + 0.12, z) > -0.4) bare.add(i);
        }
      }
    }
  }
  let changed = false;
  for (let i = 0; i < g.n; i++) {
    const v = bare.has(i) ? 0 : 127;
    if (i8[i * 16 + 15] !== v) { i8[i * 16 + 15] = v; changed = true; }
  }
  return changed;
}
