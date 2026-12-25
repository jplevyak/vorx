// ============================================================================
// the flying carpet of the east: over everything, on spirit dew. It rises and falls with where you look. Rain grounds it, and whoever strikes you beats it down
// ============================================================================
import { abs, clamp, cos, hypot, max, min, PI, sin, TAU } from '../engine/math.js';

// glide, run: m/s; sink: how fast it comes down with no dew, or wet, and drift: how fast it still goes then; lasts: seconds of a drop at full speed; idle: the share it burns hanging still;
// climb: m/s up or down at most; high: the most it rises above what is under it; low: how near it lies to that; soaks, dries: seconds in full rain, and after it; wet: how much of that grounds it
export const CARPET = { glide: 7, run: 14, back: 3, drift: 1.8, pull: 5.5, sink: 3, lasts: 80, idle: 0.3, climb: 6, high: 40, low: 0.3, soaks: 5, dries: 12, wet: 0.5, eye: 1.25, half: 0.8 };
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI, toward = (v, to, by) => v + clamp(to - v, -by, by);

export const mountCarpet = (b) => ({ kind: 'carpet', b, name: 'Flying Carpet', x: b.x, y: b.y, z: b.z, yaw: wrap(b.rot + PI), speed: 0, vy: 0, air: false, over: 0, nose: 0, lean: 0, soak: 0, daze: 0, snag: 0, down: false });
export const dewOf = (b) => clamp(Number(b.dew) || 0, 0, 1);
export const grounded = (m) => m.soak >= CARPET.wet;
// struck: it drops, and loses its way for a moment; but within reach of the ground (SNAG.over, m) it is only dragged at, and climbs at a share of its pace (SNAG.climb) for a while (SNAG.lasts, s), so that a pack cannot hold it down. hurt: health lost
export const SNAG = { over: 3.5, climb: 0.4, lasts: 1.2 };
export const buffet = (m, hurt) => { if (m.over < SNAG.over) { m.snag = SNAG.lasts; m.speed *= 0.8; return; } m.daze = min(1.2, 0.5 + hurt * 0.02); m.vy = max(-9, min(m.vy, 0) - 2 - hurt * 0.1); m.speed *= 0.6; };

