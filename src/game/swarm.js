// ============================================================================
// Swarms: many small ones out of one nest, all at once. Weak alone; only so many can get at you together, and each kind has something that scatters it
// ============================================================================
import { TAU, cos, hypot, max, min, sin } from '../engine/math.js';

// from: what the nest would have sent. hp, dmg, scale: of a common one of its kind. fears: harm that scatters those about; light: whether a torch or a fire keeps them off
export const SWARMS = {
  cinder_imp: { mob: 'cinder_imp', name: 'Imp-Spark',    odds: 0.4,  hp: 0.3,  dmg: 0.21, scale: 0.55, fears: ['ice'], light: false, hint: 'Cold scatters them' },
  rootling:   { mob: 'rootling',   name: 'Seedling',     odds: 0.4,  hp: 0.3,  dmg: 0.23, scale: 0.6, fears: ['fire'], light: true,  hint: 'Fire and torchlight scatter them' },
  swarm_wasp: { mob: 'swarm_wasp', name: 'Drone-Wasp',   odds: 0.6,  hp: 0.3,  dmg: 0.23, scale: 0.7, fears: ['fire'], light: true,  hint: 'Fire and torchlight scatter them' },
  rivet_hound: { mob: 'scrap_mite', name: 'Scrap-Mite',  odds: 0.45, hp: 1,    dmg: 0.65, scale: 1,    fears: ['electric'], light: false, hint: 'A shock scatters them' },
};
export const SWARM = { size: [6, 8, 10], room: 24, rest: 75, reach: 1.5, gap: 0.42, fright: 3.5, hears: 9, light: 4.6, few: 0.25, dare: 7, xp: 3 }; // room: how many there may be beside the rest; rest: seconds before a nest has another; gap: seconds between one bite and the next, whoever it is by; few: the part of them left that gives up
export const swarmSize = (ring) => SWARM.size[max(0, min(2, ring - 1))];

// All of one swarm, each step. list: those alive. e: x, z: you; lit: a flame in your hand; lures: fires and lights { x, z }; rnd; go(m, x, z); bite(m): true if it could; gone(m)
export function stepSwarm(g, list, dt, e) {
  g.gap = max(0, (g.gap || 0) - dt); g.t = (g.t || 0) + dt; const S = g.kind;
  let scared = null; for (const m of list) { if (m.hp < m.swarmHp - 0.5 && S.fears.includes(m.lastBlow)) scared = m; m.swarmHp = m.hp; }
  if (g.lost?.length) { for (const q of g.lost) if (S.fears.includes(q.lastBlow)) scared = q; g.lost.length = 0; } // it died of it
  if (scared) for (const m of list) if (hypot(m.x - scared.x, m.z - scared.z) < SWARM.hears) m.fright = SWARM.fright * (0.7 + e.rnd() * 0.6);
  const rout = list.length <= g.most * SWARM.few;
  for (const m of list) {
    let dx = e.x - m.x, dz = e.z - m.z; const d = hypot(dx, dz) || 1e-3; dx /= d; dz /= d;
    m.fright = max(0, (m.fright || 0) - dt); m.nip = max(0, (m.nip || 0) - dt); m.dare = (m.dare ?? e.rnd() * SWARM.dare) - dt; if (m.dare < -1.2) m.dare = SWARM.dare * (0.6 + e.rnd() * 0.8);
    let vx, vz, pace = 1;
    if (rout || m.fright > 0) { vx = -dx; vz = -dz; pace = 1.15; if (rout && d > 32) { e.gone(m); continue; } }
    else {
      const off = S.light && e.lit && m.dare > 0 ? SWARM.light : 0, w = sin(g.t * 2.3 + m.k * 1.9) * 0.8, near = d < off; // one or another dares it, now and then
      if (off && d < off + 1.5) { vx = near ? -dx : 0; vz = near ? -dz : 0; vx -= dz * (m.k % 2 ? 1 : -1); vz += dx * (m.k % 2 ? 1 : -1); pace = 0.8; }
      else { vx = dx - dz * w * min(1, d / 6); vz = dz + dx * w * min(1, d / 6); if (d < SWARM.reach * 0.8) vx = vz = 0; }
      if (m.nip > 1.1) { vx -= dx * 1.6; vz -= dz * 1.6; } // having bitten, it makes way
      if (d < SWARM.reach && g.gap <= 0 && m.nip <= 0 && e.bite(m)) { g.gap = SWARM.gap; m.nip = 2.3 + e.rnd() * 0.5; }
    }
    if (S.light) for (const l of e.lures) { const ax = m.x - l.x, az = m.z - l.z, q = hypot(ax, az) || 1e-3; if (q < SWARM.light) { vx += ax / q * 2; vz += az / q * 2; } }
    for (const o of list) if (o !== m) { const ax = m.x - o.x, az = m.z - o.z, q = ax * ax + az * az; if (q < 0.81 && q > 1e-6) { const s = (0.9 / Math.sqrt(q) - 1) * 1.3; vx += ax * s; vz += az * s; } }
    const v = hypot(vx, vz); if (v > 0.05) { const s = m.speed * pace * min(1, v) * dt; e.go(m, m.x + vx / v * s, m.z + vz / v * s); }
    m.turn = [e.x - m.x, e.z - m.z]; if (rout || m.fright > 0) m.turn = [vx, vz];
  }
}
// where they stand as they come out of the nest at x, z: [x, z] of each
export const comeOut = (n, x, z, rnd) => Array.from({ length: n }, (_, k) => { const a = (k + rnd() * 0.5) / n * TAU, r = 2.4 + rnd() * 1.4; return [x + cos(a) * r, z + sin(a) * r]; });
