// ============================================================================
// Taking a capital, ward by ward: who still holds it, what may be opened, what has been won. Pure; main.js acts on what it says
// ============================================================================
import { abs, atan2, cos, hypot, max, min, sin } from '../engine/math.js';

const WAKE = 72; // metres from which a guard stands to its post

// kept in the save, per people: down: guards beaten; won: wards taken; open: gates raised or broken; done: furnaces put out, breakers thrown; hurt: what each gate has taken; turns: how the mirrors stand (beams.js)
export const freshWar = () => ({ down: [], won: [], open: [], done: [], hurt: {}, turns: {} });
export function readWars(data) {
  const out = {}, ids = (l) => (Array.isArray(l) ? [...new Set(l.filter((v) => typeof v === 'string'))] : []);
  for (const [k, v] of Object.entries(data && typeof data === 'object' ? data : {})) if (['north', 'south', 'east', 'west'].includes(k) && v && typeof v === 'object') out[k] = { down: ids(v.down), won: ids(v.won), open: ids(v.open), done: ids(v.done), hurt: Object.fromEntries(Object.entries(v.hurt || {}).filter(([, n]) => Number.isFinite(n))), turns: Object.fromEntries(Object.entries(v.turns || {}).filter(([, n]) => [0, 1, 2, 3].includes(n))) };
  return out;
}
export const wardOf = (city, id) => city.wards.find((w) => w.id === id);
export const holds = (war, ward) => ward.guard.filter((g) => !war.down.includes(g.id));
export const undone = (war, ward) => (ward.jobs || []).filter((j) => !war.done.includes(j));
export const isOpen = (city, war, id) => war.open.includes(id) || city.wards.some((w) => w.opens === id && war.won.includes(w.id)) || lit(city.gates[id], war);
// a gate that opens by itself: its keepers have lost their wards, and light has reached its eye
const lit = (G, war) => !!(G && (G.needs || G.by)) && (G.needs || []).every((w) => war.won.includes(w)) && (!G.by || war.done.includes(G.by));

// each frame, near a city: posts: Map of guard id to the creature that is it, or to { until } while it is built again. spawn(guard) gives the creature or null.
// Returns the guards that have fallen for good since. A ward that remakes its own does so until its jobs are done
// up: how high over the streets you are: storeys keep to themselves
export function standGuard(city, war, posts, x, z, spawn, now = 0, up = 0) {
  const [near, gone] = city.delved ? [8, 12] : [24, 34]; // the halls under the west lie closer over one another
  const fell = [], drop = (g) => { posts.delete(g.id); if (!war.down.includes(g.id)) { war.down.push(g.id); fell.push(g); } };
  for (const w of city.wards) {
    if (war.won.includes(w.id)) continue;
    const left = undone(war, w).length, veil = w.veils && left ? 1 - (1 - w.veils) * left / w.jobs.length : 1;
    for (const g of w.guard) {
      const m = posts.get(g.id);
      if (m?.until !== undefined) { if (!left) drop(g); else if (now >= m.until) posts.delete(g.id); continue; }
      if (m) {
        m.veil = veil; if (abs(up - (w.up || 0)) > gone) { posts.delete(g.id); if (m.hp > 0) { m.dead = true; continue; } drop(g); continue; }
        if (m.dead || m.left) { if (m.hp > 0) posts.delete(g.id); else if (w.remakes && left) posts.set(g.id, { until: now + w.remakes * (war.slow || 1) }); else drop(g); }
        continue;
      }
      if (war.down.includes(g.id) || hypot(city.x + g.u - x, city.z + g.v - z) > WAKE || abs(up - (w.up || 0)) > near) continue;
      const n = spawn(g, w); if (n) { n.veil = veil; posts.set(g.id, n); }
    }
  }
  return fell;
}
// using the desk of a ward: { won }, or { left: how many still hold it }, or { had }
export function takeWard(city, war, deskId) {
  const w = city.wards.find((q) => q.desk === deskId); if (!w) return null;
  if (war.won.includes(w.id)) return { ward: w, had: true };
  const left = holds(war, w).length; if (left) return { ward: w, left };
  war.won.push(w.id); return { ward: w, won: true };
}
// a blow at a gate: { broke } once it gives way, or { left }; null if it cannot be beaten down
export function batterGate(city, war, id, dmg) {
  const G = city.gates[id]; if (!G?.hp || isOpen(city, war, id)) return null;
  war.hurt[id] = (war.hurt[id] || 0) + dmg; const left = G.hp - war.hurt[id];
  if (left > 0) return { left }; delete war.hurt[id]; war.open.push(id); return { broke: true };
}
// What the loss of its outposts does to a capital: a step for every three taken. Its master does not change
export const STEP_OF = 3, STEPS = ['', 'Their charts show how its wards lie', 'Its works rebuild fallen guards half as fast', 'A quarter of its ordinary guards have gone', 'Its outer gate stands open'];
export const stepOf = (taken) => min(4, Math.floor(taken / STEP_OF));
// those who leave: every fourth of the guards that have no name, no rank and no gun to serve, but none who stand with its master
export const leavers = (city) => city.wards.filter((w) => w.id !== city.prize.last).flatMap((w) => w.guard.filter((g) => !g.name && !g.stars && !g.still)).filter((_, i) => i % 4 === 1).map((g) => g.id);
// may be done again and again: true if it changed anything that is kept
export function weaken(city, war, step) {
  war.slow = step > 1 ? 2 : 1; let did = false; const add = (l, id) => { if (!l.includes(id)) { l.push(id); did = true; } };
  if (step > 2) for (const id of leavers(city)) add(war.down, id);
  if (step > 3 && city.gates.gate && !isOpen(city, war, 'gate')) { delete war.hurt.gate; add(war.open, 'gate'); }
  return did;
}
// What a ward gives up: the one rare thing, raw goods, and what its people took from other lands, which their greatest machine is built of (buildings.js). The rest of the way out has to be made
export const SPOILS = { gate: { prism_panel: 3, obsidian_slab: 4, steel_plate: 4 }, foundry: { ore_tungsten: 6, coal: 12 }, reactor: { uranium_rod: 1, copper_wire: 8 }, silo: { launch_core: 1, mech_frame: 1 },
  court: { plank: 4, steel_sheet: 4, silicon: 6 }, hall: { optic_chip: 3, glass: 6 }, garden: { glass: 6, mana_core: 1 }, observatory: { optic_chip: 2, silicon: 6 }, summit: { star_lens: 1, mana_core: 1 },
  field: { steel_sheet: 4, prism_panel: 2 }, crypt: { obsidian: 4, mana_core: 1 }, deep: { void_heart: 2, mana_shard: 8 }, tombs: { steel_plate: 2, mana_core: 1 }, vault: { gate_keystone: 1, void_salt: 6 },
  market: { steel_sheet: 4, obsidian_slab: 4 }, weavers: { worldroot_bough: 4, resin: 4 }, choir: { spirit_dew: 6, mana_core: 1 }, nursery: { root_heart: 1, spirit_dew: 4 }, heart: { world_seed: 1, mana_core: 1 } };
