// ============================================================================
// Wren and the boat Patience II: how they look, where on a harbour they stand, and how they move
// ============================================================================
import { Mesh, PI, atan2, clamp, cos, hypot, max, min, sin, sstep } from '../engine/math.js';
import { BOARD, CLOTH, POLE, ROPE, THATCH, board, partCode } from './carpentry.js';
import { AMBER } from './masonry.js';
import { addHull } from './meshes.js';
import { DECK, fromPlace, toPlace } from './places.js';
import { hoop, turned } from './shapes.js';

const cloth = (k) => partCode(CLOTH, k), CREAM = cloth(0), RED = cloth(1), BLUE = cloth(2), OCHRE = cloth(3), IRON = 0.5, SKIN = 0.7, DEEP = 0.78;
const ball = (m, c, r, aux, ky = 1) => turned(m, c, Array.from({ length: 11 }, (_, i) => [r * sin(i / 10 * PI), -r * ky * cos(i / 10 * PI)]), aux, { sides: 16, smooth: true });
export const SHOULDER = [-0.2, 1.335, 0], NECK = [0, 1.47, 0.005];

// all face +z, with their feet at y = 0
const body = (m) => {
  for (const s of [-1, 1]) {
    m.tube([[s * 0.095, 0.86, 0], [s * 0.105, 0.5, 0.012], [s * 0.11, 0.2, 0]], (k) => [0.095, 0.078, 0.066][k], 12, true, () => CREAM);
    m.tube([[s * 0.11, 0.3, 0], [s * 0.112, 0.07, -0.005], [s * 0.112, 0.0, -0.005]], (k) => [0.075, 0.068, 0.07][k], 12, true, () => IRON); m.tube([[s * 0.112, 0.045, -0.05], [s * 0.118, 0.05, 0.08], [s * 0.122, 0.035, 0.165]], (k) => [0.05, 0.052, 0.034][k], 10, true, () => IRON);
  }
  turned(m, [0, 0.62, 0], [[0.225, 0], [0.205, 0.18], [0.172, 0.36], [0.19, 0.56], [0.2, 0.68], [0.18, 0.76], [0.12, 0.825], [0.06, 0.86], [0, 0.86]], BLUE, { sides: 20, smooth: true }); // a sailor's coat
  hoop(m, [0, 0.96, 0], 0.18, 0.02, OCHRE, { n: 24, sides: 6 }); turned(m, [0, 0.93, 0.185], [[0, 0], [0.028, 0], [0.028, 0.055], [0, 0.055]], IRON, { sides: 8 });
  for (let k = 0; k < 4; k++) ball(m, [0.03, 1.05 + k * 0.085, 0.172 + k * 0.006], 0.011, IRON); hoop(m, [0, 1.45, 0.005], 0.07, 0.032, RED, { n: 18, sides: 7 }); m.tube([[0.02, 1.43, 0.09], [0.05, 1.36, 0.165], [0.045, 1.28, 0.19]], (k) => [0.028, 0.03, 0.012][k], 7, true, () => RED);
  ball(m, [0.2, 1.335, 0], 0.074, BLUE); m.tube([[0.2, 1.335, 0], [0.285, 1.2, -0.03], [0.33, 1.1, -0.03]], (k) => [0.073, 0.062, 0.055][k], 12, true, () => BLUE); ball(m, [0.332, 1.1, -0.03], 0.056, BLUE); m.tube([[0.332, 1.1, -0.03], [0.27, 1.02, 0.05], [0.215, 0.98, 0.09]], (k) => [0.055, 0.05, 0.047][k], 10, true, () => BLUE); // a hand on the belt
  m.tube([[0.12, 1.4, 0.1], [-0.02, 1.2, 0.19], [-0.19, 0.93, 0.1]], () => 0.013, 6, true, () => OCHRE); m.tube([[-0.25, 0.7, 0.06], [-0.25, 0.94, 0.02]], () => 0.05, 12, true, () => OCHRE); // a chart case on its strap
  for (let i = 0; i < m.p.length; i += 3) if (m.p[i + 1] > 0.6) m.p[i + 2] *= DEEP; // nobody is as deep as they are wide
};
const skin = (m) => { m.tube([[0, 1.4, 0], [0, 1.52, 0.005]], () => 0.052, 12, true, () => SKIN); m.tube([[0.225, 0.985, 0.08 * DEEP], [0.18, 0.965, 0.14 * DEEP], [0.14, 0.955, 0.175 * DEEP]], (k) => [0.034, 0.038, 0.026][k], 9, true, () => SKIN); };
const head = (m) => { // its middle a little over the neck
  ball(m, [0, 0.115, 0.005], 0.093, SKIN, 1.22); ball(m, [0, 0.045, 0.035], 0.062, SKIN, 0.9); // the skull and the jaw
  m.tube([[0, 0.135, 0.092], [0, 0.105, 0.116], [0, 0.092, 0.1]], (k) => [0.011, 0.016, 0.011][k], 8, true, () => 0.78); for (const s of [-1, 1]) ball(m, [s * 0.092, 0.105, 0], 0.021, 0.6, 1.4);
  m.tube([[-0.021, 0.05, 0.09], [0, 0.047, 0.095], [0.023, 0.052, 0.089]], () => 0.004, 6, true, () => 0.36);
};
const hat = (m) => { // of straw; the hair, the brows and the eyes go with it
  for (const s of [-1, 1]) { ball(m, [s * 0.034, 0.128, 0.0885], 0.0105, IRON); m.tube([[s * 0.017, 0.152, 0.099], [s * 0.036, 0.158, 0.096], [s * 0.056, 0.15, 0.082]], () => 0.007, 5, true, () => CREAM); }
  ball(m, [0, 0.12, -0.018], 0.098, CREAM, 1.2); m.tube([[0, 0.09, -0.1], [0.01, 0, -0.13], [0, -0.1, -0.125]], (k) => [0.035, 0.028, 0.012][k], 8, true, () => CREAM);
  turned(m, [0, 0.172, -0.004], [[0.225, -0.022], [0.12, 0.006], [0.108, 0.012], [0.1, 0.085], [0.07, 0.108], [0, 0.112]], partCode(THATCH, 0), { sides: 22 }); turned(m, [0, 0.171, -0.004], [[0, 0], [0.12, 0], [0.225, -0.026]], partCode(THATCH, 2), { sides: 22 }); hoop(m, [0, 0.195, -0.004], 0.107, 0.011, RED, { n: 20, sides: 5 });
};
const arm = (m) => { m.tube([[0, 0, 0], [-0.035, -0.17, -0.01], [-0.03, -0.3, 0.015]], (k) => [0.072, 0.061, 0.053][k], 12, true, () => BLUE); ball(m, [0, 0, 0], 0.074, BLUE); ball(m, [-0.03, -0.3, 0.015], 0.054, BLUE); m.tube([[-0.03, -0.3, 0.015], [-0.02, -0.42, 0.05], [-0.015, -0.52, 0.085]], (k) => [0.053, 0.049, 0.046][k], 10, true, () => BLUE); };
const hand = (m) => { m.tube([[-0.015, -0.51, 0.082], [-0.013, -0.56, 0.096], [-0.01, -0.62, 0.108], [-0.008, -0.68, 0.118]], (k) => [0.031, 0.038, 0.037, 0.018][k], 9, true, () => SKIN); m.tube([[0.015, -0.55, 0.1], [0.036, -0.6, 0.118]], (k) => [0.017, 0.012][k], 7, true, () => SKIN); };
const boat = (m) => {
  addHull(m, { len: 3.3, beam: 1.05, keel: -0.5, gun: 0.72, sheer: 0.42, deck: 0.3 }); const B = (g) => partCode(BOARD, g);
  for (const [s, y, z, w, h, k] of [[1, 0.4, 0.9, 0.34, 0.2, 3], [1, 0.42, -1.0, 0.24, 0.17, 1], [-1, 0.4, 0.2, 0.36, 0.2, 0], [-1, 0.42, 1.5, 0.2, 0.15, 3]]) { const b = 1.05 * (1 - (Math.abs(z) / 3.3) ** 2.4) ** 0.8; board(m, [s * b * 0.985, y, z], [0.02, h, w], cloth(k), { yaw: -s * z * 0.075, roll: -s * 0.12 }); } // patches
  for (const z of [-1.9, 1.9]) board(m, [0, 0.56, z], [0.72, 0.03, 0.16], B(0)); // seats
  board(m, [0, 0.62, 0.65], [0.55, 0.32, 0.55], B(2), { grain: 2 }); board(m, [0, 0.97, 0.65], [0.66, 0.035, 0.68], B(0)); // a small cabin, with the stove in it
  turned(m, [0.3, 0.98, 0.95], [[0.065, 0], [0.065, 0.62], [0.11, 0.62], [0.11, 0.66], [0, 0.72]], IRON, { sides: 12 });
  m.tube([[0, 0.25, -0.55], [0, 2.6, -0.55], [0, 4.5, -0.55]], (k) => [0.075, 0.062, 0.045][k], 10, true, () => partCode(POLE, 1)); m.tube([[0, 1.75, -0.5], [0, 1.8, 2.3]], () => 0.04, 8, true, () => partCode(POLE, 2));
  m.tube(Array.from({ length: 9 }, (_, k) => [0.02 * sin(k * 2), 1.93 + 0.02 * cos(k * 3), -0.4 + k * 0.32]), (k) => 0.1 + 0.025 * sin(k * 2.3), 10, true, () => CREAM); for (let k = 0; k < 6; k++) hoop(m, [0, 1.89, -0.2 + k * 0.44], 0.145, 0.012, partCode(ROPE, 0), { dir: [0, 0, 1], n: 14, sides: 5 }); // the sail, furled
  for (const [x, z] of [[0, -3.1], [0.9, 0.2], [-0.9, 0.2], [0, 3.1]]) m.tube([[0, 4.35, -0.55], [x, x ? 0.76 : 1.1, z]], () => 0.013, 4, true, () => partCode(ROPE, 1)); m.tube([[0, 2.95, -0.55], [0.32, 2.95, -0.55]], () => 0.022, 6, true, () => partCode(POLE, 0)); // where the lamp hangs
  for (const [x, z, s, yaw] of [[-0.35, -1.25, 0.2, 0.2], [0.3, -1.35, 0.17, -0.3], [-0.1, 2.4, 0.16, 0.5]]) { board(m, [x, 0.3 + s, z], [s * 1.2, s, s], B(0), { yaw }); board(m, [x, 0.3 + s * 2.05, z], [s * 1.28, 0.02, s * 1.08], B(0), { yaw }); }
  m.tube([[0, 1.05, 3.05], [0, 0.95, 2.45], [0.05, 1.0, 1.95]], () => 0.028, 6, true, () => partCode(POLE, 2)); board(m, [0, 0.2, 3.32], [0.035, 0.75, 0.2], B(1), { grain: 1 }); // tiller and rudder
};
const lamp = (m) => { turned(m, [0, 0, 0], [[0, -0.12], [0.075, -0.12], [0.085, -0.09], [0.085, 0.09], [0.05, 0.15], [0, 0.16]], (k) => (k === 2 ? AMBER : 0.31), { sides: 12 }); };
const ready = (f) => () => { const m = new Mesh(); f(m); return m; };
export const WREN = { boat: [ready(boat), 15], body: [ready(body), 15], skin: [ready(skin), 22], head: [ready(head), 22], hat: [ready(hat), 15], arm: [ready(arm), 15], hand: [ready(hand), 22], lamp: [ready(lamp), 18] };

