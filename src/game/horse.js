// ============================================================================
// horses, great elk and camels: wild herds, won over with patience and fruit, ridden, left standing where you got down, and called with a whistle
// ============================================================================
// They live as the small animals do (critters.js): herds are drawn from the seed cell by cell, are there while you are within sight of them, and
// are let go behind you. One that is yours is kept for good. Body: creatures.js; `yaw` points along (sin, cos), so yours is PI - yaw of the player's
import { abs, atan2, clamp, cos, floor, hypot, max, min, mix, PI, qAxis, qFromY, qMul, sin, sstep, TAU } from '../engine/math.js';
import { creatureSeed } from '../world/creatures.js';
import { hash2u } from '../world/terrain.js';
import { goOn, settle } from './mounts.js';

// walk, trot, run: m/s; wind: seconds at a gallop; need: helpings to win one over; ford: deepest water it will enter; eye: how high a rider sees from; most: how many you can keep
export const HORSE = { walk: 1.6, trot: 6.2, run: 13, hp: 160, wind: 36, need: 3, ford: 1.3, eye: 2.35, r: 0.62, mid: 1.2, most: 3, drops: { raw_meat: 5, hide: 4, bone: 3, sinew: 2 } };
export const TREATS = new Set(['apple', 'berries', 'orange', 'mango', 'papaya', 'peach', 'plum', 'apricot', 'cherry', 'prickly_pear', 'coconut']);
export const COATS = ['Bay', 'Chestnut', 'Black', 'Grey', 'Palomino', 'Pinto', 'Dun'];
// what else is ridden, beside a horse: `soft`, how much of its pace it keeps on ground that is not for it; hooks: how hard it takes what is before it at a run, beside the motorbike;
// steep: the rise over run it goes up where others balk; thirst: how fast you grow thirsty on it; shy: how early it runs, beside a horse; head: how high that is; leap, step: m/s and m; full: seconds of riding a full belly lasts
const FULL = 1500, LEAP = 6;
export const SORTS = {
  horse: { ...HORSE, name: 'Horse', icon: '🐴', coats: COATS, voice: 'neigh', soft: { step_sand: 0.85, step_snow: 0.72 }, hooks: 0.3, steep: 0, thirst: 1, shy: 1, head: 1.75, leap: LEAP, step: 0.75, full: FULL, say: 'It lives on open plains everywhere' },
  elk: { walk: 1.7, trot: 6, run: 11.5, hp: 230, wind: 60, need: 4, ford: 1.7, eye: 2.5, r: 0.66, mid: 1.25, most: HORSE.most, drops: { raw_meat: 7, hide: 5, bone: 4, sinew: 3, antler: 2 }, name: 'Great Elk', icon: '🦌', coats: ['Tawny', 'Dark', 'Silver'], voice: 'bugle', soft: { step_sand: 0.8 }, hooks: 0.7, steep: 2.4, thirst: 1, shy: 1.25, head: 1.9, leap: 7.4, step: 1, full: FULL },
  camel: { walk: 1.5, trot: 5.6, run: 9.5, hp: 250, wind: 170, need: 3, ford: 1.7, eye: 3.02, r: 0.7, mid: 1.5, most: HORSE.most, drops: { raw_meat: 6, hide: 6, bone: 4, sinew: 2 }, name: 'Camel', icon: '🐪', coats: ['Sandy', 'Brown', 'White'], voice: 'groan', soft: { step_snow: 0.6 }, hooks: 0.35, steep: 0, thirst: 0.35, shy: 0.8, head: 2.15, leap: 4.2, step: 0.8, full: FULL * 5 },
};
export const sortOf = (h) => SORTS[h.sort] || SORTS.horse;
// which coats are met with in a land, as places in COATS
const LANDS = { north: [0, 2, 3, 6, 3], south: [4, 6, 1, 4], east: [1, 0, 5, 4], west: [2, 5, 0, 2], home: [0, 1, 5] };
const NAMES = ['Clover', 'Dusty', 'Star', 'Pepper', 'Willow', 'Copper', 'Storm', 'Hazel', 'Biscuit', 'Comet', 'Fern', 'Magpie'];
const CELL = 150, FAR = 165, LOST = 215, SHY = 28;        // m between herds; how near one is met, and let go; none turns up nearer than this
export const MAX_HORSES = 24, CALL = 700;                 // drawn at once; how far a whistle carries
const FALL = 15, DROP = 4;                              // the drop it will not go over, m
const LIES = 40;
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI;

