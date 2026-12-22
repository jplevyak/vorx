import { sin, cos, min, max, abs, floor, ceil, PI, pow, hypot, round, TAU, rr, rnd, rseed, clamp, mix } from '../engine/math.js';

// ---------------------------------------------------------------- leaf-card foliage
// Alpha-tested leaf cards: one generated atlas for every plant, and mesh builders that carry UVs.

export const LEAF_ATLAS = 1024, LEAF_HIGH = 2048; // px
const LEAF_MIPS = 7; // stop at 16 px (4 px per 256 px cell) so neighbouring cells never blend into each other
// Atlas cells [x, y, w, h] in px. v runs from a leaf's base (y) to its tip (y + h).
export const CELLS = {
  oak: [[0, 0, 256, 256], [256, 0, 256, 256], [0, 256, 256, 256], [256, 256, 256, 256]],
  pine: [[512, 0, 256, 256], [768, 0, 256, 256], [512, 256, 256, 256], [768, 256, 256, 256]],
  palm: [[0, 512, 256, 512], [768, 512, 256, 512]],
  fern: [[256, 512, 256, 512]],
  fan: [[512, 512, 256, 256]],
  ear: [[512, 768, 256, 256]],
  oval: [[0, 1024, 256, 256], [256, 1024, 256, 256], [256, 1280, 256, 256]], // fruit trees
  long: [[512, 1024, 256, 256], [768, 1024, 256, 256], [512, 1280, 256, 256]],
  papaya: [[0, 1280, 256, 256]],
  torn: [[0, 1536, 256, 512], [256, 1536, 256, 512]], // fallen palm fronds
};

// Blade outlines: half-width at u (0 = stalk, 1 = tip) as a fraction of blade length
const LANCE = Float32Array.from({ length: 257 }, (_, i) => pow(max(0, sin(PI * pow(i / 256, 0.6))), 0.8)); // tabulated: evaluated per texel
const lance = (w) => (u) => (u <= 0 || u >= 1 ? 0 : w * LANCE[round(u * 256)] + 0.006);
function oakHalfWidth(u) {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.1) return 0.018; // stalk
  const t = (u - 0.1) / 0.9;
  return 0.25 * pow(sin(PI * pow(t, 1.25)), 0.75) * (0.76 + 0.24 * cos(t * 4 * TAU + PI)) + 0.012 * (1 - t);
}

// Blemishes: brown spots and a scorched tip on some of the blades. Heights differ from spot to spot, so the shader can show
// more or fewer of them from plant to plant by moving a threshold. Own random numbers, to leave the leaf shapes alone.
let markSeed = 1;
const mr = (a, b) => { markSeed = (Math.imul(markSeed, 1664525) + 1013904223) >>> 0; return a + (b - a) * markSeed / 4294967296; };
function leafMarks(halfWidth, chance, most) {
  if (mr(0, 1) > chance) return null;
  const spots = Array.from({ length: ceil(mr(0.3, 1) * most) }, () => { const u = mr(0.15, 0.9); return [u, mr(-0.9, 0.9) * halfWidth(u), mr(0.025, 0.075), mr(0.45, 1)]; });
  const tip = mr(0, 1) < 0.45 ? mr(0.55, 0.85) : 1, tipH = mr(0.6, 1);
  return (u, v) => {
    let b = u > tip ? tipH * min(1, (u - tip) / (1 - tip) * 1.8) : 0;
    for (const [su, sv, r, h] of spots) b = max(b, h * (1 - ((u - su) ** 2 + (v - sv) ** 2) / (r * r)));
    return b;
  };
}

