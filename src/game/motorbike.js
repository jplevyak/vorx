// ============================================================================
// the motorbike of the north: the fastest thing on wheels while the ground is hard and the coal lasts, and heard by everything about
// ============================================================================
import { abs, atan2, clamp, max, min, PI, TAU } from '../engine/math.js';
import { goOn, settle } from './mounts.js';

// cruise, run: m/s on the best ground; push: walked along with the engine cold; burn: seconds a lump of coal lasts at full throttle; tank: lumps it holds; ram: m/s from which it hurts what it hits
export const BIKE = { cruise: 14, run: 24, push: 1.5, back: 2, pull: 7, brake: 15, burn: 45, tank: 8, ram: 8, eye: 1.62, fall: 16, limits: { ford: 0.5, step: 0.4, drop: 14, nose: 0.95, chest: 0.75, eye: 1.7 } };
export const COALS = { coal: 1, charcoal: 0.7 }; // what it burns, and how long each lasts beside coal
// how much of its speed, and of its hold in a turn, each kind of ground leaves it (surfaceOf in steps.js)
export const GRIP = { step_gravel: [1, 0.9], step_rock: [1, 1], step_wood: [0.95, 0.9], step_metal: [1, 0.85], step_grass: [0.85, 0.8], step_sand: [0.72, 0.65], step_snow: [0.42, 0.4], step_wet: [0.5, 0.6] };
export const THICKET = 0.7; // among trees and undergrowth
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI;

export const mountBike = (b) => ({ kind: 'bike', b, name: 'Motorbike', x: b.x, y: b.y, z: b.z, yaw: wrap(b.rot + PI), speed: 0, vy: 0, air: false, lean: 0, nose: 0, gas: 0 });
export const lumps = (b) => clamp(Number(b.coal) || 0, 0, BIKE.tank);
// how much further off its engine is heard than you on foot
export const loudness = (m) => 1 + 1.1 * m.gas;

// e as in mounts.js, and: fwd, turn, look, gallop: throttle right open; ground: a key of GRIP; thick: among trees; slope(x, z, yaw): rise over run ahead; more(): another lump from your pack: how long it lasts beside coal, or 0
// Returns { turned, landed, stopped, crash: the speed it ran into something with }
export function bikeStep(m, dt, e) {
  const { b } = m, out = { turned: 0, landed: 0, stopped: '', crash: 0 }, [go, hold] = GRIP[e.ground] || GRIP.step_gravel, rise = m.air ? 0 : clamp(e.slope(m.x, m.z, m.yaw), -1, 1.5);
  let coal = lumps(b); if (coal < 0.02 && e.fwd > 0) coal = min(BIKE.tank, coal + e.more());
  const lit = coal > 0, top = !lit ? BIKE.push : (e.gallop ? BIKE.run : BIKE.cruise * min(1, e.fwd * 1.4)) * go * (e.thick ? THICKET : 1) * clamp(1 - 1.1 * rise, 0.08, 1.12) * (e.pace ?? 1);
  m.gas += ((lit && e.fwd > 0 ? (e.gallop ? 1 : 0.5) : 0) - m.gas) * (1 - Math.exp(-dt * 6)); b.coal = lit ? max(0, coal - dt * (0.05 + 0.95 * m.gas) / BIKE.burn) : 0;
  if (!m.air) { // the wheels only bite on the ground
    const want = e.fwd > 0 ? top : e.fwd < 0 ? (m.speed > 0.5 ? 0 : -BIKE.back) : 0, by = e.fwd > 0 && want > m.speed ? BIKE.pull * (0.35 + 0.65 * go) * (1 - 0.6 * clamp(m.speed / (BIKE.run * 1.05), 0, 1)) : e.fwd < 0 && m.speed > 0 ? BIKE.brake * (0.4 + 0.6 * hold) : 2.2 + 0.12 * abs(m.speed) + (1 - go) * 6;
    m.speed += clamp(want - m.speed, -by * dt, by * dt);
  }
  // it turns as tightly as its wheels hold, and hardly at all when it stands
  const v = abs(m.speed), rate = (m.air ? 0.25 : 1) * min(2.2, 0.5 + v * 0.7, 13 * hold / max(v, 1)) * (v < 0.2 ? 0 : 1); let by = 0;
  if (e.turn) { by = clamp(e.turn, -1, 1) * rate * dt; out.turned = by; m.yaw = wrap(m.yaw - by); } else if (e.fwd > 0) { by = -clamp(wrap(e.look - m.yaw), -rate * dt, rate * dt); m.yaw = wrap(m.yaw - by); }
  m.lean += (clamp(atan2(v * by / max(dt, 1e-4), 9.8), -0.65, 0.65) - m.lean) * (1 - Math.exp(-dt * 7)); m.nose += ((m.air ? clamp(m.vy * 0.04, -0.4, 0.3) : Math.atan(rise)) - m.nose) * (1 - Math.exp(-dt * 9));
  const was = m.y, g = goOn(m, m.speed * dt, e, BIKE.limits); out.stopped = g.s ? '' : g.stopped;
  if (g.stopped === 'wall' || g.stopped === 'steep') { if (!g.went || abs(g.s) > 0.6) { out.crash = v; m.speed *= g.went ? 0.5 : -0.15; } else m.speed *= 1 - min(0.5, dt * 4); } else if (!g.went && abs(m.speed * dt) > 1e-6) { m.speed = 0; }
  const air = m.air; if (!air) m.vy = 0; out.landed = settle(m, dt, e, BIKE.fall); // over a crest it flies on as it was climbing
  if (!air && m.air) m.vy = clamp((m.climb || 0), -4, 7); m.climb = m.air ? 0 : (m.climb || 0) * 0.6 + 0.4 * (m.y - was) / max(dt, 1e-4);
  Object.assign(b, { x: m.x, y: m.y, z: m.z, rot: wrap(m.yaw - PI), lean: m.lean, nose: m.nose }); return out;
}
// left standing on its stand
export const parkBike = (m) => { m.b.lean = -0.14; m.b.nose = m.nose; m.speed = 0; };
// what it does to what it runs into, and to you against a wall
export const ramHurt = (v) => (v < BIKE.ram ? 0 : Math.round(5 * v)), crashHurt = (v) => (v < 9 ? 0 : Math.round((v - 7) * 2.2)), landHurt = (v) => (v < 12 ? 0 : Math.round((v - 11) * 5));