export const herdOdds = (b) => (b.h < 3.4 || b.h > 16 || b.mystic > 0.52 ? 0 : b.moist < 0.45 ? 0.5 : 0.28); // the open plains have most
// elk keep to the woods and hills of the north and east, camels to the dry south: in cells where there are no horses
export function otherHerd(b, u) {
  const far = b.card.ring > 0, d = b.card.dominant; if (!far || b.h < 3.4 || b.mystic > 0.6) return null;
  if ((d === 'north' || d === 'east') && b.h < 26 && (b.moist > 0.42 || b.h > 12)) return u < 0.3 ? 'elk' : null; return d === 'south' && b.h < 18 && b.moist < 0.55 && u < 0.4 ? 'camel' : null;
}
// the herd of a cell: [{ key, sort, x, z, coat, size, fast, tough }], x and z about the middle of it, or null
export function herdAt(i, j, spec) {
  const u = (k) => hash2u(i * 7 + k, j * 5 - k, 9100 + k), x = (i + 0.2 + 0.6 * u(1)) * CELL, z = (j + 0.2 + 0.6 * u(2)) * CELL, b = spec(x, z), sort = u(0) < herdOdds(b) ? 'horse' : otherHerd(b, u(5)); if (!sort) return null;
  if (sort !== 'horse') { const n = SORTS[sort].coats.length; return { x, z, list: Array.from({ length: 2 + floor(u(3) * 3) }, (_, k) => ({ key: `hs:${i}:${j}:${k}`, sort, coat: floor(u(10 + k) ** 1.5 * n), size: 0.95 + 0.13 * u(20 + k), fast: 0.93 + 0.17 * u(30 + k), tough: 0.85 + 0.4 * u(40 + k) })) }; }
  const coats = LANDS[b.card.ring > 0 ? b.card.dominant : 'home'] || LANDS.home;
  return { x, z, list: Array.from({ length: 3 + floor(u(3) * 3) }, (_, k) => ({ key: `hs:${i}:${j}:${k}`, coat: coats[floor(u(10 + k) * coats.length)], size: 0.93 + 0.14 * u(20 + k), fast: 0.92 + 0.2 * u(30 + k), tough: 0.8 + 0.5 * u(40 + k) })) };
}
// how close it lets you come, m: standing, walking, running; far nearer with something in your hand, or once it has eaten from it
export const shyness = (h, v, treat) => (v < 1 ? 3 : v < 5.5 ? 8.5 : 24) * (treat ? 0.45 : 1) * (h.trust ? 0.5 : 1) * sortOf(h).shy;
const topOf = (h) => sortOf(h).run * h.fast;
export const paces = (h) => `${h.fast > 1.06 ? 'Fast' : h.fast < 0.96 ? 'Slow' : 'Steady'}${h.tough > 1.15 ? ', tireless' : h.tough < 0.92 ? ', soon tired' : ''}`;
// one stride is longer the faster it goes; how far its legs swing, 0..1
const strideOf = (v) => 1.5 + 0.33 * v, swingOf = (v) => (v < 0.15 ? 0 : min(1, 0.34 + 0.07 * v));
// how the shader is told: going, with the swing in 64 steps and the phase between them; -4 - p: its head down to graze; -6 - p: dying (creaturePose in wgsl.js)
export const gaitCode = (h) => (h.dead ? -6 - 0.98 * min(1, h.dead / 0.8) : h.speed > 0.15 || h.speed < -0.15 ? -2 - (floor(swingOf(abs(h.speed)) * 63) + (h.phase % 1) * 0.999) / 64 : h.bow > 0.01 ? -4 - 0.5 * h.bow : -2);
export const coatSeed = (h) => (h.coat * 2 + (h.mine ? 1 : 0) + 0.5) / (COATS.length * 2);