// Drawing tools for one cell. Channels: 0 coverage, 1 per-leaf tone, 2 vein (above 0.5) or blemish (below), 3 woody stem
// (floats, composited back to front). blight: the share of blades with blemishes, and the most spots on one
function cellPainter(px, [cellX, cellY, W, H], blight = [0.35, 4]) {
  const put = (x, y, c, tone, vein, wood) => {
    if (c <= 0) return;
    const o = ((cellY + y) * LEAF_ATLAS + cellX + x) * 4;
    px[o] += (1 - px[o]) * c;
    px[o + 1] = mix(px[o + 1], tone, c);
    px[o + 2] = mix(px[o + 2], 0.5 + 0.5 * vein, c);
    px[o + 3] = mix(px[o + 3], wood, c);
  };
  // Visits texels around segment a-b, keeping a 3 px clear margin so cells stay separate
  const around = (ax, ay, bx, by, pad, fn) => {
    const x0 = max(3, floor(min(ax, bx) - pad)), x1 = min(W - 4, ceil(max(ax, bx) + pad));
    const y0 = max(0, floor(min(ay, by) - pad)), y1 = min(H - 4, ceil(max(ay, by) + pad));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y);
  };
  const line = (ax, ay, bx, by, w0, w1, tone = 0.4, wood = 1) => {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    around(ax, ay, bx, by, 3, (x, y) => {
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1);
      put(x, y, clamp(mix(w0, w1, t) - hypot(x - ax - dx * t, y - ay - dy * t) + 0.5, 0, 1), tone, 0, wood);
    });
  };
  const blade = (bx, by, ang, len, halfWidth, { tone = rr(0.15, 0.85), ribs = 7, pad = 0.34 } = {}) => {
    const dx = cos(ang), dy = sin(ang), marks = leafMarks(halfWidth, ...blight);
    around(bx, by, bx + dx * len, by + dy * len, len * pad, (x, y) => {
      const u = ((x - bx) * dx + (y - by) * dy) / len, v = ((y - by) * dx - (x - bx) * dy) / len;
      if (u <= 0 || u >= 1 || abs(v) > pad) return;
      const hw = halfWidth(u);
      if (hw <= 0) return;
      const side = ribs && abs(abs(((u - abs(v) * 0.8) * ribs) % 1) - 0.5) < 0.07 ? 0.45 : 0;
      // Darken the rim so overlapping leaves stay readable as separate leaves
      const rim = clamp(1 - (hw - abs(v)) * len / 3.5, 0, 1) * 0.3;
      const vein = max(clamp(1.6 - abs(v) * len / 1.1, 0, 1), side);
      const mark = marks ? marks(u, v) : 0;
      // The two halves of a leaf fold along the midrib and catch the light differently
      put(x, y, clamp((hw - abs(v)) * len + 0.5, 0, 1), clamp(tone + (v > 0 ? 0.13 : -0.13) - rim, 0, 1), vein * max(0, 1 - mark * 5) - mark, 0); // no veins across a blemish
    });
  };
  return { W, H, line, blade };
}

function paintOakSprig({ W, line, blade }) {
  const bow = rr(-0.09, 0.09), top = rr(0.64, 0.70);
  const stem = (t) => [W * (0.5 + bow * sin(t * PI)), W * top * t];
  for (let k = 0; k < 8; k++) line(...stem(k / 8), ...stem((k + 1) / 8), 2.6 - k * 0.2, 2.4 - k * 0.2);
  const N = 9;
  for (let k = 0; k < N; k++) {
    const t = mix(0.16, 0.97, k / (N - 1)), s = k & 1 ? 1 : -1;
    const ang = PI / 2 + s * mix(1.35, 0.75, t) * rr(0.85, 1.12);
    blade(...stem(t), ang, W * rr(0.31, 0.39) * mix(1.05, 0.85, t), oakHalfWidth);
  }
  blade(...stem(1), PI / 2 + rr(-0.15, 0.15), W * 0.28, oakHalfWidth);
}

// Flat conifer spray: a twig with alternating side twigs, all lined with needles
function paintPineSpray({ W, line }) {
  const needles = (ax, ay, ang, len) => {
    const dx = cos(ang), dy = sin(ang), tone = rr(0.25, 0.6);
    for (let q = 2; q < len; q += 4.5) {
      const nl = 19 * mix(1, 0.6, q / len) * rr(0.85, 1.15);
      for (const s of [-1, 1]) {
        const na = ang + s * rr(0.65, 0.9), x = ax + dx * q, y = ay + dy * q;
        line(x, y, x + cos(na) * nl, y + sin(na) * nl, 1.5, 0.7, clamp(tone + rr(-0.2, 0.3), 0, 1), 0);
      }
    }
    line(ax, ay, ax + dx * len, ay + dy * len, 1.6, 0.8);
  };
  const N = 10;
  for (let k = 0; k < N; k++) {
    const t = mix(0.08, 0.8, k / (N - 1)), s = k & 1 ? 1 : -1;
    needles(W * 0.5, W * t, PI / 2 + s * rr(0.8, 1.0), W * 0.46 * mix(1, 0.42, t) * rr(0.85, 1.1));
  }
  needles(W * 0.5, 0, PI / 2, W * 0.9);
}

