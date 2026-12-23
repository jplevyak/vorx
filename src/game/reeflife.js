// ============================================================================
// The moray in its hole, the octopus on the seabed, the cuttlefish over it: one strikes at whoever lingers by its door, the others flee in a cloud of ink
// ============================================================================
// At rest each is where its row says (vsMoray, vsOctopus and vsCuttle in wgsl.js); one that is up to something has an `ai` until it has settled
import { abs, atan2, clamp, cos, hypot, max, min, PI, sin, TAU } from '../engine/math.js';
import { fishPos } from '../world/shoal.js';
import { noise } from './prey.js';

export const REEF_KINDS = ['moray', 'octopus', 'cuttlefish']; // in the order of a chunk's `den` lists
export const REEF = {
  // crowd: m in front of its nose at which a moray warns you off; warn: s it gapes before it strikes; lunge: how far beyond its place it can reach, in its own size; hide, sulk: s out of sight after a strike, and after being hurt
  moray:      { name: 'Moray Eel',  hp: 90, dmg: 13, crowd: 1.5, warn: 1.1, lunge: 1.25, bite: 0.8, hide: 1.6, sulk: 5, drops: { raw_fish: 2, hide: 1 }, back: true },
  // see: bolts from a player this near who moves at a jog (noise in prey.js); speed: m/s as it goes; dash: for so many seconds; ink: s before it has more
  octopus:    { name: 'Octopus',    hp: 45, see: 3.4, speed: 7.5, dash: 1.6, ink: 14, mid: 0.13, drops: { raw_octopus: 1, ink_sac: 1 }, back: true },
  cuttlefish: { name: 'Cuttlefish', hp: 28, see: 4.6, speed: 9,   dash: 1.2, ink: 14, mid: 0,    drops: { raw_cuttlefish: 1, ink_sac: 1 }, back: true },
};
const LEASH = 32, TURN = 1.3, CUT = [0.3, 2]; // m from home; how far a moray bends round, either way; how a cuttlefish rises and falls on its oval
const about = (a) => ((a % TAU) + TAU + PI) % TAU - PI;
const toward = (a, b, k) => a + clamp(b - a, -k, k), turnTo = (a, b, k) => a + clamp(about(b - a), -k, k);

const ROW = new Float32Array(8);
const onOval = (f, t) => { ROW.set([f.ax, f.ay, f.az, f.R, f.ph, f.spd, f.sz, f.sd]); return fishPos(ROW, 0, t, CUT); };
const head = (f, ext, yaw, pitch) => { const q = max(ext - 0.2 * f.sz, 0); return [f.ax + cos(yaw) * cos(pitch) * q, f.ay + sin(pitch) * q + 0.1 * f.sz, f.az + sin(yaw) * cos(pitch) * q]; };
// where to aim for one. A moray's row: its door, how far out it is, yaw, pitch, size, seed
export function reefPos(f, t) {
  const a = f.ai;
  if (f.kind === 'moray') return a ? head(f, a.ext, a.yaw, a.pitch) : head(f, f.R, f.ph, f.spd);
  const [x, y, z] = a ? [a.x, a.y, a.z] : f.kind === 'octopus' ? [f.ax, f.ay, f.az] : onOval(f, t);
  return [x, y + REEF[f.kind].mid * f.sz, z];
}
export const tucked = (f) => f.kind === 'moray' && f.ai && f.ai.ext < 0.3 * f.sz; // in its hole, where nothing gets at it

const watchful = (f) => (f.ai = { state: 'warn', ext: f.R, yaw: f.ph, pitch: f.spd, gape: 0, t: REEF.moray.warn, bit: false });
// off it goes, away from (x, y, z)
function bolt(f, a, e, side) {
  const P = REEF[f.kind], dx = a.x - e.x, dz = a.z - e.z;
  a.home ??= [a.x, a.y, a.z]; a.state = 'flee'; a.t = P.dash; a.dir = atan2(dz, dx) + side; a.up = 0.3;
  if (hypot(a.x - a.home[0], a.z - a.home[2]) > LEASH) { // far enough: round to one side of you and back
    const h = atan2(a.home[2] - a.z, a.home[0] - a.x), off = about(h - a.dir); a.dir += clamp(off, -2.2, 2.2);
  }
  if (a.ink > 0) return null;
  a.ink = P.ink; return 'ink';
}
function begin(f, t) {
  if (f.ai) return f.ai;
  if (f.kind === 'moray') return watchful(f);
  const p = f.kind === 'octopus' ? [f.ax, f.ay, f.az] : onOval(f, t), q = f.kind === 'octopus' ? null : onOval(f, t + 0.1);
  return (f.ai = { state: 'flee', x: p[0], y: p[1], z: p[2], home: f.home, yaw: q ? atan2(q[2] - p[2], q[0] - p[0]) : f.ph, pitch: 0, jet: 0, hue: 0, ink: f.ink || 0, t: 0, dir: 0, up: 0, v: 0 });
}
// it has been hurt, or one beside it has taken fright. e as for stepReef; returns 'ink' if there is some
export function startle(f, t, e, rnd = Math.random, hurt = true) {
  const a = begin(f, t);
  if (f.kind !== 'moray') return bolt(f, a, e, (rnd() - 0.5) * 1.2);
  if (a.state === 'strike' || a.state === 'hide') return null;
  if (hurt) { const [d, at] = facing(f, e); if (e.bold && at < TURN && d < reachOf(f)) { a.state = 'strike'; a.t = 0.5; a.bit = false; a.sore = true; } else { a.state = 'draw'; a.sore = true; } }
  return null;
}
const reachOf = (f) => f.R + REEF.moray.lunge * f.sz + REEF.moray.bite;
const facing = (f, e) => { const dx = e.x - f.ax, dy = e.y - f.ay, dz = e.z - f.az, yaw = atan2(dz, dx); return [hypot(dx, dy, dz), abs(about(yaw - f.ph)), yaw, clamp(atan2(dy, hypot(dx, dz)), -0.3, 1.1)]; };