export const FEED = { optic_chip: 2, copper_wire: 6 }; // what will light an eye without any light


// ---------------------------------------------------------------- the Marshal: twice, as he weakens, he locks his armour and calls his troopers. Steam from a vent he stands by strips it off him
export const VENT = { reach: 8.5, rest: 14, stun: 5 };
const LOCKS = [0.67, 0.34];
// m: the Marshal. Returns 'lock' when he does so (call his troopers), or null
export function stepMarshal(m, dt) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt);
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; m.guard = 0.06; return 'lock'; }
  m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return null;
}
// a vent opened at x, z: true if it caught him with his armour locked
export function scald(m, x, z) {
  if (!m || m.dead || hypot(m.x - x, m.z - z) > VENT.reach) return false;
  const was = !!m.locked; m.locked = false; m.stun = VENT.stun; m.bared = VENT.stun + 2; m.guard = 1.5; return was;
}

// ---------------------------------------------------------------- the Heliarch: twice he hides behind a halo among three images of himself. A sun-glass turned on him burns it off
export const SUN = { rest: 7, reach: 62, width: 1.7, stun: 5, lasts: 0.9 };
export function stepHeliarch(m, dt) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt);
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; m.guard = 0.06; return 'split'; }
  m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return null;
}
// the sun thrown from x, z along dx, dz: those of the list it strikes
export const sunStrikes = (list, x, z, dx, dz) => { const l = hypot(dx, dz) || 1; return list.filter((m) => { const s = ((m.x - x) * dx + (m.z - z) * dz) / l; return !m.dead && s > 0 && s < SUN.reach && hypot(m.x - x - dx / l * s, m.z - z - dz / l * s) < SUN.width + (m.r || 0) * 0.5; }); };
export function sear(m) { const was = !!m.locked; m.locked = false; m.stun = SUN.stun; m.bared = SUN.stun + 2; m.guard = 1.5; return was; }
// a drone that bends light is seen only as it fires, when it has just been hit, in a beam, and in a glimmer now and then
export function unveiled(m, t, dt) {
  if (m.hp < (m.seenHp ?? m.hp) || m.swingT > 0 || m.stun > 0) m.shown = 1.6; m.seenHp = m.hp; m.shown = max(0, (m.shown || 0) - dt);
  return m.shown > 0 || (t * 0.7 + (m.cseed || 0) * 97) % 1 < 0.09;
}

