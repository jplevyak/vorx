// ============================================================================
// Dynamic Spawners, Solitary Roamers, Anti-Kite Mob Subtype AI & Enemy Bolts
// ============================================================================
import { abs, atan2, clamp, cos, floor, hypot, max, min, qAxis, qFromY, qMul, round, sin, TAU } from '../engine/math.js';
import { CREATURES, creatureSeed } from '../world/creatures.js';
import { cardinalAt } from '../world/terrain.js';
import { footing as landH } from '../world/water.js';
import { roundRocks } from '../world/outcrops.js';
import { upCliff } from '../world/relief.js';
import { stepMoth } from './moth.js';
import { MAX_BODIES, layBody, stepBody } from './bodies.js';
import { ITEMS } from './items.js';
import { SHIELD, shieldOf, turnTo, unveiled } from './conquest.js';
import { SIEGE, between, stopAt } from './siege.js';
import { cityAt, cityBars, cityStep } from '../world/cities.js';
import { quarry } from './pets.js';
import { target } from './raids.js';
import { DMG_TYPE_META } from './damage.js';
import { has, paceOf } from './status.js';
import { SPAWNER_DEFS, MOB_DEFS, nestlings, rollStars, starStats } from './encounters.js';

export const DYN_MOB_KEYS = ['moth', ...CREATURES];
const BIG = { colossus: 1.2, gatekeeper: 1.25, elder: 1.0, archon: 0.9, basilisk: 0.9, wyvern: 1.2, griffin: 1, chimera: 1.1, golem: 1.15, brute: 1.05, siege: 1.3, strider: 1.2, heliarch: 0.95, tombguard: 0.8, gatelord: 1.05, hollow: 1.1, strangler: 0.85, loader: 1.1, briar: 1.1, walker: 1.15, dragon: 1.15, stag: 1, hulk: 1.1, scorpion: 1, spider: 1.1, mortar: 1, choir: 0.8 }; // how far round them they block, at scale 1
const UPRIGHT = new Set(['husk', 'reaver']); // tall ones lean only a little with the slope
export const MAX_DYN_MOBS = 24;

// a step of an enemy's: those on foot keep out of the sea, and go round cliffs and outcrops
export function walkTo(m, x, z) {
  if (m.hoverY > 0) { m.x = x; m.z = z; return; }
  if (landH(x, z) <= 0.2) return;
  const [cx, cz] = upCliff(m.x, m.z, x, z); [m.x, m.z] = roundRocks(m.x, m.z, cx, cz, m);
}