// should one that is at rest take notice? pv: how fast the player moves; bold: whether they are in the water to be bitten; wet: in the water at all
export function heed(f, t, e) {
  if (f.ink > 0) f.ink -= e.dt;
  if (!e.wet) return false;
  if (f.kind === 'moray') { const [d, at] = facing(f, e); return e.bold && at < TURN && d < f.R + REEF.moray.crowd; }
  const p = reefPos(f, t); return hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z) < REEF[f.kind].see * noise(e.pv);
}
// up to something from now on; returns 'ink' or null
export const stir = (f, t, e, rnd) => (f.kind === 'moray' ? (watchful(f), null) : startle(f, t, e, rnd, false));

function stepMoray(f, a, e) {
  const P = REEF.moray, { dt } = e, [d, at, yaw, pitch] = facing(f, e), can = e.bold && at < TURN, most = f.R + P.lunge * f.sz; let out = null;
  a.t -= dt;
  const back = (k) => { a.yaw = turnTo(a.yaw, f.ph, k * dt); a.pitch = toward(a.pitch, f.spd, k * dt); };
  if (a.state === 'warn') { // out as far as it will come, mouth wide, following you
    const near = can && d < f.R + P.crowd + 0.4;
    a.ext = toward(a.ext, f.R, 0.7 * dt); a.gape = toward(a.gape, near ? 0.7 : 0, 1.6 * dt);
    if (near) { a.yaw = turnTo(a.yaw, yaw, 1.8 * dt); a.pitch = toward(a.pitch, pitch, 1.2 * dt); if (a.t <= 0 && a.ext > f.R * 0.8) { a.state = 'strike'; a.t = 0.5; a.bit = false; } } else {
      back(1); a.t = max(a.t, P.warn * 0.6);
      if (a.ext >= f.R - 0.01 && a.gape < 0.02 && abs(about(a.yaw - f.ph)) < 0.02 && abs(a.pitch - f.spd) < 0.02) return 'home';
    }
  } else if (a.state === 'strike') {
    a.gape = toward(a.gape, a.bit ? 0 : 1, 8 * dt); a.yaw = turnTo(a.yaw, f.ph + clamp(about(yaw - f.ph), -TURN, TURN), 9 * dt); a.pitch = toward(a.pitch, pitch, 6 * dt);
    a.ext = min(most, a.ext + min(9 * dt, max(d - 0.15 - a.ext, 0)));
    const h = head(f, a.ext, a.yaw, a.pitch);
    if (!a.bit && e.bold && hypot(h[0] - e.x, h[1] - e.y, h[2] - e.z) < P.bite) { a.bit = true; a.t = min(a.t, 0.1); out = 'bite'; }
    if (a.t <= 0) a.state = 'draw';
  } else if (a.state === 'draw') {
    a.gape = toward(a.gape, 0, 3 * dt); a.ext = max(0, a.ext - 4.5 * dt); back(2);
    if (!a.ext) { a.state = 'hide'; a.t = a.sore ? P.sulk : P.hide; a.sore = false; a.yaw = f.ph; a.pitch = f.spd; }
  } else if (a.t <= 0) { a.state = 'warn'; a.t = P.warn; }
  return out;
}
// on along (yaw, pitch) by `go` metres, or the nearest way round what is there
function swim(a, yaw, pitch, go, sz, clear) {
  const top = -0.5 * sz, look = go + 0.4 * sz;
  for (const [s, p] of [[0, 0], [0, 0.6], [0.7, 0.2], [-0.7, 0.2], [0, -0.6], [1.4, 0.4], [-1.4, 0.4], [2.3, 0.3], [-2.3, 0.3]]) {
    const w = yaw + s, q = clamp(pitch + p, -1.2, 1.2), x = cos(w) * cos(q), y = sin(q), z = sin(w) * cos(q);
    if (!clear(a.x + x * look, min(top, a.y + y * look), a.z + z * look) || !clear(a.x + x * go, min(top, a.y + y * go), a.z + z * go)) continue;
    a.x += x * go; a.y = min(top, a.y + y * go); a.z += z * go; return w;
  }
  return null;
}
// e: dt; x, y, z: the player's middle; pv: their speed; wet, bold: as for heed; clear(x, y, z): open water; floor(x, y, z): height of the seabed below, or null; t: the time
// returns 'bite' when a moray lands one, 'ink' when some is let go, 'home' when it has settled, else null
export function stepReef(f, a, e, rnd = Math.random) {
  if (f.kind === 'moray') return stepMoray(f, a, e);
  const P = REEF[f.kind], { dt } = e, d = hypot(a.x - e.x, a.y - e.y, a.z - e.z), octo = f.kind === 'octopus';
  a.ink -= dt; a.t -= dt;
  if (a.state !== 'flee' && e.wet && d < P.see * noise(e.pv)) return bolt(f, a, e, (rnd() - 0.5) * 1.2);
  if (a.state === 'flee') { // tail first, in one long push
    const k = clamp(a.t / P.dash, 0, 1); a.v = P.speed * (0.3 + 0.7 * k);
    const w = swim(a, a.dir, a.up * k, a.v * dt, f.sz, e.clear); if (w === null) a.dir += 2.4; else a.dir = w;
    a.yaw = turnTo(a.yaw, a.dir + PI, 12 * dt); a.pitch = toward(a.pitch, -a.up * k, 3 * dt); a.jet = toward(a.jet, 1, 7 * dt); a.hue = toward(a.hue, 1, 8 * dt);
    if (a.t <= 0) { a.state = octo ? 'sink' : 'hover'; a.t = 4; a.bed = undefined; }
    return null;
  }
  a.pitch = toward(a.pitch, 0, 1.5 * dt);
  if (!octo) {
    if (a.state === 'hover') { a.jet = toward(a.jet, 0, 1.5 * dt); a.hue = toward(a.hue, 0.45, dt); a.yaw = turnTo(a.yaw, atan2(e.z - a.z, e.x - a.x), 2 * dt); if (a.t <= 0) a.state = 'home'; return null; }
    const h = onOval(f, e.t), gx = h[0] - a.x, gy = h[1] - a.y, gz = h[2] - a.z; a.hue = toward(a.hue, 0, 0.4 * dt); a.jet = toward(a.jet, 0, 2 * dt);
    if (hypot(gx, gy, gz) < 0.4 && a.hue <= 0) return 'home';
    const w = swim(a, atan2(gz, gx), atan2(gy, hypot(gx, gz)), min(1.8 * dt, hypot(gx, gy, gz)), f.sz, e.clear); a.yaw = turnTo(a.yaw, w ?? a.yaw + 1, 2.5 * dt); return null;
  }
  if (a.bed === undefined) a.bed = e.floor(a.x, a.y, a.z);
  if (a.bed === null || a.bed > -1.5) { a.state = 'flee'; a.t = P.dash * 0.7; a.dir = atan2(a.home[2] - a.z, a.home[0] - a.x); a.up = 0.1; return null; } // no place to sit: back towards where it came from
  a.y = max(a.bed, a.y - 1.5 * dt); a.jet = toward(a.jet, clamp((a.y - a.bed) * 0.9, 0, 0.8), 1.4 * dt);
  if (a.y > a.bed) return null;
  a.hue = toward(a.hue, 0, 0.22 * dt); // and slowly it takes on the colour of the ground
  if (a.hue > 0 || a.jet > 0) return null;
  f.home = a.home; f.ax = a.x; f.ay = a.y; f.az = a.z; f.ph = a.yaw; f.ink = a.ink; return 'home';
}
// how the shader is told: the whole part of the last number is how wide a moray gapes, or how alarmed the colours of the others are, in 31 steps
const code = (f, k) => Math.floor(clamp(k, 0, 1) * 31) + min(f.sd % 1, 0.999);
export function poseReef(f, a, B) {
  if (!a) B.set([f.ax, f.ay, f.az, f.R, f.ph, f.spd, f.sz, f.sd]);
  else if (f.kind === 'moray') B.set([f.ax, f.ay, f.az, a.ext, a.yaw, a.pitch, f.sz, code(f, a.gape)]);
  else B.set([a.x, a.y, a.z, f.kind === 'octopus' ? a.jet : -1 - a.jet, a.yaw, a.pitch, f.sz, code(f, a.hue)]);
  return B;
}
