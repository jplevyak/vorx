// ============================================================================
// The tricks of the third ring's own: each gives a sign first, and there is something to do about it
// ============================================================================
import { atan2, cos, hypot, max, min, sin } from '../engine/math.js';

// ---- the Boiler-Ram gets up steam, then runs straight at where you stood. Step aside; and if it runs into something it stands stunned, its firebox open
export const RAM = { near: 6, far: 24, wind: 0.95, locks: 0.3, speed: 17, run: 28, rest: 4.5, hits: 1.7, hurt: 1.3, stun: 3.2, bare: 1.6 };
// m.run: { t } while it winds up, { x, z, left } as it runs. sees: nothing between. Returns 'winds', 'runs', 'spent' as each begins, 'hold' while it does nothing else, or null: let it walk
export function stepRam(m, dt, dx, dz, sees) {
  const d = hypot(dx, dz) || 1, r = m.run; m.runCd = max(0, (m.runCd ?? 1.5) - dt);
  if (!r) { if (!m.aggro || m.runCd > 0 || !sees || d < RAM.near || d > RAM.far) return null; m.run = { t: RAM.wind }; m.yaw = atan2(dx, dz); return 'winds'; }
  if (r.t > 0) { if (r.t > RAM.locks) m.yaw = atan2(dx, dz); r.t -= dt; if (r.t > 0) return 'hold'; m.run = { x: sin(m.yaw), z: cos(m.yaw), left: RAM.run, hit: false }; return 'runs'; }
  if (r.left <= 0) { m.run = null; m.runCd = RAM.rest; return 'spent'; }
  return 'hold';
}
// it has gone (gx, gz) of a step of that length: true if something stopped it
export function crashed(m, gx, gz, step) {
  const r = m.run; r.left -= step; if (step < 1e-4 || gx * r.x + gz * r.z > step * 0.35) return false;
  m.run = null; m.runCd = RAM.rest; m.stun = RAM.stun; m.bare = RAM.stun; m.guard = RAM.bare; return true;
}

// ---- the Beam-Lancer draws a line of light on you, and after a moment burns along it. In the last of that moment the line stands still: be off it, or behind a wall
export const RAY = { aim: 1.5, locks: 0.5, width: 0.7, long: 36, shows: 0.22 };
// m.aim: { t, x, y, z }, the way it points. from: its lens. Returns 'aims', 'hold', 'fires', or null
export function stepRay(m, dt, from, at, sees) {
  const way = () => { const v = at.map((c, i) => c - from[i]), l = hypot(...v) || 1; return v.map((c) => c / l); }, a = m.aim;
  if (!a) { if (!m.aggro || m.atkT > 0 || !sees || hypot(at[0] - from[0], at[2] - from[2]) > m.atkRange) return null; const [x, y, z] = way(); m.aim = { t: RAY.aim, x, y, z }; return 'aims'; }
  if (a.t > RAY.locks) { const [x, y, z] = way(); Object.assign(a, { x, y, z }); }
  m.yaw = atan2(a.x, a.z); a.t -= dt; if (a.t > 0) return 'hold';
  m.aim = null; m.atkT = m.cd; m.shone = { t: RAY.shows, ...a, from }; return 'fires';
}
export function onRay(from, a, at, width = RAY.width) { // is a place on the line?
  const v = at.map((c, i) => c - from[i]), s = v[0] * a.x + v[1] * a.y + v[2] * a.z; return s > 0 && s < RAY.long && hypot(v[0] - a.x * s, v[1] - a.y * s, v[2] - a.z * s) < width;
}

// ---- the Grave-Caller stands over the fallen and calls them up again, once each, with half their strength. A blow breaks off the call
export const CALL = { reach: 18, lasts: 2.6, rest: 5, hp: 0.5 };
export const callable = (b) => !b.m.raised && !b.m.part && !b.gone && b.m.role !== 'solitary' && b.m.role !== 'swoop' && b.m.special !== 'raises' && b.m.special !== 'bursts';
// bodies: those that lie about. Returns 'calls', 'hold', 'broken', the body that is to rise, or null
export function stepCall(m, dt, bodies) {
  const c = m.call; m.callCd = max(0, (m.callCd ?? 1) - dt);
  if (!c) {
    if (!m.aggro || m.callCd > 0) return null; const b = bodies.find((q) => !q.held && callable(q) && hypot(q.m.x - m.x, q.m.z - m.z) < CALL.reach); if (!b) return null;
    b.held = true; m.call = { b, t: CALL.lasts, hp: m.hp }; m.yaw = atan2(b.m.x - m.x, b.m.z - m.z); return 'calls';
  }
  if (m.hp < c.hp || m.stun > 0) { drop(m); return 'broken'; }
  if ((c.t -= dt) > 0) return 'hold'; m.call = null; m.callCd = CALL.rest; c.b.held = false; c.b.gone = true; return c.b;
}
export function drop(m) { if (m.call) m.call.b.held = false; m.call = null; m.callCd = CALL.rest; } // it let go, or was killed

// ---- the Burst-Pod trots up, swells, and bursts, over its friends as well as you. It does so too when it is killed: do that from a distance, or among them
export const BURST = { near: 3, fuse: 0.95, reach: 5, friends: 2.2, swell: 0.4 };
export function stepPod(m, dt, d) {
  if (m.fuse === undefined) { if (!m.aggro || d > BURST.near) return null; m.fuse = BURST.fuse; return 'swells'; }
  m.fuse -= dt; m.swell = 1 + BURST.swell * min(1, 1 - m.fuse / BURST.fuse); return m.fuse > 0 ? 'hold' : 'bursts';
}
export const burstDmg = (dmg, d) => (d < BURST.reach ? dmg * (1 - 0.6 * d / BURST.reach) : 0);

// ---------------------------------------------------------------- nests of the third ring are kept: while its warden stands, little harms the nest
export const WARDED = { ring: 3, guard: 0.2, stars: 1, more: 1 };

// ---------------------------------------------------------------- the master of a third-ring complex: far tougher than others of its kind, and once, half beaten, it braces and calls two of its guards
export const BRACE = { hp: 3, at: 0.5, lasts: 4, guard: 0.06 };
export function crown(m, calls) { m.maxHp = m.hp = Math.round(m.maxHp * BRACE.hp); m.calls = calls; return m; }
// true as it does so; whoever steps it sends them, and clears m.calls
export function stepBrace(m, dt) {
  if (m.braced > 0 && (m.braced -= dt) <= 0) m.guard = 1;
  if (!m.calls || m.hp <= 0 || m.hp > m.maxHp * BRACE.at) return false;
  m.guard = BRACE.guard; m.braced = m.stun = BRACE.lasts; return true;
}
