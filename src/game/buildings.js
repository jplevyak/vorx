// ============================================================================
// modular building pieces, snap-point solver & solid OBB/ramp SDF collision
// ============================================================================
import { abs, atan2, ceil, clamp, cos, hypot, max, min, PI, qAxis, qMul, sin } from '../engine/math.js';

export const BGRID = 3.0; // 3 m modular grid

export const BUILD_PIECES = [
  { id: 'foundation', name: 'Stone Foundation', icon: '🧱', mat: 16, cost: { stone: 3 }, snap: 'floor', cat: 'struct' },
  { id: 'floor', name: 'Wood Floor', icon: '🪵', mat: 15, cost: { wood: 2 }, snap: 'floor', cat: 'struct' },
  { id: 'wall', name: 'Wood Wall', icon: '🟫', mat: 15, cost: { wood: 2 }, snap: 'wall', cat: 'struct' },
  { id: 'doorway', name: 'Wood Doorway', icon: '🚪', mat: 15, cost: { wood: 2 }, snap: 'wall', cat: 'struct' },
  { id: 'ramp', name: 'Wood Ramp', icon: '📐', mat: 15, cost: { wood: 3 }, snap: 'floor', cat: 'struct' },
  { id: 'roof', name: 'Sloped Roof', icon: '🏠', mat: 15, cost: { wood: 2 }, snap: 'roof', cat: 'struct' },
  { id: 'pillar', name: 'Wood Pillar', icon: '🏛', mat: 15, cost: { wood: 1 }, snap: 'corner', cat: 'struct' },
  { id: 'workbench', name: 'Workbench', icon: '🛠', mat: 15, cost: { wood: 4, stone: 2 }, snap: 'prop', cat: 'struct' },
  { id: 'lantern', name: 'Mana Lantern', icon: '🏮', mat: 17, cost: { wood: 2, mana_shard: 1 }, snap: 'prop', cat: 'struct' },
  // Milestone 5: Factory, Power & Logistics
  { id: 'generator', name: 'Wind Generator (+40W)', icon: '⚡', mat: 18, cost: { wood: 4, stone: 3 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'pole', name: 'Power Pole (Relay)', icon: '🔌', mat: 18, cost: { wood: 2, stone: 1 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'miner', name: 'Auto-Miner (-10W)', icon: '⛏', mat: 18, cost: { wood: 4, stone: 4 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'smelter', name: 'Smelter (-12W)', icon: '🔥', mat: 18, cost: { stone: 4, wood: 2 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'assembler', name: 'Constructor (-15W)', icon: '⚙', mat: 18, cost: { wood: 4, stone: 3 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'storage', name: 'Storage Crate', icon: '📦', mat: 15, cost: { wood: 4, stone: 2 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'splitter', name: 'Belt Splitter', icon: '🔀', mat: 18, cost: { wood: 2, copper_ingot: 2 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'conveyor', name: 'Conveyor Belt', icon: '➡', mat: 19, cost: { wood: 2, stone: 1 }, snap: 'belt', cat: 'factory', machine: true },
  { id: 'hub', name: 'Research Hub', icon: '📡', mat: 18, cost: { stone: 4, wood: 4, mana_shard: 2 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'spire', name: 'Mana Spire (+35% Aura)', icon: '🔮', mat: 17, cost: { stone_brick: 3, mana_core: 1, mana_shard: 3 }, snap: 'prop', cat: 'factory', machine: true },
  { id: 'raft', name: 'Sailing Raft', icon: '⛵', mat: 15, cost: { wood: 6, fiber: 2 }, snap: 'prop', cat: 'factory' },
].map((p, idx) => ({ ...p, idx }));

export const PIECE_MAP = Object.fromEntries(BUILD_PIECES.map((p) => [p.id, p]));

// Power mast attachment heights for auto-connecting catenary power lines
export const POWER_MAST_Y = {
  generator: 4.15,
  pole: 3.72,
  miner: 2.38,
  smelter: 3.32,
  assembler: 1.98,
};
export const isPowerNode = (type) => POWER_MAST_Y[type] !== undefined;
const isPowerRelay = (type) => type === 'generator' || type === 'pole';

// Deterministic auto-connect power network graph & per-grid power stats
export function computePowerLinks(buildings, powerGen, powerUse) {
  const nodes = [];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (isPowerNode(b.type)) nodes.push(b);
  }
  const links = [];
  const seen = new Set();
  const addLink = (a, b) => {
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (seen.has(k)) return;
    seen.add(k);
    links.push({ a, b, powered: false });
  };

  // 1) Relays (generators & poles) auto-link to up to 3 nearest relays within 26 m
  const relays = nodes.filter((n) => isPowerRelay(n.type));
  for (let i = 0; i < relays.length; i++) {
    const a = relays[i];
    const cands = [];
    for (let j = 0; j < relays.length; j++) {
      if (i === j) continue;
      const b = relays[j];
      const d = hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (d <= 26) cands.push([d, b]);
    }
    cands.sort((u, v) => u[0] - v[0]);
    for (let k = 0; k < min(3, cands.length); k++) addLink(a, cands[k][1]);
  }

  // 2) Consumers (miner / smelter / assembler) auto-link to nearest relay within 20 m
  //    (or nearest other consumer within 12 m if no relay is in range)
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    if (isPowerRelay(a.type)) continue;
    let best = null, bestD = 20;
    for (let j = 0; j < relays.length; j++) {
      const r = relays[j];
      const d = hypot(a.x - r.x, a.y - r.y, a.z - r.z);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (!best) {
      bestD = 12;
      for (let j = 0; j < nodes.length; j++) {
        const o = nodes[j];
        if (o === a || isPowerRelay(o.type)) continue;
        const d = hypot(a.x - o.x, a.y - o.y, a.z - o.z);
        if (d < bestD) { bestD = d; best = o; }
      }
    }
    if (best) addLink(a, best);
  }

  // 3) Connected components -> independent power grid stats per network
  const adj = new Map();
  for (const n of nodes) adj.set(n.id, []);
  for (const lk of links) {
    adj.get(lk.a.id).push(lk.b);
    adj.get(lk.b.id).push(lk.a);
  }
  const visited = new Set();
  const nodeGrid = new Map();
  let totalGen = 0, totalDemand = 0;
  for (const n of nodes) {
    if (visited.has(n.id)) continue;
    const comp = [];
    const stack = [n];
    visited.add(n.id);
    while (stack.length) {
      const cur = stack.pop();
      comp.push(cur);
      for (const nb of adj.get(cur.id)) {
        if (!visited.has(nb.id)) { visited.add(nb.id); stack.push(nb); }
      }
    }
    let g = 0, dm = 0;
    for (const c of comp) {
      if (powerGen && powerGen[c.type]) g += powerGen[c.type];
      if (powerUse && powerUse[c.type]) dm += powerUse[c.type];
    }
    const eff = dm === 0 ? (g > 0 ? 1 : 0) : g <= 0 ? 0 : min(1, g / dm);
    const info = { gen: g, demand: dm, eff, size: comp.length };
    for (const c of comp) nodeGrid.set(c.id, info);
    totalGen += g;
    totalDemand += dm;
  }
  for (const lk of links) {
    const g = nodeGrid.get(lk.a.id);
    lk.powered = Boolean(g && g.gen > 0);
  }
  const totalEff = totalDemand === 0 ? (totalGen > 0 ? 1 : 0) : totalGen <= 0 ? 0 : min(1, totalGen / totalDemand);
  return { links, nodeGrid, totalGen, totalDemand, totalEff };
}

// Preview auto-connect targets for a candidate power node before placement
export function previewPowerTargets(buildings, type, x, y, z) {
  if (!isPowerNode(type)) return [];
  const targets = [];
  if (isPowerRelay(type)) {
    const cands = [];
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!isPowerNode(b.type)) continue;
      const maxD = isPowerRelay(b.type) ? 26 : 20;
      const d = hypot(b.x - x, b.y - y, b.z - z);
      if (d <= maxD) cands.push([d, b]);
    }
    cands.sort((u, v) => u[0] - v[0]);
    for (let k = 0; k < min(4, cands.length); k++) targets.push(cands[k][1]);
  } else {
    let best = null, bestD = 20;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!isPowerRelay(b.type)) continue;
      const d = hypot(b.x - x, b.y - y, b.z - z);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) targets.push(best);
  }
  return targets;
}

// Sagging catenary power cable segments between two 3D mast points
export function catenarySegments(p0, p1) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const dist = hypot(dx, dy, dz);
  if (dist < 0.4) return [];
  const sag = clamp(dist * 0.065, 0.22, 1.85);
  const nSeg = clamp(ceil(dist / 1.15), 3, 24);
  const pts = [];
  for (let i = 0; i <= nSeg; i++) {
    const t = i / nSeg;
    pts.push([
      p0[0] + dx * t,
      p0[1] + dy * t - sag * 4 * t * (1 - t),
      p0[2] + dz * t,
    ]);
  }
  const segs = [];
  for (let i = 0; i < nSeg; i++) {
    const a = pts[i], b = pts[i + 1];
    const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
    const yaw = atan2(-vx, -vz);
    const pitch = atan2(vy, hypot(vx, vz) || 1);
    const q = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch));
    segs.push({ x: (a[0] + b[0]) * 0.5, y: (a[1] + b[1]) * 0.5, z: (a[2] + b[2]) * 0.5, q });
  }
  return segs;
}