// ground(x, z): the height where one may step on its own, or null; ready(x, z): the land there is loaded; height(x, z): the lie of the land; spec(x, z): biomeSpec
// gone(key): that one is dead or yours; stop(h, nx, nz): how far walls let it go, as [x, z]; say(sound, loudness, at)
export function createHorses({ ground, ready, height, spec, gone, stop = (h, x, z) => [x, z], say = () => {}, rnd = Math.random, saved = null }) {
  const num = (v, d) => (Number.isFinite(v) ? v : d), rr = (a, b) => a + (b - a) * rnd(), data = new Float32Array(MAX_HORSES * 12), known = new Map();
  const make = (o) => ({ type: 'horse', sort: 'horse', name: `Wild ${sortOf(o).name}`, y: 0, yaw: rnd() * TAU, hp: sortOf(o).hp, maxHp: sortOf(o).hp, trust: 0, state: 'graze', t: rr(1, 6), speed: 0, phase: rnd(), bow: 0, vy: 0, wind: 1, fed: 1, goal: null, stuck: 0, scared: 0, eat: 0, dead: 0, down: false, mine: false, ...o });
  const wild = [], mine = (Array.isArray(saved) ? saved : []).filter((o) => o && Number.isFinite(o.x) && Number.isFinite(o.z)).slice(0, HORSE.most).map((o) => ({ ...o, sort: Object.hasOwn(SORTS, o.sort) ? o.sort : 'horse' })).map((o) => make({
    sort: o.sort, key: String(o.key), name: String(o.name || 'Horse'), x: o.x, y: num(o.y, 0), z: o.z, yaw: num(o.yaw, 0), coat: clamp(floor(num(o.coat, 0)), 0, sortOf(o).coats.length - 1), size: clamp(num(o.size, 1), 0.8, 1.2), fast: clamp(num(o.fast, 1), 0.8, 1.3), tough: clamp(num(o.tough, 1), 0.5, 1.6),
    hp: clamp(num(o.hp, sortOf(o).hp), 0, sortOf(o).hp), fed: clamp(num(o.fed, 1), 0, 1), down: !!o.down, mine: true }));
  for (const h of mine) { h.post = [h.x, h.z]; h.set = true; }
  let look = 0;
  const at = (h) => [h.x, h.y + 1.6, h.z];

  function meet(x, z) {
    for (const [k, c] of known) if (hypot(c.x - x, c.z - z) > LOST) { known.delete(k); for (let n = wild.length; n--;) if (wild[n].herd === c && hypot(wild[n].x - x, wild[n].z - z) > LOST * 0.7) wild.splice(n, 1); }
    const i = floor(x / CELL), j = floor(z / CELL);
    for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) {
      const k = `${a},${b}`; if (known.has(k)) continue; const c = herdAt(a, b, spec); if (!c) continue; const d = hypot(c.x - x, c.z - z); if (d > FAR || !ready(c.x, c.z)) continue;
      known.set(k, c); if (d < SHY) continue;
      for (const o of c.list) {
        if (gone(o.key) || wild.length + mine.length >= MAX_HORSES || wild.some((w) => w.key === o.key)) continue;
        for (let n = 0; n < 8; n++) { const px = c.x + rr(-9, 9), pz = c.z + rr(-9, 9), y = ready(px, pz) ? ground(px, pz) : null; if (y === null) continue; wild.push(make({ ...o, x: px, y, z: pz, herd: c })); break; }
      }
    }
  }
  // turns towards `want` and goes on; round what is in the way if it can. false: it could not
  function go(h, want, speed, dt, turn) {
    h.speed += (speed - h.speed) * (1 - Math.exp(-dt * (speed > h.speed ? 2.6 : 4)));
    h.yaw += clamp(wrap(want - h.yaw), -turn * dt, turn * dt); const step = h.speed * dt; if (step < 1e-5) return true;
    for (const s of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8]) {
      const a = h.yaw + s, look = 0.8 * h.size + step, g = ground(h.x + sin(a) * look, h.z + cos(a) * look); if (g === null || abs(g - h.y) > 1.2 + step) continue;
      const [x, z] = stop(h, h.x + sin(a) * step, h.z + cos(a) * step), y = ground(x, z); if (y === null || hypot(x - h.x, z - h.z) < step * 0.3) continue;
      h.x = x; h.z = z; h.y = y; if (s) h.yaw += clamp(s, -5 * dt, 5 * dt); h.phase += step / (strideOf(h.speed) * h.size); return true;
    }
    h.speed *= 0.5; h.yaw += 2 * dt; return false;
  }
  const still = (h, dt) => { h.speed *= Math.exp(-dt * 5); if (abs(h.speed) < 0.15) h.speed = 0; else go(h, h.yaw, h.speed, dt, 0); };
  function graze(h, dt, [x, z], r) { // a few steps, then its head goes down
    if (h.goal) { const dx = h.goal[0] - h.x, dz = h.goal[1] - h.z; h.bow = max(0, h.bow - dt * 2); if (h.bow > 0) return; if (hypot(dx, dz) < 0.7 || !go(h, atan2(dx, dz), HORSE.walk * 0.8, dt, 1.6) || (h.t -= dt) < 0) { h.goal = null; h.t = rr(4, 14); } return; }
    still(h, dt); h.bow = clamp(h.bow + (h.t > 1 ? dt : -dt) * 1.2, 0, 1);
    if ((h.t -= dt) <= 0) { const a = rnd() * TAU, d = r * Math.sqrt(rnd()); h.goal = [x + sin(a) * d, z + cos(a) * d]; h.t = 12; }
  }
  const scare = (herd, secs) => { for (const o of wild) if (o.herd === herd && !o.dead) { if (o.state !== 'flee') { o.state = 'flee'; o.goal = null; } o.scared = max(o.scared, secs); } };

  function stepWild(h, dt, e) {
    if (h.dead) { h.dead += dt; return; }
    const dx = h.x - e.x, dz = h.z - e.z, d = hypot(dx, dz) || 1e-3, shy = e.threat ? shyness(h, e.v, e.treat) : 0; let foe = null, near = 16;
    for (const m of e.foes) { const q = hypot(m.x - h.x, m.z - h.z); if (!m.dead && q < near) { near = q; foe = m; } }
    h.scared = max(0, h.scared - dt); h.eat = max(0, h.eat - dt);
    if (h.eat > 0) { still(h, dt); return; }
    if ((d < shy || foe) && h.state !== 'flee') { say(sortOf(h).voice, 1, at(h)); scare(h.herd, foe ? 6 : 2.5); }
    if (h.state === 'flee') {
      h.bow = max(0, h.bow - dt * 4); if (h.scared <= 0 && d > shy * 1.8 && !foe) { h.state = 'watch'; h.t = 4; return; }
      const fx = foe ? h.x - foe.x : dx, fz = foe ? h.z - foe.z : dz, l = hypot(fx, fz) || 1, hx = h.herd.x - h.x, hz = h.herd.z - h.z, home = hypot(hx, hz), k = clamp((home - 40) / 30, 0, 1); // round towards its own ground
      go(h, atan2(fx / l + hx / (home || 1) * k * 0.9, fz / l + hz / (home || 1) * k * 0.9), topOf(h) * (h.trust ? 0.5 : 1), dt, 2.6); return;
    }
    if (e.treat && e.v < 1 && e.threat && d < 20 && h.scared <= 0) { // it comes to see what you have
      h.state = 'curious'; h.goal = null; h.bow = max(0, h.bow - dt * 2); if (h.bow > 0) return;
      if (d > 2.6) go(h, atan2(-dx, -dz), HORSE.walk * (d > 8 ? 1 : 0.7), dt, 1.8); else { still(h, dt); h.yaw += clamp(wrap(atan2(-dx, -dz) - h.yaw), -dt, dt); } return;
    }
    if (h.state === 'curious') { h.state = 'watch'; h.t = 3; }
    if (e.threat && h.state === 'graze' && d < 20 && e.v > 1 && !h.trust) { h.state = 'watch'; h.t = 4; }
    if (h.state === 'watch') { h.bow = max(0, h.bow - dt * 3); still(h, dt); if (h.speed < 0.2) h.yaw += clamp(wrap(atan2(-dx, -dz) - h.yaw), -1.2 * dt, 1.2 * dt); if ((h.t -= dt) <= 0) { h.state = 'graze'; h.t = rr(1, 5); } return; }
    graze(h, dt, [h.herd.x, h.herd.z], 13);
  }
  // yours, with nobody up
  function stepMine(h, dt, e) {
    h.set = false; if (h.state === 'ride') return; const d = hypot(e.x - h.x, e.z - h.z);
    if (h.arrive > 0) { // it heard you from beyond what is loaded
      if ((h.arrive -= dt) > 0) return;
      for (let k = 0; k < 24; k++) { const a = e.yaw + PI + (k % 2 ? 1 : -1) * k * 0.13, r = 42 - k, x = e.x + sin(a) * r, z = e.z + cos(a) * r, y = ready(x, z) ? ground(x, z) : null; if (y === null) continue; Object.assign(h, { x, y, z, state: 'come', stuck: 0, t: 0 }); say(sortOf(h).voice, 1.2, at(h)); return; }
      h.arrive = 2; if ((h.tries = (h.tries || 0) + 1) > 4) { h.arrive = 0; h.tries = 0; } return; // no footing near you: it waits where it was
    }
    if (!ready(h.x, h.z)) return; h.set = true; const y = ground(h.x, h.z); if (y !== null) h.y += clamp(y - h.y, -8 * dt, 8 * dt);
    if (h.down) { h.speed = 0; h.bow = min(1, h.bow + dt); return; }
    let foe = null, near = 13; for (const m of e.foes) { const q = hypot(m.x - h.x, m.z - h.z); if (!m.dead && q < near) { near = q; foe = m; } }
    if (foe) { h.scared = 3; h.from = [foe.x, foe.z]; if (h.state !== 'flee') { h.state = 'flee'; say(sortOf(h).voice, 1.1, at(h)); } }
    h.wind = min(1, h.wind + dt / 15);
    if (h.state === 'flee') { h.bow = 0; if ((h.scared -= dt) <= 0) { h.state = 'graze'; h.post = [h.x, h.z]; h.goal = null; h.t = 2; } else go(h, atan2(h.x - h.from[0], h.z - h.from[1]), topOf(h), dt, 3); return; }
    if (h.state === 'come') {
      h.bow = max(0, h.bow - dt * 3); if (d < 3.6) { h.state = 'graze'; h.post = [h.x, h.z]; h.goal = null; h.t = 0.9; h.hold = 25; say('snort', 0.7, at(h)); return; }
      const was = [h.x, h.z]; go(h, atan2(e.x - h.x, e.z - h.z), d > 14 ? topOf(h) : d > 7 ? 5 : 2.4, dt, 3.2); h.stuck = hypot(h.x - was[0], h.z - was[1]) < 0.6 * dt || (h.best = min(h.best ?? 1e9, d)) < d - 1.5 ? h.stuck + dt : max(0, h.stuck - dt);
      if (h.stuck > 4) { h.stuck = 0; h.best = 1e9; h.arrive = 0.01; } return; // it finds its own way round
    }
    if (h.hold > 0) { h.hold -= dt; still(h, dt); return; } // called: it stands and waits for you
    h.fed = min(1, h.fed + dt / 300); h.hp = min(h.maxHp, h.hp + dt * 0.5); graze(h, dt, h.post, 5);
  }

  return {
    data, count: 0, draws: [], wild, mine,
    // e: x, z, yaw (as theirs): you; v: your speed; treat: whether you hold one out; threat: whether there is anyone to fear; foes: [{ x, z, dead }]
    update(dt, e) {
      if ((look -= dt) <= 0) { look = 0.7; meet(e.x, e.z); }
      for (const h of wild) stepWild(h, dt, e); for (let k = wild.length; k--;) if (wild[k].dead > LIES) wild.splice(k, 1);
      for (const h of mine) stepMine(h, dt, e);
    },
    pack() {
      let o = 0; this.draws.length = 0;
      for (const sort in SORTS) { const from = o; for (const h of [...mine, ...wild]) {
        if (h.sort !== sort) continue;
        if (h.arrive > 0 || (h.mine && !ready(h.x, h.z)) || o >= MAX_HORSES) continue;
        let rot = qAxis(0, 1, 0, h.yaw), y = h.y; const lie = h.dead ? sstep(0, 0.7, h.dead) : h.down ? h.bow : 0;
        if (lie) { rot = qMul(rot, qAxis(0, 0, 1, 1.45 * lie)); y += 0.26 * lie * h.size - (h.dead ? 1.2 * sstep(LIES - 5, LIES, h.dead) : 0); }
        else if (abs(height(h.x, h.z) - h.y) < 0.6) { const n = 0.7, gx = clamp((height(h.x + n, h.z) - height(h.x - n, h.z)) / (2 * n), -0.7, 0.7), gz = clamp((height(h.x, h.z + n) - height(h.x, h.z - n)) / (2 * n), -0.7, 0.7), l = hypot(gx, 1, gz); rot = qMul(qFromY(-gx / l, 1 / l, -gz / l), rot); }
        data.set([h.x, y, h.z, h.size, ...rot, 28, creatureSeed(sort, coatSeed(h)), h.size, h.down ? -2 : gaitCode(h)], o++ * 12);
      } if (o > from) this.draws.push([sort, from, o - from]); }
      return (this.count = o);
    },
    // the first on the line from a to b: { h, at: 0..1 }, or null. ridden ones are not in your way
    onLine(a, b, r = 0) {
      const d = b.map((v, k) => v - a[k]), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; let best = null;
      for (const h of [...mine, ...wild]) {
        if (h.dead || h.state === 'ride' || h.arrive > 0) continue;
        for (const k of [-0.45, 0.45, 1.05]) { // hindquarters, shoulders, head
          const p = [h.x + sin(h.yaw) * k * h.size - a[0], h.y + (k > 1 ? sortOf(h).head - 1.2 * h.bow : sortOf(h).mid) * h.size - a[1], h.z + cos(h.yaw) * k * h.size - a[2]], t = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l2, 0, 1);
          if (hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) < r + (k > 1 ? 0.35 : sortOf(h).r) && (!best || t < best.at)) best = { h, at: t };
        }
      }
      return best;
    },
    // how deep a point is in one of them
    depth(px, py, pz) {
      let best = -1e3;
      for (const l of [mine, wild]) for (const h of l) {
        if (h.dead || h.down || h.state === 'ride' || h.arrive > 0 || abs(h.x - px) > 4 || abs(h.z - pz) > 4) continue;
        const sx = sin(h.yaw), sz = cos(h.yaw), dx = px - h.x, dz = pz - h.z, k = clamp(dx * sx + dz * sz, -0.5, 0.5); best = max(best, 0.36 - hypot(dx - sx * k, (py - h.y - 0.95) * 0.45, dz - sz * k));
      }
      return best;
    },
    // a helping: 'mine' if that won it over, 'eats', or 'enough' if you can keep no more
    feed(h) {
      h.bow = 0; if (h.mine) { h.fed = min(1, h.fed + 0.4); h.wind = 1; h.hp = min(h.maxHp, h.hp + 25); return 'eats'; }
      if (mine.length >= HORSE.most) return 'enough';
      h.eat = 3; h.state = 'curious'; if (++h.trust < sortOf(h).need) return 'eats';
      const used = mine.map((m) => m.name), free = NAMES.filter((n) => !used.includes(n)); wild.splice(wild.indexOf(h), 1); mine.push(h);
      Object.assign(h, { mine: true, name: free[floor(rnd() * free.length)], post: [h.x, h.z], state: 'graze', herd: null, eat: 0, goal: null, set: true }); return 'mine';
    },
    wants: (h) => !h.down && (h.fed < 0.6 || h.hp < h.maxHp * 0.75),
    release(h) { mine.splice(mine.indexOf(h), 1); wild.push(Object.assign(h, { mine: false, name: `Wild ${sortOf(h).name}`, trust: 0, state: 'flee', scared: 5, herd: { x: h.x, z: h.z } })); },
    // struck, or thrown to the ground: 'dead' (a wild one), 'down' (yours: it is up again at dawn), or null
    hurt(h, n) {
      if (h.dead || h.down) return null; h.hp = max(0, h.hp - n);
      if (h.mine) { if (h.hp > 0) return null; h.down = true; h.state = 'graze'; h.post = [h.x, h.z]; h.speed = 0; h.bow = 0; return 'down'; }
      h.trust = 0; scare(h.herd, 9); if (h.hp > 0) return null; h.dead = 0.001; h.speed = 0; return 'dead';
    },
    startle(x, z, r) { for (const h of wild) if (!h.dead && hypot(h.x - x, h.z - z) < r) scare(h.herd, 4); },
    // the nearest of yours that can hear you: it is on its way. { h, d }, 'far' if none is near enough, or null if you have none
    call(x, z) {
      const l = mine.filter((h) => !h.down && h.state !== 'ride').map((h) => ({ h, d: hypot(h.x - x, h.z - z) })).sort((a, b) => a.d - b.d); if (!l.length) return null;
      const { h, d } = l[0]; if (d > CALL) return 'far';
      h.state = 'come'; h.stuck = 0; h.best = 1e9; h.goal = null; h.hold = 0; h.tries = 0; h.arrive = d > 130 || !ready(h.x, h.z) ? max(1, (d - 42) / topOf(h)) : 0; return l[0];
    },
    dawn() { for (const h of mine) if (h.down) { h.down = false; h.bow = 0; h.hp = h.maxHp * 0.5; } },
    pass(secs) { for (const h of mine) if (h.state !== 'ride') { h.fed = min(1, h.fed + secs / 300); h.wind = 1; if (!h.down) h.hp = min(h.maxHp, h.hp + secs * 0.5); } }, // time slept through
    export: () => mine.map(({ key, sort, name, x, y, z, yaw, coat, size, fast, tough, hp, fed, down }) => ({ key, sort, name, x, y, z, yaw, coat, size, fast, tough, hp, fed, down })),
    // one put down before you, for the console
    putWild(x, z, sort = 'horse') { const y = ground(x, z); if (y === null) return null; const h = make({ key: `hs:dev:${floor(rnd() * 1e9)}`, sort, x, y, z, coat: floor(rnd() * SORTS[sort].coats.length), size: 1, fast: rr(0.92, 1.12), tough: rr(0.8, 1.3), herd: { x, z } }); wild.push(h); return h; },
  };
}

