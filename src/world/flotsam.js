// ============================================================================
// flotsam: crates and bits of crates that the sea leaves on the beaches, the strongboxes of wrecks, and what is in them
// ============================================================================
// Every stretch of shore gets another chance each few days, drawn from the seed, so a beach is worth walking again later
import { abs, ceil, cos, floor, hypot, Mesh, min, max, mix, PI, qAxis, qFromY, qMul, sin, TAU } from '../engine/math.js';
import { BOARD, END, board as timber, partCode } from './carpentry.js';
import { hash2u } from './terrain.js';

export const TIDE = 720 * 4; // seconds a crate lies there (four days)
export const MAX_FLOTSAM = 48;
const CELL = 48, FAR = 130, ODDS = 0.25, WHOLE = 0.4; // metres; seen up to here; stretches of shore with one; share of those still nailed shut
const LOW = 0.45, HIGH = 1.5; // height of beach they are left on

// what is inside: chances out of 1, and then one of the list by its odds (item, least, most, odds)
export const CHANCES = { whole: { map: 0.1, good: 0.15, junk: 0.63 }, broken: { map: 0.04, good: 0.05, junk: 0.46 } }; // the rest are empty
export const JUNK = ['soggy_boot', 'cracked_bottle', 'rusted_tin', 'frayed_rope', 'broken_compass', 'pulped_book', 'bent_spoon', 'snapped_oar'];
export const GOOD = [
  ['flint_arrow', 4, 8, 5], ['hide', 1, 3, 4], ['sinew', 2, 4, 3], ['coal', 3, 6, 4], ['resin', 2, 4, 3], ['feather', 3, 6, 4],
  ['copper_wire', 2, 4, 3], ['mana_shard', 1, 3, 3], ['bucket', 1, 1, 2], ['relay_pin', 1, 1, 2], ['slag_lens', 1, 1, 2], ['hunter_bow', 1, 1, 1],
];

// rnd: 0..1 draws. Returns { map, items: [[id, how many]] }
export function unpack(whole, rnd) {
  const c = CHANCES[whole ? 'whole' : 'broken'], u = rnd(), items = [], junk = () => items.push([JUNK[floor(rnd() * JUNK.length)], 1]);
  if (u < c.map) return { map: true, items };
  if (u < c.map + c.good) {
    let r = rnd() * GOOD.reduce((s, g) => s + g[3], 0);
    const [id, lo, hi] = GOOD.find((g) => (r -= g[3]) < 0) || GOOD[0];
    items.push([id, floor(mix(lo, hi + 1, rnd()))]);
  } else if (u < c.map + c.good + c.junk) { junk(); if (whole && rnd() < 0.5) junk(); }
  return { map: false, items };
}

// a wreck's strongbox always holds a piece of a map and two useful things, more of them than a crate would
export function unpackBox(rnd) {
  const left = [...GOOD], items = [0, 1].map(() => { const [[id, , hi]] = left.splice(floor(rnd() * left.length), 1); return [id, hi > 1 ? hi + floor(rnd() * 4) : 1]; });
  return { map: true, items };
}

