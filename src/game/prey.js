// ============================================================================
// prey: how deer, rabbits and turkeys keep their distance, run, tire, and now and then turn on whoever has them cornered
// ============================================================================
// Undisturbed they walk the loops worked out in the shaders; one that has noticed the player has an `ai` until it has settled and walked home.
// A player walks at 4.4 m/s and sprints at 9.2: a running animal is faster than the one and slower than the other, swerves, and has to stop for breath
import { abs, atan2, clamp, cos, hypot, max, PI, sin, TAU } from '../engine/math.js';

export const PREY = {
  // see: edges away from a player this near; near: runs from one this near (both for a player at a jog: see noise). run, rest: m/s fresh, and out of breath.
  // wind: seconds it can run; gasp: seconds until it can again; weave, every: how far it swerves (radians) and how often (s); fight: chance to turn when struck close by
  deer:   { see: 17, near: 9,   run: 7.6, rest: 3.0, wind: 6,   gasp: 3.4, weave: 0.75, every: 2.3, turn: 3.4, fight: 0.24, dmg: 4, reach: 2.4, herd: 16, stride: 2.3, mid: 0.95 },
  rabbit: { see: 11, near: 6.5, run: 7.2, rest: 2.4, wind: 3.2, gasp: 2.6, weave: 1.1,  every: 1.1, turn: 8,   fight: 0.12, dmg: 2, reach: 1.6, herd: 6,  stride: 1.25, mid: 0.22 },
  turkey: { see: 11, near: 6,   run: 6.0, rest: 2.2, wind: 4,   gasp: 3,   weave: 0.9,  every: 1.6, turn: 6,   fight: 0.22, dmg: 3, reach: 1.8, herd: 9,  stride: 1.1, mid: 0.48 },
};
export const NIP = { lizard: [0.22, 2], shoreCrab: [0.25, 2] }; // too simple to run, but they may bite or pinch back when struck by hand: chance, damage
const DASH = 13; // m/s, for the moment after a blow
const LEASH = 24; // m from home at which it starts to bend its path back
// one creeping up is noticed late, one sprinting early
export const noise = (speed) => (speed < 1 ? 0.45 : speed < 5.5 ? 0.75 : 1.25);
const damage = (f) => PREY[f.kind].dmg * (f.kind === 'deer' && f.variant ? 1.75 : 1); // a buck has antlers

export const newPrey = (f, x, y, z, yaw) => ({ state: 'shy', x, y, z, yaw, t: 2, wind: PREY[f.kind].wind, scared: 0, clock: f.sd * 9, side: f.sd > 0.5 ? 1 : -1, speed: 0, phase: 0, strike: 0, brave: 0, dash: 0, stuck: 0, landed: false });
const bolt = (f, a, secs) => { a.scared = max(a.scared, secs); if (a.state !== 'turn' && a.state !== 'strike' && a.state !== 'spent') a.state = 'run'; };
// the way an animal on its loop faces when it is at (x, z), also while it stands still
export const loopYaw = (f, x, z) => { const k = f.kind === 'deer' ? 0.72 : f.kind === 'shoreCrab' ? 0.7 : 0.75, d = f.spd < 0 ? -1 : 1; return Math.atan2((x - f.ax) * k * d, -(z - f.az) / k * d); };
export const alarm = (f, a) => bolt(f, a, 3.5); // another of its kind has taken fright
// struck: it runs, or, if whoever did it is within arm's length, may round on them
export function hurtPrey(f, a, near, rnd) {
  if (near && a.brave <= 0 && a.state !== 'turn' && a.state !== 'strike' && rnd() < PREY[f.kind].fight) { a.state = 'turn'; a.t = 0.5; a.scared = 6; return; }
  if (a.dash <= 0) a.dash = near ? 0.9 : 0.5; // pain gets it going again: for a moment it outruns anyone
  if (a.state === 'spent') a.state = 'run';
  a.wind = max(a.wind, 1.6); bolt(f, a, 7);
}

