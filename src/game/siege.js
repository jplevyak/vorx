// ============================================================================
// Buildings under attack: what stands in an enemy's way, what a blow does to it, and mending it
// ============================================================================
// Only the pieces of a structure can be broken; machines, crates and the like hold too much of the player's work.
import { hypot } from '../engine/math.js';
import { BUILD_MAT_MAP, PIECE_MAP, buildingPieceD, costForMaterial, isMaterialPiece } from './buildings.js';

const BARRIER = new Set(['wall', 'doorway', 'door', 'pillar']); // what cannot be walked through; the rest is stepped on or under
const REST = 6; // seconds after a blow before living timber mends itself
export const SIEGE = 1.5; // how much harder the big ones hit a wall

export const matOf = (b) => (isMaterialPiece(b.type) ? BUILD_MAT_MAP[b.matTier || PIECE_MAP[b.type]?.defaultMat || 'wood'] : null);
export const hpOf = (b) => { const m = matOf(b); return !m ? 1 : b.hp > 0 && b.hp < m.hp ? b.hp : m.hp; }; // older saves may have none, or another number
export const soundness = (b) => { const m = matOf(b); return m ? hpOf(b) / m.hp : 1; };

// what gets through to a piece of `mat` from a blow
export const blowTo = (mat, amount, type) => Math.max(1, Math.round(amount * (1 - mat.resist) * (mat.res[type] ?? 1)));
// Returns the damage done, or 0 to what cannot be broken. b.hp is 0 when it falls
export function batter(b, amount, type) {
  const m = matOf(b); if (!m) return 0;
  const dmg = blowTo(m, amount, type);
  b.hp = Math.max(0, hpOf(b) - dmg); b.sore = REST;
  return dmg;
}
// Heartwood grows back
export function regrow(buildings, dt) {
  for (const b of buildings) {
    const m = b.hp < Infinity && matOf(b); if (!m?.regen || hpOf(b) >= m.hp) continue;
    if (b.sore > 0) b.sore -= dt; else b.hp = Math.min(m.hp, hpOf(b) + m.regen * dt);
  }
}
// To make good what is missing: half of its price for a ruin, less for less, and at least one of the first thing
export function repairCost(b) {
  const lost = 1 - soundness(b); if (lost <= 0) return null;
  const all = Object.entries(costForMaterial(PIECE_MAP[b.type], matOf(b).id));
  return Object.fromEntries(all.map(([id, n], i) => [id, Math.max(i ? 0 : 1, Math.round(n * lost * 0.5))]).filter(([, n]) => n > 0));
}

const depth = (b, x, y, z) => Math.max(buildingPieceD(b, x, y + 0.9, z), buildingPieceD(b, x, y + 1.7, z));
// A step from (x, z) to (nx, nz) by something `body` wide with its feet at y: where it gets to, along the face of what is in
// the way if it can, and what that is. One that is in a wall already may always get out
export function stopAt(buildings, x, y, z, nx, nz, body) {
  const near = [];
  for (const b of buildings) if (BARRIER.has(b.type) && Math.abs(b.x - nx) < 4 && Math.abs(b.z - nz) < 4) near.push(b);
  const into = (px, pz) => near.find((b) => { const d = depth(b, px, y, pz); return d > -body && d > depth(b, x, y, z) + 1e-6; });
  const b = near.length ? into(nx, nz) : null;
  if (!b) return [nx, nz, null];
  const e = 0.05; let gx = depth(b, nx + e, y, nz) - depth(b, nx - e, y, nz), gz = depth(b, nx, y, nz + e) - depth(b, nx, y, nz - e);
  const g = hypot(gx, gz);
  if (g > 1e-6) {
    gx /= g; gz /= g; const into1 = (nx - x) * gx + (nz - z) * gz, sx = nx - gx * into1, sz = nz - gz * into1;
    if (!into(sx, sz)) return [sx, sz, b];
  }
  return [x, z, b];
}
// The first piece of a structure on the line between two points
export function between(buildings, x0, y0, z0, x1, y1, z1) {
  const d = hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.ceil(d / 0.12) || 1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const near = buildings.filter((b) => isMaterialPiece(b.type) && Math.abs(b.x - mx) < d / 2 + 3 && Math.abs(b.z - mz) < d / 2 + 3);
  if (near.length) for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t;
    for (const b of near) if (buildingPieceD(b, x, y, z) > 0) return b;
  }
  return null;
}
