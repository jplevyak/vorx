// The sounds of doing things, worked out as samples: noise through filters, the ringing of struck wood, stone and metal,
// and the patter of grains. No recordings. Pure numbers in and out; audio.js plays them.
import { abs, clamp, cos, exp, max, min, PI, pow, sin, sqrt, TAU } from './math.js';
import { CALLS, WORKS } from './calls.js';

export const RATE = 32000;

// a random source that starts from a number, so that a sound is the same each time it is made
export const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// the bench: everything adds into one strip of samples, d. Times in seconds, pitches in Hz
function bench(secs, R) {
  const n = (secs * RATE) | 0, d = new Float32Array(n), rr = (a, b) => a + (b - a) * R();
  // noise through a state-variable filter whose pitch slides from f to f1. att: rise, tau: how fast it dies
  const hiss = (at, amp, type, f, q, att, tau, f1 = f, len = att + tau * 6) => {
    const die = exp(-1 / RATE / tau); let env = amp;
    const i0 = (at * RATE) | 0, m = min((len * RATE) | 0, n - i0), k = 1 / q; let a = 0, b = 0, g = 0;
    for (let i = 0; i < m; i++) {
      if (!(i & 31)) g = Math.tan(PI * min(f * pow(f1 / f, i / m), RATE * 0.45) / RATE);
      const x = R() * 2 - 1, h = (x - (k + g) * a - b) / (1 + g * (k + g)), bp = g * h + a, lp = g * bp + b;
      a = g * h + bp; b = g * bp + lp;
      const t = i / RATE; d[i0 + i] += (type === 'lo' ? lp : type === 'hi' ? h : bp * k) * (t < att ? amp * t / att : (env *= die));
    }
  };
  // struck: each mode is [pitch, decay, strength]; no two blows land quite alike
  const ring = (at, amp, modes, off = 0.03) => {
    const i0 = (at * RATE) | 0;
    for (const [f, tau, a] of modes) {
      const w = TAU * f * rr(1 - off, 1 + off) / RATE, s = amp * a * rr(0.65, 1.25), m = min((tau * 7 * RATE) | 0, n - i0);
      const k = exp(-1 / RATE / tau), c = 2 * k * cos(w), kk = k * k; let y1 = 0, y0 = s * k * sin(w); // a two-step sum that rings and dies by itself
      for (let i = 1; i < m; i++) { d[i0 + i] += i < 12 ? y0 * i / 12 : y0; const y = c * y0 - kk * y1; y1 = y0; y0 = y; }
    }
  };
  // a soft low blow, its pitch falling from f to f1
  const thump = (at, amp, f, f1, tau) => {
    const i0 = (at * RATE) | 0, m = min((tau * 7 * RATE) | 0, n - i0); let p = 0;
    for (let i = 0; i < m; i++) { const t = i / RATE; p += TAU * (f1 + (f - f1) * exp(-t / tau * 2.2)) / RATE; d[i0 + i] += sin(p) * amp * exp(-t / tau) * min(1, i / 40); }
  };
  // many small pieces: grit, leaves, splinters, drops. bend > 1 crowds them at the start
  const grains = (at, len, count, amp, lo, hi, tau, bend = 1, pure = 0) => {
    for (let c = 0; c < count; c++) {
      const u = pow(R(), bend), i0 = ((at + u * len) * RATE) | 0, f = lo * pow(hi / lo, R()), w = TAU * f / RATE, tc = tau * rr(0.5, 1.5) * RATE, m = min((tc * 5) | 0, n - i0), k = exp(-1 / tc), lag = min(1, w * 1.5); let a = amp * R() * R() * (1 - 0.7 * u);
      let v = 0; for (let i = 0; i < m; i++) { if (!pure) v += (R() * 2 - 1 - v) * lag; d[i0 + i] += (pure ? sin(w * i * (1 + pure * i / m)) : v * 0.6 + v * cos(w * i)) * a * (i < 6 ? i / 6 : 1); a *= k; }
    }
  };
  // a throat, or a horn: one wave with overtones `harm`, its pitch following [[0..1, Hz], ...] and its loudness amp. vib: [rate, depth];
  // rough: [rate, depth] it breaks up; breath: share of noise; form: [[Hz, how narrow, strength], ...] where the mouth lets it through
  const voice = (at, len, pitch, harm, { amp = [[0, 0], [0.12, 1], [0.75, 0.8], [1, 0]], vib, rough, breath = 0, form } = {}) => {
    const i0 = (at * RATE) | 0, m = min((len * RATE) | 0, n - i0), wave = new Float32Array(1024), t0 = new Float32Array(max(m, 0)), on = (c, u) => { let k = 1; while (k < c.length - 1 && u > c[k][0]) k++; const [a, x] = c[k - 1], [e, y] = c[k], q = clamp((u - a) / (e - a), 0, 1); return x + (y - x) * q; };
    harm.forEach((h, j) => { const w = TAU * (j + 1) / 1024, off = j * j * 0.7; for (let i = 0; i < 1024; i++) wave[i] += sin(w * i + off) * h; });
    let p = R(), wob = 0, f = 0, a = 0, a1 = on(amp, 0), q = 1;
    for (let i = 0; i < m; i++) {
      if (!(i & 31)) { const u = i / m, t = i / RATE; wob += (R() - 0.5) * 0.006 - wob * 0.04; f = on(pitch, u) * (1 + wob + (vib ? sin(TAU * vib[0] * t) * vib[1] : 0)) / RATE; a = a1; a1 = on(amp, u + 32 / m); q = rough ? 1 - rough[1] * (0.5 + 0.5 * sin(TAU * rough[0] * t * (1 + wob * 4))) : 1; }
      p += f; p -= p | 0; t0[i] = (wave[(p * 1024) | 0] * (1 - breath) + (breath ? (R() * 2 - 1) * breath * 3 : 0)) * (a + (a1 - a) * (i & 31) / 32) * q;
    }
    if (!form) { for (let i = 0; i < m; i++) d[i0 + i] += t0[i]; return; }
    for (const [hz, narrow, s] of form) { const g = Math.tan(PI * hz / RATE), k = 1 / narrow, c = 1 / (1 + g * (k + g)); let x = 0, y = 0; for (let i = 0; i < m; i++) { const h = (t0[i] - (k + g) * x - y) * c, bp = g * h + x, lp = g * bp + y; x = g * h + bp; y = g * bp + lp; d[i0 + i] += bp * k * s; } }
  };
  return { d, hiss, ring, thump, grains, voice, rr };
}

