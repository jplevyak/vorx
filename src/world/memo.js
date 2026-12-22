// ============================================================================
// memo: what has been worked out about the land, kept, and passed from the chunk worker to the game
// ============================================================================
// Lakes, streams, caves and outcrops are drawn from the seed alone, so either side can work them out, but it is slow. The worker comes to a
// place first, before its chunks are made, so it sends what it finds and the game need not stop to find it again
const memos = new Map();
let news = null; // in the worker: what has been found since it was last sent
class Memo extends Map {
  constructor(name) { super(); this.name = name; memos.set(name, this); }
  set(key, v) { if (news) news.push([this.name, key, v]); return super.set(key, v); }
}
export const memo = (name) => new Memo(name);
export const keepNews = () => { news = []; };
export function takeNews() { const n = news; news = []; return n; }
export function learn(list) { for (const [name, key, v] of list) memos.get(name)?.set(key, v); }
