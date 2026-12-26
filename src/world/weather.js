// ============================================================================
// weather: pressure systems that ride the wind across the world
// ============================================================================
// One number per place, "s", runs from settled (0) to violent (1); everything else is read off it.
// The systems, the clouds and the wind-blown layers all move by adding up wind x time, so a change of wind
// bends their path and never makes them jump.
import { cardinalAt } from './terrain.js';
import { ARCHIPELAGO_R } from './rings.js';
import { PI, SEA_MAX, SWELL, TAU, clamp, cos, fbm, max, min, mix, seaGain, sin, sstep, vnoise } from '../engine/math.js';

// cover: share of the sky the low clouds fill; type: 0 stratus, .5 cumulus, 1 cumulonimbus; dark: how much water they hold;
// mid: altocumulus, thickening to altostratus; high: cirrus, thickening to cirrostratus
const FIELDS = ['cover', 'type', 'dark', 'mid', 'high', 'rain', 'storm', 'fog', 'wind', 'cold'];
const row = (...v) => Object.fromEntries(FIELDS.map((f, i) => [f, v[i] ?? 0]));
export const PRESETS = {
  //             cover type dark mid  high rain storm fog wind cold
  clear:    row(0.04, 0.40, 0.0, 0.00, 0.22, 0.0, 0, 0.00, 0.46),
  fair:     row(0.34, 0.50, 0.0, 0.12, 0.40, 0.0, 0, 0.00, 0.60),
  cloudy:   row(0.60, 0.60, 0.2, 0.40, 0.55, 0.0, 0, 0.04, 0.72),
  overcast: row(0.94, 0.22, 0.4, 0.75, 0.70, 0.0, 0, 0.10, 0.60),
  rain:     row(1.00, 0.36, 0.8, 0.90, 0.80, 0.6, 0, 0.24, 0.80),
  storm:    row(0.86, 1.00, 1.0, 0.70, 0.90, 1.0, 1, 0.20, 1.00),
  drystorm: row(0.80, 1.00, 0.8, 0.70, 0.90, 0.05, 1, 0.04, 1.00), // thunder, and rain that dries up before it lands
  snow:     row(0.96, 0.30, 0.3, 0.80, 0.70, 0.7, 0, 0.30, 0.40, 1), // rain, with the snow line brought down to the sea
  fog:      row(0.80, 0.05, 0.1, 0.30, 0.30, 0.0, 0, 1.00, 0.12),
};
const SCALE = [[0.12, 'clear'], [0.34, 'fair'], [0.55, 'cloudy'], [0.70, 'overcast'], [0.83, 'rain'], [0.96, 'storm']].map(([s, k]) => [s, PRESETS[k]]);

export const CLOUD_SPEED = 3; // a day lasts 12 minutes, so the sky runs faster than the wind at the ground, by one fixed factor
export const windMs = (str) => (5 + str * 17) * 0.447; // the speed the wind gauge shows, in m/s
const SYSTEM = 5200; // metres across a pressure system
const LAYERS = [['low', CLOUD_SPEED, 0], ['mid', CLOUD_SPEED * 1.6, 0.2], ['high', CLOUD_SPEED * 2.6, 0.38], ['ground', 1, 0]]; // speed against the wind, turned by

// How high a wave of some length runs once a wind (0..1) has blown for long enough. A light wind raises only short waves; the
// longest it can raise grows with the square of its speed, and with it the height of the sea
export function waveHeight({ L, A }, str, storm = 0) {
  const u = windMs(str) / windMs(1), full = A * seaGain(L, 1.35);
  return mix(full * max(0.04, Math.exp(-0.625 * (L / (240 * u * u)) ** 2)), A * seaGain(L, SEA_MAX), storm);
}
const CALM = SWELL.reduce((s, w) => s + w.A, 0);

// weather from a severity
export function fromSeverity(s, out = {}) {
  let i = 0;
  while (i < SCALE.length - 2 && s > SCALE[i + 1][0]) i++;
  const [a, A] = SCALE[i], [b, B] = SCALE[i + 1], k = sstep(a, b, s);
  for (const f of FIELDS) out[f] = mix(A[f], B[f], k);
  return out;
}

export const isSnow = (w, x, y, z) => y > snowLine(x, z, w.cold);
// the plain name of some weather
export const nameOf = (h, snow = h.cold > 0.5) => (h.fog > 0.6 ? 'Fog' : h.storm > 0.5 ? (h.rain < 0.3 ? 'Dry Storm' : snow ? 'Blizzard' : 'Storm') : h.rain > 0.3 ? (snow ? 'Snow' : 'Rain')
  : h.cover > 0.78 ? 'Overcast' : h.cover > 0.47 ? 'Cloudy' : h.cover > 0.16 ? 'Fair' : 'Clear');