// ---------------------------------------------------------------- the doors of Gravendeep: each asks after a dead lord, whose name is on one of four stones not far off. The ring beside it is turned to a name you have read, and the mouth is told it
export const LORDS = {
  barrow: { asks: 'Who counted the stars, and lost the count?', answer: 2, lords: [
    ['Orsolvane', 'He drained the Long Fen in one summer, and was drowned in a cup.'], ['Maredith the Lame', 'She walked to the sea and back to win a wager, and never said with whom.'],
    ['Ysgard Vaun', 'Forty years he numbered the lights of heaven. A moth put out his candle, and he began again.'], ['Little Corvane', 'King for nine days. On eight of them it rained.']] },
  names: { asks: 'Who was buried with the wrong crown?', answer: 1, lords: [
    ['Hesper Aldane', 'She bound seven demons, and freed the eighth for pity.'], ['Tolm the Second', 'His brother came late to the funeral, and bareheaded, and would not say why.'],
    ['Quillon Dray', 'He built this hall and forgot to leave himself a place in it. He stands in the wall.'], ['Ansa Morwen', 'Her crown was melted down for a bell. It has never been rung.']] },
  tombs: { asks: 'Whose shadow is still at work?', answer: 3, lords: [
    ['Bram Ossery', 'He asked for no lamp at his grave, and has had none.'], ['Queen Ilvane', 'She sleeps on her sword. Do not turn her.'],
    ['Dorn the Patient', 'He waited for the tide to turn back. It did, the morning after.'], ['Sable Wen', 'Mason. The scaffold fell at noon. At dusk, they say, the hammer went on.']] },
};
export const MISCALLED = 8; // seconds a door is silent after a wrong name
export const stoneOf = (door, k) => `${door}-lord${k}`;
export const known = (war, door) => LORDS[door].lords.map((_, k) => k).filter((k) => war.done.includes(stoneOf(door, k)));
// the name a ring stands at: null while you have read none
export function ringAt(war, door) { const l = known(war, door), at = war.turns[`${door}-ring`]; return !l.length ? null : l.includes(at) ? at : l[0]; }
export function turnRing(war, door) { const l = known(war, door); if (!l.length) return null; const k = l[(l.indexOf(ringAt(war, door)) + 1) % l.length]; war.turns[`${door}-ring`] = k; return k; }
// saying it to the mouth: 'open', 'wrong', or null if there is nothing to say
export function speakName(war, door) { const k = ringAt(war, door); if (k === null) return null; if (k !== LORDS[door].answer) return 'wrong'; if (!war.done.includes(`said-${door}`)) war.done.push(`said-${door}`); return 'open'; }

// ---------------------------------------------------------------- the dark under the west. Lamps hold it back; a flame in the hand does so a little way
export const LAMPS = { soullamp: 13, greatlamp: 34, brazier: 21 }, FLAME = 6.5, DARK = { grace: 5, every: 2, dmg: 6 };
// what hands out light: the lamps [{ x, y, z, reach }]
export const inLamp = (lamps, x, y, z, pad = 0) => lamps.some((l) => abs(l.y - y) < 8 && hypot(l.x - x, l.z - z) < l.reach + pad);
// a wraith is hardly there in the dark: seen as a glimmer, and little hurt. A flame near by shows it, and a lamp makes it as solid as you are
export function shroud(m, lit, flame, t) { m.guard = lit ? 1.25 : flame ? 0.7 : 0.25; m.shown = lit || flame || m.swingT > 0 || (t * 0.6 + (m.cseed || 0) * 83) % 1 < 0.22; return !m.shown; }
// the dead that guard it get up again once, unless they are struck down in lamplight, or by fire or what is holy
export function getsUp(m, lit, type) { if (m.special !== 'rises' || m.risen || lit || type === 'fire' || type === 'holy') return false; m.risen = true; m.hp = m.maxHp * 0.5; m.stun = 2.6; m.fx = {}; return true; }

// ---------------------------------------------------------------- the last Gatekeeper: twice he puts out the braziers and draws the dark about him. With three of the four alight again he has nowhere to stand
export const KEEPER = { needs: 3, stun: 5 };
export function stepKeeper(m, dt, alight) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt); let did = null;
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; did = 'dark'; } else if (m.locked && alight >= KEEPER.needs) { m.locked = false; m.stun = KEEPER.stun; m.bared = KEEPER.stun + 2; did = 'bared'; }
  m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return did;
}