// Explicit machine IN / OUT conveyor attachment ports in local building space
// Local +z = back (inputs), local -z = front (outputs); dx/dz = outward port normal
export const MACHINE_PORTS = {
  miner: [
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  smelter: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  assembler: [
    { kind: 'in', lx: -0.58, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN L' },
    { kind: 'in', lx: 0.58, ly: 0.42, lz: 1.08, dx: 0, dz: 1, label: 'IN R' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -1.08, dx: 0, dz: -1, label: 'OUT' },
  ],
  storage: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 0.98, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -0.98, dx: 0, dz: -1, label: 'OUT' },
  ],
  splitter: [
    { kind: 'in', lx: 0, ly: 0.42, lz: 0.85, dx: 0, dz: 1, label: 'IN' },
    { kind: 'out', lx: 0, ly: 0.42, lz: -0.85, dx: 0, dz: -1, label: 'OUT F' },
    { kind: 'out', lx: -0.85, ly: 0.42, lz: 0, dx: -1, dz: 0, label: 'OUT L' },
    { kind: 'out', lx: 0.85, ly: 0.42, lz: 0, dx: 1, dz: 0, label: 'OUT R' },
  ],
};

export function getBuildingPorts(b) {
  const out = [];
  const def = PIECE_MAP[b.type];
  const name = def ? def.name.replace(/\s*\(.*?\)/, '') : b.type;
  if (b.type === 'conveyor') {
    if (Array.isArray(b.pts) && b.pts.length >= 2) {
      const p0 = b.pts[0], p1 = b.pts[1];
      const d0 = hypot(p1[0] - p0[0], p1[2] - p0[2]) || 1;
      out.push({ building: b, kind: 'in', x: p0[0], y: p0[1], z: p0[2], dx: -(p1[0] - p0[0]) / d0, dz: -(p1[2] - p0[2]) / d0, label: 'Belt IN' });
      const pe = b.pts[b.pts.length - 1], pp = b.pts[b.pts.length - 2];
      const de = hypot(pe[0] - pp[0], pe[2] - pp[2]) || 1;
      out.push({ building: b, kind: 'out', x: pe[0], y: pe[1], z: pe[2], dx: (pe[0] - pp[0]) / de, dz: (pe[2] - pp[2]) / de, label: 'Belt OUT' });
    } else {
      const c = cos(b.rot), s = sin(b.rot);
      out.push({ building: b, kind: 'in', x: b.x + 1.5 * s, y: b.y + 0.28, z: b.z + 1.5 * c, dx: s, dz: c, label: 'Belt IN' });
      out.push({ building: b, kind: 'out', x: b.x - 1.5 * s, y: b.y + 0.28, z: b.z - 1.5 * c, dx: -s, dz: -c, label: 'Belt OUT' });
    }
    return out;
  }
  const ports = MACHINE_PORTS[b.type];
  if (!ports) return out;
  const c = cos(b.rot), s = sin(b.rot);
  for (let i = 0; i < ports.length; i++) {
    const p = ports[i];
    out.push({
      building: b,
      kind: p.kind,
      x: b.x + p.lx * c + p.lz * s,
      y: b.y + p.ly,
      z: b.z - p.lx * s + p.lz * c,
      dx: p.dx * c + p.dz * s,
      dz: -p.dx * s + p.dz * c,
      label: `${name} ${p.label}`,
    });
  }
  return out;
}

