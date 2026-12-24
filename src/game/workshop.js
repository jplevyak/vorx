// What your base and your boats sound like. A machine is heard only while its work goes forward; turbine blades swish in time with
// those you see. Pure logic; main.js knows what is there, audio.js makes the noise.
import { abs, clamp, floor, hypot, min, PI, sqrt, TAU } from '../engine/math.js';
import { hear, SOUNDS } from '../engine/foley.js';

// loop: heard all the time it works; every: seconds between strokes, each a `shot`
export const AT_WORK = {
  miner: { loop: 'drill' }, smelter: { loop: 'furnace' }, assembler: { loop: 'hum', every: 1.1, shot: 'clunk' },
  shaving_horse: { every: 1.05, shot: 'shave' }, trip_hammer: { every: 1.25, shot: 'hammer' }, sand_kiln: { loop: 'furnace' }, ash_retort: { loop: 'bubble' }, alembic: { loop: 'bubble' },
  sash_saw: { every: 0.95, shot: 'saw' }, rolling_mill: { loop: 'mill' }, prism_saw: { loop: 'whine' }, wire_saw: { every: 1, shot: 'rasp' },
  living_loom: { every: 0.6, shot: 'clack' }, fission_press: { loop: 'hum', every: 2.6, shot: 'press' }, laser_cutter: { loop: 'whine' }, void_crucible: { loop: 'furnace' },
};
const NEAR = 45, MOST = 8; // metres; machines whose strokes are heard at once

export function createWorkshop(rnd = Math.random) {
  const known = new WeakMap(); let swing = 0;
  const rr = (a, b) => a + (b - a) * rnd();
  // e: { dt, x, y, z, list: buildings, powered(b), spin: the turbines' angle, wind 0..1, sun 0..1 }. Gives { shots: [[sound, loudness, [x, y, z]], ...], loops: { sound: [loudness, [x, y, z]] } }
  return function step(e) {
    const shots = [], loops = {}, sum = {}, near = [], ear = [e.x, e.y, e.z];
    const hold = (kind, loud, at) => { // several of a kind sound as one, where the loudest is
      const l = loud * hear(ear, 0, at, SOUNDS[kind].carry).loud; if (l <= 0) return;
      const s = (sum[kind] ||= { all: 0, top: 0 }); s.all += l * l; if (l > s.top) { s.top = l; s.loud = loud; s.at = at; }
    };
    const third = TAU / 3, was = swing; swing = e.spin;
    for (const b of e.list) {
      const d = hypot(b.x - e.x, b.y - e.y, b.z - e.z); if (d > NEAR) continue;
      const at = [b.x, b.y + 1, b.z], st = b.state, W = AT_WORK[b.type];
      if (b.type === 'generator') { // a blade comes by three times a turn, and all turn together
        if (floor(e.spin / third) !== floor(was / third)) near.push([d, 'blade', 0.35 + 0.9 * e.wind, [b.x, b.y + 4.1, b.z]]);
        hold('hum', 0.12 + 0.2 * e.wind, [b.x, b.y + 3.5, b.z]);
      } else if (b.type === 'fission') hold('hum', 1.4, at);
      else if (b.type === 'solar') { if (e.sun > 0.05) hold('hum', 0.25 * e.sun, at); } else if (b.type === 'drone_hub') { if (e.powered(b)) hold('hum', 0.6, at); } else if (b.type === 'conveyor') { if (st?.items?.length) hold('belt', 0.8, at); } else if (W && st) {
        let k = known.get(b); if (!k) known.set(b, (k = { p: st.progress, run: 0, t: rr(0, W.every || 1) }));
        if (st.progress !== k.p) k.run = 0.4; else k.run -= e.dt;
        k.p = st.progress; if (k.run <= 0) continue;
        if (W.loop) hold(W.loop, 1, at);
        if (W.every && (k.t -= e.dt) <= 0) { k.t = W.every * rr(0.95, 1.05) / (st.overclocked ? 1.35 : 1); near.push([d, W.shot, 1, at]); }
      }
    }
    near.sort((p, q) => p[0] - q[0]); for (const [, kind, loud, at] of near.slice(0, MOST)) shots.push([kind, loud * rr(0.85, 1.1), at]);
    for (const k in sum) loops[k] = [sum[k].loud * min(2, sqrt(sum[k].all) / sum[k].top), sum[k].at];
    return { shots, loops };
  };
}

