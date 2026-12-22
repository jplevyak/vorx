// ============================================================================
// boats: the classes of boat, and how a hull rides the sea
// ============================================================================
import { abs, atan2, clamp, cos, max, min, mix, qAxis, qMul, qRot, sin, swellY } from '../engine/math.js';

// len, wid: half the hull's length and width; draft: water it needs; ride: how high it sits; deck: height of the deck; helm: where the
// steersman stands, eye: how high they see from; reach: radius around the whole boat, mast and all
// sail, row, back: m/s under full sail in a full tailwind, rowed ahead, rowed astern; gain: how quickly it gets there; turn: rad/s;
// close: how near it sails to the wind (cosine of the angle to a tailwind); rough: share of its speed the worst sea takes
// heave, sway: how quickly the hull answers the water, up and down and in tilting, rad/s; a heavy one is slow, and cuts through chop
// lean: how much of the water's slope it takes on; heel: how far a full beam wind lays it over, rad; surf: how much a wave's face drives it
// foil: how far it lifts out of the water at speed, m (b.lift: how much of that now, 0..1)
// fresh: it can lie on lakes; slim: it follows a stream between its banks; paddled: it has no sail
export const BOATS = {
  canoe: {
    len: 2.3, wid: 0.44, draft: 0.12, ride: 0.05, deck: 0.14, helm: 0.75, eye: 1.25, reach: 3.2,
    sail: 0, row: 7, back: 4, gain: 3.4, turn: 2.2, close: -0.5, rough: 0.7,
    heave: 7, sway: 6, lean: 0.9, heel: 0, surf: 0.8, fresh: true, slim: true, paddled: true,
  },
  raft: {
    len: 1.95, wid: 1.3, draft: 0.16, ride: 0.06, deck: 0.28, helm: 0.95, eye: 1.65, reach: 4.6,
    sail: 17.5, row: 5.8, back: 3.8, gain: 2.8, turn: 1.45, close: -0.52, rough: 0.35,
    heave: 7, sway: 6, lean: 1, heel: 0.04, surf: 0.6, fresh: true,
  },
  outrigger: {
    len: 3, wid: 1.85, draft: 0.24, ride: 0.06, deck: 0.18, helm: 1.6, eye: 1.6, reach: 4.8,
    sail: 22, row: 8, back: 4.5, gain: 3, turn: 1.7, close: -0.62, rough: 0.22,
    heave: 6, sway: 4.5, lean: 0.8, heel: 0.07, surf: 1,
  },
  longship: {
    len: 4.6, wid: 1.35, draft: 0.6, ride: 0.04, deck: 0.5, helm: 3.1, eye: 2.15, reach: 8.2,
    sail: 26, row: 4.6, back: 2.6, gain: 1.3, turn: 0.95, close: -0.58, rough: 0.08,
    heave: 4, sway: 2.6, lean: 0.5, heel: 0.1, surf: 0.8,
  },
  clipper: {
    len: 6.4, wid: 1.65, draft: 0.95, ride: 0.05, deck: 0.8, helm: 4.4, eye: 2.55, reach: 10.4,
    sail: 32.9, row: 3.4, back: 2, gain: 0.9, turn: 0.75, close: -0.7, rough: 0.06,
    heave: 3.4, sway: 2.2, lean: 0.42, heel: 0.11, surf: 0.7,
  },
  foilship: {
    len: 5.8, wid: 2.9, draft: 1.05, ride: 0.05, deck: 0.7, helm: 2.6, eye: 2.45, reach: 9.8,
    sail: 39.2, row: 3.8, back: 2.4, gain: 1.1, turn: 0.95, close: -0.8, rough: 0.04,
    heave: 3.4, sway: 2, lean: 0.35, heel: 0.05, surf: 0.4, foil: 0.75,
  },
};
export const SAILS = ['Reefed (Rowing)', 'Low Sail (1/3)', 'Half Sail (2/3)', 'Full Sail (3/3)'];
const SAIL_FRAC = [0, 0.38, 0.70, 1.0], DAMP = 0.7, TILT_MAX = 0.6;

const poses = new WeakMap(); // boat -> how it lies and moves now; not saved, the sea sets it again at once
const ways = (rot) => [-sin(rot), -cos(rot), cos(rot), -sin(rot)]; // ahead xz, to the right xz

// the way a boat is turned, tilt and all
export const boatQ = (b) => poses.get(b)?.q || qAxis(0, 1, 0, b.rot);
// a point given in the boat's own frame (x right, y up, -z ahead), in the world
export function onBoat(b, x, y, z) { const p = qRot(boatQ(b), x, y, z); return [b.x + p[0], b.y + p[1], b.z + p[2]]; }
// and an offset from the boat, in its own frame
export function inBoat(b, dx, dy, dz) { const q = boatQ(b); return qRot([-q[0], -q[1], -q[2], q[3]], dx, dy, dz); }

