// ============================================================================
// The gloom moth: hunts by night in the dark woods of the west, and cannot leave a light alone
// ============================================================================
// It wheels over you, rears up with its wings spread while it shrieks, dives at where you stand, then climbs away.
// Any open fire or light orb nearby draws it off until something hurts it; a torch in your hand brings it from further away.
import { abs, atan2, clamp, cos, exp, hypot, max, min, sin } from '../engine/math.js';

export const MOTH = { poise: 0.8, dive: 15, reach: 2.1, lureR: 30, torch: 1.7, lose: 75 };
const POSE = { poise: 1, dive: 2 }; // else 0; the shader (mat 21) holds the wings to suit

// e: { dt, px, py, pz, dark, lit, canAggro, landH, lures, sfx }. Moves m, and returns 'hit' when it strikes the player,
// 'gone' when it has flown off at dawn
export function stepMoth(m, e) {
  const { dt, px, py, pz, landH } = e;
  if (!m.mode) Object.assign(m, { mode: 'roam', modeT: 2, alt: 6, gy: landH(m.x, m.z), hx: m.x, hz: m.z, mvx: 0, mvz: 0, pose: 0, wasHp: m.hp, hurtT: 0, thrumT: 0 });
  const go = (mode, t) => { m.mode = mode; m.modeT = t; };
  if (m.hp < m.wasHp) m.hurtT = 14;
  m.wasHp = m.hp; m.hurtT = max(0, m.hurtT - dt); m.modeT -= dt;
  const dx = px - m.x, dz = pz - m.z, d = hypot(dx, dz) || 1e-3;
  const sees = !!(e.canAggro && (m.hurtT > 0 || d < m.aggroR * (e.lit ? MOTH.torch : 1) || (m.aggro && d < MOTH.lose)));
  m.aggro = sees;

  let lure = null, near = MOTH.lureR;
  if (m.hurtT <= 0) for (const l of e.lures) { const q = hypot(l.x - m.x, l.z - m.z); if (q < near) { near = q; lure = l; } }

  if (m.nest && !e.dark) { if (m.mode !== 'flee') go('flee', 9); }
  else if (m.mode === 'flee') go('roam', 2);
  else if (!sees && (m.mode === 'stalk' || m.mode === 'poise' || m.mode === 'dive')) go('roam', 2);
  else if (m.mode === 'roam' || m.mode === 'stalk') {
    if (lure || !sees) m.mode = 'roam';
    else if (m.mode === 'roam') go('stalk', 2.5 + Math.random() * 2);
    else if (m.modeT <= 0 && d < 17) { go('poise', MOTH.poise); e.sfx('shriek', clamp(1.3 - d / 40, 0.3, 1)); }
  } else if (m.modeT <= 0) {
    if (m.mode === 'poise') { go('dive', 1.7); m.mvx = dx / d * MOTH.dive; m.mvz = dz / d * MOTH.dive; } else if (m.mode === 'dive') go('climb', 1.8);
    else go('stalk', 2.5 + Math.random() * 3);
  }

  // the course it wants: around a centre, or straight on
  let wx = m.mvx, wz = m.mvz, turn = 2.2, alt = 5.2, rise = 1.3, face = null;
  const wheel = (cx, cz, R, speed) => {
    const a = atan2(m.z - cz, m.x - cx) + 0.55 * m.strafeDir, gx = cx + cos(a) * R - m.x, gz = cz + sin(a) * R - m.z, g = hypot(gx, gz) || 1;
    wx = gx / g * speed; wz = gz / g * speed;
  };
  if (m.mode === 'roam') {
    if (lure) { wheel(lure.x, lure.z, 3.8, m.speed * 0.7); alt = max(1.8, lure.y - landH(lure.x, lure.z) + 0.6); } else wheel(m.hx, m.hz, 9, m.speed * 0.6);
  } else if (m.mode === 'stalk') wheel(px, pz, 11, m.speed);
  else if (m.mode === 'poise') { wx = wz = 0; turn = 5; alt = 4.2; rise = 3; face = [dx, dz]; }
  else if (m.mode === 'dive') {
    // it can bend its dive only a little, so a quick sidestep gets you clear
    const s = MOTH.dive, ahead = m.mvx * dx + m.mvz * dz > 0;
    if (ahead) { wx = dx / d * s; wz = dz / d * s; } else m.modeT = min(m.modeT, 0.12);
    turn = 1.1; alt = max(0.15, py - 1.7 - m.gy); rise = 3.6;
  } else if (m.mode === 'climb') { const v = hypot(m.mvx, m.mvz) || 1; wx = m.mvx / v * m.speed * 1.2; wz = m.mvz / v * m.speed * 1.2; alt = 6; }
  else { const v = hypot(m.mvx, m.mvz) || 1; wx = m.mvx / v * m.speed; wz = m.mvz / v * m.speed; alt = 60; rise = 0.25; }

  const k = 1 - exp(-turn * dt), ovx = m.mvx, ovz = m.mvz;
  m.mvx += (wx - m.mvx) * k; m.mvz += (wz - m.mvz) * k;
  m.x += m.mvx * dt; m.z += m.mvz * dt;
  const ground = max(0, landH(m.x, m.z)), oldY = m.y;
  m.gy += (ground - m.gy) * (1 - exp(-4 * dt)); m.alt += (alt - m.alt) * (1 - exp(-rise * dt));
  m.y = max(ground + 0.1, m.gy + m.alt);

  // heading, bank and pitch, all eased
  const [fx, fz] = face || [m.mvx, m.mvz];
  if (hypot(fx, fz) > 0.3) { let dy = atan2(fx, fz) - m.yaw; dy = atan2(sin(dy), cos(dy)); m.yaw += dy * (1 - exp(-6 * dt)); }
  const side = dt > 0 ? ((m.mvx - ovx) * cos(m.yaw) - (m.mvz - ovz) * sin(m.yaw)) / dt : 0, ease = 1 - exp(-5 * dt);
  m.bank = (m.bank || 0) + (clamp(-side * 0.06, -0.7, 0.7) - (m.bank || 0)) * ease;
  const climb = dt > 0 ? (m.y - oldY) / dt : 0, want = m.mode === 'poise' ? -1.15 : m.mode === 'dive' ? 0.35 : clamp(-climb * 0.07, -0.5, 0.5);
  m.tilt = (m.tilt || 0) + (want - (m.tilt || 0)) * ease;
  m.pose += clamp((POSE[m.mode] || 0) - m.pose, -5 * dt, 5 * dt);

  m.thrumT -= dt;
  if (m.thrumT <= 0 && d < 24) { m.thrumT = 0.68; e.sfx('wingthrum', 1 - d / 26); }

  if (m.mode === 'flee' && m.modeT <= 0) return 'gone';
  if (m.mode === 'dive' && hypot(px - m.x, pz - m.z) < MOTH.reach && abs(m.y + m.scale - py) < 2.2) { go('climb', 2); return 'hit'; }
  return null;
}
