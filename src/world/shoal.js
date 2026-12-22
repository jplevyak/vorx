// ============================================================================
// shoal: where each swimming fish is, so it can be caught, and each crab, lobster and shell. Follows oval, school, solo and vsSeabed in wgsl.js
// ============================================================================
import { CELLS, CELLW, CHK, cos, floor, hash1, hypot, min, sin } from '../engine/math.js';

// how far crabs and lizards have come after cyc cycles, each a walk with soft start and stop, then a rest
export const softWalk = (cyc, part) => {
  const fl = floor(cyc), u = min((cyc - fl) / part, 1);
  return part * (fl + (u < 0.15 ? u * u / 0.255 : u < 0.85 ? (u - 0.075) / 0.85 : 1 - (1 - u) * (1 - u) / 0.255));
};
// on the seabed: walks a second, the part of the time it walks, pace (vsCrab and vsLobster)
export const CRAB_GAIT = [0.17, 0.6, 9.8], LOBSTER_GAIT = [0.08, 0.75, 16.7];
export function crawlPos(D, j, t, [rate, part, pace]) {
  const code = floor(D[j + 7]), sd = D[j + 7] - code, R = D[j + 3], ta = softWalk(t * rate + sd * 13, part) * D[j + 5] * pace + D[j + 4];
  const x = R * cos(ta), z = R * 0.7 * sin(ta);
  return [D[j] + x, D[j + 1] + (x * (floor(code / 64) - 32) + z * (code % 64 - 32)) / 48 + 0.12 * D[j + 6], D[j + 2] + z];
}
const swims = (bob) => (D, j, t) => fishPos(D, j, t, bob), crawls = (gait) => (D, j, t) => crawlPos(D, j, t, gait);
// the edible ones: list on a chunk, name, what one gives and how many, where it is. Sharks and barracudas put up a fight: see game/sharks.js
const KINDS = [
  [(c) => c.fish, 'Fusilier', 'raw_fish', 1, swims(null)],
  [(c) => c.reef?.[0], 'Moorish Idol', 'raw_fish', 1, swims(null)], [(c) => c.reef?.[1], 'Butterflyfish', 'raw_fish', 1, swims(null)],
  [(c) => c.tunas, 'Tuna', 'raw_fish', 3, swims([2, 3])],
  [(c) => c.crawl?.[0], 'Reef Crab', 'raw_crab', 1, crawls(CRAB_GAIT)], [(c) => c.crawl?.[1], 'Lobster', 'raw_lobster', 1, crawls(LOBSTER_GAIT)],
];

export function fishPos(D, j, t, bob) {
  const R = D[j + 3], s = D[j + 4], v = D[j + 5], w = D[j + 7];
  if (bob) { const ta = t * v + s; return [D[j] + R * cos(ta), D[j + 1] + bob[0] * sin(bob[1] * ta + w * 6), D[j + 2] + R * 0.7 * sin(ta)]; }
  const hx = hash1(s), hy = hash1(s + 0.37), hz = hash1(s + 0.71);
  const ta = t * v + w * 6.3 + (hx - 0.5) * 26 / R, q = 3 * ta + w * 17, d = Math.sign(v);
  let tx = -R * sin(ta) * d, ty = 6.6 * cos(q) * d, tz = R * 0.6 * cos(ta) * d;
  const l = hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
  const n = hypot(tx, tz), sx = tz / n, sz = -tx / n; // across its way, level
  const a = (hy - 0.5) * 5 + sin(t * 0.6 + s * 40) * 0.5, u = (hz - 0.5) * 3.2 + cos(t * 0.5 + s * 31) * 0.4;
  return [D[j] + R * cos(ta) + sx * a + ty * sz * u, D[j + 1] + 2.2 * sin(q) + (tz * sx - tx * sz) * u, D[j + 2] + R * 0.6 * sin(ta) + sz * a - ty * sx * u];
}

// the first fish within r of a line from o along the unit vector d, up to far away; null if none
export function fishOnLine(chunks, t, o, d, far, r) {
  let best = null, near = far;
  for (const c of chunks) for (const [list, name, item, meat, at] of KINDS) {
    const L = list(c);
    if (!L?.data) continue;
    const D = L.data;
    for (let j = 0; j < D.length; j += 8) {
      if (D[j + 6] <= 0 || hypot(D[j] - o[0], D[j + 2] - o[2]) > D[j + 3] + far + 4 || Math.abs(D[j + 1] - o[1]) > far + 5) continue;
      const p = at(D, j, t), x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2];
      const along = x * d[0] + y * d[1] + z * d[2], reach = r + D[j + 6] * 0.4;
      if (along < 0 || along > near || x * x + y * y + z * z - along * along > reach * reach) continue;
      near = along; best = { list: L, at: j, name, item, meat, pos: p, dist: along };
    }
  }
  return best;
}

// the shells lying about, in the order of their meshes, and the one a line from o along d points at within `far`
export const SHELL_ITEMS = ['shell_scallop', 'shell_whelk', 'shell_cowrie', 'shell_moon'];
export function shellOnLine(chunks, o, d, far) {
  let best = null, off = 1;
  for (const c of chunks) {
    const x0 = c.ci * CHK, z0 = c.cj * CHK;
    for (let cell = 0; cell < CELLS * CELLS; cell++) {
      const cx = x0 + (cell % CELLS + 0.5) * CELLW, cz = z0 + (floor(cell / CELLS) + 0.5) * CELLW;
      if (Math.abs(o[0] - cx) > CELLW / 2 + far || Math.abs(o[2] - cz) > CELLW / 2 + far) continue;
      for (let k = 0; k < 4; k++) {
        const L = c.shells?.[k]; if (!L?.data) continue;
        for (let i = L.start[cell]; i < L.start[cell + 1]; i++) {
          const D = L.data, j = i * 12, x = D[j] - o[0], z = D[j + 2] - o[2]; if (D[j + 3] <= 0 || x * x + z * z > far * far) continue;
          const y = D[j + 1] - o[1], along = x * d[0] + y * d[1] + z * d[2]; if (along < 0.2 || along > far) continue;
          const miss = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) / (D[j + 3] + 0.1 + along * 0.02); // they are small: a near miss will do, the nearest first
          if (miss < off) { off = miss; best = { list: L, at: j, kind: k, item: SHELL_ITEMS[k], dist: along }; }
        }
      }
    }
  }
  return best;
}
