// ============================================================================
// Dynamic Spawners, Solitary Roamers, Anti-Kite Mob Subtype AI & Enemy Bolts
// ============================================================================
import { abs, atan2, clamp, cos, floor, hypot, max, min, qAxis, qFromY, qMul, round, sin, TAU } from '../engine/math.js';
import { CREATURES, creatureSeed } from '../world/creatures.js';
import { cardinalAt } from '../world/terrain.js';
import { footing as landH } from '../world/water.js';
import { roundRocks } from '../world/outcrops.js';
import { farFrom, outOfReach } from './carpet.js';
import { upCliff } from '../world/relief.js';
import { stepMoth } from './moth.js';
import { MAX_BODIES, layBody, stepBody } from './bodies.js';
import { ITEMS } from './items.js';
import { SHIELD, shieldOf, turnTo, unveiled } from './conquest.js';
import { SIEGE, between, stopAt } from './siege.js';
import { cityAt, cityBars, cityStep } from '../world/cities.js';
import { mazeStep, mazeStruck, mazeWay } from '../world/dungeons.js';
import { outpostAt } from '../world/outposts.js';
import { quarry } from './pets.js';
import { target } from './raids.js';
import { allies, rivals } from './rivals.js';
import { PACK } from './packs.js';
import { STALKER, stepAmbush } from './ambush.js';
import { BURIED, LIE, skirt, stepBuried, stepTerritory } from './tactics.js';
import { WAR } from './earshot.js';
import { BLOW, drawn, lean, stepBlow } from './guard.js';
import { SWARM, SWARMS, comeOut, stepSwarm, swarmSize } from './swarm.js';
import { FOLLOWERS, GUARD, LESSER, stepGuard, stroll, styleOf } from './styles.js';
import { DMG_TYPE_META } from './damage.js';
import { has, paceOf } from './status.js';
import { SPAWNER_DEFS, MOB_DEFS, nestlings, rollStars, starStats } from './encounters.js';
import { BURST, CALL, RAM, RAY, WARDED, burstDmg, crashed, crown, drop, onRay, stepBrace, stepCall, stepPod, stepRam, stepRay } from './foes.js';

export const DYN_MOB_KEYS = ['moth', ...CREATURES];
const BIG = { ram: 1.0, colossus: 1.2, gatekeeper: 1.25, elder: 1.0, archon: 0.9, basilisk: 0.9, wyvern: 1.2, griffin: 1, chimera: 1.1, golem: 1.15, brute: 1.05, siege: 1.3, strider: 1.2, heliarch: 0.95, tombguard: 0.8, gatelord: 1.05, hollow: 1.1, strangler: 0.85, loader: 1.1, briar: 1.1, walker: 1.15, dragon: 1.15, stag: 1, hulk: 1.1, scorpion: 1, spider: 1.1, mortar: 1, choir: 0.8 }; // how far round them they block, at scale 1
const UPRIGHT = new Set(['husk', 'reaver', 'lancer', 'caller']); // tall ones lean only a little with the slope
export const MAX_DYN_MOBS = 40; // of one body
const MOST = 28; // about at once, besides the swarms
const WING = 1.7; // how much wider those that shoot stand round you than those that bite

// a step of an enemy's: those on foot keep out of the sea, and go round cliffs and outcrops
export function walkTo(m, x, z) {
  if (m.hoverY > 0) { m.x = x; m.z = z; return; }
  if (landH(x, z) <= 0.2) return;
  const [cx, cz] = upCliff(m.x, m.z, x, z); [m.x, m.z] = roundRocks(m.x, m.z, cx, cz, m);
}