// The plane that best fits the water under the hull, or the bottom where it touches. A wave much shorter than the hull evens out.
function support(b, t, landH, level) {
  const c = BOATS[b.type], [fx, fz, rx, rz] = ways(b.rot), A = c.len * 0.8, B = c.wid * 0.8;
  const deep = landH(b.x, b.z) < -9;
  let y = 0, up = 0, side = 0, touch = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const x = b.x + fx * A * i + rx * B * j, z = b.z + fz * A * i + rz * B * j;
    let h = level(x, z, t) + c.ride + (c.foil ? c.foil * (b.lift || 0) : 0);
    if (!deep) { const g = landH(x, z) + c.draft; if (g > h) { h = g; touch++; } }
    y += h / 9; up += i * h / (6 * A); side += j * h / (6 * B);
  }
  return { y, up, side, touch: touch / 9 };
}

// Moves a boat's height and tilt on by dt at time t. The hull is a damped spring held to that plane: it follows long swell, lags behind
// steep seas, and never falls faster than it would through the air. heel: tilt to the right the wind adds.
// Returns the slope ahead (up is positive), and the share of the hull on the ground
// level(x, z, t): the height of the water there
export function stepBoat(b, dt, t, landH, heel = 0, level = swellY) {
  const c = BOATS[b.type], s = support(b, t, landH, level), lean = mix(c.lean, 1, s.touch);
  const tilt = (v) => clamp(atan2(v, 1) * lean, -TILT_MAX, TILT_MAX);
  const want = [s.y, tilt(s.up), clamp(tilt(s.side) - heel * (1 - s.touch), -TILT_MAX, TILT_MAX)];
  let p = poses.get(b);
  if (!p || t - p.t > 0.3 || t < p.t || abs(want[0] - p.at[0]) > 3) { p = { at: [...want], v: [0, 0, 0], was: want, t }; poses.set(b, p); }
  if (dt > 1e-4) {
    const n = Math.ceil(dt / 0.02), h = dt / n;
    for (let i = 0; i < 3; i++) {
      const w = i ? c.sway : c.heave, vw = clamp((want[i] - p.was[i]) / dt, i ? -2 : -8, i ? 2 : 8); // how fast the water itself moves
      for (let k = 1; k <= n; k++) {
        let a = w * w * (mix(p.was[i], want[i], k / n) - p.at[i]) + 2 * DAMP * w * (vw - p.v[i]);
        if (!i) a = max(a, -9.81);
        p.v[i] += a * h; p.at[i] += p.v[i] * h;
      }
    }
  }
  p.was = want; p.t = t; b.y = p.at[0];
  p.q = qMul(qAxis(0, 1, 0, b.rot), qMul(qAxis(1, 0, 0, p.at[1]), qAxis(0, 0, 1, p.at[2])));
  return { slope: s.up, touch: s.touch };
}

// What drives a boat: speed it makes for, share of the sail's power, heel, and the point of sailing. wind: direction it blows to xz,
// strength 0..1; rowing: 1 ahead, -1 astern; k: sea state (sea.k) against the worst there is
export function driveBoat(b, wind, str, rowing, t, k) {
  const c = BOATS[b.type], lvl = c.paddled ? 0 : b.sail || 0, [fx, fz, rx, rz] = ways(b.rot);
  const slow = 1 - c.rough * min(1, k) ** 2;
  if (!lvl) {
    const stroke = 0.86 + 0.14 * sin(t * 5.2);
    return { speed: (rowing > 0 ? c.row : rowing < 0 ? -c.back : 0) * stroke * slow, power: 0, heel: 0, label: c.paddled ? 'Paddling' : rowing > 0 ? 'Rowing Fwd' : rowing < 0 ? 'Rowing Back' : 'Rowing' };
  }
  const dot = fx * wind[0] + fz * wind[1], heel = c.heel * SAIL_FRAC[lvl] * str * (rx * wind[0] + rz * wind[1]); // +1 tailwind, -1 headwind
  if (dot < c.close) return { speed: 0.7 + (rowing > 0 ? 1.4 : 0), power: 0.08, heel, label: 'Headwind!' };
  const power = clamp(SAIL_FRAC[lvl] * str * clamp(0.45 + 0.55 * (dot - c.close) / (1 - c.close), 0.35, 1), 0, 1);
  return { speed: c.sail * power * slow * (rowing < 0 ? 0.35 : 1), power, heel, label: dot > 0.45 ? 'Tailwind' : 'Crosswind' };
}

// points around the hull that must be clear of land: the bow first
export function hullPoints(type) {
  const { len, wid, slim } = BOATS[type], w = wid * 0.88;
  if (slim) return [[0, -len * 0.5], [0, len * 0.5], [0, 0]]; // its ends slide along a bank
  return [[0, -len], [w, -len * 0.75], [-w, -len * 0.75], [w, len * 0.85], [-w, len * 0.85], ...(len > 5 ? [[wid, -len * 0.4], [-wid, -len * 0.4], [wid, len * 0.45], [-wid, len * 0.45]] : []), ...(len > 2.5 ? [[wid, 0], [-wid, 0]] : [])];
}
