// ============================================================================
// chunk-independent factory automation, power grid & conveyor belt simulation
// ============================================================================
import { atan2, cos, floor, hypot, max, min, sin } from '../engine/math.js';
import { biomeAt } from '../world/terrain.js';
import { waterAt } from '../world/water.js';
import { computePowerLinks, findNearestPort } from './buildings.js';

export const POWER_GEN = { generator: 40, fission: 220, solar: 85 };
// How much of its rated power a wind generator or a solar array gives in this weather. Both average 1 over time
// (the divisors are the averages of the curves over the natural weather), so calm or grey spells are paid back.
export const windYield = (str) => (0.35 + 1.3 * str * str) / 0.891;
export const skyYield = (w) => (1 - min(0.8, w.cover * (0.25 + 0.6 * w.dark) + 0.15 * w.mid)) / 0.733;
export const POWER_USE = { trip_hammer: 14, rolling_mill: 30, prism_saw: 24, fission_press: 60, laser_cutter: 45, miner: 10, smelter: 12, assembler: 15, turret: 20, drone_hub: 25 };

export const MACHINE_RECIPES = {
  miner: [
    { id: 'm_stone', name: 'Extract Stone', in: {}, out: { stone: 1 }, time: 2.8 },
    { id: 'm_coal', name: 'Extract Coal', in: {}, out: { coal: 1 }, time: 2.8 },
    { id: 'm_copper', name: 'Extract Copper Ore', in: {}, out: { ore_copper: 1 }, time: 3.2 },
    { id: 'm_mana', name: 'Extract Mana Shard', in: {}, out: { mana_shard: 1 }, time: 4.0 },
  ],
  smelter: [
    { id: 's_copper', name: 'Smelt Copper Ingot', in: { ore_copper: 1 }, out: { copper_ingot: 1 }, time: 3.0 },
    { id: 's_brick', name: 'Fire Stone Brick', in: { stone: 2 }, out: { stone_brick: 1 }, time: 3.0 },
    { id: 's_meat', name: 'Roast Meat', in: { raw_meat: 1 }, out: { cooked_meat: 1 }, time: 2.4 },
  ],
  shaving_horse: [
    { id: 'h_board', name: 'Split Boards', in: { wood: 1 }, out: { board: 2 }, time: 3.0 },
    { id: 'h_cure', name: 'Cure Ironwood in Venom', in: { ironwood_log: 1, resin: 3, ess_venom: 1 }, out: { cured_timber: 1 }, time: 20.0 },
  ],
  trip_hammer: [
    { id: 't_fit', name: 'Beat Iron Fittings', in: { ore_iron: 1, coal: 1 }, out: { iron_fitting: 2 }, time: 4.0 },
    { id: 't_steel', name: 'Forge Steel (Coal)', in: { ore_iron: 3, coal: 3 }, out: { steel_plate: 1 }, time: 9.0 },
    { id: 't_steel_ch', name: 'Forge Steel (Charcoal)', in: { ore_iron: 2, charcoal: 1 }, out: { steel_plate: 1 }, time: 5.0 },
    { id: 't_frost', name: 'Quench Steel in Frostroot', in: { steel_plate: 2, coal: 4, ess_frost: 1 }, out: { frost_steel: 1 }, time: 20.0 },
  ],
  sand_kiln: [
    { id: 'k_glass', name: 'Melt Glass (Wood)', in: { stone: 2, wood: 2 }, out: { glass: 1 }, time: 5.0 },
    { id: 'k_glass_ch', name: 'Melt Glass (Charcoal)', in: { stone: 2, charcoal: 1 }, out: { glass: 3 }, time: 4.0 },
    { id: 'k_silicon', name: 'Refine Silicon (Wood)', in: { stone: 3, wood: 2 }, out: { silicon: 1 }, time: 5.0 },
    { id: 'k_silicon_ch', name: 'Refine Silicon (Charcoal)', in: { stone: 3, charcoal: 1 }, out: { silicon: 3 }, time: 4.0 },
    { id: 'k_sun', name: 'Fuse Quartz in Cactus Balm', in: { glass: 3, silicon: 2, ess_balm: 1 }, out: { sun_quartz: 1 }, time: 20.0 },
  ],
  ash_retort: [
    { id: 'r_char', name: 'Bake Charcoal', in: { wood: 2 }, out: { charcoal: 2 }, time: 4.0 },
    { id: 'r_tar', name: 'Draw Off Tar', in: { wood: 3 }, out: { tar: 1, charcoal: 1 }, time: 5.0 },
    { id: 'r_acid', name: 'Distil Acid', in: { brimstone_crystal: 1, charcoal: 1 }, out: { acid: 2 }, time: 6.0 },
    { id: 'r_ember', name: 'Bind Obsidian with Ember', in: { obsidian: 2, void_salt: 2, ess_ember: 1 }, out: { ember_glass: 1 }, time: 20.0 },
  ],
  alembic: [ // over a small fire of its own: the wood is for that
    { id: 'd_spirit', name: 'Distil Clear Spirit', in: { berries: 4, wood: 1 }, out: { spirits: 2 }, time: 6.0 },
    { id: 'd_frost', name: 'Distil Frostroot', in: { frostroot: 3, wood: 1 }, out: { ess_frost: 1 }, time: 8.0 },
    { id: 'd_ember', name: 'Distil Ember Pepper', in: { ember_pepper: 3, wood: 1 }, out: { ess_ember: 1 }, time: 8.0 },
    { id: 'd_venom', name: 'Distil Glowcap', in: { glowcap: 3, wood: 1 }, out: { ess_venom: 1 }, time: 8.0 },
    { id: 'd_balm', name: 'Distil Prickly Pear', in: { prickly_pear: 3, wood: 1 }, out: { ess_balm: 1 }, time: 8.0 },
  ],
  sash_saw: [
    { id: 'w_plank', name: 'Saw Heartwood Planks', in: { ironwood_log: 1 }, out: { plank: 2 }, time: 4.0 },
    { id: 'w_board', name: 'Saw Boards', in: { wood: 1 }, out: { board: 4 }, time: 2.5 },
  ],
  rolling_mill: [
    { id: 'l_sheet', name: 'Roll Steel Sheet', in: { steel_plate: 1 }, out: { steel_sheet: 2 }, time: 3.0 },
    { id: 'l_steel', name: 'Roll Steel Plate', in: { ore_iron: 2, charcoal: 1 }, out: { steel_plate: 2 }, time: 4.0 },
    { id: 'l_wire', name: 'Draw Copper Wire', in: { copper_ingot: 1 }, out: { copper_wire: 3 }, time: 2.5 },
    { id: 'l_plank', name: 'Band-Saw Planks', in: { ironwood_log: 1 }, out: { plank: 1 }, time: 3.0 },
  ],
  prism_saw: [
    { id: 'p_panel', name: 'Cut Prism Panels', in: { glass: 2, silicon: 1 }, out: { prism_panel: 2 }, time: 4.0 },
    { id: 'p_chip', name: 'Cut Photonic Chips', in: { silicon: 2, copper_wire: 2, acid: 1 }, out: { optic_chip: 2 }, time: 4.5 },
    { id: 'p_chip_sun', name: 'Cut Photonic Chips (No Acid)', in: { silicon: 4, copper_wire: 4, sun_quartz: 1 }, out: { optic_chip: 2 }, time: 14.0 },
  ],
  wire_saw: [
    { id: 'c_slab', name: 'Cut Obsidian Slabs', in: { obsidian: 1 }, out: { obsidian_slab: 2 }, time: 4.0 },
    { id: 'c_brick', name: 'Cut Stone Bricks', in: { stone: 2 }, out: { stone_brick: 3 }, time: 2.5 },
  ],
  living_loom: [
    { id: 'v_lam', name: 'Weave Laminate', in: { worldroot_bough: 1, resin: 1 }, out: { laminate: 2 }, time: 5.0 },
    { id: 'v_lam_pl', name: 'Weave Laminate (Planks)', in: { plank: 3, resin: 2, spirit_dew: 1 }, out: { laminate: 1 }, time: 8.0 },
  ],
  fission_press: [
    { id: 'f_tung', name: 'Press Tungsten Plate', in: { ore_tungsten: 2, charcoal: 1 }, out: { tungsten_plate: 1 }, time: 5.0 },
    { id: 'f_rod', name: 'Press Fission Rods', in: { steel_plate: 1, coal: 2, acid: 1 }, out: { uranium_rod: 2 }, time: 6.0 },
    { id: 'f_tung_co', name: 'Press Tungsten Plate (Coal)', in: { ore_tungsten: 3, coal: 8 }, out: { tungsten_plate: 1 }, time: 14.0 },
    { id: 'f_rod_fr', name: 'Press Fission Rod (No Acid)', in: { frost_steel: 1, steel_plate: 1, coal: 6 }, out: { uranium_rod: 1 }, time: 16.0 },
  ],
  laser_cutter: [
    { id: 'e_lat', name: 'Cut Photonic Lattice', in: { prism_panel: 1, optic_chip: 1 }, out: { photonic_lattice: 2 }, time: 5.0 },
    { id: 'e_chip', name: 'Etch Photonic Chips', in: { silicon: 2, copper_wire: 1 }, out: { optic_chip: 2 }, time: 3.0 },
  ],
  void_crucible: [
    { id: 'u_alloy', name: 'Melt Void Alloy', in: { void_heart: 1, steel_plate: 2 }, out: { void_alloy: 3 }, time: 6.0 },
    { id: 'u_core', name: 'Condense Mana Core', in: { mana_shard: 2, void_salt: 1 }, out: { mana_core: 1 }, time: 3.5 },
    { id: 'u_alloy_em', name: 'Melt Void Alloy (No Steel)', in: { void_heart: 2, ember_glass: 2 }, out: { void_alloy: 2 }, time: 14.0 },
  ],
  assembler: [
    { id: 'a_wire', name: 'Draw Copper Wire', in: { copper_ingot: 1 }, out: { copper_wire: 2 }, time: 3.2 },
    { id: 'a_core', name: 'Assemble Mana Core', in: { mana_shard: 2, copper_wire: 2 }, out: { mana_core: 1 }, time: 4.5 },
    { id: 'a_frame', name: 'Build Mech Frame', in: { copper_ingot: 2, stone_brick: 2 }, out: { mech_frame: 1 }, time: 4.5 },
    { id: 'a_elixir', name: 'Brew Mana Elixir', in: { mana_shard: 2, berries: 2 }, out: { mana_elixir: 1 }, time: 3.5 },
  ],
};

