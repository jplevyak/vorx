// ============================================================================
// procedural Web Audio ambience (no sample files)
// ============================================================================
import { freqOf, INSTRUMENTS, keyOf, note, RATE as NOTE_RATE, SHAKE } from './instruments.js';
import { compose, createConductor, hum, MOODS } from './music.js';
import { keep } from './quality.js';
import { RATE, SOUNDS, hear, render } from './foley.js';
import { clamp, exp, hypot, max, min, pow, rnd, round, rr, sin } from './math.js';

let AC = null;
let OUT = null;
let muted = false;
let getPos = () => [0, 0, 0, 0]; // where you are, and which way you face
let BUS = null; // every one-shot sound goes through here: muffled under water, echoing in a cave
let voices = 0;
let roll = null;
// set by the game every frame: cave = inside one, rain and wind 0..1, sea state, roof 1 under shelter, under = under water
export const weatherSound = { rain: 0, wind: 0, sea: 1, roof: 0, under: false, cave: false, fire: 0, firePan: 0,
  shore: 1, shorePan: 0, brook: 0, brookPan: 0, leaves: 0, leavesPan: 0, crickets: 0 }; // how near each is, 0..1, and to which side
// thunder from a strike dist metres away, heard when the sound gets here. pan -1 left .. 1 right
export const thunder = (dist, pan, crack) => { if (roll && !muted && AC?.state === 'running') roll(dist, pan, crack); };

const VOL = 0.78;
let vol = 0.8;
try {
  const v = parseFloat(localStorage.vorxVol);
  if (v >= 0 && v <= 1) vol = v;
} catch {}

const level = () => (muted ? 0 : VOL * vol * vol);

