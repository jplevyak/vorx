// ============================================================================
// the two endings, shot by shot: what is where at each second. Nothing here draws; main.js plays them
// ============================================================================
// Places are [out, up, across] in metres from the foot of the machine: out towards whoever watches, across to their right
import { clamp, cos, mix, sin, sstep } from '../engine/math.js';

export const SCENES = {
  tech: {
    piece: 'booster', secs: 59, space: 32, // from then on there is no land in it, and ui/space.js paints what is seen
    says: [ // second, for how long, who, what
      [1.5, 5.8, 'Eigil', 'Four hundred and six feathers. It never needed one.'],
      [10.5, 7, 'Dunya', 'My lens is in the nose. Tell him it was me.'],
      [50, 4, 'Eigil', 'That is my brother.'],
    ],
    // second, sound, how loud, where
    hears: [[2, 'steam', 0.7], [5, 'steam', 0.9], [8, 'erupt', 1.2], [8.1, 'launch', 1], [14, 'launch', 0.8], [20, 'launch', 0.6], [26, 'launch', 0.45], [31, 'launch', 0.25],
      ...[44.6, 45.2, 45.8].map((t) => [t, 'knock', 0.3]), ...[47.6, 48.2, 48.8].map((t) => [t, 'knock', 0.55]), ...[54.4, 55, 55.6].map((t) => [t, 'knock', 1.1])],
    ask: { who: 'Dunya', line: 'And then?', on: '🚀 Fly On', off: 'Go Home', onto: 'Begins a new world. This one is kept.', back: 'Back to the world you know' },
  },
  magic: {
    piece: 'plan_gate', secs: 65,
    says: [
      [1.5, 6, 'Nim', 'I signed my name. I was a day late.'],
      [12, 6.5, 'Myrddin', 'Good morning, Nim. I have found my spectacles.'],
      [23, 7, 'Nim', 'Good morning. That was the word. It was only ever that.'],
      [36, 6, 'Yu', 'This way is down.'],
    ],
    hears: [[11, 'kindle', 1], [20.5, 'mend', 1], [23, 'whisper', 0.5], ...[33.5, 35.5, 37.5, 39.5, 41.5, 44, 46.5, 49, 51, 53, 55].map((t) => [t, 'pestle', 0.8, [7, 0, -3]]), [56.6, 'rustle', 0.5, [2, 0, 1.4]], [60, 'mend', 1]],
    ask: { who: 'Yu', line: 'Somebody must stand at the door.', on: '✨ Step Through', off: 'Stand at the Door', onto: 'Begins a new world. This one is kept.', back: 'Back to the world you know' },
  },
};

export const ARCH = 2.5; // how high its middle is
export const TREADS = 84; // of the stair. The first is just behind the arch
// so low a rise that its far end is still seen through the arch
export const treadAt = (k) => [-(1 + k * 1.05), 0.62 + k * 0.235, -1.7 * sin(k * 0.05) * sstep(4, 30, k)];

// what is seen at second t: eye and look are places; dark and white are 0 to 1, over the whole picture
export function launchAt(t) {
  const up = t < 11 ? 0 : 0.55 * (t - 11) ** 2, burn = sstep(8, 10, t) * (t < 32 ? 1 : 0), over = t >= 20, s = clamp((t - 20) / 12, 0, 1);
  const ship = over ? [-(10 + 105 * s), 38 + 12 * s, 0] : [0, up, 0], lean = over ? 1.15 : 0.12 * sstep(15, 20, t);
  const dark = Math.max(1 - sstep(0, 1.6, t), sstep(19.6, 20, t) * (1 - sstep(20, 20.5, t)), sstep(30.6, 32, t));
  if (over) return { ship, lean, burn, up, dark, shake: 0.015, eye: [ship[0] + 46, ship[1] + 30, 13], look: [ship[0] - 16, ship[1] - 22, 0] };
  if (t < 8) return { ship, lean, burn, up, dark, shake: 0, eye: [9.5, 0.7 + 0.03 * t, 3.4 - 0.45 * t], look: [0, 3.9, 0] };
  return { ship, lean, burn, up, dark, shake: 0.05 * burn * (1 - sstep(12, 20, t)), eye: [15, 1.5, -4], look: [0, 3.6 + up * 0.96, 0] };
}

// where Heng's light is on the stair, by tread: up, a stop, a turn, and down
export function lightOn(t) {
  if (t < 47) return 52 + 6 * sstep(40, 47, t);
  return t < 50.5 ? 58 : mix(58, 2.5, (clamp(t, 50.5, 63.4) - 50.5) / 12.9);
}
export function archAt(t) {
  const open = sstep(20.5, 25.5, t), k = lightOn(t), i = Math.floor(k), a = treadAt(i), b = treadAt(i + 1), h = k - i;
  const run = (t - 56.2) / 4.4, hop = Math.abs(sin(run * 22)), dark = Math.max(1 - sstep(0, 1.6, t), sstep(31.5, 32, t) * (1 - sstep(32, 32.8, t)), sstep(43.5, 44, t) * (1 - sstep(44, 44.8, t)), sstep(63.6, 65, t));
  const s = {
    open, dark, white: 0.85 * sstep(61.5, 63.6, t), lamp: sstep(11, 12.2, t), out: (t - 2) / 6.5, // out: the share of the lamps that have gone dark
    treads: clamp((t - 22) * 9, 0, TREADS), there: t >= 32, turn: sstep(47.5, 50, t),
    heng: t < 40 ? null : [mix(a[0], b[0], h), mix(a[1], b[1], h) + 1.25 + 0.05 * sin(t * 5), mix(a[2], b[2], h) + (t > 47 && t < 50.5 ? 0.5 * sin((t - 47) * 1.8) : 0)],
    rabbit: t < 56.2 ? null : { at: run < 1 ? [mix(5, -0.75, run), (run > 0.86 ? 0.57 : 0) + 0.3 * hop, mix(1.9, 0.5, run)] : [-0.75, 0.57, 0.5], tip: run < 1 ? 0.45 * cos(run * 22) : 0 },
  };
  if (t < 20) return { ...s, eye: [9 - 0.07 * t, 1.7, 1.9 - 0.05 * t], look: [0, 2.1, 0] };
  if (t < 32) return { ...s, eye: [7.6 - 0.12 * (t - 20), 1.7, 0.9 - 0.04 * (t - 20)], look: [0, 2.5, 0] };
  if (t < 44) return { ...s, eye: [5.6 - 0.05 * (t - 32), 1.15, -1.7], look: [0, 2.25, 0] };
  const down = sstep(55.5, 58.5, t); return { ...s, eye: [4.3, 1.75, 1.15], look: [-6, mix(3.6, 1.6, down), mix(0.5, 0, down)] };
}
export const sceneAt = (path, t) => (path === 'tech' ? launchAt(t) : archAt(t));

// which way to watch from: the way with the most open air between the eye and the machine. ways: [x, z] of length 1; open(x, y, z) says if there is room there
export function bestWay(ways, eyes, open) {
  let best = ways[0], most = -1;
  for (const [x, z] of ways) {
    let n = 0; for (const [u, y, v] of eyes) for (let k = 0.35; k <= 1; k += 0.13) if (open(x * u * k + z * v * k, y, z * u * k - x * v * k)) n++;
    if (n > most) { most = n; best = [x, z]; }
  }
  return best;
}