// on the pier, by the first step out from the quay, and the boat beside it where there is water enough
export const SPOT = [-0.95, -13.4], BERTHS = [[3.1, -16.4], [-3.1, -16.6], [-5.6, -15.6], [-3.1, -20.5]];
export function moorings(p, depth) { const l = BERTHS.map(([x, z]) => ({ x, z, d: min(...[[0, 0], [0, 2.6], [0, -2.6]].map(([u, v]) => depth(...fromPlace(p, x + u, z + v)))) })); const b = l.find((q) => q.d > 0.9) || l.sort((a, c) => c.d - a.d)[0]; return { boat: fromPlace(p, b.x, b.z), at: fromPlace(p, ...SPOT) }; }
// how deep a point is in them, negative outside. home: as moorings gives it, with the harbour p and the boat's height y
export function wrenD(p, home, y, px, py, pz) {
  const d = hypot(px - home.at[0], pz - home.at[1]), who = min(0.27 - d, py - DECK, DECK + 1.75 - py); if (hypot(px - home.boat[0], pz - home.boat[1]) > 5) return who;
  const [u, v] = toPlace(p, px, pz), [bu, bv] = toPlace(p, ...home.boat); return max(who, min(0.85 - Math.abs(u - bu), 2.9 - Math.abs(v - bv), y + 0.32 - py, py - y + 0.5));
}
// do they lie on a ray from o along d, nearer than far? the distance, or 0
export function wrenOnRay([x, z], o, d, far) {
  let best = 0; for (const y of [0.4, 0.75, 1.1, 1.4, 1.6]) { const p = [x - o[0], DECK + y - o[1], z - o[2]], u = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (u > 0.1 && u < far && hypot(...p) ** 2 - u * u < 0.1 && (!best || u < best)) best = u; } return best;
}
// the pose at time t: how far the head and the body turn towards someone at bearing `to` (radians from where they face), and the arm. wave: seconds since they began to wave, or -1
export function pose(t, to, near, wave, talk) {
  const look = near ? clamp(to, -2.2, 2.2) : 0.5 * sin(t * 0.23) * sstep(0.2, 0.7, sin(t * 0.11)), w = wave >= 0 && wave < 2.8 ? sstep(0, 0.45, wave) * (1 - sstep(2.3, 2.8, wave)) : 0;
  return { yaw: near ? look * 0.55 : look * 0.2, head: look * (near ? 0.45 : 0.7), nod: 0.03 * sin(t * 0.9) + (talk ? 0.05 * sin(t * 3.1) * sin(t * 1.3) : 0), rise: 0.004 * sin(t * 1.5), lift: 2.65 * w + 0.04 * sin(t * 1.1) + (talk ? 0.22 + 0.16 * sin(t * 1.9) : 0), swing: 0.32 * w * sin(wave * 9) };
}
export const bearing = (p, x, z, tx, tz) => { const a = atan2(tx - x, tz - z) - p.rot; return atan2(sin(a), cos(a)); };
