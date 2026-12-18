import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ITEMS, RECIPES, WORKBENCH_RECIPES, ALCHEMY_RECIPES, COOKING_RECIPES,
} from '../src/game/items.js';
import { MOB_DEFS, SPAWNER_DEFS } from '../src/game/encounters.js';
import { BUILD_PIECES, BUILD_MATERIALS, computePowerLinks } from '../src/game/buildings.js';
import {
  POWER_GEN, POWER_USE, MACHINE_RECIPES, STORAGE_CAP, bufTotal, ensureMachineState, tickFactory,
} from '../src/game/factory.js';
import { validateSaveData } from '../src/engine/save.js';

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