const WOOD = [[196, 0.05, 1], [342, 0.042, 0.8], [517, 0.03, 0.55], [811, 0.02, 0.4], [1240, 0.012, 0.25]];
const PLANK = [[118, 0.07, 1], [231, 0.05, 0.7], [389, 0.03, 0.35], [640, 0.016, 0.2]];
const STONE = [[1130, 0.012, 0.6], [1870, 0.016, 0.7], [2710, 0.011, 0.5], [4150, 0.008, 0.35]];
const STEEL = [[2380, 0.06, 0.35], [3640, 0.045, 0.3], [5210, 0.03, 0.2]];
const PLATE = [[287, 0.16, 0.8], [463, 0.2, 0.7], [742, 0.14, 0.6], [1187, 0.11, 0.5], [1923, 0.08, 0.35], [3110, 0.05, 0.25]];
const GLASS = [[1568, 0.16, 0.7], [2489, 0.2, 0.6], [3729, 0.12, 0.45], [5274, 0.08, 0.3], [6644, 0.05, 0.2]];

// each: [seconds, loudness, how many different ones, what to do at the bench]
const S = {
  // tools on things
  chop: [0.34, 1.1, 4, (b) => { b.hiss(0, 0.9, 'band', b.rr(900, 1300), 0.7, 0.001, 0.012); b.ring(0, 0.5, WOOD, 0.06); b.thump(0, 0.6, 150, 78, 0.05); b.grains(0.012, 0.2, 14, 0.5, 1400, 5200, 0.003, 1.8); }],
  mine: [0.42, 1, 4, (b) => { b.hiss(0, 1, 'hi', 2200, 0.7, 0.0006, 0.006); b.ring(0, 0.6, STONE, 0.07); b.ring(0.001, 0.4, STEEL, 0.05); b.thump(0, 0.45, 190, 90, 0.03); b.grains(0.03, 0.3, 16, 0.3, 1200, 6000, 0.002, 1.6); }],
  glass: [0.9, 0.8, 4, (b) => { b.hiss(0, 0.4, 'hi', 4200, 0.7, 0.0006, 0.006); b.ring(0, 0.5, GLASS, 0.05); b.grains(0.02, 0.35, 12, 0.2, 2600, 7000, 0.02, 1.7, 0.01); }],
  flesh: [0.26, 1, 4, (b) => { b.thump(0, 0.9, 170, 62, 0.045); b.hiss(0, 0.8, 'lo', b.rr(700, 1000), 0.8, 0.002, 0.025, 260); b.hiss(0.004, 0.25, 'band', 2300, 0.9, 0.003, 0.012); }],
  clang: [0.9, 0.85, 4, (b) => { b.hiss(0, 0.6, 'hi', 2600, 0.7, 0.0006, 0.005); b.ring(0, 0.5, PLATE, 0.06); b.thump(0, 0.4, 160, 80, 0.04); }],
  swing: [0.3, 0.42, 4, (b) => { b.hiss(0, 0.8, 'band', b.rr(480, 620), 1.6, 0.09, 0.045, b.rr(1200, 1700), 0.3); }],
  // things giving way
  crumble: [0.95, 1.1, 3, (b) => { b.hiss(0, 0.7, 'lo', 1500, 0.7, 0.002, 0.05, 300); b.thump(0, 0.8, 120, 46, 0.09); b.grains(0.01, 0.75, 70, 0.7, 380, 3600, 0.006, 1.7); for (let i = 0; i < 5; i++) b.ring(b.rr(0.04, 0.6), 0.18, STONE, 0.3); }, 14],
  shatter: [1.2, 0.9, 3, (b) => { b.hiss(0, 0.5, 'hi', 3500, 0.7, 0.001, 0.03); b.ring(0, 0.35, GLASS, 0.08); b.grains(0, 0.8, 60, 0.4, 2000, 8000, 0.03, 1.8, 0.01); }],
  collapse: [1.3, 1.2, 3, (b) => { b.thump(0, 0.9, 110, 38, 0.12); b.hiss(0, 0.5, 'lo', 900, 0.7, 0.004, 0.14, 240); for (let i = 0; i < 7; i++) b.ring(0.02 + 0.8 * pow(b.rr(0, 1), 1.4), 0.4, i & 1 ? PLANK : WOOD, 0.2); b.grains(0.02, 0.9, 45, 0.45, 500, 4200, 0.005, 1.5); }, 16],
  drop: [0.5, 1, 3, (b) => { b.thump(0, 1, 105, 40, 0.08); b.hiss(0, 0.5, 'lo', 520, 0.7, 0.004, 0.05); b.thump(b.rr(0.13, 0.17), 0.4, 90, 44, 0.05); b.grains(0.02, 0.25, 14, 0.2, 700, 2600, 0.006); }],
  creak: [1.1, 0.75, 3, (b) => { // fibres letting go one after another, faster and faster
    for (let t = 0.02, k = 0; t < 0.9; t += max(0.011, 0.06 * exp(-k * 0.07)) * b.rr(0.6, 1.5), k++) b.ring(t, 0.16 + 0.012 * k, [[b.rr(230, 270), 0.012, 1], [b.rr(520, 640), 0.009, 0.8], [b.rr(1050, 1300), 0.006, 0.5]], 0.04);
    for (let i = 0; i < 3; i++) b.hiss(b.rr(0.35, 0.95), 0.9, 'band', 1700, 0.7, 0.0008, 0.01); }, 16],
  timber: [1.7, 1.3, 3, (b) => { b.thump(0.02, 1, 82, 30, 0.2); b.hiss(0, 0.55, 'band', 1500, 0.4, 0.02, 0.2, 700); b.grains(0, 1.1, 120, 0.5, 900, 5200, 0.007, 1.8); b.ring(0.02, 0.4, PLANK, 0.1); b.thump(b.rr(0.3, 0.38), 0.4, 74, 34, 0.1); }, 26],
  douse: [1.6, 0.8, 2, (b) => { b.hiss(0, 0.7, 'hi', 2600, 0.7, 0.03, 0.36); b.grains(0, 1.1, 50, 0.25, 2500, 7000, 0.003, 1.6); }],
  // building and handling
  build: [0.42, 0.95, 4, (b) => { for (const t of [0, b.rr(0.15, 0.18)]) { b.hiss(t, 0.5, 'band', 1900, 0.8, 0.0008, 0.007); b.ring(t, 0.5, WOOD, 0.05); b.thump(t, 0.4, 140, 84, 0.035); } }],
  setstone: [0.5, 1, 3, (b) => { b.hiss(0, 0.4, 'band', 1300, 0.6, 0.05, 0.035, 700); b.thump(0.1, 1, 130, 58, 0.06); b.ring(0.1, 0.35, STONE, 0.15); b.grains(0.1, 0.2, 14, 0.3, 700, 3000, 0.005); }],
  setmetal: [0.7, 0.75, 3, (b) => { b.ring(0, 0.4, PLATE, 0.08); b.thump(0, 0.5, 130, 70, 0.05); b.ring(b.rr(0.09, 0.12), 0.25, STEEL, 0.1); b.hiss(0, 0.4, 'hi', 2400, 0.7, 0.0008, 0.006); }],
  dig: [0.45, 0.8, 3, (b) => { b.hiss(0, 0.6, 'band', 900, 0.6, 0.02, 0.05, 500); b.grains(0, 0.32, 60, 0.5, 700, 3400, 0.004, 1.3); b.thump(0.02, 0.3, 110, 60, 0.05); }],
  pick: [0.2, 0.6, 4, (b) => { b.hiss(0, 0.4, 'band', b.rr(1500, 2200), 0.8, 0.012, 0.025); b.ring(0.03, 0.35, [[b.rr(560, 720), 0.02, 1], [1480, 0.012, 0.5]], 0.05); }],
  rummage: [0.6, 0.6, 3, (b) => { for (let i = 0; i < 4; i++) b.hiss(0.02 + i * 0.12 * b.rr(0.8, 1.2), b.rr(0.3, 0.6), 'band', b.rr(800, 2000), 0.7, 0.03, 0.03); b.ring(b.rr(0.2, 0.4), 0.2, WOOD, 0.2); }],
  dooropen: [0.75, 0.8, 3, (b) => { b.ring(0, 0.3, STEEL, 0.1); b.ring(0.01, 0.35, WOOD, 0.1); const f = b.rr(300, 380); for (let t = 0.09; t < 0.6; t += b.rr(0.012, 0.02)) b.ring(t, 0.1 * sin(PI * (t - 0.05) / 0.6), [[f * (1 + 0.5 * t), 0.01, 1], [f * 2.4 * (1 + 0.3 * t), 0.008, 0.6]], 0.02); }],
  doorshut: [0.5, 1, 3, (b) => { b.thump(0, 0.9, 125, 60, 0.07); b.ring(0, 0.6, PLANK, 0.05); b.hiss(0, 0.5, 'band', 800, 0.7, 0.001, 0.014); b.ring(b.rr(0.05, 0.07), 0.25, STEEL, 0.1); }],
  sail: [0.8, 0.8, 3, (b) => { for (let i = 0; i < 4; i++) b.hiss(0.02 + i * 0.13 * b.rr(0.8, 1.2), 0.8 - i * 0.14, 'lo', b.rr(700, 1100), 0.8, 0.012, 0.035, 300); b.hiss(0, 0.25, 'band', 2400, 0.6, 0.15, 0.12); }],
  eat: [0.6, 0.6, 3, (b) => { for (let i = 0; i < 3; i++) b.grains(i * 0.18 * b.rr(0.9, 1.1), 0.09, 22, 0.6 - i * 0.12, 700, 3600, 0.004); b.hiss(0, 0.2, 'lo', 600, 0.8, 0.01, 0.05); }],
  drink: [0.75, 0.6, 3, (b) => { for (let i = 0; i < 3; i++) { const f = b.rr(230, 300); b.thump(0.03 + i * 0.22, 0.6, f, f * 1.9, 0.045); b.hiss(i * 0.22, 0.12, 'band', 1500, 0.8, 0.03, 0.03); } }],
  // shots and blows
  bow: [0.45, 0.8, 3, (b) => { b.ring(0, 0.5, [[b.rr(135, 160), 0.07, 1], [292, 0.05, 0.6], [455, 0.03, 0.35]], 0.03); b.hiss(0, 0.5, 'band', 1700, 0.8, 0.002, 0.012); b.hiss(0.02, 0.35, 'band', 2300, 1.2, 0.03, 0.06, 1100); }],
  throw: [0.35, 0.6, 3, (b) => { b.hiss(0, 0.8, 'band', 520, 1.4, 0.05, 0.05, 1500, 0.32); b.hiss(0.05, 0.25, 'band', 2600, 0.9, 0.01, 0.03); }],
  cannon: [1.1, 1.5, 3, (b) => { b.hiss(0, 1, 'hi', 1200, 0.7, 0.0005, 0.012); b.hiss(0, 1, 'lo', 1800, 0.7, 0.001, 0.09, 180); b.thump(0, 1, 120, 34, 0.12); b.hiss(0.06, 0.2, 'lo', 500, 0.7, 0.05, 0.22); }, 32],
  hit: [0.3, 1.1, 4, (b) => { b.thump(0, 1, 145, 50, 0.055); b.hiss(0, 0.8, 'lo', 1100, 0.8, 0.0015, 0.022, 300); }],
  hurt: [0.4, 1.1, 3, (b) => { b.thump(0, 1, 120, 40, 0.08); b.hiss(0, 0.8, 'lo', 800, 0.8, 0.003, 0.04, 220); b.hiss(0.01, 0.3, 'band', 1900, 0.8, 0.008, 0.03); }],
  bite: [0.3, 1, 4, (b) => { b.hiss(0, 0.7, 'band', 1500, 0.9, 0.012, 0.01); for (const t of [0.022, 0.034]) b.ring(t, 0.4, STONE, 0.15); b.thump(0.025, 0.7, 190, 70, 0.04); b.grains(0.03, 0.12, 14, 0.4, 900, 3000, 0.004); }],
  // hull or wheel on rock
  stone: [0.8, 1, 3, (b) => { b.thump(0, 0.9, 96, 44, 0.1); b.ring(0, 0.5, PLANK, 0.1); b.grains(0.02, 0.55, 80, 0.5, 350, 2200, 0.007, 1.3); }],
  // water
  splash: [0.9, 1, 4, (b) => { b.hiss(0, 0.7, 'band', 900, 0.4, 0.012, 0.09, 2400); b.thump(0, 0.35, 190, 80, 0.05); b.grains(0.05, 0.65, 40, 0.3, 500, 2200, 0.016, 1.5, 0.35); }],
  stroke: [0.7, 0.42, 4, (b) => { b.hiss(0, 0.6, 'band', 650, 0.5, 0.12, 0.1, 1500); b.grains(0.12, 0.45, 22, 0.25, 450, 1700, 0.016, 1.3, 0.35); }],
  swish: [0.7, 0.4, 4, (b) => { b.hiss(0, 0.7, 'lo', 380, 0.8, 0.16, 0.11, 240); b.grains(0.15, 0.4, 7, 0.3, 320, 900, 0.022, 1, 0.5); }],
  // your feet: heel, then toe
  step_grass: [0.3, 0.34, 5, (b) => { b.thump(0, 0.35, 95, 55, 0.03); b.hiss(0, 0.35, 'band', b.rr(1500, 2200), 0.6, 0.02, 0.03); b.grains(0, 0.17, 26, 0.45, 1800, 6000, 0.004); }],
  step_sand: [0.32, 0.34, 5, (b) => { b.hiss(0, 0.6, 'band', b.rr(900, 1250), 0.6, 0.025, 0.03, 700); b.hiss(b.rr(0.08, 0.1), 0.35, 'band', 1700, 0.6, 0.02, 0.03); b.grains(0, 0.2, 40, 0.25, 1500, 4500, 0.002); }],
  step_gravel: [0.3, 0.38, 5, (b) => { b.thump(0, 0.3, 110, 60, 0.025); b.grains(0, 0.19, 46, 0.6, 700, 4200, 0.004, 1.2); }],
  step_rock: [0.22, 0.36, 5, (b) => { b.hiss(0, 0.6, 'band', b.rr(1500, 2100), 0.8, 0.001, 0.008); b.thump(0, 0.6, 170, 95, 0.022); b.hiss(b.rr(0.07, 0.09), 0.3, 'band', 2400, 0.7, 0.006, 0.014); b.grains(0.02, 0.1, 6, 0.3, 2000, 5000, 0.002); }],
  step_wood: [0.28, 0.42, 5, (b) => { b.ring(0, 0.5, PLANK, 0.07); b.hiss(0, 0.3, 'band', 1200, 0.8, 0.001, 0.008); b.ring(b.rr(0.07, 0.09), 0.2, PLANK, 0.1); }],
  step_metal: [0.45, 0.34, 5, (b) => { b.ring(0, 0.35, PLATE.slice(0, 5), 0.06); b.thump(0, 0.6, 140, 80, 0.03); b.hiss(0, 0.3, 'hi', 2600, 0.7, 0.001, 0.005); }],
  step_snow: [0.34, 0.38, 5, (b) => { for (let t = 0; t < 0.17; t += b.rr(0.005, 0.011)) b.hiss(t, 0.5 * sin(PI * (t + 0.03) / 0.22), 'band', b.rr(700, 1900), 1.4, 0.001, 0.005); b.hiss(0, 0.3, 'lo', 420, 0.8, 0.02, 0.04); }],
  step_wet: [0.5, 0.5, 5, (b) => { b.hiss(0, 0.6, 'band', 800, 0.5, 0.02, 0.05, 1900); b.grains(0.03, 0.3, 20, 0.35, 500, 2100, 0.014, 1.4, 0.35); b.thump(0, 0.25, 130, 70, 0.03); }],
  land: [0.3, 0.8, 3, (b) => { b.thump(0, 1, 100, 42, 0.06); b.hiss(0, 0.35, 'lo', 600, 0.8, 0.004, 0.035); }],
};