// a capital at work: e: { dt, x, y, z, parts: what stands in it, near(p): how loud it is, 0 if still }. As createWorkshop's
export function createForge(rnd = Math.random) {
  let beat = 1; const VOICE = { furnace: 'furnace', cooler: 'hum', hall: 'mill', ladle: 'drill' };
  return function step(e) {
    const loops = {}, shots = [], ear = [e.x, e.y, e.z], halls = [];
    for (const p of e.parts) {
      const kind = VOICE[p.kind]; if (!kind || hypot(p.x - e.x, p.z - e.z) > 60) continue; const loud = e.near(p); if (!loud) continue;
      const at = [p.x, p.y + 3, p.z], l = loud * hear(ear, 0, at, SOUNDS[kind].carry).loud; if (p.kind === 'hall') halls.push(at);
      if (l > 0 && !(loops[kind]?.l > l)) loops[kind] = Object.assign([loud, at], { l });
    }
    if (halls.length && (beat -= e.dt) <= 0) { beat = 1.4 + rnd() * 1.3; shots.push([rnd() < 0.3 ? 'press' : 'hammer', 1.3 + 0.5 * rnd(), halls[floor(rnd() * halls.length)]]); }
    return { shots, loops };
  };
}

// e: { dt, t, boat: the one you sail or null, spec: its line in BOATS, speed, at: [x, y, z], wind: 0..1, power: 0..1 what the sails give, rowing, sea: 0..1, moored: [[x, y, z], ...] near by, tank: { at, speed } or null, bike: { at, speed, gas: 0..1, lit } or null, hover: the same }
export function createHelm(rnd = Math.random) {
  const rr = (a, b) => a + (b - a) * rnd(); let creak = 1, flap = 0.5, idle = 2, phase = 0;
  return function step(e) {
    const shots = [], loops = {}, dt = e.dt, v = abs(e.speed || 0);
    if (e.boat) {
      const { spec, at } = e, set = spec.paddled ? 0 : e.boat.sailVis ?? 0, up = e.boat.lift || 0, big = clamp(spec.len / 4, 0.5, 1.5), n = floor((e.t * 5.2 - PI / 2) / TAU);
      loops.hull = [(0.08 + 1.1 * clamp(v / 14, 0, 1)) * (1 - 0.6 * up), at, 0.8 + 0.35 * clamp(v / 14, 0, 1)];
      if (set > 0.05) loops.canvas = [set * e.wind * (0.4 + 0.8 * e.power), at, 0.85 + 0.3 * e.wind];
      if (n !== phase && e.rowing) shots.push([spec.paddled ? 'stroke' : 'lap', 1.6, at]); // in time with the pull of the oars (driveBoat)
      phase = n;
      if (set > 0.2 && e.power < 0.12 && (flap -= dt * (0.4 + e.wind)) <= 0) { flap = rr(0.35, 1); shots.push(['sail', (0.4 + e.wind) * set, at]); } // sails that do not draw, flogging
      if ((creak -= dt * (0.35 + 1.2 * e.sea + 0.5 * e.power + 0.02 * v)) <= 0) { creak = rr(1.2, 4.5); shots.push(['timbers', big * rr(0.5, 1), at]); }
    }
    if (e.tank) loops.engine = [0.6 + 0.6 * clamp(abs(e.tank.speed) / 10, 0, 1), e.tank.at, 0.9 + 0.7 * clamp(abs(e.tank.speed) / 10, 0, 1)];
    if (e.bike) loops.engine = [e.bike.lit ? 0.35 + 0.65 * e.bike.gas : 0, e.bike.at, 1.5 + 0.7 * e.bike.gas + 0.05 * abs(e.bike.speed)]; // one cylinder, turning faster
    if (e.hover) loops.hover = [e.hover.lit ? 0.4 + 0.6 * e.hover.gas : 0, e.hover.at, 0.8 + 0.35 * e.hover.gas + 0.02 * abs(e.hover.speed)];
    if (e.moored.length && (idle -= dt) <= 0) { idle = rr(0.8, 3.2) / (0.7 + e.sea); const at = e.moored[floor(rnd() * e.moored.length)]; shots.push([rnd() < 0.7 ? 'lap' : 'timbers', 0.7, at]); }
    return { shots, loops };
  };
}