// height above which rain falls as snow
export function snowLine(x, z, cold = 0) {
  const c = cardinalAt(x, z);
  return mix(mix(34, 16.5, sstep(ARCHIPELAGO_R - 60, ARCHIPELAGO_R + 240, c.dist)), 7, c.wN) + c.wS * 9 - cold * 60; // none in the tropical islands at the centre
}

export function createWeather(seed, saved) {
  const sx = (seed % 977) * 13.7, sz = (seed % 1009) * 7.9;
  const st = { t: 0, ang: 0.75, str: 0.62, wet: 0, snow: 0, sea: 1 }; // sea: how high it runs, 1 = a fresh breeze; wet, snow: how soaked the ground is, how thick the snow lies
  st.waves = null; // of each wave: the way it runs, its height, its phase
  for (const [k] of LAYERS) st[k] = [0, 0];
  let squall = null; // one small storm, met at sea: { x, z, r, k: how far it has gathered }
  let windLock = false, forced = null, forceK = 0, forceTo = 0;

  // settled (0) .. violent (1), before any forcing
  function severity(x, z) {
    const u = (x - st.low[0]) / SYSTEM + sx, v = (z - st.low[1]) / SYSTEM + sz;
    const n = fbm(u, st.t / 420, v, 3);
    const c = cardinalAt(x, z);
    return clamp(0.45 + (n - 0.5) * 2.25 + c.wW * 0.12 + c.wE * 0.05 - c.wS * 0.18, 0, 1);
  }
  // some systems bring hardly any rain, however dark they look (0 wet .. 1 dry): most often over the desert and the ash lands
  function dryness(x, z) {
    const n = vnoise((x - st.low[0]) / (SYSTEM * 1.6) + sz + 71, st.t / 900, (z - st.low[1]) / (SYSTEM * 1.6) + sx);
    const c = cardinalAt(x, z);
    return sstep(0.63, 0.70, n + c.wS * 0.10 + c.wW * 0.06);
  }
  function at(x, z, out = {}) {
    fromSeverity(severity(x, z), out);
    const dry = out.rain > 0.02 ? dryness(x, z) : 0;
    if (dry) { out.rain *= 1 - 0.95 * dry; out.dark *= 1 - 0.2 * dry; out.fog *= 1 - 0.8 * dry; }
    const u = (x - st.low[0]) / 2600 + sz, v = (z - st.low[1]) / 2600 + sx; // no two fair days quite alike
    const q = vnoise(u, st.t / 300 + 40, v) - 0.5;
    out.cover = clamp(out.cover * (1 + q * 0.7), 0, 1);
    out.type = clamp(out.type + q * 0.22 * (1 - out.storm), 0, 1);
    if (forceK > 0) for (const f of FIELDS) out[f] = mix(out[f], forced[f], forceK);
    if (squall) { const k = squall.k * (1 - sstep(squall.r * 0.6, squall.r, Math.hypot(x - squall.x, z - squall.z))); if (k > 0) for (const f of FIELDS) out[f] = mix(out[f], PRESETS.storm[f], k); }
    return out;
  }

  // Short waves rise and turn with the wind within seconds; the long rollers need it to last, and run on after it has dropped.
  // A wave turns about the viewer: its phase is shifted to stay put there, or the whole sea would slide sideways under them
  function stepSea(dt, x, z) {
    const to = st.ang - PI / 2;
    let sum = 0;
    SWELL.forEach((w, i) => {
      const s = st.waves[i], want = waveHeight(w, st.str, here.storm ?? 0);
      const tau = 3 * Math.sqrt(w.L) * (want < s[1] ? 2.5 : 1);
      s[1] += (want - s[1]) * (1 - Math.exp(-dt / tau));
      let d = (to + w.off - s[0]) % TAU;
      if (d > PI) d -= TAU; else if (d < -PI) d += TAU;
      const most = 0.25 * (w.w / w.k) / (6 * w.L) * dt; // as far off as it can be seen, a quarter of the speed it runs at
      const a = s[0] + clamp(d, -most, most);
      s[2] = (s[2] - w.k * ((cos(a) - cos(s[0])) * x + (sin(a) - sin(s[0])) * z)) % TAU;
      s[0] = a % TAU;
      sum += s[1];
    });
    st.sea = min(SEA_MAX, (sum / CALM) ** 0.74); // inverse of adding up seaGain
  }

  const here = {};
  function step(dt, x, z) {
    st.t += dt;
    const d = forceTo - forceK;
    if (d) forceK = Math.abs(d) < dt / 6 ? forceTo : forceK + Math.sign(d) * dt / 6;
    const now = at(x, z), k = here.cover === undefined ? 1 : 1 - Math.exp(-dt / 3);
    for (const f of FIELDS) here[f] = mix(here[f] ?? 0, now[f], k);
    const p = here.rain;
    st.wet = clamp(st.wet + (p > 0.04 ? dt * p / 14 : -dt / 110), 0, p > 0.04 ? max(st.wet, min(1, 0.35 + p)) : 1);
    st.snow = clamp(st.snow + (p > 0.04 ? dt * p / 40 : -dt / 260), 0, 1);
    if (!windLock) {
      st.ang = (st.ang + (sin(st.t * 0.027) * 0.045 + cos(st.t * 0.013) * 0.025) * dt + TAU) % TAU;
      const want = clamp(here.wind + 0.16 * sin(st.t * 0.038 + 0.9), 0.04, 1);
      st.str += (want - st.str) * (1 - Math.exp(-dt / 5));
    }
    stepSea(dt, x, z);
    const v = windMs(st.str) * dt;
    for (const [name, sp, turn] of LAYERS) {
      st[name][0] += sin(st.ang + turn) * v * sp;
      st[name][1] -= cos(st.ang + turn) * v * sp;
    }
  }

  // one try at lightning somewhere within earshot: strikes only where a storm stands. ground: the bolt leaves the cloud
  const spot = {};
  function strike(x, z, rnd) {
    const a = rnd() * TAU, r = 150 + 7500 * rnd() ** 1.25, sx_ = x + cos(a) * r, sz_ = z + sin(a) * r;
    return rnd() < at(sx_, sz_, spot).storm ? { x: sx_, z: sz_, dist: r, ground: rnd() < 0.45 } : null;
  }

  // a new world opens on a fair day: slide the systems until one is overhead
  function openFair(x, z) {
    for (let i = 0; i < 400; i++) {
      const s = severity(x, z);
      if (s > 0.28 && s < 0.4) break;
      st.low[0] += SYSTEM * 0.13; st.low[1] += SYSTEM * 0.05;
    }
  }

  if (saved && Number.isFinite(saved.t) && LAYERS.every(([k]) => Array.isArray(saved[k]) && saved[k].length === 2 && saved[k].every(Number.isFinite))) {
    st.t = saved.t;
    if (Number.isFinite(saved.ang)) st.ang = ((saved.ang % TAU) + TAU) % TAU;
    if (Number.isFinite(saved.str)) st.str = clamp(saved.str, 0, 1);
    for (const [k] of LAYERS) st[k] = [...saved[k]];
    if (Array.isArray(saved.waves) && saved.waves.length === SWELL.length && saved.waves.every((w) => Array.isArray(w) && w.length === 3 && w.every(Number.isFinite))) {
      st.waves = saved.waves.map(([a, h, ph], i) => [a % TAU, clamp(h, 0, SWELL[i].A * seaGain(SWELL[i].L, SEA_MAX)), ph % TAU]);
    }
    for (const k of ['wet', 'snow']) if (Number.isFinite(saved[k])) st[k] = clamp(saved[k], 0, 1);
  } else openFair(0, 0);
  st.waves ??= SWELL.map((w) => [st.ang - PI / 2 + w.off, waveHeight(w, st.str), w.ph]);
  stepSea(0, 0, 0);

  return {
    // hand the sea over to whatever draws it and floats on it
    putSea(sea) {
      sea.k = st.sea;
      st.waves.forEach(([a, h, ph], i) => sea.waves.set([cos(a), sin(a), h, ph], i * 4));
    },
    set squall(s) { squall = s; },
    state: st, here, at, severity, step, strike,
    get forced() { return forceTo ? Object.keys(PRESETS).find((k) => PRESETS[k] === forced) : null; },
    // hold one kind of weather everywhere (null: let it change again)
    force(name) {
      if (name === null) { forceTo = 0; return true; }
      if (!Object.hasOwn(PRESETS, name)) return false;
      forced = PRESETS[name]; forceTo = 1; return true;
    },
    lockWind(deg, str) {
      windLock = deg !== null;
      if (!windLock) return;
      st.ang = (((deg * PI) / 180) % TAU + TAU) % TAU; st.str = clamp(str, 0, 1);
    },
    // the plain name of the weather overhead
    name: () => nameOf(here),
    // the weather at a place at each of the given times from now (seconds, rising): a copy of the sky is run on ahead
    forecast(x, y, z, times) {
      const w = createWeather(seed, structuredClone(st));
      if (forceTo) { w.force(Object.keys(PRESETS).find((k) => PRESETS[k] === forced)); w.step(6, x, z); }
      if (windLock) w.lockWind(st.ang * 180 / PI, st.str);
      w.step(0.001, x, z);
      let t = 0;
      return times.map((to) => {
        while (t < to) { const dt = min(2, to - t); w.step(dt, x, z); t += dt; }
        return { name: nameOf(w.here, isSnow(w.here, x, y, z)), str: w.state.str, ang: w.state.ang, after: to };
      });
    },
    export: () => structuredClone(st),
  };
}
