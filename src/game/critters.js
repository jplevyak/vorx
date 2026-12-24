// ============================================================================
// critters: the small animals that belong to a place and an hour. Foxes at dusk, rats in ruins, frogs by the water, owls in the pines at night,
// roaches where it is dark, bats out of their caves at nightfall, and raccoons after whatever is in your crates
// ============================================================================
// They are not part of the land, as the deer and rabbits are: a few live within sight of the player and are let go behind them. Where one may be is drawn
// from the seed, cell by cell, anew for each part of the day. Bodies: creatures.js; the way one faces, `yaw`, points along (sin, cos)
import { abs, atan2, clamp, cos, floor, hypot, max, min, mix, PI, qAxis, qFromY, qMul, sin, sstep, TAU } from '../engine/math.js';
import { creatureSeed } from '../world/creatures.js';
import { biomeSpec, hash2u } from '../world/terrain.js';

// near: how close you get, walking, before it goes (see `loud`); walk, run: m/s; half: half its width, for lying dead
export const CRITTERS = {
  fox:    { name: 'Red Fox',    hp: 24, size: [0.52, 0.6],  near: 13, walk: 1.5, run: 8.4, r: 0.32, mid: 0.36, half: 0.07, drops: { hide: 1, raw_meat: 1, bone: 1 } },
  fennec: { name: 'Sand Fox',   hp: 18, size: [0.36, 0.42], near: 11, walk: 1.4, run: 8,   r: 0.26, mid: 0.27, half: 0.05, drops: { hide: 1, raw_meat: 1 } },
  rat:    { name: 'Rat',        hp: 4,  size: [0.95, 1.35], near: 6,  walk: 0.9, run: 5.2, r: 0.15, mid: 0.08, half: 0.035, drops: { raw_meat: 1 } },
  frog:   { name: 'Frog',       hp: 3,  size: [0.85, 1.35], near: 4,  walk: 0.8, run: 1.8, r: 0.14, mid: 0.05, half: 0.03, drops: { raw_meat: 1 } },
  owl:    { name: 'Horned Owl', hp: 10, size: [1, 1.2],     near: 10, walk: 0,   run: 7.5, r: 0.28, mid: 0.27, half: 0.1, drops: { feather: 3, raw_meat: 1 } },
  raccoon: { name: 'Raccoon',   hp: 26, size: [0.56, 0.66], near: 7,  walk: 1.5, run: 6.4, r: 0.32, mid: 0.26, half: 0.09, climb: 1.1, drops: { hide: 1, raw_meat: 1 } },
  roach:  { name: 'Cockroach',  hp: 1,  size: [0.9, 1.5],   near: 2.2, walk: 0.35, run: 2.4, r: 0.07, mid: 0.015, half: 0.01, drops: {} },
  bat:    { name: 'Bat',        hp: 2,  size: [0.95, 1.3],  near: 0,  walk: 0,   run: 7,   r: 0.18, mid: 0.05, half: 0.02, drops: { bone: 1 } },
};
export const MOST = { rat: 11, roach: 14, bat: 18 }; // no new nest is stirred while this many are about: there must be room for the others
export const MAX_CRITTERS = 60;
const CELL = 40, FAR = 62, SHY = 17; // metres between places; how far off they live; none turns up nearer than this
const LIES = 25; // seconds a dead one lies there
// day: 0..1, midnight to midnight
export const phaseOf = (day) => (day < 0.19 || day > 0.81 ? 'night' : day < 0.3 || day > 0.7 ? 'dim' : 'day');
// the chance of each in a cell where it could live
export const ODDS = { raccoon: { day: 0, dim: 0.05, night: 0.15 }, larder: { day: 0, dim: 0.3, night: 0.6 }, roach: { day: 0.8, dim: 0.8, night: 0.9 }, bat: { day: 0, dim: 0, night: 0.3 }, fox: { day: 0, dim: 0.3, night: 0.12 }, owl: { day: 0, dim: 0, night: 0.45 }, frog: { day: 0.5, dim: 0.9, night: 0.9 }, rat: { day: 0.75, dim: 0.75, night: 0.95 } };
// which fox lives at a place, if any
export function foxAt(x, z) {
  const { card } = biomeSpec(x, z); if (card.ring === 0) return null;
  return card.dominant === 'south' ? 'fennec' : card.dominant === 'north' || card.dominant === 'east' ? 'fox' : null;
}
// the woods have raccoons; the desert and the first islands do not
export function raccoonAt(x, z) { const { card } = biomeSpec(x, z); return card.ring > 0 && card.dominant !== 'south'; }
export const LIGHT = 7, WATCH = 12; // metres from a crate at which a light, or a trained animal, keeps raccoons off it
// what a raccoon will take from what is in a crate, { id: count }: food, the nearest thing to a meal first; null if there is none
export function pilfer(stock, items, rnd = Math.random) { const l = Object.keys(stock).filter((id) => stock[id] > 0 && items[id]?.kind === 'food' && !items[id].med); return l.length ? l[floor(rnd() * l.length)] : null; }
const HEAD = 2.3; // how far an owl turns its head, radians either way (creatures.js)
export const headCode = (turn) => -4 - Math.asin((clamp(turn, -HEAD, HEAD) + HEAD) / (2 * HEAD)) / PI;
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI;

