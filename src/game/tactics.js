// ============================================================================
// Three ways of dealing with you: from under the ground, from a distance, and with a warning first
// ============================================================================
import { atan2, cos, hypot, max, min, sin } from '../engine/math.js';

// ---------------------------------------------------------------- those that lie buried. near: m at which one comes up; deep: how far it sinks, for its size
export const BURIED = {
  sand_viper: { near: 6.5, deep: 0.12, bites: true }, moss_adder: { near: 6.5, deep: 0.12, bites: true },
  mortar_crab: { near: 17, deep: 0.8, up: 9 }, // up: seconds above ground, before it digs itself a new place
};
export const LIE = { rise: 0.55, dart: 0.35, hurt: 1.7, slip: 4, dig: 3.2, sits: 2.5, lose: 40 };
// Each step of one: m.lie { state, t }, m.sunk 0..1 (how deep it is). e: d, x, z: you, and how far off; vx, vz: how you go; bold: whether you may be hunted; rnd; go(dx, dz): a step of that many m.
// Returns 'rises', 'hit', 'digs', or 'fight' when it is up and fights as others do; null otherwise
export function stepBuried(m, dt, e) {
  const B = BURIED[m.mobId], a = (m.lie ||= { state: m.aggro ? 'up' : 'lie', t: m.aggro ? B.up || 0 : 0 }), to = (state, t) => { a.state = state; a.t = t; };
  const hurt = a.hp !== undefined && m.hp < a.hp - 0.5; a.hp = m.hp; a.t -= dt;
  const deep = a.state === 'lie' || a.state === 'dig' ? 1 : 0; m.sunk = max(0, min(1, (m.sunk ?? deep) + (deep ? 1 : -1) * dt * 2.6));
  const rise = () => { m.aggro = true; to('rise', LIE.rise); const s = LIE.rise + LIE.dart * 0.6; a.ax = e.x + e.vx * s; a.az = e.z + e.vz * s; return 'rises'; };
  switch (a.state) {
    case 'lie': m.aggro = false; if (e.bold && (hurt || (a.t <= 0 && e.d < B.near))) return rise(); return null;
    case 'rise': m.yaw = atan2(e.x - m.x, e.z - m.z); if (a.t > 0) return null; if (!B.bites) { to('up', B.up); return null; }
      to('dart', LIE.dart); a.did = false; { const gx = a.ax - m.x, gz = a.az - m.z, l = hypot(gx, gz) || 1, far = min(l + 0.4, 9.5) / LIE.dart; a.gx = gx / l * far; a.gz = gz / l * far; } return null; // at where you were going: turn aside
    case 'dart': e.go(a.gx * dt, a.gz * dt); if (!a.did && e.bold && hypot(m.x - e.x, m.z - e.z) < 1.7) { a.did = true; return 'hit'; } if (a.t <= 0) to('slip', LIE.slip); return null;
    case 'slip': { const l = e.d || 1, s = m.speed * 0.95 * dt; m.yaw = atan2(m.x - e.x, m.z - e.z); e.go((m.x - e.x) / l * s, (m.z - e.z) / l * s); if (a.t <= 0) { to('lie', LIE.sits); return 'digs'; } return null; }
    case 'dig': { if (a.t <= 0) return rise(); const l = hypot(a.tx - m.x, a.tz - m.z) || 1; if (l > 0.5) e.go((a.tx - m.x) / l * 5 * dt, (a.tz - m.z) / l * 5 * dt); return null; }
    default: // up
      if (!e.bold || e.d > LIE.lose) { to('lie', LIE.sits); return 'digs'; } m.aggro = true;
      if (B.bites) { to('slip', LIE.slip); return null; }
      if (a.t <= 0) { const th = atan2(m.z - e.z, m.x - e.x) + (e.rnd() < 0.5 ? 1 : -1) * (0.7 + e.rnd()); a.tx = e.x + cos(th) * 14; a.tz = e.z + sin(th) * 14; to('dig', LIE.dig); return 'digs'; }
      return 'fight';
  }
}

// ---------------------------------------------------------------- those that keep their distance. Rushed, one runs, but not for long
export const SKIRT = { keep: [0.55, 0.85], rush: 0.42, run: 2.2, spent: 2.4, fast: 1.35, slow: 0.35, shift: 1.1 };
// Returns { away: -1 (nearer) to 1 (off), side, pace, fires }: how it moves, as parts of its speed
export function skirt(m, dt, d) {
  const s = (m.skirt ||= { run: 0, spent: 0, shift: 0 }), R = m.atkRange; s.shift = max(0, s.shift - dt);
  if (m.swingT > 0 && !s.shot) { s.shift = SKIRT.shift; s.shot = true; } else if (!(m.swingT > 0)) s.shot = false; // having shot, it does not stay there
  if (s.spent > 0) { s.spent -= dt; return { away: 0.6, side: 0.2, pace: SKIRT.slow, fires: true }; } // out of breath: now it can be caught
  if (s.run > 0 || d < R * SKIRT.rush) {
    s.run = s.run > 0 ? s.run - dt : SKIRT.run; if (s.run <= 0) { s.run = 0; if (d < R * SKIRT.keep[0]) s.spent = SKIRT.spent; }
    return { away: 1, side: 0.25, pace: SKIRT.fast, fires: false };
  }
  return { away: d > R * SKIRT.keep[1] ? -0.9 : d < R * SKIRT.keep[0] ? 0.8 : 0, side: s.shift > 0 ? 1.15 : 0.35, pace: 1, fires: !(s.shift > 0) };
}

// ---------------------------------------------------------------- those that ask you to leave
export const TERRITORY = { warns: 0.9, close: 0.4, patience: 6, every: 2.4, far: 34, sulk: 8 }; // warns, close: parts of its range within which it threatens, and has had enough; patience: seconds of you; far: m it goes from its place
// m.temper: 0..1. Returns 'warns' (now and then, as it threatens), 'charges' when it comes for you, 'leaves' when it lets you go, or null
export function stepTerritory(m, dt, d, bold) {
  m.post ||= [m.x, m.z]; const hurt = m.temperHp !== undefined && m.hp < m.temperHp - 0.5 && !(m.maulT > 0); m.temperHp = m.hp;
  m.sulk = max(0, (m.sulk || 0) - dt); m.warnT = max(0, (m.warnT || 0) - dt); m.warning = false;
  if (m.aggro) {
    if (hypot(m.x - m.post[0], m.z - m.post[1]) > TERRITORY.far && !hurt) { m.aggro = false; m.temper = 0; m.sulk = TERRITORY.sulk; return 'leaves'; }
    return null;
  }
  if (!bold) { m.temper = 0; return null; }
  const R = m.aggroR, in_ = d < R * TERRITORY.warns, near = d < R * TERRITORY.close, home = hypot(m.x - m.post[0], m.z - m.post[1]) < 8;
  m.temper = max(0, (m.temper || 0) + (in_ ? dt / TERRITORY.patience * (d < R * 0.65 ? 1 : 0.35) : -dt / 3));
  if (hurt || (near && !(m.sulk > 0)) || (near && home) || m.temper >= 1) { m.aggro = true; m.temper = 0; return 'charges'; }
  if (!in_ || m.sulk > 0) return null;
  m.warning = true; if (m.warnT > 0) return null; m.warnT = TERRITORY.every; return 'warns';
}