// ---------------------------------------------------------------- pieces of a map
// A torn sheet of country that is still unknown: { x, z, cells: ['i,j'] }, or null if there is none about.
// known(i, j): that cell of the map has been seen; cell: its size in metres
export function mapPiece({ x, z, landH, known, cell, rnd }) {
  let best = null, top = 0.25;
  for (let k = 0; k < 40; k++) {
    const a = rnd() * TAU, d = mix(260, 1000, rnd()), px = x + cos(a) * d, pz = z + sin(a) * d;
    let land = 0, fresh = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const qx = px + i * 60, qz = pz + j * 60;
      land += +(landH(qx, qz) > 0.5); fresh += +!known(floor(qx / cell), floor(qz / cell));
    }
    const score = min(land / 25, 0.6) * (fresh / 25) ** 2;
    if (score > top || (!best && score > 0.05)) { best = [px, pz]; top = max(top, score); }
  }
  if (!best) return null;
  const [px, pz] = best, turn = rnd() * PI, hw = mix(130, 180, rnd()), hh = mix(100, 140, rnd()), ph = [0, 1, 2, 3].map(() => rnd() * TAU), cells = [], R = ceil(250 / cell);
  const rag = (v, p) => 16 * sin(v * 0.045 + p) + 9 * sin(v * 0.13 + p * 3); // the torn edges
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const ci = floor(px / cell) + i, cj = floor(pz / cell) + j, dx = (ci + 0.5) * cell - px, dz = (cj + 0.5) * cell - pz;
    const u = dx * cos(turn) + dz * sin(turn), v = dz * cos(turn) - dx * sin(turn);
    if (abs(u) < hw + rag(v, ph[u > 0 ? 0 : 1]) && abs(v) < hh + rag(u, ph[v > 0 ? 2 : 3])) cells.push(`${ci},${cj}`);
  }
  return { x: px, z: pz, cells };
}

const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
export const wayTo = (dx, dz) => WAYS[((Math.round(Math.atan2(dz, dx) / (PI / 4)) % 8) + 8) % 8];

