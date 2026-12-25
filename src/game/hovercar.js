// ============================================================================
// the hovercar of the south: over land and shallow water alike, sliding wide in its turns, for as long as its charge lasts
// ============================================================================
import { abs, clamp, max, min, PI, TAU } from '../engine/math.js';
import { goOn, settle } from './mounts.js';

// cruise, run: m/s; push: paddled along with no charge; lasts: seconds of a full charge at full throttle; cell: what one Photonic Cell puts in, of 1; mains, sun: seconds to
// fill it beside a live power line, and from the noon sun alone; near: m to that line; lift: m it rises. ford: over deeper water it has nothing to push against
export const HOVER = { cruise: 12, run: 20, push: 1.3, back: 4, pull: 6, brake: 9, lasts: 150, cell: 0.04, mains: 90, sun: 900, near: 20, lift: 0.3, eye: 1.72, fall: 9, tilt: 0.55, limits: { ford: 8, step: 0.55, drop: 9, nose: 1.35, chest: 0.85, eye: 1.8 } };
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI;

export const mountHover = (b) => ({ kind: 'hover', b, name: 'Hovercar', x: b.x, y: b.y, z: b.z, yaw: wrap(b.rot + PI), way: wrap(b.rot + PI), speed: 0, vy: 0, air: false, lean: 0, nose: 0, gas: 0, lift: 0 });
export const charge = (b) => clamp(Number(b.charge) || 0, 0, 1);
// how much of its speed bad weather leaves it. storm: 0..1; rough: the sea it is over, 1 an ordinary one, 0 none
export const steadiness = (storm, rough) => 1 - 0.65 * clamp(max(storm, (rough - 1.1) / 1.2), 0, 1);
// parked: line: whether a live power line is near; sun: 0..1
export const fill = (b, dt, line, sun) => { const was = charge(b); b.charge = min(1, was + dt * ((line ? 1 / HOVER.mains : 0) + clamp(sun, 0, 1) / HOVER.sun)); return b.charge - was; };

// e as in mounts.js, floor being the water where there is some, and: fwd, turn, look, gallop, slope(x, z, yaw), steady: 0..1, sun, more(): the charge of another cell from your pack, or 0
// Returns { turned, landed, stopped, crash }
export function hoverStep(m, dt, e) {
  const { b } = m, out = { turned: 0, landed: 0, stopped: '', crash: 0 }; let c = charge(b); if (c <= 0 && e.fwd) c = min(1, c + e.more());
  const lit = c > 0, rise = m.air ? 0 : clamp(e.slope(m.x, m.z, m.way), -1, 1.5), power = clamp(1 - 1.5 * max(0, rise), 0.12, 1) * e.steady * (e.pace ?? 1);
  m.gas += ((lit && e.fwd ? (e.gallop && e.fwd > 0 ? 1 : 0.4) : 0) - m.gas) * (1 - Math.exp(-dt * 4)); m.lift += ((lit ? 1 : 0) - m.lift) * (1 - Math.exp(-dt * 2.5));
  b.charge = lit ? clamp(c - dt * (0.04 + 0.96 * m.gas) / HOVER.lasts + dt * clamp(e.sun, 0, 1) / HOVER.sun, 0, 1) : 0;
  const want = e.fwd > 0 ? (lit ? (e.gallop ? HOVER.run : HOVER.cruise * min(1, e.fwd * 1.4)) * power : HOVER.push) : e.fwd < 0 ? (lit ? -HOVER.back : -HOVER.push) : 0;
  const by = e.fwd > 0 && want > m.speed ? HOVER.pull * power : e.fwd * m.speed < 0 ? HOVER.brake : lit ? 1.6 : 6; m.speed += clamp(want - m.speed, -by * dt, by * dt); // nothing rubs: it runs on a long way
  const rate = (lit ? 1.7 : 0.8) * (m.air ? 0.5 : 1); let turn = 0; // it can turn where it stands
  if (e.turn) { turn = clamp(e.turn, -1, 1) * rate * dt; out.turned = turn; } else if (e.fwd > 0) turn = -clamp(wrap(e.look - m.yaw), -rate * dt, rate * dt);
  m.yaw = wrap(m.yaw - turn); const slip = wrap(m.yaw - m.way), v = abs(m.speed);
  m.way = wrap(m.way + slip * (1 - Math.exp(-dt * (v < 2 ? 12 : 2.4)))); m.speed *= 1 - min(0.5, abs(slip) * dt * 0.5); // the way it goes comes round after its nose
  m.lean += (clamp(turn / max(dt, 1e-4) * v * 0.022, -0.35, 0.35) - m.lean) * (1 - Math.exp(-dt * 4)); m.nose += ((m.air ? 0 : Math.atan(rise)) - 0.004 * (want - m.speed) - m.nose) * (1 - Math.exp(-dt * 5));
  const { yaw } = m; m.yaw = m.way; const g = goOn(m, m.speed * dt, e, HOVER.limits); m.yaw = yaw; out.stopped = g.s ? '' : g.stopped;
  if (g.stopped === 'wall') { if (!g.went || abs(g.s) > 0.6) { out.crash = v; m.speed *= g.went ? 0.6 : -0.3; } else m.speed *= 1 - min(0.5, dt * 3); } else if (!g.went && v * dt > 1e-6) m.speed = 0;
  out.landed = settle(m, dt, e, HOVER.fall);
  Object.assign(b, { x: m.x, y: m.y + HOVER.lift * m.lift, up: HOVER.lift * m.lift, z: m.z, rot: wrap(m.yaw - PI), lean: m.lean, nose: m.nose }); return out;
}
// left where it is: it sinks on to its feet, or floats
export const parkHover = (m) => { m.b.y = m.y; m.b.up = m.b.lean = 0; m.speed = 0; };