// ---------------------------------------------------------------- the blight on Elderbough. Living water keeps its virtue a minute out of the spring, and less with each blow you take. A tree that is healed heals who stands under it
export const WATER = { lasts: 60, spills: 6, dew: 3 }, HEALED = { reach: 26, hp: 4 }, KNOT = 420, CORD = 260;
export const BURNS_ROOT = { slash: 1.5, fire: 2, acid: 1.5, dark: 1.2, blunt: 0.8, ballistic: 0.7, pierce: 0.5, holy: 1.2, poison: 0.3, bleed: 0.8 };
// a blow at a knot: { cut } once it is through, or { left }; null if there is nothing to cut
export function cutKnot(war, id, dmg) { if (war.done.includes(id)) return null; war.hurt[id] = (war.hurt[id] || 0) + dmg; const left = KNOT - war.hurt[id]; if (left > 0) return { left }; delete war.hurt[id]; war.done.push(id); return { cut: true }; }
// the choir: whoever fights near a singer is held up by the song. A blow stops its breath for a while, and near a healed tree nobody hears it. calm(m): is it near one?
export const SONG = { reach: 14, hush: 4, keeps: 0.35 };
export function chorus(list, dt, calm) {
  const on = list.filter((m) => { if (m.special !== 'sings' || m.dead) return false; if (m.hp < (m.heardHp ?? m.hp)) m.hushT = SONG.hush; m.heardHp = m.hp; m.hushT = max(0, (m.hushT || 0) - dt); return !m.hushT && !(m.stun > 0) && m.aggro && !calm(m); });
  for (const m of list) if (!m.dead && m.special !== 'burrows' && m.special !== 'sings' && m.mobId !== 'hollow_elder') { m.sung = on.some((s) => hypot(s.x - m.x, s.z - m.z) < SONG.reach); m.guard = m.sung ? SONG.keeps : 1; }
  return on;
}
// a strangler goes under the ground and comes up at your feet. Fire, a blow that stuns, and the ground about a healed tree keep it up. d: how far off you are. 'grabs' as it comes up, 'under' as it goes down
export const ROOTS = { grab: 2.6, up: 6, holds: 1.5 };
export function burrow(m, d, dt, calm) {
  const kept = calm || m.fx?.burn || m.fx?.fire || m.stun > 0; m.upT = max(0, (m.upT || 0) - dt); let did = null;
  if (m.under) { if (kept) { m.under = false; m.upT = ROOTS.up; } else if (d < ROOTS.grab && m.aggro) { m.under = false; m.upT = ROOTS.up; m.atkT = 1.1; did = 'grabs'; } else m.atkT = max(m.atkT || 0, 0.3); } else if (!m.upT && !kept && d > 3.4) { m.under = true; did = 'under'; }
  m.guard = m.under ? 0.1 : 1; return did;
}
// the Hollow Elder: twice it takes root, and the four cords it drinks through grow back; it mends until three of them are cut. grown: how many there are
export const ELDER = { left: 1, stun: 5, mends: 0.008 };
export function stepElder(m, dt, grown) {
  m.locks ??= 0; if (m.bared > 0) m.bared = max(0, m.bared - dt); let did = null;
  if (!m.locked && m.locks < LOCKS.length && m.hp > 0 && m.hp <= m.maxHp * LOCKS[m.locks]) { m.locks++; m.locked = true; m.bared = 0; did = 'roots'; } else if (m.locked && grown <= ELDER.left) { m.locked = false; m.stun = ELDER.stun; m.bared = ELDER.stun + 2; did = 'torn'; }
  if (m.locked) m.hp = min(m.maxHp * (LOCKS[m.locks - 1] + 0.12), m.hp + m.maxHp * ELDER.mends * dt); m.guard = m.locked ? 0.06 : m.bared > 0 ? 1.5 : 1; return did;
}

// ---------------------------------------------------------------- a trooper behind its shield: it turns slowly, and lays itself open as it strikes
export const SHIELD = { turn: 1.5, arc: 1.05, keeps: 0.18 };
export function turnTo(yaw, to, most) { const d = atan2(sin(to - yaw), cos(to - yaw)); return yaw + max(-most, min(most, d)); }
export const shieldOf = (yaw, dx, dz, swinging) => (!swinging && cos(atan2(dx, dz) - yaw) > cos(SHIELD.arc) ? SHIELD.keeps : 1); // dx, dz: from it to who strikes
