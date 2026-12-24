// Your footsteps: when a foot comes down, and on what. Pure logic; main.js says where you are, audio.js makes the noise.
import { abs, clamp, hypot, max } from '../engine/math.js';

// e: { built: what a thing you stand on is made of, over: metres you stand above the land, wet: depth of water over the
// ground, snow, cave, rock, y, steep, civ: whose land }
export function surfaceOf(e) {
  if (e.built) return e.wet > 0.06 ? 'step_wet' : e.built === 'wood' || e.built === 'heartwood' ? 'step_wood' : e.built === 'stone' || e.built === 'obsidian' ? 'step_rock' : 'step_metal';
  if (e.wet > 0.06) return 'step_wet';
  if (e.cave || e.rock || e.over > 0.35) return 'step_rock'; // boulders, ruins, cave floors
  if (e.snow) return 'step_snow';
  if (e.steep > 0.85) return 'step_rock';
  if (e.y < 3) return 'step_sand';
  if (e.y > 19) return 'step_rock';
  return e.civ === 'south' ? 'step_sand' : e.civ === 'north' || e.civ === 'west' || e.civ === 'warzone' ? 'step_gravel' : 'step_grass';
}

const AIR = 0.45; // metres off the ground before you count as in the air

// step(dt, e): e = { x, y, z, up: metres your feet are above the ground, mode: 'walk' | 'swim' | null, under }. Says what to play:
// null, or { what: 'step' | 'land' | 'stroke' | 'swish', loud }
export function createSteps() {
  let x = 0, y = 0, z = 0, gone = 0, fall = 0, mode = null, air = false;
  return function step(dt, e) {
    const d = hypot(e.x - x, e.z - z), dy = e.y - y, was = mode, far = d > 3 || abs(dy) > 6;
    x = e.x; y = e.y; z = e.z; mode = e.mode;
    if (!mode || mode !== was || far || dt <= 0) { gone = 0; fall = 0; air = false; return null; } // boarded, set down elsewhere, or only just begun
    const v = d / dt;
    if (mode === 'swim') {
      gone += hypot(d, e.under ? dy : 0);
      if (gone < 2.1) return null;
      gone = 0; return { what: e.under ? 'swish' : 'stroke', loud: clamp(v / 4, 0.5, 1.1) };
    }
    if (e.up > AIR) { air = true; fall = max(fall, -dy / dt); return null; }
    if (air) { air = false; const f = fall; fall = 0; gone = 0; if (f > 2) return { what: 'land', loud: clamp(f / 9, 0.3, 1.3) }; }
    if (v < 0.4) { gone = Math.min(gone, 0.6); return null; }
    gone += d;
    if (gone < 1.1 + 0.16 * v) return null; // longer strides at a run
    gone = 0; return { what: 'step', loud: clamp(0.55 + v * 0.07, 0.6, 1.2) };
  };
}
