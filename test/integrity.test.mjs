import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ITEMS, RECIPES, STATIONS, stationsNear, WORKBENCH_RECIPES, ALCHEMY_RECIPES, COOKING_RECIPES,
} from '../src/game/items.js';
import { MOB_DEFS, SPAWNER_DEFS } from '../src/game/encounters.js';
import { createFires } from '../src/world/fire.js';
import { createBurning, packBurn } from '../src/world/burning.js';
import { FUEL, burnAux, cleanFire, createBlaze, fuelOf, refundPart } from '../src/world/blaze.js';
import { BUILD_PIECES, BUILD_MATERIALS, computePowerLinks } from '../src/game/buildings.js';
import {
  POWER_GEN, POWER_USE, MACHINE_RECIPES, STORAGE_CAP, bufTotal, ensureMachineState, skyYield, tickFactory, windYield,
} from '../src/game/factory.js';
import { validateSaveData } from '../src/engine/save.js';
import { meshOak, meshPine, meshFern } from '../src/world/meshes.js';
import { GN, NY, CHK, MG, VS, OY, SEA_MAX, SWELL, SWELL_Q, qRot, sea, seaGain, swellY } from '../src/engine/math.js';
import { landH } from '../src/world/terrain.js';
import { GRASS, clearGrass, grassBlades, grassIndices, packGrass } from '../src/world/grass.js';
import { meshCrawler } from '../src/world/crawlers.js';
import { meshSwimmer } from '../src/world/fish.js';
import { BIRDS, meshBird, meshTurkey } from '../src/world/birds.js';
import { meshHand } from '../src/world/hand.js';
import { HERBS, meshHerb } from '../src/world/herbs.js';
import { PLANT_SHAPE, ROCK_R, buildTerrain, makeChunk } from '../src/world/world.js';
import { CLOUD_SPEED, PRESETS, createWeather, snowLine, waveHeight, windMs } from '../src/world/weather.js';
import { createPlayer } from '../src/game/player.js';
import { FED, MEALS } from '../src/game/hunger.js';
import { fishOnLine, fishPos } from '../src/world/shoal.js';
import { makeLeafAtlas, LEAF_ATLAS, LEAF_STRIDE, CELLS } from '../src/world/foliage.js';

describe('Item, recipe, building, and drop reference integrity', () => {
  const assertItemExists = (id, where) => {
    assert.ok(ITEMS[id], `Unknown item id "${id}" referenced in ${where}`);
  };

  it('all crafting recipes reference valid ITEMS', () => {
    for (const [group, list] of [
      ['RECIPES', RECIPES],
      ['WORKBENCH_RECIPES', WORKBENCH_RECIPES],
      ['ALCHEMY_RECIPES', ALCHEMY_RECIPES],
      ['COOKING_RECIPES', COOKING_RECIPES],
    ]) {
      for (const r of list) {
        if (r.out) assertItemExists(r.out, `${group}[${r.id || r.out}].out`);
        for (const id of Object.keys(r.in || r.cost || {})) {
          assertItemExists(id, `${group}[${r.id || r.out}].cost`);
        }
      }
    }
  });

  it('makes things at the right station, with no station out of reach', () => {
    for (const r of RECIPES) assert.ok(STATIONS[r.at || 'hand'], r.id);
    assert.equal(RECIPES.find((r) => r.id === 'r_cook_meat').at, 'fire');
    const at = (b) => [...stationsNear([{ x: 0, y: 0, z: 0, ...b }], 3, 0, 0)].join();
    assert.equal(at({ type: 'campfire' }), 'hand,fire'); assert.equal(at({ type: 'campfire', out: true }), 'hand');
    assert.equal(at({ type: 'workbench' }), 'hand,bench'); assert.equal(at({ type: 'campfire', x: 20 }), 'hand');
    // from bare hands, the fire and the bench can both be built, and then everything they make
    const got = new Set(['frond', 'stone', 'fiber', 'feather', 'raw_meat', 'hide', 'sinew', 'bone', 'antler', 'berries', 'raw_fish', 'coconut']), up = new Set(['hand']);
    const can = (cost) => Object.keys(cost).every((id) => got.has(id));
    for (let i = 0; i < 12; i++) {
      for (const r of RECIPES) if (up.has(r.at || 'hand') && can(r.cost)) got.add(r.out);
      if (got.has('crude_axe')) for (const id of ['wood', 'resin']) got.add(id);
      if (got.has('pickaxe')) for (const id of ['ore_copper', 'mana_shard']) got.add(id);
      if (got.has('hammer')) for (const [k, s] of Object.entries(STATIONS)) if (BUILD_PIECES.some((p) => s.types.includes(p.id) && can(p.cost))) up.add(k);
    }
    assert.deepEqual([...up].sort(), ['bench', 'fire', 'hand']);
    assert.deepEqual(RECIPES.filter((r) => !got.has(r.out)).map((r) => r.id), ['r_bag_grand']); // steel comes from a smelter
  });

  it('all machine recipes reference valid ITEMS', () => {
    for (const [mType, list] of Object.entries(MACHINE_RECIPES)) {
      for (const r of list) {
        for (const id of Object.keys(r.in || {})) assertItemExists(id, `MACHINE_RECIPES.${mType}.${r.id}.in`);
        for (const id of Object.keys(r.out || {})) assertItemExists(id, `MACHINE_RECIPES.${mType}.${r.id}.out`);
      }
    }
  });

  it('all build pieces and material tiers reference valid ITEMS', () => {
    for (const p of BUILD_PIECES) {
      for (const id of Object.keys(p.cost || {})) {
        assertItemExists(id, `BUILD_PIECES.${p.id}.cost`);
      }
    }
    for (const m of BUILD_MATERIALS) {
      if (m.unlockItem) assertItemExists(m.unlockItem, `BUILD_MATERIALS.${m.id}.unlockItem`);
    }
  });

  it('all mob and spawner drops reference valid ITEMS', () => {
    for (const [k, m] of Object.entries(MOB_DEFS)) {
      for (const id of Object.keys(m.drops || {})) {
        assertItemExists(id, `MOB_DEFS.${k}.drops`);
      }
    }
    for (const s of SPAWNER_DEFS) {
      for (const id of Object.keys(s.drops || {})) {
        assertItemExists(id, `SPAWNER_DEFS.${s.id}.drops`);
      }
    }
  });
});

