// ============================================================================
// procedural world layout + chunk content generation
// ============================================================================
import { LV, THIN } from '../engine/quality.js';
import {
  ceil, sin, cos, sqrt, min, max, abs, floor, PI, pow, atan2, hypot, round,
  TAU, rnd, rr, rseed, clamp, mix, sstep, fract, hash1, ihash, fbm,
  qAxis, qMul, qRand, qFromY, qRot,
  NY, VS, OY, CHK, CVX, MG, GN, CELLS, CELLW, NCHUNK,
  surfaceNets, sampler3,
} from '../engine/math.js';
import { cityAt, cityCuts } from './cities.js';
import { onOutpost } from './outposts.js';
import { onRoad, roadRuin } from './roads.js';
import { wrecksNear } from './wrecks.js';
import { caveCuts, cavesNear, lodesNear } from './caves.js';
import { HUNTERS } from '../game/sharks.js';
import { REEF, REEF_KINDS } from '../game/reeflife.js';
import { fbm2, hash2u, landH, biomeAt, biomeSpec, cardinalAt, findSpawn, isStarterZone, isleWay } from './terrain.js';
import { inOutcrop, outcropCuts, outcropsNear } from './outcrops.js';
import { ARCHIPELAGO_R, treeRingAt } from './rings.js';
import { isWet, waterAt } from './water.js';
import { isHarvested } from '../engine/save.js';
import { pickLoreForLocation, CASTAWAY_JOURNALS } from '../game/lore.js';
import { SPAWNER_DEFS, menace, pickSpawnerKind, pickSolitaryMob } from '../game/encounters.js';
import { buildDungeonInChunk, isInsideDungeon } from './dungeons.js';
import { GIANT, LANDMARKS, bellOf, onPlace, placesNear } from './places.js';
import { LEADER, catOf, coatSeed, wolvesOf } from '../game/breeds.js';
import { packGrass } from './grass.js';
import { HERBS } from './herbs.js';
import { FLOWERS, FLOWER_FAR, FLOWER_MESHES, bloomOdds, bloomsAt, meshIndex, pickBloom, seedOf } from './flowers.js';
import { trunkOf } from './trunks.js';
import { BRANCHES, branchKind } from './branches.js';
import { NESTS, creatureSeed } from './creatures.js';
import { FRUITS, TREE_SHAPES, YOUNG, fruitSeed, fruitsAt } from './fruits.js';

// Mystic/crystal region intensity (both on land and underwater)
export const zoneP = (x, z) => biomeAt(x, z).mystic;
export const magAt = (x, z) => {
  const m = sstep(0.54, 0.68, fbm(x * 0.03, 7, z * 0.03, 3)) * 0.9;
  return m * sstep(0.3, 0.55, fbm(x * 0.17, 1, z * 0.17, 2) + m * 0.25);
};

// Seed-agnostic coastal beach/meadow spawn position
export const SPAWN_XZ = findSpawn();

// Procedural rock primitives per chunk (deterministic by chunk coords)
const PCELL = 56;
export function chunkPrims(ci, cj) {
  const x0 = ci * CHK, x1 = x0 + CHK, z0 = cj * CHK, z1 = z0 + CHK, mg = MG * VS;
  const hit = (ax, az, bx, bz, r) =>
    min(ax, bx) - r < x1 + mg && max(ax, bx) + r > x0 - mg &&
    min(az, bz) - r < z1 + mg && max(az, bz) + r > z0 - mg;

  const mesas = [], arches = [];
  for (let a = floor((x0 - 90) / PCELL); a <= floor((x1 + 90) / PCELL); a++) {
    for (let b = floor((z0 - 90) / PCELL); b <= floor((z1 + 90) / PCELL); b++) {
      const r = (k) => ihash(a, b, 20 + k);
      const ax = (a + r(1)) * PCELL, az = (b + r(2)) * PCELL;
      if (r(0) > 0.55 || hypot(ax, az) < 110) continue;
      const ang = r(3) * TAU;
      const len = r(4) < 0.5 ? 0 : 8 + r(5) * 18;
      const rad = 6 + r(6) * 6;
      const over = r(8) * 6;
      const m = [ax, az, ax + cos(ang) * len, az + sin(ang) * len, rad, -30 + r(7) * 24, over, r(9) * 3];
      if (hit(m[0], m[1], m[2], m[3], rad + over + 26)) mesas.push(m);
    }
  }
  for (let a = ci - 1; a <= ci + 1; a++) {
    for (let b = cj - 1; b <= cj + 1; b++) {
      const r = (k) => ihash(a, b, 60 + k);
      const x = (a + 0.15 + r(1) * 0.7) * CHK, z = (b + 0.15 + r(2) * 0.7) * CHK;
      if (r(0) > 0.3 || hypot(x, z) < 110) continue;
      const m = [x, -45 + r(3) * 5 - 2, z, r(4) * PI, 8 + r(5) * 6, 1.8 + r(6) * 1, 1.2];
      if (hit(x, z, x, z, m[4] + m[5] + 26)) arches.push(m);
    }
  }

  const a = [];
  for (const m of mesas) a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7]);
  for (const m of arches) a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], 0);
  const cuts = [...caveCuts(ci, cj, mg), ...cityCuts(ci, cj, mg)]; a.push(...cuts); // no cave comes near a city, so a chunk has the one or the other
  const crops = outcropCuts(ci, cj, mg); a.push(...crops);

  return {
    data: new Float32Array(a.length ? a : [0, 0, 0, 0]),
    n: [mesas.length, arches.length, cuts.length / 8, crops.length / 8],
  };
}

// ---------------------------------------------------------------- terrain mesh from a chunk's density grid
export function* buildTerrain(D, ci, cj) {
  const gx0 = ci * CHK - MG * VS, gz0 = cj * CHK - MG * VS, X0 = ci * CHK, Z0 = cj * CHK;
  const sn = yield* surfaceNets(D, GN, NY, GN, MG, MG + CVX, MG, MG + CVX);
  const map = new Int32Array(sn.nv).fill(-1);
  let nv = 0;
  for (let i = 0; i < sn.ni; i++) if (map[sn.idx[i]] < 0) map[sn.idx[i]] = nv++;
  const gp = new Float32Array(nv * 3);
  for (let k = 0; k < sn.nv; k++) {
    const m = map[k];
    if (m >= 0) {
      gp[m * 3] = sn.pos[k * 3];
      gp[m * 3 + 1] = sn.pos[k * 3 + 1];
      gp[m * 3 + 2] = sn.pos[k * 3 + 2];
    }
  }
  const smp = sampler3(D, GN, NY, GN);
  const vb = new ArrayBuffer(nv * 16), vf = new Float32Array(vb), v8 = new Int8Array(vb);
  const wp = new Float32Array(nv * 3), wn = new Float32Array(nv * 3), core = [];
  for (let k = 0; k < nv; k++) {
    if (!(k & 4095)) yield;
    const x = gp[k * 3], y = gp[k * 3 + 1], z = gp[k * 3 + 2], e = 0.8;
    let nx = smp(x - e, y, z) - smp(x + e, y, z);
    let ny = smp(x, y - e, z) - smp(x, y + e, z);
    let nz = smp(x, y, z - e) - smp(x, y, z + e);
    const l = hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const X = gx0 + x * VS, Y = OY + y * VS, Z = gz0 + z * VS;
    wp[k * 3] = vf[k * 4] = X;
    wp[k * 3 + 1] = vf[k * 4 + 1] = Y;
    wp[k * 3 + 2] = vf[k * 4 + 2] = Z;
    wn[k * 3] = nx; wn[k * 3 + 1] = ny; wn[k * 3 + 2] = nz;
    v8[k * 16 + 12] = round(nx * 127);
    v8[k * 16 + 13] = round(ny * 127);
    v8[k * 16 + 14] = round(nz * 127);
    v8[k * 16 + 15] = 127;
    if (X >= X0 && X < X0 + CHK && Z >= Z0 && Z < Z0 + CHK) core.push(k * 3);
  }
  const nq = sn.ni / 6, key = new Uint8Array(nq), cnt = new Uint32Array(CELLS * CELLS + 1);
  const lo = new Float32Array(CELLS * CELLS).fill(1e9), hi = new Float32Array(CELLS * CELLS).fill(-1e9);
  for (let q = 0; q < nq; q++) {
    const a = map[sn.idx[q * 6]] * 3;
    const c = clamp(floor((wp[a] - X0) / CELLW), 0, CELLS - 1) + CELLS * clamp(floor((wp[a + 2] - Z0) / CELLW), 0, CELLS - 1);
    key[q] = c;
    cnt[c + 1]++;
    for (let j = 0; j < 6; j++) {
      const y = wp[map[sn.idx[q * 6 + j]] * 3 + 1];
      if (y < lo[c]) lo[c] = y;
      if (y > hi[c]) hi[c] = y;
    }
  }
  for (let c = 0; c < CELLS * CELLS; c++) cnt[c + 1] += cnt[c];
  const ib = new Uint32Array(sn.ni), fill = cnt.slice();
  for (let q = 0; q < nq; q++) {
    const o = fill[key[q]]++ * 6;
    for (let j = 0; j < 6; j++) ib[o + j] = map[sn.idx[q * 6 + j]];
  }
  return { vb, ib, nv, wp, wn, smp, start: cnt, lo, hi, core: Uint32Array.from(core) };
}

// Sparse 4x4x4-voxel brick SDF for smooth terrain collision
export const BX = CVX / 4, BY = NY / 4;
const CGS = new Int8Array(64 * BX * BX * BY);
export function* buildCollide(D) {
  const CI = new Uint16Array(BX * BX * BY), S = GN * NY;
  let n = 0;
  for (let bz = 0; bz < BX; bz++) {
    yield;
    for (let by = 1; by < BY - 1; by++) {
      for (let bx = 0; bx < BX; bx++) {
        let lo = 127, hi = -127;
        for (let z = 0; z < 4; z++) {
          for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
              const i = MG + bx * 4 + x + GN * (by * 4 + y + NY * (MG + bz * 4 + z));
              const gz = D[i + S] - D[i - S], gx = D[i + 1] - D[i - 1], g = D[i + GN] - D[i - GN];
              const l = sqrt(gx * gx + g * g + gz * gz) / 1.5;
              const q = round(clamp(D[i] / max(l, 0.05), -1, 1) * 127);
              CGS[n * 64 + x + 4 * y + 16 * z] = q;
              if (q < lo) lo = q;
              if (q > hi) hi = q;
            }
          }
        }
        CI[bx + BX * (by + BY * bz)] = lo === hi && lo * lo === 16129 ? +(lo > 0) : (n++, n + 1);
      }
    }
  }
  return { CI, CG: CGS.slice(0, n * 64) };
}