function mkSound(ac) {
  const sr = ac.sampleRate;
  const N = (C, o, ...to) => { const n = new C(ac, o); for (const d of to) n.connect(d); if (n.start) n.start(); return n; };
  const G = (gain, ...to) => N(GainNode, { gain }, ...to);
  const BQ = (type, frequency, Q, ...to) => N(BiquadFilterNode, { type, frequency, Q }, ...to);
  const lfo = (frequency, depth, to) => N(OscillatorNode, { frequency }, G(depth, to));
  const noise = (secs, f) => {
    const n = (sr * secs) | 0;
    const b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr });
    f(b.getChannelData(0), n);
    f(b.getChannelData(1), n);
    return b;
  };
  const nb = noise(11, (d, n) => {
    for (let i = 0, b = 0; i < n + 4096; i++) {
      b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02;
      if (i < n) d[i] = b * 3.5;
      else { const k = (i - n) / 4096; d[i - n] = d[i - n] * k + b * 3.5 * (1 - k); }
    }
  });
  const ir = noise(5, (d, n) => {
    for (let i = 0, b = 0; i < n; i++) {
      const t = i / sr;
      b += (rnd() * 2 - 1 - b) * (0.04 + 0.5 * exp(-t * 2));
      d[i] = b * (1 - exp(-t * 30)) * exp(-t * 1.5) * (1 - i / n);
    }
  });

  const lim = N(DynamicsCompressorNode, { threshold: -6, knee: 6, ratio: 20, attack: 0.003, release: 0.3 }, ac.destination);
  const out = (OUT = G(0, lim));
  const wet = N(ConvolverNode, { buffer: ir }, out);
  const busF = BQ('lowpass', 16000, 0.3, out), echo = G(0, wet); busF.connect(echo); BUS = G(1, busF);
  const src = (playbackRate, ...to) => N(AudioBufferSourceNode, { buffer: nb, loop: true, playbackRate }, ...to);

  const land = G(1, out), rum = G(0.28, land); // the deep sound of the sea, hardly there inland
  src(1, BQ('lowpass', 150, 0.7, rum));
  lfo(0.07, 0.09, rum.gain);
  lfo(0.113, 0.07, rum.gain);

  const washP = N(StereoPannerNode, {}, out), wash = G(0.25, washP), wave = G(1, wash), rush = G(0, out), rushF = BQ('bandpass', 300, 0.9, rush);
  src(0.63, BQ('bandpass', 420, 0.5, wave), rushF);
  lfo(0.09, 0.3, wave.gain);
  lfo(0.151, 0.25, wave.gain);

  // weather: white noise shaped into hiss, patter and drumming; brown noise into wind
  const wb = noise(7, (d, n) => { for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; });
  const white = (rate, ...to) => N(AudioBufferSourceNode, { buffer: wb, loop: true, playbackRate: rate }, ...to);
  const skyF = BQ('lowpass', 9000, 0.3, out);
  const hiss = G(0, skyF), patter = G(0, skyF), drum = G(0, out), gale = G(0, skyF), howl = G(0, skyF);
  white(1, BQ('highpass', 1500, 0.4, BQ('lowpass', 7500, 0.3, hiss)));
  white(0.71, BQ('bandpass', 620, 0.5, patter));
  white(0.37, BQ('bandpass', 230, 0.9, drum));
  const galeF = BQ('bandpass', 320, 0.5, gale), howlF = BQ('bandpass', 620, 11, howl);
  src(1.31, galeF); white(0.53, howlF);

  // leaves in the wind, water over stones, crickets: all of it shut out by a roof as the rain is
  const side = () => N(StereoPannerNode, {}, skyF), leafP = side(), leaf = G(0, leafP), leafF = BQ('bandpass', 2400, 0.4, leaf), brookP = side(), brook = G(0, brookP), crick = G(0, skyF);
  white(0.83, leafF);
  const loops = { brook: [[0, brook]], crickets: [[0, N(StereoPannerNode, { pan: -0.7 }, crick)], [1, N(StereoPannerNode, { pan: 0.7 }, crick)]] };
  const begin = (k) => { for (const [i, to] of loops[k] || []) N(AudioBufferSourceNode, { buffer: take(k, i), loop: true }, to); delete loops[k]; }; // made when first come upon

  // fire: a soft roar, and crackles laid out beforehand: bursts of clicks, most faint and a few loud
  const cb = noise(13, (d, n) => {
    for (let t = 0; t < n - 4000;) {
      t += (-Math.log(1 - rnd()) * sr * (rnd() < 0.45 ? 0.018 : 0.13)) | 0;
      const amp = min(1, 0.05 * pow(1 - rnd(), -0.62)), tau = sr * (0.0005 + 0.0045 * rnd() * rnd() + 0.004 * amp), len = (tau * 6) | 0, f = rr(0.12, 0.7), w = rr(0.3, 0.8);
      for (let i = 0, lp = 0; i < len && t + i < n; i++) { lp += ((rnd() * 2 - 1) - lp) * f; d[t + i] += (lp * (1 - w) * 2 + w * sin(i * f * 1.4)) * amp * exp(-i / tau); }
    }
  });
  const fireP = N(StereoPannerNode, {}, out, G(0.10, wet)), crack = G(0, fireP), blaze = G(0, fireP);
  for (const rate of [1, 0.71]) N(AudioBufferSourceNode, { buffer: cb, loop: true, playbackRate: rate }, crack);
  src(1.9, BQ('lowpass', 420, 0.5, blaze)); white(0.6, BQ('bandpass', 900, 0.4, G(0.10, blaze)));

  roll = (dist, pan, crack) => {
    const t0 = ac.currentTime + dist / 343 + 0.02, near = exp(-dist / 1100), v = 2.6 * exp(-dist / 5200) * (weatherSound.under ? 0.25 : 1);
    const len = 3 + min(dist / 1200, 4) + rnd() * 2, p = N(StereoPannerNode, { pan: clamp(pan, -1, 1) * 0.7 }, out, G(0.5, wet));
    const g = G(0, p), f = BQ('lowpass', 140 + 2600 * near, 0.4, g), f2 = BQ('lowpass', 130, 0.6, g);
    const a = N(AudioBufferSourceNode, { buffer: wb, loop: true, playbackRate: 0.6 }, G(0.16 + 0.34 * near, f)), b = N(AudioBufferSourceNode, { buffer: nb, loop: true, playbackRate: 1.4 }, G(2.2, f2));
    const q = g.gain; q.setValueAtTime(0.0001, t0);
    let t = t0;
    if (crack && dist < 1800) { q.exponentialRampToValueAtTime(v * (0.6 + 0.6 * near), t + 0.012); q.exponentialRampToValueAtTime(v * 0.25, t + 0.22); t += 0.22; }
    // it rumbles: peals from farther and farther up the channel, each fainter
    while (t < t0 + len * 0.75) {
      const k = 1 - (t - t0) / len;
      q.exponentialRampToValueAtTime(max(v * k * rr(0.35, 1), 0.0002), t += rr(0.08, 0.3));
      q.exponentialRampToValueAtTime(max(v * k * rr(0.12, 0.35), 0.0002), t += rr(0.15, 0.5));
    }
    q.exponentialRampToValueAtTime(0.0001, t0 + len + 0.6);
    f.frequency.setValueAtTime(140 + 2600 * near, t0); f.frequency.exponentialRampToValueAtTime(110, t0 + len);
    for (const s of [a, b]) s.stop(t0 + len + 0.7);
    b.onended = () => p.disconnect();
  };

  MUS = G(loudness(), out, G(0.5, wet));
  // a quiet chord that hums while there is no music, in the key of the place
  const pad = G(0.75, out, G(1.4, wet)), humming = []; let humOf = 'isles';
  hum('isles').map(freqOf).forEach((f, i) => {
    const g = G(0.018 - i * 0.0025, pad);
    humming.push([N(OscillatorNode, { frequency: f }, g), 0], [N(OscillatorNode, { frequency: f + rr(0.03, 0.11) }, g), rr(0.03, 0.11)]);
  });

  const pool = (n, send, type) => Array.from({ length: n }, () => {
    const p = N(StereoPannerNode, {}, out, G(send, wet));
    const g = G(0, p);
    return { p, g, o: N(OscillatorNode, { type }, g) };
  });
  const bub = pool(4, 0.12);
  const chime = pool(3, 1.0);

  const play = (vs, t, f0, f1, dur, v, att) => {
    const u = vs.shift(), f = u.o.frequency, g = u.g.gain;
    vs.push(u);
    u.p.pan.setValueAtTime(rr(-0.7, 0.7), t);
    f.setValueAtTime(f0, t);
    f.exponentialRampToValueAtTime(f1, t + dur);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(v, t + att);
    g.setTargetAtTime(0, t + att, (dur - att) / 5);
  };

  const due = Object.entries(SOUNDS).filter(([k, q]) => !q.call || k === 'brook' || k === 'crickets' || k === 'song').flatMap(([k, { n }]) => Array.from({ length: n }, (_, i) => [k, i])).sort((a, b) => a[1] - b[1]); // made ready one at a time, so that no first blow costs a frame
  let lt = ac.currentTime, tB = lt + 1.5, tC = lt + 6;
  let [lx, ly, lz] = getPos();
  out.gain.setTargetAtTime(level(), lt, 1);

  return () => {
    const now = ac.currentTime, t = now + 0.05, dt = now - lt;
    if (dt <= 0) return;
    if (due.length) take(...due.shift());
    tickMusic(); const quiet = piece?.start ? 0 : min(1, tunes / 0.6); pad.gain.setTargetAtTime(0.75 * quiet, t, 1.5);
    if (humOf !== mood) { humOf = mood; hum(mood).forEach((m, i) => { for (const [o, d] of [humming[i * 2], humming[i * 2 + 1]]) o.frequency.setTargetAtTime(freqOf(m) + d, t, 1.5); }); }
    const [cx, cy, cz] = getPos();
    let v = hypot(cx - lx, cy - ly, cz - lz) / dt;
    if (v > 60) v = 0;
    lt = now; lx = cx; ly = cy; lz = cz;
    rush.gain.setTargetAtTime(0.45 * pow(min(v / 26, 1), 1.2), t, 0.3);
    rushF.frequency.setTargetAtTime(220 + v * 14, t, 0.3);
    const s = clamp(1 + cy / 30, 0, 1);
    const W = weatherSound, in_ = 1 - 0.45 * W.roof, k = W.void ? 0 : W.under ? 0.12 : 1; // void: past the air
    const sh = W.under ? 1 : W.shore, still = W.void ? 0 : W.cave ? 0.1 : 1;
    wash.gain.setTargetAtTime((0.2 + 0.45 * s * s) * (0.55 + 0.45 * W.sea) * (0.05 + 0.95 * sh) * still, t, 0.5); washP.pan.setTargetAtTime(W.under ? 0 : W.shorePan * (1 - sh * 0.5), t, 0.3);
    land.gain.setTargetAtTime(W.void ? 0 : W.under ? 1 : 0.16 + 0.5 * sh, t, 1);
    // gusts: slow swells that never quite repeat
    const gust = 0.72 + 0.28 * sin(now * 0.53) * sin(now * 0.23 + 1) + 0.18 * sin(now * 1.37 + 2);
    skyF.frequency.setTargetAtTime(W.under ? 260 : W.roof ? 1100 : 9000, t, 0.25);
    busF.frequency.setTargetAtTime(W.under ? 520 : 16000, t, 0.08); echo.gain.setTargetAtTime(W.cave ? 0.5 : 0, t, 0.3);
    hiss.gain.setTargetAtTime(0.15 * pow(W.rain, 1.3) * in_ * k, t, 0.4);
    patter.gain.setTargetAtTime(0.24 * W.rain * in_ * k, t, 0.4);
    drum.gain.setTargetAtTime(0.42 * W.rain * W.roof * k, t, 0.3);
    gale.gain.setTargetAtTime(1.5 * pow(W.wind, 2.2) * gust * in_ * k, t, 0.4);
    galeF.frequency.setTargetAtTime(230 + 330 * W.wind * gust, t, 0.4);
    if (W.brook > 0.01) begin('brook'); if (W.crickets > 0.01) begin('crickets');
    leaf.gain.setTargetAtTime(0.28 * W.leaves * pow(0.1 + W.wind * gust, 1.5) * in_ * k * still, t, 0.5); leafF.frequency.setTargetAtTime(1900 + 1300 * W.wind * gust, t, 0.6); leafP.pan.setTargetAtTime(W.leavesPan, t, 0.4);
    brook.gain.setTargetAtTime(0.55 * pow(W.brook, 0.8) * in_ * k, t, 0.5); brookP.pan.setTargetAtTime(W.brookPan, t, 0.3);
    crick.gain.setTargetAtTime(0.13 * W.crickets * in_ * k * still, t, 1.5);
    howl.gain.setTargetAtTime(0.5 * pow(max(W.wind * gust - 0.62, 0), 1.3) * k, t, 0.5);
    fireP.pan.setTargetAtTime(clamp(W.firePan, -1, 1) * 0.75, t, 0.1);
    crack.gain.setTargetAtTime(1.6 * W.fire * k, t, 0.2);
    blaze.gain.setTargetAtTime(0.5 * W.fire * k * (0.85 + 0.3 * sin(now * 7.3) * sin(now * 2.9)), t, 0.08);
    howlF.frequency.setTargetAtTime(430 + 420 * W.wind * gust, t, 0.6);
    if (t > tB && cy < -0.5) {
      let tt = t;
      for (let n = 1 + (rnd() * rnd() * 6 | 0); n--;) {
        const f = rr(380, 1300);
        play(bub, tt, f, f * rr(1.4, 2.2), 0.05 + 40 / f, rr(0.03, 0.08), 0.006);
        tt += rr(0.07, 0.2);
      }
      tB = tt + rr(0.5, 5);
    }
    if (t > tC) {
      const { root, scale } = MOODS[mood], f = freqOf(root + 24 + scale[[0, 1, 2, 4, 5][(rnd() * 5) | 0]]);
      if (quiet && !W.void) play(chime, t, f, f, 5, rr(0.015, 0.03) * quiet, 0.03);
      tC = t + rr(4, 12);
    }
  };
}

