// ============================================================================
// player state: vitals (health, stamina, mana), 27-slot inventory & crafting
// ============================================================================
import { freshOutposts, readOutposts } from '../world/outposts.js';
import { readBeds } from './beds.js';
import { readWars } from './conquest.js';
import { met, readGoals } from './goals.js';
import { readMarks } from './marks.js';
import { readWren } from './wren.js';
import { clamp } from '../engine/math.js';
import { ITEMS, RECIPES, STATIONS, WORKBENCH_RECIPES, COOKING_RECIPES, RESEARCH_TIERS, SPELLS } from './items.js';
import { SANCTUM_RECIPES } from './sanctums.js';
import { TOOLS } from './factory.js';
import { FED, MEALS, bestFood, cleanHunger, tickHunger } from './hunger.js';
import { JUICE, WET, cleanThirst, juiciest, tickThirst } from './thirst.js';
import { CARRY, KIT, booster, cleanCarry, emptyCarry, fits, remedy, room } from './carriers.js';
import { LORE_MAP } from './lore.js';
import { addResist, damageTaken } from './damage.js';
import { cleanOil } from './oils.js';
import { FULL_COAT, cleanCoat, coatResist, softWorn } from './coats.js';
import { STATUS, afflicted, cure, has, inflict, statusIcon, tickStatus, vulnOf } from './status.js';
import { AUGMENTS, MAX_RINGS, MAX_PIERCINGS, MAX_TATTOOS, augmentFitsSlot, computeAugmentBonuses } from './augments.js';
import { SKILL_DEFS, SKILL_MAP, MAX_SKILL_LVL, xpForLevel, createSkillsState, computeSkillBonuses } from './skills.js';
import { BUILD_MATERIALS, costNow } from './buildings.js';
import { getDungeonSites } from '../world/dungeons.js';
import { placeById } from '../world/places.js';

export const HOTBAR_PAGES = 8;
export const SLOTS_PER_BAR = 10;
export const SLOT_COUNT = HOTBAR_PAGES * SLOTS_PER_BAR; // 8 x 10 = 80 hotbar bindings backed by unlimited bag
export const BUILD_HOTBAR_PAGES = 8;
export const DEFAULT_BUILD_HOTBARS = [
  'foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar', 'crude_bed',
  'bed', 'workbench', 'campfire', 'hearth', 'culinary_forge', 'lantern', 'generator', 'pole', 'miner',
  'smelter', 'assembler', 'storage', 'conveyor', 'splitter', 'hub', 'faraday_wall', 'raft', 'fission',
  'turret', 'tank', 'booster', 'solar', 'drone_hub', 'stardrive', 'spire', 'alembic', 'plan_gate',
  'sanctuary', 'planar_altar', 'torch_post', 'outrigger', 'longship', 'clipper', 'foilship', 'shaving_horse', 'trip_hammer',
  'sand_kiln', 'ash_retort', 'sash_saw', 'rolling_mill', 'prism_saw', 'wire_saw',
  'living_loom', 'fission_press', 'laser_cutter', 'void_crucible', 'scrying_dish', 'scrying_mirror', 'motorbike', 'hovercar', 'strider', 'carpet', ...new Array(3 * 9 - 16).fill(null),
];