// Feather-shaped frond: leaflet pairs along a central stem (palm and fern)
function paintFrond({ W, H, line, blade }, { pairs, from, to, angle, width, reach, torn = 0 }) {
  // `to` leaves room above the last pair, whose leaflets point forward and form the tip
  // torn: the share of leaflets lost or snapped short, besides a bare stretch on each side
  const bare = torn ? [-1, 1].map((s) => [s, rr(0.2, 0.7), rr(0.06, 0.14)]) : [];
  for (let k = 0; k < pairs; k++) {
    const t = mix(from, to, k / (pairs - 1));
    const whole = W * 0.5 * reach(t);
    for (const s of [-1, 1]) {
      let len = whole;
      if (torn) {
        const u = rnd();
        if (u < torn * 0.4 || bare.some(([side, at, w]) => side === s && abs(t - at) < w / 2)) continue;
        len *= u < torn ? rr(0.3, 0.7) : rr(0.8, 1.04);
      }
      const ang = PI / 2 + s * mix(angle, angle * 0.55, t) * (torn ? rr(0.72, 1.22) : rr(0.94, 1.06));
      const l = len * rr(0.9, 1.05) / max(0.5, sin(abs(ang - PI / 2)));
      blade(W * 0.5, H * (t - 0.03) + rr(-2, 2), ang, l, lance(width / l), { ribs: 0, tone: rr(0.3, 0.75), pad: 0.12 });
    }
  }
  blade(W * 0.5, H * (to - 0.03), PI / 2, H * (0.98 - to), lance(width / (H * (0.98 - to))), { ribs: 0, pad: 0.2 });
  line(W * 0.5, 0, W * 0.5, H * to, 3, 1, 0.75, 0.35);
}

function paintFan({ W, blade }) {
  const N = 17;
  for (let k = 0; k < N; k++) {
    const i = (k * 7) % N, off = (i / (N - 1) - 0.5) * 2; // interleaved order, so pleats overlap both ways
    const len = W * mix(0.68, 0.47, abs(off));
    blade(W * 0.5, W * 0.29, PI / 2 + off * 2.0, len, lance(17 / len), { ribs: 0, tone: i & 1 ? 0.35 : 0.65 });
  }
}

function paintEar({ W, blade }) {
  // Heart shape: broad lobes behind the stalk joint with a notch between them, tapering to a point
  const heart = (u) => (u <= 0 || u >= 1 ? 0 : 0.47 * pow(sin(PI * pow(u, 0.55)), 0.85) * (1 + 0.025 * sin(u * 40)));
  blade(W * 0.5, W * 0.02, PI / 2, W * 0.95, heart, { tone: 0.5, ribs: 8, pad: 0.5 });
}

// leaves along a twig: w, how broad; from and to, their length
function paintSprig({ W, line, blade }, { n, w, from, to, spread, top }) {
  const bow = rr(-0.08, 0.08), stem = (t) => [W * (0.5 + bow * sin(t * PI)), W * top * t];
  for (let k = 0; k < 8; k++) line(...stem(k / 8), ...stem((k + 1) / 8), 2.4 - k * 0.2, 2.2 - k * 0.2);
  for (let k = 0; k < n; k++) {
    const t = mix(0.12, 0.96, k / (n - 1)), s = k & 1 ? 1 : -1;
    blade(...stem(t), PI / 2 + s * mix(spread, spread * 0.55, t) * rr(0.85, 1.15), W * rr(from, to), lance(w * rr(0.9, 1.1)), { ribs: 6 });
  }
  blade(...stem(1), PI / 2 + rr(-0.15, 0.15), W * mix(from, to, 0.4), lance(w), { ribs: 6 });
}

