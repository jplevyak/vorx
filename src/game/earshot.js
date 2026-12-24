// What is to be heard about you: how near the surf, running water and leaves are, and who calls out, and when.
// Pure logic; main.js knows what is there, audio.js makes the noise.
import { clamp, cos, exp, hypot, max, min, pow, sin, sqrt, TAU } from '../engine/math.js';

const RAYS = 16, OUT = [10, 25, 50, 85, 130, 190], FAR = 260; // the sea is looked for along these
const RINGS = [0, 4, 9, 15, 23], SPOKES = 8; // and fresh water at these places

// look(x, y, z) a few places at a time: ten calls a second go all round in under two. Then: shore 0..1 and where (dx, dz), brook likewise
export function createSurvey({ landH, waterAt }) {
  const sea = new Float32Array(RAYS).fill(FAR), run = new Float32Array(RINGS.length * SPOKES); let n = 0, wx = 0, wz = 0;
  const out = { shore: 0, shoreX: 0, shoreZ: 0, brook: 0, brookX: 0, brookZ: 0, pond: null };
  function ray(k, x, z) { const a = k / RAYS * TAU; let was = 0; for (const r of OUT) { if (landH(x + cos(a) * r, z + sin(a) * r) < 0) return landH(x + cos(a) * (was + r) / 2, z + sin(a) * (was + r) / 2) < 0 ? (was + r) / 2 : r; was = r; } return FAR; }
  function spot(k, x, z) {
    const r = RINGS[(k / SPOKES) | 0], a = (k % SPOKES) / SPOKES * TAU, px = x + cos(a) * r, pz = z + sin(a) * r, w = landH(px, pz) > -0.5 ? waterAt(px, pz) : null;
    run[k] = w ? clamp((hypot(w.vx, w.vz) - 0.4) / 2, 0, 1) / (1 + pow(r / 8, 1.5)) : 0; if (w) out.pond = [px, w.level, pz];
  }
  return {
    look(x, y, z) {
      const all = hypot(x - wx, z - wz) > 60; wx = x; wz = z; if (all) out.pond = null; // set down somewhere else
      for (let i = 0; i < (all ? RAYS : 1); i++) { const k = (n + i) % RAYS; sea[k] = landH(x, z) < 0 ? 0 : ray(k, x, z); }
      for (let i = 0; i < (all ? run.length : 4); i++) spot((n * 4 + i) % run.length, x, z);
      n++;
      if (out.pond && hypot(out.pond[0] - x, out.pond[2] - z) > 45) out.pond = null;
      let near = FAR, sx = 0, sz = 0, sw = 0, best = 0, bx = 0, bz = 0;
      sea.forEach((d, k) => { near = min(near, d); const w = 1 / (d + 8) ** 2; sx += cos(k / RAYS * TAU) * w; sz += sin(k / RAYS * TAU) * w; sw += w; });
      run.forEach((v, k) => { best = max(best, v); if (k >= SPOKES) { bx += cos(k % SPOKES / SPOKES * TAU) * v; bz += sin(k % SPOKES / SPOKES * TAU) * v; } });
      out.shore = near >= FAR ? 0 : 1 / (1 + pow(hypot(near, max(y, 0) * 1.5) / 45, 1.7)); out.shoreX = sx / sw; out.shoreZ = sz / sw;
      const l = max(hypot(bx, bz), 0.6); out.brook = best; out.brookX = bx / l; out.brookZ = bz / l;
      return out;
    },
  };
}
// leaves: list of [dx, dz, height] about you. How much of the wind you hear in them, 0..1, and from where
export function leavesOf(list) {
  let s = 0, x = 0, z = 0;
  for (const [dx, dz, h] of list) { const d = hypot(dx, dz), w = min(h / 7, 1.6) / (1 + (d / 13) ** 2); s += w; x += dx / (d + 3) * w; z += dz / (d + 3) * w; }
  return { leaves: 1 - exp(-s / 3), x: s ? x / s : 0, z: s ? z / s : 0 };
}

