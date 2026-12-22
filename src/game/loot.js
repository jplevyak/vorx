// ============================================================================
// Loot of what falls far from the player: it waits there in a chest that glows, for a day
// ============================================================================
import { floor, hypot, max, min, qAxis, qFromY, qMul, sin, TAU } from '../engine/math.js';
import { ITEMS } from './items.js';
import { DAY_LEN } from '../world/rings.js';

export const AT_HAND = 15, LASTS = DAY_LEN, MAX_CHESTS = 32; // m within which loot goes straight into the pack; seconds a chest stays
export const GLOW = -3;                                      // tells wgsl.js to light the timber up
const TOGETHER = 3, SIGHT = 140, FADE = 60;                  // m within which what falls shares a chest; how far one is drawn; seconds it dims before it goes

export const timeLeft = (c) => (c.left >= 60 ? `${floor(c.left / 60)} min` : 'under a minute');

// saved: [{ x, y, z, deep, left, items }]
export function createLoot(saved, { landH }) {
  let made = 0;
  const lie = (c) => { // sitting on the slope, unless on a floor or afloat
    const e = 0.5, flat = c.deep || c.y > landH(c.x, c.z) + 0.1 || c.y < 0.2, gx = flat ? 0 : (landH(c.x + e, c.z) - landH(c.x - e, c.z)) / (2 * e), gz = flat ? 0 : (landH(c.x, c.z + e) - landH(c.x, c.z - e)) / (2 * e), l = hypot(gx, 1, gz);
    c.id = `loot${made++}`; c.seed = (c.x * 0.37 + c.z * 0.73) % 1; c.q = qMul(qFromY(-gx / l, 1 / l, -gz / l), qAxis(0, 1, 0, c.seed * TAU)); return c;
  };
  const good = (c) => c && [c.x, c.y, c.z, c.left].every(Number.isFinite) && c.left > 0 && c.items && typeof c.items === 'object';
  const goods = (o) => Object.fromEntries(Object.entries(o || {}).filter(([id, n]) => ITEMS[id] && n > 0));
  let list = (Array.isArray(saved) ? saved : []).filter(good).slice(-MAX_CHESTS).map((c) => lie({ x: c.x, y: c.y, z: c.z, deep: !!c.deep, left: min(LASTS, c.left), items: goods(c.items) })).filter((c) => Object.keys(c.items).length);
  const data = new Float32Array(MAX_CHESTS * 12);
  return {
    data, count: 0, get list() { return list; },
    // deep: under the ground, in a cave or a dungeon. Returns the chest, or null if there was nothing to put in it
    drop(x, y, z, items, deep = false) {
      const all = goods(items); if (!Object.keys(all).length) return null;
      let c = list.find((o) => hypot(o.x - x, o.y - y, o.z - z) < TOGETHER);
      if (!c) { c = lie({ x, y, z, deep, left: LASTS, items: {} }); list.push(c); if (list.length > MAX_CHESTS) list.splice(list.reduce((k, o, i) => (o.left < list[k].left ? i : k), 0), 1); }
      for (const [id, n] of Object.entries(all)) c.items[id] = (c.items[id] || 0) + n;
      c.left = LASTS; return c;
    },
    tick(dt) { for (const c of list) c.left -= dt; if (list.some((c) => c.left <= 0)) list = list.filter((c) => c.left > 0); },
    // add(id, n): puts them in the pack and returns how many did not fit. What does not fit stays. Returns [[id, how many]] taken
    take(c, add) {
      const got = [];
      for (const [id, n] of Object.entries(c.items)) { const left = add(id, n); if (n > left) got.push([id, n - left]); if (left > 0) c.items[id] = left; else delete c.items[id]; }
      if (!Object.keys(c.items).length) list = list.filter((o) => o !== c);
      return got;
    },
    onRay(o, d, far) {
      let best = null;
      for (const c of list) {
        const p = [c.x - o[0], (c.at ?? c.y) + 0.28 - o[1], c.z - o[2]], u = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
        if (u > 0.1 && u < min(far, best?.dist ?? far) && p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - u * u < 0.4) best = { c, dist: u };
      }
      return best;
    },
    // where each is drawn and how brightly it shines. water(x, z): its level there, which they float on
    pack(eye, t, water, light) {
      let o = 0;
      for (const c of list) {
        c.at = c.deep ? c.y : max(c.y, water(c.x, c.z) - 0.15);
        if (hypot(c.x - eye[0], c.z - eye[2]) > SIGHT) continue;
        const k = min(1, 0.25 + c.left / FADE) * (0.85 + 0.15 * sin(t * 2.2 + c.seed * TAU));
        data.set([c.x, c.at - 0.03, c.z, 1, ...c.q, 15, c.seed, 1, GLOW - k], o++ * 12); light(c.x, c.at + 0.7, c.z, k);
      }
      return (this.count = o);
    },
    export: () => list.map(({ x, y, z, deep, left, items }) => ({ x, y, z, deep, left, items: { ...items } })),
  };
}
