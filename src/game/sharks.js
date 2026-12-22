// ============================================================================
// Hunters of the sea: sharks and barracudas mind their own business until bothered; the great white does not
// ============================================================================
// Undisturbed they swim the ovals worked out in the shaders (solo in wgsl.js); one that is after somebody has an `ai` until it is back on its oval
import { abs, atan2, clamp, cos, hypot, min, PI, sin, TAU } from '../engine/math.js';
import { fishPos } from '../world/shoal.js';

export const HUNTERS = {
  // speed: m/s in pursuit (a player starts out swimming at 4.5, and at 9.5 for as long as their stamina lasts: see SWIM in skills.js); reach: of a bite, from its middle; rest: seconds it veers off for after one
  // crowd: how near you may linger before it has had enough; see: attacks from this far, unasked; mad: seconds until it lets the matter drop; leash: m from home; pack: how many join in
  // drops: what one yields; back: another takes its place by the time you return, as with other fish
  reefShark:  { name: 'Blacktip Reef Shark', hp: 320,  dmg: 16, speed: 9,    reach: 2.1, rest: 2.0, turn: 3.2, crowd: 3,   mad: 30, leash: 60, pack: 1, bob: [1.8, 2], drops: { raw_fish: 5, hide: 2, bone: 1 } },
  barracuda:  { name: 'Great Barracuda',     hp: 150,  dmg: 11, speed: 10.5, reach: 1.8, rest: 1.5, turn: 4.0, crowd: 2.2, mad: 20, leash: 45, pack: 1, bob: [1.6, 2], drops: { raw_fish: 3 }, back: true },
  chevron:    { name: 'Chevron Barracuda',   hp: 60,   dmg: 5,  speed: 9.5,  reach: 1.6, rest: 1.8, turn: 4.0, crowd: 0,   mad: 14, leash: 40, pack: 2, bob: [1.6, 2], drops: { raw_fish: 2 }, back: true },
  greatWhite: { name: 'Great White Shark',   hp: 1100, dmg: 34, speed: 10.5, reach: 3.2, rest: 3.2, turn: 2.6, crowd: 0, see: 30, mad: 60, leash: 95, pack: 0, bob: [1.8, 2], drops: { raw_fish: 12, hide: 5, bone: 6 } },
};
const LUNGE = 0.55, PATIENCE = 1.4, SULK = 12;

// where one is on its oval at time t
const ROW = new Float32Array(8);
export function patrol(f, t) { ROW.set([f.ax, f.ay, f.az, f.R, f.ph, f.spd, f.sz, f.sd]); return fishPos(ROW, 0, t, HUNTERS[f.kind].bob); }
export function rouse(f, t) {
  if (f.ai) return f.ai;
  const [x, y, z] = patrol(f, t), [x2, y2, z2] = patrol(f, t + 0.1);
  return (f.ai = { state: 'chase', x, y, z, yaw: atan2(z2 - z, x2 - x), pitch: atan2(y2 - y, hypot(x2 - x, z2 - z)), t: 0, mad: HUNTERS[f.kind].mad, lost: 0, side: f.sd > 0.5 ? 1 : -1, speed: abs(f.spd) * f.R, lunge: 0, bit: false });
}
export function anger(f, t) { const a = rouse(f, t); a.mad = HUNTERS[f.kind].mad; a.lost = 0; if (a.state === 'home') a.state = 'chase'; return a; }

// should one on its oval, d metres from a player in the water, go for them?
export function notice(f, d, dt) {
  const P = HUNTERS[f.kind]; if (f.sulk > 0) { f.sulk -= dt; return false; }
  if (P.see && d < P.see) return true;
  f.fed_up = P.crowd && d < P.crowd ? (f.fed_up || 0) + dt : 0;
  return f.fed_up > PATIENCE;
}

