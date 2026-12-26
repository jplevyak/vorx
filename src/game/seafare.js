// ============================================================================
// seafare: what is met on open water. Wreckage adrift, a ship with nobody aboard, a squall, and from the second ring outwards a raiding boat
// ============================================================================
// Nothing of it lies anywhere until you sail: every few minutes under way, one thing is set down ahead, in deep water. Left behind, it is gone.
// The game asks this for where things are; how they ride the waves is worked out by boats.js, and the raiders themselves are enemies of combatAI.js
import { PI, TAU, abs, atan2, clamp, cos, floor, hypot, max, min, mix, sin, sstep } from '../engine/math.js';
import { unpackBox } from '../world/flotsam.js';

export const GAP = [180, 280]; // seconds under way between one meeting and the next
export const REACH = 9; // how far a hook reaches from the deck, and a leap to another
const DEEP = -6, LEAVE = 420; // depth of what counts as open water; metres behind at which a thing is let go
const KINDS = { drift: 0.42, hulk: 0.22, squall: 0.18, raid: 0.18 };
const AHEAD = { drift: [150, 230], hulk: [220, 320], squall: [1000, 1200], raid: [92, 104] }; // metres off when met. Raiders must be within what combatAI.js keeps going

// what each piece adrift may be: item, least, most, odds
export const DRIFT = [['wood', 3, 6, 5], ['board', 1, 3, 4], ['fiber', 4, 8, 4], ['coconut', 2, 4, 3], ['resin', 1, 3, 2], ['hide', 1, 2, 2], ['sinew', 1, 3, 1]];
// what a ship's chest holds, three kinds of it: raw goods, so that nothing need not be made. Near home, and then by the land whose sea it is
const NEAR = [['resin', 5], ['hide', 4], ['copper_ingot', 4], ['sinew', 5], ['coal', 8], ['copper_wire', 6], ['feather', 8]];
export const HOLD = {
  neutral: NEAR,
  north: [['coal', 12], ['ore_iron', 12], ['hide', 6], ['copper_wire', 8], ['ore_tungsten', 3, 3]],
  south: [['silicon', 6], ['copper_wire', 10], ['ore_copper', 12], ['mana_shard', 4], ['astral_prism', 2, 3]],
  west: [['obsidian', 4], ['void_salt', 4], ['coal', 10], ['mana_shard', 5], ['blood_quartz', 2, 3]],
  east: [['resin', 7], ['spirit_dew', 4], ['fiber', 16], ['mana_shard', 5], ['worldroot_bough', 1, 3]],
};
// who sails with the raiders of each land: they shoot, and stand where they are put
export const CREW = { north: 'mortar_crab', south: 'scout_skimmer', west: 'hex_lantern', east: 'spore_spitter' };
export const PACE = [0, 0, 8, 10]; // m/s of a raiding boat, by ring: a good wind leaves it behind, and rowing does not
export const AIM = { dmg: 0.4, cd: 1.8 }; // from a rolling deck, at somebody who cannot step aside
const OFF = 14, LOST = 118; // metres they keep off your side; at which they give up

const pick = (list, rnd) => { let r = rnd() * list.reduce((s, g) => s + g[3], 0); return list.find((g) => (r -= g[3]) < 0) || list[0]; };
export const piece = (rnd) => { const [id, lo, hi] = pick(DRIFT, rnd); return [[id, floor(mix(lo, hi + 1, rnd()))]]; };
export function hold(ring, land, rnd, raider = false) {
  const left = (HOLD[ring && land] || NEAR).filter((g) => !g[2] || ring >= g[2]), items = [];
  for (let k = 0; k < 3; k++) { const [[id, n]] = left.splice(floor(rnd() * left.length), 1); items.push([id, n > 3 ? n + floor(rnd() * 3) : n]); }
  if (raider) items.push(['mana_core', 1]);
  return items;
}