// ---------------------------------------------------------------- where they lie
// clear(x, y, z): room there, or null while that ground is not loaded
// wrecks(x, z, r): those about (see wrecks.js). More washes up near one
export function createFlotsam({ landH, clear, saved, wrecks = () => [] }) {
  let t = Number.isFinite(saved?.t) ? saved.t : 0, calls = 0;
  const got = new Set(Array.isArray(saved?.got) ? saved.got : []), all = new Map(), bare = new Set(); // searched; lying about; stretches with none
  const data = new Float32Array(MAX_FLOTSAM * 12);

  const turnOf = (i, j) => floor(t / TIDE + hash2u(i, j, 81000)); // each stretch changes at its own hour
  function make(key, x, z, whole, seed) {
    const e = 0.5, y = landH(x, z), gx = (landH(x + e, z) - landH(x - e, z)) / (2 * e), gz = (landH(x, z + e) - landH(x, z - e)) / (2 * e), l = hypot(gx, 1, gz);
    const yaw = seed * TAU, tip = whole ? mix(-0.2, 0.2, (seed * 7.3) % 1) : 0; // pitched a little, one end in the sand
    return { key, x, y, z, whole, seed, yaw, q: qMul(qFromY(-gx / l, 1 / l, -gz / l), qMul(qAxis(0, 1, 0, yaw), qAxis(0, 0, 1, tip))), open: got.has(key) };
  }
  function settle(i, j, n) { // what a stretch holds: a crate, null for nothing, undefined if it cannot be told yet
    const s = 82000 + (n % 4000) * 24, h = (k) => hash2u(i, j, s + k);
    if (h(0) > ODDS && (h(0) > 0.85 || !wrecks((i + 0.5) * CELL, (j + 0.5) * CELL, 110).length)) return null;
    for (let k = 0; k < 10; k++) {
      let x = (i + h(2 + k * 2)) * CELL, z = (j + h(3 + k * 2)) * CELL, y = landH(x, z); const want = mix(LOW + 0.1, HIGH - 0.2, h(22));
      for (let q = 0; q < 5 && abs(y - want) > 0.15; q++) { // beaches are narrow: go down (or up) the slope to it
        const gx = (landH(x + 1, z) - landH(x - 1, z)) / 2, gz = (landH(x, z + 1) - landH(x, z - 1)) / 2, g2 = gx * gx + gz * gz, go = min(10, abs(want - y) / Math.sqrt(g2 + 1e-6)) * Math.sign(want - y) / Math.sqrt(g2 + 1e-6);
        x += gx * go; z += gz * go; y = landH(x, z);
      }
      if (y < LOW || y > HIGH || floor(x / CELL) !== i || floor(z / CELL) !== j || hypot(landH(x + 1, z) - landH(x - 1, z), landH(x, z + 1) - landH(x, z - 1)) > 1.6) continue;
      const ok = clear(x, y + 0.5, z);
      if (ok === null) return undefined;
      if (ok) return make(`${i},${j},${n}`, x, z, h(1) < WHOLE, h(23));
    }
    return null;
  }

  const api = {
    data, draws: [], all,
    tick(dt) { t += dt; },
    update(eye) {
      const R = ceil(FAR / CELL), ci = floor(eye[0] / CELL), cj = floor(eye[2] / CELL);
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
        const key = `${i},${j},${turnOf(i, j)}`;
        if (all.has(key) || bare.has(key)) continue;
        const f = settle(i, j, turnOf(i, j));
        if (f) all.set(key, f); else if (f === null) bare.add(key);
      }
      for (const w of wrecks(eye[0], eye[2], FAR)) if (!all.has(w.id)) all.set(w.id, { key: w.id, box: true, whole: true, kept: true, part: w.part, goods: w.goods, chart: w.chart, ...w.box, seed: hash2u(floor(w.x), floor(w.z), 5), q: qAxis(0, 1, 0, w.box.yaw), open: got.has(w.id) });
      if (bare.size > 3000) bare.clear();
      for (const [key, f] of all) { // the sea takes them back, but not while you look
        const d = hypot(f.x - eye[0], f.z - eye[2]), [i, j, n] = key.split(',').map(Number);
        if (d > FAR + CELL * 2 || (d > 45 && !f.kept && n !== turnOf(i, j))) all.delete(key);
      }
    },
    // fills data, sorted into draws: [0 shut, 1 opened, 2 broken, 3 and 4 a strongbox shut and opened; first; count]
    pack() {
      let o = 0; api.draws.length = 0;
      for (let k = 0; k < 5; k++) {
        const first = o;
        for (const f of all.values()) if ((f.box ? 3 + f.open : f.whole ? +f.open : 2) === k && o < MAX_FLOTSAM) data.set([f.x, f.y - 0.05, f.z, 1, ...f.q, 15, f.seed, 1, 0], o++ * 12);
        if (o > first) api.draws.push([k, first, o - first]);
      }
      return (api.count = o);
    },
    count: 0,
    // the unsearched one that a line of sight meets within `far`: { f, dist } or null
    onRay(o, d, far) {
      let best = null;
      for (const f of all.values()) {
        if (f.open) continue;
        const r = f.whole ? 0.6 : 0.7, p = [f.x - o[0], f.y + (f.whole ? 0.28 : 0.12) - o[1], f.z - o[2]], u = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
        if (u > 0.1 && u < min(far, best?.dist ?? far) && p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - u * u < r * r) best = { f, dist: u };
      }
      return best;
    },
    // how deep a point is inside a crate (negative outside): they can be walked into and stood on. Loose boards are stepped over
    depth(x, y, z) {
      let best = -1e3;
      for (const f of all.values()) {
        const dx = x - f.x, dz = z - f.z; if (!f.whole || abs(dx) > 3 || abs(dz) > 3) continue;
        const u = abs(dx * cos(f.yaw) - dz * sin(f.yaw)) - 0.48, w = abs(dx * sin(f.yaw) + dz * cos(f.yaw)) - 0.33, v = abs(y - f.y - 0.27) - 0.32;
        best = max(best, -(hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0)));
      }
      return best;
    },
    // search one: what was in it. The same crate always holds the same, so loading a save changes nothing
    take(f) {
      f.open = true; got.add(f.key);
      if (f.box) { let n = 0; const b = unpackBox(() => hash2u(floor(f.x), floor(f.z), 6e5 + n++)); if (f.part) b.items.unshift([f.part, 1]); if (f.goods) Object.assign(b, { items: f.goods, map: false, chart: f.chart }); return b; }
      const [i, j, n] = f.key.split(',').map(Number); let k = 0;
      return unpack(f.whole, () => hash2u(i, j, 5e5 + (n % 4000) * 16 + k++));
    },
    // for the console: one at a place, whatever the place
    call(x, z, whole, seed = Math.random()) { const f = make(`${floor(seed * 1e6)},${calls++},0`, x, z, whole, seed); f.kept = true; all.set(f.key, f); return f; },
    export() {
      const now = [...got].filter((key) => { const [i, j, n] = key.split(',').map(Number); return /^(wreck|cave|isles|landmark|dungeon|outpost)/.test(key) || n === turnOf(i, j); });
      return { t, got: now };
    },
  };
  return api;
}