// ---------------------------------------------------------------- procedural chunk content
// Sizes at scale 1: the widest land rock mesh; and per plant the reach of its leaves, how high they are there, and its base
export const ROCK_R = 1.1;
export const PLANT_SHAPE = { ferns: [1.35, 0.35, 0.2], elephantEars: [2.1, 0.45, 0.3], fronds: [1.06, 0.04, 1.06] };
export function* makeChunk(D, T, ci, cj) {
  const gx0 = ci * CHK - MG * VS, gz0 = cj * CHK - MG * VS;
  const X0 = ci * CHK, Z0 = cj * CHK, X1 = X0 + CHK, Z1 = Z0 + CHK;
  const gi = (x, y, z) => x + GN * (y + NY * z);
  const smp = T.smp;
  const Dw = (x, y, z) => smp((x - gx0) / VS, (y - OY) / VS, (z - gz0) / VS);
  const nCells = CELLS * CELLS;
  const cellOf = (x, z) => clamp(floor((x - X0) / CELLW), 0, CELLS - 1) + CELLS * clamp(floor((z - Z0) / CELLW), 0, CELLS - 1);
  const inC = (x, z) => x >= X0 && x < X1 && z >= Z0 && z < Z1;
  const cs = (n) => rseed(Math.imul(n, 73856093) ^ Math.imul(ci, 19349663) ^ Math.imul(cj, 83492791));
  const AREA = CHK * CHK / (PI * 170 * 170);
  const core = T.core, nCore = core.length;
  const nearSpawn = (x, z, r = 6) => hypot(x - SPAWN_XZ[0], z - SPAWN_XZ[1]) < r;

  const big = Array.from({ length: nCells }, () => []);
  const small = Array.from({ length: nCells }, () => []);
  let nth = 0;
  const leaf = (L, x, y, z, len, yaw, tilt, wid, hA, type, s1, s2, bend) => {
    if (type === 1 || !(nth++ % THIN)) {
      L[cellOf(x, z)].push(x, y, z, len, yaw, tilt, type === 1 ? wid : wid * (1 + LV / 2), hA, type, s1, s2, bend);
    }
  };
  const glints = Array.from({ length: nCells }, () => []);
  const glint = (...a) => { nth++ % THIN || glints[cellOf(a[0], a[2])].push(...a); };
  const solids = [];
  const props = Array.from({ length: 6 }, () => Array.from({ length: nCells }, () => []));
  const wrecks = wrecksNear(X0 + CHK / 2, Z0 + CHK / 2, CHK); // rocks and coral keep off their strongboxes
  const solid = (mesh, x, y, z, sc, q, mat, seed, ts = 1, bob = 0) => {
    if ((mat === 1 || mat === 4 || mat === 5) && wrecks.some((w) => hypot(w.box.x - x, w.box.z - z) < 1.1 + sc * 1.2)) return;
    (mesh > 3 && mesh < 10 ? props[mesh - 4][cellOf(x, z)] : (solids[mesh] ||= [])).push(x, y, z, sc, q[0], q[1], q[2], q[3], mat, seed, ts, bob);
  };
  const chunks = Array.from({ length: NCHUNK }, () => Array.from({ length: nCells }, () => []));
  const colSph = Array.from({ length: nCells }, () => []);
  const colCap = Array.from({ length: nCells }, () => []);
  const nodes = [];
  const addSph = (x, y, z, r) => {
    const refs = [];
    const x0 = clamp(floor((x - r - X0) / CELLW), 0, CELLS - 1);
    const x1 = clamp(floor((x + r - X0) / CELLW), 0, CELLS - 1);
    const z0 = clamp(floor((z - r - Z0) / CELLW), 0, CELLS - 1);
    const z1 = clamp(floor((z + r - Z0) / CELLW), 0, CELLS - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const cell = cx + CELLS * cz;
      refs.push([cell, colSph[cell].length]);
      colSph[cell].push(x, y, z, r);
    }
    return refs;
  };
  const addCap = (ax, ay, az, bx, by, bz, r) => {
    const refs = [];
    const x0 = clamp(floor((min(ax, bx) - r - X0) / CELLW), 0, CELLS - 1);
    const x1 = clamp(floor((max(ax, bx) + r - X0) / CELLW), 0, CELLS - 1);
    const z0 = clamp(floor((min(az, bz) - r - Z0) / CELLW), 0, CELLS - 1);
    const z1 = clamp(floor((max(az, bz) + r - Z0) / CELLW), 0, CELLS - 1);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const cell = cx + CELLS * cz;
      refs.push([cell, colCap[cell].length]);
      colCap[cell].push(ax, ay, az, bx, by, bz, r);
    }
    return refs;
  };
  const bubbles = [];
  const ruins = [[], [], [], [], []]; // 0=North, 1=South, 2=West, 3=East, 4=WarZone
  const kelpAbs = new Float32Array((GN / 2) * (NY / 2) * (GN / 2));

  // --- surface queries
  const fl = [];
  const floorsAt = (x, z) => {
    const ix = clamp(round((x - gx0) / VS), 1, GN - 2), iz = clamp(round((z - gz0) / VS), 1, GN - 2);
    fl.length = 0;
    let ceilY = 3;
    for (let gy = NY - 2; gy >= 0; gy--) {
      const d = D[gi(ix, gy, iz)], da = D[gi(ix, gy + 1, iz)];
      if (da <= 0 && d > 0) {
        const y = OY + (gy + d / (d - da)) * VS;
        fl.push(y, min(ceilY, 0) - y);
      } else if (da > 0 && d <= 0) {
        ceilY = OY + (gy + 0.5) * VS;
      }
    }
    return fl;
  };
  const grad = (x, y, z) => {
    const e = 0.6;
    let nx = Dw(x - e, y, z) - Dw(x + e, y, z);
    let ny = Dw(x, y - e, z) - Dw(x, y + e, z);
    let nz = Dw(x, y, z - e) - Dw(x, y, z + e);
    const l = hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
  const snap = (x, y, z, n) => {
    let px = x + n[0] * 2.5, py = y + n[1] * 2.5, pz = z + n[2] * 2.5, prev = Dw(px, py, pz);
    if (prev > 0) return null;
    for (let i = 0; i < 24; i++) {
      const qx = px - n[0] * 0.25, qy = py - n[1] * 0.25, qz = pz - n[2] * 0.25, d = Dw(qx, qy, qz);
      if (d > 0) {
        const t = prev / (prev - d);
        const p = [mix(px, qx, t), mix(py, qy, t), mix(pz, qz, t)];
        return p.concat(grad(p[0], p[1], p[2]));
      }
      px = qx; py = qy; pz = qz; prev = d;
    }
    return null;
  };
  const pickV = () => core[(rnd() * nCore) | 0];
  const tangent = (n) => {
    let t = abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0];
    const l = hypot(...t);
    t = t.map((v) => v / l);
    return [t, [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]];
  };

  // --- kelp columns
  const column = (x, y, z, H, kind, dens = 1) => {
    const strands = 2 + (rnd() < 0.6) + (rnd() < 0.3), ph = rnd() * TAU, tw = rr(0.1, 0.28), sr = rr(0.2, 0.55), sc = rr(0.75, 1.25);
    const la = rnd() * TAU, lm = rr(0, 0.11), full = rr(0.55, 1.3) * dens;
    const stem = (s, h) => {
      const a = ph + s * TAU / strands + h * tw, r = sr * (1 - 0.6 * h / H), ln = lm * h * h / H;
      return [x + cos(a) * r + cos(la) * ln, z + sin(a) * r + sin(la) * ln, a];
    };
    for (let s = 0; s < strands; s++) {
      for (let h = 0; h < H - 1; h += 1.7) {
        const p = stem(s, h);
        leaf(big, p[0], y + h, p[1], 2.1, p[2] + PI / 2, 0.1, 0.17, h, 1, rnd(), rnd(), 0.3);
      }
    }
    const n = floor(H * 30 * full);
    for (let i = 0; i < n; i++) {
      const t = pow(rnd(), 0.9), h = t * H, p = stem((rnd() * strands) | 0, h);
      const L = ((0.55 + 0.75 * rnd() * rnd()) * (1 - 0.5 * t * t) * sc + 0.25) * (kind === 1 ? 1.25 : 1.15);
      const tilt = mix(rr(0.4, 1.0), rr(0.15, 0.45), t);
      const type = kind === 1 ? (rnd() < 0.8 ? 3 : 4) : kind === 2 ? (rnd() < 0.5 ? 4 : 0) : 0;
      leaf(big, p[0], y + h, p[1], L, rnd() * TAU, tilt, L * (kind === 1 ? rr(0.09, 0.13) : rr(0.15, 0.21)) + 0.03, h, type, rnd(), rnd(), rr(0.38, 0.95));
    }
    for (let i = floor(H * (kind === 1 ? 16 : 13)); i > 0; i--) {
      const h = rnd() * H, a = rnd() * TAU, r = rr(0.15, 0.8) * (1 - 0.5 * h / H), ln = lm * h * h / H;
      glint(x + cos(a) * r + cos(la) * ln, y + h, z + sin(a) * r + sin(la) * ln, h, rnd(), kind === 1 ? rnd() : rnd() * 0.6, rr(0.018, 0.05), 0);
    }
    const hx = round((x - gx0) / VS / 2), hz = round((z - gz0) / VS / 2);
    for (let hy = floor((y - OY) / VS / 2); hy <= floor((y + H - OY) / VS / 2); hy++) {
      if (hy >= 0 && hy < NY / 2 && hx > 0 && hx < GN / 2 - 1 && hz > 0 && hz < GN / 2 - 1) {
        kelpAbs[hx + (GN / 2) * (hy + (NY / 2) * hz)] += 0.17;
      }
    }
  };

  const kelpDens = (x, z) => sstep(0.52, 0.64, fbm(x * 0.022, 4, z * 0.022, 3)) * 0.55;
  const occ = new Set();
  const tryColumn = (x, z, kind) => {
    const key = floor(x / 2.3) * 4096 + floor(z / 2.3);
    if (occ.has(key)) return;
    const f = floorsAt(x, z);
    const c = [];
    for (let i = 0; i < f.length; i += 2) if (f[i + 1] > 9) c.push(i);
    if (!c.length) return;
    const i = c[(rnd() * c.length) | 0], y = f[i];
    if (grad(x, y, z)[1] < 0.55) return;
    occ.add(key);
    column(x, y - 0.3, z, min(f[i + 1] - rr(0.8, 5), rr(15, 40)), kind, 1);
  };

  cs(2);
  for (let i = 0; i < 15000 * AREA; i++) {
    if (!(i & 255)) yield;
    const x = X0 + rnd() * CHK, z = Z0 + rnd() * CHK;
    if (rnd() < kelpDens(x, z)) tryColumn(x, z, zoneP(x, z) > 0.5 && rnd() < 0.5 ? 1 : rnd() < 0.03 ? 2 : 0);
  }

  // --- underwater ribbon leaves & ground cover
  const cluster = (x, y, z, n, type, lmin, lmax, wmin, wmax, tmax, sway) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = rnd() * 0.5, L = rr(lmin, lmax);
      leaf(big, x + cos(a) * r, y - 0.15, z + sin(a) * r, L, a, rr(0.05, tmax), rr(wmin, wmax), sway, type, rnd(), rnd(), rr(0.3, 0.8));
    }
  };
  cs(3);
  for (let i = 0; i < 32000 * AREA && nCore; i++) {
    if (!(i & 1023)) yield;
    const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2], ny = T.wn[k + 1];
    if (y > -6) continue;
    const zp = zoneP(x, z), u = rnd();
    if (ny > 0.75 && u < 0.05) cluster(x, y, z, 8 + (rnd() * 14 | 0), 2, 1.0, 3.0, 0.13, 0.26, 0.6, 2.5);
    else if (ny > 0.6 && u < 0.05 + 0.05 * max(zp, 0.2)) cluster(x, y, z, 10 + (rnd() * 18 | 0), rnd() < 0.8 ? 3 : 4, 0.9, 2.6, 0.14, 0.28, 0.9, 1.5);
    else if (ny < -0.35 && u < 0.4 * max(zp, 0.2)) {
      const n = 12 + (rnd() * 20 | 0);
      for (let j = 0; j < n; j++) leaf(big, x + rr(-0.6, 0.6), y + 0.2, z + rr(-0.6, 0.6), rr(0.8, 3.2), rnd() * TAU, PI - rr(0, 0.4), rr(0.08, 0.18), 0, zp > 0.3 || rnd() < 0.5 ? 6 : 0, rnd(), rnd(), rr(0.3, 0.6));
    } else if (ny > -0.2 && ny < 0.8 && u < 0.05) {
      const yaw = atan2(T.wn[k + 2], T.wn[k]), n = 5 + (rnd() * 7 | 0);
      for (let j = 0; j < n; j++) leaf(big, x, y, z, rr(0.5, 1.4), yaw + rr(-0.9, 0.9), rr(0.3, 1.1), rr(0.06, 0.12), 0.5, zp > 0.4 && rnd() < 0.6 ? 3 : 0, rnd(), rnd(), rr(0.2, 0.6));
    }
  }

  cs(5);
  for (let i = 0; i < 420000 * AREA && nCore; i++) {
    if (!(i & 1023)) yield;
    const k = pickV(), ny = T.wn[k + 1];
    if (ny < 0.72) continue;
    const x = T.wp[k] + rr(-0.45, 0.45), z = T.wp[k + 2] + rr(-0.45, 0.45), y = T.wp[k + 1];
    if (y > -4) continue;
    const m = magAt(x, z), zp = zoneP(x, z), u = rnd();
    if (m > 0.3 && u < m * 0.9) {
      for (let j = 0; j < 4; j++) leaf(small, x + rr(-0.1, 0.1), y - 0.05, z + rr(-0.1, 0.1), rr(0.12, 0.34), rnd() * TAU, rr(0.05, 0.75), rr(0.04, 0.08), 0, 5, rnd(), rnd(), rr(0.3, 0.7));
    } else if (u < m * 0.9 + 0.35 * max(zp, 0.4) * sstep(0.42, 0.6, fbm(x * 0.09, 9, z * 0.09, 2))) {
      for (let j = 0; j < 3; j++) leaf(small, x + rr(-0.1, 0.1), y - 0.05, z + rr(-0.1, 0.1), rr(0.25, 0.7), rnd() * TAU, rr(0.1, 0.8), rr(0.05, 0.1), 0, 7, rnd(), rnd(), rr(0.3, 0.8));
    }
  }

  // --- sponges and coral
  const spots = [];
  cs(6);
  for (let i = 0; i < 11000 * AREA && nCore; i++) {
    if (!(i & 1023)) yield;
    const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2];
    if (y > -8 || T.wn[k + 1] < -0.15 || rnd() > 0.45) continue;
    const n0 = [T.wn[k], T.wn[k + 1], T.wn[k + 2]], [t1, t2] = tangent(n0);
    const coral = T.wn[k + 1] > 0.85 || rnd() < 0.35;
    const cnt = coral ? 2 + (rnd() * 5 | 0) : 3 + (rnd() * 9 | 0), sd = rnd();
    for (let j = 0; j < cnt; j++) {
      const a = rr(-1, 1) * (0.5 + cnt * 0.13), b = rr(-1, 1) * (0.5 + cnt * 0.13);
      const s = snap(x + t1[0] * a + t2[0] * b, y + t1[1] * a + t2[1] * b, z + t1[2] * a + t2[2] * b, n0);
      if (!s) continue;
      let ux = s[3], uy = s[4] + (coral ? 0.9 : 1.1), uz = s[5];
      const l = hypot(ux, uy, uz);
      ux /= l; uy /= l; uz /= l;
      const q = qMul(qFromY(ux, uy, uz), qAxis(0, 1, 0, rnd() * TAU));
      const sc = coral ? rr(0.5, 1.5) : rr(0.35, 0.9) * (rnd() < 0.1 ? 1.6 : 1);
      solid(coral ? 7 + (rnd() * 3 | 0) : 4 + (rnd() * 3 | 0), s[0] - ux * 0.12 * sc, s[1] - uy * 0.12 * sc, s[2] - uz * 0.12 * sc, sc, q, coral ? 5 : 4, fract(sd + rr(-0.03, 0.03)), 1, 0);
    }
    if (!coral && rnd() < 0.25) spots.push([x + n0[0], y + n0[1] + 0.5, z + n0[2]]);
  }

  // --- underwater rocks & pebbles
  cs(9);
  for (let i = 0; i < 2400 * AREA && nCore; i++) {
    const k = pickV();
    if (T.wn[k + 1] < 0.7 || T.wp[k + 1] > -2) continue;
    const sc = rr(0.25, 1.3) * (rnd() < 0.1 ? 2 : 1);
    const ry = T.wp[k + 1] + sc * 0.2;
    solid(rnd() * 4 | 0, T.wp[k], ry, T.wp[k + 2], sc, qRand(), 1, rnd(), 1, 0);
    if (sc >= 0.45) addSph(T.wp[k], ry, T.wp[k + 2], sc * 0.82);
  }
  cs(10);
  for (let i = 0; i < 50000 * AREA && nCore; i++) {
    if (!(i & 1023)) yield;
    const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2], ny = T.wn[k + 1];
    if (y > -3 || (ny > 0.8 && rnd() < 0.6)) continue;
    const sc = (0.35 + 2.1 * pow(rnd(), 2.6)) * (ny > 0.8 ? 0.5 : 1), q = qRand();
    chunks[(sc > 1.15 ? 3 : 0) + (rnd() * 3 | 0)][cellOf(x, z)].push(x - T.wn[k] * sc * 0.3, y - ny * sc * 0.3, z - T.wn[k + 2] * sc * 0.3, sc, q[0], q[1], q[2], q[3], 1, rnd(), sc > 1.15 ? 0 : 96, 0);
  }
  cs(11);
  for (let i = 0; i < 140000 * AREA && nCore; i++) {
    if (!(i & 1023)) yield;
    const k = pickV(), x = T.wp[k] + rr(-0.4, 0.4), z = T.wp[k + 2] + rr(-0.4, 0.4), y = T.wp[k + 1];
    if (T.wn[k + 1] < 0.8 || y > -2) continue;
    const sc = 0.05 + 0.3 * pow(rnd(), 2), q = qRand();
    nth++ % THIN || chunks[6][cellOf(x, z)].push(x, y - sc * 0.25, z, sc, q[0], q[1], q[2], q[3], 1, rnd(), 44, 0);
  }

  // --- underwater bubbles
  cs(13);
  for (const v of spots) {
    if (rnd() >= 0.25 || !inC(v[0], v[2])) continue;
    const n = 70 + (rnd() * 60 | 0), y0 = v[1];
    for (let i = 0; i < n; i++) {
      const sz = rnd() < 0.24 ? rr(0.1, 0.3) : rr(0.025, 0.08);
      bubbles.push(v[0] + rr(-0.3, 0.3), y0, v[2] + rr(-0.3, 0.3), sz, rnd(), rr(1.1, 2.4) * (0.6 + sz * 3), -y0 - 0.2, rr(0.05, 0.16));
    }
  }

  // --- pack leaves
  const pack = (L, step = 1, wm = 1) => {
    let n = 0;
    const start = new Uint32Array(nCells + 1);
    for (let c = 0; c < nCells; c++) { start[c] = n; n += Math.ceil(L[c].length / 12 / step); }
    start[nCells] = n;
    const buf = new ArrayBuffer(n * 36), f = new Float32Array(buf), u8 = new Uint8Array(buf);
    const lo = new Float32Array(nCells).fill(1e9), hi = new Float32Array(nCells).fill(-1e9);
    let k = 0;
    for (let c = 0; c < nCells; c++) {
      const a = L[c];
      for (let i = 0; i < a.length; i += 12 * step, k++) {
        for (let j = 0; j < 8; j++) f[k * 9 + j] = a[i + j];
        f[k * 9 + 6] *= wm;
        u8[k * 36 + 32] = a[i + 8];
        u8[k * 36 + 33] = a[i + 9] * 255;
        u8[k * 36 + 34] = a[i + 10] * 255;
        u8[k * 36 + 35] = a[i + 11] * 255;
        const y = a[i + 1], l = a[i + 3];
        if (y - l < lo[c]) lo[c] = y - l;
        if (y + l > hi[c]) hi[c] = y + l;
      }
    }
    return { buf, n, start, lo, hi };
  };

  // --- half-res skylight & openness volume
  const hg = GN / 2, hy = NY / 2, hc = CVX / 2, volD = new Uint8Array(hc * hy * hc * 2);
  let Lp = new Float32Array(hg * hg).fill(1), Ln = new Float32Array(hg * hg), tmp = new Float32Array(hg * hg);
  for (let y = hy - 1; y >= 0; y--) {
    yield;
    for (let z = 0; z < hg; z++) for (let x = 0; x < hg; x++) {
      const i = x + hg * z;
      tmp[i] = (Lp[x > 0 ? i - 1 : i] + 2 * Lp[i] + Lp[x < hg - 1 ? i + 1 : i]) * 0.25;
    }
    for (let z = 0; z < hg; z++) for (let x = 0; x < hg; x++) {
      const i = x + hg * z;
      const b = (tmp[z > 0 ? i - hg : i] + 2 * tmp[i] + tmp[z < hg - 1 ? i + hg : i]) * 0.25;
      const g0 = gi(x * 2, y * 2, z * 2);
      const d = (D[g0] + D[g0 + 1] + D[g0 + GN] + D[g0 + GN + 1] + D[g0 + GN * NY] + D[g0 + GN * NY + 1] + D[g0 + GN * NY + GN] + D[g0 + GN * NY + GN + 1]) * 0.125;
      const l = b * clamp(0.5 - d / 1.5, 0, 1) * (1 - min(kelpAbs[x + hg * (y + hy * z)], 0.5));
      Ln[i] = l;
      const cx = x - MG / 2, cz = z - MG / 2;
      if (cx >= 0 && cx < hc && cz >= 0 && cz < hc) {
        const o = cx + hc * (y + hy * cz);
        volD[o * 2] = clamp(0.5 - d / 12, 0, 1) * 255;
        volD[o * 2 + 1] = min(1, b) * 255;
      }
    }
    const t = Lp; Lp = Ln; Ln = t;
  }

  // --- coastal palms, temperate/highland pine forests, meadow/woodland oaks & mana crystal clusters
  const palms = [], fanPalms = [], ferns = [], elephantEars = [], fronds = [[], [], []], skeletons = [];
  const pines = [[], [], []], oaks = [[], []], crystals = [];
  const crops = outcropsNear(X0 + CHK / 2, Z0 + CHK / 2, CHK * 0.71).length > 0;
  const topSurf = (x, z) => {
    if (isWet(x, z, 0.35) || onPlace(x, z) || onRoad(x, z, -2, true) || (crops && inOutcrop(x, z, 0.8))) return null; // nothing of the land grows in fresh water, on a quay, or on an outcrop
    const f = floorsAt(x, z);
    if (!f.length) return null;
    let lo = f[0] - 1, hi = f[0] + 1;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (Dw(x, m, z) > 0) lo = m; else hi = m; }
    return lo;
  };
  let hasCoast = false, coastX = X0 + CHK * 0.5, coastZ = Z0 + CHK * 0.5, maxLandY = -99;

  // Shared per-chunk trunk clearance tracker so clustered groves never overlap trunks
  const placedTrees = [];
  const treeFits = (x, z, clearR) => {
    for (let i = 0; i < placedTrees.length; i += 3) {
      const dx = x - placedTrees[i], dz = z - placedTrees[i + 1], mr = clearR + placedTrees[i + 2];
      if (dx * dx + dz * dz < mr * mr) return false;
    }
    return true;
  };
  const recordTree = (x, z, clearR) => { placedTrees.push(x, z, clearR); };

  // Multi-scale forest/grove density field: large stands/clearings (~90m) + medium copses (~30m) + tight thickets (~13m)
  const groveDensity = (x, z, off) => {
    const macro = fbm(x * 0.011, 71 + off, z * 0.011, 3);
    const meso = fbm(x * 0.032, 83 + off, z * 0.032, 2);
    const micro = fbm(x * 0.075, 97 + off, z * 0.075, 2);
    return sstep(0.32, 0.72, macro * 0.48 + meso * 0.34 + micro * 0.18);
  };

  // Coastal palms (beaches & lower coastal dunes) — grouped into same-species Fan Palm / Coconut Palm groves of mixed ages
  cs(16);
  let seqPl = 0;
  const placePalm = (x, z, isFan, pSc, pTag, starter) => {
    const maxPalmH = starter ? 18.0 : 5.8;
    const b = biomeAt(x, z), lh = b.h;
    if (lh < 1.3 || lh > maxPalmH || b.mystic > 0.65 || nearSpawn(x, z, 7) || (isInsideDungeon(x, z) || onOutpost(x, z))) return false;
    if (!starter && b.card.dominant === 'south' && lh > 4 && !isWet(x, z, 16) && hash2u(floor(x * 4), floor(z * 4), 1523) > 0.1) return false; // in the desert they stand by the shore and round water
    const clearR = max(0.85, 1.15 * pSc);
    if (!treeFits(x, z, clearR)) return false;
    const lo = topSurf(x, z);
    if (lo === null || abs(lo - lh) > 1.2 || grad(x, lo, z)[1] < 0.78) return false;
    const id = `pl:${ci}:${cj}:${seqPl++}`;
    if (isHarvested(id)) return false;
    recordTree(x, z, clearR);
    const sd = rnd(), turn = rr(-0.9, 0.9), tilt = rr(-0.08, 0.16);
    const gxH = landH(x + 3, z) - landH(x - 3, z), gzH = landH(x, z + 3) - landH(x, z - 3);
    const seaYaw = atan2(gzH, -gxH);
    const q = qMul(qAxis(0, 1, 0, seaYaw + turn), qAxis(0, 0, 1, -tilt));
    const py = lo - 0.2;
    if (isFan) {
      const instIdx = fanPalms.length / 12;
      fanPalms.push(x, py, z, pSc, q[0], q[1], q[2], q[3], 6, sd, 1, 0);
      const capRefs = addCap(x, py, z, x, py + 5.2 * pSc, z, 0.30 * pSc);
      const hp = max(24, round(65 * pSc));
      nodes.push({ id, name: `${pTag}Fan Palm`, type: 'tree', x, y: py, z, r: 0.55 * pSc, h: 5.2 * pSc, hp, maxHp: hp, drops: { wood: max(1, round(3 * pSc)), fiber: max(1, round(3 * pSc)), frond: 1 }, bufKind: 'fanPalms', variant: 0, instIdx, sphRefs: [], capRefs, dead: false });
    } else {
      const instIdx = palms.length / 12;
      palms.push(x, py, z, pSc, q[0], q[1], q[2], q[3], 6, sd, 1, 0);
      const p1 = qRot(q, 0.375 * pSc, 4 * pSc, 0);
      const p2 = qRot(q, 1.5 * pSc, 8 * pSc, 0);
      const capRefs = [
        ...addCap(x, py, z, x + p1[0], py + p1[1], z + p1[2], 0.26 * pSc),
        ...addCap(x + p1[0], py + p1[1], z + p1[2], x + p2[0], py + p2[1], z + p2[2], 0.22 * pSc),
      ];
      const hp = max(26, round(70 * pSc));
      nodes.push({ id, name: `${pTag}Coconut Palm`, type: 'tree', x, y: py, z, r: 0.55 * pSc, h: 6.5 * pSc, hp, maxHp: hp, drops: { wood: max(1, round(4 * pSc)), fiber: max(1, round(2 * pSc)), frond: 1, ...(pSc >= 0.68 ? { coconut: pSc >= 1.36 ? 3 : 2 } : {}) }, bufKind: 'palms', variant: 0, instIdx, sphRefs: [], capRefs, dead: false });
    }
    return true;
  };
  for (let gx = X0 + 3.5; gx < X1; gx += 7.5) {
    for (let gz = Z0 + 3.5; gz < Z1; gz += 7.5) {
      const x = gx + rr(-3.1, 3.1), z = gz + rr(-3.1, 3.1), u = rnd();
      const b = biomeAt(x, z), lh = b.h;
      if (lh > maxLandY) { maxLandY = lh; coastX = x; coastZ = z; }
      if (lh > -1 && lh < 3.5) hasCoast = true;
      const starter = isStarterZone(x, z);
      const maxPalmH = starter ? 18.0 : 5.8;
      if (lh < 1.3 || lh > maxPalmH || b.mystic > 0.65 || nearSpawn(x, z, 7)) continue;
      const pDens = groveDensity(x, z, 0);
      const beach = starter ? 1.0 : sstep(5.8, 2.0, lh);
      if (u > (0.04 + 0.58 * pDens) * (0.45 + 0.55 * beach)) continue;
      // Coherent species stand: groves of Fan Palms vs. groves of Coconut Palms
      const speciesN = fbm(x * 0.038, 53, z * 0.038, 2);
      const isFan = rnd() < sstep(0.40, 0.60, speciesN);
      const pAge = rnd();
      const pSc = pAge < 0.20 ? rr(0.32, 0.54) : pAge < (pDens > 0.58 ? 0.72 : 0.84) ? rr(0.78, 1.24) : rr(1.45, 1.92);
      const pTag = pSc < 0.58 ? 'Young ' : pSc >= 1.42 ? 'Ancient ' : '';
      if (!placePalm(x, z, isFan, pSc, pTag, starter)) continue;
      // Spawn same-species grove cluster of mixed ages (young saplings + juveniles + occasional co-dominant adult)
      const nSat = pDens > 0.64 ? (1 + floor(rnd() * 3)) : pDens > 0.34 ? (rnd() < 0.70 ? 1 + floor(rnd() * 2) : 0) : (rnd() < 0.25 ? 1 : 0);
      for (let s = 0; s < nSat; s++) {
        const ang = rnd() * TAU, rad = rr(2.2, 5.4);
        const sx = x + cos(ang) * rad, sz = z + sin(ang) * rad;
        if (sx < X0 + 1 || sx > X1 - 1 || sz < Z0 + 1 || sz > Z1 - 1) continue;
        const sAge = rnd();
        const sSc = sAge < 0.54 ? rr(0.28, 0.54) : sAge < 0.90 ? rr(0.68, 1.16) : rr(1.36, 1.74);
        const sTag = sSc < 0.58 ? 'Young ' : sSc >= 1.36 ? 'Ancient ' : '';
        placePalm(sx, sz, isFan, sSc, sTag, starter);
      }
    }
  }

  // coconuts lying under grown palms
  cs(34);
  let seqCn = 0;
  for (const p of nodes.filter((n) => n.bufKind === 'palms' && n.drops.coconut)) {
    const a = rnd() * TAU, d = rr(0.9, 2.6), x = p.x + cos(a) * d, z = p.z + sin(a) * d, sc = rr(0.30, 0.36), q = qRand(), sd = rnd();
    if (rnd() > 0.4 || !inC(x, z)) continue;
    const y = topSurf(x, z);
    if (y === null || y < 0.9 || abs(y - p.y) > 1.5) continue;
    nodes.push({ id: `cn:${ci}:${cj}:${seqCn++}`, name: 'Coconut', type: 'coconut', x, y: y + 0.12, z, r: 0.5, h: 0, hp: 1, maxHp: 1, drops: { coconut: 1 }, bufKind: 'solid', variant: 12, instIdx: (solids[12] || []).length / 12, sphRefs: [], capRefs: [], dead: false });
    solid(12, x, y + 0.12, z, sc, q, 24, sd, 1, 0);
  }

  // How a plant with heading q sits on the ground at (x, z): [y, quaternion], or null off the land
  const yawOf = new Map(); // node -> heading
  const seat = (kind, x, z, sc, q) => {
    const lo = topSurf(x, z);
    if (lo === null) return null;
    if (kind === 'elephantEars') return [lo - 0.05, q];
    if (kind === 'ferns') {
      const n = grad(x, lo, z);
      return [lo + 0.02, qMul(qFromY(n[0] * 0.65, n[1] * 0.65 + 0.35, n[2] * 0.65), q)];
    }
    // a frond or a branch lies flat: level it with the ground under its whole length and width, then lift it over any bump
    const [ax, , az] = qRot(q, 1, 0, 0), L = 0.9 * sc, B = 0.42 * sc;
    const at = (u, v) => topSurf(x + ax * u - az * v, z + az * u + ax * v) ?? lo;
    const su = (at(L, 0) - at(-L, 0)) / (2 * L), sv = (at(0, B) - at(0, -B)) / (2 * B);
    let y = lo;
    for (const u of [-L, -L / 2, 0, L / 2, L]) for (const v of [-B, 0, B]) y = max(y, at(u, v) - su * u - sv * v);
    const nx = -(su * ax - sv * az), nz = -(su * az + sv * ax), l = hypot(nx, 1, nz);
    return [y + 0.02, qMul(qFromY(nx / l, 1 / l, nz / l), q)];
  };

  // Tropical Island undergrowth (Ferns, Elephant Ear Plants & Fallen Fronds) in Castaway Archipelago & warm coasts
  {
    cs(25);
    let seqFn = 0, seqEe = 0, seqFr = 0;
    for (let gx = X0 + 2.5; gx < X1; gx += 5.5) {
      for (let gz = Z0 + 2.5; gz < Z1; gz += 5.5) {
        const x = gx + rr(-2.2, 2.2), z = gz + rr(-2.2, 2.2), u = rnd(), sd = rnd();
        const b = biomeAt(x, z), lh = b.h;
        const starter = isStarterZone(x, z);
        if (!starter && (b.temp < 0.65 || lh > 5.5)) continue;
        if (lh < 0.8 || lh > 18 || nearSpawn(x, z, 3.5)) continue;
        const lo = topSurf(x, z);
        const nSurf = lo === null ? null : grad(x, lo, z);
        if (lo === null || nSurf[1] < 0.68) continue;
        const q = qAxis(0, 1, 0, rnd() * TAU);
        if (u < (starter ? 0.26 : 0.08)) {
          const id = `fr:${ci}:${cj}:${seqFr++}`;
          if (isHarvested(id)) continue;
          const sc = rr(0.75, 1.15);
          const variant = floor(fract(sd * 61.7) * fronds.length), instIdx = fronds[variant].length / 12;
          const [fy, qf] = seat('fronds', x, z, sc, q);
          fronds[variant].push(x, fy, z, sc, qf[0], qf[1], qf[2], qf[3], 6, sd, 1, -1); // -1: lies still, no wind
          const frondDrops = rnd() < 0.35 ? { frond: 1, fiber: 1, feather: 1 } : { frond: 1, fiber: 1 };
          nodes.push({ id, name: 'Fallen Palm Frond', type: 'frond', x, y: lo + 0.15, z, r: 0.95 * sc, h: 0, hp: 1, maxHp: 1, drops: frondDrops, bufKind: 'fronds', variant, instIdx, sphRefs: [], capRefs: [], dead: false });
          yawOf.set(nodes[nodes.length - 1], q);
        } else if (u < (starter ? 0.56 : 0.16) && lh > 1.6) {
          const id = `fn:${ci}:${cj}:${seqFn++}`;
          if (isHarvested(id)) continue;
          const sc = rr(0.75, 1.35);
          const instIdx = ferns.length / 12;
          const [fy, qf] = seat('ferns', x, z, sc, q);
          ferns.push(x, fy, z, sc, qf[0], qf[1], qf[2], qf[3], 6, sd, 1, 0);
          nodes.push({ id, name: 'Tropical Fern', type: 'plant', x, y: lo + 0.52 * sc, z, r: 0.80 * sc, h: 0, hp: 12, maxHp: 12, drops: { fiber: 2 }, bufKind: 'ferns', variant: 0, instIdx, sphRefs: [], capRefs: [], dead: false });
          yawOf.set(nodes[nodes.length - 1], q);
        } else if (u < (starter ? 0.72 : 0.22) && lh > 2.2) {
          const id = `ee:${ci}:${cj}:${seqEe++}`;
          if (isHarvested(id)) continue;
          const sc = rr(0.8, 1.35);
          const instIdx = elephantEars.length / 12;
          elephantEars.push(x, lo - 0.05, z, sc, q[0], q[1], q[2], q[3], 6, sd, 1, 0);
          nodes.push({ id, name: 'Elephant Ear Plant', type: 'plant', x, y: lo + 0.65 * sc, z, r: 0.85 * sc, h: 0, hp: 18, maxHp: 18, drops: { fiber: 3, berries: 1 }, bufKind: 'elephantEars', variant: 0, instIdx, sphRefs: [], capRefs: [], dead: false });
          yawOf.set(nodes[nodes.length - 1], q);
        }
      }
    }
  }

  // Castaway Skeletons with tattered journal pages in the Castaway Archipelago (rare: ~1 per 3 islands)
  if (isStarterZone(X0 + CHK * 0.5, Z0 + CHK * 0.5) && maxLandY > 1.2) {
    cs(29);
    let seqSk = 0;
    if (rnd() < 0.28) {
      for (let t = 0; t < 12 && seqSk < 1; t++) {
        const x = X0 + rr(12, CHK - 12), z = Z0 + rr(12, CHK - 12);
        const lh = landH(x, z);
        if (lh < 1.3 || lh > 7.5 || nearSpawn(x, z, 12)) continue;
        const lo = topSurf(x, z);
        if (lo === null || grad(x, lo, z)[1] < 0.78) continue;
        const id = `sk:${ci}:${cj}:${seqSk++}`;
        const q = qAxis(0, 1, 0, rnd() * TAU);
        const instIdx = skeletons.length / 12;
        skeletons.push(x, lo - 0.02, z, 1.0, q[0], q[1], q[2], q[3], 16, 0.85, 1, 0);
        const jIdx = floor(ihash(ci * 31 + seqSk, cj * 17, 7) * CASTAWAY_JOURNALS.length) % CASTAWAY_JOURNALS.length;
        const lore = CASTAWAY_JOURNALS[jIdx] || CASTAWAY_JOURNALS[0];
        nodes.push({
          id, name: 'Castaway Skeleton', type: 'skeleton', loreId: lore.id, scanned: isHarvested(id),
          x, y: lo + 0.45, z, r: 1.15, h: 0, hp: 1, maxHp: 1, drops: lore.drops,
          bufKind: 'skeletons', variant: 0, instIdx, sphRefs: [], capRefs: [], dead: false,
        });
      }
    }
  }

  // Naturalistic outer-world woodlands: coherent same-species Pine & Oak groves of varying density & size,
  // smooth 30%-overlap ring-to-ring species stands, and multi-age mother-tree + sapling/juvenile clusters.
  cs(21);
  let seqPn = 0, seqOk = 0;
  const shed = []; // every tree here, felled or not, that may have dropped branches
  // Smooth ring-to-ring tree type transition (30% overlap across ring borders) with stand clustering
  const rollTreeRing = (dist, x, z) => {
    const standN = fbm(x * 0.022, 109, z * 0.022, 2);
    return treeRingAt(dist, clamp(standN * 0.65 + rnd() * 0.35, 0, 0.999));
  };
  const rollPrimaryAge = (dens) => {
    const a = rnd();
    const youngP = dens > 0.58 ? 0.18 : dens > 0.30 ? 0.24 : 0.36;
    const ancientCut = dens > 0.58 ? 0.70 : dens > 0.30 ? 0.82 : 0.88;
    if (a < youngP) return { sc: rr(0.28, 0.54), tag: 'Young ' };
    if (a < ancientCut) return { sc: rr(0.80, 1.36), tag: '' };
    return { sc: rr(1.68, 2.38), tag: 'Ancient ' };
  };
  const rollSatelliteAge = () => {
    const a = rnd();
    if (a < 0.54) return { sc: rr(0.26, 0.54), tag: 'Young ' };
    if (a < 0.90) return { sc: rr(0.68, 1.22), tag: '' };
    return { sc: rr(1.45, 1.98), tag: 'Ancient ' };
  };

  const placePine = (x, z, v, tRing, age) => {
    const b = biomeAt(x, z), lh = b.h;
    if (isStarterZone(x, z) || lh < 4.0 || lh > 24.5 || nearSpawn(x, z, 10) || (isInsideDungeon(x, z) || onOutpost(x, z))) return false;
    if (b.card.dominant === 'south' && b.moist < 0.45) return false;
    const sc = age.sc;
    const clearR = max(0.95, 1.35 * sc);
    if (!treeFits(x, z, clearR)) return false;
    const lo = topSurf(x, z);
    if (lo === null || grad(x, lo, z)[1] < 0.72) return false;
    const id = `pn:${ci}:${cj}:${seqPn++}`;
    shed.push({ id, x, z, sc: sc, clearR, tRing, oak: false, dead: v === 2 });
    if (isHarvested(id)) return false;
    recordTree(x, z, clearR);
    const q = qMul(qAxis(0, 1, 0, rnd() * TAU), qAxis(0, 0, 1, rr(-0.06, 0.06)));
    const sd = (tRing - 1) / 3 + rnd() * 0.30; // encodes ecological ring variant in W_SOLID
    const py = lo - 0.28;
    const instIdx = pines[v].length / 12;
    pines[v].push(x, py, z, sc, q[0], q[1], q[2], q[3], 12, sd, 1, 0);
    const capRefs = addCap(x, py, z, x, py + 7.5 * sc, z, 0.34 * sc);
    const hp = max(24, round((v === 2 ? 65 : 90) * sc));
    const basePine = v === 2 ? 'Deadwood Pine' : (tRing === 3 ? 'Monolith Conifer' : tRing === 2 ? 'Ironwood Spruce' : 'Pine Tree');
    nodes.push({ id, name: `${age.tag}${basePine}`, type: 'tree', treeRing: tRing, x, y: py, z, r: 0.62 * sc, h: 7.5 * sc, hp, maxHp: hp, drops: v === 2 ? { wood: max(2, round(5 * sc)) } : { wood: max(2, round(6 * sc)), fiber: 1, resin: max(1, round(2 * sc)) }, bufKind: 'pines', variant: v, instIdx, sphRefs: [], capRefs, dead: false });
    return true;
  };

  const placeOak = (x, z, v, tRing, age) => {
    const b = biomeAt(x, z), lh = b.h;
    if (isStarterZone(x, z) || lh < 3.2 || lh > 16.8 || b.mystic > 0.58 || nearSpawn(x, z, 11) || (isInsideDungeon(x, z) || onOutpost(x, z))) return false;
    if ((b.card.dominant === 'south' || b.card.dominant === 'north' || b.card.dominant === 'west') && b.moist < 0.45) return false;
    const oakSc = (b.card.dominant === 'east' && tRing >= 2) ? age.sc * 1.18 : age.sc;
    const clearR = max(1.35, 1.95 * oakSc);
    if (!treeFits(x, z, clearR)) return false;
    const lo = topSurf(x, z);
    if (lo === null || grad(x, lo, z)[1] < 0.78) return false;
    const id = `ok:${ci}:${cj}:${seqOk++}`;
    shed.push({ id, x, z, sc: oakSc, clearR, tRing, oak: true, dead: false });
    if (isHarvested(id)) return false;
    recordTree(x, z, clearR);
    const q = qMul(qAxis(0, 1, 0, rnd() * TAU), qAxis(0, 0, 1, rr(-0.04, 0.04)));
    const sd = (tRing - 1) / 3 + rnd() * 0.30;
    const oy = lo - 0.3;
    const instIdx = oaks[v].length / 12;
    oaks[v].push(x, oy, z, oakSc, q[0], q[1], q[2], q[3], 14, sd, 1, 0);
    const capRefs = addCap(x, oy, z, x, oy + 3.8 * oakSc, z, 0.48 * oakSc);
    const hp = max(32, round(120 * oakSc));
    const baseOak = tRing === 3 ? 'World-Root Oak' : tRing === 2 ? (b.card.dominant === 'west' ? 'Crimson Ash-Oak' : b.card.dominant === 'south' ? 'Sun-Acacia' : 'Heartwood Oak') : 'Oak Tree';
    nodes.push({ id, name: `${age.tag}${baseOak}`, type: 'tree', treeRing: tRing, x, y: oy, z, r: 0.75 * oakSc, h: 4.2 * oakSc, hp, maxHp: hp, drops: { wood: max(2, round(8 * oakSc)), berries: 1 }, bufKind: 'oaks', variant: v, instIdx, sphRefs: [], capRefs, dead: false });
    return true;
  };

  for (let gx = X0 + 4.5; gx < X1; gx += 9) {
    for (let gz = Z0 + 4.5; gz < Z1; gz += 9) {
      const x = gx + rr(-3.8, 3.8), z = gz + rr(-3.8, 3.8), u = rnd();
      const b = biomeAt(x, z), lh = b.h;
      if (isStarterZone(x, z) || lh < 3.2 || lh > 24.5 || nearSpawn(x, z, 10)) continue;
      // Multi-scale grove density (wide clearings, loose parkland, medium stands, dense thickets)
      const glade = b.card.dominant === 'east' ? sstep(0.4, 0.5, fbm2(x * 0.008, z * 0.008, 2, 1511)) : 1; // the east has wide clearings, with thick wood between them
      const wDens = groveDensity(x, z, 19) * (0.42 + 0.58 * b.moist) * glade;
      // Coherent species stand field: distinct Pine stands vs. Oak groves, biased by altitude & cardinal biome
      const spNoise = fbm(x * 0.019, 61, z * 0.019, 3);
      const cardBias = b.card.dominant === 'east' ? 0.16 : b.card.dominant === 'north' ? -0.16 : 0;
      const elevBias = (0.5 - sstep(4.8, 15.5, lh)) * 0.24;
      const oakScore = spNoise + cardBias + elevBias;
      const canOak = lh <= 16.5 && b.mystic <= 0.58 && (b.card.dominant === 'east' || b.moist >= 0.45);
      const canPine = lh >= 4.2 && !(b.card.dominant === 'south' && b.moist < 0.45);
      let isOak = false;
      if (canOak && canPine) isOak = rnd() < sstep(0.45, 0.59, oakScore);
      else if (canOak) isOak = true;
      else if (!canPine) continue;

      const altFade = isOak ? (sstep(16.5, 11.5, lh) * sstep(3.0, 5.2, lh)) : (sstep(24.5, 17.5, lh) * (0.55 + 0.45 * sstep(6, 14, lh)));
      const regBoost = isOak
        ? (b.card.dominant === 'east' ? 1.32 : 1.0)
        : ((b.card.dominant === 'north' ? 1.25 : b.card.dominant === 'warzone' ? 0.55 : 1.0) * (1 - b.mystic * 0.55));
      // Low baseline (0.03) gives genuine open clearings with occasional solitary landmark trees; high wDens builds lush groves
      const spawnP = (0.03 * (0.2 + 0.8 * glade) + 0.64 * wDens) * altFade * regBoost;
      if (u > spawnP) continue;

      const tRing = rollTreeRing(b.card.dist, x, z);
      const primaryAge = rollPrimaryAge(wDens);
      let v = 0;
      if (isOak) {
        const varN = fbm(x * 0.042, 79, z * 0.042, 2);
        v = rnd() < sstep(0.38, 0.62, varN) ? 1 : 0;
        if (!placeOak(x, z, v, tRing, primaryAge)) continue;
      } else {
        const deadBase = (b.card.dominant === 'west' || b.card.dominant === 'warzone') ? 0.70 : (b.card.dominant === 'north' && b.card.ring >= 2 ? 0.48 : (lh > 14 ? 0.18 : 0.11));
        const deadPatch = fbm(x * 0.036, 73, z * 0.036, 2);
        const deadChance = clamp(deadBase + (deadPatch - 0.5) * 0.55, 0.02, 0.92);
        const varN = fbm(x * 0.044, 67, z * 0.044, 2);
        v = rnd() < deadChance ? 2 : (rnd() < sstep(0.38, 0.62, varN) ? 1 : 0);
        if (!placePine(x, z, v, tRing, primaryAge)) continue;
      }

      // Same-species satellite cluster of mixed ages (young saplings, juveniles, co-dominant adults)
      const nSat = wDens > 0.66 ? (2 + floor(rnd() * 3)) : wDens > 0.36 ? (1 + floor(rnd() * 2)) : (rnd() < 0.32 ? 1 : 0);
      for (let s = 0; s < nSat; s++) {
        const ang = rnd() * TAU;
        const rad = isOak ? rr(3.4, 8.2) : rr(2.4, 6.6);
        const sx = x + cos(ang) * rad, sz = z + sin(ang) * rad;
        if (sx < X0 + 1 || sx > X1 - 1 || sz < Z0 + 1 || sz > Z1 - 1) continue;
        const sAge = rollSatelliteAge();
        if (isOak) placeOak(sx, sz, v, tRing, sAge);
        else placePine(sx, sz, v, tRing, sAge);
      }
    }
  }

  const boulders = []; // x, y, z, radius of each rock and crystal, harvested or not, so plants never depend on what was mined

  // Mana crystal clusters (abundant in Mystic Crystal Groves, rare on highland crags)
  cs(22);
  let seqCr = 0;
  for (let gx = X0 + 4; gx < X1; gx += 8) {
    for (let gz = Z0 + 4; gz < Z1; gz += 8) {
      const x = gx + rr(-3.2, 3.2), z = gz + rr(-3.2, 3.2), u = rnd(), sc = rr(0.65, 1.45), sd = rnd();
      const b = biomeAt(x, z), lh = b.h;
      if (isStarterZone(x, z) || lh < 0.8 || nearSpawn(x, z, 10) || cityAt(x, z, 3) || onRoad(x, z, 1) || onOutpost(x, z, 1)) continue;
      const chance = b.mystic > 0.42 ? 0.36 * sstep(0.42, 0.72, b.mystic) : (lh > 14 ? 0.035 : 0.008);
      if (u > chance) continue;
      const lo = topSurf(x, z);
      if (lo === null || grad(x, lo, z)[1] < 0.55) continue;
      const q = qMul(qAxis(0, 1, 0, rnd() * TAU), qAxis(1, 0, 0, rr(-0.12, 0.12)));
      const id = `cr:${ci}:${cj}:${seqCr++}`;
      boulders.push(x, lo + 0.5 * sc, z, 0.8 * sc);
      if (isHarvested(id)) continue;
      const cy = lo - 0.12 * sc;
      const instIdx = crystals.length / 12;
      crystals.push(x, cy, z, sc, q[0], q[1], q[2], q[3], 13, sd, 1, 0);
      const sphRefs = addSph(x, cy + 0.65 * sc, z, 0.55 * sc);
      const hp = round(85 * sc);
      nodes.push({ id, name: 'Mana Crystal', type: 'crystal', x, y: cy + 0.7 * sc, z, r: 0.85 * sc, h: 0, hp, maxHp: hp, drops: { mana_shard: max(2, round(3 * sc)) }, bufKind: 'crystals', variant: 0, instIdx, sphRefs, capRefs: [], dead: false });
    }
  }

  // and stand in the open on some headlands of the starting islands
  for (const c of lodesNear(X0 + CHK / 2, Z0 + CHK / 2, CHK)) c.gems.forEach((g, k) => {
    if (!inC(g.x, g.z)) return; const lo = topSurf(g.x, g.z); if (lo === null) return;
    const id = `${c.id}:${k}`, cy = lo - 0.12 * g.s; boulders.push(g.x, lo + 0.5 * g.s, g.z, 0.8 * g.s); if (isHarvested(id)) return;
    const q = qMul(qAxis(0, 1, 0, g.seed * TAU), qAxis(1, 0, 0, 0.24 * (g.seed - 0.5))), instIdx = crystals.length / 12, hp = round(85 * g.s); crystals.push(g.x, cy, g.z, g.s, q[0], q[1], q[2], q[3], 13, g.seed, 1, 0);
    nodes.push({ id, name: 'Mana Crystal', type: 'crystal', x: g.x, y: cy + 0.7 * g.s, z: g.z, r: 0.85 * g.s, h: 0, hp, maxHp: hp, drops: { mana_shard: max(1, round(2 * g.s)) }, bufKind: 'crystals', variant: 0, instIdx, sphRefs: addSph(g.x, cy + 0.65 * g.s, g.z, 0.55 * g.s), capRefs: [], dead: false });
  });

  // crystals light the sea caves. Drawn from the cave itself, so that nothing else in the chunk shifts
  for (const c of cavesNear(X0 + CHK / 2, Z0 + CHK / 2, CHK)) c.gems.forEach((g, k) => {
    const id = `${c.id}:${k}`; if (!inC(g.x, g.z) || isHarvested(id)) return;
    const q = qAxis(0, 1, 0, g.seed * TAU), instIdx = crystals.length / 12, hp = round(85 * g.s); crystals.push(g.x, g.y, g.z, g.s, q[0], q[1], q[2], q[3], 13, g.seed, 1, 0);
    nodes.push({ id, name: 'Mana Crystal', type: 'crystal', x: g.x, y: g.y + 0.7 * g.s, z: g.z, r: 0.85 * g.s, h: 0, hp, maxHp: hp, drops: { mana_shard: max(1, round(2 * g.s)) }, bufKind: 'crystals', variant: 0, instIdx, sphRefs: addSph(g.x, g.y + 0.65 * g.s, g.z, 0.55 * g.s), capRefs: [], dead: false });
  });

  // --- land rocks & outcrops across beaches, meadows & rocky highlands
  if (maxLandY > -1.5) {
    let seqRk = 0;
    const stone = (x, z, sc, kind, lh, fallen = '') => {
      if (!inC(x, z) || nearSpawn(x, z, 6) || cityAt(x, z, 3) || onRoad(x, z, sc) || onOutpost(x, z, sc)) return;
      const y = topSurf(x, z);
      if (y === null || abs(y - lh) > 2.2) return;
      const sy = y - sc * rr(0.2, 0.45);
      const meshId = rnd() * 4 | 0;
      const q = qRand();
      const sVal = (kind + rnd() * 0.999) / 4;
      const id = fallen || `rk:${ci}:${cj}:${seqRk++}`;
      boulders.push(x, sy, z, ROCK_R * sc);
      if (isHarvested(id)) return;
      const instIdx = (solids[meshId] ||= []).length / 12;
      solid(meshId, x, sy, z, sc, q, 7, sVal, 1, 0);
      if (sc < 0.42) {
        nodes.push({
          id, name: 'Small Stone', type: 'pebble',
          x, y: sy + sc * 0.35, z, r: max(0.55, sc * 1.4), h: 0,
          hp: 1, maxHp: 1, drops: { stone: 1 },
          bufKind: 'solid', variant: meshId, instIdx, sphRefs: [], capRefs: [], dead: false,
        });
      } else {
        const sphRefs = addSph(x, sy, z, sc * 0.82);
        const isCopper = kind === 3 && !isStarterZone(x, z);
        const hp = round(260 * sc);
        nodes.push({
          id,
          name: isCopper ? 'Copper Ore Rock' : 'Stone Boulder',
          type: 'rock',
          x, y: sy + sc * 0.25, z,
          r: max(0.55, sc * 0.95), h: 0,
          hp, maxHp: hp,
          drops: isCopper ? { stone: max(2, round(3 * sc)), ore_copper: max(2, round(3 * sc)) } : { stone: max(3, round(5 * sc)) },
          bufKind: 'solid', variant: meshId, instIdx, sphRefs, capRefs: [], dead: false,
        });
      }
    };
    cs(18);
    for (let gx = X0 + 2; gx < X1; gx += 4) {
      for (let gz = Z0 + 2; gz < Z1; gz += 4) {
        const x = gx + rr(-1.8, 1.8), z = gz + rr(-1.8, 1.8), u = rnd(), v = rnd();
        const lh = landH(x, z);
        if (lh < -1.3 || nearSpawn(x, z, 6)) continue;
        const highBoost = sstep(10, 22, lh) * 0.22;
        const rock = sstep(0.48, 0.66, fbm(x * 0.03, 21, z * 0.03, 3));
        const kind = min(3, (fbm(x * 0.045, 33, z * 0.045, 2) * 6 - 1) | 0);
        if (u > 0.015 + 0.22 * rock + highBoost) continue;
        const sc = v < 0.55 ? rr(0.14, 0.42) : v < 0.88 ? rr(0.42, 1.15) : rr(1.2, 2.8) * (0.6 + 0.5 * rock);
        stone(x, z, sc, max(kind, 0), lh);
        if (sc > 1.1) {
          for (let k = 2 + (rnd() * 4 | 0); k > 0; k--) {
            const a = rnd() * TAU, d = sc * rr(1, 2.2);
            stone(x + cos(a) * d, z + sin(a) * d, rr(0.14, 0.5) * sc * 0.6, max(kind, 0), lh);
          }
        }
      }
    }
    // rock falls: here and there along a cliff, broken stone heaped against its foot, with the big blocks rolled furthest
    cs(1801);
    let seqRf = 0;
    if (hypot(X0 + CHK / 2, Z0 + CHK / 2) > ARCHIPELAGO_R + 100) for (let gx = X0 + 0.8; gx < X1; gx += 1.6) {
      for (let gz = Z0 + 0.8; gz < Z1; gz += 1.6) {
        const x = gx + rr(-0.75, 0.75), z = gz + rr(-0.75, 0.75), u = rnd(), v = rnd(), fan = sstep(0.5, 0.64, fbm2(x * 0.034, z * 0.034, 2, 1553)); if (u > 0.03 + fan * 0.9) continue;
        const lh = landH(x, z); if (lh < 2.8) continue;
        const wx = landH(x + 9, z) - landH(x - 9, z), wz = landH(x, z + 9) - landH(x, z - 9), w = hypot(wx, wz); if (w < 3.6) continue; // no cliff near
        const ux = wx / w, uz = wz / w; if (abs(landH(x + ux * 0.8, z + uz * 0.8) - landH(x - ux * 0.8, z - uz * 0.8)) > 1.5) continue; // on the face, or its brink
        let far = 0; for (const d of [1.5, 3, 5, 7.5, 10.5]) if (landH(x + ux * d, z + uz * d) - lh > 1 + d * 0.45) { far = d; break; }
        if (!far || landH(x + ux * (far + 4), z + uz * (far + 4)) - lh < 3.8 || u > 0.03 + fan * mix(0.95, 0.1, far / 10.5)) continue;
        const sc = far < 4 ? (v < 0.45 ? rr(0.3, 0.7) : rr(0.7, 1.5)) : v < 0.6 ? rr(0.2, 0.6) : v < 0.9 ? rr(0.6, 1.2) : rr(1.4, 2.6);
        stone(x, z, sc, { south: 2, west: 1 }[cardinalAt(x, z).dominant] ?? 0, lh, `rf:${ci}:${cj}:${seqRf++}`);
      }
    }
  }

  // --- undergrowth was placed before the rocks: move plants that reach into one just clear of it, shrinking them in
  // tight spots and dropping them where nothing fits
  {
    const kinds = { ferns, elephantEars };
    const doomed = new Set();
    // how far (dx, dz) a plant of scale sc must move to clear its worst overlap, or null if it is clear
    const overlap = (x, y, z, sc, [reach, leafY, base]) => {
      let worst = 0.01, out = null;
      for (let i = 0; i < boulders.length; i += 4) {
        const dx = x - boulders[i], dz = z - boulders[i + 2], R = boulders[i + 3], d = hypot(dx, dz);
        if (d > R + reach * sc) continue;
        const wide = (h) => { const v = y + h - boulders[i + 1]; return v >= R ? -1 : v <= 0 ? R : sqrt(R * R - v * v); }; // rock radius at height h
        const top = wide(leafY * sc), low = wide(0);
        const gap = max(top < 0 ? 0 : top + reach * sc, low < 0 ? 0 : low + base * sc) - d;
        if (gap > worst) { worst = gap; out = d > 1e-3 ? [dx / d * gap, dz / d * gap] : [gap, 0]; }
      }
      return out;
    };
    for (const nd of nodes) {
      const a = nd.bufKind === 'fronds' ? fronds[nd.variant] : kinds[nd.bufKind], shape = PLANT_SHAPE[nd.bufKind];
      if (!a) continue;
      const o = nd.instIdx * 12, x0 = a[o], y0 = a[o + 1], z0 = a[o + 2], sc0 = a[o + 3];
      if (!overlap(x0, y0, z0, sc0, shape)) continue;
      let fit = null;
      for (const k of [1, 0.8, 0.62]) {
        let x = x0, y = y0, z = z0;
        for (let step = 0; step < 14; step++) {
          const mv = overlap(x, y, z, sc0 * k, shape);
          if (!mv) { fit = [x, y, z, k]; break; }
          x += mv[0] * 1.03; z += mv[1] * 1.03;
          const g = inC(x, z) && hypot(x - x0, z - z0) < 4.5 ? topSurf(x, z) : null;
          if (g === null || g < 1.2 || grad(x, g, z)[1] < 0.68 || !treeFits(x, z, 0.3)) break;
          y = seat(nd.bufKind, x, z, sc0 * k, yawOf.get(nd))[0];
        }
        if (fit) break;
      }
      if (!fit) { a[o + 3] = 0; doomed.add(nd); continue; }
      const [x, y, z, k] = fit;
      a.splice(o + 4, 4, ...seat(nd.bufKind, x, z, sc0 * k, yawOf.get(nd))[1]);
      a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = sc0 * k;
      nd.x = x; nd.y = y + (nd.y - y0) * k; nd.z = z; nd.r *= k;
    }
    if (doomed.size) nodes.splice(0, nodes.length, ...nodes.filter((nd) => !doomed.has(nd)));
  }

  // --- fallen branches under the oaks and pines: placed after the rocks, to lie clear of them. Each tree draws its own random
  // numbers, so picking up a branch or felling a tree moves none of the others
  const branches = BRANCHES.map(() => []);
  for (const t of shed) {
    if (t.sc < 0.6) continue;
    rseed(floor(ihash(round(t.x * 64), 71, round(t.z * 64)) * 2 ** 31));
    const n = (rnd() < (t.dead ? 0.6 : 0.4) ? 1 : 0) + (t.sc > 1.4 && rnd() < 0.6 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const id = `br:${t.id}:${k}`, sc = rr(0.65, 0.95) * min(1.35, 0.7 + 0.35 * t.sc), v = branchKind(t.oak, t.dead, rnd()), sd = (t.tRing - 1) / 3 + rnd() * 0.3;
      const q = qAxis(0, 1, 0, rnd() * TAU), resin = !t.oak && rnd() < 0.3;
      let at = null;
      for (let go = 0; go < 4 && !at; go++) {
        const a = rnd() * TAU, d = t.clearR + rr(0.4, 0.9 + 1.5 * t.sc), x = t.x + cos(a) * d, z = t.z + sin(a) * d;
        if (!inC(x, z) || !treeFits(x, z, 0.3) || (isInsideDungeon(x, z) || onOutpost(x, z))) continue;
        const lo = topSurf(x, z);
        if (lo === null || lo < 1.2 || grad(x, lo, z)[1] < 0.75) continue;
        let clear = true;
        for (let i = 0; i < boulders.length && clear; i += 4) clear = hypot(x - boulders[i], z - boulders[i + 2]) > boulders[i + 3] + 1.05 * sc || boulders[i + 1] + boulders[i + 3] < lo;
        if (clear) at = [x, lo, z];
      }
      if (!at || isHarvested(id)) continue;
      const [x, lo, z] = at, [y, qb] = seat('branches', x, z, sc, q), instIdx = branches[v].length / 12;
      branches[v].push(x, y, z, sc, qb[0], qb[1], qb[2], qb[3], t.oak ? 14 : 12, sd, 1, -1); // -1: lies still, no wind
      nodes.push({ id, name: t.oak ? 'Fallen Oak Branch' : t.dead ? 'Fallen Dead Branch' : 'Fallen Pine Branch', type: 'branch', x, y: lo + 0.15, z, r: 0.95 * sc, h: 0, hp: 1, maxHp: 1, drops: { wood: sc > 0.95 ? 2 : 1, ...(resin ? { resin: 1 } : {}) }, bufKind: 'branches', variant: v, instIdx, sphRefs: [], capRefs: [], dead: false });
    }
  }

  // --- shells along coastlines & sea floor
  const shells = Array.from({ length: 4 }, () => Array.from({ length: nCells }, () => []));
  {
    cs(19);
    const wp = T.wp, ib = T.ib;
    for (let t = 0; t < ib.length; t += 3) {
      if (!(t & 32767)) yield;
      const a = ib[t] * 3, b = ib[t + 1] * 3, c = ib[t + 2] * 3, ya = wp[a + 1];
      if (ya > 3) continue;
      const ux = wp[b] - wp[a], uy = wp[b + 1] - ya, uz = wp[b + 2] - wp[a + 2];
      const vx = wp[c] - wp[a], vy = wp[c + 1] - ya, vz = wp[c + 2] - wp[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = hypot(nx, ny, nz) || 1;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      if (ny < 0.75 * l || rnd() > 0.16 * ny) continue;
      let r1 = rnd(), r2 = rnd();
      if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const x = wp[a] + ux * r1 + vx * r2, y = ya + uy * r1 + vy * r2, z = wp[a + 2] + uz * r1 + vz * r2;
      const u = rnd(), k = u < 0.4 ? 0 : u < 0.65 ? 1 : u < 0.85 ? 2 : 3, yaw = rnd() * TAU, sd = rnd(), w = rnd(), v = rnd();
      if (!inC(x, z)) continue;
      const lh = landH(x, z);
      const beach = lh >= -0.5 && lh <= 2.2 && abs(y - lh) <= 0.6;
      if (!beach && (y > -1 || w > 0.12 + 0.34 * sstep(0.42, 0.6, fbm(x * 0.04, 3, z * 0.04, 3)))) continue;
      if (nth++ % THIN) continue;
      const sc = [[0.035, 0.065], [0.055, 0.1], [0.04, 0.08], [0.04, 0.07]][k].reduce((p, q) => p + (q - p) * v) * (beach ? 1.15 : 2);
      const q = qMul(qFromY(nx / l, ny / l, nz / l), k === 1 ? qMul(qAxis(0, 1, 0, yaw), qAxis(0, 0, 1, PI / 2 + rr(-0.3, 0.3))) : qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, rr(-0.15, 0.15))));
      shells[k][cellOf(x, z)].push(x, y + 0.005 - sc * (k === 1 ? 0.08 : 0), z, sc, q[0], q[1], q[2], q[3], 8 + k, sd, 1 / sc, 0);
    }
  }

  // --- birds wheeling over coastal & biome-specific inland chunks
  // 0=Gull, 1=Pelican, 2=Cormorant, 3=Crow, 4=Raven, 5=Condor, 6=Hawk, 7=Eagle, 8=Ibis
  const birds = Array.from({ length: 9 }, () => []);
  cs(17);
  if (hasCoast && rnd() < 0.75) {
    for (let n = 1 + (rnd() * 2 | 0); n > 0; n--) {
      const R = rr(16, 40), cx = coastX + rr(-18, 18), cz = coastZ + rr(-18, 18), y = max(maxLandY, 4) + rr(12, 22), dir = rnd() < 0.5 ? 1 : -1, v = rr(8, 12), ph = rnd() * TAU;
      for (let k = 3 + (rnd() * 4 | 0); k > 0; k--) birds[0].push(cx + rr(-4, 4), y + rr(-3, 3), cz + rr(-4, 4), R * rr(0.8, 1.2), ph + rr(-0.7, 0.7), dir * v / R * rr(0.9, 1.1), rr(0.55, 0.66), rnd());
    }
    if (rnd() < 0.6) {
      const R = rr(26, 48), y = rr(3.0, 5.2), w = (rnd() < 0.5 ? 1 : -1) * rr(9, 11) / R, ph = rnd() * TAU;
      for (let k = 0, c = 3 + (rnd() * 3 | 0); k < c; k++) birds[1].push(coastX, y + rr(-0.3, 0.3), coastZ, R + rr(-1, 1), ph - k * 3.6 / R * Math.sign(w), w, rr(0.9, 1.02), rnd());
    }
    if (rnd() < 0.5) {
      const R = rr(24, 52);
      birds[2].push(coastX, rr(1.8, 3.2), coastZ, R, rnd() * TAU, (rnd() < 0.5 ? 1 : -1) * rr(14, 18) / R, rr(0.8, 0.92), rnd());
    }
  }
  // Biome & sub-biome inland birds (Crows, Ravens, Condors, Hawks, Eagles, Ibis)
  if (maxLandY > 2.5) {
    const midX = X0 + CHK * 0.5, midZ = Z0 + CHK * 0.5;
    const spB = biomeSpec(midX, midZ);
    const dom = spB.card.dominant;
    const sub = spB.subBiome;
    // 3: Crows — flocks over North, West & Diagonal War Zones
    if ((dom === 'north' || dom === 'west' || dom === 'warzone') && rnd() < 0.55) {
      const R = rr(18, 38), y = maxLandY + rr(10, 20), dir = rnd() < 0.5 ? 1 : -1, v = rr(9, 13), ph = rnd() * TAU;
      for (let k = 4 + (rnd() * 4 | 0); k > 0; k--) birds[3].push(midX + rr(-8, 8), y + rr(-2.5, 2.5), midZ + rr(-8, 8), R * rr(0.85, 1.15), ph + rr(-0.6, 0.6), dir * v / R * rr(0.9, 1.1), rr(0.55, 0.68), rnd());
    }
    // 4: Ravens — pairs/trios over North Crags, West Obsidian & War Zones
    if ((dom === 'north' || dom === 'west' || dom === 'warzone') && rnd() < 0.45) {
      const R = rr(24, 46), y = maxLandY + rr(14, 26), dir = rnd() < 0.5 ? 1 : -1, v = rr(10, 14), ph = rnd() * TAU;
      for (let k = 2 + (rnd() * 2 | 0); k > 0; k--) birds[4].push(midX + rr(-6, 6), y + rr(-2, 2), midZ + rr(-6, 6), R * rr(0.9, 1.1), ph + rr(-0.5, 0.5), dir * v / R, rr(0.75, 0.90), rnd());
    }
    // 5: Condors — huge scavengers circling high thermals over South Desert, West Volcanic Peaks & War Zones
    if ((dom === 'south' || dom === 'west' || dom === 'warzone') && (sub === 'plains' || sub === 'mountains' || dom === 'warzone') && rnd() < 0.48) {
      const R = rr(32, 58), y = maxLandY + rr(20, 36), dir = rnd() < 0.5 ? 1 : -1, v = rr(11, 15), ph = rnd() * TAU;
      for (let k = 1 + (rnd() * 2 | 0); k > 0; k--) birds[5].push(midX + rr(-10, 10), y + rr(-3, 3), midZ + rr(-10, 10), R * rr(0.9, 1.15), ph + rr(-0.9, 0.9), dir * v / R, rr(1.35, 1.65), rnd());
    }
    // 6: Red-Tailed Hawks — soaring over Plains, Steppes, Savanna Glades & Forest edges
    if (spB.card.ring >= 1 && (sub === 'plains' || sub === 'forest') && rnd() < 0.50) {
      const R = rr(24, 44), y = maxLandY + rr(14, 24), dir = rnd() < 0.5 ? 1 : -1, v = rr(10, 14), ph = rnd() * TAU;
      for (let k = 1 + (rnd() * 2 | 0); k > 0; k--) birds[6].push(midX + rr(-6, 6), y + rr(-2, 2), midZ + rr(-6, 6), R, ph + k * 2.1, dir * v / R, rr(0.85, 1.02), rnd());
    }
    // 7: Bald / Golden Eagles — majestic high-altitude raptors above Mountains & Crags
    if ((sub === 'mountains' || maxLandY > 15) && rnd() < 0.62) {
      const R = rr(28, 52), y = maxLandY + rr(18, 32), dir = rnd() < 0.5 ? 1 : -1, v = rr(12, 16), ph = rnd() * TAU;
      for (let k = 1 + (rnd() * 2 | 0); k > 0; k--) birds[7].push(midX + rr(-8, 8), y + rr(-2, 2), midZ + rr(-8, 8), R, ph + k * 3.0, dir * v / R, rr(1.15, 1.38), rnd());
    }
    // 8: Scarlet / White Ibis — graceful flocks over East Marshes/Canopy, South Mirror Oases & Tropical Lagoons
    if ((dom === 'east' || (dom === 'south' && sub === 'forest') || (spB.card.ring === 0 && hasCoast)) && rnd() < 0.52) {
      const R = rr(22, 42), y = maxLandY + rr(6, 14), w = (rnd() < 0.5 ? 1 : -1) * rr(10, 13) / R, ph = rnd() * TAU;
      for (let k = 0, c = 3 + (rnd() * 4 | 0); k < c; k++) birds[8].push(midX, y + rr(-0.4, 0.4), midZ, R + rr(-1.5, 1.5), ph - k * 3.0 / R * Math.sign(w), w, rr(0.76, 0.90), rnd());
    }
  }

  // --- ground map: r magenta underwater cover, g landH (-52..+44 m), b mystic biome, a moisture/lushness
  const gm = new Uint8Array(128 * 128 * 4);
  const hm = new Float32Array(128 * 128); // land height in metres for the animals: the 8-bit one has 0.38 m steps
  for (let j = 0; j < 128; j++) {
    for (let i = 0; i < 128; i++) {
      const x = X0 + (i + 0.5) / 128 * CHK, z = Z0 + (j + 0.5) / 128 * CHK, o = (i + 128 * j) * 4;
      const b = biomeAt(x, z);
      const f = b.h > 0 ? waterAt(x, z, 1.5) : null; // on land, where nothing magenta grows, it holds how near fresh water is: 0.5 at the edge
      gm[o] = b.h > 0 ? (f ? clamp(0.5 - f.o / 3, 0, 1) * 255 : 0) : magAt(x, z) * 255;
      hm[i + 128 * j] = b.h;
      gm[o + 1] = clamp(round((b.h + 52) / 96 * 255), 0, 255);
      gm[o + 2] = b.mystic * 255;
      gm[o + 3] = b.moist * 255;
    }
  }

  // --- procedural ocean wildlife
  const ovalClear = (x, y, z, R, kz, wy, m) => {
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * TAU, px = x + R * cos(a), pz = z + R * kz * sin(a);
      for (const dy of [-wy, 0, wy]) if (Dw(px, y + dy, pz) > -m) return false;
    }
    return true;
  };
  const place = (R, kz, wy, m, y0, y1) => {
    for (let t = 0; t < 16; t++) {
      const x = X0 + rr(R + 4, CHK - R - 4), z = Z0 + rr(R * kz + 4, CHK - R * kz - 4), y = rr(y0, y1);
      if (ovalClear(x, y, z, R, kz, wy, m)) return [x, y, z];
    }
    return null;
  };

  const fish = [];
  cs(14);
  if (rnd() < 0.65) {
    const R = rr(12, 24), c = place(R, 0.6, 2.2, 4.5, -40, -20);
    if (c) {
      const dir = rnd() < 0.5 ? 1 : -1, sz = rr(0.28, 0.34), sd = rnd(), cnt = 240 + (rnd() * 140 | 0);
      // in order along the school, so that neighbours share a mesh (drawHerd in main.js)
      for (const s of Array.from({ length: cnt }, rnd).sort((a, b) => hash1(a) - hash1(b))) fish.push(c[0], c[1], c[2], R, s, dir * 1.9 / R, sz, sd);
    }
  }

  const mantas = [];
  if (rnd() < 0.45) {
    const R = rr(20, 40), c = place(R, 0.75, 2.5, 5, -30, -10);
    if (c) mantas.push(c[0], c[1], c[2], R, rnd() * TAU, rr(0.045, 0.085) * (rnd() < 0.5 ? 1 : -1), rr(3.6, 5.6), rnd());
  }

  const reef = [[], [], [], []];
  const grp = (k, R, cnt, size) => {
    const c = place(R, 0.6, 1.5, 2.5, -34, -14);
    if (c) {
      const dir = rnd() < 0.5 ? 1 : -1, sd = rnd();
      for (let i = 0; i < cnt; i++) reef[k].push(c[0], c[1], c[2], R, rnd(), dir * 1.9 / R, size * rr(0.9, 1.15), sd);
    }
  };
  for (const k of [2, 3]) if (rnd() < 0.55) grp(k, rr(4, 8), 1 + (rnd() * 3 | 0), 0.3);
  if (rnd() < 0.5) grp(0, rr(6, 10), 4 + (rnd() * 4 | 0), 0.26);
  if (rnd() < 0.6) grp(1, rr(5, 9), 8 + (rnd() * 8 | 0), 0.2);

  const turtles = [[], [], []], TSIZE = [1, 1.1, 0.95];
  if (rnd() < 0.45) {
    const k = rnd() < 0.45 ? 0 : rnd() < 0.55 ? 2 : 1, R = rr(12, 24), c = place(R, 0.75, 1.5, 3.5, -34, -12);
    if (c) turtles[k].push(c[0], c[1], c[2], R, rnd() * TAU, rr(0.025, 0.05) * (rnd() < 0.5 ? 1 : -1), TSIZE[k] * rr(0.85, 1.25), rnd());
  }

  // those that can turn on you: beside its place in the drawing list, each is an animal with health
  const hunters = [], hunt = (kind, arr) => {
    for (let i = 0; i < arr.length; i += 8) {
      const [ax, ay, az, R, ph, spd, sz, sd] = arr.slice(i, i + 8), id = `${kind}:${ci}:${cj}:${i / 8}`, P = HUNTERS[kind] || REEF[kind];
      if (isHarvested(id)) { arr[i + 6] = 0; continue; }
      hunters.push({ id, name: P.name, type: 'fauna', kind, variant: 0, instIdx: i / 8, ax, ay, az, R, ph, spd, sz, sd, hp: P.hp, maxHp: P.hp, drops: { ...P.drops }, dead: false });
    }
  };
  const sharks = [], whites = [];
  for (let n = rnd() < 0.6 ? 1 + (rnd() < 0.35) : 0; n > 0; n--) {
    const R = rr(16, 36), c = place(R, 0.7, 1.8, 3.5, -36, -14);
    if (c) sharks.push(c[0], c[1], c[2], R, rnd() * TAU, rr(0.09, 0.14) * (rnd() < 0.5 ? 1 : -1), rr(0.9, 1.4), rnd());
  }

  const dolphins = [], tunas = [], barras = [[], []];
  const crowd = (arr, n, R, c, speed, size) => {
    const ph = rnd() * TAU, sd = rnd();
    for (let i = 0; i < n; i++) arr.push(c[0] + rr(-2.5, 2.5), c[1] + rr(-1.2, 1.2), c[2] + rr(-2.5, 2.5), R * rr(0.94, 1.06), ph + rr(-0.12, 0.12), speed, size * rr(0.85, 1.12), sd + i * 0.137);
  };
  if (rnd() < 0.5) { const R = rr(22, 40), c = place(R + 4, 0.7, 2.5, 6, -26, -9); if (c) crowd(dolphins, 3 + (rnd() * 4 | 0), R, c, rr(0.11, 0.16) * (rnd() < 0.5 ? 1 : -1), rr(0.9, 1.1)); }
  if (rnd() < 0.7) { const R = rr(14, 30), c = place(R + 4, 0.7, 2, 5, -34, -14); if (c) crowd(tunas, 7 + (rnd() * 8 | 0), R, c, rr(0.16, 0.24) * (rnd() < 0.5 ? 1 : -1), rr(0.9, 1.2)); }
  if (rnd() < 0.5) { const R = rr(10, 22), c = place(R + 4, 0.7, 2, 5, -32, -12); if (c) crowd(barras[0], 1 + (rnd() < 0.35), R, c, rr(0.1, 0.15) * (rnd() < 0.5 ? 1 : -1), rr(1, 1.3)); }
  if (rnd() < 0.45) { const R = rr(12, 24), c = place(R + 4, 0.7, 2, 5, -34, -14); if (c) crowd(barras[1], 10 + (rnd() * 10 | 0), R, c, rr(0.12, 0.18) * (rnd() < 0.5 ? 1 : -1), rr(0.9, 1.1)); }

  // a great white: rare, in deep open water, and never among the home islands
  cs(48);
  if (!isStarterZone(X0 + CHK * 0.5, Z0 + CHK * 0.5) && rnd() < 0.035) {
    const R = rr(22, 34), c = place(R, 0.7, 2, 4, -30, -10);
    if (c) whites.push(c[0], c[1], c[2], R, rnd() * TAU, rr(0.10, 0.14) * (rnd() < 0.5 ? 1 : -1), rr(2.5, 3), rnd());
  }
  hunt('reefShark', sharks); hunt('greatWhite', whites); hunt('barracuda', barras[0]); hunt('chevron', barras[1]);

  // small schools near the top, within reach of a breath
  cs(35);
  for (const k of [0, 1, 1]) {
    if (rnd() > 0.6) continue;
    const R = rr(3.5, 7), c = place(R, 0.6, 2.4, 1, -9, -5), dir = rnd() < 0.5 ? 1 : -1, sd = rnd();
    if (c) for (let i = 0, n = 6 + (rnd() * 7 | 0); i < n; i++) reef[k].push(c[0], c[1], c[2], R, rnd(), dir * 1.5 / R, 0.24 * rr(0.9, 1.15), sd);
  }

  cs(15);
  const crawl = [[], []], CR = [[0.5, 1.4, 0.2, 0.45, 0.6, 1.3], [0.8, 1.8, 0.14, 0.3, 0.8, 1.4]];
  const loopOk = (x, y, z, R) => {
    for (let a = 0; a < 8; a++) {
      const px = x + R * cos(a * TAU / 8), pz = z + R * 0.7 * sin(a * TAU / 8);
      if (Dw(px, y + 0.3, pz) > 0 || Dw(px, y - 0.35, pz) <= 0) return false;
    }
    return true;
  };
  // the plane through the seabed under a path, so the animal walks on the ground: [height at the middle, slopes packed into
  // a whole number], or null where the ground is too uneven. Read by vsSeabed in wgsl.js
  const seabedPlane = (x, y, z, R) => {
    const floorAt = (px, pz) => {
      let a = y - 0.5, b = y + 0.45; // ground at a, water at b
      for (let i = 0; i < 9; i++) { const c = (a + b) / 2; if (Dw(px, c, pz) > 0) a = c; else b = c; }
      return (a + b) / 2;
    };
    const H = []; let m = 0, sx = 0, sz = 0;
    for (let i = 0; i < 8; i++) { const c = cos(i * TAU / 8), s = sin(i * TAU / 8), h = floorAt(x + R * c, z + R * 0.7 * s); H.push(h); m += h / 8; sx += h * c / 4 / R; sz += h * s / 4 / (R * 0.7); }
    const qx = round(sx * 48) + 32, qz = round(sz * 48) + 32;
    if (min(qx, qz) < 0 || max(qx, qz) > 63) return null;
    for (let i = 0; i < 8; i++) if (abs(m + R * ((qx - 32) / 48 * cos(i * TAU / 8) + (qz - 32) / 48 * 0.7 * sin(i * TAU / 8)) - H[i]) > 0.06 + 0.02 * R) return null;
    return [m, qx * 64 + qz];
  };
  const stones = chunks.flatMap((g) => g.flatMap((b) => Array.from({ length: b.length / 12 }, (_, i) => b.slice(i * 12, i * 12 + 4)))).filter((q) => q[3] > 0.15);
  // a path has to keep clear of the stones lying on the seabed (q: middle and size; w: half the animal's width)
  const clear = (x, y, z, R, w) => {
    const near = stones.filter((q) => abs(q[1] - y) < q[3] + 0.6 && hypot(q[0] - x, q[2] - z) < R + q[3] + w);
    for (let i = 0; i < 20 && near.length; i++) {
      const px = x + R * cos(i * TAU / 20), pz = z + R * 0.7 * sin(i * TAU / 20);
      if (near.some((q) => hypot(q[0] - px, q[2] - pz) < q[3] * 0.95 + w)) return false;
    }
    return true;
  };
  for (const [k, cnt] of [[0, 24], [1, 10]]) {
    for (let n = 0, tries = 0; n < cnt && tries < 3000 && nCore; tries++) {
      const i = pickV(), x = T.wp[i], y = T.wp[i + 1], z = T.wp[i + 2], R = rr(CR[k][0], CR[k][1]);
      if (T.wn[i + 1] < 0.8 || !inC(x, z) || y > -4 || !loopOk(x, y, z, R)) continue;
      const bed = seabedPlane(x, y, z, R);
      if (!bed || !clear(x, bed[0], z, R, k ? 0.5 : 0.3)) continue;
      const c = CR[k];
      crawl[k].push(x, bed[0], z, R, rnd() * TAU, rr(c[2], c[3]) / R * (rnd() < 0.5 ? 1 : -1), rr(c[4], c[5]), bed[1] + min(rnd(), 0.999));
      n++;
    }
  }

  // --- morays under stones, octopuses on open ground, cuttlefish in twos and threes just above it (game/reeflife.js)
  cs(49);
  const den = [[], [], []], SHALLOW = -22; // where there is such ground, within easy reach of a breath
  const bedAt = (x, y, z) => { // the seabed near height y: up to 0.9 m above it and 1.4 m below
    if (Dw(x, y + 0.9, z) > 0) return null;
    let a = y + 0.9; while (a > y - 1.4 && Dw(x, a, z) <= 0) a -= 0.15;
    return a > y - 1.4 ? a + 0.075 : null;
  };
  const doors = stones.filter((q) => q[3] > 0.45 && q[3] < 1.7 && q[1] < -4 && inC(q[0], q[2]));
  for (let n = 0, tries = 0; n < 5 && tries < 160 && doors.length; tries++) {
    const q = doors[rnd() * doors.length | 0], sz = rr(0.85, 1.25), yaw = rnd() * TAU, c = cos(yaw), s = sin(yaw), pitch = rr(0.12, 0.4);
    const out = 0.5 * q[3], R = 0.45 * q[3] + rr(0.45, 0.62) * sz, bed = bedAt(q[0] + c * q[3] * 0.95, q[1], q[2] + s * q[3] * 0.95);
    if (bed === null || bed > q[1] + 0.35 * q[3]) continue; // from under the stone, not out of its top
    const x = q[0] + c * out, y = bed + 0.12 * sz, z = q[2] + s * out, far = R + 0.5; let ok = true;
    for (let d = q[3] * 0.6 + 0.2; d < far && ok; d += 0.2) { // room for its neck
      const px = x + c * d, pz = z + s * d, py = y + sin(pitch) * d;
      ok = Dw(px, py, pz) < -0.02 && !stones.some((o) => o !== q && hypot(o[0] - px, o[1] - py, o[2] - pz) < o[3] * 0.9 + 0.1);
    }
    for (let i = 0; i < den[0].length && ok; i += 8) ok = hypot(den[0][i] - x, den[0][i + 2] - z) > 8;
    if (ok) { den[0].push(x, y, z, R, yaw, pitch, sz, min(rnd(), 0.999)); n++; }
  }
  for (let n = 0, tries = 0, want = rnd() * 4 | 0; n < want && tries < 400 && nCore; tries++) {
    const i = pickV(), x = T.wp[i], y = T.wp[i + 1], z = T.wp[i + 2], sz = rr(0.8, 1.2);
    if (T.wn[i + 1] < 0.9 || !inC(x, z) || y > -4 || (tries < 280 && y < SHALLOW) || stones.some((q) => hypot(q[0] - x, q[2] - z) < q[3] + 0.4 * sz && abs(q[1] - y) < 2)) continue;
    const bed = bedAt(x, y, z); if (bed === null) continue;
    den[1].push(x, bed, z, 0, rnd() * TAU, 0, sz, min(rnd(), 0.999)); n++;
  }
  if (rnd() < 0.6) for (let tries = 0; !den[2].length && tries < 80 && nCore; tries++) {
    const i = pickV(), x = T.wp[i], y = T.wp[i + 1] + rr(1.1, 1.8), z = T.wp[i + 2], R = rr(1.8, 3.4), dir = rnd() < 0.5 ? 1 : -1, ph = rnd() * TAU;
    if (!inC(x, z) || y > -4 || (tries < 60 && y < SHALLOW) || !ovalClear(x, y, z, R + 0.4, 0.7, 0.35, 0.5)) continue;
    for (let k = 0, cnt = 2 + (rnd() * 2 | 0); k < cnt; k++) den[2].push(x, y + rr(-0.15, 0.15), z, R * rr(0.92, 1.1), ph + k * 1.7 / R * dir, dir * 0.42 / R, rr(0.7, 1.05), min(rnd(), 0.999));
  }
  for (const [k, kind] of REEF_KINDS.entries()) hunt(kind, den[k]);

  // --- jellyfish: schools (blooms) of small ones + larger solitary ones
  const jellies = [];
  cs(20);
  // schools of small jellyfish
  for (let b = 0, nb = 1 + (rnd() < 0.65 ? 1 : 0); b < nb; b++) {
    const c = place(8, 0.75, 3, 2.5, -32, -5);
    if (!c) continue;
    const cnt = 14 + (rnd() * 14 | 0);
    const dir = rnd() < 0.5 ? 1 : -1;
    const schoolSd = rnd();
    for (let i = 0; i < cnt; i++) {
      const ox = c[0] + rr(-7, 7), oy = clamp(c[1] + rr(-3.2, 3.2), -38, -3.5), oz = c[2] + rr(-7, 7);
      if (Dw(ox, oy, oz) > -1.2) continue;
      const R = rr(2.0, 5.5);
      jellies.push(ox, oy, oz, R, rnd(), dir * rr(0.05, 0.11), rr(0.24, 0.46), fract(schoolSd + rr(-0.08, 0.08)));
    }
  }
  // larger solitary jellyfish
  for (let s = 0, ns = 1 + (rnd() < 0.7 ? 1 : 0) + (rnd() < 0.35 ? 1 : 0); s < ns; s++) {
    const R = rr(6, 15);
    const c = place(R, 0.75, 3, 4, -34, -7);
    if (!c) continue;
    jellies.push(c[0], c[1], c[2], R, rnd(), (rnd() < 0.5 ? 1 : -1) * rr(0.025, 0.055), rr(1.25, 2.35), rnd());
  }

  // --- land fauna (biome-tied):
  //   Coastal Beaches: Shore Crabs
  //   Sunlit Meadows & Temperate Forests: Rabbits & Deer herds (bucks + does)
  //   Rocky Highlands & Pine Forests: Timber Wolf packs & Snow Hares
  //   Alpine Peaks & High Crags: Snow Leopards & Snow Hares
  const rabbits = [];
  const deer = [[], []]; // 0 = doe, 1 = antlered buck
  const shoreCrabs = [];
  const wolves = [];
  const leopards = [];
  const lizards = [];
  const coconutCrabs = [];
  const turkeys = [];
  const fauna = [...hunters]; // huntable & solid fauna metadata
  const chunkStarter = isStarterZone(X0 + CHK * 0.5, Z0 + CHK * 0.5);
  // of neighbouring chunks a cat could live in, one has it
  const leopardLand = (i, j, { low, high: top }) => {
    const claim = (a, b) => (Math.imul(Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ 0x5bd1e995, 1274126177) >>> 8) + ((a & 1023) * 1024 + (b & 1023)) * 1e-7;
    const high = (a, b) => [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].filter(([u, v]) => { const h = landH((a + u) * CHK, (b + v) * CHK); return h > low + 1 && h < top - 2; }).length > 2;
    const own = claim(i, j);
    return ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => claim(i + a, j + b) > own && high(i + a, j + b));
  };
  const landLoopOk = (cx, cz, R, kz, minH, maxH, allowMystic = false) => {
    if (cityAt(cx, cz, R + 2) || onRoad(cx, cz, R + 2) || onOutpost(cx, cz, R + 2)) return false;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const b = biomeAt(cx + R * cos(a), cz + R * kz * sin(a));
      if (b.h < minH || b.h > maxH || (!allowMystic && b.mystic > 0.52) || isWet(cx + R * cos(a), cz + R * kz * sin(a), 1)) return false;
    }
    // nor may it lead over a cliff or through an outcrop
    for (const r of [R, max(R - 2, 0.5)]) { // they walk a little inside the line they ask about
      const n = max(12, ceil(r * TAU / 1.5)); let px = cx + r, pz = cz, ph = landH(px, pz);
      for (let i = 1; i <= n; i++) {
        const a = i / n * TAU, x = cx + r * cos(a), z = cz + r * kz * sin(a), h = landH(x, z);
        if (abs(h - ph) > 1.2 * hypot(x - px, z - pz) || (crops && inOutcrop(x, z, 1))) return false;
        px = x; pz = z; ph = h;
      }
    }
    return true;
  };
  cs(24);
  if (maxLandY > 0.5) {
    let seqRb = 0, seqDr = 0, seqSc = 0, seqWf = 0, seqLp = 0, seqLz = 0, seqCc = 0;

    // Starter Castaway Archipelago Fauna: Harmless Tropical Lizards + Night-Only Aggressive Large Coconut Crabs
    if (chunkStarter && maxLandY > 1.2) {
      for (let t = 0; t < 28 && seqLz < 7; t++) {
        const cx = X0 + rr(10, CHK - 10), cz = Z0 + rr(10, CHK - 10);
        const R = rr(2.2, 5.5);
        if (!landLoopOk(cx, cz, R + 0.8, 0.72, 1.1, 14.0, true)) continue;
        const id = `lz:${ci}:${cj}:${seqLz++}`;
        if (isHarvested(id)) continue;
        const dir = rnd() < 0.5 ? 1 : -1;
        const ph = rnd() * TAU, spd = dir * rr(0.24, 0.42) / R, sz = rr(0.75, 1.15), sd = rnd();
        const instIdx = lizards.length / 8;
        lizards.push(cx, 0, cz, R, ph, spd, sz, sd);
        fauna.push({
          id, name: 'Island Lizard', type: 'fauna', kind: 'lizard', variant: 0, instIdx,
          ax: cx, az: cz, R, ph, spd, sz, sd,
          hp: 18, maxHp: 18, drops: { raw_meat: 1, hide: 1 }, dead: false,
        });
      }
      for (let t = 0; t < 24 && seqCc < 3; t++) {
        const cx = X0 + rr(14, CHK - 14), cz = Z0 + rr(14, CHK - 14);
        const R = rr(4.5, 9.5);
        if (!landLoopOk(cx, cz, R + 1.2, 0.72, 1.2, 12.0, true)) continue;
        const id = `cc:${ci}:${cj}:${seqCc++}`;
        if (isHarvested(id)) continue;
        const dir = rnd() < 0.5 ? 1 : -1;
        const ph = rnd() * TAU, spd = dir * rr(0.14, 0.24) / R, sz = rr(2.1, 2.6), sd = rnd();
        const instIdx = coconutCrabs.length / 8;
        coconutCrabs.push(cx, 0, cz, R, ph, spd, sz, sd);
        fauna.push({
          id, name: 'Giant Coconut Crab', type: 'fauna', kind: 'coconutCrab', variant: 0, instIdx,
          ax: cx, az: cz, R, ph, spd, sz, sd,
          hp: 55, maxHp: 55, drops: { raw_meat: 2, bone: 2 }, dead: false,
        });
      }
    }

    // 1) Coastal Beach Shore Crabs (outer worlds)
    if (!chunkStarter && hasCoast) {
      for (let t = 0; t < 36 && seqSc < 10; t++) {
        const cx = X0 + rr(8, CHK - 8), cz = Z0 + rr(8, CHK - 8);
        const R = rr(1.2, 3.2);
        if (!landLoopOk(cx, cz, R + 0.6, 0.7, 0.35, 3.3, true)) continue;
        const id = `sc:${ci}:${cj}:${seqSc++}`;
        if (isHarvested(id)) continue;
        const dir = rnd() < 0.5 ? 1 : -1;
        const ph = rnd() * TAU, spd = dir * rr(0.28, 0.52) / R, sz = rr(0.7, 1.25), sd = rnd();
        const instIdx = shoreCrabs.length / 8;
        shoreCrabs.push(cx, 0, cz, R, ph, spd, sz, sd);
        fauna.push({
          id, name: 'Shore Crab', type: 'fauna', kind: 'shoreCrab', variant: 0, instIdx,
          ax: cx, az: cz, R, ph, spd, sz, sd,
          hp: 20, maxHp: 20, drops: { raw_meat: 1, bone: 1 }, dead: false,
        });
      }
    }

    // 2) Meadow & Forest Rabbits (2.8..15.5 m, outer worlds)
    if (!chunkStarter && maxLandY > 3.2) {
      for (let g = 0, ng = 2 + (rnd() * 3 | 0); g < ng; g++) {
        const cx = X0 + rr(14, CHK - 14), cz = Z0 + rr(14, CHK - 14);
        const R = rr(3.5, 8.0);
        if (!landLoopOk(cx, cz, R + 1.5, 0.75, 2.8, 15.5)) continue;
        const cnt = 2 + (rnd() * 3 | 0);
        for (let i = 0; i < cnt; i++) {
          const ox = cx + rr(-3.2, 3.2), oz = cz + rr(-3.2, 3.2);
          const dir = rnd() < 0.5 ? 1 : -1;
          const r = rr(2.5, R), ph = rnd() * TAU, spd = dir * rr(0.16, 0.28) / max(r, 2.5), sz = rr(0.82, 1.18), sd = rnd();
          const id = `rb:${ci}:${cj}:${seqRb++}`;
          if (isHarvested(id)) continue;
          const instIdx = rabbits.length / 8;
          rabbits.push(ox, 0, oz, r, ph, spd, sz, sd);
          fauna.push({
            id, name: 'Rabbit', type: 'fauna', kind: 'rabbit', variant: 0, instIdx,
            ax: ox, az: oz, R: r, ph, spd, sz, sd,
            hp: 25, maxHp: 25, drops: { raw_meat: 1, hide: 1, bone: 1 }, dead: false,
          });
        }
      }

      // 3) Deer herds in Sunlit Meadows & Temperate Forests (3.4..16.8 m)
      for (let h = 0, nh = 1 + (rnd() < 0.65 ? 1 : 0); h < nh; h++) {
        const cx = X0 + rr(20, CHK - 20), cz = Z0 + rr(20, CHK - 20);
        const R = rr(8, 17);
        if (!landLoopOk(cx, cz, R + 2, 0.72, 3.4, 16.8)) continue;
        const dir = rnd() < 0.5 ? 1 : -1;
        const spd = dir * rr(0.06, 0.10) / (R / 10);
        const ph0 = rnd() * TAU;
        const addDeer = (variant, ox, oz, r, ph, sz, sd) => {
          const id = `dr:${ci}:${cj}:${seqDr++}`;
          if (isHarvested(id)) return;
          const instIdx = deer[variant].length / 8;
          deer[variant].push(ox, 0, oz, r, ph, spd, sz, sd);
          const hp = variant ? 95 : 70;
          fauna.push({
            id, name: variant ? 'Deer (Buck)' : 'Deer (Doe)', type: 'fauna', kind: 'deer', variant, instIdx,
            ax: ox, az: oz, R: r, ph, spd, sz, sd,
            hp, maxHp: hp,
            drops: variant
              ? { raw_meat: 4, hide: 3, sinew: 2, bone: 3, antler: 1 }
              : { raw_meat: 3, hide: 2, sinew: 2, bone: 2 },
            dead: false,
          });
        };
        addDeer(1, cx + rr(-2.5, 2.5), cz + rr(-2.5, 2.5), R * rr(0.92, 1.08), ph0, rr(0.95, 1.15), rnd());
        for (let i = 0, nd = 1 + (rnd() * 3 | 0); i < nd; i++) {
          addDeer(0, cx + rr(-3.5, 3.5), cz + rr(-3.5, 3.5), R * rr(0.9, 1.1), ph0 + rr(-0.35, 0.35), rr(0.82, 1.02), rnd());
        }
      }
    }

    // 4) Rocky Highlands & Alpine Peaks: Snow Hares (15..37 m, outer worlds)
    if (!chunkStarter && maxLandY > 15.0) {
      for (let g = 0; g < 3; g++) {
        const cx = X0 + rr(14, CHK - 14), cz = Z0 + rr(14, CHK - 14);
        const R = rr(3.5, 7.5);
        if (!landLoopOk(cx, cz, R + 1.5, 0.75, 15.0, 38.0, true)) continue;
        for (let i = 0, cnt = 2 + (rnd() * 2 | 0); i < cnt; i++) {
          const ox = cx + rr(-3.0, 3.0), oz = cz + rr(-3.0, 3.0);
          const dir = rnd() < 0.5 ? 1 : -1;
          const r = rr(2.5, R), ph = rnd() * TAU, spd = dir * rr(0.18, 0.30) / max(r, 2.5), sz = rr(0.92, 1.25), sd = rnd();
          const id = `rb:${ci}:${cj}:${seqRb++}`;
          if (isHarvested(id)) continue;
          const instIdx = rabbits.length / 8;
          rabbits.push(ox, 0, oz, r, ph, spd, sz, sd);
          fauna.push({
            id, name: 'Snow Hare', type: 'fauna', kind: 'rabbit', variant: 0, instIdx,
            ax: ox, az: oz, R: r, ph, spd, sz, sd,
            hp: 28, maxHp: 28, drops: { raw_meat: 1, hide: 2, bone: 1 }, dead: false,
          });
        }
      }
    }

    // 4b) Wild Turkeys strutting in East & Temperate Forests / Savanna Glades (huntable ground bird!)
    if (!chunkStarter && maxLandY > 3.2) {
      let seqTk = 0;
      const midCardTk = cardinalAt(X0 + CHK * 0.5, Z0 + CHK * 0.5);
      if ((midCardTk.dominant === 'east' || midCardTk.dominant === 'north' || midCardTk.ring === 1) && rnd() < 0.58) {
        for (let t = 0; t < 18 && seqTk < 4; t++) {
          const cx = X0 + rr(10, CHK - 10), cz = Z0 + rr(10, CHK - 10);
          const R = rr(2.5, 5.5);
          if (!landLoopOk(cx, cz, R + 0.8, 0.78, 3.2, 15.0, false)) continue;
          const id = `tk:${ci}:${cj}:${seqTk++}`;
          if (isHarvested(id)) continue;
          const dir = rnd() < 0.5 ? 1 : -1;
          const ph = rnd() * TAU, spd = dir * rr(0.22, 0.36) / R, sz = rr(0.88, 1.12), sd = rnd();
          const instIdx = turkeys.length / 8;
          turkeys.push(cx, 0, cz, R, ph, spd, sz, sd);
          fauna.push({
            id, name: 'Wild Turkey', type: 'fauna', kind: 'turkey', variant: 0, instIdx,
            ax: cx, az: cz, R, ph, spd, sz, sd,
            hp: 24, maxHp: 24, drops: { raw_meat: 2, feather: 4, bone: 1 }, dead: false,
          });
        }
      }
    }

    const wildCard = cardinalAt(X0 + CHK / 2, Z0 + CHK / 2);
    // 5) Mountain & Pine-Ridge Wolf Packs (10.5..26.5 m, outer worlds)
    const packs = []; // where they are, killed or not
    if (!chunkStarter && maxLandY > 10.5) {
      for (let p = 0; p < 2; p++) {
        const cx = X0 + rr(20, CHK - 20), cz = Z0 + rr(20, CHK - 20);
        const R = rr(9, 16);
        if (!landLoopOk(cx, cz, R + 2, 0.75, 10.5, 26.5, true)) continue;
        const breed = wolvesOf(wildCard, hash2u(ci, cj, 71 + p));
        const here = hash2u(ci, cj, 91 + p) < menace('packs', wildCard); if (here) packs.push([cx, cz]);
        const dir = rnd() < 0.5 ? 1 : -1;
        const spd = dir * rr(0.08, 0.13) / (R / 10);
        const ph0 = rnd() * TAU;
        for (let i = 0, nw = 2 + (rnd() < 0.5 ? 1 : 0); i < nw; i++) {
          const id = `wf:${ci}:${cj}:${seqWf++}`;
          if (!here || isHarvested(id)) continue;
          const ox = cx + rr(-3.0, 3.0), oz = cz + rr(-3.0, 3.0);
          const r = R * rr(0.9, 1.1), ph = ph0 + rr(-0.32, 0.32), first = i === 0, sz = rr(0.92, 1.15) * breed.size * (first ? LEADER.size : 1), sd = coatSeed(breed, rnd());
          if (i >= (breed.most || 9)) continue;
          const instIdx = wolves.length / 8, hp = round(breed.hp * (first ? LEADER.hp : 1)), k = breed.size > 1.4 ? 2 : 1;
          wolves.push(ox, 0, oz, r, ph, spd, sz, sd);
          fauna.push({
            id, name: first ? `${breed.name} · leads the pack` : breed.name, type: 'fauna', kind: 'wolf', breed: breed.id, pack: `wf:${ci}:${cj}:${p}`, leader: first, variant: 0, instIdx,
            ax: ox, az: oz, R: r, ph, spd, sz, sd,
            hp, maxHp: hp, drops: { raw_meat: 3 * k, hide: 3 * k, sinew: 2 * k, bone: 2 * k }, dead: false,
          });
        }
      }
    }

    // 6) The great cats (outer worlds): one to a territory, or a pride of lions, and away from the packs
    const catBreed = catOf(wildCard, hash2u(ci, cj, 77));
    if (!chunkStarter && maxLandY > catBreed.low && (catBreed.low > 15 || hash2u(ci, cj, 78) < 0.5) && hash2u(ci, cj, 93) < menace('cats', wildCard) && leopardLand(ci, cj, catBreed)) {
      for (let t = 0; t < 12 && seqLp < 1; t++) {
        const cx = X0 + rr(22, CHK - 22), cz = Z0 + rr(22, CHK - 22);
        const R = rr(10, 18);
        if (packs.some(([x, z]) => hypot(x - cx, z - cz) < 40) || !landLoopOk(cx, cz, R + 2, 0.75, catBreed.low, catBreed.high, true)) continue;
        const dir = rnd() < 0.5 ? 1 : -1, ph0 = rnd() * TAU, pride = catBreed.pride || 1, spd = dir * rr(0.07, 0.11) / (R / 10);
        for (let i = 0; i < pride; i++) {
        const id = `lp:${ci}:${cj}:${seqLp++}`, first = pride > 1 && i === 0; // the lion, and then his lionesses
        const ph = ph0 + i * 0.35, r = R - i * 1.2, sz = rr(1.0, 1.22) * catBreed.size * (pride > 1 && !first ? 0.88 : 1), sd = coatSeed(catBreed, pride > 1 ? (first ? 0.4 : 0.5) * rnd() + (first ? 0 : 0.5) : rnd());
        if (isHarvested(id)) continue;
        const instIdx = leopards.length / 8, hp = round(catBreed.hp * (first ? LEADER.hp : pride > 1 ? 0.75 : 1));
        leopards.push(cx, 0, cz, r, ph, spd, sz, sd);
        fauna.push({
          id, name: pride > 1 && !first ? 'Lioness' : catBreed.name, type: 'fauna', kind: 'leopard', breed: catBreed.id, side: catBreed.side, pack: pride > 1 ? `lp:${ci}:${cj}` : null, leader: first, variant: 0, instIdx,
          ax: cx, az: cz, R: r, ph, spd, sz, sd,
          hp, maxHp: hp, drops: { raw_meat: 4, hide: catBreed.size > 1.2 ? 6 : 4, sinew: 3, bone: 3 }, dead: false,
        });
        }
      }
    }
  }

  // --- Milestone 8: Procedural Civilization Ruins & Lore Archives (Ring 1–3 + Diagonal War Zones)
  {
    const stand = (rx, ry, rz, cAt, id) => {
      const kind =
        cAt.dominant === 'north' ? 0 :
        cAt.dominant === 'south' ? 1 :
        cAt.dominant === 'west' ? 2 :
        cAt.dominant === 'east' ? 3 : 4;
      const mat = kind === 2 || kind === 3 ? 17 : 18;
      const rot = rnd() * TAU;
      const q = qAxis(0, 1, 0, rot);
      const sc = kind === 4 ? rr(0.85, 1.15) : rr(0.92, 1.18);
      const instIdx = ruins[kind].length / 12;
      ruins[kind].push(rx, ry - 0.15, rz, sc, q[0], q[1], q[2], q[3], mat, kind === 1 || kind === 3 ? 0.8 + 0.19 * rnd() : 0.77 * rnd(), 1, 0); // above 0.78: Solaris alloy and heartwood
      addSph(rx, ry + 1.1 * sc, rz, 1.9 * sc);
      const lore = pickLoreForLocation(cAt, rnd());
      nodes.push({
        id,
        name: lore.title,
        type: 'ruin',
        loreId: lore.id,
        scanned: isHarvested(id),
        x: rx, y: ry + 1.2 * sc, z: rz, r: 2.6 * sc, h: 0,
        hp: 1, maxHp: 1,
        drops: lore.drops,
        bufKind: 'ruin', variant: kind, instIdx,
        sphRefs: [], capRefs: [], dead: false,
      });
    };
    cs(47);
    const midX = X0 + CHK * 0.5, midZ = Z0 + CHK * 0.5;
    const midCard = cardinalAt(midX, midZ);
    if (midCard.ring >= 1 && nCore > 40) {
      // Uniform low per-chunk density across Rings 1–3 (~4.5% of land chunks; ~2.2% in War-Zone margins)
      // so Ring 1 has only a few Archives per cardinal direction and larger outer rings keep the same relative density
      const spawnChance = midCard.warZone > 0.52 ? 0.022 : 0.045;
      let seqR = 0;
      if (rnd() < spawnChance) {
        for (let t = 0; t < 6; t++) {
          const k = pickV();
          const rx = T.wp[k], ry = T.wp[k + 1], rz = T.wp[k + 2];
          if (ry < 2.2 || T.wn[k + 1] < 0.84) continue;
          const cAt = cardinalAt(rx, rz);
          if (cAt.ring < 1 || cityAt(rx, rz, 6) || onRoad(rx, rz, 4) || onOutpost(rx, rz, 8)) continue;
          stand(rx, ry, rz, cAt, `ruin:${ci}:${cj}:${seqR++}`);
          break;
        }
      }
    }
    const by = roadRuin(X0, Z0, CHK); if (by) { cs(48); stand(by.x, landH(by.x, by.z), by.z, cardinalAt(by.x, by.z), `ruin:road:${ci}:${cj}`); } // and the one that lies by the old road
  }

  for (const w of wrecks) if (inC(w.x, w.z)) solid(11, w.x, w.y, w.z, 1, w.q, 3, 0);
  // rocks lie in order of their cells, so that those near, far and out of sight can be drawn apart
  const rockCells = [0, 1, 2, 3].map((m) => {
    const a = solids[m] || [], n = a.length / 12, cell = (i) => cellOf(a[i * 12], a[i * 12 + 2]);
    const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => cell(i) - cell(j) || i - j), now = new Map(order.map((i, k) => [i, k]));
    const start = new Uint32Array(nCells + 1), lo = new Float32Array(nCells).fill(1e9), hi = new Float32Array(nCells).fill(-1e9);
    for (let i = 0; i < n; i++) {
      const c = cell(i), y = a[i * 12 + 1], r = max(3, a[i * 12 + 3] * 1.5);
      start[c + 1]++; lo[c] = min(lo[c], y - r); hi[c] = max(hi[c], y + r);
    }
    for (let c = 0; c < nCells; c++) start[c + 1] += start[c];
    if (n) solids[m] = order.flatMap((i) => a.slice(i * 12, i * 12 + 12));
    for (const nd of nodes) if (nd.bufKind === 'solid' && nd.variant === m) nd.instIdx = now.get(nd.instIdx);
    return { n, start, lo, hi };
  });
  const sol = { data: [], ranges: [] };
  let si = 0;
  for (let m = 0; m < 13; m++) {
    const a = solids[m] || [];
    sol.ranges.push([si, a.length / 12]);
    si += a.length / 12;
    for (let i = 0; i < a.length; i++) sol.data.push(a[i]);
  }
  rockCells.forEach((o, m) => { for (let c = 0; c <= nCells; c++) o.start[c] += sol.ranges[m][0]; });
  for (const nd of nodes) {
    nd.finalIdx = nd.bufKind === 'solid' ? sol.ranges[nd.variant][0] + nd.instIdx : nd.instIdx;
  }
  const packC = (L, w = 12) => {
    let n = 0;
    const start = new Uint32Array(nCells + 1);
    for (let c = 0; c < nCells; c++) { start[c] = n; n += L[c].length / w; }
    start[nCells] = n;
    const data = new Float32Array(n * w), lo = new Float32Array(nCells).fill(1e9), hi = new Float32Array(nCells).fill(-1e9);
    let k = 0;
    for (let c = 0; c < nCells; c++) {
      const a = L[c];
      for (let i = 0; i < a.length; i += w) {
        for (let j = 0; j < w; j++) data[k++] = a[i + j];
        lo[c] = min(lo[c], a[i + 1] - 3);
        hi[c] = max(hi[c], a[i + 1] + 3);
      }
    }
    return { data, n, start, lo, hi };
  };

  // Progressive resource hardness, minTier, cardinal specialization & Ring HP scaling (Ring 1..3)
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    if (nd.type !== 'tree' && nd.type !== 'rock' && nd.type !== 'crystal') continue;
    const card = cardinalAt(nd.x, nd.z);
    if (card.ring <= 0) continue;
    const effRing = (nd.type === 'tree' && nd.treeRing) ? nd.treeRing : card.ring;
    nd.minTier = effRing;
    const hpMult = 1 + effRing * 0.55;
    nd.maxHp = round(nd.maxHp * hpMult);
    nd.hp = nd.maxHp;
    if (nd.drops) {
      if (nd.type === 'tree') {
        if (card.dominant === 'west') {
          if (effRing === 1) nd.drops.ash_timber = (nd.drops.ash_timber || 0) + 2;
          else if (effRing === 2) { nd.drops.crimson_timber = (nd.drops.crimson_timber || 0) + 2; nd.drops.ash_timber = (nd.drops.ash_timber || 0) + 1; }
          else if (effRing >= 3) { nd.drops.petrified_wood = (nd.drops.petrified_wood || 0) + 2; nd.drops.crimson_timber = (nd.drops.crimson_timber || 0) + 1; }
        } else {
          if (effRing === 2 && nd.bufKind === 'pines') nd.drops.ironwood_log = (nd.drops.ironwood_log || 0) + 2;
          if (effRing >= 3) nd.drops.worldroot_bough = (nd.drops.worldroot_bough || 0) + 2;
        }
        if (card.dominant === 'east') {
          nd.drops.resin = (nd.drops.resin || 0) + effRing;
          if (effRing >= 2 || rnd() < 0.35) nd.drops.spirit_dew = (nd.drops.spirit_dew || 0) + (effRing >= 3 ? 3 : effRing === 2 ? 2 : 1);
        }
      } else if (card.dominant === 'north' && nd.type === 'rock') {
        nd.name = card.ring >= 3 ? 'Tungsten Fission Bulkhead' : card.ring === 2 ? 'Heavy Iron-Slag Vein' : 'Coal-Slag Boulder';
        nd.drops.coal = (nd.drops.coal || 0) + card.ring;
        nd.drops.ore_copper = (nd.drops.ore_copper || 0) + 1; nd.drops.ore_iron = card.ring === 1 ? 3 : card.ring * 2 + 1; // steel has to be made of it
        if (card.ring >= 3) nd.drops.ore_tungsten = 2;
        if (card.ring >= 3 && rnd() < 0.1) nd.drops.uranium_rod = (nd.drops.uranium_rod || 0) + 1;
      } else if (card.dominant === 'south' && nd.type !== 'tree') {
        nd.name = card.ring >= 3 ? 'Quantum Lattice Node' : card.ring === 2 ? 'Prismatic Silicon Monolith' : 'Quartz-Silicon Outcrop';
        nd.drops.silicon = (nd.drops.silicon || 0) + card.ring;
        if (card.ring === 1 && nd.type === 'crystal' && hash2u(floor(nd.x * 8), floor(nd.z * 8), 95) < 0.05) { nd.name = 'Quartz-Grown Solaris Relay'; nd.drops.optic_chip = 1; } // else only the drone nests would have any, this far in
        if (card.ring >= 2 && nd.type === 'crystal') {
          if (hash2u(floor(nd.x * 8), floor(nd.z * 8), 95) < 0.25) nd.drops.optic_chip = (nd.drops.optic_chip || 0) + (card.ring - 1); else nd.drops.silicon += 2;
          nd.drops.astral_prism = (nd.drops.astral_prism || 0) + 1;
        }
      } else if (card.dominant === 'west' && nd.type !== 'tree') {
        nd.name = card.ring >= 3 ? 'Abyssal Runestone Monolith' : card.ring === 2 ? 'Runic Obsidian Pillar' : 'Brimstone Basalt';
        nd.drops.void_salt = (nd.drops.void_salt || 0) + card.ring;
        if (card.ring >= 2) nd.drops.obsidian = card.ring;
        if (card.ring === 1 && (nd.type === 'crystal' || rnd() < 0.55)) nd.drops.brimstone_crystal = (nd.drops.brimstone_crystal || 0) + 1;
        if (card.ring >= 2) {
          nd.drops.mana_shard = (nd.drops.mana_shard || 0) + card.ring;
          if (nd.type === 'crystal' || rnd() < 0.50) nd.drops.blood_quartz = (nd.drops.blood_quartz || 0) + 1;
        }
        if (card.ring >= 3 && (nd.type === 'crystal' || rnd() < 0.40)) {
          nd.drops.mana_core = (nd.drops.mana_core || 0) + 1;
          nd.drops.void_heart = (nd.drops.void_heart || 0) + 1;
        }
      } else if (card.dominant === 'east' && nd.type === 'crystal') {
        nd.name = card.ring >= 3 ? 'Astral Echo-Crystal' : card.ring === 2 ? 'Mind-Crystal Spire' : 'Spirit Crystal';
        nd.drops.spirit_dew = (nd.drops.spirit_dew || 0) + card.ring;
        if (card.ring >= 2) nd.drops.astral_prism = (nd.drops.astral_prism || 0) + 1;
      }
    }
  }

  // Destroyable Group-Mob Spawner Structures & Solitary Roamers in Ring 1..3 chunks (0..5 spawner kinds)
  const spawners = [[], [], [], [], [], []];
  const solitarySpawns = [];
  if (!isStarterZone(X0 + CHK * 0.5, Z0 + CHK * 0.5)) {
    let seqSp = 0;
    const card = cardinalAt(X0 + CHK / 2, Z0 + CHK / 2), wantSp = rnd() < 0.28 * menace('nests', card) ? 1 : 0;
    for (let t = 0; t < 24 && seqSp < wantSp; t++) {
      const x = X0 + rr(12, CHK - 12), z = Z0 + rr(12, CHK - 12);
      const sp = biomeSpec(x, z);
      if (sp.h < 3.4 || sp.card.ring <= 0 || isWet(x, z, 3) || cityAt(x, z, 60) || onRoad(x, z, 3) || onOutpost(x, z, 65)) continue; // no nests under a city's walls
      if (abs(landH(x + 2, z) - landH(x - 2, z)) > 2.2 || abs(landH(x, z + 2) - landH(x, z - 2)) > 2.2) continue;
      const kind = pickSpawnerKind(sp.card, sp.subBiome, rnd());
      if (kind < 0) continue;
      const def = SPAWNER_DEFS[kind];
      const id = `spw:${ci}:${cj}:${seqSp++}`;
      if (isHarvested(id)) continue;
      const yaw = rnd() * TAU;
      const q = qAxis(0, 1, 0, yaw);
      const sc = 1.0 + (sp.card.ring - 1) * 0.14;
      const instIdx = spawners[kind].length / 12;
      spawners[kind].push(x, sp.h - 0.15, z, sc, q[0], q[1], q[2], q[3], 28, creatureSeed(NESTS[kind], abs(x * 0.37 + z * 0.61) % 1), sc, -2); // a creature body (creatures.js), standing
      const hp = round(def.hp * (1 + (sp.card.ring - 1) * 0.45));
      nodes.push({
        id, name: `${def.icon} ${def.name} [Spawner]`, type: 'spawner', kind: def.id, spawnerKind: kind,
        ring: sp.card.ring, x, y: sp.h + 1.3 * sc, z, r: 1.5 * sc, h: 2.6 * sc,
        hp, maxHp: hp, drops: sp.card.ring >= 3 ? { ...def.drops, ...Object.fromEntries(Object.entries(def.rich || {}).map(([k, n]) => [k, n + (def.drops[k] || 0)])) } : { ...def.drops },
        bufKind: 'spawners', variant: kind, instIdx, sphRefs: [], capRefs: [], dead: false,
        spawnTimer: rr(2, 6),
      });
    }
    // Rare independent Solitary Roamer (up to 24% of Ring 1..3 land chunks: MENACE)
    if (rnd() < 0.24 * menace('lone', card)) {
      for (let t = 0; t < 12; t++) {
        const x = X0 + rr(14, CHK - 14), z = Z0 + rr(14, CHK - 14);
        const sp = biomeSpec(x, z);
        if (sp.h < 3.6 || sp.card.ring <= 0 || isWet(x, z, 1) || cityAt(x, z, 20) || onRoad(x, z, 1) || onOutpost(x, z, 1)) continue;
        const mobId = pickSolitaryMob(sp.card, sp.subBiome, rnd());
        if (!mobId) continue;
        solitarySpawns.push({ id: `sol:${ci}:${cj}:0`, mobId, x, z, ring: sp.card.ring, spawned: false });
        break;
      }
    }
  }

  // Rare Procedural Civilization Dungeons, Building Complexes & Mazes with Fixed Sanctum Forges
  const dungeonWalls = [];
  const dungeonPillars = [];
  const sanctumForges = [[], [], [], []];
  const addBoxCol = (x0, y0, z0, x1, y1, z1) => {
    const dx = x1 - x0, dz = z1 - z0;
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    if (dx >= dz) {
      const r = max(0.32, dz * 0.5);
      addCap(x0 + r, y0 + 1.0, mz, x1 - r, y0 + 1.0, mz, r);
      addCap(x0 + r, y0 + 2.3, mz, x1 - r, y0 + 2.3, mz, r);
    } else {
      const r = max(0.32, dx * 0.5);
      addCap(mx, y0 + 1.0, z0 + r, mx, y0 + 1.0, z1 - r, r);
      addCap(mx, y0 + 2.3, z0 + r, mx, y0 + 2.3, z1 - r, r);
    }
  };
  for (const p of placesNear(X0 + CHK / 2, Z0 + CHK / 2, CHK * 1.3)) {
    if (p.type === 'isles') continue;
    const L = p.type === 'landmark' ? LANDMARKS[p.kind] : null, [x, y, z] = L ? [p.x, p.y + 1.8, p.z] : bellOf(p);
    if (inC(x, z)) nodes.push({ id: p.id, name: p.name, type: p.type, x, y, z, r: L ? L.look * GIANT : 0.75, h: 0, hp: 1, maxHp: 1, drops: null, bufKind: 'place', variant: 0, instIdx: 0, sphRefs: [], capRefs: [], dead: false });
  }
  buildDungeonInChunk({
    X0, Z0, X1, Z1, dungeonWalls, dungeonPillars, sanctumForges, nodes, solitarySpawns, addBox: addBoxCol,
  });

  // fruit and nut trees, in small groves. After all the other trees and rocks, which keep the places (and ids) they had
  const fruitTrees = FRUITS.map(() => []);
  cs(38);
  for (let p = 0; p < 7; p++) {
    const px = X0 + rr(4, CHK - 4), pz = Z0 + rr(4, CHK - 4), r = rnd(), sp = biomeSpec(px, pz), all = fruitsAt(sp.card, sp.subBiome, isleWay(px, pz)), k = pickBloom(all, rnd());
    if (k < 0 || r > bloomOdds(all) || (p > 3 && sp.card.ring > 0)) continue; // more tries on the islands, which are mostly water
    const f = FRUITS[k], S = TREE_SHAPES[f.shape], count = round(rr(f.grove[0] - 0.49, f.grove[1] + 0.49));
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + rr(-0.35, 0.35), d = i ? S.reach * 1.9 * sqrt(i + 0.4) * rr(0.95, 1.2) : 0, x = px + cos(a) * d, z = pz + sin(a) * d, age = rnd(), yaw = rnd() * TAU, lean = rr(-0.05, 0.05), tint = rnd();
      const sc = age < 0.18 ? rr(0.4, 0.58) : age < 0.9 ? rr(0.85, 1.2) : rr(1.25, 1.5), lh = landH(x, z), room = S.reach * max(0.7, sc), id = `ft:${ci}:${cj}:${p}:${i}`;
      if (lh < 2.4 || lh > 21 || x < X0 + 1 || x > X1 - 1 || z < Z0 + 1 || z > Z1 - 1 || nearSpawn(x, z, 8) || (isInsideDungeon(x, z, 3) || onOutpost(x, z, 3)) || !treeFits(x, z, room)) continue;
      const y = topSurf(x, z);
      if (y === null || abs(y - lh) > 1.2 || grad(x, y, z)[1] < 0.8) continue;
      let clear = !nodes.some((n) => n.type !== 'tree' && hypot(n.x - x, n.z - z) < 0.5 * sc + (n.r || 0.5));
      for (let b = 0; b < boulders.length && clear; b += 4) clear = hypot(x - boulders[b], z - boulders[b + 2]) > boulders[b + 3] + 0.5 * sc;
      if (!clear) continue;
      recordTree(x, z, room);
      if (isHarvested(id)) continue;
      const ring = sp.card.ring, q = qMul(qAxis(0, 1, 0, yaw), qAxis(0, 0, 1, lean)), py = y - 0.12, list = fruitTrees[k], bears = sc >= YOUNG, n = max(1, round(f.qty * min(1.3, sc)));
      const hp = max(16, round(S.hp * sc * (1 + ring * 0.55))), wood = max(1, round(S.wood * sc));
      const capRefs = addCap(x, py, z, x, py + S.trunk[0] * sc, z, S.trunk[1] * sc);
      nodes.push({ id, name: `${bears ? '' : 'Young '}${f.name}`, type: 'tree', x, y: py, z, r: S.r * sc, h: S.tall * sc, hp, maxHp: hp, ...(ring ? { minTier: ring } : {}), drops: { wood, ...(bears ? { [f.id]: n } : {}) }, ...(bears ? { fruit: { item: f.id, n, plural: f.plural, sap: f.sap }, ripe: true } : {}), bufKind: 'fruitTrees', variant: k, instIdx: list.length / 12, sphRefs: [], capRefs, dead: false });
      list.push(x, py, z, sc, q[0], q[1], q[2], q[3], 27, fruitSeed(k, tint), bears ? 1 : 0, 0); // the 1: in fruit; then how burnt, like any tree
    }
  }

  // food plants, each kind in its own region, in small patches on open ground
  const herbs = HERBS.map(() => []);
  cs(36);
  for (let p = 0, seqHb = 0; p < 9; p++) {
    const px = X0 + rr(5, CHK - 5), pz = Z0 + rr(5, CHK - 5), count = 2 + (rnd() * 3 | 0), home = isStarterZone(px, pz) ? isleWay(px, pz) : cardinalAt(px, pz).dominant, k = HERBS.findIndex((h) => h.home === home);
    if (k < 0 || rnd() < 0.3) continue;
    const H = HERBS[k];
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + rr(-0.5, 0.5), d = i ? rr(1.1, 2.6) : 0, x = px + cos(a) * d, z = pz + sin(a) * d, sc = rr(0.85, 1.25), yaw = rnd() * TAU, sd = (k + rr(0.05, 0.95)) / 4;
      const lh = landH(x, z), room = H.reach * sc;
      if (lh < H.lo || lh > H.hi || (isInsideDungeon(x, z, 1) || onOutpost(x, z, 1)) || !treeFits(x, z, room)) continue;
      const y = topSurf(x, z);
      if (y === null || abs(y - lh) > 1.2 || grad(x, y, z)[1] < 0.8) continue;
      let clear = !nodes.some((n) => hypot(n.x - x, n.z - z) < room + (n.type === 'herb' ? 0.35 : n.type === 'tree' ? min(2.6, 0.4 + n.h * 0.28) : n.r || 0.5));
      for (let b = 0; b < boulders.length && clear; b += 4) clear = hypot(x - boulders[b], z - boulders[b + 2]) > boulders[b + 3] + room;
      if (!clear) continue;
      const q = qAxis(0, 1, 0, yaw), list = herbs[k];
      nodes.push({ id: `hb:${ci}:${cj}:${seqHb++}`, name: H.name, type: 'herb', x, y: y + H.mid * sc, z, r: H.r * sc, h: 0, hp: 1, maxHp: 1, drops: { [H.item]: H.qty }, bufKind: 'herbs', variant: k, instIdx: list.length / 12, sphRefs: [], capRefs: [], dead: false });
      list.push(x, y - 0.02, z, sc, q[0], q[1], q[2], q[3], 25, sd, 1, -1); // -1: too stiff and low for the wind
    }
  }

  // flowers: drifts in the ground, and climbers and orchids on the trees (see flowers.js for what grows where)
  const flowers = FLOWER_MESHES.map(() => []), flowerHosts = []; // [mesh, instance, the id of the tree it is on]
  cs(37);
  for (let p = 0; p < 44; p++) {
    const px = X0 + rr(3, CHK - 3), pz = Z0 + rr(3, CHK - 3), r = rnd(), sp = biomeSpec(px, pz), all = bloomsAt(sp.card, sp.subBiome), k = pickBloom(all, rnd());
    if (k < 0 || r > bloomOdds(all) || (p >= 26 && sp.card.ring > 0)) continue; // more on the islands, which are mostly water
    const f = FLOWERS[k], n = round(rr(f.drift[0], f.drift[1])), list = flowers[meshIndex(k)], hue = rnd();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rr(-0.5, 0.5), d = f.spread * sqrt((i + rnd() * 0.6) / n), x = px + cos(a) * d, z = pz + sin(a) * d, sc = rr(0.8, 1.25), yaw = rnd() * TAU, tint = rnd() < 0.8 ? hue : rnd(), lh = landH(x, z);
      if (lh < 1.9 || lh > 27 || x < X0 || x > X1 || z < Z0 || z > Z1 || (isInsideDungeon(x, z, 1) || onOutpost(x, z, 1)) || !treeFits(x, z, 0.15 - 0.55 * (lh > 3))) continue;
      const y = topSurf(x, z);
      if (y === null || abs(y - lh) > 1.2 || grad(x, y, z)[1] < 0.76) continue;
      let clear = !nodes.some((q) => q.type !== 'tree' && hypot(q.x - x, q.z - z) < 0.25 + min(q.r || 0.5, 1.6));
      for (let b = 0; b < boulders.length && clear; b += 4) clear = hypot(x - boulders[b], z - boulders[b + 2]) > boulders[b + 3] + 0.15;
      if (!clear) continue;
      const q = qAxis(0, 1, 0, yaw);
      list.push(x, y - 0.02, z, sc, q[0], q[1], q[2], q[3], 26, seedOf(k, tint), f.far || FLOWER_FAR, 0);
    }
  }
  const treeList = { palms: () => palms, fanPalms: () => fanPalms, oaks: (v) => oaks[v], pines: (v) => pines[v] };
  for (const nd of nodes) {
    if (nd.type !== 'tree' || !treeList[nd.bufKind]) continue;
    const r = rnd(), r2 = rnd(), tint = rnd(), a = rnd() * TAU, up = rr(1.2, 2.3), sp = biomeSpec(nd.x, nd.z);
    const all = bloomsAt(sp.card, sp.subBiome, true).filter((e) => FLOWERS[e.k].on.includes(nd.bufKind)), k = pickBloom(all, r2);
    if (k < 0 || r > min(0.3, 0.022 * all.reduce((s, e) => s + e.w, 0))) continue;
    const mi = meshIndex(k, nd.bufKind, nd.variant), t = treeList[nd.bufKind](nd.variant), o = nd.instIdx * 12, sc = t[o + 3], q = t.slice(o + 4, o + 8);
    if (mi < 0 || sc < 0.6) continue;
    const list = flowers[mi], far = FLOWERS[k].far || 100;
    flowerHosts.push([mi, list.length / 12, nd.id]);
    if (FLOWER_MESHES[mi].host) list.push(nd.x, nd.y, nd.z, sc, ...q, 26, seedOf(k, tint), far, -1);
    else { // sits on the side of the trunk at about eye level, its front (+x) outwards
      const y = up / sc, c = trunkOf(nd.bufKind, nd.variant)(y), w = qRot(q, (c[0] + cos(a) * c[2]) * sc, y * sc, (c[1] + sin(a) * c[2]) * sc), q2 = qMul(q, qAxis(0, 1, 0, -a));
      list.push(nd.x + w[0], nd.y + w[1], nd.z + w[2], rr(0.85, 1.2), q2[0], q2[1], q2[2], q2[3], 26, seedOf(k, tint), far, -1);
    }
  }

  // grass on open ground: not in caves (well below the land surface) nor on dungeon floors
  const grass = packGrass(T, ci, cj, (x, y, z) => {
    const i = clamp(floor((x - X0) / CHK * 128), 0, 127), j = clamp(floor((z - Z0) / CHK * 128), 0, 127);
    return y < gm[(i + 128 * j) * 4 + 1] / 255 * 96 - 52 - 2.5 || (isInsideDungeon(x, z, 0.5) || onOutpost(x, z, -4)) || isWet(x, z, -0.15);
  });

  return {
    grass,
    glints: packC(glints, 8),
    nodes,
    fauna,
    spawners: spawners.map((s) => new Float32Array(s)),
    dungeonWalls: new Float32Array(dungeonWalls),
    dungeonPillars: new Float32Array(dungeonPillars),
    sanctumForges: sanctumForges.map((s) => new Float32Array(s)),
    solitarySpawns,
    propCol: {
      sph: colSph.map((a) => new Float32Array(a)),
      cap: colCap.map((a) => new Float32Array(a)),
    },
    chunks: chunks.map((L) => packC(L)),
    props: props.map((L) => packC(L)),
    big: pack(big),
    bigF: pack(big, 2, 1.5),
    small: pack(small),
    solids: { data: new Float32Array(sol.data), ranges: sol.ranges, rocks: rockCells },
    bubbles: new Float32Array(bubbles),
    palms: new Float32Array(palms),
    fanPalms: new Float32Array(fanPalms),
    ferns: new Float32Array(ferns),
    elephantEars: new Float32Array(elephantEars),
    fronds: fronds.map((f) => new Float32Array(f)),
    branches: branches.map((b) => new Float32Array(b)),
    herbs: herbs.map((h) => new Float32Array(h)),
    fruitTrees: fruitTrees.map((t) => new Float32Array(t)),
    flowers: flowers.map((f) => new Float32Array(f)),
    flowerHosts,
    skeletons: new Float32Array(skeletons),
    pines: pines.map((p) => new Float32Array(p)),
    oaks: oaks.map((o) => new Float32Array(o)),
    crystals: new Float32Array(crystals),
    shells: shells.map((L) => packC(L)),
    birds: birds.map((b) => new Float32Array(b)),
    volD,
    gm,
    hm,
    fish: new Float32Array(fish),
    mantas: new Float32Array(mantas),
    sharks: new Float32Array(sharks),
    whites: new Float32Array(whites),
    dolphins: new Float32Array(dolphins),
    tunas: new Float32Array(tunas),
    crawl: crawl.map((c) => new Float32Array(c)),
    den: den.map((d) => new Float32Array(d)),
    barras: barras.map((b) => new Float32Array(b)),
    turtles: turtles.map((t) => new Float32Array(t)),
    reef: reef.map((t) => new Float32Array(t)),
    jellies: new Float32Array(jellies),
    rabbits: new Float32Array(rabbits),
    deer: deer.map((d) => new Float32Array(d)),
    shoreCrabs: new Float32Array(shoreCrabs),
    wolves: new Float32Array(wolves),
    leopards: new Float32Array(leopards),
    lizards: new Float32Array(lizards),
    coconutCrabs: new Float32Array(coconutCrabs),
    turkeys: new Float32Array(turkeys),
    ruins: ruins.map((r) => new Float32Array(r)),
    ci,
    cj,
  };
}