function paintPapaya({ W, blade }) { // deep lobes around the stalk, each with lesser ones
  const c = [W * 0.5, W * 0.35];
  for (let i = 0; i < 9; i++) {
    const k = (i * 4) % 9, off = (k / 8 - 0.5) * 2, a = PI / 2 + off * 2.55, L = W * mix(0.62, 0.36, Math.abs(off)), tone = i & 1 ? 0.42 : 0.6;
    for (const s of [-1, 1]) blade(c[0] + cos(a) * L * 0.42, c[1] + sin(a) * L * 0.42, a + s * 0.6, L * 0.44, lance(0.15), { ribs: 0, tone });
    blade(...c, a, L, lance(0.13), { ribs: 0, tone });
  }
}

// Returns [{ size, high, data }] rgba8 mips. Each cell's alpha is rescaled per mip so the fraction of texels passing
// alpha > 0.5 matches mip 0; otherwise distant plants thin out as alpha averages away.
export function makeLeafAtlas() {
  rseed(907); markSeed = 907;
  let size = LEAF_ATLAS, high = LEAF_HIGH, cur = new Float32Array(size * high * 4);
  for (let i = 0; i < cur.length; i += 4) cur[i + 1] = cur[i + 2] = 0.5;
  for (const c of CELLS.oak) paintOakSprig(cellPainter(cur, c));
  for (const c of CELLS.pine) paintPineSpray(cellPainter(cur, c));
  for (const c of CELLS.palm) paintFrond(cellPainter(cur, c), { pairs: 25, from: 0.12, to: 0.86, angle: 1.0, width: 5.6, reach: (t) => 0.94 * pow(sin(PI * clamp(t * 0.95 + 0.12, 0, 1)), 0.6) });
  for (const c of CELLS.fern) paintFrond(cellPainter(cur, c), { pairs: 22, from: 0.07, to: 0.95, angle: 1.3, width: 8.5, reach: (t) => 0.9 * pow(1 - t, 0.6) * min(1, 0.5 + t * 3) + 0.06 });
  for (const c of CELLS.fan) paintFan(cellPainter(cur, c, [0.5, 5]));
  for (const c of CELLS.ear) paintEar(cellPainter(cur, c, [1, 26]));
  for (const c of CELLS.oval) paintSprig(cellPainter(cur, c), { n: 15, w: 0.25, from: 0.20, to: 0.27, spread: 1.25, top: 0.78 });
  for (const c of CELLS.long) paintSprig(cellPainter(cur, c), { n: 19, w: 0.13, from: 0.28, to: 0.36, spread: 1.15, top: 0.74 });
  for (const c of CELLS.papaya) paintPapaya(cellPainter(cur, c));
  for (const c of CELLS.torn) paintFrond(cellPainter(cur, c, [0.6, 4]), { pairs: 25, from: 0.12, to: 0.86, angle: 1.0, width: 5.6, torn: 0.36, reach: (t) => 0.92 * pow(sin(PI * clamp(t * 0.95 + 0.12, 0, 1)), 0.6) });

  const cells = Object.values(CELLS).flat();
  const cellAlpha = ([x0, y0, w, h], m) => {
    const out = new Float32Array((w >> m) * (h >> m));
    for (let y = 0, i = 0; y < h >> m; y++) for (let x = 0; x < w >> m; x++) out[i++] = cur[(((y0 >> m) + y) * size + (x0 >> m) + x) * 4];
    return out;
  };
  const target = cells.map((c) => { const a = cellAlpha(c, 0); let n = 0; for (const v of a) if (v > 0.5) n++; return n / a.length; });
  const mips = [];
  for (let m = 0; m < LEAF_MIPS; m++) {
    if (m) {
      const half = size >> 1, hh = high >> 1, next = new Float32Array(half * hh * 4);
      for (let y = 0; y < hh; y++) for (let x = 0; x < half; x++) {
        const o = (y * half + x) * 4;
        let aSum = 0, wSum = 0;
        for (let k = 0; k < 4; k++) {
          const q = ((y * 2 + (k >> 1)) * size + x * 2 + (k & 1)) * 4, w = cur[q] + 1e-4; // weight colour by coverage
          aSum += cur[q]; wSum += w;
          for (let ch = 1; ch < 4; ch++) next[o + ch] += cur[q + ch] * w;
        }
        next[o] = aSum / 4;
        for (let ch = 1; ch < 4; ch++) next[o + ch] /= wSum;
      }
      cur = next; size = half; high = hh;
    }
    const data = new Uint8Array(size * high * 4);
    for (let i = 0; i < cur.length; i++) data[i] = round(255 * clamp(cur[i], 0, 1));
    if (m) cells.forEach((c, ci) => {
      // the alpha that `target` of the texels exceed should land on the 0.5 cutoff
      const sorted = cellAlpha(c, m).sort(), cut = sorted[min(sorted.length - 1, floor((1 - target[ci]) * sorted.length))];
      const scale = clamp(0.5 / max(cut, 1e-3), 0.25, 4);
      const [x0, y0, w, h] = c;
      for (let y = y0 >> m; y < (y0 + h) >> m; y++) for (let x = x0 >> m; x < (x0 + w) >> m; x++) {
        const o = (y * size + x) * 4;
        data[o] = round(255 * clamp(cur[o] * scale, 0, 1));
      }
    });
    mips.push({ size, high, data });
  }
  return mips;
}

