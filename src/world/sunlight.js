// ============================================================================
// where the light comes from: the sun by day, a high moon by night
// ============================================================================
import { TAU, cos, hypot, max, sin, sstep } from '../engine/math.js';

const TURN = 0.04, FADE = 0.13; // the height of the sun at which moon and sun change places, and how far from that either is at its full strength

// t: time of day, 0 = midnight. sunY: height of the sun; dir: towards the light; k: how much of it there is. It changes sides at one moment,
// when there is none, or every shadow would turn about before your eyes
export function lightAt(t) {
  const a = (t - 0.25) * TAU, sunY = sin(a), sunX = cos(a), night = sunY < TURN; // 0 at sunrise, PI/2 at noon, PI at sunset
  const x = night ? -sunX * 0.7 : sunX, y = night ? max(-sunY * 0.85, 0.35) : max(sunY, 0.14), z = night ? 0.28 : -0.32, l = hypot(x, y, z);
  return { sunY, dir: [x / l, y / l, z / l], k: sstep(0, FADE, night ? TURN - sunY : sunY - TURN) };
}
