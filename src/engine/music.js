// The music: written as it goes, a short piece at a time and never the same twice, in the mood of the place. compose() writes one;
// createConductor() says when there is to be music, which, and when there is to be none. Pure logic; audio.js plays it.
import { abs, floor, max, min } from './math.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11], LYDIAN = [0, 2, 4, 6, 7, 9, 11], MIXO = [0, 2, 4, 5, 7, 9, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], MINOR = [0, 2, 3, 5, 7, 8, 10], PHRYG = [0, 1, 3, 5, 7, 8, 10];
// root: midi note; prog: chords by degree of the scale, one to a bar; lead [instrument, octaves up, loudness], figs: the runs under it
export const MOODS = {
  isles: { root: 50, scale: MAJOR, bpm: 84, prog: [[0, 5, 3, 4], [3, 0, 3, 4]], lead: ['kalimba', 1, 0.85], fig: ['marimba', 1, 0.36], pad: ['strings', 0, 0.2], bass: 0.45, shaker: 0.1, busy: 0.75 },
  north: { root: 48, scale: DORIAN, bpm: 63, prog: [[0, 6, 3, 0], [2, 6, 3, 0]], lead: ['horn', 0, 0.75], fig: ['bell', 1, 0.2], pad: ['strings', 0, 0.3], bass: 0.5, drum: 0.5, busy: 0.3 },
  south: { root: 52, scale: LYDIAN, bpm: 72, prog: [[0, 1, 0, 4], [5, 1, 0, 1]], lead: ['glass', 1, 0.6], fig: ['harp', 1, 0.28], pad: ['choir', 0, 0.22], bass: 0.35, busy: 0.6 },
  east: { root: 55, scale: MIXO, bpm: 76, prog: [[0, 6, 3, 0], [0, 4, 3, 0]], lead: ['flute', 1, 0.8], fig: ['harp', 0, 0.32], pad: ['strings', 0, 0.18], bass: 0.4, busy: 0.8 },
  west: { root: 47, scale: PHRYG, bpm: 56, prog: [[0, 1, 0, 6], [0, 5, 1, 0]], lead: ['choir', 1, 0.7], fig: ['harp', 0, 0.36], pad: ['strings', 0, 0.26], bass: 0.5, drum: 0.3, busy: 0.4 },
  // Ironhold: a slow march over anvils
  citadel: { root: 43, scale: MINOR, bpm: 69, prog: [[0, 0, 5, 6], [3, 2, 5, 0]], lead: ['horn', 0, 0.7], fig: ['bell', 0, 0.16], pad: ['strings', 0, 0.32], bass: 0.5, drum: 0.6, pulse: [0, 2, 2.5], busy: 0.35 },
  // Meridian: bright, slow glass over a held light
  lattice: { root: 50, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 76, prog: [[0, 4, 1, 0], [5, 1, 4, 0]], lead: ['bell', 0, 0.42], fig: ['bell', 1, 0.14], pad: ['strings', 0, 0.34], bass: 0.36, busy: 0.6 },
  // Gravendeep: a chant a long way down, and few notes over it
  crypt: { root: 41, scale: PHRYG, bpm: 52, prog: [[0, 0, 1, 0], [5, 1, 0, 0]], lead: ['choir', 0, 0.6], fig: ['bell', 0, 0.12], pad: ['choir', 0, 0.3], bass: 0.5, drum: 0.25, pulse: [0], busy: 0.25 },
  // Elderbough: a tune that was once a dance, slowed, with a choir under it
  grove: { root: 50, scale: DORIAN, bpm: 66, prog: [[0, 3, 0, 6], [2, 6, 3, 0]], lead: ['flute', 0, 0.7], fig: ['harp', 0, 0.26], pad: ['choir', 0, 0.28], bass: 0.4, busy: 0.55 },
  deep: { root: 45, scale: LYDIAN, bpm: 50, prog: [[0, 1, 5, 1], [0, 4, 1, 0]], lead: ['glass', 2, 0.45], fig: ['kalimba', 1, 0.2], pad: ['choir', 1, 0.3], bass: 0.3, busy: 0.25 },
  cave: { root: 40, scale: MINOR, bpm: 48, prog: [[0, 5, 0, 6], [0, 3, 0, 5]], lead: ['bell', 1, 0.42], fig: ['kalimba', 2, 0.2], pad: ['choir', 1, 0.24], bass: 0.45, busy: 0.2 },
  dread: { root: 48, scale: PHRYG, bpm: 66, prog: [[0, 0, 1, 0], [0, 0, 5, 1]], lead: ['horn', 0, 0.55], fig: ['bass', 0, 0.22], pad: ['strings', 0, 0.3], bass: 0.4, drum: 0.7, pulse: [0, 0.75], busy: 0.3 },
  raid: { root: 50, scale: MINOR, bpm: 132, prog: [[0, 0, 5, 6], [0, 3, 5, 4]], lead: ['horn', 0, 0.8], fig: ['bass', 0, 0.3], pad: ['strings', 1, 0.24], bass: 0.3, drum: 0.7, pulse: [0, 1.5, 3], tom: [0.5, 1, 2, 2.5, 3.5], busy: 1, drive: true },
};
// how a tune may go in two bars: [beat, length], and the shapes of the running figure as steps of the chord
const TUNES = [[[0, 1.5], [1.5, 0.5], [2, 2], [4, 1], [5, 1], [6, 2]], [[0, 2], [2, 1], [3, 1], [4, 3]], [[0.5, 0.5], [1, 1], [2, 1.5], [3.5, 0.5], [4, 2], [6, 1]], [[0, 3], [3, 1], [4, 1.5], [5.5, 0.5], [6, 2]], [[0, 1], [1, 1], [2, 2], [5, 1], [6, 2]]];
const FIGS = [[0, 1, 2, 3, 2, 1, 2, 1], [0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 1, 3, 1, 2, 1]];

