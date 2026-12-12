// ============================================================================
// first-person HUD, target prompt, inventory & crafting modal
// ============================================================================
import { ITEMS, RECIPES, WORKBENCH_RECIPES, ALCHEMY_RECIPES, RESEARCH_TIERS } from '../game/items.js';
import { CIV_META, LORE_ENTRIES } from '../game/lore.js';
import { AUGMENTS, AUG_LIST, AUG_SLOT_META } from '../game/augments.js';
import { SLOT_COUNT } from '../game/player.js';
import { BUILD_PIECES, PIECE_MAP } from '../game/buildings.js';
import { MACHINE_RECIPES, ensureMachineState, getRecipe } from '../game/factory.js';

export function createHud(player, { onCraft, onInventoryClose, onSelectBuildPiece, onMachineClose, onMachineChanged, onQuickStack, onGateTeleport, getBuildings, onNewWorld } = {}) {
  const hpFill = document.getElementById('hp-fill');
  const hpVal = document.getElementById('hp-val');
  const staFill = document.getElementById('sta-fill');
  const staVal = document.getElementById('sta-val');
  const mpFill = document.getElementById('mp-fill');
  const mpVal = document.getElementById('mp-val');
  const o2Bar = document.getElementById('o2-bar');
  const o2Fill = document.getElementById('o2-fill');
  const o2Val = document.getElementById('o2-val');
  const dmgFlash = document.getElementById('dmg-flash');
  const actionPill = document.getElementById('action-pill');
  const staBar = document.getElementById('sta-bar');
  const hotbarEl = document.getElementById('hotbar');
  const statusEl = document.getElementById('hud-status');
  const lootEl = document.getElementById('loot-toast');
  const crosshairEl = document.getElementById('crosshair');

  const targetBox = document.getElementById('target-box');
  const targetName = document.getElementById('target-name');
  const targetHint = document.getElementById('target-hint');
  const targetHpWrap = document.getElementById('target-hp-wrap');
  const targetHpFill = document.getElementById('target-hp-fill');

  const invModal = document.getElementById('inv-modal');
  const invGrid = document.getElementById('inv-grid');
  const craftList = document.getElementById('craft-list');
  const invCloseBtn = document.getElementById('inv-close');

  const buildBar = document.getElementById('build-bar');
  const buildPiecesEl = document.getElementById('build-pieces');
  const buildInfoEl = document.getElementById('build-info');
  const powerPill = document.getElementById('power-pill');
  const resPill = document.getElementById('res-pill');
  const invSearch = document.getElementById('inv-search');
  const invFilters = document.getElementById('inv-filters');
  const tabInvBtn = document.getElementById('tab-inv');
  const tabAugBtn = document.getElementById('tab-aug');
  const invViewPack = document.getElementById('inv-view-pack');
  const invViewAug = document.getElementById('inv-view-aug');
  let invTab = 'pack';
  let axisFilter = 'all';
  let searchQuery = '';

  const setInvTab = (t) => {
    invTab = t;
    if (tabInvBtn) tabInvBtn.classList.toggle('active', t === 'pack');
    if (tabAugBtn) tabAugBtn.classList.toggle('active', t === 'aug');
    if (invViewPack) invViewPack.hidden = t !== 'pack';
    if (invViewAug) invViewAug.hidden = t !== 'aug';
    hideTip();
    if (t === 'aug') syncAugmentView();
  };
  tabInvBtn?.addEventListener('click', () => setInvTab('pack'));
  tabAugBtn?.addEventListener('click', () => setInvTab('aug'));
  invSearch?.addEventListener('input', () => { searchQuery = invSearch.value.trim().toLowerCase(); syncInventory(); });
  invSearch?.addEventListener('keydown', (e) => e.stopPropagation());
  invFilters?.addEventListener('click', (e) => {
    const b = e.target.closest('.flt-btn');
    if (!b) return;
    axisFilter = b.dataset.flt || 'all';
    invFilters.querySelectorAll('.flt-btn').forEach((x) => x.classList.toggle('active', x === b));
    syncInventory();
  });
  document.getElementById('btn-sort')?.addEventListener('click', () => { player.sortBackpack(); sync(); syncInventory(); onMachineChanged?.(); });
  document.getElementById('btn-qstack')?.addEventListener('click', () => { onQuickStack?.(); sync(); syncInventory(); });
  document.getElementById('btn-save-t')?.addEventListener('click', () => { player.savePreset('tech'); sync(); onMachineChanged?.(); });
  document.getElementById('btn-load-t')?.addEventListener('click', () => { if (player.loadPreset('tech')) { sync(); syncInventory(); } });
  document.getElementById('btn-save-m')?.addEventListener('click', () => { player.savePreset('magic'); sync(); onMachineChanged?.(); });
  document.getElementById('btn-load-m')?.addEventListener('click', () => { if (player.loadPreset('magic')) { sync(); syncInventory(); } });
  const machModal = document.getElementById('mach-modal');
  const machTitle = document.getElementById('mach-title');
  const machSub = document.getElementById('mach-sub');
  const machBody = document.getElementById('mach-body');
  const machCloseBtn = document.getElementById('mach-close');
  const hoverTip = document.getElementById('hover-tip');
  if (machCloseBtn) machCloseBtn.addEventListener('click', () => onMachineClose?.());

  function itemTooltipHtml(id) {
    const def = ITEMS[id];
    if (!def) return '';
    const stats = [];
    if (def.kind === 'tool' || def.kind === 'mana') {
      if (def.treeDmg) stats.push(`Tree ${def.treeDmg}`);
      if (def.rockDmg) stats.push(`Rock ${def.rockDmg}`);
      if (def.crystalDmg) stats.push(`Crystal ${def.crystalDmg}`);
      if (def.huntDmg) stats.push(`Hunt ${def.huntDmg}`);
      if (def.range) stats.push(`Range ${def.range}m`);
      if (def.lightR) stats.push(`Light ${def.lightR}m`);
    } else if (def.kind === 'food') {
      if (def.healHp) stats.push(`+${def.healHp} HP`);
      if (def.healSta) stats.push(`+${def.healSta} STA`);
      if (def.healMp) stats.push(`+${def.healMp} MP`);
    }
    const learned = [];
    const uses = [];
    if (RECIPES.some((r) => r.cost[id])) uses.push('Hand-Craft');
    if (WORKBENCH_RECIPES.some((r) => r.cost[id])) uses.push('Workbench');
    if (Object.values(MACHINE_RECIPES).some((arr) => arr.some((r) => r.in[id]))) uses.push('Machines');
    if (RESEARCH_TIERS.some((r) => r.cost[id])) uses.push('Research Hub');
    if (BUILD_PIECES.some((p) => p.cost[id])) uses.push('Building');
    const augUses = AUG_LIST.filter((a) => a.cost[id]).map((a) => a.name);
    if (augUses.length) learned.push(`Augment Combo: ${augUses.join(' · ')}`);
    if (uses.length) learned.push(`Used in: ${uses.join(' · ')}`);
    for (const lid of player.state.codex) {
      const e = LORE_ENTRIES.find((x) => x.id === lid);
      if (e && e.drops && e.drops[id]) {
        learned.push(`📜 Learned (${e.title}): ${e.text.slice(0, 88)}…`);
        break;
      }
    }
    return `
      <div class="ht-head"><span class="ht-ico">${def.icon}</span><span class="ht-name">${def.name}</span><span class="ht-tag">${def.kind}</span></div>
      <div class="ht-desc">${def.desc || ''}</div>
      ${stats.length ? `<div class="ht-stats">${stats.join(' · ')}</div>` : ''}
      ${learned.length ? `<div class="ht-learned">${learned.join('<br>')}</div>` : ''}
    `;
  }

  function pieceTooltipHtml(idx) {
    const p = BUILD_PIECES[idx];
    if (!p) return '';
    const costParts = Object.entries(p.cost).map(([id, n]) => `${ITEMS[id].icon}${player.countItem(id)}/${n}`).join(' ');
    const learned = [];
    if (p.id === 'generator' && player.state.research.t2) learned.push('⚡ Wind Mastery unlocked: +60 W output');
    if (p.id === 'conveyor' && player.state.research.t1) learned.push('⚡ Belt Overclock unlocked: +45% belt speed');
    if (p.id === 'raft' && player.state.research.t4) learned.push('👑 Master Surveyor unlocked: +20% sailing speed');
    if (p.id === 'workbench') {
      const eq = Object.values(player.state.upgrades).filter(Boolean).length;
      learned.push(`🛠 Upgrades equipped: ${eq}/4`);
    }
    if (p.id === 'hub') {
      const done = Object.values(player.state.research).filter(Boolean).length;
      learned.push(`📡 Milestones unlocked: ${done}/${RESEARCH_TIERS.length}`);
    }
    if (p.id === 'spire' && player.state.codex.length > 0) {
      learned.push(`📜 Codex: ${player.state.codex.length}/${LORE_ENTRIES.length} archives studied`);
    }
    return `
      <div class="ht-head"><span class="ht-ico">${p.icon}</span><span class="ht-name">${p.name}</span><span class="ht-tag">${p.cat}</span></div>
      <div class="ht-desc">${p.desc || ''}</div>
      <div class="ht-stats">${player.state.creative ? '✦ CREATIVE (FREE)' : `Cost: ${costParts}`}</div>
      ${learned.length ? `<div class="ht-learned">${learned.join('<br>')}</div>` : ''}
    `;
  }

  let lastTipKey = '';
  function showTip(key, html, cx, cy) {
    if (!html) { hideTip(); return; }
    if (key !== lastTipKey) {
      lastTipKey = key;
      hoverTip.innerHTML = html;
    }
    hoverTip.hidden = false;
    const pad = 14;
    const w = hoverTip.offsetWidth || 240;
    const h = hoverTip.offsetHeight || 80;
    let x = cx + pad;
    let y = cy - h - pad;
    if (x + w > window.innerWidth - 8) x = Math.max(8, cx - w - pad);
    if (y < 8) y = Math.min(window.innerHeight - h - 8, cy + pad);
    hoverTip.style.left = `${x}px`;
    hoverTip.style.top = `${y}px`;
  }
  function hideTip() {
    if (!hoverTip.hidden) hoverTip.hidden = true;
    lastTipKey = '';
  }

  buildPiecesEl.addEventListener('pointermove', (e) => {
    const btn = e.target.closest('.bp-btn');
    if (!btn) { hideTip(); return; }
    const idx = Number(btn.dataset.bpIdx);
    showTip(`bp:${idx}:${player.state.creative}`, pieceTooltipHtml(idx), e.clientX, e.clientY);
  });
  buildPiecesEl.addEventListener('pointerleave', hideTip);

  invModal.addEventListener('pointermove', (e) => {
    const slotBtn = e.target.closest('.inv-slot');
    if (slotBtn) {
      const idx = Number(slotBtn.dataset.invIdx);
      const st = player.state.slots[idx];
      if (st) showTip(`item:${st.id}:${player.state.codex.length}`, itemTooltipHtml(st.id), e.clientX, e.clientY);
      else hideTip();
      return;
    }
    const row = e.target.closest('.craft-row');
    if (row && row.dataset.craftOut) {
      const id = row.dataset.craftOut;
      showTip(`craft:${id}:${player.state.codex.length}`, itemTooltipHtml(id), e.clientX, e.clientY);
      return;
    }
    hideTip();
  });
  invModal.addEventListener('pointerleave', hideTip);

  const buildBtns = BUILD_PIECES.map((p, idx) => {
    if (idx > 0 && p.cat !== BUILD_PIECES[idx - 1].cat) {
      const sep = document.createElement('span');
      sep.className = 'bp-sep';
      buildPiecesEl.appendChild(sep);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bp-btn';
    b.dataset.bpIdx = String(idx);
    b.textContent = p.icon;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectBuildPiece?.(idx);
    });
    buildPiecesEl.appendChild(b);
    return b;
  });

  // Build 9 hotbar slots
  const slotEls = [];
  for (let i = 0; i < 9; i++) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hb-slot';
    el.dataset.slot = String(i);
    el.innerHTML = `<span class="hb-key">${i + 1}</span><span class="hb-ico"></span><span class="hb-cnt"></span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      player.selectSlot(i);
      sync();
    });
    hotbarEl.appendChild(el);
    slotEls.push({
      root: el,
      ico: el.querySelector('.hb-ico'),
      cnt: el.querySelector('.hb-cnt'),
    });
  }

  // Build 27 inventory slots (0..8 hotbar row + 9..26 backpack)
  let pickSlot = -1;
  const invSlotEls = [];
  for (let i = 0; i < SLOT_COUNT; i++) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = i < 9 ? 'inv-slot is-hb' : 'inv-slot';
    el.dataset.invIdx = String(i);
    el.innerHTML = `${i < 9 ? `<span class="hb-key">${i + 1}</span>` : ''}<span class="hb-ico"></span><span class="hb-cnt"></span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pickSlot < 0) {
        if (player.state.slots[i]) {
          pickSlot = i;
          syncInventory();
        }
      } else {
        player.swapSlots(pickSlot, i);
        pickSlot = -1;
        sync();
        syncInventory();
      }
    });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const def = player.getSlotDef(i);
      if (def && def.kind === 'food') {
        player.useSlot(i);
        sync();
        syncInventory();
      }
    });
    invGrid.appendChild(el);
    invSlotEls.push({
      root: el,
      ico: el.querySelector('.hb-ico'),
      cnt: el.querySelector('.hb-cnt'),
    });
  }

  // Build crafting recipe rows
  const recipeRows = RECIPES.map((r) => {
    const def = ITEMS[r.out];
    const row = document.createElement('div');
    row.className = 'craft-row';
    row.dataset.craftOut = r.out;
    row.innerHTML = `
      <span class="cr-ico">${def.icon}</span>
      <div class="cr-info">
        <div class="cr-name">${def.name}${r.count > 1 ? ` ×${r.count}` : ''}</div>
        <div class="cr-desc">${r.desc}</div>
        <div class="cr-cost"></div>
      </div>
      <button type="button" class="cr-btn">Craft</button>
    `;
    const btn = row.querySelector('.cr-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (player.craft(r.id)) {
        onCraft?.(r);
        sync();
        syncInventory();
      }
    });
    craftList.appendChild(row);
    return { root: row, recipe: r, costEl: row.querySelector('.cr-cost'), btn };
  });

  if (invCloseBtn) {
    invCloseBtn.addEventListener('click', () => onInventoryClose?.());
  }

  let invOpen = false;
  function setInventoryOpen(open) {
    invOpen = open;
    pickSlot = -1;
    invModal.hidden = !open;
    if (open) {
      syncInventory();
      if (invTab === 'aug') syncAugmentView();
    } else hideTip();
  }

  function syncAugmentView() {
    if (!invViewAug) return;
    const s = player.state;
    const r = s.resonance;
    const b = s.augBonuses;
    const tot = Math.max(0.01, r.techLoad + r.magicLoad);
    const tPct = Math.round((r.techLoad / tot) * 100);
    const mPct = Math.round((r.magicLoad / tot) * 100);
    const modeColor = r.mode === 'INTERFERENCE' ? '#f87171' : r.mode === 'TECH' ? '#fbbf24' : r.mode === 'MAGIC' ? '#c084fc' : '#94a3b8';

    const paperDoll = AUG_SLOT_META.map((sl) => {
      const eqId = s.augments[sl.id];
      const eq = eqId ? AUGMENTS[eqId] : null;
      return `<div class="aug-slot ${eq ? 'on' : ''}" ${eq ? `data-unequip="${sl.id}" style="cursor:pointer" title="Click to unequip"` : ''}><span>${eq ? eq.icon : sl.ico}</span><div><div style="font-size:10px;opacity:.7">${sl.label}</div><div>${eq ? eq.name : 'Empty'}</div></div></div>`;
    }).join('');

    const synHtml = b.synergies.length
      ? b.synergies.map((sy) => `<span class="m-chip" style="border-color:#fbbf2488;color:#fde68a">${sy}</span>`).join('')
      : '<span class="m-chip" style="opacity:.6">No active set synergies yet — pair rare augments to discover hidden combos</span>';

    const forgeRows = AUG_LIST.map((a) => {
      const owned = s.ownedAugs.includes(a.id);
      const isEq = Object.values(s.augments).includes(a.id);
      const can = !owned && player.hasIngredients(a.cost);
      const costs = Object.entries(a.cost).map(([id, need]) => {
        const have = player.countItem(id);
        return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
      }).join('');
      const act = isEq
        ? `<button class="m-btn" disabled>✓ Equipped</button>`
        : owned
          ? `<button class="m-btn primary" data-aug-equip="${a.id}">Equip</button>`
          : `<button class="m-btn primary" data-aug-craft="${a.id}" ${can ? '' : 'disabled'}>Forge</button>`;
      return `<div class="craft-row"><div class="cr-ico">${a.icon}</div><div><div class="cr-name">${a.name} <span style="font-size:10px;opacity:.7">(${a.slot} · ${a.axis})</span></div><div class="cr-desc">${a.desc}</div><div class="cr-cost">${costs}</div></div>${act}</div>`;
    }).join('');

    invViewAug.innerHTML = `
      <div class="aug-card" style="overflow-y:auto">
        <h3>Tech vs. Magic Resonance</h3>
        <div style="font-size:12.5px;font-weight:800;color:${modeColor}">${r.mode === 'INTERFERENCE' ? '⚠ TECH / MAGIC INTERFERENCE' : `● ${r.mode} ALIGNMENT`}${b.interfReduce > 0 ? ` · -${Math.round(b.interfReduce * 100)}% Dampening` : ''}</div>
        <div class="res-meter"><div class="res-t" style="width:${tPct}%"></div><div class="res-m" style="width:${mPct}%"></div></div>
        <div class="m-row">
          <span class="m-chip" style="color:#fbbf24">⚙ Tech ${r.techLoad.toFixed(1)} (${Math.round(r.techEff * 100)}%)</span>
          <span class="m-chip" style="color:#c084fc">✦ Magic ${r.magicLoad.toFixed(1)} (${Math.round(r.magicEff * 100)}%)</span>
        </div>
        <h3>7-Layer Augment Paper-Doll</h3>
        <div class="aug-grid">${paperDoll}</div>
        <h3>Active Synergies</h3>
        <div class="m-row">${synHtml}</div>
        <div class="m-row" style="margin-top:2px">
          <span class="m-chip">❤ ${s.maxHealth}</span>
          <span class="m-chip">⚡ ${s.maxStamina}</span>
          <span class="m-chip">✦ ${s.maxMana}</span>
          <span class="m-chip">🛠 ×${b.toolMult.toFixed(2)}</span>
          <span class="m-chip">🔮 ×${b.spellMult.toFixed(2)}</span>
          <span class="m-chip">🏃 ×${b.moveMult.toFixed(2)}</span>
        </div>
      </div>
      <div class="aug-card" style="overflow:hidden">
        <h3>Augment &amp; Rare-Combo Forge</h3>
        <div style="flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px">${forgeRows}</div>
      </div>
    `;
  }

  invViewAug?.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const un = e.target.closest('[data-unequip]');
    if (un) {
      player.equipAugment(un.dataset.unequip, null);
      sync(); syncAugmentView(); onMachineChanged?.();
      return;
    }
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.augCraft) {
      if (player.craftAugment(btn.dataset.augCraft)) {
        onCraft?.(); sync(); syncAugmentView(); onMachineChanged?.();
      }
    } else if (btn.dataset.augEquip) {
      const a = AUGMENTS[btn.dataset.augEquip];
      const slot = a.slot === 'ring' ? (!player.state.augments.ring1 ? 'ring1' : !player.state.augments.ring2 ? 'ring2' : 'ring1') : a.slot;
      if (player.equipAugment(slot, a.id)) {
        sync(); syncAugmentView(); onMachineChanged?.();
      }
    }
  });

  function syncInventory() {
    if (!invOpen) return;
    const s = player.state;
    const matches = (def) => {
      if (!def) return axisFilter === 'all' && !searchQuery;
      if (axisFilter !== 'all' && (def.axis || 'neutral') !== axisFilter) return false;
      if (searchQuery && !def.name.toLowerCase().includes(searchQuery) && !(def.desc || '').toLowerCase().includes(searchQuery)) return false;
      return true;
    };
    for (let i = 0; i < SLOT_COUNT; i++) {
      const stack = s.slots[i];
      const def = stack ? ITEMS[stack.id] : null;
      const el = invSlotEls[i];
      el.ico.textContent = def ? def.icon : '';
      el.cnt.textContent = def && def.maxStack > 1 && stack.count > 0 ? String(stack.count) : '';
      el.root.classList.toggle('picked', i === pickSlot);
      el.root.classList.toggle('dim', Boolean(def && !matches(def)));
      el.root.classList.toggle('ax-tech', def?.axis === 'tech');
      el.root.classList.toggle('ax-magic', def?.axis === 'magic');
    }
    for (const row of recipeRows) {
      const outDef = ITEMS[row.recipe.out];
      row.root.hidden = !matches(outDef);
      const ok = player.hasIngredients(row.recipe.cost);
      row.btn.disabled = !ok;
      row.costEl.innerHTML = Object.entries(row.recipe.cost)
        .map(([id, need]) => {
          const have = player.countItem(id);
          const item = ITEMS[id];
          return `<span class="${have >= need ? 'ok' : 'no'}">${item.icon} ${have}/${need}</span>`;
        })
        .join('');
    }
  }

  let lastSel = -1, lastStatus = '', lastLoot = '';
  let lastHp = -1, lastSta = -1, lastMp = -1, lastExh = false;
  let lastTargetId = '', lastTargetHp = -1;

  function setTarget(node) {
    if (!node || invOpen) {
      if (lastTargetId !== '') {
        lastTargetId = '';
        targetBox.hidden = true;
      }
      return;
    }
    if (node.id !== lastTargetId || node.hp !== lastTargetHp) {
      lastTargetId = node.id;
      lastTargetHp = node.hp;
      targetBox.hidden = false;
      targetName.textContent = node.name;
      targetHint.textContent =
        node.type === 'tree' ? '[LMB] Chop' :
        node.type === 'crystal' ? '[LMB] Harvest' :
        node.type === 'fauna' ? '[LMB] Hunt' :
        node.type === 'workbench' ? '[E] Open Workbench' :
        node.type === 'hub' ? '[E] Open Research Hub' :
        node.type === 'raft' ? '[E] Board Sailing Raft' :
        node.type === 'tank' ? '[E] Drive Armored Tank' :
        node.type === 'booster' ? '[E] Orbital Launch Control' :
        node.type === 'stardrive' ? '[E] Star-Drive Telemetry' :
        node.type === 'alembic' ? '[E] Brew Alchemical Potions' :
        node.type === 'plan_gate' ? '[E] Open Planetary Gate' :
        node.type === 'sanctuary' ? '[E] Commune with Spirits' :
        node.type === 'planar_altar' ? '[E] Planar Communion Altar' :
        node.type === 'ruin' ? (node.scanned ? '[E] Read Archive (Scanned)' : '[E] Scan Ancient Archive') :
        node.type === 'machine' ? '[E] Configure / Collect' :
        '[LMB] Mine';
      const damaged = node.hp < node.maxHp;
      targetHpWrap.hidden = !damaged;
      if (damaged) targetHpFill.style.transform = `scaleX(${Math.max(0, node.hp / node.maxHp)})`;
    }
  }

  function sync() {
    const s = player.state;
    const hp = Math.round(s.health);
    const sta = Math.round(s.stamina);
    const mp = Math.round(s.mana);

    if (hp !== lastHp) {
      lastHp = hp;
      hpFill.style.transform = `scaleX(${s.health / s.maxHealth})`;
      hpVal.textContent = `${hp}/${s.maxHealth}`;
    }
    if (sta !== lastSta || s.exhausted !== lastExh) {
      lastSta = sta;
      lastExh = s.exhausted;
      staFill.style.transform = `scaleX(${s.stamina / s.maxStamina})`;
      staVal.textContent = `${sta}/${s.maxStamina}`;
      staBar.classList.toggle('exhausted', s.exhausted);
    }
    if (mp !== lastMp) {
      lastMp = mp;
      mpFill.style.transform = `scaleX(${s.mana / s.maxMana})`;
      mpVal.textContent = `${mp}/${s.maxMana}`;
    }

    for (let i = 0; i < 9; i++) {
      const stack = s.slots[i];
      const def = stack ? ITEMS[stack.id] : null;
      const slot = slotEls[i];
      const ico = def ? def.icon : '';
      const cnt = def && def.maxStack > 1 && stack.count > 0 ? String(stack.count) : '';
      if (slot.ico.textContent !== ico) slot.ico.textContent = ico;
      if (slot.cnt.textContent !== cnt) slot.cnt.textContent = cnt;
      if (lastSel !== s.selected) slot.root.classList.toggle('active', i === s.selected);
      slot.root.title = def ? def.name : `Empty Slot ${i + 1}`;
    }
    lastSel = s.selected;

    const selDef = player.getSlotDef(s.selected);
    const label = s.statusMsg || (selDef ? selDef.name : '');
    if (label !== lastStatus) {
      lastStatus = label;
      statusEl.textContent = label;
    }

    if (s.lootToast !== lastLoot) {
      lastLoot = s.lootToast;
      lootEl.textContent = s.lootToast;
      lootEl.classList.toggle('show', !!s.lootToast);
    }

    const sc = 1 + s.hitPulse * 0.42;
    crosshairEl.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(2)})`;

    // Underwater breath bar & red damage vignette
    const showO2 = s.oxygen < 99.5;
    if (o2Bar.hidden === showO2) o2Bar.hidden = !showO2;
    if (showO2) {
      o2Fill.style.transform = `scaleX(${s.oxygen / s.maxOxygen})`;
      o2Val.textContent = `${Math.round(s.oxygen)}%`;
      o2Bar.classList.toggle('low', s.oxygen < 25);
    }
    dmgFlash.style.opacity = s.damagePulse > 0.01 ? s.damagePulse.toFixed(2) : '0';
  }

  let lastActionTxt = '';
  function syncActionHint(txt) {
    if (!txt) {
      if (!actionPill.hidden) actionPill.hidden = true;
      lastActionTxt = '';
      return;
    }
    actionPill.hidden = false;
    if (txt !== lastActionTxt) {
      lastActionTxt = txt;
      actionPill.textContent = txt;
    }
  }

  let lastBuildKey = '';
  function syncBuild(active, pieceIdx, snapped, mode = 'snap', locked = false, yOff = 0, beltInfo = null) {
    buildBar.hidden = !active || invOpen;
    if (buildBar.hidden) { hideTip(); return; }
    const p = BUILD_PIECES[pieceIdx];
    const costObj = (beltInfo && beltInfo.cost) || p.cost;
    const costStr = player.state.creative
      ? '<span class="ok">✦ CREATIVE (FREE)</span>'
      : Object.entries(costObj)
        .map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
        })
        .join(' ');
    const yStr = Math.abs(yOff) > 0.01 ? `${yOff > 0 ? '+' : ''}${yOff.toFixed(2)}m` : '';
    const bKey = beltInfo ? `${beltInfo.phase}:${beltInfo.snapLabel || ''}:${beltInfo.segs || 0}` : '';
    const key = `${pieceIdx}:${snapped}:${mode}:${locked}:${yStr}:${costStr}:${bKey}`;
    if (key === lastBuildKey) return;
    lastBuildKey = key;
    buildBtns.forEach((b, i) => b.classList.toggle('active', i === pieceIdx));
    if (beltInfo) {
      if (beltInfo.phase === 'drag') {
        const dst = beltInfo.snapLabel || 'Ground';
        const tag = `<span class="bp-tag mode-lock">DRAG BELT → ${dst}</span>`;
        buildInfoEl.innerHTML = `<div class="bp-meta">${tag} <strong>${p.name} (${beltInfo.segs || 0} segs)</strong> ${costStr}</div><div class="bp-hint">[LMB] Connect &amp; Build · [RMB / Esc] Cancel Belt</div>`;
      } else {
        const tag = beltInfo.snapLabel ? `<span class="bp-tag">SNAP: ${beltInfo.snapLabel}</span>` : `<span class="bp-tag">BELT START</span>`;
        buildInfoEl.innerHTML = `<div class="bp-meta">${tag} <strong>${p.name}</strong> ${costStr}</div><div class="bp-hint">[LMB] Anchor on OUT port (amber), belt, or ground · [Z/C] Piece · [X] Dismantle</div>`;
      }
      return;
    }
    const modeTag = `<span class="bp-tag mode-${mode}">${mode.toUpperCase()}</span>`;
    const lockTag = locked ? `<span class="bp-tag mode-lock">LOCKED</span>` : '';
    const yTag = yStr ? `<span class="bp-tag">${yStr}</span>` : '';
    buildInfoEl.innerHTML = `<div class="bp-meta">${modeTag}${lockTag}${yTag} <strong>${p.name}</strong> ${costStr}</div><div class="bp-hint">[G] Mode · [Z/C] Piece · [R/Shift+R] Rot · [-/=] Elev · [V+Arrows] Lock/Nudge · [X] Dismantle</div>`;
  }

  let lastPowerStr = '';
  function syncPower(grid) {
    if (!grid || grid.machineCount === 0) {
      if (!powerPill.hidden) powerPill.hidden = true;
      return;
    }
    powerPill.hidden = false;
    const pct = Math.round(grid.eff * 100);
    const txt = `⚡ ${grid.demand}/${grid.gen} W · ${pct}%`;
    if (txt !== lastPowerStr) {
      lastPowerStr = txt;
      powerPill.textContent = txt;
      powerPill.className = grid.gen === 0 && grid.demand > 0 ? 'dead' : grid.demand > grid.gen ? 'warn' : '';
    }
  }

  let openMachine = null;
  let lastMachGrid = null;
  let lastMachHtml = '';
  function setMachineOpen(b, grid) {
    openMachine = b || null;
    lastMachGrid = grid || null;
    machModal.hidden = !openMachine;
    lastMachHtml = '';
    if (openMachine) syncMachine(grid);
  }

  machBody.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !openMachine) return;
    const btn = e.target.closest('button');
    if (!btn) return;
    e.preventDefault();
    const b = openMachine;
    if (btn.dataset.wbCraft) {
      if (player.craftWorkbench(btn.dataset.wbCraft)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.resUnlock) {
      if (player.completeResearch(btn.dataset.resUnlock)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
        onMachineChanged?.();
      }
      return;
    }
    if (btn.dataset.launchNorth) {
      player.state.capstones.north = true;
      player.addItem('mech_frame', 2);
      player.addItem('steel_plate', 4);
      player.addItem('slag_lens', 1);
      player.showLoot('🚀 Orbital Survey Complete! (+2 Mech Frame · +4 Steel · North Capstone Unlocked)', 3.2);
      onCraft?.();
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
      return;
    }
    if (btn.dataset.victory) {
      const path = btn.dataset.victory;
      onCraft?.();
      setMachineOpen({ id: 'victory', type: 'victory', path }, lastMachGrid);
      return;
    }
    if (btn.dataset.newWorld) {
      onNewWorld?.();
      return;
    }
    if (btn.dataset.calibSouth) {
      player.state.capstones.south = true;
      player.addItem('optic_chip', 2);
      player.addItem('photonic_paste', 2);
      player.addItem('static_quartz', 2);
      player.showLoot('🌌 Interstellar Star-Charts Calibrated! (+2 Photonic Chips · South Capstone Unlocked)', 3.2);
      onCraft?.();
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
      return;
    }
    if (btn.dataset.victory) {
      const path = btn.dataset.victory;
      onCraft?.();
      setMachineOpen({ id: 'victory', type: 'victory', path }, lastMachGrid);
      return;
    }
    if (btn.dataset.newWorld) {
      onNewWorld?.();
      return;
    }
    if (btn.dataset.alBrew) {
      const r = ALCHEMY_RECIPES.find((x) => x.id === btn.dataset.alBrew);
      if (r && player.hasIngredients(r.cost) && player.consumeIngredients(r.cost)) {
        player.addItem(r.out, r.count);
        const def = ITEMS[r.out];
        player.showLoot(`⚗️ Brewed +${r.count} ${def.icon} ${def.name}`);
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.gateTp) {
      player.state.capstones.west = true;
      const [tx, ty, tz] = btn.dataset.gateTp.split(',').map(Number);
      onGateTeleport?.(tx, ty, tz);
      onMachineClose?.();
      return;
    }
    if (btn.dataset.unlockWest) {
      player.state.capstones.west = true;
      player.addItem('mana_core', 2);
      player.addItem('void_salt', 2);
      player.showLoot('🌀 Planetary Gate Anchored! (+2 Mana Core · West Capstone Unlocked)', 3.0);
      onCraft?.();
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
      return;
    }
    if (btn.dataset.victory) {
      const path = btn.dataset.victory;
      onCraft?.();
      setMachineOpen({ id: 'victory', type: 'victory', path }, lastMachGrid);
      return;
    }
    if (btn.dataset.newWorld) {
      onNewWorld?.();
      return;
    }
    if (btn.dataset.communeSanc) {
      player.state.health = player.state.maxHealth;
      player.state.stamina = player.state.maxStamina;
      player.state.mana = player.state.maxMana;
      player.state.oxygen = player.state.maxOxygen;
      player.addItem('spirit_dew', 1);
      player.showLoot('🌳 Spirits Renewed You (Full Vitals +1 💧 Spirit Dew)', 2.4);
      onCraft?.();
      sync();
      return;
    }
    if (btn.dataset.attuneEast) {
      player.state.capstones.east = true;
      player.addItem('mana_core', 2);
      player.addItem('spirit_dew', 2);
      player.addItem('root_heart', 1);
      player.showLoot('✨ Distant Planes Contacted! (+2 Mana Core · East Capstone Unlocked)', 3.2);
      onCraft?.();
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
      return;
    }
    if (btn.dataset.victory) {
      const path = btn.dataset.victory;
      onCraft?.();
      setMachineOpen({ id: 'victory', type: 'victory', path }, lastMachGrid);
      return;
    }
    if (btn.dataset.newWorld) {
      onNewWorld?.();
      return;
    }
    if (b.type === 'hub') {
      machSub.textContent = 'Orbital Research Milestones · E / Esc to close';
      const rows = RESEARCH_TIERS.map((r) => {
        const done = player.state.research[r.id];
        const can = !done && player.hasIngredients(r.cost);
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon} ${have}/${need}</span>`;
        }).join('');
        const actBtn = done
          ? `<button class="m-btn" disabled>✓ Unlocked</button>`
          : `<button class="m-btn primary" data-res-unlock="${r.id}" ${can ? '' : 'disabled'}>Unlock</button>`;
        return `<div class="craft-row"><div class="cr-ico">${r.icon}</div><div><div class="cr-name">${r.name}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        machBody.innerHTML = html;
      }
      return;
    }
    const st = ensureMachineState(b);
    if (btn.dataset.rec) {
      st.recipe = btn.dataset.rec;
      st.progress = 0;
      lastMachHtml = '';
      syncMachine(lastMachGrid);
      onMachineChanged?.();
    } else if (btn.dataset.dep) {
      const id = btn.dataset.dep;
      const amt = Math.min(player.countItem(id), 10);
      if (amt > 0 && player.consumeIngredients({ [id]: amt })) {
        st.inBuf[id] = (st.inBuf[id] || 0) + amt;
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
        onMachineChanged?.();
      }
    } else if (btn.dataset.depStore) {
      const id = btn.dataset.depStore;
      const amt = Math.min(player.countItem(id), 10);
      if (amt > 0 && player.consumeIngredients({ [id]: amt })) {
        st.outBuf[id] = (st.outBuf[id] || 0) + amt;
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
        onMachineChanged?.();
      }
    } else if (btn.dataset.collectAll) {
      const parts = [];
      for (const [id, qty] of Object.entries(st.outBuf)) {
        if (qty <= 0) continue;
        const rem = player.addItem(id, qty);
        const got = qty - rem;
        if (got > 0) parts.push(`+${got} ${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id}`);
        if (rem <= 0) delete st.outBuf[id]; else st.outBuf[id] = rem;
      }
      if (parts.length) player.showLoot(parts.join(' · '));
      else player.setStatus('Inventory full!', 1.2);
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
    }
  });

  function syncMachine(grid) {
    if (!openMachine) return;
    lastMachGrid = grid || lastMachGrid;
    const b = openMachine;
    if (b.type === 'victory') {
      const isTech = b.path === 'tech';
      const s = player.state;
      const bCount = (getBuildings?.() || []).length;
      machTitle.textContent = isTech ? '🚀 INTERSTELLAR STARSHIP LAUNCHED' : '✨ INTERPLANAR GATE CROSSED';
      machSub.textContent = isTech ? 'Tech Axis Victory (North Iron Dominion × South Solaris Lattice)' : 'Magic Axis Victory (West Obsidian Conclave × East Verdant Communion)';
      const story = isTech
        ? 'Northern heavy-lift boosters thunder through the upper atmosphere, carrying the Solaris Lattice’s quantum Star-Drive Core intact into high orbit. As the booster stages separate, photonic navigation locks onto distant stars—breaking free of this solar system forever.'
        : 'Western obsidian gate geometry locks around the Eastern spirit-choir’s harmonic frequency. The veil parts without collapsing, revealing shimmering uncharted planes of existence—and you step across in the flesh.';
      const bothDone = s.capstones.north && s.capstones.south && s.capstones.west && s.capstones.east;
      const html = `
        <div class="m-sec">
          <div style="font-size:13px;color:#e8fbff;line-height:1.55;padding:10px 12px;border-radius:8px;background:#082232;border:1px solid ${isTech ? '#fbbf2466' : '#c084fc66'}">${story}</div>
        </div>
        <div class="m-sec">
          <h4>Expedition Summary</h4>
          <div class="m-row">
            <span class="m-chip">🏗 Structures Built: ${bCount}</span>
            <span class="m-chip">📜 Lore Codex: ${s.codex.length}/${LORE_ENTRIES.length}</span>
            <span class="m-chip">🧬 Augments Owned: ${s.ownedAugs.length}</span>
            <span class="m-chip">👑 ${bothDone ? 'Dual-Axis Grandmaster!' : '1 of 2 Axis Paths Completed'}</span>
          </div>
        </div>
        <div class="m-row" style="justify-content:flex-end;margin-top:6px">
          <button class="m-btn" id="btn-cont-world" onclick="document.getElementById('mach-close').click()">Continue Exploring</button>
          <button class="m-btn primary" data-new-world="1">🌍 Chart New Planet (New Seed)</button>
        </div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        machBody.innerHTML = html;
      }
      return;
    }
    if (b.type === 'codex') {
      machTitle.textContent = '📜 Lore Codex & Cultural Mastery';
      machSub.textContent = `${player.state.codex.length}/${LORE_ENTRIES.length} Archives Discovered · J / Esc to close`;
      const civCards = Object.values(CIV_META).map((c) => {
        const m = player.state.mastery[c.id] || 0;
        const pct = Math.min(100, Math.round((m / 3) * 100));
        return `<div class="m-chip" style="border-color:${c.color}66"><span>${c.icon}</span><strong>${c.name} (${c.dir})</strong><span style="color:${c.color}">Mastery ${m}/3 (${pct}%)</span></div>`;
      }).join('');
      const entries = LORE_ENTRIES.map((e) => {
        const found = player.state.codex.includes(e.id);
        const c = CIV_META[e.civ];
        const tag = e.margin ? `${e.margin} War Zone` : `${c.dir} · Ring ${e.ring}`;
        if (!found) {
          return `<div class="craft-row" style="opacity:.5"><div class="cr-ico">🔒</div><div><div class="cr-name">Undiscovered Archive (${tag})</div><div class="cr-desc">Explore ${e.margin ? `the ${e.margin} diagonal war-zone margin` : `${c.name} (${c.dir}, Ring ${e.ring})`} and scan ruins with [E]</div></div></div>`;
        }
        return `<div class="craft-row" style="grid-template-columns:32px 1fr"><div class="cr-ico">${c.icon}</div><div><div class="cr-name">${e.title} <span style="color:${c.color};font-size:11px">(${tag})</span></div><div class="cr-desc" style="color:#d7f3fa;margin-top:3px;line-height:1.4">${e.text}</div></div></div>`;
      }).join('');
      const html = `<div class="m-sec"><h4>Cultural Mastery</h4><div class="m-row">${civCards}</div></div><div class="m-sec"><h4>Discovered Archives</h4><div style="display:flex;flex-direction:column;gap:7px;max-height:46vh;overflow-y:auto;padding-right:4px">${entries}</div></div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        machBody.innerHTML = html;
      }
      return;
    }
    const def = PIECE_MAP[b.type];
    machTitle.textContent = `${def.icon} ${def.name}`;
    if (b.type === 'workbench') {
      machSub.textContent = 'Tier-2 Forging & Permanent Upgrades · E / Esc to close';
      const rows = WORKBENCH_RECIPES.map((r) => {
        const owned = r.upgrade && player.state.upgrades[r.upgrade];
        const can = !owned && player.hasIngredients(r.cost);
        const ico = r.upgrade ? r.icon : ITEMS[r.out].icon;
        const nm = r.upgrade ? r.name : ITEMS[r.out].name;
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon} ${have}/${need}</span>`;
        }).join('');
        const actBtn = owned
          ? `<button class="m-btn" disabled>✓ Equipped</button>`
          : `<button class="m-btn primary" data-wb-craft="${r.id}" ${can ? '' : 'disabled'}>${r.upgrade ? 'Equip' : 'Craft'}</button>`;
        return `<div class="craft-row"><div class="cr-ico">${ico}</div><div><div class="cr-name">${nm}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:7px;max-height:56vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        machBody.innerHTML = html;
      }
      return;
    }
    if (b.type === 'hub') {
      machSub.textContent = 'Orbital Research Milestones · E / Esc to close';
      const rows = RESEARCH_TIERS.map((r) => {
        const done = player.state.research[r.id];
        const can = !done && player.hasIngredients(r.cost);
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon} ${have}/${need}</span>`;
        }).join('');
        const actBtn = done
          ? `<button class="m-btn" disabled>✓ Unlocked</button>`
          : `<button class="m-btn primary" data-res-unlock="${r.id}" ${can ? '' : 'disabled'}>Unlock</button>`;
        return `<div class="craft-row"><div class="cr-ico">${r.icon}</div><div><div class="cr-name">${r.name}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        machBody.innerHTML = html;
      }
      return;
    }
    const st = ensureMachineState(b);
    const rec = getRecipe(b);
    const localGrid = grid?.nodeGrid?.get(b.id) || grid;
    const pct = localGrid ? Math.round(localGrid.eff * 100) : 0;
    machSub.textContent = localGrid ? `Network ⚡ ${localGrid.demand}/${localGrid.gen} W (${pct}%) · E / Esc to close` : 'E / Esc to close';

    let html = '';
    if (b.type === 'generator') {
      const sz = localGrid?.size || 1;
      const outW = player.state.research.t2 ? 60 : 40;
      html = `<div class="m-sec"><h4>Electrical Output</h4><div class="m-row"><span class="m-chip">⚡ Generating +${outW} W Clean Wind Electricity</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'} (auto-links within 26 m)</span></div></div>`;
    } else if (b.type === 'fission') {
      const sz = localGrid?.size || 1;
      html = `<div class="m-sec"><h4>Nuclear Fission Output</h4><div class="m-row"><span class="m-chip" style="color:#fbbf24">☢️ Generating +220 W Heavy Industrial Power</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'} (auto-links ≤ 26 m)</span></div></div>`;
    } else if (b.type === 'turret') {
      html = `<div class="m-sec"><h4>Automated Gun Emplacement (-20 W)</h4><div class="m-row"><span class="m-chip">${localGrid && localGrid.eff > 0.2 ? '🎯 ARMED — Tracking predators within 28 m' : '⚠ OFFLINE — Connect ⚡ Power within 20 m'}</span></div></div>`;
    } else if (b.type === 'solar') {
      const sz = localGrid?.size || 1;
      const curW = Math.round(85 * (grid?.sunFactor ?? 1));
      html = `<div class="m-sec"><h4>Solaris Photovoltaic Array</h4><div class="m-row"><span class="m-chip" style="color:#38bdf8">☀️ Current Output: +${curW} / 85 W (${Math.round((grid?.sunFactor ?? 1) * 100)}% daylight)</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'}</span></div></div>`;
    } else if (b.type === 'drone_hub') {
      const outs = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const outHtml = outs.map(([id, q]) => `<span class="m-chip">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
      html = `
        <div class="m-sec">
          <h4>Autonomous Solaris Drone (-25 W)</h4>
          <div class="m-row"><span class="m-chip">${localGrid && localGrid.eff > 0.2 ? '🛸 ACTIVE — Patrolling 34 m (zaps predators & gathers Silicon/Ore)' : '⚠ OFFLINE — Connect ⚡ Power within 20 m'}</span></div>
        </div>
        <div class="m-sec">
          <h4>Drone Salvage Buffer</h4>
          <div class="m-row">${outHtml || '<span class="m-chip">Empty</span>'}</div>
          <div class="m-row"><button class="m-btn primary" data-collect-all="1" ${outs.length ? '' : 'disabled'}>Collect All</button></div>
        </div>`;
    } else if (b.type === 'alembic') {
      const rows = ALCHEMY_RECIPES.map((r) => {
        const def = ITEMS[r.out];
        const can = player.hasIngredients(r.cost);
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
        }).join('');
        return `<div class="craft-row"><div class="cr-ico">${def.icon}</div><div><div class="cr-name">${def.name} ×${r.count}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div><button class="m-btn primary" data-al-brew="${r.id}" ${can ? '' : 'disabled'}>Brew</button></div>`;
      }).join('');
      html = `<div class="m-sec"><h4>Obsidian Conclave Alchemy</h4><div style="display:flex;flex-direction:column;gap:6px">${rows}</div></div>`;
    } else if (b.type === 'plan_gate') {
      const done = player.state.capstones.west;
      const magicReady = player.state.capstones.west && player.state.capstones.east;
      const allGates = (getBuildings?.() || []).filter((g) => g.type === 'plan_gate' && g.id !== b.id);
      const destBtns = allGates.map((g, idx) =>
        `<button class="m-btn primary" data-gate-tp="${g.x.toFixed(1)},${(g.y + 1.8).toFixed(1)},${g.z.toFixed(1)}">🌀 Gate #${idx + 1} (${Math.round(g.x)}, ${Math.round(g.z)})</button>`
      ).join('');
      html = `
        <div class="m-sec">
          <h4>Obsidian Conclave Planetary Gate (West Capstone)</h4>
          <div class="m-row"><span class="m-chip">${done ? '✅ West Gate Mastered' : '🌀 Spatial Arch Active'}</span><span class="m-chip">${player.state.capstones.east ? '✅ East Planar Lock Ready' : '🔒 Needs East Planar Altar'}</span></div>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.45">
            Western obsidian arches step cleanly across any distance on this planet, but collapse if aimed beyond the sky. Combine with an <b>East (Verdant Communion) Planar Altar</b> to open an Interplanar Gate.
          </div>
          <div class="m-row">
            ${destBtns || '<span class="m-chip">Place a second Planetary Gate elsewhere to link instant fast-travel</span>'}
            <button class="m-btn" data-gate-tp="0,4,0">🏝 Warp to Origin</button>
            ${done ? '' : '<button class="m-btn primary" data-unlock-west="1">🌀 Attune Gate Keystone</button>'}
            ${magicReady ? '<button class="m-btn primary" data-victory="magic">✨ Step Through Interplanar Gate (Victory)</button>' : ''}
          </div>
        </div>`;
    } else if (b.type === 'sanctuary') {
      html = `
        <div class="m-sec">
          <h4>Verdant Communion Spirit Sanctuary (20 m Aura)</h4>
          <div class="m-row"><span class="m-chip">🌿 +6 HP/s &amp; +12 MP/s Renewal Aura</span><span class="m-chip">🕊 Repels Predators within 20 m</span></div>
          <div class="m-row"><button class="m-btn primary" data-commune-sanc="1">🌳 Commune with Ancestral Spirits</button></div>
        </div>`;
    } else if (b.type === 'planar_altar') {
      const done = player.state.capstones.east;
      const magicReady = player.state.capstones.west && player.state.capstones.east;
      html = `
        <div class="m-sec">
          <h4>Verdant Communion Planar Altar (East Capstone)</h4>
          <div class="m-row"><span class="m-chip">${done ? '✅ East Planar Lock Ready' : '✨ Ready for Planar Harmonic Contact'}</span><span class="m-chip">${player.state.capstones.west ? '✅ West Gate Mastered' : '🔒 Needs West Planetary Gate'}</span></div>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.45">
            Eastern spirit-choirs can hear and draw energy from distant planes of existence, yet cannot forge a physical doorway to cross in the flesh. Combine with a <b>West (Obsidian Conclave) Planetary Gate</b> to step across planes.
          </div>
          <div class="m-row">
            <button class="m-btn primary" data-attune-east="1">✨ Commune with Distant Planes</button>
            ${magicReady ? '<button class="m-btn primary" data-victory="magic">✨ Step Through Interplanar Gate (Victory)</button>' : ''}
          </div>
        </div>`;
    } else if (b.type === 'stardrive') {
      const done = player.state.capstones.south;
      const techReady = player.state.capstones.north && player.state.capstones.south;
      html = `
        <div class="m-sec">
          <h4>Solaris Quantum Star-Drive Core (South Capstone)</h4>
          <div class="m-row"><span class="m-chip">${done ? '✅ South Star-Drive Calibrated' : '🌌 Ready for Photonic Calibration'}</span><span class="m-chip">${player.state.capstones.north ? '✅ North Booster Ready' : '🔒 Needs North Orbital Booster'}</span></div>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.45">
            Solaris photonic computers can plot zero-drift interstellar jumps, yet their ultralight frames cannot survive atmospheric exit alone. Combine with the <b>North (Iron Dominion) Orbital Heavy-Lift Booster</b> to launch an Interstellar Starship.
          </div>
          <div class="m-row">
            <button class="m-btn primary" data-calib-south="1">🌌 Calibrate Star-Drive Core</button>
            ${techReady ? '<button class="m-btn primary" data-victory="tech">🚀 Launch Interstellar Starship (Victory)</button>' : ''}
          </div>
        </div>`;
    } else if (b.type === 'booster') {
      const done = player.state.capstones.north;
      const techReady = player.state.capstones.north && player.state.capstones.south;
      html = `
        <div class="m-sec">
          <h4>Iron Dominion Heavy-Lift Silo (North Capstone)</h4>
          <div class="m-row"><span class="m-chip">${done ? '✅ North Orbital Lift Ready' : '🚀 Ready for Local Orbital Survey'}</span><span class="m-chip">${player.state.capstones.south ? '✅ South Star-Drive Calibrated' : '🔒 Needs South Star-Drive Core'}</span></div>
          <div style="font-size:12px;color:#cbd5e1;line-height:1.45">
            Northern heavy-lift boosters can haul massive hulls into orbit and survey nearby moons, but analog relays cannot navigate past this solar system. Combine with the <b>South (Solaris Lattice) Star-Drive Core</b> to escape into interstellar space.
          </div>
          <div class="m-row">
            <button class="m-btn primary" data-launch-north="1">🚀 Launch Orbital Survey</button>
            ${techReady ? '<button class="m-btn primary" data-victory="tech">🚀 Launch Interstellar Starship (Victory)</button>' : ''}
          </div>
        </div>`;
    } else if (b.type === 'spire') {
      html = `<div class="m-sec"><h4>Arcane Resonance Aura (Wireless · 16 m Radius)</h4><div class="m-row"><span class="m-chip">✦ +35% Overclock on nearby Miners, Smelters &amp; Constructors</span><span class="m-chip">💎 +18 MP/s Personal Mana Recharge nearby</span><span class="m-chip">💡 Wide Arcane Night Light (26 m)</span></div></div>`;
    } else if (b.type === 'pole') {
      const sz = localGrid?.size || 1;
      html = `<div class="m-sec"><h4>Power Relay Network</h4><div class="m-row"><span class="m-chip">⚡ ${localGrid ? `${localGrid.demand}/${localGrid.gen} W (${pct}%)` : '0/0 W'}</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'} · Chains poles ≤ 26 m &amp; machines ≤ 20 m</span></div></div>`;
    } else if (b.type === 'splitter') {
      const buf = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const chips = buf.map(([id, q]) => `<span class="m-chip">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
      html = `<div class="m-sec"><h4>Conveyor Splitter (1 IN → 3 OUT Round-Robin)</h4><div class="m-row">${chips || '<span class="m-chip">Buffer empty — connect 1 IN belt &amp; up to 3 OUT belts</span>'}</div></div>`;
    } else if (b.type === 'conveyor') {
      const cap = Math.max(3, Math.floor((b.length || 3.0) / 0.95));
      const items = st.items.map((it) => `<span class="m-chip">${ITEMS[it.id]?.icon || ''} ${ITEMS[it.id]?.name || it.id}</span>`).join('');
      html = `<div class="m-sec"><h4>Belt Cargo (${st.items.length}/${cap})</h4><div class="m-row">${items || '<span class="m-chip">Empty — transports items from OUT port to IN port</span>'}</div></div>`;
    } else if (b.type === 'storage') {
      const stored = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const chips = stored.map(([id, q]) => `<span class="m-chip">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
      const invMats = [];
      for (const id of Object.keys(ITEMS)) {
        if (ITEMS[id].maxStack > 1 && player.countItem(id) > 0) invMats.push(id);
      }
      const depBtns = invMats.map((id) => `<button class="m-btn" data-dep-store="${id}">+ ${ITEMS[id].icon} ${ITEMS[id].name} (${player.countItem(id)})</button>`).join('');
      html = `
        <div class="m-sec">
          <h4>Stored Items</h4>
          <div class="m-row">${chips || '<span class="m-chip">Empty</span>'}</div>
          <div class="m-row"><button class="m-btn primary" data-collect-all="1" ${stored.length ? '' : 'disabled'}>Collect All</button></div>
        </div>
        <div class="m-sec">
          <h4>Deposit From Inventory</h4>
          <div class="m-row">${depBtns || '<span class="m-chip">No stackable items in backpack</span>'}</div>
        </div>
      `;
    } else {
      // miner / smelter / assembler
      const recs = MACHINE_RECIPES[b.type] || [];
      const recBtns = recs.map((r) => `<button class="m-btn ${r.id === rec.id ? 'active' : ''}" data-rec="${r.id}">${r.name}</button>`).join('');
      const inEntries = Object.entries(rec.in);
      const inHtml = inEntries.length
        ? inEntries.map(([id, need]) => {
            const inB = st.inBuf[id] || 0;
            const have = player.countItem(id);
            return `<span class="m-chip">${ITEMS[id].icon} ${ITEMS[id].name}: ${inB} buffered (uses ${need}/craft)</span>` +
              (have > 0 ? `<button class="m-btn" data-dep="${id}">+ Deposit (${Math.min(have, 10)})</button>` : '');
          }).join('')
        : '<span class="m-chip">Automatic extraction (no input required)</span>';
      const outs = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const outHtml = outs.map(([id, q]) => `<span class="m-chip">${ITEMS[id].icon} ${ITEMS[id].name} ×${q}</span>`).join('');
      html = `
        <div class="m-sec">
          <h4>Production Progress ${localGrid && localGrid.eff <= 0 ? '· NO ELECTRICITY (Connect ⚡ Generator or 🔌 Pole ≤ 20 m)' : st.overclocked ? '· ✦ +35% MANA OVERCLOCK' : ''}</h4>
          <div class="m-prog-wrap"><div class="m-prog-fill"></div></div>
        </div>
        <div class="m-sec"><h4>Recipe</h4><div class="m-row">${recBtns}</div></div>
        <div class="m-sec"><h4>Input Buffer</h4><div class="m-row">${inHtml}</div></div>
        <div class="m-sec">
          <h4>Output Buffer</h4>
          <div class="m-row">${outHtml || '<span class="m-chip">Empty</span>'}</div>
          <div class="m-row"><button class="m-btn primary" data-collect-all="1" ${outs.length ? '' : 'disabled'}>Collect All</button></div>
        </div>
      `;
    }

    if (html !== lastMachHtml) {
      lastMachHtml = html;
      machBody.innerHTML = html;
    }
    const progFill = machBody.querySelector('.m-prog-fill');
    if (progFill) progFill.style.transform = `scaleX(${(st.progress || 0).toFixed(3)})`;
  }

  let lastResStr = '';
  function syncResonance(r) {
    if (!resPill || !r || (r.techLoad <= 0.1 && r.magicLoad <= 0.1)) {
      if (resPill && !resPill.hidden) resPill.hidden = true;
      lastResStr = '';
      return;
    }
    resPill.hidden = false;
    const txt = r.mode === 'INTERFERENCE'
      ? `⚠ INTERFERENCE · T:${Math.round(r.techEff * 100)}% M:${Math.round(r.magicEff * 100)}%`
      : r.mode === 'TECH'
        ? `⚙ TECH ${Math.round(r.techEff * 100)}%`
        : `✦ MAGIC ${Math.round(r.magicEff * 100)}%`;
    if (txt !== lastResStr) {
      lastResStr = txt;
      resPill.textContent = txt;
      resPill.className = r.mode === 'INTERFERENCE' ? 'interf' : r.mode === 'TECH' ? 'tech' : 'magic';
    }
  }

  sync();
  return { sync, syncInventory, setInventoryOpen, setTarget, syncBuild, syncPower, syncResonance, syncActionHint, setMachineOpen, syncMachine };
}
