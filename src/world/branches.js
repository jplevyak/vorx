// ============================================================================
// fallen branches: broken boughs lying under the oaks and pines, picked up for wood
// ============================================================================
import { Mesh, cos, mix, rr, rseed, sin } from '../engine/math.js';
import { CELLS, LeafMesh, leafStrip } from './foliage.js';

// Two metres long at scale 1, lying along x with the broken end at -x. bow: how crooked; twigs: how many; leafy: the share of
// them that kept their leaves. The shader bends each branch a little further (lieBend).
export const BRANCHES = [
  { of: 'oak', seed: 311, bow: 0.16, twigs: 6, leafy: 1 },
  { of: 'oak', seed: 327, bow: 0.22, twigs: 5, leafy: 0.4, fork: true },
  { of: 'oak', seed: 349, bow: 0.12, twigs: 4, leafy: 0 },
  { of: 'pine', seed: 353, bow: 0.07, twigs: 9, leafy: 1 },
  { of: 'pine', seed: 367, bow: 0.10, twigs: 8, leafy: 0.45 },
  { of: 'pine', seed: 379, bow: 0.14, twigs: 6, leafy: 0, dead: true },
];
// which of them falls from a tree; u: 0..1
export const branchKind = (oak, dead, u) => (oak ? (u < 0.4 ? 0 : u < 0.75 ? 1 : 2) : dead ? 5 : u < 0.55 ? 3 : 4);

export function meshBranch(k) {
  const B = BRANCHES[k], oak = B.of === 'oak', m = new Mesh(), lm = new LeafMesh(), bark = () => (B.dead ? -0.92 : -0.5);
  rseed(B.seed);
  const N = 7, kinks = Array.from({ length: N + 1 }, () => [rr(-0.03, 0.03), rr(-0.035, 0.035)]), side = rr(0, 1) < 0.5 ? -1 : 1;
  const stem = (t) => {
    const f = Math.min(N - 1e-6, t * N), i = Math.floor(f), a = kinks[i], b = kinks[i + 1];
    return [-0.88 + 1.7 * t, 0.06 + 0.05 * sin(t * 3.1) + mix(a[0], b[0], f - i), side * B.bow * (sin(t * 3.4) - 0.5) + mix(a[1], b[1], f - i)];
  };
  const r = (t) => (oak ? 0.058 : 0.046) * (1 - 0.78 * t);
  const butt = stem(0), pts = [[butt[0] - 0.1, butt[1] + 0.02, butt[2] + 0.02], butt, ...Array.from({ length: N }, (_, i) => stem((i + 1) / N))];
  m.tube(pts, (i) => (i ? r((i - 1) / N) : 0.008), 6, true, bark); // it tapers to a splinter where it broke off

  // a twig from p along the ground at heading a, with a sprig of leaves lying over its outer half
  const twig = (p, a, len, r0, leaves) => {
    const rise = rr(-0.02, 0.16), curl = rr(-0.5, 0.5);
    const at = (u) => [p[0] + cos(a + curl * u) * len * u, Math.max(0.02, p[1] + rise * len * 2 * u * (1 - 0.6 * u)), p[2] + sin(a + curl * u) * len * u];
    m.tube([at(0), at(0.5), at(1)], (i) => r0 * (1 - 0.35 * i), 4, true, bark);
    if (!leaves) return at;
    const L = oak ? rr(0.42, 0.58) : rr(0.46, 0.62), h = a + curl, o = at(oak ? 0.55 : 0.25), cells = CELLS[B.of];
    leafStrip(lm, {
      path: (u) => [o[0] + cos(h) * L * u, o[1] + 0.02 + 0.05 * sin(u * 3), o[2] + sin(h) * L * u],
      yaw: h, width: L * rr(0.85, 1.05), sag: 0.03, roll: rr(-0.35, 0.35), cell: cells[Math.floor(rr(0, cells.length))], segs: 2, aux: (u) => 0.4 + 0.3 * u,
    });
    return at;
  };
  for (let i = 0; i < B.twigs; i++) {
    const t = mix(oak ? 0.34 : 0.2, 0.96, i / (B.twigs - 1)) + rr(-0.04, 0.04), s = i & 1 ? 1 : -1, len = (oak ? rr(0.28, 0.5) : rr(0.2, 0.38)) * mix(1.1, 0.7, t);
    const leaves = (i + 0.5) / B.twigs > 1 - B.leafy, snapped = !leaves && rr(0, 1) < 0.5; // the leaves that stay are towards the tip
    const at = twig(stem(Math.min(t, 1)), s * rr(0.55, 1.05), snapped ? len * 0.4 : len, r(t) * 0.55, leaves);
    if (oak && !snapped) twig(at(0.6), s * rr(-0.2, 0.3), len * 0.5, r(t) * 0.35, leaves);
  }
  if (B.fork) { // a second limb nearly as thick as the first
    const p = stem(0.42), a = -side * 0.5, limb = (u) => [p[0] + cos(a) * 0.72 * u, p[1] + 0.05 * sin(u * 3), p[2] + sin(a) * 0.72 * u - side * 0.08 * sin(u * 5)];
    m.tube([0, 0.33, 0.66, 1].map(limb), (i) => 0.036 - 0.009 * i, 5, true, bark);
    twig(limb(0.6), a + 0.7, 0.3, 0.014, false); twig(limb(0.95), a - 0.3, 0.26, 0.01, true);
  }
  if (B.leafy) twig(stem(1), rr(-0.2, 0.2), 0.12, 0.01, true);
  if (lm.n) m.leaves = lm.build();
  return m;
}