// e: dt; px, pz, pv: the player and their speed; threat: whether there is anyone to fear; bold: whether they can be hurt; ground(x, z): height, or null where it cannot go; home: [x, z]; rnd
// returns 'home' when it is back on its loop, 'hit' when a butt or kick lands, 'fled' in the moment it takes fright, or null
export function stepPrey(f, a, e) {
  const P = PREY[f.kind], { dt } = e, dx = a.x - e.px, dz = a.z - e.pz, d = hypot(dx, dz) || 1e-3, n = noise(e.pv), afraid = a.scared > 0 || (e.threat && d < P.near * n); let out = null;
  a.scared = max(0, a.scared - dt); a.brave = max(0, a.brave - dt); a.dash = max(0, a.dash - dt); a.clock += dt; a.strike = 0;
  const away = atan2(dz, dx), hx = f.ax - a.x, hz = f.az - a.z, dHome = hypot(hx, hz);
  let want = a.yaw, speed = 0, turn = P.turn;
  if (a.state === 'shy' || a.state === 'home') {
    if (afraid) { a.state = 'run'; a.scared = max(a.scared, 2.5); out = 'fled'; }
    else if (e.threat && d < P.see * n) { a.state = 'shy'; a.t = 2.5; } else if ((a.t -= dt) <= 0) a.state = 'home';
  }
  if (a.state === 'shy') { want = away + a.side * 0.6; speed = d < P.see * n ? 1.7 : 0; turn = 2.4; }
  else if (a.state === 'home') {
    const tx = e.home[0] - a.x, tz = e.home[1] - a.z; if (hypot(tx, tz) < 0.6) return 'home';
    want = atan2(tz, tx); speed = 1.9; turn = 3;
  } else if (a.state === 'run') {
    want = away + a.side * P.weave * sin(a.clock / P.every * TAU); speed = a.dash > 0 ? DASH : P.run; a.wind -= dt;
    if (a.wind <= 0) { a.state = 'spent'; a.t = P.gasp; } else if (!afraid && d > P.near * 1.6) { a.state = 'shy'; a.t = 3; }
  } else if (a.state === 'spent') {
    want = away + a.side * 0.5; speed = afraid ? P.rest : 0; a.t -= dt;
    if (e.threat && d < P.reach && a.brave <= 0) { a.brave = 4; if (e.rnd() < P.fight) { a.state = 'turn'; a.t = 0.5; } } // cornered
    if (a.t <= 0 && a.state === 'spent') { a.wind = P.wind * 0.6; a.state = afraid ? 'run' : 'shy'; a.t = 3; }
  } else if (a.state === 'turn') { // a warning: it faces the player, head down
    want = away + PI; turn = 12; a.t -= dt; a.strike = 0.4 * clamp(1 - a.t / 0.5, 0, 1);
    if (a.t <= 0) { a.state = 'strike'; a.t = 0.32; a.landed = false; }
  } else {
    a.t -= dt; a.strike = 0.4 + 0.6 * clamp(1 - a.t / 0.32, 0, 1); if (d > P.reach * 0.6) speed = 4; want = away + PI; turn = 5;
    if (!a.landed && a.t < 0.18) { a.landed = true; if (e.bold && d < P.reach + 0.3) out = 'hit'; }
    if (a.t <= 0) { a.state = 'run'; a.wind = max(a.wind, 2); a.scared = 4; a.brave = 4; }
  }
  if (e.threat && dHome > LEASH && (a.state === 'run' || a.state === 'shy' || a.state === 'spent')) { // round towards home, but never through the player
    const k = clamp((dHome - LEASH) / 14, 0, 1) * 1.2, wx = cos(want) + hx / dHome * k, wz = sin(want) + hz / dHome * k; want = hypot(wx, wz) > 0.35 ? atan2(wz, wx) : want + a.side * 1.4;
  }
  if (f.hp < f.maxHp * 0.4) speed *= 0.82;
  a.speed += (speed - a.speed) * (1 - Math.exp(-dt * (a.dash > 0 ? 12 : speed > a.speed ? 5 : 8)));
  if (a.stuck > 0) { a.stuck -= dt; want = a.yaw; }
  const turnBy = ((want - a.yaw) % TAU + TAU + PI) % TAU - PI; a.yaw += clamp(turnBy, -turn * (a.dash > 0 ? 3 : 1) * dt, turn * (a.dash > 0 ? 3 : 1) * dt);
  const go = a.speed * dt; if (go > 1e-5) {
    // straight on if it can, else the nearest way round
    let free = false;
    for (const s of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.6]) {
      const y = a.yaw + s * a.side, look = 0.35 * f.sz + go, g = e.ground(a.x + cos(y) * look, a.z + sin(y) * look); if (g === null || abs(g - a.y) > 1.1 + go) continue;
      const nx = a.x + cos(y) * go, nz = a.z + sin(y) * go, h = e.ground(nx, nz); if (h === null) continue;
      a.x = nx; a.z = nz; a.y = h; if (s) { a.yaw = y; a.stuck = 0.35; } free = true; break;
    }
    if (!free) { a.side = -a.side; a.yaw += a.side * 2 * dt * 4; a.speed *= 0.5; } else a.phase += go / (P.stride * f.sz * (0.55 + 0.45 * clamp(a.speed / P.run, 0, 1)));
  }
  return out;
}
export const preyDamage = damage;
// what the shaders are given: x, stride, z, -1 - strike; heading, gait 0..1, size, seed
export function posePrey(f, a, out) { out[0] = a.x; out[1] = a.phase % 1024; out[2] = a.z; out[3] = -1 - a.strike; out[4] = a.yaw; out[5] = clamp(a.speed / PREY[f.kind].run, 0, 1); out[6] = f.sz; out[7] = f.sd; return out; }
