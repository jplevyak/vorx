// ============================================================================
// The coats of the wild: which wolves and great cats live in each country, and what sets them apart
// ============================================================================
// Both are one body each (kinds `wolf` and `leopard`, with their sounds, training and resistances); the breed gives the coat (its place here, which the shader
// reads from the whole part of the seed), the size and the strength. style: how it hunts (packs.js, ambush.js)
const B = (kind, style, list) => list.map((b, coat) => Object.freeze({ kind, style, coat, ...b }));
export const WOLVES = B('wolf', 'pack', [
  { id: 'timber',   name: 'Timber Wolf',   hp: 85,  dmg: 12, size: 1 },
  { id: 'arctic',   name: 'Arctic Wolf',   hp: 95,  dmg: 13, size: 1.06 },
  { id: 'red',      name: 'Red Wolf',      hp: 65,  dmg: 10, size: 0.86 },
  { id: 'cinder',   name: 'Cinder Wolf',   hp: 90,  dmg: 13, size: 1 },
  { id: 'dire',     name: 'Dire Wolf',     hp: 240, dmg: 24, size: 1.65, most: 2 },
  { id: 'brindled', name: 'Brindled Wolf', hp: 80,  dmg: 12, size: 0.96 },
]);
export const CATS = B('leopard', 'ambush', [ // dmg: of its spring; swipe: of a claw at bay, or in a pride. low, high: the ground it keeps to, m
  { id: 'snow',    name: 'Snow Leopard',    hp: 130, dmg: 34, swipe: 18, size: 1,    low: 18, high: 42, side: 'leopards' },
  { id: 'leopard', name: 'Leopard',         hp: 110, dmg: 30, swipe: 16, size: 0.95, low: 5,  high: 40, side: 'leopards' },
  { id: 'panther', name: 'Black Panther',   hp: 120, dmg: 34, swipe: 18, size: 1,    low: 5,  high: 40, side: 'panthers' },
  { id: 'tiger',   name: 'Tiger',           hp: 210, dmg: 44, swipe: 26, size: 1.35, low: 4,  high: 36, side: 'tigers' },
  { id: 'lion',    name: 'Lion',            hp: 170, dmg: 22, swipe: 22, size: 1.28, low: 4,  high: 26, side: 'lions', style: 'pack', pride: 3 },
  { id: 'clouded', name: 'Clouded Leopard', hp: 90,  dmg: 26, swipe: 14, size: 0.85, low: 5,  high: 40, side: 'clouded' },
]);
const wolf = Object.fromEntries(WOLVES.map((b) => [b.id, b])), cat = Object.fromEntries(CATS.map((b) => [b.id, b]));
// what lives where, and how often: in the first ring, and beyond it
const PACKS = {
  north: [{ timber: 7, arctic: 3 }, { timber: 4, arctic: 4, dire: 2 }], south: [{ red: 8, timber: 2 }, { red: 8, dire: 2 }],
  west: [{ cinder: 7, timber: 3 }, { cinder: 8, dire: 2 }], east: [{ brindled: 7, timber: 3 }, { brindled: 8, dire: 2 }], warzone: [{ timber: 1 }, { timber: 1, dire: 1 }],
};
const PROWLERS = {
  north: [{ snow: 1 }, { snow: 7, tiger: 3 }], south: [{ leopard: 1 }, { leopard: 4, lion: 6 }],
  west: [{ panther: 6, leopard: 4 }, { panther: 8, leopard: 2 }], east: [{ clouded: 6, leopard: 4 }, { tiger: 5, clouded: 3, panther: 2 }], warzone: [{ leopard: 1 }, { leopard: 1, panther: 1 }],
};
function draw(table, all, card, r) {
  const t = (table[card.dominant] || table.warzone)[card.ring > 1 ? 1 : 0]; let n = r * Object.values(t).reduce((s, v) => s + v, 0);
  for (const id in t) if ((n -= t[id]) < 0) return all[id];
  return all[Object.keys(t)[0]];
}
export const wolvesOf = (card, r) => draw(PACKS, wolf, card, r);
export const catOf = (card, r) => draw(PROWLERS, cat, card, r);
export const breedOf = (kind, sd) => (kind === 'wolf' ? WOLVES : kind === 'leopard' ? CATS : [])[Math.floor(sd)] || null;
// the shader gives a mane to coat 4 below .45 of its range: the lion, not his lionesses nor the dire wolf
export const coatSeed = (b, r) => b.coat + (b.id === 'dire' ? 0.5 + r * 0.46 : r * 0.96);
export const LEADER = { hp: 1.35, size: 1.12 }; // the one at the head of a pack: when it falls, they run