export function findNearestPort(buildings, wx, wy, wz, wantKind = null, excludeId = null, maxDist = 2.1) {
  let best = null, bestD = maxDist;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.id === excludeId) continue;
    const ports = getBuildingPorts(b);
    for (let j = 0; j < ports.length; j++) {
      const pt = ports[j];
      if (wantKind && pt.kind !== wantKind) continue;
      const d = hypot(pt.x - wx, (pt.y - wy) * 0.85, pt.z - wz);
      if (d < bestD) { bestD = d; best = pt; }
    }
  }
  return best;
}

// Smooth cubic Hermite spline for rubberband conveyor belts from p0 (out dir d0) to p1 (into dir -d1)
export function buildBeltSpline(p0, d0, p1, d1) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const dist = hypot(dx, dy, dz);
  if (dist < 1.0) return null;
  const hdist = hypot(dx, dz) || 1;
  // Auto-orient free ground endpoints along the chord
  const s0x = d0 ? d0[0] : dx / hdist, s0z = d0 ? d0[2] : dz / hdist;
  // At p1, if d1 is the outward normal of an IN port, belt enters opposite to d1 (-d1)
  const e1x = d1 ? -d1[0] : dx / hdist, e1z = d1 ? -d1[2] : dz / hdist;
  const tanLen = clamp(dist * 0.45, 1.0, 9.0);
  const m0x = s0x * tanLen, m0y = dy * 0.25, m0z = s0z * tanLen;
  const m1x = e1x * tanLen, m1y = dy * 0.25, m1z = e1z * tanLen;

  const evalH = (t) => {
    const t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return [
      h00 * p0[0] + h10 * m0x + h01 * p1[0] + h11 * m1x,
      h00 * p0[1] + h10 * m0y + h01 * p1[1] + h11 * m1y,
      h00 * p0[2] + h10 * m0z + h01 * p1[2] + h11 * m1z,
    ];
  };

  // Estimate arc length
  let arcLen = 0;
  let prev = p0;
  for (let i = 1; i <= 16; i++) {
    const cur = evalH(i / 16);
    arcLen += hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]);
    prev = cur;
  }
  if (arcLen > 36) return null; // cap single run at 36 m

  const nSeg = clamp(ceil(arcLen / 1.45), 1, 24);
  const pts = [];
  for (let i = 0; i <= nSeg; i++) pts.push(evalH(i / nSeg));

  const segs = [];
  for (let i = 0; i < nSeg; i++) {
    const a = pts[i], b = pts[i + 1];
    const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2];
    const yaw = atan2(-vx, -vz);
    const pitch = atan2(vy, hypot(vx, vz) || 1);
    const q = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, pitch));
    segs.push({
      x: (a[0] + b[0]) * 0.5,
      y: (a[1] + b[1]) * 0.5 - 0.16,
      z: (a[2] + b[2]) * 0.5,
      q,
      yaw,
    });
  }
  const units = max(1, ceil(arcLen / 3.0));
  return {
    pts,
    segs,
    length: arcLen,
    cost: { wood: max(2, units), stone: max(1, ceil(units * 0.5)) },
  };
}

