// ============================================================================
// modular building pieces, snap-point solver & solid OBB/ramp SDF collision
// ============================================================================
import { abs, cos, hypot, max, min, PI, sin } from '../engine/math.js';

export const BGRID = 3.0; // 3 m modular grid

export const BUILD_PIECES = [
  { id: 'foundation', name: 'Stone Foundation', icon: '🧱', mat: 16, cost: { stone: 3 }, snap: 'floor' },
  { id: 'floor', name: 'Wood Floor', icon: '🪵', mat: 15, cost: { wood: 2 }, snap: 'floor' },
  { id: 'wall', name: 'Wood Wall', icon: '🟫', mat: 15, cost: { wood: 2 }, snap: 'wall' },
  { id: 'doorway', name: 'Wood Doorway', icon: '🚪', mat: 15, cost: { wood: 2 }, snap: 'wall' },
  { id: 'ramp', name: 'Wood Ramp', icon: '📐', mat: 15, cost: { wood: 3 }, snap: 'floor' },
  { id: 'roof', name: 'Sloped Roof', icon: '🏠', mat: 15, cost: { wood: 2 }, snap: 'roof' },
  { id: 'pillar', name: 'Wood Pillar', icon: '🏛', mat: 15, cost: { wood: 1 }, snap: 'corner' },
  { id: 'workbench', name: 'Workbench', icon: '🛠', mat: 15, cost: { wood: 4, stone: 2 }, snap: 'prop' },
  { id: 'lantern', name: 'Mana Lantern', icon: '🏮', mat: 17, cost: { wood: 2, mana_shard: 1 }, snap: 'prop' },
].map((p, idx) => ({ ...p, idx }));

export const PIECE_MAP = Object.fromEntries(BUILD_PIECES.map((p) => [p.id, p]));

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
