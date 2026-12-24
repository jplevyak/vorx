// ============================================================================
// Trained animals: a wolf or snow leopard worn down and then fed comes over to you. It follows, or guards a place, and fights what comes for you
// ============================================================================
import { atan2, clamp, cos, hypot, max, min, PI, sin, TAU } from '../engine/math.js';
import { breedOf } from './breeds.js';

export const TAME = {
  // need: helpings of raw meat to win one over; hp, dmg, cd, speed: as it fights for you
  wolf:    { name: 'Wolf',         need: 3, hp: 120, dmg: 14, cd: 1.0,  speed: 8 },
  leopard: { name: 'Snow Leopard', need: 5, hp: 150, dmg: 20, cd: 0.95, speed: 9 },
};
export const MAX_PETS = 3, FOOD = 'raw_meat';
const FULL = 1080, MEAL = 540, HEAL = 40; // seconds a full belly lasts, and what one helping gives
const WATCH = { follow: 16, guard: 24 };  // how far from you, or from its post, it takes on enemies
const LEAVE = 7; // seconds one let go is still seen walking off
const REACH = 2.2, GUARD_SECS = 10;       // m of a bite; how long one is reckoned to fight in a raid nobody sees
const LEARN = 0.02, MOST = 2;             // stronger with each kill, up to twice what it was

export const canTame = (f) => !!TAME[f.kind] && !f.dead && !!f.ai && f.hp <= f.maxHp * 0.5;
export const offerText = (f) => (!TAME[f.kind] ? '' : canTame(f) ? `[E] Offer Raw Meat (${f.trust || 0}/${TAME[f.kind].need})` : 'Wear it down to tame it');
// whether a wild one is after you or an animal of yours: not on its rounds, not on its way home, and not busy with what you gave it
export const hunting = (f) => !f.dead && !!f.ai && !(f.calm > 0) && f.ai.state !== 'return' && f.ai.state !== 'flee';
// what turrets, drones and Ash-Imps may fire at: one that is hunting, unless you have begun to win it over. A blow from you undoes that, and it is fair game again
export const fairGame = (f) => !!TAME[f.kind] && hunting(f) && !(f.trust > 0);
const strong = (p) => { const b = breedOf(p.kind, p.sd), was = breedOf(p.kind, 0); return b ? b.hp / was.hp : 1; }; // beside the commonest of its kind
export const might = (p) => min(MOST, 1 + p.kills * LEARN);
// what an animal of yours has bitten often turns on it, for a while
export const turnOn = (m, p, secs, rnd = Math.random) => { if (rnd() < 0.6) { m.foe = p; m.foeT = secs; m.foeR = 0; } };
export const quarry = (m, x, z, dt, far) => (m.foe && !m.foe.down && !m.foe.gone && !m.foe.dead && (m.foeT -= dt) > 0 && hypot(m.foe.x - x, m.foe.z - z) < (m.foeR || far) ? m.foe : null);
const top = (p) => Math.round(TAME[p.kind].hp * might(p) * strong(p));

