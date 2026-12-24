// ============================================================================
// what is left of the dead for a moment: raiders and machines (drawn as they were, going limp), and wild animals
// ============================================================================
// Only for show: the loot is already in the bag, and a body neither blocks nor bites.
import { PI, abs, atan2, cos, hypot, max, min, qAxis, qFromY, qMul, qRot, sin } from '../engine/math.js';
import { CREATURES, meshCreature } from '../world/creatures.js';

export const DYING = -6; // the pose's number from here down to -6.98 as it dies (creaturePose in wgsl.js)
export const MAX_BODIES = 8, MAX_CARCASSES = 6;
const SINK = 1.4;

// a few of its mesh's points, to rest it on whichever is lowest
const shapes = new Map();
export function shapeOf(mesh) {
  if (shapes.has(mesh)) return shapes.get(mesh);
  const P = CREATURES.includes(mesh) ? meshCreature(mesh).p : [-0.5, 0, -0.4, 0.5, 0, -0.4, -0.5, 1, 0.4, 0.5, 1, 0.4], n = P.length / 3, step = max(1, Math.floor(n / 180)), pts = [];
  for (let i = 0; i < n; i += step) pts.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
  const size = [0, 1, 2].map((k) => max(...pts.map((p) => p[k])) - min(...pts.map((p) => p[k])));
  const s = { pts, size }; shapes.set(mesh, s); return s;
}
// insects turn over, broad ones (wings, rotors) only slump to one side, other tall ones fall on their backs (antlers do not count), the rest go down on their side
export const wayDown = (fam, [w, h, l]) => (fam === 'insect' ? 'over' : w > 1.4 * h ? 'slump' : fam === 'beast' ? 'side' : h > 1.15 * max(l, w * 0.6) ? 'back' : 'side');

const TURN = { back: 1.5, side: 1.42, over: 2.9, slump: 0.4 };
const lowest = (pts, q) => { const ys = pts.map((p) => qRot(q, ...p)[1]).sort((a, b) => a - b); return [ys[Math.floor(ys.length * 0.06)], ys[ys.length - 1]]; }; // a few points may dig in

export function layBody(m, fam) {
  const { pts, size } = shapeOf(m.mesh), how = wayDown(fam, size);
  return { m, fam, pts, how, t: 0, side: m.strafeDir || 1, y0: m.y, dur: min(1.3, 0.5 + 0.13 * size[1] * m.scale), lie: min(3.2, 1.5 + 0.5 * m.scale) };
}
// one step of it: { x, y, z, q, code } to draw it by, or null once it is gone. land(x, z): height of the ground
export function stepBody(b, dt, land) {
  b.t += dt; const { m } = b, over = b.t - b.dur - b.lie;
  if (over > SINK) return null;
  const u = min(1, b.t / b.dur), after = b.t - b.dur, a = TURN[b.how] * (u * u * (1.6 - 0.6 * u)) - (after > 0 && after < 0.26 ? 0.09 * sin(after / 0.26 * PI) : 0);
  const turn = b.how === 'back' ? qAxis(1, 0, 0, -a) : qAxis(0, 0, 1, b.side * a), [lo, hi] = lowest(b.pts, turn);
  const g = land(m.x, m.z), e = 0.6, gx = (land(m.x + e, m.z) - land(m.x - e, m.z)) / (2 * e), gz = (land(m.x, m.z + e) - land(m.x, m.z - e)) / (2 * e), l = hypot(gx, 1, gz);
  const tilt = qFromY(-gx * u / l, 1 / l, -gz * u / l), n = hypot(...tilt), k = max(0, over) / SINK;
  const y = max(g - lo * m.scale, b.y0 - 6.5 * b.t * b.t) - k * k * (hi - lo) * m.scale * 1.1; // what flew drops out of the air
  return { x: m.x, y, z: m.z, q: qMul(tilt.map((v) => v / n), qMul(qAxis(0, 1, 0, m.yaw), turn)), code: DYING - min(0.98, u) };
}
// machines burn for a little where they lie: how strongly, 0 to 1
export const wreckFire = (b) => (b.fam === 'construct' || b.fam === 'drone' ? min(1, b.t * 3) * max(0, min(1, (b.dur + b.lie - b.t) / 1.2)) : 0);

