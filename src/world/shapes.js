// ============================================================================
// shapes: the bevelled blocks, turned parts, plates and hoops that masonry.js and machines.js build with
// ============================================================================
import { TAU, abs, cos, hypot, max, min, sin } from '../engine/math.js';
import { board } from './carpentry.js';

export const spin = (p, yaw) => [p[0] * cos(yaw) + p[2] * sin(yaw), p[1], -p[0] * sin(yaw) + p[2] * cos(yaw)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };

// a box with its middle at c and half sizes h, its edges rounded off by bev; turned as board() in carpentry.js is. warp moves its corners first
export function block(m, c, h, aux, { bev = 0.02, yaw = 0, tilt = 0, roll = 0, warp = null } = {}) {
  const e = min(bev, h[0] * 0.45, h[1] * 0.45, h[2] * 0.45), id = [];
  const P = (x, y, z) => {
    const x1 = x * cos(roll) - y * sin(roll), y1 = x * sin(roll) + y * cos(roll), y2 = y1 * cos(tilt) - z * sin(tilt), z2 = y1 * sin(tilt) + z * cos(tilt);
    return [c[0] + x1 * cos(yaw) + z2 * sin(yaw), c[1] + y2, c[2] - x1 * sin(yaw) + z2 * cos(yaw)];
  };
  for (let k = 0; k < 8; k++) id.push([0, 1, 2].map((ax) => { const p = [0, 1, 2].map((i) => (k >> i & 1 ? 1 : -1) * (h[i] - (i === ax ? 0 : e))); return m.v(...P(...(warp ? warp(...p) : p)), aux); }));
  for (let ax = 0; ax < 3; ax++) {
    const u = 1 << (ax + 1) % 3, v = 1 << (ax + 2) % 3, iu = (ax + 1) % 3, iv = (ax + 2) % 3;
    for (const s of [0, 1 << ax]) { const f = [s, s | u, s | u | v, s | v].map((k) => id[k][ax]); m.quad(...(s ? f : f.reverse())); }
    for (const a of [0, u]) for (const b of [0, v]) { const k = a | b, q = k | 1 << ax, f = [id[k][iu], id[k][iv], id[q][iv], id[q][iu]]; m.quad(...(!a === !b ? f : f.reverse())); }
  }
  for (let k = 0; k < 8; k++) { const [a, b, d] = id[k]; if ((k & 1) + (k >> 1 & 1) + (k >> 2) & 1) m.tri(a, b, d); else m.tri(a, d, b); }
}

