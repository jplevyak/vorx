// ============================================================================
// the meshes of the east's old road: a pilgrims' path that roots have grown through, green where it leaves the shore and blighted at the gate. roadmesh.js takes them in with the others
// ============================================================================
import { TAU, cos, rr, sin } from '../engine/math.js';
import { BARK, partCode } from './carpentry.js';
import { AMBER, BLIGHT, BRONZE, COPPER, DARK, FOLIAGE, GLOW, LEAF, ROUGH, RUNE, STEEL, WILT, sprig } from './masonry.js';
import { block, gem, hoop, plate, rod, turned } from './shapes.js';
import { limb, spread, tuft, veins } from './grovemesh.js';
import { STEP } from './roads.js';

const WOOD = partCode(BARK, 1), ALONG = partCode(BARK, 0), L = STEP / 2 + 0.04;
const B = (m, x0, x1, y0, y1, z0, z1, aux, bev = 0.06) => block(m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], aux, { bev });
const stone = (m, x, z, r, y = 0.03) => turned(m, [x, -0.35, z], [[r * 0.9, 0], [r, 0.2], [r * 0.93, 0.33 + y], [0, 0.35 + y]], ROUGH, { sides: 7, phase: rr(0, 3) });
const edge = (m, far, s) => limb(m, [-L, -L / 3, L / 3, L].map((z, k) => [s * (1.75 + (k % 3 ? rr(-0.18, 0.18) : 0)), 0.02 + (k % 3 ? rr(-0.05, 0.12) : 0), z]), 0.17, 0.17, ALONG, far ? 5 : 7, far ? 2 : 4);
const across = (m, n, high) => { for (let k = 0; k < n; k++) { const z = rr(-2.4, 2.4), q = rr(0.5, 1.4); limb(m, [[-2.3, -0.12, z - q], [-0.8, high * rr(0.4, 1), z - q * 0.3], [0.9, high * rr(0.5, 1), z + q * 0.4], [2.4, -0.14, z + q]], 0.13, 0.07, ALONG, 6, 4); } };
// a tree beside the way. ill: 0 in leaf, 1 half of it, 2 bare, with the blight running in it
const tree = (ill) => (m, far) => {
  const r = (y) => 0.42 + 0.5 * Math.max(0, 1 - y / 1.6) ** 2 - y * 0.035; turned(m, [0, -0.5, 0], [0, 0.8, 1.6, 3, 5, 6.2].map((y) => [r(y), y]), WOOD, { sides: far ? 6 : 12 }); spread(m, 0.7, 2.3, far ? 4 : 7, 0.17, far); if (ill) veins(m, r, 0.3, 5, far ? 3 : 6, BLIGHT, 0.045);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.4, R = 1.7 + (k % 2) * 0.8, y = 5.4 + (k % 3) * 0.7, e = [R * cos(a), y + 1.1, R * sin(a)]; limb(m, [[0.2 * cos(a), y - 1.2, 0.2 * sin(a)], [R * 0.5 * cos(a), y + 0.1, R * 0.5 * sin(a)], e], 0.19, 0.06, WOOD, far ? 4 : 6, far ? 2 : 4); if (!ill || (ill === 1 && k % 2)) tuft(m, [e[0], e[1] + 0.2, e[2]], 1.35, far, ill ? WILT : LEAF, 14); else if (!far) { gem(m, [e[0], e[1] - 0.1, e[2]], 0.11, 0.2, BLIGHT, { sides: 5 }); limb(m, [e, [e[0] * 1.25, e[1] + 0.5, e[2] * 1.2], [e[0] * 1.35, e[1] + 0.3, e[2] * 1.4]], 0.05, 0.02, WOOD, 4, 2); } }
  if (ill < 2) tuft(m, [0, 7.6, 0], ill ? 1.2 : 1.9, far, ill ? WILT : LEAF, 20); else limb(m, [[0, 5.6, 0], [0.3, 7, 0.1], [0.1, 8.1, 0.5]], 0.2, 0.03, WOOD, 6, 3);
};
const shrine = (well) => (m, far) => {
  B(m, -0.95, 0.95, -0.8, 0.35, -0.8, 0.8, ROUGH, 0.1); B(m, -0.7, 0.7, 0.35, 0.62, -0.6, 0.55, ROUGH, 0.08); for (const s of [-1, 1]) limb(m, [[s * 0.62, 0.5, -0.4], [s * 0.68, 1.3, -0.4], [s * 0.55, 1.95, -0.3]], 0.09, 0.07, WOOD, 6, 3); B(m, -0.62, 0.62, 0.6, 1.8, -0.56, -0.44, WOOD, 0.04);
  for (const s of [-1, 1]) block(m, [s * 0.5, 2.05, -0.05], [0.68, 0.07, 0.8], well ? FOLIAGE : WILT, { roll: -s * 0.42, bev: 0.03 }); limb(m, [[0, 2.3, -0.95], [0, 2.26, 0], [0, 2.36, 0.85]], 0.07, 0.07, WOOD, 6, 3); gem(m, [0, 1.12, -0.1], 0.2, 0.42, well ? GLOW : BLIGHT, { sides: 6 }); if (far) return;
  turned(m, [0.38, 0.62, 0.25], [[0.05, 0], [0.13, 0.04], [0.17, 0.12], [0.14, 0.1], [0, 0.05]], BRONZE, { sides: 12 }); if (well) for (let k = 0; k < 5; k++) sprig(m, [rr(-0.8, 0.8), 0.4, rr(0.55, 0.8)], 0.2, 5); else { limb(m, [[-1.3, -0.2, 0.7], [-0.5, 0.8, 0.5], [0.3, 1.2, 0.2], [0.8, 0.5, -0.5], [1.3, -0.2, -0.8]], 0.1, 0.06, WOOD, 6, 4); limb(m, [[-1.1, -0.2, -0.7], [-0.7, 1.4, -0.5], [0.2, 2.3, 0.1], [0.9, 1.8, 0.7]], 0.08, 0.04, WOOD, 6, 4); }
};
const pod = (well) => (m, far) => { limb(m, [[0, -0.4, 0], [0.1, 1.4, 0], [0.05, 2.6, 0], [0.35, 3.2, 0], [0.68, 3, 0]], 0.12, 0.03, WOOD, far ? 5 : 7, 4); if (!far) spread(m, 0.15, 0.6, 5, 0.06, false); gem(m, [0.68, 2.66, 0], 0.19, 0.32, well ? GLOW : BLIGHT, { sides: 7 }); turned(m, [0.68, 2.82, 0], [[0.24, 0], [0.17, 0.14], [0, 0.22]], well ? LEAF : WILT, { sides: 7 }); };
export const PILGRIM = {
  rootway(m, far) { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) stone(m, s * 0.72 + rr(-0.12, 0.12), -L + (i + 0.5) * 2 * L / 4 + rr(-0.12, 0.12), rr(0.66, 0.76)); for (const s of [-1, 1]) edge(m, far, s); if (!far) { across(m, 1, 0.14); for (let k = 0; k < 4; k++) sprig(m, [(k & 1 ? 1 : -1) * rr(1.5, 1.95), 0.05, rr(-2.8, 2.8)], 0.22, 5); } },
  lifted(m, far) { for (let i = 0; i < 6; i++) block(m, [rr(-1.2, 1.2), rr(0, 0.22), -2.5 + i], [0.62, 0.13, 0.55], ROUGH, { yaw: rr(0, 3), tilt: rr(-0.4, 0.4), roll: rr(-0.4, 0.4), bev: 0.07 }); across(m, far ? 2 : 5, 0.62); edge(m, far, 1); },
  stepping(m, far) { for (const [x, z] of [[-0.3, -2.3], [0.4, -1.1], [-0.2, 0.2], [0.35, 1.4], [-0.1, 2.5]]) stone(m, x, z, rr(0.5, 0.62)); if (!far) across(m, 2, 0.18); },
  rootspan(m, far) { for (const x of [-1.2, -0.4, 0.4, 1.2]) limb(m, [[x, -0.1, -L], [x * 0.9, -0.02, -1], [x * 0.9, -0.03, 1], [x, -0.1, L]], 0.24, 0.24, ALONG, far ? 5 : 7, 3); for (const s of [-1, 1]) { limb(m, [[s * 1.6, 0.1, -L], [s * 1.7, 0.95, -1.4], [s * 1.7, 0.95, 1.4], [s * 1.6, 0.1, L]], 0.08, 0.08, ALONG, 6, 4); for (const z of [-2, 2]) limb(m, [[s * 1.2, -0.1, z], [s * 1.5, -2, z], [s * 1.3, -4.5, z]], 0.2, 0.12, WOOD, 6, 3); } },
  // the gate at the landing: two trees grown into one another, and the lamp that was left burning
  moongate(m, far) {
    for (const s of [-1, 1]) { limb(m, [[s * 2.9, -0.8, 0], [s * 3.2, 2, 0], [s * 3, 4.4, 0], [s * 1.9, 6.3, 0], [0, 7.1, s * 0.2]], 0.55, 0.26, WOOD, far ? 6 : 12, 5); limb(m, [[s * 3.3, -0.6, 0.5], [s * 3.4, 2.4, 0.3], [s * 2.6, 5.4, -0.3], [s * 0.6, 7, -0.2]], 0.24, 0.12, WOOD, far ? 5 : 8, 5); turned(m, [s * 3, -0.6, 0], [[1, 0], [0.8, 0.5], [0.6, 1]], WOOD, { sides: 9 }); }
    limb(m, [[-4.6, 5.9, 0], [-2, 5.4, 0], [2, 5.4, 0], [4.6, 5.9, 0]], 0.2, 0.2, ALONG, far ? 5 : 9, 4); for (const [x, y, r] of [[-2.6, 7, 1.4], [0, 7.9, 1.7], [2.6, 7, 1.4], [-4.4, 6.3, 0.9], [4.4, 6.3, 0.9]]) tuft(m, [x, y, 0], r, far, LEAF, 5);
    rod(m, [0, 5.4, 0], [0, 4.6, 0], 0.03, WOOD, { sides: 4 }); gem(m, [0, 4.2, 0], 0.27, 0.46, GLOW, { sides: 8 }); if (!far) for (const y of [3.95, 4.45]) hoop(m, [0, y, 0], 0.26, 0.025, BRONZE, { n: 14, sides: 4 });
  },
  goodtree: tree(0), halftree: tree(1), sicktree: tree(2), shrine: shrine(true), sickshrine: shrine(false), podlamp: pod(true), sickpod: pod(false),
  // a house with a tree grown down over it, that has not let go
  strangled(m, far) {
    B(m, -3.4, 3.4, -1.5, 0.15, -2.6, 2.6, ROUGH, 0.08); for (const s of [-1, 1]) B(m, s * 3 - 0.2, s * 3 + 0.2, 0, 2.7, -2.4, 2.4, ROUGH, 0.08); B(m, -3, 3, 0, 2.7, -2.4, -2, ROUGH, 0.08); B(m, -3, -0.7, 0, 2.7, 2, 2.4, ROUGH, 0.08); B(m, 0.7, 3, 0, 2.1, 2, 2.4, ROUGH, 0.08); B(m, -0.8, 0.8, 2.2, 2.6, 1.95, 2.45, WOOD, 0.05);
    block(m, [-1.7, 3.35, 0], [2.3, 0.14, 3], WILT, { roll: 0.5, bev: 0.06 }); block(m, [1.9, 2.75, 0.2], [2, 0.14, 2.9], WILT, { roll: -0.85, tilt: 0.08, bev: 0.06 }); limb(m, [[-0.4, 4.4, -3.2], [0, 4.1, 0], [-0.2, 4.3, 3.2]], 0.16, 0.14, WOOD, 7, 3);
    turned(m, [-0.6, 3.6, -0.8], [[0.9, 0], [0.7, 0.8], [0.5, 2.4], [0.4, 4]], WOOD, { sides: far ? 7 : 12 }); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3, c = cos(a), s = sin(a), y = 2.9; limb(m, [[-0.6 + 0.5 * c, 4.5, -0.8 + 0.5 * s], [-0.6 + 2 * c, 3.9, -0.6 + 1.6 * s], [3.35 * c, y, 2.75 * s], [3.6 * c, 1.2, 2.95 * s], [4.6 * c, -0.3, 4 * s]], 0.36, 0.14, WOOD, far ? 5 : 8, 4); }
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4, e = [-0.6 + 2 * cos(a), 8.4 + (k % 2) * 0.7, -0.8 + 2 * sin(a)]; limb(m, [[-0.6, 7, -0.8], [-0.6 + cos(a), 7.7, -0.8 + sin(a)], e], 0.24, 0.08, WOOD, 6, 3); tuft(m, e, 1.5, far, k % 2 ? LEAF : WILT, 5); } if (!far) { gem(m, [1.6, 0.6, 1.2], 0.12, 0.2, BLIGHT, { sides: 5 }); B(m, 0.4, 1.7, 0.15, 0.6, -1.7, -0.9, WOOD, 0.05); }
  },
  // the iron ships' saw, as far as it got (this one is iron)
  saw(m, far) {
    const N = far ? 18 : 44; turned(m, [0, 1.6, 0], [[0, -0.05], [2.1, -0.05], [2.1, 0.05], [0, 0.05]], STEEL, { sides: N, dir: [1, 0, 0.06] }); if (!far) for (let k = 0; k < 22; k++) { if (k === 5 || k === 6 || k === 13) continue; const a = k / 22 * TAU; plate(m, [[-0.14, 0], [0.2, 0], [0.16, 0.32]], 0.045, (p, q, t) => [t - 0.06 * (2.1 + q) * sin(a) * 0, 1.6 + (2.08 + q) * cos(a) - p * sin(a), (2.08 + q) * sin(a) + p * cos(a)], COPPER); }
    turned(m, [-0.5, 1.6, 0], [[0, 0], [0.4, 0], [0.4, 0.4], [0.28, 0.5], [0.28, 1]], DARK, { sides: far ? 7 : 14, dir: [1, 0, 0] }); B(m, -2.7, -0.45, 1.2, 2, -0.45, 0.45, STEEL, 0.1); B(m, -3.6, -2.2, -0.4, 2.4, -0.9, 0.9, DARK, 0.15); for (const z of [-1.1, 1.1]) turned(m, [-2.9, 0.35, z], [[0, 0], [0.62, 0], [0.62, 0.3], [0, 0.3]], STEEL, { sides: far ? 8 : 16, dir: [0, 0, z] }); if (!far) turned(m, [-3, 2.4, 0.3], [[0.16, 0], [0.16, 1.2], [0.26, 1.3], [0.2, 1.3]], COPPER, { sides: 10 });
  },
  ironwood(m, far) { turned(m, [0, -0.6, 0], [[1.9, 0], [1.5, 0.8], [1.25, 2], [1.2, 5.2], [1.1, 8], [0.5, 9.2], [0, 8.6]], WOOD, { sides: far ? 8 : 18 }); spread(m, 1.5, 4, far ? 5 : 8, 0.34, far); limb(m, [[0, 7, 0], [1, 9, 0.4], [2.4, 10.4, 0.3]], 0.4, 0.12, WOOD, 7, 3); tuft(m, [2.4, 10.8, 0.3], 1.5, far); tuft(m, [-0.3, 9.6, 0], 1.2, far); }, // it stands yet
  stumps(m, far) { for (let k = 0; k < 7; k++) { const a = k * 2.4, d = 1 + k * 0.75, r = rr(0.35, 0.7), h = rr(0.5, 1.1); turned(m, [d * cos(a), -0.4, d * sin(a)], [[r * 1.4, 0], [r, 0.5], [r * 0.95, h], [0, h + 0.03]], (q) => (q > 1 ? ROUGH : WOOD), { sides: far ? 6 : 11 }); if (!far && k % 3 === 0) sprig(m, [d * cos(a), h - 0.35, d * sin(a)], 0.5, 6); } },
  // the Monkey, on a post, with what the soup needs, in jade
  monkey(m, far) {
    turned(m, [0, -0.7, 0], [[0.5, 0], [0.5, 1.3], [0.62, 1.4], [0.62, 1.6], [0, 1.6]], ROUGH, { sides: far ? 6 : 10 }); turned(m, [0, 0.9, -0.05], [[0.3, 0], [0.36, 0.2], [0.27, 0.55], [0.16, 0.72], [0, 0.74]], ROUGH, { sides: far ? 7 : 14, smooth: true }); turned(m, [0, 1.62, 0.03], [[0, 0], [0.17, 0.05], [0.23, 0.2], [0.18, 0.36], [0, 0.42]], ROUGH, { sides: far ? 7 : 14, smooth: true }); if (far) return;
    for (const s of [-1, 1]) { turned(m, [s * 0.22, 1.83, 0.02], [[0, 0], [0.1, 0], [0.08, 0.05], [0, 0.03]], ROUGH, { sides: 9, dir: [s, 0, 0.3] }); gem(m, [s * 0.08, 1.88, 0.23], 0.028, 0.035, GLOW, { sides: 5 }); limb(m, [[s * 0.24, 1.48, 0], [s * 0.4, 1.2, 0.18], [s * 0.12, 1.16, 0.38]], 0.07, 0.055, ROUGH, 6, 4); limb(m, [[s * 0.2, 0.98, 0.1], [s * 0.42, 1.2, 0.25], [s * 0.3, 0.95, 0.42]], 0.09, 0.06, ROUGH, 6, 4); } block(m, [0, 1.75, 0.24], [0.09, 0.05, 0.05], ROUGH, { bev: 0.03 });
    limb(m, [[0, 0.95, -0.3], [0.3, 0.8, -0.6], [0.5, 1.2, -0.7], [0.35, 1.5, -0.6]], 0.05, 0.03, ROUGH, 6, 4); for (const [x, y, z] of [[0, 1.22, 0.42], [0.75, 0.08, 0.5], [0.55, 0.08, 0.75], [0.95, 0.08, 0.78], [0.76, 0.24, 0.68], [-0.7, 0.08, 0.7]]) { turned(m, [x, y - 0.11, z], [[0, 0], [0.09, 0.03], [0.125, 0.11], [0.09, 0.19], [0, 0.2]], RUNE, { sides: 10, smooth: true }); sprig(m, [x, y + 0.09, z], 0.07, 3); }
  },
  // laid for two. There were four cups; two are upside down
  table(m, far) {
    turned(m, [0, -0.6, 0], [[0.5, 0], [0.32, 0.6], [0.36, 0.85], [1.15, 0.95], [1.18, 1.08], [0, 1.08]], (k) => (k > 2 ? ROUGH : WOOD), { sides: far ? 9 : 24 }); for (const s of [-1, 1]) { turned(m, [0, -0.15, s * 1.75], [[0.42, 0], [0.5, 0.1], [0.5, 0.26], [0.36, 0.34], [0, 0.35]], WILT, { sides: far ? 7 : 16, smooth: true }); turned(m, [0, 0.48, s * 0.72], [[0.1, 0], [0.24, 0.05], [0.27, 0.15], [0.23, 0.14], [0, 0.1]], (k) => (k === 3 ? AMBER : BRONZE), { sides: far ? 7 : 18 }); turned(m, [0.34 * s, 0.48, s * 0.6], [[0.06, 0], [0.085, 0.02], [0.09, 0.14], [0.07, 0.13], [0, 0.03]], BRONZE, { sides: 10 }); }
    for (const [x, z] of [[-0.75, 0.12], [-0.72, -0.16]]) turned(m, [x, 0.48, z], [[0.09, 0], [0.085, 0.12], [0.05, 0.14], [0, 0.14]], BRONZE, { sides: 10 }); if (far) return;
    for (const s of [-1, 1]) for (const q of [0.3, 0.34]) rod(m, [-s * q, 0.5, s * 0.55], [-s * (q + 0.02), 0.5, s * 0.88], 0.009, WOOD, { sides: 4 }); turned(m, [0.1, 0.48, 0], [[0.1, 0], [0.19, 0.08], [0.17, 0.22], [0.07, 0.28], [0, 0.32]], BRONZE, { sides: 14 }); rod(m, [0.26, 0.62, 0], [0.42, 0.74, 0], 0.025, BRONZE, { sides: 6, r1: 0.015 });
    // the bowl that is pounded so that she will know which way is down
    turned(m, [1.9, -0.4, 0.9], [[0.24, 0], [0.24, 0.5], [0.36, 0.7], [0.4, 0.95], [0.32, 0.93], [0, 0.6]], ROUGH, { sides: 14 }); rod(m, [1.9, 0.3, 0.9], [2.12, 1.25, 0.72], 0.06, WOOD, { sides: 8, r1: 0.045 }); for (const [x, z] of [[2.4, 1.3], [2.55, 1.05]]) block(m, [x, 0.02, z], [0.05, 0.02, 0.12], ROUGH, { yaw: 0.5, bev: 0.02 }); // and two small tracks beside it
  },
  // one who came to listen and was not let up again: kneeling, hollow, and grown through
  pilgrim(m, far) {
    const N = far ? 7 : 14; turned(m, [0, -0.3, -0.1], [[0.62, 0], [0.6, 0.5], [0.42, 0.9], [0.34, 1.3], [0.36, 1.55], [0.16, 1.72]], ROUGH, { sides: N, smooth: true }); turned(m, [0, 1.38, 0.12], [[0.1, 0], [0.2, 0.08], [0.23, 0.24], [0.16, 0.4], [0, 0.45]], ROUGH, { sides: N, smooth: true }); block(m, [0, 1.6, 0.31], [0.12, 0.13, 0.05], BLIGHT, { bev: 0.04 });
    for (const s of [-1, 1]) limb(m, [[s * 0.33, 1.2, 0], [s * 0.36, 0.8, 0.35], [s * 0.05, 0.75, 0.55]], 0.1, 0.07, ROUGH, far ? 5 : 7, 4); turned(m, [0, 0.72, 0.58], [[0.05, 0], [0.15, 0.05], [0.17, 0.13], [0, 0.08]], BRONZE, { sides: 9 }); spread(m, 0.55, 1.6, far ? 4 : 7, 0.1, far); if (far) return;
    limb(m, [[-0.7, -0.2, -0.5], [-0.4, 0.7, -0.4], [0.2, 1.2, -0.3], [0.42, 1.5, 0.1], [0.2, 2.1, 0.2], [0.35, 2.6, 0.1]], 0.09, 0.02, WOOD, 6, 4); limb(m, [[0.7, -0.2, 0.3], [0.45, 0.6, 0.3], [-0.1, 1, 0.35], [-0.4, 1.4, -0.1], [-0.3, 2.2, -0.2]], 0.07, 0.02, WOOD, 6, 4); for (const p of [[0.35, 2.62, 0.1], [-0.3, 2.24, -0.2], [0.42, 1.2, 0]]) gem(m, p, 0.06, 0.12, BLIGHT, { sides: 5 });
  },
};