Object.assign(S, CALLS, WORKS);

const BLEND = 0.4; // seconds over which the end of a loop runs into its beginning
// carry: metres at which it has lost about half its strength
export const SOUNDS = Object.fromEntries(Object.entries(S).map(([k, [secs, gain, n, , carry = 9, loop = 0]]) => [k, { secs, gain, n, carry, loop, call: k in CALLS || k in WORKS }]));

// one version of a sound, evened out so that `gain` alone says how loud it is
export function render(kind, version = 0) {
  const [secs, , , make, , loop] = S[kind]; let seed = version * 7919 + 17; for (const c of kind) seed = Math.imul(seed, 31) + c.charCodeAt(0) | 0;
  const b = bench(secs + (loop ? BLEND : 0), dice(seed)); let d = b.d; make(b, version);
  if (loop) { const m = (BLEND * RATE) | 0, len = d.length - m; for (let i = 0; i < m; i++) { const u = i / m; d[i] = d[i] * sqrt(u) + d[len + i] * sqrt(1 - u); } d = d.slice(0, len); }
  const n = d.length;
  const w = (0.04 * RATE) | 0; let sum = 0, top = 0;
  for (let i = 0; i < n; i++) { sum += d[i] * d[i]; if (i >= w) sum -= d[i - w] * d[i - w]; top = max(top, sum); }
  const k = 0.24 / sqrt(max(top, 1e-9) / w), fade = 0.02 * RATE;
  for (let i = 0; i < n; i++) { const x = d[i] * k; d[i] = Math.tanh(x) * (loop ? 1 : min(1, (n - 1 - i) / fade)); }
  return d;
}

