// ============================================================================
// creatures: every mob's body (beasts, insects, goblins, machines, serpents, dragons, guardians) and the nests, each with a skeleton
// ============================================================================
// Drawn as material 28. Each vertex belongs to one bone, its number in aux ((bone - 127) / 127). The shader (creaturePose in wgsl.js) turns every
// bone about its joint, child before parent, from the table packed by creatureBones(): legs swing and bend as they walk, jaws and claws open, wings
// beat, tails and feelers stir. The bone also says what the surface is. +z is forward, the feet stand on y = 0
import { Mesh, PI, TAU, abs, cos, floor, hypot, max, min, pow, sin } from '../engine/math.js';
import { block, gem, hoop, rod, turned } from './shapes.js';

const FIRST = ['wolf', 'hound', 'stag', 'hulk', 'beetle', 'scarab', 'wasp', 'scorpion', 'spider', 'goblin', 'slinger', 'stalker', 'rootling', 'spitter', 'rivet', 'brute', 'golem', 'briar', 'cinder', 'shaman', 'jack', 'loader', 'siege', 'strider', 'skimmer', 'aegis', 'node', 'sentinel', 'viper', 'adder', 'cobra', 'basilisk', 'wyvern', 'dragon', 'griffin', 'chimera', 'colossus', 'archon', 'gatekeeper', 'elder'];
// those of the outer rings, numbered after the nests: the shader knows the others by their numbers
const LATER = ['welder', 'mortar', 'husk', 'mantis', 'corona', 'lantern', 'reaver', 'lynx', 'choir', 'trooper', 'mender', 'marshal', 'sentry', 'veil', 'heliarch', 'tombguard', 'wraith', 'gatelord', 'singer', 'strangler', 'hollow', 'ram', 'lancer', 'caller', 'pod'];
export const CREATURES = [...FIRST, ...LATER];
// the nests the mobs come from, drawn the same way (not mobs: no buffers of their own in combatAI). KINDS: every body the shader knows, in order
export const NESTS = ['totem', 'brazier', 'mound', 'hatch', 'relay', 'hive'];
// small animals (game/critters.js), drawn the same way too; the owl has one body to sit in and another to fly in
export const CRITTERS = ['fox', 'fennec', 'rat', 'frog', 'owl', 'owlwing', 'raccoon', 'roach', 'bat', 'horse', 'elk', 'camel'];
export const KINDS = [...FIRST, ...NESTS, ...LATER, ...CRITTERS];
// those of metal: the shader paints their plate, alloy and stripes by other rules than hide and bark
export const MACHINES = ['jack', 'loader', 'siege', 'strider', 'skimmer', 'aegis', 'node', 'sentinel', 'colossus', 'archon', 'hatch', 'relay', 'welder', 'mortar', 'husk', 'mantis', 'corona', 'trooper', 'mender', 'marshal', 'sentry', 'veil', 'heliarch', 'ram', 'lancer'];
// how fast each walks (gait radians a second) and how much its body bobs as it goes
export const GAIT = { fox: [13, 0.025], fennec: [15, 0.02], rat: [24, 0.008], frog: [0, 0], owl: [0, 0], owlwing: [10, 0.05], raccoon: [11, 0.03], roach: [38, 0.002], bat: [27, 0.03], horse: [0, 0.05], elk: [0, 0.055], camel: [0, 0.07],
  wolf: [10.5, 0.03], hound: [12, 0.035], stag: [8.5, 0.035], hulk: [7.5, 0.04], beetle: [15, 0.012], scarab: [11, 0.015], wasp: [0, 0], scorpion: [13, 0.012], spider: [9.5, 0.02],
  goblin: [9.5, 0.04], slinger: [9.5, 0.04], stalker: [8, 0.035], rootling: [10, 0.035], spitter: [9, 0.03], rivet: [11.5, 0.03], brute: [6.5, 0.05], golem: [5, 0.05], briar: [5.5, 0.04], cinder: [0, 0], shaman: [0, 0],
  jack: [9, 0.03], loader: [6.5, 0.04], siege: [5, 0.06], strider: [4.5, 0.05], skimmer: [0, 0], aegis: [0, 0], node: [0, 0], sentinel: [0, 0],
  viper: [9, 0], adder: [9, 0], cobra: [7, 0], basilisk: [5, 0.01], wyvern: [0, 0], dragon: [0, 0], griffin: [0, 0], chimera: [7.5, 0.045],
  colossus: [4.5, 0.06], archon: [0, 0], gatekeeper: [4.5, 0.06], elder: [3.5, 0.03], totem: [0, 0], brazier: [0, 0], mound: [0, 0], hatch: [0, 0], relay: [0, 0], hive: [0, 0],
  welder: [8, 0.035], mortar: [8.5, 0.02], husk: [6, 0.05], mantis: [11, 0.02], corona: [0, 0], lantern: [0, 0], reaver: [6, 0.03], lynx: [11.5, 0.035], choir: [6, 0.025], trooper: [7, 0.035], mender: [9, 0.015], marshal: [4.2, 0.05], sentry: [8, 0.025], veil: [0, 0], heliarch: [0, 0], tombguard: [6.5, 0.035], wraith: [0, 0], gatelord: [4.2, 0.05], singer: [6.5, 0.02], strangler: [7, 0.03], hollow: [3.8, 0.05], ram: [8.5, 0.03], lancer: [6.5, 0.03], caller: [5.5, 0.025], pod: [11, 0.05] };
// what a bone's surface is
export const S = { HIDE: 0, BELLY: 1, EYE: 2, DARK: 3, IVORY: 4, ANTLER: 5, MOSS: 6, CHITIN: 7, SHELL: 8, WING: 9, GLOW: 10, PLATE: 11, MANE: 12, SPINE: 13, CLOTH: 14, WOOD: 15, ROCK: 16, LEAF: 17, ALLOY: 18, MIRROR: 19, HAZARD: 20, GLASS: 21, SCALE: 22, TONGUE: 23, FEATHER: 24, BEAK: 25 };
// mode 4: the bone turns on and on, rate radians a second (rotors, saws, rings)
const SPIN = 4;
// the seed that tells the shader which creature it is, with a little of its own for gait and coat
export const creatureSeed = (kind, r = 0.5) => (KINDS.indexOf(kind) + 0.05 + 0.9 * r) / 128; // the shader reads it back with the same number

const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (hypot(...a) || 1)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cr = (A, u) => { const i = max(min(floor(u), A.length - 2), 0), t = u - i, p1 = A[i], p2 = A[i + 1], p0 = A[max(i - 1, 0)], p3 = A[min(i + 2, A.length - 1)]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
const curve = (P, n) => Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * (P.length - 1); return [0, 1, 2].map((j) => cr(P.map((p) => p[j]), u)); });

// a skeleton and the mesh on it. side -1 mirrors what follows across x (and turns its faces the right way out)
class Rig {
  constructor() { this.m = new Mesh(); this.B = []; this.s = 1; }
  bone(parent, piv, o = {}) {
    const s = this.s, ax = o.axis ?? [1, 0, 0];
    this.B.push({ parent, piv: [piv[0] * s, piv[1], piv[2]], axis: s > 0 ? unit(ax) : unit([ax[0], -ax[1], -ax[2]]), surf: o.surf ?? (parent >= 0 ? this.B[parent].surf : S.HIDE),
      ph: o.ph || 0, sw: o.sw || 0, lift: o.lift || 0, bias: o.bias || 0, atk: o.atk || 0, idle: o.idle || 0, rate: o.rate || 0, mode: o.mode || 0 });
    return this.B.length - 1;
  }
  v(p, b) { return this.m.v(p[0] * this.s, p[1], p[2], (b - 127) / 127); }
  tri(a, b, c) { if (this.s > 0) this.m.tri(a, b, c); else this.m.tri(a, c, b); }
  quad(a, b, c, d) { if (this.s > 0) this.m.quad(a, b, c, d); else this.m.quad(a, d, c, b); }
  sides(fn) { for (const s of [1, -1]) { this.s = s; fn(s); } this.s = 1; }

  // an ellipsoid about c with radii r along u, v, w
  ell(b, c, r, { n = 12, rows = 8, u = [1, 0, 0], v = [0, 1, 0], w = [0, 0, 1] } = {}) {
    const g = [];
    for (let i = 0; i <= rows; i++) {
      const la = -PI / 2 + (PI * i) / rows;
      g.push(Array.from({ length: n }, (_, j) => { const lo = (TAU * j) / n; return this.v([0, 1, 2].map((k) => c[k] + u[k] * r[0] * cos(la) * cos(lo) + v[k] * r[1] * sin(la) + w[k] * r[2] * cos(la) * sin(lo)), b); }));
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; this.quad(g[i][j], g[i + 1][j], g[i + 1][j2], g[i][j2]); }
  }
  // a tube through the points, smoothed, its radius from rad (one a point), closed at both ends
  tube(b, P, rad, { sides = 8, smooth = 3, flat = 1 } = {}) {
    const n = (P.length - 1) * smooth + 1, pts = smooth > 1 ? curve(P, n) : P, R = (i) => { const u = (i / (pts.length - 1)) * (rad.length - 1), k = min(floor(u), rad.length - 2); return rad.length < 2 ? rad[0] : rad[k] + (rad[k + 1] - rad[k]) * (u - k); };
    let N = null; const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const T = unit(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)]));
      N = unit(N ? sub(N, mul(T, dot(T, N))) : cross(T, abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const Bn = cross(T, N), r = R(i);
      rings.push(Array.from({ length: sides }, (_, s) => { const an = (s / sides) * TAU; return this.v(add(pts[i], add(mul(N, cos(an) * r * flat), mul(Bn, sin(an) * r))), b); }));
    }
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) { const s2 = (s + 1) % sides; this.quad(rings[k][s], rings[k][s2], rings[k + 1][s2], rings[k + 1][s]); }
    const e0 = this.v(pts[0], b), e1 = this.v(pts[pts.length - 1], b), r0 = rings[0], r1 = rings[rings.length - 1];
    for (let s = 0; s < sides; s++) { const s2 = (s + 1) % sides; this.tri(r0[s2], r0[s], e0); this.tri(r1[s], r1[s2], e1); }
  }
  // a body along z, from rings [z, y, half width, half height], front first; ex < 1 squares it off
  loft(b, K, { nk = 18, nr = 24, ex = 0.85 } = {}) {
    const rings = [];
    for (let i = 0; i < nr; i++) {
      const u = (i / (nr - 1)) * (K.length - 1), [z, y, w, h] = [0, 1, 2, 3].map((j) => cr(K.map((k) => k[j]), u));
      rings.push(Array.from({ length: nk }, (_, k) => { const a = (k / nk) * TAU, c = cos(a), s = sin(a); return this.v([w * Math.sign(c) * pow(abs(c), ex), y + h * Math.sign(s) * pow(abs(s), ex), z], b); }));
    }
    for (let i = 0; i < nr - 1; i++) for (let k = 0; k < nk; k++) { const k2 = (k + 1) % nk; this.quad(rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]); }
    const f = K[0], l = K[K.length - 1], c0 = this.v([0, f[1], f[0] + 0.02], b), c1 = this.v([0, l[1], l[0] - 0.02], b);
    for (let k = 0; k < nk; k++) { const k2 = (k + 1) % nk; this.tri(rings[0][k2], rings[0][k], c0); this.tri(rings[nr - 1][k], rings[nr - 1][k2], c1); }
  }
  // a thin flat sheet through the outline (in the plane of u and w about c), seen from both sides
  sheet(b, c, outline, u, w, t = 0.006) {
    const nrm = unit(cross(w, u)), mid = mul(outline.reduce((s, p) => add(s, p), [0, 0]), 1 / outline.length);
    for (const side of [1, -1]) {
      const at = (p) => this.v(add(add(c, add(mul(u, p[0]), mul(w, p[1]))), mul(nrm, t * side)), b), m0 = at(mid), ring = outline.map(at);
      for (let k = 0; k < ring.length; k++) { const k2 = (k + 1) % ring.length; if (side > 0) this.tri(m0, ring[k], ring[k2]); else this.tri(m0, ring[k2], ring[k]); }
    }
  }
}

// the mesh of bone b, for the shapes in shapes.js
const on = (R, b) => ({ v: (x, y, z) => R.v([x, y, z], b), quad: (a, c, d, e) => R.quad(a, c, d, e), tri: (a, c, d) => R.tri(a, c, d),
  tube: (pts, rad, sides = 6) => R.tube(b, pts, pts.map((_, k) => (typeof rad === 'function' ? rad(k) : rad)), { sides, smooth: 1 }) });
// a leg of two bones, hip to knee to ankle, and a foot; an arm of two, shoulder to elbow to hand. o: the bones' motion
function leg2(R, parent, hip, knee, ankle, r, foot, o = {}) {
  const th = R.bone(parent, hip, { ph: o.ph, sw: o.sw ?? 0.5, idle: o.idle, rate: o.rate, surf: o.surf });
  R.tube(th, [hip, knee], [r[0], r[1]], { sides: 9, smooth: 1 });
  const sh = R.bone(th, knee, { ph: o.ph, lift: o.lift ?? 0.95, surf: o.surf });
  R.ell(sh, knee, [r[1] * 1.1, r[1] * 1.1, r[1] * 1.1], { n: 8, rows: 5 });
  R.tube(sh, [knee, ankle], [r[1], r[2]], { sides: 9, smooth: 1 });
  if (foot) R.ell(R.bone(sh, ankle, { surf: o.footSurf ?? o.surf }), foot[0], foot[1], { n: 9, rows: 6 });
  return [th, sh];
}
function arm2(R, parent, sh, el, hand, r, o = {}) {
  const up = R.bone(parent, sh, { ph: o.ph, sw: o.sw ?? 0.35, atk: o.atk, mode: o.mode, idle: o.idle ?? 0.04, rate: o.rate ?? 1.4, bias: o.bias, surf: o.surf });
  R.ell(up, sh, [r[0] * 1.15, r[0] * 1.15, r[0] * 1.15], { n: 8, rows: 5 });
  R.tube(up, [sh, el], [r[0], r[1]], { sides: 9, smooth: 1 });
  const fore = R.bone(up, el, { bias: o.bend ?? -0.35, atk: o.atk2, mode: o.mode, surf: o.surf });
  R.ell(fore, el, [r[1] * 1.1, r[1] * 1.1, r[1] * 1.1], { n: 8, rows: 5 });
  R.tube(fore, [el, hand], [r[1], r[2]], { sides: 9, smooth: 1 });
  return [up, fore];
}
// a hand: a palm and fingers, curled
function hand(R, b, c, k, curl = 0.9, s = 1) {
  R.ell(b, c, [0.05 * k, 0.06 * k, 0.04 * k], { n: 8, rows: 5 });
  for (let f = 0; f < 4; f++) { const x = c[0] + (f - 1.5) * 0.024 * k * s, a = [x, c[1] - 0.05 * k, c[2] + 0.01 * k]; R.tube(b, [a, [x, c[1] - 0.1 * k, c[2] + 0.03 * k], [x, c[1] - 0.12 * k, c[2] + 0.03 * k - 0.04 * k * curl]], [0.014 * k, 0.012 * k, 0.006 * k], { sides: 5 }); }
  R.tube(b, [[c[0] - 0.04 * k * s, c[1] - 0.02 * k, c[2] + 0.02 * k], [c[0] - 0.055 * k * s, c[1] - 0.06 * k, c[2] + 0.05 * k]], [0.015 * k, 0.008 * k], { sides: 5, smooth: 1 });
}

// ---------------------------------------------------------------- goblins: the scrap-goblin with its club, and the slinger
function goblin(sling) {
  const R = new Rig(), P = 0.58;
  const pelvis = R.bone(-1, [0, P, 0], { idle: 0.02, rate: 1.5 });
  R.ell(pelvis, [0, P + 0.02, -0.01], [0.15, 0.11, 0.11], { n: 12, rows: 7 });
  const cloth = R.bone(pelvis, [0, P, 0], { surf: S.CLOTH });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.3, x = sin(a) * 0.15, z = cos(a) * 0.12; R.tube(cloth, [[x, P + 0.06, z], [x * 1.25, P - 0.08, z * 1.3], [x * 1.3, P - 0.2 - 0.04 * (k % 2), z * 1.4]], [0.05, 0.045, 0.02], { sides: 4, flat: 0.25 }); }
  const torso = R.bone(pelvis, [0, P + 0.06, 0], { atk: 0.25, idle: 0.025, rate: 1.6 });
  R.ell(torso, [0, P + 0.2, 0.02], [0.15, 0.14, 0.12], { n: 12, rows: 7 });
  R.ell(torso, [0, P + 0.38, 0.08], [0.2, 0.16, 0.14], { n: 14, rows: 8, v: [0, 0.94, 0.34], w: [0, -0.34, 0.94] });
  const head = R.bone(torso, [0, P + 0.5, 0.15], { idle: 0.08, rate: 0.9, ph: 1, atk: -0.2 });
  R.ell(head, [0, P + 0.6, 0.24], [0.14, 0.13, 0.14], { n: 14, rows: 9 });
  R.ell(head, [0, P + 0.66, 0.31], [0.12, 0.04, 0.06], { n: 10, rows: 5 }); // brow
  R.tube(head, [[0, P + 0.62, 0.35], [0, P + 0.56, 0.43], [0, P + 0.5, 0.44]], [0.04, 0.035, 0.022], { sides: 8 }); // nose
  const jaw = R.bone(head, [0, P + 0.55, 0.22], { atk: 0.55, mode: 1 });
  R.ell(jaw, [0, P + 0.5, 0.3], [0.11, 0.05, 0.09], { n: 10, rows: 6 });
  const teeth = R.bone(jaw, [0, P + 0.55, 0.22], { surf: S.IVORY }), eyes = R.bone(head, [0, P + 0.6, 0.3], { surf: S.GLOW });
  R.sides(() => {
    R.tube(teeth, [[0.06, P + 0.52, 0.36], [0.065, P + 0.58, 0.37]], [0.014, 0.002], { sides: 5, smooth: 1 });
    R.ell(eyes, [0.055, P + 0.63, 0.355], [0.022, 0.016, 0.012], { n: 8, rows: 5 });
    R.tube(R.bone(head, [0.12, P + 0.63, 0.22], { axis: [0, 0, 1], idle: 0.12, rate: 2.2 }), [[0.11, P + 0.63, 0.22], [0.26, P + 0.68, 0.17], [0.38, P + 0.71, 0.1]], [0.05, 0.035, 0.003], { sides: 5, flat: 0.35 });
  });
  if (!sling) { const helm = R.bone(head, [0, P + 0.7, 0.22], { surf: S.PLATE }); R.ell(helm, [0, P + 0.68, 0.22], [0.16, 0.1, 0.16], { n: 12, rows: 5 }); R.tube(helm, [[0, P + 0.78, 0.22], [0, P + 0.86, 0.2]], [0.02, 0.008], { sides: 5, smooth: 1 }); }
  else R.ell(R.bone(head, [0, P + 0.7, 0.2], { surf: S.CLOTH }), [0, P + 0.66, 0.19], [0.16, 0.12, 0.16], { n: 12, rows: 6 });
  R.sides((s) => leg2(R, pelvis, [0.09, P, 0], [0.13, P - 0.28, 0.07], [0.11, 0.06, -0.02], [0.06, 0.05, 0.03], [[0.11, 0.04, 0.05], [0.06, 0.04, 0.11]], { ph: s > 0 ? 0 : PI }));
  // arms: long, the right one with the weapon
  R.s = -1; const [, lf] = arm2(R, torso, [0.2, P + 0.42, 0.06], [0.27, P + 0.2, 0.1], [0.27, P + 0.0, 0.16], [0.05, 0.042, 0.035], { ph: 0, bend: -0.5 }); hand(R, lf, [0.27, P - 0.04, 0.17], 1.2, 0.9, 1);
  if (!sling) { const pad = R.bone(torso, [0.2, P + 0.45, 0.06], { surf: S.PLATE }); R.ell(pad, [0.21, P + 0.48, 0.06], [0.11, 0.05, 0.1], { n: 10, rows: 5 }); }
  R.s = 1; const [, rf] = arm2(R, torso, [0.2, P + 0.42, 0.06], [0.27, P + 0.2, 0.1], [0.27, P + 0.0, 0.16], [0.05, 0.042, 0.035], { ph: PI, atk: -2.6, mode: 3, bend: -0.5, atk2: -0.4 }); hand(R, rf, [0.27, P - 0.04, 0.17], 1.2, 1.2, 1);
  if (!sling) {
    const club = R.bone(rf, [0.27, P - 0.04, 0.17], { surf: S.WOOD });
    R.tube(club, [[0.27, P - 0.06, 0.02], [0.27, P - 0.02, 0.4], [0.27, P + 0.0, 0.62]], [0.03, 0.05, 0.075], { sides: 9 });
    const nail = R.bone(club, [0.27, P, 0.5], { surf: S.PLATE });
    for (let k = 0; k < 7; k++) { const a = k * 2.4, z = 0.44 + (k % 3) * 0.07, c = [0.27, P + 0.0, z]; R.tube(nail, [add(c, [cos(a) * 0.05, sin(a) * 0.05, 0]), add(c, [cos(a) * 0.12, sin(a) * 0.12, 0])], [0.008, 0.002], { sides: 4, smooth: 1 }); }
  } else {
    const cord = R.bone(rf, [0.27, P - 0.04, 0.17], { surf: S.CLOTH, idle: 0.3, rate: 5 });
    R.tube(cord, [[0.25, P - 0.06, 0.17], [0.24, P - 0.3, 0.15]], [0.006, 0.006], { sides: 4, smooth: 1 }); R.tube(cord, [[0.29, P - 0.06, 0.17], [0.3, P - 0.3, 0.15]], [0.006, 0.006], { sides: 4, smooth: 1 });
    R.ell(cord, [0.27, P - 0.33, 0.15], [0.05, 0.035, 0.04], { n: 8, rows: 5 });
    const bag = R.bone(pelvis, [-0.16, P, 0], { surf: S.CLOTH, idle: 0.08, rate: 2 }); R.ell(bag, [-0.17, P - 0.06, 0.04], [0.06, 0.08, 0.07], { n: 9, rows: 6 });
  }
  return R;
}

// the ash-stalker: tall, gaunt and faceless, its forearms grown into blades of obsidian
function stalker() {
  const R = new Rig(), P = 0.98;
  const pelvis = R.bone(-1, [0, P, 0], { idle: 0.02, rate: 1.2 });
  R.ell(pelvis, [0, P, 0], [0.13, 0.1, 0.09], { n: 12, rows: 7 });
  const torso = R.bone(pelvis, [0, P + 0.05, 0], { atk: 0.35, idle: 0.03, rate: 1.1 });
  R.tube(torso, [[0, P + 0.05, 0], [0, P + 0.3, 0.06], [0, P + 0.52, 0.16]], [0.1, 0.13, 0.15], { sides: 11 });
  R.ell(torso, [0, P + 0.5, 0.15], [0.2, 0.11, 0.1], { n: 12, rows: 7 });
  const sp = R.bone(torso, [0, P + 0.3, 0], { surf: S.SPINE });
  for (let k = 0; k < 6; k++) { const y = P + 0.12 + k * 0.08, z = -0.06 + k * 0.035; R.tube(sp, [[0, y, z], [0, y + 0.05, z - 0.1], [0, y + 0.09, z - 0.17]], [0.025, 0.012, 0.001], { sides: 5, smooth: 2 }); }
  const head = R.bone(torso, [0, P + 0.6, 0.2], { idle: 0.1, rate: 0.7, atk: -0.25 });
  R.tube(head, [[0, P + 0.58, 0.18], [0, P + 0.7, 0.25], [0, P + 0.76, 0.36], [0, P + 0.72, 0.46]], [0.055, 0.1, 0.09, 0.03], { sides: 12 });
  const slit = R.bone(head, [0, P + 0.72, 0.4], { surf: S.GLOW }); R.sides(() => R.ell(slit, [0.045, P + 0.73, 0.4], [0.035, 0.008, 0.012], { n: 8, rows: 4 }));
  R.sides((s) => leg2(R, pelvis, [0.09, P - 0.02, 0], [0.11, P - 0.48, 0.08], [0.1, 0.07, -0.04], [0.06, 0.045, 0.03], [[0.1, 0.035, 0.03], [0.045, 0.035, 0.12]], { ph: s > 0 ? 0 : PI, sw: 0.45 }));
  R.sides((s) => {
    const [, fore] = arm2(R, torso, [0.19, P + 0.5, 0.14], [0.27, P + 0.22, 0.2], [0.26, P - 0.02, 0.3], [0.04, 0.033, 0.03], { ph: s > 0 ? PI : 0, atk: -2.4, mode: 3, bend: -0.7, atk2: -0.5 });
    R.tube(R.bone(fore, [0.26, P - 0.02, 0.3], { surf: S.SPINE }), [[0.26, P - 0.02, 0.3], [0.25, P - 0.22, 0.42], [0.22, P - 0.5, 0.48], [0.2, P - 0.72, 0.42]], [0.04, 0.045, 0.03, 0.002], { sides: 4, flat: 0.25 });
  });
  return R;
}

// rootlings: a stump that walks on its roots, a crown of leaves; the spore-spitter wears a puffball for a head
function rootling(spore) {
  const R = new Rig(), P = 0.42;
  const body = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.03, rate: 1.3, atk: spore ? 0 : 0.3 });
  R.tube(body, [[0, P - 0.05, 0], [0, P + 0.2, 0.02], [0, P + 0.45, 0.04], [0, P + 0.6, 0.02]], [0.16, 0.19, 0.17, 0.13], { sides: 12 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; R.tube(body, [[sin(a) * 0.12, P + 0.15, cos(a) * 0.12], [sin(a) * 0.19, P + 0.32, cos(a) * 0.17], [sin(a) * 0.13, P + 0.55, cos(a) * 0.12]], [0.04, 0.05, 0.03], { sides: 6 }); }
  const eyes = R.bone(body, [0, P + 0.42, 0.18], { surf: S.GLOW }); R.sides(() => R.ell(eyes, [0.06, P + 0.42, 0.19], [0.03, 0.022, 0.012], { n: 8, rows: 5 }));
  R.ell(R.bone(body, [0, P + 0.3, 0.18], { surf: S.DARK }), [0, P + 0.3, 0.18], [0.07, 0.025, 0.03], { n: 9, rows: 5 });
  if (spore) {
    const cap = R.bone(body, [0, P + 0.62, 0.02], { surf: S.MOSS, atk: -0.6, idle: 0.05, rate: 2 });
    R.ell(cap, [0, P + 0.82, 0.02], [0.26, 0.2, 0.25], { n: 16, rows: 10 });
    const sac = R.bone(cap, [0, P + 0.8, 0], { surf: S.GLOW }); for (let k = 0; k < 7; k++) { const a = k * 2.4, h = 0.75 + (k % 3) * 0.08; R.ell(sac, [sin(a) * 0.2, P + h, cos(a) * 0.2], [0.045, 0.045, 0.045], { n: 8, rows: 5 }); }
  } else {
    const crown = R.bone(body, [0, P + 0.6, 0], { surf: S.LEAF, idle: 0.06, rate: 1.8 });
    for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 0.2 + (k % 3) * 0.05; R.sheet(crown, [sin(a) * 0.05, P + 0.62, cos(a) * 0.05], [[0, 0], [0.04, l * 0.4], [0, l], [-0.04, l * 0.4]], [cos(a), 0, -sin(a)], unit([sin(a) * 0.6, 1, cos(a) * 0.6]), 0.004); }
  }
  R.sides((s) => { // legs of roots, twisted together
    const th = R.bone(body, [0.08, P, 0], { ph: s > 0 ? 0 : PI, sw: 0.5 }), sh = R.bone(th, [0.1, P * 0.5, 0.03], { ph: s > 0 ? 0 : PI, lift: 0.9 });
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, o = [cos(a) * 0.03, 0, sin(a) * 0.03]; R.tube(th, [add([0.08, P + 0.02, 0], o), add([0.1, P * 0.5, 0.03], o)], [0.04, 0.035], { sides: 6, smooth: 1 }); R.tube(sh, [add([0.1, P * 0.5, 0.03], o), add([0.1, 0.04, 0], o), add([0.1 + cos(a) * 0.1, 0.01, 0.06 + sin(a) * 0.1], o)], [0.035, 0.03, 0.01], { sides: 6 }); }
    const [, fore] = arm2(R, body, [0.17, P + 0.42, 0.02], [0.28, P + 0.2, 0.06], [0.3, P - 0.02, 0.14], [0.04, 0.035, 0.025], { ph: s > 0 ? PI : 0, atk: spore ? 0 : -2.2, mode: 3, bend: -0.5 });
    for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.45; R.tube(fore, [[0.3, P - 0.02, 0.14], [0.3 + sin(a) * 0.06, P - 0.1, 0.18 + cos(a) * 0.02], [0.3 + sin(a) * 0.1, P - 0.16, 0.24]], [0.018, 0.012, 0.003], { sides: 5 }); }
  });
  return R;
}

// the rivet-hound: a dog of riveted iron, pistons for sinews, a furnace glowing through its ribs
function rivet() {
  const R = new Rig(), H = 0.68;
  const body = R.bone(-1, [0, H, 0], { surf: S.PLATE, idle: 0.012, rate: 2 });
  R.loft(body, [[0.6, H + 0.04, 0.06, 0.08], [0.52, H + 0.02, 0.16, 0.18], [0.3, H + 0.02, 0.18, 0.2], [0.05, H + 0.04, 0.12, 0.13], [-0.25, H + 0.03, 0.15, 0.15], [-0.48, H + 0.02, 0.12, 0.12], [-0.55, H + 0.02, 0.04, 0.05]], { ex: 0.45, nk: 16 });
  const glow = R.bone(body, [0, H, 0], { surf: S.GLOW }); R.ell(glow, [0, H - 0.04, 0.22], [0.13, 0.12, 0.14], { n: 10, rows: 6 });
  const dark = R.bone(body, [0, H, 0], { surf: S.DARK });
  R.sides(() => { for (let k = 0; k < 4; k++) R.tube(dark, [[0.17, H + 0.14, 0.38 - k * 0.07], [0.19, H - 0.04, 0.38 - k * 0.07], [0.15, H - 0.16, 0.38 - k * 0.07]], [0.018, 0.02, 0.018], { sides: 5 }); });
  R.tube(dark, [[0.08, H + 0.15, -0.2], [0.09, H + 0.3, -0.25], [0.09, H + 0.38, -0.25]], [0.04, 0.04, 0.045], { sides: 8 });
  const neck = R.bone(body, [0, H + 0.08, 0.48], { atk: 0.5, idle: 0.04, rate: 1.4 });
  R.tube(neck, [[0, H + 0.06, 0.45], [0, H + 0.18, 0.6], [0, H + 0.24, 0.68]], [0.09, 0.08, 0.075], { sides: 8, flat: 0.8 });
  const hy = H + 0.26, head = R.bone(neck, [0, hy, 0.68], { surf: S.PLATE, atk: -0.3 });
  block(on(R, head), [0, hy + 0.02, 0.8], [0.09, 0.08, 0.13], 0, { bev: 0.025 });
  block(on(R, head), [0, hy - 0.01, 0.98], [0.065, 0.045, 0.09], 0, { bev: 0.02 });
  const jaw = R.bone(head, [0, hy - 0.05, 0.75], { surf: S.PLATE, atk: 0.8, mode: 1 });
  block(on(R, jaw), [0, hy - 0.08, 0.9], [0.06, 0.025, 0.15], 0, { bev: 0.012 });
  const teeth = R.bone(jaw, [0, hy - 0.05, 0.75], { surf: S.IVORY }), eye = R.bone(head, [0, hy, 0.8], { surf: S.GLOW });
  R.sides(() => {
    for (let k = 0; k < 4; k++) { R.tube(teeth, [[0.05, hy - 0.06, 0.84 + k * 0.04], [0.05, hy - 0.025, 0.85 + k * 0.04]], [0.01, 0.001], { sides: 4, smooth: 1 }); }
    R.ell(eye, [0.07, hy + 0.05, 0.9], [0.02, 0.018, 0.018], { n: 8, rows: 5 });
    R.tube(R.bone(head, [0.06, hy + 0.08, 0.76], { surf: S.PLATE, idle: 0.1, rate: 3 }), [[0.06, hy + 0.09, 0.76], [0.08, hy + 0.2, 0.72]], [0.035, 0.004], { sides: 4, smooth: 1, flat: 0.4 });
  });
  R.sides((s) => {
    for (const [z0, hind, ph] of [[0.38, false, s > 0 ? 0 : PI], [-0.34, true, s > 0 ? PI : 0]]) {
      const x = 0.13, top = H, knee = 0.38, zk = hind ? z0 + 0.1 : z0 + 0.02, zh = hind ? z0 - 0.06 : z0 + 0.04;
      const up = R.bone(body, [x, top, z0], { ph, sw: 0.42, atk: hind ? 0 : -0.4, surf: S.PLATE });
      block(on(R, up), [x + 0.01, (top + knee) / 2 + 0.02, (z0 + zk) / 2], [0.04, (top - knee) / 2 + 0.04, 0.07], 0, { bev: 0.015, tilt: hind ? -0.3 : 0 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.75 : 0.85, surf: S.DARK });
      R.ell(low, [x, knee, zk], [0.045, 0.045, 0.045], { n: 8, rows: 5 });
      R.tube(low, [[x, knee, zk], [x, 0.06, zh]], [0.028, 0.024], { sides: 7, smooth: 1 });
      R.tube(low, [[x + 0.035, knee - 0.03, zk - 0.02], [x + 0.035, 0.14, zh + 0.01]], [0.014, 0.014], { sides: 5, smooth: 1 });
      block(on(R, R.bone(low, [x, 0.05, zh], { surf: S.PLATE })), [x, 0.035, zh + 0.04], [0.04, 0.035, 0.06], 0, { bev: 0.012 });
    }
  });
  return R;
}

// the scrap-brute: an ogre, hunched under plates of scrap, swinging an engine block on a pole
function brute() {
  const R = new Rig(), P = 1.0;
  const pelvis = R.bone(-1, [0, P, 0], { idle: 0.02, rate: 1.1 });
  R.ell(pelvis, [0, P, 0], [0.3, 0.2, 0.22], { n: 14, rows: 8 });
  R.ell(R.bone(pelvis, [0, P, 0], { surf: S.CLOTH }), [0, P - 0.08, 0], [0.33, 0.16, 0.25], { n: 14, rows: 6 });
  const torso = R.bone(pelvis, [0, P + 0.1, 0], { atk: 0.3, idle: 0.025, rate: 1 });
  R.ell(torso, [0, P + 0.35, 0.05], [0.34, 0.3, 0.26], { n: 16, rows: 9 });
  R.ell(torso, [0, P + 0.68, 0.12], [0.5, 0.26, 0.28], { n: 16, rows: 9 });
  const plate = R.bone(torso, [0, P + 0.7, 0], { surf: S.PLATE });
  R.sides(() => R.ell(plate, [0.4, P + 0.86, 0.1], [0.2, 0.07, 0.22], { n: 10, rows: 5, u: [0.9, -0.44, 0], v: [0.44, 0.9, 0], w: [0, 0, 1] }));
  block(on(R, plate), [0, P + 0.55, 0.32], [0.22, 0.18, 0.04], 0, { bev: 0.02, tilt: 0.2 });
  const head = R.bone(torso, [0, P + 0.86, 0.3], { idle: 0.07, rate: 0.8, atk: -0.2 });
  R.ell(head, [0, P + 0.92, 0.38], [0.13, 0.14, 0.13], { n: 12, rows: 8 });
  R.ell(head, [0, P + 0.96, 0.47], [0.11, 0.035, 0.05], { n: 10, rows: 5 });
  R.tube(head, [[0, P + 0.92, 0.48], [0, P + 0.86, 0.53]], [0.04, 0.03], { sides: 7, smooth: 1 });
  const tusk = R.bone(head, [0, P + 0.85, 0.45], { surf: S.IVORY }), eyes = R.bone(head, [0, P + 0.93, 0.48], { surf: S.GLOW });
  R.sides(() => { R.tube(tusk, [[0.06, P + 0.82, 0.48], [0.08, P + 0.9, 0.51], [0.07, P + 0.95, 0.5]], [0.018, 0.012, 0.002], { sides: 5 }); R.ell(eyes, [0.05, P + 0.94, 0.48], [0.018, 0.012, 0.01], { n: 7, rows: 4 }); R.tube(head, [[0.11, P + 0.94, 0.36], [0.2, P + 0.98, 0.32]], [0.04, 0.004], { sides: 4, smooth: 1, flat: 0.4 }); });
  R.sides((s) => leg2(R, pelvis, [0.17, P - 0.05, 0], [0.22, P - 0.5, 0.08], [0.2, 0.08, -0.02], [0.13, 0.11, 0.08], [[0.2, 0.06, 0.05], [0.11, 0.06, 0.16]], { ph: s > 0 ? 0 : PI, sw: 0.4, lift: 0.8 }));
  R.s = -1; const [, lf] = arm2(R, torso, [0.5, P + 0.72, 0.1], [0.6, P + 0.35, 0.16], [0.58, P + 0.02, 0.26], [0.12, 0.1, 0.08], { ph: 0, bend: -0.4, sw: 0.3 }); hand(R, lf, [0.58, P - 0.06, 0.28], 2.1, 0.9, 1);
  R.s = 1; const [, rf] = arm2(R, torso, [0.5, P + 0.72, 0.1], [0.6, P + 0.35, 0.16], [0.58, P + 0.02, 0.26], [0.12, 0.1, 0.08], { ph: PI, atk: -2.6, mode: 3, bend: -0.4, atk2: -0.4, sw: 0.3 }); hand(R, rf, [0.58, P - 0.06, 0.28], 2.1, 1.2, 1);
  const pole = R.bone(rf, [0.58, P - 0.06, 0.28], { surf: S.WOOD });
  R.tube(pole, [[0.58, P - 0.08, 0.0], [0.58, P - 0.04, 0.9]], [0.035, 0.035], { sides: 8, smooth: 1 });
  const hammer = R.bone(pole, [0.58, P, 0.9], { surf: S.PLATE });
  block(on(R, hammer), [0.58, P, 0.98], [0.16, 0.14, 0.12], 0, { bev: 0.02 });
  for (let k = 0; k < 4; k++) R.tube(hammer, [[0.5 + k * 0.05, P + 0.14, 0.98], [0.5 + k * 0.05, P + 0.22, 0.98]], [0.022, 0.022], { sides: 6, smooth: 1 });
  return R;
}

// the obsidian golem: blocks of black glass held together by the runes cut in them
function golem() {
  const R = new Rig(), P = 1.0, B = (b, c, h, o = {}) => block(on(R, b), c, h, 0, { bev: 0.05, ...o });
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.ROCK, idle: 0.015, rate: 0.9 });
  B(pelvis, [0, P, 0], [0.34, 0.16, 0.22]);
  const torso = R.bone(pelvis, [0, P + 0.15, 0], { surf: S.ROCK, atk: 0.35, idle: 0.02, rate: 0.8 });
  B(torso, [0, P + 0.42, 0.02], [0.36, 0.26, 0.26], { yaw: 0.05 });
  B(torso, [0, P + 0.82, 0.06], [0.58, 0.22, 0.32], { roll: 0.04 });
  B(torso, [0.05, P + 1.06, 0.04], [0.32, 0.08, 0.22], { yaw: -0.1 });
  const core = R.bone(torso, [0, P + 0.6, 0.3], { surf: S.GLOW }); gem(on(R, core), [0, P + 0.62, 0.28], 0.13, 0.17, 0, { dir: [0, 0.3, 1] });
  const head = R.bone(torso, [0, P + 1.12, 0.1], { surf: S.ROCK, idle: 0.06, rate: 0.6, atk: -0.15 });
  B(head, [0, P + 1.28, 0.12], [0.17, 0.15, 0.16]);
  R.ell(R.bone(head, [0, P + 1.3, 0.28], { surf: S.GLOW }), [0, P + 1.3, 0.285], [0.12, 0.022, 0.01], { n: 8, rows: 4 });
  R.sides((s) => {
    const th = R.bone(pelvis, [0.2, P - 0.1, 0], { surf: S.ROCK, ph: s > 0 ? 0 : PI, sw: 0.35 });
    B(th, [0.21, P - 0.32, 0.02], [0.15, 0.24, 0.15]);
    const sh = R.bone(th, [0.21, P - 0.56, 0.03], { surf: S.ROCK, ph: s > 0 ? 0 : PI, lift: 0.7 });
    B(sh, [0.21, P - 0.74, 0.02], [0.14, 0.2, 0.14], { yaw: 0.1 });
    B(sh, [0.21, 0.1, 0.08], [0.18, 0.1, 0.24]);
    const up = R.bone(torso, [0.62, P + 0.88, 0.06], { surf: S.ROCK, ph: s > 0 ? PI : 0, sw: 0.25, atk: -2.5, mode: 3, idle: 0.03, rate: 0.9 });
    B(up, [0.7, P + 0.92, 0.06], [0.2, 0.17, 0.2], { roll: -0.15 });
    B(up, [0.74, P + 0.58, 0.08], [0.14, 0.22, 0.14]);
    const fore = R.bone(up, [0.74, P + 0.34, 0.1], { surf: S.ROCK, bias: -0.3, atk: -0.3, mode: 3 });
    B(fore, [0.74, P + 0.14, 0.12], [0.13, 0.2, 0.13], { yaw: 0.15 });
    B(fore, [0.75, P - 0.18, 0.14], [0.2, 0.16, 0.2]);
  });
  return R;
}

// briars: a man of woven thorns, moss in the hollows, a green fire at its heart
function briar() {
  const R = new Rig(), P = 1.0;
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.02, rate: 1 });
  const torso = R.bone(pelvis, [0, P + 0.05, 0], { surf: S.WOOD, atk: 0.3, idle: 0.025, rate: 0.9 });
  const thorn = (b, a, d, n) => { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, p = lerp(a, d, t), q = k * 2.4, o = [cos(q) * 0.06, sin(q) * 0.05, sin(q * 1.3) * 0.06]; R.tube(b, [add(p, mul(o, 0.6)), add(p, mul(o, 1.9))], [0.014, 0.001], { sides: 4, smooth: 1 }); } };
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, r0 = 0.18 + (k % 3) * 0.04; R.tube(torso, [[sin(a) * r0, P - 0.05, cos(a) * r0 * 0.8], [sin(a + 1) * (r0 + 0.12), P + 0.35, cos(a + 1) * (r0 + 0.05)], [sin(a + 2) * (r0 + 0.18), P + 0.72, cos(a + 2) * (r0 + 0.08) * 0.9 + 0.06], [sin(a + 2.6) * 0.14, P + 0.98, cos(a + 2.6) * 0.1 + 0.06]], [0.05, 0.065, 0.06, 0.035], { sides: 7 }); }
  const th = R.bone(torso, [0, P + 0.5, 0], { surf: S.DARK }); thorn(th, [0, P + 0.1, 0.24], [0, P + 0.85, 0.3], 9); thorn(th, [0.3, P + 0.2, 0], [0.42, P + 0.8, 0.05], 6); thorn(th, [-0.3, P + 0.2, 0], [-0.42, P + 0.8, 0.05], 6);
  const moss = R.bone(torso, [0, P + 0.6, 0], { surf: S.MOSS }); for (let k = 0; k < 6; k++) { const a = k * 2.1; R.ell(moss, [sin(a) * 0.3, P + 0.55 + (k % 3) * 0.12, cos(a) * 0.22], [0.1, 0.07, 0.1], { n: 8, rows: 5 }); }
  R.ell(R.bone(torso, [0, P + 0.5, 0], { surf: S.GLOW }), [0, P + 0.5, 0.06], [0.12, 0.14, 0.12], { n: 10, rows: 6 });
  const head = R.bone(torso, [0, P + 0.98, 0.08], { surf: S.WOOD, idle: 0.07, rate: 0.7, atk: -0.15 });
  R.ell(head, [0, P + 1.1, 0.12], [0.16, 0.15, 0.15], { n: 12, rows: 8 });
  const eyes = R.bone(head, [0, P + 1.12, 0.25], { surf: S.GLOW });
  R.sides(() => {
    R.ell(eyes, [0.06, P + 1.12, 0.255], [0.03, 0.02, 0.015], { n: 8, rows: 5 });
    R.tube(head, [[0.08, P + 1.2, 0.08], [0.2, P + 1.42, 0.02], [0.24, P + 1.6, -0.06]], [0.035, 0.022, 0.004], { sides: 6 });
    R.tube(head, [[0.16, P + 1.36, 0.04], [0.32, P + 1.44, 0.06]], [0.015, 0.002], { sides: 5, smooth: 1 });
  });
  R.sides((s) => {
    const thg = R.bone(pelvis, [0.17, P - 0.05, 0], { surf: S.WOOD, ph: s > 0 ? 0 : PI, sw: 0.38 }), sh = R.bone(thg, [0.2, P * 0.5, 0.05], { surf: S.WOOD, ph: s > 0 ? 0 : PI, lift: 0.75 });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, o = [cos(a) * 0.05, 0, sin(a) * 0.05]; R.tube(thg, [add([0.17, P, 0], o), add([0.2, P * 0.5, 0.05], o)], [0.05, 0.045], { sides: 6, smooth: 1 }); R.tube(sh, [add([0.2, P * 0.5, 0.05], o), add([0.2, 0.05, 0], o), add([0.2 + cos(a) * 0.16, 0.015, 0.06 + sin(a) * 0.16], o)], [0.045, 0.04, 0.012], { sides: 6 }); }
    const up = R.bone(torso, [0.38, P + 0.78, 0.05], { surf: S.WOOD, ph: s > 0 ? PI : 0, sw: 0.3, atk: -2.5, mode: 3, idle: 0.04, rate: 1.1 });
    const el = [0.5, P + 0.38, 0.1], hd = [0.5, P - 0.05, 0.22];
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, o = [cos(a) * 0.04, sin(a) * 0.04, 0]; R.tube(up, [add([0.38, P + 0.8, 0.05], o), add(el, o)], [0.05, 0.045], { sides: 6, smooth: 1 }); }
    thorn(up, [0.4, P + 0.75, 0.05], el, 4);
    const fore = R.bone(up, el, { surf: S.WOOD, bias: -0.4, atk: -0.3, mode: 3 });
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, o = [cos(a) * 0.04, sin(a) * 0.04, 0]; R.tube(fore, [add(el, o), add(hd, o)], [0.045, 0.05], { sides: 6, smooth: 1 }); }
    R.ell(fore, add(hd, [0, -0.06, 0.03]), [0.13, 0.14, 0.13], { n: 10, rows: 6 });
    thorn(fore, el, add(hd, [0, -0.1, 0.04]), 7);
  });
  return R;
}

// the cinder-imp: small, bat-winged and burning inside; it throws its fire
function cinder() {
  const R = new Rig(), P = 0.55;
  const body = R.bone(-1, [0, P, 0], { idle: 0.06, rate: 2.4 });
  R.ell(body, [0, P + 0.05, 0], [0.13, 0.16, 0.11], { n: 12, rows: 8 });
  R.ell(body, [0, P - 0.1, -0.01], [0.1, 0.09, 0.09], { n: 10, rows: 6 });
  const head = R.bone(body, [0, P + 0.2, 0.02], { idle: 0.1, rate: 1.3, atk: -0.2 });
  R.ell(head, [0, P + 0.3, 0.06], [0.11, 0.1, 0.11], { n: 12, rows: 8 });
  R.tube(head, [[0, P + 0.28, 0.14], [0, P + 0.24, 0.2]], [0.03, 0.012], { sides: 6, smooth: 1 });
  const horn = R.bone(head, [0, P + 0.36, 0.05], { surf: S.DARK }), eyes = R.bone(head, [0, P + 0.31, 0.15], { surf: S.GLOW }), teeth = R.bone(head, [0, P + 0.25, 0.15], { surf: S.IVORY });
  R.sides(() => {
    R.tube(horn, [[0.05, P + 0.37, 0.06], [0.1, P + 0.46, 0.02], [0.11, P + 0.53, -0.05]], [0.025, 0.017, 0.002], { sides: 6 });
    R.tube(head, [[0.09, P + 0.32, 0.04], [0.19, P + 0.36, 0.0]], [0.03, 0.003], { sides: 4, smooth: 1, flat: 0.35 });
    R.ell(eyes, [0.04, P + 0.32, 0.155], [0.022, 0.014, 0.01], { n: 7, rows: 4 });
    R.tube(teeth, [[0.03, P + 0.255, 0.16], [0.03, P + 0.23, 0.165]], [0.007, 0.001], { sides: 4, smooth: 1 });
    // wings: arms of bone, skin between the fingers
    const wing = R.bone(body, [0.08, P + 0.12, -0.06], { axis: [0, 0, 1], idle: 0.75, rate: 15, bias: 0.2 }), wm = R.bone(wing, [0.08, P + 0.12, -0.06], { surf: S.WING });
    const tips = [[0.55, P + 0.32, -0.15], [0.6, P + 0.12, -0.2], [0.52, P - 0.05, -0.2], [0.36, P - 0.12, -0.15]], el = [0.28, P + 0.25, -0.1];
    R.tube(wing, [[0.08, P + 0.12, -0.06], el], [0.022, 0.016], { sides: 6, smooth: 1 });
    for (const t of tips) R.tube(wing, [el, t], [0.012, 0.004], { sides: 4, smooth: 1 });
    const pts = [[0.08, P + 0.12, -0.07], el, ...tips, [0.1, P - 0.04, -0.07]];
    for (let k = 1; k < pts.length - 1; k++) R.sheet(wm, [0, 0, 0], [[pts[0][0], pts[0][1]], [pts[k][0], pts[k][1]], [pts[k + 1][0], pts[k + 1][1]]], [1, 0, 0], [0, 1, 0], 0.003);
  });
  R.sides((s) => {
    leg2(R, body, [0.06, P - 0.12, 0], [0.08, P - 0.3, 0.06], [0.07, P - 0.46, -0.03], [0.035, 0.028, 0.02], [[0.07, P - 0.48, 0.02], [0.03, 0.02, 0.05]], { ph: s > 0 ? 0 : PI, sw: 0, lift: 0, idle: 0.15, rate: 1.7 });
    const [, fore] = arm2(R, body, [0.13, P + 0.13, 0.01], [0.18, P - 0.02, 0.07], [0.17, P - 0.14, 0.15], [0.03, 0.025, 0.02], { ph: s > 0 ? PI : 0, sw: 0, atk: s > 0 ? -2.2 : 0, mode: 3, bend: -0.6, idle: 0.1, rate: 1.9 });
    hand(R, fore, [0.17, P - 0.16, 0.16], 0.65, 1.1, 1);
  });
  const tail = R.bone(body, [0, P - 0.14, -0.08], { axis: [0, 1, 0], idle: 0.45, rate: 2.1 });
  R.tube(tail, [[0, P - 0.14, -0.08], [0, P - 0.26, -0.24], [0, P - 0.3, -0.42], [0, P - 0.2, -0.55]], [0.03, 0.022, 0.014, 0.008], { sides: 6 });
  R.tube(R.bone(tail, [0, P - 0.2, -0.55], { surf: S.DARK }), [[0, P - 0.21, -0.54], [0, P - 0.16, -0.62], [0, P - 0.1, -0.64]], [0.035, 0.03, 0.002], { sides: 4, flat: 0.3 });
  return R;
}

// the brimstone shaman: an imp grown old, robed, floating above the ground on its own heat, a skull on its staff
function shaman() {
  const R = new Rig(), P = 0.6;
  const body = R.bone(-1, [0, P + 0.4, 0], { idle: 0.04, rate: 1.4 });
  const robe = R.bone(body, [0, P + 0.4, 0], { surf: S.CLOTH, axis: [0, 0, 1], idle: 0.04, rate: 2.3 });
  R.tube(robe, [[0, P + 0.75, 0.0], [0, P + 0.5, 0.0], [0, P + 0.2, -0.02], [0, P - 0.12, -0.06], [0, P - 0.3, -0.08]], [0.16, 0.2, 0.25, 0.3, 0.32], { sides: 16 });
  R.ell(robe, [0, P + 0.78, -0.02], [0.24, 0.1, 0.16], { n: 12, rows: 6 });
  const head = R.bone(body, [0, P + 0.85, 0.02], { idle: 0.08, rate: 0.8, atk: -0.25 });
  R.ell(R.bone(head, [0, P + 0.85, 0], { surf: S.CLOTH }), [0, P + 0.98, -0.01], [0.15, 0.17, 0.16], { n: 12, rows: 8 });
  R.ell(head, [0, P + 0.94, 0.07], [0.1, 0.1, 0.1], { n: 12, rows: 7 });
  R.tube(R.bone(head, [0, P + 0.86, 0.1], { surf: S.MANE, idle: 0.1, rate: 1.7 }), [[0, P + 0.88, 0.14], [0, P + 0.75, 0.15], [0, P + 0.6, 0.12]], [0.05, 0.035, 0.005], { sides: 6, flat: 0.6 });
  const eyes = R.bone(head, [0, P + 0.96, 0.16], { surf: S.GLOW }), horn = R.bone(head, [0, P + 1.05, 0], { surf: S.DARK });
  R.sides(() => { R.ell(eyes, [0.04, P + 0.96, 0.16], [0.022, 0.012, 0.01], { n: 7, rows: 4 }); R.tube(horn, [[0.07, P + 1.06, 0.02], [0.17, P + 1.16, -0.04], [0.2, P + 1.26, -0.14], [0.16, P + 1.3, -0.22]], [0.03, 0.025, 0.016, 0.002], { sides: 7 }); });
  R.s = -1; const [, lf] = arm2(R, body, [0.2, P + 0.7, 0.0], [0.27, P + 0.45, 0.08], [0.24, P + 0.32, 0.22], [0.06, 0.05, 0.04], { sw: 0, bend: 0, idle: 0.1, rate: 1.3, surf: S.CLOTH }); hand(R, lf, [0.24, P + 0.28, 0.24], 0.8, 0.5, 1);
  R.s = 1; const [, rf] = arm2(R, body, [0.2, P + 0.7, 0.0], [0.28, P + 0.45, 0.06], [0.3, P + 0.42, 0.22], [0.06, 0.05, 0.04], { sw: 0, bend: 0, atk: -1.6, mode: 3, idle: 0.05, rate: 1.1, surf: S.CLOTH }); hand(R, rf, [0.3, P + 0.4, 0.24], 0.8, 1.3, 1);
  const staff = R.bone(rf, [0.3, P + 0.4, 0.24], { surf: S.WOOD });
  R.tube(staff, [[0.3, P - 0.5, 0.24], [0.31, P + 0.3, 0.25], [0.3, P + 1.05, 0.24], [0.26, P + 1.2, 0.22]], [0.025, 0.028, 0.025, 0.018], { sides: 7 });
  const skull = R.bone(staff, [0.29, P + 1.2, 0.24], { surf: S.IVORY });
  R.ell(skull, [0.29, P + 1.26, 0.26], [0.07, 0.07, 0.08], { n: 10, rows: 7 }); R.ell(skull, [0.29, P + 1.21, 0.3], [0.045, 0.03, 0.05], { n: 8, rows: 5 });
  R.ell(R.bone(staff, [0.29, P + 1.26, 0.3], { surf: S.GLOW }), [0.29, P + 1.38, 0.26], [0.05, 0.07, 0.05], { n: 9, rows: 6 });
  return R;
}

// ---------------------------------------------------------------- machines. A walker's leg bends backwards at the knee, like a bird's
function birdLeg(R, parent, hip, knee, ankle, r, foot, o) {
  const th = R.bone(parent, hip, { ph: o.ph, sw: o.sw ?? 0.4, surf: o.surf ?? S.PLATE });
  R.ell(th, hip, [r[0] * 1.2, r[0] * 1.2, r[0] * 1.2], { n: 9, rows: 6 });
  block(on(R, th), lerp(hip, knee, 0.5), [r[0] * 0.7, hypot(...sub(knee, hip)) / 2, r[0]], 0, { bev: 0.02, tilt: Math.atan2(knee[2] - hip[2], hip[1] - knee[1]) });
  R.tube(th, [lerp(hip, knee, 0.15).map((v, i) => v - [r[0] * 0.8, 0, 0][i]), lerp(hip, knee, 0.85).map((v, i) => v - [r[0] * 0.8, 0, 0][i])], [r[1] * 0.35, r[1] * 0.35], { sides: 6, smooth: 1 });
  const sh = R.bone(th, knee, { ph: o.ph, lift: -(o.lift ?? 0.8), surf: S.DARK });
  R.ell(sh, knee, [r[1] * 1.4, r[1] * 1.4, r[1] * 1.4], { n: 9, rows: 6 });
  R.tube(sh, [knee, ankle], [r[1], r[1] * 0.85], { sides: 9, smooth: 1 });
  rod(on(R, sh), lerp(knee, ankle, 0.1).map((v, i) => v + [r[1] * 1.3, 0, 0][i]), lerp(knee, ankle, 0.75).map((v, i) => v + [r[1] * 1.3, 0, 0][i]), r[1] * 0.4, 0);
  const ft = R.bone(sh, ankle, { ph: o.ph, lift: (o.lift ?? 0.8) * 0.6, surf: o.surf ?? S.PLATE });
  R.ell(ft, ankle, [r[1] * 1.2, r[1] * 1.2, r[1] * 1.2], { n: 8, rows: 5 });
  for (const [a, l] of [[0, foot], [0.6, foot * 0.7], [-0.6, foot * 0.7], [PI, foot * 0.5]]) block(on(R, ft), [ankle[0] + sin(a) * l * 0.5, 0.04, ankle[2] + cos(a) * l * 0.5], [r[1] * 0.6, 0.04, l * 0.5], 0, { bev: 0.015, yaw: a });
  return [th, sh, ft];
}

// the scrap-jack: a barrel on bird legs, one eye, a claw and a saw
function jack() {
  const R = new Rig(), P = 0.95, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.02, rate: 1.7, atk: 0.25 });
  turned(M(body), [0, P - 0.12, 0], [[0, 0], [0.2, 0], [0.24, 0.06], [0.24, 0.42], [0.2, 0.5], [0, 0.52]], 0, { sides: 14 });
  for (const y of [0.06, 0.2, 0.34]) turned(M(R.bone(body, [0, P, 0], { surf: S.DARK })), [0, P - 0.12 + y, 0], [[0.245, 0], [0.255, 0.012], [0.245, 0.024]], 0, { sides: 14 });
  rod(M(R.bone(body, [0, P, 0], { surf: S.DARK })), [0.1, P + 0.2, -0.2], [0.12, P + 0.62, -0.26], 0.04, 0);
  const head = R.bone(body, [0, P + 0.4, 0], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.5, rate: 0.9 });
  R.ell(head, [0, P + 0.46, 0.02], [0.17, 0.13, 0.17], { n: 14, rows: 8 });
  turned(M(R.bone(head, [0, P + 0.46, 0.16], { surf: S.DARK })), [0, P + 0.46, 0.14], [[0.07, 0], [0.075, 0.05], [0.06, 0.07]], 0, { dir: [0, 0, 1], sides: 12 });
  R.ell(R.bone(head, [0, P + 0.46, 0.2], { surf: S.GLOW }), [0, P + 0.46, 0.215], [0.05, 0.05, 0.015], { n: 10, rows: 5 });
  R.tube(R.bone(head, [0.08, P + 0.56, -0.05], { surf: S.DARK, idle: 0.2, rate: 3.1 }), [[0.08, P + 0.56, -0.05], [0.1, P + 0.8, -0.08]], [0.008, 0.005], { sides: 5, smooth: 1 });
  R.sides((s) => birdLeg(R, body, [0.15, P - 0.14, 0], [0.17, P - 0.5, 0.16], [0.16, 0.1, -0.06], [0.06, 0.04], 0.22, { ph: s > 0 ? 0 : PI }));
  // left: a claw that opens; right: a saw that never stops
  R.s = -1; const [, lf] = arm2(R, body, [0.27, P + 0.2, 0.02], [0.33, P - 0.02, 0.12], [0.32, P - 0.1, 0.32], [0.05, 0.045, 0.04], { ph: 0, bend: 0, surf: S.DARK });
  for (const sd of [1, -1]) { const f = R.bone(lf, [0.32, P - 0.1, 0.34], { surf: S.PLATE, axis: [1, 0, 0], atk: 0.6 * sd, mode: 1, idle: 0.1 * sd, rate: 2 }); block(M(f), [0.32, P - 0.1 + sd * 0.04, 0.42], [0.025, 0.02, 0.09], 0, { bev: 0.008, tilt: -sd * 0.25 }); }
  R.s = 1; const [, rf] = arm2(R, body, [0.27, P + 0.2, 0.02], [0.33, P - 0.02, 0.12], [0.32, P - 0.1, 0.32], [0.05, 0.045, 0.04], { ph: PI, atk: -1.8, mode: 3, bend: 0, surf: S.DARK });
  rod(M(rf), [0.32, P - 0.1, 0.3], [0.32, P - 0.1, 0.46], 0.035, 0);
  const saw = R.bone(rf, [0.32, P - 0.1, 0.5], { surf: S.PLATE, axis: [1, 0, 0], rate: 25, mode: SPIN });
  turned(M(saw), [0.3, P - 0.1, 0.5], [[0, 0], [0.15, 0], [0.15, 0.012], [0, 0.012]], 0, { dir: [1, 0, 0], sides: 18 });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; block(M(saw), [0.306, P - 0.1 + sin(a) * 0.16, 0.5 + cos(a) * 0.16], [0.006, 0.018, 0.018], 0, { bev: 0.002, roll: 0, tilt: a + 0.6 }); }
  return R;
}

// the heavy loader: a cab on two stout legs, forks out in front, a counterweight behind, striped for danger
function loader() {
  const R = new Rig(), P = 1.15, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.HAZARD, idle: 0.015, rate: 1.3, atk: 0.2 });
  block(M(body), [0, P + 0.25, 0], [0.42, 0.32, 0.4], 0, { bev: 0.05 });
  block(M(R.bone(body, [0, P, 0], { surf: S.PLATE })), [0, P + 0.25, -0.5], [0.38, 0.26, 0.14], 0, { bev: 0.04 });
  block(M(R.bone(body, [0, P, 0], { surf: S.GLASS })), [0, P + 0.38, 0.39], [0.3, 0.14, 0.03], 0, { bev: 0.02, tilt: 0.15 });
  const dark = R.bone(body, [0, P, 0], { surf: S.DARK });
  block(M(dark), [0, P + 0.62, 0], [0.44, 0.04, 0.42], 0, { bev: 0.015 });
  R.sides(() => { rod(M(dark), [0.38, P + 0.62, -0.38], [0.38, P + 0.95, -0.38], 0.035, 0); turned(M(R.bone(body, [0.38, P + 0.96, -0.38], { surf: S.GLOW })), [0.38, P + 0.95, -0.38], [[0, 0], [0.05, 0], [0.05, 0.05], [0, 0.07]], 0, { sides: 8 }); });
  R.sides((s) => {
    const th = R.bone(body, [0.3, P - 0.05, 0], { ph: s > 0 ? 0 : PI, sw: 0.35, surf: S.PLATE });
    block(M(th), [0.32, P - 0.3, 0.04], [0.1, 0.28, 0.12], 0, { bev: 0.03 });
    const sh = R.bone(th, [0.32, P - 0.55, 0.06], { ph: s > 0 ? 0 : PI, lift: 0.7, surf: S.DARK });
    R.ell(sh, [0.32, P - 0.55, 0.06], [0.1, 0.1, 0.1], { n: 10, rows: 6 });
    R.tube(sh, [[0.32, P - 0.55, 0.06], [0.32, 0.12, 0.02]], [0.08, 0.07], { sides: 10, smooth: 1 });
    rod(M(sh), [0.42, P - 0.6, 0.02], [0.42, 0.2, 0.0], 0.03, 0);
    block(M(R.bone(sh, [0.32, 0.1, 0], { surf: S.PLATE })), [0.32, 0.06, 0.05], [0.14, 0.06, 0.24], 0, { bev: 0.02 });
    // the forks: a mast each side, the tines out in front; they lift as it strikes
    const mast = R.bone(body, [0.3, P + 0.1, 0.42], { surf: S.HAZARD, atk: -1.2, mode: 3, ph: s > 0 ? PI : 0, sw: 0.1 });
    block(M(mast), [0.3, P - 0.15, 0.46], [0.045, 0.32, 0.045], 0, { bev: 0.01 });
    const tine = R.bone(mast, [0.3, P - 0.42, 0.46], { surf: S.DARK });
    block(M(tine), [0.3, P - 0.44, 0.8], [0.05, 0.025, 0.36], 0, { bev: 0.008 });
    block(M(tine), [0.3, P - 0.3, 0.48], [0.05, 0.14, 0.025], 0, { bev: 0.008 });
  });
  return R;
}

// the siege-walker: an armoured hull on bird legs, cannon either side, a turret on top
function siege() {
  const R = new Rig(), P = 1.7, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.015, rate: 1, atk: -0.12 });
  block(M(body), [0, P + 0.2, 0], [0.5, 0.32, 0.6], 0, { bev: 0.08, warp: (x, y, z) => [x * (1 - 0.18 * (y > 0) - 0.12 * (z > 0.3)), y, z * (1 - 0.1 * (y < 0))] });
  const dark = R.bone(body, [0, P, 0], { surf: S.DARK });
  block(M(dark), [0, P - 0.14, 0], [0.42, 0.05, 0.52], 0, { bev: 0.02 });
  block(M(R.bone(body, [0, P, 0.6], { surf: S.GLOW })), [0, P + 0.28, 0.57], [0.26, 0.03, 0.03], 0, { bev: 0.01 });
  turned(M(dark), [0.25, P + 0.4, -0.45], [[0.07, 0], [0.07, 0.5], [0.09, 0.55], [0.09, 0.62]], 0, { sides: 10 });
  const tur = R.bone(body, [0, P + 0.52, 0], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.35, rate: 0.5 });
  turned(M(tur), [0, P + 0.5, 0], [[0, 0], [0.3, 0], [0.32, 0.06], [0.26, 0.2], [0, 0.22]], 0, { sides: 14 });
  const gun = R.bone(tur, [0, P + 0.62, 0.2], { surf: S.DARK, atk: -0.25 });
  rod(M(gun), [0, P + 0.62, 0.15], [0, P + 0.64, 0.95], 0.05, 0);
  turned(M(gun), [0, P + 0.64, 0.95], [[0.07, 0], [0.07, 0.12], [0.05, 0.12]], 0, { dir: [0, 0, 1], sides: 10 });
  R.sides((s) => {
    const can = R.bone(body, [0.55, P + 0.15, 0.1], { surf: S.PLATE, atk: -0.3, idle: 0.04, rate: 0.7 });
    block(M(can), [0.6, P + 0.15, 0.1], [0.1, 0.14, 0.3], 0, { bev: 0.03 });
    for (const dy of [0.06, -0.06]) rod(M(can), [0.6, P + 0.15 + dy, 0.35], [0.6, P + 0.15 + dy, 0.85], 0.04, 0);
    birdLeg(R, body, [0.32, P - 0.1, -0.05], [0.4, P - 0.9, 0.35], [0.36, 0.15, -0.2], [0.13, 0.11], 0.5, { ph: s > 0 ? 0 : PI, sw: 0.32, lift: 0.7 });
  });
  return R;
}

// the mirror-strider: a prism on three long legs, mirrors turning about it, an eye of light
function strider() {
  const R = new Rig(), P = 2.0, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.03, rate: 0.9, atk: -0.2 });
  turned(M(body), [0, P - 0.3, 0], [[0, 0], [0.34, 0.25], [0.34, 0.55], [0, 0.85]], 0, { sides: 6, flat: true });
  gem(M(R.bone(body, [0, P, 0.3], { surf: S.GLOW })), [0, P + 0.05, 0.28], 0.09, 0.12, 0, { dir: [0, 0, 1], sides: 6 });
  const ring = R.bone(body, [0, P, 0], { surf: S.MIRROR, axis: [0, 1, 0], rate: 0.7, mode: SPIN });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; block(M(ring), [sin(a) * 0.55, P + 0.1, cos(a) * 0.55], [0.13, 0.2, 0.012], 0, { bev: 0.006, yaw: a }); }
  turned(M(R.bone(body, [0, P, 0], { surf: S.ALLOY })), [0, P + 0.1, 0], [[0.5, -0.02], [0.52, 0], [0.52, 0.02], [0.5, 0.04]], 0, { sides: 24 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.52, d = [sin(a), 0, cos(a)], at = (r, y) => [d[0] * r, y, d[2] * r], ph = (k / 3) * TAU;
    const th = R.bone(body, at(0.25, P - 0.15), { axis: [d[2], 0, -d[0]], ph, sw: 0.35, surf: S.ALLOY });
    R.tube(th, [at(0.25, P - 0.15), at(0.75, P + 0.25)], [0.06, 0.045], { sides: 8, smooth: 1 });
    const sh = R.bone(th, at(0.75, P + 0.25), { axis: [d[2], 0, -d[0]], ph, lift: 0.4, surf: S.ALLOY });
    R.ell(sh, at(0.75, P + 0.25), [0.07, 0.07, 0.07], { n: 9, rows: 6 });
    R.tube(sh, [at(0.75, P + 0.25), at(0.95, 0.9), at(0.85, 0.02)], [0.045, 0.035, 0.02], { sides: 8 });
    R.ell(R.bone(sh, at(0.85, 0.05), { surf: S.GLOW }), at(0.85, 0.05), [0.04, 0.04, 0.04], { n: 7, rows: 4 });
  }
  return R;
}

// drones. The scout-skimmer: an arrowhead between two ducted fans
function skimmer() {
  const R = new Rig(), Y = 0.5, M = (b) => on(R, b);
  const body = R.bone(-1, [0, Y, 0], { surf: S.ALLOY, axis: [0, 0, 1], idle: 0.12, rate: 1.6, atk: -0.2 });
  R.ell(body, [0, Y, 0.05], [0.16, 0.09, 0.45], { n: 14, rows: 8 });
  block(M(R.bone(body, [0, Y, 0], { surf: S.GLASS })), [0, Y + 0.07, 0.2], [0.07, 0.03, 0.13], 0, { bev: 0.02 });
  R.ell(R.bone(body, [0, Y, -0.4], { surf: S.GLOW }), [0, Y, -0.41], [0.07, 0.05, 0.03], { n: 9, rows: 5 });
  R.sides(() => {
    R.sheet(body, [0.1, Y, 0], [[0, 0.25], [0.32, -0.05], [0.36, -0.2], [0, -0.25]], [1, 0, 0], [0, 0, 1], 0.01);
    turned(M(R.bone(body, [0.42, Y, -0.1], { surf: S.ALLOY })), [0.42, Y - 0.05, -0.1], [[0.17, 0], [0.18, 0.01], [0.18, 0.09], [0.17, 0.1], [0.15, 0.1], [0.15, 0]], 0, { sides: 18 });
    const fan = R.bone(body, [0.42, Y, -0.1], { surf: S.DARK, axis: [0, 1, 0], rate: 40, mode: SPIN });
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; block(M(fan), [0.42 + sin(a) * 0.08, Y, -0.1 + cos(a) * 0.08], [0.02, 0.006, 0.07], 0, { bev: 0.003, yaw: a + PI / 2, roll: 0.3 }); }
  });
  rod(M(R.bone(body, [0, Y - 0.08, 0.4], { surf: S.DARK, atk: -0.2 })), [0, Y - 0.08, 0.3], [0, Y - 0.08, 0.6], 0.02, 0);
  return R;
}

// the aegis-drone: an eye in a ring of shields that turn about it
function aegis() {
  const R = new Rig(), Y = 0.5, M = (b) => on(R, b);
  const body = R.bone(-1, [0, Y, 0], { surf: S.ALLOY, idle: 0.05, rate: 1.2, axis: [0, 0, 1] });
  R.ell(body, [0, Y, 0], [0.2, 0.2, 0.2], { n: 16, rows: 10 });
  turned(M(R.bone(body, [0, Y, 0.2], { surf: S.DARK })), [0, Y, 0.16], [[0.1, 0], [0.1, 0.05], [0.08, 0.06]], 0, { dir: [0, 0, 1], sides: 14 });
  R.ell(R.bone(body, [0, Y, 0.21], { surf: S.GLOW }), [0, Y, 0.215], [0.07, 0.07, 0.02], { n: 10, rows: 5 });
  const ring = R.bone(body, [0, Y, 0], { surf: S.MIRROR, axis: [0, 1, 0], rate: 1.6, mode: SPIN });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; block(M(ring), [sin(a) * 0.42, Y, cos(a) * 0.42], [0.15, 0.2, 0.015], 0, { bev: 0.01, yaw: a, warp: (x, y, z) => [x, y, z - 0.04 * (x * x) / 0.02] }); }
  turned(M(R.bone(body, [0, Y, 0], { surf: S.GLOW })), [0, Y - 0.01, 0], [[0.36, 0], [0.37, 0.01], [0.36, 0.02]], 0, { sides: 30 });
  R.sides(() => { const fan = R.bone(body, [0.14, Y - 0.2, 0], { surf: S.DARK, axis: [0, 1, 0], rate: 35, mode: SPIN }); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; block(M(fan), [0.14 + sin(a) * 0.06, Y - 0.22, cos(a) * 0.06], [0.015, 0.005, 0.06], 0, { bev: 0.002, yaw: a + PI / 2 }); } });
  return R;
}

// the sniper-node: one eye behind a long rail, coils glowing along it
function node() {
  const R = new Rig(), Y = 0.5, M = (b) => on(R, b);
  const body = R.bone(-1, [0, Y, 0], { surf: S.PLATE, idle: 0.04, rate: 0.8, axis: [0, 1, 0] });
  R.ell(body, [0, Y, -0.05], [0.18, 0.18, 0.2], { n: 14, rows: 9 });
  R.ell(R.bone(body, [0, Y, 0.1], { surf: S.GLOW }), [0, Y + 0.06, 0.13], [0.06, 0.06, 0.03], { n: 9, rows: 5 });
  const rail = R.bone(body, [0, Y - 0.05, 0.1], { surf: S.DARK, atk: 0.12, idle: 0.03, rate: 1.3 });
  for (const x of [0.035, -0.035]) block(M(rail), [x, Y - 0.06, 0.55], [0.012, 0.03, 0.45], 0, { bev: 0.006 });
  for (let k = 0; k < 4; k++) turned(M(R.bone(rail, [0, Y - 0.06, 0.3], { surf: S.GLOW })), [0, Y - 0.06, 0.3 + k * 0.18], [[0.06, 0], [0.065, 0.015], [0.06, 0.03]], 0, { dir: [0, 0, 1], sides: 12 });
  R.sides(() => { for (const [a, l] of [[0.5, 0.3], [-0.5, 0.25]]) R.sheet(body, [0.12, Y, -0.2], [[0, 0], [l, sin(a) * l * 0.4], [l * 0.9, sin(a) * l * 0.4 - 0.08], [0, -0.1]], unit([1, sin(a) * 0.7, 0]), [0, 0, -1], 0.008); });
  return R;
}

// the prism sentinel: a tall crystal, three shards wheeling about it, a halo above
function sentinel() {
  const R = new Rig(), Y = 0.6, M = (b) => on(R, b);
  const body = R.bone(-1, [0, Y, 0], { surf: S.MIRROR, idle: 0.04, rate: 0.6, axis: [0, 1, 0] });
  gem(M(body), [0, Y + 0.1, 0], 0.32, 0.75, 0, { sides: 8 });
  gem(M(R.bone(body, [0, Y, 0], { surf: S.GLOW })), [0, Y + 0.1, 0], 0.15, 0.45, 0, { sides: 8, phase: 0.6 });
  const orb = R.bone(body, [0, Y, 0], { surf: S.MIRROR, axis: [0, 1, 0], rate: 1.1, mode: SPIN });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; gem(M(orb), [sin(a) * 0.75, Y + 0.1 + 0.15 * sin(a * 2), cos(a) * 0.75], 0.09, 0.25, 0, { sides: 6 }); }
  turned(M(R.bone(body, [0, Y + 1, 0], { surf: S.GLOW, axis: [0, 1, 0], rate: -0.8, mode: SPIN })), [0, Y + 0.95, 0], [[0.36, 0], [0.38, 0.015], [0.36, 0.03], [0.34, 0.015]], 0, { sides: 32 });
  return R;
}

// ---------------------------------------------------------------- serpents, dragons and the beasts of legend
// a body in segments through the points P, radii r, one bone each, every joint turning about axis; the wave runs back along it, lag a joint
function chain(R, parent, P, r, o = {}) {
  const bs = []; let pb = parent;
  for (let k = 0; k < P.length - 1; k++) {
    const b = R.bone(pb, P[k], { axis: o.axis ?? [0, 1, 0], ph: (o.ph ?? 0) - k * (o.lag ?? 0.8), sw: o.sw ?? 0, idle: o.idle ?? 0, rate: o.rate ?? 1.5, bias: o.bias?.(k) ?? 0, atk: o.atk?.(k) ?? 0, mode: o.mode ?? 0, surf: o.surf });
    if (k > 0 || o.ball) R.ell(b, P[k], [r[k], r[k], r[k]], { n: o.sides ?? 12, rows: 7 });
    R.tube(b, [P[k], P[k + 1]], [r[k], r[k + 1]], { sides: o.sides ?? 12, smooth: 1 });
    bs.push(b); pb = b;
  }
  return bs;
}
// skin stretched between bones, seen from both sides: tris of [point, bone]. Every bone in it must have the same surface (the shader reads it from one corner)
function skin(R, tris, t = 0.008) {
  for (const [a, b, c] of tris) {
    const n = unit(cross(sub(b[0], a[0]), sub(c[0], a[0])));
    for (const sd of [1, -1]) { const v = [a, b, c].map(([p, bn]) => R.v(add(p, mul(n, t * sd)), bn)); if (sd > 0) R.tri(v[0], v[1], v[2]); else R.tri(v[0], v[2], v[1]); }
  }
}
// a bat's wing from the shoulder sh, k its size: an arm and a hand of four fingers, the skin between them and back to the flank
function batWing(R, body, sh, k, o = {}) {
  const at = (p) => add(sh, mul(p, k)), E = at([0.55, 0.2, -0.12]), W = at([1.0, 0.14, 0.04]), T = [at([1.8, 0.08, -0.2]), at([1.62, -0.08, -0.72]), at([1.18, -0.14, -1.0]), at([0.66, -0.1, -0.98])], B = at([-0.05, -0.1, -0.95]);
  const fl = o.flap ?? 0.55, arm = R.bone(body, sh, { axis: [0, 0, 1], idle: fl, rate: o.rate ?? 3.2, bias: o.bias ?? 0.15, surf: S.WING });
  const fore = R.bone(arm, E, { axis: [0, 0, 1], idle: fl * 0.6, rate: o.rate ?? 3.2, ph: -0.9, bias: o.fold ?? 0, surf: S.WING }), bw = R.bone(body, sh, { surf: S.WING });
  const av = R.bone(arm, sh, { surf: o.bone ?? S.HIDE }), fv = R.bone(fore, E, { surf: o.bone ?? S.HIDE }), cl = R.bone(fore, W, { surf: S.DARK });
  R.tube(av, [sh, E], [0.06 * k, 0.045 * k], { sides: 8, smooth: 1 }); R.ell(fv, E, [0.05 * k, 0.05 * k, 0.05 * k], { n: 8, rows: 5 });
  R.tube(fv, [E, W], [0.045 * k, 0.03 * k], { sides: 8, smooth: 1 });
  for (const t of T) R.tube(fv, [W, lerp(W, t, 0.5), t], [0.024 * k, 0.016 * k, 0.005 * k], { sides: 5 });
  R.tube(cl, [W, at([1.04, 0.22, 0.14]), at([1.02, 0.24, 0.2])], [0.022 * k, 0.012 * k, 0.002], { sides: 5 });
  const a = (p) => [p, arm], f = (p) => [p, fore];
  skin(R, [[a(sh), f(E), [B, bw]], [f(E), f(T[3]), [B, bw]], [f(E), f(W), f(T[3])], [f(W), f(T[0]), f(T[1])], [f(W), f(T[1]), f(T[2])], [f(W), f(T[2]), f(T[3])]], 0.006 * k);
  return [arm, fore];
}
// a bird's wing: feathers along the arm and fanned from the hand
function featherWing(R, body, sh, k) {
  const E = add(sh, mul([0.5, 0.14, -0.1], k)), W = add(sh, mul([0.95, 0.1, 0.0], k));
  const arm = R.bone(body, sh, { axis: [0, 0, 1], idle: 0.5, rate: 3, bias: 0.2, surf: S.FEATHER }), fore = R.bone(arm, E, { axis: [0, 0, 1], idle: 0.3, rate: 3, ph: -0.8, surf: S.FEATHER });
  R.tube(arm, [sh, E], [0.08 * k, 0.05 * k], { sides: 8, smooth: 1 }); R.tube(fore, [E, W], [0.05 * k, 0.03 * k], { sides: 8, smooth: 1 });
  const feather = (b, c, w, l, i) => { const u = unit([-w[2], 0, w[0]]); R.sheet(b, add(c, [0, i * 0.004, 0]), [[0, 0], [0.05 * k, l * 0.35], [0.03 * k, l * 0.9], [0, l], [-0.035 * k, l * 0.6]], u, w, 0.004); };
  for (let i = 0; i < 7; i++) { const t = i / 6; feather(arm, lerp(sh, E, t), unit([0.12 * t, -0.03, -1]), (0.42 + 0.12 * t) * k, i); }
  for (let i = 0; i < 8; i++) { const t = i / 7, a = t * 1.25; feather(fore, lerp(E, W, min(1, t * 1.6)), unit([sin(a), -0.04, -cos(a)]), (0.55 + 0.3 * t) * k, i); }
  return [arm, fore];
}
// a lion's leg and paw, from the shoulder (or hip) at height top
function paw(R, body, x, z0, top, hind, ph, o = {}) {
  const g = top, t = o.t ?? 1, knee = (hind ? 0.64 : 0.6) * g, hock = 0.2 * g, zk = hind ? z0 + 0.12 * g : z0 + 0.02 * g, zh = hind ? z0 - 0.08 * g : z0 + 0.04 * g;
  const up = R.bone(body, [x, top, z0], { ph, sw: o.sw ?? 0.4, atk: hind ? 0 : (o.atk ?? -0.5), bias: o.bias?.[0] ?? 0 });
  R.tube(up, [[x, top + 0.08 * g, z0 - 0.02 * g], [x, (top + knee) / 2, (z0 + zk) / 2], [x, knee, zk]], (hind ? [0.17, 0.13, 0.075] : [0.14, 0.1, 0.07]).map((v) => v * g * t), { sides: 10 });
  const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.75 : 0.85, bias: o.bias?.[1] ?? 0 });
  R.ell(low, [x, knee, zk], [0.07 * g * t, 0.07 * g * t, 0.07 * g * t], { n: 9, rows: 6 });
  R.tube(low, [[x, knee, zk], [x, hock, zh]], [0.065 * g * t, 0.05 * g * t], { sides: 9, smooth: 1 });
  const foot = R.bone(low, [x, hock, zh], { ph, lift: hind ? 0.6 : 0.5 });
  R.tube(foot, [[x, hock, zh], [x, 0.05 * g, zh + 0.03 * g]], [0.05 * g * t, 0.045 * g * t], { sides: 9, smooth: 1 });
  R.ell(foot, [x, 0.045 * g, zh + 0.07 * g], [0.075 * g * t, 0.05 * g, 0.09 * g * t], { n: 10, rows: 6 });
  const cl = R.bone(foot, [x, 0.04 * g, zh + 0.1 * g], { surf: S.DARK });
  for (let c = 0; c < 4; c++) { const cx = x + (c - 1.5) * 0.035 * g * t, z = zh + 0.15 * g; R.tube(cl, [[cx, 0.04 * g, z - 0.02 * g], [cx, 0.02 * g, z + 0.01 * g], [cx, 0.003, z]], [0.012 * g, 0.008 * g, 0.001], { sides: 4 }); }
  return [up, low, foot];
}
// a head with a jaw that snaps: skull radii sk about c, the snout out to tip; teeth along both jaws
function snapHead(R, neck, piv, c, sk, tip, o = {}) {
  const head = R.bone(neck, piv, { axis: o.axis, idle: o.idle ?? 0.05, rate: o.rate ?? 0.9, ph: 1, atk: o.atk ?? -0.25, surf: o.surf });
  R.ell(head, c, sk, { n: 14, rows: 9 });
  const m = [c[0], c[1] - sk[1] * 0.35, c[2] + sk[2] * 0.5], tr = o.tr ?? sk[0] * 0.6;
  R.tube(head, [lerp(c, tip, 0.2), lerp(c, tip, 0.65), tip], [sk[0] * 0.8, tr * 1.05, tr * 0.7], { sides: 12 });
  const jaw = R.bone(head, m, { atk: o.jaw ?? 0.7, mode: 1, surf: o.surf });
  const jt = add(tip, [0, -tr * 0.9, -0.02]);
  R.tube(jaw, [m, lerp(m, jt, 0.5), jt], [sk[0] * 0.6, tr * 0.7, tr * 0.45], { sides: 10, flat: 0.7 });
  const te = R.bone(head, m, { surf: S.IVORY }), te2 = R.bone(jaw, m, { surf: S.IVORY }), eyes = R.bone(head, c, { surf: o.eye ?? S.GLOW });
  R.sides(() => {
    for (let k = 0; k < (o.teeth ?? 5); k++) { const t = 0.35 + k * 0.13, p = lerp(c, tip, t), w = tr * (1.1 - 0.4 * t); const y0 = p[1] - tr * 0.55; R.tube(te, [[w * 0.85, y0, p[2]], [w * 0.8, y0 - tr * (k === 1 ? 0.9 : 0.45), p[2] + 0.005]], [tr * 0.12, 0.001], { sides: 4, smooth: 1 }); const q = lerp(m, jt, t); R.tube(te2, [[w * 0.75, q[1] + tr * 0.25, q[2]], [w * 0.72, q[1] + tr * 0.6, q[2]]], [tr * 0.1, 0.001], { sides: 4, smooth: 1 }); }
    R.ell(eyes, [sk[0] * 0.72, c[1] + sk[1] * 0.3, c[2] + sk[2] * 0.45], [sk[0] * 0.2, sk[1] * 0.16, sk[0] * 0.18], { n: 8, rows: 5 });
  });
  return [head, jaw];
}

// serpents: a body of nine bones that throws a wave back along itself as it goes; o.rear lifts the neck, o.hood spreads one, o.crown horns it
function serpent(o) {
  const R = new Rig(), r = o.r, n = 9, L = o.len, rear = o.rear;
  const P = Array.from({ length: n }, (_, k) => { const t = k / (n - 1); return [0.09 * L * sin(t * 6) * min(1, t * 3), r * 0.95, 0.1 - t * L]; });
  const rad = P.map((_, k) => r * (k < 2 ? 1 : 1 - 0.88 * ((k - 1) / (n - 2)) ** 1.4));
  const root = R.bone(-1, P[0], { surf: S.SCALE, idle: 0.02, rate: 1.1, atk: rear > 0.3 ? 0.15 : 0 });
  R.ell(root, P[0], [r, r, r], { n: 12, rows: 7 });
  const tail = chain(R, root, P, rad, { sw: 0.38, lag: 0.95, idle: 0.07, rate: 1.4, surf: S.SCALE });
  if (o.rattle) R.ell(R.bone(tail[n - 2], P[n - 1], { surf: S.DARK }), add(P[n - 1], [0, 0, -0.03]), [0.025, 0.025, 0.05], { n: 8, rows: 5 });
  const N = [P[0], [0, r + rear * 0.45, 0.3], [0, r + rear * 0.85, 0.45], [0, r + rear, 0.52]];
  const neck = chain(R, root, N, [r, r * 0.92, r * 0.85, r * 0.8], { axis: [1, 0, 0], idle: 0.06, rate: 0.9, lag: 0.6, surf: S.SCALE, atk: (k) => (rear > 0.3 ? [0.25, 0.4, 0.25][k] : [-0.3, -0.25, 0.4][k]) });
  const hd = N[3], hs = o.head ?? 1, c = add(hd, [0, 0.005, 0.07 * hs]);
  const [head, jaw] = snapHead(R, neck[2], hd, c, [0.075 * hs, 0.042 * hs, 0.09 * hs], add(hd, [0, -0.01, 0.2 * hs]), { tr: 0.032 * hs, teeth: 2, jaw: 0.9, atk: rear > 0.3 ? 0.25 : -0.15, surf: S.SCALE });
  const fang = R.bone(head, hd, { surf: S.IVORY }); R.sides(() => R.tube(fang, [add(hd, [0.025 * hs, -0.02 * hs, 0.17 * hs]), add(hd, [0.024 * hs, -0.06 * hs, 0.175 * hs]), add(hd, [0.022 * hs, -0.07 * hs, 0.165 * hs])], [0.007 * hs, 0.005 * hs, 0.001], { sides: 5 }));
  const tongue = R.bone(jaw, add(hd, [0, -0.02 * hs, 0.17 * hs]), { surf: S.TONGUE, idle: 0.35, rate: 11 });
  R.sides(() => R.tube(tongue, [add(hd, [0, -0.02 * hs, 0.17 * hs]), add(hd, [0.003, -0.025 * hs, 0.25 * hs]), add(hd, [0.018 * hs, -0.03 * hs, 0.29 * hs])], [0.006 * hs, 0.004 * hs, 0.001], { sides: 4 }));
  if (o.horns) { const h = R.bone(head, hd, { surf: S.DARK }); R.sides(() => R.tube(h, [add(hd, [0.04 * hs, 0.035 * hs, 0.11 * hs]), add(hd, [0.05 * hs, 0.08 * hs, 0.1 * hs]), add(hd, [0.045 * hs, 0.1 * hs, 0.07 * hs])], [0.014 * hs, 0.01 * hs, 0.001], { sides: 5 })); }
  if (o.hood) { const hb = R.bone(neck[2], N[2], { surf: S.SCALE }); R.ell(hb, add(N[2], [0, -0.04, -0.02]), [0.17, 0.2, 0.035], { n: 16, rows: 9, v: unit([0, 1, 0.25]), w: unit([0, -0.25, 1]) }); }
  if (o.crown) {
    const cw = R.bone(head, hd, { surf: S.IVORY }); for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.2, b = add(hd, [sin(a) * 0.06 * hs, 0.035 * hs, 0.04 * hs - cos(a) * 0.02 * hs]); R.tube(cw, [b, add(b, [sin(a) * 0.05 * hs, (0.1 - abs(a) * 0.025) * hs, -0.06 * hs])], [0.012 * hs, 0.001], { sides: 5, smooth: 1 }); }
    const fr = R.bone(neck[2], N[2], { surf: S.WING }); R.sides(() => R.sheet(fr, add(hd, [0.05 * hs, 0, -0.02]), [[0, 0.04], [0.16 * hs, 0.08 * hs], [0.13 * hs, -0.03 * hs], [0.14 * hs, -0.12 * hs], [0, -0.05]], unit([1, 0, -0.5]), [0, 1, 0], 0.005));
    const sp = R.bone(root, P[0], { surf: S.DARK }); for (let k = 0; k < 4; k++) { const b = lerp(P[0], P[1], k / 4); R.tube(sp, [add(b, [0, r * 0.8, 0]), add(b, [0, r * 1.8, -0.04])], [r * 0.22, 0.001], { sides: 4, smooth: 1 }); }
  }
  return R;
}

// dragons: a wyvern walks on its wings and two legs, the elder on four; both stay aloft, legs tucked back
function dragon(elder) {
  const R = new Rig(), H = 0.95, W = elder ? 1.3 : 1;
  const body = R.bone(-1, [0, H, 0], { surf: S.SCALE, idle: 0.03, rate: 1.6 });
  R.loft(body, [[0.75, H + 0.12, 0.1, 0.1], [0.6, H + 0.06, 0.2 * W, 0.22], [0.3, H, 0.27 * W, 0.28], [0, H, 0.26 * W, 0.26], [-0.35, H + 0.02, 0.22 * W, 0.22], [-0.62, H + 0.03, 0.13, 0.13], [-0.72, H + 0.03, 0.08, 0.08]]);
  const NP = [[0, H + 0.12, 0.62], [0, H + 0.36, 0.86], [0, H + 0.6, 1.02], [0, H + 0.78, 1.12]];
  const neck = chain(R, body, NP, [0.15, 0.12, 0.1, 0.09], { axis: [0, 1, 0], idle: 0.1, rate: 0.8, lag: 0.5, surf: S.SCALE, atk: (k) => [0, 0, 0][k] });
  const nod = R.bone(neck[2], NP[3], { surf: S.SCALE, atk: 0.35, mode: 2 });
  const hp = NP[3], c = add(hp, [0, 0.03, 0.08]);
  const [head] = snapHead(R, nod, hp, c, [0.11, 0.1, 0.14], add(hp, [0, -0.04, 0.42]), { tr: 0.06, teeth: 6, jaw: 0.65, atk: -0.2, surf: S.SCALE });
  const horn = R.bone(head, hp, { surf: S.IVORY });
  R.sides(() => {
    R.tube(horn, [add(hp, [0.06, 0.1, 0.06]), add(hp, [0.1, 0.18, -0.08]), add(hp, [0.12, 0.2, -0.24]), add(hp, [0.1, 0.24, -0.36])], [0.035, 0.028, 0.018, 0.002], { sides: 7 });
    if (elder) { R.tube(horn, [add(hp, [0.1, 0.04, 0.04]), add(hp, [0.2, 0.06, -0.06]), add(hp, [0.26, 0.04, -0.16])], [0.025, 0.016, 0.002], { sides: 6 }); for (let k = 0; k < 3; k++) R.tube(horn, [add(hp, [0.08, -0.08, 0.12 - k * 0.07]), add(hp, [0.14, -0.13, 0.06 - k * 0.07])], [0.014, 0.001], { sides: 4, smooth: 1 }); }
    R.tube(horn, [add(hp, [0.03, -0.03, 0.4]), add(hp, [0.035, 0.02, 0.42])], [0.012, 0.001], { sides: 4, smooth: 1 });
  });
  // the back's spines, down the neck and tail too
  const spikes = (b, a, d, nk, h) => { for (let k = 0; k < nk; k++) { const p = lerp(a, d, (k + 0.5) / nk); R.tube(b, [p, add(p, [0, h, -h * 0.6])], [h * 0.25, 0.001], { sides: 4, smooth: 1 }); } };
  spikes(R.bone(body, [0, H, 0], { surf: S.DARK }), [0, H + 0.25, 0.45], [0, H + 0.22, -0.6], 7, elder ? 0.16 : 0.1);
  neck.forEach((b, k) => spikes(R.bone(b, NP[k], { surf: S.DARK }), add(NP[k], [0, 0.1, 0]), add(NP[k + 1], [0, 0.08, 0]), 2, 0.08));
  const TP = Array.from({ length: 7 }, (_, k) => [0, H + 0.03 - 0.06 * k - 0.01 * k * k, -0.68 - k * 0.32]);
  const tail = chain(R, body, TP, [0.1, 0.085, 0.07, 0.055, 0.042, 0.03, 0.02], { axis: [0, 1, 0], idle: 0.14, rate: 1.3, lag: 0.7, sw: 0.1, surf: S.SCALE });
  tail.forEach((b, k) => spikes(R.bone(b, TP[k], { surf: S.DARK }), add(TP[k], [0, 0.07 - k * 0.008, 0]), add(TP[k + 1], [0, 0.06 - k * 0.008, 0]), 2, 0.07 - k * 0.007));
  const end = R.bone(tail[5], TP[6], { surf: S.DARK }); R.sheet(end, TP[6], [[0, 0.02], [0.1, -0.05], [0, -0.22], [-0.1, -0.05]], [1, 0, 0], [0, 0, 1], 0.01);
  R.ell(R.bone(body, [0, H, 0.3], { surf: S.GLOW }), [0, H - 0.2, 0.3], [0.14 * W, 0.08, 0.2], { n: 12, rows: 6 }); // the fire showing through its belly
  R.sides((s) => {
    batWing(R, body, [0.18 * W, H + 0.2, 0.38], elder ? 1.45 : 1.15, { flap: 0.55, rate: elder ? 2.4 : 3 });
    const ph = s > 0 ? 0 : PI;
    paw(R, body, 0.2 * W, -0.38, H, true, ph, { t: 1.25, sw: 0.1, bias: [0.7, 0.5] });
    if (elder) paw(R, body, 0.18 * W, 0.42, H, false, ph + PI, { t: 1.1, sw: 0.1, bias: [0.5, 0.4] });
  });
  return R;
}

// the crag griffin: an eagle before, a lion behind
function griffin() {
  const R = new Rig(), H = 0.82;
  const body = R.bone(-1, [0, H, 0], { idle: 0.03, rate: 1.5 });
  R.loft(body, [[0.5, H + 0.1, 0.08, 0.1], [0.4, H + 0.05, 0.2, 0.24], [0.15, H, 0.22, 0.25], [-0.15, H + 0.02, 0.18, 0.2], [-0.4, H + 0.04, 0.19, 0.2], [-0.55, H + 0.03, 0.12, 0.12], [-0.6, H + 0.03, 0.05, 0.05]]);
  const fe = R.bone(body, [0, H, 0.3], { surf: S.FEATHER }); R.ell(fe, [0, H + 0.04, 0.3], [0.25, 0.3, 0.3], { n: 14, rows: 9 });
  for (let k = 0; k < 10; k++) { const a = (k / 9 - 0.5) * 2.4; R.sheet(fe, [sin(a) * 0.2, H - 0.05 + abs(a) * 0.05, 0.05], [[0, 0], [0.06, 0.1], [0, 0.22], [-0.06, 0.1]], [cos(a), 0, 0], unit([sin(a) * 0.3, -0.25, -1]), 0.004); }
  const neck = R.bone(body, [0, H + 0.2, 0.42], { surf: S.FEATHER, idle: 0.05, rate: 1, atk: 0.5 });
  R.tube(neck, [[0, H + 0.15, 0.4], [0, H + 0.38, 0.55], [0, H + 0.5, 0.62]], [0.16, 0.13, 0.1], { sides: 12 });
  const hp = [0, H + 0.55, 0.64], head = R.bone(neck, hp, { surf: S.FEATHER, idle: 0.1, rate: 1.7, atk: 0.3 });
  R.ell(head, [0, H + 0.58, 0.68], [0.1, 0.1, 0.12], { n: 14, rows: 9 });
  const beak = R.bone(head, hp, { surf: S.BEAK });
  R.tube(beak, [[0, H + 0.6, 0.76], [0, H + 0.6, 0.86], [0, H + 0.55, 0.92], [0, H + 0.48, 0.9]], [0.05, 0.04, 0.022, 0.003], { sides: 10 });
  const lo = R.bone(head, [0, H + 0.54, 0.76], { surf: S.BEAK, atk: 0.5, mode: 1 }); R.tube(lo, [[0, H + 0.55, 0.76], [0, H + 0.53, 0.85]], [0.03, 0.008], { sides: 8, smooth: 1 });
  const eyes = R.bone(head, hp, { surf: S.GLOW }); R.sides(() => { R.ell(eyes, [0.07, H + 0.62, 0.74], [0.02, 0.018, 0.018], { n: 8, rows: 5 }); R.tube(head, [[0.05, H + 0.65, 0.66], [0.09, H + 0.74, 0.58], [0.1, H + 0.78, 0.52]], [0.04, 0.025, 0.002], { sides: 5, flat: 0.4 }); });
  const tail = chain(R, body, [[0, H + 0.03, -0.58], [0, H - 0.08, -0.82], [0, H - 0.2, -1.02], [0, H - 0.22, -1.2]], [0.045, 0.035, 0.028, 0.022], { axis: [0, 1, 0], idle: 0.3, rate: 2.4, lag: 0.7, sides: 7 });
  R.ell(R.bone(tail[2], [0, H - 0.22, -1.2], { surf: S.MANE }), [0, H - 0.22, -1.24], [0.05, 0.05, 0.09], { n: 9, rows: 6 });
  R.sides((s) => {
    featherWing(R, body, [0.16, H + 0.18, 0.28], 1.25);
    paw(R, body, 0.14, -0.4, H, true, s > 0 ? PI : 0, { sw: 0.15, bias: [0.55, 0.35] });
    // eagle's legs in front, scaled, with talons
    const x = 0.12, up = R.bone(body, [x, H - 0.05, 0.32], { surf: S.FEATHER, ph: s > 0 ? 0 : PI, sw: 0.15, atk: -1.1, bias: -0.3 });
    R.tube(up, [[x, H, 0.3], [x, H * 0.55, 0.38]], [0.09, 0.07], { sides: 9, smooth: 1 });
    const sh = R.bone(up, [x, H * 0.55, 0.38], { surf: S.BEAK, bias: 0.4 }); R.tube(sh, [[x, H * 0.55, 0.38], [x, 0.07, 0.34]], [0.04, 0.032], { sides: 8, smooth: 1 });
    const ft = R.bone(sh, [x, 0.07, 0.34], { surf: S.BEAK, atk: -0.6, mode: 1 }), cl = R.bone(ft, [x, 0.05, 0.34], { surf: S.DARK });
    for (const a of [-0.5, 0, 0.5, PI]) { const d = [sin(a) * 0.12, 0, cos(a) * 0.12], tp = add([x, 0.03, 0.34], d); R.tube(ft, [[x, 0.07, 0.34], add([x, 0.04, 0.34], mul(d, 0.6)), tp], [0.025, 0.02, 0.016], { sides: 6 }); R.tube(cl, [tp, add(tp, add(mul(d, 0.3), [0, -0.025, 0])), add(tp, [0, -0.028, 0])], [0.015, 0.008, 0.001], { sides: 4 }); }
  });
  return R;
}

// the war-zone chimera: a lion, a goat's head rising from its back, a serpent for a tail
function chimera() {
  const R = new Rig(), H = 0.86;
  const body = R.bone(-1, [0, H, 0], { idle: 0.015, rate: 1.4 });
  R.loft(body, [[0.62, H + 0.05, 0.06, 0.08], [0.52, H, 0.22, 0.27], [0.3, H, 0.24, 0.28], [0.05, H + 0.02, 0.19, 0.21], [-0.25, H + 0.04, 0.2, 0.21], [-0.5, H + 0.03, 0.16, 0.16], [-0.6, H + 0.03, 0.05, 0.06]]);
  const neck = R.bone(body, [0, H + 0.12, 0.55], { idle: 0.04, rate: 1.2, atk: 0.5 });
  R.tube(neck, [[0, H + 0.08, 0.5], [0, H + 0.2, 0.66], [0, H + 0.26, 0.74]], [0.2, 0.17, 0.15], { sides: 12 });
  const mane = R.bone(neck, [0, H + 0.2, 0.6], { surf: S.MANE, idle: 0.03, rate: 2 });
  R.ell(mane, [0, H + 0.24, 0.6], [0.26, 0.28, 0.24], { n: 16, rows: 10 });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, d = [sin(a), cos(a) * 0.95, -0.2]; R.tube(mane, [add([0, H + 0.26, 0.64], mul(d, 0.2)), add([0, H + 0.26, 0.58], mul(d, 0.38))], [0.07, 0.01], { sides: 5, smooth: 1 }); }
  const hp = [0, H + 0.28, 0.78];
  const [head] = snapHead(R, neck, hp, add(hp, [0, 0.03, 0.06]), [0.15, 0.14, 0.15], add(hp, [0, -0.04, 0.28]), { tr: 0.085, teeth: 4, jaw: 0.75, atk: -0.3 });
  R.ell(R.bone(head, hp, { surf: S.DARK }), add(hp, [0, 0, 0.28]), [0.04, 0.025, 0.025], { n: 8, rows: 5 });
  R.sides(() => R.ell(head, add(hp, [0.11, 0.14, 0.0]), [0.04, 0.05, 0.025], { n: 8, rows: 5 }));
  // the goat, out of the shoulders
  const gn = R.bone(body, [0, H + 0.2, 0.15], { surf: S.MANE, idle: 0.08, rate: 0.8, ph: 2, atk: 0.4, mode: 2 });
  R.tube(gn, [[0, H + 0.15, 0.12], [0, H + 0.42, 0.18], [0, H + 0.6, 0.28]], [0.1, 0.08, 0.07], { sides: 10 });
  const gp = [0, H + 0.62, 0.3], goat = R.bone(gn, gp, { idle: 0.12, rate: 1.3 });
  R.ell(goat, add(gp, [0, 0.02, 0.06]), [0.07, 0.08, 0.1], { n: 12, rows: 8 }); R.tube(goat, [add(gp, [0, 0, 0.1]), add(gp, [0, -0.05, 0.22])], [0.055, 0.035], { sides: 9, smooth: 1 });
  R.tube(R.bone(goat, gp, { surf: S.MANE }), [add(gp, [0, -0.06, 0.18]), add(gp, [0, -0.14, 0.17])], [0.025, 0.004], { sides: 5, smooth: 1 });
  const ge = R.bone(goat, gp, { surf: S.GLOW }), gh = R.bone(goat, gp, { surf: S.ANTLER });
  R.sides(() => { R.ell(ge, add(gp, [0.055, 0.04, 0.12]), [0.015, 0.012, 0.012], { n: 7, rows: 4 }); R.tube(gh, Array.from({ length: 7 }, (_, k) => { const a = k * 0.75; return add(gp, [0.04 + k * 0.022, 0.08 + sin(a) * 0.09, 0.02 - (1 - cos(a)) * 0.09]); }), [0.035, 0.032, 0.028, 0.022, 0.016, 0.01, 0.002], { sides: 8 }); });
  // the serpent tail, its head over the lion's back
  const TP = [[0, H + 0.03, -0.58], [0, H + 0.1, -0.8], [0, H + 0.32, -0.98], [0, H + 0.58, -1.0], [0, H + 0.78, -0.88]];
  const tail = chain(R, body, TP, [0.07, 0.065, 0.06, 0.055, 0.05], { axis: [0, 1, 0], idle: 0.2, rate: 1.2, lag: 0.6, surf: S.SCALE, sides: 10 });
  const tp = TP[4]; snapHead(R, tail[3], tp, add(tp, [0, 0.01, 0.06]), [0.06, 0.04, 0.075], add(tp, [0, -0.02, 0.18]), { tr: 0.028, teeth: 2, jaw: 0.9, atk: 0.6, surf: S.SCALE, idle: 0.15, rate: 2.1 });
  R.sides((s) => {
    paw(R, body, 0.15, 0.42, H, false, s > 0 ? 0 : PI, { t: 1.15 });
    paw(R, body, 0.15, -0.4, H, true, s > 0 ? PI : 0, { t: 1.15 });
  });
  return R;
}

// ---------------------------------------------------------------- the guardians of the capitals
// the fission colossus: a walking reactor, its core glowing through a cage in its chest, cooling towers on its shoulders
function colossus() {
  const R = new Rig(), P = 1.15, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.015, rate: 0.8 });
  block(M(pelvis), [0, P, 0], [0.38, 0.16, 0.26], 0, { bev: 0.05 });
  const torso = R.bone(pelvis, [0, P + 0.12, 0], { surf: S.PLATE, atk: 0.3, idle: 0.02, rate: 0.7 });
  block(M(torso), [0, P + 0.5, 0], [0.5, 0.38, 0.34], 0, { bev: 0.07, warp: (x, y, z) => [x * (1 + 0.12 * (y > 0)), y, z] });
  block(M(R.bone(torso, [0, P, 0], { surf: S.HAZARD })), [0, P + 0.16, 0.0], [0.52, 0.06, 0.36], 0, { bev: 0.015 });
  const core = R.bone(torso, [0, P + 0.5, 0.3], { surf: S.GLOW });
  turned(M(core), [0, P + 0.3, 0.3], [[0, 0], [0.13, 0], [0.13, 0.42], [0, 0.42]], 0, { sides: 14 });
  const cage = R.bone(torso, [0, P + 0.5, 0.3], { surf: S.DARK });
  for (let k = 0; k < 5; k++) { const a = PI * (0.1 + 0.8 * k / 4); rod(M(cage), [cos(a) * 0.17, P + 0.28, 0.3 + sin(a) * 0.17], [cos(a) * 0.17, P + 0.74, 0.3 + sin(a) * 0.17], 0.022, 0); }
  for (const y of [0.27, 0.73]) turned(M(cage), [0, P + y, 0.3], [[0.2, -0.02], [0.2, 0.02]], 0, { sides: 16 });
  const head = R.bone(torso, [0, P + 0.88, 0.12], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.25, rate: 0.4 });
  block(M(head), [0, P + 0.97, 0.14], [0.16, 0.12, 0.15], 0, { bev: 0.04 });
  block(M(R.bone(head, [0, P + 1, 0.3], { surf: S.GLOW })), [0, P + 0.99, 0.29], [0.12, 0.018, 0.01], 0, { bev: 0.004 });
  R.sides((s) => {
    const tw = R.bone(torso, [0.38, P + 0.85, -0.12], { surf: S.ALLOY });
    turned(M(tw), [0.38, P + 0.85, -0.12], [[0.2, 0], [0.14, 0.22], [0.13, 0.32], [0.16, 0.48], [0.14, 0.48], [0.11, 0.32], [0.12, 0.22], [0, 0.2]], 0, { sides: 16 });
    R.ell(R.bone(tw, [0.38, P + 1.3, -0.12], { surf: S.GLOW }), [0.38, P + 1.28, -0.12], [0.12, 0.03, 0.12], { n: 12, rows: 4 });
    const th = R.bone(pelvis, [0.24, P - 0.05, 0], { surf: S.PLATE, ph: s > 0 ? 0 : PI, sw: 0.3 });
    block(M(th), [0.26, P - 0.32, 0.03], [0.14, 0.27, 0.17], 0, { bev: 0.04 });
    const kn = [0.26, P - 0.6, 0.06], sh = R.bone(th, kn, { surf: S.DARK, ph: s > 0 ? 0 : PI, lift: 0.6 });
    R.ell(sh, kn, [0.13, 0.13, 0.13], { n: 10, rows: 6 });
    R.tube(sh, [kn, [0.26, 0.2, 0.0]], [0.1, 0.09], { sides: 10, smooth: 1 });
    rod(M(sh), [0.38, P - 0.65, 0.02], [0.38, 0.25, -0.02], 0.035, 0);
    block(M(R.bone(sh, kn, { surf: S.PLATE })), [0.26, P - 0.9, 0.14], [0.12, 0.22, 0.04], 0, { bev: 0.02, tilt: 0.05 });
    block(M(R.bone(sh, [0.26, 0.15, 0], { surf: S.PLATE })), [0.26, 0.09, 0.08], [0.2, 0.09, 0.3], 0, { bev: 0.03 });
    const up = R.bone(torso, [0.6, P + 0.68, 0.02], { surf: S.PLATE, ph: s > 0 ? PI : 0, sw: 0.2, atk: -2.4, mode: 3, idle: 0.03, rate: 0.8 });
    block(M(up), [0.68, P + 0.8, 0.02], [0.2, 0.13, 0.22], 0, { bev: 0.04, roll: -0.25 });
    R.tube(R.bone(up, [0.66, P + 0.65, 0.03], { surf: S.DARK }), [[0.66, P + 0.65, 0.03], [0.7, P + 0.3, 0.06]], [0.1, 0.09], { sides: 10, smooth: 1 });
    const fo = R.bone(up, [0.7, P + 0.28, 0.06], { surf: S.PLATE, bias: -0.3, atk: -0.3, mode: 3 });
    R.ell(fo, [0.7, P + 0.28, 0.06], [0.11, 0.11, 0.11], { n: 10, rows: 6 });
    block(M(fo), [0.71, P + 0.06, 0.1], [0.13, 0.2, 0.13], 0, { bev: 0.03 });
    rod(M(R.bone(fo, [0.7, P, 0.1], { surf: S.DARK })), [0.82, P + 0.22, 0.1], [0.82, P - 0.12, 0.12], 0.03, 0);
    block(M(fo), [0.72, P - 0.24, 0.12], [0.17, 0.15, 0.17], 0, { bev: 0.04 });
  });
  return R;
}

// the solaris archon: a figure of pale gold that floats, a wheel of sun-panels turning behind it
function archon() {
  const R = new Rig(), P = 1.2, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.04, rate: 0.9, atk: -0.15 });
  turned(M(body), [0, 0.35, 0], [[0, 0], [0.08, 0.05], [0.3, 0.55], [0.36, 0.85], [0.24, 0.98], [0, 1.0]], 0, { sides: 12, flat: true });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; block(M(body), [cos(a) * 0.3, 0.78, sin(a) * 0.3], [0.09, 0.28, 0.012], 0, { bev: 0.005, yaw: PI / 2 - a, tilt: -0.22 }); }
  R.ell(body, [0, P + 0.18, 0], [0.2, 0.28, 0.14], { n: 14, rows: 9 });
  const chest = R.bone(body, [0, P + 0.25, 0.1], { surf: S.MIRROR }); R.ell(chest, [0, P + 0.26, 0.08], [0.17, 0.15, 0.07], { n: 12, rows: 7 });
  gem(M(R.bone(body, [0, P + 0.25, 0.15], { surf: S.GLOW })), [0, P + 0.25, 0.15], 0.05, 0.08, 0, { dir: [0, 0, 1] });
  turned(M(body), [0, P + 0.42, 0], [[0.15, 0], [0.2, 0.02], [0.16, 0.06], [0.1, 0.06]], 0, { sides: 14 });
  const head = R.bone(body, [0, P + 0.48, 0], { surf: S.MIRROR, idle: 0.08, rate: 0.6 });
  R.ell(head, [0, P + 0.62, 0.02], [0.09, 0.13, 0.1], { n: 14, rows: 9 });
  block(M(R.bone(head, [0, P + 0.64, 0.1], { surf: S.GLOW })), [0, P + 0.645, 0.105], [0.065, 0.01, 0.01], 0, { bev: 0.003 });
  const crown = R.bone(head, [0, P + 0.78, 0], { surf: S.GLOW, axis: [0, 1, 0], rate: 1, mode: SPIN });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; R.tube(crown, [[cos(a) * 0.07, P + 0.74, sin(a) * 0.07], [cos(a) * 0.13, P + 0.9, sin(a) * 0.13]], [0.012, 0.001], { sides: 4, smooth: 1 }); }
  const dc = [0, P + 0.5, -0.3], disc = R.bone(body, dc, { surf: S.GLASS, axis: [0, 0, 1], rate: 0.4, mode: SPIN });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; block(M(disc), [cos(a) * 0.62, dc[1] + sin(a) * 0.62, dc[2]], [0.1, 0.19, 0.01], 0, { bev: 0.004, roll: a - PI / 2 }); }
  const fr = R.bone(disc, dc, { surf: S.ALLOY }); for (const rr of [0.4, 0.84]) turned(M(fr), add(dc, [0, 0, -0.02]), [[rr - 0.02, 0], [rr + 0.02, 0], [rr + 0.02, 0.04], [rr - 0.02, 0.04], [rr - 0.02, 0]], 0, { dir: [0, 0, 1], sides: 36 });
  turned(M(R.bone(disc, dc, { surf: S.GLOW })), add(dc, [0, 0, -0.01]), [[0.3, 0], [0.33, 0.01], [0.3, 0.02]], 0, { dir: [0, 0, 1], sides: 30 });
  R.sides(() => {
    R.ell(R.bone(body, [0.22, P + 0.38, 0], { surf: S.MIRROR }), [0.24, P + 0.4, 0], [0.1, 0.06, 0.1], { n: 10, rows: 5 });
    const [, fo] = arm2(R, body, [0.24, P + 0.35, 0], [0.34, P + 0.05, 0.08], [0.36, P - 0.2, 0.2], [0.05, 0.04, 0.035], { sw: 0, bend: -0.5, atk: -1.4, mode: 2, idle: 0.06, rate: 0.8, surf: S.ALLOY });
    R.ell(R.bone(fo, [0.36, P - 0.2, 0.2], { surf: S.GLOW }), [0.36, P - 0.25, 0.22], [0.06, 0.06, 0.06], { n: 10, rows: 6 });
  });
  return R;
}

// the abyssal gatekeeper: a giant of black stone, chained, a gate into the dark turning on its back
function gatekeeper() {
  const R = new Rig(), P = 1.15, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.ROCK, idle: 0.02, rate: 0.8 });
  R.ell(pelvis, [0, P, 0], [0.32, 0.2, 0.24], { n: 14, rows: 8 });
  const cloth = R.bone(pelvis, [0, P - 0.05, 0], { surf: S.CLOTH, axis: [1, 0, 0], idle: 0.06, rate: 1.4 });
  for (const z of [0.25, -0.25]) R.sheet(cloth, [0, P - 0.05, z], [[-0.2, 0], [0.2, 0], [0.17, -0.55], [0.06, -0.45], [-0.03, -0.6], [-0.18, -0.48]], [1, 0, 0], [0, 1, 0], 0.006);
  const torso = R.bone(pelvis, [0, P + 0.1, 0], { surf: S.ROCK, atk: 0.35, idle: 0.02, rate: 0.7 });
  R.ell(torso, [0, P + 0.4, 0.04], [0.36, 0.3, 0.26], { n: 16, rows: 9 });
  R.ell(torso, [0, P + 0.78, 0.08], [0.6, 0.3, 0.32], { n: 18, rows: 10 });
  const ar = R.bone(torso, [0, P + 0.6, 0.3], { surf: S.DARK }); block(M(ar), [0, P + 0.62, 0.32], [0.3, 0.2, 0.05], 0, { bev: 0.02, tilt: 0.25 });
  const head = R.bone(torso, [0, P + 0.95, 0.3], { surf: S.ROCK, idle: 0.06, rate: 0.5, atk: -0.2 });
  R.ell(head, [0, P + 1.0, 0.4], [0.15, 0.16, 0.16], { n: 14, rows: 9 });
  R.ell(R.bone(head, [0, P + 0.92, 0.42], { surf: S.ROCK, atk: 0.5, mode: 1 }), [0, P + 0.9, 0.46], [0.12, 0.06, 0.1], { n: 12, rows: 6 });
  const eyes = R.bone(head, [0, P + 1.02, 0.52], { surf: S.GLOW }), hn = R.bone(head, [0, P + 1.08, 0.4], { surf: S.DARK });
  R.sides(() => {
    R.ell(eyes, [0.06, P + 1.03, 0.53], [0.04, 0.012, 0.012], { n: 8, rows: 4 });
    R.tube(hn, [[0.11, P + 1.08, 0.4], [0.28, P + 1.15, 0.33], [0.4, P + 1.3, 0.2], [0.38, P + 1.5, 0.1]], [0.06, 0.05, 0.035, 0.003], { sides: 8 });
  });
  // the gate: a ring of stone, the dark inside it, and light wheeling round in the dark
  const gc = [0, P + 1.0, -0.38], ring = R.bone(torso, gc, { surf: S.ROCK });
  turned(M(ring), gc, [[0.54, -0.06], [0.66, -0.06], [0.66, 0.06], [0.54, 0.06], [0.54, -0.06]], 0, { dir: [0, 0, 1], sides: 32 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; R.tube(ring, [add(gc, [cos(a) * 0.66, sin(a) * 0.66, 0]), add(gc, [cos(a) * 0.8, sin(a) * 0.8, 0])], [0.045, 0.002], { sides: 5, smooth: 1 }); }
  R.ell(R.bone(ring, gc, { surf: S.DARK }), add(gc, [0, 0, -0.01]), [0.55, 0.55, 0.015], { n: 24, rows: 6 });
  const sw = R.bone(ring, gc, { surf: S.GLOW, axis: [0, 0, 1], rate: 0.7, mode: SPIN });
  for (let k = 0; k < 4; k++) R.tube(sw, Array.from({ length: 9 }, (_, j) => { const t = j / 8, a = (k / 4) * TAU + t * 3.5, rr = 0.52 * (1 - t * 0.9); return add(gc, [cos(a) * rr, sin(a) * rr, 0.03]); }), [0.03, 0.025, 0.02, 0.016, 0.012, 0.009, 0.006, 0.004, 0.002], { sides: 5, smooth: 1 });
  R.sides((s) => {
    leg2(R, pelvis, [0.2, P - 0.05, 0], [0.25, P - 0.55, 0.1], [0.23, 0.1, -0.02], [0.15, 0.12, 0.09], [[0.23, 0.07, 0.06], [0.14, 0.07, 0.17]], { ph: s > 0 ? 0 : PI, sw: 0.32, lift: 0.7, surf: S.ROCK, footSurf: S.DARK });
    const [, fo] = arm2(R, torso, [0.6, P + 0.82, 0.1], [0.72, P + 0.42, 0.16], [0.7, P + 0.06, 0.26], [0.14, 0.12, 0.1], { ph: s > 0 ? PI : 0, sw: 0.2, atk: -2.5, mode: 3, bend: -0.4, atk2: -0.3, surf: S.ROCK });
    R.ell(fo, [0.7, P - 0.04, 0.28], [0.17, 0.17, 0.17], { n: 12, rows: 8 });
    const sk = R.bone(fo, [0.7, P + 0.12, 0.24], { surf: S.DARK });
    turned(M(sk), [0.71, P + 0.08, 0.24], [[0.14, 0], [0.15, 0.03], [0.15, 0.09], [0.14, 0.12]], 0, { sides: 14 });
    let cb = R.bone(sk, [0.71, P + 0.08, 0.3], { surf: S.DARK, axis: [1, 0, 0], idle: 0.15, rate: 1.1 });
    for (let j = 0; j < 7; j++) { const c = [0.71, P + 0.06 - j * 0.08, 0.37]; turned(M(cb), c, [[0.03, -0.035], [0.04, 0], [0.03, 0.035]], 0, { dir: j % 2 ? [0, 0, 1] : [1, 0, 0], sides: 8 }); }
    R.tube(R.bone(torso, [0.62, P + 0.98, 0.06], { surf: S.DARK }), [[0.6, P + 1.0, 0.06], [0.72, P + 1.18, 0.0]], [0.05, 0.002], { sides: 6, smooth: 1 });
    block(M(R.bone(torso, [0.62, P + 0.95, 0.06], { surf: S.DARK })), [0.66, P + 0.98, 0.07], [0.2, 0.06, 0.2], 0, { bev: 0.02, roll: -0.3 });
  });
  return R;
}

// the planar elder: a giant in a robe of bark, an elk's skull for a face, shards of other worlds wheeling about it
function elder() {
  const R = new Rig(), P = 1.3, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.03, rate: 0.7, atk: 0.15 });
  const robe = R.bone(body, [0, P, 0], { surf: S.WOOD, axis: [0, 0, 1], idle: 0.03, rate: 1.6 });
  const RP = [[0, P + 0.55, 0], [0, P + 0.2, 0], [0, P - 0.4, -0.02], [0, 0.2, -0.05], [0, 0.0, -0.06]], RR = [0.26, 0.24, 0.28, 0.38, 0.42];
  R.tube(robe, RP, RR, { sides: 16 });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.1 * (k % 2); R.tube(robe, RP.map((p, j) => add(p, [sin(a) * RR[j] * 1.02, 0, cos(a) * RR[j] * 1.02])).slice(1), [0.03, 0.04, 0.05, 0.03], { sides: 5 }); }
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.4; R.tube(robe, [[sin(a) * 0.45, 0.15, cos(a) * 0.45 - 0.05], [sin(a) * 0.65, 0.03, cos(a) * 0.65], [sin(a) * 0.85, 0.0, cos(a) * 0.85]], [0.06, 0.04, 0.008], { sides: 6 }); }
  R.ell(body, [0, P + 0.5, 0.02], [0.28, 0.2, 0.2], { n: 14, rows: 8 });
  const moss = R.bone(body, [0, P + 0.55, 0], { surf: S.MOSS }); for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.8; R.ell(moss, [sin(a) * 0.32, P + 0.6 - abs(a) * 0.05, cos(a) * 0.1 - 0.04], [0.16, 0.1, 0.15], { n: 9, rows: 5 }); }
  gem(M(R.bone(body, [0, P + 0.5, 0.2], { surf: S.GLOW })), [0, P + 0.48, 0.21], 0.06, 0.1, 0, { dir: [0, 0, 1] });
  const head = R.bone(body, [0, P + 0.72, 0.05], { surf: S.IVORY, idle: 0.07, rate: 0.5, atk: -0.2 });
  R.ell(head, [0, P + 0.86, 0.1], [0.1, 0.11, 0.13], { n: 14, rows: 9 });
  R.tube(head, [[0, P + 0.83, 0.18], [0, P + 0.77, 0.3], [0, P + 0.72, 0.4]], [0.075, 0.055, 0.035], { sides: 10 });
  const ey = R.bone(head, [0, P + 0.88, 0.2], { surf: S.GLOW }), ant = R.bone(head, [0, P + 0.95, 0.06], { surf: S.ANTLER }), lich = R.bone(head, [0, P + 0.95, 0.06], { surf: S.MOSS });
  R.sides(() => {
    R.ell(ey, [0.06, P + 0.88, 0.2], [0.025, 0.02, 0.015], { n: 8, rows: 5 });
    const beam = [[0.07, P + 0.95, 0.06], [0.22, P + 1.1, 0.0], [0.38, P + 1.3, -0.05], [0.5, P + 1.5, -0.02], [0.55, P + 1.7, 0.05]];
    R.tube(ant, beam, [0.035, 0.03, 0.025, 0.018, 0.005], { sides: 7 });
    for (const [k, d, l] of [[1, [0.2, 0.3, 1], 0.25], [2, [0.3, 0.8, 0.4], 0.28], [2.6, [-0.3, 0.9, 0.2], 0.22], [3.2, [0.6, 0.6, -0.2], 0.2]]) { const p = curve(beam, 41)[Math.round((k / 4) * 40)], e = add(p, mul(unit(d), l)); R.tube(ant, [p, add(lerp(p, e, 0.5), [0, 0.03, 0]), e], [0.018, 0.012, 0.003], { sides: 6 }); }
    for (const [k, l] of [[1.2, 0.25], [2.3, 0.2]]) { const p = curve(beam, 41)[Math.round((k / 4) * 40)]; R.tube(lich, [p, add(p, [0.02, -l * 0.6, -0.02]), add(p, [0.01, -l, -0.03])], [0.025, 0.018, 0.004], { sides: 5 }); }
  });
  R.s = -1; const [, lf] = arm2(R, body, [0.27, P + 0.52, 0], [0.4, P + 0.2, 0.08], [0.42, P - 0.08, 0.22], [0.05, 0.045, 0.04], { surf: S.WOOD, sw: 0, bend: -0.6, idle: 0.05, rate: 0.7 });
  for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.4; R.tube(lf, [[0.42, P - 0.08, 0.22], [0.42 + sin(a) * 0.05, P - 0.18, 0.26], [0.42 + sin(a) * 0.08, P - 0.26, 0.3]], [0.016, 0.01, 0.002], { sides: 5 }); }
  R.s = 1; const [, rf] = arm2(R, body, [0.27, P + 0.52, 0], [0.4, P + 0.2, 0.08], [0.42, P - 0.08, 0.22], [0.05, 0.045, 0.04], { surf: S.WOOD, sw: 0, bend: -0.6, atk: -1.2, mode: 2, idle: 0.04, rate: 0.6 });
  const staff = R.bone(rf, [0.42, P - 0.08, 0.24], { surf: S.WOOD, bias: 0.6 }); // held upright against the bent elbow
  R.tube(staff, [[0.42, P - 1.0, 0.24], [0.43, P, 0.25], [0.42, P + 0.8, 0.24], [0.38, P + 0.95, 0.24], [0.42, P + 1.05, 0.2], [0.46, P + 0.95, 0.26]], [0.03, 0.032, 0.03, 0.022, 0.015, 0.006], { sides: 7 });
  gem(M(R.bone(staff, [0.42, P + 1.15, 0.24], { surf: S.GLOW, axis: [0, 1, 0], rate: 1.5, mode: SPIN })), [0.42, P + 1.15, 0.24], 0.08, 0.15, 0, { sides: 5 });
  const orb = R.bone(body, [0, P + 0.3, 0], { surf: S.MIRROR, axis: [0, 1, 0], rate: 0.5, mode: SPIN });
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; gem(M(orb), [cos(a) * 0.85, P + 0.3 + 0.25 * sin(a * 2), sin(a) * 0.85], 0.07, 0.17, 0, { sides: 5 }); }
  return R;
}

// ---------------------------------------------------------------- the nests
// a skull looking along +z: eye holes dark, or lit from within
function skull(R, b, c, k, lit) {
  R.ell(b, add(c, [0, 0.02 * k, -0.02 * k]), [0.1 * k, 0.1 * k, 0.12 * k], { n: 12, rows: 8 });
  R.ell(b, add(c, [0, -0.05 * k, 0.05 * k]), [0.07 * k, 0.05 * k, 0.065 * k], { n: 10, rows: 6 });
  const e = R.bone(b, c, { surf: lit ? S.GLOW : S.DARK });
  for (const sx of [1, -1]) R.ell(e, add(c, [0.04 * k * sx, 0.0, 0.095 * k]), [0.03 * k, 0.03 * k, 0.02 * k], { n: 8, rows: 5 });
  R.ell(e, add(c, [0, -0.045 * k, 0.11 * k]), [0.014 * k, 0.02 * k, 0.012 * k], { n: 6, rows: 4 });
}
const thorns = (R, b, P, n, h) => { const C = curve(P, 30); for (let k = 0; k < n; k++) { const p = C[Math.floor(((k + 0.5) / n) * 29)], q = k * 2.4, o = [cos(q), sin(q * 0.7) * 0.6, sin(q)]; R.tube(b, [p, add(p, mul(o, h))], [h * 0.2, 0.001], { sides: 4, smooth: 1 }); } };

// the goblins' junk totem: a crooked post hung with scrap and skulls, a great skull burning on its top
function totem() {
  const R = new Rig(), M = (b) => on(R, b);
  const post = R.bone(-1, [0, 0, 0], { surf: S.WOOD });
  R.tube(post, [[0, -0.2, 0], [0.06, 1.1, -0.05], [-0.04, 2.3, 0.04], [0.02, 3.0, 0]], [0.2, 0.16, 0.13, 0.1], { sides: 10 });
  R.tube(post, [[-1.0, 2.12, 0.02], [0, 2.2, 0.03], [1.0, 2.16, 0.0]], [0.08, 0.085, 0.07], { sides: 8 });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.3; R.tube(post, [[cos(a) * 1.0, -0.1, sin(a) * 1.0], [cos(a) * 0.55, 0.9, sin(a) * 0.55], [cos(a) * 0.45, 1.05, sin(a) * 0.45]], [0.07, 0.055, 0.01], { sides: 6 }); }
  for (const [x, z, sz, y] of [[0.8, 0.65, 0.25, 0.4], [-0.75, 0.5, 0.2, -0.3], [0.25, -0.9, 0.22, 0.9]]) block(M(post), [x, sz, z], [sz, sz, sz], 0, { bev: 0.02, yaw: y });
  const junk = R.bone(post, [0, 0, 0], { surf: S.PLATE });
  turned(M(junk), [-0.8, 0, -0.5], [[0, 0], [0.2, 0], [0.23, 0.25], [0.2, 0.5], [0, 0.5]], 0, { sides: 12 });
  block(M(junk), [0.8, 0.53, 0.65], [0.22, 0.02, 0.22], 0, { bev: 0.005, yaw: 0.6, roll: 0.3 });
  const rope = R.bone(post, [0, 2.15, 0], { surf: S.CLOTH }); for (let k = 0; k < 3; k++) R.ell(rope, [0.01, 2.06 + k * 0.07, 0.01], [0.15, 0.03, 0.15], { n: 10, rows: 4 });
  const bn = R.bone(post, [0, 1.4, 0], { surf: S.IVORY });
  skull(R, bn, [0.03, 1.55, 0.17], 1, false); skull(R, bn, [-0.02, 1.05, 0.2], 0.9, false); skull(R, bn, [0.02, 0.6, 0.22], 1.1, false);
  for (const [x, ph, kind] of [[-0.85, 0, 0], [-0.45, 1.3, 1], [0.45, 2.1, 2], [0.85, 3, 0]]) {
    const h = R.bone(post, [x, 2.12, 0], { axis: [1, 0, 0], idle: 0.18, rate: 1.4 + x * 0.3, ph, surf: S.DARK });
    R.tube(h, [[x, 2.1, 0], [x, 1.7, 0]], [0.008, 0.008], { sides: 4, smooth: 1 });
    const g = R.bone(h, [x, 1.7, 0], { surf: kind === 2 ? S.IVORY : S.PLATE });
    if (kind === 0) { turned(M(g), [x, 1.58, 0], [[0, -0.012], [0.1, -0.012], [0.1, 0.012], [0, 0.012]], 0, { dir: [0, 0, 1], sides: 12 }); for (let t = 0; t < 8; t++) { const a = (t / 8) * TAU; block(M(g), [x + cos(a) * 0.115, 1.58 + sin(a) * 0.115, 0], [0.02, 0.02, 0.012], 0, { bev: 0.003, roll: a }); } }
    else if (kind === 1) block(M(g), [x, 1.55, 0], [0.1, 0.14, 0.008], 0, { bev: 0.004, roll: 0.2 });
    else skull(R, g, [x, 1.6, 0.0], 0.7, false);
  }
  for (const [x, ph] of [[-0.6, 0.5], [0.3, 2]]) { const rg = R.bone(post, [x, 2.15, 0.06], { surf: S.CLOTH, axis: [1, 0, 0], idle: 0.25, rate: 2.2, ph }); R.sheet(rg, [x, 2.15, 0.08], [[-0.08, 0], [0.08, 0], [0.06, -0.45], [0.0, -0.38], [-0.07, -0.5]], [1, 0, 0], [0, 1, 0], 0.004); }
  const top = R.bone(post, [0, 3.0, 0], { surf: S.IVORY, axis: [0, 1, 0], idle: 0.08, rate: 0.5 });
  skull(R, top, [0, 3.2, 0], 2.2, true);
  for (const sx of [1, -1]) R.tube(top, [[0.15 * sx, 3.38, -0.02], [0.32 * sx, 3.5, -0.08], [0.38 * sx, 3.72, -0.06]], [0.045, 0.03, 0.003], { sides: 6 });
  const fl = R.bone(top, [0, 3.42, -0.02], { surf: S.GLOW, axis: [0, 0, 1], idle: 0.25, rate: 7 });
  R.tube(fl, [[0, 3.4, -0.03], [0.02, 3.58, -0.02], [-0.01, 3.8, 0]], [0.08, 0.05, 0.002], { sides: 7 });
  return R;
}

// the imps' brazier: a bowl of black glass on three legs, fire in it, a rift crystal turning above
function brazier() {
  const R = new Rig(), M = (b) => on(R, b);
  const base = R.bone(-1, [0, 0, 0], { surf: S.ROCK });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; R.tube(base, [[cos(a) * 1.15, -0.1, sin(a) * 1.15], [cos(a) * 0.95, 0.7, sin(a) * 0.95], [cos(a) * 0.55, 1.3, sin(a) * 0.55]], [0.14, 0.12, 0.1], { sides: 7 }); R.ell(base, [cos(a) * 1.15, 0.05, sin(a) * 1.15], [0.2, 0.12, 0.2], { n: 9, rows: 5 }); }
  turned(M(base), [0, 1.1, 0], [[0, 0], [0.4, 0.02], [0.85, 0.35], [0.98, 0.55], [0.92, 0.6], [0.78, 0.42], [0, 0.32]], 0, { sides: 18 });
  turned(M(R.bone(base, [0, 1.6, 0], { surf: S.GLOW })), [0, 1.55, 0], [[0.965, -0.02], [0.985, 0], [0.965, 0.02]], 0, { sides: 30 });
  const coal = R.bone(base, [0, 1.45, 0], { surf: S.GLOW });
  for (let k = 0; k < 10; k++) { const a = k * 2.4, rr = 0.15 + 0.5 * ((k * 0.37) % 1); R.ell(coal, [cos(a) * rr, 1.45, sin(a) * rr], [0.15, 0.09, 0.15], { n: 8, rows: 5 }); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05, r0 = 0.12 + 0.3 * (k % 2), p = [cos(a) * r0, 1.45, sin(a) * r0], h = 0.6 + 0.35 * ((k * 0.53) % 1); const fb = R.bone(base, p, { surf: S.GLOW, axis: unit([cos(a + 1.3), 0, sin(a + 1.3)]), idle: 0.22, rate: 5 + k, ph: k * 1.7 }); R.tube(fb, [p, add(p, [0.03, h * 0.45, 0.02]), add(p, [-0.02, h, 0])], [0.16, 0.09, 0.002], { sides: 7 }); }
  const rc = [0, 2.5, 0];
  gem(M(R.bone(base, rc, { surf: S.GLOW, axis: [0, 1, 0], rate: 0.8, mode: SPIN })), rc, 0.22, 0.42, 0, { sides: 5 });
  const orb = R.bone(base, rc, { surf: S.ROCK, axis: [0, 1, 0], rate: -1.3, mode: SPIN });
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; gem(M(orb), [cos(a) * 0.6, rc[1] + 0.1 * sin(3 * a), sin(a) * 0.6], 0.06, 0.14, 0, { sides: 4 }); }
  const ch = R.bone(base, [0, 0, 0], { surf: S.DARK });
  for (let k = 0; k < 3; k++) { const a = (k / 3 + 1 / 6) * TAU, p0 = [cos(a) * 0.95, 1.6, sin(a) * 0.95], p1 = [cos(a) * 1.5, 0.05, sin(a) * 1.5]; for (let j = 0; j < 10; j++) { const t = j / 9, c = add(lerp(p0, p1, t), [0, -0.25 * sin(t * PI), 0]); turned(M(ch), c, [[0.035, -0.03], [0.045, 0], [0.035, 0.03]], 0, { dir: j % 2 ? [cos(a), 0, sin(a)] : [-sin(a), 0, cos(a)], sides: 8 }); } R.tube(ch, [add(p1, [0, -0.1, 0]), add(p1, [0, 0.15, 0])], [0.05, 0.03], { sides: 6, smooth: 1 }); }
  return R;
}

// the briars' thorn mound: roots woven into a dome, a spore pod glowing in its heart
function mound() {
  const R = new Rig();
  const base = R.bone(-1, [0, 0, 0], { surf: S.WOOD });
  R.ell(R.bone(base, [0, 1.1, 0], { surf: S.GLOW, idle: 0.05, rate: 1.2 }), [0, 1.1, 0], [0.5, 0.62, 0.5], { n: 16, rows: 10 });
  const th = R.bone(base, [0, 0, 0], { surf: S.DARK }), moss = R.bone(base, [0, 0, 0], { surf: S.MOSS }), sac = R.bone(base, [0, 0, 0], { surf: S.GLOW });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU, tw = 0.45, P = [[cos(a) * 1.45, -0.1, sin(a) * 1.45], [cos(a + tw) * 1.1, 0.8, sin(a + tw) * 1.1], [cos(a + 2 * tw) * 0.62, 1.6, sin(a + 2 * tw) * 0.62], [cos(a + 3 * tw) * 0.14, 2.15, sin(a + 3 * tw) * 0.14]];
    R.tube(base, P, [0.2, 0.16, 0.11, 0.05], { sides: 7 }); thorns(R, th, P, 6, 0.16);
    R.ell(moss, [cos(a) * 1.35, 0.12, sin(a) * 1.35], [0.28, 0.14, 0.28], { n: 10, rows: 5 });
    if (k % 2) R.ell(sac, add(P[1], [0, 0.12, 0]), [0.09, 0.09, 0.09], { n: 8, rows: 5 });
    R.tube(base, [P[0], [cos(a - 0.2) * 1.9, -0.05, sin(a - 0.2) * 1.9], [cos(a - 0.3) * 2.3, -0.1, sin(a - 0.3) * 2.3]], [0.12, 0.06, 0.01], { sides: 6 });
  }
  const lf = R.bone(base, [0, 2.15, 0], { surf: S.LEAF, idle: 0.08, rate: 1.5 });
  for (let k = 0; k < 11; k++) { const a = k * 2.4, l = 0.35 + (k % 3) * 0.1; R.sheet(lf, [cos(a) * 0.1, 2.15, sin(a) * 0.1], [[0, 0], [0.07, l * 0.4], [0, l], [-0.07, l * 0.4]], [-sin(a), 0, cos(a)], unit([cos(a) * 0.8, 0.7, sin(a) * 0.8]), 0.005); }
  return R;
}

// the machines' hatch: a bunker, its door lifting and falling, a beacon turning on its roof, a crane over it
function hatch() {
  const R = new Rig(), M = (b) => on(R, b);
  const base = R.bone(-1, [0, 0, 0], { surf: S.PLATE }), dark = R.bone(base, [0, 0, 0], { surf: S.DARK }), hz = R.bone(base, [0, 0, 0], { surf: S.HAZARD });
  block(M(base), [0, 0.62, 0], [1.1, 0.62, 1.1], 0, { bev: 0.06 });
  block(M(base), [0, 1.3, 0], [0.85, 0.08, 0.85], 0, { bev: 0.03 });
  block(M(dark), [0, 0.04, 0], [1.25, 0.06, 1.25], 0, { bev: 0.02 });
  for (const sx of [1, -1]) {
    turned(M(dark), [0.7 * sx, 1.2, -0.7], [[0.16, 0], [0.16, 1.3], [0.2, 1.35], [0.2, 1.45], [0.15, 1.45], [0.15, 1.3], [0, 1.3]], 0, { sides: 12 });
    turned(M(R.bone(base, [0.7 * sx, 2.6, -0.7], { surf: S.GLOW })), [0.7 * sx, 2.62, -0.7], [[0.13, 0], [0.13, 0.03], [0, 0.04]], 0, { sides: 12 });
    block(M(hz), [0.62 * sx, 0.56, 1.11], [0.06, 0.5, 0.03], 0, { bev: 0.01 });
    rod(M(dark), [1.12 * sx, 0.3, -0.6], [1.12 * sx, 0.3, 0.6], 0.06, 0);
  }
  block(M(hz), [0, 1.06, 1.11], [0.68, 0.06, 0.03], 0, { bev: 0.01 });
  block(M(R.bone(base, [0, 0.5, 1.1], { surf: S.GLOW })), [0, 0.52, 1.08], [0.52, 0.45, 0.02], 0, { bev: 0.01 });
  const door = R.bone(base, [0, 1.0, 1.13], { surf: S.HAZARD, idle: 0.35, rate: 0.7, bias: -0.4 });
  block(M(door), [0, 0.54, 1.15], [0.54, 0.45, 0.03], 0, { bev: 0.015 });
  const bc = R.bone(base, [0, 1.38, 0], { surf: S.DARK, axis: [0, 1, 0], rate: 3, mode: SPIN });
  turned(M(bc), [0, 1.38, 0], [[0.12, 0], [0.12, 0.14], [0, 0.17]], 0, { sides: 10 });
  R.ell(R.bone(bc, [0, 1.46, 0], { surf: S.GLOW }), [0.1, 1.46, 0], [0.04, 0.05, 0.07], { n: 8, rows: 5 });
  const cr = R.bone(base, [-0.55, 1.38, 0.35], { surf: S.HAZARD, axis: [0, 1, 0], idle: 0.6, rate: 0.35 });
  rod(M(cr), [-0.55, 1.38, 0.35], [-0.55, 2.2, 0.35], 0.06, 0);
  rod(M(cr), [-0.55, 2.1, 0.2], [-0.55, 2.35, 1.4], 0.045, 0);
  const hook = R.bone(cr, [-0.55, 2.3, 1.3], { surf: S.DARK, axis: [1, 0, 0], idle: 0.15, rate: 1.1 });
  R.tube(hook, [[-0.55, 2.3, 1.3], [-0.55, 1.6, 1.3]], [0.01, 0.01], { sides: 4, smooth: 1 });
  R.tube(hook, [[-0.55, 1.6, 1.3], [-0.55, 1.5, 1.36], [-0.55, 1.52, 1.42]], [0.025, 0.02, 0.006], { sides: 6 });
  return R;
}

// the solaris relay: a spire of six sides, sun-panels round its foot, an eye of light turning in a ring above it
function relay() {
  const R = new Rig(), M = (b) => on(R, b);
  const base = R.bone(-1, [0, 0, 0], { surf: S.ALLOY });
  turned(M(base), [0, -0.1, 0], [[0, 0], [1.0, 0], [0.95, 0.3], [0.62, 0.55], [0.34, 2.1], [0.46, 2.5], [0.3, 2.7], [0, 2.72]], 0, { sides: 6, flat: true, phase: 0 });
  const gl = R.bone(base, [0, 0, 0], { surf: S.GLOW });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; R.tube(gl, [[cos(a) * 0.63, 0.47, sin(a) * 0.63], [cos(a) * 0.35, 2.0, sin(a) * 0.35]], [0.018, 0.012], { sides: 4, smooth: 1 }); }
  const pn = R.bone(base, [0, 0, 0], { surf: S.GLASS }), fr = R.bone(base, [0, 0, 0], { surf: S.DARK });
  for (let k = 0; k < 6; k++) { const a = ((k + 0.5) / 6) * TAU, c = [cos(a) * 1.4, 0.45, sin(a) * 1.4]; block(M(pn), c, [0.34, 0.015, 0.3], 0, { bev: 0.008, yaw: PI / 2 - a, tilt: -0.45 }); rod(M(fr), [cos(a) * 1.4, 0, sin(a) * 1.4], c, 0.035, 0); }
  const ec = [0, 3.25, 0];
  gem(M(R.bone(base, ec, { surf: S.GLOW, axis: [0, 1, 0], rate: 1.2, mode: SPIN })), ec, 0.2, 0.3, 0, { sides: 6 });
  turned(M(R.bone(base, ec, { surf: S.MIRROR, axis: unit([1, 0, 0.3]), rate: 0.9, mode: SPIN })), ec, [[0.45, -0.03], [0.49, 0], [0.45, 0.03], [0.41, 0], [0.45, -0.03]], 0, { sides: 28 });
  const orb = R.bone(base, ec, { surf: S.MIRROR, axis: [0, 1, 0], rate: -0.7, mode: SPIN });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; gem(M(orb), [cos(a) * 0.8, ec[1] - 0.1, sin(a) * 0.8], 0.06, 0.15, 0, { sides: 4 }); }
  return R;
}

// the insects' hive: a ribbed dome of chitin, dark mouths in it, eggs glowing round its foot
function hive() {
  const R = new Rig(), M = (b) => on(R, b);
  const base = R.bone(-1, [0, 0, 0], { surf: S.CHITIN }), prof = [[1.35, 0], [1.25, 0.6], [1.0, 1.2], [0.62, 1.75], [0.25, 2.15], [0, 2.25]];
  turned(M(base), [0, -0.1, 0], [[0, 0], ...prof], 0, { sides: 20, smooth: true });
  const rib = R.bone(base, [0, 0, 0], { surf: S.SHELL }), dk = R.bone(base, [0, 0, 0], { surf: S.DARK });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; R.tube(rib, prof.slice(0, 5).map(([rr, y]) => [cos(a) * rr * 1.04, y - 0.1, sin(a) * rr * 1.04]), [0.1, 0.09, 0.08, 0.06, 0.03], { sides: 7 }); }
  for (const [a, y, rr] of [[0.3, 0.35, 1.3], [2.4, 0.5, 1.27], [4.3, 1.2, 1.0]]) { const d = [cos(a), 0, sin(a)]; R.ell(dk, [d[0] * rr, y, d[2] * rr], [0.3, 0.24, 0.07], { n: 14, rows: 7, u: [-d[2], 0, d[0]], v: [0, 1, 0], w: d }); }
  for (let k = 0; k < 11; k++) { const a = k * 2.1 + 0.4, rr = 1.45 + 0.15 * (k % 3), y = 0.18 + 0.12 * (k % 2); const eb = R.bone(base, [cos(a) * rr, 0, sin(a) * rr], { surf: S.GLOW, axis: [1, 0, 0], idle: 0.06, rate: 1.5 + k * 0.2, ph: k }); R.ell(eb, [cos(a) * rr, y, sin(a) * rr], [0.15, 0.2, 0.15], { n: 10, rows: 7 }); }
  const top = R.bone(base, [0, 2.2, 0], { surf: S.GLOW }); R.ell(top, [0, 2.2, 0], [0.24, 0.18, 0.24], { n: 12, rows: 7 });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; R.tube(rib, [[cos(a) * 0.2, 2.1, sin(a) * 0.2], [cos(a) * 0.32, 2.45, sin(a) * 0.32]], [0.04, 0.002], { sides: 5, smooth: 1 }); }
  return R;
}

// ---------------------------------------------------------------- the dogs: the timber wolf and the ash-hound
function canine(o) {
  const R = new Rig(), L = o.leg, W = o.lean, H = 0.69 * L; // leg length, girth, height of the back
  const body = R.bone(-1, [0, H, 0], { idle: 0.015, rate: 1.6 });
  R.loft(body, [[0.62, H + 0.03, 0.05 * W, 0.06], [0.54, H - 0.01, 0.15 * W, 0.2], [0.38, H - 0.01, 0.17 * W, 0.23], [0.18, H + 0.01, 0.15 * W, 0.19],
    [0, H + 0.04, 0.125 * W, 0.15 * (o.tuck ?? 1)], [-0.2, H + 0.03, 0.14 * W, 0.16], [-0.36, H + 0.02, 0.15 * W, 0.17], [-0.48, H, 0.11 * W, 0.13], [-0.55, H, 0.04, 0.05]]);
  if (o.spines) { const sp = R.bone(body, [0, H, 0], { surf: S.SPINE }); for (let k = 0; k < 9; k++) { const z = 0.48 - k * 0.11, y = H + (k < 3 ? 0.2 : 0.15) - k * 0.004; R.tube(sp, [[0, y - 0.03, z], [0, y + 0.08 - k * 0.004, z - 0.06], [0, y + 0.15 - k * 0.008, z - 0.13]], [0.035, 0.018, 0.002], { sides: 5, smooth: 2 }); } }
  const neck = R.bone(body, [0, H + 0.1, 0.47], { idle: 0.04, rate: 1.3, atk: 0.55 });
  R.tube(neck, [[0, H + 0.08, 0.44], [0, H + 0.17, 0.58], [0, H + 0.24, 0.68]], [0.14 * W, 0.115 * W, 0.1]);
  if (o.mane) R.ell(neck, [0, H + 0.14, 0.5], [0.2, 0.21, 0.19], { n: 14, rows: 9 });
  const hy = H + 0.25, sn = o.snout, head = R.bone(neck, [0, hy, 0.68], { atk: -0.35, idle: 0.05, rate: 0.7, ph: 1 });
  R.ell(head, [0, hy + 0.02, 0.76], [0.105 * W, 0.1, 0.12], { n: 14, rows: 9 });
  R.tube(head, [[0, hy + 0.01, 0.8], [0, hy - 0.01, 0.82 + 0.1 * sn], [0, hy - 0.035, 0.82 + 0.18 * sn]], [0.065, 0.05, 0.034], { sides: 10 });
  R.ell(R.bone(head, [0, hy, 0.8], { surf: S.DARK }), [0, hy - 0.03, 0.825 + 0.18 * sn], [0.026, 0.021, 0.02], { n: 8, rows: 5 });
  const jaw = R.bone(head, [0, hy - 0.03, 0.8], { atk: 0.75, mode: 1 });
  R.tube(jaw, [[0, hy - 0.05, 0.79], [0, hy - 0.07, 0.82 + 0.15 * sn]], [0.045, 0.026], { sides: 8, smooth: 1 });
  const tooth = R.bone(head, [0, hy, 0.8], { surf: S.IVORY }), tooth2 = R.bone(jaw, [0, hy - 0.03, 0.8], { surf: S.IVORY }), eyes = R.bone(head, [0, hy, 0.8], { surf: S.EYE });
  const ears = R.bone(head, [0, hy + 0.08, 0.73], { idle: 0.08, rate: 2.3, surf: o.socks ? S.DARK : undefined }), ruff = o.fox ? R.bone(head, [0, hy, 0.76], { surf: S.IVORY }) : -1;
  const mask = o.mask ? R.bone(head, [0, hy, 0.8], { surf: S.DARK }) : -1;
  if (o.fox && !o.mask) { const bib = R.bone(neck, [0, H + 0.1, 0.5], { surf: S.IVORY }); R.tube(bib, [[0, H + 0.13, 0.7], [0, H + 0.03, 0.61], [0, H - 0.09, 0.52]], [0.055, 0.085 * W, 0.05], { sides: 9 }); }
  R.sides(() => {
    R.tube(tooth, [[0.022, hy - 0.04, 0.8 + 0.16 * sn], [0.022, hy - 0.075, 0.81 + 0.16 * sn]], [0.009, 0.001], { sides: 5, smooth: 1 });
    R.tube(tooth2, [[0.02, hy - 0.06, 0.79 + 0.14 * sn], [0.02, hy - 0.03, 0.8 + 0.14 * sn]], [0.008, 0.001], { sides: 5, smooth: 1 });
    R.ell(eyes, o.mask ? [0.072, hy + 0.038, 0.878] : [0.05, hy + 0.035, 0.85], [0.016, 0.014, 0.012], { n: 8, rows: 5 });
    if (o.mask) { // black across the eyes, white above it and all round the snout
      R.ell(mask, [0.066, hy + 0.03, 0.81], [0.066, 0.036, 0.075], { n: 11, rows: 7 }); R.ell(ruff, [0.06, hy + 0.078, 0.8], [0.058, 0.03, 0.062], { n: 10, rows: 6 });
      R.ell(ruff, [0.03, hy - 0.022, 0.865], [0.048, 0.034, 0.075], { n: 10, rows: 6 }); R.ell(ruff, [0.1, hy - 0.035, 0.765], [0.05, 0.055, 0.065], { n: 9, rows: 6 });
    }
    if (o.fox) { // broad ears, dark behind, and white cheeks
      const w = o.fox, h = 0.17 * o.ear; R.tube(ears, [[0.062, hy + 0.06, 0.735], [0.075, hy + 0.06 + h * 0.4, 0.725], [0.088, hy + 0.06 + h * 0.75, 0.715], [0.096, hy + 0.06 + h, 0.71]], [0.05 * w, 0.052 * w, 0.032 * w, 0.002], { sides: 8, smooth: 2, flat: 0.32 });
      R.ell(ruff, [0.055, hy - 0.035, 0.775], [0.052, 0.05, 0.075], { n: 9, rows: 6 });
    } else R.tube(ears, [[0.055, hy + 0.07, 0.74], [0.065, hy + 0.14, 0.72 - 0.04 * o.earBack], [0.07, hy + 0.19 * o.ear, 0.7 - 0.09 * o.earBack]], [0.04, 0.025, 0.002], { sides: 4, smooth: 2, flat: 0.45 });
  });
  const tail = R.bone(body, [0, H, -0.53], { axis: [0, 1, 0], idle: 0.28, rate: 3.6, sw: 0.12 });
  if (o.rings) { // a raccoon's: thick and blunt, banded
    const P = [[0, H, -0.5], [0, H - 0.03, -0.68], [0, H - 0.1, -0.9], [0, H - 0.17, -1.1]], at = (t) => { const u = min(2.999, t * 3), i = floor(u); return lerp(P[i], P[i + 1], u - i); }, r = (t) => 0.055 + 0.05 * sin(min(1, t * 1.5) * PI * 0.62), dark = R.bone(tail, [0, H, -0.6], { surf: S.DARK });
    R.tube(tail, P, [0.05, 0.095, 0.095, 0.05], { sides: 9 }); for (const t of [0.24, 0.44, 0.64, 0.86]) { const e = t > 0.8 ? 0.15 : 0.085; R.tube(dark, [at(t), at(t + e / 2), at(t + e)], t > 0.8 ? [0.088, 0.075, 0.006] : [r(t) - 0.004, r(t) + 0.007, r(t + e) - 0.004], { sides: 9, smooth: 1 }); }
  } else if (o.brush) { // a fox's: thick, held out behind, white at the end
    R.tube(tail, [[0, H, -0.5], [0, H - 0.05, -0.7], [0, H - 0.13, -0.95], [0, H - 0.17, -1.14]], [0.04, 0.1, 0.13, 0.085], { sides: 9 });
    R.tube(R.bone(tail, [0, H - 0.17, -1.12], { surf: S.IVORY }), [[0, H - 0.165, -1.11], [0, H - 0.18, -1.22], [0, H - 0.18, -1.34]], [0.087, 0.06, 0.004], { sides: 9 });
  } else if (o.whip) R.tube(tail, [[0, H, -0.52], [0, H - 0.02, -0.72], [0, H - 0.12, -0.92], [0, H - 0.28, -1.05]], [0.035, 0.026, 0.016, 0.004], { sides: 6 });
  else R.tube(tail, [[0, H, -0.52], [0, H - 0.1, -0.72], [0, H - 0.25, -0.88], [0, H - 0.36, -0.95]], [0.045, 0.085, 0.07, 0.02], { sides: 9 });
  // the legs, a trot: each foot with the one across from it
  R.sides((s) => {
    for (const [z0, hind, ph] of [[0.4, false, s > 0 ? 0 : PI], [-0.36, true, s > 0 ? PI : 0]]) {
      const x = (hind ? 0.12 : 0.11) * W, top = H + 0.04, knee = hind ? 0.44 * L : 0.45 * L, hock = 0.15 * L;
      const up = R.bone(body, [x, top - 0.02, z0], { ph, sw: 0.42, atk: hind ? 0 : -0.45 });
      const zk = hind ? z0 + 0.1 : z0 + 0.02, zh = hind ? z0 - 0.06 : z0 + 0.04;
      R.tube(up, [[x, top + 0.04, z0 - 0.02], [x, (top + knee) / 2, (z0 + zk) / 2 + (hind ? 0.03 : 0)], [x, knee, zk]], hind ? [0.1 * W, 0.085 * W, 0.055] : [0.08 * W, 0.065, 0.05], { sides: 9 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.75 : 0.85, bias: 0, surf: o.socks ? S.DARK : undefined });
      R.ell(low, [x, knee, zk], [0.05, 0.05, 0.05], { n: 8, rows: 5 });
      R.tube(low, [[x, knee, zk], [x, hock, zh]], [0.045, 0.032], { sides: 8, smooth: 1 });
      const foot = R.bone(low, [x, hock, zh], { ph, lift: hind ? 0.6 : 0.5 });
      R.tube(foot, [[x, hock, zh], [x, 0.04, zh + 0.03]], [0.031, 0.028], { sides: 8, smooth: 1 });
      R.ell(foot, [x, 0.03, zh + 0.055], [0.042, 0.03, 0.058], { n: 9, rows: 5 });
    }
  });
  return R;
}

// ---------------------------------------------------------------- the moss-stag: a red deer under a mantle of moss, its antlers hung with lichen
function stag() {
  const R = new Rig(), H = 1.06;
  const body = R.bone(-1, [0, H, 0], { idle: 0.012, rate: 1.4 });
  R.loft(body, [[0.62, H + 0.04, 0.06, 0.08], [0.54, H, 0.17, 0.22], [0.36, H, 0.19, 0.25], [0.12, H + 0.02, 0.18, 0.22], [-0.14, H + 0.04, 0.17, 0.2], [-0.38, H + 0.04, 0.18, 0.21], [-0.55, H + 0.02, 0.13, 0.15], [-0.62, H + 0.02, 0.04, 0.05]]);
  const moss = R.bone(body, [0, H, 0], { surf: S.MOSS });
  for (let k = 0; k < 11; k++) { const z = 0.5 - k * 0.1, a = (k * 2.39) % 1.4 - 0.7; R.ell(moss, [0.11 * a, H + 0.2 + 0.03 * cos(k), z], [0.13, 0.07, 0.12], { n: 9, rows: 5 }); }
  const neck = R.bone(body, [0, H + 0.12, 0.5], { idle: 0.04, rate: 1.1, atk: 0.85 });
  R.tube(neck, [[0, H + 0.08, 0.46], [0, H + 0.3, 0.62], [0, H + 0.48, 0.76]], [0.15, 0.11, 0.085], { sides: 11 });
  R.ell(R.bone(neck, [0, H + 0.2, 0.55], { surf: S.MOSS }), [0, H + 0.22, 0.6], [0.16, 0.18, 0.15], { n: 11, rows: 7 });
  const hy = H + 0.52, head = R.bone(neck, [0, hy, 0.78], { atk: 0.25, idle: 0.06, rate: 0.6, ph: 2 });
  R.ell(head, [0, hy + 0.02, 0.84], [0.085, 0.09, 0.11], { n: 13, rows: 8 });
  R.tube(head, [[0, hy, 0.88], [0, hy - 0.05, 1.02], [0, hy - 0.08, 1.1]], [0.07, 0.05, 0.035], { sides: 10 });
  R.ell(R.bone(head, [0, hy, 0.9], { surf: S.DARK }), [0, hy - 0.075, 1.11], [0.03, 0.025, 0.022], { n: 8, rows: 5 });
  const eyes = R.bone(head, [0, hy, 0.9], { surf: S.EYE }), ears = R.bone(head, [0, hy + 0.06, 0.82], { idle: 0.12, rate: 1.9 }), ant = R.bone(head, [0, hy + 0.08, 0.82], { surf: S.ANTLER }), lich = R.bone(head, [0, hy + 0.1, 0.8], { surf: S.MOSS });
  R.sides(() => {
    R.ell(eyes, [0.065, hy + 0.04, 0.9], [0.02, 0.018, 0.016], { n: 8, rows: 5 });
    R.tube(ears, [[0.06, hy + 0.06, 0.8], [0.15, hy + 0.12, 0.77], [0.21, hy + 0.15, 0.76]], [0.03, 0.035, 0.003], { sides: 5, flat: 0.4 });
    // main beam, curving up, out and back, with its tines
    const beam = [[0.045, hy + 0.09, 0.82], [0.14, hy + 0.3, 0.8], [0.24, hy + 0.55, 0.72], [0.3, hy + 0.78, 0.62], [0.27, hy + 0.98, 0.5]];
    R.tube(ant, beam, [0.03, 0.026, 0.021, 0.016, 0.006], { sides: 7 });
    for (const [k, d, l] of [[0.6, [0.05, 0.15, 1], 0.22], [1.6, [0.1, 0.35, 0.8], 0.24], [2.5, [0.05, 0.6, 0.6], 0.2], [3.3, [-0.2, 0.6, 0.5], 0.17], [3.6, [0.4, 0.5, -0.3], 0.14]]) {
      const p = curve(beam, 41)[Math.round((k / 4) * 40)], e = add(p, mul(unit(d), l)), m = add(lerp(p, e, 0.55), [0, 0.03, 0]);
      R.tube(ant, [p, m, e], [0.016, 0.011, 0.003], { sides: 6 });
    }
    for (const [k, l] of [[1, 0.2], [2.2, 0.16], [3, 0.12]]) { const p = curve(beam, 41)[Math.round((k / 4) * 40)]; R.tube(lich, [add(p, [0.01, 0, 0]), add(p, [0.03, -l * 0.6, -0.02]), add(p, [0.02, -l, -0.03])], [0.022, 0.016, 0.004], { sides: 5 }); }
  });
  R.tube(R.bone(body, [0, H + 0.1, -0.6], { surf: S.BELLY, axis: [0, 1, 0], idle: 0.3, rate: 2.5 }), [[0, H + 0.12, -0.6], [0, H + 0.08, -0.68], [0, H - 0.02, -0.72]], [0.05, 0.045, 0.01], { sides: 7 });
  R.sides((s) => {
    for (const [z0, hind, ph] of [[0.42, false, s > 0 ? 0 : PI], [-0.4, true, s > 0 ? PI : 0]]) {
      const x = 0.12, top = H + 0.04, knee = hind ? 0.68 : 0.62, zk = hind ? z0 + 0.14 : z0 + 0.03, hock = hind ? 0.44 : 0.3, zh = hind ? z0 - 0.12 : z0 + 0.04;
      const up = R.bone(body, [x, top, z0], { ph, sw: 0.36, atk: hind ? 0 : -0.3 });
      R.tube(up, [[x, top + 0.06, z0 - 0.02], [x, (top + knee) / 2, (z0 + zk) / 2 + (hind ? 0.05 : 0)], [x, knee, zk]], hind ? [0.11, 0.09, 0.05] : [0.085, 0.07, 0.045], { sides: 9 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.7 : 0.9 });
      R.ell(low, [x, knee, zk], [0.045, 0.045, 0.045], { n: 8, rows: 5 });
      R.tube(low, [[x, knee, zk], [x, hock, zh]], [0.038, 0.03], { sides: 8, smooth: 1 });
      const foot = R.bone(low, [x, hock, zh], { ph, lift: 0.5 });
      R.tube(foot, [[x, hock, zh], [x, 0.07, zh + 0.02]], [0.03, 0.026], { sides: 8, smooth: 1 });
      R.ell(R.bone(foot, [x, 0.07, zh], { surf: S.DARK }), [x, 0.04, zh + 0.035], [0.034, 0.04, 0.045], { n: 8, rows: 5 });
    }
  });
  return R;
}

// ---------------------------------------------------------------- the scrap-hulk: a boar the size of a bull, with plates of iron riveted on
function hulk() {
  const R = new Rig(), H = 0.92;
  const body = R.bone(-1, [0, H, 0], { idle: 0.012, rate: 1.1 });
  R.loft(body, [[0.78, H + 0.08, 0.08, 0.1], [0.66, H + 0.12, 0.3, 0.38], [0.4, H + 0.14, 0.36, 0.44], [0.1, H + 0.06, 0.33, 0.36], [-0.25, H + 0.02, 0.3, 0.3], [-0.55, H, 0.27, 0.28], [-0.72, H, 0.15, 0.17], [-0.78, H, 0.05, 0.06]], { ex: 0.8 });
  const mane = R.bone(body, [0, H, 0], { surf: S.MANE });
  for (let k = 0; k < 12; k++) { const z = 0.72 - k * 0.07; R.tube(mane, [[0, H + 0.4 - k * 0.012, z], [0, H + 0.56 - k * 0.016, z - 0.05], [0, H + 0.6 - k * 0.02, z - 0.12]], [0.06, 0.035, 0.004], { sides: 5, smooth: 2, flat: 0.5 }); }
  const plate = R.bone(body, [0, H, 0], { surf: S.PLATE });
  for (const [z, w, y] of [[0.3, 0.37, H + 0.52], [0.02, 0.35, H + 0.37], [-0.28, 0.32, H + 0.3], [-0.55, 0.29, H + 0.25]]) {
    for (let k = 0; k < 5; k++) { const a = (k / 4 - 0.5) * 2.3, c = [sin(a) * w * 0.98, y - 0.33 + cos(a) * 0.35, z]; R.ell(plate, c, [0.16, 0.03, 0.15], { n: 8, rows: 4, u: [cos(a), -sin(a), 0], v: [sin(a), cos(a), 0], w: [0, 0, 1] }); }
  }
  const neck = R.bone(body, [0, H + 0.1, 0.7], { atk: -0.55, idle: 0.03, rate: 1 });
  R.tube(neck, [[0, H + 0.08, 0.64], [0, H + 0.0, 0.84]], [0.27, 0.22], { sides: 12, smooth: 1 });
  const hy = H - 0.06, head = R.bone(neck, [0, hy, 0.86], { atk: 0.2, idle: 0.05, rate: 0.8, ph: 1 });
  R.ell(head, [0, hy + 0.02, 0.95], [0.19, 0.2, 0.2], { n: 13, rows: 8 });
  R.tube(head, [[0, hy, 1.0], [0, hy - 0.08, 1.2], [0, hy - 0.12, 1.32]], [0.15, 0.12, 0.1], { sides: 11 });
  R.ell(R.bone(head, [0, hy, 1], { surf: S.DARK }), [0, hy - 0.12, 1.34], [0.1, 0.085, 0.035], { n: 10, rows: 6 });
  R.ell(R.bone(head, [0, hy, 1], { surf: S.PLATE }), [0, hy + 0.16, 0.98], [0.2, 0.05, 0.2], { n: 10, rows: 5, u: [1, 0, 0], v: [0, 0.9, 0.44], w: [0, -0.44, 0.9] });
  const eyes = R.bone(head, [0, hy, 1], { surf: S.GLOW }), tusk = R.bone(head, [0, hy, 1], { surf: S.IVORY }), jaw = R.bone(head, [0, hy - 0.1, 0.98], { atk: 0.4, mode: 1 });
  R.tube(jaw, [[0, hy - 0.12, 0.96], [0, hy - 0.18, 1.22]], [0.11, 0.07], { sides: 9, smooth: 1 });
  R.sides(() => {
    R.ell(eyes, [0.13, hy + 0.07, 1.06], [0.025, 0.02, 0.02], { n: 8, rows: 5 });
    R.tube(tusk, [[0.08, hy - 0.14, 1.2], [0.16, hy - 0.1, 1.3], [0.2, hy + 0.04, 1.34], [0.17, hy + 0.14, 1.3]], [0.04, 0.032, 0.02, 0.003], { sides: 7 });
    R.tube(R.bone(head, [0.14, hy + 0.15, 0.92], { idle: 0.1, rate: 1.7 }), [[0.13, hy + 0.15, 0.92], [0.22, hy + 0.24, 0.9], [0.27, hy + 0.27, 0.86]], [0.05, 0.04, 0.003], { sides: 5, flat: 0.4 });
  });
  R.tube(R.bone(body, [0, H + 0.05, -0.76], { axis: [0, 1, 0], idle: 0.35, rate: 3 }), [[0, H + 0.05, -0.76], [0, H - 0.08, -0.86], [0, H - 0.22, -0.88]], [0.03, 0.022, 0.006], { sides: 6 });
  R.sides((s) => {
    for (const [z0, hind, ph] of [[0.5, false, s > 0 ? 0 : PI], [-0.5, true, s > 0 ? PI : 0]]) {
      const x = 0.24, top = H, knee = 0.42, zk = hind ? z0 + 0.08 : z0 + 0.02;
      const up = R.bone(body, [x, top, z0], { ph, sw: 0.32, atk: hind ? 0 : -0.2 });
      R.tube(up, [[x, top + 0.1, z0 - 0.02], [x + 0.02, (top + knee) / 2, (z0 + zk) / 2], [x, knee, zk]], [0.17, 0.14, 0.1], { sides: 10 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.6 : 0.7 });
      R.ell(low, [x, knee, zk], [0.1, 0.1, 0.1], { n: 9, rows: 6 });
      R.tube(low, [[x, knee, zk], [x, 0.1, zk + 0.02]], [0.09, 0.075], { sides: 9, smooth: 1 });
      R.ell(R.bone(low, [x, 0.1, zk], { surf: S.DARK }), [x, 0.06, zk + 0.05], [0.085, 0.06, 0.1], { n: 9, rows: 5 });
    }
  });
  return R;
}

// ---------------------------------------------------------------- six and eight legs. A leg: [hip x, y, z, heading (radians from +x towards +z), phase], and its shape
function legs(R, body, L, o) {
  R.sides((s) => {
    for (const [x, y, z, a, ph] of L) {
      const d = [cos(a), 0, sin(a)], lift = cross(d, [0, 1, 0]).map((v) => -v), at = (r, h) => [x + d[0] * r, h, z + d[2] * r], P = (s > 0 ? ph : ph + PI);
      const k0 = at(o.coxa, y + 0.01), k1 = at(o.reach * 0.5, o.knee), k2 = at(o.reach * 0.86, o.ankle ?? o.knee * 0.35), k3 = at(o.reach, 0.005);
      const front = z > o.front;
      const hip = R.bone(body, [x, y, z], { axis: [0, 1, 0], ph: P, sw: o.sw, idle: o.idle ?? 0, rate: 2.2, atk: front ? o.atkYaw ?? 0 : 0 });
      R.ell(hip, [x + d[0] * o.coxa * 0.5, y, z + d[2] * o.coxa * 0.5], [o.coxa * 0.6, o.r[0], o.r[0]], { n: 8, rows: 5, u: d, v: [0, 1, 0], w: [-d[2], 0, d[0]] });
      const fem = R.bone(hip, k0, { axis: lift, ph: P, lift: o.lift, atk: front ? o.atkLift ?? 0 : 0, idle: o.dangle ?? 0, rate: 2.6 });
      R.tube(fem, [k0, lerp(k0, k1, 0.5).map((v, i) => v + (i === 1 ? 0.02 : 0)), k1], [o.r[0], o.r[1] * 1.08, o.r[1]], { sides: 7, smooth: 2 });
      const tib = R.bone(fem, k1, { axis: lift, ph: P, lift: -o.lift * 0.5, atk: front ? -(o.atkLift ?? 0) * 0.5 : 0 });
      R.ell(tib, k1, [o.r[1] * 1.15, o.r[1] * 1.15, o.r[1] * 1.15], { n: 7, rows: 4 });
      R.tube(tib, [k1, k2], [o.r[1], o.r[2]], { sides: 7, smooth: 1 });
      R.tube(R.bone(tib, k2, { surf: o.tip ?? R.B[body].surf }), [k2, k3], [o.r[2], o.r[2] * 0.4], { sides: 6, smooth: 1 });
      if (o.spur) for (const t of [0.35, 0.7]) { const p = lerp(k1, k2, t); R.tube(tib, [p, add(p, [d[0] * 0.05, 0.05, d[2] * 0.05])], [o.r[2] * 0.5, 0.001], { sides: 4, smooth: 1 }); }
    }
  });
}

// beetles: the acid beetle, and the horned scarab with its great horn
function beetle(horned) {
  const R = new Rig(), k = horned ? 1.15 : 1;
  const body = R.bone(-1, [0, 0.4, 0], { surf: S.CHITIN, idle: 0.01, rate: 2 });
  R.ell(body, [0, 0.33, -0.08], [0.3 * k, 0.15, 0.5], { n: 16, rows: 9 });
  const shell = R.bone(body, [0, 0.55, 0.28], { surf: S.SHELL, idle: 0.015, rate: 3 });
  R.ell(shell, [0, 0.42, -0.14], [0.37 * k, 0.26 * k, 0.53], { n: 18, rows: 11 });
  R.ell(shell, [0, 0.42, 0.36], [0.29 * k, 0.19 * k, 0.17], { n: 16, rows: 9 });
  const head = R.bone(body, [0, 0.4, 0.48], { surf: S.CHITIN, atk: horned ? -0.7 : 0.25, idle: 0.05, rate: 1.4 });
  R.ell(head, [0, 0.37, 0.57], [0.17 * k, 0.13, 0.12], { n: 13, rows: 8 });
  if (horned) {
    R.tube(R.bone(head, [0, 0.4, 0.6], { surf: S.SHELL }), [[0, 0.38, 0.62], [0, 0.5, 0.8], [0, 0.72, 0.92], [0, 0.88, 0.86]], [0.08, 0.06, 0.035, 0.005], { sides: 9 });
    R.tube(shell, [[0, 0.56, 0.38], [0, 0.68, 0.55], [0, 0.72, 0.68]], [0.07, 0.045, 0.005], { sides: 8 });
  }
  const eyes = R.bone(head, [0, 0.4, 0.6], { surf: S.EYE });
  R.sides(() => {
    R.ell(eyes, [0.13 * k, 0.41, 0.61], [0.045, 0.045, 0.04], { n: 9, rows: 6 });
    const mand = R.bone(head, [0.06, 0.33, 0.64], { surf: S.DARK, axis: [0, 1, 0], atk: 0.55, mode: 1, idle: 0.1, rate: 5 });
    R.tube(mand, [[0.06, 0.33, 0.64], [0.12, 0.32, 0.76], [0.04, 0.31, 0.86]], [0.035, 0.026, 0.004], { sides: 6, flat: 0.6 });
    const ant = R.bone(head, [0.08, 0.43, 0.65], { idle: 0.22, rate: 2.7, ph: 0.8 });
    R.tube(ant, [[0.08, 0.43, 0.65], [0.16, 0.55, 0.76], [0.25, 0.6, 0.86]], [0.014, 0.01, 0.008], { sides: 5 });
    R.ell(ant, [0.26, 0.61, 0.88], [0.025, 0.025, 0.04], { n: 7, rows: 4 });
  });
  legs(R, body, [[0.17 * k, 0.29, 0.3, 0.6, 0], [0.19 * k, 0.28, 0.08, -0.05, PI], [0.18 * k, 0.28, -0.14, -0.6, 0]],
    { coxa: 0.1, reach: 0.66 * k, knee: 0.5, ankle: 0.15, r: [0.05, 0.035, 0.022], sw: 0.34, lift: 0.45, front: 0.2, spur: true });
  return R;
}

// the swarm wasp: it hovers, its wings a blur, and curls its sting forward to shoot
function wasp() {
  const R = new Rig(), Y = 0.5;
  const body = R.bone(-1, [0, Y, 0.2], { idle: 0.04, rate: 3 });
  R.ell(body, [0, Y + 0.05, 0.24], [0.15, 0.15, 0.2], { n: 14, rows: 9 });
  R.tube(body, [[0, Y + 0.02, 0.06], [0, Y + 0.01, -0.04]], [0.035, 0.03], { sides: 7, smooth: 1 });
  const abd = R.bone(body, [0, Y, -0.02], { atk: -0.95, idle: 0.07, rate: 4.2 });
  R.ell(abd, [0, Y - 0.06, -0.36], [0.16, 0.15, 0.34], { n: 16, rows: 10, v: [0, 0.97, 0.24], w: [0, -0.24, 0.97] });
  R.tube(R.bone(abd, [0, Y - 0.14, -0.68], { surf: S.DARK }), [[0, Y - 0.13, -0.66], [0, Y - 0.16, -0.76], [0, Y - 0.19, -0.86]], [0.028, 0.012, 0.001], { sides: 6 });
  const head = R.bone(body, [0, Y + 0.06, 0.42], { idle: 0.06, rate: 2.1, atk: 0.2 });
  R.ell(head, [0, Y + 0.05, 0.5], [0.13, 0.12, 0.09], { n: 13, rows: 8 });
  const eyes = R.bone(head, [0, Y, 0.5], { surf: S.EYE });
  R.sides(() => {
    R.ell(eyes, [0.085, Y + 0.08, 0.52], [0.05, 0.08, 0.05], { n: 9, rows: 6 });
    R.tube(R.bone(head, [0.04, Y - 0.03, 0.56], { surf: S.DARK, axis: [0, 1, 0], atk: 0.4, mode: 1, idle: 0.15, rate: 6 }), [[0.04, Y - 0.03, 0.56], [0.06, Y - 0.07, 0.62], [0.01, Y - 0.08, 0.66]], [0.02, 0.015, 0.003], { sides: 5 });
    R.tube(R.bone(head, [0.04, Y + 0.12, 0.56], { surf: S.DARK, idle: 0.2, rate: 2.4 }), [[0.04, Y + 0.12, 0.56], [0.1, Y + 0.26, 0.64], [0.14, Y + 0.3, 0.76], [0.13, Y + 0.28, 0.86]], [0.012, 0.01, 0.009, 0.007], { sides: 5 });
    // the wings: fore and hind, veined, beating
    for (const [z, span, back, w, ph] of [[0.3, 0.78, 0.32, 0.17, 0], [0.18, 0.55, 0.24, 0.12, 0.6]]) {
      const wing = R.bone(body, [0.08, Y + 0.17, z], { surf: S.WING, axis: [0, 0, 1], idle: 0.85, rate: 62, bias: 0.25, ph });
      const out = Array.from({ length: 14 }, (_, i) => { const t = (i / 13) * PI; return [0.02 + span * (0.5 - 0.5 * cos(t)), -w * sin(t) * (1 - 0.35 * (0.5 - 0.5 * cos(t))) - back * (0.5 - 0.5 * cos(t)) * 0.6]; });
      R.sheet(wing, [0.08, Y + 0.17, z], [...out, [0.02, 0.01]], [1, 0, 0], [0, -0.08, 1]);
    }
  });
  legs(R, body, [[0.08, Y - 0.06, 0.34, 0.5, 0], [0.09, Y - 0.06, 0.24, 0, 2], [0.08, Y - 0.06, 0.14, -0.6, 4]],
    { coxa: 0.06, reach: 0.34, knee: Y - 0.2, ankle: Y - 0.4, r: [0.025, 0.018, 0.012], sw: 0, lift: 0, idle: 0.12, dangle: 0.15, front: 0.3 });
  return R;
}

// the dread scorpion: pincers out before it, its tail arched over its back
function scorpion() {
  const R = new Rig();
  const body = R.bone(-1, [0, 0.3, 0], { surf: S.SHELL, idle: 0.01, rate: 1.8 });
  R.ell(body, [0, 0.3, 0.26], [0.26, 0.11, 0.28], { n: 16, rows: 9 });
  for (let k = 0; k < 6; k++) { const z = 0.02 - k * 0.12, w = 0.28 - k * 0.022; R.ell(body, [0, 0.3 - k * 0.004, z], [w, 0.1, 0.09], { n: 14, rows: 7 }); }
  const under = R.bone(body, [0, 0.25, 0], { surf: S.CHITIN });
  R.ell(under, [0, 0.24, -0.15], [0.22, 0.06, 0.55], { n: 14, rows: 7 });
  const eyes = R.bone(body, [0, 0.4, 0.3], { surf: S.EYE });
  R.sides(() => { R.ell(eyes, [0.035, 0.41, 0.32], [0.025, 0.02, 0.025], { n: 8, rows: 5 }); for (let k = 0; k < 3; k++) R.ell(eyes, [0.2, 0.36, 0.44 - k * 0.025], [0.012, 0.01, 0.012], { n: 6, rows: 4 }); });
  // the tail: five joints and the sting
  let prev = body, p = [0, 0.32, -0.66];
  const dirs = [[0, 0.5, -0.86], [0, 0.94, -0.34], [0, 0.94, 0.34], [0, 0.5, 0.86], [0, -0.1, 1]];
  dirs.forEach((d, k) => {
    const b = R.bone(prev, p, { idle: 0.07, rate: 1.7, ph: k * 0.6, atk: k ? 0.42 : 0.15, surf: S.SHELL }), e = add(p, mul(d, 0.17 - k * 0.006)), r = 0.085 - k * 0.008;
    R.ell(b, lerp(p, e, 0.5), [r, r, 0.1], { n: 10, rows: 6, u: [1, 0, 0], v: unit(cross(d, [1, 0, 0])), w: d });
    prev = b; p = e;
  });
  const sting = R.bone(prev, p, { surf: S.SHELL, atk: 0.3, idle: 0.05, rate: 2.3 });
  R.ell(sting, add(p, [0, -0.02, 0.06]), [0.075, 0.07, 0.1], { n: 10, rows: 6 });
  R.tube(R.bone(sting, p, { surf: S.GLOW }), [add(p, [0, -0.04, 0.14]), add(p, [0, -0.12, 0.2]), add(p, [0, -0.2, 0.18])], [0.03, 0.015, 0.001], { sides: 6 });
  R.sides(() => {
    const a0 = [0.15, 0.28, 0.46], a1 = [0.4, 0.31, 0.62], a2 = [0.3, 0.31, 0.86];
    const arm = R.bone(body, a0, { axis: [0, 1, 0], atk: -0.35, idle: 0.06, rate: 1.3 });
    R.tube(arm, [a0, lerp(a0, a1, 0.5), a1], [0.05, 0.06, 0.05], { sides: 8, smooth: 1 });
    const fore = R.bone(arm, a1, { axis: [0, 1, 0], atk: 0.4, idle: 0.08, rate: 1.1, ph: 1 });
    R.ell(fore, a1, [0.06, 0.06, 0.06], { n: 8, rows: 5 });
    R.tube(fore, [a1, a2], [0.055, 0.065], { sides: 8, smooth: 1 });
    R.ell(fore, [0.28, 0.31, 0.95], [0.1, 0.075, 0.15], { n: 12, rows: 7 });
    R.tube(fore, [[0.23, 0.31, 1.05], [0.21, 0.31, 1.16], [0.24, 0.3, 1.25]], [0.04, 0.025, 0.004], { sides: 7 });
    const finger = R.bone(fore, [0.32, 0.31, 1.03], { axis: [0, 1, 0], atk: 0.6, mode: 1, idle: 0.15, rate: 1.9 });
    R.tube(finger, [[0.32, 0.31, 1.03], [0.33, 0.31, 1.15], [0.27, 0.3, 1.24]], [0.038, 0.024, 0.004], { sides: 7 });
  });
  legs(R, body, [[0.2, 0.27, 0.34, 0.85, 0], [0.23, 0.27, 0.22, 0.25, PI], [0.23, 0.27, 0.1, -0.25, 0], [0.21, 0.27, -0.02, -0.75, PI]],
    { coxa: 0.08, reach: 0.62, knee: 0.42, ankle: 0.14, r: [0.04, 0.03, 0.018], sw: 0.3, lift: 0.4, front: 0.3, tip: S.CHITIN });
  return R;
}

// the broodmother: a spider as big as a horse, the marks on her back alight
function spider() {
  const R = new Rig();
  const body = R.bone(-1, [0, 0.42, 0.15], { surf: S.CHITIN, idle: 0.01, rate: 1.6 });
  R.ell(body, [0, 0.42, 0.2], [0.25, 0.15, 0.3], { n: 16, rows: 9 });
  R.tube(body, [[0, 0.45, -0.05], [0, 0.48, -0.14]], [0.08, 0.07], { sides: 8, smooth: 1 });
  const abd = R.bone(body, [0, 0.48, -0.1], { surf: S.HIDE, idle: 0.035, rate: 1.2, atk: -0.15 });
  R.ell(abd, [0, 0.62, -0.58], [0.42, 0.38, 0.52], { n: 20, rows: 12 });
  R.tube(R.bone(abd, [0, 0.4, -1.05], { surf: S.DARK }), [[0, 0.45, -1.06], [0, 0.4, -1.12]], [0.05, 0.02], { sides: 6, smooth: 1 });
  const eyes = R.bone(body, [0, 0.55, 0.4], { surf: S.EYE });
  R.sides(() => {
    for (const [x, y, z, r] of [[0.06, 0.55, 0.45, 0.045], [0.14, 0.55, 0.41, 0.03], [0.04, 0.6, 0.39, 0.028], [0.11, 0.59, 0.36, 0.022]]) R.ell(eyes, [x, y, z], [r, r, r], { n: 9, rows: 6 });
    const che = R.bone(body, [0.065, 0.42, 0.47], { atk: -0.55, idle: 0.04, rate: 2.2 });
    R.tube(che, [[0.065, 0.43, 0.46], [0.075, 0.33, 0.53], [0.07, 0.24, 0.56]], [0.06, 0.055, 0.04], { sides: 8 });
    R.tube(R.bone(che, [0.07, 0.24, 0.56], { surf: S.IVORY, axis: [0, 0, 1], atk: 0.6, mode: 1 }), [[0.07, 0.24, 0.56], [0.06, 0.15, 0.55], [0.02, 0.12, 0.51]], [0.022, 0.014, 0.002], { sides: 6 });
    const palp = R.bone(body, [0.13, 0.38, 0.46], { idle: 0.25, rate: 2.9, axis: [0, 1, 0] });
    R.tube(palp, [[0.13, 0.38, 0.46], [0.22, 0.46, 0.6], [0.2, 0.3, 0.72], [0.17, 0.2, 0.74]], [0.04, 0.035, 0.03, 0.025], { sides: 7 });
  });
  legs(R, body, [[0.2, 0.42, 0.34, 1.0, 0], [0.24, 0.42, 0.22, 0.4, PI], [0.24, 0.42, 0.08, -0.2, 0], [0.2, 0.42, -0.02, -0.85, PI]],
    { coxa: 0.1, reach: 1.15, knee: 0.98, ankle: 0.32, r: [0.06, 0.045, 0.024], sw: 0.26, lift: 0.32, front: 0.25, atkLift: 0.7, spur: true });
  return R;
}

// ---------------------------------------------------------------- the outer rings
// the arc-welder: a squat mender of machines, gas bottles on its back, a torch that never goes out
function welder() {
  const R = new Rig(), P = 0.8, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.HAZARD, idle: 0.02, rate: 1.5, atk: 0.15 }), dark = R.bone(body, [0, P, 0], { surf: S.DARK });
  block(M(body), [0, P + 0.2, 0], [0.26, 0.24, 0.2], 0, { bev: 0.06 });
  block(M(dark), [0, P - 0.06, 0], [0.2, 0.05, 0.16], 0, { bev: 0.02 });
  const tank = R.bone(body, [0, P, -0.25], { surf: S.PLATE });
  R.sides(() => {
    turned(M(tank), [0.13, P - 0.05, -0.3], [[0, 0], [0.09, 0], [0.11, 0.04], [0.11, 0.52], [0.06, 0.62], [0.03, 0.64], [0.03, 0.7], [0, 0.7]], 0, { sides: 12 });
    R.tube(dark, [[0.13, P + 0.64, -0.3], [0.24, P + 0.66, -0.16], [0.3, P + 0.42, 0]], [0.018, 0.018, 0.018], { sides: 6 });
    birdLeg(R, body, [0.17, P - 0.06, 0], [0.22, P - 0.38, 0.17], [0.2, 0.1, -0.06], [0.08, 0.05], 0.24, { ph: R.s > 0 ? 0 : PI });
  });
  // the mask: a hood of plate with one slot to see by
  const head = R.bone(body, [0, P + 0.46, 0.06], { surf: S.PLATE, idle: 0.12, rate: 0.9, atk: 0.3 });
  block(M(head), [0, P + 0.58, 0.1], [0.15, 0.17, 0.13], 0, { bev: 0.05, warp: (x, y, z) => [x * (1 - 0.25 * (y < 0)), y, z] });
  block(M(R.bone(head, [0, P + 0.62, 0.22], { surf: S.GLOW })), [0, P + 0.62, 0.232], [0.1, 0.028, 0.01], 0, { bev: 0.006 });
  R.s = -1; const [, lf] = arm2(R, body, [0.3, P + 0.32, 0.02], [0.38, P + 0.08, 0.1], [0.34, P + 0.02, 0.34], [0.06, 0.05, 0.045], { ph: 0, bend: 0, surf: S.DARK });
  for (const sd of [1, -1]) { const f = R.bone(lf, [0.34, P + 0.02, 0.36], { surf: S.PLATE, idle: 0.15 * sd, rate: 2.4 }); block(M(f), [0.34, P + 0.02 + sd * 0.05, 0.44], [0.03, 0.018, 0.1], 0, { bev: 0.006, tilt: -sd * 0.2 }); }
  R.s = 1; const [, rf] = arm2(R, body, [0.3, P + 0.32, 0.02], [0.38, P + 0.08, 0.1], [0.34, P + 0.06, 0.34], [0.06, 0.05, 0.045], { ph: PI, atk: -0.9, mode: 2, bend: 0, surf: S.DARK });
  rod(M(R.bone(rf, [0.34, P + 0.06, 0.34], { surf: S.PLATE })), [0.34, P + 0.06, 0.32], [0.34, P + 0.1, 0.66], 0.03, 0, { r1: 0.016 });
  const arc = R.bone(rf, [0.34, P + 0.1, 0.7], { surf: S.GLOW, axis: [0, 0, 1], rate: 22, mode: SPIN });
  gem(M(arc), [0.34, P + 0.1, 0.72], 0.045, 0.1, 0, { dir: [0, 0, 1], sides: 5 });
  return R;
}

// the mortar-crab: a low hull on six legs, a short fat barrel leaning back out of it, shells racked behind
function mortar() {
  const R = new Rig(), P = 0.55, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.015, rate: 1.1, atk: -0.1 }), dark = R.bone(body, [0, P, 0], { surf: S.DARK });
  block(M(body), [0, P + 0.06, 0], [0.5, 0.15, 0.58], 0, { bev: 0.07, warp: (x, y, z) => [x * (1 - 0.2 * (y > 0) - 0.2 * (z > 0.3)), y, z * (1 - 0.1 * (y > 0))] });
  block(M(dark), [0, P - 0.1, 0], [0.36, 0.05, 0.44], 0, { bev: 0.02 });
  R.sides(() => block(M(R.bone(body, [0.4, P, 0.45], { surf: S.HAZARD })), [0.3, P + 0.14, 0.42], [0.1, 0.05, 0.08], 0, { bev: 0.015 }));
  const eye = R.bone(body, [0, P + 0.05, 0.56], { surf: S.GLOW }); R.sides(() => R.ell(eye, [0.1, P + 0.06, 0.57], [0.04, 0.03, 0.025], { n: 8, rows: 5 }));
  const ring = R.bone(body, [0, P + 0.2, -0.05], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.3, rate: 0.6 });
  turned(M(ring), [0, P + 0.18, -0.05], [[0, 0], [0.3, 0], [0.3, 0.06], [0.24, 0.1], [0, 0.1]], 0, { sides: 16 });
  const gun = R.bone(ring, [0, P + 0.3, -0.1], { surf: S.DARK, atk: 0.35 }), up = unit([0, 0.82, 0.57]), at = (d) => add([0, P + 0.28, -0.12], mul(up, d));
  turned(M(gun), at(-0.08), [[0, 0], [0.13, 0], [0.17, 0.06], [0.17, 0.3], [0.14, 0.36], [0.14, 0.72], [0.18, 0.76], [0.18, 0.86], [0.11, 0.86], [0.1, 0.5], [0, 0.5]], 0, { dir: up, sides: 14 });
  R.ell(R.bone(gun, at(0.45), { surf: S.GLOW }), at(0.5), [0.09, 0.05, 0.09], { n: 10, rows: 5 });
  const shell = R.bone(body, [0, P, -0.5], { surf: S.HAZARD });
  for (let k = 0; k < 4; k++) turned(M(shell), [(k - 1.5) * 0.17, P + 0.16, -0.44], [[0, 0], [0.065, 0], [0.065, 0.16], [0.04, 0.26], [0, 0.3]], 0, { sides: 10 });
  R.sides((s) => [[0.36, 0.45, 0], [0.02, 0.06, PI], [-0.32, -0.36, 0]].forEach(([z, zf, ph0]) => { // the legs reach out sideways and rise in turn, three at a time
    const ph = ph0 + (s > 0 ? 0 : PI), hip = [0.42, P, z], knee = [0.72, P + 0.22, (z + zf) / 2], foot = [0.95, 0.05, zf];
    const th = R.bone(body, hip, { axis: [0, 1, 0], ph, sw: 0.25, surf: S.PLATE }); R.ell(th, hip, [0.09, 0.09, 0.09], { n: 9, rows: 6 }); R.tube(th, [hip, knee], [0.075, 0.055], { sides: 8, smooth: 1 });
    const sh = R.bone(th, knee, { axis: [0, 0, 1], ph, lift: 0.35, surf: S.DARK }); R.ell(sh, knee, [0.07, 0.07, 0.07], { n: 9, rows: 6 }); R.tube(sh, [knee, foot], [0.05, 0.035], { sides: 8, smooth: 1 });
    R.ell(R.bone(sh, foot, { surf: S.PLATE }), [0.95, 0.04, zf], [0.08, 0.04, 0.08], { n: 9, rows: 5 });
  }));
  return R;
}

// the fission husk: what is left of a stoker, a frame of ribs about a burning core, one arm a piston
function husk() {
  const R = new Rig(), P = 1.05, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.02, rate: 0.9 });
  block(M(pelvis), [0, P, 0], [0.2, 0.1, 0.14], 0, { bev: 0.03 });
  const torso = R.bone(pelvis, [0, P + 0.08, 0], { surf: S.DARK, atk: 0.35, idle: 0.03, rate: 0.8 });
  R.tube(torso, [[0, P, -0.04], [0, P + 0.35, -0.12], [0, P + 0.72, 0.0], [0, P + 0.86, 0.14]], [0.06, 0.065, 0.06, 0.05], { sides: 8 });
  const core = R.bone(torso, [0, P + 0.4, 0.06], { surf: S.GLOW, axis: [0, 1, 0], rate: 1.4, mode: SPIN }); gem(M(core), [0, P + 0.42, 0.06], 0.15, 0.26, 0, { sides: 7 });
  const rib = R.bone(torso, [0, P + 0.4, 0], { surf: S.PLATE });
  R.sides(() => { for (let k = 0; k < 4; k++) { const y = P + 0.2 + k * 0.14, w = 0.24 + 0.035 * k; R.tube(rib, [[0.03, y + 0.05, -0.12], [w, y + 0.04, -0.04], [w * 0.95, y, 0.16], [0.07, y - 0.04, 0.26]], [0.025, 0.03, 0.028, 0.018], { sides: 6 }); } });
  block(M(rib), [0, P + 0.76, 0.02], [0.4, 0.07, 0.17], 0, { bev: 0.03 });
  R.sides(() => turned(M(R.bone(torso, [0.2, P + 0.8, -0.14], { surf: S.DARK })), [0.18, P + 0.7, -0.16], [[0.055, 0], [0.055, 0.42], [0.075, 0.46], [0.075, 0.52], [0.04, 0.52]], 0, { sides: 9 }));
  const head = R.bone(torso, [0, P + 0.86, 0.16], { surf: S.PLATE, idle: 0.1, rate: 0.7, atk: -0.3 });
  R.ell(head, [0, P + 0.94, 0.24], [0.12, 0.13, 0.14], { n: 12, rows: 8 }); block(M(head), [0, P + 0.86, 0.34], [0.07, 0.06, 0.05], 0, { bev: 0.02 });
  const eyes = R.bone(head, [0, P + 0.96, 0.34], { surf: S.GLOW }); R.sides(() => R.ell(eyes, [0.05, P + 0.96, 0.355], [0.03, 0.024, 0.015], { n: 8, rows: 5 }));
  R.sides((s) => leg2(R, pelvis, [0.15, P - 0.04, 0], [0.18, P - 0.5, 0.1], [0.17, 0.1, -0.03], [0.075, 0.06, 0.05], [[0.17, 0.055, 0.05], [0.1, 0.055, 0.17]], { ph: s > 0 ? 0 : PI, sw: 0.4, surf: S.PLATE }));
  R.s = -1; const [, lf] = arm2(R, torso, [0.4, P + 0.74, 0.04], [0.48, P + 0.38, 0.06], [0.45, P + 0.04, 0.2], [0.06, 0.05, 0.04], { ph: 0, bend: -0.4, surf: S.DARK }); hand(R, lf, [0.45, P - 0.02, 0.21], 1.5, 0.8, 1);
  R.s = 1; const [, rf] = arm2(R, torso, [0.44, P + 0.76, 0.04], [0.56, P + 0.38, 0.08], [0.54, P + 0.08, 0.2], [0.12, 0.09, 0.07], { ph: PI, atk: -2.5, mode: 3, bend: -0.35, surf: S.PLATE });
  rod(M(R.bone(rf, [0.54, P, 0.2], { surf: S.DARK })), [0.55, P + 0.34, 0.1], [0.54, P - 0.12, 0.24], 0.06, 0);
  block(M(R.bone(rf, [0.54, P - 0.2, 0.25], { surf: S.HAZARD })), [0.54, P - 0.22, 0.26], [0.16, 0.15, 0.16], 0, { bev: 0.035, tilt: -0.3 });
  return R;
}

// the shield-trooper of Ironhold: a man's shape in riveted plate, all but hidden behind a tower shield with one slot in it, a shock-pike in the other hand
function trooper() {
  const R = new Rig(), P = 0.95, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.DARK, idle: 0.02, rate: 1.1 }); block(M(pelvis), [0, P, 0], [0.18, 0.1, 0.13], 0, { bev: 0.03 });
  const torso = R.bone(pelvis, [0, P + 0.08, 0], { surf: S.PLATE, atk: 0.25, idle: 0.025, rate: 1 });
  block(M(torso), [0, P + 0.36, 0], [0.27, 0.26, 0.18], 0, { bev: 0.06, warp: (x, y, z) => [x * (1 + 0.18 * (y > 0)), y, z] });
  block(M(R.bone(torso, [0, P + 0.3, 0], { surf: S.HAZARD })), [0, P + 0.13, 0], [0.275, 0.035, 0.185], 0, { bev: 0.01 });
  turned(M(R.bone(torso, [0, P + 0.4, -0.18], { surf: S.DARK })), [0, P + 0.2, -0.27], [[0, 0], [0.12, 0], [0.12, 0.36], [0.07, 0.42], [0, 0.42]], 0, { sides: 12 });
  const head = R.bone(torso, [0, P + 0.64, 0.02], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.2, rate: 0.7 });
  turned(M(head), [0, P + 0.62, 0.02], [[0.13, 0], [0.16, 0.04], [0.16, 0.16], [0.11, 0.27], [0, 0.31]], 0, { sides: 14 }); block(M(head), [0, P + 0.76, 0.0], [0.02, 0.17, 0.18], 0, { bev: 0.01 });
  block(M(R.bone(head, [0, P + 0.72, 0.17], { surf: S.GLOW })), [0, P + 0.73, 0.17], [0.09, 0.018, 0.012], 0, { bev: 0.004 });
  R.sides((s) => { leg2(R, pelvis, [0.13, P - 0.04, 0], [0.15, P - 0.46, 0.07], [0.15, 0.1, -0.03], [0.09, 0.075, 0.06], [[0.15, 0.06, 0.05], [0.1, 0.06, 0.17]], { ph: s > 0 ? 0 : PI, sw: 0.42, surf: S.PLATE }); block(M(torso), [0.36, P + 0.58, 0], [0.12, 0.07, 0.15], 0, { bev: 0.04, roll: -0.3 }); });
  // the shield arm swings aside as it strikes: that is the time to hit it
  R.s = -1; const [, lf] = arm2(R, torso, [0.36, P + 0.5, 0.04], [0.4, P + 0.18, 0.14], [0.24, P + 0.16, 0.4], [0.075, 0.065, 0.055], { ph: 0, bend: 0, sw: 0.06, atk: 0.5, surf: S.DARK });
  const sh = R.bone(lf, [0.24, P + 0.16, 0.42], { surf: S.PLATE }), W = [0.1, P + 0.12, 0.5];
  block(M(sh), W, [0.4, 0.78, 0.035], 0, { bev: 0.03, warp: (x, y, z) => [x * (y > 0 ? 1 : 0.86), y, z - 0.5 * x * x] });
  for (const y of [-0.66, 0.66]) block(M(R.bone(sh, W, { surf: S.HAZARD })), [W[0], W[1] + y, W[2] + 0.02], [0.33, 0.06, 0.03], 0, { bev: 0.01 });
  turned(M(R.bone(sh, W, { surf: S.DARK })), [W[0], W[1] - 0.05, W[2] + 0.02], [[0.16, 0], [0.15, 0.04], [0.06, 0.09], [0, 0.1]], 0, { sides: 16, dir: [0, 0, 1] });
  block(M(R.bone(sh, W, { surf: S.GLOW })), [W[0], W[1] + 0.42, W[2] + 0.035], [0.15, 0.025, 0.012], 0, { bev: 0.004 });
  R.s = 1; const [, rf] = arm2(R, torso, [0.36, P + 0.5, 0.02], [0.46, P + 0.16, -0.02], [0.42, P + 0.06, 0.24], [0.075, 0.065, 0.055], { ph: PI, atk: -1.1, mode: 2, bend: 0, sw: 0.15, surf: S.PLATE });
  rod(M(R.bone(rf, [0.42, P + 0.06, 0.24], { surf: S.DARK })), [0.42, P - 0.02, -0.4], [0.42, P + 0.14, 0.95], 0.024, 0); gem(M(R.bone(rf, [0.42, P + 0.06, 0.24], { surf: S.GLOW })), [0.42, P + 0.15, 1.02], 0.045, 0.14, 0, { dir: [0, 0, 1], sides: 5 });
  return R;
}

// the line-mender: a gantry on four stiff legs with a carousel of tools under it, let off the foundry line to put the others together again
function mender() {
  const R = new Rig(), P = 1.15, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.HAZARD, idle: 0.015, rate: 1.4, atk: 0.1 }); block(M(body), [0, P + 0.08, 0], [0.34, 0.12, 0.42], 0, { bev: 0.05 });
  turned(M(R.bone(body, [0, P, 0], { surf: S.PLATE })), [0, P + 0.18, -0.08], [[0, 0], [0.26, 0], [0.26, 0.1], [0.18, 0.2], [0, 0.24]], 0, { sides: 16 });
  const lamp = R.bone(body, [0, P + 0.4, -0.08], { surf: S.GLOW, axis: [0, 1, 0], rate: 4, mode: SPIN }); block(M(lamp), [0, P + 0.47, -0.08], [0.09, 0.04, 0.03], 0, { bev: 0.01 });
  const wheel = R.bone(body, [0, P - 0.06, 0.1], { surf: S.PLATE, axis: [0, 1, 0], rate: 1.1, mode: SPIN }), dark = R.bone(wheel, [0, P - 0.06, 0.1], { surf: S.DARK }), hot = R.bone(wheel, [0, P - 0.06, 0.1], { surf: S.GLOW });
  turned(M(wheel), [0, P - 0.12, 0.1], [[0, 0], [0.24, 0], [0.24, 0.07], [0, 0.07]], 0, { sides: 18 });
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, x = 0.18 * cos(a), z = 0.1 + 0.18 * sin(a); rod(M(dark), [x, P - 0.1, z], [x * 1.2, P - 0.42, 0.1 + (z - 0.1) * 1.2], 0.022, 0); gem(M(k % 2 ? hot : dark), [x * 1.2, P - 0.47, 0.1 + (z - 0.1) * 1.2], 0.035, 0.08, 0, { sides: 6 }); }
  const eye = R.bone(body, [0, P + 0.08, 0.42], { surf: S.GLOW }); for (const x of [-0.16, 0, 0.16]) R.ell(eye, [x, P + 0.1, 0.42], [0.045, 0.045, 0.03], { n: 9, rows: 5 });
  R.sides((s) => [[0.32, 0], [-0.32, PI]].forEach(([z, p0]) => {
    const ph = p0 + (s > 0 ? 0 : PI), hip = [0.34, P + 0.06, z], knee = [0.66, P + 0.34, z * 1.35], foot = [0.78, 0.05, z * 1.7];
    const th = R.bone(body, hip, { axis: [0, 1, 0], ph, sw: 0.28, surf: S.PLATE }); R.ell(th, hip, [0.08, 0.08, 0.08], { n: 9, rows: 6 }); R.tube(th, [hip, knee], [0.06, 0.05], { sides: 8, smooth: 1 });
    const sh = R.bone(th, knee, { axis: [0, 0, 1], ph, lift: 0.22, surf: S.DARK }); R.ell(sh, knee, [0.065, 0.065, 0.065], { n: 9, rows: 6 }); R.tube(sh, [knee, foot], [0.045, 0.03], { sides: 8, smooth: 1 }); R.ell(R.bone(sh, foot, { surf: S.PLATE }), foot, [0.08, 0.035, 0.08], { n: 9, rows: 5 });
  }));
  R.sides((s) => { const [, f] = arm2(R, body, [0.22, P + 0.02, 0.4], [0.3, P - 0.2, 0.62], [0.16, P - 0.12, 0.86], [0.045, 0.04, 0.03], { ph: s > 0 ? 0 : PI, bend: 0, atk: -0.6, idle: 0.12, rate: 2.1, surf: S.DARK }); gem(M(R.bone(f, [0.16, P - 0.12, 0.86], { surf: S.GLOW })), [0.16, P - 0.12, 0.92], 0.03, 0.08, 0, { dir: [0, 0, 1], sides: 5 }); });
  return R;
}

// the Marshal of Ironhold: twice a man's height in black plate, gold on the edges, a boiler on his back with four stacks, an autocannon for one arm and a drop-hammer for the other
function marshal() {
  const R = new Rig(), P = 1.2, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.012, rate: 0.7 }); block(M(pelvis), [0, P, 0], [0.32, 0.15, 0.24], 0, { bev: 0.05 }); block(M(R.bone(pelvis, [0, P, 0.2], { surf: S.HAZARD })), [0, P - 0.12, 0.24], [0.13, 0.2, 0.03], 0, { bev: 0.015 });
  const torso = R.bone(pelvis, [0, P + 0.12, 0], { surf: S.PLATE, atk: 0.22, idle: 0.02, rate: 0.6 });
  block(M(torso), [0, P + 0.52, 0], [0.46, 0.38, 0.32], 0, { bev: 0.09, warp: (x, y, z) => [x * (1 + 0.22 * (y > 0)), y, z * (1 + 0.1 * (y > 0))] });
  const trim = R.bone(torso, [0, P + 0.5, 0.3], { surf: S.HAZARD }); for (const y of [0.24, 0.82]) block(M(trim), [0, P + y, 0.02], [0.5, 0.03, 0.34], 0, { bev: 0.012 });
  const core = R.bone(torso, [0, P + 0.52, 0.32], { surf: S.GLOW, axis: [0, 0, 1], rate: 0.8, mode: SPIN }); gem(M(core), [0, P + 0.54, 0.36], 0.12, 0.09, 0, { dir: [0, 0, 1], sides: 6 });
  hoop(M(R.bone(torso, [0, P + 0.54, 0.34], { surf: S.DARK })), [0, P + 0.54, 0.35], 0.18, 0.035, 0, { dir: [0, 0, 1], n: 18 });
  const boiler = R.bone(torso, [0, P + 0.5, -0.3], { surf: S.DARK }); turned(M(boiler), [0, P + 0.12, -0.46], [[0, 0], [0.24, 0], [0.28, 0.08], [0.28, 0.62], [0.2, 0.74], [0, 0.78]], 0, { sides: 16 });
  R.sides(() => { for (const x of [0.17, 0.36]) turned(M(R.bone(boiler, [x, P + 0.8, -0.4], { surf: S.PLATE })), [x, P + 0.74, -0.42], [[0.07, 0], [0.07, 0.5 + 0.12 * (x < 0.2)], [0.095, 0.54 + 0.12 * (x < 0.2)], [0.095, 0.62 + 0.12 * (x < 0.2)], [0.05, 0.62 + 0.12 * (x < 0.2)]], 0, { sides: 10 }); });
  const head = R.bone(torso, [0, P + 0.92, 0.08], { surf: S.PLATE, axis: [0, 1, 0], idle: 0.18, rate: 0.5 });
  turned(M(head), [0, P + 0.9, 0.08], [[0.15, 0], [0.18, 0.05], [0.18, 0.18], [0.12, 0.28], [0, 0.32]], 0, { sides: 14 }); block(M(head), [0, P + 1.06, 0.2], [0.13, 0.03, 0.12], 0, { bev: 0.012 }); block(M(R.bone(head, [0, P + 1, 0.2], { surf: S.HAZARD })), [0, P + 1.22, 0.06], [0.022, 0.12, 0.2], 0, { bev: 0.01 });
  block(M(R.bone(head, [0, P + 1, 0.24], { surf: S.GLOW })), [0, P + 1.0, 0.255], [0.11, 0.02, 0.012], 0, { bev: 0.004 });
  R.sides((s) => { leg2(R, pelvis, [0.24, P - 0.06, 0], [0.28, P - 0.6, 0.1], [0.28, 0.14, -0.04], [0.16, 0.13, 0.11], [[0.28, 0.09, 0.08], [0.18, 0.09, 0.28]], { ph: s > 0 ? 0 : PI, sw: 0.32, surf: S.PLATE }); block(M(torso), [0.7, P + 0.84, 0], [0.22, 0.14, 0.26], 0, { bev: 0.07, roll: -0.28 }); block(M(trim), [0.72, P + 0.74, 0], [0.23, 0.025, 0.28], 0, { bev: 0.01, roll: -0.28 }); });
  R.s = -1; const [, lf] = arm2(R, torso, [0.68, P + 0.66, 0.02], [0.76, P + 0.22, 0.06], [0.7, P + 0.12, 0.5], [0.14, 0.12, 0.1], { ph: 0, bend: 0, sw: 0.12, atk: -0.15, surf: S.DARK }), gun = R.bone(lf, [0.7, P + 0.12, 0.5], { surf: S.PLATE });
  block(M(gun), [0.7, P + 0.14, 0.5], [0.15, 0.15, 0.24], 0, { bev: 0.04 }); const bar = R.bone(gun, [0.7, P + 0.14, 0.7], { surf: S.DARK, axis: [0, 0, 1], rate: 5, mode: SPIN }); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; rod(M(bar), [0.7 + 0.07 * cos(a), P + 0.14 + 0.07 * sin(a), 0.7], [0.7 + 0.07 * cos(a), P + 0.14 + 0.07 * sin(a), 1.3], 0.028, 0); }
  R.s = 1; const [, rf] = arm2(R, torso, [0.68, P + 0.66, 0.02], [0.8, P + 0.2, 0.04], [0.76, P - 0.1, 0.24], [0.14, 0.12, 0.1], { ph: PI, atk: -2.5, mode: 3, bend: -0.3, surf: S.PLATE });
  rod(M(R.bone(rf, [0.76, P - 0.1, 0.24], { surf: S.DARK })), [0.76, P + 0.02, 0.0], [0.76, P - 0.34, 0.8], 0.045, 0); block(M(R.bone(rf, [0.76, P - 0.3, 0.8], { surf: S.PLATE })), [0.76, P - 0.36, 0.86], [0.17, 0.26, 0.17], 0, { bev: 0.05, tilt: 0.42 }); block(M(R.bone(rf, [0.76, P - 0.3, 0.8], { surf: S.GLOW })), [0.76, P - 0.36, 0.86], [0.175, 0.03, 0.175], 0, { bev: 0.01, tilt: 0.42 });
  return R;
}

// the mirror-sentry: slim white limbs behind a round mirror as tall as its chest, and a long blade of light. What is shot at the mirror comes back
function sentry() {
  const R = new Rig(), P = 1.0, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.02, rate: 1.2 }); R.ell(pelvis, [0, P, 0], [0.15, 0.1, 0.12], { n: 12, rows: 7 });
  const torso = R.bone(pelvis, [0, P + 0.06, 0], { surf: S.ALLOY, atk: 0.25, idle: 0.03, rate: 1 });
  turned(M(torso), [0, P + 0.08, 0], [[0.08, 0], [0.11, 0.1], [0.2, 0.36], [0.22, 0.46], [0.1, 0.54], [0, 0.55]], 0, { sides: 14 }); gem(M(R.bone(torso, [0, P + 0.4, 0.17], { surf: S.GLOW })), [0, P + 0.4, 0.19], 0.045, 0.07, 0, { dir: [0, 0, 1] });
  const head = R.bone(torso, [0, P + 0.64, 0], { surf: S.MIRROR, axis: [0, 1, 0], idle: 0.2, rate: 0.6 }); R.ell(head, [0, P + 0.76, 0.01], [0.095, 0.15, 0.11], { n: 14, rows: 9 }); block(M(R.bone(head, [0, P + 0.78, 0.1], { surf: S.GLOW })), [0, P + 0.78, 0.112], [0.07, 0.01, 0.01], 0, { bev: 0.003 });
  for (let k = -2; k <= 2; k++) R.tube(R.bone(head, [0, P + 0.88, -0.03], { surf: S.ALLOY }), [[k * 0.03, P + 0.86, -0.04], [k * 0.07, P + 1.06 - Math.abs(k) * 0.03, -0.12]], [0.012, 0.002], { sides: 4, smooth: 1 });
  R.sides((s) => { leg2(R, pelvis, [0.1, P - 0.04, 0], [0.12, P - 0.48, 0.08], [0.12, 0.1, -0.04], [0.07, 0.05, 0.035], [[0.12, 0.05, 0.05], [0.05, 0.05, 0.14]], { ph: s > 0 ? 0 : PI, sw: 0.45, surf: S.ALLOY }); R.ell(R.bone(torso, [0.26, P + 0.5, 0], { surf: S.MIRROR }), [0.27, P + 0.52, 0], [0.1, 0.07, 0.1], { n: 10, rows: 6 }); });
  R.s = -1; const [, lf] = arm2(R, torso, [0.27, P + 0.46, 0.03], [0.32, P + 0.18, 0.14], [0.18, P + 0.2, 0.36], [0.05, 0.045, 0.04], { ph: 0, bend: 0, sw: 0.05, atk: 0.55, surf: S.ALLOY }), C = [0.08, P + 0.24, 0.44];
  turned(M(R.bone(lf, C, { surf: S.MIRROR })), [C[0], C[1], C[2]], [[0, -0.02], [0.5, -0.02], [0.52, 0.01], [0.3, 0.07], [0, 0.1]], 0, { sides: 32, dir: [0, 0, 1] }); hoop(M(R.bone(lf, C, { surf: S.HAZARD })), [C[0], C[1], C[2] + 0.005], 0.53, 0.03, 0, { dir: [0, 0, 1], n: 34 }); hoop(M(R.bone(lf, C, { surf: S.GLOW })), [C[0], C[1], C[2] + 0.06], 0.33, 0.012, 0, { dir: [0, 0, 1], n: 28 });
  R.s = 1; const [, rf] = arm2(R, torso, [0.27, P + 0.46, 0], [0.38, P + 0.14, -0.04], [0.36, P + 0.0, 0.2], [0.05, 0.045, 0.04], { ph: PI, atk: -1.9, mode: 2, bend: -0.2, sw: 0.18, surf: S.ALLOY });
  rod(M(R.bone(rf, [0.36, P, 0.2], { surf: S.HAZARD })), [0.36, P - 0.05, 0.1], [0.36, P + 0.05, 0.32], 0.026, 0); block(M(R.bone(rf, [0.36, P, 0.2], { surf: S.GLOW })), [0.36, P + 0.21, 0.74], [0.012, 0.045, 0.44], 0, { bev: 0.008, tilt: -0.36 });
  return R;
}

// the veil-drone: three swept panes about a small dark eye, that bend the light round it until it fires
function veil() {
  const R = new Rig(), Y = 0.55, C = [0, Y, 0], M = (b) => on(R, b);
  const body = R.bone(-1, C, { surf: S.DARK, axis: [0, 0, 1], idle: 0.1, rate: 1.3, atk: 0.3 }); R.ell(body, C, [0.15, 0.12, 0.24], { n: 14, rows: 9 });
  R.ell(R.bone(body, [0, Y, 0.2], { surf: S.GLOW }), [0, Y, 0.21], [0.06, 0.05, 0.04], { n: 12, rows: 7 }); hoop(M(R.bone(body, C, { surf: S.HAZARD })), [0, Y, 0.17], 0.105, 0.014, 0, { dir: [0, 0, 1], n: 20 });
  const wheel = R.bone(body, C, { surf: S.GLASS, axis: [0, 0, 1], rate: 0.9, mode: SPIN }), rib = R.bone(wheel, C, { surf: S.HAZARD });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + PI / 2, d = [cos(a), sin(a)]; block(M(wheel), [d[0] * 0.44, Y + d[1] * 0.44, -0.12], [0.2, 0.3, 0.012], 0, { bev: 0.005, roll: a - PI / 2, tilt: 0 }); rod(M(rib), [d[0] * 0.12, Y + d[1] * 0.12, 0], [d[0] * 0.78, Y + d[1] * 0.78, -0.2], 0.014, 0); }
  R.sides(() => R.tube(R.bone(body, [0.06, Y - 0.08, -0.1], { surf: S.DARK, idle: 0.16, rate: 1.9 }), [[0.06, Y - 0.08, -0.15], [0.12, Y - 0.2, -0.4], [0.1, Y - 0.24, -0.7]], [0.025, 0.016, 0.003], { sides: 6 }));
  return R;
}

// the Heliarch: a tall figure of white and gold that does not touch the ground, robed in plates, four arms, a sun of blades behind its head
function heliarch() {
  const R = new Rig(), P = 1.35, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.03, rate: 0.8, atk: -0.12 });
  turned(M(body), [0, 0.3, 0], [[0, 0], [0.05, 0.04], [0.2, 0.5], [0.3, 0.85], [0.2, 1.08], [0, 1.1]], 0, { sides: 14 });
  for (const [n, r, y, h] of [[10, 0.33, 0.78, 0.36], [8, 0.26, 1.1, 0.26]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU; block(M(k % 2 ? body : R.bone(body, [0, y, 0], { surf: S.HAZARD, idle: 0.02, rate: 1.5 })), [cos(a) * r, y, sin(a) * r], [0.085, h, 0.012], 0, { bev: 0.006, yaw: PI / 2 - a, tilt: -0.2 }); }
  turned(M(body), [0, P + 0.02, 0], [[0.17, 0], [0.2, 0.12], [0.27, 0.36], [0.22, 0.46], [0.09, 0.52], [0, 0.52]], 0, { sides: 16 });
  const heart = R.bone(body, [0, P + 0.3, 0.22], { surf: S.GLOW, axis: [0, 0, 1], rate: 0.7, mode: SPIN }); gem(M(heart), [0, P + 0.3, 0.25], 0.085, 0.06, 0, { dir: [0, 0, 1], sides: 8 }); hoop(M(R.bone(body, [0, P + 0.3, 0.24], { surf: S.HAZARD })), [0, P + 0.3, 0.235], 0.13, 0.018, 0, { dir: [0, 0, 1], n: 26 });
  const head = R.bone(body, [0, P + 0.56, 0], { surf: S.MIRROR, idle: 0.07, rate: 0.5 }); R.ell(head, [0, P + 0.7, 0.02], [0.095, 0.15, 0.11], { n: 16, rows: 10 }); gem(M(R.bone(head, [0, P + 0.75, 0.12], { surf: S.GLOW })), [0, P + 0.76, 0.12], 0.022, 0.045, 0, { dir: [0, 0, 1], sides: 6 });
  const hc = [0, P + 0.72, -0.16], halo = R.bone(body, hc, { surf: S.HAZARD, axis: [0, 0, 1], rate: 0.35, mode: SPIN }), rays = R.bone(halo, hc, { surf: S.GLOW }); hoop(M(halo), hc, 0.34, 0.022, 0, { dir: [0, 0, 1], n: 40 }); hoop(M(rays), hc, 0.3, 0.01, 0, { dir: [0, 0, 1], n: 36 });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, l = k % 2 ? 0.2 : 0.36; R.tube(k % 2 ? rays : halo, [[cos(a) * 0.36, hc[1] + sin(a) * 0.36, hc[2]], [cos(a) * (0.36 + l), hc[1] + sin(a) * (0.36 + l), hc[2]]], [0.028, 0.002], { sides: 4, smooth: 1 }); }
  R.sides((s) => {
    R.ell(R.bone(body, [0.28, P + 0.42, 0], { surf: S.HAZARD }), [0.29, P + 0.43, 0], [0.12, 0.07, 0.12], { n: 12, rows: 6 });
    const [, a] = arm2(R, body, [0.29, P + 0.38, 0], [0.48, P + 0.2, 0.08], [0.56, P + 0.42, 0.24], [0.05, 0.042, 0.036], { sw: 0, bend: 0, atk: -0.9, mode: 2, idle: 0.07, rate: 0.7, surf: S.ALLOY }); gem(M(R.bone(a, [0.56, P + 0.5, 0.26], { surf: S.GLOW })), [0.56, P + 0.52, 0.26], 0.05, 0.09, 0, { sides: 7 });
    const [, b] = arm2(R, body, [0.24, P + 0.2, 0.04], [0.36, P - 0.08, 0.14], [0.2, P - 0.02, 0.36], [0.042, 0.036, 0.03], { sw: 0, bend: 0, atk: -0.5, mode: 2, idle: 0.05, rate: 0.9, surf: S.ALLOY }); hand(R, b, [0.2, P - 0.02, 0.38], 0.8, 0.4, s);
  });
  return R;
}

// the glass mantis: a thin body of alloy held high on four legs, two mirrors for blades
function mantis() {
  const R = new Rig(), P = 0.95, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.03, rate: 1.3, atk: 0.15 });
  R.loft(body, [[0.24, P + 0.06, 0.05, 0.06], [0.12, P + 0.04, 0.11, 0.1], [-0.1, P, 0.1, 0.09], [-0.24, P, 0.07, 0.07]], { nr: 14 });
  const tail = R.bone(body, [0, P, -0.2], { surf: S.GLASS, idle: 0.08, rate: 1.7 }); R.ell(tail, [0, P - 0.02, -0.52], [0.13, 0.11, 0.36], { n: 12, rows: 9 });
  for (let k = 0; k < 4; k++) turned(M(R.bone(tail, [0, P, -0.3], { surf: S.ALLOY })), [0, P - 0.02, -0.3 - k * 0.14], [[0.124 - 0.014 * abs(k - 1), 0], [0.136 - 0.014 * abs(k - 1), 0.012], [0.124 - 0.014 * abs(k - 1), 0.024]], 0, { dir: [0, 0, -1], sides: 14 });
  const neck = R.bone(body, [0, P + 0.06, 0.18], { surf: S.ALLOY, idle: 0.05, rate: 0.9, atk: 0.3 }), T = [0, P + 0.56, 0.42];
  R.tube(neck, [[0, P + 0.05, 0.18], [0, P + 0.3, 0.34], T], [0.08, 0.065, 0.04], { sides: 9 });
  const head = R.bone(neck, T, { surf: S.ALLOY, axis: [0, 1, 0], idle: 0.35, rate: 0.8 });
  R.tube(head, [add(T, [0, 0.08, 0.0]), add(T, [0, 0.03, 0.08]), add(T, [0, -0.07, 0.14])], [0.1, 0.075, 0.015], { sides: 9, flat: 0.7 });
  const eyes = R.bone(head, T, { surf: S.GLOW }), feel = R.bone(head, add(T, [0, 0.12, 0.04]), { surf: S.DARK, idle: 0.2, rate: 2.6 });
  R.sides((s) => {
    R.ell(eyes, add(T, [0.09, 0.08, 0.05]), [0.045, 0.06, 0.05], { n: 10, rows: 7 });
    R.tube(feel, [add(T, [0.03, 0.12, 0.05]), add(T, [0.1, 0.3, 0.12]), add(T, [0.16, 0.38, 0.26])], [0.008, 0.006, 0.002], { sides: 4 });
    // a blade: folded up at rest, thrown forward to strike
    const sh = add(T, [0.07, -0.18, 0.0]), el = add(T, [0.2, -0.36, 0.3]), wr = add(T, [0.18, 0.0, 0.46]);
    const up = R.bone(neck, sh, { surf: S.ALLOY, ph: s > 0 ? 0 : PI, idle: 0.05, rate: 1.2, atk: -0.8, mode: 0 }); R.tube(up, [sh, el], [0.045, 0.035], { sides: 8, smooth: 1 });
    const fore = R.bone(up, el, { surf: S.ALLOY, atk: 1.5, mode: 0 }); R.ell(fore, el, [0.045, 0.045, 0.045], { n: 8, rows: 5 }); R.tube(fore, [el, wr], [0.035, 0.025], { sides: 8, smooth: 1 });
    R.sheet(R.bone(fore, wr, { surf: S.MIRROR }), wr, [[-0.03, 0.03], [0.05, 0.02], [0.13, -0.2], [0.1, -0.5], [0.02, -0.72], [0.03, -0.4], [0, -0.15]], unit([0, 0.2, 1]), unit([0, 1, -0.2]), 0.012);
    [[0.08, 0.5, 0], [-0.14, -0.55, PI]].forEach(([z, zf, ph0]) => {
      const ph = ph0 + (s > 0 ? 0 : PI), hip = [0.08, P, z], knee = [0.38, P + 0.3, z + (zf - z) * 0.45], foot = [0.55, 0.0, zf];
      const th = R.bone(body, hip, { axis: [0, 1, 0], ph, sw: 0.32, surf: S.ALLOY }); R.tube(th, [hip, knee], [0.04, 0.03], { sides: 7, smooth: 1 });
      const leg = R.bone(th, knee, { axis: [0, 0, 1], ph, lift: 0.3, surf: S.ALLOY }); R.ell(leg, knee, [0.036, 0.036, 0.036], { n: 7, rows: 5 }); R.tube(leg, [knee, foot], [0.028, 0.008], { sides: 7, smooth: 1 });
    });
  });
  return R;
}

// the corona drone: a small sun in three hoops, each turning its own way, and a crown of rays
function corona() {
  const R = new Rig(), Y = 0.6, C = [0, Y, 0], M = (b) => on(R, b);
  const body = R.bone(-1, C, { surf: S.GLOW, axis: [0, 0, 1], idle: 0.06, rate: 0.9 });
  R.ell(body, C, [0.17, 0.17, 0.17], { n: 16, rows: 11 });
  [[[1, 0, 0], [0, 1, 0], 0.32, 1.5], [[0, 1, 0], [1, 0, 0], 0.41, -1.1], [[0, 0, 1], [0, 1, 0], 0.5, 0.8]].forEach(([dir, axis, r, rate], k) => {
    const b = R.bone(body, C, { surf: k === 1 ? S.MIRROR : S.ALLOY, axis, rate, mode: SPIN }); hoop(M(b), C, r, 0.022, 0, { dir, n: 32, sides: 7 });
    const [u, v] = k === 0 ? [[0, 1, 0], [0, 0, 1]] : k === 1 ? [[1, 0, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]];
    for (let q = 0; q < 4; q++) { const a = (q / 4) * TAU + 0.4; R.ell(b, add(C, add(mul(u, cos(a) * r), mul(v, sin(a) * r))), [0.045, 0.045, 0.045], { n: 8, rows: 5 }); }
  });
  const ray = R.bone(body, C, { surf: S.ALLOY, axis: [0, 0, 1], rate: 0.35, mode: SPIN });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, d = [cos(a), sin(a), 0], l = k % 2 ? 0.14 : 0.24; R.tube(ray, [add(C, mul(d, 0.57)), add(C, mul(d, 0.57 + l))], [0.028, 0.002], { sides: 4, smooth: 1 }); }
  return R;
}

// the hex-lantern: a cage with a captive flame, hung from nothing, trailing its chains
function lantern() {
  const R = new Rig(), Y = 0.75, M = (b) => on(R, b);
  const body = R.bone(-1, [0, Y + 0.6, 0], { surf: S.DARK, axis: [0, 0, 1], idle: 0.12, rate: 1.1 });
  turned(M(body), [0, Y - 0.26, 0], [[0, 0], [0.12, 0], [0.24, 0.06], [0.24, 0.1], [0, 0.1]], 0, { sides: 6, flat: true });
  turned(M(body), [0, Y + 0.28, 0], [[0, 0], [0.27, 0], [0.29, 0.03], [0.16, 0.15], [0.07, 0.27], [0, 0.29]], 0, { sides: 6, flat: true });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; R.tube(body, [[sin(a) * 0.21, Y - 0.18, cos(a) * 0.21], [sin(a) * 0.27, Y + 0.06, cos(a) * 0.27], [sin(a) * 0.23, Y + 0.3, cos(a) * 0.23]], [0.018, 0.018, 0.018], { sides: 5 }); R.tube(body, [[sin(a) * 0.27, Y + 0.29, cos(a) * 0.27], [sin(a) * 0.35, Y + 0.34, cos(a) * 0.35], [sin(a) * 0.36, Y + 0.44, cos(a) * 0.36]], [0.022, 0.015, 0.002], { sides: 5 }); }
  hoop(M(body), [0, Y + 0.63, 0], 0.075, 0.015, 0, { dir: [0, 0, 1], n: 16 });
  const fire = R.bone(body, [0, Y, 0], { surf: S.GLOW, axis: [0, 1, 0], rate: 2.2, mode: SPIN });
  R.ell(fire, [0, Y, 0], [0.12, 0.13, 0.12], { n: 12, rows: 8 }); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; R.tube(fire, [[sin(a) * 0.07, Y + 0.04, cos(a) * 0.07], [sin(a + 0.6) * 0.09, Y + 0.16, cos(a + 0.6) * 0.09], [sin(a + 1.3) * 0.03, Y + 0.27, cos(a + 1.3) * 0.03]], [0.045, 0.03, 0.003], { sides: 6 }); }
  // the face that looks out between the bars
  const face = R.bone(body, [0, Y, 0.12], { surf: S.DARK, atk: 0.3, idle: 0.05, rate: 2 }); R.sides(() => R.ell(face, [0.045, Y + 0.04, 0.115], [0.025, 0.035, 0.015], { n: 8, rows: 5 })); R.ell(face, [0, Y - 0.055, 0.115], [0.035, 0.025, 0.015], { n: 8, rows: 5 });
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.5, x = sin(a) * 0.17, z = cos(a) * 0.17, n = 4 + (k % 2) * 2; let b = body; for (let q = 0; q < n; q++) { const y = Y - 0.24 - q * 0.085; if (q % 2 === 0) b = R.bone(b, [x, y, z], { surf: S.DARK, axis: [cos(a), 0, -sin(a)], idle: 0.14, rate: 1.8, ph: -q * 0.5 + k, atk: -0.2, mode: 2 }); hoop(M(b), [x, y - 0.05, z], 0.036, 0.01, 0, { dir: q % 2 ? [1, 0, 0] : [0, 0, 1], n: 10, sides: 5 }); } }
  return R;
}

// the void-reaver: a tall empty robe with two cold eyes, and a scythe of obsidian
function reaver() {
  const R = new Rig(), P = 1.1;
  const body = R.bone(-1, [0, P, 0], { surf: S.CLOTH, idle: 0.025, rate: 1, atk: 0.2 });
  R.tube(body, [[0, P + 0.72, 0.02], [0, P + 0.45, 0], [0, P, -0.02], [0, P - 0.35, -0.04]], [0.17, 0.2, 0.19, 0.26], { sides: 16 });
  R.ell(body, [0, P + 0.7, 0], [0.3, 0.12, 0.17], { n: 14, rows: 7 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, x = sin(a), z = cos(a), b = R.bone(body, [x * 0.2, P - 0.25, z * 0.2 - 0.04], { surf: S.CLOTH, axis: [z, 0, -x], ph: a * 2, sw: 0.18, idle: 0.06, rate: 1.6 }); R.tube(b, [[x * 0.2, P - 0.2, z * 0.2 - 0.04], [x * 0.27, P - 0.62, z * 0.27 - 0.05], [x * 0.33, 0.01 + 0.1 * (k % 2), z * 0.33 - 0.07]], [0.1, 0.1, 0.02], { sides: 6, flat: 0.45 }); }
  const spike = R.bone(body, [0, P + 0.7, 0], { surf: S.ROCK }); R.sides(() => { for (let k = 0; k < 3; k++) R.tube(spike, [[0.2 + k * 0.04, P + 0.76, -0.02 - k * 0.04], [0.32 + k * 0.05, P + 0.92 - k * 0.05, -0.08 - k * 0.05], [0.36 + k * 0.08, P + 1.1 - k * 0.1, -0.16 - k * 0.05]], [0.035, 0.022, 0.002], { sides: 5 }); });
  const head = R.bone(body, [0, P + 0.78, 0.05], { surf: S.CLOTH, idle: 0.07, rate: 0.7, atk: -0.2 });
  R.ell(head, [0, P + 0.95, 0.04], [0.15, 0.19, 0.17], { n: 14, rows: 9 }); R.tube(head, [[0, P + 1.05, -0.06], [0, P + 1.12, -0.2], [0, P + 1.02, -0.32]], [0.09, 0.05, 0.004], { sides: 8 });
  R.ell(R.bone(head, [0, P + 0.93, 0.16], { surf: S.DARK }), [0, P + 0.93, 0.13], [0.1, 0.13, 0.095], { n: 12, rows: 7 });
  const eyes = R.bone(head, [0, P + 0.95, 0.2], { surf: S.GLOW }); R.sides(() => R.ell(eyes, [0.04, P + 0.96, 0.215], [0.024, 0.012, 0.014], { n: 8, rows: 4 }));
  R.s = -1; const [, lf] = arm2(R, body, [0.28, P + 0.66, 0.02], [0.38, P + 0.36, 0.1], [0.3, P + 0.28, 0.36], [0.075, 0.075, 0.09], { sw: 0.1, ph: 0, bend: 0, idle: 0.06, surf: S.CLOTH }); hand(R, R.bone(lf, [0.3, P + 0.28, 0.38], { surf: S.IVORY }), [0.3, P + 0.27, 0.42], 1.3, 0.4, 1);
  R.s = 1; const [, rf] = arm2(R, body, [0.28, P + 0.66, 0.02], [0.4, P + 0.36, 0.08], [0.36, P + 0.3, 0.34], [0.075, 0.075, 0.09], { sw: 0.1, ph: PI, atk: -1.9, mode: 3, bend: 0, surf: S.CLOTH }); hand(R, R.bone(rf, [0.36, P + 0.3, 0.36], { surf: S.IVORY }), [0.36, P + 0.29, 0.4], 1.3, 1.2, 1);
  R.tube(R.bone(rf, [0.36, P + 0.26, 0.4], { surf: S.WOOD }), [[0.38, P - 0.75, 0.32], [0.36, P + 0.2, 0.42], [0.34, P + 1.15, 0.4]], [0.025, 0.028, 0.024], { sides: 7 });
  R.sheet(R.bone(rf, [0.34, P + 1.12, 0.4], { surf: S.ROCK }), [0.34, P + 1.1, 0.4], [[-0.08, 0.1], [0.16, 0.13], [0.45, 0.04], [0.7, -0.18], [0.82, -0.42], [0.58, -0.2], [0.32, -0.07], [0, -0.04]], [0, 0, 1], [0, 1, 0], 0.016);
  return R;
}

// the tomb-guard: long dead, in the bronze it was buried in, behind a tall helm with a light in the eyes, with a great blade in both hands
function tombguard() {
  const R = new Rig(), P = 1.0, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.IVORY, idle: 0.02, rate: 0.8 }); R.ell(pelvis, [0, P, 0], [0.16, 0.09, 0.11], { n: 12, rows: 6 });
  const kilt = R.bone(pelvis, [0, P, 0], { surf: S.CLOTH, axis: [1, 0, 0], idle: 0.05, rate: 1.2 }); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; R.sheet(k % 3 ? kilt : R.bone(kilt, [0, P, 0], { surf: S.HAZARD }), [sin(a) * 0.19, P + 0.02, cos(a) * 0.15], [[-0.075, 0], [0.075, 0], [0.085, -0.4], [0.02, -0.46 - 0.04 * (k % 2)], [-0.08, -0.38]], [cos(a), 0, -sin(a)], [sin(a) * -0.12, 1, cos(a) * -0.12], 0.008); }
  const torso = R.bone(pelvis, [0, P + 0.08, 0], { surf: S.HAZARD, atk: 0.35, idle: 0.025, rate: 0.7 });
  for (let k = 0; k < 4; k++) hoop(M(R.bone(torso, [0, P + 0.1, 0], { surf: S.IVORY })), [0, P + 0.14 + k * 0.055, 0], 0.1 + k * 0.015, 0.016, 0, { n: 14 });
  turned(M(torso), [0, P + 0.32, 0], [[0.13, 0], [0.22, 0.08], [0.25, 0.22], [0.2, 0.32], [0.08, 0.36], [0, 0.36]], 0, { sides: 14 }); gem(M(R.bone(torso, [0, P + 0.5, 0.2], { surf: S.GLOW })), [0, P + 0.5, 0.235], 0.035, 0.06, 0, { dir: [0, 0, 1] });
  const head = R.bone(torso, [0, P + 0.7, 0], { surf: S.HAZARD, idle: 0.05, rate: 0.5, atk: -0.2 }); R.ell(R.bone(head, [0, P + 0.78, 0.04], { surf: S.IVORY }), [0, P + 0.78, 0.03], [0.09, 0.12, 0.1], { n: 12, rows: 8 });
  turned(M(head), [0, P + 0.76, -0.01], [[0.135, 0], [0.14, 0.12], [0.1, 0.24], [0.03, 0.34], [0, 0.36]], 0, { sides: 14 }); for (const x of [0]) block(M(head), [x, P + 0.77, 0.135], [0.014, 0.1, 0.014], 0, { bev: 0.004 });
  const crest = R.bone(head, [0, P + 1.05, 0], { surf: S.CLOTH }); for (let k = 0; k < 6; k++) R.tube(crest, [[0, P + 1.08 - k * 0.012, 0.02 - k * 0.03], [0, P + 1.24 - k * 0.03, -0.08 - k * 0.06], [0, P + 1.16 - k * 0.06, -0.2 - k * 0.06]], [0.016, 0.02, 0.003], { sides: 5 });
  const eyes = R.bone(head, [0, P + 0.8, 0.12], { surf: S.GLOW }); R.sides(() => R.ell(eyes, [0.042, P + 0.8, 0.122], [0.02, 0.011, 0.012], { n: 8, rows: 4 }));
  R.sides((s) => {
    leg2(R, pelvis, [0.1, P - 0.04, 0], [0.13, P - 0.48, 0.07], [0.12, 0.1, -0.02], [0.045, 0.036, 0.03], [[0.12, 0.05, 0.06], [0.055, 0.045, 0.14]], { ph: s > 0 ? 0 : PI, sw: 0.4, surf: S.IVORY, footSurf: S.HAZARD });
    turned(M(R.bone(torso, [0.27, P + 0.6, 0], { surf: S.HAZARD })), [0.27, P + 0.56, 0], [[0.15, 0], [0.13, 0.08], [0.05, 0.14], [0, 0.14]], 0, { sides: 12 });
  });
  const G = [0.1, P + 0.16, 0.36]; R.s = -1; arm2(R, torso, [0.27, P + 0.56, 0.02], [0.33, P + 0.26, 0.12], [-0.06, P + 0.08, 0.36], [0.04, 0.034, 0.03], { sw: 0.04, ph: 0, atk: -1.7, mode: 3, bend: 0, surf: S.IVORY });
  R.s = 1; const [, rf] = arm2(R, torso, [0.27, P + 0.56, 0.02], [0.35, P + 0.28, 0.12], G, [0.04, 0.034, 0.03], { sw: 0.04, ph: 0, atk: -1.7, mode: 3, bend: 0, surf: S.IVORY });
  rod(M(R.bone(rf, G, { surf: S.WOOD })), [0.03, P - 0.02, 0.36], [0.14, P + 0.26, 0.37], 0.022, 0); const bl = R.bone(rf, G, { surf: S.ROCK }); block(M(R.bone(rf, G, { surf: S.HAZARD })), [0.145, P + 0.28, 0.37], [0.15, 0.022, 0.03], 0, { roll: -0.37, bev: 0.008 });
  R.sheet(bl, [0.15, P + 0.3, 0.37], [[-0.055, 0], [0.055, 0], [0.075, 0.7], [0.1, 0.86], [0, 1.08], [-0.05, 0.8]], [cos(0.37), -sin(0.37), 0], [sin(0.37), cos(0.37), 0], 0.014);
  return R;
}

// the wraith: a shape of torn cloth with nothing in it but a cold light, long arms and longer fingers, that does not touch the ground
function wraith() {
  const R = new Rig(), P = 1.05;
  const body = R.bone(-1, [0, P, 0], { surf: S.CLOTH, idle: 0.06, rate: 1.1, atk: 0.45 });
  R.tube(body, [[0, P + 0.62, 0.05], [0, P + 0.4, 0], [0, P + 0.05, -0.05], [0, P - 0.3, -0.12]], [0.1, 0.19, 0.14, 0.16], { sides: 14 });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, x = sin(a), z = cos(a); let b = body; const L = 0.34 + 0.16 * ((k * 7) % 5) / 4; for (let q = 0; q < 3; q++) { const y = P - 0.1 - q * L * 0.75, r = 0.13 + q * 0.055, bk = -0.06 - q * 0.1; b = R.bone(b, [x * r, y, z * r + bk], { surf: S.CLOTH, axis: [z, 0, -x], ph: a * 3 + q, sw: 0.1, idle: 0.12, rate: 1.7 }); R.tube(b, [[x * r, y + 0.06, z * r + bk], [x * (r + 0.05), y - L * 0.76, z * (r + 0.05) + bk - 0.1]], [0.075 - q * 0.02, q > 1 ? 0.003 : 0.055 - q * 0.02], { sides: 5, smooth: 1, flat: 0.35 }); } }
  const head = R.bone(body, [0, P + 0.62, 0.05], { surf: S.CLOTH, idle: 0.12, rate: 0.8, atk: -0.4 });
  R.tube(head, [[0, P + 0.62, 0.02], [0, P + 0.8, 0.04], [0, P + 0.94, -0.02], [0, P + 0.96, -0.2], [0, P + 0.86, -0.38]], [0.11, 0.155, 0.12, 0.06, 0.004], { sides: 12 }); R.ell(R.bone(head, [0, P + 0.78, 0.14], { surf: S.DARK }), [0, P + 0.78, 0.13], [0.095, 0.13, 0.07], { n: 12, rows: 7 });
  const f = R.bone(head, [0, P + 0.8, 0.18], { surf: S.GLOW }); R.sides(() => R.tube(f, [[0.03, P + 0.8, 0.195], [0.075, P + 0.835, 0.17]], [0.016, 0.006], { sides: 6, smooth: 1 })); R.tube(f, [[0, P + 0.73, 0.198], [0, P + 0.68, 0.19]], [0.013, 0.005], { sides: 6, smooth: 1 });
  R.ell(R.bone(body, [0, P + 0.32, 0.12], { surf: S.GLOW, idle: 0.1, rate: 2 }), [0, P + 0.34, 0.165], [0.03, 0.09, 0.03], { n: 8, rows: 6 });
  R.sides((s) => {
    const [, a] = arm2(R, body, [0.18, P + 0.5, 0.03], [0.42, P + 0.36, 0.2], [0.34, P + 0.3, 0.56], [0.06, 0.05, 0.022], { sw: 0.06, ph: s, bend: 0, atk: s > 0 ? -1.1 : -0.7, mode: 2, idle: 0.12, rate: 0.9, surf: S.CLOTH });
    R.sheet(a, [0.4, P + 0.33, 0.32], [[-0.1, 0], [0.18, 0], [0.12, -0.3], [0.05, -0.2], [0, -0.42], [-0.06, -0.24]], [0, 0, 1], [0, 1, 0], 0.005); const fi = R.bone(a, [0.34, P + 0.3, 0.56], { surf: S.IVORY, idle: 0.1, rate: 2.2 }); R.ell(fi, [0.34, P + 0.3, 0.58], [0.035, 0.02, 0.05], { n: 8, rows: 5 });
    for (let k = -1; k <= 2; k++) R.tube(fi, [[0.34 + k * 0.018, P + 0.3, 0.61], [0.34 + k * 0.034, P + 0.33, 0.7], [0.34 + k * 0.036, P + 0.27, 0.8]], [0.011, 0.008, 0.001], { sides: 5 });
  });
  return R;
}

// the last Gatekeeper: a tall crowned king of black stone and bronze, a cloak of the dark behind, a staff with a dead gate at its head
function gatelord() {
  const R = new Rig(), P = 1.2, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.ROCK, idle: 0.02, rate: 0.7 }); R.ell(pelvis, [0, P, 0], [0.24, 0.15, 0.18], { n: 14, rows: 7 });
  const robe = R.bone(pelvis, [0, P, 0], { surf: S.CLOTH, axis: [1, 0, 0], idle: 0.03, rate: 1 }); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; R.sheet(R.bone(robe, [sin(a) * 0.24, P, cos(a) * 0.19], { surf: k % 5 ? S.CLOTH : S.HAZARD, axis: [cos(a), 0, -sin(a)], sw: 0.08, ph: a, idle: 0.03, rate: 1.3 }), [sin(a) * 0.25, P + 0.04, cos(a) * 0.2], [[-0.1, 0], [0.1, 0], [0.16, -0.85], [0.05, -0.98], [-0.03, -0.88], [-0.15, -0.95]], [cos(a), 0, -sin(a)], [sin(a) * -0.16, 1, cos(a) * -0.16], 0.01); }
  const torso = R.bone(pelvis, [0, P + 0.1, 0], { surf: S.ROCK, atk: 0.3, idle: 0.02, rate: 0.6 }); turned(M(torso), [0, P + 0.06, 0], [[0.18, 0], [0.24, 0.16], [0.36, 0.42], [0.34, 0.56], [0.14, 0.66], [0, 0.66]], 0, { sides: 16 });
  const plate = R.bone(torso, [0, P + 0.4, 0.2], { surf: S.HAZARD }); hoop(M(plate), [0, P + 0.18, 0], 0.255, 0.035, 0, { n: 24 }); hoop(M(plate), [0, P + 0.43, 0.3], 0.13, 0.02, 0, { dir: [0, 0.2, 1], n: 22 }); gem(M(R.bone(torso, [0, P + 0.43, 0.3], { surf: S.GLOW, axis: [0, 0, 1], rate: 0.8, mode: SPIN })), [0, P + 0.43, 0.31], 0.08, 0.05, 0, { dir: [0, 0, 1], sides: 5 });
  const head = R.bone(torso, [0, P + 0.72, 0.03], { surf: S.ROCK, idle: 0.05, rate: 0.5, atk: -0.2 }); R.ell(head, [0, P + 0.86, 0.05], [0.12, 0.17, 0.14], { n: 14, rows: 9 }); R.ell(R.bone(head, [0, P + 0.83, 0.15], { surf: S.DARK }), [0, P + 0.84, 0.13], [0.08, 0.1, 0.07], { n: 10, rows: 6 });
  const eyes = R.bone(head, [0, P + 0.88, 0.19], { surf: S.GLOW }); R.sides(() => R.ell(eyes, [0.036, P + 0.88, 0.195], [0.024, 0.01, 0.012], { n: 8, rows: 4 })); const crown = R.bone(head, [0, P + 0.98, 0.03], { surf: S.HAZARD }); hoop(M(crown), [0, P + 0.97, 0.04], 0.135, 0.022, 0, { n: 22 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, h = k % 3 === 0 ? 0.36 : 0.2; R.tube(crown, [[sin(a) * 0.135, P + 0.97, 0.04 + cos(a) * 0.135], [sin(a) * 0.175, P + 0.97 + h * 0.6, 0.04 + cos(a) * 0.175], [sin(a) * 0.15, P + 0.97 + h, 0.04 + cos(a) * 0.15]], [0.02, 0.015, 0.002], { sides: 5 }); }
  for (let k = -3; k <= 3; k++) { let b = torso; for (let q = 0; q < 4; q++) { const y = P + 0.62 - q * 0.42, x = k * (0.075 + q * 0.035), z = -0.2 - q * 0.09; b = R.bone(b, [x, y, z], { surf: S.CLOTH, axis: [1, 0, 0], ph: q * 0.8 + k * 0.4, sw: 0.06, idle: 0.05, rate: 1.2 }); R.sheet(b, [x, y, z], [[-0.08 - q * 0.012, 0.03], [0.08 + q * 0.012, 0.03], [0.09 + q * 0.015, -0.43], q > 2 ? [0, -0.5 + 0.05 * (k % 2)] : [0, -0.44], [-0.09 - q * 0.015, -0.43]], [1, 0, 0], [0, 1, 0.21], 0.008); } }
  R.sides((s) => {
    leg2(R, pelvis, [0.14, P - 0.05, 0], [0.18, P - 0.56, 0.08], [0.17, 0.1, -0.02], [0.11, 0.085, 0.07], [[0.17, 0.06, 0.07], [0.1, 0.06, 0.18]], { ph: s > 0 ? 0 : PI, sw: 0.3, lift: 0.6, surf: S.ROCK, footSurf: S.HAZARD });
    const pd = R.bone(torso, [0.36, P + 0.6, 0], { surf: S.HAZARD }); turned(M(pd), [0.38, P + 0.52, 0], [[0.2, 0], [0.2, 0.06], [0.12, 0.16], [0, 0.18]], 0, { sides: 14 }); for (let k = 0; k < 3; k++) R.tube(pd, [[0.44 + k * 0.03, P + 0.62, -0.08 + k * 0.08], [0.6 + k * 0.03, P + 0.8 - k * 0.04, -0.1 + k * 0.08]], [0.03, 0.002], { sides: 5, smooth: 1 });
  });
  R.s = -1; const [, lf] = arm2(R, torso, [0.38, P + 0.54, 0.02], [0.5, P + 0.2, 0.1], [0.42, P + 0.02, 0.36], [0.095, 0.08, 0.065], { sw: 0.18, ph: 0, atk: -1.2, mode: 2, bend: -0.2, surf: S.ROCK }); hand(R, lf, [0.42, P - 0.02, 0.38], 1.7, 0.5, -1);
  R.s = 1; const H = [0.5, P + 0.06, 0.34], [, rf] = arm2(R, torso, [0.38, P + 0.54, 0.02], [0.52, P + 0.22, 0.08], H, [0.095, 0.08, 0.065], { sw: 0.06, ph: PI, atk: -2.1, mode: 3, bend: 0, surf: S.ROCK }); hand(R, rf, H, 1.6, 1, 1);
  const st = R.bone(rf, H, { surf: S.DARK }), T = [0.5, P + 1.28, 0.36]; rod(M(st), [0.5, 0.08, 0.36], [0.5, P + 0.98, 0.36], 0.032, 0); hoop(M(R.bone(st, T, { surf: S.HAZARD })), T, 0.3, 0.04, 0, { dir: [0, 0, 1], n: 30 }); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + PI / 2; R.tube(st, [[T[0] + cos(a) * 0.32, T[1] + sin(a) * 0.32, T[2]], [T[0] + cos(a) * 0.45, T[1] + sin(a) * 0.45, T[2]]], [0.03, 0.002], { sides: 5, smooth: 1 }); }
  const sw = R.bone(st, T, { surf: S.GLOW, axis: [0, 0, 1], rate: 1.1, mode: SPIN }); for (let k = 0; k < 3; k++) R.tube(sw, Array.from({ length: 8 }, (_, j) => { const t = j / 7, a = (k / 3) * TAU + t * 3, r = 0.26 * (1 - t * 0.9); return [T[0] + cos(a) * r, T[1] + sin(a) * r, T[2]]; }), [0.02, 0.014, 0.004], { sides: 5, smooth: 1 });
  return R;
}

// one of Elderbough's choir: a slight figure in a long gown of leaves, its face a pale mask with the mouth open in song, and reeds that sound at its back
function singer() {
  const R = new Rig(), P = 0.98, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.CLOTH, idle: 0.05, rate: 1.2 }); R.tube(body, [[0, P + 0.42, 0], [0, P + 0.22, 0.01], [0, P + 0.02, 0], [0, P - 0.12, 0]], [0.1, 0.13, 0.1, 0.16], { sides: 14 });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, x = sin(a), z = cos(a); R.sheet(R.bone(body, [x * 0.12, P, z * 0.11], { surf: k % 3 ? S.CLOTH : S.LEAF, axis: [z, 0, -x], sw: 0.12, ph: a, idle: 0.05, rate: 1.5 }), [x * 0.13, P + 0.02, z * 0.12], [[-0.05, 0], [0.05, 0], [0.12, -0.6], [0.09, -0.87], [0, -1.005], [-0.1, -0.84], [-0.11, -0.6]], [z, 0, -x], [-x * 0.22, 1, -z * 0.22], 0.008); }
  const head = R.bone(body, [0, P + 0.46, 0], { surf: S.IVORY, idle: 0.14, rate: 0.9, atk: -0.35 }); R.tube(head, [[0, P + 0.4, 0], [0, P + 0.52, 0.02]], [0.04, 0.035], { sides: 8 }); R.ell(head, [0, P + 0.65, 0.03], [0.085, 0.14, 0.09], { n: 14, rows: 10 });
  const f = R.bone(head, [0, P + 0.6, 0.1], { surf: S.GLOW, idle: 0.05, rate: 3 }); R.ell(f, [0, P + 0.585, 0.108], [0.026, 0.042, 0.02], { n: 10, rows: 6 }); R.sides(() => R.ell(f, [0.036, P + 0.685, 0.108], [0.022, 0.009, 0.012], { n: 8, rows: 4 }));
  const reeds = R.bone(body, [0, P + 0.35, -0.12], { surf: S.WOOD, idle: 0.03, rate: 0.8 }); for (let k = -3; k <= 3; k++) { const h = 0.95 - abs(k) * 0.12; rod(M(reeds), [k * 0.035, P + 0.05, -0.15], [k * 0.13, P + h, -0.24], 0.018, 0); gem(M(R.bone(reeds, [k * 0.13, P + h, -0.24], { surf: S.GLOW })), [k * 0.13, P + h + 0.03, -0.24], 0.018, 0.05, 0, { sides: 5 }); }
  const hair = R.bone(head, [0, P + 0.75, 0], { surf: S.LEAF, idle: 0.06, rate: 1.1 }); for (let k = 0; k < 9; k++) { const a = PI * 0.55 + (k / 8) * PI * 0.9 * 1.0, x = sin(a), z = cos(a); R.sheet(hair, [x * 0.07, P + 0.77, z * 0.07], [[-0.035, 0], [0.035, 0], [0.05, -0.25], [0, -0.42], [-0.04, -0.22]], [z, 0, -x], [-x * 0.3, 1, -z * 0.3], 0.005); }
  R.sides((s) => { const [, a] = arm2(R, body, [0.12, P + 0.36, 0], [0.32, P + 0.36, 0.1], [0.46, P + 0.58, 0.24], [0.036, 0.03, 0.022], { sw: 0.05, ph: s, bend: 0, idle: 0.16, rate: 0.9, atk: s > 0 ? -0.6 : -0.6, mode: 2, surf: S.IVORY }); hand(R, a, [0.46, P + 0.62, 0.25], 0.7, 0.2, 1); R.sheet(R.bone(a, [0.36, P + 0.42, 0.14], { surf: S.CLOTH, idle: 0.1, rate: 1.3 }), [0.36, P + 0.43, 0.14], [[-0.1, 0], [0.12, 0], [0.05, -0.42], [-0.04, -0.5]], [0.7, 0, 0.7], [0, 1, 0], 0.005); });
  return R;
}
// the root-strangler: a knot of roots with a mouth in it, that hauls itself about on some and clutches with the rest
function strangler() {
  const R = new Rig(), P = 0.6, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.05, rate: 1.1, atk: 0.25 }); R.ell(body, [0, P, 0], [0.32, 0.3, 0.3], { n: 14, rows: 9 });
  for (let k = 0; k < 9; k++) { const a = k * 2.4, u = -0.2 + (k % 4) * 0.13; R.tube(body, Array.from({ length: 6 }, (_, q) => { const b = a + q * 0.55, h = u + 0.1 * sin(q * 1.3 + k); return [cos(b) * 0.33, P + h, sin(b) * 0.31]; }), [0.03, 0.055, 0.06, 0.055, 0.045, 0.01], { sides: 6 }); }
  const jaw = R.bone(body, [0, P + 0.05, 0.12], { surf: S.WOOD, axis: [1, 0, 0], idle: 0.12, rate: 1.8, atk: 0.7, mode: 1 }); R.ell(jaw, [0, P - 0.06, 0.26], [0.17, 0.07, 0.14], { n: 12, rows: 6 }); gem(M(R.bone(body, [0, P + 0.05, 0.22], { surf: S.GLOW })), [0, P + 0.05, 0.24], 0.13, 0.1, 0, { dir: [0, 0, 1], sides: 8 });
  const th = R.bone(body, [0, P, 0.2], { surf: S.IVORY }); for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2; R.tube(th, [[sin(a) * 0.17, P + 0.15, 0.22 + cos(a) * 0.1], [sin(a) * 0.15, P + 0.04, 0.24 + cos(a) * 0.12]], [0.02, 0.002], { sides: 5 }); R.tube(jaw, [[sin(a) * 0.15, P - 0.03, 0.24 + cos(a) * 0.12], [sin(a) * 0.14, P + 0.06, 0.25 + cos(a) * 0.12]], [0.018, 0.002], { sides: 5 }); }
  for (let k = 0; k < 6; k++) { // walking roots
    const a = (k / 6) * TAU + 0.5, x = sin(a), z = cos(a), h = R.bone(body, [x * 0.24, P - 0.1, z * 0.24], { surf: S.WOOD, axis: [z, 0, -x], ph: k * PI, sw: 0.28, lift: 0.3 }); R.tube(h, [[x * 0.22, P - 0.05, z * 0.22], [x * 0.5, P + 0.02, z * 0.5], [x * 0.68, 0.22, z * 0.68], [x * 0.86, 0.012, z * 0.86]], [0.09, 0.07, 0.045, 0.012], { sides: 7 });
  }
  R.sides((s) => { let b = body; const Q = [[0.2, P + 0.2, 0.08], [0.42, P + 0.62, 0.12], [0.5, P + 0.98, 0.34], [0.36, P + 1.08, 0.66], [0.22, P + 0.92, 0.84]]; for (let q = 0; q < 4; q++) { b = R.bone(b, Q[q], { surf: S.WOOD, axis: [1, 0, 0.3 * s], ph: s + q * 0.6, sw: 0.08, idle: 0.14, rate: 1.5, atk: q ? 0.28 : 0.55, mode: 2 }); R.tube(b, [Q[q], Q[q + 1]], [0.085 - q * 0.02, q === 3 ? 0.004 : 0.068 - q * 0.02], { sides: 7, smooth: 1 }); R.tube(R.bone(b, Q[q], { surf: S.IVORY }), [Q[q], add(Q[q], [0.1, 0.03, 0.07])], [0.02, 0.001], { sides: 4 }); } });
  const lf = R.bone(body, [0, P + 0.28, -0.1], { surf: S.LEAF, idle: 0.08, rate: 1.4 }); for (let k = 0; k < 7; k++) { const a = k * 0.9; R.sheet(lf, [cos(a) * 0.12, P + 0.24, sin(a) * 0.12 - 0.06], [[0, 0], [0.05, 0.12], [0, 0.28], [-0.05, 0.12]], [-sin(a), 0, cos(a)], unit([cos(a) * 0.6, 1, sin(a) * 0.6]), 0.005); }
  return R;
}
// the Hollow Elder: a king grown out of a tree, dead to the heart and lit by what killed it; a crown of bare boughs, long arms, and a cage of ribs with nothing in it but the blight
function hollow() {
  const R = new Rig(), P = 1.22, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.02, rate: 0.6 }); R.ell(pelvis, [0, P, 0], [0.24, 0.17, 0.19], { n: 12, rows: 7 });
  const torso = R.bone(pelvis, [0, P + 0.08, 0], { surf: S.WOOD, atk: 0.28, idle: 0.025, rate: 0.6 }); R.tube(torso, [[0, P, -0.08], [0, P + 0.3, -0.14], [0, P + 0.62, -0.08], [0, P + 0.78, 0]], [0.16, 0.13, 0.17, 0.1], { sides: 11 });
  R.sides(() => { for (let k = 0; k < 5; k++) { const y = P + 0.2 + k * 0.1, w = 0.27 + 0.05 * sin(k * 0.9); R.tube(torso, [[0.05, y + 0.06, -0.14], [w, y + 0.04, -0.02], [w * 0.85, y - 0.01, 0.17], [0.05, y - 0.05, 0.24]], [0.05, 0.05, 0.04, 0.018], { sides: 7 }); } R.tube(torso, [[0, P + 0.7, -0.04], [0.24, P + 0.72, 0], [0.42, P + 0.64, 0]], [0.13, 0.12, 0.1], { sides: 9 }); });
  gem(M(R.bone(torso, [0, P + 0.42, 0.02], { surf: S.GLOW, axis: [0, 1, 0], rate: 0.6, mode: SPIN })), [0, P + 0.42, 0.03], 0.13, 0.24, 0, { sides: 7 });
  const head = R.bone(torso, [0, P + 0.8, 0.04], { surf: S.IVORY, idle: 0.05, rate: 0.5, atk: -0.2 }); R.ell(head, [0, P + 0.94, 0.1], [0.11, 0.18, 0.12], { n: 14, rows: 9 }); R.tube(R.bone(head, [0, P + 0.82, 0.16], { surf: S.MOSS, idle: 0.05, rate: 1.1 }), [[0, P + 0.84, 0.18], [0.02, P + 0.62, 0.26], [0, P + 0.4, 0.27]], [0.08, 0.06, 0.006], { sides: 7 });
  const eye = R.bone(head, [0, P + 0.97, 0.2], { surf: S.GLOW }); R.sides(() => R.ell(eye, [0.045, P + 0.97, 0.2], [0.028, 0.014, 0.015], { n: 8, rows: 4 })); const cr = R.bone(head, [0, P + 1.08, 0.06], { surf: S.WOOD });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, h = 0.34 + 0.2 * ((k * 5) % 3) / 2, x = sin(a), z = cos(a); R.tube(cr, [[x * 0.09, P + 1.04, 0.07 + z * 0.09], [x * 0.2, P + 1.04 + h * 0.5, 0.06 + z * 0.2], [x * 0.26, P + 1.04 + h, 0.05 + z * 0.22]], [0.03, 0.02, 0.003], { sides: 5 }); R.tube(cr, [[x * 0.19, P + 1.03 + h * 0.5, 0.06 + z * 0.19], [x * 0.33, P + 1.1 + h * 0.6, 0.06 + z * 0.3]], [0.014, 0.002], { sides: 4 }); }
  for (let k = 0; k < 11; k++) { const a = PI * 0.5 + (k / 10) * PI, x = sin(a), z = cos(a); let b = torso; for (let q = 0; q < 3; q++) { const y = P + 0.6 - q * 0.5, r = 0.27 + q * 0.09; b = R.bone(b, [x * r, y, z * r * 0.8 - 0.04], { surf: k % 3 ? S.CLOTH : S.MOSS, axis: [z, 0, -x], ph: a + q * 0.7, sw: 0.05, idle: 0.04, rate: 1 }); R.sheet(b, [x * r, y, z * r * 0.8 - 0.04], [[-0.09, 0.02], [0.09, 0.02], [0.1, -0.46], [0.02, q > 1 ? -0.58 : -0.52], [-0.08, -0.48]], [z, 0, -x], [-x * 0.17, 1, -z * 0.17], 0.01); } }
  R.sides((s) => {
    leg2(R, pelvis, [0.15, P - 0.05, 0], [0.22, P - 0.56, 0.1], [0.19, 0.12, -0.02], [0.13, 0.1, 0.085], [[0.19, 0.07, 0.05], [0.12, 0.07, 0.15]], { ph: s > 0 ? 0 : PI, sw: 0.3, lift: 0.6, surf: S.WOOD });
    const [, lo] = arm2(R, torso, [0.42, P + 0.64, 0], [0.58, P + 0.22, 0.1], [0.52, P - 0.16, 0.36], [0.1, 0.08, 0.06], { sw: 0.2, ph: s > 0 ? PI : 0, atk: s > 0 ? -2 : -1.2, mode: 2, bend: -0.15, surf: S.WOOD }); R.ell(lo, [0.52, P - 0.2, 0.38], [0.075, 0.08, 0.07], { n: 9, rows: 6 }); for (let f = 0; f < 4; f++) { const x = 0.52 + (f - 1.5) * 0.045; R.tube(lo, [[x, P - 0.24, 0.4], [x + (f - 1.5) * 0.02, P - 0.42, 0.48], [x + (f - 1.5) * 0.02, P - 0.56, 0.44]], [0.026, 0.02, 0.002], { sides: 6 }); }
    const m = R.bone(torso, [0.38, P + 0.7, 0], { surf: S.MOSS }); for (let k = 0; k < 4; k++) R.ell(m, [0.3 + k * 0.06, P + 0.74 - k * 0.02, 0.05 - (k % 2) * 0.12], [0.09, 0.055, 0.09], { n: 8, rows: 5 }); for (let k = 0; k < 3; k++) R.tube(R.bone(torso, [0.42, P + 0.7, 0], { surf: S.WOOD }), [[0.4 + k * 0.03, P + 0.7, -0.06 + k * 0.05], [0.54 + k * 0.05, P + 0.96 - k * 0.06, -0.14 + k * 0.09]], [0.03, 0.002], { sides: 5 });
  });
  return R;
}

// the bramble-lynx: a cat grown out of briar, thorns down its back, a ruff of leaves
function lynx() {
  const R = new Rig(), H = 0.72;
  const body = R.bone(-1, [0, H, 0], { surf: S.WOOD, idle: 0.012, rate: 1.9 });
  R.loft(body, [[0.5, H + 0.04, 0.07, 0.09], [0.4, H + 0.02, 0.13, 0.17], [0.15, H, 0.14, 0.17], [-0.15, H + 0.03, 0.11, 0.13], [-0.4, H + 0.04, 0.13, 0.15], [-0.52, H + 0.03, 0.06, 0.07]], { nk: 16 });
  for (let k = 0; k < 5; k++) R.tube(body, Array.from({ length: 6 }, (_, q) => { const a = k * 1.26 + q * 0.75, z = 0.42 - q * 0.17; return [cos(a) * 0.145, H + 0.02 + sin(a) * 0.17, z]; }), [0.012, 0.022, 0.024, 0.022, 0.018, 0.006], { sides: 5 }); // the briar it is wound from
  const thorn = R.bone(body, [0, H, 0], { surf: S.IVORY }); for (let k = 0; k < 9; k++) { const z = 0.36 - k * 0.1, y = H + 0.15, h = 0.16 - abs(k - 3) * 0.012; R.tube(thorn, [[0, y, z], [0.03 * (k % 2 ? 1 : -1), y + h * 0.6, z - 0.05], [0.05 * (k % 2 ? 1 : -1), y + h, z - 0.12]], [0.024, 0.014, 0.001], { sides: 5 }); }
  const NP = [[0, H + 0.1, 0.42], [0, H + 0.24, 0.58]], [neck] = chain(R, body, NP, [0.11, 0.09], { axis: [1, 0, 0], idle: 0.05, rate: 1.1, surf: S.WOOD, atk: () => 0.35 });
  const hp = NP[1], [head] = snapHead(R, neck, hp, add(hp, [0, 0.03, 0.07]), [0.105, 0.095, 0.11], add(hp, [0, -0.02, 0.23]), { tr: 0.055, teeth: 4, jaw: 0.75, surf: S.WOOD });
  const ear = R.bone(head, hp, { surf: S.LEAF, idle: 0.08, rate: 2.7 }), ruff = R.bone(neck, NP[0], { surf: S.LEAF, idle: 0.05, rate: 1.6 });
  R.sides(() => { const c = add(hp, [0.06, 0.1, 0.03]); R.sheet(ear, c, [[-0.04, 0], [0.05, 0], [0.035, 0.12], [0.02, 0.25], [-0.02, 0.12]], unit([1, 0, -0.5]), unit([0.35, 1, -0.15]), 0.005); });
  for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, d = [cos(a), sin(a), 0], l = 0.2 + 0.05 * (k % 3); R.sheet(ruff, add([0, H + 0.18, 0.5], mul(d, 0.075)), [[0, 0], [0.045, l * 0.45], [0, l], [-0.045, l * 0.45]], [-d[1], d[0], 0], unit([d[0], d[1], -0.75]), 0.004); }
  R.sides((s) => { paw(R, body, 0.12, 0.34, H, false, s > 0 ? 0 : PI, { sw: 0.5, atk: -0.8 }); paw(R, body, 0.12, -0.36, H, true, s > 0 ? PI * 0.85 : PI * 1.85, { sw: 0.5 }); });
  const T = [[0, H + 0.08, -0.48], [0, H + 0.16, -0.68], [0, H + 0.3, -0.84], [0, H + 0.5, -0.92]], tl = chain(R, body, T, [0.045, 0.035, 0.026, 0.02], { axis: [0, 1, 0], sw: 0.12, idle: 0.2, rate: 1.7, surf: S.WOOD });
  R.ell(R.bone(tl[2], T[3], { surf: S.GLOW }), add(T[3], [0, 0.05, 0]), [0.045, 0.07, 0.045], { n: 9, rows: 6 });
  return R;
}

// the choir-bloom: a great bell of a flower that walks on its roots, and three buds that sing with it
function choir() {
  const R = new Rig(), P = 0.45;
  const body = R.bone(-1, [0, P, 0], { surf: S.WOOD, idle: 0.04, rate: 0.9 });
  R.tube(body, [[0, P - 0.12, 0], [0, P + 0.15, 0], [0.03, P + 0.5, 0.02], [0, P + 0.85, 0.06]], [0.2, 0.15, 0.09, 0.07], { sides: 12 });
  for (let k = 0; k < 6; k++) { // roots for legs, out all round
    const a = (k / 6) * TAU + 0.3, x = sin(a), z = cos(a), kn = [x * 0.34, P + 0.02, z * 0.34], th = R.bone(body, [x * 0.12, P - 0.05, z * 0.12], { axis: [0, 1, 0], ph: k * PI, sw: 0.28, surf: S.WOOD });
    R.tube(th, [[x * 0.1, P - 0.05, z * 0.1], kn], [0.075, 0.055], { sides: 8, smooth: 1 });
    const sh = R.bone(th, kn, { axis: [-z, 0, x], ph: k * PI, lift: 0.4, surf: S.WOOD }); R.ell(sh, kn, [0.056, 0.056, 0.056], { n: 8, rows: 5 }); R.tube(sh, [kn, [x * 0.47, 0.18, z * 0.47], [x * 0.6, 0.0, z * 0.6]], [0.052, 0.038, 0.006], { sides: 7 });
  }
  const leaf = R.bone(body, [0, P + 0.3, 0], { surf: S.LEAF, idle: 0.05, rate: 1.4 }); for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.5, d = [sin(a), 0, cos(a)]; R.sheet(leaf, [d[0] * 0.07, P + 0.28 + 0.03 * k, d[2] * 0.07], [[0, 0], [0.09, 0.18], [0.05, 0.36], [0, 0.46], [-0.05, 0.36], [-0.09, 0.18]], [d[2], 0, -d[0]], unit([d[0], 0.45, d[2]]), 0.005); }
  const H = [0, P + 0.86, 0.06], ax = unit([0, 0.55, 0.83]), u = [1, 0, 0], v = cross(ax, u); // the bell looks forward and up
  const head = R.bone(body, H, { surf: S.HIDE, idle: 0.09, rate: 0.8, atk: -0.35 }); R.ell(head, H, [0.12, 0.12, 0.12], { n: 12, rows: 7 });
  R.ell(R.bone(head, H, { surf: S.GLOW }), add(H, mul(ax, 0.11)), [0.085, 0.085, 0.085], { n: 12, rows: 7 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU, d = add(mul(u, cos(a)), mul(v, sin(a))), side = add(mul(u, -sin(a)), mul(v, cos(a))), inn = k % 2, p = R.bone(head, add(H, mul(d, 0.08)), { axis: side, surf: S.HIDE, idle: 0.07, rate: 1.5, ph: inn * 1.5, atk: 0.35, mode: 2 }), l = inn ? 0.42 : 0.54;
    R.sheet(p, add(H, mul(d, 0.08)), [[-0.05, 0], [0.05, 0], [0.13, l * 0.45], [0.1, l * 0.8], [0, l], [-0.1, l * 0.8], [-0.13, l * 0.45]], side, unit(add(mul(d, 0.8), mul(ax, inn ? 0.75 : 0.5))), 0.007);
  }
  const st = R.bone(head, H, { surf: S.GLOW, idle: 0.1, rate: 2.2 }); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU, d = add(mul(u, cos(a) * 0.09), mul(v, sin(a) * 0.09)), t = add(add(H, mul(ax, 0.42)), mul(d, 1.6)); R.tube(st, [add(add(H, mul(ax, 0.1)), mul(d, 0.4)), t], [0.01, 0.007], { sides: 4, smooth: 1 }); R.ell(st, t, [0.024, 0.024, 0.024], { n: 7, rows: 4 }); }
  for (let k = 0; k < 3; k++) { // the buds
    const a = [2.3, 3.6, 4.7][k], d = [sin(a), 0, cos(a)], b0 = [d[0] * 0.08, P + 0.4, d[2] * 0.08], b1 = [d[0] * 0.32, P + 0.75 + k * 0.08, d[2] * 0.32], b2 = [d[0] * 0.38, P + 1.0 + k * 0.1, d[2] * 0.38];
    const s1 = R.bone(body, b0, { surf: S.WOOD, axis: [d[2], 0, -d[0]], idle: 0.12, rate: 1.2, ph: k * 2.1 }); R.tube(s1, [b0, b1, b2], [0.035, 0.028, 0.02], { sides: 7 });
    const bud = R.bone(s1, b2, { surf: S.HIDE, idle: 0.15, rate: 1.7, ph: k }); R.tube(bud, [add(b2, [0, -0.03, 0]), add(b2, [0, 0.06, 0]), add(b2, [0, 0.17, 0]), add(b2, [0, 0.24, 0])], [0.03, 0.075, 0.06, 0.004], { sides: 9 }); R.ell(R.bone(bud, b2, { surf: S.GLOW }), add(b2, [0, 0.21, 0]), [0.028, 0.045, 0.028], { n: 8, rows: 5 });
  }
  return R;
}

// the Boiler-Ram: a locomotive's boiler on four iron legs, a wedge of a prow before it, the fire showing through the door behind
function ram() {
  const R = new Rig(), P = 0.88, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.PLATE, idle: 0.015, rate: 2.4, atk: -0.12 }), dark = R.bone(body, [0, P, 0], { surf: S.DARK }), hz = R.bone(body, [0, P, 0], { surf: S.HAZARD });
  turned(M(body), [0, P, -0.62], [[0, 0], [0.33, 0], [0.37, 0.05], [0.37, 1.1], [0.32, 1.2], [0, 1.24]], 0, { dir: [0, 0, 1], sides: 20 });
  for (const z of [-0.5, -0.15, 0.2, 0.48]) hoop(M(dark), [0, P, z], 0.375, 0.022, 0, { dir: [0, 0, 1], n: 24 });
  R.sides(() => { for (let k = 0; k < 9; k++) R.ell(dark, [0.376 * cos(0.5 + (k % 3) * 0.3), P + 0.376 * sin(0.5 + (k % 3) * 0.3), -0.32 + floor(k / 3) * 0.34], [0.018, 0.018, 0.018], { n: 6, rows: 4 }); rod(M(dark), [0.4, P - 0.1, -0.5], [0.4, P - 0.1, 0.5], 0.035, 0); });
  const fire = R.bone(body, [0, P, -0.6], { surf: S.GLOW }); turned(M(fire), [0, P - 0.02, -0.6], [[0, 0], [0.22, 0], [0.2, 0.05], [0, 0.05]], 0, { dir: [0, 0, -1], sides: 14 }); for (let k = -2; k <= 2; k++) rod(M(dark), [k * 0.075, P - 0.24, -0.67], [k * 0.075, P + 0.2, -0.67], 0.014, 0); hoop(M(dark), [0, P - 0.02, -0.65], 0.24, 0.03, 0, { dir: [0, 0, 1], n: 18 });
  turned(M(dark), [0, P + 0.32, 0.26], [[0.09, 0], [0.09, 0.3], [0.15, 0.4], [0.15, 0.46], [0.1, 0.46], [0.09, 0.32], [0, 0.32]], 0, { sides: 14 }); turned(M(hz), [0, P + 0.32, -0.16], [[0.13, 0], [0.13, 0.08], [0.09, 0.16], [0, 0.19]], 0, { sides: 14 });
  const neck = R.bone(body, [0, P, 0.55], { surf: S.DARK, atk: 0.3, idle: 0.03, rate: 1.2 }); R.sides(() => rod(M(neck), [0.17, P, 0.5], [0.2, P - 0.06, 0.92], 0.06, 0));
  const prow = R.bone(neck, [0, P - 0.05, 0.95], { surf: S.PLATE }); block(M(prow), [0, P - 0.1, 1.0], [0.52, 0.36, 0.13], 0, { bev: 0.03, warp: (x, y, z) => [x * (1 - 0.12 * (y > 0)), y, z + 0.26 * (1 - abs(x) / 0.52) - 0.1 * (y > 0)] });
  const edge = R.bone(prow, [0, P, 1], { surf: S.HAZARD }); block(M(edge), [0, P - 0.42, 1.02], [0.54, 0.05, 0.15], 0, { bev: 0.015, warp: (x, y, z) => [x, y, z + 0.28 * (1 - abs(x) / 0.54)] });
  R.sides(() => { for (let k = 0; k < 2; k++) R.tube(R.bone(prow, [0.3, P + 0.2, 1], { surf: S.IVORY }), [[0.2 + k * 0.2, P + 0.14 - k * 0.16, 1.12 - k * 0.1], [0.25 + k * 0.23, P + 0.2 - k * 0.16, 1.32 - k * 0.1], [0.24 + k * 0.22, P + 0.32 - k * 0.14, 1.46 - k * 0.1]], [0.05, 0.035, 0.003], { sides: 7 }); });
  const eye = R.bone(neck, [0, P + 0.2, 0.72], { surf: S.GLOW }); block(M(neck), [0, P + 0.2, 0.66], [0.17, 0.09, 0.12], 0, { bev: 0.03 }); R.sides(() => R.ell(eye, [0.09, P + 0.22, 0.785], [0.04, 0.03, 0.02], { n: 8, rows: 5 }));
  R.sides((s) => { for (const [z, ph] of [[0.36, 0], [-0.42, PI]]) { leg2(R, body, [0.36, P - 0.12, z], [0.46, 0.45, z + 0.12], [0.45, 0.12, z - 0.04], [0.1, 0.08, 0.06], [[0.45, 0.06, z + 0.03], [0.12, 0.06, 0.16]], { ph: ph + (s > 0 ? 0 : PI), sw: 0.42, lift: 0.8, surf: S.DARK }); } });
  return R;
}

// the Beam-Lancer: a slim walker of alloy, for a head a long lens in a gimbal that it sights along
function lancer() {
  const R = new Rig(), P = 1.02, M = (b) => on(R, b);
  const pelvis = R.bone(-1, [0, P, 0], { surf: S.ALLOY, idle: 0.02, rate: 1.1 }); R.ell(pelvis, [0, P, 0], [0.17, 0.11, 0.14], { n: 14, rows: 8 });
  const torso = R.bone(pelvis, [0, P + 0.06, 0], { surf: S.ALLOY, axis: [0, 1, 0], idle: 0.06, rate: 0.7 }); turned(M(torso), [0, P + 0.06, 0], [[0.07, 0], [0.09, 0.12], [0.2, 0.28], [0.19, 0.4], [0.08, 0.47], [0, 0.47]], 0, { sides: 14 });
  hoop(M(R.bone(torso, [0, P + 0.3, 0], { surf: S.GLOW })), [0, P + 0.33, 0], 0.202, 0.012, 0, { n: 24 });
  const wing = R.bone(torso, [0, P + 0.4, -0.12], { surf: S.GLASS }); R.sides(() => R.sheet(wing, [0.12, P + 0.4, -0.16], [[0, 0], [0.1, 0.5], [0.42, 0.62], [0.5, 0.2], [0.26, -0.18]], unit([1, 0, -0.35]), [0, 1, 0], 0.012));
  const fork = R.bone(torso, [0, P + 0.48, 0], { surf: S.DARK, axis: [0, 1, 0], idle: 0.1, rate: 0.6 }); R.sides(() => R.tube(fork, [[0, P + 0.46, 0], [0.16, P + 0.5, 0], [0.17, P + 0.66, 0]], [0.035, 0.03, 0.03], { sides: 7 }));
  const gun = R.bone(fork, [0, P + 0.64, 0], { surf: S.ALLOY, atk: -0.18 }); turned(M(gun), [0, P + 0.64, -0.34], [[0, 0], [0.08, 0], [0.12, 0.06], [0.12, 0.42], [0.075, 0.5], [0.06, 1.0], [0.1, 1.06], [0.1, 1.13], [0.05, 1.13], [0, 1.08]], 0, { dir: [0, 0, 1], sides: 14 });
  for (const z of [0.3, 0.46, 0.62]) hoop(M(R.bone(gun, [0, P + 0.64, z], { surf: S.MIRROR, axis: [0, 0, 1], rate: 1.6, mode: SPIN })), [0, P + 0.64, z], 0.13 - 0.05 * (z - 0.3), 0.013, 0, { dir: [0, 0, 1], n: 20 });
  R.ell(R.bone(gun, [0, P + 0.64, 0.78], { surf: S.GLOW }), [0, P + 0.64, 0.775], [0.05, 0.05, 0.03], { n: 12, rows: 7 }); R.ell(R.bone(gun, [0, P + 0.8, 0], { surf: S.GLOW }), [0, P + 0.775, 0.06], [0.035, 0.03, 0.05], { n: 9, rows: 6 });
  R.sides((s) => { leg2(R, pelvis, [0.13, P - 0.03, 0], [0.19, P - 0.42, -0.14], [0.18, 0.14, 0.08], [0.065, 0.045, 0.032], [[0.18, 0.05, 0.12], [0.06, 0.05, 0.16]], { ph: s > 0 ? 0 : PI, sw: 0.42, surf: S.ALLOY }); arm2(R, torso, [0.2, P + 0.36, 0.02], [0.3, P + 0.12, 0.06], [0.24, P + 0.02, 0.26], [0.04, 0.032, 0.022], { ph: s > 0 ? PI : 0, sw: 0.2, bend: -0.2, surf: S.DARK }); });
  return R;
}

// the Grave-Caller: bent under a cope of bones, a stag's skull for a face, and a staff hung with a lamp that burns green
function caller() {
  const R = new Rig(), P = 1.0, M = (b) => on(R, b);
  const body = R.bone(-1, [0, P, 0], { surf: S.CLOTH, idle: 0.03, rate: 0.9, atk: -0.18 });
  R.tube(body, [[0, P + 0.56, 0.16], [0, P + 0.4, 0.02], [0, P, -0.06], [0, P - 0.4, -0.04]], [0.14, 0.23, 0.2, 0.25], { sides: 16 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, x = sin(a), z = cos(a), b = R.bone(body, [x * 0.2, P - 0.3, z * 0.2 - 0.04], { surf: S.CLOTH, axis: [z, 0, -x], ph: a * 2, sw: 0.16, idle: 0.05, rate: 1.3 }); R.tube(b, [[x * 0.19, P - 0.25, z * 0.19 - 0.04], [x * 0.26, P - 0.62, z * 0.26 - 0.05], [x * 0.31, 0.012 + 0.09 * (k % 2), z * 0.31 - 0.07]], [0.1, 0.095, 0.012], { sides: 6 }); }
  const rib = R.bone(body, [0, P + 0.4, 0], { surf: S.IVORY }); R.sides(() => { for (let k = 0; k < 4; k++) R.tube(rib, [[0.03, P + 0.56 - k * 0.1, -0.2 - 0.02 * k], [0.24 - k * 0.012, P + 0.5 - k * 0.1, -0.04], [0.15, P + 0.43 - k * 0.1, 0.2]], [0.02, 0.022, 0.008], { sides: 6 }); });
  for (let k = 0; k < 6; k++) R.ell(rib, [0, P + 0.62 - k * 0.1, -0.2 - 0.03 * sin(k)], [0.035, 0.035, 0.045], { n: 7, rows: 5 });
  const head = R.bone(body, [0, P + 0.56, 0.18], { surf: S.IVORY, idle: 0.08, rate: 0.6, atk: -0.35 }); R.ell(R.bone(head, [0, P + 0.66, 0.16], { surf: S.CLOTH }), [0, P + 0.66, 0.13], [0.16, 0.17, 0.15], { n: 14, rows: 8 });
  R.tube(head, [[0, P + 0.72, 0.18], [0, P + 0.68, 0.3], [0, P + 0.58, 0.44], [0, P + 0.53, 0.52]], [0.1, 0.09, 0.05, 0.03], { sides: 12 });
  const eyes = R.bone(head, [0, P + 0.7, 0.28], { surf: S.GLOW }); R.sides(() => { R.ell(eyes, [0.07, P + 0.7, 0.295], [0.022, 0.024, 0.024], { n: 8, rows: 5 }); const an = R.bone(head, [0.07, P + 0.8, 0.18], { surf: S.ANTLER }), T = [[0.06, P + 0.78, 0.18], [0.2, P + 0.98, 0.1], [0.3, P + 1.2, 0.12], [0.26, P + 1.42, 0.2]]; R.tube(an, T, [0.026, 0.022, 0.017, 0.003], { sides: 7 }); for (const [p, q] of [[1, [0.3, P + 1.02, 0.28]], [2, [0.46, P + 1.32, 0.08]]]) R.tube(an, [T[p], q], [0.017, 0.002], { sides: 6, smooth: 1 }); });
  R.s = -1; const [, lf] = arm2(R, body, [0.2, P + 0.48, 0.06], [0.34, P + 0.2, 0.18], [0.28, P + 0.24, 0.46], [0.07, 0.065, 0.07], { sw: 0.08, ph: 0, bend: 0, atk: -0.9, mode: 2, idle: 0.08, surf: S.CLOTH }); hand(R, R.bone(lf, [0.28, P + 0.24, 0.48], { surf: S.IVORY }), [0.28, P + 0.24, 0.52], 1.2, 0.3, 1);
  R.s = 1; const [, rf] = arm2(R, body, [0.2, P + 0.48, 0.06], [0.36, P + 0.24, 0.12], [0.36, P + 0.26, 0.38], [0.07, 0.065, 0.07], { sw: 0.06, ph: PI, bend: 0, atk: -0.35, mode: 2, surf: S.CLOTH }); hand(R, R.bone(rf, [0.36, P + 0.26, 0.4], { surf: S.IVORY }), [0.36, P + 0.25, 0.43], 1.2, 1.2, 1);
  const st = R.bone(rf, [0.36, P + 0.22, 0.43], { surf: S.WOOD }); R.tube(st, [[0.38, 0.02, 0.4], [0.35, P + 0.2, 0.43], [0.37, P + 0.95, 0.4], [0.3, P + 1.16, 0.46], [0.2, P + 1.1, 0.56]], [0.022, 0.026, 0.024, 0.02, 0.008], { sides: 7 });
  const lamp = R.bone(st, [0.2, P + 1.1, 0.56], { surf: S.DARK, idle: 0.2, rate: 1.4 }); rod(M(lamp), [0.2, P + 1.1, 0.56], [0.2, P + 0.98, 0.56], 0.006, 0); for (const y of [0.97, 0.76]) turned(M(lamp), [0.2, P + y, 0.56], [[0, 0], [0.07, 0], [0.05, 0.03], [0, 0.04]], 0, { sides: 6, flat: true }); for (let k = 0; k < 4; k++) { const a = k * PI / 2; rod(M(lamp), [0.2 + sin(a) * 0.055, P + 0.77, 0.56 + cos(a) * 0.055], [0.2 + sin(a) * 0.055, P + 0.97, 0.56 + cos(a) * 0.055], 0.006, 0); }
  gem(M(R.bone(lamp, [0.2, P + 0.87, 0.56], { surf: S.GLOW, axis: [0, 1, 0], rate: 1.5, mode: SPIN })), [0.2, P + 0.875, 0.56], 0.036, 0.07, 0, {});
  return R;
}

// the Burst-Pod: a swollen puffball at a trot on five roots, its seams glowing with what is inside
function pod() {
  const R = new Rig(), P = 0.72;
  const body = R.bone(-1, [0, P, 0], { surf: S.LEAF, idle: 0.05, rate: 2.2 }); R.ell(body, [0, P, 0], [0.44, 0.4, 0.44], { n: 22, rows: 14 });
  const seam = R.bone(body, [0, P, 0], { surf: S.GLOW }), skin = R.bone(body, [0, P, 0], { surf: S.WOOD });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, at = (la, r) => [sin(a) * cos(la) * 0.44 * r, P + sin(la) * 0.4 * r, cos(a) * cos(la) * 0.44 * r]; R.tube(seam, [at(-0.7, 1), at(0, 1.005), at(0.7, 1), at(1.25, 1)], [0.006, 0.028, 0.024, 0.008], { sides: 6 }); for (let q = 0; q < 3; q++) { const b = a + 0.45, la = -0.4 + q * 0.5, c = [sin(b) * cos(la) * 0.43, P + sin(la) * 0.39, cos(b) * cos(la) * 0.43]; R.ell(skin, c, [0.055, 0.05, 0.055], { n: 8, rows: 5 }); } }
  const cap = R.bone(body, [0, P + 0.36, 0], { surf: S.WOOD, idle: 0.08, rate: 1.7 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, x = sin(a), z = cos(a); R.tube(cap, [[x * 0.07, P + 0.37, z * 0.07], [x * 0.13, P + 0.5, z * 0.13], [x * 0.24, P + 0.56, z * 0.24]], [0.035, 0.026, 0.003], { sides: 6 }); } R.ell(R.bone(cap, [0, P + 0.4, 0], { surf: S.GLOW }), [0, P + 0.4, 0], [0.07, 0.05, 0.07], { n: 10, rows: 6 });
  const face = R.bone(body, [0, P, 0.4], { surf: S.DARK }); R.sides(() => R.ell(face, [0.13, P + 0.08, 0.405], [0.05, 0.035, 0.03], { n: 9, rows: 6 })); R.ell(face, [0, P - 0.1, 0.425], [0.09, 0.03, 0.025], { n: 10, rows: 5 });
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.63, x = sin(a), z = cos(a), kn = [x * 0.4, 0.42, z * 0.4], th = R.bone(body, [x * 0.2, P - 0.3, z * 0.2], { axis: [0, 1, 0], ph: k * 2.51, sw: 0.4, surf: S.WOOD }); R.tube(th, [[x * 0.16, P - 0.28, z * 0.16], kn], [0.075, 0.055], { sides: 8, smooth: 1 }); const sh = R.bone(th, kn, { axis: [-z, 0, x], ph: k * 2.51, lift: 0.5, surf: S.WOOD }); R.ell(sh, kn, [0.056, 0.056, 0.056], { n: 8, rows: 5 }); R.tube(sh, [kn, [x * 0.5, 0.18, z * 0.5], [x * 0.58, 0.0, z * 0.58]], [0.05, 0.036, 0.008], { sides: 7 }); }
  return R;
}

// ---------------------------------------------------------------- the small animals of critters.js
// long and low, its nose to the ground, a bare tail behind it
function rat() {
  const R = new Rig(), H = 0.075;
  const body = R.bone(-1, [0, H, 0], { idle: 0.05, rate: 5 });
  R.loft(body, [[0.11, H + 0.005, 0.02, 0.022], [0.07, H + 0.004, 0.036, 0.04], [0, H + 0.008, 0.046, 0.05], [-0.07, H + 0.01, 0.052, 0.055], [-0.12, H, 0.036, 0.04], [-0.145, H - 0.008, 0.01, 0.012]], { nk: 10, nr: 12 });
  const head = R.bone(body, [0, H + 0.005, 0.1], { idle: 0.14, rate: 4.3 });
  R.tube(head, [[0, H + 0.006, 0.085], [0, H + 0.008, 0.125], [0, H - 0.006, 0.165], [0, H - 0.016, 0.196]], [0.028, 0.031, 0.019, 0.006], { sides: 8 });
  R.ell(R.bone(head, [0, H, 0.19], { surf: S.TONGUE }), [0, H - 0.015, 0.198], [0.006, 0.005, 0.005], { n: 6, rows: 4 });
  const eyes = R.bone(head, [0, H, 0.14], { surf: S.EYE }), ears = R.bone(head, [0, H, 0.11], { surf: S.CLOTH, idle: 0.08, rate: 6 }), wh = R.bone(head, [0, H, 0.18], { surf: S.DARK, axis: [0, 1, 0], idle: 0.12, rate: 13 });
  R.sides(() => {
    R.ell(eyes, [0.021, H + 0.016, 0.145], [0.006, 0.006, 0.006], { n: 6, rows: 4 });
    R.ell(ears, [0.026, H + 0.036, 0.108], [0.016, 0.019, 0.005], { n: 8, rows: 5 });
    for (const y of [-0.004, 0.006]) R.tube(wh, [[0.011, H - 0.012, 0.18], [0.05, H - 0.012 + y * 2, 0.17]], [0.001, 0.0004], { sides: 3, smooth: 1 });
  });
  chain(R, body, [[0, H - 0.008, -0.135], [0, 0.045, -0.2], [0, 0.022, -0.27], [0, 0.014, -0.34], [0, 0.012, -0.4]], [0.01, 0.008, 0.006, 0.004, 0.0015], { surf: S.CLOTH, sides: 5, sw: 0.1, idle: 0.14, rate: 2.2, lag: 0.9 });
  R.sides((s) => {
    for (const [z, ph, w] of [[0.07, s > 0 ? 0 : PI, 0.011], [-0.08, s > 0 ? PI : 0, 0.016]]) {
      const leg = R.bone(body, [0.03, H - 0.01, z], { ph, sw: 0.6 }); R.tube(leg, [[0.03, H, z], [0.036, 0.032, z + 0.006], [0.036, 0.01, z]], [w * 1.5, w * 0.8, 0.006], { sides: 6, smooth: 1 });
      R.ell(R.bone(leg, [0.036, 0.01, z], { surf: S.CLOTH }), [0.036, 0.007, z + 0.012], [0.008, 0.006, 0.018], { n: 6, rows: 4 });
    }
  });
  return R;
}
// sitting on its folded hind legs; attack (mode 2, there and back) is the leap, when they straighten behind it
function frog() {
  const R = new Rig();
  const body = R.bone(-1, [0, 0.03, -0.03], { atk: -0.25, mode: 2 });
  R.loft(body, [[0.085, 0.052, 0.012, 0.008], [0.068, 0.054, 0.032, 0.018], [0.035, 0.056, 0.042, 0.028], [-0.005, 0.048, 0.042, 0.032], [-0.045, 0.036, 0.03, 0.024], [-0.068, 0.028, 0.008, 0.008]], { nk: 12, nr: 12 });
  const thr = R.bone(body, [0, 0.045, 0.02], { surf: S.CLOTH, idle: 0.22, rate: 9 }); R.ell(thr, [0, 0.038, 0.052], [0.026, 0.016, 0.022], { n: 9, rows: 6 }); // the throat, which never keeps still
  const eyes = R.bone(body, [0, 0.07, 0.05], { surf: S.GLOW }), pupil = R.bone(body, [0, 0.07, 0.05], { surf: S.EYE });
  R.sides(() => {
    R.ell(body, [0.024, 0.072, 0.046], [0.013, 0.011, 0.013], { n: 8, rows: 5 }); R.ell(eyes, [0.028, 0.075, 0.049], [0.0105, 0.009, 0.0105], { n: 8, rows: 5 }); R.ell(pupil, [0.0355, 0.0755, 0.051], [0.0038, 0.003, 0.0065], { n: 6, rows: 4 });
    const arm = R.bone(body, [0.034, 0.045, 0.035], { atk: 1.1, mode: 2 }); R.tube(arm, [[0.032, 0.046, 0.035], [0.05, 0.03, 0.036], [0.046, 0.006, 0.05]], [0.011, 0.009, 0.006], { sides: 6, smooth: 2 }); R.ell(arm, [0.047, 0.005, 0.057], [0.011, 0.004, 0.012], { n: 6, rows: 4 });
    const th = R.bone(body, [0.026, 0.034, -0.045], { atk: 1.5, mode: 2 }); R.tube(th, [[0.024, 0.034, -0.045], [0.048, 0.036, -0.01], [0.056, 0.03, 0.018]], [0.014, 0.019, 0.011], { sides: 7, smooth: 2 });
    const sh = R.bone(th, [0.056, 0.03, 0.018], { atk: -2.2, mode: 2 }); R.tube(sh, [[0.056, 0.03, 0.018], [0.058, 0.016, -0.018], [0.05, 0.008, -0.05]], [0.011, 0.01, 0.006], { sides: 6, smooth: 2 });
    const ft = R.bone(sh, [0.05, 0.008, -0.05], { atk: 1.9, mode: 2 }); R.tube(ft, [[0.05, 0.007, -0.05], [0.06, 0.005, -0.018], [0.066, 0.003, 0.012]], [0.006, 0.008, 0.011], { sides: 6, smooth: 2, flat: 0.5 });
  });
  return R;
}
// an owl on its perch. Its head is one bone, turned by the attack (mode 2) from far over one shoulder to far over the other, so that it can follow you
function owl() {
  const R = new Rig();
  const body = R.bone(-1, [0, 0.12, 0], { surf: S.FEATHER, idle: 0.012, rate: 1.3 });
  R.tube(body, [[0, 0.05, -0.02], [0, 0.13, 0.005], [0, 0.24, 0.005], [0, 0.32, 0], [0, 0.36, 0]], [0.05, 0.098, 0.108, 0.084, 0.05], { sides: 14 });
  for (let k = -1; k <= 1; k++) R.sheet(body, [k * 0.018, 0.1, -0.075], [[0.014, 0], [0.018, 0.1], [0.012, 0.17], [-0.012, 0.17], [-0.018, 0.1], [-0.014, 0]], [1, 0, 0], unit([k * 0.1, -1, -0.32]), 0.004);
  const head = R.bone(body, [0, 0.35, 0], { surf: S.FEATHER, axis: [0, 1, 0], bias: -2.3, atk: 4.6, mode: 2 });
  R.ell(head, [0, 0.405, 0.005], [0.088, 0.08, 0.082], { n: 14, rows: 9 });
  const disc = R.bone(head, [0, 0.4, 0.06], { surf: S.IVORY }), eyes = R.bone(head, [0, 0.4, 0.08], { surf: S.GLOW }), dark = R.bone(head, [0, 0.4, 0.09], { surf: S.EYE });
  R.tube(R.bone(head, [0, 0.39, 0.09], { surf: S.BEAK }), [[0, 0.402, 0.082], [0, 0.392, 0.103], [0, 0.372, 0.1]], [0.012, 0.009, 0.001], { sides: 7 });
  R.sides(() => {
    R.ell(disc, [0.034, 0.408, 0.066], [0.04, 0.045, 0.017], { n: 12, rows: 6, u: unit([1, 0, -0.35]), w: unit([0.35, 0, 1]) });
    R.ell(eyes, [0.034, 0.413, 0.08], [0.018, 0.018, 0.009], { n: 10, rows: 6 }); R.ell(dark, [0.034, 0.413, 0.0865], [0.0095, 0.0095, 0.0045], { n: 8, rows: 5 });
    R.tube(head, [[0.04, 0.465, 0.03], [0.058, 0.5, 0.02], [0.066, 0.53, 0.008]], [0.02, 0.012, 0.001], { sides: 5 });
    const wing = R.bone(body, [0.09, 0.3, 0], { surf: S.FEATHER, idle: 0.015, rate: 1.1, axis: [0, 0, 1] }); R.tube(wing, [[0.08, 0.315, 0], [0.108, 0.24, -0.01], [0.092, 0.14, -0.05], [0.05, 0.05, -0.095]], [0.03, 0.062, 0.05, 0.006], { sides: 9, flat: 0.5 });
    const foot = R.bone(body, [0.035, 0.04, 0.02], { surf: S.BEAK }); R.tube(R.bone(body, [0.035, 0.07, 0.01], { surf: S.FEATHER }), [[0.036, 0.1, 0.01], [0.036, 0.025, 0.02]], [0.03, 0.016], { sides: 7, smooth: 1 });
    for (const a of [-0.45, 0.1, 0.6]) R.tube(foot, [[0.036, 0.014, 0.022], [0.036 + 0.03 * sin(a), 0.011, 0.022 + 0.034 * cos(a)], [0.036 + 0.042 * sin(a), 0.0, 0.022 + 0.046 * cos(a)]], [0.009, 0.007, 0.001], { sides: 5 });
  });
  return R;
}
// the same bird in the air: laid out flat, broad wings that beat about the shoulder as it goes and are held out as it glides
function owlwing() {
  const R = new Rig(), H = 0.1;
  const body = R.bone(-1, [0, H, 0], { surf: S.FEATHER });
  R.tube(body, [[0, H, -0.2], [0, H, -0.08], [0, H, 0.06], [0, H + 0.01, 0.15]], [0.035, 0.075, 0.09, 0.07], { sides: 12 });
  const head = R.bone(body, [0, H + 0.02, 0.17], { surf: S.FEATHER }); R.ell(head, [0, H + 0.02, 0.2], [0.082, 0.075, 0.07], { n: 13, rows: 8 });
  const disc = R.bone(head, [0, H, 0.24], { surf: S.IVORY }), eyes = R.bone(head, [0, H, 0.26], { surf: S.GLOW }), dark = R.bone(head, [0, H, 0.27], { surf: S.EYE });
  R.tube(R.bone(head, [0, H, 0.27], { surf: S.BEAK }), [[0, H + 0.01, 0.268], [0, H - 0.005, 0.285], [0, H - 0.024, 0.28]], [0.011, 0.008, 0.001], { sides: 6 });
  for (let k = -2; k <= 2; k++) R.sheet(body, [k * 0.02, H + 0.004 * k, -0.16], [[0.016, 0], [0.024, 0.13], [0.012, 0.2], [-0.012, 0.2], [-0.024, 0.13], [-0.016, 0]], unit([1, 0, k * 0.2]), unit([k * 0.2, 0, -1]), 0.004);
  R.sides(() => {
    R.ell(disc, [0.032, H + 0.022, 0.25], [0.036, 0.04, 0.017], { n: 10, rows: 6 }); R.ell(eyes, [0.032, H + 0.026, 0.264], [0.016, 0.016, 0.008], { n: 8, rows: 5 }); R.ell(dark, [0.032, H + 0.026, 0.27], [0.0085, 0.0085, 0.004], { n: 7, rows: 4 });
    const sh = [0.06, H + 0.03, 0.07], el = [0.27, H + 0.05, 0.1], wr = [0.5, H + 0.05, 0.04];
    const arm = R.bone(body, sh, { surf: S.FEATHER, axis: [0, 0, 1], sw: 0.62, bias: 0.12 }), fore = R.bone(arm, el, { axis: [0, 0, 1], sw: 0.34, ph: -0.9 });
    R.tube(arm, [sh, el], [0.034, 0.024], { sides: 7, smooth: 1, flat: 0.7 }); R.tube(fore, [el, wr], [0.024, 0.012], { sides: 7, smooth: 1, flat: 0.7 });
    const feather = (b, c, w, l, i) => R.sheet(b, add(c, [0, i * 0.002, 0]), [[0.02, 0], [0.034, l * 0.5], [0.026, l * 0.92], [0, l], [-0.026, l * 0.92], [-0.034, l * 0.5], [-0.02, 0]], unit([-w[2], 0, w[0]]), w, 0.003);
    for (let i = 0; i < 6; i++) { const t = i / 5; feather(arm, lerp(sh, el, t), unit([0.1 * t, 0, -1]), 0.2 + 0.05 * t, i); }
    for (let i = 0; i < 7; i++) { const t = i / 6, a = 0.1 + t * 1.15; feather(fore, lerp(el, wr, min(1, t * 1.4)), unit([sin(a), 0, -cos(a)]), 0.25 + 0.05 * sin(t * PI), i); }
  });
  return R;
}

// flat and quick: a shell, a small head tucked under it, two long feelers, six legs
function roach() {
  const R = new Rig(), H = 0.014, body = R.bone(-1, [0, H, 0], { surf: S.CHITIN });
  R.loft(body, [[0.042, H, 0.008, 0.004], [0.032, H + 0.001, 0.019, 0.008], [0.01, H + 0.002, 0.021, 0.009], [-0.02, H + 0.001, 0.02, 0.008], [-0.045, H - 0.001, 0.012, 0.005], [-0.054, H - 0.002, 0.003, 0.002]], { nk: 9, nr: 9 });
  R.ell(R.bone(body, [0, H, 0.03], { surf: S.SHELL }), [0, H + 0.004, 0.026], [0.02, 0.008, 0.014], { n: 9, rows: 5 }); R.ell(R.bone(body, [0, H, 0.04], { surf: S.DARK }), [0, H - 0.001, 0.043], [0.009, 0.006, 0.007], { n: 7, rows: 4 });
  R.sides((s) => {
    const f = R.bone(body, [0.005, H + 0.002, 0.046], { surf: S.DARK, axis: [0, 1, 0], idle: 0.3, rate: 5, ph: s }); R.tube(f, [[0.005, H + 0.002, 0.046], [0.018, H + 0.016, 0.075], [0.034, H + 0.012, 0.112]], [0.0012, 0.0009, 0.0003], { sides: 3, smooth: 2 });
    for (const [k, z, a] of [[0, 0.022, 0.6], [1, 0.0, 0.05], [2, -0.02, -0.7]]) { const leg = R.bone(body, [0.014, H - 0.002, z], { surf: S.DARK, axis: [0, 1, 0], ph: (k % 2 ? PI : 0) + (s > 0 ? 0 : PI), sw: 0.45 }); R.tube(leg, [[0.014, H - 0.002, z], [0.032, H + 0.004, z + 0.018 * a], [0.047, 0.001, z + 0.036 * a]], [0.003, 0.0022, 0.0008], { sides: 4, smooth: 1 }); }
  });
  return R;
}
// a furry scrap between two sails of skin, each on an arm and three long fingers
function bat() {
  const R = new Rig(), H = 0.05, body = R.bone(-1, [0, H, 0]);
  R.tube(body, [[0, H, -0.05], [0, H, -0.01], [0, H, 0.035]], [0.012, 0.026, 0.022], { sides: 8, smooth: 2 }); R.ell(body, [0, H + 0.004, 0.05], [0.018, 0.017, 0.019], { n: 8, rows: 6 });
  const ears = R.bone(body, [0, H, 0.05], { surf: S.WING });
  R.sides(() => {
    R.tube(ears, [[0.01, H + 0.014, 0.048], [0.015, H + 0.032, 0.048], [0.018, H + 0.046, 0.045]], [0.009, 0.008, 0.001], { sides: 5, smooth: 1, flat: 0.4 });
    const sh = [0.018, H + 0.006, 0.025], el = [0.1, H + 0.01, 0.06], tip = [0.27, H + 0.01, 0.0];
    const arm = R.bone(body, sh, { surf: S.WING, axis: [0, 0, 1], sw: 0.85, bias: 0.1 }), hand = R.bone(arm, el, { axis: [0, 0, 1], sw: 0.55, ph: -1.0 });
    R.tube(arm, [sh, el], [0.005, 0.004], { sides: 5, smooth: 1 }); for (const f of [tip, [0.215, H + 0.008, -0.085], [0.135, H + 0.008, -0.1]]) R.tube(hand, [el, lerp(el, f, 0.5), f], [0.0035, 0.0025, 0.0008], { sides: 4, smooth: 1 });
    R.sheet(arm, [0, H + 0.007, 0], [[0.018, 0.03], [0.1, 0.06], [0.135, -0.1], [0.085, -0.055], [0.02, -0.045]], [1, 0, 0], [0, 0, 1], 0.0012); R.sheet(hand, [0, H + 0.008, 0], [[0.1, 0.06], [0.19, 0.045], [0.27, 0.0], [0.225, -0.035], [0.215, -0.085], [0.17, -0.062], [0.135, -0.1]], [1, 0, 0], [0, 0, 1], 0.0012);
  });
  return R;
}

// a horse. Its legs' ph are quarters of a stride, by which the shader knows them and brings them together as it gallops (creaturePose); its head goes down to graze
function horse() {
  const R = new Rig(), H = 1.2, Q = PI / 2;
  const body = R.bone(-1, [0, H, 0], { sw: 0.035, ph: 0.8, idle: 0.006, rate: 1.2 });
  R.loft(body, [[0.74, H + 0.1, 0.05, 0.07], [0.68, H + 0.08, 0.14, 0.19], [0.5, H + 0.05, 0.2, 0.29], [0.24, H, 0.235, 0.3], [-0.06, H - 0.015, 0.25, 0.29], [-0.34, H + 0.02, 0.24, 0.28], [-0.56, H + 0.05, 0.225, 0.27], [-0.72, H + 0.04, 0.16, 0.2], [-0.8, H + 0.03, 0.05, 0.07]], { nk: 18, nr: 16 });
  const neck = R.bone(body, [0, H + 0.14, 0.54], { atk: 1.85, mode: 2, idle: 0.025, rate: 0.9, sw: 0.07, ph: 0.5 });
  R.loft(neck, [[0.32, H + 0.1, 0.05, 0.12], [0.44, H + 0.13, 0.15, 0.24], [0.58, H + 0.21, 0.145, 0.27], [0.74, H + 0.36, 0.115, 0.235], [0.88, H + 0.52, 0.092, 0.19], [0.99, H + 0.65, 0.08, 0.14], [1.05, H + 0.7, 0.03, 0.05]], { nk: 14, nr: 14 });
  const hy = H + 0.68, hz = 0.98, head = R.bone(neck, [0, hy, hz], { atk: -0.95, mode: 2, idle: 0.04, rate: 0.55, ph: 2 });
  R.tube(head, [[0, hy + 0.03, hz - 0.02], [0, hy - 0.02, hz + 0.12], [0, hy - 0.16, hz + 0.3], [0, hy - 0.29, hz + 0.44], [0, hy - 0.325, hz + 0.49]], [0.09, 0.115, 0.082, 0.066, 0.03], { sides: 14, smooth: 4 });
  R.ell(head, [0, hy - 0.09, hz + 0.1], [0.062, 0.11, 0.1], { n: 12, rows: 8 }); // the jaw
  const dark = R.bone(head, [0, hy, hz], { surf: S.DARK }), eyes = R.bone(head, [0, hy, hz], { surf: S.EYE }), hair = R.bone(neck, [0, H + 0.4, 0.7], { surf: S.MANE }), fore = R.bone(head, [0, hy + 0.1, hz], { surf: S.MANE, idle: 0.06, rate: 1.7 });
  R.sides((s) => {
    R.ell(eyes, [0.078, hy + 0.005, hz + 0.13], [0.018, 0.022, 0.024], { n: 8, rows: 6 }); R.ell(dark, [0.038, hy - 0.255, hz + 0.445], [0.014, 0.022, 0.018], { n: 7, rows: 5 });
    R.tube(R.bone(head, [0.05, hy + 0.09, hz + 0.01], { idle: 0.18, rate: 1.3 + 0.4 * s, ph: s }), [[0.045, hy + 0.08, hz + 0.01], [0.062, hy + 0.17, hz + 0.02], [0.056, hy + 0.25, hz + 0.045]], [0.03, 0.034, 0.003], { sides: 7, flat: 0.55 });
  });
  for (let k = 0; k < 38; k++) { // the mane: a crest, and locks that fall to either side of it, longer on the right
    const u = k / 37, c = [0, H + 0.38 + 0.43 * u, 0.44 + 0.55 * u], w = 0.105 - 0.03 * u, side = k % 3 ? 1 : -1, l = (side > 0 ? 0.25 : 0.12) + 0.03 * sin(k * 2.3);
    R.tube(hair, [add(c, [-0.02 * side, 0.0, 0.01]), add(c, [0.03 * side, 0.025, 0]), add(c, [w * side, -0.07, -0.01]), add(c, [(w + 0.02) * side, -l, -0.06])], [0.022, 0.036, 0.034, 0.004], { sides: 7, smooth: 3, flat: 0.75 });
  }
  R.tube(fore, [[0, hy + 0.12, hz], [0.012, hy + 0.09, hz + 0.1], [0.02, hy - 0.02, hz + 0.19]], [0.03, 0.03, 0.005], { sides: 6, smooth: 2 });
  const dock = R.bone(body, [0, H + 0.14, -0.74], { surf: S.MANE, sw: 0.08, ph: 0.8, bias: 0.05 }), tail = R.bone(dock, [0, H + 0.02, -0.88], { axis: [0, 0, 1], idle: 0.09, rate: 1.4 });
  R.tube(dock, [[0, H + 0.16, -0.72], [0, H + 0.13, -0.83], [0, H - 0.02, -0.9]], [0.035, 0.05, 0.06], { sides: 9 });
  R.tube(tail, [[0, H, -0.895], [0, H - 0.25, -0.94], [0, H - 0.52, -0.94], [0, H - 0.75, -0.91]], [0.06, 0.085, 0.07, 0.008], { sides: 9 });
  R.sides((s) => {
    for (const hind of [true, false]) {
      const ph = Q * (hind ? (s > 0 ? 0 : 2) : s > 0 ? 1 : 3), x = hind ? 0.135 : 0.125, z0 = hind ? -0.52 : 0.46, top = H - 0.02, knee = hind ? 0.8 : 0.6, zk = hind ? z0 + 0.13 : z0 + 0.02, hock = hind ? 0.5 : 0.24, zh = hind ? z0 - 0.13 : z0 + 0.02;
      const up = R.bone(body, [x, top, z0], { ph, sw: hind ? 0.55 : 0.6 });
      R.tube(up, hind ? [[x - 0.05, top + 0.2, z0 - 0.02], [x - 0.02, top + 0.06, z0], [x + 0.01, top - 0.17, z0 + 0.05], [x, knee, zk]] : [[x - 0.05, top + 0.22, z0 + 0.02], [x - 0.01, top + 0.04, z0 + 0.03], [x, top - 0.24, z0 + 0.01], [x, knee, zk]], hind ? [0.02, 0.165, 0.145, 0.078] : [0.02, 0.125, 0.092, 0.052], { sides: 14, smooth: 4 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.6 : 1.25 }), foot = R.bone(low, [x, hock, zh], { ph, lift: hind ? 1.15 : 0.6 });
      if (hind) { R.tube(low, [[x, knee + 0.03, zk], [x, (knee + hock) / 2, (zk + zh) / 2 + 0.02], [x, hock, zh]], [0.08, 0.058, 0.044], { sides: 10 }); R.ell(low, [x, hock + 0.01, zh - 0.005], [0.042, 0.055, 0.05], { n: 9, rows: 6 }); R.tube(foot, [[x, hock, zh], [x, 0.17, zh + 0.03], [x, 0.1, zh + 0.06]], [0.037, 0.031, 0.034], { sides: 9 }); }
      else { R.ell(low, [x, knee, zk], [0.048, 0.062, 0.05], { n: 9, rows: 6 }); R.tube(low, [[x, knee, zk], [x, hock, zh]], [0.036, 0.03], { sides: 9, smooth: 2 }); R.tube(foot, [[x, hock, zh], [x, 0.17, zh + 0.005], [x, 0.1, zh + 0.04]], [0.031, 0.034, 0.034], { sides: 9 }); }
      const zf = zh + (hind ? 0.075 : 0.055); R.ell(foot, [x, 0.17, zf - 0.04], [0.04, 0.036, 0.04], { n: 8, rows: 5 });
      R.tube(R.bone(foot, [x, 0.1, zf], { surf: S.DARK }), [[x, 0.105, zf - 0.012], [x, 0.0, zf + 0.012]], [0.043, 0.062], { sides: 10, smooth: 1 });
    }
  });
  return R;
}

// four legs that go as a horse's do. H: how high the body is; w: how thick; fz, hz: where fore and hind legs stand; x: how far apart; pad: broad feet, not hooves
function striding(R, body, { H, w = 1, fz, hz, x: X, pad = false }) {
  const Q = PI / 2, k = H / 1.2;
  R.sides((s) => {
    for (const hind of [true, false]) {
      const ph = Q * (hind ? (s > 0 ? 0 : 2) : s > 0 ? 1 : 3), x = X, z0 = hind ? hz : fz, top = H - 0.02, knee = (hind ? 0.8 : 0.6) * k, zk = hind ? z0 + 0.12 : z0 + 0.02, hock = (hind ? 0.5 : 0.24) * k, zh = hind ? z0 - 0.12 : z0 + 0.02;
      const up = R.bone(body, [x, top, z0], { ph, sw: hind ? 0.5 : 0.55 });
      R.tube(up, hind ? [[x - 0.05, top + 0.18, z0 - 0.02], [x - 0.02, top + 0.05, z0], [x + 0.01, top - 0.18 * k, z0 + 0.05], [x, knee, zk]] : [[x - 0.05, top + 0.2, z0 + 0.02], [x - 0.01, top + 0.03, z0 + 0.03], [x, top - 0.25 * k, z0 + 0.01], [x, knee, zk]], (hind ? [0.02, 0.165, 0.135, 0.068] : [0.02, 0.125, 0.088, 0.05]).map((r) => r * w), { sides: 13, smooth: 4 });
      const low = R.bone(up, [x, knee, zk], { ph, lift: hind ? -0.6 : 1.2 }), foot = R.bone(low, [x, hock, zh], { ph, lift: hind ? 1.1 : 0.6 });
      R.ell(low, [x, knee, zk], [0.05 * w, 0.064, 0.052 * w], { n: 9, rows: 6 }); R.tube(low, [[x, knee, zk], [x, (knee + hock) / 2, (zk + zh) / 2 + (hind ? 0.02 : 0)], [x, hock, zh]], [0.056 * w, 0.045 * w, 0.036 * w], { sides: 9, smooth: 2 }); R.ell(low, [x, hock, zh], [0.038 * w, 0.048, 0.044 * w], { n: 8, rows: 5 });
      R.tube(foot, [[x, hock, zh], [x, 0.15, zh + 0.02], [x, 0.08, zh + 0.045]], [0.034 * w, 0.029 * w, 0.034 * w], { sides: 9 });
      if (pad) for (const t of [-1, 1]) R.ell(R.bone(foot, [x, 0.06, zh + 0.05], { surf: S.BELLY }), [x + t * 0.036, 0.035, zh + 0.08], [0.052, 0.038, 0.1], { n: 10, rows: 6 });
      else for (const t of [-1, 1]) R.tube(R.bone(foot, [x, 0.08, zh + 0.05], { surf: S.DARK }), [[x + t * 0.02, 0.1, zh + 0.035], [x + t * 0.026, 0.04, zh + 0.07], [x + t * 0.022, 0.0, zh + 0.105]], [0.028, 0.036, 0.018], { sides: 7, smooth: 2 });
    }
  });
}
// the great elk: deep in the shoulder, a dark ruff down its neck, a pale rump, and antlers wider than you are tall
function elk() {
  const R = new Rig(), H = 1.28;
  const body = R.bone(-1, [0, H, 0], { sw: 0.035, ph: 0.8, idle: 0.007, rate: 1.1 });
  R.loft(body, [[0.74, H + 0.1, 0.05, 0.08], [0.66, H + 0.08, 0.16, 0.24], [0.46, H + 0.09, 0.225, 0.35], [0.2, H + 0.03, 0.235, 0.33], [-0.08, H, 0.235, 0.29], [-0.34, H + 0.03, 0.225, 0.26], [-0.56, H + 0.05, 0.21, 0.25], [-0.72, H + 0.05, 0.14, 0.18], [-0.79, H + 0.04, 0.05, 0.07]], { nk: 18, nr: 16 });
  const neck = R.bone(body, [0, H + 0.18, 0.52], { atk: 1.8, mode: 2, idle: 0.025, rate: 0.8, sw: 0.06, ph: 0.5 }), ruff = R.bone(neck, [0, H + 0.2, 0.6], { surf: S.MANE });
  R.loft(neck, [[0.32, H + 0.12, 0.06, 0.14], [0.46, H + 0.16, 0.17, 0.28], [0.62, H + 0.27, 0.15, 0.26], [0.76, H + 0.43, 0.115, 0.2], [0.87, H + 0.58, 0.09, 0.15], [0.94, H + 0.68, 0.05, 0.08]], { nk: 13, nr: 13 });
  for (let k = 0; k < 40; k++) { const u = (k % 10) / 9, a = -1.35 + 0.9 * floor(k / 10) + 0.2 * sin(k * 3.1), r = 0.17 - 0.07 * u, c = [r * sin(a), H + 0.06 + 0.42 * u - r * 0.9 * cos(a), 0.52 + 0.36 * u + 0.05 * cos(a)], l = 0.17 + 0.06 * sin(k * 2.1); R.tube(ruff, [add(c, [-0.02 * sin(a), 0.05, 0.0]), add(c, [0.02 * sin(a), -0.02, 0.015]), add(c, [0.03 * sin(a), -l, 0.0])], [0.03, 0.04, 0.003], { sides: 5, smooth: 2, flat: 0.6 }); }
  const hy = H + 0.68, hz = 0.93, head = R.bone(neck, [0, hy, hz], { atk: -0.9, mode: 2, idle: 0.04, rate: 0.5, ph: 2 });
  R.tube(head, [[0, hy + 0.02, hz - 0.05], [0, hy - 0.01, hz + 0.1], [0, hy - 0.11, hz + 0.27], [0, hy - 0.2, hz + 0.42], [0, hy - 0.225, hz + 0.47]], [0.08, 0.1, 0.07, 0.056, 0.026], { sides: 13, smooth: 4 }); R.ell(head, [0, hy - 0.07, hz + 0.08], [0.055, 0.09, 0.09], { n: 11, rows: 7 });
  const dark = R.bone(head, [0, hy, hz], { surf: S.DARK }), eyes = R.bone(head, [0, hy, hz], { surf: S.EYE }), ant = R.bone(head, [0, hy + 0.08, hz], { surf: S.ANTLER }); R.ell(dark, [0, hy - 0.2, hz + 0.462], [0.042, 0.034, 0.024], { n: 9, rows: 6 });
  R.sides((s) => {
    R.ell(eyes, [0.074, hy + 0.0, hz + 0.12], [0.016, 0.02, 0.022], { n: 8, rows: 6 });
    R.tube(R.bone(head, [0.06, hy + 0.05, hz], { idle: 0.16, rate: 1.2 + 0.4 * s, ph: s }), [[0.06, hy + 0.05, hz - 0.01], [0.15, hy + 0.1, hz - 0.03], [0.24, hy + 0.13, hz - 0.03]], [0.03, 0.042, 0.003], { sides: 7, flat: 0.45 });
    const beam = [[0.045, hy + 0.08, hz + 0.02], [0.24, hy + 0.2, hz + 0.0], [0.5, hy + 0.36, hz - 0.08], [0.68, hy + 0.6, hz - 0.2], [0.73, hy + 0.86, hz - 0.3], [0.66, hy + 1.08, hz - 0.32]];
    R.tube(ant, beam, [0.034, 0.028, 0.024, 0.02, 0.014, 0.003], { sides: 8 }); R.ell(ant, beam[0], [0.045, 0.02, 0.045], { n: 9, rows: 4 });
    for (const [k, d, l] of [[0.25, [0.12, 0.05, 1], 0.36], [0.7, [0.25, 0.25, 0.95], 0.34], [1.7, [0.3, 0.45, 0.85], 0.32], [2.7, [0.25, 0.65, 0.75], 0.36], [3.5, [0.1, 0.8, 0.5], 0.26], [3.9, [0.7, 0.6, -0.3], 0.2]]) { const p = curve(beam, 51)[Math.round((k / 5) * 50)], e = add(add(p, mul(unit(d), l)), [0, 0.07, 0]), m = lerp(p, add(e, [0, -0.07, 0]), 0.6); R.tube(ant, [p, m, e], [0.016, 0.012, 0.002], { sides: 6 }); }
  });
  R.tube(R.bone(body, [0, H + 0.12, -0.74], { surf: S.BELLY, idle: 0.2, rate: 2.2 }), [[0, H + 0.15, -0.74], [0, H + 0.08, -0.81], [0, H - 0.02, -0.82]], [0.05, 0.045, 0.008], { sides: 7 });
  striding(R, body, { H, w: 0.94, fz: 0.44, hz: -0.5, x: 0.13 }); return R;
}
// a camel: one hump, a neck that dips before it rises, knees like knots, and feet that spread on the sand
function camel() {
  const R = new Rig(), H = 1.55;
  const body = R.bone(-1, [0, H, 0], { sw: 0.05, ph: 0.8, idle: 0.007, rate: 0.9 });
  R.loft(body, [[0.78, H + 0.02, 0.06, 0.08], [0.68, H, 0.17, 0.22], [0.46, H - 0.02, 0.235, 0.33], [0.18, H, 0.27, 0.36], [-0.1, H + 0.03, 0.27, 0.34], [-0.36, H + 0.05, 0.23, 0.27], [-0.58, H + 0.04, 0.19, 0.23], [-0.72, H + 0.01, 0.12, 0.15], [-0.78, H, 0.04, 0.06]], { nk: 18, nr: 16 });
  R.loft(body, [[0.44, H + 0.16, 0.04, 0.05], [0.32, H + 0.2, 0.15, 0.15], [0.16, H + 0.26, 0.2, 0.26], [0.02, H + 0.3, 0.205, 0.345], [-0.1, H + 0.31, 0.2, 0.36], [-0.24, H + 0.27, 0.185, 0.28], [-0.4, H + 0.2, 0.14, 0.15], [-0.52, H + 0.15, 0.04, 0.05]], { nk: 16, nr: 15 }); // the hump
  const tuft = R.bone(body, [0, H + 0.6, -0.07], { surf: S.MANE }); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.02 + 0.007 * k; R.tube(tuft, [[r * sin(a), H + 0.65 - r * 0.7, -0.07 + r * cos(a)], [r * 1.5 * sin(a), H + 0.68 - r, -0.07 + r * 1.5 * cos(a)], [r * 2.2 * sin(a), H + 0.62 - r * 1.6, -0.07 + r * 2.2 * cos(a)]], [0.02, 0.022, 0.002], { sides: 5, smooth: 2 }); }
  const neck = R.bone(body, [0, H + 0.0, 0.66], { atk: 1.05, mode: 2, idle: 0.03, rate: 0.7, sw: 0.1, ph: 0.5 }), wool = R.bone(neck, [0, H, 0.9], { surf: S.MANE });
  R.tube(neck, [[0, H + 0.02, 0.36], [0, H + 0.0, 0.52], [0, H - 0.05, 0.74], [0, H - 0.02, 0.98], [0, H + 0.18, 1.15], [0, H + 0.44, 1.22], [0, H + 0.62, 1.24]], [0.06, 0.2, 0.165, 0.13, 0.108, 0.092, 0.08], { sides: 13, smooth: 4 });
  for (let k = 0; k < 22; k++) { const u = k / 21, c = [0.05 * sin(k * 2.9), H - 0.17 + 0.34 * u * u, 0.7 + 0.5 * u], l = 0.1 + 0.05 * sin(k * 1.7) * (1 - u); R.tube(wool, [add(c, [0, 0.05, 0]), add(c, [0, -0.02, 0.02]), add(c, [0, -l, 0.02])], [0.035, 0.042, 0.003], { sides: 5, smooth: 2, flat: 0.6 }); }
  const hy = H + 0.68, hz = 1.24, head = R.bone(neck, [0, hy, hz], { atk: -0.55, mode: 2, idle: 0.045, rate: 0.5, ph: 2 });
  R.tube(head, [[0, hy - 0.02, hz - 0.09], [0, hy + 0.02, hz + 0.05], [0, hy - 0.03, hz + 0.22], [0, hy - 0.07, hz + 0.36], [0, hy - 0.09, hz + 0.43]], [0.06, 0.1, 0.075, 0.07, 0.034], { sides: 13, smooth: 4 }); R.ell(head, [0, hy - 0.11, hz + 0.33], [0.05, 0.045, 0.08], { n: 10, rows: 6 }); // a hanging lip
  const dark = R.bone(head, [0, hy, hz], { surf: S.DARK }), eyes = R.bone(head, [0, hy, hz], { surf: S.EYE }), hair = R.bone(head, [0, hy + 0.09, hz], { surf: S.MANE });
  for (let k = 0; k < 9; k++) R.tube(hair, [[0.012 * (k - 4), hy + 0.08, hz - 0.03], [0.018 * (k - 4), hy + 0.13, hz - 0.01], [0.022 * (k - 4), hy + 0.12, hz + 0.05]], [0.02, 0.02, 0.002], { sides: 5, smooth: 2 });
  R.sides((s) => {
    R.ell(eyes, [0.075, hy + 0.035, hz + 0.1], [0.018, 0.021, 0.024], { n: 8, rows: 6 }); R.ell(hair, [0.076, hy + 0.062, hz + 0.1], [0.022, 0.01, 0.034], { n: 8, rows: 4 }); R.ell(dark, [0.034, hy - 0.04, hz + 0.41], [0.01, 0.008, 0.02], { n: 7, rows: 4 });
    R.tube(R.bone(head, [0.06, hy + 0.07, hz - 0.03], { idle: 0.15, rate: 1.1 + 0.4 * s, ph: s }), [[0.055, hy + 0.06, hz - 0.03], [0.09, hy + 0.11, hz - 0.05], [0.1, hy + 0.15, hz - 0.06]], [0.022, 0.026, 0.004], { sides: 6, flat: 0.6 });
  });
  const tail = R.bone(body, [0, H + 0.08, -0.74], { axis: [0, 0, 1], idle: 0.12, rate: 1.3 }); R.tube(tail, [[0, H + 0.1, -0.73], [0, H - 0.05, -0.82], [0, H - 0.4, -0.83]], [0.035, 0.026, 0.018], { sides: 7 }); R.tube(R.bone(tail, [0, H - 0.4, -0.83], { surf: S.MANE }), [[0, H - 0.36, -0.83], [0, H - 0.5, -0.835], [0, H - 0.64, -0.82]], [0.02, 0.042, 0.004], { sides: 6 });
  striding(R, body, { H, w: 0.98, fz: 0.46, hz: -0.5, x: 0.145, pad: true }); return R;
}

const BUILD = { horse, elk, camel, raccoon: () => canine({ leg: 0.56, lean: 1.22, snout: 0.62, ear: 0.62, earBack: 0, rings: true, socks: true, mask: true, fox: 1.05 }), roach, bat, fox: () => canine({ leg: 0.8, lean: 0.95, snout: 1.15, ear: 1.15, earBack: 0, brush: true, socks: true, fox: 1.15 }), fennec: () => canine({ leg: 0.76, lean: 0.9, snout: 0.9, ear: 2, earBack: 0, brush: true, fox: 1.7 }), rat, frog, owl, owlwing,
  wolf: () => canine({ leg: 1, lean: 1, snout: 1, ear: 1, earBack: 0, mane: true }), hound: () => canine({ leg: 1.14, lean: 0.78, snout: 1.35, ear: 1.3, earBack: 1, spines: true, whip: true, tuck: 0.7 }),
  stag, hulk, beetle: () => beetle(false), scarab: () => beetle(true), wasp, scorpion, spider,
  goblin: () => goblin(false), slinger: () => goblin(true), stalker, rootling: () => rootling(false), spitter: () => rootling(true), rivet, brute, golem, briar, cinder, shaman, jack, loader, siege, strider, skimmer, aegis, node, sentinel,
  viper: () => serpent({ len: 2.4, r: 0.1, rear: 0.12, horns: 1, rattle: 1, head: 1.15 }), adder: () => serpent({ len: 2.4, r: 0.1, rear: 0.14, head: 1.15 }),
  cobra: () => serpent({ len: 2.6, r: 0.1, rear: 0.75, hood: 1, head: 1.2 }), basilisk: () => serpent({ len: 2.5, r: 0.15, rear: 0.6, crown: 1, head: 1.7 }),
  wyvern: () => dragon(false), dragon: () => dragon(true), griffin, chimera, colossus, archon, gatekeeper, elder, totem, brazier, mound, hatch, relay, hive,
  welder, mortar, husk, mantis, corona, lantern, reaver, lynx, choir, trooper, mender, marshal, sentry, veil, heliarch, tombguard, wraith, gatelord, singer, strangler, hollow, ram, lancer, caller, pod };
const made = new Map();
const rigOf = (kind) => { if (!made.has(kind)) made.set(kind, BUILD[kind]()); return made.get(kind); };
export const meshCreature = (kind) => rigOf(kind).m;
export const bonesOf = (kind) => rigOf(kind).B;

// the table the shader reads: four vec4 a bone, every creature's bones in KINDS order, and where each creature's start
export function creatureBones() {
  const data = [], base = [];
  for (const k of KINDS) {
    base.push(data.length / 16);
    for (const b of bonesOf(k)) data.push(...b.piv, b.parent, ...b.axis, b.surf, b.ph, b.sw, b.lift, b.bias, b.atk, b.idle, b.rate, b.mode);
  }
  return { data: new Float32Array(data), base, n: data.length / 16 };
}