// ground(x, z, q): the height where q may step, or null. ready(x, z): the land there is loaded. shore(x, z): the water's edge there, { level, o: metres inside it, still }, or null.
// perches(x, z, r): [[x, y, z]] tops of pines. haunts(x, z, r): [{ key, x, z, y, hole }] where rats live, hole: [x, z] to run to.
// larders(x, z, r): crates with food in them and nothing to keep a raccoon off: [{ key, x, y, z, b }]; take(larder, q): it has one thing out of it, whose id is returned, or null.
// height(x, z): the lie of the land, for those in the air
// quarry(x, z, r): a rabbit { f, x, z }, or null; scare(f, fox); caught(f). say(sound, loudness, [x, y, z])
export function createCritters({ ground, ready, shore, perches, haunts, quarry, scare, caught, larders = () => [], take = () => null, height = () => 0, say = () => {}, rnd = Math.random }) {
  const all = [], known = new Set(), data = new Float32Array(MAX_CRITTERS * 12), rr = (a, b) => a + (b - a) * rnd(); let look = 0, calls = 0, tick = 0, seen = null;

  function add(kind, key, x, y, z, more) {
    if (all.length >= MAX_CRITTERS || all.reduce((n, q) => n + (q.kind === kind), 0) >= (MOST[kind] ?? 99) + 4) return null;
    const w = CRITTERS[kind], q = { kind, w, key, x, y, z, hx: x, hz: z, yaw: rnd() * TAU, size: rr(...w.size), seed: rnd(), hp: w.hp, state: 'idle', t: rr(0.3, 3), going: 0, goal: null, base: null, ...more };
    all.push(q); return q;
  }
  // a fit spot within r of a point, or null
  function spot(q, x, z, r, r0 = 0, tries = 8) {
    for (let k = 0; k < tries; k++) { const a = rnd() * TAU, d = mix(r0, r, Math.sqrt(rnd())), px = x + sin(a) * d, pz = z + cos(a) * d, y = ready(px, pz) ? ground(px, pz, q) : null; if (y !== null) return [px, y, pz]; }
    return null;
  }

  // ---- who is there
  function settle(i, j, phase, n, eye) {
    const X = (i + 0.5) * CELL, Z = (j + 0.5) * CELL, salt = 91000 + (n % 3000) * 7, cell = `${i},${j},${phase},${n}`;
    const once = (kind, x, z, fn) => { // decided once a visit, and not under the player's nose
      const key = `${kind}:${cell}`; if (known.has(key)) return;
      if (!ready(x, z)) return; if (hypot(x - eye[0], z - eye[2]) < SHY) return; known.add(key); fn(key);
    };
    const fx = X + (hash2u(i, j, salt) - 0.5) * CELL, fz = Z + (hash2u(i + 5, j, salt) - 0.5) * CELL;
    if (hash2u(i, j, salt + 1) < ODDS.fox[phase]) once('fox', fx, fz, (key) => { const kind = foxAt(fx, fz), p = kind && spot({ base: null }, fx, fz, 8); if (p) add(kind, key, ...p); });
    if (hash2u(i, j, salt + 4) < ODDS.raccoon[phase]) once('raccoon', fx, fz, (key) => { const p = raccoonAt(fx, fz) && spot({ base: null }, fx, fz, 8); if (p) add('raccoon', key, ...p); });
    if (hash2u(i, j, salt + 5) < ODDS.bat[phase]) once('bat', X, Z, (key) => { if (biomeSpec(X, Z).card.dominant !== 'west' || height(X, Z) < 1) return; const f = { x: X, z: Z, y: height(X, Z) + 6, hx: X, hz: Z, a: rnd() * TAU }; for (let k = 0, n2 = 3 + floor(rnd() * 3); k < n2; k++) add('bat', key, X + rr(-6, 6), f.y, Z + rr(-6, 6), { swarm: f }); });
    if (hash2u(i, j, salt + 2) < ODDS.owl[phase]) once('owl', X, Z, (key) => { const l = perches(X, Z, CELL * 0.6); if (!l.length) return; const p = l[floor(rnd() * l.length)], q = add('owl', key, ...p, { t: rr(15, 50), head: 0 }); if (q) q.yaw = rnd() * TAU; });
    if (hash2u(i, j, salt + 3) < ODDS.frog[phase]) once('frog', X, Z, (key) => {
      let found = null; for (let k = 0; k < 40 && !found; k++) { const x = X + (hash2u(i, j, salt + 10 + k) - 0.5) * CELL, z = Z + (hash2u(i + 9, j, salt + 10 + k) - 0.5) * CELL, s = shore(x, z); if (s?.still && s.o > 0.1 && s.o < 1.6) found = [x, z]; }
      if (found) for (let k = 0, many = 2 + floor(rnd() * 4); k < many * 3 && many > 0; k++) {
        const x = found[0] + rr(-4, 4), z = found[1] + rr(-4, 4), s = shore(x, z), y = s && s.still && s.o > 0.08 && s.o < 1.6 ? ground(x, z, { frog: true }) : null;
        if (y !== null && add('frog', key, x, y, z, { hx: found[0], hz: found[1] })) many--;
      }
    });
  }
  // the bats of a cave, one after another out of its mouth
  function pour(h, n) {
    const key = `bat:${h.key},${n}`; if (known.has(key)) return; known.add(key); say('bats', 1.2, [h.x, h.y, h.z]);
    const swarm = { x: h.x, y: h.y, z: h.z, a: atan2(h.dir[0], h.dir[1]), off: true, up: h.y + 11 }; for (let k = 0; k < 15; k++) add('bat', key, h.x + rr(-0.6, 0.6), h.y + rr(-0.3, 0.3), h.z + rr(-0.6, 0.6), { swarm, wait: 0.4 + k * 0.17, yaw: swarm.a });
  }
  // to a crate with food in it, from out of sight
  function prowl(phase, n, eye) {
    for (const l of larders(eye[0], eye[2], 45)) {
      const key = `raccoon:${l.key},${n}`; if (known.has(key) || !raccoonAt(l.x, l.z) || !ready(l.x, l.z) || all.some((q) => q.kind === 'raccoon' && q.larder)) continue;
      known.add(key); if (rnd() > ODDS.larder[phase]) continue;
      for (let k = 0; k < 6; k++) { const p = spot({ base: null }, l.x, l.z, 30, 17, 4); if (p && hypot(p[0] - eye[0], p[2] - eye[2]) > SHY) { add('raccoon', key, ...p, { larder: l, state: 'seek', t: 60 }); break; } }
    }
  }
  function infest(phase, n, eye, evening) {
    const far = (h) => hypot(h.x - eye[0], h.z - eye[2]);
    for (const h of haunts(eye[0], eye[2], FAR - 14).sort((a, b) => far(a) - far(b))) {
      const what = h.what || 'rat'; if (all.reduce((k, q) => k + (q.kind === what), 0) >= MOST[what]) continue;
      if (what === 'bat') { if (phase === 'dim' && evening) pour(h, n); continue; }
      const key = `${what}:${h.key},${phase},${n}`; if (known.has(key) || !ready(h.x, h.z) || hypot(h.x - eye[0], h.z - eye[2]) < 12) continue; known.add(key);
      if (rnd() > ODDS[what][phase]) continue;
      const q0 = { base: h.base ?? null, y: h.y, rough: h.rough }; for (let k = 0, many = what === 'roach' ? 5 + floor(rnd() * 4) : 2 + floor(rnd() * 3); k < many; k++) { const p = spot(q0, h.x, h.z, h.r ?? 4.5, h.r0 ?? 0); if (p) add(what, key, ...p, { base: q0.base, rough: q0.rough, hole: h.hole || null, hx: h.x, hz: h.z }); }
    }
  }

  // ---- getting about
  const face = (q, a, rate, dt) => { const d = wrap(a - q.yaw); q.yaw += clamp(d, -rate * dt, rate * dt); return abs(d); };
  // along its heading, or the nearest way round what stands there. False if there is none
  function step(q, v, dt) {
    const go = v * dt; if (go <= 0) return true;
    for (const s of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8]) {
      const a = q.yaw + s * (q.side ||= rnd() < 0.5 ? 1 : -1), x = q.x + sin(a) * go, z = q.z + cos(a) * go, reach = 0.2 + q.w.r;
      if (ground(q.x + sin(a) * (go + reach), q.z + cos(a) * (go + reach), q) === null) continue;
      const y = ground(x, z, q); if (y === null || abs(y - q.y) > (q.w.climb || 0.5) + go * 1.6) continue;
      q.x = x; q.z = z; q.y = y; if (s) q.yaw += clamp(wrap(a - q.yaw), -9 * dt, 9 * dt); return true;
    }
    q.side = -(q.side || 1); return false;
  }
  function wander(q, dt, r, pause, turn) {
    if (q.goal) {
      const dx = q.goal[0] - q.x, dz = q.goal[1] - q.z, off = face(q, atan2(dx, dz), turn, dt); q.t -= dt;
      const ok = step(q, off < 1 ? q.w.walk : q.w.walk * 0.3, dt); q.going = 1; if (hypot(dx, dz) < 0.25 || !ok || q.t < 0) { q.goal = null; q.t = rr(...pause); }
    } else { q.going = 0; if ((q.t -= dt) <= 0) { const p = spot(q, q.hx, q.hz, r, 0, 4); if (p) { q.goal = [p[0], p[2]]; q.t = 12; } else q.t = 1; } }
  }
  const SHYNESS = { fox: true, fennec: true };

  function fox(q, dt, e) {
    const dx = q.x - e.eye[0], dz = q.z - e.eye[2], d = hypot(dx, dz);
    if (e.threat && d < q.w.near * e.loud && q.state !== 'flee') { q.state = 'flee'; q.prey = null; q.side = rnd() < 0.5 ? 1 : -1; q.clock = 0; say('foxbark', 0.7, [q.x, q.y + 0.4, q.z]); }
    if (q.state === 'flee') {
      q.clock += dt; q.going = 1; face(q, atan2(dx, dz) + 0.5 * sin(q.clock * 2.6) * q.side, 6, dt); step(q, q.w.run, dt);
      if (d > 38 && q.clock > 1.5) { q.state = 'idle'; q.hx = q.x; q.hz = q.z; q.goal = null; q.t = 4; q.full = max(q.full || 0, 15); }
      return;
    }
    q.full = max(0, (q.full || 0) - dt);
    if (q.state === 'idle') {
      wander(q, dt, 16, [1, 5], 4); if (q.full > 0 || (q.nose = (q.nose || 0) - dt) > 0) return; q.nose = 0.7;
      const p = quarry(q.x, q.z, 24); if (p) { q.state = 'stalk'; q.prey = p.f; q.t = 14; } return;
    }
    if (q.state === 'eat') { q.going = 0; q.bow = 0.42; if ((q.t -= dt) <= 0) { q.state = 'idle'; q.t = 1; q.full = 240; } return; }
    // after a rabbit: creeping up, then a dash, for as long as its breath lasts
    const p = quarry(q.x, q.z, 40, q.prey); if (!p) { q.state = 'idle'; q.t = 2; q.full = 20; return; }
    const px = p.x - q.x, pz = p.z - q.z, far = hypot(px, pz), off = face(q, atan2(px, pz), q.state === 'chase' ? 7 : 3, dt); q.t -= dt; q.going = 1;
    if (q.state === 'stalk') { step(q, far > 13 ? 2.2 : 0.9, dt); if (far < 8) { q.state = 'chase'; q.t = rr(1.1, 2.8); } else if (q.t < 0) { q.state = 'idle'; q.t = 3; q.full = 20; } return; }
    scare(p.f, q); step(q, q.w.run * (off < 1 ? 1 : 0.6), dt);
    if (far < 0.8) { caught(p.f); q.state = 'eat'; q.t = 14; q.prey = null; q.snap = 1; } else if (q.t < 0) { q.state = 'idle'; q.t = 4; q.goal = null; q.full = 45; q.hx = q.x; q.hz = q.z; }
  }
  function rat(q, dt, e) {
    const dx = q.x - e.eye[0], dz = q.z - e.eye[2], d = hypot(dx, dz, (q.y + 1 - e.eye[1]) * 0.7);
    if (e.threat && q.state !== 'flee' && (d < q.w.near * e.loud || q.startled)) {
      q.state = 'flee'; q.clock = 0; q.side = rnd() < 0.5 ? 1 : -1; if (rnd() < 0.6) say('squeak', 0.8, [q.x, q.y + 0.1, q.z]);
      for (const o of all) if (o.kind === 'rat' && o.key === q.key && hypot(o.x - q.x, o.z - q.z) < 5) o.startled = true; // one runs, all run
    }
    if (q.state !== 'flee') { wander(q, dt, 5, [0.3, 3.2], 9); return; }
    q.clock += dt; q.going = 1; q.startled = false;
    if (q.hole) { // under the stones, unless you stand in the way
      const hx = q.hole[0] - q.x, hz = q.hole[1] - q.z, far = hypot(hx, hz); if (far < (q.hole[2] ?? 1)) { q.gone = true; return; }
      if (q.clock > 0.1 || (hx * -dx + hz * -dz) / (far * hypot(dx, dz) || 1) < 0.6) { face(q, atan2(hx, hz), 12, dt); if (!step(q, q.w.run, dt) || q.clock > 5) q.gone = far < (q.hole[2] ?? 1) + 1.2 || d > 14; return; }
    }
    face(q, atan2(dx, dz) + 0.7 * sin(q.clock * 5) * q.side, 12, dt); if (!step(q, q.w.run, dt)) q.yaw += 5 * dt * q.side;
    if (d > 24 || (d > 9 && !e.sees(q.x, q.y + 0.1, q.z))) q.gone = true;
  }
  // from the light, or from a foot coming down, into the nearest crack
  function roach(q, dt, e) {
    const dx = q.x - e.eye[0], dz = q.z - e.eye[2], d = hypot(dx, dz);
    if (q.state !== 'flee' && ((e.threat && d < q.w.near) || (e.lit && d < 6.5 && abs(q.y + 1.7 - e.eye[1]) < 3) || q.startled)) { q.state = 'flee'; q.clock = -rr(0, 0.5); q.t = rr(0.9, 2.6); if (rnd() < 0.3) say('skitter', 0.7, [q.x, q.y, q.z]); q.side = rnd() < 0.5 ? 1 : -1; }
    if (q.state !== 'flee') { wander(q, dt, 2.6, [0.4, 6], 12); return; }
    if ((q.clock += dt) < 0) return; q.going = 1; face(q, atan2(dx, dz) + 0.9 * sin(q.clock * 7 + q.seed * 6) * q.side, 16, dt); if (!step(q, q.w.run, dt)) q.yaw += 9 * dt * q.side; if (q.clock > q.t) q.gone = true;
  }
  // each keeps to a place of its own that swings about the middle of the swarm, and the middle wanders, or makes off
  function bat(q, dt) {
    const f = q.swarm; if (q.wait > 0) { q.wait -= dt; return; }
    if (f.at !== tick) { // moved once a frame, by the first of them
      f.at = tick; f.a += rr(-1.4, 1.4) * dt; const v = f.off ? 4.6 : 1.6; if (!f.off) f.a += clamp(wrap(atan2(f.hx - f.x, f.hz - f.z) - f.a), -1, 1) * dt * min(1, hypot(f.hx - f.x, f.hz - f.z) / 18);
      f.x += sin(f.a) * v * dt; f.z += cos(f.a) * v * dt; const up = max(height(f.x, f.z), 0) + (f.off ? 10 : 5.5); f.y += clamp(up - f.y, -2.4 * dt, 2.4 * dt);
    }
    q.clock = (q.clock ?? q.seed * 50) + dt; const s = q.seed * 40, c = q.clock, R = f.off ? 3 : 6;
    const tx = f.x + R * sin(c * 1.3 + s) + 1.6 * sin(c * 4.1 + s * 3), tz = f.z + R * cos(c * 1.1 + s * 2) + 1.6 * cos(c * 3.7 + s), ty = max(f.y + 1.8 * sin(c * 1.9 + s * 5), height(q.x, q.z) + 1.2, 0.8);
    const dx = tx - q.x, dy = ty - q.y, dz = tz - q.z, l = hypot(dx, dy, dz) || 1, go = min(q.w.run, l * 2.4) / l, k = min(1, dt * 4); q.vx = mix(q.vx || 0, dx * go, k); q.vy = mix(q.vy || 0, dy * go, k); q.vz = mix(q.vz || 0, dz * go, k);
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (hypot(q.vx, q.vz) > 0.3) face(q, atan2(q.vx, q.vz), 11, dt); q.tilt = clamp(q.vy / 7, -0.5, 0.5); q.flap = 1;
  }
  function raccoon(q, dt, e) {
    const dx = q.x - e.eye[0], dz = q.z - e.eye[2], d = hypot(dx, dz), l = q.larder;
    if (e.threat && d < q.w.near * e.loud && q.state !== 'flee') { q.state = 'flee'; q.clock = 0; q.side = rnd() < 0.5 ? 1 : -1; say('churr', 1, [q.x, q.y + 0.3, q.z]); }
    if (q.state === 'flee' || q.state === 'away') { // with whatever it has got
      q.clock += dt; q.going = 1; face(q, atan2(dx, dz) + 0.5 * sin(q.clock * 2.2) * (q.side || 1), 5, dt); if (!step(q, q.state === 'flee' ? q.w.run : 3, dt)) q.yaw += 3 * dt * (q.side || 1); if ((d > 34 && q.clock > 2) || q.clock > 40) q.gone = true; return;
    }
    if (q.state === 'idle') { wander(q, dt, 14, [1, 6], 4); if ((q.nose = (q.nose || 0) - dt) > 0 || q.sated) return; q.nose = 3; const n = larders(q.x, q.z, 28)[0]; if (n) { q.larder = n; q.state = 'seek'; q.t = 60; } return; }
    const px = l.x - q.x, pz = l.z - q.z, far = hypot(px, pz); q.t -= dt;
    if ((q.nose = (q.nose || 0) - dt) <= 0) { q.nose = 1; if (!larders(l.x, l.z, 1).some((o) => o.key === l.key)) { q.state = q.loot ? 'away' : 'idle'; q.clock = 0; q.sated = true; return; } } // lit, watched or emptied since
    if (q.state === 'seek') {
      if (far < 1.7 && abs(l.y - q.y) < 1.3) { q.state = 'rob'; q.t = 2.2; q.goal = null; return; }
      if (q.t < 0) { q.state = 'idle'; q.sated = true; q.goal = null; return; } // it could not get in
      q.going = 1; const to = q.goal || [l.x, l.z], off = face(q, atan2(to[0] - q.x, to[1] - q.z), 5, dt); step(q, off < 1 ? q.w.walk * (far > 9 ? 1.5 : 1) : 0.4, dt);
      if (q.goal && ((q.detour -= dt) < 0 || hypot(to[0] - q.x, to[1] - q.z) < 0.5)) { q.goal = null; q.best = 1e9; }
      if (!q.goal) { if (far < (q.best ?? 1e9) - 0.25) { q.best = far; q.slow = 0; } else if ((q.slow = (q.slow || 0) + dt) > 1.4) { const a = atan2(px, pz) + (q.side ||= rnd() < 0.5 ? 1 : -1) * rr(1.1, 1.9), r = rr(2.5, 5); q.goal = [q.x + sin(a) * r, q.z + cos(a) * r]; q.detour = 3; q.slow = 0; if (rnd() < 0.25) q.side = -q.side; } } // something in the way: along it, and try again
      return;
    }
    q.going = 0; q.bow = 0.42; face(q, atan2(px, pz), 5, dt);
    if (q.t <= 0) { const id = take(l, q); say('rummage', 1, [l.x, l.y + 0.5, l.z]); if (id) { q.loot ||= {}; q.loot[id] = (q.loot[id] || 0) + 1; } q.t = 2.6; if (!id || Object.values(q.loot).reduce((s, v) => s + v, 0) >= 3) { q.state = q.loot ? 'away' : 'idle'; q.clock = 0; q.sated = true; } }
  }
  function frog(q, dt, e) {
    if (q.leap) {
      const L = q.leap; L.t += dt / L.T; const u = min(1, L.t); q.x = mix(L.from[0], L.to[0], u); q.z = mix(L.from[2], L.to[2], u); q.y = mix(L.from[1], L.to[1], u) + L.high * 4 * u * (1 - u);
      if (u >= 1) { q.leap = null; q.t = q.state === 'flee' ? 0.12 : rr(1.5, 9); if (L.wet) { q.gone = true; say('plop', 0.7, [q.x, q.y, q.z]); } }
      return;
    }
    const d = hypot(q.x - e.eye[0], q.y + 1 - e.eye[1], q.z - e.eye[2]); if (e.threat && q.state !== 'flee' && d < q.w.near * e.loud) { q.state = 'flee'; q.t = rr(0, 0.35); }
    if ((q.t -= dt) > 0) return;
    // to the water: the way in which the edge falls away most
    const h = 0.4, o = (x, z) => shore(x, z)?.o ?? 9, flee = q.state === 'flee', a = flee ? atan2(o(q.x - h, q.z) - o(q.x + h, q.z), o(q.x, q.z - h) - o(q.x, q.z + h)) + rr(-0.2, 0.2) : rnd() * TAU, len = flee ? rr(0.6, 0.95) : rr(0.12, 0.4);
    const x = q.x + sin(a) * len, z = q.z + cos(a) * len, s = shore(x, z), wet = !!s && s.o < -0.12, y = wet ? s.level : ground(x, z, { frog: true });
    if (y === null || (!flee && (wet || !s || s.o > 1.8))) { q.t = flee ? 0.05 : 1; if (flee && (q.tries = (q.tries || 0) + 1) > 40) q.state = 'idle'; return; }
    q.yaw = a; q.leap = { from: [q.x, q.y, q.z], to: [x, y, z], t: 0, T: 0.22 + len * 0.2, high: 0.08 + len * 0.22, wet };
  }
  function fly(q, to, out) { const d = hypot(to[0] - q.x, to[2] - q.z); q.air = { from: [q.x, q.y, q.z], to, d, t: 0, T: max(1.4, d / q.w.run), out, dip: out ? 0 : min(4, d * 0.09) }; }
  function leave(q) { const a = atan2(q.x - seen[0], q.z - seen[2]) + rr(-0.5, 0.5); fly(q, [q.x + sin(a) * 110, q.y + 16, q.z + cos(a) * 110], true); }
  function owl(q, dt, e) {
    const A = q.air;
    if (A) {
      A.t += dt; const u = min(1, A.t / A.T), at = (v) => [mix(A.from[0], A.to[0], v), mix(A.from[1], A.to[1], v) - A.dip * sin(PI * v), mix(A.from[2], A.to[2], v)], p = at(u), n = at(min(1, u + 0.02)), b = at(max(0, u - 0.02));
      [q.x, q.y, q.z] = p; face(q, atan2(n[0] - b[0], n[2] - b[2]), 9, dt); q.tilt = clamp((n[1] - b[1]) / max(0.05, hypot(n[0] - b[0], n[2] - b[2])), -0.6, 0.6);
      q.flap = max(sstep(1.6, 0.7, A.t), sstep(1.2, 0.4, A.T - A.t) * +!A.out, sstep(0.55, 0.75, sin(A.t * 1.1 + q.seed * 6))); // a few beats, and a long glide, without a sound
      if (u >= 1) { if (A.out) q.gone = true; else { q.air = null; q.t = rr(25, 70); q.tilt = 0; } }
      return;
    }
    const dx = e.eye[0] - q.x, dy = e.eye[1] - q.y, dz = e.eye[2] - q.z, d = hypot(dx, dy, dz);
    const other = (r0, r1, off) => { const l = perches(q.x, q.z, r1).filter((p) => hypot(p[0] - q.x, p[2] - q.z) > r0 && hypot(p[0] - e.eye[0], p[2] - e.eye[2]) > off); return l.length ? l[floor(rnd() * l.length)] : null; };
    if (e.threat && d < q.w.near * e.loud) { const p = other(14, 60, 22); if (p) fly(q, p); else leave(q); return; }
    if ((q.t -= dt) <= 0) { const p = other(10, 50, 6); if (p) fly(q, p); q.t = 30; return; }
    // it watches whoever is near; if you go round behind it the head comes round the other way
    if ((q.gaze = (q.gaze || 0) - dt) <= 0) { q.gaze = rr(1.5, 5); q.want = rr(-1.4, 1.4); }
    const want = d < 32 ? clamp(wrap(atan2(dx, dz) - q.yaw), -HEAD, HEAD) : q.want; q.head += clamp(want - q.head, -3.2 * dt, 3.2 * dt);
  }
  const LIVE = { fox, fennec: fox, rat, frog, owl, raccoon, roach, bat };

  const mid = (q) => [q.x, q.y + (q.air ? 0.12 : q.w.mid) * q.size / q.w.size[1], q.z];
  const api = {
    all, data, draws: [],
    // s: { t: seconds, day: 0..1, fair: no storm, cold: 0..1, threat: whether there is anyone to fear, loud: how far your steps carry, 1 walking, sees(x, y, z): in plain view }
    update(dt, eye, s) {
      const phase = phaseOf(s.day), n = floor(s.t / 900), e = { ...s, eye }; seen = eye; tick++;
      if ((look -= dt) <= 0 && eye[1] > 0) {
        look = 0.8; const ci = floor(eye[0] / CELL), cj = floor(eye[2] / CELL);
        if (s.fair) for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) settle(i, j, phase, n, eye);
        infest(phase, n, eye, s.day > 0.705 && s.day < 0.82 && s.fair); if (s.fair && phase !== 'day') prowl(phase, n, eye); if (known.size > 3000) { known.clear(); for (const q of all) known.add(q.key); }
      }
      for (let k = all.length - 1; k >= 0; k--) {
        const q = all[k], d = hypot(q.x - eye[0], q.z - eye[2]);
        if (q.dead) { if ((q.dead += dt) > LIES || d > FAR + 30) all.splice(k, 1); continue; }
        if (q.gone) { all.splice(k, 1); continue; }
        if (d > (q.air?.out ? 130 : FAR + 25)) { all.splice(k, 1); if (!q.air?.out) { known.delete(q.key); if (q.swarm?.off) known.add(q.key); } continue; } // left behind: there again when you come back
        if (q.kind === 'owl' && phase === 'day' && !q.kept && !q.air) { leave(q); continue; }
        if (q.kind === 'bat' && phase === 'day' && !q.kept) q.swarm.off = true;
        if ((SHYNESS[q.kind] || q.kind === 'raccoon') && phase === 'day' && !q.kept && d > 40) { all.splice(k, 1); continue; }
        if (q.kind === 'frog' && s.cold > 0.6) { all.splice(k, 1); continue; }
        q.bow = 0; q.snap = max(0, (q.snap || 0) - dt / 0.4); LIVE[q.kind](q, dt, e);
      }
    },
    // fills data, sorted into draws: [body, first, count]
    pack() {
      const groups = new Map(); api.draws.length = 0; let o = 0;
      for (const q of all) { if (q.wait > 0) continue; const k = q.air ? 'owlwing' : q.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
      for (const [body, list] of groups) {
        api.draws.push([body, o, list.length]);
        for (const q of list) {
          let rot = qAxis(0, 1, 0, q.yaw), y = q.y, code = q.going ? -3 : -2;
          if (q.dead) { const u = sstep(0, 0.45, q.dead); rot = qMul(rot, qAxis(0, 0, 1, 1.5 * u)); y += q.w.half * u * q.size / q.w.size[1] - 0.25 * sstep(LIES - 3, LIES, q.dead); code = -6 - 0.98 * min(1, q.dead / 0.8); }
          else if (q.kind === 'bat') { rot = qMul(rot, qAxis(1, 0, 0, -q.tilt || 0)); code = -3; }
          else if (q.air) { rot = qMul(rot, qAxis(1, 0, 0, -0.7 * (q.tilt || 0))); code = -2 - q.flap; }
          else if (q.kind === 'owl') code = headCode(q.head);
          else if (q.leap) code = -4 - 0.98 * min(1, q.leap.t);
          else if (q.snap > 0) code = -4 - 0.98 * (1 - q.snap);
          else if (q.bow) code = -4 - q.bow - 0.05 * sin(q.t * 7); // head down over what it caught
          if (q.w.run > 6 && q.kind !== 'bat' && q.kind !== 'owl' && !q.dead) { // the longer ones stand along the slope
            const h = 0.35, g = (x, z) => ground(x, z, q) ?? q.y, gx = clamp((g(q.x + h, q.z) - g(q.x - h, q.z)) / (2 * h), -0.8, 0.8), gz = clamp((g(q.x, q.z + h) - g(q.x, q.z - h)) / (2 * h), -0.8, 0.8), l = hypot(gx, 1, gz); rot = qMul(qFromY(-gx / l, 1 / l, -gz / l), rot);
          }
          data.set([q.x, y, q.z, q.size, ...rot, 28, creatureSeed(body, q.seed), q.size, code], o++ * 12);
        }
      }
      return (api.count = o);
    },
    count: 0,
    // the first within r of the line from a to b (beyond its own size): { q, at: 0..1 along it }, or null
    onLine(a, b, r) {
      const d = b.map((v, j) => v - a[j]), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; let best = null;
      for (const q of all) {
        if (q.dead || q.wait > 0) continue; const m = mid(q), p = m.map((v, j) => v - a[j]), at = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l2, 0, 1);
        if (hypot(p[0] - d[0] * at, p[1] - d[1] * at, p[2] - d[2] * at) < r + q.w.r && (!best || at < best.at)) best = { q, at };
      }
      return best;
    },
    // struck: true if that killed it
    hurt(q, dmg, eye) {
      q.hp -= dmg; if (q.hp <= 0) { q.dead = 0.001; q.leap = null; if (q.air) { q.air = null; q.tilt = 0; } if (q.kind === 'owl' || q.kind === 'bat') q.y = ground(q.x, q.z, { fall: true }) ?? q.y; return true; }
      if (q.kind === 'owl') { if (!q.air) { seen = eye; leave(q); } } else { q.state = 'idle'; q.startled = true; if (SHYNESS[q.kind] || q.kind === 'raccoon') { q.state = 'flee'; q.clock = 0; q.prey = null; } } return false;
    },
    startle(x, y, z, r) { for (const q of all) if (!q.dead && hypot(q.x - x, q.y - y, q.z - z) < r) { if (q.kind === 'owl') { if (!q.air) leave(q); } else if (q.kind === 'frog') { if (q.state !== 'flee') { q.state = 'flee'; q.t = 0; } } else if (q.state !== 'flee') { q.state = 'flee'; q.clock = 0; q.side = 1; q.prey = null; } } },
    // one of a kind that is here and awake, for its voice (earshot.js)
    voice(kind, r) { const l = all.filter((q) => !q.dead && !q.air && (q.kind === kind || (kind === 'fox' && q.kind === 'fennec')) && q.state !== 'flee' && hypot(q.x - seen[0], q.z - seen[2]) < r); if (!l.length) return null; const q = l[floor(rnd() * l.length)]; return [q.x, q.y + 0.2, q.z]; },
    // the grass is thin where rats run and frogs sit, or nobody would see them (grass.js)
    grounds() { const l = new Map(); for (const q of all) if ((q.kind === 'rat' && q.hole) || q.kind === 'frog') l.set(q.key, { x: q.hx, z: q.hz, r: q.kind === 'rat' ? 6.5 : 5.5 }); return [...l.values()]; },
    // for the console: some of a kind at a place, whatever the hour. Returns how many
    call(kind, x, z) {
      if (!CRITTERS[kind]) return 0; const key = `call${calls++}`; let n = 0;
      if (kind === 'owl') { const l = perches(x, z, 40); const p = l.sort((a, b) => hypot(a[0] - x, a[2] - z) - hypot(b[0] - x, b[2] - z))[0]; return p && add('owl', key, ...p, { t: 60, head: 0, kept: true }) ? 1 : 0; }
      if (kind === 'bat') { const y = height(x, z) + 2; pour({ key, x, y, z, dir: [seen ? x - seen[0] : 1, seen ? z - seen[2] : 0] }, 0); return all.filter((q) => q.key.includes(key)).length; }
      for (let k = 0; k < (kind === 'roach' ? 7 : kind === 'rat' ? 4 : kind === 'frog' ? 5 : 1); k++) { const p = spot({ base: null, frog: kind === 'frog' }, x, z, kind === 'fox' || kind === 'fennec' ? 3 : 2.5); if (p && add(kind, key, ...p, { kept: true })) n++; }
      return n;
    },
  };
  return api;
}
