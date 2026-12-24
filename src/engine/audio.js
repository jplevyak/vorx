// ============================================================================
// procedural Web Audio ambience (no sample files)
// ============================================================================
import { keep } from './quality.js';
import { clamp, exp, hypot, max, min, pow, rnd, round, rr, sin } from './math.js';

let AC = null;
let OUT = null;
let muted = false;
let getPos = () => [0, 0, 0];
let roll = null;
// set by the game every frame: rain and wind 0..1, sea state, roof 1 under shelter, under = under water
export const weatherSound = { rain: 0, wind: 0, sea: 1, roof: 0, under: false, fire: 0, firePan: 0 };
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
  const src = (playbackRate, ...to) => N(AudioBufferSourceNode, { buffer: nb, loop: true, playbackRate }, ...to);

  const rum = G(0.28, out);
  src(1, BQ('lowpass', 150, 0.7, rum));
  lfo(0.07, 0.09, rum.gain);
  lfo(0.113, 0.07, rum.gain);

  const wash = G(0.25, out), wave = G(1, wash), rush = G(0, out), rushF = BQ('bandpass', 300, 0.9, rush);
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

  const pad = G(0.75, out, G(1.4, wet));
  [73.42, 110, 164.81, 246.94, 369.99].forEach((f, i) => {
    const g = G(0.018 - i * 0.0025, pad);
    N(OscillatorNode, { frequency: f }, g);
    N(OscillatorNode, { frequency: f + rr(0.03, 0.11) }, g);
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

  const NOTES = [0, 2, 5, 7, 9, 12, 14, 17, 19];
  let lt = ac.currentTime, tB = lt + 1.5, tC = lt + 6;
  let [lx, ly, lz] = getPos();
  out.gain.setTargetAtTime(level(), lt, 1);

  return () => {
    const now = ac.currentTime, t = now + 0.05, dt = now - lt;
    if (dt <= 0) return;
    const [cx, cy, cz] = getPos();
    let v = hypot(cx - lx, cy - ly, cz - lz) / dt;
    if (v > 60) v = 0;
    lt = now; lx = cx; ly = cy; lz = cz;
    rush.gain.setTargetAtTime(0.45 * pow(min(v / 26, 1), 1.2), t, 0.3);
    rushF.frequency.setTargetAtTime(220 + v * 14, t, 0.3);
    const s = clamp(1 + cy / 30, 0, 1);
    const W = weatherSound, in_ = 1 - 0.45 * W.roof, k = W.under ? 0.12 : 1;
    wash.gain.setTargetAtTime((0.2 + 0.45 * s * s) * (0.55 + 0.45 * W.sea), t, 0.5);
    // gusts: slow swells that never quite repeat
    const gust = 0.72 + 0.28 * sin(now * 0.53) * sin(now * 0.23 + 1) + 0.18 * sin(now * 1.37 + 2);
    skyF.frequency.setTargetAtTime(W.under ? 260 : W.roof ? 1100 : 9000, t, 0.25);
    hiss.gain.setTargetAtTime(0.15 * pow(W.rain, 1.3) * in_ * k, t, 0.4);
    patter.gain.setTargetAtTime(0.24 * W.rain * in_ * k, t, 0.4);
    drum.gain.setTargetAtTime(0.42 * W.rain * W.roof * k, t, 0.3);
    gale.gain.setTargetAtTime(1.5 * pow(W.wind, 2.2) * gust * in_ * k, t, 0.4);
    galeF.frequency.setTargetAtTime(230 + 330 * W.wind * gust, t, 0.4);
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
      const f = 440 * pow(2, NOTES[(rnd() * 9) | 0] / 12);
      play(chime, t, f, f, 5, rr(0.015, 0.03), 0.03);
      tC = t + rr(4, 12);
    }
  };
}

