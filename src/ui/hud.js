// ============================================================================
// first-person HUD, target prompt, inventory & crafting modal
// ============================================================================
import { ITEMS, RECIPES } from '../game/items.js';
import { SLOT_COUNT } from '../game/player.js';
import { BUILD_PIECES } from '../game/buildings.js';

export function createHud(player, { onCraft, onInventoryClose, onSelectBuildPiece } = {}) {
  const hpFill = document.getElementById('hp-fill');
  const hpVal = document.getElementById('hp-val');
  const staFill = document.getElementById('sta-fill');
  const staVal = document.getElementById('sta-val');
  const mpFill = document.getElementById('mp-fill');
  const mpVal = document.getElementById('mp-val');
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

  const buildBtns = BUILD_PIECES.map((p, idx) => {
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
      targetHint.textContent = node.type === 'tree' ? '[LMB] Chop' : node.type === 'crystal' ? '[LMB] Harvest' : node.type === 'fauna' ? '[LMB] Hunt' : '[LMB] Mine';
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
  }

  let lastBuildKey = '';
  function syncBuild(active, pieceIdx, snapped, mode = 'snap', locked = false, yOff = 0) {
    buildBar.hidden = !active || invOpen;
    if (buildBar.hidden) return;
    const p = BUILD_PIECES[pieceIdx];
    const costStr = Object.entries(p.cost)
      .map(([id, need]) => {
        const have = player.countItem(id);
        return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
      })
      .join(' ');
    const yStr = Math.abs(yOff) > 0.01 ? `${yOff > 0 ? '+' : ''}${yOff.toFixed(2)}m` : '';
    const key = `${pieceIdx}:${snapped}:${mode}:${locked}:${yStr}:${costStr}`;
    if (key === lastBuildKey) return;
    lastBuildKey = key;
    buildBtns.forEach((b, i) => b.classList.toggle('active', i === pieceIdx));
    const modeTag = `<span class="bp-tag mode-${mode}">${mode.toUpperCase()}</span>`;
    const lockTag = locked ? `<span class="bp-tag mode-lock">LOCKED</span>` : '';
    const yTag = yStr ? `<span class="bp-tag">${yStr}</span>` : '';
    buildInfoEl.innerHTML = `${modeTag}${lockTag}${yTag} <strong>${p.name}</strong> ${costStr} <span class="bp-hint">· [G] Mode · [Z/C] Piece · [R/Shift+R] Rot · [-/=] Elev · [V+Arrows] Lock/Nudge · [X] Dismantle</span>`;
  }

  sync();
  return { sync, syncInventory, setInventoryOpen, setTarget, syncBuild };
}