// ---------------------------------------------------------------- meshes
// Timber of wgsl.js (15): aux -.1 is board bleached by the sea, .5 rusted iron
const WOOD = -0.1, IRON = 0.5;
const board = (m, c, h, aux = WOOD, yaw = 0, tilt = 0, roll = 0, broken = 0) => timber(m, c, h, aux, { yaw, tilt, roll, broken });

// a strongbox: boards bound with iron under a rounded lid, shut or thrown back
function meshBox(open) {
  const m = new Mesh(), L = 0.46, W = 0.29, H = 0.36, wood = partCode(BOARD, 0), N = 7, o = { endAux: partCode(END, 0) };
  for (const y of [0.1, 0.27]) { for (const s of [-1, 1]) { timber(m, [0, y, s * W], [L, 0.083, 0.022], wood, o); timber(m, [s * (L - 0.022), y, 0], [0.022, 0.083, W - 0.02], partCode(BOARD, 2)); } }
  timber(m, [0, 0.03, 0], [L, 0.02, W], wood);
  const lid = (a, r, x) => { const y = sin(a) * r * 0.72, z = cos(a) * r, c = open ? cos(-1.75) : 1, s = open ? sin(-1.75) : 0, zz = z + W; return [x, H + y * c - zz * s, -W + y * s + zz * c]; }; // hinged along the back
  const arc = (r, x0, x1, aux) => { for (let k = 0; k < N; k++) { const a = PI * k / N, b = PI * (k + 1) / N; m.quad(...[lid(a, r, x1), lid(b, r, x1), lid(b, r, x0), lid(a, r, x0)].map((p) => m.v(...p, aux))); m.quad(...[lid(a, r - 0.03, x0), lid(b, r - 0.03, x0), lid(b, r - 0.03, x1), lid(a, r - 0.03, x1)].map((p) => m.v(...p, aux)));
    for (const [x, f] of [[x0, 1], [x1, 0]]) { const q = [lid(a, r, x), lid(b, r, x), lid(b, r - 0.03, x), lid(a, r - 0.03, x)]; m.quad(...(f ? q : q.reverse()).map((p) => m.v(...p, aux))); } } };
  arc(W + 0.022, -L, L, wood);
  for (const x of [-L + 0.02, L - 0.02]) for (let k = 1; k < N - 1; k++) { const t = [lid(0, W, x), lid(PI * k / N, W, x), lid(PI * (k + 1) / N, W, x)]; m.tri(...t.map((p) => m.v(...p, wood))); m.tri(...t.reverse().map((p) => m.v(...p, wood))); }
  for (const x of [-0.3, 0.3]) { arc(W + 0.034, x - 0.03, x + 0.03, IRON); for (const s of [-1, 1]) timber(m, [x, H / 2, s * (W + 0.024)], [0.03, H / 2, 0.008], IRON); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) timber(m, [x * (L - 0.02), 0.06, z * (W - 0.01)], [0.035, 0.06, 0.045], IRON);
  timber(m, [0, H - 0.07, W + 0.03], [0.055, 0.07, 0.014], IRON);
  return m;
}