describe('Power grid and factory simulation', () => {
  it('connects a generator to a nearby miner and leaves a distant miner unpowered', () => {
    const gen = { id: 'g1', type: 'generator', x: 0, y: 5, z: 0, rot: 0 };
    const nearMiner = { id: 'm1', type: 'miner', x: 8, y: 5, z: 0, rot: 0 };
    const farMiner = { id: 'm2', type: 'miner', x: 100, y: 5, z: 0, rot: 0 };

    const net = computePowerLinks([gen, nearMiner, farMiner], POWER_GEN, POWER_USE);
    assert.equal(net.nodeGrid.get('m1')?.eff, 1);
    assert.equal(net.nodeGrid.get('m2')?.eff, 0);
    assert.equal(net.links.length, 1);
  });

  it('powered miner produces output items over time', () => {
    const gen = { id: 'g1', type: 'generator', x: 0, y: 5, z: 0, rot: 0 };
    const miner = { id: 'm1', type: 'miner', x: 5, y: 5, z: 0, rot: 0 };
    ensureMachineState(miner).recipe = 'm_stone';

    for (let i = 0; i < 40; i++) tickFactory([gen, miner], 0.1);
    assert.ok((miner.state.outBuf.stone || 0) >= 1, 'Expected powered miner to extract stone');
  });

  it('bufTotal sums buffer quantities and STORAGE_CAP is 500', () => {
    assert.equal(STORAGE_CAP, 500);
    assert.equal(bufTotal({ stone: 12, coal: 8 }), 20);
    assert.equal(bufTotal({}), 0);
  });
});

describe('hunger', () => {
  const fresh = (bag = {}) => { const p = createPlayer(); for (const id in bag) p.addItem(id, bag[id]); p.state.staminaDelay = 0; return p; };
  const live = (p, secs, o = {}) => { for (let t = 0; t < secs; t += 0.25) p.tick(0.25, { ...o }); return p.state; };

  it('every meal fills, better ones for longer, and its bonus lasts as long as it does', () => {
    for (const id in MEALS) {
      assert.equal(ITEMS[id].kind, 'food', id);
      if (ITEMS[id].buffSlot) { assert.equal(ITEMS[id].buffSlot, 'meal'); assert.equal(ITEMS[id].buffDur, MEALS[id], id); assert.ok(ITEMS[id].buff.maxHp > 0, id); }
    }
    for (const r of COOKING_RECIPES) if (ITEMS[r.out].buffSlot === 'meal') assert.equal(MEALS[r.out], [0, 360, 600, 960][r.tier], r.id);
    for (const id of ['poultice', 'pot_fury', 'drink_tea']) assert.ok(!MEALS[id], 'kept for when it is wanted');
  });

  it('eats the best food when low, not before, and never what was put by', () => {
    const p = fresh({ berries: 5, cooked_meat: 1, meal_stew: 1, poultice: 1 });
    live(p, FED.start - FED.low - 2); assert.equal(p.countItem('meal_stew'), 1, 'not hungry yet');
    live(p, 4); assert.equal(p.countItem('meal_stew'), 0); assert.ok(p.state.fed > 600); assert.equal(p.state.maxHealth, 145);
    p.toggleSaved('cooked_meat'); p.state.fed = FED.low;
    live(p, 1); assert.equal(p.countItem('cooked_meat'), 1); assert.equal(p.countItem('berries'), 4); assert.equal(p.state.maxHealth, 145, 'a snack leaves the better meal be');
    live(p, 3000); assert.equal(p.countItem('cooked_meat'), 1); assert.equal(p.countItem('poultice'), 1); assert.equal(p.countItem('berries'), 0); assert.equal(p.state.fed, 0);
    const q = createPlayer(); q.loadState(JSON.parse(JSON.stringify(p.exportState())));
    assert.deepEqual([q.state.fed, q.state.savedFood], [0, ['cooked_meat']]); assert.ok(q.state.starve > 1000);
    const old = createPlayer(), data = p.exportState(); delete data.fed; delete data.savedFood; old.loadState(data); assert.equal(old.state.fed, FED.full, 'older saves start full');
  });

  it('hurts after a while without food, but never kills', () => {
    const p = fresh(); p.state.health = 60; live(p, FED.start - 10); assert.equal(p.state.health, 100, 'still heals');
    p.state.health = 50; live(p, 10 + FED.grace - 5); const h = p.state.health; assert.ok(h < 70 && h >= 50);
    live(p, 20); assert.ok(p.state.health < h); live(p, 1000); assert.equal(p.state.health, 20);
    p.addItem('coconut', 1); live(p, 1); assert.ok(p.state.health > 35 && p.state.starve === 0, 'and a coconut sets it right');
    const run = fresh(); live(run, 100, { sprinting: true, moving: true }); assert.ok(run.state.fed <= FED.start - 149, 'hard work makes hungry');
  });

  it('finds fish where the shader draws them, and only in front of you', () => {
    const D = new Float32Array([50, -6, 50, 5, 0.3, 0.3, 0.24, 0.6, 50, -6, 50, 5, 0.8, 0.3, 0, 0.6]), c = { reef: [{ data: D }, null], barras: [null, null] };
    const p = fishPos(D, 0, 12, null), o = [p[0] - 3, p[1], p[2]];
    assert.ok(Math.hypot(p[0] - 50, p[2] - 50) < 9 && Math.abs(p[1] + 6) < 5);
    assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 6, 0.4)?.at, 0); assert.equal(fishOnLine([c], 12, o, [-1, 0, 0], 6, 0.4), null); assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 2, 0.4), null);
    D[6] = 0; assert.equal(fishOnLine([c], 12, o, [1, 0, 0], 6, 0.4), null, 'caught already');
  });
});

describe('Save import validation', () => {
  it('accepts a valid save object', () => {
    const res = validateSaveData({
      seed: 12345,
      pos: [0, 10, 0],
      buildings: [{ id: 'b1', type: 'foundation', x: 1, y: 2, z: 3, rot: 0 }],
      explored: ['0,0'],
      harvested: ['node_1'],
    });
    assert.equal(res.ok, true);
  });

  it('rejects non-objects and malformed buildings/pos', () => {
    assert.equal(validateSaveData(null).ok, false);
    assert.equal(validateSaveData([]).ok, false);
    assert.equal(validateSaveData({ buildings: 'bad' }).ok, false);
    assert.equal(validateSaveData({ buildings: [{ type: 'wall', x: NaN, y: 0, z: 0 }] }).ok, false);
    assert.equal(validateSaveData({ pos: [1, 2] }).ok, false);
    assert.equal(validateSaveData({ explored: {} }).ok, false);
  });
});

