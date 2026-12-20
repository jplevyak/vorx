// ============================================================================
// burning: trees set alight, what is left of them, and which ones the world remembers
// ============================================================================
import { exp, floor, hypot, max, min, sstep } from '../engine/math.js';
import { WARM, flicker } from './fire.js';

const BURN = 85, COOL = 26, MAX_BURNING = 7; // seconds in the dry, seconds the embers glow on, trees at once
const TOWN = 9, CLEAR = 14; // lightning keeps this far from anything built, and from you

// per kind, at scale 1: node radius (to find the scale from), height, and its flames as
// [x, y, z, radius, height, from, to]: where, how big, and the part of the burn it lasts. Palms: x and z are from the crown.
const FORM = {
  oaks: { r: 0.75, top: 10, flames: [
    [0.2, 5.8, 0.1, 1.44, 4.88, 0, 0.62], [1.9, 4.5, 0.7, 1.19, 3.75, 0.07, 0.58], [-1.7, 4.4, 1.3, 1.19, 3.88, 0.1, 0.66], [0.1, 4.6, -2, 1.12, 3.5, 0.14, 0.6],
    [0, 2.1, 0, 0.75, 3.25, 0.12, 0.88], [0, 0.1, 0, 0.78, 2.38, 0.2, 1]] },
  pines: { r: 0.62, top: 12, flames: [
    [0, 8.2, 0, 0.94, 5.25, 0, 0.55], [0.3, 5.2, 0.2, 1.31, 4.75, 0.06, 0.64], [-0.5, 2.7, -0.5, 1.38, 4.12, 0.13, 0.74], [0, 0.1, 0, 0.69, 2.75, 0.2, 1]] },
  palms: { r: 0.55, top: 8, crown: true, flames: [[0, 7.4, 0, 1.35, 3.6, 0, 0.7], [0.9, 7.0, 0.8, 0.8, 2.4, 0.05, 0.5], [-0.9, 7.0, -0.9, 0.8, 2.4, 0.08, 0.54], [0, 3.4, 0, 0.45, 2.6, 0.16, 0.85], [0, 0.1, 0, 0.6, 2.1, 0.24, 1]] },
  fanPalms: { r: 0.55, top: 6, crown: true, flames: [[0, 5.1, 0, 1.25, 3.3, 0, 0.7], [0.8, 4.7, -0.8, 0.75, 2.2, 0.06, 0.52], [0, 2.3, 0, 0.42, 2.2, 0.16, 0.85], [0, 0.1, 0, 0.55, 1.9, 0.24, 1]] },
  // the trunk and crown of an orchard tree; the others are drawn to its scale
  fruitTrees: { r: 0.84, top: 4.2, flames: [[0.1, 2.5, 0, 0.8, 2.6, 0, 0.6], [0.8, 2.1, 0.4, 0.6, 1.9, 0.07, 0.56], [-0.7, 2.1, -0.5, 0.6, 1.9, 0.1, 0.62], [0, 0.1, 0, 0.4, 1.8, 0.18, 1]] },
};
const WOODY = /^(wood|.*_(timber|wood|log|bough))$/; // what fire leaves

// the instance's fourth number: whole part how brightly it glows (in tenths, doubled), remainder how charred it is
export const packBurn = (char, ember) => 0.98 * min(1, max(0, char)) + 2 * floor(min(1, max(0, ember)) * 10);