// 0 shut, 1 opened, 2 broken; 3 and 4 a strongbox, shut and opened. About 0.95 m long, standing on y = 0
export function meshCrate(kind) {
  if (kind > 2) return meshBox(kind === 4);
  const m = new Mesh(), L = 0.46, W = 0.31, H = 0.58, T = 0.016;
  if (kind < 2) {
    for (let k = 0; k < 4; k++) { // the sides, four boards high with gaps between
      const y = 0.075 + k * 0.143, gone = kind === 1 && k === 3;
      for (const s of [-1, 1]) {
        board(m, [0, y, s * W], [L, 0.066, T], WOOD, 0.006 * s * (k - 1));
        if (!(gone && s > 0)) board(m, [s * L, y, 0], [T, 0.066, W - T]);
      }
    }
    for (const z of [-0.2, 0, 0.2]) board(m, [0, 0.02, z], [L - T, 0.014, 0.095]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { // posts and battens, with iron at the corners
      board(m, [x * (L - 0.05), H / 2, z * (W + 0.028)], [0.042, H / 2, 0.014]);
      board(m, [x * (L + 0.006), 0.05, z * (W + 0.006)], [0.05, 0.035, 0.044], IRON); board(m, [x * (L + 0.006), H - 0.05, z * (W + 0.006)], [0.05, 0.035, 0.044], IRON);
    }
    if (kind === 0) {
      for (let k = 0; k < 4; k++) board(m, [0, H + 0.012, -0.246 + k * 0.164], [L + 0.02, 0.016, 0.076], WOOD, k === 2 ? 0.02 : 0);
      for (const x of [-0.3, 0.3]) board(m, [x, H + 0.04, 0], [0.04, 0.014, W + 0.01]);
    } else { // the lid lies against one side
      for (let k = 0; k < 3; k++) board(m, [0.04, 0.10 + k * 0.145, W + 0.24 - k * 0.073], [L, 0.074, 0.014], WOOD, 0, -0.46);
      for (const x of [-0.26, 0.34]) board(m, [x, 0.256, W + 0.185], [0.038, 0.2, 0.013], WOOD, 0, -0.46);
    }
    return m;
  }
  // broken: one corner still holds together, the rest lies about, half under the sand
  for (const z of [-0.2, 0, 0.2]) board(m, [z * 0.2, 0.03, z], [L - 0.05 * abs(z) * 5, 0.014, 0.09], WOOD, 0.02, 0, 0.03, z ? 0.3 : 0.12);
  for (let k = 0; k < 3; k++) board(m, [-0.08 * k, 0.08 + k * 0.143, -W], [L - 0.08 * k, 0.066, T], WOOD, 0, 0.05, 0, 0.12 + 0.2 * k);
  for (let k = 0; k < 2; k++) board(m, [-L, 0.08 + k * 0.143, -0.05 - k * 0.09], [T, 0.066, W - 0.05 - k * 0.09], WOOD, 0, 0.03);
  board(m, [-L + 0.05, 0.27, -W - 0.028], [0.042, 0.27, 0.014], WOOD, 0, 0.05); board(m, [-L - 0.006, 0.05, -W - 0.006], [0.05, 0.035, 0.044], IRON);
  board(m, [L - 0.06, 0.16, -W - 0.028], [0.042, 0.16, 0.014], WOOD, 0, 0.05, 0.12);
  for (const [x, z, a, l, r, b] of [[0.55, 0.42, 0.7, 0.36, 0.06, 0.2], [-0.2, 0.56, -0.25, 0.42, -0.05, 0.25], [0.3, 0.75, 1.9, 0.24, 0.1, 0.4], [-0.78, 0.2, 1.2, 0.3, 0.08, 0.3], [0.82, -0.12, 2.5, 0.2, -0.07, 0.35]]) {
    board(m, [x, 0.055, z], [l, 0.014, 0.066], WOOD, a, 0.06, r, b);
  }
  board(m, [0.1, 0.10, 0.36], [0.4, 0.014, 0.066], WOOD, 0.4, 0.3, 0.12, 0.15);
  return m;
}