describe('Weber-Penn procedural trees & fern meshes', () => {
  it('meshOak and meshPine generate valid meshes with strictly decreasing LOD triangle counts', () => {
    for (const [name, fn, variants] of [['oak', meshOak, 2], ['pine', meshPine, 3]]) {
      for (let v = 0; v < variants; v++) {
        const tris = [0, 1, 2].map((lod) => fn(v, lod).build().ib.length / 3);
        assert.ok(tris[0] > tris[1] && tris[1] > tris[2] && tris[2] > 20, `${name} v${v} LOD tris expected strictly decreasing, got ${tris.join(' -> ')}`);
      }
    }
  });

  it('oak and pine LODs keep the same limbs, leaf area and crown size', () => {
    for (const [name, fn, v] of [['oak', meshOak, 0], ['oak', meshOak, 1], ['pine', meshPine, 0], ['pine', meshPine, 1]]) {
      const lods = [0, 1, 2].map((lod) => fn(v, lod));
      const box = (l) => {
        const f = new Float32Array(l.vb), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (let i = 0; i < l.nv; i++) for (let k = 0; k < 3; k++) { const x = f[i * (LEAF_STRIDE / 4) + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
        return hi.map((h, k) => h - lo[k]);
      };
      const b0 = box(lods[0].leaves);
      for (const m of lods.slice(1)) {
        const ratio = m.leaves.area / lods[0].leaves.area;
        assert.ok(ratio > 0.8 && ratio < 1.25, `${name} v${v} leaf area ratio ${ratio.toFixed(2)}`);
        box(m.leaves).forEach((b, k) => assert.ok(Math.abs(b / b0[k] - 1) < 0.2, `${name} v${v} crown axis ${k}: ${b0[k].toFixed(1)} -> ${b.toFixed(1)}`));
      }
      assert.ok(lods[0].leaves.ib.length > lods[1].leaves.ib.length && lods[1].leaves.ib.length > lods[2].leaves.ib.length);
    }
  });

  it('oak and pine meshes have no zero-length limbs', () => {
    for (const m of [meshOak(0), meshOak(1), meshPine(0), meshPine(1), meshPine(2)]) {
      let bad = 0;
      for (let t = 0; t < m.i.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => m.p.slice(m.i[t + k] * 3, m.i[t + k] * 3 + 3));
        const u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]);
        if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) < 1e-7) bad++;
      }
      assert.equal(bad, 0);
    }
  });

  it('leaf atlas mips preserve cutout coverage', () => {
    const mips = makeLeafAtlas();
    for (const [name, cells] of Object.entries(CELLS)) for (const [x0, y0, w, h] of cells) {
      const cov = mips.map(({ size, data }) => {
        const k = size / LEAF_ATLAS;
        let n = 0;
        for (let y = y0 * k; y < (y0 + h) * k; y++) for (let x = x0 * k; x < (x0 + w) * k; x++) if (data[(y * size + x) * 4] > 127) n++;
        return n / (w * h * k * k);
      });
      assert.ok(cov[0] > 0.2 && cov[0] < 0.8, `${name} base coverage ${cov[0].toFixed(2)}`);
      cov.slice(0, 6).forEach((c, m) => assert.ok(Math.abs(c - cov[0]) < 0.08, `${name} mip ${m}: ${c.toFixed(2)} vs ${cov[0].toFixed(2)}`));
    }
  });

  it('meshFern generates a raised two-tier rosette', () => {
    const { vb, nv } = meshFern().leaves, f = new Float32Array(vb);
    let maxY = -Infinity;
    for (let i = 0; i < nv; i++) maxY = Math.max(maxY, f[i * (LEAF_STRIDE / 4) + 1]);
    assert.ok(maxY > 0.75, `Expected raised fern fronds (>0.75 m), got maxY=${maxY.toFixed(2)}`);
  });
});

describe('Grass', () => {
  it('index ranges cover every blade and the blade count falls off to zero', () => {
    const { ib, lods } = grassIndices();
    for (const l of lods) {
      const part = ib.subarray(l.first, l.first + l.per * GRASS.blades);
      assert.equal(part.length, l.per * GRASS.blades);
      assert.equal(new Set(part.map((i) => i >> 3)).size, GRASS.blades);
      assert.ok(part.every((i) => (i & 7) < 7));
    }
    assert.equal(grassBlades(0), GRASS.blades);
    assert.equal(grassBlades(GRASS.range), 0);
    for (let d = 0; d < GRASS.range; d++) assert.ok(grassBlades(d + 1) <= grassBlades(d));
  });

  it('grows only on open meadow ground and clears under foundations', () => {
    const wp = [], wn = [], core = [];
    for (let z = 0.5; z < CHK; z++) for (let x = 0.5; x < CHK; x++) {
      core.push(wp.length); wp.push(x, x < 8 ? 1 : 10, z); wn.push(0, z < 8 ? 0.3 : 1, 0);
    }
    const g = packGrass({ wp, wn, core }, 0, 0, (x) => x > 90);
    const f = new Float32Array(g.data.buffer), i8 = new Int8Array(g.data.buffer), standing = () => {
      const out = []; for (let i = 0; i < g.n; i++) if (i8[i * 16 + 15]) out.push([f[i * 4], f[i * 4 + 2]]); return out;
    };
    assert.equal(g.n, 82 * 88);
    assert.equal(g.start[g.start.length - 1], g.n);
    assert.ok(standing().every(([x, z]) => x > 8 && x < 90 && z > 8));
    const b = { type: 'foundation', x: 24, y: 10.5, z: 24, rot: 0 };
    assert.equal(clearGrass(g, 0, 0, [b]), true);
    assert.ok(standing().every(([x, z]) => Math.abs(x - 24) > 1.5 || Math.abs(z - 24) > 1.5));
    assert.ok(standing().length > g.n - 30);
    assert.equal(clearGrass(g, 0, 0, [b]), false);
    assert.equal(clearGrass(g, 0, 0, []), true);
    assert.equal(standing().length, g.n);
  });
});

