// ============================================================================
// Hunting together: they stand round you, and one or two dart in, from behind if they can. Without their leader, or half of them, they run
// ============================================================================
import { TAU, atan2, cos, hypot, max, sin } from '../engine/math.js';

export const PACK = { round: 7, near: 14, dart: 3.5, gap: 0.7, cowed: 25, runs: 7 }; // cowed: seconds they let you be; runs: of those, how long they run
const STALE = 15; // seconds without a hunt, and they start afresh

export function createPacks() {
  const all = new Map(); let now = 0;
  return {
    tick(dt) { now += dt; for (const [k, g] of all) if (now - g.at > STALE) all.delete(k); },
    // alive: all of the pack there are; hunters: those after you, each { m, x, z }; you: { x, z, fx, fz }. Gives each m.order { go: 'dart' | 'round' | 'flee', x, z }.
    // m.landed says that one that darted in has had its bite. True when the pack breaks
    step(key, alive, hunters, you, dt) {
      let g = all.get(key); if (!g) all.set(key, (g = { most: 0, leader: null, out: [], gap: 0, spin: null, last: null }));
      g.at = now; g.most = max(g.most, alive.length); g.leader ||= alive.find((q) => q.m.leader)?.m || null;
      if (g.most > 1 && (alive.length * 2 <= g.most || (g.leader && (g.leader.dead || g.leader.hp <= 0)))) {
        for (const q of alive) { q.m.order = { go: 'flee' }; q.m.cowed = PACK.cowed; } all.delete(key); return true;
      }
      if (hunters.length === 1) { hunters[0].m.order = { go: 'dart' }; return false; }
      const at = hunters.map((q) => { const dx = q.x - you.x, dz = q.z - you.z, d = hypot(dx, dz) || 1e-3; return { m: q.m, d, a: atan2(dz, dx), back: -(dx * you.fx + dz * you.fz) / d }; });
      g.out = g.out.filter((o) => { o.t -= dt; if (o.t > 0 && !o.m.landed && at.some((q) => q.m === o.m)) return true; o.m.landed = false; g.gap = PACK.gap; g.last = o.m; return false; });
      g.gap -= dt;
      if (g.out.length < (hunters.length > 3 ? 2 : 1) && g.gap <= 0) {
        const score = (q) => q.back - q.d * 0.05 - (q.m === g.last ? 0.6 : 0), next = at.filter((q) => q.d < PACK.near && !g.out.some((o) => o.m === q.m)).sort((p, q) => score(q) - score(p))[0];
        if (next) { next.m.landed = false; g.out.push({ m: next.m, t: PACK.dart }); g.gap = PACK.gap; }
      }
      const rest = at.filter((q) => !g.out.some((o) => o.m === q.m)).sort((p, q) => p.a - q.a); // in the order they already stand, so that none cross
      if (g.spin === null && rest.length) g.spin = rest[0].a; g.spin += dt * 0.25;
      if (rest.length) { let sx = 0, sz = 0; rest.forEach((q, k) => { const e = q.a - k * TAU / rest.length; sx += cos(e); sz += sin(e); }); const lean = atan2(sz, sx) - g.spin; g.spin += sin(lean) * dt; }
      rest.forEach((q, k) => { const a = g.spin + k * TAU / rest.length; q.m.order = { go: 'round', x: you.x + cos(a) * PACK.round, z: you.z + sin(a) * PACK.round }; });
      for (const o of g.out) o.m.order = { go: 'dart' };
      return false;
    },
  };
}