// { secs, notes: [{ t, inst, midi, loud, len, pan }] } in order of time. night: slower, lower and barer
export function compose(mood, { night = false, rnd = Math.random } = {}) {
  const M = MOODS[mood], calm = night && !M.drive, beat = 60 / (M.bpm * (calm ? 0.84 : 1)), busy = M.busy * (calm ? 0.5 : 1), notes = [];
  const pick = (l) => l[floor(rnd() * l.length)], rr = (a, b) => a + (b - a) * rnd();
  const pitch = (deg) => { const n = M.scale.length, o = floor(deg / n); return M.root + 12 * o + M.scale[deg - o * n]; };
  const add = (b, inst, midi, loud, len, pan = 0) => notes.push({ t: max(0, b * beat + (M.drive ? 0 : rr(-0.012, 0.012))), inst, midi, loud: loud * rr(0.88, 1.06), len: len * beat, pan });
  // a tune of two bars, remembered as steps from the chord it is played over, so that it can come again over others
  const tune = () => { let d = pick([0, 2, 4]); return pick(TUNES).map(([b, l]) => { d += pick([-2, -1, -1, 1, 1, 2]); if (d > 7) d -= 3; if (d < -2) d += 3; if (b % 2 === 0) d = nearest(d); return [b, l, d]; }); };
  const nearest = (d) => { let best = 0; for (const c of [-3, 0, 2, 4, 7]) if (abs(c - d) < abs(best - d)) best = c; return best; };
  const A = tune(), B = tune(), fig = pick(FIGS), [p1, p2] = M.prog;
  const say = (bar, chord, t, last) => t.forEach(([b, l, d], i) => { const end = last && i === t.length - 1, over = b >= 4 ? chord[1] : chord[0]; if (!i || !(calm && b % 1)) add(bar * 4 + b, M.lead[0], pitch(end ? 0 : over + d) + 12 * M.lead[1] - (calm && M.lead[1] > 1 ? 12 : 0), M.lead[2] * (calm ? 0.8 : 1), end ? 3 : l * 1.05, 0.12); });
  // opening, the tune, its answer, something else, the tune again, and away
  const plan = M.drive ? ['A', 'A', 'B', 'A'] : ['-', 'A', 'B', 'A', '.'];
  let bar = 0;
  for (const [s, part] of plan.entries()) {
    const prog = part === 'B' ? p2 : p1, thin = part === '-' || part === '.';
    for (let k = 0; k < 4; k++) {
      const c = part === '.' && k > 1 ? 0 : prog[k], at = (bar + k) * 4;
      if (part === '.' && k === 3) continue;
      [0, 2, 4].forEach((d, i) => { let m = pitch(c + d) + 12 * M.pad[1]; while (m > M.root + 12 * M.pad[1] + 12) m -= 12; add(at, M.pad[0], m, M.pad[2] * (calm ? 1.15 : 1), 4.2, (i - 1) * 0.5); });
      if (part !== '-' || k > 1) { add(at, 'bass', low(pitch(c)), M.bass, 3); if (!calm && !thin && rnd() < 0.5) add(at + 2.5, 'bass', low(pitch(c + 4)), M.bass * 0.7, 1.5); }
      if (part !== '.' || k < 2) for (let i = 0; i < 8; i++) { const [st, d] = [fig[i], [0, 2, 4, 7]]; if (i === 0 || M.drive || rnd() < busy * (thin ? 0.6 : 1)) add(at + i / 2, M.fig[0], (M.drive ? low(pitch(c)) + 12 * (i % 4 === 3) : pitch(c + d[st]) + 12 * M.fig[1]), M.fig[2] * (i % 4 ? 0.8 : 1), M.fig[0] === 'bass' ? 0.4 : 1, i % 2 ? 0.45 : -0.45); }
      if (M.drum && !(thin && k === 0)) for (const b of M.pulse || [0]) add(at + b, 'drum', 60, M.drum * (b ? 0.7 : 1), 1);
      if (M.tom) for (const b of M.tom) if (b % 1 === 0 || rnd() < 0.7) add(at + b, 'tom', 60, 0.42 * (b % 1 ? 0.7 : 1), 1, b % 2 ? 0.35 : -0.35);
      if (M.shaker && !calm && !thin) for (let i = 0; i < 8; i++) add(at + i / 2, 'shaker', 60, M.shaker * (i % 2 ? 1 : 0.55), 0.5, 0.3);
    }
    if (!thin) { const T = part === 'A' ? A : B; say(bar, [prog[0], prog[1]], T); say(bar + 2, [prog[2], prog[3]], part === 'A' ? [...T.slice(0, -1), [...T[T.length - 1].slice(0, 2), 0]] : T, s === plan.lastIndexOf('A')); }
    bar += 4;
  }
  function low(m) { while (m > 47) m -= 12; while (m < 34) m += 12; return m; }
  notes.sort((a, b) => a.t - b.t);
  return { mood, secs: bar * 4 * beat, notes, again: !!M.drive }; // again: the next follows without a break
}
// the five notes that hum quietly while there is no music
export const hum = (mood) => { const { root, scale } = MOODS[mood]; return [root - 12, root - 5, root + 2 + (scale[1] - 2), root + 9 + (scale[5] - 9), root + 12 + scale[2]]; };