describe('Undergrowth', () => {
  it('ferns, elephant ears and fallen fronds keep clear of rocks', () => {
    const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
    let plants = 0;
    for (const [ci, cj] of [[5, 1], [5, 2], [6, 1]]) {
      const D = new Float32Array(GN * NY * GN);
      for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) {
        D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
      }
      const w = drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj));
      const rocks = w.nodes.filter((n) => n.bufKind === 'solid').map((n) => [...w.solids.data.subarray(n.finalIdx * 12, n.finalIdx * 12 + 4)]);
      for (const n of w.nodes) {
        const shape = PLANT_SHAPE[n.bufKind];
        if (!shape) continue;
        plants++;
        if (n.bufKind === 'fronds') {
          const f = w.fronds.subarray(n.instIdx * 12, n.instIdx * 12 + 8);
          for (const u of [-0.9, 0.9]) {
            const [px, py, pz] = qRot(f.subarray(4), u * f[3], 0.09 * f[3], 0);
            const X = f[0] + px, Z = f[2] + pz, gap = f[1] + py - landH(X, Z);
            assert.ok(gap > -0.05 && gap < 0.6, `${n.id}: frond end is ${gap.toFixed(2)} m above the ground`);
          }
        }
        const [x, y, z, sc] = w[n.bufKind].subarray(n.instIdx * 12, n.instIdx * 12 + 4);
        assert.ok(sc > 0 && Math.abs(x - n.x) < 1e-3 && Math.abs(z - n.z) < 1e-3, `${n.id}: node and instance agree`);
        for (const [rx, ry, rz, rs] of rocks) {
          const R = ROCK_R * rs, v = Math.max(0, y + shape[1] * sc - ry);
          if (v < R) assert.ok(Math.hypot(x - rx, z - rz) > Math.sqrt(R * R - v * v) + shape[0] * sc - 0.02, `${n.id} reaches into a rock`);
        }
      }
    }
    assert.ok(plants > 25, `only ${plants} plants`);
  });
});

describe('regional food', () => {
  it('grows in its own region, clear of rocks, and is cooked at a campfire into something with a bonus of its own', () => {
    const drain = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
    const found = {}, extra = new Set();
    for (const [k, h] of HERBS.entries()) {
      {
        const [ci, cj] = { north: [12, -23], south: [6, 13], west: [-24, 9], east: [22, 11] }[h.home], D = new Float32Array(GN * NY * GN);
        for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
        const w = drain(makeChunk(D, drain(buildTerrain(D, ci, cj)), ci, cj));
        for (const n of w.nodes.filter((n) => n.type === 'herb')) {
          const item = HERBS[n.variant].item; found[item] = (found[item] || 0) + 1;
          assert.equal(item, h.item); assert.deepEqual(Object.keys(n.drops), [item]);
          assert.ok(Math.abs(w.herbs[n.variant][n.instIdx * 12] - n.x) < 1e-3, 'node and instance agree');
          assert.ok(Math.abs(w.herbs[n.variant][n.instIdx * 12 + 1] - landH(n.x, n.z)) < 1.3, 'on the ground');
        }
      }
      assert.ok(found[h.item] >= 6, `${h.item}: only ${found[h.item]} found`);
      assert.ok(MEALS[h.item] > 0);
      const dish = COOKING_RECIPES.filter((r) => r.cost[h.item]); assert.equal(dish.length, 1); assert.equal(dish[0].tier, 1);
      extra.add(Object.keys(ITEMS[dish[0].out].buff).filter((b) => b !== 'maxHp').join()); assert.equal(meshHerb(k).i.length % 3, 0);
    }
    assert.equal(extra.size, 4);
  });

  it('gives its bonus while the meal lasts and takes it back after', () => {
    const p = createPlayer(), eat = (id) => { p.state.foodBuffs.meal = null; p.state.health = 50; p.state.fed = 0; p.state.bag = {}; p.addItem(id, 1); p.tick(0.1, {}); };
    eat('meal_frost'); p.state.health = 100; p.takeDamage(20); assert.equal(Math.round(p.state.health), 83);
    const spent = () => { p.state.stamina = 80; p.state.actionCooldown = 0; p.consumeSwing(10); return 80 - p.state.stamina; }, full = spent();
    eat('meal_cactus'); assert.ok(Math.abs(spent() / full - 0.65) < 1e-6);
    const tool = p.state.augBonuses.toolMult; eat('meal_ember'); assert.ok(Math.abs(p.state.augBonuses.toolMult - tool - 0.18) < 1e-6);
    p.applyUpgrades(); p.applyUpgrades(); assert.ok(Math.abs(p.state.augBonuses.toolMult - tool - 0.18) < 1e-6, 'does not pile up');
    const air = () => { p.state.oxygen = 100; p.tick(1, { inWater: true }); return 100 - p.state.oxygen; }, dry = air();
    eat('meal_glow'); assert.ok(Math.abs(air() / dry - 0.65) < 1e-6);
    p.state.foodBuffs.meal.rem = 0.05; p.tick(0.1, {}); assert.equal(p.state.foodBuffs.meal, null); assert.equal(p.state.augBonuses.toolMult, tool);
  });
});

describe('Chunk worker', () => {
  it('posts a cloneable result, for several chunks in a row', async () => {
    const posted = [];
    globalThis.self = { postMessage: (msg, transfer) => posted.push(structuredClone(msg, { transfer })) };
    try {
      await import('../src/world/chunkWorker.js');
      for (const [ci, cj] of [[10, 4], [11, 4], [10, 4]]) {
        const D = new Float32Array(GN * NY * GN);
        for (let z = 0, i = 0; z < GN; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < GN; x++, i++) {
          D[i] = landH(ci * CHK + (x - MG) * VS, cj * CHK + (z - MG) * VS) - (OY + y * VS);
        }
        globalThis.self.onmessage({ data: { id: posted.length, ci, cj, D, harvested: [] } });
      }
    } finally {
      delete globalThis.self;
    }
    for (const r of posted) {
      assert.equal(r.error, undefined);
      assert.ok(r.T.nv > 0 && r.T.vb && r.T.ib.length > 0 && r.Wd.nodes);
    }
    assert.equal(posted.length, 3);
    assert.deepEqual(posted[2].Wd, posted[0].Wd, 'the same chunk must not depend on what was built before it');
  });
});

