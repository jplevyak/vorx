// ============================================================================
// The snow leopard: alone, it steals round behind you, stands still while you look at it, leaps once, and is gone
// ============================================================================
import { PI, TAU, abs, atan2, cos, hypot, max, min, sin } from '../engine/math.js';

// near: it springs from this close even if you are looking
export const LEOPARD = { see: 34, lose: 46, roam: 68, leap: 7.5, near: 5, coil: 0.55, air: 0.5, tries: 3, shy: 60 };
const EYED = 5; // seconds of being looked at before it gives up
// the lesser stalkers of the nests: they come on again sooner
export const STALKER = { ...LEOPARD, see: 30, lose: 42, roam: 55, leap: 7, near: 6.5, coil: 0.5, air: 0.45, shy: 12, hurt: 1.8 };
export const lame = (f) => f.hp <= f.maxHp * 0.5; // slow enough then to be caught up with: finished, or fed

// f: the leopard; a: f.ai { state, x, z, yaw, t, … }. e: dt; x, z: you; fx, fz: the way you look; vx, vz: how you go; bold: whether you may be hunted; level: whether you are within its reach, up or down;
// home: m from its rounds; shut(): whether a wall stands between; steer(x, z, speed, turn); leap(m); rnd. Returns 'growl', 'hit', 'miss', 'home' or null
export function stepAmbush(f, a, e, P = LEOPARD) {
  const { dt } = e, dx = a.x - e.x, dz = a.z - e.z, d = hypot(dx, dz) || 1e-3, l = hypot(e.fx, e.fz) || 1;
  const eyed = d < 45 && (dx * e.fx + dz * e.fz) / (d * l) > 0.72, face = () => { a.yaw = atan2(-dz, -dx); };
  const to = (state, t = 0) => { a.state = state; a.t = t; a.lungeT = 0; }, hurt = a.hp !== undefined && f.hp < a.hp - 0.5; a.hp = f.hp;
  a.t = (a.t || 0) - dt; a.lungeT = 0;
  if (a.state === 'calm') { a.gait = 0; return null; }
  if (hurt && a.state !== 'coil' && a.state !== 'leap') { if (a.state !== 'flee') to('flee', 9); }
  const coil = () => { const s = P.coil + P.air * 0.7; to('coil', P.coil); a.ax = e.x + e.vx * s; a.az = e.z + e.vz * s; a.gait = 0; face(); return 'growl'; }; // it will leap at where you would be if you went on as you are: at the growl, turn aside
  switch (a.state) {
    case 'stalk': {
      if (!e.bold || d > P.lose || e.home > P.roam) { to('return'); return null; }
      if (d < P.leap && (!eyed || d < P.near) && e.level && !e.shut()) return coil();
      if (eyed && d < 32) { a.eyed = (a.eyed || 0) + dt; a.gait = 0; face(); if (a.eyed > EYED) { a.eyed = 0; a.tries = (a.tries || 0) + 1; to('flee', 8); } return null; }
      a.eyed = max(0, (a.eyed || 0) - dt * 0.3);
      const th = atan2(dz, dx), by = ((atan2(-e.fz, -e.fx) - th + PI * 3) % TAU) - PI, speed = d > 20 ? 6.5 : min(8, max(3.6, hypot(e.vx, e.vz) + 1.6)); a.gait = speed > 5 ? 1.6 : 0.6;
      if (abs(by) < 0.9 || (d > 26 && !eyed)) e.steer(e.x, e.z, speed, 6); // from behind
      else { const r = eyed ? max(d, 35) : max(11, d * 0.96), at = th + (by > 0 ? 0.45 : -0.45); e.steer(e.x + cos(at) * r, e.z + sin(at) * r, speed + 1, 6); } // round, out of the corner of your eye
      return null;
    }
    case 'coil': a.gait = 0; face(); if (a.t <= 0) {
        const gx = a.ax - a.x, gz = a.az - a.z; to('leap', P.air); a.yaw = atan2(gz, gx); a.did = false; a.go = min(hypot(gx, gz) + 0.6, 12.5) / P.air;
      }
      return null;
    case 'leap': {
      a.gait = 2.4; a.lungeT = min(1, max(0.02, 1 - a.t / P.air)); e.leap(a.go * dt);
      if (!a.did && a.lungeT > 0.3 && hypot(a.x - e.x, a.z - e.z) < 1.9 && e.bold && e.level && !e.shut()) { a.did = true; return 'hit'; }
      if (a.t > 0) return null;
      const missed = !a.did; a.tries = (a.tries || 0) + 1; to('flee', 9); return missed ? 'miss' : null;
    }
    case 'lurk': a.gait = 0; face(); if (!e.bold) to('return'); else if (a.t <= 0) to('stalk'); return null;
    case 'return': a.gait = 1.1; if (e.home < 4.5) return 'home'; e.steer(null, null, 4.5, 4.5); return null;
    case 'flee': {
      const weak = lame(f);
      if (weak && f.trust > 0) { a.gait = 0; return null; } // it waits for more of what you gave it
      if (weak && d < 3.2 && a.t < 7.5 && e.bold && e.level && !e.shut()) { a.swipe = true; return coil(); } // cornered
      a.swipe = false; a.gait = weak ? 0.8 : 2.2; e.steer(a.x + dx / d * 6, a.z + dz / d * 6, weak ? 3.6 : P.flees || 9, 7);
      if (e.home > P.roam + 8 || ((a.t <= 0 || d > 40) && (weak || (a.tries || 0) >= P.tries))) to('return'); else if (a.t <= 0 || d > 40) to('lurk', 8 + e.rnd() * 14);
      return null;
    }
    default: to('flee', 9); return null; // out of a fight with something else
  }
}
