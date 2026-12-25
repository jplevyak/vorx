// ============================================================================
// The first hour: nine goals, one at a time, and the pages of a castaway's diary that go with them. Only worlds begun since have them
// ============================================================================
// Wren drew charts aboard the survey ship Patience, and had this sea down as empty. The seven castaway papers (lore.js) run from day 14 to day 94, and these days fit in between.
// line: the goal; how: where it is done, by key and by finger
export const GOALS = [
  { id: 'axe', line: 'Make an axe: 2 fronds, 2 stones', how: ['Pick them up, then [Tab], Craft', 'Pick them up, then Pack, Craft'], day: 1,
    text: 'Ashore. The <em>Patience</em> is gone. Eleven aboard. Called until dark. Tied two stones to some fronds and made an axe, to have something to do.' },
  { id: 'drink', line: 'Find fresh water and drink', how: ['Look at a pool or stream, [E]', 'Look at a pool or stream, [Act]'], day: 2,
    text: 'Drank from the sea. Mistake. Found a pool inland, a short walk. Coconuts until then. Nobody else on the beach.' },
  { id: 'hammer', line: 'Make a Build Hammer: 4 wood, 3 stones', how: ['Fell a palm with the axe, then [Tab], Craft', 'Fell a palm with the axe, then Pack, Craft'], day: 9,
    text: 'Rain. Ninth night on the sand. A person who can draw a coastline can make a hammer. Made a hammer.' },
  { id: 'bed', line: 'Build a bed and use it: 4 fronds, 6 fiber', how: ['Hammer in hand, then [E] at the bed', 'Hammer in hand, then [Act] at the bed'], day: 10,
    text: 'Bed of fronds and fiber. Big crabs after dark. One got me, I think. Woke in the bed. Not writing any more about that.' },
  { id: 'cook', line: 'Light a campfire and cook something', how: ['Build it with the hammer: 4 wood, 4 stones. Then [E]', 'Build it with the hammer: 4 wood, 4 stones. Then [Act]'], day: 13,
    text: 'Fire. Cooked a crab. It was the same crab, I hope.' },
  { id: 'pack', line: 'Weave a pack and make a flask', how: ['[Tab], Craft: fronds, fiber, wood, coconuts', 'Pack, Craft: fronds, fiber, wood, coconuts'], day: 26,
    text: 'Walked right round the island with my arms full. Dropped the water. Wove a pack, made a flask from two coconuts. Island is not on my chart. I drew the chart.' },
  { id: 'boat', line: 'Build a raft: 8 wood, 4 fiber', how: ['Set it on the water with the hammer, then [E]', 'Set it on the water with the hammer, then [Act]'], day: 29,
    text: 'Eight logs, some rope. Runs well before the wind, badly every other way. I wrote OPEN WATER here. We were doing six knots.' },
  { id: 'land', line: 'Sail to another land', how: ['Past the last island, any way you like', 'Past the last island, any way you like'], day: 88,
    text: 'Land past the last island, whichever way I look. Raft is sound. Wind is fair. Went home and mended the bed.' },
  { id: 'ruin', line: 'Find a ruin and read what it says', how: ['[E] at the stone', '[Act] at the stone'], day: 93,
    text: 'Packed. Tomorrow. If this is being read over there, somebody else carried it. People lived in that place. Find what they wrote. Then put it on the chart.' },
];
export const CASE = { line: 'Open the chart case in the sand', how: ['Look at it, [E]', 'Look at it, [Act]'] };
const isGoal = (id) => GOALS.some((q) => q.id === id);

// at: where the case lies, [x, y, z]; open: taken up; did: the goals done, in any order; told: how many pages have been shown as they came loose
export const freshGoals = (at) => ({ at, open: false, did: [], told: 0 });
export function readGoals(d) {
  if (!d || !Array.isArray(d.at) || d.at.length !== 3 || !d.at.every(Number.isFinite)) return null; // begun before there were any
  return { at: [...d.at], open: !!d.open, did: [...new Set((Array.isArray(d.did) ? d.did : []).filter(isGoal))], told: Math.min(GOALS.length, Math.max(0, d.told | 0)) };
}
// a goal has been met. True if that is news
export function met(g, id) { if (!g || !isGoal(id) || g.did.includes(id)) return false; g.did.push(id); return true; }
export const goalNow = (g) => (g && GOALS.find((q) => !g.did.includes(q.id))) || null;
// the salt has stuck the pages together: the first can be read at once, and each goal in turn frees the next
export const pagesOf = (g) => (g?.open ? GOALS.slice(0, goalNow(g) ? GOALS.indexOf(goalNow(g)) + 1 : GOALS.length) : []);
// the page that has come loose since this was last asked, or null. Of several, the last
export function newPage(g) { const p = pagesOf(g); if (!g || p.length <= g.told) return null; g.told = p.length; return p[p.length - 1]; }
// what stands on the screen: the case first, for whoever has not done anything yet
export const goalLine = (g) => (!g ? null : !g.open && !g.did.length ? CASE : goalNow(g));
