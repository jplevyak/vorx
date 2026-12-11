// ============================================================================
// first-person HUD, target prompt, inventory & crafting modal
// ============================================================================
import { ITEMS, RECIPES, WORKBENCH_RECIPES, RESEARCH_TIERS } from '../game/items.js';
import { SLOT_COUNT } from '../game/player.js';
import { BUILD_PIECES, PIECE_MAP } from '../game/buildings.js';
import { MACHINE_RECIPES, ensureMachineState, getRecipe } from '../game/factory.js';

export function createHud(player, { onCraft, onInventoryClose, onSelectBuildPiece, onMachineClose, onMachineChanged } = {}) {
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
  const machModal = document.getElementById('mach-modal');
  const machTitle = document.getElementById('mach-title');
  const machSub = document.getElementById('mach-sub');
  const machBody = document.getElementById('mach-body');
  const machCloseBtn = document.getElementById('mach-close');
  if (machCloseBtn) machCloseBtn.addEventListener('click', () => onMachineClose?.());

  const buildBtns = BUILD_PIECES.map((p, idx) => {
    if (idx > 0 && p.cat !== BUILD_PIECES[idx - 1].cat) {
      const sep = document.createElement('span');
      sep.className = 'bp-sep';
      buildPiecesEl.appendChild(sep);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bp-btn';
    b.textContent = p.icon;
    b.title = p.name;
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
    return { recipe: r, costEl: row.querySelector('.cr-cost'), btn };
  });

  if (invCloseBtn) {
    invCloseBtn.addEventListener('click', () => onInventoryClose?.());
  }

  let invOpen = false;
  function setInventoryOpen(open) {
    invOpen = open;
    pickSlot = -1;
    invModal.hidden = !open;
    if (open) syncInventory();
  }

  function syncInventory() {
    if (!invOpen) return;
    const s = player.state;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const stack = s.slots[i];
      const def = stack ? ITEMS[stack.id] : null;
      const el = invSlotEls[i];
      el.ico.textContent = def ? def.icon : '';
      el.cnt.textContent = def && def.maxStack > 1 && stack.count > 0 ? String(stack.count) : '';
      el.root.title = def ? `${def.name}${def.kind === 'food' ? ' (Right-click to use)' : ''}` : 'Empty';
      el.root.classList.toggle('picked', i === pickSlot);
    }
    for (const row of recipeRows) {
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
    if (buildBar.hidden) return;
    const p = BUILD_PIECES[pieceIdx];
    const costObj = (beltInfo && beltInfo.cost) || p.cost;
    const costStr = Object.entries(costObj)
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

  sync();
  return { sync, syncInventory, setInventoryOpen, setTarget, syncBuild, syncPower, syncActionHint, setMachineOpen, syncMachine };
}