// Signed distance (> 0 inside solid, < 0 outside) to an axis-aligned box centered at (cx, cy, cz) with half-extents (hx, hy, hz)
function boxD(lx, ly, lz, cx, cy, cz, hx, hy, hz) {
  const dx = abs(lx - cx) - hx;
  const dy = abs(ly - cy) - hy;
  const dz = abs(lz - cz) - hz;
  const out = hypot(max(dx, 0), max(dy, 0), max(dz, 0));
  const inn = min(max(dx, max(dy, dz)), 0);
  return -(out + inn);
}

// Signed distance (> 0 inside solid) for a single placed building piece { type, x, y, z, rot }
export function buildingPieceD(b, px, py, pz) {
  if (b.type === 'conveyor' && Array.isArray(b.segs) && b.segs.length) {
    let best = -1e3;
    for (let i = 0; i < b.segs.length; i++) {
      const s = b.segs[i];
      const dx = px - s.x, dy = py - s.y, dz = pz - s.z;
      if (dx * dx + dy * dy + dz * dz > 3.5) continue;
      const cs = cos(s.yaw), sn = sin(s.yaw);
      const lx = dx * cs - dz * sn;
      const lz = dx * sn + dz * cs;
      const d = boxD(lx, dy, lz, 0, 0.18, 0, 0.55, 0.24, 0.85);
      if (d > best) best = d;
    }
    return best;
  }

  // Quick bounding sphere reject
  const dx = px - b.x, dy = py - b.y, dz = pz - b.z;
  if (dx * dx + dy * dy + dz * dz > 20) return -1e3;

  // Transform world point into piece local space (inverse Y rotation by b.rot)
  const c = cos(b.rot), s = sin(b.rot);
  const lx = dx * c - dz * s;
  const ly = dy;
  const lz = dx * s + dz * c;

  switch (b.type) {
    case 'foundation':
      return boxD(lx, ly, lz, 0, -0.75, 0, 1.5, 0.75, 1.5);
    case 'floor':
      return boxD(lx, ly, lz, 0, -0.12, 0, 1.5, 0.12, 1.5);
    case 'wall':
      return boxD(lx, ly, lz, 0, 1.5, 0, 1.5, 1.5, 0.14);
    case 'doorway': {
      // Left jamb, right jamb, top lintel (leaves 1.24 m wide x 2.35 m tall open doorway)
      const dL = boxD(lx, ly, lz, -1.06, 1.5, 0, 0.44, 1.5, 0.14);
      const dR = boxD(lx, ly, lz, 1.06, 1.5, 0, 0.44, 1.5, 0.14);
      const dT = boxD(lx, ly, lz, 0, 2.68, 0, 0.65, 0.32, 0.14);
      return max(dL, max(dR, dT));
    }
    case 'ramp': {
      // Solid wedge rising from y=0 at z=+1.5 to y=3.0 at z=-1.5
      const dBox = boxD(lx, ly, lz, 0, 1.5, 0, 1.5, 1.5, 1.5);
      // Plane: y <= 1.5 - z  (normal = (0, 1, 1) / sqrt(2))
      const dSlope = (1.5 - lz - ly) * 0.70710678;
      return min(dBox, dSlope);
    }
    case 'roof': {
      // Sloped slab rising from y=0 at z=+1.5 to y=1.5 at z=-1.5 (thickness ~0.22 m)
      const dBox = boxD(lx, ly, lz, 0, 0.75, 0, 1.5, 0.85, 1.5);
      const planeY = 0.75 - lz * 0.5;
      const dSlab = 0.14 - abs(ly - planeY) * 0.8944;
      return min(dBox, dSlab);
    }
    case 'pillar':
      return boxD(lx, ly, lz, 0, 1.5, 0, 0.2, 1.5, 0.2);
    case 'workbench':
      return boxD(lx, ly, lz, 0, 0.5, 0, 0.9, 0.5, 0.5);
    case 'lantern':
      return boxD(lx, ly, lz, 0, 0.7, 0, 0.22, 0.7, 0.22);
    case 'generator':
      return boxD(lx, ly, lz, 0, 1.8, 0, 0.75, 1.8, 0.75);
    case 'pole':
      return boxD(lx, ly, lz, 0, 1.85, 0, 0.25, 1.85, 0.25);
    case 'miner':
      return boxD(lx, ly, lz, 0, 1.2, 0, 0.95, 1.2, 0.95);
    case 'smelter':
      return boxD(lx, ly, lz, 0, 1.15, 0, 0.95, 1.15, 0.95);
    case 'assembler':
      return boxD(lx, ly, lz, 0, 1.0, 0, 1.15, 1.0, 0.95);
    case 'storage':
      return boxD(lx, ly, lz, 0, 0.75, 0, 0.9, 0.75, 0.9);
    case 'splitter':
      return boxD(lx, ly, lz, 0, 0.48, 0, 0.82, 0.48, 0.82);
    case 'hub':
      return boxD(lx, ly, lz, 0, 1.25, 0, 1.05, 1.25, 0.95);
    case 'spire':
      return boxD(lx, ly, lz, 0, 1.85, 0, 0.55, 1.85, 0.55);
    case 'raft': {
      const dDeck = boxD(lx, ly, lz, 0, 0.14, 0, 1.35, 0.22, 2.05);
      const dMast = boxD(lx, ly, lz, 0, 2.05, -0.65, 0.34, 1.95, 0.34);
      return max(dDeck, dMast);
    }
    case 'conveyor':
      return boxD(lx, ly, lz, 0, 0.24, 0, 0.55, 0.24, 1.5);
    default:
      return -1e3;
  }
}

