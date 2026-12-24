// ============================================================================
// flocks: birds that come down to walk and feed, and fly up when something comes too close
// ============================================================================
// The species are those of birds.js. Where a flock may settle is drawn from the seed; what its birds do there is played out here
import { abs, atan2, ceil, clamp, cos, floor, hypot, max, min, mix, PI, sin, sstep, TAU } from '../engine/math.js';
import { biomeSpec, hash2u } from './terrain.js';

// lo, hi: height of ground it likes. pace: m/s; run: share of its moves made at a run; stay: seconds between moves; wary: how near you get;
// many: in a flock; size; fly: m/s; f, m: feathers and meat; where: region (isles: the starting ones), any if left out
export const WALKERS = [
  { kind: 0, name: 'Seagull', lo: 0.35, hi: 2.4, pace: 0.5, stay: [2, 7], wary: 8, many: [2, 5], size: [0.58, 0.68], fly: 10, f: 2, m: 1, odds: 5 },
  { kind: 9, name: 'Sandpiper', lo: 0.25, hi: 1.5, pace: 1.5, stay: [0.4, 2.2], wary: 6, many: [4, 8], size: [0.44, 0.52], fly: 11, f: 1, m: 1, odds: 6 },
  { kind: 8, name: 'Ibis', lo: 1.2, hi: 8, pace: 0.5, stay: [2, 6], wary: 10, many: [2, 5], size: [0.78, 0.92], fly: 10, f: 3, m: 1, odds: 3, where: ['isles', 'east'] },
  { kind: 10, name: 'Dove', lo: 2.6, hi: 18, pace: 0.45, stay: [0.8, 4], wary: 7, many: [3, 6], size: [0.54, 0.62], fly: 12, f: 1, m: 1, odds: 5, where: ['isles', 'south', 'east'] },
  { kind: 11, name: 'Grouse', lo: 3, hi: 34, pace: 0.45, stay: [2, 7], wary: 5.5, many: [2, 4], size: [0.68, 0.80], fly: 12, f: 2, m: 2, odds: 4, where: ['north', 'east', 'south'] },
  { kind: 3, name: 'Crow', lo: 2.6, hi: 22, pace: 0.6, stay: [1.5, 6], wary: 9, many: [3, 6], size: [0.64, 0.74], fly: 10, f: 2, m: 1, odds: 5, where: ['north', 'west', 'warzone'] },
  { kind: 4, name: 'Raven', lo: 6, hi: 34, pace: 0.55, stay: [2, 7], wary: 10, many: [1, 3], size: [0.76, 0.88], fly: 10, f: 3, m: 1, odds: 3, where: ['north', 'west', 'warzone'] },
];
export const MAX_BIRDS = 64;
const CELL = 36, FAR = 95, STAY = 170; // metres between places; seen up to here; seconds a flock is about a place
const ODDS = 0.14, BEACH = 0.6; // share of places with a flock at a time, inland and on the beach

const roam = (n) => 1.8 + n * 0.35; // how far a flock spreads out

// the species at home at a place, at this height
export function walkersAt(x, z, h) {
  const { card } = biomeSpec(x, z), home = card.ring === 0 ? 'isles' : card.dominant;
  return WALKERS.filter((w) => h >= w.lo && h <= w.hi && (!w.where || w.where.includes(home)));
}

