// ============================================================================
// insects: swarms of small flies that catch the sun and butterflies by day, fireflies by night
// ============================================================================
// This picks where a swarm is, and for how long; each insect's own flight is worked out in the shader (vsMidge, vsFlutter, vsFirefly in wgsl.js)
import { abs, clamp, floor, hypot, sstep } from '../engine/math.js';
import { biomeAt, hash2u } from './terrain.js';

export const MAX_SWARMS = 24, SWARM_FLOATS = 8;
// many: insects in a swarm (at most); odds: share of the places that hold one at a time, in good country; far: seen up to here
export const SWARMS = { day: { many: 30, odds: 0.05, far: 38 }, night: { many: 12, odds: 0.06, far: 62 }, wing: { many: 4, odds: 0.06, far: 45 } };
const KINDS = Object.keys(SWARMS), SALT = { day: 4000, night: 4004, wing: 50000 };
export const SWARM_KINDS = KINDS.length;
const CELL = 13, LIFE = 75; // metres between places; seconds a swarm stays at one

// how far the hour and the weather bring them out, 0..1. day: daylight 0..1; here: the weather; str: wind 0..1
export function insectMood(day, here, str) {
  const fair = clamp(1 - here.rain * 6, 0, 1) * (1 - here.storm) * (1 - here.cold) * sstep(1, 0.72, str);
  const sunny = fair * sstep(0.45, 0.85, day) * (1 - 0.7 * here.fog);
  return { day: sunny, wing: sunny, night: fair * sstep(0.22, 0.02, day) };
}

// how much they like a place: low green country, not beaches, peaks, deserts or battlefields; most of all the east
export function insectHome(x, z, snow) {
  const { h, moist, card } = biomeAt(x, z);
  return sstep(2, 3.2, h) * sstep(24, 17, h) * sstep(snow - 1, snow - 6, h) * sstep(0.25, 0.5, moist)
    * (1 - 0.6 * card.wN) * (1 - 0.7 * card.warZone) * (1 + 0.6 * card.wE);
}

// butterflies: rather more than half are alone, the others in threes and fours
const groupOf = (r) => (r < 0.58 ? 1 : r < 0.8 ? 3 : 4);

export function createInsects({ landH, snowLine }) {
  const data = new Float32Array(MAX_SWARMS * SWARM_FLOATS * SWARM_KINDS), known = new Map(); // MAX_SWARMS of each kind in turn

  // the swarm at a place in its nth stay, or null
  function swarm(kind, i, j, n, cold) {
    const key = `${kind}${i},${j},${n}`;
    let s = known.get(key);
    if (s !== undefined) return s;
    const salt = SALT[kind] + (n % 5000) * 8, r = hash2u(i, j, salt);
    s = null;
    if (r < SWARMS[kind].odds * 1.6) {
      const x = (i + 0.15 + 0.7 * hash2u(i, j, salt + 1)) * CELL, z = (j + 0.15 + 0.7 * hash2u(i, j, salt + 2)) * CELL;
      if (r < SWARMS[kind].odds * insectHome(x, z, snowLine(x, z, cold))) {
        const y = landH(x, z), gx = (landH(x + 2, z) - landH(x - 2, z)) / 4, gz = (landH(x, z + 2) - landH(x, z - 2)) / 4;
        if (hypot(gx, gz) < 0.6) s = { x, y, z, gx, gz, seed: hash2u(i, j, salt + 3), many: kind === 'wing' ? groupOf(hash2u(i, j, salt + 4)) : 0 };
      }
    }
    if (known.size > 1500) known.clear();
    known.set(key, s);
    return s;
  }

  const api = {
    data, n: { day: 0, night: 0, wing: 0 },
    // fills data for time t around the viewer: x, y, z, how many of them are out, slope of the ground xz, seed,
    // and for butterflies how many fly together + how much of their stay has passed
    update(t, x, z, mood, buildings, cold = 0) {
      for (const [slot, kind] of KINDS.entries()) {
        const { far } = SWARMS[kind], R = Math.ceil(far / CELL), ci = floor(x / CELL), cj = floor(z / CELL);
        let n = 0;
        if (mood[kind] > 0.01) for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
          const u = t / LIFE + hash2u(i, j, 3999) * 7, age = u - floor(u), s = swarm(kind, i, j, floor(u), cold);
          if (!s || n >= MAX_SWARMS) continue;
          const d = hypot(s.x - x, s.z - z);
          const out = mood[kind] * sstep(0, 0.14, age) * sstep(1, 0.86, age) * sstep(far, far * 0.8, d);
          if (out < 0.01 || buildings.some((b) => abs(b.x - s.x) < 5 && abs(b.z - s.z) < 5)) continue;
          data.set([s.x, s.y, s.z, out, s.gx, s.gz, s.seed, s.many + age], (slot * MAX_SWARMS + n++) * SWARM_FLOATS);
        }
        api.n[kind] = n;
      }
    },
  };
  return api;
}