describe('Crabs, lobsters and the hand', () => {
  // signed volume of every connected piece: negative means it is inside-out
  const insideOut = (m) => {
    const n = m.p.length / 3, par = Array.from({ length: n }, (_, i) => i), top = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    for (let i = 0; i < m.i.length; i += 3) { par[top(m.i[i])] = top(m.i[i + 1]); par[top(m.i[i + 1])] = top(m.i[i + 2]); }
    const vol = new Map();
    for (let i = 0; i < m.i.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => m.p.slice(m.i[i + j] * 3, m.i[i + j] * 3 + 3)), k = top(m.i[i]);
      vol.set(k, (vol.get(k) || 0) + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]));
    }
    return [...vol.values()].filter((v) => v <= 0).length;
  };
  it('builds closed shells standing on the ground, near and far', () => {
    for (const kind of [0, 1, 2]) for (const far of [false, true]) {
      const m = meshCrawler(kind, far), ys = m.p.filter((_, i) => i % 3 === 1);
      assert.ok(m.p.every(Number.isFinite));
      assert.equal(insideOut(m), 0, `kind ${kind} far ${far}`);
      assert.ok(Math.min(...ys) > 0 && Math.min(...ys) < 0.01);
      assert.ok(m.i.length / 3 < (far ? 3500 : 13000));
    }
  });
  it('builds closed fish, near and far, with the fins rooted in the body', () => {
    for (let kind = 0; kind < 9; kind++) for (const far of [false, true]) {
      const m = meshSwimmer(kind, far);
      assert.ok(m.p.every(Number.isFinite));
      assert.equal(insideOut(m), 0, `kind ${kind} far ${far}`);
      assert.ok(m.i.length / 3 < (far ? 800 : 7000), `kind ${kind} far ${far}: ${m.i.length / 3}`);
      assert.ok(m.aux.every((a) => Math.abs(a) <= 1));
    }
  });
  it('builds the birds the same on both sides, feathers with their upper side up', () => {
    for (let kind = 0; kind < 9; kind++) for (const far of [false, true]) {
      const m = meshBird(kind, far), b = m.build(), q = new Int8Array(b.vb), xs = m.p.filter((_, i) => i % 3 === 0);
      assert.ok(m.p.every(Number.isFinite) && b.ib.length / 3 < (far ? 900 : 5500));
      assert.ok(Math.abs(Math.max(...xs) + Math.min(...xs)) < 1e-6);
      assert.ok(Math.abs(Math.max(...xs) - BIRDS[kind].W) < 0.1, `span of ${kind}`);
      for (let i = 0; i < b.nv; i++) { const c = q[i * 16 + 15]; if ((c > 3 && c < 66) || (c < -1 && c > -31)) assert.ok(q[i * 16 + 13] > 0); }
    }
    for (const far of [false, true]) { const ys = meshTurkey(far).p.filter((_, i) => i % 3 === 1); assert.ok(Math.min(...ys) > -0.005 && Math.min(...ys) < 0.01); }
  });
  it('builds the hand in every pose, normals pointing outwards', () => {
    for (const fist of [0, 0.5, 1]) {
      const b = meshHand(fist), f = new Float32Array(b.vb), q = new Int8Array(b.vb);
      assert.ok(b.nv > 5000 && b.nv < 20000);
      let off = 0;
      for (let t = 0; t < b.ib.length; t += 3) {
        const [a, c, d] = [0, 1, 2].map((j) => b.ib[t + j]), P = (i) => [f[i * 4], f[i * 4 + 1], f[i * 4 + 2]], A = P(a), C = P(c), D = P(d);
        const u = C.map((x, j) => x - A[j]), v = D.map((x, j) => x - A[j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (n[0] * q[a * 16 + 12] + n[1] * q[a * 16 + 13] + n[2] * q[a * 16 + 14] < 0) off++;
      }
      assert.ok(off / (b.ib.length / 3) < 0.06, // a few do, down in the folds of a fist
        `${off} of ${b.ib.length / 3} triangles disagree with their normal`);
    }
  });
});