// ---------------------------------------------------------------- card mesh: 20-byte vertices (pos f32x3, normal+aux snorm8x4, uv unorm16x2)
export const LEAF_STRIDE = 20;

const unit = (x, y, z) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

// Growable leaf mesh: position, shading normal, aux, and a position inside an atlas cell
export class LeafMesh {
  constructor() { this.d = []; this.i = []; this.n = 0; this.area = 0; }
  v(p, n, aux, [cx, cy, cw, ch], u, v) { this.d.push(...p, ...n, aux, (cx + u * cw) / LEAF_ATLAS, (cy + v * ch) / LEAF_HIGH); return this.n++; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  build() {
    const vb = new ArrayBuffer(this.n * LEAF_STRIDE), f = new Float32Array(vb), s8 = new Int8Array(vb), u16 = new Uint16Array(vb);
    for (let o = 0; o < this.n; o++) {
      const q = this.d.slice(o * 9, o * 9 + 9);
      f.set(q.slice(0, 3), o * 5);
      s8.set(q.slice(3, 7).map((x) => round(clamp(x, -1, 1) * 127)), o * LEAF_STRIDE + 12);
      u16.set(q.slice(7).map((x) => round(x * 65535)), (o * LEAF_STRIDE + 16) / 2);
    }
    return { vb, ib: new Uint32Array(this.i), nv: this.n, area: this.area };
  }
}

// One curved leaf or frond: a strip following path(u), folded along its midrib so the halves sag by `sag`.
export function leafStrip(lm, { path, yaw, width, sag = 0, roll = 0, cell, segs, aux }) {
  const flat = [-sin(yaw), 0, cos(yaw)];
  let prev = null;
  for (let s = 0; s <= segs; s++) {
    const u = s / segs, p = path(u), a = path(max(0, u - 0.02)), b = path(min(1, u + 0.02));
    const t = unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let up = unit(flat[1] * t[2] - flat[2] * t[1], flat[2] * t[0] - flat[0] * t[2], flat[0] * t[1] - flat[1] * t[0]);
    if (up[1] < 0) up = up.map((x) => -x);
    const side = flat.map((x, k) => x * cos(roll) + up[k] * sin(roll));
    const nrm = up.map((x, k) => x * cos(roll) - flat[k] * sin(roll));
    const row = [-1, 0, 1].map((e) => lm.v(
      p.map((x, k) => x + side[k] * e * width / 2 - nrm[k] * abs(e) * sag),
      unit(...nrm.map((x, k) => x + side[k] * e * 0.45)), aux(u), cell, (e + 1) / 2, u));
    if (prev) { lm.quad(prev[0], prev[1], row[1], row[0]); lm.quad(prev[1], prev[2], row[2], row[1]); }
    prev = row;
  }
}

// Draws one card's random parameters. base = point on the twig, dir = twig direction, clump = id of its side branch.
export function leafCard(base, dir, size, clump) {
  const d = unit(dir[0] * 0.75 + rr(-0.75, 0.75), dir[1] * 0.75 + rr(-0.45, 0.75), dir[2] * 0.75 + rr(-0.75, 0.75));
  const q = unit(rr(-1, 1), rr(-1, 1), rr(-1, 1));
  let s = [q[1] * d[2] - q[2] * d[1], q[2] * d[0] - q[0] * d[2], q[0] * d[1] - q[1] * d[0]];
  s = hypot(...s) < 0.05 ? unit(-d[2], 0.01, d[0]) : unit(...s);
  return { c: [0, 1, 2].map((k) => base[k] + d[k] * size * 0.5), d, s, size, clump, cell: floor(rnd() * 4), tone: rr(-0.16, 0.16) };
}

// A conifer spray: lies along its bough, tilted by `roll`. aux 0..1 runs from the shaded trunk to the sunlit tips.
export function sprayCard(base, dir, size, roll, out, aux, clump) {
  const d = unit(...dir), f = unit(-d[2], 0, d[0]);
  const up = [f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]];
  const s = f.map((x, k) => x * cos(roll) + up[k] * sin(roll));
  return { c: base.map((x, k) => x + d[k] * size * 0.5), d, s, size, clump, cell: floor(rnd() * 4), tone: 0, out, aux };
}