export function createCombatAI({ device, queue, BU, player, playSfx, onDamageFlash, buildings = () => [], onBatter = () => {}, onPet = () => {}, onBreak = () => {}, onWarn = () => {}, onSwarm = () => {}, onBrace = () => {}, onMeet = (n) => n, wilds = [], packs = null, gates = () => () => false }) { // onPet(foe, damage, by, type): one of yours, or a rival, is hurt; wilds: the beasts about, as foes; packs: packs.js; gates(city): which of its bars are up
  const dynMobs = [];
  const enemyBolts = [];
  const bodies = []; // of those killed a moment ago (bodies.js)
  let dynMobSeq = 1;
  let kept = false; // was the last blow kept off altogether
  // from: { x, z }, by: whoever struck, heavy: too much to parry. onMeet (guard.js) says how much of it gets by your guard
  const hit = (amount, type, what, from, { heavy = false, by = from } = {}) => { const n = onMeet(amount, from, by, heavy); kept = n <= 0; return !kept && player.takeDamage(n, (k) => `${what} (-${k} HP ${DMG_TYPE_META[type].icon})`, type); };
  const flash = (v) => { if (!kept) onDamageFlash(v); }, ouch = (k) => { if (!kept) playSfx(k); };
  const dynMobBufs = Object.fromEntries(DYN_MOB_KEYS.map((k) => [
    k,
    { n: 0, buf: device.createBuffer({ size: MAX_DYN_MOBS * 48, usage: BU.VERTEX | BU.COPY_DST }), data: new Float32Array(MAX_DYN_MOBS * 12) },
  ]));

  // a step that walls and doors stand in the way of: m.stopped is what stopped it
  function go(m, x, z) {
    const ox = m.x, oz = m.z; if (m.still) return; walkTo(m, x, z); m.stopped = null;
    const c = cityAt(ox, oz, 2) || outpostAt(ox, oz, 4); if (c) cityStep(c, m, ox, oz, min(0.75, m.r * 0.7), gates(c));
    [m.x, m.z] = mazeStep(ox, oz, m.x, m.z, min(0.75, m.r * 0.7));
    const list = buildings(); if (list.length) [m.x, m.z, m.stopped] = stopAt(list, ox, m.y, oz, m.x, m.z, min(0.8, m.r * 0.7));
  }
  // round by the passages of a dungeon, when its walls stand between it and there: true if it went
  function roundTo(m, x, y, z, dt) {
    if (mazeStruck(m.x, m.y + 1.2, m.z, x, y, z) === null) return false; const w = mazeWay(m.x, m.z, x, z); if (!w) return false;
    const ex = w[0] - m.x, ez = w[1] - m.z, d = hypot(ex, ez) || 1; m.yaw = atan2(ex, ez); go(m, m.x + ex / d * m.speed * dt, m.z + ez / d * m.speed * dt); return true;
  }
  // the walls of a capital or a dungeon: nobody sees, strikes or shoots through them, nor beats them down
  const barred = (ax, ay, az, bx, by, bz) => { const c = cityAt(ax, az, 2) || cityAt(bx, bz, 2) || outpostAt(ax, az, 2) || outpostAt(bx, bz, 2); return (!!c && cityBars(c, ax, ay, az, bx, by, bz, gates(c))) || mazeStruck(ax, ay, az, bx, by, bz) !== null; };
  const bash = (m, b) => { if (m.special === 'bursts') { onBatter(b, m.dmg * SIEGE * 2, 'acid', m.name); m.fuse = 0; return; } onBatter(b, m.dmg * (m.role === 'brute' || m.special ? SIEGE : 1), m.atk, m.name); playSfx('build', 1.6, [m.x, m.y + 1, m.z]); m.atkT = m.cd; m.swingT = m.swingDur = 0.42; };
  const shelter = (m, px, py, pz) => { const list = buildings(); return list.length ? between(list, m.x, m.y + 1.2, m.z, px, py - 0.3, pz) : null; };

  // ---- the tricks of the third ring's own (foes.js). True: that is all it does this step
  const motes = [], puffs = []; // points of light to draw: { x, y, z, sz, mat }; and what burst a moment ago
  const lens = (m) => [m.x + sin(m.yaw) * 0.75 * m.scale, m.y + 1.62 * m.scale, m.z + cos(m.yaw) * 0.75 * m.scale];
  const line = (from, a, long, n, sz, run = 0) => { for (let k = 0; k < n; k++) { const s = (k + 1 - run) / n * long; motes.push({ x: from[0] + a.x * s, y: from[1] + a.y * s, z: from[2] + a.z * s, sz, mat: 20 }); } };
  function burst(m, px, py, pz, canAggro) {
    m.hp = 0; m.dead = true; m.gone = true; puffs.push({ x: m.x, y: m.y + 0.6, z: m.z, t: 0 }); playSfx('erupt', 1.5, [m.x, m.y + 0.5, m.z]);
    const d = burstDmg(m.dmg, hypot(px - m.x, py - 0.9 - m.y, pz - m.z)); if (d > 0 && canAggro && !shelter(m, px, py, pz) && !barred(m.x, m.y + 0.8, m.z, px, py, pz)) { hit(round(d), m.atk, `${m.name} burst over you!`, m, { heavy: true }); flash(1); }
    for (const q of dynMobs) if (!q.dead && q !== m) { const e = burstDmg(m.dmg, hypot(q.x - m.x, q.y - m.y, q.z - m.z)) * BURST.friends; if (e <= 0) continue; if (q.special === 'bursts') q.fuse = min(q.fuse ?? 9, 0.2); else if ((q.hp -= e * (q.guard ?? 1)) <= 0) { q.hp = q.part ? 1 : 0; q.dead = !q.part; } }
  }
  function trick(m, dt, px, py, pz, canAggro, tNow) {
    const dx = px - m.x, dz = pz - m.z, d = hypot(dx, dz), at = [m.x, m.y + 1, m.z], sees = () => !barred(m.x, m.y + 1.4, m.z, px, py, pz);
    if (m.special === 'charges') {
      const did = stepRam(m, dt, dx, dz, abs(py - 1.7 - m.y) < 4 && sees()); if (!did) return false;
      if (did === 'winds') { m.swingT = m.swingDur = RAM.wind; playSfx('steam', 1.2, at); } else if (did === 'runs') playSfx('grind', 1.4, at);
      if (m.run?.left > 0 && did === 'hold') {
        const step = RAM.speed * dt, x = m.x, z = m.z, r = m.run; go(m, x + r.x * step, z + r.z * step); const by = m.stopped;
        if (!r.hit && d < RAM.hits + m.r * 0.5 && abs(py - 1.7 - m.y) < 2.2 && canAggro) { r.hit = true; hit(round(m.dmg * RAM.hurt), m.atk, `${m.name} ran you down!`, m, { heavy: true }); flash(1); ouch('hurt'); }
        if (crashed(m, m.x - x, m.z - z, step)) { if (by) onBatter(by, m.dmg * SIEGE * 2, m.atk, m.name); playSfx('hammer', 1.6, at); }
      }
      return true;
    }
    if (m.special === 'ray') {
      const eye = [px, py - 0.3, pz], from = lens(m), did = stepRay(m, dt, from, eye, sees()); if (!did) return false;
      if (did === 'aims') playSfx('glint', 1.1, at);
      if (did === 'fires') {
        const a = m.shone, far = hypot(px - from[0], py - from[1], pz - from[2]), wall = buildings().length ? between(buildings(), ...from, from[0] + a.x * min(far, RAY.long), from[1] + a.y * min(far, RAY.long), from[2] + a.z * min(far, RAY.long)) : null; m.swingT = m.swingDur = 0.32; playSfx('bolt', 1.4, from);
        if (wall) onBatter(wall, m.dmg, m.atk, m.name); else if (canAggro && sees() && (onRay(from, a, eye) || onRay(from, a, [px, py - 1, pz]))) { hit(m.dmg, m.atk, `${m.name} burned you!`, m, { heavy: true }); flash(1); ouch('hurt'); }
      } else { const a = m.aim, still = a.t <= RAY.locks; line(from, a, min(d + 2, RAY.long), still ? 34 : 26, still ? 0.1 : 0.055, still ? 0 : (tNow * 1.5) % 1); }
      return true;
    }
    if (m.special === 'raises') {
      const did = stepCall(m, dt, bodies); if (!did) return false;
      if (did === 'calls') { m.swingT = m.swingDur = CALL.lasts; playSfx('whisper', 1.4, at); }
      else if (did === 'broken') { m.swingT = 0; playSfx('moan', 1, at); }
      else if (did === 'hold') { const b = m.call.b.m; for (let k = 0; k < 6; k++) { const a = k * 1.047 + tNow * 3, r = 0.9 - 0.12 * m.call.t; motes.push({ x: b.x + cos(a) * r, y: landY(b) + 0.2 + (1 - m.call.t / CALL.lasts) * 1.6, z: b.z + sin(a) * r, sz: 0.3, mat: 17 }); } }
      else {
        const b = did.m, n = spawnDynMob(b.mobId, b.x, b.z, 3, b.spawnerId, 0); playSfx('dirge', 1, [b.x, b.y + 1, b.z]);
        if (n) { if (b.base !== undefined) { n.base = b.base; n.y = b.base + n.hoverY; } Object.assign(n, { raised: true, maxHp: b.maxHp, hp: round(b.maxHp * CALL.hp), dmg: b.dmg, scale: b.scale, name: `Risen ${b.name.replace(/^\W+/, '')}`, drops: {}, aggro: true, yaw: b.yaw }); }
      }
      return true;
    }
    if (m.special === 'bursts') {
      const did = stepPod(m, dt, hypot(dx, py - 0.9 - m.y, dz)); if (!did) return false;
      if (did === 'swells') playSfx('hiss', 1.4, at); else if (did === 'bursts') burst(m, px, py, pz, canAggro); return true;
    }
    return false;
  }
  const landY = (m) => m.base ?? landH(m.x, m.z);

  // a shot at a rival, or at an animal of yours that bit it
  function shootAt(m, foe, d) {
    const y = m.y + 1.25 * m.scale, dy = (foe.y ?? landH(foe.x, foe.z)) + 0.7 - y, l = hypot(d, dy) || 1, k = 23 / l;
    enemyBolts.push({ x: m.x, y, z: m.z, vx: (foe.x - m.x) * k, vy: dy * k, vz: (foe.z - m.z) * k, dmg: max(4, round(m.dmg)), dmgType: m.bolt, life: 2.4, src: m.name, mat: m.mat === 17 ? 17 : 20, by: m });
    m.atkT = m.cd; m.swingT = m.swingDur = 0.32;
  }
  // one of another side in the way of a shot
  const inWay = (eb) => { const at = (q, r) => hypot(q.x - eb.x, q.z - eb.z) < r && eb.y > q.y - 0.4 && eb.y < q.y + (q.h || 1.2) + 0.6;
    return dynMobs.find((q) => q !== eb.by && !q.dead && q.hp > 0 && !q.hidden && at(q, max(0.7, q.r * 0.9)) && rivals(eb.by, q)) || wilds.find((w) => !w.dead && at(w, 0.9) && rivals(eb.by, w.wild)); };

  // one that steals up behind you (ambush.js, which counts headings from x towards z)
  const FACE = [1, 0], SPEED = [0, 0];
  function stalk(m, dt, px, py, pz, d, bold) {
    m.post ||= [m.x, m.z]; const a = (m.amb ||= { state: 'stalk' }), wall = () => shelter(m, px, py, pz) || barred(m.x, m.y + 1.2, m.z, px, py - 0.3, pz);
    a.x = m.x; a.z = m.z; if (a.yaw === undefined) a.yaw = TAU / 4 - m.yaw;
    const step = (yaw, s) => { a.yaw = yaw; go(m, m.x + cos(yaw) * s, m.z + sin(yaw) * s); a.x = m.x; a.z = m.z; };
    const did = stepAmbush(m, a, { dt, x: px, z: pz, fx: FACE[0], fz: FACE[1], vx: SPEED[0], vz: SPEED[1], bold, level: abs(py - 1.7 - (m.y - m.hoverY)) < 3.5, home: hypot(m.x - m.post[0], m.z - m.post[1]), rnd: Math.random, shut: wall,
      steer: (x, z, s) => step(atan2((z ?? m.post[1]) - m.z, (x ?? m.post[0]) - m.x), min(s, m.speed * 1.15) * dt), leap: (s) => step(a.yaw, s) }, STALKER);
    m.yaw = TAU / 4 - a.yaw;
    if (did === 'growl') { playSfx(WAR[MOB_DEFS[m.mobId].fam] || 'growl', 1.3, [m.x, m.y + 1, m.z]); m.swingT = m.swingDur = STALKER.coil + STALKER.air; }
    else if (did === 'hit') { hit(round(m.dmg * STALKER.hurt), m.atk, `${m.name} sprang on you!`, m); flash(1); ouch('hit'); }
    else if (did === 'home') { m.amb = null; m.aggro = false; m.cowed = STALKER.shy; }
  }

  function spawnDynMob(mobId, x, z, ring = 1, spawnerId = null, forceStars = -1) {
    const def = MOB_DEFS[mobId];
    if (!def || crowd() >= MOST) return null;
    const stars = forceStars >= 0 ? forceStars : rollStars(Math.random(), ring);
    const st = starStats(def, stars, ring);
    const gy = landH(x, z);
    const drops = {};
    for (const [k, v] of Object.entries(def.drops)) drops[k] = v * st.dropMult;
    const m = {
      id: `dm:${dynMobSeq++}`,
      type: 'dynMob',
      mobId,
      kind: mobId,
      name: st.name,
      role: def.role,
      special: def.special || '',
      mesh: def.mesh,
      mat: def.mat,
      seed: def.seed,
      scale: st.scale,
      x, y: gy + (def.hoverY || 0), z,
      yaw: Math.random() * TAU,
      hp: st.maxHp, maxHp: st.maxHp,
      dmg: st.dmg,
      speed: def.speed,
      atkRange: def.atkRange,
      aggroR: def.aggroR,
      cd: def.cd,
      atkT: 0.6 + Math.random() * 0.6,
      atk: def.atk, bolt: def.bolt || def.atk,
      hoverY: def.hoverY || 0,
      r: (BIG[def.mesh] || 0.72) * st.scale,
      creature: CREATURES.includes(def.mesh), cseed: creatureSeed(def.mesh, Math.random()),
      h: (['golem', 'brute', 'briar', 'siege', 'strider', 'loader', 'dragon', 'wyvern', 'chimera', 'colossus', 'archon', 'gatekeeper', 'elder', 'husk', 'reaver', 'lancer', 'caller', 'heliarch', 'wraith', 'gatelord', 'hollow'].includes(def.mesh) ? 2.4 : 1.5) * st.scale,
      drops,
      stars,
      spawnerId,
      aggro: false,
      dead: false,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeT: 1.8 + Math.random() * 2.5,
      sprintT: 0,
      sprintCd: 2.5 + Math.random() * 3.0,
      jumpY: 0,
      jumpVy: 0,
      jumpCd: 3.0 + Math.random() * 3.5,
      rangedCd: 3.5 + Math.random() * 2.5,
      swingT: 0,
    };
    dynMobs.push(m);
    return m;
  }

  // a whole swarm, in place of the one of that kind a nest would have sent. How many came
  const swarms = new Map(); let swarmSeq = 1;
  function spawnSwarm(from, x, z, ring = 1, spawnerId = null) {
    const S = SWARMS[from], n = swarmSize(ring); if (dynMobs.length - crowd() + n > SWARM.room) return 0;
    const id = swarmSeq++, all = [];
    for (const [sx, sz] of comeOut(n, x, z, Math.random)) {
      if (landH(sx, sz) <= 0.4) continue; const m = spawnDynMob(S.mob, sx, sz, ring, spawnerId, 0); if (!m) break; const first = Object.keys(m.drops)[0];
      m.maxHp = m.hp = max(6, round(m.hp * S.hp)); m.dmg = max(2, round(m.dmg * S.dmg)); m.scale *= S.scale; m.r *= S.scale; m.h = max(0.8, m.h * S.scale); m.hoverY *= 0.75;
      Object.assign(m, { name: S.name, role: 'melee', special: '', clutch: id, k: all.length, aggro: true, xp: SWARM.xp, swarmHp: m.hp, drops: all.length % 3 ? {} : { [first]: 1 } }); all.push(m);
    }
    if (all.length) { swarms.set(id, { kind: S, most: all.length, lost: [] }); playSfx(all[0].hoverY ? 'chitter' : 'skitter', 1.6, [x, landH(x, z) + 1, z]); onSwarm(S); }
    return all.length;
  }
  const crowd = () => { let n = 0; for (const m of dynMobs) if (!m.clutch) n++; return n; };

  function spawnDevSpawner(kind, px, pz, fx, fz) {
    const def = SPAWNER_DEFS[clamp(kind | 0, 0, SPAWNER_DEFS.length - 1)];
    const x = px + fx * 10, z = pz + fz * 10;
    const ring = max(1, cardinalAt(x, z).ring);
    spawnDynMob(def.subtypes[0], x + 2.5, z + 1.5, ring, null, 0);
    spawnDynMob(def.subtypes[def.subtypes.length - 1], x - 2.5, z - 1.5, ring, null, 1);
    return `${def.name} pack spawned near (${round(x)}, ${round(z)})`;
  }

  function alertSpawnerPack(spawnerId) {
    for (const dm of dynMobs) if (!dm.dead && dm.spawnerId === spawnerId) dm.aggro = true;
  }

  function tick({ shaded = () => false, dt: time, tNow, px, py, pz, vx, vz, canAggro, fx = 1, fz = 0, ciP, cjP, chunks, ckey, dark = true, lit = false, lures = [], loud = 1 }) {
    // 1) Spawner wave ticks & Solitary Roamer activation in nearby chunks
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ch = chunks.get(ckey(ciP + di, cjP + dj));
      if (!ch) continue;
      if (ch.solitarySpawns) {
        for (const ss of ch.solitarySpawns) {
          if (ss.spawned || (MOB_DEFS[ss.mobId]?.nocturnal && !dark)) continue;
          if (hypot(ss.x - px, ss.z - pz) < 68 && crowd() < MOST) {
            ss.spawned = true;
            const m = spawnDynMob(ss.mobId, ss.x, ss.z, ss.ring || 1, ss.id);
            if (m && ss.calls) crown(m, ss.calls);
            if (m && FOLLOWERS[ss.mobId]) { m.leader = true; for (let k = 0; k < LESSER.n; k++) { const q = spawnDynMob(ss.mobId, ss.x + 3 * (k ? 1 : -1), ss.z + 2, ss.ring || 1, ss.id, 0); if (q) { q.maxHp = q.hp = round(q.hp * LESSER.hp); q.dmg = round(q.dmg * LESSER.dmg); q.scale *= LESSER.scale; Object.assign(q, FOLLOWERS[ss.mobId], { drops: { ...FOLLOWERS[ss.mobId].drops } }); } } }
            if (m && (MOB_DEFS[ss.mobId].nocturnal || ss.part)) m.nest = ss; // goes at dawn, and is back the next night; or left behind, and there again when the player returns
            if (m && ss.part) { m.part = ss.part; m.drops[ss.part] = 1; m.name += ` · bears the ${ITEMS[ss.part].name}`; } // others of its kind roam about, without one
          }
        }
      }
      if (!ch.nodes) continue;
      for (const nd of ch.nodes) {
        if (nd.dead || nd.type !== 'spawner') continue;
        const dSp = hypot(nd.x - px, nd.z - pz);
        if (dSp > 48) continue;
        if (nd.ring >= WARDED.ring && !nd.fell) { // its warden stands before it; left behind, it is there again when you return
          const w = nd.warden; if (w?.dead && !w.left && w.hp <= 0) { nd.fell = true; nd.warden = null; }
          else if (!w || w.left) { const def = SPAWNER_DEFS[nd.spawnerKind], a = atan2(px - nd.x, pz - nd.z); nd.warden = spawnDynMob(def.subtypes[def.subtypes.length - 1], nd.x + sin(a) * 3.4, nd.z + cos(a) * 3.4, nd.ring, nd.id, WARDED.stars); if (nd.warden) { nd.warden.apart = true; nd.warden.name = `Nest-Warden · ${nd.warden.name}`; } }
          nd.guard = nd.warden ? WARDED.guard : 1;
        }
        nd.spawnTimer = (nd.spawnTimer ?? 4) - time; if (nd.swarmT > 0) nd.swarmT -= time;
        if (nd.spawnTimer <= 0) {
          const sdef = SPAWNER_DEFS[nd.spawnerKind] || SPAWNER_DEFS[0];
          let aliveCnt = 0;
          for (const m of dynMobs) if (!m.dead && !m.clutch && m.spawnerId === nd.id) aliveCnt++;
          if (aliveCnt < sdef.maxActive + (nd.ring >= WARDED.ring ? WARDED.more : 0) && crowd() < MOST) {
            const out = nestlings(sdef, nd.ring || 1), subId = out[floor(Math.random() * out.length)];
            if (SWARMS[subId] && !(nd.swarmT > 0) && Math.random() < SWARMS[subId].odds && spawnSwarm(subId, nd.x, nd.z, nd.ring || 1, nd.id)) { nd.swarmT = SWARM.rest; nd.spawnTimer = sdef.interval; continue; }
            const ang = Math.random() * TAU, rad = 3.2 + Math.random() * 3.0;
            const sx = nd.x + cos(ang) * rad, sz = nd.z + sin(ang) * rad;
            if (landH(sx, sz) > 0.4) {
              const spawned = spawnDynMob(subId, sx, sz, nd.ring || 1, nd.id);
              if (spawned && dSp < 28) spawned.aggro = true;
            }
          }
          nd.spawnTimer = sdef.interval * (0.85 + Math.random() * 0.3);
        }
      }
    }

    // those that hunt together: whose turn it is
    if (packs) {
      const by = new Map(), l = hypot(fx, fz) || 1;
      for (const m of dynMobs) if (!m.dead && m.hp > 0 && styleOf(m) === 'pack' && m.spawnerId) { const k = m.spawnerId + m.mobId; if (!by.has(k)) by.set(k, []); by.get(k).push({ m, x: m.x, z: m.z }); }
      for (const [k, all] of by) { const after = all.filter((q) => q.m.aggro && !(q.m.cowed > 0) && !(q.m.foe && q.m.foeT > 0)); if (after.length && packs.step(k, all, after, { x: px, z: pz, fx: fx / l, fz: fz / l }, time)) onBreak(all[0].m); }
    }

    FACE[0] = fx; FACE[1] = fz; SPEED[0] = vx; SPEED[1] = vz;
    for (const [id, g] of swarms) {
      const all = dynMobs.filter((m) => m.clutch === id), live = all.filter((m) => !m.dead && m.hp > 0); g.lost = all.filter((m) => m.dead && m.hp <= 0); if (!live.length) { swarms.delete(id); continue; }
      const after = live.filter((m) => m.aggro && !(m.stun > 0) && !(m.foe && m.foeT > 0));
      if (canAggro && after.length) stepSwarm(g, after, time, { x: px, z: pz, lit, lures, rnd: Math.random, go, gone: (m) => { m.dead = true; m.left = true; },
        bite: (m) => { if (abs(py - 1.7 - (m.y - m.hoverY)) > 2.2 || shelter(m, px, py, pz) || barred(m.x, m.y + 0.5, m.z, px, py - 0.3, pz)) return false; hit(m.dmg, m.atk, `${m.name}s swarm over you!`, m); flash(0.6); playSfx('bite', 0.7, [m.x, m.y, m.z]); m.swingT = m.swingDur = 0.42; return true; } });
    }

    // 2) Update all living dynamic mobs & pack GPU instance buffers
    for (const k of DYN_MOB_KEYS) dynMobBufs[k].n = 0; motes.length = 0;
    for (let i = dynMobs.length - 1; i >= 0; i--) {
      const m = dynMobs[i];
      if (m.dead) {
        if (m.call) drop(m); if (m.special === 'bursts' && m.hp <= 0 && !m.gone) burst(m, px, py, pz, canAggro); // killed: it goes off all the same
        dynMobs.splice(i, 1); if (m.hp <= 0 && !m.gone) { bodies.push(layBody(m, MOB_DEFS[m.mobId]?.fam)); if (bodies.length > MAX_BODIES) bodies.shift(); } // those with life left have only gone away
        continue;
      }
      if (m.reel > 0) m.reel = max(0, m.reel - time); if (m.wind > 0 && (m.stun > 0 || !m.aggro || !canAggro)) m.wind = 0; // put off its blow
      if ((m.calls || m.braced > 0) && stepBrace(m, time)) { // the master of a complex, half beaten
        const calls = m.calls; m.calls = null; playSfx('klaxon', 1.2, [m.x, m.y + 2, m.z]); onBrace(m);
        calls.forEach((id, k) => { const s = k ? -2.6 : 2.6, x = m.x + cos(m.yaw) * s, z = m.z - sin(m.yaw) * s, clear = !barred(m.x, m.y - m.hoverY + 1.2, m.z, x, m.y - m.hoverY + 1.2, z), q = spawnDynMob(id, clear ? x : m.x, clear ? z : m.z, 3, m.spawnerId, 0); if (q) q.aggro = true; });
      }
      if (m.stun > 0) { m.stun = max(0, m.stun - time); m.atkT = max(m.atkT, 0.3); m.rangedCd = max(m.rangedCd || 0, 0.3); }
      const dt = m.stun > 0 ? 0 : time * paceOf(m); // for one chilled or shocked, time goes slowly
      const dxP = px - m.x, dzP = pz - m.z;
      const dP = hypot(dxP, dzP);
      if (dP > 125) { if (m.nest) m.nest.spawned = false; m.left = true; if (m.call) drop(m); dynMobs.splice(i, 1); continue; }
      const style = styleOf(m); if (m.cowed > 0) { m.cowed -= time; m.aggro = false; } if (style === 'guard') stepGuard(m, time, dP);
      if (style === 'territorial') {
        const did = stepTerritory(m, time, dP, canAggro && !barred(m.x, m.y + 1.4, m.z, px, py, pz));
        if (did === 'warns' || did === 'charges') { playSfx(WAR[MOB_DEFS[m.mobId].fam] || 'growl', did === 'warns' ? 0.9 : 1.4, [m.x, m.y + 1, m.z]); m.swingT = m.swingDur = 0.9; if (did === 'warns') onWarn(m); }
        if (m.warning) m.yaw = turnTo(m.yaw, atan2(dxP, dzP), 4 * dt);
      }
      if (canAggro && !m.aggro && style !== 'territorial' && !(style === 'buried' && m.lie) && !(m.cowed > 0) && !m.homing && farFrom(dP, py - 1.7, m.y) < (style === 'buried' ? 0 : m.aggroR * loud * (style === 'guard' ? GUARD.sees : 1)) && !barred(m.x, m.y + 1.4, m.z, px, py, pz)) m.aggro = true;
      if (!canAggro || (m.raid && dP > m.aggroR * 1.6)) m.aggro = false; // raiders go back to what they came for
      if (m.atkT > 0) m.atkT = max(0, m.atkT - dt);
      if (m.swingT > 0) m.swingT = max(0, m.swingT - dt);
      if (m.sprintT > 0) m.sprintT = max(0, m.sprintT - dt);
      if (m.sprintCd > 0) m.sprintCd = max(0, m.sprintCd - dt);
      if (m.jumpCd > 0) m.jumpCd = max(0, m.jumpCd - dt);
      if (m.rangedCd > 0) m.rangedCd = max(0, m.rangedCd - dt);
      m.strafeT = (m.strafeT ?? 2) - dt;
      if (m.strafeT <= 0) {
        m.strafeDir = (m.strafeDir || 1) * -1;
        m.strafeT = 2.0 + Math.random() * 2.6;
      }
      if (m.jumpY > 0 || m.jumpVy > 0) {
        m.jumpY += m.jumpVy * dt;
        m.jumpVy -= 17.5 * dt;
        if (m.jumpY <= 0) { m.jumpY = 0; m.jumpVy = 0; }
      }
      const oxM = m.x, ozM = m.z;
      if (m.role === 'swoop') {
        const did = stepMoth(m, { dt, px, py, pz, dark, lit, canAggro, landH, lures, sfx: playSfx });
        if (did === 'gone') { m.nest.spawned = false; dynMobs.splice(i, 1); continue; }
        if (did === 'hit' && !shelter(m, px, py, pz) && !barred(m.x, m.y, m.z, px, py, pz)) {
          hit(m.dmg, m.atk, `${m.name} swept down on you!`, m);
          flash(1.0); ouch('hurt');
        }
      } else if (quarry(m, m.x, m.z, dt, 7)) { m.wind = 0; // turned on the animal that bit it (pets.js)
        const ex = m.foe.x - m.x, ez = m.foe.z - m.z, d = hypot(ex, ez) || 1, about = roundTo(m, m.foe.x, m.y + 0.8, m.foe.z, dt); if (!about) m.yaw = atan2(ex, ez);
        const shoots = m.role === 'ranged' && m.foeR && d > 4, wall = m.foeR && m.atkT <= 0 && shelter(m, m.foe.x, (m.foe.y ?? m.y) + 1.2, m.foe.z);
        if (shoots && d < m.atkRange * 0.8) { if (m.atkT <= 0 && !about && !wall) shootAt(m, m.foe, d); }
        else if (d > 1.6 && !about) go(m, m.x + ex / d * m.speed * dt, m.z + ez / d * m.speed * dt);
        if (m.atkT <= 0 && d < 2.8 + (m.foe.r > 0.8 ? m.foe.r - 0.8 : 0) && !about && !wall) { onPet(m.foe, m.dmg, m, m.atk); m.atkT = m.cd; m.swingT = m.swingDur = 0.42; }
      } else if (m.clutch) { if (m.aggro && m.turn) m.yaw = turnTo(m.yaw, atan2(m.turn[0], m.turn[1]), 9 * dt); // it has gone where the swarm goes
      } else if (style === 'buried' && !(m.stun > 0) && (() => { // under the ground, or on its way in or out
        const did = stepBuried(m, dt, { d: dP, x: px, z: pz, vx, vz, bold: canAggro && !barred(m.x, m.y + 1.2, m.z, px, py, pz), rnd: Math.random, go: (x, z) => go(m, m.x + x, m.z + z) }), at = [m.x, m.y + 0.5, m.z];
        if (did === 'rises') { playSfx(BURIED[m.mobId].bites ? 'hiss' : 'grind', 1.4, at); m.swingT = m.swingDur = LIE.rise + LIE.dart; } else if (did === 'digs') playSfx('rustle', 0.8, at);
        else if (did === 'hit' && abs(py - 1.7 - m.y) < 2.5 && !shelter(m, px, py, pz)) { hit(round(m.dmg * LIE.hurt), m.atk, `${m.name} struck from the ground!`, m); flash(1); ouch('hit'); }
        return did !== 'fight';
      })()) { // nothing else this step
      } else if (style === 'stalker' && m.aggro && !(m.stun > 0) && m.hp > m.maxHp * 0.5 && dP > 0.1) { stalk(m, dt, px, py, pz, dP, canAggro); // badly hurt, it fights as others do
      } else if (m.special && !(m.stun > 0) && trick(m, dt, px, py, pz, canAggro, tNow)) { // busy with it
      } else if (m.aggro && dP > 0.1 && roundTo(m, px, py, pz, dt)) { // it comes round by the passages
      } else if (m.aggro && dP > 0.1) {
        const nx = dxP / dP, nz = dzP / dP;
        const tx = -nz * (m.strafeDir || 1), tz = nx * (m.strafeDir || 1);
        m.yaw = m.special === 'shield' || m.special === 'mirror' ? turnTo(m.yaw, atan2(nx, nz), SHIELD.turn * dt) : m.stun > 0 ? m.yaw : atan2(nx, nz); // one behind a shield turns slowly: go round it
        const fireBolt = (spd, dmgMul = 1.0, spread = 0) => {
          const bx = m.x, by = m.y + 1.25 * m.scale, bz = m.z;
          const tFlight = clamp(dP / spd, 0.18, 1.35);
          let aimX = px + vx * tFlight * 0.45 - bx;
          const aimY = (py - 0.15) - by;
          let aimZ = pz + vz * tFlight * 0.45 - bz;
          if (spread !== 0) {
            const cs = cos(spread), sn = sin(spread);
            const rx = aimX * cs - aimZ * sn, rz = aimX * sn + aimZ * cs;
            aimX = rx; aimZ = rz;
          }
          const len = max(0.1, hypot(aimX, aimY, aimZ));
          enemyBolts.push({
            x: bx, y: by, z: bz,
            vx: (aimX / len) * spd, vy: (aimY / len) * spd, vz: (aimZ / len) * spd,
            dmg: max(4, round(m.dmg * dmgMul)), dmgType: m.bolt, life: 2.4, src: m.name,
            mat: m.mat === 17 ? 17 : 20, by: m,
          });
          m.swingT = m.swingDur = 0.32;
        };
        if ((m.special === 'regen' || m.special === 'regen5') && m.hp < m.maxHp && !has(m, 'poison')) {
          m.hp = min(m.maxHp, m.hp + (m.special === 'regen5' ? 18 : 10) * dt);
        }
        if (m.role === 'healer') {
          let hurt = null, lowPct = 0.85;
          for (const ally of dynMobs) {
            if (ally.dead || ally === m || !allies(ally, m)) continue;
            if (ally.hp / ally.maxHp < lowPct && hypot(ally.x - m.x, ally.z - m.z) < 18) {
              lowPct = ally.hp / ally.maxHp; hurt = ally;
            }
          }
          const k = style === 'skirmisher' ? skirt(m, dt, dP) : null, radMove = k ? -k.away * k.pace : dP > 15 ? 0.85 : dP < 8 ? -0.65 : 0.0, side = k ? k.side * k.pace : 0.65;
          go(m, m.x + (nx * radMove + tx * side) * m.speed * dt, m.z + (nz * radMove + tz * side) * m.speed * dt);
          if (hurt && m.atkT <= 0) {
            for (const a of m.special === 'aura' ? dynMobs.filter((q) => !q.dead && allies(q, m) && hypot(q.x - m.x, q.z - m.z) < 14) : [hurt]) a.hp = min(a.maxHp, a.hp + round(min(a.maxHp, 700) * (m.special === 'aura' ? 0.14 : 0.22)));
            m.atkT = m.cd;
          } else if (m.atkT <= 0 && dP <= m.atkRange) {
            fireBolt(21, 0.9);
            m.atkT = m.cd;
          }
        } else if (m.role === 'ranged') {
          const k = style === 'skirmisher' ? skirt(m, dt, dP) : null, wing = style === 'pack' && m.order?.go === 'round'; // on the wing, waiting its turn to shoot
          const radMove = k ? -k.away * k.pace : dP > m.atkRange * 0.85 ? 0.9 : dP < 7.5 ? -0.75 : 0.0, side = k ? k.side * k.pace : 0.72;
          if (wing) { const ex = px + (m.order.x - px) * WING - m.x, ez = pz + (m.order.z - pz) * WING - m.z, d = hypot(ex, ez) || 1, s = min(m.speed, 1 + d * 1.5) * dt; if (d > 0.6) go(m, m.x + ex / d * s, m.z + ez / d * s); }
          else go(m, m.x + (nx * radMove + tx * side) * m.speed * dt, m.z + (nz * radMove + tz * side) * m.speed * dt);
          if (!wing && !(k && !k.fires)) m.landed = m.atkT <= 0 && dP <= m.atkRange ? true : m.landed;
          if (!wing && !(k && !k.fires) && dP <= m.atkRange && m.atkT <= 0 && m.special !== 'ray') {
            if (m.special === 'tribeam5') {
              for (const ang of [-0.22, -0.11, 0, 0.11, 0.22]) fireBolt(28, 0.72, ang);
            } else if (m.special === 'tribeam') {
              fireBolt(26, 0.72, -0.11); fireBolt(26, 0.85, 0); fireBolt(26, 0.72, 0.11);
            } else {
              fireBolt(23, 1.0);
            }
            m.atkT = m.cd;
          }
        } else if (style === 'pack' && m.order?.go === 'round' && !(m.wind > 0)) { // it is another's turn
          const ex = m.order.x - m.x, ez = m.order.z - m.z, d = hypot(ex, ez) || 1;
          if (d > 0.6) go(m, m.x + ex / d * min(m.speed, 1.5 + d * 1.5) * dt, m.z + ez / d * min(m.speed, 1.5 + d * 1.5) * dt);
        } else {
          if (dP > 7.5 && dP < 24 && m.sprintCd <= 0) {
            m.sprintT = 1.45;
            m.sprintCd = 5.0 + Math.random() * 3.0;
          }
          if (m.hoverY === 0 && m.jumpY <= 0 && dP > 5.0 && dP < 13.5 && m.jumpCd <= 0) {
            m.jumpVy = m.role === 'melee' ? 7.0 : 5.8;
            m.jumpCd = 5.5 + Math.random() * 3.5;
          }
          if (dP >= 9.0 && dP <= 32.0 && m.rangedCd <= 0 && m.special !== 'shield' && m.special !== 'rises' && m.special !== 'shade' && m.special !== 'burrows' && m.special !== 'charges' && m.special !== 'bursts' && m.mobId !== 'hollow_elder') {
            if (m.special === 'barrage5' || m.special === 'regen5') {
              for (const ang of [-0.24, -0.12, 0, 0.12, 0.24]) fireBolt(24, 0.65, ang);
              m.rangedCd = 3.8;
            } else if (m.special === 'barrage' || m.special === 'regen') {
              fireBolt(22, 0.65, -0.14); fireBolt(23, 0.75, 0); fireBolt(22, 0.65, 0.14);
              m.rangedCd = 4.2;
            } else {
              fireBolt(21, 0.75);
              m.rangedCd = 4.6 + Math.random() * 2.4;
            }
          }
          if (m.wind > 0) { // it has drawn back, and the blow falls whether you are still there or not
            if (dP > m.atkRange * 0.6) go(m, m.x + nx * m.speed * BLOW.creep * dt, m.z + nz * m.speed * BLOW.creep * dt);
            if (stepBlow(m, dt) === 'lands') {
              m.landed = true;
              if (dP <= m.atkRange * BLOW.reach && !outOfReach(py - 1.7, m.y, m.scale) && !shelter(m, px, py, pz) && !barred(m.x, m.y + 1.2, m.z, px, py - 0.3, pz)) {
                if (m.special === 'slam') hit(round(m.dmg * 1.25), m.atk, `💥 ${m.name} ground-slam!`, m, { heavy: true });
                else hit(m.dmg, m.atk, `${m.name} struck you!`, m);
                flash(1.0); ouch('hit');
              } else playSfx('swing', 0.8, [m.x, m.y + 1, m.z]);
            }
          } else if (dP > m.atkRange * 0.82) {
            const spdMul = (m.jumpY > 0 ? 1.75 : 1.0) * (m.sprintT > 0 ? 1.62 : 1.0);
            const flankW = (dP > 3.2 && dP < 15.0 && m.jumpY <= 0) ? 0.48 : 0.10;
            const mx = nx + tx * flankW, mz = nz + tz * flankW;
            const mLen = max(0.01, hypot(mx, mz));
            const nxP = m.x + (mx / mLen) * m.speed * spdMul * dt;
            const nzP = m.z + (mz / mLen) * m.speed * spdMul * dt;
            go(m, nxP, nzP);
            if (m.stopped && m.atkT <= 0) bash(m, m.stopped);
          } else if (m.atkT <= 0 && !outOfReach(py - 1.7, m.y, m.scale)) {
            const wall = shelter(m, px, py, pz), shut = !wall && barred(m.x, m.y + 1.2, m.z, px, py - 0.3, pz);
            if (wall) bash(m, wall);
            else if (!shut) stepBlow(m, dt);
            else { m.atkT = m.cd; m.landed = true; }
          }
        }
      }
      if (m.raid && !m.aggro && !(m.foeT > 0) && m.role !== 'swoop') { // raids.js: at the nearest of the walls
        if ((m.seekT = (m.seekT || 0) - dt) <= 0 || !buildings().includes(m.prey)) { m.seekT = 2; m.prey = target(buildings(), m.raid, m.x, m.z); }
        const b = m.prey, ex = b ? b.x - m.x : 0, ez = b ? b.z - m.z : 0, d = hypot(ex, ez) || 1;
        if (b && !roundTo(m, b.x, m.y + 1.2, b.z, dt)) {
          m.yaw = atan2(ex, ez); m.stopped = null;
          if (d > 1.3) go(m, m.x + ex / d * m.speed * dt, m.z + ez / d * m.speed * dt);
          if (m.atkT <= 0 && (m.stopped || d < 2.4)) bash(m, m.stopped || b);
        }
      }
      if (style && !m.aggro && !m.raid && !m.still && !m.part && !(m.foe && m.foeT > 0)) { // going about its own business
        const run = m.cowed > PACK.cowed - PACK.runs, w = run ? [m.x + (m.x - px), m.z + (m.z - pz), 1] : stroll(m, style, dt, (x, z) => landH(x, z) > 0.6);
        if (w) { const ex = w[0] - m.x, ez = w[1] - m.z, d = hypot(ex, ez) || 1; m.yaw = turnTo(m.yaw, atan2(ex, ez), 3 * dt); go(m, m.x + ex / d * m.speed * w[2] * dt, m.z + ez / d * m.speed * w[2] * dt); }
      }
      if (m.sunk > 0) { if (style !== 'buried' || (m.foe && m.foeT > 0)) m.sunk = max(0, m.sunk - dt * 2.6); } // something else has turned it out
      if (m.special === 'shield') m.guard = shieldOf(m.yaw, px - m.x, pz - m.z, m.swingT > 0);
      const moved = hypot(m.x - oxM, m.z - ozM) > 0.005;
      if (m.role !== 'swoop') m.y = (m.base ?? landH(m.x, m.z)) + m.hoverY + (m.jumpY || 0) + (m.hoverY > 0 ? sin(tNow * 2.6 + i) * 0.18 : 0) - (m.sunk > 0 ? m.sunk * BURIED[m.mobId].deep * m.scale : 0);
      if (m.bare > 0 && (m.bare -= time) <= 0) m.guard = 1; // its firebox is shut again
      if (m.shone && (m.shone.t -= time) > 0) line(m.shone.from, m.shone, RAY.long, 60, 0.4 * m.shone.t / RAY.shows); else m.shone = null;
      if (m.exposed > 0) m.exposed = max(0, m.exposed - time);
      m.hidden = m.special === 'veil' ? !unveiled(m, tNow, time) : m.special === 'shade' ? shaded(m, tNow) : !!m.under;
      const bSlot = dynMobBufs[m.mesh];
      if (!m.hidden && bSlot && bSlot.n < MAX_DYN_MOBS) {
        const o = bSlot.n * 12;
        let q = qAxis(0, 1, 0, m.yaw);
        if (m.role === 'swoop') q = qMul(q, qMul(qAxis(0, 0, 1, m.bank), qAxis(1, 0, 0, m.tilt)));
        else if (m.creature && !m.hoverY) { const e = 0.8 * m.scale, k = UPRIGHT.has(m.mesh) ? 0.35 : 1, gx = (landH(m.x + e, m.z) - landH(m.x - e, m.z)) / (2 * e) * k, gz = (landH(m.x, m.z + e) - landH(m.x, m.z - e)) / (2 * e) * k, l = hypot(gx, 1, gz); q = qMul(qFromY(-gx / l, 1 / l, -gz / l), q); } // stands along the slope
        if (m.reel > 0) q = qMul(q, qAxis(1, 0, 0, -lean(m)));
        const animCode = m.role === 'swoop' ? -2 - m.pose : m.wind > 0 ? -4 - drawn(m) : (m.swingT || 0) > 0 ? -4 - min(0.98, 1 - m.swingT / (m.swingDur || 0.42)) : (moved ? -3.0 : -2.0);
        bSlot.data[o] = m.x; bSlot.data[o + 1] = m.y; bSlot.data[o + 2] = m.z; bSlot.data[o + 3] = m.scale * (m.swell || 1);
        bSlot.data[o + 4] = q[0]; bSlot.data[o + 5] = q[1]; bSlot.data[o + 6] = q[2]; bSlot.data[o + 7] = q[3];
        bSlot.data[o + 8] = m.creature ? 28 : m.mat; bSlot.data[o + 9] = m.creature ? m.cseed : m.seed; bSlot.data[o + 10] = m.mat === 21 || m.creature ? m.scale : 1; bSlot.data[o + 11] = animCode;
        bSlot.n++;
      }
    }
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i], { m } = b; if (b.gone) { bodies.splice(i, 1); continue; } if (b.held) b.t = min(b.t, b.dur + 0.3); // called: it does not sink
      const at = stepBody(b, time, m.base === undefined ? landH : () => m.base), slot = dynMobBufs[m.mesh];
      if (!at) { bodies.splice(i, 1); continue; }
      b.at = at; if (!slot || slot.n >= MAX_DYN_MOBS) continue;
      slot.data.set([at.x, at.y, at.z, m.scale, ...at.q, m.creature ? 28 : m.mat, m.creature ? m.cseed : m.seed, m.mat === 21 || m.creature ? m.scale : 1, at.code], slot.n++ * 12);
    }
    for (const k of DYN_MOB_KEYS) {
      if (dynMobBufs[k].n > 0) queue.writeBuffer(dynMobBufs[k].buf, 0, dynMobBufs[k].data.subarray(0, dynMobBufs[k].n * 12));
    }

    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += time; if (p.t > 0.7) { puffs.splice(i, 1); continue; } const r = BURST.reach * (1 - (1 - p.t / 0.7) ** 3); for (let k = 0; k < 14; k++) { const a = k * 2.4, u = ((k * 0.37) % 1) * 0.8; motes.push({ x: p.x + cos(a) * r * (1 - u * 0.4), y: p.y + u * r * 0.6, z: p.z + sin(a) * r * (1 - u * 0.4), sz: 0.7 * (1 - p.t / 0.7), mat: 17 }); } }

    // 3) Advance visible enemy projectiles
    for (let i = enemyBolts.length - 1; i >= 0; i--) {
      const eb = enemyBolts[i];
      const x0 = eb.x, y0 = eb.y, z0 = eb.z, list = buildings();
      eb.x += eb.vx * time; eb.y += eb.vy * time; eb.z += eb.vz * time; eb.life -= time;
      const wall = list.length ? between(list, x0, y0, z0, eb.x, eb.y, eb.z) : null;
      if (wall) { onBatter(wall, eb.dmg, eb.dmgType, eb.src); enemyBolts.splice(i, 1); continue; }
      const other = eb.by && inWay(eb); if (other) { onPet(other, eb.dmg, eb.by, eb.dmgType); enemyBolts.splice(i, 1); continue; }
      if (hypot(eb.x - px, eb.z - pz) < 1.15 && abs(eb.y - py) < 1.35) {
        if (canAggro) {
          hit(eb.dmg, eb.dmgType, `Hit by ${eb.src || 'enemy bolt'}!`, { x: px - eb.vx, z: pz - eb.vz }, { by: eb.by });
          flash(0.85);
          ouch('hit');
        }
        enemyBolts.splice(i, 1);
      } else if (eb.life <= 0 || eb.y < landH(eb.x, eb.z) || barred(x0, y0, z0, eb.x, eb.y, eb.z)) {
        enemyBolts.splice(i, 1);
      }
    }
  }

  return {
    dynMobs,
    enemyBolts,
    motes,
    bodies,
    dynMobBufs,
    spawnDynMob,
    spawnDevSpawner,
    spawnSwarm,
    alertSpawnerPack,
    tick,
  };
}