// a turned part: prof is [radius, height] from the bottom up, along dir from c. aux may depend on the step.
// flat: facets instead of a round; smooth: no crease between steps
export function turned(m, c, prof, aux, { sides = 12, dir = [0, 1, 0], flat = false, smooth = false, phase = 0 } = {}) {
  const w = unit(dir), u = unit(abs(w[1]) > 0.9 ? cross([0, 0, 1], w) : cross([0, 1, 0], w)), v = cross(w, u), code = typeof aux === 'function' ? aux : () => aux;
  const at = (k, j, a) => { const [r, y] = prof[k], an = (j / sides) * TAU + phase, x = r * cos(an), z = r * sin(an); return m.v(...c.map((q, i) => q + w[i] * y + u[i] * x + v[i] * z), a); };
  const ring = (k, a) => Array.from({ length: sides }, (_, j) => at(k, j, a)), rows = smooth && prof.map((_, k) => ring(k, code(k)));
  for (let k = 0; k < prof.length - 1; k++) {
    const a = code(k), lo = flat ? null : smooth ? rows[k] : ring(k, a), hi = flat ? null : smooth ? rows[k + 1] : ring(k + 1, a), r0 = prof[k][0] > 1e-5, r1 = prof[k + 1][0] > 1e-5;
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides, p = flat ? [at(k, j, a), at(k, n, a), at(k + 1, n, a), at(k + 1, j, a)] : [lo[j], lo[n], hi[n], hi[j]];
      if (r0) m.tri(p[0], p[1], p[2]); if (r1) m.tri(p[0], p[2], p[3]);
    }
  }
}
// a closed rod from a to b, its ends slightly rounded
export function rod(m, a, b, r, aux, o = {}) { const d = sub(b, a), L = hypot(...d), e = min(r * 0.25, L * 0.2), r1 = o.r1 ?? r; turned(m, a, [[0, 0], [r - e, 0], [r, e], [r1, L - e], [r1 - e, L], [0, L]], aux, { sides: 10, ...o, dir: d }); }
// a pipe through the points, rounded at the corners; a hoop about dir; a bolt head on a face looking along dir; a cut crystal
export const pipe = (m, pts, r, aux, sides = 7, n = 4) => m.tube(bend(pts, n), typeof r === 'function' ? r : () => r, sides, true, () => aux);
export function bend(pts, n = 4) {
  const out = [], P = (i) => pts[max(0, min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n; out.push(P(i).map((_, j) => { const [a, b, c, d] = [P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); }
  return [...out, pts[pts.length - 1]];
}
export function hoop(m, c, R, r, aux, { dir = [0, 1, 0], n = 20, sides = 6, from = 0, to = TAU } = {}) {
  const w = unit(dir), u = unit(abs(w[1]) > 0.9 ? cross([0, 0, 1], w) : cross([0, 1, 0], w)), v = cross(w, u);
  m.tube(Array.from({ length: n + 1 }, (_, k) => { const a = from + (to - from) * k / n; return c.map((q, i) => q + (u[i] * cos(a) + v[i] * sin(a)) * R); }), () => r, sides, to - from < TAU - 0.01, () => aux);
}
export const bolt = (m, c, dir, r, aux) => turned(m, c, [[r, -r * 0.2], [r, r * 0.6], [0, r * 0.8]], aux, { sides: 6, dir, flat: true });
export const gem = (m, c, r, h, aux, { sides = 6, dir, phase = 0.3 } = {}) => turned(m, c, [[0, -h], [r, -h * 0.35], [r * 0.88, h * 0.4], [0, h]], aux, { sides, dir, phase, flat: true });

// a convex outline [a, b] made h thick either way; map puts (a, b, t) in its place
export function plate(m, outline, h, map, aux, taper = 1) {
  const n = outline.length, mid = [0, 1].map((i) => outline.reduce((s, p) => s + p[i], 0) / n), o = map(0, 0, 0), e = 1e-3;
  let area = 0; for (let i = 0; i < n; i++) { const p = outline[i], q = outline[(i + 1) % n]; area += p[0] * q[1] - p[1] * q[0]; }
  const flip = area * dot(cross(sub(map(e, 0, 0), o), sub(map(0, e, 0), o)), sub(map(0, 0, e), o)) < 0;
  const at = ([a, b], t) => { const f = t > 0 ? taper : 1; return m.v(...map(mid[0] + (a - mid[0]) * f, mid[1] + (b - mid[1]) * f, t), aux); };
  const tri = (a, b, c) => (flip ? m.tri(a, c, b) : m.tri(a, b, c)), top = outline.map((p) => at(p, h)), bot = outline.map((p) => at(p, -h));
  for (let i = 1; i < n - 1; i++) { tri(top[0], top[i], top[i + 1]); tri(bot[0], bot[i + 1], bot[i]); }
  for (let i = 0; i < n; i++) { const p = outline[i], q = outline[(i + 1) % n], a = at(p, -h), b = at(q, -h), c = at(q, h), d = at(p, h); tri(a, b, c); tri(a, c, d); }
}
// a sheet folded into ridges, seen from both sides: from x0 to x1 and y0 to y1 about z, n ridges each amp deep
export function corrugated(m, x0, x1, y0, y1, z, n, amp, aux) {
  const prof = [[0, 0]]; for (let i = 0; i < n; i++) prof.push([i + 0.3, 0], [i + 0.42, 1], [i + 0.78, 1], [i + 0.9, 0]); prof.push([n, 0]);
  for (let i = 0; i < prof.length - 1; i++) {
    const [a, b] = [prof[i], prof[i + 1]].map(([u, v]) => [x0 + (x1 - x0) * u / n, z + (v - 0.5) * amp]), q = (...p) => m.quad(...p.map((r) => m.v(...r, aux)));
    for (const [s, d] of [[1, 0.012], [-1, -0.012]]) { const p = [[a[0], y0, a[1] + d], [b[0], y0, b[1] + d], [b[0], y1, b[1] + d], [a[0], y1, a[1] + d]]; q(...(s > 0 ? p : p.reverse())); }
  }
}
// strokes that make one letter of no known alphabet, size s, on the face at c that looks along yaw
export function glyph(m, c, s, yaw, aux, k) {
  const L = [[[0, 0, 0, 1]], [[-0.5, 0.5, 0.64, 0.5], [0.5, 0.5, -0.64, 0.5]], [[0, 0.9, 1.57, 0.4]], [[-0.3, -0.2, 0.9, 0.45]], [[0.35, -0.5, -0.9, 0.4]], [[0, -0.95, 1.57, 0.5]], [[-0.4, -0.5, 0, 0.5]], [[0.4, 0.3, 0, 0.6]]];
  for (const i of [[0, 1], [0, 2, 3], [0, 4, 5], [6, 7, 1], [0, 3, 4], [7, 2, 6, 5], [0, 1, 5]][k % 7]) for (const [x, y, roll, l] of L[i]) board(m, [c[0] + x * s * cos(yaw), c[1] + y * s, c[2] - x * s * sin(yaw)], [s * 0.09, l * s, 0.012], aux, { yaw, roll });
}