// The tools of the four peoples, one each from every ring. part: what each is built around, which only that people's land holds (places.js).
// power: it wants electricity; water: it wants fresh water beside it. The rest are worked by hand or by their own fire
export const TOOLS = {
  shaving_horse: { civ: 'east', ring: 1, part: 'part_froe' },
  trip_hammer: { civ: 'north', ring: 1, part: 'part_cam', power: true },
  sand_kiln: { civ: 'south', ring: 1, part: 'part_lens' },
  ash_retort: { civ: 'west', ring: 1, part: 'part_coil' },
  sash_saw: { civ: 'east', ring: 2, part: 'part_gang', water: true },
  rolling_mill: { civ: 'north', ring: 2, part: 'part_roller', power: true },
  prism_saw: { civ: 'south', ring: 2, part: 'part_disc', power: true },
  wire_saw: { civ: 'west', ring: 2, part: 'part_wire' },
  living_loom: { civ: 'east', ring: 3, part: 'part_shuttle' },
  fission_press: { civ: 'north', ring: 3, part: 'part_ram', power: true },
  laser_cutter: { civ: 'south', ring: 3, part: 'part_emitter', power: true },
  void_crucible: { civ: 'west', ring: 3, part: 'part_ember' },
};
// whether a machine works without electricity
export const unwired = (type) => type === 'alembic' || (type in TOOLS && !TOOLS[type].power);
// is there a stream, pool or lake close enough to turn its wheel? Looked for once, where it stands
export const WHEEL_REACH = 8;
const wheels = new WeakMap();
export function atWater(b) {
  const w = wheels.get(b); if (w && w.x === b.x && w.z === b.z) return w.wet;
  let wet = false;
  for (let k = 0; k < 40 && !wet; k++) { const a = k * 2.39996, d = WHEEL_REACH * Math.sqrt(k / 39); wet = !!waterAt(b.x + cos(a) * d, b.z + sin(a) * d); }
  wheels.set(b, { x: b.x, z: b.z, wet });
  return wet;
}
export const partOf = (civ, ring) => Object.values(TOOLS).find((t) => t.civ === civ && t.ring === ring)?.part || null;