// clear(x, y, z): room for a bird to stand there
export function createFlocks({ landH, clear, rnd = Math.random }) {
  const flocks = new Map(), gone = new Set(); // place and stay -> flock; those that have left or been shot
  const data = new Float32Array(MAX_BIRDS * 8), rr = (a, b) => a + (b - a) * rnd();
  let calls = 0;

  function spotFor(w, x, z) {
    const h = landH(x, z);
    return h >= w.lo && h <= w.hi && hypot(landH(x + 0.8, z) - landH(x - 0.8, z), landH(x, z + 0.8) - landH(x, z - 0.8)) < 0.9 && clear(x, h, z);
  }
  // a fit spot within r of a point, or null
  function near(w, x, z, r, r0 = 0, tries = 8) {
    for (let k = 0; k < tries; k++) { const a = rnd() * TAU, d = mix(r0, r, Math.sqrt(rnd())), px = x + cos(a) * d, pz = z + sin(a) * d; if (spotFor(w, px, pz)) return [px, pz]; }
    return null;
  }
  // s -> e, up over an arc; kind of flight: 'in' comes from afar, 'out' is for good, 'hop' to another place near by
  function launch(b, w, to, kind, wait = 0) {
    const from = [b.x, b.y, b.z], d = hypot(to[0] - from[0], to[2] - from[2]);
    b.air = { from, to, kind, t: -wait, T: max(1.6, d / w.fly), arc: kind === 'hop' ? min(9, 2.5 + d * 0.14) : 0, side: rr(-0.14, 0.14) * d, d };
  }
  function makeBirds(w, x, z, n, flyIn) {
    const birds = [];
    for (let i = 0; i < n; i++) {
      const p = near(w, x, z, roam(n)); if (!p) continue;
      const b = { w, x: p[0], z: p[1], y: landH(...p), yaw: rnd() * TAU, size: rr(...w.size), seed: rnd(), go: 0, peck: 0, walked: rnd() * 9, wait: rr(0, 3), feed: rnd() < 0.5, goal: null, air: null };
      if (flyIn) { const to = [b.x, b.y, b.z], a = flyIn.a + rr(-0.05, 0.05); Object.assign(b, { x: b.x + cos(a) * 80, z: b.z + sin(a) * 80, y: b.y + 26 + rr(-2, 2) }); launch(b, w, to, 'in', rr(0, 1.2)); }
      birds.push(b);
    }
    return birds;
  }
  function settle(i, j, n, eye) { // the flock of a place in its nth stay, or null
    const salt = 70000 + (n % 4000) * 9;
    if (hash2u(i, j, salt) > BEACH) return null;
    for (let k = 0; k < 4; k++) { // beaches are narrow: several tries to find one
      const x = (i + hash2u(i, j, salt + 1 + k)) * CELL, z = (j + hash2u(i + 9, j, salt + 1 + k)) * CELL, h = landH(x, z), all = walkersAt(x, z, h);
      if (!all.length || (h > 2.4 && hash2u(i, j, salt) > ODDS)) continue;
      let r = hash2u(i, j, salt + 6) * all.reduce((s, w) => s + w.odds, 0);
      const w = all.find((q) => (r -= q.odds) <= 0) || all[0];
      if (!spotFor(w, x, z)) continue;
      const seen = hypot(x - eye[0], z - eye[2]) < 60, birds = makeBirds(w, x, z, floor(mix(w.many[0], w.many[1] + 0.999, hash2u(i, j, salt + 7))), seen ? { a: rnd() * TAU } : null);
      if (birds.length) return { w, x, z, birds, scared: 0 };
    }
    return null;
  }
  const leave = (f, from) => { f.leaving = true; const a = from ? atan2(f.z - from[2], f.x - from[0]) : rnd() * TAU; for (const b of f.birds) { const q = a + rr(-0.25, 0.25); launch(b, f.w, [b.x + cos(q) * 130, b.y + rr(26, 38), b.z + sin(q) * 130], 'out', rr(0, 0.5)); } };
  // up they go: to another place not far off, or away
  function flush(f, from) {
    if (f.leaving || f.birds.some((b) => b.air)) return;
    f.scared++;
    const a = atan2(f.z - from[2], f.x - from[0]);
    for (let k = 0; k < 14 && f.scared < 4; k++) {
      const q = a + rr(-1.2, 1.2), d = rr(22, 42), x = f.x + cos(q) * d, z = f.z + sin(q) * d;
      if (!spotFor(f.w, x, z)) continue;
      f.x = x; f.z = z;
      for (const b of f.birds) { const p = near(f.w, x, z, roam(f.birds.length)) || [x, z]; launch(b, f.w, [p[0], landH(...p), p[1]], 'hop', rr(0, 0.45)); }
      return;
    }
    leave(f, from);
  }

  function walk(b, f, dt) {
    const { w } = b;
    if (b.goal) {
      const dx = b.goal[0] - b.x, dz = b.goal[1] - b.z, d = hypot(dx, dz), turn = ((atan2(dz, dx) - b.yaw + PI * 3) % TAU + TAU) % TAU - PI;
      b.yaw += clamp(turn, -5 * dt, 5 * dt);
      b.go = min(1, b.go + dt * 5);
      const step = min(d, w.pace * dt * b.go * max(0, cos(turn))), x = b.x + cos(b.yaw) * step, z = b.z + sin(b.yaw) * step, y = landH(x, z);
      if (d < 0.08 || (b.late += dt) > 9 || y < w.lo - 0.15 || !clear(x, y, z)) { b.goal = null; b.wait = rr(...w.stay); b.feed = rnd() < 0.7; } else { b.x = x; b.z = z; b.y = y; b.walked += step / b.size; }
    } else {
      b.go = max(0, b.go - dt * 6);
      if ((b.wait -= dt) <= 0) { b.goal = near(w, f.x, f.z, 0.5 + roam(f.birds.length), 0, 3); b.late = 0; b.wait = 0.5; }
    }
    // the bill goes to the ground and up again while it feeds
    const down = !b.goal && b.feed && b.wait > 0.3 ? 0.80 + 0.20 * sin(b.wait * 13 + b.seed * 9) : 0;
    b.peck += (down - b.peck) * min(1, dt * 7);
  }
  function fly(b, f, dt) {
    const A = b.air; A.t += dt;
    if (A.t < 0) return true;
    const u = min(1, A.t / A.T);
    if (u >= 1) { if (A.kind === 'out') return false; Object.assign(b, { x: A.to[0], y: A.to[1], z: A.to[2], air: null, go: 0, peck: 0, goal: null, wait: rr(0.8, 2.5), feed: false, climb: 0 }); return true; }
    const ease = (v) => (A.kind === 'out' ? v ** 1.35 : A.kind === 'in' ? 1 - (1 - v) ** 1.35 : v * v * (3 - 2 * v));
    const at = (v) => { const s = ease(v), q = A.side * sin(PI * s) / A.d, dx = A.to[0] - A.from[0], dz = A.to[2] - A.from[2], lift = A.kind === 'out' ? s ** 0.8 : A.kind === 'in' ? 1 - (1 - s) ** 0.9 : s; return [A.from[0] + dx * s - dz * q, mix(A.from[1], A.to[1], lift) + A.arc * sin(PI * s), A.from[2] + dz * s + dx * q]; };
    const p = at(u), n = at(min(1, u + 0.02)), o = at(max(0, u - 0.02)), dx = n[0] - o[0], dy = n[1] - o[1], dz = n[2] - o[2], h = hypot(dx, dz);
    b.x = p[0]; b.y = max(p[1], landH(p[0], p[2])); b.z = p[2];
    if (h > 1e-5) b.yaw = atan2(dz, dx);
    const left = A.T - A.t, brake = A.kind === 'out' ? 0 : sstep(1.1, 0.1, left); // rears up and beats hard to land
    b.climb = clamp(mix(dy / max(h, 0.01) * 0.6, 0.55, brake), -0.5, 0.75);
    b.flap = max(sstep(2.2, 1.2, A.t), sstep(2.2, 1.2, left) * +(A.kind !== 'out'), 0.5 + 0.5 * sin(A.t * 1.7 + b.seed * 9));
    return true;
  }

  const each = function* () { for (const f of flocks.values()) for (const b of f.birds) yield [f, b]; };
  const api = {
    data, draws: [], count: 0,
    // out: whether the hour and weather suit them. eye: [x, y, z]; loud: how far your steps carry, 1 walking
    update(dt, t, eye, out, loud = 1) {
      const R = ceil(FAR / CELL), ci = floor(eye[0] / CELL), cj = floor(eye[2] / CELL), due = new Set();
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
        const n = floor(t / STAY + hash2u(i, j, 69999) * 5), key = `${i},${j},${n}`; due.add(key);
        if (!out || flocks.has(key) || gone.has(key) || hypot((i + 0.5) * CELL - eye[0], (j + 0.5) * CELL - eye[2]) > FAR - 8) continue;
        const f = settle(i, j, n, eye);
        if (f) flocks.set(key, f); else gone.add(key);
      }
      if (gone.size > 4000) gone.clear();
      for (const [key, f] of flocks) {
        const d = hypot(f.x - eye[0], f.z - eye[2]);
        if (d > FAR + 25 || !f.birds.length) { flocks.delete(key); if (!f.birds.length) gone.add(key); continue; }
        if ((!out || !(due.has(key) || f.kept)) && !f.leaving && !f.birds.some((b) => b.air)) leave(f);
        for (const b of f.birds) if (!b.air && hypot(b.x - eye[0], b.y + 1.5 - eye[1], b.z - eye[2]) < f.w.wary * loud) { flush(f, eye); break; }
        f.birds = f.birds.filter((b) => (b.air ? fly(b, f, dt) : (walk(b, f, dt), true)));
      }
    },
    // fills data, sorted into draws: [kind, flying, far, first, count]. near: metres the detailed mesh is for
    pack(eye, close = 22) {
      const groups = new Map(); let n = 0;
      for (const [, b] of each()) {
        if (n++ >= MAX_BIRDS) break;
        const up = b.air && b.air.t >= 0, far = hypot(b.x - eye[0], b.y - eye[1], b.z - eye[2]) > close, key = b.w.kind * 4 + (up ? 2 : 0) + +far;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(b);
      }
      let o = 0; api.draws.length = 0;
      for (const [key, list] of groups) {
        api.draws.push([key >> 2, !!(key & 2), key & 1, o, list.length]);
        for (const b of list) data.set(key & 2 // see vsBird and vsStand
          ? [b.x, b.y + 0.12 * b.size, b.z, -2 - b.climb, b.yaw, b.flap, b.size, b.seed] : [b.x, b.y, b.z, b.walked, b.yaw, 2 * floor(b.go * 10) + clamp(b.peck, 0, 1), b.size, b.seed], o++ * 8);
      }
      api.count = o;
      return o;
    },
    // the first bird within r of the line from a to b (beyond its own size): { flock, bird, at: 0..1 along it }, or null
    onLine(a, b, r) {
      const d = b.map((v, j) => v - a[j]), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; let best = null;
      for (const [flock, bird] of each()) {
        const p = [bird.x - a[0], bird.y + (bird.air ? 0.1 : 0.26) * bird.size - a[1], bird.z - a[2]], u = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l2, 0, 1);
        if (hypot(p[0] - d[0] * u, p[1] - d[1] * u, p[2] - d[2] * u) < r + 0.3 * bird.size && (!best || u < best.at)) best = { flock, bird, at: u };
      }
      return best;
    },
    near(x, z, r, cb) { for (const [, b] of each()) if (hypot(b.x - x, b.z - z) < r) cb(b.w.kind, b.x, b.y + 0.3, b.z); },
    take({ flock, bird }, from) { flock.birds.splice(flock.birds.indexOf(bird), 1); flush(flock, from); },
    startle(x, y, z, r) { for (const f of flocks.values()) if (f.birds.some((b) => !b.air && abs(b.y - y) < r && hypot(b.x - x, b.z - z) < r)) flush(f, [x, y, z]); },
    // for the console: a flock by name at a place, whatever the place. Returns how many
    call(name, x, z, wary = 99) {
      const w = WALKERS.find((q) => q.name.toLowerCase().includes(name.toLowerCase())); if (!w) return 0;
      const own = { ...w, lo: 0.1, hi: 60, wary: min(w.wary, wary) }, birds = makeBirds(own, x, z, w.many[1], null);
      if (birds.length) flocks.set(`call${calls++}`, { w: own, x, z, birds, scared: 0, kept: true });
      return birds.length;
    },
    // where they are feeding or about to land: grass is kept short there, or nobody would see them
    grounds: () => [...flocks.values()].filter((f) => !f.leaving && f.birds.length).map((f) => ({ x: f.x, z: f.z, r: roam(f.w.many[1]) + 3 })),
    flocks,
  };
  return api;
}
