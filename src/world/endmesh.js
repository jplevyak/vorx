// ============================================================================
// what only the endings show: the exhaust, the stair of stars, who stands in the arch, the light coming down and the rabbit
// ============================================================================
import { PI, TAU, Mesh, cos, rseed, sin } from '../engine/math.js';
import { AMBER, CERAMIC, DARK, GLOW, RUNE } from './masonry.js';
import { meshGateFrame, meshPad, meshRocket } from './machines.js';
import { meshRoad } from './roadmesh.js';
import { block, gem, hoop, pipe, turned } from './shapes.js';

const ready = (seed, f) => { const m = new Mesh(); rseed(seed); f(m); return m; };
const ball = (m, c, r, aux, k = 1) => turned(m, c, Array.from({ length: 9 }, (_, i) => [r * sin(i / 8 * PI), -r * k * cos(i / 8 * PI)]), aux, { sides: 14, smooth: true });
const plume = (m) => { // it points down from the nozzle
  turned(m, [0, 0, 0], [[0, -7.5], [0.16, -5.4], [0.4, -2.6], [0.52, -0.9], [0.4, 0], [0, 0.05]], AMBER, { sides: 16, smooth: true });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; turned(m, [1.02 * cos(a), 0, 1.02 * sin(a)], [[0, -4.2], [0.1, -2.8], [0.22, -1], [0.18, 0], [0, 0.03]], AMBER, { sides: 10, smooth: true }); }
};
const tread = (m) => { block(m, [0, 0, 0], [1.05, 0.035, 0.3], GLOW, { bev: 0.015 }); for (const s of [-1, 1]) gem(m, [s * 1.2, 0.05, 0], 0.045, 0.1, RUNE, { sides: 5 }); };
// a grown person in a long coat, hair tied back, one hand on the stone. They face +z
const watcher = (m) => {
  turned(m, [0, 0, 0], [[0.27, 0], [0.25, 0.12], [0.19, 0.55], [0.145, 0.92], [0.175, 1.18], [0.19, 1.34], [0.09, 1.43], [0.055, 1.5], [0, 1.5]], DARK, { sides: 16, smooth: true });
  ball(m, [0, 1.6, 0.01], 0.1, DARK, 1.2); ball(m, [0, 1.63, -0.085], 0.07, DARK); pipe(m, [[0, 1.6, -0.13], [0.02, 1.42, -0.19], [0.0, 1.2, -0.17]], (k) => 0.035 - k * 0.002, DARK, 6, 4);
  pipe(m, [[0.17, 1.33, 0], [0.24, 1.08, 0.02], [0.2, 0.84, 0.09]], 0.04, DARK, 7, 4); pipe(m, [[-0.17, 1.34, 0], [-0.36, 1.22, 0.05], [-0.5, 1.42, 0.06], [-0.56, 1.5, 0.05]], 0.038, DARK, 7, 4);
};
const lantern = (m) => { ball(m, [0, 0, 0], 0.15, AMBER); };
const rabbit = (m) => { // its nose at +z
  turned(m, [0, 0.13, -0.17], [[0, 0], [0.1, 0.03], [0.125, 0.12], [0.1, 0.25], [0.06, 0.33], [0, 0.35]], CERAMIC, { sides: 12, smooth: true, dir: [0, 0.18, 1] }); ball(m, [0, 0.25, 0.2], 0.07, CERAMIC); ball(m, [0, 0.17, -0.2], 0.045, CERAMIC);
  for (const s of [-1, 1]) { pipe(m, [[s * 0.03, 0.3, 0.17], [s * 0.045, 0.42, 0.13], [s * 0.05, 0.5, 0.08]], 0.02, CERAMIC, 6, 3); pipe(m, [[s * 0.07, 0.13, -0.08], [s * 0.09, 0.02, -0.03], [s * 0.09, 0.02, 0.08]], 0.03, CERAMIC, 6, 3); pipe(m, [[s * 0.045, 0.15, 0.12], [s * 0.045, 0.01, 0.17]], 0.02, CERAMIC, 6, 2); }
};
// each: how it is made, and what of (material and its shade)
export const PROPS = {
  rocket: [meshRocket, 18, 0.42], pad: [meshPad, 18, 0.42], plume: [() => ready(931, plume), 18, 0.42],
  frame: [meshGateFrame, 17, 0.42], ring: [() => ready(932, (m) => hoop(m, [0, 0, 0], 1.3, 0.035, GLOW, { dir: [0, 0, 1], n: 48, sides: 7 })), 17, 0.42], tread: [() => ready(933, tread), 17, 0.42],
  watcher: [() => ready(934, watcher), 18, 0.42], lantern: [() => ready(935, lantern), 18, 0.42], rabbit: [() => ready(936, rabbit), 18, 0.42],
  lamp: [() => meshRoad('heldlamp', false), 17, 0.42], lamp_lit: [() => meshRoad('heldlamp_lit', false), 17, 0.42],
};