export function createPlayer() {
  // Marooned with nothing at all — only bare hands!
  const bag = { hands: 1 };
  const hotbars = new Array(SLOT_COUNT).fill(null);
  hotbars[0] = 'hands';

  const state = {
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
    mana: 100,
    maxMana: 100,
    oxygen: 100,
    maxOxygen: 100,
    exhausted: false,
    staminaDelay: 0,
    manaDelay: 0,
    actionCooldown: 0,
    selected: 0,
    hotbarPage: 0,
    spellIdx: 0,
    water: 0, // splashes left in the bucket
    bag,
    hotbars,
    buildHotbars: [...DEFAULT_BUILD_HOTBARS],
    upgrades: { tunic: false, satchel: false, amulet: false, glider: false },
    research: { t1: false, t2: false, t3: false, t4: false },
    capstones: { north: false, south: false, west: false, east: false },
    codex: [],
    goals: null, // the first hour's, in worlds begun since there were any (goals.js)
    mastery: { north: 0, south: 0, west: 0, east: 0 },
    augments: { head: null, body: null, legs: null, feet: null, socket: null, offhand: null, implant: null, relic: null, rings: [], piercings: [], tattoos: [] },
    discoveredAugs: { piercing: false, tattoo: false, implant: false, relic: false },
    discoveredEndgame: { starship: false, planar: false },
    discoveredForges: [],
    wren: null, // where they are and what has passed between you (wren.js), once a harbour has been seen
    marks: [], // on the map, by their own hand (marks.js)
    places: [], charted: [], // harbours and landmarks come upon (ids: world/places.js)
    outposts: freshOutposts(), // those of the third ring (world/outposts.js)
    cities: {}, // the capitals come upon, by people, and how far each has been taken (conquest.js)
    unlockedBuildMats: ['wood'],
    seenItems: ['hands'],
    bagTier: 0, // 0 = 2 slots, 1 = 10 slots (1 bar), 2 = 2 bars, 3 = 4 bars, 4 = 8 bars
    foodBuffs: { meal: null, drink: null, med: null },
    coat: null, // the treatment on your frond or hide armor: an item's id (coats.js)
    oil: null, // on what you strike with: { id, type, rem } (oils.js)
    fx: {}, // burning, poisoned and so on (status.js); not saved
    carry: emptyCarry(), // what is worn in the slots for food, water and medicine: { id, items, water }
    kitCd: 0,
    drip: 0, // seconds towards the next sip a flask gathers by itself
    wet: WET.start, // seconds until you are out of water
    parch: 0,
    fed: FED.start, // seconds until the last meal has worn off
    starve: 0, // seconds gone without since
    savedFood: [], // foods not to be eaten by itself
    beds: [], // the last few slept in (beds.js)
    ownedAugs: [],
    augBonuses: computeAugmentBonuses({}),
    skills: createSkillsState(),
    skillBonuses: computeSkillBonuses(null),
    presets: { tech: null, magic: null },
    attuneCd: 0,
    resonance: { techLoad: 0, magicLoad: 0, interference: 0, techEff: 1, magicEff: 1, mode: 'NEUTRAL' },
    statusMsg: '',
    statusTimer: 0,
    lootToast: '',
    lootTimer: 0,
    hitPulse: 0,
    damagePulse: 0,
    creative: false,
    god: false,
  };

  function setStatus(msg, secs = 1.6) {
    state.statusMsg = msg;
    state.statusTimer = secs;
  }

  function showLoot(msg, secs = 2.2) {
    state.lootToast = msg;
    state.lootTimer = secs;
  }

  function getSlotItem(idx) {
    const id = state.hotbars[idx];
    if (!id || !ITEMS[id]) return null;
    return { id, count: id === 'hands' ? 1 : (state.bag[id] || 0) };
  }

  function getSlotDef(idx) {
    const id = state.hotbars[idx];
    if (!id || !ITEMS[id]) return null;
    if (id !== 'hands' && (state.bag[id] || 0) <= 0) return null;
    return ITEMS[id];
  }

  function getHotbarSlots() {
    return (state.creative || state.bagTier >= 1) ? SLOTS_PER_BAR : 2;
  }

  function getHotbarPages() {
    if (state.creative || state.bagTier >= 4) return HOTBAR_PAGES;
    if (state.bagTier === 3) return 4;
    if (state.bagTier === 2) return 2;
    return 1;
  }

  function activeSlotIndex() {
    return state.hotbarPage * SLOTS_PER_BAR + state.selected;
  }

  function getSelectedDef() {
    return getSlotDef(activeSlotIndex()) || ITEMS.hands;
  }

  function selectSlot(idx) {
    const cap = getHotbarSlots();
    if (idx < 0 || idx >= cap) return;
    state.selected = idx;
    applyUpgrades();
    const def = getSlotDef(activeSlotIndex());
    if (def) setStatus(def.name, 1.2);
  }

  function setHotbarPage(p) {
    const pages = getHotbarPages();
    state.hotbarPage = ((p % pages) + pages) % pages;
    if (state.selected >= getHotbarSlots()) state.selected = 0;
    applyUpgrades();
    const def = getSlotDef(activeSlotIndex());
    setStatus(`Hotbar ${state.hotbarPage + 1}/${pages}${def ? ` · ${def.name}` : ''}`, 1.2);
  }

  function cycleHotbarPage(delta) {
    if (getHotbarPages() <= 1) return;
    setHotbarPage(state.hotbarPage + (delta > 0 ? 1 : -1));
  }

  function selectSpell(idx) {
    if (idx < 0 || idx >= SPELLS.length) return false;
    state.spellIdx = idx;
    const sp = SPELLS[state.spellIdx];
    setStatus(`${sp.icon} ${sp.name} (${sp.cost} MP)`, 1.2);
    return true;
  }

  function cycleSlot(delta) {
    selectSlot(state.selected + (delta > 0 ? 1 : -1));
  }

  function canSprint() {
    return !state.exhausted && state.stamina > 1;
  }

  function gainSkillXp(id, amount) {
    const def = SKILL_MAP[id];
    const st = state.skills[id];
    if (!def || !st || amount <= 0 || st.lvl >= MAX_SKILL_LVL) return false;
    st.xp += amount;
    let leveled = false;
    while (st.lvl < MAX_SKILL_LVL) {
      const need = xpForLevel(st.lvl);
      if (st.xp < need) break;
      st.xp -= need;
      st.lvl += 1;
      leveled = true;
    }
    if (st.lvl >= MAX_SKILL_LVL) st.xp = 0;
    if (leveled) {
      state.skillBonuses = computeSkillBonuses(state.skills);
      showLoot(`⬆ ${def.icon} ${def.name} Lv. ${st.lvl}`, 2.4);
    }
    return leveled;
  }

  function setSkillLevel(id, lvl) {
    const clamped = clamp(Math.round(lvl), 0, MAX_SKILL_LVL);
    if (id === 'all') {
      for (const d of SKILL_DEFS) { state.skills[d.id].lvl = clamped; state.skills[d.id].xp = 0; }
      state.skillBonuses = computeSkillBonuses(state.skills);
      return true;
    }
    if (!SKILL_MAP[id]) return false;
    state.skills[id].lvl = clamped;
    state.skills[id].xp = 0;
    state.skillBonuses = computeSkillBonuses(state.skills);
    return true;
  }

  function consumeJump() {
    const cost = 12 * (state.skillBonuses.jumpStaMult || 1);
    if (state.stamina < 10) return false;
    state.stamina = max0(state.stamina - cost);
    state.staminaDelay = 0.7;
    gainSkillXp('athletics', 2.0);
    if (state.stamina <= 0) state.exhausted = true;
    return true;
  }

  function consumeSwing(cost = 7, cooldown = 0.30) {
    if (state.actionCooldown > 0) return false;
    const effCost = cost > 0 ? cost * (state.skillBonuses.swingStaMult || 1) * (1 - foodFx('staSave')) : 0;
    if (effCost > 0 && state.stamina < effCost * 0.7) {
      setStatus('Exhausted', 1.0);
      return false;
    }
    if (effCost > 0) {
      state.stamina = max0(state.stamina - effCost);
      state.staminaDelay = 0.6;
    }
    state.actionCooldown = cooldown;
    state.hitPulse = 1.0;
    if (state.stamina <= 0) state.exhausted = true;
    return true;
  }

  function discoverAugSlot(slotType) {
    if (!(slotType in state.discoveredAugs) || state.discoveredAugs[slotType]) return false;
    state.discoveredAugs[slotType] = true;
    const lbl = slotType === 'piercing' ? '💎 Piercing (1–10)' : slotType === 'tattoo' ? '🖋 Body Tattoo (1–10)' : slotType === 'implant' ? '🧬 Implant / Blessing' : '🏺 Carried Relic';
    showLoot(`✨ New Equipment Slot Unlocked: ${lbl}`, 3.0);
    return true;
  }

  function isBuildMatUnlocked(matId) {
    if (state.creative || matId === 'wood') return true;
    return state.unlockedBuildMats.includes(matId);
  }

  function hasSeenAll(cost) {
    if (state.creative) return true;
    if (!cost) return true;
    for (const id of Object.keys(cost)) {
      if (!state.seenItems.includes(id)) return false;
    }
    return true;
  }

  function unlockBuildMatForItem(id, silent = false) {
    for (let i = 0; i < BUILD_MATERIALS.length; i++) {
      const m = BUILD_MATERIALS[i];
      if (m.unlockItem === id && !state.unlockedBuildMats.includes(m.id)) {
        state.unlockedBuildMats.push(m.id);
        if (!silent) showLoot(`🧱 New Building Material Unlocked: ${m.icon} ${m.name} (${m.hp} HP)!`, 3.0);
      }
    }
  }

  function addItem(id, count = 1) {
    const def = ITEMS[id];
    if (!def || count <= 0) return count;
    const prev = state.bag[id] || 0;
    state.bag[id] = prev + count;
    if (!state.seenItems.includes(id)) state.seenItems.push(id);
    // Discover hidden augment slots & building materials when acquiring related resources
    if (id === 'photonic_paste') discoverAugSlot('piercing');
    if (id === 'moth_wing' || id === 'slag_lens') discoverAugSlot('tattoo');
    if (id === 'spirit_dew' || id === 'root_heart' || id === 'mech_frame') discoverAugSlot('implant');
    if (id === 'void_salt' || id === 'static_quartz' || id === 'relay_pin') discoverAugSlot('relic');
    unlockBuildMatForItem(id, false);
    if (def.carrier && !state.carry[def.carrier]) wear(id);
    // Incremental Bag Tier achievement unlocks (2 slots -> 10 slots -> 2 bars -> 4 bars -> 8 bars)
    if (def.bagTier && def.bagTier > state.bagTier) {
      state.bagTier = def.bagTier;
      const msg =
        def.bagTier === 1 ? '🎒 Crude Frond Bag Crafted — All 10 Hotkey Slots (1–0) Unlocked!' :
        def.bagTier === 2 ? '🎒 Woven Hide Pack Crafted — 2 Hotkey Bars Unlocked!' :
        def.bagTier === 3 ? "🎒 Explorer's Satchel Crafted — 4 Hotkey Bars Unlocked!" :
        '🎒 Grandmaster Pack Crafted — All 8 Hotkey Bars Unlocked!';
      showLoot(msg, 3.4);
    }
    // Auto-pin newly acquired usable gear/consumables onto an empty slot on the active hotbar if not pinned anywhere
    if (prev === 0 && (def.kind === 'tool' || def.kind === 'mana' || def.kind === 'build' || def.kind === 'food' || def.kind === 'oil' || def.kind === 'coat' || def.kind === 'boat')) {
      if (!state.hotbars.includes(id)) {
        const base = state.hotbarPage * SLOTS_PER_BAR;
        const cap = getHotbarSlots();
        for (let i = 0; i < cap; i++) {
          if (!state.hotbars[base + i]) { state.hotbars[base + i] = id; break; }
        }
      }
    }
    return 0;
  }

  function countItem(id) {
    if (id === 'hands') return 1;
    return state.bag[id] || 0;
  }

  // the hardest-hitting carried, by its own damage or by `worth` (what it would do to the creature aimed at)
  function findBestAmmo(ammoType, worth = (a) => a.ammoDmg || 0) {
    let best = null;
    for (const [id, qty] of Object.entries(state.bag)) {
      if (!qty || qty <= 0) continue;
      const def = ITEMS[id];
      if (!def || (def.kind !== 'ammo' && def.kind !== 'mat') || def.ammoType !== ammoType) continue;
      if (!best || worth(def) > worth(best)) best = def;
    }
    if (!best && (state.creative || state.god)) {
      const fallback = ammoType === 'stone' ? 'stone' : ammoType === 'arrow' ? 'flint_arrow' : ammoType === 'bolt' ? 'copper_bolt' : ammoType === 'slug' ? 'iron_slug' : 'energy_cell';
      return ITEMS[fallback] || null;
    }
    return best;
  }

  function countAmmoType(ammoType) {
    let total = 0;
    for (const [id, qty] of Object.entries(state.bag)) {
      if (!qty || qty <= 0) continue;
      const def = ITEMS[id];
      if (def && (def.kind === 'ammo' || def.kind === 'mat') && def.ammoType === ammoType) total += qty;
    }
    return total;
  }

  function hasIngredients(cost, mult = 1) {
    if (state.creative) return true;
    for (const [id, need] of Object.entries(cost)) {
      if (countItem(id) < need * mult) return false;
    }
    return true;
  }

  function consumeIngredients(cost, mult = 1) {
    if (state.creative) return true;
    if (!hasIngredients(cost, mult)) return false;
    for (const [id, need] of Object.entries(cost)) {
      const next = (state.bag[id] || 0) - need * mult;
      if (next <= 0) delete state.bag[id];
      else state.bag[id] = next;
    }
    return true;
  }

  let stationsHere = () => new Set(['hand']);
  const atStation = (r) => state.creative || (stationsHere().has(r.at || 'hand') && (!r.tool || countItem(r.tool) > 0));

  function craft(recipeId, times = 1) {
    const r = RECIPES.find((x) => x.id === recipeId);
    const n = Math.max(1, times | 0);
    if (!r || !hasIngredients(r.cost, n)) return false;
    if (!atStation(r)) {
      setStatus(r.tool && !countItem(r.tool) ? `Needs a ${ITEMS[r.tool].name} in your pack` : `Needs a ${STATIONS[r.at].name} close by${r.at === 'fire' ? ', alight' : ''}`, 1.8);
      return false;
    }
    const def = ITEMS[r.out];
    consumeIngredients(r.cost, n);
    let bonus = 0;
    const bc = state.skillBonuses.craftBonusChance || 0;
    if (bc > 0 && def.kind === 'mat') {
      for (let i = 0; i < n; i++) if (Math.random() < bc) bonus += 1;
    }
    const total = r.count * n + bonus;
    addItem(r.out, total); if (r.at === 'fire' && MEALS[r.out]) met(state.goals, 'cook');
    gainSkillXp('industry', 6 * n);
    showLoot(`Crafted ${def.icon} ${def.name}${total > 1 ? ` ×${total}` : ''}${bonus ? ` (+${bonus} skill)` : ''}`);
    return true;
  }

  function bindHotbar(idx, itemId) {
    if (idx < 0 || idx >= SLOT_COUNT) return;
    state.hotbars[idx] = itemId && ITEMS[itemId] ? itemId : null;
  }

  function bindBuildHotbar(idx, pieceId) {
    if (idx < 0 || idx >= BUILD_HOTBAR_PAGES * 9) return;
    state.buildHotbars[idx] = pieceId || null;
  }

  function swapBuildHotbars(a, b) {
    const n = BUILD_HOTBAR_PAGES * 9;
    if (a === b || a < 0 || b < 0 || a >= n || b >= n) return;
    const tmp = state.buildHotbars[a];
    state.buildHotbars[a] = state.buildHotbars[b];
    state.buildHotbars[b] = tmp;
  }

  function resetBuildHotbars() {
    for (let i = 0; i < DEFAULT_BUILD_HOTBARS.length; i++) state.buildHotbars[i] = DEFAULT_BUILD_HOTBARS[i];
  }

  function swapSlots(a, b) {
    if (a === b || a < 0 || b < 0 || a >= SLOT_COUNT || b >= SLOT_COUNT) return;
    const tmp = state.hotbars[a];
    state.hotbars[a] = state.hotbars[b];
    state.hotbars[b] = tmp;
  }

  function useItem(id) {
    if (state.actionCooldown > 0) return false;
    const def = ITEMS[id];
    if (!def) return false;
    if (id !== 'hands' && (state.bag[id] || 0) <= 0) return false;

    if (def.kind === 'mana') {
      if (state.mana < 15) {
        setStatus('Not enough Mana', 1.2);
        return false;
      }
      state.mana = max0(state.mana - 15);
      state.manaDelay = 1.0;
      state.actionCooldown = 0.35;
      state.hitPulse = 1.0;
      setStatus('Mana Pulse', 0.9);
      return true;
    }

    if (def.kind === 'food') {
      eat(def);
      state.actionCooldown = 0.4;
      return true;
    }

    if (def.kind === 'coat') {
      const n = softWorn(state.augments);
      if (!n || state.coat === id) { setStatus(n ? `Your armor already has ${def.name} on it` : 'Only frond or hide armor takes this. Put some on first, under Gear', 2.4); return false; }
      takeOne(state.bag, id);
      state.coat = id; applyUpgrades();
      state.actionCooldown = 0.4;
      setStatus(`${def.icon} ${def.name} on your armor${n < FULL_COAT ? ` · all its good needs ${FULL_COAT} pieces, you wear ${n}` : ''}`, 2.4);
      return true;
    }

    if (def.kind === 'oil') {
      takeOne(state.bag, id);
      state.oil = { id, type: def.oil, rem: def.oilDur };
      state.actionCooldown = 0.4;
      setStatus(`${def.icon} ${def.name} on your weapon (${Math.round(def.oilDur / 60)}m)`, 1.8);
      return true;
    }

    return consumeSwing(def.staCost ?? 7, def.atkSpeed ?? 0.30);
  }

  function useSlot(idx = activeSlotIndex()) {
    const id = state.hotbars[idx];
    return id ? useItem(id) : false;
  }

  function deleteItem(id) {
    if (!id || id === 'hands' || !(state.bag[id] > 0)) return false;
    const def = ITEMS[id];
    const cnt = state.bag[id];
    delete state.bag[id];
    setStatus(`🗑 Discarded ${cnt} ${def ? def.name : id}`, 1.5);
    return true;
  }

  function clearBag(all = false) {
    const keep = new Set(['hands']);
    if (!all) {
      const base = state.hotbarPage * 9;
      for (let i = 0; i < 9; i++) {
        const id = state.hotbars[base + i];
        if (id) keep.add(id);
      }
    }
    for (const k of Object.keys(state.bag)) {
      if (!keep.has(k)) delete state.bag[k];
    }
    if (all) {
      state.hotbars.fill(null);
      state.hotbars[0] = 'hands';
    }
  }

  // ---- what is worn in the slots for food, water and medicine (carriers.js)
  const takeOne = (from, id) => { if (!(from[id] > 1)) delete from[id]; else from[id]--; };
  // put on a carrier from the pack. What the old one held moves over, or back into the pack where it does not fit
  function wear(id) {
    const def = ITEMS[id], k = def?.carrier; if (!k || !(state.bag[id] > 0)) return false;
    const old = state.carry[k]; takeOne(state.bag, id);
    state.carry[k] = { id, items: {}, ...(def.sips ? { water: Math.min(def.sips, old?.water || 0) } : {}) };
    if (old) { state.bag[old.id] = (state.bag[old.id] || 0) + 1; for (const it in old.items) { state.bag[it] = (state.bag[it] || 0) + old.items[it]; stow(it, old.items[it]); } }
    setStatus(`${def.icon} ${def.name} worn. Fill it under Gear`, 2.4);
    return true;
  }
  function takeOff(k) {
    const w = state.carry[k]; if (!w) return false;
    for (const it in w.items) state.bag[it] = (state.bag[it] || 0) + w.items[it];
    state.bag[w.id] = (state.bag[w.id] || 0) + 1; state.carry[k] = null;
    return true;
  }
  // from the pack into the carrier it belongs in, as many as fit; returns how many
  function stow(id, most = Infinity) {
    const def = ITEMS[id], k = Object.keys(state.carry).find((c) => state.carry[c] && fits(def, ITEMS[state.carry[c].id])); if (!k) return 0;
    const w = state.carry[k], n = Math.min(most, state.bag[id] || 0, room(w, id)); if (!(n > 0)) return 0;
    w.items[id] = (w.items[id] || 0) + n; state.bag[id] -= n; if (!(state.bag[id] > 0)) delete state.bag[id];
    return n;
  }
  function unstow(k, id) {
    const w = state.carry[k]; if (!w?.items[id]) return false;
    state.bag[id] = (state.bag[id] || 0) + w.items[id]; delete w.items[id];
    return true;
  }
  // top up what a carrier has in it already, then the kinds there is still room for, best first
  function fillCarrier(k) {
    const w = state.carry[k]; if (!w) return 0;
    const worth = (id) => (w.items[id] ? 1e6 : 0) + (ITEMS[id].buffDur || 0) * 10 + (MEALS[id] || 0) + (ITEMS[id].healHp || 0) + (ITEMS[id].healMp || 0);
    let n = 0;
    for (const id of Object.keys(state.bag).filter((i) => fits(ITEMS[i], ITEMS[w.id]) && !state.savedFood.includes(i)).sort((a, b) => worth(b) - worth(a))) n += stow(id);
    return n;
  }
  // at the water's edge: drink, and fill the flask
  function drinkFresh() {
    const w = state.carry.drink, cap = w ? ITEMS[w.id].sips : 0, had = state.wet, fill = w && w.water < cap; met(state.goals, 'drink');
    if (had > WET.full - 5 && !fill) { setStatus('💧 You are not thirsty', 1.2); return false; }
    state.wet = Math.min(WET.full, had + WET.gulp); state.parch = 0; state.exhausted = false;
    if (fill) w.water = cap;
    setStatus(fill ? `💧 Fresh water. ${ITEMS[w.id].name} filled` : '💧 Fresh water', 1.6);
    return true;
  }

  function eat(def, from = state.bag) {
    const id = def.id;
    takeOne(from, id);
    if (def.buffSlot && def.buff) {
      const now = state.foodBuffs[def.buffSlot], rank = (m) => MEALS[m] || 0;
      if (!now || rank(now.id) <= rank(id)) { // a snack does not undo a feast
        state.foodBuffs[def.buffSlot] = { id, rem: def.buffDur || 180, dur: def.buffDur || 180, buff: { ...def.buff } };
        applyUpgrades();
      }
    }
    if (def.healHp) state.health = clamp(state.health + def.healHp, 0, state.maxHealth);
    if (def.healSta) state.stamina = clamp(state.stamina + def.healSta, 0, state.maxStamina);
    if (def.healMp) state.mana = clamp(state.mana + def.healMp, 0, state.maxMana);
    if (MEALS[id]) state.fed = Math.min(FED.most, state.fed + MEALS[id]);
    if (JUICE[id]) { state.wet = Math.min(WET.full, state.wet + JUICE[id]); state.parch = 0; }
    state.exhausted = false;
    const cured = cure(state, def.cures); if (cured.length) { setStatus(`${def.icon} ${def.name}: no longer ${cured.map((c) => STATUS[c].label.toLowerCase()).join(' or ')}`, 1.8); return; }
    setStatus(def.buffSlot ? `${def.icon} ${def.buffSlot === 'meal' ? 'Ate' : def.buffSlot === 'drink' ? 'Drank' : 'Used'} ${def.name} (${Math.round((def.buffDur || 180) / 60)}m buff!)` : MEALS[id] ? `${def.icon} Ate ${def.name}` : `Used ${def.name}`, 1.8);
  }

  function hunger(dt, working) {
    const turn = tickHunger(state, dt, working), w = state.carry.food;
    if (w && ITEMS[w.id].boost && !state.foodBuffs.meal) { // a good bag keeps a meal's bonus going, as soon as there is room for another
      const id = booster(w, 'meal', state.savedFood); if (id && state.fed + MEALS[id] <= FED.most) { eat(ITEMS[id], w.items); return; }
    }
    if (state.fed > FED.low) return;
    const own = w && bestFood(w.items, state.savedFood, ITEMS);
    if (own) { eat(ITEMS[own], w.items); if (!Object.keys(w.items).length) showLoot(`${ITEMS[w.id].icon} That was the last in your ${ITEMS[w.id].name}`, 3); return; }
    const id = bestFood(state.bag, state.savedFood, ITEMS);
    if (id) eat(ITEMS[id]);
    else if (turn) {
      const put = Object.keys(MEALS).some((m) => state.bag[m] > 0) ? ' Only food you have put by is left.' : '';
      showLoot(turn === 'hungry' ? `🍽 You are getting hungry, and have nothing to eat.${put}` : `🍽 You are starving! Wounds no longer heal.${put}`, 4);
    }
  }

  function thirst(dt, working, heat, k) {
    const w = state.carry.drink, bag = w && ITEMS[w.id];
    if (bag?.drip && w.water < bag.sips && (state.drip += dt) > bag.drip) { state.drip = 0; w.water++; }
    const turn = tickThirst(state, dt * k, working, heat);
    if (bag?.boost && !state.foodBuffs.drink) { const id = booster(w, 'drink'); if (id) { eat(ITEMS[id], w.items); return; } }
    if (state.wet > WET.low) return;
    if (w?.water > 0) {
      w.water--; state.wet += WET.sip; state.parch = 0;
      setStatus(`${bag.icon} Drank from your ${bag.name} (${w.water} left)`, 1.8);
      if (!w.water) showLoot(`${bag.icon} Your ${bag.name} is empty. Fill it at a stream, pool or lake`, 3.5);
      return;
    }
    const own = w && Object.keys(w.items)[0], id = own ? null : juiciest(state.bag, state.savedFood, MEALS);
    if (own) eat(ITEMS[own], w.items);
    else if (id) eat(ITEMS[id]);
    else if (turn) showLoot(turn === 'thirsty' ? '💧 You are getting thirsty. Look for fresh water, or a coconut' : '💧 You are parched! Wounds no longer heal. The sea is too salty to drink', 4);
  }

  // the medicine kit: what is needed, when it is needed
  function tend(dt) {
    state.kitCd = max0(state.kitCd - dt);
    const w = state.carry.kit; if (!w || state.kitCd > 0 || state.health <= 0) return;
    const bag = ITEMS[w.id], hurt = state.maxHealth - state.health;
    let id = bag.boost && state.damagePulse > 0 && state.health < state.maxHealth * KIT.boost && !state.foodBuffs.med ? booster(w, 'med') : null;
    if (!id && state.health < state.maxHealth * KIT.health) id = remedy(w, 'healHp', hurt);
    if (!id && bag.boost && state.mana < state.maxMana * KIT.mana) id = remedy(w, 'healMp', state.maxMana - state.mana);
    if (!id && afflicted(state).some((s) => state.fx[s].pool > KIT.wound)) id = Object.keys(w.items).find((i) => ITEMS[i].cures?.some((s) => has(state, s) && state.fx[s].pool > KIT.wound));
    if (!id) return;
    eat(ITEMS[id], w.items); state.kitCd = KIT.every;
    if (!Object.keys(w.items).length) showLoot(`${bag.icon} Your ${bag.name} is empty`, 3);
  }

  function toggleSaved(id) {
    if (!MEALS[id]) return;
    const i = state.savedFood.indexOf(id);
    if (i < 0) state.savedFood.push(id); else state.savedFood.splice(i, 1);
    setStatus(i < 0 ? `🔒 ${ITEMS[id].name} put by: you will not eat it by yourself` : `${ITEMS[id].icon} ${ITEMS[id].name} can be eaten when you get hungry`, 2.2);
  }

  function tick(dt, { sprinting, swimmingFast, moving, inWater, heat = 0, thirstK = 1 }) {
    if (state.actionCooldown > 0) state.actionCooldown = max0(state.actionCooldown - dt);
    if (state.hitPulse > 0) state.hitPulse = max0(state.hitPulse - dt * 5.5);
    if (state.damagePulse > 0) state.damagePulse = max0(state.damagePulse - dt * 2.4);
    if (state.attuneCd > 0) state.attuneCd = max0(state.attuneCd - dt);
    if (state.statusTimer > 0) {
      state.statusTimer = max0(state.statusTimer - dt);
      if (state.statusTimer === 0) state.statusMsg = '';
    }
    if (state.lootTimer > 0) {
      state.lootTimer = max0(state.lootTimer - dt);
      if (state.lootTimer === 0) state.lootToast = '';
    }
    let buffExpired = false;
    for (const k of ['meal', 'drink', 'med']) {
      const fb = state.foodBuffs[k];
      if (fb) {
        fb.rem = max0(fb.rem - dt);
        if (fb.rem <= 0) { state.foodBuffs[k] = null; buffExpired = true; }
      }
    }
    if (state.oil && (state.oil.rem -= dt) <= 0) { setStatus(`${ITEMS[state.oil.id].name} has worn off`, 1.8); state.oil = null; }
    if (buffExpired) applyUpgrades();
    const fStaMult = 1 + foodFx('staRegenMult');
    const fMpMult = 1 + foodFx('mpRegenMult');
    const fHpRegen = foodFx('hpRegen');

    if (state.god) {
      state.health = state.maxHealth;
      state.stamina = state.maxStamina;
      state.mana = state.maxMana;
      state.oxygen = state.maxOxygen;
      state.exhausted = false;
      state.fx = {};
      return;
    }
    const sore = tickStatus(state, dt);
    if (sore > 0) { state.health = max0(state.health - sore); state.damagePulse = Math.max(state.damagePulse, 0.3); }

    const draining = (sprinting || swimmingFast) && moving;
    if (!state.creative) { hunger(dt, draining); thirst(dt, draining, heat, thirstK); }
    tend(dt);
    const starving = (state.fed <= 0 || state.wet <= 0) && !state.creative; // or parched
    if (draining && canSprint()) {
      const sMult = (state.skillBonuses.staDrainMult || 1) * (1 - foodFx('staSave'));
      state.stamina = max0(state.stamina - (inWater ? 14 : 18) * sMult * dt);
      state.staminaDelay = 0.75;
      if (state.stamina <= 0) state.exhausted = true;
    } else if (state.staminaDelay > 0) {
      state.staminaDelay = max0(state.staminaDelay - dt);
    } else {
      const rate = (inWater ? 12 : moving ? 16 : 24) * (state.upgrades.satchel ? 1.35 : 1) * fStaMult * (starving ? 0.5 : 1);
      state.stamina = clamp(state.stamina + rate * dt, 0, state.maxStamina);
      if (state.exhausted && state.stamina >= 25) state.exhausted = false;
    }

    if (state.manaDelay > 0) {
      state.manaDelay = max0(state.manaDelay - dt);
    } else {
      const mRate = ((state.upgrades.amulet ? 9 : 6) + (state.augBonuses.mpRegen || 0)) * fMpMult;
      state.mana = clamp(state.mana + mRate * dt, 0, state.maxMana);
    }

    if (inWater) {
      const o2Mult = (state.skillBonuses.o2DrainMult || 1) * (1 - foodFx('o2Save')) * (1 - (state.augBonuses.o2Save || 0));
      state.oxygen = max0(state.oxygen - 4.2 * o2Mult * dt);
      if (state.oxygen <= 0) {
        state.health = max0(state.health - 9 * dt);
        state.damagePulse = Math.max(state.damagePulse, 0.45);
      }
    } else {
      state.oxygen = clamp(state.oxygen + 38 * dt, 0, state.maxOxygen);
    }

    const hpRate = (state.stamina > 50 && state.oxygen > 10 && !starving ? 1.2 : 0) + (state.augBonuses.hpRegen || 0) + fHpRegen;
    if (state.health > 0 && state.health < state.maxHealth && hpRate > 0 && !has(state, 'poison')) { // no wound heals by itself while you are poisoned
      state.health = clamp(state.health + hpRate * dt, 0, state.maxHealth);
    }
  }

  // type: one of DMG_TYPES, or none for what no resistance helps with; reason: what to say, or a function of the health lost
  function takeDamage(amount, reason = '', type = '') {
    if (state.god || amount <= 0) return false;
    const effAmt = damageTaken(amount, type, state.augBonuses) * vulnOf(state);
    const began = inflict(state, type, effAmt);
    if (began === 'shock') { state.stamina = max0(state.stamina - 12); state.staminaDelay = 0.75; }
    state.health = max0(state.health - effAmt);
    state.damagePulse = 1.0;
    if (reason) setStatus((typeof reason === 'function' ? reason(Math.max(1, Math.round(effAmt))) : reason) + (began ? ` · ${statusIcon(began)} ${STATUS[began].label}!` : ''), 1.4);
    return state.health <= 0;
  }

  function hasGlider() {
    return Boolean(state.upgrades.glider || state.research.t3);
  }

  function getActiveSpell() {
    return SPELLS[state.spellIdx % SPELLS.length];
  }

  function cycleSpell() {
    state.spellIdx = (state.spellIdx + 1) % SPELLS.length;
    const sp = getActiveSpell();
    setStatus(`Spell: ${sp.icon} ${sp.name}`, 1.4);
  }

  const foodFx = (k) => (state.foodBuffs.meal?.buff?.[k] || 0) + (state.foodBuffs.drink?.buff?.[k] || 0) + (state.foodBuffs.med?.buff?.[k] || 0); // what the meal, the drink and the medicine add together

  function applyUpgrades(announceSynergy = false) {
    const prevSyn = new Set(state.augBonuses?.synergies || []);
    const twoHanded = Boolean(getSelectedDef()?.twoHanded);
    state.augBonuses = computeAugmentBonuses(state.augments, { twoHanded });
    const b = state.augBonuses;
    b.toolMult += foodFx('toolMult'); b.dmgReduce = Math.min(0.65, b.dmgReduce + foodFx('dmgReduce'));
    addResist(b.resist, coatResist(ITEMS[state.coat], state.augments));
    for (const fb of Object.values(state.foodBuffs)) if (fb?.buff?.resist) addResist(b.resist, fb.buff.resist);
    if (announceSynergy && b.synergies.length) {
      for (const sy of b.synergies) {
        if (!prevSyn.has(sy)) showLoot(`✨ Synergy Activated: ${sy}`, 3.0);
      }
    }
    const rBonus = state.research.t4 ? 30 : 0;
    const fHp = foodFx('maxHp');
    const fSta = foodFx('maxSta');
    const fMp = foodFx('maxMp');
    state.maxHealth = (state.upgrades.tunic ? 150 : 100) + rBonus + (b.maxHp || 0) + fHp;
    state.maxStamina = (state.upgrades.satchel ? 150 : 100) + rBonus + (b.maxSta || 0) + fSta;
    state.maxMana = (state.upgrades.amulet ? 160 : 100) + rBonus + (b.maxMp || 0) + fMp;
    state.health = Math.min(state.health, state.maxHealth);
    state.stamina = Math.min(state.stamina, state.maxStamina);
    state.mana = Math.min(state.mana, state.maxMana);
  }

  function isAugSlotDiscovered(slotType) {
    if (slotType !== 'piercing' && slotType !== 'tattoo' && slotType !== 'implant' && slotType !== 'relic') return true;
    if (state.creative || state.discoveredAugs[slotType]) return true;
    if (slotType === 'piercing' && state.augments.piercings.length > 0) return true;
    if (slotType === 'tattoo' && state.augments.tattoos.length > 0) return true;
    if (slotType === 'implant' && state.augments.implant) return true;
    if (slotType === 'relic' && state.augments.relic) return true;
    return state.ownedAugs.some((id) => AUGMENTS[id]?.slot === slotType);
  }

  function craftAugment(augId) {
    const a = AUGMENTS[augId];
    if (!a) return false;
    if (a.slot !== 'ring' && a.slot !== 'piercing' && a.slot !== 'tattoo' && state.ownedAugs.includes(augId)) {
      setStatus('Augment already owned', 1.2);
      return false;
    }
    const cost = costNow(a, { countItem, hasIngredients });
    if (!hasIngredients(cost)) {
      setStatus('Not enough materials', 1.2);
      return false;
    }
    if (!consumeIngredients(cost)) return false;
    if (!state.ownedAugs.includes(augId)) state.ownedAugs.push(augId);
    if (a.slot === 'piercing' || a.slot === 'tattoo' || a.slot === 'implant' || a.slot === 'relic') discoverAugSlot(a.slot);
    if (a.slot === 'ring') {
      if (state.augments.rings.length < MAX_RINGS) state.augments.rings.push(augId);
      else state.augments.rings[MAX_RINGS - 1] = augId;
    } else if (a.slot === 'piercing') {
      if (state.augments.piercings.length < MAX_PIERCINGS) state.augments.piercings.push(augId);
      else state.augments.piercings[MAX_PIERCINGS - 1] = augId;
    } else if (a.slot === 'tattoo') {
      if (state.augments.tattoos.length < MAX_TATTOOS) state.augments.tattoos.push(augId);
      else state.augments.tattoos[MAX_TATTOOS - 1] = augId;
    } else {
      state.augments[a.slot] = augId;
    }
    applyUpgrades(true);
    if (!state.lootTimer) showLoot(`Crafted & Equipped ${a.icon} ${a.name}`, 2.4);
    return true;
  }

  function equipAugment(slotId, augId) {
    // Support ring0..ring9, piercing0..piercing9, tattoo0..tattoo9, and single slots
    const ringM = /^ring(\d+)$/.exec(slotId);
    const prcM = /^piercing(\d+)$/.exec(slotId);
    const tatM = /^tattoo(\d+)$/.exec(slotId);
    if (slotId === 'ring' || slotId === 'rings' || ringM) {
      const idx = ringM ? Number(ringM[1]) : -1;
      if (!augId) {
        if (idx >= 0 && idx < state.augments.rings.length) state.augments.rings.splice(idx, 1);
        else state.augments.rings.pop();
        applyUpgrades();
        return true;
      }
      const a = AUGMENTS[augId];
      if (!a || a.slot !== 'ring') return false;
      if (!state.ownedAugs.includes(augId)) state.ownedAugs.push(augId);
      if (idx >= 0 && idx < state.augments.rings.length) state.augments.rings[idx] = augId;
      else if (state.augments.rings.length < MAX_RINGS) state.augments.rings.push(augId);
      else return false;
      applyUpgrades(true);
      return true;
    }
    if (slotId === 'piercing' || slotId === 'piercings' || prcM) {
      const idx = prcM ? Number(prcM[1]) : -1;
      if (!augId) {
        if (idx >= 0 && idx < state.augments.piercings.length) state.augments.piercings.splice(idx, 1);
        else state.augments.piercings.pop();
        applyUpgrades();
        return true;
      }
      const a = AUGMENTS[augId];
      if (!a || a.slot !== 'piercing') return false;
      discoverAugSlot('piercing');
      if (!state.ownedAugs.includes(augId)) state.ownedAugs.push(augId);
      if (idx >= 0 && idx < state.augments.piercings.length) state.augments.piercings[idx] = augId;
      else if (state.augments.piercings.length < MAX_PIERCINGS) state.augments.piercings.push(augId);
      else return false;
      applyUpgrades(true);
      return true;
    }
    if (slotId === 'tattoo' || slotId === 'tattoos' || tatM) {
      const idx = tatM ? Number(tatM[1]) : -1;
      if (!augId) {
        if (idx >= 0 && idx < state.augments.tattoos.length) state.augments.tattoos.splice(idx, 1);
        else state.augments.tattoos.pop();
        applyUpgrades();
        return true;
      }
      const a = AUGMENTS[augId];
      if (!a || a.slot !== 'tattoo') return false;
      discoverAugSlot('tattoo');
      if (!state.ownedAugs.includes(augId)) state.ownedAugs.push(augId);
      if (idx >= 0 && idx < state.augments.tattoos.length) state.augments.tattoos[idx] = augId;
      else if (state.augments.tattoos.length < MAX_TATTOOS) state.augments.tattoos.push(augId);
      else return false;
      applyUpgrades(true);
      return true;
    }
    if (!(slotId in state.augments)) return false;
    if (!augId) {
      state.augments[slotId] = null;
      applyUpgrades();
      return true;
    }
    const a = AUGMENTS[augId];
    if (!a || !augmentFitsSlot(a, slotId)) return false;
    if (a.slot === 'implant' || a.slot === 'relic') discoverAugSlot(a.slot);
    if (!state.ownedAugs.includes(augId)) state.ownedAugs.push(augId);
    state.augments[slotId] = augId;
    applyUpgrades(true);
    return true;
  }

  function completeResearch(tierId) {
    const t = RESEARCH_TIERS.find((r) => r.id === tierId);
    if (!t || state.research[tierId]) return false;
    if (!hasIngredients(t.cost)) {
      setStatus('Not enough materials', 1.2);
      return false;
    }
    if (!consumeIngredients(t.cost)) return false;
    state.research[tierId] = true;
    applyUpgrades();
    if (tierId === 't4') {
      state.health = state.maxHealth;
      state.stamina = state.maxStamina;
      state.mana = state.maxMana;
    }
    showLoot(`Unlocked ${t.icon} ${t.name}!`, 2.8);
    return true;
  }

  function cookMeal(recipeId, stationTier = 1) {
    const rec = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!rec || rec.tier > stationTier) return false;
    if (!hasIngredients(rec.cost)) {
      setStatus('Not enough ingredients', 1.2);
      return false;
    }
    if (!consumeIngredients(rec.cost)) return false;
    addItem(rec.out, rec.count); met(state.goals, 'cook');
    const out = ITEMS[rec.out];
    showLoot(`🍳 Cooked +${rec.count} ${out.icon} ${out.name}`, 2.2);
    return true;
  }

  function craftAtSanctum(recipeId, civ, ring) {
    const r = SANCTUM_RECIPES.find((x) => x.id === recipeId && x.civ === civ && x.ring <= ring);
    if (!r) return false;
    if (!hasIngredients(r.cost)) { setStatus('Missing ingredients', 1.4); return false; }
    consumeIngredients(r.cost);
    addItem(r.out, r.count);
    gainSkillXp(ITEMS[r.out]?.axis === 'magic' ? 'arcane' : 'industry', 18);
    showLoot(`🏛 Forged ${r.count > 1 ? `${r.count}× ` : ''}${ITEMS[r.out].icon} ${ITEMS[r.out].name}`);
    computeResonance();
    return true;
  }

  function discoverForge(site) {
    if (!site || !site.siteId) return false;
    if (state.discoveredForges.some((f) => f.siteId === site.siteId)) return false;
    state.discoveredForges.push({
      siteId: site.siteId, sanctumId: site.sanctumId, civ: site.civ, ring: site.ring,
      name: site.name, icon: site.icon, x: site.x, z: site.z,
    });
    showLoot(`🏛 Discovered ${site.icon} ${site.name} (${site.civ.toUpperCase()} Ring ${site.ring}) — pinned on [M] Map!`, 3.6);
    return true;
  }

  // seen through a glass: on the map, but no harbour to sail to until you have been there
  function chartPlace(p) { if (state.places.includes(p.id) || state.charted.includes(p.id)) return false; state.charted.push(p.id); return true; }
  function discoverPlace(p) {
    if (state.places.includes(p.id)) return false;
    state.places.push(p.id);
    showLoot(p.type === 'harbor' ? `⚓ ${p.name}: ring its bell to sail between the harbours you know` : p.type === 'isles' ? `🏝 ${p.name}, on your map` : `🗿 ${p.name}, on your map`, 3.6);
    return true;
  }

  function craftWorkbench(recipeId) {
    const rec = WORKBENCH_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    if (rec.upgrade && state.upgrades[rec.upgrade]) {
      setStatus('Already equipped', 1.2);
      return false;
    }
    if (!hasIngredients(rec.cost)) {
      setStatus('Not enough materials', 1.2);
      return false;
    }
    if (!consumeIngredients(rec.cost)) return false;
    if (rec.upgrade) {
      state.upgrades[rec.upgrade] = true;
      applyUpgrades();
      if (rec.upgrade === 'tunic') state.health = state.maxHealth;
      if (rec.upgrade === 'satchel') state.stamina = state.maxStamina;
      if (rec.upgrade === 'amulet') state.mana = state.maxMana;
      showLoot(`Equipped ${rec.icon} ${rec.name}`);
      return true;
    }
    const left = addItem(rec.out, rec.count || 1);
    const def = ITEMS[rec.out];
    if (left > 0) showLoot(`Inventory full — ${def.name} partially lost`);
    else showLoot(`Forged ${def.icon} ${def.name}`);
    return true;
  }

  function discoverEndgame(path) {
    if (!(path in state.discoveredEndgame) || state.discoveredEndgame[path]) return false;
    state.discoveredEndgame[path] = true;
    const msg = path === 'starship'
      ? '✨ Endgame Lore Revealed: 🚀 Interstellar Starship (North × South)'
      : '✨ Endgame Lore Revealed: ✨ Interplanar Gate (West × East)';
    showLoot(msg, 3.2);
    return true;
  }

  function discoverLore(entryId) {
    const entry = LORE_MAP[entryId];
    if (!entry) return { isNew: false, entry: null };
    const isNew = !state.codex.includes(entryId);
    if (isNew) {
      state.codex.push(entryId);
      if (entry.civ && entry.civ in state.mastery) state.mastery[entry.civ] += 1;
      if (entry.civ === 'east' || entry.civ === 'west') {
        discoverAugSlot('tattoo');
        discoverEndgame('planar');
      }
      if (entry.civ === 'north' || entry.civ === 'south') {
        discoverAugSlot('implant');
        discoverEndgame('starship');
      }
      discoverAugSlot('piercing');
      discoverAugSlot('relic');
      gainSkillXp('arcane', 12);
    }
    return { isNew, entry };
  }

  function computeResonance(nearbyTech = 0, nearbyMagic = 0) {
    let techLoad = nearbyTech;
    let magicLoad = nearbyMagic;
    // Active hotbar row contributes its axis load (selected item counts 1.5x)
    const base = state.hotbarPage * 9;
    for (let i = 0; i < 9; i++) {
      const def = getSlotDef(base + i);
      if (!def || !def.load) continue;
      const w = i === state.selected ? 1.5 : 0.6;
      if (def.axis === 'tech') techLoad += def.load * w;
      else if (def.axis === 'magic') magicLoad += def.load * w;
    }
    for (const k in CARRY) { const c = state.carry[k] && ITEMS[state.carry[k].id]; if (c?.axis === 'tech') techLoad += c.load; else if (c?.axis === 'magic') magicLoad += c.load; }
    if (state.upgrades.amulet) magicLoad += 2.0;
    if (state.upgrades.glider) magicLoad += 1.0;
    techLoad += state.augBonuses.techLoad || 0;
    magicLoad += state.augBonuses.magicLoad || 0;

    let interference = 0;
    if (techLoad > 0.5 && magicLoad > 0.5) {
      interference = clamp(Math.min(techLoad, magicLoad) / Math.max(techLoad, magicLoad), 0, 1);
      interference *= (1 - (state.augBonuses.interfReduce || 0));
    }
    const techEff = state.god ? 1 : clamp(1 - 0.52 * interference, 0.45, 1);
    const magicEff = state.god ? 1 : clamp(1 - 0.52 * interference, 0.45, 1);
    const mode = interference > 0.15 ? 'INTERFERENCE' : techLoad > 0.5 ? 'TECH' : magicLoad > 0.5 ? 'MAGIC' : 'NEUTRAL';
    state.resonance = { techLoad, magicLoad, interference, techEff, magicEff, mode };
    return state.resonance;
  }

  function sortBackpack() {
    // Merge stacks and sort all rows except the currently active hotbar row
    const activeStart = state.hotbarPage * 9, activeEnd = activeStart + 9;
    const items = [];
    const targetIdxs = [];
    for (let i = 0; i < SLOT_COUNT; i++) {
      if (i >= activeStart && i < activeEnd) continue;
      targetIdxs.push(i);
      if (state.slots[i]) { items.push(state.slots[i]); state.slots[i] = null; }
    }
    const merged = [];
    for (const st of items) {
      const def = ITEMS[st.id];
      if (!def) continue;
      let rem = st.count;
      if (def.maxStack > 1) {
        for (const m of merged) {
          if (m.id === st.id && m.count < def.maxStack) {
            const add = Math.min(rem, def.maxStack - m.count);
            m.count += add; rem -= add;
          }
        }
      }
      if (rem > 0) merged.push({ id: st.id, count: rem });
    }
    const ordAxis = { tech: 0, magic: 1, neutral: 2 };
    const ordKind = { tool: 0, mana: 1, build: 2, food: 3, mat: 4 };
    merged.sort((a, b) => {
      const da = ITEMS[a.id], db = ITEMS[b.id];
      return (ordAxis[da.axis] - ordAxis[db.axis]) || (ordKind[da.kind] - ordKind[db.kind]) || da.name.localeCompare(db.name);
    });
    for (let i = 0; i < merged.length && i < targetIdxs.length; i++) state.slots[targetIdxs[i]] = merged[i];
    setStatus('Pack sorted', 1.2);
  }

  function savePreset(slotName) {
    state.presets[slotName] = state.slots.slice(0, 9).map((s) => (s ? s.id : null));
    showLoot(`Saved ${slotName.toUpperCase()} hotbar loadout`, 1.6);
  }

  function loadPreset(slotName) {
    const preset = state.presets[slotName];
    if (!preset) { setStatus(`No ${slotName.toUpperCase()} loadout saved yet`, 1.4); return false; }
    if (state.attuneCd > 0 && !state.god && !state.creative) {
      setStatus(`Attunement cooling down (${state.attuneCd.toFixed(1)}s)`, 1.2);
      return false;
    }
    // Reorder existing items across all 27 slots so requested IDs land in hotbar 0..8
    for (let i = 0; i < 9; i++) {
      const wantId = preset[i];
      if (!wantId || state.slots[i]?.id === wantId) continue;
      const found = state.slots.findIndex((s, idx) => idx >= i && s && s.id === wantId);
      if (found >= 0) swapSlots(i, found);
    }
    state.attuneCd = 3.0;
    showLoot(`Switched to ${slotName.toUpperCase()} loadout`, 1.6);
    return true;
  }

  function exportState() {
    return {
      health: state.health,
      stamina: state.stamina,
      mana: state.mana,
      selected: state.selected,
      hotbarPage: state.hotbarPage,
      spellIdx: state.spellIdx,
      water: state.water,
      upgrades: { ...state.upgrades },
      research: { ...state.research },
      capstones: { ...state.capstones },
      codex: [...state.codex], goals: state.goals && { ...state.goals, did: [...state.goals.did] },
      mastery: { ...state.mastery },
      augments: {
        head: state.augments.head,
        body: state.augments.body,
        legs: state.augments.legs,
        feet: state.augments.feet,
        socket: state.augments.socket,
        offhand: state.augments.offhand,
        implant: state.augments.implant,
        relic: state.augments.relic,
        rings: [...state.augments.rings],
        piercings: [...state.augments.piercings],
        tattoos: [...state.augments.tattoos],
      },
      discoveredAugs: { ...state.discoveredAugs },
      discoveredEndgame: { ...state.discoveredEndgame },
      discoveredForges: state.discoveredForges.map((f) => ({ ...f })),
      wren: state.wren && structuredClone(state.wren), marks: state.marks.map((m) => ({ ...m })), places: [...state.places], charted: [...state.charted],
      cities: readWars(state.cities), outposts: readOutposts(state.outposts),
      beds: state.beds.map((p) => [...p]),
      ownedAugs: [...state.ownedAugs],
      skills: Object.fromEntries(SKILL_DEFS.map((d) => [d.id, { lvl: state.skills[d.id].lvl, xp: Math.round(state.skills[d.id].xp * 10) / 10 }])),
      presets: { tech: state.presets.tech ? [...state.presets.tech] : null, magic: state.presets.magic ? [...state.presets.magic] : null },
      bag: { ...state.bag },
      hotbars: [...state.hotbars],
      buildHotbars: [...state.buildHotbars], tools: 3,
      unlockedBuildMats: [...state.unlockedBuildMats],
      seenItems: [...state.seenItems],
      bagTier: state.bagTier,
      fed: Math.round(state.fed * 10) / 10,
      starve: Math.round(state.starve),
      savedFood: [...state.savedFood],
      foodBuffs: {
        meal: state.foodBuffs.meal ? { ...state.foodBuffs.meal } : null,
        drink: state.foodBuffs.drink ? { ...state.foodBuffs.drink } : null,
        med: state.foodBuffs.med ? { ...state.foodBuffs.med } : null,
      },
      coat: state.coat,
      oil: state.oil && { ...state.oil },
      wet: Math.round(state.wet * 10) / 10,
      parch: Math.round(state.parch),
      carry: Object.fromEntries(Object.entries(state.carry).map(([k, w]) => [k, w && { ...w, items: { ...w.items } }])),
    };
  }

  function loadState(data) {
    if (!data) return;
    if (data.upgrades) {
      state.upgrades.tunic = !!data.upgrades.tunic;
      state.upgrades.satchel = !!data.upgrades.satchel;
      state.upgrades.amulet = !!data.upgrades.amulet;
      state.upgrades.glider = !!data.upgrades.glider;
    }
    if (data.research) {
      state.research.t1 = !!data.research.t1;
      state.research.t2 = !!data.research.t2;
      state.research.t3 = !!data.research.t3;
      state.research.t4 = !!data.research.t4;
    }
    if (data.capstones) {
      for (const k of ['north', 'south', 'west', 'east']) state.capstones[k] = !!data.capstones[k];
    }
    state.goals = readGoals(data.goals); state.marks = readMarks(data.marks); state.wren = readWren(data.wren, (id) => placeById(id)?.type === 'harbor');
    if (Array.isArray(data.codex)) state.codex = data.codex.filter((id) => !!LORE_MAP[id]);
    if (data.mastery) {
      for (const k of ['north', 'south', 'west', 'east']) state.mastery[k] = Math.max(0, data.mastery[k] | 0);
    }
    if (Array.isArray(data.ownedAugs)) state.ownedAugs = data.ownedAugs.filter((id) => !!AUGMENTS[id]);
    if (data.discoveredAugs && typeof data.discoveredAugs === 'object') {
      for (const k of ['piercing', 'tattoo', 'implant', 'relic']) state.discoveredAugs[k] = !!data.discoveredAugs[k];
    }
    if (data.discoveredEndgame && typeof data.discoveredEndgame === 'object') {
      state.discoveredEndgame.starship = !!data.discoveredEndgame.starship;
      state.discoveredEndgame.planar = !!data.discoveredEndgame.planar;
    }
    if (Array.isArray(data.charted)) state.charted = [...new Set(data.charted.filter((id) => typeof id === 'string' && placeById(id)))];
    if (Array.isArray(data.places)) state.places = [...new Set(data.places.filter((id) => typeof id === 'string' && placeById(id)))];
    if (Array.isArray(data.discoveredForges)) {
      const at = new Map(getDungeonSites().map((s) => [s.siteId, s])); // some have been moved since, off the sea bed
      state.discoveredForges = data.discoveredForges.filter((f) => f && f.siteId).map((f) => { const s = at.get(f.siteId); return s ? { ...f, x: s.x, z: s.z } : f; });
    }
    state.beds = readBeds(data); state.cities = readWars(data.cities); state.outposts = readOutposts(data.outposts);
    if (data.augments) {
      for (const k of ['head', 'body', 'legs', 'feet', 'socket', 'offhand', 'implant', 'relic']) {
        const id = data.augments[k];
        state.augments[k] = id && AUGMENTS[id] ? id : null;
      }
      if (Array.isArray(data.augments.rings)) {
        state.augments.rings = data.augments.rings.filter((id) => !!AUGMENTS[id]).slice(0, MAX_RINGS);
      } else {
        state.augments.rings = [data.augments.ring1, data.augments.ring2].filter((id) => id && !!AUGMENTS[id]);
      }
      if (Array.isArray(data.augments.piercings)) {
        state.augments.piercings = data.augments.piercings.filter((id) => !!AUGMENTS[id]).slice(0, MAX_PIERCINGS);
      } else {
        state.augments.piercings = data.augments.piercing && AUGMENTS[data.augments.piercing] ? [data.augments.piercing] : [];
      }
      if (Array.isArray(data.augments.tattoos)) {
        state.augments.tattoos = data.augments.tattoos.filter((id) => !!AUGMENTS[id]).slice(0, MAX_TATTOOS);
      } else {
        state.augments.tattoos = data.augments.tattoo && AUGMENTS[data.augments.tattoo] ? [data.augments.tattoo] : [];
      }
    }
    if (data.skills && typeof data.skills === 'object') {
      for (const d of SKILL_DEFS) {
        const s = data.skills[d.id];
        if (s) {
          state.skills[d.id].lvl = clamp(s.lvl | 0, 0, MAX_SKILL_LVL);
          state.skills[d.id].xp = Math.max(0, Number(s.xp) || 0);
        }
      }
      state.skillBonuses = computeSkillBonuses(state.skills);
    }
    cleanHunger(state, data);
    cleanThirst(state, data);
    state.carry = cleanCarry(data.carry);
    state.oil = cleanOil(data.oil, ITEMS);
    state.coat = cleanCoat(data.coat, ITEMS);
    if (data.foodBuffs && typeof data.foodBuffs === 'object') {
      for (const k of ['meal', 'drink', 'med']) {
        const fb = data.foodBuffs[k];
        if (fb && ITEMS[fb.id]?.buff && fb.rem > 0) {
          state.foodBuffs[k] = { id: fb.id, rem: Number(fb.rem) || 0, dur: Number(fb.dur) || 180, buff: { ...ITEMS[fb.id].buff } };
        } else {
          state.foodBuffs[k] = null;
        }
      }
    }
    applyUpgrades();
    if (data.presets) {
      if (Array.isArray(data.presets.tech)) state.presets.tech = data.presets.tech.slice(0, 9);
      if (Array.isArray(data.presets.magic)) state.presets.magic = data.presets.magic.slice(0, 9);
    }
    if (typeof data.spellIdx === 'number') state.spellIdx = ((data.spellIdx % SPELLS.length) + SPELLS.length) % SPELLS.length;
    if (typeof data.health === 'number') state.health = clamp(data.health, 1, state.maxHealth);
    if (typeof data.stamina === 'number') state.stamina = clamp(data.stamina, 0, state.maxStamina);
    if (typeof data.mana === 'number') state.mana = clamp(data.mana, 0, state.maxMana);
    if (typeof data.selected === 'number') state.selected = ((data.selected % SLOTS_PER_BAR) + SLOTS_PER_BAR) % SLOTS_PER_BAR;
    if (typeof data.hotbarPage === 'number') state.hotbarPage = ((data.hotbarPage % HOTBAR_PAGES) + HOTBAR_PAGES) % HOTBAR_PAGES;
    if (Number.isFinite(data.water)) state.water = clamp(data.water | 0, 0, 4);
    if (typeof data.bagTier === 'number') state.bagTier = clamp(data.bagTier | 0, 0, 4);
    if (Array.isArray(data.buildHotbars)) {
      for (let i = 0; i < BUILD_HOTBAR_PAGES * 9; i++) state.buildHotbars[i] = data.buildHotbars[i] || null;
    }
      for (const [id, t] of Object.entries(TOOLS)) if (t.ring > (data.tools || 0)) { // saved before there were these tools: put them on the bar where there is room
        const free = state.buildHotbars.indexOf(null); if (free >= 0 && !state.buildHotbars.includes(id)) state.buildHotbars[free] = id;
      }
    if (data.bag && typeof data.bag === 'object') {
      for (const k of Object.keys(state.bag)) delete state.bag[k];
      state.bag.hands = 1;
      for (const [id, cnt] of Object.entries(data.bag)) {
        if (ITEMS[id] && cnt > 0) state.bag[id] = Math.max(1, cnt | 0);
      }
      if (Array.isArray(data.hotbars)) {
        for (let i = 0; i < SLOT_COUNT; i++) {
          const id = data.hotbars[i];
          state.hotbars[i] = id && ITEMS[id] ? id : null;
        }
      }
    } else if (Array.isArray(data.slots)) {
      // Seamless migration from legacy fixed-slot saves
      for (const k of Object.keys(state.bag)) delete state.bag[k];
      state.bag.hands = 1;
      state.hotbars.fill(null);
      for (let i = 0; i < data.slots.length; i++) {
        const s = data.slots[i];
        if (s && ITEMS[s.id]) {
          const qty = Math.max(1, s.count | 0);
          state.bag[s.id] = (state.bag[s.id] || 0) + qty;
          if (i < SLOT_COUNT) state.hotbars[i] = s.id;
        }
      }
    }
    state.unlockedBuildMats = ['wood'];
    if (Array.isArray(data.unlockedBuildMats)) {
      for (const id of data.unlockedBuildMats) {
        if (!state.unlockedBuildMats.includes(id)) state.unlockedBuildMats.push(id);
      }
    }
    state.seenItems = ['hands'];
    if (Array.isArray(data.seenItems)) {
      for (const id of data.seenItems) {
        if (ITEMS[id] && !state.seenItems.includes(id)) state.seenItems.push(id);
      }
    }
    for (const id of Object.keys(state.bag)) {
      if ((state.bag[id] || 0) > 0) {
        if (!state.seenItems.includes(id)) state.seenItems.push(id);
        unlockBuildMatForItem(id, true);
        if (ITEMS[id]?.bagTier && ITEMS[id].bagTier > state.bagTier) state.bagTier = ITEMS[id].bagTier;
      }
    }
    if (state.selected >= getHotbarSlots()) state.selected = 0;
    if (state.hotbarPage >= getHotbarPages()) state.hotbarPage = 0;
  }

  return {
    state,
    getHotbarSlots,
    getHotbarPages,
    activeSlotIndex,
    getSlotItem,
    getSlotDef,
    getSelectedDef,
    selectSlot,
    setHotbarPage,
    cycleHotbarPage,
    cycleSlot,
    bindHotbar,
    bindBuildHotbar,
    swapBuildHotbars,
    resetBuildHotbars,
    deleteItem,
    clearBag,
    useItem,
    canSprint,
    consumeJump,
    consumeSwing,
    addItem,
    countItem,
    findBestAmmo,
    countAmmoType,
    hasIngredients,
    consumeIngredients,
    craft,
    cookMeal,
    toggleSaved,
    atStation,
    setStations: (fn) => { stationsHere = fn; },
    craftWorkbench,
    craftAtSanctum,
    discoverForge, discoverPlace, chartPlace,
    craftAugment,
    equipAugment,
    isAugSlotDiscovered,
    isBuildMatUnlocked,
    hasSeenAll,
    gainSkillXp,
    setSkillLevel,
    completeResearch,
    discoverLore,
    discoverEndgame,
    computeResonance,
    sortBackpack,
    savePreset,
    loadPreset,
    applyUpgrades,
    takeDamage,
    hasGlider,
    getActiveSpell,
    cycleSpell,
    selectSpell,
    swapSlots,
    wear, takeOff, stow, unstow, fillCarrier, drinkFresh,
    useSelected: () => useSlot(activeSlotIndex()),
    useSlot,
    setStatus,
    showLoot,
    tick,
    exportState,
    loadState,
  };
}

const max0 = (v) => (v > 0 ? v : 0);