// ---- music: a piece is written by music.js, its notes made one at a time, and then it is played (tickMusic, ten times a second) ----
let tunes = 0.6, MUS, piece = null, mood = 'isles'; // tunes: the menu's Music, 0..1
try { const v = parseFloat(localStorage.vorxMusic); if (Number.isFinite(v)) tunes = clamp(v, 0, 1); } catch {}
const conduct = createConductor(), keys = new Map(), loudness = () => 1.6 * tunes * tunes;
const keyFor = (n) => `${n.inst}${keyOf(n.inst, n.midi)}`;
function hush(secs) {
  if (!piece) return;
  const { out } = piece, now = AC.currentTime; piece = null;
  if (out) { out.gain.setTargetAtTime(0, now, secs / 4); setTimeout(() => out.disconnect(), secs * 2000 + 500); }
}
// where: a mood (moodOf); dt: seconds since the last time
export const stopMusic = () => { if (AC) hush(2); };
export function playMusic(dt, where, night) {
  if (!AC || AC.state !== 'running' || !MUS) return;
  mood = where; const o = conduct(dt, where); if (!o) return;
  if (o.fade) hush(o.fade);
  if (o.play) { const p = compose(o.play, { night }); if (!tunes) conduct.lasts(60); else { hush(1); piece = { ...p, i: 0, need: [...new Map(p.notes.map((n) => [keyFor(n), n])).values()].filter((n) => !keys.has(keyFor(n))) }; } }
}
function tickMusic() {
  const p = piece, now = AC.currentTime; if (!p) return;
  if (p.need.length) { // one note made a tick, before it begins; raids are not kept waiting
    for (let k = p.again ? 3 : 1; k-- && p.need.length;) { const n = p.need.pop(), d = note(n.inst, keyOf(n.inst, n.midi)), b = AC.createBuffer(1, d.length, NOTE_RATE); b.copyToChannel(d, 0); keys.set(keyFor(n), b); }
    return;
  }
  if (!p.start) { p.start = now + 0.15; p.out = new GainNode(AC, { gain: p.again ? 1.4 : 1 }); p.out.connect(MUS); conduct.lasts(p.again ? p.secs : p.secs + 3); }
  for (; p.i < p.notes.length && p.start + p.notes[p.i].t < now + 0.45; p.i++) {
    const n = p.notes[p.i], t = max(now, p.start + n.t), held = INSTRUMENTS[n.inst] === 'held', rate = INSTRUMENTS[n.inst] === 'drum' ? 1 : pow(2, (n.midi - keyOf(n.inst, n.midi)) / 12);
    const s = new AudioBufferSourceNode(AC, { buffer: keys.get(keyFor(n)), playbackRate: rate, loop: held }), g = new GainNode(AC, { gain: held ? 0 : n.loud }), q = new StereoPannerNode(AC, { pan: n.pan });
    s.connect(g).connect(q).connect(p.out); s.start(t);
    if (held) { const rise = min(n.len * 0.35, 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n.loud, t + rise); g.gain.setTargetAtTime(0, t + n.len, 0.3); s.stop(t + n.len + 1.8); }
    if (n.inst === 'bass') { g.gain.setTargetAtTime(0, t + n.len, 0.12); s.stop(t + n.len + 1); }
    if (SHAKE[n.inst] && n.len > 0.5) { const o = new OscillatorNode(AC, { frequency: 4.6 + 0.8 * rnd() }), a = new GainNode(AC, { gain: 0 }); a.gain.setTargetAtTime(SHAKE[n.inst], t + 0.25, 0.3); o.connect(a).connect(s.detune); o.start(t); o.stop(t + n.len + 1.8); }
    s.onended = () => q.disconnect();
  }
  if (now > p.start + p.secs + 3) { const { out } = p; piece = null; setTimeout(() => out.disconnect(), 4000); }
}

