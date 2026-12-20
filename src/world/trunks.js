// ============================================================================
// trunks: where the middle of a tree's trunk runs, shared by the tree meshes and by what climbs them
// ============================================================================
import { PI, clamp, cos, floor, max, min, mix, pow, rr, rseed, sin } from '../engine/math.js';

export const OAK_TRUNK = [0, 1].map((v) => ({ seed: v ? 617 : 521, height: v ? 4.4 : 3.6, baseRadius: v ? 0.46 : 0.52, trunkTaper: 0.36, trunkSegs: 8, flare: 0.75 }));
export const SNAG_TRUNK = { seed: 733, height: 9.4, baseRadius: 0.32, trunkTaper: 0.78, trunkSegs: 10, flare: 0.42, leanX: 0.48, leanZ: -0.22, swayX: 0.14, swayZ: 0.10 };

// t: 0 at the foot, 1 at the top. A tree with no lean of its own draws one, so call it straight after rseed(P.seed)
export function trunkCurve(P) {
  const H = P.height, leanX = P.leanX ?? rr(-0.25, 0.25), leanZ = P.leanZ ?? rr(-0.25, 0.25), curve = P.trunkCurve || 0, curveBack = P.trunkCurveBack || 0;
  return (t) => {
    const bend = curveBack ? mix(curve, curveBack, clamp((t - 0.4) / 0.2, 0, 1)) : curve;
    return [leanX * t * t + sin(t * PI) * (P.swayX ?? 0.14) + bend * t * t, H * t, leanZ * t * t + (cos(t * PI) - 1) * (P.swayZ ?? 0.08)];
  };
}
export const flareOf = (flare, z) => (flare > 0 ? 1 + flare * (pow(100, max(0, 1 - 8 * z)) - 1) / 100 : 1);

// the same curves as drawn, in straight pieces: at(y) = [x, z, radius] in the tree's own space
const pieces = (H, N, pt) => (y) => {
  const t = clamp(y / H, 0, 1) * N, k = min(N - 1, floor(t)), a = pt(k), b = pt(k + 1);
  return a.map((v, i) => mix(v, b[i], t - k));
};
function woody(P) {
  rseed(P.seed);
  const c = trunkCurve(P), N = P.trunkSegs;
  return pieces(P.height, N, (k) => { const z = k / N, p = c(z); return [p[0], p[2], P.baseRadius * (1 - P.trunkTaper * z) * flareOf(P.flare, z)]; });
}
export const trunkOf = (kind, v = 0) => (
  kind === 'palms' ? pieces(8, 12, (k) => [1.5 * (k / 12) ** 2, 0, 0.19 * (1 - 0.3 * k / 12) + 0.13 * max(0, 1 - k / 1.5)]) :
  kind === 'fanPalms' ? pieces(5.4, 10, (k) => [-0.65 * sin(k / 10 * PI * 0.85), 0.035 * k, 0.28 * (1 - 0.022 * k) + 0.16 * max(0, 1 - k / 2)]) :
  woody(kind === 'oaks' ? OAK_TRUNK[v] : SNAG_TRUNK));