const NAMES = ['Ash', 'Bramble', 'Flint', 'Juno', 'Moss', 'Rook', 'Sable', 'Thistle', 'Wren', 'Ember', 'Koda', 'Nettle'];
export function createPets(saved, rnd = Math.random) {
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const make = (o) => {
    const p = { id: o.id, type: 'pet', kind: o.kind, name: o.name, x: o.x, y: num(o.y, 0), z: o.z, yaw: num(o.yaw, 0), sz: num(o.sz, 1), sd: num(o.sd, 0.5), kills: max(0, num(o.kills, 0)), fed: clamp(num(o.fed, FULL), 0, FULL), mode: o.mode === 'guard' ? 'guard' : 'follow', post: Array.isArray(o.post) && o.post.every(Number.isFinite) ? [...o.post] : [o.x, o.z], down: !!o.down };
    p.maxHp = top(p); p.hp = clamp(num(o.hp, p.maxHp), 0, p.maxHp);
    return Object.assign(p, { cd: 0, lunge: 0, gait: 0, calm: 0, stuck: 0, foe: null });
  };
  let list = (Array.isArray(saved) ? saved : []).filter((o) => o && TAME[o.kind] && Number.isFinite(o.x) && Number.isFinite(o.z)).slice(0, MAX_PETS).map(make);
  const hungry = (p) => p.fed < FULL * 0.5;
  return {
    get list() { return list; }, hungry,
    release(p) { if (p.down) return false; p.mode = 'leave'; p.left = LEAVE; p.foe = null; return true; }, // back to the wild
    add(f, x, y, z) {
      const used = list.map((p) => p.name), free = NAMES.filter((n) => !used.includes(n)), k = Math.floor(rnd() * free.length);
      const p = make({ id: `pet:${f.id}`, kind: f.kind, name: free[k], x, y, z, yaw: f.ai?.yaw, sz: f.sz, sd: f.sd, fed: FULL * 0.6 }); p.hp = Math.round(p.maxHp * 0.6);
      list.push(p); return p;
    },
    feed(p) { p.fed = min(FULL, p.fed + MEAL); p.hp = min(p.maxHp, p.hp + HEAL); },
    wants: (p) => !p.down && (hungry(p) || p.hp < p.maxHp * 0.75),
    order(p) { p.mode = p.mode === 'follow' ? 'guard' : 'follow'; p.post = [p.x, p.z]; p.foe = null; return p.mode; },
    hint(p, meat) {
      if (p.down) return 'Hurt · it will be up again at dawn';
      return `${p.mode === 'guard' ? 'On guard' : 'Following'}${p.fed <= 0 ? ' · Starving, and will not fight' : hungry(p) ? ' · Hungry' : ''} · ${this.wants(p) && meat ? '[E] Feed Raw Meat' : p.mode === 'guard' ? '[E] Follow Me' : '[E] Guard Here'} · [X] Let Go`;
    },
    hurt(p, n) { if (p.down) return false; p.calm = 0; p.hp = max(0, p.hp - n); if (p.hp > 0) return false; p.down = true; p.foe = null; return true; }, // true when it goes down
    won(p) { p.kills++; const was = p.maxHp; p.maxHp = top(p); p.hp += p.maxHp - was; },
    dawn() { for (const p of list) if (p.down) { p.down = false; p.hp = Math.round(p.maxHp * 0.5); } },
    pass(secs) { for (const p of list) { p.fed = max(0, p.fed - secs); if (p.fed > 0 && !p.down) p.hp = min(p.maxHp, p.hp + secs * 0.5); } }, // time slept through
    // those on guard at a base, for a raid fought without you
    guards: (x, z, r) => list.filter((p) => p.mode === 'guard' && !p.down && p.fed > 0 && hypot(p.x - x, p.z - z) < r + 12),
    strength: (ps) => ps.reduce((s, p) => s + TAME[p.kind].dmg * might(p) * min(1.6, strong(p)) / TAME[p.kind].cd * GUARD_SECS, 0),
    export: () => list.filter((p) => p.mode !== 'leave').map(({ id, kind, name, x, y, z, yaw, sz, sd, hp, kills, fed, mode, post, down }) => ({ id, kind, name, x, y, z, yaw, sz, sd, hp, kills, fed, mode, post, down })),

    // e: dt; x, z: you; ashore: whether you are on land; foes: what is after you or yours [{ x, z, r, dead }]; dry(x, z): ground to stand on; ground(x, z): its height;
    // stop(x, y, z, nx, nz, pet): how far walls let it go, as [x, z]; walled(x, z, tx, tz): whether one stands between; way(x, z, tx, tz): where to go first to get round it, or null; bite(foe, damage, pet)
    step(e) {
      const { walled = () => false, way = () => null } = e;
      for (const [i, p] of list.entries()) {
        const T = TAME[p.kind], { dt } = e; p.fed = max(0, p.fed - dt);
        const dYou = hypot(e.x - p.x, e.z - p.z), heel = p.mode === 'follow';
        if (heel && e.ashore && !p.down && (dYou > 45 || p.stuck > 3)) { // it finds its own way round
          for (let k = 0; k < 8; k++) { const a = i * 2 + k * TAU / 8, x = e.x + cos(a) * 3, z = e.z + sin(a) * 3; if (e.dry(x, z) && !walled(e.x, e.z, x, z)) { p.x = x; p.z = z; p.foe = null; p.stuck = 0; break; } }
        }
        if (dYou > 130) { p.gone = p.mode === 'leave'; continue; } // out of sight it only waits
        p.cd = max(0, p.cd - dt); p.lunge = max(0, p.lunge - dt * 2.4); p.calm += dt; p.gait = 0; p.y = e.ground(p.x, p.z);
        if (p.mode === 'leave') { p.left -= dt; p.gone = p.left <= 0 || p.down; }
        if (p.down || p.gone) continue;
        if (p.fed > 0 && p.calm > 8) p.hp = min(p.maxHp, p.hp + dt);
        const away = p.mode === 'leave', [cx, cz] = away ? [p.x + (p.x - e.x) / (dYou || 1) * 20, p.z + (p.z - e.z) / (dYou || 1) * 20] : heel ? [e.x, e.z] : p.post, watch = WATCH[p.mode];
        if (p.foe && (p.foe.dead || !e.foes.includes(p.foe) || hypot(p.foe.x - cx, p.foe.z - cz) > watch * 1.4)) p.foe = null;
        if (!p.foe && p.fed > 0 && !away) { let near = 1e9; for (const m of e.foes) { const d = hypot(m.x - p.x, m.z - p.z); if (!m.dead && d < near && hypot(m.x - cx, m.z - cz) < watch) { near = d; p.foe = m; } } }
        let tx = cx, tz = cz, gap = 0.8, speed = 3;
        if (p.foe) { tx = p.foe.x; tz = p.foe.z; gap = REACH * 0.7 + (p.foe.r || 0.5) * 0.5; speed = T.speed; }
        else if (away) speed = 6;
        else if (heel) { gap = 3 + i * 0.9; speed = dYou > 12 ? 11 : dYou > 6 ? 6.5 : 4; }
        const shut = walled(p.x, p.z, tx, tz), by = shut ? way(p.x, p.z, tx, tz) : null; if (by) { [tx, tz] = by; gap = 0.2; }
        const dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz) || 1e-3;
        if (p.foe || d > gap) { const by = ((atan2(dz, dx) - p.yaw) % TAU + TAU + PI) % TAU - PI; p.yaw += clamp(by, -9 * dt, 9 * dt); }
        if (p.foe && !shut && d < REACH + (p.foe.r || 0.5) && p.cd <= 0) { p.cd = T.cd; p.lunge = 1; p.calm = 0; e.bite(p.foe, Math.round(T.dmg * might(p) * min(1.6, strong(p))), p); }
        if (d <= gap) { p.stuck = 0; continue; }
        const go = min(speed * dt, d - gap); let went = 0;
        for (const s of [0, 0.7, -0.7, 1.4, -1.4]) {
          const a = atan2(dz, dx) + s, nx = p.x + cos(a) * go, nz = p.z + sin(a) * go; if (!e.dry(nx, nz)) continue;
          const [sx, sz] = e.stop(p.x, p.y, p.z, nx, nz, p); went = hypot(sx - p.x, sz - p.z); p.x = sx; p.z = sz; if (went > go * 0.4) break;
        }
        p.gait = went > go * 0.2 ? (speed > 5 ? 2.2 : 1.1) : 0; p.y = e.ground(p.x, p.z);
        p.stuck = heel && dYou > 6 && went < go * 0.4 ? p.stuck + dt : max(0, p.stuck - dt);
      }
      if (list.some((p) => p.gone)) list = list.filter((p) => !p.gone);
    },
  };
}
// how the shader is told (vsPredator in wgsl.js)
export const posePet = (p, B, o) => { B[o] = p.x; B[o + 1] = 0; B[o + 2] = p.z; B[o + 3] = -1 - (p.lunge > 0 ? 1 - p.lunge : 0); B[o + 4] = p.yaw; B[o + 5] = p.gait; B[o + 6] = p.sz; B[o + 7] = p.sd; };
