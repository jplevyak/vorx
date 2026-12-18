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
import { meshOak, meshPine, meshFern } from '../src/world/meshes.js';
import { CHK } from '../src/engine/math.js';
import { GRASS, clearGrass, grassBlades, grassIndices, packGrass } from '../src/world/grass.js';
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

describe('Chunk worker', () => {
  it('posts a cloneable result, for several chunks in a row', async () => {
    const { GN, NY, CHK, MG, VS, OY } = await import('../src/engine/math.js');
    const { landH } = await import('../src/world/terrain.js');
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