// e: under(x, y, z): what is beneath, ground, roof or water, or null; bar(x, y, z): solid there; ready(x, z): the land there is loaded and may be entered; rain: 0..1
// fwd, turn, look, tilt: how far up you look, rad; gallop, rise: 1 up, -1 down, 0; more(): another drop of dew from your pack, as a share of one, or 0
// Returns { turned, stopped: 'land' | 'wall' | '', landed: it has come down as you asked }
export function carpetStep(m, dt, e) {
  const { b } = m, out = { turned: 0, stopped: '', landed: false }; m.soak = clamp(m.soak + dt * (e.rain > 0.12 ? e.rain / CARPET.soaks : -1 / CARPET.dries), 0, 1); const wet = grounded(m);
  let dew = dewOf(b); if (dew <= 0 && !wet && (e.fwd || e.rise > 0 || m.over > 1)) dew = min(1, dew + e.more()); const lit = dew > 0 && !wet, run = e.gallop && e.fwd > 0;
  if (lit) dew = max(0, dew - dt / CARPET.lasts * (m.over < 0.5 && !e.fwd ? 0.02 : CARPET.idle + (1 - CARPET.idle) * min(1, abs(m.speed) / CARPET.run))); b.dew = dew;
  const steep = e.fwd > 0 && !m.down ? clamp(e.tilt, -1.1, 1.1) : 0, level = lit ? cos(steep * 0.8) : 1, pace = e.pace ?? 1;
  const want = m.down ? 0 : e.fwd > 0 ? (lit ? (run ? CARPET.run : CARPET.glide * min(1, e.fwd * 1.4)) * level * pace : CARPET.drift) : e.fwd < 0 ? -(lit ? CARPET.back : CARPET.drift * 0.6) : 0;
  m.speed = toward(m.speed, want, CARPET.pull * dt * (abs(want) < abs(m.speed) ? 1.4 : 1));
  const rate = 1.9 / (1 + abs(m.speed) * 0.05); let turn = 0; if (e.turn) { turn = clamp(e.turn, -1, 1) * rate * dt; out.turned = turn; } else if (e.fwd > 0) turn = -clamp(wrap(e.look - m.yaw), -rate * dt, rate * dt); m.yaw = wrap(m.yaw - turn);
  // up and down: where you look, or as you are told; above what lies ahead as well as what is beneath
  const sx = sin(m.yaw), sz = cos(m.yaw), at = (d) => e.under(m.x + sx * d, m.y, m.z + sz * d) ?? -1e9, here = at(0); let floor = here; for (const d of [2, 4.5, 8]) if (m.speed > 1 && d < 1.5 + m.speed * 0.7) floor = max(floor, min(at(d), m.y + 12)); // a cliff ahead: it starts up in time
  let vy = 0; if (!lit) vy = -CARPET.sink; else if (m.down) vy = -CARPET.climb * 0.7; else { vy = clamp((e.rise || 0) * CARPET.climb * 0.8 + (abs(steep) > 0.12 ? sin(steep) * max(3, m.speed) * 1.1 : 0), -CARPET.climb, CARPET.climb); }
  if (m.daze > 0) { m.daze -= dt; vy = min(vy, -4); }
  if (m.snag > 0) { m.snag -= dt; if (vy > 0) vy *= SNAG.climb; }
  if (vy > 0) vy *= clamp((here + CARPET.high - m.y) / 4, 0, 1); else if (vy < 0 && m.y > here + CARPET.high + 1) vy = min(vy, -1);
  const low = floor + CARPET.low + (lit && m.speed > 2 ? 0.5 : 0); if (lit && m.y < low) vy = max(vy, min(CARPET.climb * 1.6, (low - m.y) * 5));
  m.vy += (vy - m.vy) * (1 - Math.exp(-dt * 5));
  // where it can go: straight on, or along what is in the way
  const free = (x, y, z) => { for (const [o, h] of [[0, 0.35], [0, 1.7], [CARPET.half + 0.3, 0.7]]) if (e.bar(x + sx * o * Math.sign(m.speed || 1), y + h, z + sz * o * Math.sign(m.speed || 1))) return false; return true; };
  const step = m.speed * dt; let went = abs(step) < 1e-7;
  for (const s of went ? [] : [0, 0.5, -0.5, 1, -1]) {
    const x = m.x + sin(m.yaw + s) * step * cos(s), z = m.z + cos(m.yaw + s) * step * cos(s); if (!e.ready(x, z)) { out.stopped ||= 'land'; continue; }
    if (!free(x, m.y, z) && free(m.x, m.y, m.z)) { out.stopped ||= 'wall'; continue; } m.x = x; m.z = z; went = true; if (!s) out.stopped = ''; break;
  }
  if (!went) m.speed *= 1 - min(1, dt * 8); if (out.stopped === 'wall' && lit && e.fwd > 0 && !m.down) m.vy = max(m.vy, CARPET.climb * 0.6); // up and over
  const y = m.y + m.vy * dt, g = e.under(m.x, m.y, m.z) ?? -1e9; if (m.vy > 0 && e.bar(m.x, y + 1.9, m.z) && !e.bar(m.x, m.y + 1.9, m.z)) m.vy = 0; else m.y = y;
  if (m.y <= g + CARPET.low) { m.y = lit ? min(g + CARPET.low, m.y + CARPET.climb * 1.6 * dt) : max(m.y, g + 0.1); if (g + CARPET.low - m.y > 1.2) m.y = g + CARPET.low; m.vy = max(m.vy, 0); }
  m.over = m.y - g; m.air = m.over > 1.6; if (m.down && m.over < 0.7 && abs(m.speed) < 3) { m.down = false; out.landed = true; }
  m.nose += (clamp(m.vy * 0.05 - (want - m.speed) * 0.015, -0.4, 0.4) - m.nose) * (1 - Math.exp(-dt * 4)); m.lean += (clamp(turn / max(dt, 1e-4) * abs(m.speed) * 0.03, -0.45, 0.45) - m.lean) * (1 - Math.exp(-dt * 4));
  Object.assign(b, { x: m.x, y: m.y, z: m.z, rot: wrap(m.yaw - PI), nose: m.nose, lean: m.lean }); return out;
}
// left, in the air or not, it settles on what is beneath
export const parkCarpet = (m, under) => { const g = under?.(m.x, m.y, m.z); Object.assign(m.b, { nose: 0, lean: 0 }); if (g !== null && g > -1e8) m.b.y = g + CARPET.low; m.speed = 0; };
// how far over the head of what stands on the ground at y your feet are, before it can no longer reach you
export const outOfReach = (feet, y, scale = 1) => feet - y > 2 + 1.3 * scale;
// how far off it notices you by: height counts, but not a storey
export const farFrom = (flat, feet, y) => hypot(flat, max(0, feet - y - 3));
