// ============================================================================
// fires: what burns, how big, and the light it throws
// ============================================================================
import { cos, hypot, max, min, sin, sstep } from '../engine/math.js';
import { FIRE_FLOATS } from '../shaders/fire.js';

export const MAX_FIRES = 64, MAX_LIGHTS = 8;
export const WARM = [4.6, 1.35, 0.28, 0.15]; // rgb, how fast it falls off
const MANA = [1.4, 2.2, 2.6, 0.05];

// flame: foot (x, y, z in the piece's own frame), radius, height. flue: where the smoke leaves, if not from the flame.
// light: place, reach in metres, colour
export const BURNERS = {
  campfire: { flame: [0, 0.16, 0, 0.40, 1.45], smoke: 1, light: [0, 0.75, 0, 20], col: WARM, power: 1 },
  hearth: { flame: [0.22, 0.20, 0.28, 0.30, 0.52], smoke: 0, flue: [-0.58, 2.34, -0.22], light: [0.22, 0.55, 0.95, 17], col: WARM, power: 0.8 },
  torch_post: { flame: [0, 1.56, 0, 0.085, 0.46], smoke: 0.22, light: [0, 1.9, 0, 18], col: WARM, power: 0.7 },
};
const STEADY = { lantern: [1.3, 20], spire: [2.4, 26], culinary_forge: [0.8, 20] }; // mana light: height, reach

const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0) % 997 / 99.7; };
export const flicker = (t, seed) => 0.86 + 0.09 * sin(t * 11.3 + seed * 9) * cos(t * 17.7 + seed * 5) + 0.07 * sin(t * 5.1 + seed * 3) + 0.05 * sin(t * 29.1 + seed);

// clearance(x, y, z): metres of open air overhead
export function createFires({ clearance }) {
  const data = new Float32Array(MAX_FIRES * FIRE_FLOATS), lights = new Float32Array(MAX_LIGHTS * 8);
  const mem = new WeakMap(), list = [], lamps = [];
  const out = { data, lights, n: 0, nLights: 0, roar: 0, pan: 0, snuffed: null, update, add, light, heat };
  let ex = 0, ey = 0, ez = 0;

  // one more fire this frame. sound: how loud, against a campfire; far: how far off it is drawn; wild: not in a hearth or ring of stones
  function add(x, y, z, r, h, o = {}) {
    list.push({ x, y, z, r, h, seed: o.seed || 0, on: o.on ?? 1, top: o.top ?? 30, lx: o.lx || 0, lz: o.lz || 0, smoke: o.smoke || 0, open: o.open ?? 1, sound: o.sound || 0, far: o.far || 150, wild: !!o.wild, held: !!o.held, d: hypot(x - ex, y - ey, z - ez) });
  }
  function light(x, y, z, reach, col, k) { lamps.push({ x, y, z, reach, col, k, d: hypot(x - ex, y - ey, z - ez) }); }

  // how hot it is for a body of radius r standing at (x, y, z), 0..1. wild: only fires out of control count
  function heat(x, y, z, r = 0.3, wild = false) {
    let k = 0;
    for (const f of list) if (!f.held && (f.wild || !wild) && y + 1.5 > f.y && y < f.y + f.h * 0.75 && hypot(f.x - x, f.z - z) < f.r * 0.95 + r) k = max(k, f.on);
    return k;
  }

  function update(dt, t, eye, buildings, wind, orbs, day = 0) {
    [ex, ey, ez] = eye; list.length = lamps.length = 0;
    for (const b of buildings) {
      const s = STEADY[b.type], snuffed = out.snuffed?.has(b); // put out for an ending
      if (s && !snuffed) light(b.x, b.y + s[0], b.z, s[1], MANA, 1);
      const B = BURNERS[b.type];
      if (!B || hypot(b.x - ex, b.z - ez) > 170) continue;
      let m = mem.get(b);
      if (!m) mem.set(b, m = { on: b.out ? 0 : 1, smoulder: 0, seed: hash(String(b.id)), top: 30, look: 0 });
      if ((m.look -= dt) <= 0) { m.look = 2 + m.seed * 0.05; m.top = clearance(b.x, b.y + 1.5, b.z) + 1.5; }
      // catches in a second or so, dies down as it soaks, and smokes for a while once it is out
      const want = b.out || snuffed ? 0 : 1 - 0.55 * min(1, b.soak || 0);
      if (b.out && m.on > 0.3) m.smoulder = 1;
      m.on += (want - m.on) * (1 - Math.exp(-dt * 1.8)); if (b.out && m.on < 0.02) m.on = 0;
      m.smoulder = max(0, m.smoulder - dt / 45);
      const c = cos(b.rot || 0), q = sin(b.rot || 0), at = (p) => [b.x + p[0] * c + p[2] * q, b.y + p[1], b.z - p[0] * q + p[2] * c];
      const open = m.top > 7 && !B.flue ? 1 : 0.22, top = m.top - B.flame[1], f = at(B.flame), k = 0.45 + 0.55 * m.on;
      add(...f, B.flame[3] * k, B.flame[4] * k, { seed: m.seed, on: m.on, top, lx: wind[0] * 0.55 * open, lz: wind[1] * 0.55 * open, smoke: max(B.smoke * m.on, m.smoulder * 0.9), open, sound: B.power * m.on });
      if (B.flue && m.on > 0.02) add(...at(B.flue), 0.16, 0.2, { seed: m.seed + 3, on: 0, smoke: 0.85 * m.on });
      if (m.on > 0.02) light(...at(B.light), B.light[3], B.col, m.on * flicker(t, m.seed) * (1 - 0.65 * day)); // the eye is used to daylight
    }
    for (const o of orbs) light(o.x, o.y, o.z, 24, MANA, 1);
    return out;
  }

  // sort, cull and pack. fwd: where the eye looks
  out.pack = (fwd, right) => {
    let roar = 0, side = 0, n = 0;
    for (const f of list) {
      const g = f.sound / (1 + f.d * f.d / 7);
      roar += g; side += g * ((f.x - ex) * right[0] + (f.z - ez) * right[1]) / max(f.d, 1);
    }
    out.roar = min(1.3, roar); out.pan = roar > 0 ? side / roar : 0;
    const seen = list.filter((f) => f.d < f.far && (f.x - ex) * fwd[0] + (f.y - ey) * fwd[1] + (f.z - ez) * fwd[2] > -9 - f.h).sort((a, b) => a.d - b.d).slice(0, MAX_FIRES);
    for (let i = seen.length - 1; i >= 0; i--) { // far to near
      const f = seen[i];
      data.set([f.x, f.y, f.z, f.r, f.h, f.seed, f.on, f.top, f.lx, f.lz, f.smoke * (1 - sstep(f.far * 0.6, f.far, f.d)), f.open], FIRE_FLOATS * n++);
    }
    out.n = n;
    // the nearest lights, the last of them faded so that none pops in or out
    lamps.sort((a, b) => a.d - b.d);
    const edge = min(130, lamps[MAX_LIGHTS]?.d ?? 130);
    let m = 0;
    for (const l of lamps) {
      const k = l.k * (1 - sstep(edge * 0.8, edge, l.d));
      if (m >= MAX_LIGHTS || k <= 0) break;
      lights.set([l.x, l.y, l.z, l.reach, l.col[0] * k, l.col[1] * k, l.col[2] * k, l.col[3]], 8 * m++);
    }
    out.nLights = m;
    return out;
  };
  return out;
}
