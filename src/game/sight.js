// ============================================================================
// Glasses to see far with: how near they bring things, and which of the things out there you are looking at
// ============================================================================
import { abs, atan2, hypot, max, min } from '../engine/math.js';

// zoom: how many times nearer; places, beasts: how far off, in m of clear day, it can make out what a landmark or an animal is
export const GLASSES = {
  looking_tube: { zoom: 3, places: 1400, beasts: 130 },
  spyglass:     { zoom: 6, places: 3200, beasts: 260 },
};
export const PACE = 0.5; // of your walk, with a glass at your eye

// how much of that is left in fog, rain and the dark. w: weather.here; day: 0..1
export const clearness = (w, day) => (1 - 0.85 * min(1, w.fog || 0)) * (1 - 0.45 * min(1, w.rain || 0)) * (0.55 + 0.45 * day);

// Of things { x, y, z, r, h, far }: the one nearest the middle of the glass, or null. eye: { x, y, z, yaw, pitch }, as the player's; slack: how far off the middle it may be, radians. seen(t): whether nothing hides it, asked only of the best
export function lookedAt(things, eye, slack, seen = () => true) {
  const hits = [];
  for (const t of things) {
    const dx = t.x - eye.x, dz = t.z - eye.z, d = hypot(dx, dz); if (d < 1 || d > t.far) continue;
    let side = abs(atan2(dx, -dz) - eye.yaw) % (2 * Math.PI); side = max(0, min(side, 2 * Math.PI - side) - (t.r || 0) / d);
    const lo = atan2(t.y - eye.y, d), hi = atan2(t.y + (t.h || 0) - eye.y, d), up = max(0, lo - eye.pitch, eye.pitch - hi), off = hypot(side, up);
    if (off < slack) hits.push({ t, d, off });
  }
  hits.sort((a, b) => a.off - b.off || a.d - b.d);
  for (const h of hits.slice(0, 4)) if (seen(h.t, h.d)) return { thing: h.t, d: h.d };
  return null;
}

// whether the land lies below the line from the eye to a point, but for the last `near` m
export function landClear(landH, eye, x, y, z, near = 0) {
  const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = hypot(dx, dz); let s = 6;
  while (s < d - near) { const k = s / d; if (landH(eye.x + dx * k, eye.z + dz * k) > eye.y + dy * k) return false; s += max(5, min(s, d - s) * 0.05); }
  return true;
}

// Goggles, worn on the head: they lift the dark, and frame what lives with its health and what hurts it. steps: how near each press of the key brings things
export const GOGGLES = { id: 'arm_enh_goggles', cell: 'energy_cell', lasts: 25, steps: [1, 3], far: 90, most: 8, gain: 7 };
// what a press of the key does: off, on, on and nearer, off. step: -1 when off
export const nextStep = (step) => (step + 1 < GOGGLES.steps.length ? step + 1 : -1);
// how much longer the picture is exposed: none by day, `gain` times in the black of night or under the ground
export const nightGain = (day, below) => GOGGLES.gain ** max(1 - day, below ? 0.8 : 0);
// where a thing r wide and h high at x, y, z is on a screen of W by H: { x, y, w, h } about its middle, or null. v: { x, y, z, f, r, u, tx, ty }, the eye, its axes, and half of what it sees as slopes
export function frameOf(v, x, y, z, r, h, W, H) {
  const dx = x - v.x, dy = y + h / 2 - v.y, dz = z - v.z, d = dx * v.f[0] + dy * v.f[1] + dz * v.f[2]; if (d < 1) return null;
  const sx = (dx * v.r[0] + dy * v.r[1] + dz * v.r[2]) / (d * v.tx), sy = (dx * v.u[0] + dy * v.u[1] + dz * v.u[2]) / (d * v.ty); if (abs(sx) > 1.05 || abs(sy) > 1.05) return null;
  return { x: (1 + sx) * W / 2, y: (1 - sy) * H / 2, w: min(W * 0.6, max(18, r * 2.2 * W / (2 * d * v.tx))), h: min(H * 0.8, max(18, h * H / (2 * d * v.ty))) };
}