export function initAudio(posFn, sliderEl, outEl, musicEl, musicOut) {
  getPos = posFn;
  if (musicEl) {
    musicEl.value = musicOut.textContent = round(tunes * 100);
    musicEl.oninput = () => { tunes = musicEl.value / 100; musicOut.textContent = musicEl.value; keep('vorxMusic', tunes); sound(); if (MUS) MUS.gain.setTargetAtTime(loudness(), AC.currentTime, 0.05); };
  }
  if (sliderEl && outEl) {
    sliderEl.value = outEl.textContent = round(vol * 100);
    sliderEl.oninput = () => {
      vol = sliderEl.value / 100;
      outEl.textContent = sliderEl.value;
      keep('vorxVol', vol);
      muted = false;
      sound();
      if (OUT && AC) OUT.gain.setTargetAtTime(level(), AC.currentTime, 0.05);
    };
  }
  document.addEventListener('visibilitychange', () => {
    if (AC) document.hidden ? AC.suspend() : AC.resume();
  });
}

export function sound() {
  if (!AC) {
    AC = new AudioContext({ latencyHint: 'playback' });
    setInterval(mkSound(AC), 100);
  }
  if (AC.state === 'suspended' && !document.hidden) AC.resume();
}

export function mute() {
  if (!AC || !OUT) return;
  muted = !muted;
  OUT.gain.setTargetAtTime(level(), AC.currentTime, 0.08);
}

