// ============================================================================
// planting: fruit and nuts put in the ground by hand, and the trees that come of them
// ============================================================================
import { hypot, max, min, qAxis, round } from '../engine/math.js';
import { FRUITS, TREE_SHAPES, fruitSeed } from './fruits.js';

export const GROW = 2160; // seconds from seed to first fruit: three days
const STEP = 24; // a growing tree is redrawn this often
const SEEDLING = 0.3; // smaller than this it can be dug up again, seed and all

// the tree a fruit grows into: the local kind where there is one. Tended trees are never the abandoned sort. -1: not a seed
export function seedKind(item, home) {
  const own = FRUITS.findIndex((f) => f.id === item && f.home === home && home !== 'warzone');
  return own >= 0 ? own : FRUITS.findIndex((f) => f.id === item);
}
export const homeOf = (card) => (card.ring === 0 ? 'isles' : card.dominant);

// how far from another tree to plant: crowns may touch, not merge
export const spacing = (k) => TREE_SHAPES[FRUITS[k].shape].reach * 1.4;

export const grown = (p) => p.age >= GROW;
export const scaleOf = (p) => p.size * (0.12 + 0.88 * min(1, p.age / GROW));

// what a planted tree is at its present age
function stats(p) {
  const f = FRUITS[p.k], S = TREE_SHAPES[f.shape], sc = scaleOf(p), ripe = grown(p), small = sc < SEEDLING, n = max(1, round(f.qty * p.size));
  return {
    sc, name: ripe ? f.name : small ? `${f.name} Seedling` : `Young ${f.name}`, r: S.r * sc, h: S.tall * sc, maxHp: max(4, round(S.hp * sc)),
    drops: { wood: max(1, round(S.wood * sc)), ...(ripe ? { [f.id]: n } : small ? { [f.id]: 1 } : {}) },
    fruit: ripe ? { item: f.id, n, plural: f.plural } : undefined,
    minutes: ripe ? 0 : max(1, round((GROW - p.age) / 60)), // until it bears
    top: p.y + S.trunk[0] * sc, girth: S.trunk[1] * sc,
  };
}

// chunkAt(x, z): the loaded chunk there, if any. add(chunk, kind, instance): draw one more tree, returning its place in the list.
// resize(chunk, node, scale, bears): draw it at its new size. burnt(id): fire has been at it, and it grows no more
export function createPlanting({ chunkAt, add, resize, burnt }, saved) {
  const plants = new Map(); // id -> { id, k, x, y, z, yaw, tint, size, age }
  const idAt = (x, z) => `pt:${x.toFixed(1)}:${z.toFixed(1)}`;
  if (Array.isArray(saved)) for (const s of saved) {
    if (!Array.isArray(s) || s.length < 8 || !s.slice(1, 8).every(Number.isFinite)) continue;
    const [item, x, y, z, yaw, tint, size, age, home] = s, k = seedKind(item, home);
    if (k >= 0) plants.set(idAt(x, z), { id: idAt(x, z), k, x, y, z, yaw, tint, size: min(1.5, max(0.5, size)), age: max(0, age) });
  }

  function put(chunk, p) {
    const s = stats(p), q = qAxis(0, 1, 0, p.yaw), capRefs = [], { cap } = chunk.propCol, cells = round(Math.sqrt(cap.length)), w = chunk.size / cells;
    const cell = (v) => min(cells - 1, max(0, Math.floor(v / w))), R = TREE_SHAPES[FRUITS[p.k].shape].trunk[1] * p.size; // room for the grown trunk
    const lx = p.x - chunk.ci * chunk.size, lz = p.z - chunk.cj * chunk.size;
    for (let cz = cell(lz - R); cz <= cell(lz + R); cz++) for (let cx = cell(lx - R); cx <= cell(lx + R); cx++) {
      const c = cx + cells * cz, old = cap[c], more = new Float32Array(old.length + 7);
      more.set(old); more.set([p.x, p.y, p.z, p.x, s.top, p.z, s.girth], old.length);
      cap[c] = more; capRefs.push([c, old.length]);
    }
    const instIdx = add(chunk, p.k, [p.x, p.y, p.z, s.sc, q[0], q[1], q[2], q[3], 27, fruitSeed(p.k, p.tint), +grown(p), 0]);
    const nd = { id: p.id, name: s.name, type: 'tree', x: p.x, y: p.y, z: p.z, r: s.r, h: s.h, hp: s.maxHp, maxHp: s.maxHp, drops: s.drops, ...(s.fruit ? { fruit: s.fruit, ripe: true } : { minutes: s.minutes }), bufKind: 'fruitTrees', variant: p.k, instIdx, sphRefs: [], capRefs, dead: false };
    chunk.nodes.push(nd);
    return nd;
  }
  function regrow(chunk, nd, p) {
    const s = stats(p);
    nd.hp = min(s.maxHp, nd.hp + max(0, s.maxHp - nd.maxHp)); // a chopped one keeps its cuts
    Object.assign(nd, { name: s.name, r: s.r, h: s.h, maxHp: s.maxHp, drops: s.drops, minutes: s.minutes });
    if (s.fruit) { nd.fruit = s.fruit; nd.ripe = true; }
    for (const [c, o] of nd.capRefs) { chunk.propCol.cap[c][o + 4] = s.top; chunk.propCol.cap[c][o + 6] = s.girth; }
    resize(chunk, nd, s.sc, grown(p));
  }

  return {
    plant(k, x, y, z, rnd = Math.random) {
      const id = idAt(x, z), chunk = chunkAt(x, z);
      if (!chunk || plants.has(id)) return null;
      const p = { id, k, x, y: y - 0.04, z, yaw: rnd() * Math.PI * 2, tint: rnd(), size: 0.9 + 0.25 * rnd(), age: 0 };
      plants.set(id, p);
      return put(chunk, p);
    },
    tick(dt) {
      for (const p of plants.values()) {
        if (grown(p) || burnt(p.id)) continue;
        const was = Math.floor(p.age / STEP);
        p.age = min(GROW, p.age + dt);
        if (Math.floor(p.age / STEP) === was && !grown(p)) continue;
        const chunk = chunkAt(p.x, p.z), nd = chunk?.nodes.find((n) => n.id === p.id && !n.dead);
        if (nd) regrow(chunk, nd, p);
      }
    },
    // a chunk has come into view. Before the orchard's and the fire's own restore, which look for these trees
    restore(chunk) { for (const p of plants.values()) if (Math.floor(p.x / chunk.size) === chunk.ci && Math.floor(p.z / chunk.size) === chunk.cj) put(chunk, p); },
    forget: (id) => plants.delete(id), // true if it was one of these
    // too near another tree, or null
    crowded: (k, x, z, nodes) => nodes.find((n) => n.type === 'tree' && !n.dead && hypot(n.x - x, n.z - z) < (n.bufKind === 'fruitTrees' ? max(spacing(k), spacing(n.variant)) : spacing(k))) || null,
    count: () => plants.size,
    export: () => [...plants.values()].map((p) => [FRUITS[p.k].id, p.x, p.y, p.z, p.yaw, p.tint, p.size, round(p.age), FRUITS[p.k].home]),
  };
}