// rain(x, y, z): how hard it rains there, 0..1. paint(chunk, node, value): show it. crown(chunk, node): top of a bent trunk
export function createBurning({ rain, paint, crown }, saved) {
  const marks = new Map(); // id -> how charred; a tree still burning counts as burnt through when the game is saved
  const live = [];
  if (Array.isArray(saved)) for (const m of saved) if (Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1])) marks.set(m[0], min(1, max(0, m[1])));

  const scaleOf = (nd) => nd.r / FORM[nd.bufKind].r;
  function scorch(nd, char) {
    if (!nd.whole) nd.whole = { name: nd.name, drops: nd.drops, maxHp: nd.maxHp };
    nd.scorched = true; nd.name = `Scorched ${nd.whole.name}`;
    nd.drops = Object.fromEntries(Object.entries(nd.whole.drops).filter(([k]) => WOODY.test(k)).map(([k, n]) => [k, max(1, Math.ceil(n * (1 - 0.5 * char)))]));
    nd.maxHp = max(1, Math.round(nd.whole.maxHp * (1 - 0.4 * char))); nd.hp = min(nd.hp, nd.maxHp);
  }

  const api = {
    live,
    crown: (nd) => 2.3 * scaleOf(nd), // how far its branches reach, about
    // where the fire can spread from: r, how wide it is; k, how fierce; gen, how many trees it has come through
    sources: () => live.filter((b) => !b.out).map((b) => ({ x: b.nd.x, y: b.nd.y + 3 * b.s, z: b.nd.z, r: 2.3 * b.s, k: sstep(0.04, 0.14, b.p) * (1 - sstep(0.6, 0.9, b.p)) * (1 - 0.4 * b.wet), gen: b.gen })),
    // water thrown at one; a big tree takes more. Put out early, it keeps what had not yet burnt
    douse(x, y, z, amount) {
      let hit = false;
      for (const b of live) if (!b.out && hypot(b.nd.x - x, b.nd.z - z) < 1 + b.s && y < b.nd.y + 6 * b.s) {
        hit = true; b.poured += amount * 0.45 / b.s;
        if (b.poured >= 1) { b.out = true; b.nd.alight = false; marks.set(b.nd.id, b.char); scorch(b.nd, b.char); }
      }
      return hit;
    },
    // a tree that can be set alight
    fit: (nd) => nd.type === 'tree' && !nd.dead && !nd.scorched && !nd.alight && nd.bufKind in FORM,
    ignite(chunk, nd, gen = 0) {
      if (!api.fit(nd) || live.length >= MAX_BURNING) return false;
      const s = scaleOf(nd), form = FORM[nd.bufKind], top = form.crown ? crown(chunk, nd) : [nd.x, nd.y + form.top * s, nd.z];
      nd.alight = true; nd.whole = { name: nd.name, drops: nd.drops, maxHp: nd.maxHp }; nd.name = `Burning ${nd.name}`;
      live.push({ chunk, nd, s, form, top, p: 0, char: 0, ember: 0, wet: 0, poured: 0, gen, out: false, drawn: 0, seed: (Math.abs(nd.x * 7.3 + nd.z * 3.1) % 10) });
      marks.set(nd.id, 0);
      return true;
    },
    // of the trees in these chunks, the one a bolt coming down at (x, z) would take: the tallest, unless another is much nearer
    target(chunks, x, z, eye, buildings) {
      let best = null, score = -1e9;
      for (const chunk of chunks) for (const nd of chunk.nodes || []) {
        if (!api.fit(nd)) continue;
        const d = hypot(nd.x - x, nd.z - z), v = FORM[nd.bufKind].top * scaleOf(nd) + nd.y * 0.5 - d * 0.4;
        if (d > 28 || v <= score || hypot(nd.x - eye[0], nd.z - eye[2]) < CLEAR || buildings.some((b) => hypot(b.x - nd.x, b.z - nd.z) < TOWN)) continue;
        best = { chunk, nd }; score = v;
      }
      return best;
    },
    // rain does not save a tree that burns from the inside, but it burns lower and is over sooner
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const b = live[i], { nd } = b;
        if (nd.dead) { live.splice(i, 1); marks.delete(nd.id); continue; }
        if (!b.out) {
          b.wet += (rain(nd.x, b.top[1] + 2, nd.z) - b.wet) * (1 - exp(-dt * 0.5));
          b.p += dt / BURN * (1 + 0.7 * b.wet);
          b.char = sstep(0.04, 0.72, b.p); b.ember = sstep(0, 0.08, b.p);
          if (b.p >= 1) { b.out = true; nd.alight = false; marks.set(nd.id, 1); scorch(nd, 1); }
        } else if ((b.ember -= dt / COOL) <= 0) live.splice(i, 1);
        const v = packBurn(b.char, b.ember);
        if (Math.abs(v - b.drawn) > 0.008 || b.ember <= 0) { b.drawn = v; paint(b.chunk, nd, v); }
      }
    },
    // its flames and light, for this frame
    emit(fires, t, wind, day) {
      for (const b of live) {
        const { nd, s, form } = b, low = 1 - 0.35 * b.wet;
        let glow = 0;
        form.flames.forEach((f, k) => {
          const on = b.out ? 0 : sstep(f[5], f[5] + 0.07, b.p) * (1 - sstep(f[6] - 0.16, f[6], b.p)) * low;
          const u = form.crown ? min(1, (f[1] / form.top) ** 1.5) : 0, y = form.crown ? f[1] / form.flames[0][1] * (b.top[1] - 0.3 * s - nd.y) : f[1] * s;
          const smoke = k === 0 ? (b.out ? 0.75 * b.ember : min(1, b.ember * 1.2)) : k === 2 ? on * 0.8 : 0;
          if (on < 0.02 && smoke < 0.02) return;
          glow += on * f[3];
          const z = s * (0.35 + 0.65 * on);
          fires.add(nd.x + f[0] * s + (b.top[0] - nd.x) * u, nd.y + y, nd.z + f[2] * s + (b.top[2] - nd.z) * u, f[3] * z, f[4] * z,
            { seed: b.seed + k * 1.7, on, lx: wind[0] * 0.42, lz: wind[1] * 0.42, smoke, sound: on * 0.9, far: 420, wild: true, top: 60 });
        });
        if (glow > 0.05) fires.light(nd.x, nd.y + min(4.5, form.top * s * 0.45) * (1.1 - 0.7 * b.p) + 0.5, nd.z, 50, WARM, min(6, glow * 2) * flicker(t, b.seed) * (1 - 0.65 * day));
      }
    },
    // a chunk has come into view: show what burnt there before. One has gone: whatever was alight in it burns out unseen
    restore(chunk) {
      if (marks.size) for (const nd of chunk.nodes || []) if (marks.has(nd.id) && nd.bufKind in FORM) { const c = marks.get(nd.id) || 1; scorch(nd, c); paint(chunk, nd, packBurn(c, 0)); }
    },
    drop(chunk) {
      for (let i = live.length - 1; i >= 0; i--) if (live[i].chunk === chunk) { if (!live[i].nd.dead) marks.set(live[i].nd.id, 1); live.splice(i, 1); }
    },
    forget: (id) => marks.delete(id),
    marked: (id) => marks.has(id), // alight, or burnt before
    export: () => [...marks].map(([id, c]) => [id, c || 1]),
  };
  return api;
}