// what goes on for as long as something runs: { sound: [loudness, [x, y, z], speed] }, all there is at the moment, told again and again. Anything left out dies away
const held = new Map();
export function holdSounds(all) {
  if (!AC || !BUS || AC.state !== 'running') return;
  const now = AC.currentTime, [x, y, z, yaw] = getPos();
  for (const k in all) if (!held.has(k)) {
    const p = new StereoPannerNode(AC), f = new BiquadFilterNode(AC, { type: 'lowpass', Q: 0.3 }), g = new GainNode(AC, { gain: 0 }), s = new AudioBufferSourceNode(AC, { buffer: take(k, 0), loop: true });
    s.connect(g).connect(f).connect(p).connect(BUS); s.start(); held.set(k, { s, g, f, p, off: 0 });
  }
  for (const [k, c] of held) {
    const q = all[k];
    if (!q) { c.off ||= now; c.g.gain.setTargetAtTime(0, now, 0.25); if (now - c.off > 3) { c.s.stop(); c.p.disconnect(); held.delete(k); } continue; }
    const h = hear([x, y, z], yaw, q[1], SOUNDS[k].carry); c.off = 0;
    c.g.gain.setTargetAtTime(0.95 * q[0] * h.loud * SOUNDS[k].gain, now, 0.2); c.p.pan.setTargetAtTime(h.pan, now, 0.1); c.f.frequency.setTargetAtTime(h.cut, now, 0.2); c.s.playbackRate.setTargetAtTime(q[2] ?? 1, now, 0.3);
  }
}