describe('Weather', () => {
  const run = (w, secs, dt = 0.5) => { for (let t = 0; t < secs; t += dt) w.step(dt, 0, 0); return w; };

  it('clouds travel with the wind, in its direction and in proportion to its speed', () => {
    for (const [deg, str] of [[0, 0.2], [90, 0.5], [215, 1]]) {
      const w = createWeather(7); w.lockWind(deg, str);
      const a = [...w.state.low]; run(w, 10);
      const dx = w.state.low[0] - a[0], dz = w.state.low[1] - a[1], r = deg * Math.PI / 180;
      assert.ok(Math.abs(Math.hypot(dx, dz) - windMs(str) * CLOUD_SPEED * 10) < 1e-6);
      assert.ok(Math.abs(dx - Math.sin(r) * Math.hypot(dx, dz)) < 1e-6 && Math.abs(dz + Math.cos(r) * Math.hypot(dx, dz)) < 1e-6);
    }
  });

  it('carries its systems along: what is upwind now is overhead later', () => {
    const w = createWeather(11); w.lockWind(90, 1);
    const ahead = w.severity(-600, 0);
    run(w, 600 / (windMs(1) * CLOUD_SPEED), 0.01);
    assert.ok(Math.abs(w.severity(0, 0) - ahead) < 0.06);
  });

  it('changes smoothly, stays in range, opens fair, and visits every kind of weather', () => {
    const seen = new Set();
    for (let seed = 1; seed < 40; seed++) {
      const w = createWeather(seed * 7919); w.step(0.1, 0, 0);
      assert.ok(['Fair', 'Cloudy'].includes(w.name()), w.name());
      let last = { ...w.here }, str = w.state.str;
      for (let i = 0; i < 3000; i++) {
        w.step(0.25, 0, 0); seen.add(w.name());
        for (const k in last) { assert.ok(w.here[k] >= 0 && w.here[k] <= 1, k); assert.ok(Math.abs(w.here[k] - last[k]) < 0.05, `${k} jumped`); }
        assert.ok(Math.abs(w.state.str - str) < 0.05);
        last = { ...w.here }; str = w.state.str;
      }
    }
    for (const n of ['Clear', 'Fair', 'Cloudy', 'Overcast', 'Rain', 'Storm']) assert.ok(seen.has(n), n);
  });

  it('soaks the ground in rain and lets it dry, and snow outlasts the shower', () => {
    const w = createWeather(3); w.force('storm'); run(w, 60);
    assert.ok(w.state.wet > 0.9 && w.state.snow > 0.9);
    w.force('clear'); run(w, 130);
    assert.equal(w.state.wet, 0); assert.ok(w.state.snow > 0.3);
    run(w, 400); assert.equal(w.state.snow, 0);
    assert.ok(snowLine(0, -2500) < snowLine(2500, 0) && snowLine(0, 2500) > snowLine(2500, 0), 'north colder, south warmer');
    assert.ok(snowLine(0, 0) > 30, 'no snow on the palms of the starting islands'); assert.ok(snowLine(0, 0, 1) < 0, 'held snow reaches the sea');
  });

  // significant height: the mean of the highest third
  const high = (w) => 4 * Math.sqrt(w.state.waves.reduce((s, v) => s + v[1] ** 2 / 2, 0));
  const blow = (str, secs = 900, name = 'fair') => { const w = createWeather(3); w.force(name); w.lockWind(0, str); return run(w, secs); };
  it('raises the sea with the wind, never past the height where waves fold', () => {
    const [calm, fair, gale, storm] = [blow(0.04), blow(0.6), blow(1), blow(1, 900, 'storm')];
    if (process.env.SHOW) console.log('sea', [calm, fair, gale, storm].map((w) => [high(w).toFixed(2), w.state.sea.toFixed(2)]));
    assert.ok(high(calm) < 0.3 && high(fair) > 0.9 && high(fair) < 1.6 && high(gale) > 1.9 && high(gale) < 2.7 && high(storm) > 3.2);
    assert.ok(calm.state.sea < 0.4 && gale.state.sea < storm.state.sea && storm.state.sea <= SEA_MAX);
    assert.ok(SWELL.reduce((s, { k, A, L }) => s + SWELL_Q * k * A * seaGain(L, SEA_MAX), 0) < 0.95, 'no folding');
  });

  it('raises chop before rollers, turns the sea after the wind, and never makes it jump', () => {
    const w = blow(0.04), part = (i) => w.state.waves[i][1] / waveHeight(SWELL[i], 1), P = [700, -400];
    const steps = (n, each) => { for (let i = 0; i < n; i++) { w.step(0.1, ...P); each?.(); } };
    w.lockWind(0, 1); run(w, 25); assert.ok(part(7) > 0.85 && part(0) < 0.6, `${part(7)} ${part(0)}`);
    const off = (i) => Math.abs(Math.sin(w.state.waves[i][0] - (w.state.ang - Math.PI / 2 + SWELL[i].off)));
    steps(9000);
    w.lockWind(60, 1); let last = null, worst = 0;
    steps(600, () => { w.putSea(sea); const y = swellY(...P, 50); if (last !== null) worst = Math.max(worst, Math.abs(y - last)); last = y; });
    if (process.env.SHOW) console.log('turning: most the sea moves in 0.1 s', worst);
    assert.ok(worst < 0.03, `${worst}`); assert.ok(off(7) < off(0), 'chop turns first');
    steps(6000); for (const i of [0, 4, 7]) assert.ok(off(i) < 0.02, 'in the end it all runs with the wind');
    const again = createWeather(3, w.export()); again.putSea(sea); const y = swellY(...P, 9); w.putSea(sea);
    assert.ok(Math.abs(y - swellY(...P, 9)) < 1e-3, 'saved');
  });

  it('floats things at the height the shader draws, in calm and storm', () => {
    for (const w of [blow(0.04), blow(0.6), blow(1, 900, 'storm')]) {
      w.putSea(sea);
      for (let i = 0; i < 400; i++) {
        const px = i * 3.7 - 700, pz = i * 8.3 - 900, t = i * 0.91; // swell() in wgsl.js, from a point at rest
        let x = px, y = 0, z = pz;
        SWELL.forEach(({ k, w: om }, j) => {
          const [Dx, Dz, A, ph] = sea.waves.subarray(j * 4), th = k * (Dx * px + Dz * pz) - om * t + ph;
          x += SWELL_Q * A * Dx * Math.cos(th); y += A * Math.sin(th); z += SWELL_Q * A * Dz * Math.cos(th);
        });
        assert.ok(Math.abs(swellY(x, z, t) - y) < 0.04, `${swellY(x, z, t) - y}`);
      }
    }
    createWeather(3).putSea(sea);
  });

  it('powers factories as well on average as before the weather came', () => {
    let wind = 0, sun = 0, n = 0;
    for (let seed = 1; seed < 9; seed++) {
      const w = createWeather(seed * 7919);
      for (let i = 0; i < 12000; i++) { w.step(1, 0, 0); wind += windYield(w.state.str); sun += skyYield(w.here); n++; }
    }
    assert.ok(Math.abs(wind / n - 1) < 0.08 && Math.abs(sun / n - 1) < 0.08, `wind ${wind / n} sun ${sun / n}`);
    const w = createWeather(3); w.force('storm'); w.lockWind(0, 1); run(w, 60); const gale = tickFactory([{ id: 'g', type: 'generator', x: 0, y: 0, z: 0 }, { id: 's', type: 'solar', x: 5, y: 0, z: 0 }], 0.1, { windFactor: windYield(1), sunFactor: skyYield(w.here) });
    assert.ok(gale.output.generator > 70 && gale.output.solar < 30);
  });

  it('forecasts what then happens, without disturbing the sky', () => {
    const w = createWeather(11); run(w, 50);
    const before = JSON.stringify(w.export()), f = w.forecast(0, 2, 0, [0, 120, 360]);
    assert.equal(JSON.stringify(w.export()), before);
    assert.equal(f[0].name, w.name());
    run(w, 360);
    assert.equal(f[2].name, w.name()); assert.ok(Math.abs(f[2].str - w.state.str) < 0.05);
    w.force('storm'); run(w, 20); assert.deepEqual(w.forecast(0, 2, 0, [0, 60]).map((r) => r.name), ['Storm', 'Storm']);
  });

  it('keeps fires burning, dying and smoking, and lights the eight nearest', () => {
    const fires = createFires({ clearance: () => 30 });
    const list = Array.from({ length: 12 }, (_, i) => ({ id: `f${i}`, type: 'campfire', x: i * 5, y: 0, z: 0, rot: 0 }));
    const frame = (dt) => { fires.update(dt, 1, [0, 1.7, 3], list, [0.5, 0], []); return fires.pack([0, 0, -1], [1, 0]); };
    frame(0.1);
    assert.equal(fires.n, 12); assert.equal(fires.nLights, 8); assert.ok(fires.data.every(Number.isFinite) && fires.roar > 0.3);
    const near = () => fires.data[(fires.n - 1) * 12 + 6], smoke = () => fires.data[(fires.n - 1) * 12 + 10]; // far to near, so the nearest is last
    assert.ok(near() > 0.9);
    list[0].out = true; for (let i = 0; i < 60; i++) frame(0.1);
    assert.ok(near() < 0.01 && smoke() > 0.5, 'out, but smouldering');
    for (let i = 0; i < 600; i++) frame(0.1);
    assert.ok(smoke() < 0.01);
  });

  it('burns a struck tree down to charcoal and remembers it', () => {
    const tree = (id, x, r = 0.75) => ({ id, name: 'Oak Tree', type: 'tree', bufKind: 'oaks', x, y: 5, z: 0, r, hp: 120, maxHp: 120, drops: { wood: 8, berries: 1, ironwood_log: 2 }, dead: false });
    let wet = 0, shown = {};
    const io = { rain: () => wet, paint: (c, nd, v) => { shown[nd.id] = v; }, crown: () => [0, 12, 0] };
    const burnt = (b) => { let t = 0; while (b.live.some((l) => !l.out) && t < 500) { b.update(0.5); t += 0.5; } return t; };
    const chunk = { nodes: [tree('a', 0), tree('b', 10, 1.4), tree('c', 60), { ...tree('d', 5), type: 'rock', bufKind: 'solid' }] };
    const b = createBurning(io), eye = [100, 5, 0];
    assert.equal(b.target([chunk], 0, 0, eye, []).nd.id, 'b', 'the tallest near by');
    assert.equal(b.target([chunk], 0, 0, [10, 5, 5], []), null, 'never beside you');
    assert.equal(b.target([chunk], 60, 0, eye, [{ x: 63, z: 0 }]), null, 'never beside a building');
    const [a, , c] = chunk.nodes;
    assert.ok(b.ignite(chunk, a) && !b.ignite(chunk, a) && !b.ignite(chunk, chunk.nodes[3]));
    assert.equal(a.name, 'Burning Oak Tree');
    const fires = createFires({ clearance: () => 30 });
    for (let i = 0; i < 60; i++) b.update(0.5);
    fires.update(0.1, 1, [3, 6, 8], [], [0, 0], []); b.emit(fires, 1, [0, 0], 0); fires.pack([0, 0, -1], [1, 0]);
    assert.ok(fires.n >= 4 && fires.nLights === 1 && fires.data.every(Number.isFinite));
    assert.ok(fires.heat(0.5, 5, 0, 0.3, true) > 0.5 && fires.heat(6, 5, 0) === 0, 'hot at the trunk, safe six metres off');
    const dry = burnt(b) + 30;
    assert.equal(a.name, 'Scorched Oak Tree'); assert.deepEqual(a.drops, { wood: 4, ironwood_log: 1 }); assert.ok(a.hp === 72 && !b.fit(a));
    for (let i = 0; i < 80; i++) b.update(0.5);
    assert.ok(b.live.length === 0 && shown.a < 1 && shown.a > 0.9, 'cold and black');
    wet = 1; b.ignite(chunk, c); assert.ok(burnt(b) < dry * 0.75, 'sooner over in the rain');
    // saved, loaded, and seen again
    const again = createBurning(io, JSON.parse(JSON.stringify(b.export()))), fresh = { nodes: [tree('a', 0), tree('b', 10)] }; shown = {};
    again.restore(fresh);
    assert.equal(fresh.nodes[0].name, 'Scorched Oak Tree'); assert.equal(fresh.nodes[1].name, 'Oak Tree'); assert.deepEqual(Object.keys(shown), ['a']);
    again.forget('a'); assert.deepEqual(again.export().map((m) => m[0]), ['c']);
    for (const bad of [null, 'x', [1, ['q'], ['q', NaN]]]) assert.deepEqual(createBurning(io, bad).export(), []);
    for (const [ch, em] of [[0, 0], [1, 1], [0.5, 0.3]]) { const v = packBurn(ch, em), e = Math.floor(v / 2); assert.ok(Math.abs(e / 10 - em) < 0.101 && Math.abs((v - 2 * e) / 0.98 - ch) < 1e-9); }
  });

  describe('spreading fire', () => {
    const rng = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const none = { ignite: () => false, fit: () => false, sources: () => [], douse: () => false, crown: () => 0, live: [] };
    const house = (mat = 'wood') => {
      const L = [], p = (type, x, y, z, m = mat) => L.push({ id: type + L.length, type, x, y, z, rot: 0, matTier: m });
      for (const x of [0, 3]) for (const z of [0, 3]) { p('foundation', x, 0, z, 'stone'); p('roof', x, 3, z); }
      for (const x of [0, 3]) { p('wall', x, 0, -1.5); p('wall', x, 0, 4.5); }
      for (const z of [0, 3]) { p('wall', -1.5, 0, z); p('wall', 4.5, 0, z); }
      return L;
    };
    const rig = (o = {}, seed = 7) => {
      const log = { caught: 0, fell: 0 }, io = { rain: 0 };
      const bz = createBlaze({ burning: () => o.burning || none, rainAt: () => io.rain, rainOn: () => io.rain, chunksNear: () => o.chunks || [], loaded: () => true, painted: () => {}, caught: () => log.caught++, fell: () => log.fell++, rnd: rng(seed) });
      return { bz, log, io };
    };

    it('burns a wooden house down slowly, and leaves stone standing', () => {
      const L = house(), { bz, log } = rig(), wall = L.find((b) => b.type === 'wall');
      assert.ok(bz.light(wall, 0) && !bz.light(wall, 0) && !bz.light(L[0], 0));
      const seen = []; let most = 0;
      for (let t = 0; t < 900; t++) { bz.tick(1, L, [0.4, 0]); if (t % 30 === 29) seen.push(L.filter((b) => b.fire?.on).length); most = Math.max(most, L.filter((b) => b.fire?.on).length); }
      assert.ok(seen[0] <= 2, `time to act: ${seen}`); assert.ok(most <= 14);
      assert.ok(L.length <= 8 && log.fell === 16 - L.length, `most of it falls: ${L.length} left, ${seen}`); assert.equal(L.filter((b) => !fuelOf(b)).length, 4, 'the stone floor stands');
      const S = house('stone'), r = rig(); for (const b of S) assert.ok(!r.bz.light(b, 0));
    });
    it('can be put out by water or rain, or turned off', () => {
      const go = (f) => { const L = house(), r = rig(), w = L.find((b) => b.type === 'wall'); r.bz.light(w, 0); for (let t = 0; t < 30; t++) r.bz.tick(1, L, [0, 0]); f(r, L, w); return L; };
      const W = go(({ bz }, L, w) => { let n = 0; while (w.fire.on && n < 30) { bz.douse(L, w.x, 1, w.z); n++; } assert.ok(n <= 7, `${n} splashes`); for (const b of L) if (b.fire?.on) for (let i = 0; i < 7; i++) bz.douse(L, b.x, b.y + 0.5, b.z); });
      assert.equal(W.length, 16); assert.ok(W.every((b) => !b.fire?.on)); assert.ok(refundPart(W.find((b) => b.fire?.p > 0.1)) < 0.9);
      const R = go(({ bz, io }, L) => { io.rain = 0.8; for (let t = 0; t < 120; t++) bz.tick(1, L, [0.5, 0]); }); assert.equal(R.length, 16); assert.ok(R.every((b) => !b.fire?.on));
      const O = go(({ bz }, L) => { for (let t = 0; t < 200; t++) bz.tick(1, L, [0.5, 0], false); }); assert.ok(O.length === 16 && O.every((b) => !b.fire?.on));
    });
    it('runs through a wood downwind and dies out before it takes everything', () => {
      const rows = [];
      for (const [seed, wind, rain] of [[3, 0.2, 0], [5, 0.6, 0], [9, 0.6, 0], [11, 0.9, 0], [3, 0.6, 0.9]]) {
        const rnd = rng(seed * 991), chunk = { nodes: [] };
        for (let x = -60; x <= 60; x += 9) for (let z = -60; z <= 60; z += 9) chunk.nodes.push({ id: `${x},${z}`, name: 'Oak', type: 'tree', bufKind: 'oaks', x: x + rnd() * 6, y: 0, z: z + rnd() * 6, r: 0.4 + rnd() * 0.5, hp: 9, maxHp: 9, drops: { wood: 2 } });
        const burning = createBurning({ rain: () => rain, paint: () => {}, crown: () => [0, 0, 0] }), { bz, io } = rig({ burning, chunks: [chunk] }, seed); io.rain = rain;
        burning.ignite(chunk, chunk.nodes.find((n) => Math.hypot(n.x, n.z) < 8));
        let t = 0; for (; t < 3000 && burning.live.length; t++) { burning.update(1); bz.tick(1, [], [wind, 0]); }
        const B = burning.export().map(([id]) => chunk.nodes.find((n) => n.id === id));
        rows.push([wind, rain, B.length, t, Math.round(B.reduce((a, n) => a + n.x, 0) / B.length)]);
      }
      if (process.env.SHOW) console.log(JSON.stringify(rows));
      assert.ok(rows.every((r) => r[2] < 60 && r[3] < 1500), JSON.stringify(rows)); assert.ok(rows.slice(1, 4).some((r) => r[2] > 2), JSON.stringify(rows)); assert.ok(rows[4][2] <= 3);
    });
    it('keeps a fire in the save only if it is sound', () => {
      const ok = { type: 'wall', matTier: 'wood', fire: { on: true, p: 0.4, heat: 0, soak: 0, age: 9, glow: 1, gen: 0 } };
      assert.ok(cleanFire(structuredClone(ok)).fire && burnAux(ok) > 100);
      for (const f of [null, 5, {}, { ...ok.fire, p: 'x' }]) assert.ok(!('fire' in cleanFire({ type: 'wall', fire: f })));
      assert.ok(!('fire' in cleanFire({ ...structuredClone(ok), matTier: 'stone' }))); assert.equal(burnAux({ type: 'wall' }), 0);
      for (const k of Object.keys(FUEL)) assert.ok(BUILD_PIECES.some((p) => p.id === k), k);
    });
  });

  it('brings a dry storm now and then, with lightning and hardly any rain', () => {
    let dry = 0, all = 0;
    for (let s = 1; s <= 12; s++) {
      const w = createWeather(s * 7919);
      for (let t = 0; t < 3600; t += 4) { w.step(4, 0, 0); if (w.here.storm > 0.5) { all++; if (w.here.rain < 0.3) { dry++; assert.equal(w.name(), 'Dry Storm'); } } }
    }
    assert.ok(all > 100 && dry / all > 0.1 && dry / all < 0.45, `${dry} of ${all}`);
    const w = createWeather(3); assert.ok(w.force('drystorm')); run(w, 30);
    assert.ok(w.here.rain < 0.1 && w.here.storm > 0.95); assert.equal(w.forecast(0, 2, 0, [0])[0].name, 'Dry Storm');
    let n = 0; for (let i = 0; i < 50; i++) if (w.strike(0, 0, Math.random)) n++;
    assert.ok(n > 40);
  });

  it('strikes only inside storms', () => {
    const w = createWeather(3); w.force('fair'); run(w, 30);
    for (let i = 0; i < 300; i++) assert.equal(w.strike(0, 0, Math.random), null);
    w.force('storm'); run(w, 30); let n = 0;
    for (let i = 0; i < 300; i++) { const s = w.strike(0, 0, Math.random); if (s) { n++; assert.ok(Math.abs(Math.hypot(s.x, s.z) - s.dist) < 1e-6 && s.dist < 8000); } }
    assert.ok(n > 280);
  });

  it('can be held at a preset and let go, and survives a save', () => {
    const w = createWeather(3);
    assert.equal(w.force('hail'), false);
    for (const k of Object.keys(PRESETS)) { w.force(k); run(w, 40); assert.ok(Math.abs(w.here.cover - PRESETS[k].cover) < 0.01, k); }
    w.force(null); run(w, 40);
    assert.equal(w.forced, null);
    const b = createWeather(3, JSON.parse(JSON.stringify(w.export())));
    assert.deepEqual(b.state, w.state); assert.equal(b.severity(500, 900), w.severity(500, 900));
    assert.ok(Number.isFinite(createWeather(3, { t: 'x' }).severity(0, 0)), 'a damaged save starts afresh');
  });
});