const LOD_STEP = [1, 3, 9]; // keep every n-th card, enlarged so total leaf area stays the same

export function buildLeafCards(cards, lod = 0, cells = CELLS.oak) {
  const step = LOD_STEP[lod], grow = Math.sqrt(step);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const { c } of cards) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], c[k]); hi[k] = max(hi[k], c[k]); }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), rad = lo.map((v, k) => max(0.5, (hi[k] - v) / 2));
  // Each side branch carries its own clump of leaves, which is shaded as a separate small volume
  const clumps = new Map();
  for (const { c, clump } of cards) {
    const g = clumps.get(clump) || { c: [0, 0, 0], n: 0, r: 0 };
    for (let k = 0; k < 3; k++) g.c[k] += c[k];
    g.n++; clumps.set(clump, g);
  }
  for (const g of clumps.values()) g.c = g.c.map((v) => v / g.n);
  for (const { c, clump } of cards) { const g = clumps.get(clump); g.r += hypot(c[0] - g.c[0], c[1] - g.c[1], c[2] - g.c[2]) / g.n; }
  const used = cards.filter((card, i) => card.fixed || i % step === step >> 1); // fixed: the crown tip, same at every LOD
  const lm = new LeafMesh();
  for (const card of used) {
    const { d, size, cell } = card, w = card.fixed ? size : size * grow;
    // Enlarged cards are pulled toward their clump, so silhouette and gaps stay put across LODs
    const g = clumps.get(card.clump), gr = g.r * 1.5 + 0.2, pull = card.fixed ? 1 : 1 - 0.14 * (grow - 1);
    const c = card.c.map((v, k) => g.c[k] + (v - g.c[k]) * pull);
    let s = card.s;
    let n = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const out = card.out ? [card.out[0], card.out[1] + 1, card.out[2]] : c.map((v, k) => v - g.c[k]);
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { n = n.map((v) => -v); s = s.map((v) => -v); }
    lm.area += w * w;
    const id = [];
    for (let k = 0; k < 4; k++) {
      const e = k & 1, t = k >> 1;
      const p = c.map((v, a) => v + s[a] * (e - 0.5) * w + d[a] * (t - 0.5) * w);
      // Normal: mostly outward from the clump, then the card's own facing, with only a hint of the whole crown.
      // (Crown-wide normals alone shade the tree as one smooth ball.)
      const r = p.map((v, a) => (v - mid[a]) / rad[a]), ru = unit(...r);
      const l = p.map((v, a) => (v - g.c[a]) / gr), lu = unit(...l);
      const q = card.out
        ? unit(...n.map((v, a) => v * 0.75 + card.out[a] * 0.45 + (a === 1 ? 0.1 : 0)))
        : unit(...[0, 1, 2].map((a) => lu[a] * 0.7 + n[a] * 0.5 + ru[a] * 0.2 + (a === 1 ? 0.1 : 0)));
      // aux: 0 = shaded inside or underside of a clump, 1 = its sunlit top; card-to-card variation keeps leaves distinct
      const depth = clamp((hypot(...r) - 0.3) / 0.7, 0, 1);
      const aux = card.out ? clamp(card.aux + 0.22 * (t - 0.5), 0.02, 1) : clamp(0.34 + 0.2 * depth + 0.42 * clamp(l[1], -1, 1) + 0.14 * clamp(hypot(...l) - 0.5, 0, 1) + card.tone, 0.02, 1);
      id.push(lm.v(p, q, aux, cells[cell % cells.length], e, t));
    }
    lm.quad(id[0], id[1], id[3], id[2]);
  }
  return lm.build();
}
