// ============================================================================
// procedural Web Audio ambience (no sample files)
// ============================================================================
import { keep } from './quality.js';
import { clamp, exp, hypot, min, pow, rnd, round, rr } from './math.js';

let AC = null;
let OUT = null;
let muted = false;
let getPos = () => [0, 0, 0];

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
    wash.gain.setTargetAtTime(0.2 + 0.45 * s * s, t, 0.5);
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
export function playSfx(kind) {
  if (muted) return;
  sound();
  if (!AC || !OUT) return;
  const now = AC.currentTime;
  const v = 0.28 * level();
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

  if (kind === 'chop') {
    tone('triangle', 175, 58, 0.11, 1.1);
    tone('square', 95, 42, 0.07, 0.35);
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
  } else if (kind === 'bite') {
    tone('sawtooth', 260, 74, 0.14, 0.95);
    tone('square', 165, 48, 0.10, 0.55, 0.02);
  }
}
