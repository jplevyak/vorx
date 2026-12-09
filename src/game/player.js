// ============================================================================
// player state: vitals (health, stamina, mana), 27-slot inventory & crafting
// ============================================================================
import { clamp } from '../engine/math.js';
import { ITEMS, RECIPES, WORKBENCH_RECIPES, RESEARCH_TIERS, SPELLS, makeStack } from './items.js';

export const SLOT_COUNT = 27; // 0..8 = hotbar, 9..26 = backpack

export function createPlayer() {
  const slots = new Array(SLOT_COUNT).fill(null);
  slots[0] = makeStack('hands', 1);
  slots[1] = makeStack('axe', 1);
  slots[2] = makeStack('pickaxe', 1);
  slots[3] = makeStack('hammer', 1);
  slots[4] = makeStack('staff', 1);
  slots[5] = makeStack('torch', 1);
  slots[6] = makeStack('berries', 5);
  slots[7] = makeStack('wood', 12);
  slots[8] = makeStack('stone', 9);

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
    spellIdx: 0,
    slots,
    upgrades: { tunic: false, satchel: false, amulet: false, glider: false },
    research: { t1: false, t2: false, t3: false, t4: false },
    statusMsg: '',
    statusTimer: 0,
    lootToast: '',
    lootTimer: 0,
    hitPulse: 0,
    damagePulse: 0,
  };

  function setStatus(msg, secs = 1.6) {
    state.statusMsg = msg;
    state.statusTimer = secs;
  }

  function showLoot(msg, secs = 2.2) {
    state.lootToast = msg;
    state.lootTimer = secs;
  }

  function getSlotDef(idx) {
    const st = state.slots[idx];
    return st ? ITEMS[st.id] || null : null;
  }

  function getSelectedDef() {
    return getSlotDef(state.selected) || ITEMS.hands;
  }

  function selectSlot(idx) {
    state.selected = ((idx % 9) + 9) % 9;
    const def = getSlotDef(state.selected);
    if (def) setStatus(def.name, 1.2);
  }

  function cycleSlot(delta) {
    selectSlot(state.selected + (delta > 0 ? 1 : -1));
  }

  function canSprint() {
    return !state.exhausted && state.stamina > 1;
  }

  function consumeJump() {
    if (state.stamina < 10) return false;
    state.stamina = max0(state.stamina - 12);
    state.staminaDelay = 0.7;
    if (state.stamina <= 0) state.exhausted = true;
    return true;
  }

  function consumeSwing(cost = 7) {
    if (state.actionCooldown > 0) return false;
    if (state.stamina < cost * 0.7) {
      setStatus('Exhausted', 1.0);
      return false;
    }
    state.stamina = max0(state.stamina - cost);
    state.staminaDelay = 0.6;
    state.actionCooldown = 0.30;
    state.hitPulse = 1.0;
    if (state.stamina <= 0) state.exhausted = true;
    return true;
  }

  function addItem(id, count = 1) {
    const def = ITEMS[id];
    if (!def || count <= 0) return count;
    let rem = count;
    if (def.maxStack > 1) {
      for (let i = 0; i < SLOT_COUNT && rem > 0; i++) {
        const s = state.slots[i];
        if (s && s.id === id && s.count < def.maxStack) {
          const add = Math.min(rem, def.maxStack - s.count);
          s.count += add;
          rem -= add;
        }
      }
    }
    for (let i = 0; i < SLOT_COUNT && rem > 0; i++) {
      if (!state.slots[i]) {
        const add = Math.min(rem, def.maxStack);
        state.slots[i] = { id, count: add };
        rem -= add;
      }
    }
    return rem;
  }

  function countItem(id) {
    let total = 0;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const s = state.slots[i];
      if (s && s.id === id) total += s.count;
    }
    return total;
  }

  function hasIngredients(cost) {
    for (const [id, need] of Object.entries(cost)) {
      if (countItem(id) < need) return false;
    }
    return true;
  }

  function consumeIngredients(cost) {
    if (!hasIngredients(cost)) return false;
    for (const [id, need] of Object.entries(cost)) {
      let rem = need;
      for (let i = SLOT_COUNT - 1; i >= 0 && rem > 0; i--) {
        const s = state.slots[i];
        if (s && s.id === id) {
          const take = Math.min(rem, s.count);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) state.slots[i] = null;
        }
      }
    }
    return true;
  }

  function craft(recipeId) {
    const r = RECIPES.find((x) => x.id === recipeId);
    if (!r || !hasIngredients(r.cost)) return false;
    // ensure room exists
    const def = ITEMS[r.out];
    const hasSpace = state.slots.some((s) => !s || (s.id === r.out && s.count + r.count <= def.maxStack));
    if (!hasSpace) {
      setStatus('Inventory full', 1.4);
      return false;
    }
    consumeIngredients(r.cost);
    addItem(r.out, r.count);
    showLoot(`Crafted ${def.icon} ${def.name}`);
    return true;
  }

  function swapSlots(a, b) {
    if (a === b || a < 0 || b < 0 || a >= SLOT_COUNT || b >= SLOT_COUNT) return;
    const sa = state.slots[a], sb = state.slots[b];
    if (sa && sb && sa.id === sb.id) {
      const def = ITEMS[sa.id];
      if (def && def.maxStack > 1 && sb.count < def.maxStack) {
        const move = Math.min(sa.count, def.maxStack - sb.count);
        sb.count += move;
        sa.count -= move;
        if (sa.count <= 0) state.slots[a] = null;
        return;
      }
    }
    state.slots[a] = sb;
    state.slots[b] = sa;
  }

  function useSlot(idx = state.selected) {
    if (state.actionCooldown > 0) return false;
    const stack = state.slots[idx];
    if (!stack) return false;
    const def = ITEMS[stack.id];
    if (!def) return false;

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
      if (stack.count <= 0) return false;
      stack.count--;
      if (def.healHp) state.health = clamp(state.health + def.healHp, 0, state.maxHealth);
      if (def.healSta) state.stamina = clamp(state.stamina + def.healSta, 0, state.maxStamina);
      if (def.healMp) state.mana = clamp(state.mana + def.healMp, 0, state.maxMana);
      state.exhausted = false;
      state.actionCooldown = 0.4;
      setStatus(`Used ${def.name}`, 1.4);
      if (stack.count <= 0) state.slots[idx] = null;
      return true;
    }

    return consumeSwing(7);
  }

  function tick(dt, { sprinting, swimmingFast, moving, inWater }) {
    if (state.actionCooldown > 0) state.actionCooldown = max0(state.actionCooldown - dt);
    if (state.hitPulse > 0) state.hitPulse = max0(state.hitPulse - dt * 5.5);
    if (state.damagePulse > 0) state.damagePulse = max0(state.damagePulse - dt * 2.4);
    if (state.statusTimer > 0) {
      state.statusTimer = max0(state.statusTimer - dt);
      if (state.statusTimer === 0) state.statusMsg = '';
    }
    if (state.lootTimer > 0) {
      state.lootTimer = max0(state.lootTimer - dt);
      if (state.lootTimer === 0) state.lootToast = '';
    }

    const draining = (sprinting || swimmingFast) && moving;
    if (draining && canSprint()) {
      state.stamina = max0(state.stamina - (inWater ? 14 : 18) * dt);
      state.staminaDelay = 0.75;
      if (state.stamina <= 0) state.exhausted = true;
    } else if (state.staminaDelay > 0) {
      state.staminaDelay = max0(state.staminaDelay - dt);
    } else {
      const rate = (inWater ? 12 : moving ? 16 : 24) * (state.upgrades.satchel ? 1.35 : 1);
      state.stamina = clamp(state.stamina + rate * dt, 0, state.maxStamina);
      if (state.exhausted && state.stamina >= 25) state.exhausted = false;
    }

    if (state.manaDelay > 0) {
      state.manaDelay = max0(state.manaDelay - dt);
    } else {
      const mRate = state.upgrades.amulet ? 9 : 6;
      state.mana = clamp(state.mana + mRate * dt, 0, state.maxMana);
    }

    if (inWater) {
      state.oxygen = max0(state.oxygen - 4.2 * dt);
      if (state.oxygen <= 0) {
        state.health = max0(state.health - 9 * dt);
        state.damagePulse = Math.max(state.damagePulse, 0.45);
      }
    } else {
      state.oxygen = clamp(state.oxygen + 38 * dt, 0, state.maxOxygen);
    }

    if (state.health < state.maxHealth && state.stamina > 50 && state.oxygen > 10) {
      state.health = clamp(state.health + 1.2 * dt, 0, state.maxHealth);
    }
  }

  function takeDamage(amount, reason = '') {
    if (amount <= 0) return false;
    state.health = max0(state.health - amount);
    state.damagePulse = 1.0;
    if (reason) setStatus(reason, 1.4);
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

  function applyUpgrades() {
    const rBonus = state.research.t4 ? 30 : 0;
    state.maxHealth = (state.upgrades.tunic ? 150 : 100) + rBonus;
    state.maxStamina = (state.upgrades.satchel ? 150 : 100) + rBonus;
    state.maxMana = (state.upgrades.amulet ? 160 : 100) + rBonus;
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

  function exportState() {
    return {
      health: state.health,
      stamina: state.stamina,
      mana: state.mana,
      selected: state.selected,
      spellIdx: state.spellIdx,
      upgrades: { ...state.upgrades },
      research: { ...state.research },
      slots: state.slots.map((s) => (s ? { id: s.id, count: s.count } : null)),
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
    applyUpgrades();
    if (typeof data.spellIdx === 'number') state.spellIdx = ((data.spellIdx % SPELLS.length) + SPELLS.length) % SPELLS.length;
    if (typeof data.health === 'number') state.health = clamp(data.health, 1, state.maxHealth);
    if (typeof data.stamina === 'number') state.stamina = clamp(data.stamina, 0, state.maxStamina);
    if (typeof data.mana === 'number') state.mana = clamp(data.mana, 0, state.maxMana);
    if (typeof data.selected === 'number') state.selected = ((data.selected % 9) + 9) % 9;
    if (Array.isArray(data.slots)) {
      for (let i = 0; i < SLOT_COUNT; i++) {
        const s = data.slots[i];
        state.slots[i] = s && ITEMS[s.id] ? { id: s.id, count: Math.max(1, s.count | 0) } : null;
      }
    }
  }

  return {
    state,
    getSlotDef,
    getSelectedDef,
    selectSlot,
    cycleSlot,
    canSprint,
    consumeJump,
    consumeSwing,
    addItem,
    countItem,
    hasIngredients,
    consumeIngredients,
    craft,
    craftWorkbench,
    completeResearch,
    takeDamage,
    hasGlider,
    getActiveSpell,
    cycleSpell,
    swapSlots,
    useSelected: () => useSlot(state.selected),
    useSlot,
    setStatus,
    showLoot,
    tick,
    exportState,
    loadState,
  };
}

const max0 = (v) => (v > 0 ? v : 0);