export function isMachineType(type) {
  return type in TOOLS || type === 'generator' || type === 'fission' || type === 'solar' || type === 'pole' || type === 'miner' || type === 'smelter' || type === 'assembler' || type === 'turret' || type === 'drone_hub' || type === 'storage' || type === 'splitter' || type === 'hub' || type === 'spire' || type === 'booster' || type === 'stardrive' || type === 'alembic' || type === 'plan_gate' || type === 'sanctuary' || type === 'planar_altar' || type === 'conveyor';
}

export function ensureMachineState(b) {
  if (!isMachineType(b.type)) return null;
  if (!b.state) {
    let defaultRec = null;
    if (b.type === 'miner') {
      const bio = biomeAt(b.x, b.z);
      defaultRec = bio.mystic > 0.45 ? 'm_mana' : bio.h > 11 ? 'm_copper' : 'm_stone';
    } else if (MACHINE_RECIPES[b.type]) {
      defaultRec = MACHINE_RECIPES[b.type][0].id;
    }
    b.state = {
      recipe: defaultRec,
      progress: 0,
      inBuf: {},
      outBuf: {},
      items: [], // conveyor moving items: { id, t }
    };
  }
  b.state.inBuf ||= {};
  b.state.outBuf ||= {};
  const list = MACHINE_RECIPES[b.type];
  if (list && b.state.recipe && !list.some((r) => r.id === b.state.recipe)) { // it was set to something this machine no longer makes: give back what was put in
    for (const id in b.state.inBuf) b.state.outBuf[id] = (b.state.outBuf[id] || 0) + b.state.inBuf[id];
    b.state.inBuf = {}; b.state.recipe = list[0].id; b.state.progress = 0;
  }
  b.state.items ||= [];
  return b.state;
}

