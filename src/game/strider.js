// ============================================================================
// the obsidian strider of the west: a throne of black glass on six legs. It walks on your mana, up any cliff, and through rivers on its toes
// ============================================================================
import { abs, clamp, cos, hypot, max, min, PI, qAxis, qFromY, qMul, qRot, sin, sqrt, TAU } from '../engine/math.js';
import { goOn } from './mounts.js';

// walk, run: m/s along the ground; crawl: with no mana left; cost, climb: mana a second at a run, and more for each unit of slope it goes up; stand: how far it rises when ridden;
// wade: how much further it can stretch in water. ford: deeper than that it will not go; step: it goes over boulders and low walls
export const STRIDER = { walk: 5.5, run: 11, crawl: 1.6, back: 2.5, pull: 9, cost: 1.5, climb: 0.8, stand: 0.65, wade: 1.7, eye: 1.8, fall: 13, limits: { ford: 3.2, step: 2.4, drop: 12, nose: 1.0, chest: 2.5, eye: 3 } };
// legs, in its own frame, its nose at -z: hips, where the feet rest, the lengths of thigh and shin, metres in one full round of steps, and how high a foot is lifted
export const LEGS = { hip: [0.42, 0.62], out: 1.5, rows: [-1.1, 0, 1.1], hips: [-0.5, 0, 0.5], thigh: 1.5, shin: 2.05, stride: 3, lift: 0.5 };
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI, ease = (u) => u * u * (3 - 2 * u);

export const mountStrider = (b) => ({ kind: 'strider', b, name: 'Strider', x: b.x, y: b.y, z: b.z, yaw: wrap(b.rot + PI), speed: 0, vy: 0, air: false, nose: b.nose || 0, lean: b.lean || 0, spin: 0, up: 0, deep: 0 });
// b: { rot, nose, lean }: how it is turned in the world
export const turnOf = (b) => qMul(qAxis(0, 1, 0, b.rot), qMul(qAxis(1, 0, 0, b.nose || 0), qAxis(0, 0, 1, -(b.lean || 0))));
// how much of its speed goes forward on a slope, the rest going up or down
export const onSlope = (rise) => 1 / (sqrt(1 + rise * rise) * (1 + 0.3 * abs(rise)));

// e as in mounts.js, and: fwd, turn, look, gallop, slope(x, z, yaw): the rise in a metre that way, spend(n): takes so much mana, and says if you had it
// Returns { turned, stopped, landed }
export function striderStep(m, dt, e) {
  const { b } = m, out = { turned: 0, stopped: '', landed: 0 }, rise = m.air ? 0 : clamp(e.slope(m.x, m.z, m.yaw), -8, 8), side = m.air ? 0 : clamp(e.slope(m.x, m.z, m.yaw - PI / 2), -8, 8);
  const run = e.gallop && e.fwd > 0, up = max(0, rise * Math.sign(e.fwd)), lit = !e.fwd || e.spend((STRIDER.cost * (run ? 1 : 0.35) + STRIDER.climb * min(3, up)) * dt);
  const want = (e.fwd > 0 ? (lit ? (run ? STRIDER.run : STRIDER.walk * min(1, e.fwd * 1.4)) : STRIDER.crawl) : e.fwd < 0 ? -(lit ? STRIDER.back : STRIDER.crawl) : 0) * (e.pace ?? 1);
  m.speed += clamp(want - m.speed, -STRIDER.pull * dt * 1.5, STRIDER.pull * dt); m.lit = lit;
  const rate = 2.6 / (1 + abs(m.speed) * 0.08); let turn = 0; if (e.turn) { turn = clamp(e.turn, -1, 1) * rate * dt; out.turned = turn; } else if (e.fwd > 0) turn = -clamp(wrap(e.look - m.yaw), -rate * dt, rate * dt);
  m.yaw = wrap(m.yaw - turn); m.spin = turn / max(dt, 1e-4);
  const g = goOn(m, m.speed * onSlope(rise) * dt, e, STRIDER.limits); out.stopped = g.s ? '' : g.stopped; if (!g.went && abs(m.speed) * dt > 1e-6) m.speed *= 0.5;
  const f = e.floor(m.x, m.y, m.z) ?? -1e9; // it goes down a cliff as it goes up one: only where there is nothing under its feet does it fall, and then lands on them
  if (!m.air && f < m.y - 1.7) { m.air = true; m.vy = 0; }
  if (m.air) { m.vy -= STRIDER.fall * dt; m.y += m.vy * dt; if (m.y <= f) { out.landed = -m.vy; m.y = f; m.air = false; m.vy = 0; } } else if (f > -1e8) m.y += min((f - m.y) * (1 - Math.exp(-dt * 24)), 7 * dt);
  const k = 1 - Math.exp(-dt * 6); m.nose += (Math.atan(rise) - m.nose) * k; m.lean += (-Math.atan(side) * cos(m.nose) - m.lean) * k;
  m.deep += (clamp(e.water(m.x, m.z, m.y) - 0.7, 0, STRIDER.wade) - m.deep) * (1 - Math.exp(-dt * 3));
  Object.assign(b, { x: m.x, y: m.y, z: m.z, rot: wrap(m.yaw - PI), nose: m.nose, lean: m.lean }); return out;
}
// land(x, z): its height. Left on a cliff, its rider dead, it goes to the nearest level ground, the lower the better
export function parkStrider(m, land) {
  m.speed = 0; m.spin = 0; if (level(m) || !land) return; let best = null;
  for (let r = 2; r <= 40; r += 2) for (let k = 0; k < 12; k++) {
    const x = m.x + r * sin(k / 12 * TAU), z = m.z + r * cos(k / 12 * TAU), y = land(x, z), tilt = max(abs(land(x + 1.5, z) - land(x - 1.5, z)), abs(land(x, z + 1.5) - land(x, z - 1.5))) / 3, cost = r + max(0, y - m.y) * 2;
    if (y > 0.5 && tilt < 0.35 && (!best || cost < best.cost)) best = { x, y, z, cost };
  }
  if (best) Object.assign(m.b, { x: best.x, y: best.y, z: best.z, nose: 0, lean: 0 });
}
// whether the ground is level enough to step down on to
export const level = (m) => max(abs(m.nose), abs(m.lean)) < 0.75;