export function createCombatAI({ device, queue, BU, player, playSfx, onDamageFlash, buildings = () => [], onBatter = () => {}, onPet = () => {}, gates = () => () => false }) { // gates(city): which of its bars are up
  const dynMobs = [];
  const enemyBolts = [];
  const bodies = []; // of those killed a moment ago (bodies.js)
  let dynMobSeq = 1;
  const hit = (amount, type, what) => player.takeDamage(amount, (n) => `${what} (-${n} HP ${DMG_TYPE_META[type].icon})`, type);
  const dynMobBufs = Object.fromEntries(DYN_MOB_KEYS.map((k) => [
    k,
    { n: 0, buf: device.createBuffer({ size: MAX_DYN_MOBS * 48, usage: BU.VERTEX | BU.COPY_DST }), data: new Float32Array(MAX_DYN_MOBS * 12) },
  ]));

  // a step that walls and doors stand in the way of: m.stopped is what stopped it
  function go(m, x, z) {
    const ox = m.x, oz = m.z; if (m.still) return; walkTo(m, x, z); m.stopped = null;
    const c = cityAt(ox, oz, 2); if (c) cityStep(c, m, ox, oz, min(0.75, m.r * 0.7), gates(c));
    const list = buildings(); if (list.length) [m.x, m.z, m.stopped] = stopAt(list, ox, m.y, oz, m.x, m.z, min(0.8, m.r * 0.7));
  }
  // the walls of a capital: nobody sees, strikes or shoots through them, nor beats them down
  const barred = (ax, ay, az, bx, by, bz) => { const c = cityAt(ax, az, 2) || cityAt(bx, bz, 2); return !!c && cityBars(c, ax, ay, az, bx, by, bz, gates(c)); };
  const bash = (m, b) => { onBatter(b, m.dmg * (m.role === 'brute' || m.special ? SIEGE : 1), m.atk, m.name); playSfx('build', 1.6, [m.x, m.y + 1, m.z]); m.atkT = m.cd; m.swingT = m.swingDur = 0.42; };
  const shelter = (m, px, py, pz) => { const list = buildings(); return list.length ? between(list, m.x, m.y + 1.2, m.z, px, py - 0.3, pz) : null; };

  function spawnDynMob(mobId, x, z, ring = 1, spawnerId = null, forceStars = -1) {
    const def = MOB_DEFS[mobId];
    if (!def || dynMobs.length >= 28) return null;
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
      h: (['golem', 'brute', 'briar', 'siege', 'strider', 'loader', 'dragon', 'wyvern', 'chimera', 'colossus', 'archon', 'gatekeeper', 'elder', 'husk', 'reaver', 'heliarch', 'wraith', 'gatelord', 'hollow'].includes(def.mesh) ? 2.4 : 1.5) * st.scale,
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

  function tick({ shaded = () => false, dt: time, tNow, px, py, pz, vx, vz, canAggro, ciP, cjP, chunks, ckey, dark = true, lit = false, lures = [] }) {
    // 1) Spawner wave ticks & Solitary Roamer activation in nearby chunks
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ch = chunks.get(ckey(ciP + di, cjP + dj));
      if (!ch) continue;
      if (ch.solitarySpawns) {
        for (const ss of ch.solitarySpawns) {
          if (ss.spawned || (MOB_DEFS[ss.mobId]?.nocturnal && !dark)) continue;
          if (hypot(ss.x - px, ss.z - pz) < 68 && dynMobs.length < 28) {
            ss.spawned = true;
            const m = spawnDynMob(ss.mobId, ss.x, ss.z, ss.ring || 1, ss.id);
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
        nd.spawnTimer = (nd.spawnTimer ?? 4) - time;
        if (nd.spawnTimer <= 0) {
          const sdef = SPAWNER_DEFS[nd.spawnerKind] || SPAWNER_DEFS[0];
          let aliveCnt = 0;
          for (const m of dynMobs) if (!m.dead && m.spawnerId === nd.id) aliveCnt++;
          if (aliveCnt < sdef.maxActive && dynMobs.length < 28) {
            const out = nestlings(sdef, nd.ring || 1), subId = out[floor(Math.random() * out.length)];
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

    // 2) Update all living dynamic mobs & pack GPU instance buffers
    for (const k of DYN_MOB_KEYS) dynMobBufs[k].n = 0;
    for (let i = dynMobs.length - 1; i >= 0; i--) {
      const m = dynMobs[i];
      if (m.dead) {
        dynMobs.splice(i, 1); if (m.hp <= 0) { bodies.push(layBody(m, MOB_DEFS[m.mobId]?.fam)); if (bodies.length > MAX_BODIES) bodies.shift(); } // those with life left have only gone away
        continue;
      }
      if (m.stun > 0) { m.stun = max(0, m.stun - time); m.atkT = max(m.atkT, 0.3); m.rangedCd = max(m.rangedCd || 0, 0.3); }
      const dt = m.stun > 0 ? 0 : time * paceOf(m); // for one chilled or shocked, time goes slowly
      const dxP = px - m.x, dzP = pz - m.z;
      const dP = hypot(dxP, dzP);
      if (dP > 125) { if (m.nest) m.nest.spawned = false; m.left = true; dynMobs.splice(i, 1); continue; }
      if (canAggro && !m.aggro && dP < m.aggroR && !barred(m.x, m.y + 1.4, m.z, px, py, pz)) m.aggro = true;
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
          hit(m.dmg, m.atk, `${m.name} swept down on you!`);
          onDamageFlash(1.0); playSfx('hurt');
        }
      } else if (quarry(m, m.x, m.z, dt, 7)) { // turned on the animal that bit it (pets.js)
        const ex = m.foe.x - m.x, ez = m.foe.z - m.z, d = hypot(ex, ez) || 1; m.yaw = atan2(ex, ez);
        if (d > 1.6) go(m, m.x + ex / d * m.speed * dt, m.z + ez / d * m.speed * dt);
        if (m.atkT <= 0 && d < 2.8) { onPet(m.foe, m.dmg, m); m.atkT = m.cd; m.swingT = m.swingDur = 0.42; }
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
            mat: m.mat === 17 ? 17 : 20,
          });
          m.swingT = m.swingDur = 0.32;
        };
        if ((m.special === 'regen' || m.special === 'regen5') && m.hp < m.maxHp && !has(m, 'poison')) {
          m.hp = min(m.maxHp, m.hp + (m.special === 'regen5' ? 18 : 10) * dt);
        }
        if (m.role === 'healer') {
          let hurt = null, lowPct = 0.85;
          for (const ally of dynMobs) {
            if (ally.dead || ally === m) continue;
            if (ally.hp / ally.maxHp < lowPct && hypot(ally.x - m.x, ally.z - m.z) < 18) {
              lowPct = ally.hp / ally.maxHp; hurt = ally;
            }
          }
          const radMove = dP > 15 ? 0.85 : dP < 8 ? -0.65 : 0.0;
          go(m, m.x + (nx * radMove + tx * 0.65) * m.speed * dt, m.z + (nz * radMove + tz * 0.65) * m.speed * dt);
          if (hurt && m.atkT <= 0) {
            for (const a of m.special === 'aura' ? dynMobs.filter((q) => !q.dead && hypot(q.x - m.x, q.z - m.z) < 14) : [hurt]) a.hp = min(a.maxHp, a.hp + round(min(a.maxHp, 700) * (m.special === 'aura' ? 0.14 : 0.22)));
            m.atkT = m.cd;
          } else if (m.atkT <= 0 && dP <= m.atkRange) {
            fireBolt(21, 0.9);
            m.atkT = m.cd;
          }
        } else if (m.role === 'ranged') {
          const radMove = dP > m.atkRange * 0.85 ? 0.9 : dP < 7.5 ? -0.75 : 0.0;
          const nxP = m.x + (nx * radMove + tx * 0.72) * m.speed * dt;
          const nzP = m.z + (nz * radMove + tz * 0.72) * m.speed * dt;
          go(m, nxP, nzP);
          if (dP <= m.atkRange && m.atkT <= 0) {
            if (m.special === 'tribeam5') {
              for (const ang of [-0.22, -0.11, 0, 0.11, 0.22]) fireBolt(28, 0.72, ang);
            } else if (m.special === 'tribeam') {
              fireBolt(26, 0.72, -0.11); fireBolt(26, 0.85, 0); fireBolt(26, 0.72, 0.11);
            } else {
              fireBolt(23, 1.0);
            }
            m.atkT = m.cd;
          }
        } else {
          if (dP > 7.5 && dP < 24 && m.sprintCd <= 0) {
            m.sprintT = 1.45;
            m.sprintCd = 5.0 + Math.random() * 3.0;
          }
          if (m.hoverY === 0 && m.jumpY <= 0 && dP > 5.0 && dP < 13.5 && m.jumpCd <= 0) {
            m.jumpVy = m.role === 'melee' ? 7.0 : 5.8;
            m.jumpCd = 5.5 + Math.random() * 3.5;
          }
          if (dP >= 9.0 && dP <= 32.0 && m.rangedCd <= 0 && m.special !== 'shield' && m.special !== 'rises' && m.special !== 'shade' && m.special !== 'burrows' && m.mobId !== 'hollow_elder') {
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
          if (dP > m.atkRange * 0.82) {
            const spdMul = (m.jumpY > 0 ? 1.75 : 1.0) * (m.sprintT > 0 ? 1.62 : 1.0);
            const flankW = (dP > 3.2 && dP < 15.0 && m.jumpY <= 0) ? 0.48 : 0.10;
            const mx = nx + tx * flankW, mz = nz + tz * flankW;
            const mLen = max(0.01, hypot(mx, mz));
            const nxP = m.x + (mx / mLen) * m.speed * spdMul * dt;
            const nzP = m.z + (mz / mLen) * m.speed * spdMul * dt;
            go(m, nxP, nzP);
            if (m.stopped && m.atkT <= 0) bash(m, m.stopped);
          } else if (m.atkT <= 0) {
            const wall = shelter(m, px, py, pz), shut = !wall && barred(m.x, m.y + 1.2, m.z, px, py - 0.3, pz);
            if (wall) bash(m, wall);
            else if (!shut) {
              if (m.special === 'slam') hit(round(m.dmg * 1.25), m.atk, `💥 ${m.name} ground-slam!`);
              else hit(m.dmg, m.atk, `${m.name} struck you!`);
              onDamageFlash(1.0); playSfx('hit');
            }
            m.atkT = m.cd;
            if (!shut) m.swingT = m.swingDur = 0.42;
          }
        }
      }
      if (m.raid && !m.aggro && !(m.foeT > 0) && m.role !== 'swoop') { // raids.js: at the nearest of the walls
        if ((m.seekT = (m.seekT || 0) - dt) <= 0 || !buildings().includes(m.prey)) { m.seekT = 2; m.prey = target(buildings(), m.raid, m.x, m.z); }
        const b = m.prey, ex = b ? b.x - m.x : 0, ez = b ? b.z - m.z : 0, d = hypot(ex, ez) || 1;
        if (b) {
          m.yaw = atan2(ex, ez); m.stopped = null;
          if (d > 1.3) go(m, m.x + ex / d * m.speed * dt, m.z + ez / d * m.speed * dt);
          if (m.atkT <= 0 && (m.stopped || d < 2.4)) bash(m, m.stopped || b);
        }
      }
      if (m.special === 'shield') m.guard = shieldOf(m.yaw, px - m.x, pz - m.z, m.swingT > 0);
      const moved = hypot(m.x - oxM, m.z - ozM) > 0.005;
      if (m.role !== 'swoop') m.y = (m.base ?? landH(m.x, m.z)) + m.hoverY + (m.jumpY || 0) + (m.hoverY > 0 ? sin(tNow * 2.6 + i) * 0.18 : 0);
      if (m.exposed > 0) m.exposed = max(0, m.exposed - time);
      m.hidden = m.special === 'veil' ? !unveiled(m, tNow, time) : m.special === 'shade' ? shaded(m, tNow) : !!m.under;
      const bSlot = dynMobBufs[m.mesh];
      if (!m.hidden && bSlot && bSlot.n < MAX_DYN_MOBS) {
        const o = bSlot.n * 12;
        let q = qAxis(0, 1, 0, m.yaw);
        if (m.role === 'swoop') q = qMul(q, qMul(qAxis(0, 0, 1, m.bank), qAxis(1, 0, 0, m.tilt)));
        else if (m.creature && !m.hoverY) { const e = 0.8 * m.scale, k = UPRIGHT.has(m.mesh) ? 0.35 : 1, gx = (landH(m.x + e, m.z) - landH(m.x - e, m.z)) / (2 * e) * k, gz = (landH(m.x, m.z + e) - landH(m.x, m.z - e)) / (2 * e) * k, l = hypot(gx, 1, gz); q = qMul(qFromY(-gx / l, 1 / l, -gz / l), q); } // stands along the slope
        const animCode = m.role === 'swoop' ? -2 - m.pose : (m.swingT || 0) > 0 ? -4 - min(0.98, 1 - m.swingT / (m.swingDur || 0.42)) : (moved ? -3.0 : -2.0);
        bSlot.data[o] = m.x; bSlot.data[o + 1] = m.y; bSlot.data[o + 2] = m.z; bSlot.data[o + 3] = m.scale;
        bSlot.data[o + 4] = q[0]; bSlot.data[o + 5] = q[1]; bSlot.data[o + 6] = q[2]; bSlot.data[o + 7] = q[3];
        bSlot.data[o + 8] = m.creature ? 28 : m.mat; bSlot.data[o + 9] = m.creature ? m.cseed : m.seed; bSlot.data[o + 10] = m.mat === 21 || m.creature ? m.scale : 1; bSlot.data[o + 11] = animCode;
        bSlot.n++;
      }
    }
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i], { m } = b, at = stepBody(b, time, m.base === undefined ? landH : () => m.base), slot = dynMobBufs[m.mesh];
      if (!at) { bodies.splice(i, 1); continue; }
      b.at = at; if (!slot || slot.n >= MAX_DYN_MOBS) continue;
      slot.data.set([at.x, at.y, at.z, m.scale, ...at.q, m.creature ? 28 : m.mat, m.creature ? m.cseed : m.seed, m.mat === 21 || m.creature ? m.scale : 1, at.code], slot.n++ * 12);
    }
    for (const k of DYN_MOB_KEYS) {
      if (dynMobBufs[k].n > 0) queue.writeBuffer(dynMobBufs[k].buf, 0, dynMobBufs[k].data.subarray(0, dynMobBufs[k].n * 12));
    }

    // 3) Advance visible enemy projectiles
    for (let i = enemyBolts.length - 1; i >= 0; i--) {
      const eb = enemyBolts[i];
      const x0 = eb.x, y0 = eb.y, z0 = eb.z, list = buildings();
      eb.x += eb.vx * time; eb.y += eb.vy * time; eb.z += eb.vz * time; eb.life -= time;
      const wall = list.length ? between(list, x0, y0, z0, eb.x, eb.y, eb.z) : null;
      if (wall) { onBatter(wall, eb.dmg, eb.dmgType, eb.src); enemyBolts.splice(i, 1); continue; }
      if (hypot(eb.x - px, eb.z - pz) < 1.15 && abs(eb.y - py) < 1.35) {
        if (canAggro) {
          hit(eb.dmg, eb.dmgType, `Hit by ${eb.src || 'enemy bolt'}!`);
          onDamageFlash(0.85);
          playSfx('hit');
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
    bodies,
    dynMobBufs,
    spawnDynMob,
    spawnDevSpawner,
    alertSpawnerPack,
    tick,
  };
}