export function getRecipe(b) {
  const list = MACHINE_RECIPES[b.type];
  if (!list) return null;
  const st = ensureMachineState(b);
  return list.find((r) => r.id === st.recipe) || list[0];
}

// set to make something else: what was put in and is no use for that comes out again
export function setRecipe(b, id) {
  const st = ensureMachineState(b), rec = MACHINE_RECIPES[b.type]?.find((r) => r.id === id); if (!rec) return;
  for (const k in st.inBuf) if (!rec.in[k]) { st.outBuf[k] = (st.outBuf[k] || 0) + st.inBuf[k]; delete st.inBuf[k]; }
  st.recipe = id; st.progress = 0;
}

export const STORAGE_CAP = 500;

// Take what a machine has ready, or what lies on a belt, as when something the next machine will not have holds up the rest.
// add(id, n) gives back how many did not fit, and those stay. Returns { id: how many were taken }
export function takeOut(st, add) {
  const got = {}, take = (id, n) => { const rem = add(id, n); if (n > rem) got[id] = (got[id] || 0) + n - rem; return rem; };
  for (const [id, n] of Object.entries(st.outBuf)) { if (n <= 0) continue; const rem = take(id, n); if (rem > 0) st.outBuf[id] = rem; else delete st.outBuf[id]; }
  st.items = st.items.filter((it) => take(it.id, 1) > 0);
  return got;
}

export function bufTotal(buf) {
  let n = 0;
  for (const k in buf) n += buf[k] || 0;
  return n;
}

function hasInputs(buf, req) {
  for (const [id, need] of Object.entries(req)) {
    if ((buf[id] || 0) < need) return false;
  }
  return true;
}

function canAcceptItem(target, itemId) {
  const st = ensureMachineState(target);
  if (!st) return false;
  if (target.type === 'storage') return bufTotal(st.outBuf) < STORAGE_CAP;
  if (target.type === 'splitter') return bufTotal(st.outBuf) < 12;
  if (target.type === 'conveyor') {
    const len = target.length || 3.0;
    const cap = max(3, floor(len / 0.95));
    const minGap = min(0.32, 0.95 / len);
    if (st.items.length >= cap) return false;
    return st.items.every((it) => it.t > minGap);
  }
  const rec = getRecipe(target);
  if (!rec || !rec.in[itemId]) return false;
  return (st.inBuf[itemId] || 0) < 50;
}

function pushItemTo(target, itemId) {
  const st = ensureMachineState(target);
  if (!st) return false;
  if (target.type === 'storage' || target.type === 'splitter') {
    st.outBuf[itemId] = (st.outBuf[itemId] || 0) + 1;
    return true;
  }
  if (target.type === 'conveyor') {
    st.items.push({ id: itemId, t: 0 });
    return true;
  }
  st.inBuf[itemId] = (st.inBuf[itemId] || 0) + 1;
  return true;
}

