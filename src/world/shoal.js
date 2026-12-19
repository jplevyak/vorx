// ============================================================================
// shoal: where each swimming fish is, so it can be caught. Follows oval, school and solo in wgsl.js
// ============================================================================
import { cos, hash1, hypot, sin } from '../engine/math.js';

// the edible ones: list on a chunk, name, how many raw fish one gives, bob and waves of its path (null: swims in a school)
const KINDS = [
  [(c) => c.fish, 'Fusilier', 1, null],
  [(c) => c.reef[0], 'Moorish Idol', 1, null], [(c) => c.reef[1], 'Butterflyfish', 1, null],
  [(c) => c.tunas, 'Tuna', 3, [2, 3]],
  [(c) => c.barras[0], 'Great Barracuda', 3, [1.6, 2]], [(c) => c.barras[1], 'Chevron Barracuda', 2, [1.6, 2]],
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
  for (const c of chunks) for (const [list, name, meat, bob] of KINDS) {
    const L = list(c);
    if (!L?.data) continue;
    const D = L.data;
    for (let j = 0; j < D.length; j += 8) {
      if (D[j + 6] <= 0 || hypot(D[j] - o[0], D[j + 2] - o[2]) > D[j + 3] + far + 4 || Math.abs(D[j + 1] - o[1]) > far + 5) continue;
      const p = fishPos(D, j, t, bob), x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2];
      const along = x * d[0] + y * d[1] + z * d[2], reach = r + D[j + 6] * 0.4;
      if (along < 0 || along > near || x * x + y * y + z * z - along * along > reach * reach) continue;
      near = along; best = { list: L, at: j, name, meat, pos: p, dist: along };
    }
  }
  return best;
}
