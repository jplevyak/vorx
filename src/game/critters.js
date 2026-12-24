// ============================================================================
// critters: the small animals that belong to a place and an hour. Foxes at dusk, rats in ruins, frogs by the water, owls in the pines at night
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
};
export const MAX_CRITTERS = 28;
const CELL = 40, FAR = 62, SHY = 17; // metres between places; how far off they live; none turns up nearer than this
const RATS = 11; // no new nest is stirred while this many are about: there must be room for the others
const LIES = 25; // seconds a dead one lies there
// day: 0..1, midnight to midnight
export const phaseOf = (day) => (day < 0.19 || day > 0.81 ? 'night' : day < 0.3 || day > 0.7 ? 'dim' : 'day');
// the chance of each in a cell where it could live
export const ODDS = { fox: { day: 0, dim: 0.3, night: 0.12 }, owl: { day: 0, dim: 0, night: 0.45 }, frog: { day: 0.5, dim: 0.9, night: 0.9 }, rat: { day: 0.75, dim: 0.75, night: 0.95 } };
// which fox lives at a place, if any
export function foxAt(x, z) {
  const { card } = biomeSpec(x, z); if (card.ring === 0) return null;
  return card.dominant === 'south' ? 'fennec' : card.dominant === 'north' || card.dominant === 'east' ? 'fox' : null;
}
const HEAD = 2.3; // how far an owl turns its head, radians either way (creatures.js)
export const headCode = (turn) => -4 - Math.asin((clamp(turn, -HEAD, HEAD) + HEAD) / (2 * HEAD)) / PI;
const wrap = (a) => (((a + PI) % TAU) + TAU) % TAU - PI;

