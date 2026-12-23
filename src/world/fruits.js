// ============================================================================
// fruits: which fruit and nut trees grow where, what they bear, and when a picked one bears again
// ============================================================================
const PL = 'plains', FO = 'forest', MT = 'mountains', CO = 'coast';

// the five kinds of tree. tall: height at scale 1; r: node radius (fire takes a tree's size from it: 0.2 x tall);
// trunk: [height, radius] to walk into; reach: room it needs; hp and wood at scale 1; young: smaller than this bears nothing
export const TREE_SHAPES = {
  orchard: { tall: 4.2, r: 0.84, trunk: [1.5, 0.17], reach: 1.9, hp: 60, wood: 4 },
  willowy: { tall: 4.4, r: 0.88, trunk: [1.5, 0.16], reach: 1.9, hp: 60, wood: 4 },
  grand: { tall: 7.2, r: 1.44, trunk: [2.6, 0.32], reach: 3.0, hp: 110, wood: 8 },
  shrub: { tall: 3.0, r: 0.60, trunk: [0.6, 0.16], reach: 1.4, hp: 34, wood: 2 },
  papaya: { tall: 4.4, r: 0.88, trunk: [3.6, 0.15], reach: 1.1, hp: 36, wood: 2 },
};
export const YOUNG = 0.62;

// home, tiers, sub, rarity: as in flowers.js. grove: how many stand together; qty: what one good tree bears
// sap: what runs from the tree as it is picked, and how much
// hang: how the fruit looks (see fruitMeshes.js); skin, blush: its colours; leaf: shaded and sunlit; bark
export const FRUITS = [
  // --- the starting islands: hot and wet
  { id: 'mango', name: 'Mango Tree', plural: 'Mangos', home: 'isles', tiers: [0], sub: [PL, FO, MT], rarity: 'common', shape: 'grand', hang: 'mango', grove: [1, 2], qty: 4, skin: '#e8a81e', blush: '#d8402a', leaf: ['#1f4a1c', '#5c8c30'], bark: '#6a5a48' },
  { id: 'papaya', name: 'Papaya Tree', plural: 'Papayas', home: 'isles', tiers: [0], sub: [PL, FO, MT, CO], rarity: 'common', shape: 'papaya', hang: 'papaya', grove: [2, 4], qty: 2, sap: ['latex', 2], skin: '#6c9a30', blush: '#f2a024', leaf: ['#2c6424', '#7cb044'], bark: '#9a9480' },
  { id: 'macadamia', name: 'Macadamia Tree', plural: 'Macadamia Nuts', home: 'isles', tiers: [0], sub: [PL, FO, MT], rarity: 'uncommon', shape: 'willowy', hang: 'string', grove: [1, 3], qty: 4, skin: '#5f8c34', blush: '#8a6a34', leaf: ['#1c4a28', '#4a8040'], bark: '#7a6a58' },
  // --- south: hot and dry
  { id: 'orange', name: 'Orange Tree', plural: 'Oranges', home: 'south', tiers: [1, 2, 3], sub: [PL, FO, CO], rarity: 'common', shape: 'orchard', hang: 'round', size: 1, grove: [2, 5], qty: 4, skin: '#f08a10', blush: '#ffa820', leaf: ['#18441c', '#417c2c'], bark: '#7c6e5c' },
  { id: 'pomegranate', name: 'Pomegranate Tree', plural: 'Pomegranates', home: 'south', tiers: [1, 2, 3], sub: [PL, MT, CO], rarity: 'uncommon', shape: 'shrub', hang: 'pomegranate', grove: [1, 3], qty: 3, skin: '#c22a24', blush: '#e2603a', leaf: ['#2c5420', '#78a03c'], bark: '#8a765c' },
  { id: 'almond', name: 'Almond Tree', plural: 'Almonds', home: 'south', tiers: [1, 2, 3], sub: [PL, FO, MT], rarity: 'common', shape: 'willowy', hang: 'almond', grove: [2, 4], qty: 5, skin: '#9aa860', blush: '#b89a64', leaf: ['#3c5a30', '#8ca860'], bark: '#54463a' },
  { id: 'apricot', name: 'Apricot Tree', plural: 'Apricots', home: 'south', tiers: [1, 2], sub: [PL, FO, MT], rarity: 'uncommon', shape: 'orchard', hang: 'round', size: 0.78, grove: [1, 4], qty: 4, skin: '#f6a63a', blush: '#e8642a', leaf: ['#2c5a24', '#74a03c'], bark: '#5c4438' },
  // --- east: mild woods and meadow
  { id: 'apple', name: 'Apple Tree', plural: 'Apples', home: 'east', tiers: [1, 2, 3], sub: [PL, FO, CO], rarity: 'common', shape: 'orchard', hang: 'round', size: 1, grove: [2, 6], qty: 4, skin: '#a8b83a', blush: '#c8141c', leaf: ['#245020', '#66943a'], bark: '#645646' },
  { id: 'plum', name: 'Plum Tree', plural: 'Plums', home: 'east', tiers: [1, 2, 3], sub: [PL, FO], rarity: 'common', shape: 'orchard', hang: 'plum', size: 0.8, grove: [1, 4], qty: 5, skin: '#4c2068', blush: '#8a2a62', leaf: ['#274c24', '#648a3c'], bark: '#4a3c36' },
  { id: 'cherry', name: 'Cherry Tree', plural: 'Cherries', home: 'east', tiers: [1, 2, 3], sub: [PL, FO, MT], rarity: 'uncommon', shape: 'orchard', hang: 'cherry', grove: [1, 3], qty: 6, skin: '#b00c1c', blush: '#e02a30', leaf: ['#2c5422', '#74983c'], bark: '#5a3028' },
  { id: 'peach', name: 'Peach Tree', plural: 'Peaches', home: 'east', tiers: [1, 2], sub: [PL, CO], rarity: 'uncommon', shape: 'willowy', hang: 'round', size: 0.95, grove: [1, 4], qty: 4, skin: '#f8b060', blush: '#e0504a', leaf: ['#30602a', '#80a848'], bark: '#604a3c' },
  { id: 'walnut', name: 'Walnut Tree', plural: 'Walnuts', home: 'east', tiers: [1, 2, 3], sub: [FO, PL, MT], rarity: 'uncommon', shape: 'grand', hang: 'round', size: 0.8, grove: [1, 2], qty: 5, skin: '#6f9a3a', blush: '#8aa648', leaf: ['#2a5624', '#80a044'], bark: '#80786a' },
  // --- north: hardy things
  { id: 'hazelnut', name: 'Hazel Tree', plural: 'Hazelnuts', home: 'north', tiers: [1, 2, 3], sub: [PL, FO, MT, CO], rarity: 'common', shape: 'shrub', hang: 'cluster', grove: [2, 5], qty: 5, skin: '#b87838', blush: '#8a4e22', leaf: ['#305a2a', '#84a44a'], bark: '#7a6650' },
  { id: 'apple', name: 'Hardy Apple Tree', plural: 'Apples', home: 'north', tiers: [1, 2], sub: [PL, FO, CO], rarity: 'uncommon', shape: 'orchard', hang: 'round', size: 0.85, grove: [1, 3], qty: 3, skin: '#8cac40', blush: '#a83a2a', leaf: ['#284e2c', '#628a4a'], bark: '#5c544a' },
  // --- west: ash and dark woods
  { id: 'chestnut', name: 'Chestnut Tree', plural: 'Chestnuts', home: 'west', tiers: [1, 2, 3], sub: [FO, PL, MT], rarity: 'common', shape: 'grand', hang: 'burr', grove: [1, 2], qty: 5, skin: '#9aa03c', blush: '#7a5a2a', leaf: ['#4a4a1c', '#a8803a'], bark: '#4c4440' },
  { id: 'plum', name: 'Black Plum Tree', plural: 'Plums', home: 'west', tiers: [1, 2, 3], sub: [PL, FO, CO], rarity: 'uncommon', shape: 'orchard', hang: 'plum', size: 0.8, grove: [1, 3], qty: 4, skin: '#241238', blush: '#4a1a4a', leaf: ['#34141c', '#742c34'], bark: '#382e30' },
  // --- the war zones: an orchard nobody tends
  { id: 'apple', name: 'Abandoned Apple Tree', plural: 'Apples', home: 'warzone', tiers: [1, 2, 3], sub: [PL, FO, CO, MT], rarity: 'uncommon', shape: 'orchard', hang: 'round', size: 0.85, grove: [3, 6], qty: 2, skin: '#a89a3a', blush: '#a0301c', leaf: ['#3c4a20', '#86843c'], bark: '#544c42' },
];

