// The instruments of the music, made here note by note: no recordings. Struck ones ring out; held ones go round without a seam,
// since every partial fits the loop a whole number of times. Pure: works in tests too.
import { exp, max, min, PI, pow, round, sin, sqrt, TAU } from './math.js';

export const RATE = 32000;
const HOLD = 3; // seconds in a loop
export const freqOf = (midi) => 440 * pow(2, (midi - 69) / 12);

// struck: [how many times the pitch, loudness, seconds to fade at middle C]; knock: the blow itself
const STRUCK = {
  kalimba: { secs: 2.4, modes: [[1, 1, 0.75], [2.01, 0.12, 0.5], [5.4, 0.16, 0.09], [8.9, 0.05, 0.04]], knock: 0.1 },
  marimba: { secs: 1.4, modes: [[1, 1, 0.32], [3.93, 0.22, 0.08], [9.2, 0.06, 0.03]], knock: 0.08 },
  harp: { secs: 3, modes: Array.from({ length: 12 }, (_, i) => [(i + 1) * (1 + 0.00025 * i * i), pow(i + 1, -1.25) * (i % 5 === 4 ? 0.3 : 1), 1 / (1 + 0.55 * i)]), knock: 0.03 },
  glass: { secs: 3.6, modes: [[1, 1, 1.3], [1.003, 0.5, 1.2], [2.32, 0.2, 0.6], [4.25, 0.12, 0.3], [6.63, 0.05, 0.15]], knock: 0.02 },
  bell: { secs: 4, modes: [[0.5, 0.35, 1.8], [1, 1, 1.3], [1.19, 0.3, 0.9], [1.5, 0.25, 0.7], [2, 0.4, 0.6], [2.74, 0.2, 0.35], [4.1, 0.1, 0.15]], knock: 0.05 },
  bass: { secs: 2.6, modes: [[1, 1, 0.9], [2, 0.5, 0.6], [3, 0.25, 0.35], [4, 0.12, 0.2], [5, 0.06, 0.12]], knock: 0.02 },
};
// held: loudness of each harmonic of a note; voices: a little apart in pitch; air: breath in it
const vowel = (list) => (f) => list.reduce((s, [at, w, a]) => s + a * exp(-(((f - at) / w) ** 2)), 0.03);
const HELD = {
  strings: { n: 10, amp: (h) => pow(h, -1.35), voices: [-2, 0, 2], air: 0.01 },
  choir: { n: 12, amp: (h, f) => pow(h, -0.6) * vowel([[430, 190, 1], [820, 200, 0.45], [2500, 400, 0.06]])(f * h), voices: [-2, 0, 1], air: 0.03 },
  flute: { n: 4, amp: (h) => [1, 0.28, 0.12, 0.03][h - 1], voices: [0], air: 0.1 },
  horn: { n: 12, amp: (h, f) => pow(h, -0.5) / (1 + pow((f * h) / 520, 2.2)), voices: [-1, 1], air: 0.01 },
};
const DRUMS = {
  drum: { secs: 1.3, f0: 105, f1: 50, tau: 0.32, skin: 0.25 },
  tom: { secs: 0.6, f0: 190, f1: 118, tau: 0.13, skin: 0.35 },
  shaker: { secs: 0.16, skin: 1, dry: true },
};
export const INSTRUMENTS = Object.fromEntries([...Object.keys(STRUCK).map((k) => [k, 'struck']), ...Object.keys(HELD).map((k) => [k, 'held']), ...Object.keys(DRUMS).map((k) => [k, 'drum'])]);
export const SHAKE = { flute: 14, choir: 9, horn: 4 }; // vibrato in cents, put on as it is played
// notes are made at these pitches, and the nearest is played a little faster or slower
export const keyOf = (inst, midi) => (INSTRUMENTS[inst] === 'drum' ? 60 : max(36, min(84, round((midi - 4) / 8) * 8 + 4)));

const even = (d, peak, rms) => { let p = 0, s = 0; for (const v of d) { p = max(p, v < 0 ? -v : v); s += v * v; } const k = min(peak / p, rms ? rms / sqrt(s / d.length) : 9e9); for (let i = 0; i < d.length; i++) d[i] *= k; return d; };
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;

export function note(inst, midi) {
  const f = freqOf(midi), rnd = dice(4711 + midi * 31 + inst.length);
  if (inst in DRUMS) {
    const q = DRUMS[inst], d = new Float32Array(round(q.secs * RATE)); let ph = 0, lo = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / RATE, w = rnd(); lo += (w - lo) * (q.dry ? 0.7 : 0.12);
      if (q.f0) { ph += (TAU * (q.f1 + (q.f0 - q.f1) * exp(-t / 0.045))) / RATE; d[i] = sin(ph) * exp(-t / q.tau); }
      d[i] += q.dry ? (w - lo) * min(1, t / 0.02) * exp(-t / 0.035) : lo * q.skin * 2.5 * exp(-t / 0.03);
      d[i] *= min(1, (d.length - i) / 400);
    }
    return even(d, 0.7);
  }
  if (inst in STRUCK) {
    const q = STRUCK[inst], d = new Float32Array(round(q.secs * RATE)), long = pow(261.6 / f, 0.45);
    for (const [m, a, tau] of q.modes) {
      const w = (TAU * f * m) / RATE; if (w > PI * 0.9) continue;
      const c = 2 * Math.cos(w); let s1 = 0, s0 = sin(w) * a, k = 1; const fall = exp(-1 / (tau * long * RATE)); // a sine by its own two last values
      for (let i = 0; i < d.length; i++) { d[i] += s1 * k; const s = c * s0 - s1; s1 = s0; s0 = s; k *= fall; }
    }
    let lo = 0; for (let i = 0; i < 900; i++) { lo += (rnd() - lo) * 0.3; d[i] = d[i] * min(1, i / 40) + lo * q.knock * 2 * exp(-i / 160); }
    for (let i = 0; i < 3200; i++) d[d.length - 1 - i] *= i / 3200;
    return even(d, 0.6);
  }
  const q = HELD[inst], n = HOLD * RATE, d = new Float32Array(n), whole = (x) => round(x * HOLD) / HOLD;
  for (const [vi, v] of q.voices.entries()) for (let h = 1; h <= q.n; h++) {
    const fh = whole(f * h + (v * h) / HOLD), a = q.amp(h, f); if (fh > RATE * 0.4 || a < 0.002) continue;
    const w = (TAU * fh) / RATE, p = vi * 1.7 + h * h * 0.9;
    const c = 2 * Math.cos(w); let s1 = sin(p) * a, s0 = sin(p + w) * a; for (let i = 0; i < n; i++) { d[i] += s1; const s = c * s0 - s1; s1 = s0; s0 = s; }
  }
  if (q.air) { // breath: the same stretch of noise filtered twice over, so that its end meets its start
    const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = rnd();
    const r = 0.985, c = 2 * r * Math.cos((TAU * min(f * 2, 5000)) / RATE); let a1 = 0, a2 = 0;
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const s = w[i] + c * a1 - r * r * a2; a2 = a1; a1 = s; if (k) d[i] += s * q.air * 0.1; }
  }
  return even(d, 0.6, 0.16);
}
