// ============================================================================
// blaze: how fire spreads, and what it does to wooden buildings
// ============================================================================
import { atan2, cos, exp, hypot, max, min, sin, sstep } from '../engine/math.js';
import { PIECE_MAP } from '../game/buildings.js';
import { WARM, flicker } from './fire.js';
import { packBurn } from './burning.js';

const MAX_ALIGHT = 14, SMOULDER = 30;

// wood and thatch burn; stone, metal, living heartwood and machines do not, nor do crates (they hold too much of your work).
// burn: seconds until it falls; catches: heat it takes; flames: [x, y, z, radius, height] in the piece's own frame
export const FUEL = {
  roof: { burn: 55, catches: 0.6, flames: [[0, 0.72, 0, 0.75, 2.2], [-0.9, 0.3, 0.9, 0.5, 1.6], [0.9, 1.15, -0.8, 0.5, 1.7]] },
  crude_bed: { burn: 45, catches: 0.6, flames: [[0, 0.2, 0, 0.55, 1.5]] },
  bed: { burn: 75, catches: 0.9, flames: [[0, 0.5, 0, 0.55, 1.6]] },
  door: { burn: 80, catches: 1, flames: [[0.61, 0.2, 0.2, 0.4, 1.9], [0.61, 0.6, -0.2, 0.38, 1.8]] },
  wall: { burn: 105, catches: 1, flames: [[-0.6, 0.15, 0.3, 0.48, 2.3], [0.6, 0.5, -0.3, 0.48, 2.4], [0, 2.6, 0, 0.55, 1.7]] },
  doorway: { burn: 105, catches: 1, flames: [[-1.06, 0.2, 0.28, 0.4, 2.2], [0, 2.75, 0, 0.55, 1.6], [1.06, 0.5, -0.28, 0.4, 2.2]] },
  floor: { burn: 115, catches: 1.1, flames: [[0.6, 0, 0.5, 0.6, 1.5], [-0.7, 0, -0.6, 0.55, 1.4]] },
  foundation: { burn: 130, catches: 1.3, flames: [[0.6, 0, 0.5, 0.6, 1.5], [-0.7, 0, -0.6, 0.55, 1.4]] },
  ramp: { burn: 120, catches: 1, flames: [[0, 1.5, 0, 0.7, 1.9], [0, 0.5, 1, 0.5, 1.4], [0, 2.6, -1.1, 0.55, 1.6]] },
  pillar: { burn: 115, catches: 1, flames: [[0, 0.8, 0, 0.3, 1.9], [0, 2.4, 0, 0.3, 1.5]] },
  workbench: { burn: 90, catches: 1, flames: [[0, 0.9, 0, 0.55, 1.5]] },
};
export const fuelOf = (b) => { const m = b.matTier || PIECE_MAP[b.type]?.defaultMat; return !m || m === 'wood' ? FUEL[b.type] : undefined; };
// instance number for a piece: 100 tells charred timber from a raft's sail, which uses small numbers
export const burnAux = (b) => (b.fire && (b.fire.p > 0.004 || b.fire.glow > 0.05) ? 100 + packBurn(b.fire.p * 0.9, b.fire.glow) : 0);
const NUMS = ['p', 'heat', 'soak', 'age', 'glow', 'gen'];
// fire kept in a save, or nothing if it is not sound
export function cleanFire(b) { const f = b.fire; if (f !== undefined && !(f && typeof f === 'object' && fuelOf(b) && NUMS.every((k) => Number.isFinite(f[k])))) delete b.fire; return b; }
export const refundPart = (b) => 1 - min(1, b.fire?.p || 0);