// way: on the outer starting islands, the people whose land lies beyond; their commonest fruit has spread there
export function fruitsAt(card, sub, way = null) {
  const home = card.ring === 0 ? 'isles' : card.dominant, weight = { common: 12, uncommon: 4 }, out = [];
  FRUITS.forEach((f, k) => { if (!f.sub.includes(sub)) return; if (f.home === home && f.tiers.includes(card.ring)) out.push({ k, w: weight[f.rarity] }); else if (card.ring === 0 && f.home === way && f.rarity === 'common') out.push({ k, w: 14 }); });
  return out;
}
export const fruitSeed = (k, r) => (k + 0.03 + 0.94 * r) / FRUITS.length; // the instance's seed says its kind

export const REGROW = 1200; // seconds until a picked tree bears again
export const canPick = (nd) => !!(nd?.fruit && nd.ripe && !nd.dead && !nd.scorched && !nd.alight);

// remembers picked trees, near or far. show(chunk, node): draw it with or without its fruit
export function createOrchard(show, saved) {
  const bare = new Map(); // id -> seconds left
  if (Array.isArray(saved)) for (const m of saved) if (Array.isArray(m) && typeof m[0] === 'string' && Number.isFinite(m[1]) && m[1] > 0) bare.set(m[0], Math.min(m[1], REGROW));
  const set = (chunk, nd, ripe) => {
    nd.ripe = ripe;
    for (const drops of new Set([nd.scorched ? null : nd.drops, nd.whole?.drops])) if (drops) { if (ripe) drops[nd.fruit.item] = nd.fruit.n; else delete drops[nd.fruit.item]; }
    show(chunk, nd);
  };
  return {
    pick(chunk, nd) { if (!canPick(nd)) return 0; bare.set(nd.id, REGROW); set(chunk, nd, false); return nd.fruit.n; },
    tick(dt, chunks) {
      for (const [id, left] of bare) {
        if (left > dt) { bare.set(id, left - dt); continue; }
        bare.delete(id);
        for (const c of chunks()) { const nd = (c.nodes || []).find((n) => n.id === id); if (nd && !nd.dead) { set(c, nd, true); break; } }
      }
    },
    restore(chunk) { if (bare.size) for (const nd of chunk.nodes || []) if (nd.fruit && bare.has(nd.id)) set(chunk, nd, false); },
    forget: (id) => bare.delete(id),
    export: () => [...bare].map(([id, s]) => [id, Math.round(s)]),
  };
}
