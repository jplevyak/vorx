// ============================================================================
// past the air: the stars, the moon going by, and one small light, painted on a flat canvas for the first ending
// ============================================================================
import { TAU, clamp, cos, hypot, max, min, mix, sin, sqrt, sstep } from '../engine/math.js';

const lot = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const KNOCKS = [44.6, 45.2, 45.8, 47.6, 48.2, 48.8]; // the light jumps at each

// the moon, lit from the upper left: craters are dents in a ball, dark and bright by which way their sides face
export function moonPicture(size) {
  const rnd = lot(77), px = new Uint8ClampedArray(size * size * 4), sun = [-0.62, -0.42, 0.66], pits = [], seas = [];
  const on = () => { const a = rnd() * TAU, z = rnd() * 1.1 - 0.1, r = sqrt(max(0, 1 - z * z)); return [r * cos(a), r * sin(a), z]; };
  for (let i = 0; i < 70; i++) pits.push([...on(), 0.025 + 0.16 * rnd() ** 4]); for (let i = 0; i < 9; i++) seas.push([...on(), 0.2 + 0.25 * rnd()]);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5) / size * 2 - 1, y = (j + 0.5) / size * 2 - 1, rr = x * x + y * y; if (rr > 1) continue;
    const z = sqrt(1 - rr); let nx = x, ny = y, nz = z, shade = 0.82;
    for (const [a, b, c, r] of seas) shade -= 0.2 * sstep(r, r * 0.5, hypot(x - a, y - b, z - c));
    for (const [a, b, c, r] of pits) { const dx = x - a, dy = y - b, dz = z - c, d = hypot(dx, dy, dz) / r; if (d > 1.25) continue; const k = d < 0.85 ? 0.75 * d : -1.5 * (1.25 - d); nx -= dx / r * k; ny -= dy / r * k; nz -= dz / r * k; }
    const l = hypot(nx, ny, nz), lit = max(0, (nx * sun[0] + ny * sun[1] + nz * sun[2]) / l) * shade, o = (j * size + i) * 4, edge = min(1, (1 - sqrt(rr)) * size * 0.4);
    px[o] = 12 + 226 * lit; px[o + 1] = 13 + 222 * lit; px[o + 2] = 18 + 212 * lit; px[o + 3] = 255 * edge;
  }
  return px;
}

export function createSpace(canvas) {
  const c = canvas.getContext('2d'), rnd = lot(4242), stars = Array.from({ length: 900 }, () => [rnd(), rnd(), rnd() ** 3, rnd(), rnd() * 9]); let moon = null;
  function glow(x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.25, `rgba(${rgb},${a * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  return {
    ready() { if (moon) return; const S = 384; moon = document.createElement('canvas'); moon.width = moon.height = S; moon.getContext('2d').putImageData(new ImageData(moonPicture(S), S, S), 0, 0); },
    // t: the second of the scene
    paint(t) {
      const w = canvas.width = Math.round(canvas.clientWidth * min(2, devicePixelRatio || 1)), h = canvas.height = Math.round(canvas.clientHeight * min(2, devicePixelRatio || 1)), s = t - 32;
      c.fillStyle = '#010206'; c.fillRect(0, 0, w, h);
      for (const [x, y, size, tint, ph] of stars) {
        const X = (((x - s * (0.0012 + 0.0022 * size)) % 1) + 1) % 1 * w, r = h * (0.0007 + 0.0021 * size), a = (0.35 + 0.65 * size) * (0.85 + 0.15 * sin(t * 1.3 + ph));
        c.fillStyle = tint > 0.75 ? `rgba(255,226,190,${a})` : tint < 0.3 ? `rgba(180,208,255,${a})` : `rgba(240,245,255,${a})`; c.beginPath(); c.arc(X, y * h, r, 0, TAU); c.fill();
      }
      const near = clamp(s / 14, 0, 1), R = h * mix(0.2, 0.62, near ** 1.6), mx = mix(w * 0.74, -h * 0.75, near ** 2.1), my = h * mix(0.4, 0.62, near); if (near < 1) c.drawImage(moon, mx - R, my - R, R * 2, R * 2);
      const burn = 1 - sstep(32.4, 34, t); if (burn > 0) { const g = c.createLinearGradient(0, h, 0, h * 0.55); g.addColorStop(0, `rgba(255,140,50,${0.7 * burn * (0.85 + 0.15 * sin(t * 41))})`); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
      const seen = sstep(43, 44.6, t); if (seen > 0) { // it is small, then nearer, and in the end it turns this way
        let beat = 0; for (const k of KNOCKS) if (t >= k) beat = max(beat, Math.exp(-(t - k) * 5)); const come = sstep(46.4, 54, t), turn = sstep(56.4, 58.6, t), x = w * mix(0.62, 0.5, come), y = h * mix(0.36, 0.45, come), r = h * (0.004 + 0.008 * come + 0.02 * turn);
        glow(x, y, r * (9 + 10 * beat) + h * 0.9 * turn ** 2, '255,196,120', seen * (0.5 + 0.5 * max(beat, turn))); c.fillStyle = `rgba(255,240,215,${seen})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    },
  };
}