export function buildingsD(list, px, py, pz) {
  let best = -1e3;
  for (let i = 0; i < list.length; i++) {
    const d = buildingPieceD(list[i], px, py, pz);
    if (d > best) best = d;
  }
  return best;
}

// Compute placement { x, y, z, rot, snapped } for pieceId near raw hit point (hx, hy, hz)
// mode: 'snap' (magnetic snap to structures), 'grid' (global 1.5 m world grid), 'free' (unsnapped)
export function snapPlacement(pieceId, hx, hy, hz, userRot, buildings, mode = 'snap') {
  const def = PIECE_MAP[pieceId];
  if (!def) return { x: hx, y: hy, z: hz, rot: userRot, snapped: false };

  if (mode === 'free') {
    const y = pieceId === 'foundation' ? hy + 0.55 : hy;
    return { x: hx, y, z: hz, rot: userRot, snapped: false };
  }

  if (mode === 'grid') {
    const step = BGRID * 0.5; // 1.5 m half-grid so 3 m pieces align cleanly across the whole world
    const gx = Math.round(hx / step) * step;
    const gz = Math.round(hz / step) * step;
    const baseY = pieceId === 'foundation' ? hy + 0.55 : hy;
    const gy = Math.round(baseY / 0.5) * 0.5;
    const grot = Math.round(userRot / (PI * 0.5)) * (PI * 0.5);
    return { x: gx, y: gy, z: gz, rot: grot, snapped: true };
  }

  let best = null;
  let bestDist = 1.65; // snap magnet radius (m)

  const tryCand = (cx, cy, cz, crot) => {
    const d = hypot(cx - hx, cy - hy, cz - hz);
    if (d < bestDist) {
      bestDist = d;
      best = { x: cx, y: cy, z: cz, rot: crot, snapped: true };
    }
  };

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (hypot(b.x - hx, b.z - hz) > 6.5 || abs(b.y - hy) > 5.0) continue;
    const c = cos(b.rot), s = sin(b.rot);
    const localToWorld = (lx, ly, lz) => [b.x + lx * c + lz * s, b.y + ly, b.z - lx * s + lz * c];

    if (def.snap === 'floor') {
      if (b.type === 'foundation' || b.type === 'floor' || b.type === 'ramp') {
        const yOff = b.type === 'ramp' ? 3.0 : 0;
        for (const [lx, lz] of [[BGRID, 0], [-BGRID, 0], [0, BGRID], [0, -BGRID]]) {
          const [wx, wy, wz] = localToWorld(lx, b.type === 'ramp' && lz < 0 ? yOff : 0, lz);
          tryCand(wx, wy, wz, userRot);
        }
      }
      if (b.type === 'wall' || b.type === 'doorway') {
        for (const lz of [-1.5, 1.5]) {
          const [wx, wy, wz] = localToWorld(0, 3.0, lz);
          tryCand(wx, wy, wz, b.rot);
        }
      }
    } else if (def.snap === 'wall') {
      if (b.type === 'foundation' || b.type === 'floor') {
        const edges = [
          [0, 0, -1.5, 0],
          [0, 0, 1.5, PI],
          [1.5, 0, 0, PI * 0.5],
          [-1.5, 0, 0, -PI * 0.5],
        ];
        for (const [lx, ly, lz, dr] of edges) {
          const [wx, wy, wz] = localToWorld(lx, ly, lz);
          tryCand(wx, wy, wz, b.rot + dr);
        }
      } else if (b.type === 'wall' || b.type === 'doorway') {
        tryCand(b.x, b.y + 3.0, b.z, b.rot);
        for (const lx of [-BGRID, BGRID]) {
          const [wx, wy, wz] = localToWorld(lx, 0, 0);
          tryCand(wx, wy, wz, b.rot);
        }
      }
    } else if (def.snap === 'roof') {
      if (b.type === 'wall' || b.type === 'doorway') {
        for (const lz of [-1.5, 1.5]) {
          const [wx, wy, wz] = localToWorld(0, 3.0, lz);
          tryCand(wx, wy, wz, userRot);
        }
      } else if (b.type === 'roof') {
        for (const [lx, ly, lz] of [[BGRID, 0, 0], [-BGRID, 0, 0], [0, 1.5, -BGRID], [0, -1.5, BGRID]]) {
          const [wx, wy, wz] = localToWorld(lx, ly, lz);
          tryCand(wx, wy, wz, b.rot);
        }
      }
    } else if (def.snap === 'belt') {
      if (b.type === 'conveyor' || b.type === 'miner' || b.type === 'smelter' || b.type === 'assembler' || b.type === 'storage') {
        for (const lz of [-BGRID, BGRID]) {
          const [wx, wy, wz] = localToWorld(0, 0, lz);
          tryCand(wx, wy, wz, b.rot);
        }
        for (const lx of [-BGRID, BGRID]) {
          const [wx, wy, wz] = localToWorld(lx, 0, 0);
          tryCand(wx, wy, wz, userRot);
        }
      }
    } else if (def.snap === 'corner') {
      if (b.type === 'foundation' || b.type === 'floor') {
        for (const [lx, lz] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) {
          const [wx, wy, wz] = localToWorld(lx, 0, lz);
          tryCand(wx, wy, wz, b.rot);
        }
      } else if (b.type === 'pillar') {
        tryCand(b.x, b.y + 3.0, b.z, b.rot);
      }
    }
  }

  if (best) return best;

  // Unsnapped terrain placement: foundation lifts slightly so its top is above sloped ground
  const y = pieceId === 'foundation' ? hy + 0.55 : hy;
  return { x: hx, y, z: hz, rot: userRot, snapped: false };
}