// ground(x, z, q): the height where q may step, or null. ready(x, z): the land there is loaded. shore(x, z): the water's edge there, { level, o: metres inside it, still }, or null.
// perches(x, z, r): [[x, y, z]] tops of pines. haunts(x, z, r): [{ key, x, z, y, hole }] where rats live, hole: [x, z] to run to.
// quarry(x, z, r): a rabbit { f, x, z }, or null; scare(f, fox); caught(f). say(sound, loudness, [x, y, z])
export function createCritters({ ground, ready, shore, perches, haunts, quarry, scare, caught, say = () => {}, rnd = Math.random }) {
  const all = [], known = new Set(), data = new Float32Array(MAX_CRITTERS * 12), rr = (a, b) => a + (b - a) * rnd(); let look = 0, calls = 0, seen = null;

  function add(kind, key, x, y, z, more) {
    if (all.length >= MAX_CRITTERS) return null;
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
    if (hash2u(i, j, salt + 2) < ODDS.owl[phase]) once('owl', X, Z, (key) => { const l = perches(X, Z, CELL * 0.6); if (!l.length) return; const p = l[floor(rnd() * l.length)], q = add('owl', key, ...p, { t: rr(15, 50), head: 0 }); if (q) q.yaw = rnd() * TAU; });
    if (hash2u(i, j, salt + 3) < ODDS.frog[phase]) once('frog', X, Z, (key) => {
      let found = null; for (let k = 0; k < 40 && !found; k++) { const x = X + (hash2u(i, j, salt + 10 + k) - 0.5) * CELL, z = Z + (hash2u(i + 9, j, salt + 10 + k) - 0.5) * CELL, s = shore(x, z); if (s?.still && s.o > 0.1 && s.o < 1.6) found = [x, z]; }
      if (found) for (let k = 0, many = 2 + floor(rnd() * 4); k < many * 3 && many > 0; k++) {
        const x = found[0] + rr(-4, 4), z = found[1] + rr(-4, 4), s = shore(x, z), y = s && s.still && s.o > 0.08 && s.o < 1.6 ? ground(x, z, { frog: true }) : null;
        if (y !== null && add('frog', key, x, y, z, { hx: found[0], hz: found[1] })) many--;
      }
    });
  }
  function infest(phase, n, eye) {
    const far = (h) => hypot(h.x - eye[0], h.z - eye[2]);
    for (const h of haunts(eye[0], eye[2], FAR - 14).sort((a, b) => far(a) - far(b))) {
      if (all.reduce((k, q) => k + (q.kind === 'rat'), 0) >= RATS) return;
      const key = `rat:${h.key},${phase},${n}`; if (known.has(key) || !ready(h.x, h.z) || hypot(h.x - eye[0], h.z - eye[2]) < 12) continue; known.add(key);
      if (rnd() > ODDS.rat[phase]) continue;
      const q0 = { base: h.y ?? null }; for (let k = 0, many = 2 + floor(rnd() * 3); k < many; k++) { const p = spot(q0, h.x, h.z, h.r ?? 4.5, h.r0 ?? 0); if (p) add('rat', key, ...p, { base: q0.base, hole: h.hole || null, hx: h.x, hz: h.z }); }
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
      const y = ground(x, z, q); if (y === null || abs(y - q.y) > 0.5 + go * 1.6) continue;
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
  const LIVE = { fox, fennec: fox, rat, frog, owl };

  const mid = (q) => [q.x, q.y + (q.air ? 0.12 : q.w.mid) * q.size / q.w.size[1], q.z];
  const api = {
    all, data, draws: [],
    // s: { t: seconds, day: 0..1, fair: no storm, cold: 0..1, threat: whether there is anyone to fear, loud: how far your steps carry, 1 walking, sees(x, y, z): in plain view }
    update(dt, eye, s) {
      const phase = phaseOf(s.day), n = floor(s.t / 900), e = { ...s, eye }; seen = eye;
      if ((look -= dt) <= 0 && eye[1] > 0) {
        look = 0.8; const ci = floor(eye[0] / CELL), cj = floor(eye[2] / CELL);
        if (s.fair) for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) settle(i, j, phase, n, eye);
        infest(phase, n, eye); if (known.size > 3000) { known.clear(); for (const q of all) known.add(q.key); }
      }
      for (let k = all.length - 1; k >= 0; k--) {
        const q = all[k], d = hypot(q.x - eye[0], q.z - eye[2]);
        if (q.dead) { if ((q.dead += dt) > LIES || d > FAR + 30) all.splice(k, 1); continue; }
        if (q.gone) { all.splice(k, 1); continue; }
        if (d > (q.air?.out ? 130 : FAR + 25)) { all.splice(k, 1); if (!q.air?.out) known.delete(q.key); continue; } // left behind: there again when you come back
        if (q.kind === 'owl' && phase === 'day' && !q.kept && !q.air) { leave(q); continue; }
        if (SHYNESS[q.kind] && phase === 'day' && !q.kept && d > 40) { all.splice(k, 1); continue; }
        if (q.kind === 'frog' && s.cold > 0.6) { all.splice(k, 1); continue; }
        q.bow = 0; q.snap = max(0, (q.snap || 0) - dt / 0.4); LIVE[q.kind](q, dt, e);
      }
    },
    // fills data, sorted into draws: [body, first, count]
    pack() {
      const groups = new Map(); api.draws.length = 0; let o = 0;
      for (const q of all) { const k = q.air ? 'owlwing' : q.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
      for (const [body, list] of groups) {
        api.draws.push([body, o, list.length]);
        for (const q of list) {
          let rot = qAxis(0, 1, 0, q.yaw), y = q.y, code = q.going ? -3 : -2;
          if (q.dead) { const u = sstep(0, 0.45, q.dead); rot = qMul(rot, qAxis(0, 0, 1, 1.5 * u)); y += q.w.half * u * q.size / q.w.size[1] - 0.25 * sstep(LIES - 3, LIES, q.dead); code = -6 - 0.98 * min(1, q.dead / 0.8); }
          else if (q.air) { rot = qMul(rot, qAxis(1, 0, 0, -0.7 * (q.tilt || 0))); code = -2 - q.flap; }
          else if (q.kind === 'owl') code = headCode(q.head);
          else if (q.leap) code = -4 - 0.98 * min(1, q.leap.t);
          else if (q.snap > 0) code = -4 - 0.98 * (1 - q.snap);
          else if (q.bow) code = -4 - q.bow - 0.05 * sin(q.t * 7); // head down over what it caught
          if (q.w.run > 8 && !q.dead) { // the longer ones stand along the slope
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
        if (q.dead) continue; const m = mid(q), p = m.map((v, j) => v - a[j]), at = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l2, 0, 1);
        if (hypot(p[0] - d[0] * at, p[1] - d[1] * at, p[2] - d[2] * at) < r + q.w.r && (!best || at < best.at)) best = { q, at };
      }
      return best;
    },
    // struck: true if that killed it
    hurt(q, dmg, eye) {
      q.hp -= dmg; if (q.hp <= 0) { q.dead = 0.001; q.leap = null; if (q.air) { q.air = null; q.tilt = 0; } if (q.kind === 'owl') q.y = ground(q.x, q.z, { fall: true }) ?? q.y; return true; }
      if (q.kind === 'owl') { if (!q.air) { seen = eye; leave(q); } } else { q.state = 'idle'; q.startled = true; if (SHYNESS[q.kind]) { q.state = 'flee'; q.clock = 0; q.prey = null; } } return false;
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
      for (let k = 0; k < (kind === 'rat' ? 4 : kind === 'frog' ? 5 : 1); k++) { const p = spot({ base: null, frog: kind === 'frog' }, x, z, kind === 'fox' || kind === 'fennec' ? 3 : 2.5); if (p && add(kind, key, ...p, { kept: true })) n++; }
      return n;
    },
  };
  return api;
}