export function initAudio(posFn, sliderEl, outEl) {
  getPos = posFn;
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

// Procedural one-shot SFX for harvesting, breaking, crafting & mana pulses
export function playSfx(kind, loud = 1) {
  if (muted) return;
  sound();
  if (!AC || !OUT) return;
  const now = AC.currentTime;
  const v = 0.28 * level() * loud;
  if (v <= 0.001) return;

  const tone = (type, f0, f1, dur, gainAmt, delay = 0) => {
    const o = new OscillatorNode(AC, { type, frequency: f0 });
    const g = new GainNode(AC, { gain: 0 });
    o.connect(g); g.connect(OUT);
    const t = now + delay;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainAmt * v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  };

  if (kind === 'douse') { // steam
    const n = (AC.sampleRate * 1.6) | 0, b = new AudioBuffer({ length: n, sampleRate: AC.sampleRate }), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / 900) * Math.exp(-i / n * 4.5);
    const s = new AudioBufferSourceNode(AC, { buffer: b }), f = new BiquadFilterNode(AC, { type: 'highpass', frequency: 2600 }), g = new GainNode(AC, { gain: 0.9 * v });
    s.connect(f); f.connect(g); g.connect(OUT); s.start(now);
  } else if (kind === 'chop') {
    tone('triangle', 175, 58, 0.11, 1.1);
    tone('square', 95, 42, 0.07, 0.35);
  } else if (kind === 'creak') { // a trunk giving way
    [0, 0.13, 0.24, 0.42, 0.5].forEach((d, i) => tone('sawtooth', 210 - i * 14 + Math.random() * 30, 120 - i * 8, 0.09 + 0.03 * i, 0.22, d));
    tone('square', 78, 52, 0.5, 0.12, 0.2);
  } else if (kind === 'timber') { // and coming down
    const n = (AC.sampleRate * 0.9) | 0, b = new AudioBuffer({ length: n, sampleRate: AC.sampleRate }), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / 500) * Math.exp(-i / n * 6);
    const s = new AudioBufferSourceNode(AC, { buffer: b }), f = new BiquadFilterNode(AC, { type: 'bandpass', frequency: 900, Q: 0.4 }), g = new GainNode(AC, { gain: 1.1 * v });
    s.connect(f); f.connect(g); g.connect(OUT); s.start(now); // leaves and twigs
    tone('sine', 88, 30, 0.42, 1.5);
    tone('triangle', 130, 44, 0.2, 0.7, 0.02);
  } else if (kind === 'mine') {
    tone('triangle', 920, 420, 0.12, 0.7);
    tone('sine', 1650, 1180, 0.09, 0.45);
  } else if (kind === 'crystal') {
    tone('sine', 880, 1320, 0.24, 0.55);
    tone('triangle', 1320, 1760, 0.22, 0.35, 0.03);
  } else if (kind === 'break') {
    tone('triangle', 220, 48, 0.22, 1.0);
    tone('sine', 520, 780, 0.18, 0.45, 0.05);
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
  } else if (kind === 'hurt') {
    tone('sawtooth', 145, 52, 0.24, 0.9);
    tone('square', 92, 38, 0.16, 0.5, 0.03);
  } else if (kind === 'splash') {
    tone('triangle', 260, 110, 0.20, 0.6);
    tone('sine', 420, 190, 0.24, 0.35, 0.04);
  } else if (kind === 'cannon') {
    tone('sawtooth', 140, 34, 0.26, 1.15);
    tone('square', 90, 28, 0.20, 0.65, 0.02);
    tone('triangle', 320, 65, 0.14, 0.45, 0.01);
  } else if (kind === 'laser') {
    tone('sine', 1950, 480, 0.15, 0.55);
    tone('triangle', 2600, 920, 0.12, 0.35, 0.01);
  } else if (kind === 'growl') {
    tone('sawtooth', 112, 68, 0.32, 0.72);
    tone('triangle', 84, 54, 0.28, 0.55, 0.04);
    tone('sawtooth', 142, 82, 0.18, 0.40, 0.12);
  } else if (kind === 'shriek') { // the gloom moth, about to dive
    tone('sawtooth', 1350, 2500, 0.22, 0.28);
    tone('sawtooth', 2480, 620, 0.62, 0.34, 0.18);
    tone('square', 2610, 590, 0.60, 0.14, 0.20);
    tone('sine', 78, 40, 0.70, 0.70);
  } else if (kind === 'wingthrum') {
    tone('sine', 74, 38, 0.24, 0.55);
    tone('triangle', 112, 52, 0.16, 0.20, 0.03);
  } else if (kind === 'bite') {
    tone('sawtooth', 260, 74, 0.14, 0.95);
    tone('square', 165, 48, 0.10, 0.55, 0.02);
  }
}