// what each bird cries, by its kind in birds.js; null: a silent sort
export const CRY = ['gull', null, null, 'crow', 'raven', null, 'hawk', 'eagle', 'ibis', 'piper', 'dove', 'grouse'];
export const WAR = { construct: 'robot', drone: 'drone', beast: 'snarl', humanoid: 'shout', insect: 'chitter', shell: 'chitter', serpent: 'hiss', dragon: 'roar', ember: 'roar', fish: 'hiss', plant: 'rustle', shadow: 'moan', spirit: 'moan', stone: 'grind' };
export const PAIN = { wolf: 'yelp', leopard: 'snarl', deer: 'bleat', rabbit: 'squeal', turkey: 'cluck' };
export const FRIGHT = { deer: 'snort', turkey: 'gobble' };
export const HUNT = { wolf: 'growl', leopard: 'snarl', coconutCrab: 'chitter' };

// step(dt, s) gives [[sound, loudness, [x, y, z]], ...]. s: { day: daylight 0..1, dawn, fair: 0 in rain and storm..1, cold: 0..1, indoors: under water or in a cave,
// tree(), owl(), fox(), bird(), beast(kind, metres), frogs(): someone to do it, picked at random, or null; mobs: [{ fam, x, y, z, aggro, ... }] near by }
export function createCallers(rnd = Math.random) {
  const rr = (a, b) => a + (b - a) * rnd(), due = {}, known = new WeakMap(); let reply = 0, hush = 0;
  const every = (what, dt, lo, hi) => { due[what] = (due[what] ?? rr(0, hi)) - dt; if (due[what] > 0) return false; due[what] = rr(lo, hi); return true; };
  return function step(dt, s) {
    const out = [], say = (kind, loud, at) => { if (kind && at) out.push([kind, loud * rr(0.75, 1.15), at]); };
    hush = max(0, hush - dt);
    for (const m of s.mobs) {
      const fam = WAR[m.fam]; if (!fam || m.dead || m.role === 'swoop') continue; // the gloom moth has a voice of its own
      let k = known.get(m); if (!k) known.set(m, (k = { aggro: false, t: rr(2, 8) }));
      const roused = m.aggro && !k.aggro; k.aggro = m.aggro; k.t -= dt;
      if ((roused || k.t <= 0) && hush <= 0) { say(fam, roused ? 1.2 : 0.7, [m.x, m.y + (m.h || 1.5) * 0.7, m.z]); k.t = m.aggro ? rr(3, 8) : rr(5, 13); hush = 0.35; } // one at a time
    }
    if (s.indoors) return out;
    const day = s.day > 0.3 && s.fair > 0.35, dark = s.day < 0.12 && s.fair > 0.2;
    if (day && every('song', dt, ...(s.dawn ? [0.7, 2.6] : [2, 8]))) say('song', 1, s.tree());
    if (day && every('cry', dt, 2.5, 8)) { const b = s.bird(); if (b) say(CRY[b.kind], 1, b.at); }
    if (day && every('gobble', dt, 12, 35)) say('gobble', 0.8, s.beast('turkey', 70));
    if (day && every('bleat', dt, 25, 70)) say('bleat', 0.6, s.beast('deer', 60));
    if (dark && every('owl', dt, 18, 50)) say('owl', 1, s.owl());
    if (dark && every('fox', dt, 30, 80)) say('foxbark', 1, s.fox());
    if (dark && s.cold < 0.5 && every('frog', dt, 0.4, 2.2)) say('frog', 1, s.frogs());
    if (dark && every('howl', dt, 35, 90)) { const at = s.beast('wolf', 230); say('howl', 1, at); reply = at && rnd() < 0.7 ? rr(1.6, 4.2) : 0; }
    if (reply > 0 && (reply -= dt) <= 0) say('howl', 0.8, s.beast('wolf', 260));
    return out;
  };
}
export const sideOf = (x, z, yaw) => clamp(x * cos(yaw) + z * sin(yaw), -1, 1) * sqrt(0.8);