// burning: the trees (burning.js). rainAt(x, z) 0..1; rainOn(b): the same, 0 under a roof. loaded(b): is it in view.
// painted(b): its look changed; caught(b); fell(b)
export function createBlaze({ burning, rainAt, rainOn, chunksNear, loaded, painted, caught, fell, rnd = Math.random }) {
  const warm = new Map(), wet = new WeakMap(), alight = [];
  let nAlight = 0;

  function light(b, gen) {
    if (!fuelOf(b) || b.fire?.on || nAlight >= MAX_ALIGHT) return false;
    b.fire = { on: true, p: b.fire?.p || 0, heat: 0, soak: 0, age: 0, glow: 0, gen }; nAlight++;
    caught(b);
    return true;
  }
  const put = (b) => { const f = b.fire; f.on = false; f.heat = 0; f.age = 0; };

  const api = {
    light,
    get alight() { return alight; },
    // once a second or so. wind: [x, z], length 0..1. harm: may buildings burn
    tick(dt, buildings, wind, harm = true) {
      const str = hypot(wind[0], wind[1]), ux = str ? wind[0] / str : 1, uz = str ? wind[1] / str : 0;
      const src = burning().sources();
      alight.length = 0;
      for (let i = buildings.length - 1; i >= 0; i--) {
        const b = buildings[i], f = b.fire, F = f && fuelOf(b);
        if (!F || !loaded(b)) continue;
        if (!f.on) { if (f.glow > 0) { f.glow = max(0, f.glow - dt / SMOULDER); painted(b); } f.soak = max(0, f.soak - dt / 40); if (f.glow > 0) alight.push(b); continue; }
        let w = wet.get(b);
        if (!w || (w.t -= dt) <= 0) wet.set(b, w = { t: 3, r: rainOn(b) });
        f.age += dt; f.p += dt / F.burn * sstep(0, 8, f.age) * (1 - 0.5 * min(1, f.soak)); f.glow = max(f.glow, sstep(0, 12, f.age));
        f.soak = w.r ? f.soak + w.r * dt / 24 : max(0, f.soak - dt / 40);
        if (f.soak >= 1 || !harm) put(b);
        else if (f.p >= 1) { buildings.splice(i, 1); fell(b); continue; }
        else src.push({ x: b.x, y: b.y + F.flames[0][1], z: b.z, r: 0, k: sstep(2, 14, f.age) * (1 - 0.6 * f.soak), gen: f.gen, thatch: b.type === 'roof' });
        alight.push(b); painted(b);
      }
      nAlight = alight.reduce((n, b) => n + (b.fire.on ? 1 : 0), 0);

      const got = new Set(); // what is being warmed now; the rest cools
      const heatB = (b, q, gen) => {
        const f = b.fire ||= { on: false, p: 0, heat: 0, soak: 0, age: 0, glow: 0, gen };
        got.add(b); f.heat += q * (1 - min(1, f.soak)); f.gen = gen;
        if (f.heat >= fuelOf(b).catches) { f.heat = fuelOf(b).catches; light(b, gen); }
      };
      const heatT = (chunk, nd, q, gen) => {
        const h = (warm.get(nd) || 0) + q; got.add(nd); warm.set(nd, h);
        if (h >= 1 && burning().ignite(chunk, nd, gen)) warm.delete(nd);
      };
      for (const s of src) {
        if (s.k < 0.05) continue;
        const rain = rainAt(s.x, s.z), dry = 1 - 0.85 * rain, near = chunksNear(s.x, s.z), gen = s.gen + 1;
        if (harm) for (const b of buildings) {
          const dx = b.x - s.x, dz = b.z - s.z, dy = b.y - s.y;
          if (dx * dx + dz * dz > 120 || b.fire?.on || !fuelOf(b)) continue;
          const d = hypot(dx, dz), gap = max(0, hypot(d, dy * 0.7) - 2.3 - s.r), along = d > 0.5 ? (dx * ux + dz * uz) / d * str : 0;
          if (gap > 7) continue;
          heatB(b, dt * 0.016 * s.k * (dy > 0.5 ? 1.5 : dy < -1.5 ? 0.5 : 1) * (1 + 0.8 * along) * exp(-gap / (0.8 + 1.6 * max(0, along))) * dry, gen);
        }
        const tame = 0.5 ** s.gen; // each tree set alight by another is less likely to pass it on, so a forest fire runs out
        for (const c of near) for (const nd of c.nodes || []) {
          const dx = nd.x - s.x, dz = nd.z - s.z;
          if (dx * dx + dz * dz > 200 || !burning().fit(nd)) continue;
          const d = hypot(dx, dz), gap = max(0, d - s.r - burning().crown(nd) - 0.5), along = (dx * ux + dz * uz) / max(d, 0.5) * str;
          const q = dt * 0.065 * s.k * tame * (1 + 0.8 * along) * exp(-gap / (0.7 + 2.2 * max(0, along))) * dry;
          if (q > 0.001) heatT(c, nd, q, gen);
        }
        // glowing scraps carried off by the wind: what they come down on is the highest thing there
        if (rnd() < dt * s.k * (s.thatch ? 0.12 : s.r ? 0.28 : 0.04)) {
          const a = atan2(uz, ux) + (rnd() - 0.5) * (str > 0.1 ? 1.2 : 6.2), far = s.r + 2 + rnd() ** 1.3 * (4 + 20 * str), x = s.x + cos(a) * far, z = s.z + sin(a) * far;
          let top = null;
          for (const b of buildings) if (hypot(b.x - x, b.z - z) < 1.8 && (!top || b.y > top.y)) top = b;
          const q = 1 - 0.6 * rain;
          if (top) { if (harm && fuelOf(top) && !top.fire?.on) heatB(top, q * (top.type === 'roof' || top.type === 'crude_bed' ? 0.4 : 0.15), gen); }
          else for (const c of chunksNear(x, z)) for (const nd of c.nodes || []) if (hypot(nd.x - x, nd.z - z) < 1.8 && burning().fit(nd)) heatT(c, nd, q * 0.3 * tame, gen);
        }
      }
      for (const b of buildings) if (b.fire && !b.fire.on && !got.has(b) && (b.fire.heat = max(0, b.fire.heat - dt / 45)) === 0 && b.fire.p === 0 && b.fire.soak === 0 && b.fire.glow === 0) delete b.fire;
      for (const [nd, h] of warm) if (!got.has(nd)) { if (h <= dt / 45 || nd.dead) warm.delete(nd); else warm.set(nd, h - dt / 45); }
    },
    // water landing: wets what is near, and puts out what it can. true if it fell on fire
    douse(buildings, x, y, z, amount = 0.2, r = 1.7) {
      let hit = burning().douse(x, y, z, amount);
      for (const b of buildings) {
        if (!fuelOf(b)) continue;
        const top = b.type === 'floor' || b.type === 'foundation' ? 0.6 : b.type === 'roof' ? 1.8 : 3.2;
        if (hypot(b.x - x, b.z - z) > r + 1.2 || y < b.y - 1.2 || y > b.y + top) continue;
        const f = b.fire; if (!f) continue;
        f.heat = 0; f.soak = min(1.2, f.soak + amount);
        if (f.on) { hit = true; if (f.soak >= 1) put(b); }
      }
      return hit;
    },
    near: (x, z, r) => alight.some((b) => b.fire?.on && hypot(b.x - x, b.z - z) < r) || burning().live.some((t) => !t.out && hypot(t.nd.x - x, t.nd.z - z) < r),
    emit(fires, t, wind, day, eye) {
      for (const b of alight) {
        const f = b.fire, F = fuelOf(b);
        if (!f || !F) continue;
        const c = cos(b.rot || 0), s = sin(b.rot || 0), seed = Math.abs(b.x * 3.7 + b.z * 1.9 + b.y) % 10, far = hypot(b.x - eye[0], b.z - eye[2]) > 45;
        let glow = 0;
        F.flames.forEach((q, k) => {
          if (k && far) return;
          const on = f.on ? sstep(k * 9, k * 9 + 8, f.age) * (1 - 0.6 * min(1, f.soak)) * (1 - 0.4 * sstep(0.85, 1, f.p)) : 0, z = 0.4 + 0.6 * on;
          const smoke = k ? 0 : f.on ? 0.35 + 0.5 * on : f.glow * 0.8;
          if (on < 0.02 && smoke < 0.03) return;
          glow += on;
          fires.add(b.x + q[0] * c + q[2] * s, b.y + q[1], b.z - q[0] * s + q[2] * c, q[3] * z, q[4] * z, { seed: seed + k * 2.3, on, lx: wind[0] * 0.4, lz: wind[1] * 0.4, smoke, sound: on * 0.5, far: 300, wild: true, top: 60 });
        });
        if (glow > 0.05) fires.light(b.x, b.y + 1.6, b.z, 26, WARM, min(1.7, 0.9 * glow) * flicker(t, seed) * (1 - 0.65 * day));
      }
    },
  };
  return api;
}
