// ============================================================================
// Web Worker for off-thread procedural chunk meshing, props, fauna & collision
// ============================================================================
import { CHK, GN, MG, NY, VS } from '../engine/math.js';
import { setHarvestedList } from '../engine/save.js';
import { sightsOf } from '../game/dish.js';
import { keepNews, takeNews } from './memo.js';
import { outpostById } from './outposts.js';
import { groundMap } from './water.js';
import { buildCollide, buildTerrain, chunkPrims, makeChunk } from './world.js';

function drain(gen) {
  let r;
  do { r = gen.next(); } while (!r.done);
  return r.value;
}

function cleanDensity(D) {
  const S = GN * NY, R = new Uint8Array(D.length), O = [1, -1, GN, -GN, S, -S], b = new Uint8Array(GN), L = [];
  for (let i = 0, z = 0; i < D.length; z++) {
    b.fill(1);
    for (let y = 0; y < NY; y++) {
      for (let x = 0; x < GN; x++, i++) {
        if (D[i] <= 0) b[x] = 0;
        else if (b[x] || x === 0 || x === GN - 1 || z === 0 || z === GN - 1) R[i] = 1;
        else L.push(i);
      }
    }
  }
  for (let k = 1; k; L.reverse()) {
    k = 0;
    for (const i of L) if (!R[i] && O.some((o) => R[i + o])) R[i] = k = 1;
  }
  for (const i of L) if (!R[i]) D[i] = -D[i];
}

function collectBuffers(val, out) {
  if (!val || typeof val !== 'object') return;
  if (val instanceof ArrayBuffer) { out.add(val); return; }
  if (ArrayBuffer.isView(val)) { out.add(val.buffer); return; }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) collectBuffers(val[i], out);
    return;
  }
  for (const k of Object.keys(val)) collectBuffers(val[k], out);
}

keepNews();
self.onmessage = (e) => {
  const { id, ci, cj, D, harvested, look, outpost } = e.data;
  try {
    if (outpost) { self.postMessage({ id, plan: outpostById(outpost).plan(), news: takeNews() }); return; }
    if (!D) { // before the rock is made: the ground it is made to, and the shapes in it
      const H = groundMap(GN, GN, ci * CHK - MG * VS, cj * CHK - MG * VS, VS);
      self.postMessage({ id, ground: { H, pr: chunkPrims(ci, cj) }, news: takeNews() }, [H.buffer]);
      return;
    }
    if (harvested) setHarvestedList(harvested);
    cleanDensity(D);
    const col = drain(buildCollide(D));
    const terrain = drain(buildTerrain(D, ci, cj));
    const Wd = drain(makeChunk(D, terrain, ci, cj));
    if (look) { self.postMessage({ id, sights: sightsOf(Wd), news: takeNews() }); return; } // only asked who lives there
    // Send only what uploadChunk reads. terrain.smp is a closure, which postMessage cannot clone.
    const { vb, ib, nv, start, lo, hi } = terrain;
    const T = { vb, ib, nv, start, lo, hi };
    const xfer = new Set();
    collectBuffers(col, xfer);
    collectBuffers(T, xfer);
    collectBuffers(Wd, xfer);
    self.postMessage({ id, col, T, Wd, news: takeNews() }, Array.from(xfer));
  } catch (err) {
    self.postMessage({ id, error: err?.message || String(err) });
  }
};