const made = new Map(), last = {};
function take(kind, i) { // one version of a sound, worked out the first time it is wanted
  const key = kind + i; let b = made.get(key);
  if (!b) { const d = render(kind, i); b = new AudioBuffer({ length: d.length, sampleRate: RATE }); b.copyToChannel(d, 0); made.set(key, b); }
  return b;
}

// One-shot sounds. at: where in the world, [x, y, z]; without it, it is your own and has no direction.
// What is struck, stepped on or broken is in foley.js; magic, signals and beasts are tones, below
export function playSfx(kind, loud = 1, at = null) {
  if (muted) return;
  sound();
  if (!AC || !BUS || AC.state !== 'running') return; // nothing piles up to be heard later
  const now = AC.currentTime;
  let to = BUS, v = 1.3 * loud; // well clear of the wind and the sea
  if (at) {
    const [x, y, z, yaw] = getPos(), h = hear([x, y, z], yaw, at, SOUNDS[kind]?.carry);
    if ((v *= h.loud) < 0.002) return;
    to = new BiquadFilterNode(AC, { type: 'lowpass', frequency: h.cut, Q: 0.3 }); to.connect(new StereoPannerNode(AC, { pan: h.pan })).connect(BUS);
  }
  if (v <= 0.001) return;

  const S = SOUNDS[kind];
  if (S) {
    if (voices >= 28 || now - (last[kind]?.t ?? -1) < 0.025) return; // enough is enough
    const i = (((last[kind]?.i ?? 0) + 1 + rnd() * (S.n - 1)) | 0) % S.n; last[kind] = { t: now, i }; // never the same one twice running
    const s = new AudioBufferSourceNode(AC, { buffer: take(kind, i), playbackRate: rr(0.94, 1.06) });
    s.connect(new GainNode(AC, { gain: v * S.gain * rr(0.85, 1.12) })).connect(to); s.start(now); voices++; s.onended = () => { voices--; to !== BUS && to.disconnect(); };
    return;
  }

  const tone = (type, f0, f1, dur, gainAmt, delay = 0) => {
    const o = new OscillatorNode(AC, { type, frequency: f0 });
    const g = new GainNode(AC, { gain: 0 });
    o.connect(g); g.connect(to);
    const t = now + delay;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainAmt * v * 0.6, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  };

  if (kind === 'crystal') {
    tone('sine', 880, 1320, 0.24, 0.55);
    tone('triangle', 1320, 1760, 0.22, 0.35, 0.03);
  } else if (kind === 'craft') {
    tone('sine', 523.25, 523.25, 0.14, 0.5);
    tone('sine', 659.25, 659.25, 0.16, 0.5, 0.07);
    tone('sine', 783.99, 783.99, 0.22, 0.55, 0.14);
  } else if (kind === 'mana') {
    tone('sine', 440, 880, 0.35, 0.5);
    tone('triangle', 660, 1100, 0.3, 0.3, 0.04);
  } else if (kind === 'bolt') {
    tone('sawtooth', 740, 260, 0.18, 0.45);
    tone('sine', 1120, 480, 0.22, 0.4, 0.02);
  } else if (kind === 'laser') {
    tone('sine', 1950, 480, 0.15, 0.55);
    tone('triangle', 2600, 920, 0.12, 0.35, 0.01);
  } else if (kind === 'shriek') { // the gloom moth, about to dive
    tone('sawtooth', 1350, 2500, 0.22, 0.28);
    tone('sawtooth', 2480, 620, 0.62, 0.34, 0.18);
    tone('square', 2610, 590, 0.60, 0.14, 0.20);
    tone('sine', 78, 40, 0.70, 0.70);
  } else if (kind === 'wingthrum') {
    tone('sine', 74, 38, 0.24, 0.55);
    tone('triangle', 112, 52, 0.16, 0.20, 0.03);
  }
}
