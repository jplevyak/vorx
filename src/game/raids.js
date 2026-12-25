// ============================================================================
// Night raids: now and then, those who live round about come for what the player has built away from the home islands
// ============================================================================
// Seen gathering at dusk, they strike in the night. With the player at hand it is fought out by the enemies themselves (combatAI.js); otherwise,
// or if the player sleeps or dies, it is reckoned here, by the same measures. Only pieces of structure can be lost, and no more than `cap` in a night
import { clamp, cos, floor, hypot, max, min, sin, TAU } from '../engine/math.js';
import { isMaterialPiece, PIECE_MAP } from './buildings.js';
import { enclosure } from './enclosure.js';
import { MOB_DEFS, SPAWNER_DEFS, nestlings, rollStars, starStats } from './encounters.js';
import { SIEGE, batter, matOf } from './siege.js';

export const DUSK = 0.70, FIGHT_IN = 90, LEAVE_AT = 112; // time of day they are seen; how near the player has to be to fight, and how far off to leave it to the defences
const LINK = 7, LEAST = 8, REST = 3; // m between pieces of one base; pieces that make a base worth it; quiet nights after a raid, and after the first base is built
const HUT = 25; // a base of the first ring with fewer pieces draws only two common raiders, who break one piece less
const GUN = 200, SPELL = 25;         // damage one powered turret or drone does as they come; seconds each raider that gets through has at the walls
const SHY = new Set(['beast', 'insect', 'plant']); // half of these turn back at each lit campfire
const FOLK = { north: [3, 3, 4], south: [4, 4, 5], west: [1], east: [2, 2, 5] };
const BARRIER = new Set(['wall', 'doorway', 'door', 'pillar']);
const isPiece = (b) => isMaterialPiece(b.type);

// groups of structure: { x, z, r, n: pieces }
export function findBases(buildings) {
  const left = new Set(buildings.filter(isPiece)), out = [];
  for (const seed of left) {
    left.delete(seed); const group = [seed];
    for (let i = 0; i < group.length; i++) for (const b of left) if (hypot(b.x - group[i].x, b.z - group[i].z) < LINK) { left.delete(b); group.push(b); }
    if (group.length < LEAST) continue;
    const x = group.reduce((s, b) => s + b.x, 0) / group.length, z = group.reduce((s, b) => s + b.z, 0) / group.length;
    out.push({ x, z, r: max(...group.map((b) => hypot(b.x - x, b.z - z))) + 2, n: group.length });
  }
  return out;
}
// where they gather, with dry land all the way; null if there is none
export function approach(base, landH, rnd) {
  const a0 = rnd() * TAU, far = base.r + 26;
  for (let i = 0; i < 16; i++) {
    const c = cos(a0 + i * TAU / 16), s = sin(a0 + i * TAU / 16); let dry = true;
    for (let d = base.r; d <= far && dry; d += 3) dry = landH(base.x + c * d, base.z + s * d) > 0.6;
    if (dry) return [base.x + c * far, base.z + s * far];
  }
  return null;
}
const within = (base, b, more = 0) => hypot(b.x - base.x, b.z - base.z) < base.r + more;
// those that fires do not turn back
export const undaunted = (force, base, buildings, rnd) => {
  const fires = buildings.filter((b) => b.type === 'campfire' && !b.out && within(base, b, 8)).length;
  return force.filter((f) => !SHY.has(MOB_DEFS[f.id].fam) || rnd() < 0.5 ** fires);
};
// what one at (x, z) goes for: the nearest piece, what bars the way before the rest
export function target(buildings, base, x, z) {
  let best = null, near = 1e9;
  for (const b of buildings) if (isPiece(b) && within(base, b, 1)) { const d = hypot(b.x - x, b.z - z) + (BARRIER.has(b.type) ? 0 : 8); if (d < near) { near = d; best = b; } }
  return best;
}