function takeOneOutput(source, filterTarget) {
  const st = ensureMachineState(source);
  if (!st) return null;
  for (const [id, qty] of Object.entries(st.outBuf)) {
    if (qty > 0 && (!filterTarget || canAcceptItem(filterTarget, id))) {
      st.outBuf[id] = qty - 1;
      if (st.outBuf[id] <= 0) delete st.outBuf[id];
      return id;
    }
  }
  return null;
}

// Forward (-z local) and Backward (+z local) world port positions
function portPos(b, localZ) {
  const c = cos(b.rot), s = sin(b.rot);
  return [b.x + localZ * s, b.y, b.z + localZ * c];
}

// Which machines have power through the night, whatever the hour now: the sun gives none. output: what each source gives (from tickFactory)
export const ENOUGH = 0.2; // of its power, for a turret or a drone to work
export function nightPower(buildings, output = POWER_GEN) {
  const { nodeGrid } = computePowerLinks(buildings, { ...output, solar: 0 }, POWER_USE);
  return (b) => (nodeGrid.get(b.id)?.eff || 0) >= ENOUGH;
}

export function tickFactory(buildings, dt, opts = {}) {
  let machineCount = 0;

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (!isMachineType(b.type)) continue;
    ensureMachineState(b);
    machineCount++;
  }

  const sunF = opts.sunFactor ?? 1;
  const genTable = {
    ...POWER_GEN,
    generator: Math.round((POWER_GEN.generator + (opts.genBonus || 0)) * (opts.windFactor ?? 1)),
    solar: Math.round(POWER_GEN.solar * sunF),
  };
  const net = computePowerLinks(buildings, genTable, POWER_USE);
  const { links, nodeGrid, totalGen: gen, totalDemand: demand, totalEff: eff } = net;
  const beltItems = [];
  const beltSpeed = 1.85 * (opts.beltMult || 1);

  if (machineCount === 0) return { gen, demand, eff, machineCount, beltItems, nodeGrid, links, output: genTable };

  const spires = [];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.type === 'spire') spires.push(b);
  }

  // 1) Advance machine production (electrical network efficiency × wireless Mana Spire overclock)
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const rec = getRecipe(b);
    if (!rec) continue;
    const st = b.state;
    let overclock = false;
    for (let si = 0; si < spires.length; si++) {
      const sp = spires[si];
      if (hypot(b.x - sp.x, b.y - sp.y, b.z - sp.z) <= 16.0) { overclock = true; break; }
    }
    st.overclocked = overclock;
    const localEff = unwired(b.type) ? +(!TOOLS[b.type]?.water || atWater(b)) : nodeGrid.get(b.id)?.eff || 0;
    const outFull = bufTotal(st.outBuf) >= 99;
    if (localEff > 0 && !outFull && hasInputs(st.inBuf, rec.in)) {
      st.progress += (dt * localEff * (overclock ? 1.35 : 1.0)) / rec.time;
      if (st.progress >= 1) {
        st.progress -= 1;
        for (const [id, need] of Object.entries(rec.in)) {
          st.inBuf[id] -= need;
          if (st.inBuf[id] <= 0) delete st.inBuf[id];
        }
        for (const [id, qty] of Object.entries(rec.out)) {
          st.outBuf[id] = (st.outBuf[id] || 0) + qty;
        }
      }
    } else if (!hasInputs(st.inBuf, rec.in)) {
      st.progress = 0;
    }
  }

  // 2) Conveyor belt pulling, movement & pushing (explicit port links + splitter round-robin)
  const byId = new Map();
  for (let i = 0; i < buildings.length; i++) byId.set(buildings[i].id, buildings[i]);

  // Round-robin distribution for Conveyor Splitters -> outgoing belts
  const splitOuts = new Map();
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.type !== 'conveyor' || !Array.isArray(b.pts) || b.pts.length < 2) continue;
    const p0 = b.pts[0];
    const src = (b.fromId && byId.get(b.fromId)) || findNearestPort(buildings, p0[0], p0[1], p0[2], 'out', b.id, 1.15)?.building || null;
    if (src && src.type === 'splitter') {
      if (!splitOuts.has(src.id)) splitOuts.set(src.id, []);
      splitOuts.get(src.id).push(b);
    }
  }
  for (const [sid, outs] of splitOuts) {
    const sp = byId.get(sid);
    if (!sp || !outs.length || bufTotal(sp.state.outBuf) <= 0) continue;
    const n = outs.length;
    const start = (sp.state.rr || 0) % n;
    for (let k = 0; k < n; k++) {
      const targetBelt = outs[(start + k) % n];
      if (canAcceptItem(targetBelt, null)) {
        const item = takeOneOutput(sp, null);
        if (item) {
          targetBelt.state.items.push({ id: item, t: 0 });
          sp.state.rr = (start + k + 1) % n;
        }
        break;
      }
    }
  }

  const findNear = (wx, wy, wz, skip) => {
    let best = null, bestD = 1.25;
    for (let j = 0; j < buildings.length; j++) {
      const o = buildings[j];
      if (o === skip || !isMachineType(o.type) || o.type === 'generator') continue;
      const d = hypot(o.x - wx, (o.y - wy) * 1.5, o.z - wz);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  };

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.type !== 'conveyor') continue;
    const st = b.state;
    const isSpline = Array.isArray(b.pts) && b.pts.length >= 2;

    if (isSpline) {
      const pts = b.pts;
      const p0 = pts[0], pe = pts[pts.length - 1];
      const len = b.length || 3.0;
      const minGap = min(0.32, 0.95 / len);
      const src = (b.fromId && byId.get(b.fromId)) || findNearestPort(buildings, p0[0], p0[1], p0[2], 'out', b.id, 1.15)?.building || null;
      if (src && src.type !== 'conveyor' && src.type !== 'splitter' && canAcceptItem(b, null)) {
        const pulled = takeOneOutput(src, null);
        if (pulled) st.items.push({ id: pulled, t: 0 });
      }
      const dst = (b.toId && byId.get(b.toId)) || findNearestPort(buildings, pe[0], pe[1], pe[2], 'in', b.id, 1.15)?.building || null;
      // Keep items ordered front-to-back so backed-up items queue neatly along the belt
      st.items.sort((a, b2) => b2.t - a.t);
      const stepT = (dt * beltSpeed) / len;
      for (let k = 0; k < st.items.length; k++) {
        const it = st.items[k];
        const maxT = k === 0 ? 1.0 : max(0, st.items[k - 1].t - minGap);
        it.t = min(maxT, it.t + stepT);
      }
      for (let k = st.items.length - 1; k >= 0; k--) {
        const it = st.items[k];
        if (it.t >= 0.99 && dst && canAcceptItem(dst, it.id)) {
          pushItemTo(dst, it.id);
          st.items.splice(k, 1);
          continue;
        }
        const f = it.t * (pts.length - 1);
        const idx = min(pts.length - 2, floor(f));
        const u = f - idx;
        const a = pts[idx], b2 = pts[idx + 1];
        const wx = a[0] + (b2[0] - a[0]) * u;
        const wy = a[1] + (b2[1] - a[1]) * u;
        const wz = a[2] + (b2[2] - a[2]) * u;
        const yaw = atan2(-(b2[0] - a[0]), -(b2[2] - a[2]));
        beltItems.push([wx, wy + 0.08, wz, yaw, it.id]);
      }
    } else {
      // Legacy 3 m tile conveyor support
      const [ix, iy, iz] = portPos(b, 1.85);
      const src = findNear(ix, iy, iz, b);
      if (src && src.type !== 'conveyor' && canAcceptItem(b, null)) {
        const pulled = takeOneOutput(src, null);
        if (pulled) st.items.push({ id: pulled, t: 0 });
      }
      const [ox, oy, oz] = portPos(b, -1.85);
      const dst = findNear(ox, oy, oz, b);
      const c = cos(b.rot), s = sin(b.rot);
      for (let k = st.items.length - 1; k >= 0; k--) {
        const it = st.items[k];
        it.t = min(1, it.t + dt * 0.55);
        if (it.t >= 0.99 && dst && canAcceptItem(dst, it.id)) {
          pushItemTo(dst, it.id);
          st.items.splice(k, 1);
          continue;
        }
        const lz = 1.3 - it.t * 2.6;
        beltItems.push([b.x + lz * s, b.y + 0.28, b.z + lz * c, b.rot, it.id]);
      }
    }
  }

  return { gen, demand, eff, machineCount, beltItems, nodeGrid, links, output: genTable };
}