// One step of a raiding boat r { x, z, rot, pace } after a boat at x, z making vx, vz: up to one side of it, and along with it from there
export function chase(r, dt, x, z, vx, vz) {
  const dx = r.x - x, dz = r.z - z, d = hypot(dx, dz) || 1, v = hypot(vx, vz), fx = v > 1 ? vx / v : dx / d, fz = v > 1 ? vz / v : dz / d;
  if (!r.side || abs(dx * -fz + dz * fx) > OFF * 0.7) r.side = dx * -fz + dz * fx < 0 ? -1 : 1; // the side it is on, while it is well out on it
  const gx = v > 1 ? x - fz * OFF * r.side : x + fx * OFF, gz = v > 1 ? z + fx * OFF * r.side : z + fz * OFF, ex = gx - r.x + vx, ez = gz - r.z + vz, far = hypot(gx - r.x, gz - r.z);
  let want = atan2(-ex, -ez); if (d < 8) want = atan2(-dx, -dz); // sheer off rather than run you down
  const turn = atan2(sin(want - r.rot), cos(want - r.rot)); r.rot = (r.rot + clamp(turn, -0.8 * dt, 0.8 * dt)) % TAU;
  const go = min(r.pace, v + far * 0.4) * (0.35 + 0.65 * max(0, cos(turn))); r.v = (r.v || 0) + (go - (r.v || 0)) * (1 - Math.exp(-dt * 1.2));
  r.x -= sin(r.rot) * r.v * dt; r.z -= cos(r.rot) * r.v * dt;
  return d > LOST ? 'lost' : 'on';
}

// Full sail in a squall: a warning, and then the wind takes it. Returns 'warns', 'breaks' or null. g: { t }
export function gust(g, dt, full, inside) {
  const was = g.t || 0; g.t = full && inside ? was + dt : max(0, was - dt * 2);
  if (g.t >= 9) { g.t = 0; return 'breaks'; }
  return was < 4 && g.t >= 4 ? 'warns' : null;
}