// where you are, in moods: card is terrain.js's cardinalAt
export const moodOf = ({ card, under = false, cave = false, city = '', raid = false, threat = false }) => (raid ? 'raid' : threat ? 'dread' : under ? 'deep' : cave ? 'cave' : city ? { north: 'citadel', south: 'lattice', west: 'crypt', east: 'grove' }[city] || city : { north: 'north', south: 'south', east: 'east', west: 'west' }[card.dominant] || 'isles');

const LAND = new Set(['isles', 'north', 'south', 'east', 'west', 'citadel', 'lattice', 'crypt', 'grove']);
export const REST = [70, 160]; // seconds without music between pieces
export function createConductor(rnd = Math.random) {
  let rest = 14, left = 0, now = null, was = null, since = 0, clock = 0; const heard = {};
  // told where you are; answers null, or { fade: seconds in which what plays dies away } and/or { play: mood }
  const step = (dt, mood) => {
    clock += dt; since = mood === was ? since + dt : 0; was = mood;
    const go = (fade) => { const o = { play: mood, ...(now && fade && { fade }) }; now = mood; left = Infinity; heard[mood] = clock; return o; };
    if (now && (left -= dt) <= 0) { const drive = MOODS[now].drive; now = null; if (!(drive && mood === 'raid')) rest = REST[0] + (REST[1] - REST[0]) * rnd(); }
    if (mood === 'raid') return now === 'raid' ? null : go(1.2);
    if (now === 'raid' || (now === 'dread' && mood !== 'dread')) { now = null; rest = 30; return { fade: 4 }; } // it is over
    if (mood === 'dread' && now !== 'dread') { if (now || clock - (heard.dread ?? -99) > 90) return go(3); return null; }
    if (now) { if (LAND.has(now) && LAND.has(mood) && mood !== now && since > 20) { now = null; rest = 6; return { fade: 6 }; } return null; } // in another country: a new tune there. A dip in the sea does not end one
    if (since > 8 && clock - (heard[mood] ?? -999) > 300) rest = min(rest, 6); // a place you have not heard lately is greeted soon
    return (rest -= dt) <= 0 ? go() : null;
  };
  step.lasts = (secs) => { left = secs; }; // how long the piece it asked for is
  return step;
}