// how a sound at `at` comes to an ear at [x, y, z] that faces yaw: how loud, how far to one side, and how much of its brightness the air has left
export function hear([x, y, z], yaw, at, carry = 9) {
  const dx = at[0] - x, dy = at[1] - y, dz = at[2] - z, flat = sqrt(dx * dx + dz * dz), dist = sqrt(flat * flat + dy * dy);
  return { loud: max(0, 1 / (1 + pow(dist / carry, 1.6)) - 0.02), pan: flat < 0.01 ? 0 : clamp((dx * cos(yaw) + dz * sin(yaw)) / flat, -1, 1) * 0.8 * min(1, dist / 3), cut: max(700, 15000 * exp(-dist / max(45, carry * 2.2))) };
}

// what each thing sounds like when it is struck, and when it is done for
const METAL = new Set(['construct', 'drone']);
export const struckSound = (n) => (METAL.has(n.fam) ? 'clang' : n.type === 'tree' ? 'chop' : n.type === 'crystal' ? 'glass' : n.type === 'fauna' || n.type === 'dynMob' || n.fam ? 'flesh' : 'mine');
export const endSound = (n) => (METAL.has(n.fam) ? 'collapse' : n.type === 'tree' ? null : n.type === 'crystal' ? 'shatter' : n.type === 'fauna' || n.type === 'dynMob' || n.fam ? 'drop' : 'crumble'); // a tree creaks and comes down by itself
export const setSound = (mat) => (mat === 'wood' || mat === 'heartwood' ? 'build' : mat === 'stone' || mat === 'obsidian' ? 'setstone' : 'setmetal');
export const peak = (d) => d.reduce((m, v) => max(m, abs(v)), 0);