// ---- wild animals. Each kind has a shader of its own that knows only how to live, so a dead one is drawn by it with time stopped, and the whole of
// it turned over (carcassMatrix). half: from its middle to its side, tall: its height, both for size 1; roll: how far it turns
export const CARCASS = {
  rabbit: { half: 0.10, roll: 1.5 }, lizard: { half: 0.08, roll: 3, tall: 0.16 }, turkey: { half: 0.2, roll: 1.45 }, deer: { half: 0.2, roll: 1.5 }, wolf: { half: 0.16, roll: 1.5 }, leopard: { half: 0.17, roll: 1.5 },
  shoreCrab: { half: 0.1, roll: 3.05, tall: 0.2 }, coconutCrab: { half: 0.2, roll: 3.05, tall: 0.25 },
  reefShark: { sea: 0.3 }, greatWhite: { sea: 0.7 }, barracuda: { sea: 0.1 }, chevron: { sea: 0.1 }, moray: { sea: 0.1 }, octopus: { sea: 0.15 }, cuttlefish: { sea: 0.1 },
};
const LIE = 2, DRIFT = 5.5;
// f: the animal; [x, y, z]: its foot on land, its middle in the sea; yaw: heading, as (cos, sin) on x and z; bed: height of the sea floor under it;
// land(x, z): height of the ground. It turns about its own length, its legs come to lie along the slope, and it rests on whatever is under it there
export function layCarcass(f, [x, y, z], yaw, bed = -1e9, land = null) {
  const e = 0.6, gx = land ? (land(x + e, z) - land(x - e, z)) / (2 * e) : 0, gz = land ? (land(x, z + e) - land(x, z - e)) / (2 * e) : 0;
  const fx = cos(yaw), fz = sin(yaw), side = f.sd % 1 > 0.5 ? 1 : -1, fy = gx * fx + gz * fz;
  const c = { kind: f.kind, variant: f.variant || 0, sz: f.sz, x, y, z, fx, fy, fz, side, lean: CARCASS[f.kind].roll < 2 ? max(-0.7, min(0.7, atan2((gx * fz - gz * fx) * side, 1))) : 0, t: 1.5, bed, rise: 0 };
  const C = CARCASS[f.kind];
  if (land && !C.sea) {
    const { m } = carcassMatrix(c, carcassAt(c)), up = (C.tall ? C.tall / 2 : 0.55) * f.sz, half = (C.tall ? C.tall / 2 : C.half) * f.sz, long = (C.tall ? 0.3 : 0.45) * f.sz * (f.kind === 'rabbit' ? 0.4 : 1);
    c.rise = min(0.7 * f.sz, max(...[-long, 0, long].map((d) => { const p = [x + fx * d, y + fy * d + up, z + fz * d], at = (i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]; return land(at(0), at(2)) + half - at(1); })));
  }
  c.t = 0; return c;
}
// how it stands t seconds after: angle about its length, how far it has moved up or down; null once it is gone
export function carcassAt(c) {
  const C = CARCASS[c.kind], { t } = c;
  if (C.sea) {
    if (t > DRIFT + SINK) return null;
    const u = min(1, t / 2.2), s = 1 - (1 - u) ** 2, down = 0.75 * max(0, t - 0.5) ** 2 / (0.8 + max(0, t - 0.5)), k = max(0, t - DRIFT) / SINK;
    return { a: c.side * (2.9 * s + 0.1 * sin(t * 1.7)), dy: max(-down, min(0, c.bed + C.sea * c.sz - c.y)) - k * k * C.sea * c.sz * 2.5, size: 1 - 0.999 * max(0, k * 2 - 1) }; // belly up, and down into the dark
  }
  const D = 0.55; if (t > D + LIE + SINK) return null;
  const u = min(1, t / D), a = (C.roll + c.lean) * u * u * (1.6 - 0.6 * u) - (t > D && t < D + 0.2 ? 0.07 * sin((t - D) / 0.2 * PI) : 0), k = max(0, t - D - LIE) / SINK;
  return { a: c.side * a, dy: c.rise * u * u + (C.half * min(1, abs(a) / 1.4) + (C.tall || 0) * (1 - cos(a)) / 2 - k * k * (C.tall || 2 * C.half) * 1.3) * c.sz, size: 1 };
}
// killed in mid-leap or rearing up, it comes down as it dies. row: its place in the herd's list as it was, -1 - how far through a lunge at 3; out: as it is t seconds after
export function comeDown(c, row, out) {
  const k = max(0, 1 - c.t / 0.3); out.set(row);
  if (row[3] < -1) out[3] = -1 + (row[3] + 1) * k;
  if (c.kind === 'coconutCrab' && row[3] < 0) out[5] = row[5] * k;
  return out;
}
// the 4 x 4 matrix (by columns) that turns the living animal into the dead one, and the turn alone as a quaternion
export function carcassMatrix(c, at) {
  const q = qAxis(c.fx, c.fy, c.fz, at.a), m = new Float32Array(16);
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((v, i) => m.set(qRot(q, ...v).map((s) => s * at.size), i * 4));
  const p = qRot(q, c.x, c.y, c.z);
  m[12] = c.x - p[0] * at.size; m[13] = c.y + at.dy - p[1] * at.size; m[14] = c.z - p[2] * at.size; m[15] = 1;
  return { m, q };
}
export function matMul(a, b, out) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return out; }
