// ============================================================================
// Where you wake after dying: the last few beds used, newest first, as [x, y, z]. A bed is known by where it stands
// ============================================================================
import { hypot } from '../engine/math.js';

export const MAX_BEDS = 3;
const isBed = (b) => b.type === 'bed' || b.type === 'crude_bed';
const same = (p, x, y, z) => hypot(p[0] - x, p[1] - y, p[2] - z) < 0.1;

export const useBed = (beds, b) => [[b.x, b.y, b.z], ...beds.filter((p) => !same(p, b.x, b.y, b.z))].slice(0, MAX_BEDS);

// The newest bed that still stands and has no fire by it. gone: those to forget were before it; fire: some were passed over for now
// returns { bed, beds: the list without the lost ones, gone, fire }; bed is null if there is none to wake in
export function wakeIn(beds, buildings, alight = () => false) {
  const out = { bed: null, beds: [], gone: false, fire: false };
  for (const p of beds) {
    const b = buildings.find((o) => isBed(o) && same(p, o.x, o.y, o.z));
    if (!b) { if (!out.bed) out.gone = true; continue; }
    out.beds.push(p); if (out.bed) continue;
    if (alight(b)) out.fire = true; else out.bed = b;
  }
  return out;
}
export function wakeText({ bed, gone, fire }) {
  const where = bed ? 'at an Earlier One' : 'at Safe Shore';
  if (fire) return `🔥 Fire by your bed! Respawned ${where}`;
  if (gone) return `🛏️ Your bed is gone. Respawned ${where}`;
  return bed ? '🛏️ Respawned at Your Bed' : '💫 Respawned at Safe Shore';
}

// from a save; older ones knew a single point, 0.6 m above its bed
export function readBeds(data) {
  const ok = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  if (Array.isArray(data.beds)) return data.beds.filter(ok).slice(0, MAX_BEDS).map((p) => [...p]);
  return ok(data.spawnPos) ? [[data.spawnPos[0], data.spawnPos[1] - 0.6, data.spawnPos[2]]] : [];
}