// fought without the player. powered(b): whether a turret or drone hub has power. Marks what is hurt; `lost` is for the caller to take away
// guards: the damage trained animals do (pets.js); ground(x, z): the lie of the land; barred(x, z): cliffs and rocks (enclosure.js).
// Walls that shut them out leave them only the outside to beat at. Where they can walk in, or once they have broken in, they do twice the harm
export function reckon(plan, force, buildings, powered, rnd, guards = 0, ground = undefined, barred = undefined) {
  const came = undaunted(force, plan, buildings, rnd), out = { came: came.length, fled: force.length - came.length, stopped: 0, lost: [], hurt: 0 };
  const [guns, drones] = ['turret', 'drone_hub'].map((t) => buildings.filter((b) => b.type === t && within(plan, b, 12) && powered(b)).length);
  let fire = GUN * (guns + drones) + guards; out.by = [guns && 'turrets', drones && 'drones', guards && 'animals'].filter(Boolean).join(', ').replace(/, (?=\w+$)/, ' and ');
  const through = came.filter((f) => { const hp = f.hp ?? starStats(MOB_DEFS[f.id], f.stars, plan.ring).maxHp; if (fire < hp) return true; fire -= hp; out.stopped++; return false; });
  const hurt = new Set(), standing = buildings.filter(isPiece), ring = through.length ? enclosure(plan, buildings, ground, barred) : { shut: 1, how: null };
  let shut = ring.shut; out.how = ring.how;
  const next = () => (shut === 1 && target([...ring.face], { ...plan, r: 1e3 }, plan.sx, plan.sz)) || target(standing, plan, plan.sx, plan.sz);
  for (const f of through) {
    const def = MOB_DEFS[f.id], dmg = starStats(def, f.stars, plan.ring).dmg * (def.role === 'brute' || def.special ? SIEGE : 1);
    for (let blows = floor(SPELL * (2 - shut) / def.cd), b = null; blows > 0 && plan.broken < plan.cap; blows--) {
      if (!b) b = next(); if (!b) break;
      batter(b, dmg, def.atk); hurt.add(b);
      if (b.hp <= 0) { plan.broken++; out.lost.push(b); hurt.delete(b); standing.splice(standing.indexOf(b), 1); if (shut === 1) { shut = 0; blows *= 2; } b = null; }
    }
  }
  out.hurt = hurt.size;
  return out;
}
const count = (names) => { const n = {}; for (const k of names) n[k] = (n[k] || 0) + 1; return Object.entries(n).map(([k, c]) => (c > 1 ? `${c}× ${k}` : k)).join(', '); };
export function report(r, way) {
  const said = [];
  if (!r.came) return `🔥 Raiders came to your base ${way}, but your fires turned them back`;
  if (r.stopped) said.push(r.stopped === r.came ? `your ${r.by} stopped them all` : `your ${r.by} stopped ${r.stopped}`);
  if (r.how && r.stopped !== r.came) said.push({ door: 'they walked in by an open door', gap: 'they walked in through a gap in your walls', bare: 'there were no walls to keep them out' }[r.how]);
  if (r.lost.length) said.push(`lost: ${count(r.lost.map((b) => `${matOf(b).name} ${PIECE_MAP[b.type].name}`))}`);
  if (r.hurt) said.push(`${r.hurt} damaged`);
  if (!r.lost.length && r.stopped !== r.came) said.push(r.how ? 'they broke nothing' : 'your walls held');
  const how = said.join('; ');
  return `${r.lost.length ? '💥' : '🛡️'} ${r.came} raider${r.came > 1 ? 's' : ''} came to your base ${way}. ${how[0].toUpperCase()}${how.slice(1)}`;
}

// saved: { rest, plan }. plan: { x, z, r, ring, force: [{ id, stars }], cap, broken, sx, sz, at }
export function createRaids(saved, { landH, cardinalAt, rnd = Math.random }) {
  const read = (p) => (p && Array.isArray(p.force) && p.force.every((f) => MOB_DEFS[f?.id]) && [p.x, p.z, p.r, p.sx, p.sz].every(Number.isFinite) ? { ...p } : null);
  const S = { rest: clamp(saved?.rest ?? REST, 0, REST), plan: read(saved?.plan), omen: saved?.omen === null ? null : read(saved?.omen) || undefined }; // omen: what has been foreseen of tonight
  const draw = (base) => {
    const at = cardinalAt(base.x, base.z); if (at.ring < 1) return null; // the home islands are left in peace
    const from = approach(base, landH, rnd); if (!from) return null;
    const folk = FOLK[at.dominant] || [0, 1, 2, 3, 4, 5], pick = (l) => l[floor(rnd() * l.length)];
    const kind = SPAWNER_DEFS[at.ring === 1 && rnd() < 0.5 ? 0 : pick(folk)], folks = nestlings(kind, at.ring), hut = at.ring === 1 && base.n < HUT, n = min(8, (at.ring === 1 ? 2 : 2 + at.ring) + floor(base.n / 25));
    const force = Array.from({ length: n }, (_, i) => ({ id: i || hut ? pick(folks.slice(0, -1)) : folks[folks.length - 1], // one leader, the strongest of its kind
      stars: rollStars(rnd(), at.ring) }));
    return { x: base.x, z: base.z, r: base.r, ring: at.ring, force, cap: hut ? 2 : 2 + at.ring, broken: 0, sx: from[0], sz: from[1], at: 0.82 + rnd() * 0.14 };
  };
  const roll = (buildings, sure) => {
    const bases = findBases(buildings);
    while (bases.length) {
      const [base] = bases.splice(floor(rnd() * bases.length), 1);
      if (sure || rnd() < min(0.4, 0.12 + base.n * 0.003)) { const p = draw(base); if (p) return p; }
    }
    return null;
  };
  return {
    get plan() { return S.plan; },
    // by day: what will come this evening, or null. Once foreseen, that is what happens
    foresee(buildings) { if (S.plan || S.rest > 0) return S.plan; if (S.omen === undefined) S.omen = roll(buildings, false); return S.omen; },
    // evening comes: returns the raid planned, or null
    dusk(buildings, sure = false) {
      if (S.plan) return null;
      if (S.rest > 0 && !sure) { if (findBases(buildings).some((b) => cardinalAt(b.x, b.z).ring >= 1)) S.rest--; return null; } // the quiet nights are not used up before there is a base to raid
      const o = S.omen; S.omen = undefined;
      if (o !== undefined && !sure) return (S.plan = o && findBases(buildings).some((b) => hypot(b.x - o.x, b.z - o.z) < b.r + o.r) ? o : null); // unless the base has been taken down since
      return (S.plan = roll(buildings, sure));
    },
    due: (t, dawn) => !!S.plan && (t >= S.plan.at || t < dawn),
    over() { S.plan = null; S.rest = REST; },
    export: () => ({ rest: S.rest, plan: S.plan && { ...S.plan }, omen: S.omen && { ...S.omen } }),
  };
}
// whether what is planned comes for the base this bed is in, and so wakes whoever sleeps there
export const wakes = (plan, bed) => !!plan && hypot(bed.x - plan.x, bed.z - plan.z) < plan.r + 12;
export const crossed = (from, to, at) => (from <= to ? from < at && to >= at : from < at || to >= at); // whether the clock passed `at`; it wraps at 1
