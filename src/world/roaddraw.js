// ============================================================================
// Drawing the old roads: their meshes are made one a frame as you come near, and each frame what is in sight is picked out
// ============================================================================
import { CHK, floor, hypot, max } from '../engine/math.js';
import { PIECES, roadParts, roadsNear } from './roads.js';
import { meshRoad } from './roadmesh.js';

const FAR = 1500, MAX = 420; // big things are seen from far off; the track itself is not
const SEEN = { crane: FAR, statue: 1100, walker: 900, engine: 700, signal: 700, booth: 600, wagon: 500, helio: FAR, stage: 700, mast: 700, burner: 450, pool: 450, lampost: 600, watcher: 420, needle: 700, house: 600, hooded: 500, wards: 500, heldlamp: 500, tombs: 400, moongate: FAR, goodtree: 900, halftree: 900, sicktree: 900, strangled: 900, ironwood: 1100, saw: 600, podlamp: 420, sickpod: 420, shrine: 400, sickshrine: 400 }, FINE = { crane: 90, statue: 110, walker: 90, engine: 80, helio: 110, stage: 80, mast: 80, pool: 70, house: 80, moongate: 90, strangled: 80, ironwood: 80 };
for (let i = 1; i < 8; i++) { SEEN[`door${i}`] = 1100; FINE[`door${i}`] = 90; }

export function createRoadDraw({ device, queue, BU, buf, onReady }) {
  const made = new Map(), queueUp = [], asked = new Set(), data = new Float32Array(MAX * 12), inst = device.createBuffer({ size: data.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  const runs = [], keyOf = (k, far) => k + (far ? '~' : ''); let near = [], at = [1e9, 0], still = null;
  const put = (D, o, p, s) => D.set([p.x, p.y, p.z, 1, ...(p.now || p.q), p.mat, p.pale ? 0.8 + 0.19 * p.seed : p.seed * 0.77, s, 0], o);
  function layShadows() {
    const L = near.flatMap(roadParts).filter((p) => PIECES[p.kind].h > 1), D = new Float32Array(max(1, L.length) * 12), cast = new Map();
    L.forEach((p, i) => { put(D, i * 12, p, 1); const k = `${floor(p.x / CHK)},${floor(p.z / CHK)}`; if (!cast.has(k)) cast.set(k, []); cast.get(k).push([p.kind, i]); });
    still?.buf.destroy(); still = { buf: buf(D, BU.VERTEX), cast };
  }
  // a mirror that turns to whoever comes near, not fast
  function watch(p, cam, dt) {
    p.yaw ??= Math.atan2(2 * (p.q[0] * p.q[2] + p.q[3] * p.q[1]), 1 - 2 * (p.q[0] ** 2 + p.q[1] ** 2)); if (hypot(p.x - cam.x, p.z - cam.z) > 45) return;
    const d = Math.atan2(cam.x - p.x, cam.z - p.z) - p.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += max(-1.1 * dt, Math.min(1.1 * dt, t)); p.now = [0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)];
  }
  // cam: { x, y, z, sees(x, y, z, r) }
  function frame(cam, dt) {
    runs.length = 0;
    if (hypot(cam.x - at[0], cam.z - at[1]) > 60) { at = [cam.x, cam.z]; const was = near; near = roadsNear(cam.x, cam.z, FAR); if (near[0] !== was[0]) { layShadows(); for (const k of new Set(near.flatMap(roadParts).map((p) => p.kind))) if (!asked.has(k)) { asked.add(k); for (const q of k === 'heldlamp' ? [k, 'heldlamp_lit'] : [k]) queueUp.push([q, 1], [q, 0]); } } }
    if (!near.length || cam.y < -2) return;
    if (queueUp.length) {
      const [k, far] = queueUp.shift(), m = meshRoad(k, !!far).build(), ib = new Uint32Array(m.ib);
      made.set(keyOf(k, far), { vb: buf(new Uint8Array(m.vb), BU.VERTEX), ib: buf(ib, BU.INDEX), n: ib.length }); if (!queueUp.length) onReady();
    }
    const lists = new Map(); let n = 0;
    for (const R of near) for (const p of roadParts(R)) {
      const d = hypot(p.x - cam.x, p.z - cam.z), K = PIECES[p.kind], seen = SEEN[p.kind] ?? 320; if (d > seen || !cam.sees(p.x, p.y + K.h / 2, p.z, max(K.r, K.h / 2) + 3)) continue;
      const as = p.lit ? 'heldlamp_lit' : p.kind, k = made.has(keyOf(as, d > (FINE[p.kind] ?? 45))) ? keyOf(as, d > (FINE[p.kind] ?? 45)) : keyOf(as, 1); if (!made.has(k)) continue;
      if (p.kind === 'watcher') watch(p, cam, dt);
      if (!lists.has(k)) lists.set(k, []); lists.get(k).push(p);
    }
    for (const [k, l] of lists) { const first = n; for (const p of l) if (n < MAX) put(data, n++ * 12, p, (SEEN[p.kind] ?? 0) > 320 ? 1.5 : 1); if (n > first) runs.push([made.get(k), first, n - first]); } // 1.5: seen from afar (fogFar in wgsl.js)
    if (n) queue.writeBuffer(inst, 0, data, 0, n * 12);
  }
  // both with the solid pipeline set. They leave their own buffers bound
  function draw(r) { if (!runs.length) return false; r.setVertexBuffer(1, inst); for (const [m, first, n] of runs) { r.setVertexBuffer(0, m.vb); r.setIndexBuffer(m.ib, 'uint32'); r.drawIndexed(m.n, n, 0, 0, first); } return true; }
  function shade(r, ci, cj) { r.setVertexBuffer(1, still.buf); for (const [kind, i] of still.cast.get(`${ci},${cj}`)) { const m = made.get(keyOf(kind, 1)); if (!m) continue; r.setVertexBuffer(0, m.vb); r.setIndexBuffer(m.ib, 'uint32'); r.drawIndexed(m.n, 1, 0, 0, i); } }
  return { frame, draw, shade, casts: (ci, cj) => !!still && still.cast.has(`${ci},${cj}`), stats: () => ({ parts: runs.reduce((a, q) => a + q[2], 0), tris: runs.reduce((a, q) => a + q[0].n / 3 * q[2], 0), left: queueUp.length }) };
}