export const mountUp = (h) => { h.state = 'ride'; h.vy = 0; h.goal = null; h.bow = 0; h.arrive = 0; h.air = false; h.speed = 0; };
export const getDown = (h) => { h.state = 'graze'; h.post = [h.x, h.z]; h.goal = null; h.t = 3; h.hold = 8; h.air = false; };
const LIMITS = Object.fromEntries(Object.entries(SORTS).map(([k, s]) => [k, { ford: s.ford, step: s.step, drop: DROP, nose: s.steep ? 0.5 : 0.85, chest: s.steep ? 0.5 * s.steep + 0.2 : 1.15 + s.mid - HORSE.mid, eye: s.eye }]));
// ridden. e as in mounts.js, and: fwd -1..1, turn -1..1 (right is more), look: the way you look, as its yaw, gallop, jump, pace: how fast you are let go (1), ground: what is underfoot (surfaceOf in steps.js)
// Returns { turned: how far it turned you, radians to the right, landed: the speed it came down with, stopped: why it will not go on }
export function rideStep(h, dt, e) {
  const S = sortOf(h), wet = e.water(h.x, h.z, h.y), run = topOf(h), out = { turned: 0, landed: 0, stopped: '' }, spent = h.wind <= 0 || h.blown;
  h.blown = h.wind <= 0 || (h.blown && h.wind < 0.25); // once out of breath it needs a while
  const can = e.gallop && e.fwd > 0.3 && !spent && h.fed > 0.02;
  let want = e.fwd > 0 ? (can ? run : e.fwd < 0.5 ? S.walk * 1.4 : S.trot) : e.fwd < 0 ? (h.speed > 1 ? 0 : -1.3) : 0; want *= (e.pace ?? 1) * (want > S.walk * 1.5 ? S.soft[e.ground] ?? 1 : 1) * (1 - 0.55 * clamp(wet / S.ford, 0, 1));
  h.speed += (want - h.speed) * (1 - Math.exp(-dt * (abs(want) > abs(h.speed) ? 1.5 : e.fwd < 0 ? 4.5 : 1.8))); if (!want && abs(h.speed) < 0.15) h.speed = 0;
  if (can && h.speed > S.trot * 0.7) { h.wind = max(0, h.wind - dt / (S.wind * h.tough)); h.fed = max(0, h.fed - dt * 2 / S.full); } else { h.wind = min(1, h.wind + dt / (abs(h.speed) > 2 ? 40 : 15)); if (abs(h.speed) > 1) h.fed = max(0, h.fed - dt / S.full); }
  const rate = mix(2.5, 1.35, clamp(abs(h.speed) / run, 0, 1));
  if (e.turn) { const by = clamp(e.turn, -1, 1) * rate * dt; h.yaw = wrap(h.yaw - by); out.turned = by; } else if (e.fwd > 0) h.yaw = wrap(h.yaw + clamp(wrap(e.look - h.yaw), -rate * dt, rate * dt)); // it goes where you look
  const g = goOn(h, h.speed * dt, e, LIMITS[h.sort] || LIMITS.horse), pace = strideOf(abs(h.speed)) * h.size; h.phase = (h.phase + g.went / pace + 8) % 1; out.stopped = g.s ? '' : g.stopped;
  if (g.s) h.speed *= 1 - min(1, dt * 3 * abs(g.s)); else if (g.stopped) h.speed = 0;
  if (e.jump && !h.air && h.speed > 3) { h.air = true; h.vy = S.leap; h.wind = max(0, h.wind - 0.04); }
  out.landed = settle(h, dt, e, FALL);
  return out;
}