// ---- its legs. s, what is kept for each: { feet: [{ x, y, z, fx, fy, fz, up }], phase, rise }
export const newLegs = () => ({ feet: null, phase: 0, rise: 0 });
// a point of its own frame, in the world, when it stands s.rise above its feet
const put = (b, q, x, y, z) => { const v = qRot(q, x, y, z); return [b.x + v[0], b.y + v[1], b.z + v[2]]; };
export const bodyAt = (b, s, q = turnOf(b)) => put(b, q, 0, s.rise, 0);
const restOf = (i) => [(i & 1 ? 1 : -1) * LEGS.out, 0, LEGS.rows[i >> 1]], tripod = (i) => (i + (i >> 1)) & 1; // three step while three stand

// b: the strider; v: its speed along the ground; spin: rad/s; high: how far it is to rise; foot(x, y, z): the ground there. Returns how many feet came down
export function walkLegs(s, b, dt, { v = 0, spin = 0, high = 0, foot, air = false }) {
  const q = turnOf(b), rest = (i, on) => { const [x, y, z] = restOf(i), p = put(b, q, x, y, z - on); const g = foot(p[0], p[1], p[2]); return air || abs(g - p[1]) > 2 ? p : [p[0], g, p[2]]; }; let down = 0;
  s.rise += (high - s.rise) * (1 - Math.exp(-dt * 4)); if (!s.feet || hypot(s.feet[0].x - b.x, s.feet[0].z - b.z) > 7) s.feet = [0, 1, 2, 3, 4, 5].map((i) => { const [x, y, z] = rest(i, 0); return { x, y, z, fx: x, fy: y, fz: z, up: false }; });
  const goes = abs(v) + abs(spin) * 1.6, astray = s.feet.map((f, i) => { if (f.up) return true; const p = rest(i, 0); return hypot(f.x - p[0], f.y - p[1], f.z - p[2]) > 0.45; }), stray = astray.includes(true);
  s.phase = (s.phase + dt * max(min(goes / LEGS.stride, 4.5), goes < 0.3 && stray ? 1.1 : 0)) % 1;
  s.feet.forEach((f, i) => {
    const p = (s.phase + tripod(i) * 0.5) % 1, ahead = clamp(v / 4, -1, 1) * LEGS.stride * 0.25;
    if (air) { const r = rest(i, 0); f.x = r[0]; f.y = r[1]; f.z = r[2]; f.up = true; f.fx = f.x; f.fy = f.y; f.fz = f.z; return; }
    if (p < 0.5) { if (f.up) { const r = rest(i, ahead); f.x = r[0]; f.y = r[1]; f.z = r[2]; f.up = false; down++; } return; }
    if (!f.up && goes < 0.3 && !astray[i]) return; // it stands well enough
    if (!f.up) { f.up = true; f.fx = f.x; f.fy = f.y; f.fz = f.z; }
    const u = (p - 0.5) * 2, k = ease(u), r = rest(i, ahead), h = LEGS.lift * sin(PI * u), n = qRot(q, 0, h, 0); f.x = f.fx + (r[0] - f.fx) * k + n[0]; f.y = f.fy + (r[1] - f.fy) * k + n[1]; f.z = f.fz + (r[2] - f.fz) * k + n[2];
  });
  return down;
}
// Where thigh and shin are: for each leg [hip, knee, foot]
export function joints(s, b) {
  const q = turnOf(b);
  return s.feet.map((f, i) => {
    const sx = i & 1 ? 1 : -1, H = put(b, q, sx * LEGS.hip[0], LEGS.hip[1] + s.rise, LEGS.hips[i >> 1]), d = [f.x - H[0], f.y - H[1], f.z - H[2]], L = hypot(...d) || 1, l = clamp(L, LEGS.shin - LEGS.thigh + 0.05, LEGS.shin + LEGS.thigh - 0.01), n = d.map((c) => c / L);
    const a = (LEGS.thigh ** 2 - LEGS.shin ** 2 + l * l) / (2 * l), h = sqrt(max(0, LEGS.thigh ** 2 - a * a)), up = qRot(q, sx * 0.35, 1, 0), t = up[0] * n[0] + up[1] * n[1] + up[2] * n[2], o = up.map((c, j) => c - n[j] * t), w = hypot(...o) || 1; // the knee goes up and out
    return [H, H.map((c, j) => c + n[j] * a + o[j] / w * h), H.map((c, j) => c + n[j] * l)];
  });
}
// into data from place o, 12 numbers each: thighs then shins would need two draws, so `part` says which: 0 thighs, 1 shins. Each mesh runs up +y from its upper joint
export function packLegs(J, part, data, o) {
  for (const j of J) { const A = j[part], B = j[part + 1], l = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, q = qFromY((B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l); data.set([A[0], A[1], A[2], 1, q[0], q[1], q[2], q[3], 17, 0.42, 1, 0], o); o += 12; }
  return o;
}