// landH(x, z): the lie of the land and the sea bed
export function createSeas({ landH, saved, rnd = Math.random }) {
  let t = Number.isFinite(saved?.t) ? saved.t : 60, next = Number.isFinite(saved?.next) ? saved.next : GAP[0], last = saved?.last in KINDS ? saved.last : null, n = 0;
  const floats = [], hulls = []; let squall = null, spot = null;

  const open = (x, z, r) => { if (landH(x, z) > DEEP) return false; for (let k = 0; k < 8; k++) if (landH(x + cos(k * PI / 4) * r, z + sin(k * PI / 4) * r) > DEEP) return false; return true; };
  // open water off the bow, or null. A squall may lie over anything
  function ahead(kind, x, z, rot) {
    for (let k = 0; k < 24; k++) {
      const a = rot + (rnd() - 0.5) * (0.7 + k * 0.05) + (kind === 'raid' ? (k % 2 ? 1.5 : -1.5) : 0), d = mix(...AHEAD[kind], rnd()), p = [x - sin(a) * d, z - cos(a) * d];
      if (kind === 'squall' || open(...p, kind === 'drift' ? 14 : 40)) return p;
    }
    return null;
  }
  function choose(ring) {
    if (!last) return 'drift'; // the first is an easy one
    const list = Object.entries(KINDS).filter(([k]) => (k !== 'raid' || ring >= 2) && (k !== last || k === 'drift')).map(([k, w]) => [k, 0, 0, k === last ? w / 2 : w]);
    return pick(list, rnd)[0];
  }
  // sets one down: { kind, x, z }, or null if there is no room for it
  function meet(kind, { x, z, rot, ring, land }) {
    const p = ahead(kind, x, z, rot); if (!p) return null; const id = `sea${n++}`;
    if (kind === 'squall') squall = { x: p[0], z: p[1], r: 720, t: 0, life: 360, k: 0 };
    else if (kind === 'drift') for (let k = 0, m = 4 + floor(rnd() * 3), a0 = rnd() * TAU; k < m; k++) {
      const a = a0 + k * 2.4, d = 3 + k * 2.6, whole = k === 0; // strung out over some thirty metres
      floats.push({ id: `${id}:${k}`, x: p[0] + cos(a) * d, z: p[1] + sin(a) * d, whole, seed: rnd(), items: whole ? unpackBox(rnd).items : piece(rnd) });
    } else {
      const h = { id, type: kind === 'raid' ? 'raider' : 'hulk', x: p[0], z: p[1], rot: kind === 'raid' ? atan2(p[0] - x, p[1] - z) : rnd() * TAU, seed: rnd(), ring, land, pace: PACE[min(ring, 3)] || PACE[2], crew: kind === 'raid' ? [] : null };
      hulls.push(h); floats.push({ id: `${id}:chest`, hull: h, box: true, whole: true, seed: rnd(), x: h.x, z: h.z, items: hold(ring, land, rnd, kind === 'raid') });
      if (kind === 'hulk') floats.push({ id: `${id}:crate`, hull: h, at: [0.45, 0.4], whole: true, seed: rnd(), x: h.x, z: h.z, items: unpackBox(rnd).items });
    }
    last = kind; t = 0; next = mix(...GAP, rnd()); spot = { kind, x: p[0], z: p[1], id };
    return { kind, x: p[0], z: p[1], hull: hulls.find((h) => h.id === id) };
  }
  const drop = (h) => { hulls.splice(hulls.indexOf(h), 1); for (let i = floats.length - 1; i >= 0; i--) if (floats[i].hull === h) floats.splice(i, 1); };

  return {
    floats, hulls, meet, drop,
    get squall() { return squall; },
    // where the last thing met lies, for the small map, until you have been there or left it behind
    get spot() { const h = spot && hulls.find((q) => q.id === spot.id), s = spot?.kind === 'squall' ? squall : h || spot; return spot ? { x: s.x, z: s.z, kind: spot.kind } : null; },
    // under way for dt. at: { x, z, rot, speed, ring, land }. Returns what has just come in sight, or null
    sail(dt, at) {
      if (abs(at.speed) < 1.5 || landH(at.x, at.z) > DEEP) return null;
      t += dt; if (t < next || hulls.some((h) => h.crew?.length)) return null;
      const met = meet(choose(at.ring), at); if (!met) t = next - 15; // among islands: look again shortly
      return met;
    },
    // what the sea does with them. wind: m/s it blows to, xz
    update(dt, x, z, wind) {
      if (squall) {
        squall.t += dt; squall.x += wind[0] * 0.3 * dt; squall.z += wind[1] * 0.3 * dt; squall.k = sstep(0, 12, squall.t) * (1 - sstep(squall.life - 40, squall.life, squall.t));
        if (squall.t > squall.life || hypot(squall.x - x, squall.z - z) > 2200) squall = null;
      }
      for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; if (f.hull) continue; f.x += wind[0] * 0.03 * dt; f.z += wind[1] * 0.03 * dt; if (hypot(f.x - x, f.z - z) > LEAVE) floats.splice(i, 1); }
      for (const h of [...hulls]) if (!h.crew?.length && hypot(h.x - x, h.z - z) > LEAVE) drop(h);
      const s = spot && (spot.kind === 'squall' ? squall : hulls.find((h) => h.id === spot.id) || floats.find((f) => f.id.startsWith(`${spot.id}:`)));
      if (spot && (!s || (spot.kind !== 'squall' && !(s.crew?.length) && hypot(s.x - x, s.z - z) < 12))) spot = null;
    },
    // take what is in one: its items. The timber adrift comes aboard with them; a chest stays, open
    take(f) { if (f.open) return []; if (f.hull) f.open = true; else floats.splice(floats.indexOf(f), 1); return f.items; },
    // the nearest that a line of sight meets within `far`
    onRay(o, d, far) {
      let best = null;
      for (const f of floats) {
        if (f.open || f.y === undefined) continue; const r = f.hull ? 0.6 : 1.1, p = [f.x - o[0], f.y + 0.25 - o[1], f.z - o[2]], u = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; // those adrift are easy to hook: you may be going fast
        if (u > 0.1 && u < min(far, best?.dist ?? far) && p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - u * u < r * r) best = { f, dist: u };
      }
      return best;
    },
    export: () => ({ t, next, last }),
  };
}