// e: dt; x, y, z: the player's middle; bold: whether they are in the water to be had; clear(x, y, z): open water; home: where it would be on its oval
// returns 'bite' when one lands, 'home' when it is back, else null
export function stepHunter(f, a, e) {
  const P = HUNTERS[f.kind], { dt } = e, dx = e.x - a.x, dy = e.y - a.y, dz = e.z - a.z, d = hypot(dx, dy, dz) || 1e-3; let out = null;
  a.mad -= dt; a.t -= dt; a.lost = e.bold ? 0 : a.lost + dt;
  if (a.state !== 'home' && (a.lost > 2.5 || a.mad <= 0 || hypot(a.x - f.ax, a.z - f.az) > P.leash + f.R)) { a.state = 'home'; f.sulk = SULK; }
  let gx = dx, gy = dy, gz = dz, speed = P.speed, turn = P.turn;
  if (a.state === 'chase') { if (e.bold && d < P.reach + 2.4) { a.state = 'lunge'; a.t = LUNGE; a.bit = false; } }
  if (a.state === 'lunge') {
    speed = P.speed * 1.45; turn = P.turn * 2.2;
    if (!a.bit && e.bold && d < P.reach) { a.bit = true; a.t = min(a.t, 0.12); out = 'bite'; }
    if (a.t <= 0) { a.state = 'veer'; a.t = P.rest; a.side = -a.side; }
  } else if (a.state === 'veer') { // on past and round, before it comes again
    const w = atan2(dz, dx) + a.side * 2.1; gx = cos(w) * 6; gz = sin(w) * 6; gy = dy * 0.4; speed = P.speed * 0.7;
    if (a.t <= 0) a.state = 'chase';
  } else if (a.state === 'home') {
    gx = e.home[0] - a.x; gy = e.home[1] - a.y; gz = e.home[2] - a.z; speed = P.speed * 0.85;
    if (hypot(gx, gy, gz) < 1.2) return 'home';
  }
  a.lunge += ((a.state === 'lunge' ? 1 : 0) - a.lunge) * min(1, dt * 10);
  a.speed += (speed - a.speed) * min(1, dt * 4);
  const by = ((atan2(gz, gx) - a.yaw) % TAU + TAU + PI) % TAU - PI; a.yaw += clamp(by, -turn * dt, turn * dt);
  a.pitch += clamp(clamp(atan2(gy, hypot(gx, gz)), -0.9, 0.9) - a.pitch, -turn * 0.6 * dt, turn * 0.6 * dt);
  const go = a.speed * dt, look = go + 0.45 * f.sz, top = -0.35 * f.sz;
  // straight on if it can, else the nearest way round, over or under
  for (const [s, p] of [[0, 0], [0, 0.7], [0.6, 0], [-0.6, 0], [0, -0.7], [1.3, 0.4], [-1.3, 0.4], [2.2, 0], [-2.2, 0]]) {
    const yaw = a.yaw + s * a.side, pit = clamp(a.pitch + p, -1.2, 1.2), ux = cos(yaw) * cos(pit), uy = sin(pit), uz = sin(yaw) * cos(pit);
    if (!e.clear(a.x + ux * look, min(top, a.y + uy * look), a.z + uz * look)) continue;
    const nx = a.x + ux * go, ny = min(top, a.y + uy * go), nz = a.z + uz * go; if (!e.clear(nx, ny, nz)) continue;
    a.x = nx; a.y = ny; a.z = nz;
    if (s) a.yaw = yaw; if (p) a.pitch = pit;
    return out;
  }
  a.yaw += a.side * 3 * dt; a.speed *= 0.6;
  return out;
}
// how the shader is told (heading in wgsl.js): a negative radius means "here, facing so"
export const poseHunter = (f, a, B) => { B[0] = a.x; B[1] = a.y; B[2] = a.z; B[3] = -1 - a.lunge; B[4] = a.yaw; B[5] = a.pitch; B[6] = f.sz; B[7] = f.sd; return B; };
