// ============================================================================
// Whether the walls of a base shut anybody out: the ground is walked, square by square, from where the raiders stand and from all round
// ============================================================================
import { ceil, floor, hypot, max, round } from '../engine/math.js';
import { inOutcrop } from '../world/outcrops.js';
import { STEEP, steepness } from '../world/relief.js';
import { buildingPieceD } from './buildings.js';

const SHUTS = new Set(['wall', 'faraday_wall', 'doorway', 'door', 'pillar']), DECK = new Set(['foundation', 'floor']);
const CELL = 0.4, BODY = 0.25, COARSE = 3; // m of a square; what a raider needs on either side; squares to one sounding of the ground
const ROUND = 30, STOREY = 2.6;            // m walked round the base; how far above the ground its lowest floor may be
const ROOM = 4;                            // m² shut in that make a yard, where there is no floor

// cliffs and rocks, which nobody climbs, up or down. With `about`, whether there may be any within a coarse square
export const natural = (x, z, about = false) => (about ? steepness(x, z, 1) > STEEP * 0.4 || inOutcrop(x, z, 1.5) : steepness(x, z) >= STEEP || inOutcrop(x, z, 0.4));

// base: { x, z, r, sx, sz }, raiders gathering at (sx, sz). Returns { shut: 0..1, the part of the floor nobody can walk to; how: null when all is shut,
// or 'door' (one stands open), 'gap', 'bare' (no walls at all); face: the pieces that can be got at from outside; reached: whether one can walk up to its very middle }
export function enclosure(base, buildings, ground = () => 0, barred = () => false) {
  const half = base.r + ROUND, n = ceil(half * 2 / CELL), x0 = base.x - half, z0 = base.z - half;
  const near = buildings.filter((b) => (SHUTS.has(b.type) || DECK.has(b.type)) && hypot(b.x - base.x, b.z - base.z) < half - 3);
  const walls = near.filter((b) => SHUTS.has(b.type)), m = ceil(n / COARSE), lie = new Float32Array(m * m).fill(NaN), wild = new Uint8Array(m * m), rock = new Uint8Array(n * n); // wild, rock: 1 clear, 2 not
  const mid = (i) => (floor(i / COARSE) + 0.5) * COARSE * CELL;
  const at = (i, j) => { const k = floor(j / COARSE) * m + floor(i / COARSE); if (Number.isNaN(lie[k])) lie[k] = ground(x0 + mid(i), z0 + mid(j)); return lie[k]; };
  const stone = (i, j) => { // looked at closely only where there may be some
    const k = floor(j / COARSE) * m + floor(i / COARSE); if (!wild[k]) wild[k] = barred(x0 + mid(i), z0 + mid(j), true) ? 2 : 1; if (wild[k] === 1) return false;
    const q = j * n + i; if (!rock[q]) rock[q] = barred(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL) ? 2 : 1; return rock[q] === 2;
  };
  const each = (b, f) => {
    const a = floor((b.x - x0 - 2.6) / CELL), c = floor((b.z - z0 - 2.6) / CELL), w = ceil(5.2 / CELL);
    for (let j = max(0, c); j <= c + w && j < n; j++) for (let i = max(0, a); i <= a + w && i < n; i++) f(j * n + i, x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL, i, j);
  };
  const feet = new Map(); // the lowest floor over a square
  for (const b of near) if (DECK.has(b.type)) each(b, (k, x, z, i, j) => { const up = b.y - at(i, j); if (up > -1 && up < STOREY && buildingPieceD(b, x, b.y - 0.1, z) > -BODY && !(feet.get(k) <= b.y)) feet.set(k, b.y); });
  const walk = (doorsShut) => {
    const seen = new Uint8Array(n * n), bars = new Map(), face = new Set(); // seen: 1 reached, 2 barred
    for (const w of walls) {
      const b = doorsShut && w.open ? { ...w, open: false } : w;
      each(b, (k, x, z, i, j) => { const y = feet.get(k) ?? at(i, j); if (max(buildingPieceD(b, x, y + 0.9, z), buildingPieceD(b, x, y + 1.7, z)) > -BODY) { seen[k] = 2; if (bars.has(k)) bars.get(k).push(w); else bars.set(k, [w]); } });
    }
    const s = floor((base.sz - z0) / CELL) * n + floor((base.sx - x0) / CELL), todo = [s]; seen[s] = 1;
    // and from all round, since they may have gathered on a ledge
    for (let i = 0; i < n; i++) for (const [a, c] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) if (!seen[c * n + a] && at(a, c) > -0.35 && !stone(a, c)) { seen[c * n + a] = 1; todo.push(c * n + a); }
    while (todo.length) {
      const k = todo.pop(), i = k % n, j = (k - i) / n;
      for (const [a, c] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
        if (a < 0 || c < 0 || a >= n || c >= n) continue;
        const q = c * n + a; if (seen[q] === 2) for (const b of bars.get(q)) face.add(b);
        if (!seen[q] && (feet.has(q) || (at(a, c) > -0.35 && !stone(a, c)))) { seen[q] = 1; todo.push(q); }
      }
    }
    let kept = 0, all = 0, reached = false; const o = floor(half / CELL); for (let j = o - 2; j <= o + 2; j++) for (let i = o - 2; i <= o + 2; i++) reached ||= seen[j * n + i] === 1;
    for (const k of feet.keys()) if (seen[k] !== 2) { all++; if (!seen[k]) kept++; }
    if (!all) { // no floor: a yard will do
      let yard = 0; const c = ceil((base.r + 2) / CELL), o = round(half / CELL);
      for (let j = max(0, o - c); j < o + c && j < n; j++) for (let i = max(0, o - c); i < o + c && i < n; i++) if (!seen[j * n + i] && at(i, j) > -0.35 && !stone(i, j)) yard++;
      return { shut: yard * CELL * CELL >= ROOM ? 1 : 0, face, reached };
    }
    return { shut: kept / all, face, reached };
  };
  if (!walls.length) return { shut: 0, how: 'bare', face: new Set(), reached: true };
  const { shut, face, reached } = walk(false);
  if (shut > 0.95) return { shut: 1, how: null, face, reached };
  return { shut, reached, how: walls.some((b) => b.open) && walk(true).shut > shut + 0.05 ? 'door' : 'gap', face };
}
