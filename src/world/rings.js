// ============================================================================
// How big the world is. Everything that goes by distance from the start asks here
// ============================================================================
// game days it takes to sail across one ring in the best boat its own people's land provides. More days make a wider world (and a new one)
export const DAYS_PER_RING = 1;
export const DAY_LEN = 720; // seconds from one midnight to the next
// what that boat makes good in ordinary wind, all headings averaged, m/s: the longship, the clipper, the foilship
export const RING_PACE = [9.5, 12, 15];
export const ARCHIPELAGO_R = 1500; // how far the starting islands reach: about four minutes on a raft, without stopping
export const INNER_R = 620; // up to here they lie close together; further out they are thinner on the water
// how far out each ring ends: the islands, the fringe, the heartland, the capitals. Beyond the last is open ocean
export const RING_R = [ARCHIPELAGO_R];
for (const v of RING_PACE) RING_R.push(Math.round((RING_R[RING_R.length - 1] + v * DAY_LEN * DAYS_PER_RING) / 10) * 10);
export const ringOf = (dist) => (dist < RING_R[0] ? 0 : dist < RING_R[1] ? 1 : dist < RING_R[2] ? 2 : 3);
export const ringMid = (ring) => (ring ? (RING_R[ring - 1] + RING_R[ring]) / 2 : 0);
export const LAND = `rings-${RING_R.join('-')}-relief`; // which lie of the land a save was made on

// the explored cells of the map ("x,z") as runs along x, "x,z*n", to keep a well-travelled save small; and back. Single cells are as they always were
export function packCells(cells) {
  const rows = new Map(), out = [];
  for (const k of cells) { const [x, z] = k.split(',').map(Number); if (!rows.has(z)) rows.set(z, []); rows.get(z).push(x); }
  for (const [z, xs] of rows) {
    xs.sort((a, b) => a - b);
    for (let i = 0, j; i < xs.length; i = j) { for (j = i + 1; j < xs.length && xs[j] === xs[i] + j - i; j++); out.push(j - i > 1 ? `${xs[i]},${z}*${j - i}` : `${xs[i]},${z}`); }
  }
  return out;
}
export function unpackCells(list, into = new Set()) {
  for (const k of list) {
    const [at, n = 1] = String(k).split('*'), [x, z] = at.split(',').map(Number);
    if (Number.isFinite(x) && Number.isFinite(z)) for (let i = 0; i < Math.min(Number(n) || 1, 5000); i++) into.add(`${x + i},${z}`);
  }
  return into;
}
