// ============================================================================
// Drawing the capitals: their meshes are made one a frame as you come near, and each frame what is in sight is picked out
// ============================================================================
import { CHK, abs, floor, hypot, max, min } from '../engine/math.js';
import { KINDS, citiesNear, cityParts, isBelow, turnQ } from './cities.js';
import { CITY_KINDS, FINE, SEEN, meshCity } from './citymesh.js';

const FAR = 3150, MAX = 900, HIGH = { base: 42, mid: 66, crown: 98, pylon: 8, cooler: 36, ladle: 23, furnace: 12, keep: 145, tower: 30, hall: 42, gate: 30, wall: 16, drain: 16, barrow: 26, obelisk: 13, chapel: 9, lining: 10, steps: 14, column: 10, pillar: 22, dwelling: 10, temple: 17, deadgate: 17, portal: 11, greatlamp: 8, turf: 1, hedge: 11, gaphedge: 11, bower: 15, treehome: 27, longhall: 8, rootstair: 14, deck: 31, walk: 25, hearttree: 29, worldtree: 150, bloom: 2 };

// all: the capitals, unless told of others in the same form: find(x, z, r) those about, which kinds they have and their meshes, how high and how far seen, and whether what has changed casts a shadow of its own (looks)
const CITIES = { find: citiesNear, kinds: CITY_KINDS, mesh: meshCity, of: KINDS, high: HIGH, seen: SEEN, fine: FINE, far: FAR };
export function createCityDraw({ device, queue, BU, buf, onReady, all: { find, kinds, mesh, of: KINDS, high: HIGH, seen: SEEN, fine: FINE, far: FAR, looks = null } = CITIES }) {
  const made = new Map(), queueUp = kinds.flatMap((k) => [[k, 1], [k, 0]]); // the coarse ones first
  const data = new Float32Array(MAX * 12), inst = device.createBuffer({ size: data.byteLength, usage: BU.VERTEX | BU.COPY_DST });
  const runs = []; let near = [], at = [1e9, 0], still = null; // still: every part once, by chunk, for the shadows
  const lifts = new Map(); // how far up each set of bars is, 0 to 1
  const keyOf = (kind, far) => kind + (far ? '~' : '');
  const put = (D, o, p, lift, s, yaw) => { const q = yaw === undefined ? turnQ(p.turn) : [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; D[o] = p.x; D[o + 1] = p.y + lift * (p.id === 'rubble' || p.sinks ? -9.2 : 8.6); D[o + 2] = p.z; D[o + 3] = 1; D[o + 4] = q[0]; D[o + 5] = q[1]; D[o + 6] = q[2]; D[o + 7] = q[3]; D[o + 8] = p.mat[0]; D[o + 9] = p.mat[1]; D[o + 10] = s; D[o + 11] = 0; };
  function layShadows() {
    const by = new Map(), all = [];
    for (const c of near) for (const p of cityParts(c)) if (!(p.up < 0) && p.kind !== 'slab' && p.kind !== 'pave' && p.kind !== 'turf' && p.kind !== 'bloom' && p.kind !== 'beacon' && p.kind !== 'barrel') { const k = `${floor(p.x / CHK)},${floor(p.z / CHK)}`; if (!by.has(k)) by.set(k, []); by.get(k).push({ ...p, mat: c.mat, of: c }); }
    const cast = new Map();
    for (const [k, l] of by) { l.sort((a, b) => (a.kind < b.kind ? -1 : 1)); cast.set(k, l.map((p) => { all.push(p); return [looks ? looks(p.of, p) : p.kind, p.id, all.length - 1]; })); }
    const D = new Float32Array(max(1, all.length) * 12); all.forEach((p, i) => put(D, i * 12, p, 0, 1));
    still?.buf.destroy(); still = { buf: buf(D, BU.VERTEX), cast };
  }
  // cam: { x, y, z, sees(x, y, z, r) }. open(city, id): whether bars are up; look(city, part): which mesh it has now; yawOf(part): of a gun
  // more: parts of the moment, in the same form (the light)
  function frame(cam, dt, open, look, yawOf, more = []) {
    runs.length = 0;
    if (hypot(cam.x - at[0], cam.z - at[1]) > 60) {
      at = [cam.x, cam.z]; const was = near; near = find(cam.x, cam.z, FAR + 300);
      if (near.length !== was.length || near.some((c, i) => c !== was[i])) { for (const c of near) for (const p of cityParts(c)) if (p.kind === 'bars') lifts.set(p, +open(c, p.id)); layShadows(); }
    }
    if (!near.length || cam.y < -2) return;
    if (queueUp.length) {
      const [k, far] = queueUp.shift(), m = mesh(k, !!far).build(), ib = new Uint32Array(m.ib);
      made.set(keyOf(k, far), { vb: buf(new Uint8Array(m.vb), BU.VERTEX), ib: buf(ib, BU.INDEX), n: ib.length }); if (!queueUp.length) onReady();
    }
    const lists = new Map(); let n = 0; // 1.5: seen from afar (fogFar in wgsl.js)
    for (const c of near) for (const p of more.length && c === more[0].city ? [...cityParts(c), ...more] : cityParts(c)) {
      if (c.delved && (p.up < 0 ? cam.y > c.y + 4 || !(isBelow(c, cam.x, cam.y, cam.z) || hypot(p.x - cam.x, p.z - cam.z) < 60) : cam.y < c.y - 9)) continue; // the halls below are not seen from above, nor the field from them
      const d = hypot(p.x - cam.x, p.z - cam.z), far = d > (SEEN[p.kind] ?? FAR); if (far) continue;
      const h = p.kind === 'pylon' ? -20 : (HIGH[p.kind] || 8) / 2; if (!cam.sees(p.x, p.y + h, p.z, (KINDS[p.kind]?.r ?? 9) + abs(h))) continue;
      const kind = look(c, p), fine = d - (KINDS[p.kind]?.r ?? 9) < (FINE[p.kind] ?? 95);
      const k = made.has(keyOf(kind, !fine)) ? keyOf(kind, !fine) : keyOf(kind, 1); if (!made.has(k)) continue;
      let lift = 0; if (p.kind === 'bars') { lift = lifts.get(p) || 0; const to = +open(c, p.id); lift = lift < to ? min(to, lift + dt / 5) : to; lifts.set(p, lift); }
      if (!lists.has(k)) lists.set(k, []); lists.get(k).push([p, c.mat, lift, (SEEN[p.kind] ?? FAR) > 192 ? 1.5 : 1]);
    }
    for (const [k, l] of lists) { const first = n; for (const [p, mat, lift, s] of l) if (n < MAX) put(data, n++ * 12, { ...p, mat }, lift, s, yawOf(p)); if (n > first) runs.push([made.get(k), first, n - first]); }
    if (n) queue.writeBuffer(inst, 0, data, 0, n * 12);
  }
  // what is drawn: with the solid pipeline set. Leaves its own buffers bound
  function draw(r) { if (!runs.length) return false; r.setVertexBuffer(1, inst); for (const [m, first, n] of runs) { r.setVertexBuffer(0, m.vb); r.setIndexBuffer(m.ib, 'uint32'); r.drawIndexed(m.n, n, 0, 0, first); } return true; }
  const casts = (ci, cj) => !!still && still.cast.has(`${ci},${cj}`);
  function shade(r, ci, cj, open) {
    r.setVertexBuffer(1, still.buf);
    for (const [kind, id, i] of still.cast.get(`${ci},${cj}`)) { const m = made.get(keyOf(kind, 1)); if (!m || (kind === 'bars' && open(id))) continue; r.setVertexBuffer(0, m.vb); r.setIndexBuffer(m.ib, 'uint32'); r.drawIndexed(m.n, 1, 0, 0, i); }
  }
  return { frame, draw, casts, shade, again: () => { at = [1e9, 0]; near = []; }, lifting: (p) => lifts.get(p) || 0, get near() { return near; }, stats: () => ({ runs: runs.length, parts: runs.reduce((a, q) => a + q[2], 0), tris: runs.reduce((a, q) => a + q[0].n / 3 * q[2], 0), left: queueUp.length }) };
}
export const sphereSeen = (cx, cy, cz, f, r, u, tx, ty) => { const kx = Math.sqrt(1 + tx * tx), ky = Math.sqrt(1 + ty * ty); return (x, y, z, R) => { const a = x - cx, b = y - cy, c = z - cz, d = a * f[0] + b * f[1] + c * f[2]; return d > -R && abs(a * r[0] + b * r[1] + c * r[2]) < max(d, 0) * tx + R * kx && abs(a * u[0] + b * u[1] + c * u[2]) < max(d, 0) * ty + R * ky; }; };
