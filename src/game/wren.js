// ============================================================================
// Wren, the one person alive: where their boat lies, what they say, the swapping of goods, and the cargo list that four once signed
// ============================================================================
export const GOODS = { // what comes out of each land, as the list has it
  north: { item: 'steel_plate', from: 'the North' }, south: { item: 'glass', from: 'the South' }, west: { item: 'acid', from: 'the West' }, east: { item: 'plank', from: 'the East' },
};
export const LANDS = Object.keys(GOODS), LOAD = 12, STOCK = 16, STAY = 3; // a load for the list; how much of each they bring; days in one harbour
export const GIVE = 5, TAKE = 4; // so many of one for so many of another
export const SAYS = {
  first: 'You’re wearing my pack. No, keep it. The stitching’s bad.', stranger: 'You’re new. So was I.',
  diary: 'You read it? All of it? Then you know about the crab.', ship: 'Eleven aboard. I’ve looked in every harbour. I still look.',
  list: 'Four people signed this. Nobody’s carried it since. I have a boat.',
  north: 'He got past the moon? Good. Somebody should.', south: 'She said sorry in the end. That’s further than most get.',
  west: 'Seven doors. I’d have lost count at four.', east: 'Two places set. I had soup there once. I thought it was for me.',
  leave: 'So there’s a way off. I drew this place wrong for years. I’d like to stay and get it right.', bye: 'Go on, then. I’ll put it on the chart.',
  again: 'Wind’s fair. What have you got?', load: 'That’s a load. There’s a place out that way worth seeing. I’ve marked it.', loaded: 'That’s a load. You’ve seen all I have marked out that way.', signed: 'Four names, and two. That’ll do.',
};
const LAST = { north: 'np5', south: 'sp5', west: 'wp5', east: 'ep5' }; // the last page of each of the four

const stocked = () => Object.fromEntries(LANDS.map((k) => [k, STOCK]));
export const freshWren = (at) => ({ at, stay: STAY, met: false, list: false, said: [], given: [], stock: stocked(), name: null });
export function readWren(d, known) {
  if (!d || typeof d !== 'object' || typeof d.at !== 'string' || !known(d.at)) return null;
  const w = freshWren(d.at), only = (l, of) => of.filter((k) => Array.isArray(l) && l.includes(k)); w.met = !!d.met; w.list = !!d.list; w.said = only(d.said, Object.keys(SAYS)); w.given = only(d.given, LANDS);
  if (Number.isFinite(d.stay)) w.stay = Math.min(STAY, d.stay); for (const k of LANDS) { const n = d.stock?.[k]; if (Number.isFinite(n)) w.stock[k] = Math.max(0, Math.min(STOCK, n | 0)); }
  if (typeof d.name === 'string' && w.given.length === LANDS.length) w.name = cleanName(d.name); return w;
}
export const cleanName = (s) => String(s ?? '').replace(/[\p{Cc}\p{Cf}<>&"]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim() || 'a friend';

// time goes by. harbours: those the player knows; seen: the player is near, so they stay for now. True if the boat has moved
export function passDays(w, days, harbours, seen, rnd = Math.random) {
  w.stay -= days; if (w.stay > 0 || seen) return false;
  const to = harbours.filter((id) => id !== w.at); w.stay = STAY; w.stock = stocked(); if (!w.met || !to.length) return false;
  w.at = to[Math.floor(rnd() * to.length)]; return true;
}
// what they say when they are spoken to. s: the player's state
export function greet(w, s) {
  if (!w.met) { w.met = true; return s.goals?.did?.includes('pack') && s.bagTier > 0 ? SAYS.first : SAYS.stranger; }
  const c = s.capstones, k = LANDS.find((q) => s.codex.includes(LAST[q]) && !w.said.includes(q)) || (((c.north && c.south) || (c.west && c.east)) && !w.said.includes('leave') ? 'leave' : null);
  if (!k) return SAYS.again; w.said.push(k); return SAYS[k];
}
// swaps as often as asked, as long as there is enough of both. Returns how many times
export function swap(w, give, take, times, player) {
  if (!GOODS[give] || !GOODS[take] || give === take) return 0;
  const n = Math.min(times, Math.floor(player.countItem(GOODS[give].item) / GIVE), Math.floor(w.stock[take] / TAKE)); if (n < 1) return 0;
  player.consumeIngredients({ [GOODS[give].item]: GIVE }, n); player.addItem(GOODS[take].item, n * TAKE); w.stock[take] -= n * TAKE; return n;
}
export function deliver(w, land, player) {
  if (!w.list || !GOODS[land] || w.given.includes(land) || player.countItem(GOODS[land].item) < LOAD) return false;
  player.consumeIngredients({ [GOODS[land].item]: LOAD }); w.given.push(land); return true;
}
export function sign(w, name) { if (w.given.length < LANDS.length || w.name) return false; w.name = cleanName(name); return true; }
