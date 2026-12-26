// ============================================================================
// first-person HUD, target prompt, inventory & crafting modal
// ============================================================================
import { SCENES } from '../game/endings.js';
import { GIVE, GOODS, LANDS, LOAD, TAKE } from '../game/wren.js';
import { shaken } from '../game/guard.js';
import { mob } from '../engine/quality.js';
import { createBin, letBy, onPress, touchWords } from './touch.js';
import { OIL_SHARE } from '../game/oils.js';
import { FULL_COAT, coatResist, softWorn } from '../game/coats.js';
import { canPick } from '../world/fruits.js';
import { seedKind } from '../world/planting.js';
import { ITEMS, RECIPES, STATIONS, WORKBENCH_RECIPES, ALCHEMY_RECIPES, COOKING_RECIPES, RESEARCH_TIERS, SPELLS, QUICK, ammoShare } from '../game/items.js';
import { STATUS, afflicted, statusIcon, statusText } from '../game/status.js';
import { offerText } from '../game/pets.js';
import { DMG_TYPE_META, profileText, resistText, weakText } from '../game/damage.js';
import { SANCTUM_FORGES, recipesForSanctum } from '../game/sanctums.js';
import { pagesOf } from '../game/goals.js';
import { CIV_META, LAST_PAGE, LORE_ENTRIES, LORE_MAP, PAGES, PARTINGS, SIGNERS, loreTitle } from '../game/lore.js';
import { AUGMENTS, AUG_LIST, MAX_RINGS, MAX_PIERCINGS, MAX_TATTOOS } from '../game/augments.js';
import { SKILL_DEFS, MAX_SKILL_LVL, xpForLevel } from '../game/skills.js';
import { SLOT_COUNT, SLOTS_PER_BAR, HOTBAR_PAGES, BUILD_HOTBAR_PAGES } from '../game/player.js';
import { BUILD_PIECES, PIECE_MAP, BUILD_MATERIALS, BUILD_MAT_MAP, isMaterialPiece, costForMaterial, costNow, costsOf } from '../game/buildings.js';
import { MACHINE_RECIPES, TOOLS, WHEEL_REACH, atWater, ensureMachineState, getRecipe, setRecipe, takeOut, unwired } from '../game/factory.js';
import { FED, MEALS } from '../game/hunger.js';
import { JUICE, WET } from '../game/thirst.js';
import { CARRY, fits, room } from '../game/carriers.js';
import { BOATS } from '../game/boats.js';

export const BUILD_PAGES = [
  { name: 'Structure', ids: ['foundation', 'floor', 'wall', 'doorway', 'door', 'ramp', 'roof', 'pillar', 'bed'] },
  { name: 'Factory', ids: ['workbench', 'lantern', 'generator', 'pole', 'miner', 'smelter', 'assembler', 'storage', 'conveyor'] },
  { name: 'Tech & Craft', ids: ['splitter', 'hub', 'faraday_wall', 'raft', 'outrigger', 'longship', 'clipper', 'foilship', 'canoe', 'fission', 'turret', 'tank', 'motorbike', 'hovercar', 'strider', 'carpet', 'booster', 'solar'] },
  { name: 'Tools', ids: ['shaving_horse', 'trip_hammer', 'sand_kiln', 'ash_retort', 'sash_saw', 'rolling_mill', 'prism_saw', 'wire_saw', 'living_loom', 'fission_press', 'laser_cutter', 'void_crucible'] },
  { name: 'Magic', ids: ['drone_hub', 'stardrive', 'spire', 'alembic', 'plan_gate', 'sanctuary', 'scrying_dish', 'scrying_mirror', 'planar_altar'] },
].map((pg) => ({ ...pg, idxs: pg.ids.map((id) => PIECE_MAP[id].idx) }));

export function findBuildPage(pieceIdx) {
  const p = BUILD_PAGES.findIndex((pg) => pg.idxs.includes(pieceIdx));
  return p >= 0 ? p : 0;
}

const CIV_WAY = { north: 'in the north', south: 'in the south', west: 'in the west', east: 'in the east' };
export function createHud(player, { onCraft, onInventoryClose, onSelectBuildPiece, onSelectBuildMat, onMachineClose, onMachineChanged, onQuickStack, onGateTeleport, onVoyage, voyages, dishLooks, carvings, mirrorPlaces, onMirror, getBuildings, onNewWorld, onEnding, onWren } = {}) {
  const hpFill = document.getElementById('hp-fill');
  const hpVal = document.getElementById('hp-val');
  const staFill = document.getElementById('sta-fill');
  const staVal = document.getElementById('sta-val');
  const mpFill = document.getElementById('mp-fill');
  const mpVal = document.getElementById('mp-val');
  const foodBar = document.getElementById('food-bar');
  const foodFill = document.getElementById('food-fill');
  const foodVal = document.getElementById('food-val');
  const wetBar = document.getElementById('wet-bar');
  const wetFill = document.getElementById('wet-fill');
  const wetVal = document.getElementById('wet-val');
  const o2Bar = document.getElementById('o2-bar');
  const o2Fill = document.getElementById('o2-fill');
  const o2Val = document.getElementById('o2-val');
  const buffBar = document.getElementById('buff-bar');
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
  const shakeEl = document.getElementById('target-shake');

  const invModal = document.getElementById('inv-modal');
  const hbMatrix = document.getElementById('hb-matrix');
  const bagGrid = document.getElementById('bag-grid');
  const bagCountLbl = document.getElementById('bag-count-lbl');
  const craftList = document.getElementById('craft-list');
  const invCloseBtn = document.getElementById('inv-close');

  const buildBar = document.getElementById('build-bar');
  const buildInfoEl = document.getElementById('build-info');
  const hbPager = document.getElementById('hb-pager');
  const hbUpBtn = document.getElementById('hb-up');
  const hbDnBtn = document.getElementById('hb-dn');
  const hbPageLbl = document.getElementById('hb-page-lbl');
  const modeWrap = document.getElementById('mode-wrap');
  const modeBarEl = document.getElementById('mode-bar');
  const modePager = document.getElementById('mode-pager');
  const modeUpBtn = document.getElementById('mode-up');
  const modeDnBtn = document.getElementById('mode-dn');
  const modePageLbl = document.getElementById('mode-page-lbl');
  const powerPill = document.getElementById('power-pill');
  const resPill = document.getElementById('res-pill');
  const invSearch = document.getElementById('inv-search');
  const invFilters = document.getElementById('inv-filters');
  const craftSearch = document.getElementById('craft-search');
  const craftFilters = document.getElementById('craft-filters');
  const buildSearch = document.getElementById('build-search');
  const buildFilters = document.getElementById('build-filters');
  const buildHbMatrix = document.getElementById('build-hb-matrix');
  const buildMatBar = document.getElementById('build-mat-bar');
  const buildBagGrid = document.getElementById('build-bag-grid');
  const buildCountLbl = document.getElementById('build-count-lbl');
  const resetBuildBarsBtn = document.getElementById('btn-reset-build-bars');
  const tabPackBtn = document.getElementById('tab-pack');
  const tabCraftBtn = document.getElementById('tab-craft');
  const tabSkillsBtn = document.getElementById('tab-skills');
  const tabAugBtn = document.getElementById('tab-aug');
  const tabResBtn = document.getElementById('tab-res');
  const tabBuildBtn = document.getElementById('tab-build');
  const invViewPack = document.getElementById('inv-view-pack');
  const invViewCraft = document.getElementById('inv-view-craft');
  const invViewSkills = document.getElementById('inv-view-skills');
  const invViewAug = document.getElementById('inv-view-aug');
  const invViewRes = document.getElementById('inv-view-res');
  const invViewBuild = document.getElementById('inv-view-build');
  const skillSearch = document.getElementById('skill-search');
  const skillFilters = document.getElementById('skill-filters');
  const skillGrid = document.getElementById('skill-grid');
  const skillTotalLbl = document.getElementById('skill-total-lbl');
  let invTab = 'pack';
  let packFilter = 'all', packQuery = '';
  let craftFilter = 'all', craftQuery = '';
  let skillFilter = 'all', skillQuery = '';
  let augFilter = 'all', augQuery = '';
  let buildFilter = 'all', buildQuery = '';
  let buildPage = 0;
  let activeBuildPieceIdx = 0;
  let activeBuildMatId = 'wood';

  if (buildMatBar) {
    buildMatBar.innerHTML = BUILD_MATERIALS.map((m, idx) =>
      `<button type="button" class="flt-btn ${idx === 0 ? 'active' : ''}" data-bmat-idx="${idx}" title="${m.desc}">${m.icon} ${m.name} (${m.hp})</button>`
    ).join('');
    buildMatBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bmat-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.bmatIdx);
      if (!Number.isFinite(idx)) return;
      activeBuildMatId = BUILD_MATERIALS[idx].id;
      onSelectBuildMat?.(idx);
      syncBuildCatalog();
    });
  }

  const fmtCnt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(n));

  const setInvTab = (t) => {
    invTab = t;
    if (tabPackBtn) tabPackBtn.classList.toggle('active', t === 'pack');
    if (tabCraftBtn) tabCraftBtn.classList.toggle('active', t === 'craft');
    if (tabSkillsBtn) tabSkillsBtn.classList.toggle('active', t === 'skills');
    if (tabAugBtn) tabAugBtn.classList.toggle('active', t === 'aug');
    if (tabResBtn) tabResBtn.classList.toggle('active', t === 'res');
    if (tabBuildBtn) tabBuildBtn.classList.toggle('active', t === 'build');
    if (invViewPack) invViewPack.hidden = t !== 'pack';
    if (invViewCraft) invViewCraft.hidden = t !== 'craft';
    if (invViewSkills) invViewSkills.hidden = t !== 'skills';
    if (invViewAug) invViewAug.hidden = t !== 'aug';
    if (invViewRes) invViewRes.hidden = t !== 'res';
    if (invViewBuild) invViewBuild.hidden = t !== 'build';
    hideTip();
    if (t === 'pack') syncInventory();
    else if (t === 'craft') syncCraftView();
    else if (t === 'skills') syncSkillsView();
    else if (t === 'aug') syncAugmentView();
    else if (t === 'res') syncResonanceView();
    else if (t === 'build') syncBuildCatalog();
  };
  tabPackBtn?.addEventListener('click', () => setInvTab('pack'));
  tabCraftBtn?.addEventListener('click', () => setInvTab('craft'));
  tabSkillsBtn?.addEventListener('click', () => setInvTab('skills'));
  tabAugBtn?.addEventListener('click', () => setInvTab('aug'));
  tabResBtn?.addEventListener('click', () => setInvTab('res'));
  tabBuildBtn?.addEventListener('click', () => setInvTab('build'));

  skillSearch?.addEventListener('input', () => { skillQuery = skillSearch.value.trim().toLowerCase(); syncSkillsView(); });
  skillSearch?.addEventListener('keydown', (e) => e.stopPropagation());
  skillFilters?.addEventListener('click', (e) => {
    const b = e.target.closest('.flt-btn');
    if (!b) return;
    skillFilter = b.dataset.flt || 'all';
    skillFilters.querySelectorAll('.flt-btn').forEach((x) => x.classList.toggle('active', x === b));
    syncSkillsView();
  });

  invSearch?.addEventListener('input', () => { packQuery = invSearch.value.trim().toLowerCase(); syncInventory(); });
  invSearch?.addEventListener('keydown', (e) => e.stopPropagation());
  invFilters?.addEventListener('click', (e) => {
    const b = e.target.closest('.flt-btn');
    if (!b) return;
    packFilter = b.dataset.flt || 'all';
    invFilters.querySelectorAll('.flt-btn').forEach((x) => x.classList.toggle('active', x === b));
    syncInventory();
  });

  craftSearch?.addEventListener('input', () => { craftQuery = craftSearch.value.trim().toLowerCase(); syncCraftView(); });
  craftSearch?.addEventListener('keydown', (e) => e.stopPropagation());
  craftFilters?.addEventListener('click', (e) => {
    const b = e.target.closest('.flt-btn');
    if (!b) return;
    craftFilter = b.dataset.flt || 'all';
    craftFilters.querySelectorAll('.flt-btn').forEach((x) => x.classList.toggle('active', x === b));
    syncCraftView();
  });

  buildSearch?.addEventListener('input', () => { buildQuery = buildSearch.value.trim().toLowerCase(); syncBuildCatalog(); });
  buildSearch?.addEventListener('keydown', (e) => e.stopPropagation());
  buildFilters?.addEventListener('click', (e) => {
    const b = e.target.closest('.flt-btn');
    if (!b) return;
    buildFilter = b.dataset.flt || 'all';
    buildFilters.querySelectorAll('.flt-btn').forEach((x) => x.classList.toggle('active', x === b));
    syncBuildCatalog();
  });

  document.getElementById('btn-qstack')?.addEventListener('click', () => { onQuickStack?.(); sync(); syncInventory(); });
  hbUpBtn?.addEventListener('click', (e) => { e.stopPropagation(); player.cycleHotbarPage(-1); sync(); syncInventory(); });
  hbDnBtn?.addEventListener('click', (e) => { e.stopPropagation(); player.cycleHotbarPage(1); sync(); syncInventory(); });
  function getBuildSlots() {
    return (player.state.creative || player.state.bagTier >= 1) ? 9 : 2;
  }
  function getBuildPages() {
    return Math.min(BUILD_HOTBAR_PAGES, player.getHotbarPages());
  }
  function setBuildPage(p) {
    const maxP = getBuildPages();
    buildPage = maxP <= 1 ? 0 : ((p % maxP) + maxP) % maxP;
    lastModeKey = '';
    syncModeBar();
  }
  function cycleModePage(delta) {
    if (player.getSelectedDef().kind !== 'build') return false;
    const maxP = getBuildPages();
    if (maxP <= 1) return false;
    setBuildPage(buildPage + (delta > 0 ? 1 : -1));
    const pgName = BUILD_PAGES[buildPage]?.name || `Custom ${buildPage + 1}`;
    player.setStatus(`Build ${buildPage + 1}/${maxP} · ${pgName}`, 1.1);
    return true;
  }
  modeUpBtn?.addEventListener('click', (e) => { e.stopPropagation(); cycleModePage(-1); });
  modeDnBtn?.addEventListener('click', (e) => { e.stopPropagation(); cycleModePage(1); });
  const machModal = document.getElementById('mach-modal');
  const machTitle = document.getElementById('mach-title');
  const machSub = document.getElementById('mach-sub');
  const setSub = (t) => { machSub.textContent = mob ? touchWords(t) : t; };
  const machBody = document.getElementById('mach-body');
  const machCloseBtn = document.getElementById('mach-close');
  const hoverTip = document.getElementById('hover-tip');
  if (machCloseBtn) machCloseBtn.addEventListener('click', () => onMachineClose?.());

  function formatCostNames(costObj) {
    if (!costObj) return '';
    if (player.state.creative) return '✦ CREATIVE (FREE)';
    return Object.entries(costObj).map(([cid, need]) => {
      const it = ITEMS[cid];
      const have = player.countItem(cid);
      const col = have >= need ? '#86efac' : '#fca5a5';
      return `<span style="color:${col}">${it?.icon || ''} ${it?.name || cid} (${have}/${need})</span>`;
    }).join(' · ');
  }

  function itemTooltipHtml(id, costObj = null) {
    const def = ITEMS[id];
    if (!def) return '';
    const stats = [];
    if (def.kind === 'tool' || def.kind === 'mana' || def.kind === 'gun' || def.kind === 'laser' || def.kind === 'wand') {
      if (def.unique) stats.push('✨ UNIQUE RELIC');
      if (def.ammoType && def.ammoType !== 'stone') stats.push('Damage type: by ammo');
      else if (def.dmgType && DMG_TYPE_META[def.dmgType]) stats.push(`${DMG_TYPE_META[def.dmgType].icon} ${DMG_TYPE_META[def.dmgType].label}`);
      if (def.wclass) stats.push(def.twoHanded ? '2H' : '1H');
      if (def.huntDmg) stats.push(`Dmg ${def.huntDmg}`);
      if (def.atkSpeed) stats.push(`${def.atkSpeed.toFixed(2)}s`);
      if (def.ammoType && def.atkSpeed < QUICK) stats.push(`${Math.round(ammoShare({ atkSpeed: def.atkSpeed }) * 100)}% of ammo dmg: it is so quick`);
      if (def.treeDmg > 20) stats.push(`Tree ${def.treeDmg}`);
      if (def.rockDmg > 20) stats.push(`Rock ${def.rockDmg}`);
      if (def.crystalDmg > 20) stats.push(`Crystal ${def.crystalDmg}`);
      if (def.range) stats.push(`Range ${def.range}m`); else if (def.reach) stats.push(`Reach ${def.reach}m`);
      if (def.lightR) stats.push(`Light ${def.lightR}m`);
    } else if (def.kind === 'ammo') {
      stats.push(`+${def.ammoDmg} ${DMG_TYPE_META[def.dmgType].icon} ${DMG_TYPE_META[def.dmgType].label}`);
    } else if (def.kind === 'coat') {
      stats.push(`Resist ${resistText(def.coat)}`, `Full strength on ${FULL_COAT} pieces of frond or hide armor`, 'Stays until you put on another');
    } else if (def.kind === 'oil') {
      stats.push(`+${Math.round(OIL_SHARE * 100)}% of each blow as ${DMG_TYPE_META[def.oil].icon} ${DMG_TYPE_META[def.oil].label}`, `${def.oilDur / 60} min`, 'Hand weapons only');
    } else if (def.kind === 'food') {
      if (def.buff?.resist) stats.push(`Resist ${resistText(def.buff.resist)}`);
      if (def.cures) stats.push(`Cures ${def.cures.map((c) => `${statusIcon(c)} ${STATUS[c].label}`).join(' · ')}`);
      if (def.healHp) stats.push(`+${def.healHp} HP`);
      if (def.healSta) stats.push(`+${def.healSta} STA`);
      if (def.healMp) stats.push(`+${def.healMp} MP`);
      if (MEALS[id]) stats.push(`Keeps you going ${MEALS[id] / 60} min`);
      if (JUICE[id]) stats.push(`💧 ${JUICE[id] < 60 ? `${JUICE[id]} s` : `${Math.round(JUICE[id] / 6) / 10} min`} of water`);
      if (seedKind(id) >= 0) stats.push('🌱 Can be planted [E]');
    }
    const learned = [];
    const uses = [];
    if (RECIPES.some((r) => !r.at && r.cost[id])) uses.push('Hand-Craft');
    if (RECIPES.some((r) => r.at === 'fire' && r.cost[id]) || COOKING_RECIPES.some((r) => r.cost[id])) uses.push('Fire');
    if (RECIPES.some((r) => r.at === 'bench' && r.cost[id]) || WORKBENCH_RECIPES.some((r) => r.cost[id])) uses.push('Workbench');
    if (Object.values(MACHINE_RECIPES).some((arr) => arr.some((r) => r.in[id]))) uses.push('Machines');
    if (RESEARCH_TIERS.some((r) => r.cost[id])) uses.push('Research Hub');
    if (BUILD_PIECES.some((p) => costsOf(p).some((c) => c[id]))) uses.push('Building');
    const augUses = AUG_LIST.filter((a) => costsOf(a).some((c) => c[id])).map((a) => a.name);
    if (augUses.length) learned.push(`Augment Combo: ${augUses.join(' · ')}`);
    if (uses.length) learned.push(`Used in: ${uses.join(' · ')}`);
    const told = PAGES.find((p) => p.find === id && player.state.codex.includes(p.id));
    if (told) learned.push(`📜 ${SIGNERS[told.civ].who} says: ${told.where}`);
    else for (const lid of player.state.codex) {
      const e = LORE_ENTRIES.find((x) => x.id === lid);
      if (e && e.drops && e.drops[id]) {
        learned.push(`📜 Learned (${e.title}): ${e.text.slice(0, 88)}…`);
        break;
      }
    }
    return `
      <div class="ht-head"><span class="ht-ico">${def.icon}</span><span class="ht-name">${def.name}</span><span class="ht-tag">${def.kind}</span></div>
      <div class="ht-desc">${def.desc || ''}</div>
      ${costObj ? `<div class="ht-stats">Ingredients: ${formatCostNames(costObj)}</div>` : ''}
      ${stats.length ? `<div class="ht-stats">${stats.join(' · ')}</div>` : ''}
      ${learned.length ? `<div class="ht-learned">${learned.join('<br>')}</div>` : ''}
    `;
  }

  function pieceTooltipHtml(idx) {
    const p = BUILD_PIECES[idx];
    if (!p) return '';
    const isMat = isMaterialPiece(p.id);
    const matObj = isMat ? (BUILD_MAT_MAP[activeBuildMatId] || BUILD_MATERIALS[0]) : null;
    const costObj = isMat ? costForMaterial(p, matObj.id) : costNow(p, player);
    const costParts = formatCostNames(costObj);
    const learned = [];
    if (matObj) learned.push(`${matObj.icon} ${matObj.name}: ${matObj.hp} HP · ${Math.round(matObj.resist * 100)}% Dmg Resist · Weak: ${weakText(matObj)}${matObj.regen ? ` · +${matObj.regen} HP/s` : ''} (${mob ? 'Material button' : '[T]'} switches)`);
    if (p.id === 'generator' && player.state.research.t2) learned.push('⚡ Wind Mastery unlocked: +60 W rated output');
    if (p.id === 'conveyor' && player.state.research.t1) learned.push('⚡ Belt Overclock unlocked: +45% belt speed');
    if (p.alt) for (const c of costsOf(p)) if (c !== costObj) learned.push(`Or: ${Object.entries(c).map(([id, n]) => `${ITEMS[id].icon} ${n} ${ITEMS[id].name}`).join(', ')}`);
    if (BOATS[p.id] && player.state.research.t4) learned.push('👑 Master Surveyor unlocked: +20% sailing speed');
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
    const title = matObj ? `${matObj.name} ${p.name}` : p.name;
    return `
      <div class="ht-head"><span class="ht-ico">${p.icon}</span><span class="ht-name">${title}</span><span class="ht-tag">${p.cat}</span></div>
      <div class="ht-desc">${p.desc || ''}</div>
      <div class="ht-stats">${player.state.creative ? '✦ CREATIVE (FREE)' : `Ingredients: ${costParts}`}</div>
      ${learned.length ? `<div class="ht-learned">${learned.join('<br>')}</div>` : ''}
    `;
  }

  function augTooltipHtml(a, cost = null) {
    return `
      <div class="ht-head"><span class="ht-ico">${a.icon}</span><span class="ht-name">${a.name}</span><span class="ht-tag">${a.slot} · ${a.axis}</span></div>
      <div class="ht-desc">${a.desc || ''}</div>
      ${cost ? `<div class="ht-stats">Ingredients: ${formatCostNames(cost)}</div>` : ''}
      ${cost ? costsOf(a).filter((c) => c !== cost).map((c) => `<div class="ht-stats">Or: ${formatCostNames(c)}</div>`).join('') : ''}
      ${a.soft ? '<div class="ht-stats">Takes an armor treatment</div>' : ''}
    `;
  }

  // what a machine makes of what, in how long
  function machineTooltipHtml(r) {
    const list = (o) => Object.entries(o).map(([id, n]) => `${ITEMS[id].icon} ${n} ${ITEMS[id].name}`).join(', '), first = Object.keys(r.out)[0];
    return `
      <div class="ht-head"><span class="ht-ico">${ITEMS[first].icon}</span><span class="ht-name">${r.name}</span><span class="ht-tag">${r.time} s</span></div>
      <div class="ht-desc">${ITEMS[first].desc || ''}</div>
      <div class="ht-stats">${Object.keys(r.in).length ? `${list(r.in)} → ` : 'Makes '}${list(r.out)}</div>
    `;
  }

  let lastTipKey = '';
  function showTip(key, html, cx, cy) {
    if (!html) { hideTip(); return; }
    if (key !== lastTipKey) {
      lastTipKey = key;
      hoverTip.innerHTML = mob ? touchWords(html) : html;
    }
    hoverTip.hidden = false;
    if (mob) return; // it has its own place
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

  modeBarEl?.addEventListener('pointermove', (e) => {
    const btn = e.target.closest('.hb-slot');
    if (!btn || btn.classList.contains('empty-mode')) { hideTip(); return; }
    const def = player.getSelectedDef();
    if (def.kind === 'build') {
      const idx = Number(btn.dataset.bpIdx);
      if (Number.isFinite(idx)) showTip(`bp:${idx}:${player.state.creative}`, pieceTooltipHtml(idx), e.clientX, e.clientY);
    } else if (def.kind === 'mana') {
      const si = Number(btn.dataset.spIdx);
      const sp = SPELLS[si];
      if (sp) showTip(`sp:${si}`, `<div class="ht-head"><span class="ht-ico">${sp.icon}</span><span class="ht-name">${sp.name}</span><span class="ht-tag">${sp.cost} MP</span></div><div class="ht-desc">${sp.desc || ''}</div>`, e.clientX, e.clientY);
    }
  });
  modeBarEl?.addEventListener('pointerleave', hideTip);

  // what the pack and the panels tell about the thing at e.target, when the mouse is over it or, with Info on, a finger has tapped it
  function tellPack(e) {
    const slotBtn = e.target.closest('.inv-slot');
    if (slotBtn) {
      const idx = Number(slotBtn.dataset.invIdx);
      const st = player.getSlotItem(idx);
      if (st) showTip(`item:${st.id}:${player.state.codex.length}`, itemTooltipHtml(st.id), e.clientX, e.clientY);
      else hideTip();
      return;
    }
    const bagBtn = e.target.closest('.bag-item');
    if (bagBtn && bagBtn.dataset.itemId) {
      const id = bagBtn.dataset.itemId;
      showTip(`item:${id}:${player.state.codex.length}`, itemTooltipHtml(id), e.clientX, e.clientY);
      return;
    }
    const gb = e.target.closest('.gb-pill');
    if (gb && gb.dataset.tipName) {
      showTip(`gb:${gb.dataset.tipName}`, `<div class="ht-head"><span class="ht-ico">${gb.dataset.tipIco || ''}</span><span class="ht-name">${gb.dataset.tipName}</span><span class="ht-tag">STAT</span></div><div class="ht-desc">${gb.dataset.tipDesc || ''}</div>`, e.clientX, e.clientY);
      return;
    }
    const card = e.target.closest('[data-bp-idx]');
    if (card && card.dataset.bpIdx) {
      const idx = Number(card.dataset.bpIdx);
      showTip(`bp:${idx}:${player.state.creative}`, pieceTooltipHtml(idx), e.clientX, e.clientY);
      return;
    }
    const worn = ask && e.target.closest('[data-tip-aug], [data-wear], [data-stow], [data-unstow]')?.dataset; // the mouse has titles for these
    if (worn) {
      const a = AUGMENTS[worn.tipAug], id = worn.wear || worn.stow || worn.unstow;
      if (a) showTip(`on:${a.id}`, augTooltipHtml(a), e.clientX, e.clientY); else showTip(`item:${id}:${player.state.codex.length}`, itemTooltipHtml(id), e.clientX, e.clientY);
      return;
    }
    const row = e.target.closest('.craft-row');
    if (row && row.dataset.augId) {
      const a = AUG_LIST.find((x) => x.id === row.dataset.augId);
      if (a) {
        showTip(`aug:${a.id}:${player.state.creative}:${costsOf(a).flatMap(Object.keys).map((k) => player.countItem(k)).join(',')}`, augTooltipHtml(a, costNow(a, player)), e.clientX, e.clientY);
        return;
      }
    }
    if (row && row.dataset.craftOut) {
      const id = row.dataset.craftOut;
      const rec = row.dataset.recipeId ? RECIPES.find((r) => r.id === row.dataset.recipeId) : null;
      const costKey = rec ? Object.keys(rec.cost).map((k) => player.countItem(k)).join(',') : '';
      showTip(`craft:${id}:${player.state.codex.length}:${player.state.creative}:${costKey}`, itemTooltipHtml(id, rec?.cost || null), e.clientX, e.clientY);
      return;
    }
    hideTip();
  }
  invModal.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') tellPack(e); });
  invModal.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hideTip(); });

  const TELLS = '[data-make-id], [data-wb-id], [data-cook-id], [data-res-id], [data-al-id], [data-sf-id], [data-rec], [data-dep], [data-dep-store], [data-tip-item]';
  function tellMach(e) {
    const row = e.target.closest(TELLS);
    if (!row) { hideTip(); return; }
    if (row.dataset.makeId) {
      const r = RECIPES.find((x) => x.id === row.dataset.makeId);
      showTip(`make:${r.id}:${Object.keys(r.cost).map((k) => player.countItem(k)).join(',')}`, itemTooltipHtml(r.out, r.cost), e.clientX, e.clientY);
      return;
    }
    if (row.dataset.wbId) {
      const r = WORKBENCH_RECIPES.find((x) => x.id === row.dataset.wbId);
      if (r) {
        const key = `wb:${r.id}:${Object.keys(r.cost).map((k) => player.countItem(k)).join(',')}`;
        const html = r.out
          ? itemTooltipHtml(r.out, r.cost)
          : `<div class="ht-head"><span class="ht-ico">${r.icon}</span><span class="ht-name">${r.name}</span><span class="ht-tag">upgrade</span></div><div class="ht-desc">${r.desc || ''}</div><div class="ht-stats">Ingredients: ${formatCostNames(r.cost)}</div>`;
        showTip(key, html, e.clientX, e.clientY);
        return;
      }
    } else if (row.dataset.cookId) {
      const r = COOKING_RECIPES.find((x) => x.id === row.dataset.cookId);
      if (r) {
        const key = `cook:${r.id}:${Object.keys(r.cost).map((k) => player.countItem(k)).join(',')}`;
        showTip(key, itemTooltipHtml(r.out, r.cost), e.clientX, e.clientY);
        return;
      }
    } else if (row.dataset.resId) {
      const r = RESEARCH_TIERS.find((x) => x.id === row.dataset.resId);
      if (r) {
        const key = `res:${r.id}:${Object.keys(r.cost).map((k) => player.countItem(k)).join(',')}`;
        const html = `<div class="ht-head"><span class="ht-ico">${r.icon}</span><span class="ht-name">${r.name}</span><span class="ht-tag">research</span></div><div class="ht-desc">${r.desc || ''}</div><div class="ht-stats">Ingredients: ${formatCostNames(r.cost)}</div>`;
        showTip(key, html, e.clientX, e.clientY);
        return;
      }
    } else if (row.dataset.alId) {
      const r = ALCHEMY_RECIPES.find((x) => x.id === row.dataset.alId);
      if (r) {
        const key = `al:${r.id}:${Object.keys(r.cost).map((k) => player.countItem(k)).join(',')}`;
        showTip(key, itemTooltipHtml(r.out, r.cost), e.clientX, e.clientY);
        return;
      }
    }
    const d = row.dataset, r = d.sfId ? recipesForSanctum(openMachine.civ, openMachine.ring).find((x) => x.id === d.sfId) : null;
    const m = d.rec ? MACHINE_RECIPES[openMachine.type]?.find((x) => x.id === d.rec) : null;
    if (m) { showTip(`rec:${m.id}:${Object.keys(m.in).map((k) => player.countItem(k)).join(',')}`, machineTooltipHtml(m), e.clientX, e.clientY); return; }
    const id = r?.out || d.dep || d.depStore || d.tipItem;
    showTip(`at:${id}:${r ? Object.keys(r.cost).map((k) => player.countItem(k)).join(',') : ''}`, itemTooltipHtml(id, r?.cost), e.clientX, e.clientY);
  }
  machModal?.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') tellMach(e); });
  machModal?.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hideTip(); });

  // By finger nothing hovers: with Info on, a tap tells about a thing and does nothing else with it
  let ask = false;
  const invInfo = document.getElementById('inv-info'), machInfo = document.getElementById('mach-info');
  const setAsk = (to) => { ask = to; hideTip(); for (const b of [invInfo, machInfo]) b?.classList.toggle('on', to); for (const m of [invModal, machModal]) m?.classList.toggle('asking', to); };
  if (mob) for (const [modal, btn, tell] of [[invModal, invInfo, tellPack], [machModal, machInfo, tellMach]]) {
    btn.addEventListener('click', () => { if (bin.on) { setBin(false); syncInventory(); } pickSlot = pickBuildSlot = -1; setAsk(!ask); if (modal === invModal) setInvTab(invTab); });
    for (const n of ['pointerdown', 'click', 'contextmenu']) modal.addEventListener(n, (e) => {
      if (!ask || letBy(e.target)) return;
      e.stopPropagation(); if (n === 'pointerdown') return;
      e.preventDefault();
      const r = e.target.getBoundingClientRect(), low = matchMedia('(orientation: portrait)').matches ? r.left + r.width / 2 < innerWidth / 2 : r.top + r.height / 2 > innerHeight / 2;
      hoverTip.classList.toggle('high', low); tell(e); // out of the way of what was tapped
    }, true);
  }

  // Build 9 Mode Hotbar slots (Shift+1..9)
  const modeSlotEls = [];
  for (let i = 0; i < 9; i++) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hb-slot';
    el.innerHTML = `<span class="hb-key">⇧${i + 1}</span><span class="hb-ico"></span><span class="hb-cnt"></span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      selectModeSlot(i);
    });
    modeBarEl?.appendChild(el);
    modeSlotEls.push({ root: el, ico: el.querySelector('.hb-ico'), cnt: el.querySelector('.hb-cnt') });
  }

  function selectModeSlot(slotIdx) {
    const def = player.getSelectedDef();
    if (def.kind === 'build') {
      const maxSlots = getBuildSlots();
      const maxPages = getBuildPages();
      if (buildPage >= maxPages) buildPage = 0;
      if (slotIdx < 0 || slotIdx >= maxSlots) return false;
      const pid = player.state.buildHotbars[buildPage * 9 + slotIdx];
      const piece = pid ? PIECE_MAP[pid] : null;
      if (!piece || !costsOf(piece).some(player.hasSeenAll)) return false;
      onSelectBuildPiece?.(piece.idx);
      return true;
    }
    if (def.kind === 'mana') {
      if (slotIdx < 0 || slotIdx >= SPELLS.length) return false;
      player.selectSpell(slotIdx);
      sync();
      return true;
    }
    return false;
  }

  let lastModeKey = '';
  function syncModeBar() {
    if (!modeWrap) return;
    const def = player.getSelectedDef();
    const kind = def.kind === 'build' ? 'build' : def.kind === 'mana' ? 'mana' : '';
    if (!kind) {
      if (!modeWrap.hidden) { modeWrap.hidden = true; hideTip(); }
      lastModeKey = '';
      return;
    }
    modeWrap.hidden = false;
    modeBarEl.classList.toggle('spells', kind === 'mana');
    const maxSlots = getBuildSlots();
    const maxPages = getBuildPages();
    if (buildPage >= maxPages) buildPage = 0;
    if (modePager) modePager.hidden = kind !== 'build' || maxPages <= 1;
    if (kind === 'build') {
      const base = buildPage * 9;
      const rowSig = player.state.buildHotbars.slice(base, base + 9).join(',');
      const key = `b:${buildPage}:${maxSlots}:${maxPages}:${activeBuildPieceIdx}:${player.state.creative}:${player.state.seenItems.length}:${rowSig}`;
      if (key === lastModeKey) return;
      lastModeKey = key;
      if (modePageLbl) modePageLbl.textContent = `${buildPage + 1}/${maxPages}`;
      for (let i = 0; i < 9; i++) {
        const sl = modeSlotEls[i];
        if (i >= maxSlots) {
          sl.root.hidden = true;
          sl.root.classList.remove('active');
          continue;
        }
        sl.root.hidden = false;
        const pid = player.state.buildHotbars[base + i];
        const rawP = pid ? PIECE_MAP[pid] : null;
        const p = rawP && costsOf(rawP).some(player.hasSeenAll) ? rawP : null;
        if (p) {
          sl.root.classList.remove('empty-mode');
          sl.root.classList.toggle('active', p.idx === activeBuildPieceIdx);
          sl.root.dataset.bpIdx = String(p.idx);
          sl.root.title = `${p.name} (Shift+${i + 1})`;
          sl.ico.textContent = p.icon;
          sl.cnt.textContent = '';
        } else {
          sl.root.classList.add('empty-mode');
          sl.root.classList.remove('active');
          delete sl.root.dataset.bpIdx;
          sl.root.title = '';
          sl.ico.textContent = '';
          sl.cnt.textContent = '';
        }
      }
    } else {
      const spIdx = player.state.spellIdx;
      const key = `m:${spIdx}:${player.state.research.t3 ? 1 : 0}`;
      if (key === lastModeKey) return;
      lastModeKey = key;
      for (let i = 0; i < 9; i++) {
        const sl = modeSlotEls[i];
        if (i >= SPELLS.length) { sl.root.hidden = true; sl.ico.textContent = ''; sl.cnt.textContent = ''; continue; }
        sl.root.hidden = false;
        const sp = SPELLS[i];
        const cost = Math.round(sp.cost * (player.state.research.t3 ? 0.75 : 1));
        sl.root.classList.remove('empty-mode');
        sl.root.classList.toggle('active', i === spIdx);
        sl.root.dataset.spIdx = String(i);
        sl.root.title = `${sp.name} (${cost} MP · Shift+${i + 1})`;
        sl.ico.textContent = sp.icon;
        sl.cnt.textContent = `${cost}`;
      }
    }
  }

  // Build 4 x 9 Build Hotbar Matrix (mirrors Pack's 8 Hotbars!)
  let pickBuildSlot = -1;
  let hoverBuildSlot = -1;
  let dragBuildData = null; // { source: 'bhb'|'bbag', slotIdx, pieceId, shift }
  const buildHbRowEls = [];
  const buildHbSlotEls = [];
  for (let p = 0; p < BUILD_HOTBAR_PAGES; p++) {
    const row = document.createElement('div');
    row.className = 'hb-row';
    const rowBtn = document.createElement('button');
    rowBtn.type = 'button';
    rowBtn.className = 'hb-row-btn';
    rowBtn.textContent = `P${p + 1}`;
    rowBtn.title = `Activate Build Hotbar ${p + 1}/${BUILD_HOTBAR_PAGES}`;
    rowBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setBuildPage(p);
      syncBuildCatalog();
    });
    row.appendChild(rowBtn);
    for (let j = 0; j < 9; j++) {
      const idx = p * 9 + j;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'inv-slot';
      el.innerHTML = `<span class="hb-key">⇧${j + 1}</span><span class="hb-ico"></span>`;
      el.addEventListener('pointerenter', () => { hoverBuildSlot = idx; });
      el.addEventListener('pointerleave', () => { if (hoverBuildSlot === idx) hoverBuildSlot = -1; });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (pickBuildSlot < 0) {
          pickBuildSlot = idx;
          syncBuildCatalog();
        } else if (pickBuildSlot === idx) {
          pickBuildSlot = -1;
          syncBuildCatalog();
        } else {
          if (e.shiftKey || shiftHeld) {
            const src = player.state.buildHotbars[pickBuildSlot];
            if (src) player.bindBuildHotbar(idx, src);
          } else {
            player.swapBuildHotbars(pickBuildSlot, idx);
          }
          pickBuildSlot = -1;
          lastModeKey = '';
          syncModeBar();
          syncBuildCatalog();
          onMachineChanged?.();
        }
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        player.bindBuildHotbar(idx, null);
        if (pickBuildSlot === idx) pickBuildSlot = -1;
        lastModeKey = '';
        syncModeBar();
        syncBuildCatalog();
        onMachineChanged?.();
      });
      el.addEventListener('dragstart', (e) => {
        const pid = player.state.buildHotbars[idx];
        if (!pid) { e.preventDefault(); return; }
        dragBuildData = { source: 'bhb', slotIdx: idx, pieceId: pid, shift: e.shiftKey || shiftHeld };
        e.dataTransfer.effectAllowed = 'copyMove';
        e.dataTransfer.setData('text/plain', pid);
        hideTip();
      });
      el.addEventListener('dragover', (e) => {
        if (!dragBuildData) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = (e.shiftKey || shiftHeld || dragBuildData.shift || dragBuildData.source === 'bbag') ? 'copy' : 'move';
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        if (!dragBuildData) return;
        if (dragBuildData.source === 'bbag') {
          player.bindBuildHotbar(idx, dragBuildData.pieceId);
        } else if (dragBuildData.source === 'bhb' && dragBuildData.slotIdx !== idx) {
          if (e.shiftKey || shiftHeld || dragBuildData.shift) player.bindBuildHotbar(idx, dragBuildData.pieceId);
          else player.swapBuildHotbars(dragBuildData.slotIdx, idx);
        }
        dragBuildData = null;
        pickBuildSlot = -1;
        lastModeKey = '';
        syncModeBar();
        syncBuildCatalog();
        onMachineChanged?.();
      });
      el.addEventListener('dragend', () => { dragBuildData = null; clearDragStyles(); });
      row.appendChild(el);
      buildHbSlotEls.push({ root: el, ico: el.querySelector('.hb-ico') });
    }
    buildHbMatrix?.appendChild(row);
    buildHbRowEls.push(row);
  }

  buildBagGrid?.addEventListener('dragstart', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn || !btn.dataset.pieceId) { e.preventDefault(); return; }
    dragBuildData = { source: 'bbag', slotIdx: -1, pieceId: btn.dataset.pieceId, shift: e.shiftKey || shiftHeld };
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/plain', btn.dataset.pieceId);
    hideTip();
  });
  buildBagGrid?.addEventListener('dragend', () => { dragBuildData = null; clearDragStyles(); });
  buildBagGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn || !btn.dataset.pieceId) return;
    const piece = PIECE_MAP[btn.dataset.pieceId];
    if (!piece) return;
    if (pickBuildSlot >= 0) {
      player.bindBuildHotbar(pickBuildSlot, piece.id);
      pickBuildSlot = -1;
      lastModeKey = '';
      syncModeBar();
      syncBuildCatalog();
      onMachineChanged?.();
      return;
    }
    const found = player.state.buildHotbars.indexOf(piece.id);
    if (found >= 0 && (found / 9 | 0) < getBuildPages()) buildPage = found / 9 | 0;
    onSelectBuildPiece?.(piece.idx);
    onInventoryClose?.();
  });
  resetBuildBarsBtn?.addEventListener('click', () => {
    player.resetBuildHotbars();
    pickBuildSlot = -1;
    lastModeKey = '';
    syncModeBar();
    syncBuildCatalog();
    onMachineChanged?.();
  });

  function matchesBuildFilter(p) {
    if (buildFilter === 'struct' && p.cat !== 'struct') return false;
    if (buildFilter === 'factory' && p.cat !== 'factory') return false;
    if (buildFilter === 'tech' && p.cat !== 'north' && p.cat !== 'south' && p.id !== 'faraday_wall') return false;
    if (buildFilter === 'magic' && p.cat !== 'magic' && p.id !== 'spire' && p.id !== 'lantern') return false;
    if (buildQuery && !p.name.toLowerCase().includes(buildQuery) && !(p.desc || '').toLowerCase().includes(buildQuery)) return false;
    return true;
  }

  function syncBuildCatalog() {
    if (!buildBagGrid) return;
    if (buildMatBar) {
      if (!player.isBuildMatUnlocked(activeBuildMatId)) activeBuildMatId = 'wood';
      buildMatBar.querySelectorAll('[data-bmat-idx]').forEach((b) => {
        const m = BUILD_MATERIALS[Number(b.dataset.bmatIdx)];
        const unlocked = m ? player.isBuildMatUnlocked(m.id) : false;
        b.hidden = !unlocked;
        b.classList.toggle('active', unlocked && m?.id === activeBuildMatId);
      });
    }
    const maxSlots = getBuildSlots();
    const maxPages = getBuildPages();
    if (buildPage >= maxPages) buildPage = 0;
    for (let p = 0; p < BUILD_HOTBAR_PAGES; p++) {
      const rowEl = buildHbRowEls[p];
      if (!rowEl) continue;
      rowEl.hidden = p >= maxPages;
      rowEl.classList.toggle('active-row', p === buildPage);
    }
    for (let i = 0; i < BUILD_HOTBAR_PAGES * 9; i++) {
      const pid = player.state.buildHotbars[i];
      const rawP = pid ? PIECE_MAP[pid] : null;
      const piece = rawP && costsOf(rawP).some(player.hasSeenAll) ? rawP : null;
      const el = buildHbSlotEls[i];
      const col = i % 9;
      el.root.hidden = col >= maxSlots;
      el.root.draggable = Boolean(piece) && col < maxSlots;
      el.root.classList.toggle('is-hb', (i / 9 | 0) === buildPage);
      el.root.classList.toggle('picked', i === pickBuildSlot);
      el.root.classList.toggle('ax-tech', piece?.cat === 'north' || piece?.cat === 'south');
      el.root.classList.toggle('ax-magic', piece?.cat === 'magic');
      if (piece) el.root.dataset.bpIdx = String(piece.idx);
      else delete el.root.dataset.bpIdx;
      el.ico.textContent = piece ? piece.icon : '';
    }
    const unlockedPieces = BUILD_PIECES.filter((p) => costsOf(p).some(player.hasSeenAll));
    const filtered = unlockedPieces.filter(matchesBuildFilter);
    if (buildCountLbl) buildCountLbl.textContent = `${filtered.length} discovered`;
    buildBagGrid.innerHTML = filtered.map((p) => {
      const ax = (p.cat === 'north' || p.cat === 'south') ? 'ax-tech' : p.cat === 'magic' ? 'ax-magic' : '';
      const can = player.state.creative || player.hasIngredients(isMaterialPiece(p.id) ? costForMaterial(p, activeBuildMatId) : costNow(p, player));
      const badge = player.state.creative ? '' : `<span class="hb-cnt" style="color:${can ? '#4ade80' : '#f87171'}">${can ? '✓' : '·'}</span>`;
      return `<button type="button" class="bag-item ${ax}" draggable="true" data-piece-id="${p.id}" data-bp-idx="${p.idx}">${badge}<span class="hb-ico">${p.icon}</span><span class="bag-name">${p.name}</span></button>`;
    }).join('') || '<p class="inv-tip">No matching build pieces.</p>';
  }

  // Build 9 hotbar slots
  const slotEls = [];
  for (let i = 0; i < SLOTS_PER_BAR; i++) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hb-slot';
    el.dataset.slot = String(i);
    el.innerHTML = `<span class="hb-key">${i === 9 ? '0' : i + 1}</span><span class="hb-ico"></span><span class="hb-cnt"></span>`;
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

  // Build 8 x 9 Hotbar Matrix (left column of Pack tab) + Drag & Drop
  let pickSlot = -1;
  let hoverSlot = -1;
  let dragData = null; // { source: 'hotbar'|'bag', slotIdx, itemId, shift }
  let shiftHeld = false;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') shiftHeld = true;
    if (!invOpen) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.key === 'Backspace' || e.key === 'Delete') {
      if (invTab === 'pack') {
        const tgt = pickSlot >= 0 ? pickSlot : hoverSlot;
        if (tgt >= 0 && player.state.hotbars[tgt]) {
          e.preventDefault();
          player.bindHotbar(tgt, null);
          if (pickSlot === tgt) pickSlot = -1;
          sync();
          syncInventory();
          onMachineChanged?.();
        }
      } else if (invTab === 'build') {
        const tgt = pickBuildSlot >= 0 ? pickBuildSlot : hoverBuildSlot;
        if (tgt >= 0 && player.state.buildHotbars[tgt]) {
          e.preventDefault();
          player.bindBuildHotbar(tgt, null);
          if (pickBuildSlot === tgt) pickBuildSlot = -1;
          lastModeKey = '';
          syncModeBar();
          syncBuildCatalog();
          onMachineChanged?.();
        }
      }
    }
  }, true);
  window.addEventListener('keyup', (e) => { if (e.key === 'Shift') shiftHeld = false; }, true);
  window.addEventListener('blur', () => { shiftHeld = false; });
  const trashZone = document.getElementById('trash-zone');
  const bin = createBin(); // by finger there is no dragging to the trash
  const setBin = (to) => { bin.turn(to); if (mob && trashZone) { trashZone.textContent = bin.on ? 'Done' : '🗑 Throw Away'; trashZone.classList.toggle('armed', bin.on); bagGrid?.classList.toggle('binning', bin.on); } };
  if (mob) { setBin(false); trashZone?.addEventListener('click', () => { pickSlot = -1; setAsk(false); setBin(); syncInventory(); }); }
  const clearDragStyles = () => {
    invModal.querySelectorAll('.drag-over').forEach((n) => n.classList.remove('drag-over'));
  };
  const hbRowEls = [];
  const invSlotEls = [];
  for (let p = 0; p < HOTBAR_PAGES; p++) {
    const row = document.createElement('div');
    row.className = 'hb-row';
    const rowBtn = document.createElement('button');
    rowBtn.type = 'button';
    rowBtn.className = 'hb-row-btn';
    rowBtn.textContent = `B${p + 1}`;
    rowBtn.title = `Activate Hotbar ${p + 1}/${HOTBAR_PAGES}`;
    rowBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      player.setHotbarPage(p);
      sync();
      syncInventory();
    });
    row.appendChild(rowBtn);
    for (let j = 0; j < SLOTS_PER_BAR; j++) {
      const idx = p * SLOTS_PER_BAR + j;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'inv-slot';
      el.dataset.invIdx = String(idx);
      el.innerHTML = `<span class="hb-key">${j === 9 ? '0' : j + 1}</span><span class="hb-ico"></span><span class="hb-cnt"></span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (pickSlot < 0) {
          pickSlot = idx;
          syncInventory();
        } else if (pickSlot === idx) {
          pickSlot = -1;
          syncInventory();
        } else {
          if (e.shiftKey) {
            const src = player.state.hotbars[pickSlot];
            if (src) player.bindHotbar(idx, src);
          } else {
            player.swapSlots(pickSlot, idx);
          }
          pickSlot = -1;
          sync();
          syncInventory();
          onMachineChanged?.();
        }
      });
      el.addEventListener('pointerenter', () => { hoverSlot = idx; });
      el.addEventListener('pointerleave', () => { if (hoverSlot === idx) hoverSlot = -1; });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        player.bindHotbar(idx, null);
        if (pickSlot === idx) pickSlot = -1;
        sync();
        syncInventory();
        onMachineChanged?.();
      });
      el.addEventListener('dragstart', (e) => {
        const id = player.state.hotbars[idx];
        if (!id) { e.preventDefault(); return; }
        dragData = { source: 'hotbar', slotIdx: idx, itemId: id, shift: e.shiftKey || shiftHeld };
        e.dataTransfer.effectAllowed = 'copyMove';
        e.dataTransfer.setData('text/plain', id);
        hideTip();
      });
      el.addEventListener('dragover', (e) => {
        if (!dragData) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = (e.shiftKey || shiftHeld || dragData.shift || dragData.source === 'bag') ? 'copy' : 'move';
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        if (!dragData) return;
        if (dragData.source === 'bag') {
          player.bindHotbar(idx, dragData.itemId);
        } else if (dragData.source === 'hotbar' && dragData.slotIdx !== idx) {
          if (e.shiftKey || shiftHeld || dragData.shift) {
            player.bindHotbar(idx, dragData.itemId);
          } else {
            player.swapSlots(dragData.slotIdx, idx);
          }
        }
        dragData = null;
        pickSlot = -1;
        sync();
        syncInventory();
        onMachineChanged?.();
      });
      el.addEventListener('dragend', () => { dragData = null; clearDragStyles(); });
      row.appendChild(el);
      invSlotEls.push({
        root: el,
        key: el.querySelector('.hb-key'),
        ico: el.querySelector('.hb-ico'),
        cnt: el.querySelector('.hb-cnt'),
      });
    }
    hbMatrix?.appendChild(row);
    hbRowEls.push(row);
  }

  bagGrid?.addEventListener('dragstart', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn || !btn.dataset.itemId) { e.preventDefault(); return; }
    dragData = { source: 'bag', slotIdx: -1, itemId: btn.dataset.itemId, shift: e.shiftKey };
    e.dataTransfer.effectAllowed = 'copyMove';
    e.dataTransfer.setData('text/plain', btn.dataset.itemId);
    hideTip();
  });
  bagGrid?.addEventListener('dragend', () => { dragData = null; clearDragStyles(); });

  trashZone?.addEventListener('dragover', (e) => {
    if (!dragData) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    trashZone.classList.add('drag-over');
  });
  trashZone?.addEventListener('dragleave', () => trashZone.classList.remove('drag-over'));
  trashZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    trashZone.classList.remove('drag-over');
    if (!dragData) return;
    if (dragData.source === 'hotbar') {
      player.bindHotbar(dragData.slotIdx, null);
    } else if (dragData.source === 'bag') {
      player.deleteItem(dragData.itemId);
    }
    dragData = null;
    pickSlot = -1;
    sync();
    syncInventory();
    onMachineChanged?.();
  });

  bagGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn || !btn.dataset.itemId) return;
    const id = btn.dataset.itemId;
    if (bin.on) { if (bin.tap(id) && player.deleteItem(id)) { sync(); onMachineChanged?.(); } syncInventory(); return; }
    if (ITEMS[id]?.carrier) { player.wear(id); sync(); syncInventory(); onMachineChanged?.(); return; }
    if (e.target.closest('.bag-eat')) {
      player.toggleSaved(id);
      sync();
      syncInventory();
      onMachineChanged?.();
      return;
    }
    if (pickSlot >= 0) {
      player.bindHotbar(pickSlot, id);
      pickSlot = -1;
    } else {
      const base = player.state.hotbarPage * 9;
      let target = -1;
      for (let i = 0; i < 9; i++) {
        if (!player.state.hotbars[base + i]) { target = base + i; break; }
      }
      if (target < 0) target = base + player.state.selected;
      player.bindHotbar(target, id);
    }
    sync();
    syncInventory();
    onMachineChanged?.();
  });
  bagGrid?.addEventListener('contextmenu', (e) => {
    const btn = e.target.closest('.bag-item');
    if (!btn || !btn.dataset.itemId) return;
    e.preventDefault();
    const id = btn.dataset.itemId;
    if (e.shiftKey) {
      if (player.deleteItem(id)) {
        sync();
        syncInventory();
        onMachineChanged?.();
      }
    } else if (ITEMS[id]?.kind === 'food' || ITEMS[id]?.kind === 'oil' || ITEMS[id]?.kind === 'coat' || ITEMS[id]?.carrier) {
      if (ITEMS[id].carrier) player.wear(id); else player.useItem(id);
      sync();
      syncInventory();
      onMachineChanged?.();
    }
  });

  // Build crafting recipe rows (Craft tab, 2-column grid with Craft + x5)
  const recipeRows = RECIPES.map((r) => {
    const def = ITEMS[r.out];
    const row = document.createElement('div');
    row.className = 'craft-row';
    row.dataset.craftOut = r.out;
    row.dataset.recipeId = r.id;
    row.innerHTML = `
      <span class="cr-ico">${def.icon}</span>
      <div class="cr-info">
        <div class="cr-name">${def.name}${r.count > 1 ? ` ×${r.count}` : ''}</div>
        <div class="cr-desc">${r.desc}</div>
        <div class="cr-cost"></div>
        <div class="cr-at"></div>
      </div>
      <div class="cr-btns">
        <button type="button" class="cr-btn">Craft</button>
        <button type="button" class="cr-btn x5" title="Craft 5">×5</button>
      </div>
    `;
    const btn = row.querySelector('.cr-btn:not(.x5)');
    const btn5 = row.querySelector('.cr-btn.x5');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (player.craft(r.id, 1)) {
        onCraft?.(r);
        sync();
        syncCraftView();
      }
    });
    btn5.addEventListener('click', (e) => {
      e.stopPropagation();
      if (player.craft(r.id, 5)) {
        onCraft?.(r);
        sync();
        syncCraftView();
      }
    });
    craftList.appendChild(row);
    return { root: row, recipe: r, costEl: row.querySelector('.cr-cost'), atEl: row.querySelector('.cr-at'), btn, btn5 };
  });

  if (invCloseBtn) {
    invCloseBtn.addEventListener('click', () => onInventoryClose?.());
  }

  let invOpen = false;
  function setInventoryOpen(open, tab = null) {
    invOpen = open;
    pickSlot = -1; setBin(false); setAsk(false);
    invModal.hidden = !open;
    if (open) {
      if (tab) setInvTab(tab);
      else setInvTab(invTab);
    } else hideTip();
  }

  function matchesCategory(def, flt, q) {
    if (!def) return false;
    if (flt === 'tech' || flt === 'magic') {
      if ((def.axis || 'neutral') !== flt) return false;
    } else if (flt === 'tool') {
      if (def.kind !== 'tool' && def.kind !== 'mana' && def.kind !== 'build' && def.kind !== 'boat') return false;
    } else if (flt === 'food' || flt === 'mat') {
      if (def.kind !== flt) return false;
    }
    if (q && !def.name.toLowerCase().includes(q) && !(def.desc || '').toLowerCase().includes(q)) return false;
    return true;
  }

  function syncSkillsView() {
    if (!skillGrid) return;
    const sk = player.state.skills;
    const totalLvl = SKILL_DEFS.reduce((acc, d) => acc + (sk[d.id]?.lvl || 0), 0);
    if (skillTotalLbl) skillTotalLbl.textContent = `Total Skill Level: ${totalLvl} / ${SKILL_DEFS.length * MAX_SKILL_LVL}`;
    const cards = SKILL_DEFS.filter((d) => {
      if (skillFilter !== 'all' && d.cat !== skillFilter) return false;
      if (skillQuery && !d.name.toLowerCase().includes(skillQuery) && !d.desc.toLowerCase().includes(skillQuery) && !d.perks.some(([, t]) => t.toLowerCase().includes(skillQuery))) return false;
      return true;
    }).map((d) => {
      const st = sk[d.id] || { lvl: 0, xp: 0 };
      const need = xpForLevel(st.lvl);
      const pct = st.lvl >= MAX_SKILL_LVL ? 100 : Math.min(100, Math.round((st.xp / need) * 100));
      const perks = d.perks.map(([req, txt]) => `<span class="sk-perk ${st.lvl >= req ? 'on' : ''}">Lv.${req} ${txt}</span>`).join('');
      return `
        <div class="sk-card">
          <div class="sk-head">
            <span class="sk-ico">${d.icon}</span>
            <span class="sk-title">${d.name}</span>
            <span class="sk-lvl">Lv. ${st.lvl}</span>
          </div>
          <div class="sk-bar"><div class="sk-fill" style="width:${pct}%"></div></div>
          <div class="sk-xp"><span>${d.cat.toUpperCase()}</span><span>${st.lvl >= MAX_SKILL_LVL ? 'MAX' : `${Math.floor(st.xp)} / ${need} XP`}</span></div>
          <div class="sk-bonus">${d.bonusText(st.lvl)}</div>
          <div class="sk-desc">${d.desc}</div>
          <div class="sk-perks">${perks}</div>
        </div>
      `;
    }).join('');
    skillGrid.innerHTML = cards || '<p class="inv-tip">No matching skills.</p>';
  }

  function syncCraftView() {
    if (!invOpen) return;
    for (const row of recipeRows) {
      const outDef = ITEMS[row.recipe.out];
      row.root.hidden = !player.hasSeenAll(row.recipe.cost) || !matchesCategory(outDef, craftFilter, craftQuery);
      const st = STATIONS[row.recipe.at || 'hand'], here = player.atStation(row.recipe);
      const { tool } = row.recipe, lacks = tool && !player.countItem(tool);
      row.atEl.textContent = tool ? `${ITEMS[tool].icon} ${ITEMS[tool].name}${lacks && !here ? ' · none in your pack' : ''}` : `${st.icon} ${st.name}${here ? '' : ' · none close by'}`;
      row.atEl.classList.toggle('no', !here);
      row.btn.disabled = !here || !player.hasIngredients(row.recipe.cost, 1);
      row.btn5.disabled = !here || !player.hasIngredients(row.recipe.cost, 5);
      row.costEl.innerHTML = Object.entries(row.recipe.cost)
        .map(([id, need]) => {
          const have = player.countItem(id);
          const item = ITEMS[id];
          return `<span class="${have >= need ? 'ok' : 'no'}">${item.icon} ${fmtCnt(have)}/${need}</span>`;
        })
        .join('');
    }
  }

  // the slots for food, water and medicine: what is worn there, what is in it, and what in the pack could be
  function carryHtml(k) {
    const s = player.state, C = CARRY[k], w = s.carry[k], bag = w && ITEMS[w.id], chip = (cls, data, txt, tip) => `<button type="button" class="carry-it ${cls}" ${data} title="${tip}">${txt}</button>`;
    const spare = Object.keys(s.bag).filter((id) => ITEMS[id]?.carrier === k).map((id) => chip('add', `data-wear="${id}"`, `Wear ${ITEMS[id].icon} ${ITEMS[id].name}`, ITEMS[id].desc)).join('');
    if (!w) return `<div class="carry"><div class="carry-head"><span>${C.icon}</span><div><div style="font-size:10px;opacity:.72">${C.name}</div>Empty</div></div><div class="carry-row">${spare || `<span class="col-sub">${C.empty}</span>`}</div></div>`;
    const held = Object.entries(w.items), can = Object.keys(s.bag).filter((id) => fits(ITEMS[id], bag) && room(w, id) > 0);
    const inside = held.map(([id, n]) => chip('', `data-unstow="${id}" data-carry="${k}"`, `${ITEMS[id].icon} ${ITEMS[id].name} ${n}/${bag.stack}`, 'Click to put it back in the pack')).join('') + `<span class="carry-it free">empty</span>`.repeat(Math.max(0, bag.slots - held.length));
    return `<div class="carry on"><div class="carry-head"><span>${bag.icon}</span><div><div style="font-size:10px;opacity:.72">${C.name}</div>${bag.name}</div>${can.length ? `<button class="m-btn primary" data-carry-fill="${k}">Fill</button>` : ''}<button class="m-btn" data-carry-off="${k}">Take off</button></div>
      ${bag.sips ? `<div class="col-sub">💧 ${w.water} of ${bag.sips} mouthfuls. Fill it with [E] at a stream, pool or lake</div>` : ''}
      ${bag.slots ? `<div class="carry-row">${inside}</div>` : ''}
      ${can.length || spare ? `<div class="carry-row">${can.map((id) => chip('add', `data-stow="${id}"`, `+ ${ITEMS[id].icon} ${ITEMS[id].name}`, 'Click to put it in')).join('')}${spare}</div>` : ''}</div>`;
  }
  function carryClick(el) {
    const b = el.closest('[data-wear],[data-stow],[data-unstow],[data-carry-fill],[data-carry-off]'); if (!b) return false;
    const d = b.dataset;
    if (d.wear) player.wear(d.wear); else if (d.stow) player.stow(d.stow); else if (d.unstow) player.unstow(d.carry, d.unstow); else if (d.carryFill) player.fillCarrier(d.carryFill); else player.takeOff(d.carryOff);
    sync(); syncAugmentView(); onMachineChanged?.();
    return true;
  }

  function syncAugmentView() {
    if (!invViewAug) return;
    const s = player.state;
    const b = s.augBonuses;
    const held = player.getSelectedDef();
    const is2H = Boolean(held?.twoHanded);

    // Build dynamic Equipped list:
    // - Weapon/Tool Socket, Off-Hand (greyed out when holding 2H), Piercing
    // - Dynamic Rings (1 slot initially; each equipped ring opens another up to 10)
    // - Hidden until discovered: Tattoos (dynamic 1..10), Implant/Blessing, Carried Relic
    const slotsHtml = [];
    const pushSlot = (key, label, ico, augId, disabled2H = false) => {
      const eq = augId ? AUGMENTS[augId] : null;
      const cls = `aug-slot ${eq ? 'on' : ''} ${disabled2H ? 'disabled-2h' : ''}`;
      const sub = disabled2H ? `${label} · 2H (${held.name})` : label;
      const val = eq ? eq.name : (disabled2H ? 'Inactive (2-Handed)' : 'Empty');
      slotsHtml.push(`<div class="${cls}" ${eq ? `data-unequip="${key}" data-tip-aug="${augId}" style="cursor:pointer" title="Click to unequip"` : ''}><span>${eq ? eq.icon : ico}</span><div><div style="font-size:10px;opacity:.72">${sub}</div><div>${val}</div></div></div>`);
    };

    pushSlot('head', 'Head', '⛑️', s.augments.head);
    pushSlot('body', 'Body', '🦺', s.augments.body);
    pushSlot('legs', 'Legs', '👖', s.augments.legs);
    pushSlot('feet', 'Feet', '🥾', s.augments.feet);
    if (s.coat) { const c = ITEMS[s.coat], r = resistText(coatResist(c, s.augments)); slotsHtml.push(`<div class="aug-slot on"><span>${c.icon}</span><div><div style="font-size:10px;opacity:.72">Treatment · ${Math.min(softWorn(s.augments), FULL_COAT)} of ${FULL_COAT} pieces</div><div>${c.name}${r ? ` · ${r}` : ''}</div></div></div>`); }
    pushSlot('socket', 'Weapon / Tool Socket', '🔩', s.augments.socket);
    pushSlot('offhand', 'Off-Hand', '🛡', s.augments.offhand, is2H);

    const ringCount = Math.min(MAX_RINGS, s.augments.rings.length + 1);
    for (let i = 0; i < ringCount; i++) {
      pushSlot(`ring${i}`, `Ring ${i + 1}${i === 0 && s.augments.rings.length === 0 ? '' : ` / ${MAX_RINGS}`}`, '💍', s.augments.rings[i] || null);
    }

    const discPiercing = player.isAugSlotDiscovered('piercing');
    const discTattoo = player.isAugSlotDiscovered('tattoo');
    const discImplant = player.isAugSlotDiscovered('implant');
    const discRelic = player.isAugSlotDiscovered('relic');
    if (discPiercing) {
      const prcCount = Math.min(MAX_PIERCINGS, s.augments.piercings.length + 1);
      for (let i = 0; i < prcCount; i++) {
        pushSlot(`piercing${i}`, `Piercing ${i + 1}${i === 0 && s.augments.piercings.length === 0 ? '' : ` / ${MAX_PIERCINGS}`}`, '💎', s.augments.piercings[i] || null);
      }
    }
    if (discTattoo) {
      const tatCount = Math.min(MAX_TATTOOS, s.augments.tattoos.length + 1);
      for (let i = 0; i < tatCount; i++) {
        pushSlot(`tattoo${i}`, `Tattoo ${i + 1}${i === 0 && s.augments.tattoos.length === 0 ? '' : ` / ${MAX_TATTOOS}`}`, '🖋', s.augments.tattoos[i] || null);
      }
    }
    if (discImplant) pushSlot('implant', 'Implant / Blessing', '🧬', s.augments.implant);
    if (discRelic) pushSlot('relic', 'Carried Relic', '🏺', s.augments.relic);

    const synSection = b.synergies.length
      ? `<h3>Active Synergies</h3><div class="m-row">${b.synergies.map((sy) => `<span class="m-chip" style="border-color:#fbbf2488;color:#fde68a">${sy}</span>`).join('')}</div>`
      : '';

    const forgeRows = AUG_LIST.filter((a) => {
      if (!player.isAugSlotDiscovered(a.slot)) return false;
      if (!s.ownedAugs.includes(a.id) && !costsOf(a).some(player.hasSeenAll)) return false;
      if (augFilter === 'tech' && a.axis !== 'tech') return false;
      if (augFilter === 'magic' && a.axis !== 'magic') return false;
      if (augFilter === 'owned' && !s.ownedAugs.includes(a.id)) return false;
      if (augQuery && !a.name.toLowerCase().includes(augQuery) && !a.desc.toLowerCase().includes(augQuery) && !a.slot.toLowerCase().includes(augQuery)) return false;
      return true;
    }).map((a) => {
      const isMulti = a.slot === 'ring' || a.slot === 'piercing' || a.slot === 'tattoo';
      const owned = s.ownedAugs.includes(a.id);
      const isEq = isMulti
        ? (a.slot === 'ring' ? s.augments.rings.includes(a.id) : a.slot === 'piercing' ? s.augments.piercings.includes(a.id) : s.augments.tattoos.includes(a.id))
        : s.augments[a.slot] === a.id;
      const price = costNow(a, player), canForge = (isMulti || !owned) && player.hasIngredients(price);
      const canAddMore = a.slot === 'ring' ? s.augments.rings.length < MAX_RINGS : a.slot === 'piercing' ? s.augments.piercings.length < MAX_PIERCINGS : a.slot === 'tattoo' ? s.augments.tattoos.length < MAX_TATTOOS : !isEq;
      const costs = Object.entries(price).map(([id, need]) => {
        const have = player.countItem(id);
        return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${fmtCnt(have)}/${need}</span>`;
      }).join('');
      const act = isMulti
        ? (owned && canAddMore
          ? `<button class="m-btn primary" data-aug-equip="${a.id}">+ Equip</button>`
          : !canAddMore
            ? `<button class="m-btn" disabled>Full</button>`
            : `<button class="m-btn primary" data-aug-craft="${a.id}" ${canForge ? '' : 'disabled'}>Forge</button>`)
        : (isEq
          ? `<button class="m-btn" disabled>✓ Equipped</button>`
          : owned
            ? `<button class="m-btn primary" data-aug-equip="${a.id}">Equip</button>`
            : `<button class="m-btn primary" data-aug-craft="${a.id}" ${canForge ? '' : 'disabled'}>Forge</button>`);
      return `<div class="craft-row" data-aug-id="${a.id}"><div class="cr-ico">${a.icon}</div><div><div class="cr-name">${a.name} <span style="font-size:10px;opacity:.7">(${a.slot} · ${a.axis})</span></div><div class="cr-desc">${a.desc}${a.fx.resist ? ` Resist ${resistText(a.fx.resist)}.` : ''}</div><div class="cr-cost">${costs}</div></div>${act}</div>`;
    }).join('');

    const bonusPills = [
      { ico: '❤', txt: `${s.maxHealth} HP`, name: 'Max Health', desc: `Base + Workbench Tunic + Equipped Gear (+${b.maxHp || 0} HP${b.hpRegen ? `, +${b.hpRegen.toFixed(1)} HP/s regen` : ''}).` },
      { ico: '⚡', txt: `${s.maxStamina} STA`, name: 'Max Stamina', desc: `Base + Satchel + Equipped Gear (+${b.maxSta || 0} STA).` },
      { ico: '✦', txt: `${s.maxMana} MP`, name: 'Max Mana', desc: `Base + Amulet + Equipped Gear (+${b.maxMp || 0} MP${b.mpRegen ? `, +${b.mpRegen.toFixed(1)} MP/s regen` : ''}).` },
      { ico: '🛠', txt: `×${b.toolMult.toFixed(2)} Tool`, name: 'Tool & Weapon Power', desc: `Multiplier to harvesting & combat damage from equipped sockets, rings, and off-hand gear.` },
      { ico: '🔮', txt: `×${b.spellMult.toFixed(2)} Spell`, name: 'Spell Power', desc: `Multiplier to Mana spell damage, duration, and healing from equipped arcane gear.` },
      { ico: '🏃', txt: `×${b.moveMult.toFixed(2)} Move`, name: 'Movement Speed', desc: `Multiplier to walking, sprinting, and gliding speed from boots, greaves, and implants.` },
      ...(b.dmgReduce > 0 ? [{ ico: '🛡', txt: `-${Math.round(b.dmgReduce * 100)}% Dmg`, name: 'Damage Reduction', desc: `Incoming damage blocked by equipped armor & active 1H off-hand shield.` }] : []),
      ...Object.keys(b.resist).map((t) => ({ ico: DMG_TYPE_META[t].icon, txt: `-${Math.round(b.resist[t] * 100)}% ${DMG_TYPE_META[t].label}`, name: `${DMG_TYPE_META[t].label} Resistance`, desc: `Taken off ${DMG_TYPE_META[t].label} damage after Damage Reduction. From gear, food & potions, up to 75%.` })),
    ];
    const bonusHtml = bonusPills.map((p) => `<span class="gb-pill" data-tip-name="${p.name}" data-tip-ico="${p.ico}" data-tip-desc="${p.desc}" title="${p.name}: ${p.desc}">${p.ico} ${p.txt}</span>`).join('');

    invViewAug.innerHTML = `
      <div class="gear-bonuses">${bonusHtml}</div>
      <div class="aug-cols">
        <div class="aug-card" style="overflow-y:auto">
          <h3>Carried</h3>
          ${Object.keys(CARRY).map(carryHtml).join('')}
          <h3>Equipped</h3>
          <div class="aug-grid">${slotsHtml.join('')}</div>
          ${synSection}
        </div>
        <div class="aug-card" style="overflow:hidden">
          <h3>Gear Forge</h3>
          <div class="inv-tools row-tools">
            <input id="aug-search" type="text" placeholder="Search gear &amp; augments…" value="${augQuery.replace(/"/g, '&quot;')}" autocomplete="off">
            <div class="flt-bar">
              <button type="button" class="flt-btn ${augFilter === 'all' ? 'active' : ''}" data-aug-flt="all">All</button>
              <button type="button" class="flt-btn ${augFilter === 'tech' ? 'active' : ''}" data-aug-flt="tech">⚙ Tech</button>
              <button type="button" class="flt-btn ${augFilter === 'magic' ? 'active' : ''}" data-aug-flt="magic">✦ Magic</button>
              <button type="button" class="flt-btn ${augFilter === 'owned' ? 'active' : ''}" data-aug-flt="owned">Owned</button>
            </div>
          </div>
          <div style="flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px">${forgeRows || '<p class="inv-tip">Discover materials to unlock Gear Forge blueprints.</p>'}</div>
        </div>
      </div>
    `;
    const augIn = invViewAug.querySelector('#aug-search');
    if (augIn) {
      augIn.addEventListener('keydown', (e) => e.stopPropagation());
      augIn.addEventListener('input', () => {
        augQuery = augIn.value.trim().toLowerCase();
        const pos = augIn.selectionStart;
        syncAugmentView();
        const next = invViewAug.querySelector('#aug-search');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
  }

  function syncResonanceView() {
    if (!invViewRes) return;
    const s = player.state;
    const r = s.resonance;
    const b = s.augBonuses;
    const tot = Math.max(0.01, r.techLoad + r.magicLoad);
    const tPct = Math.round((r.techLoad / tot) * 100);
    const mPct = Math.round((r.magicLoad / tot) * 100);
    const modeColor = r.mode === 'INTERFERENCE' ? '#f87171' : r.mode === 'TECH' ? '#fbbf24' : r.mode === 'MAGIC' ? '#c084fc' : '#94a3b8';

    const hbBase = s.hotbarPage * 9;
    const loadRows = [];
    for (let i = 0; i < 9; i++) {
      const def = player.getSlotDef(hbBase + i);
      if (!def || !def.load) continue;
      const w = i === s.selected ? 1.5 : 0.6;
      const col = def.axis === 'tech' ? '#fbbf24' : '#c084fc';
      loadRows.push(`<div class="res-item"><span>${def.icon} ${def.name} <span style="opacity:.6">(Slot ${i + 1}${i === s.selected ? ' · Held 1.5×' : ''})</span></span><strong style="color:${col}">${def.axis === 'tech' ? '⚙' : '✦'} +${(def.load * w).toFixed(1)}</strong></div>`);
    }
    if (s.upgrades.amulet) loadRows.push(`<div class="res-item"><span>📿 Crystal Amulet (Upgrade)</span><strong style="color:#c084fc">✦ +2.0</strong></div>`);
    if (s.upgrades.glider) loadRows.push(`<div class="res-item"><span>🪂 Mana Glider (Upgrade)</span><strong style="color:#c084fc">✦ +1.0</strong></div>`);
    if (b.techLoad > 0) loadRows.push(`<div class="res-item"><span>🧬 Equipped Tech Augments</span><strong style="color:#fbbf24">⚙ +${b.techLoad.toFixed(1)}</strong></div>`);
    if (b.magicLoad > 0) loadRows.push(`<div class="res-item"><span>🧬 Equipped Magic Augments</span><strong style="color:#c084fc">✦ +${b.magicLoad.toFixed(1)}</strong></div>`);

    const knowShip = Boolean(s.discoveredEndgame?.starship || s.capstones.north || s.capstones.south || s.creative);
    const knowPlanar = Boolean(s.discoveredEndgame?.planar || s.capstones.west || s.capstones.east || s.creative);
    const civCards = ['north', 'south', 'west', 'east'].map((k) => {
      const m = CIV_META[k];
      const cap = s.capstones[k];
      const showCap = (k === 'north' || k === 'south') ? knowShip : knowPlanar;
      const capChip = showCap
        ? `<span class="m-chip" style="border-color:${cap ? '#4ade8077' : '#ffffff22'};color:${cap ? '#4ade80' : '#94a3b8'}">${cap ? '✅ Capstone' : '⏳ Pending'}</span>`
        : '';
      return `<div class="res-item"><span>${m.icon} <strong>${m.name}</strong> <span style="opacity:.7">(${m.dir})</span></span><span style="display:flex;gap:6px;align-items:center"><span class="m-chip">Mastery ${s.mastery[k] || 0}</span>${capChip}</span></div>`;
    }).join('');
    const endgameChips = [
      `<span class="m-chip">📜 Lore Codex: ${s.codex.length}/${LORE_ENTRIES.length}</span>`,
      ...(knowShip ? [`<span class="m-chip" style="color:${s.capstones.north && s.capstones.south ? '#4ade80' : '#94a3b8'}">🚀 Starship (N+S): ${s.capstones.north && s.capstones.south ? 'READY' : 'Locked'}</span>`] : []),
      ...(knowPlanar ? [`<span class="m-chip" style="color:${s.capstones.west && s.capstones.east ? '#4ade80' : '#94a3b8'}">✨ Planar Gate (W+E): ${s.capstones.west && s.capstones.east ? 'READY' : 'Locked'}</span>`] : []),
    ].join('');

    invViewRes.innerHTML = `
      <div class="aug-card" style="overflow-y:auto">
        <h3>Tech vs. Magic Resonance</h3>
        <div style="font-size:14px;font-weight:800;color:${modeColor}">${r.mode === 'INTERFERENCE' ? '⚠ TECH / MAGIC INTERFERENCE' : `● ${r.mode} ALIGNMENT`}${b.interfReduce > 0 ? ` · -${Math.round(b.interfReduce * 100)}% Dampening` : ''}</div>
        <div class="res-meter" style="height:14px"><div class="res-t" style="width:${tPct}%"></div><div class="res-m" style="width:${mPct}%"></div></div>
        <div class="m-row">
          <span class="m-chip" style="color:#fbbf24">⚙ Tech Load ${r.techLoad.toFixed(1)} · Eff ${Math.round(r.techEff * 100)}%</span>
          <span class="m-chip" style="color:#c084fc">✦ Magic Load ${r.magicLoad.toFixed(1)} · Eff ${Math.round(r.magicEff * 100)}%</span>
        </div>
        <h3>Active Hotbar (${s.hotbarPage + 1}/${HOTBAR_PAGES}) &amp; Gear Load</h3>
        <div class="res-list">${loadRows.length ? loadRows.join('') : '<span class="m-chip" style="opacity:.65">No Tech or Magic load on active hotbar — Neutral survival mode (100% efficiency).</span>'}</div>
        <p class="inv-tip">Tip: Keep Tech gear on one hotbar and Magic gear on another (switch instantly with ↑/↓), or place 🛡 Faraday Shield Walls to block 65% of nearby structure interference.</p>
      </div>
      <div class="aug-card" style="overflow-y:auto">
        <h3>Civilization Mastery</h3>
        <div class="res-list">${civCards}</div>
        <div class="m-row" style="margin-top:4px">${endgameChips}</div>
      </div>
    `;
  }

  if (invViewAug) onPress(invViewAug, (e) => e.target, (el) => {
    if (carryClick(el)) return;
    const flt = el.closest('[data-aug-flt]');
    if (flt) {
      augFilter = flt.dataset.augFlt || 'all';
      syncAugmentView();
      return;
    }
    const un = el.closest('[data-unequip]');
    if (un) {
      player.equipAugment(un.dataset.unequip, null);
      sync(); syncAugmentView(); onMachineChanged?.();
      return;
    }
    const btn = el.closest('button');
    if (!btn) return;
    if (btn.dataset.augCraft) {
      if (player.craftAugment(btn.dataset.augCraft)) {
        onCraft?.(); sync(); syncAugmentView(); onMachineChanged?.();
      }
    } else if (btn.dataset.augEquip) {
      const a = AUGMENTS[btn.dataset.augEquip];
      const slot = a.slot === 'ring' ? 'ring' : a.slot === 'tattoo' ? 'tattoo' : a.slot;
      if (player.equipAugment(slot, a.id)) {
        sync(); syncAugmentView(); onMachineChanged?.();
      }
    }
  });

  function syncInventory() {
    if (!invOpen) return;
    const s = player.state;
    const cap = player.getHotbarSlots();
    const pages = player.getHotbarPages();
    for (let p = 0; p < HOTBAR_PAGES; p++) {
      const r = hbRowEls[p];
      if (!r) continue;
      r.hidden = p >= pages;
      r.classList.toggle('active-row', p === s.hotbarPage);
    }
    for (let i = 0; i < SLOT_COUNT; i++) {
      const st = player.getSlotItem(i);
      const def = st ? ITEMS[st.id] : null;
      const el = invSlotEls[i];
      el.root.hidden = (i % SLOTS_PER_BAR) >= cap;
      el.root.draggable = Boolean(def);
      el.root.classList.toggle('is-hb', (i / SLOTS_PER_BAR | 0) === s.hotbarPage);
      el.ico.innerHTML = def ? def.icon : '';
      el.cnt.textContent = def && (st.count > 1 || (def.maxStack > 1 && st.count > 0)) ? fmtCnt(st.count) : '';
      el.root.classList.toggle('zero', Boolean(st && st.id !== 'hands' && st.count <= 0));
      el.root.classList.toggle('picked', i === pickSlot);
      el.root.classList.toggle('ax-tech', def?.axis === 'tech');
      el.root.classList.toggle('ax-magic', def?.axis === 'magic');
    }
    // Render Full Unlimited Bag on the right
    if (bagGrid) {
      const ordKind = { tool: 0, mana: 1, build: 2, food: 3, mat: 4, junk: 6 };
      const entries = Object.entries(s.bag)
        .filter(([id, cnt]) => (id === 'hands' || cnt > 0) && ITEMS[id])
        .sort(([a], [b]) => {
          const da = ITEMS[a], db = ITEMS[b];
          return ((ordKind[da.kind] ?? 5) - (ordKind[db.kind] ?? 5)) || da.name.localeCompare(db.name);
        });
      if (bagCountLbl) bagCountLbl.textContent = `${entries.length} item types · ∞ stack`;
      const filtered = entries.filter(([id]) => matchesCategory(ITEMS[id], packFilter, packQuery));
      bagGrid.innerHTML = filtered.map(([id, cnt]) => {
        const def = ITEMS[id];
        const ax = def.axis === 'tech' ? 'ax-tech' : def.axis === 'magic' ? 'ax-magic' : '';
        const put = s.savedFood.includes(id);
        const eatHtml = MEALS[id] ? `<span class="bag-eat" data-eat="${id}" title="${put ? 'Put by. Click to let it be eaten when you are hungry' : 'Eaten by itself when you are hungry. Click to put it by'}">${put ? '🔒' : '🍽'}</span>` : '';
        const cntHtml = id === 'hands' ? '' : `<span class="hb-cnt">${fmtCnt(cnt)}</span>`;
        return `<button type="button" class="bag-item ${ax}${id === bin.marked ? ' marked' : ''}" draggable="true" data-item-id="${id}">${eatHtml}${cntHtml}<span class="hb-ico">${def.icon}</span><span class="bag-name">${id === bin.marked ? 'Tap again' : def.name}</span></button>`;
      }).join('') || '<p class="inv-tip">No matching items in inventory.</p>';
    }
  }

  let lastSel = -1, lastStatus = '', lastLoot = '', lastBuffKey = '', lastCrossSc = '1.00', lastDmgOp = '0';
  let lastFed = '', lastFedW = -1, lastWet = '', lastWetW = -1;
  let lastHp = -1, lastMaxHp = -1, lastSta = -1, lastMaxSta = -1, lastMp = -1, lastMaxMp = -1, lastExh = false;
  let lastTargetId = '', lastTargetHp = -1, lastTargetFx = '';

  const stateOf = (node) => `${statusText(node)}${node.hint || ''}${node.type === 'fauna' ? offerText(node) : ''}`;
  function setTarget(node) {
    const sh = node && !invOpen ? shaken(node, performance.now() / 1000) : 0; shakeEl.hidden = sh <= 0; if (sh > 0) shakeEl.firstChild.style.transform = `scaleX(${sh})`;
    if (!node || invOpen) {
      if (lastTargetId !== '') {
        lastTargetId = '';
        targetBox.hidden = true;
      }
      return;
    }
    if (node.id !== lastTargetId || node.hp !== lastTargetHp || stateOf(node) !== lastTargetFx || node.name !== targetName.textContent) {
      lastTargetId = node.id;
      lastTargetHp = node.hp; lastTargetFx = stateOf(node);
      targetBox.hidden = false;
      targetName.textContent = node.name;
      const hint =
        canPick(node) ? `[E] Pick ${node.fruit.plural}${player.getSelectedDef()?.id === 'hands' ? '' : ' · [LMB] Chop'}` :
        node.type === 'soil' ? node.hint :
        node.type === 'tree' ? (node.minutes && !node.scorched && !node.alight ? `Bears fruit in about ${node.minutes} min · ` : '') + (player.getSelectedDef()?.id === 'hands' ? '[Need Axe] Craft Crude Frond Axe' : '[LMB] Chop') :
        node.type === 'pebble' ? '[LMB] Pick Up Small Stone' :
        node.type === 'coconut' ? '[LMB] Pick Up Coconut' :
        node.type === 'herb' ? '[LMB] Pick' :
        node.type === 'bird' || node.type === 'critter' ? `[LMB] ${player.getSelectedDef()?.ammoType ? 'Shoot' : 'Strike'}` :
        node.type === 'loot' || node.type === 'city' || node.type === 'sea' ? node.hint :
        node.type === 'case' ? '[E] Open' :
        node.type === 'wren' ? '[E] Talk' :
        node.type === 'flotsam' ? (node.flotsam.whole ? '[E] Open' : '[E] Search') :
        node.type === 'fish' ? (player.getSelectedDef()?.id === 'hands' ? (node.pinches ? '[LMB] Grab (mind the claws)' : '[LMB] Grab (slippery)') : '[LMB] Catch') :
        node.type === 'shell' ? '[E] Pick Up' :
        node.type === 'frond' ? '[LMB] Pick Up Palm Frond' :
        node.type === 'branch' ? '[LMB] Pick Up Branch' :
        node.type === 'plant' ? '[LMB] Gather Plant' :
        node.type === 'skeleton' ? (node.scanned ? '[E] Read Castaway Journal' : '[E] Search Skeleton & Journal') :
        node.type === 'crystal' ? '[LMB] Harvest' :
        node.type === 'pet' || node.type === 'horse' ? node.hint :
        node.type === 'fauna' ? [offerText(node), '[LMB] Hunt', statusText(node), profileText(node.kind)].filter(Boolean).join(' · ') :
        node.type === 'dynMob' || node.type === 'spawner' ? ['[LMB] Attack', statusText(node), profileText(node.kind)].filter(Boolean).join(' · ') :
        node.type === 'sanctum_forge' ? `[E] Open ${node.name}` :
        node.type === 'workbench' ? '[E] Open Workbench' :
        node.type === 'campfire' ? '[E] Cook (Tier 1 Campfire)' :
        node.type === 'campfire_out' ? '[E] Light Campfire (1 Wood)' :
        node.type === 'hearth' ? '[E] Cook (Tier 2 Iron Hearth)' :
        node.type === 'culinary_forge' ? '[E] Cook (Tier 3 Culinary Forge)' :
        node.type === 'hub' ? '[E] Open Research Hub' :
        node.type === 'boat' ? `[E] Board ${node.name}${node.building?.type === 'canoe' ? ' · [R] Pick Up' : ''}` :
        node.type === 'tank' ? '[E] Drive Armored Tank' :
        node.type === 'carpet' ? '[E] Fly · Drinks Spirit Dew' :
        node.type === 'strider' ? '[E] Ride · Walks on your Mana' :
        node.type === 'hovercar' ? `[E] Ride · Charge ${Math.round((node.building.charge || 0) * 100)}%` :
        node.type === 'motorbike' ? `[E] Ride · ${(node.building.coal || 0).toFixed(1)} of 8 Coal` :
        node.type === 'door' ? (node.building?.open ? '[E] Close Door' : '[E] Open Door') :
        node.type === 'bed' ? '[E] Set Spawn / Sleep at Night' :
        node.type === 'booster' ? '[E] Orbital Launch Control' :
        node.type === 'stardrive' ? '[E] Star-Drive Telemetry' :
        node.type === 'alembic' ? '[E] Distil & Brew' :
        node.type === 'plan_gate' ? '[E] Open Planetary Gate' :
        node.type === 'sanctuary' ? '[E] Commune with Spirits' :
        node.type === 'mirror' ? '[E] Look into the Mirror' :
        node.type === 'dish' ? (dishLooks() ? '[E] Look into the Water' : '[E] Pour 2 Spirit Dew and Look') :
        node.type === 'planar_altar' ? '[E] Planar Communion Altar' :
        node.type === 'harbor' ? '[E] Ring the Harbour Bell' :
        node.type === 'landmark' ? (node.scanned ? 'Surveyed' : '[E] Survey the Land') :
        node.type === 'ruin' ? (node.scanned ? '[E] Read Archive (Scanned)' : '[E] Scan Ancient Archive') :
        node.type === 'machine' ? '[E] Configure / Collect' :
        (node.type === 'rock' && player.getSelectedDef()?.id === 'hands') ? '[Need Axe/Pick] Break Boulder' :
        '[LMB] Mine';
      targetHint.textContent = mob ? touchWords(hint) : hint;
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

    if (hp !== lastHp || s.maxHealth !== lastMaxHp) {
      lastHp = hp; lastMaxHp = s.maxHealth;
      hpFill.style.transform = `scaleX(${s.health / s.maxHealth})`;
      hpVal.textContent = `${hp}/${s.maxHealth}`;
    }
    if (sta !== lastSta || s.maxStamina !== lastMaxSta || s.exhausted !== lastExh) {
      lastSta = sta; lastMaxSta = s.maxStamina;
      lastExh = s.exhausted;
      staFill.style.transform = `scaleX(${s.stamina / s.maxStamina})`;
      staVal.textContent = `${sta}/${s.maxStamina}`;
      staBar.classList.toggle('exhausted', s.exhausted);
    }
    if (mp !== lastMp || s.maxMana !== lastMaxMp) {
      lastMp = mp; lastMaxMp = s.maxMana;
      mpFill.style.transform = `scaleX(${s.mana / s.maxMana})`;
      mpVal.textContent = `${mp}/${s.maxMana}`;
    }
    const fed = s.fed <= 0 ? 'starving' : s.fed < 60 ? `${Math.ceil(s.fed)} s` : `${Math.round(s.fed / 60)} min`;
    const fedW = Math.round(Math.min(1, s.fed / FED.full) * 200);
    if (fed !== lastFed || fedW !== lastFedW) {
      lastFed = fed; lastFedW = fedW;
      foodFill.style.transform = `scaleX(${fedW / 200})`;
      foodVal.textContent = fed;
      foodBar.classList.toggle('low', s.fed <= FED.low);
      foodBar.classList.toggle('none', s.fed <= 0);
    }
    const flask = s.carry.drink, wet = (s.wet <= 0 ? 'parched' : s.wet < 60 ? `${Math.ceil(s.wet)} s` : `${Math.round(s.wet / 60)} min`) + (flask ? ` · ${ITEMS[flask.id].icon}${flask.water}` : '');
    const wetW = Math.round(Math.min(1, s.wet / WET.full) * 200);
    if (wet !== lastWet || wetW !== lastWetW) {
      lastWet = wet; lastWetW = wetW;
      wetFill.style.transform = `scaleX(${wetW / 200})`;
      wetVal.textContent = wet;
      wetBar.classList.toggle('low', s.wet <= WET.low);
      wetBar.classList.toggle('none', s.wet <= 0);
    }

    const cap = player.getHotbarSlots();
    const pages = player.getHotbarPages();
    const hbBase = s.hotbarPage * SLOTS_PER_BAR;
    hotbarEl.classList.toggle('cols-2', cap === 2);
    if (hbPager) hbPager.hidden = pages <= 1;
    if (hbPageLbl) hbPageLbl.textContent = `${s.hotbarPage + 1}/${pages}`;
    for (let i = 0; i < SLOTS_PER_BAR; i++) {
      const slot = slotEls[i];
      slot.root.hidden = i >= cap;
      if (i >= cap) continue;
      const st = player.getSlotItem(hbBase + i);
      const def = st ? ITEMS[st.id] : null;
      const ico = def ? def.icon : '';
      const cnt = def && (st.count > 1 || (def.maxStack > 1 && st.count > 0)) ? fmtCnt(st.count) : '';
      if (slot.ico._last !== ico) { slot.ico._last = ico; slot.ico.innerHTML = ico; }
      if (slot.cnt.textContent !== cnt) slot.cnt.textContent = cnt;
      slot.root.classList.toggle('empty-mode', Boolean(st && st.id !== 'hands' && st.count <= 0));
      if (lastSel !== s.selected) slot.root.classList.toggle('active', i === s.selected);
      slot.root.title = def ? `${def.name}${st.count > 1 ? ` (${st.count})` : ''}` : `Empty Slot ${i === 9 ? '0' : i + 1}`;
    }
    lastSel = s.selected;

    const selDef = player.getSlotDef(hbBase + s.selected);
    const label = s.statusMsg ? (mob ? touchWords(s.statusMsg) : s.statusMsg) : selDef ? selDef.name : '';
    if (label !== lastStatus) {
      lastStatus = label;
      statusEl.textContent = label;
      statusEl.classList.toggle('long', label.length > (mob ? 50 : 90));
    }
    syncModeBar();

    if (s.lootToast !== lastLoot) {
      lastLoot = s.lootToast;
      lootEl.innerHTML = mob ? touchWords(s.lootToast) : s.lootToast;
      lootEl.classList.toggle('show', !!s.lootToast);
    }

    const scStr = (1 + s.hitPulse * 0.42).toFixed(2);
    if (scStr !== lastCrossSc) {
      lastCrossSc = scStr;
      crosshairEl.style.transform = `translate(-50%, -50%) scale(${scStr})`;
    }

    // Underwater breath bar & red damage vignette
    const showO2 = s.oxygen < 99.5;
    if (o2Bar.hidden === showO2) o2Bar.hidden = !showO2;
    if (showO2) {
      o2Fill.style.transform = `scaleX(${s.oxygen / s.maxOxygen})`;
      o2Val.textContent = `${Math.round(s.oxygen)}%`;
      o2Bar.classList.toggle('low', s.oxygen < 25);
    }
    const dmgOp = s.damagePulse > 0.01 ? s.damagePulse.toFixed(2) : '0';
    if (dmgOp !== lastDmgOp) {
      lastDmgOp = dmgOp;
      dmgFlash.style.opacity = dmgOp;
    }

    if (buffBar) {
      const meal = s.foodBuffs?.meal;
      const drink = s.foodBuffs?.drink, med = s.foodBuffs?.med;
      const fmtT = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
      const bk = `${meal ? `${meal.id}:${Math.floor(meal.rem)}` : ''}|${drink ? `${drink.id}:${Math.floor(drink.rem)}` : ''}|${med ? `${med.id}:${Math.floor(med.rem)}` : ''}|${s.oil ? s.oil.id + Math.floor(s.oil.rem) : ''}|${afflicted(s).map((id) => id + Math.ceil(s.fx[id].rem)).join()}`;
      if (bk !== lastBuffKey) {
        lastBuffKey = bk;
        const pills = [];
        const fmtFx = (fb) => {
          const b = fb.buff || {};
          const p = [];
          if (b.maxHp) p.push(`+${b.maxHp} HP`);
          if (b.maxSta) p.push(`+${b.maxSta} STA`);
          if (b.maxMp) p.push(`+${b.maxMp} MP`);
          if (b.hpRegen) p.push(`+${b.hpRegen} HP/s`);
          if (b.staRegenMult) p.push(`+${Math.round(b.staRegenMult * 100)}% STA/s`);
          if (b.mpRegenMult) p.push(`+${Math.round(b.mpRegenMult * 100)}% MP/s`);
          if (b.dmgReduce) p.push(`-${Math.round(b.dmgReduce * 100)}% damage taken`);
          if (b.resist) p.push(`Resist ${resistText(b.resist)}`);
          if (b.toolMult) p.push(`+${Math.round(b.toolMult * 100)}% damage`);
          if (b.staSave) p.push(`-${Math.round(b.staSave * 100)}% STA used`);
          if (b.o2Save) p.push(`-${Math.round(b.o2Save * 100)}% air used`);
          return p.join(' · ');
        };
        if (meal && ITEMS[meal.id]) pills.push(`<span class="fb-pill">${ITEMS[meal.id].icon} ${ITEMS[meal.id].name} (${fmtFx(meal)}) · ${fmtT(meal.rem)}</span>`);
        if (drink && ITEMS[drink.id]) pills.push(`<span class="fb-pill drink">${ITEMS[drink.id].icon} ${ITEMS[drink.id].name} (${fmtFx(drink)}) · ${fmtT(drink.rem)}</span>`);
        if (med && ITEMS[med.id]) pills.push(`<span class="fb-pill">${ITEMS[med.id].icon} ${ITEMS[med.id].name} (${fmtFx(med)}) · ${fmtT(med.rem)}</span>`);
        if (s.oil) pills.push(`<span class="fb-pill">${ITEMS[s.oil.id].icon} ${ITEMS[s.oil.id].name} (+${Math.round(OIL_SHARE * 100)}% ${DMG_TYPE_META[s.oil.type].label}, hand weapons) · ${fmtT(s.oil.rem)}</span>`);
        for (const id of afflicted(s)) pills.push(`<span class="fb-pill bad">${statusIcon(id)} ${STATUS[id].label} · ${Math.ceil(s.fx[id].rem)}s</span>`);
        buffBar.hidden = pills.length === 0;
        if (pills.length) buffBar.innerHTML = pills.join('');
      }
    }
  }

  let lastActionTxt = '';
  function syncActionHint(txt) {
    if (!txt) {
      if (!actionPill.hidden) actionPill.hidden = true;
      lastActionTxt = '';
      return;
    }
    if (mob) txt = touchWords(txt);
    actionPill.hidden = false;
    if (txt !== lastActionTxt) {
      lastActionTxt = txt;
      actionPill.textContent = txt;
    }
  }

  let lastBuildKey = '';
  function syncBuild(active, pieceIdx, snapped, mode = 'snap', locked = false, yOff = 0, beltInfo = null, matId = activeBuildMatId) {
    if (matId && matId !== activeBuildMatId) activeBuildMatId = matId;
    if (pieceIdx !== activeBuildPieceIdx) {
      activeBuildPieceIdx = pieceIdx;
      const pid = BUILD_PIECES[pieceIdx]?.id;
      const base = buildPage * 9;
      const onCurBar = pid && player.state.buildHotbars.slice(base, base + 9).includes(pid);
      if (pid && !onCurBar) {
        const found = player.state.buildHotbars.indexOf(pid);
        if (found >= 0 && (found / 9 | 0) < getBuildPages()) buildPage = found / 9 | 0;
      }
      lastModeKey = '';
    }
    buildBar.hidden = !active || invOpen;
    if (buildBar.hidden) { syncModeBar(); return; }
    syncModeBar();
    const p = BUILD_PIECES[pieceIdx];
    const isMat = isMaterialPiece(p.id);
    const matObj = isMat ? (BUILD_MAT_MAP[activeBuildMatId] || BUILD_MATERIALS[0]) : null;
    const costObj = (beltInfo && beltInfo.cost) || (isMat ? costForMaterial(p, matObj.id) : costNow(p, player));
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
    const key = `${pieceIdx}:${snapped}:${mode}:${locked}:${yStr}:${costStr}:${bKey}:${buildPage}:${matObj?.id || ''}`;
    if (key === lastBuildKey) return;
    lastBuildKey = key;
    if (beltInfo) {
      if (beltInfo.phase === 'drag') {
        const dst = beltInfo.snapLabel || 'Ground';
        const tag = `<span class="bp-tag mode-lock">DRAG BELT → ${dst}</span>`;
        buildInfoEl.innerHTML = `<div class="bp-meta">${tag} <strong>${p.name} (${beltInfo.segs || 0} segs)</strong> ${costStr}</div><div class="bp-hint">[LMB] Connect &amp; Build · [RMB / Esc] Cancel Belt</div>`;
      } else {
        const tag = beltInfo.snapLabel ? `<span class="bp-tag">SNAP: ${beltInfo.snapLabel}</span>` : `<span class="bp-tag">BELT START</span>`;
        buildInfoEl.innerHTML = `<div class="bp-meta">${tag} <strong>${p.name}</strong> ${costStr}</div><div class="bp-hint">[LMB] Anchor on OUT port (amber), belt, or ground · [Shift+1-9] Piece · [Tab] Build · [X] Dismantle</div>`;
      }
      return;
    }
    const modeTag = `<span class="bp-tag mode-${mode}">${mode.toUpperCase()}</span>`;
    const lockTag = locked ? `<span class="bp-tag mode-lock">LOCKED</span>` : '';
    const yTag = yStr ? `<span class="bp-tag">${yStr}</span>` : '';
    const matTag = matObj ? `<span class="bp-tag">${matObj.icon} ${matObj.name} (${matObj.hp} HP)</span>` : '';
    const dispName = matObj ? `${matObj.name} ${p.name}` : p.name;
    buildInfoEl.innerHTML = `<div class="bp-meta">${modeTag}${lockTag}${yTag}${matTag} <strong>${dispName}</strong> ${costStr}</div><div class="bp-hint">[Shift+1-9] Piece · ${isMat ? '[T] Material · ' : ''}[Tab] Build · [G] Mode · [R] Rot · [-/=] Elev · [V] Lock · [X] Dismantle</div>`;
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

  let openMachine = null, wrenGive = 'north', wrenTake = 'south'; // what is picked out to swap with Wren
  let lastMachGrid = null;
  let lastMachHtml = '';
  function setMachineOpen(b, grid) {
    openMachine = b || null;
    lastMachGrid = grid || null;
    machModal.hidden = !openMachine;
    lastMachHtml = ''; drawn = null; setAsk(false);
    if (openMachine) syncMachine(grid);
  }

  // drawn anew, a list stays where it was scrolled to
  let drawn = null;
  function drawMach(html) {
    const at = drawn === openMachine ? machBody.firstElementChild?.scrollTop : 0; drawn = openMachine;
    machBody.innerHTML = html; if (machInfo) machInfo.hidden = !ask && !machBody.querySelector(TELLS); if (at) machBody.firstElementChild.scrollTop = at;
  }
  onPress(machBody, (e) => {
    const btn = openMachine && e.target.closest('button'); if (!btn || btn.disabled) return null;
    if (e.pointerType !== 'touch') e.preventDefault();
    return { btn, b: openMachine };
  }, ({ btn, b }) => { if (b === openMachine) machPress(btn); });
  function machPress(btn) {
    const b = openMachine;
    if (btn.dataset.sfCraft) {
      if (player.craftAtSanctum(btn.dataset.sfCraft, b.civ, b.ring)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.wbCraft) {
      if (player.craftWorkbench(btn.dataset.wbCraft)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.make) {
      if (player.craft(btn.dataset.make, +btn.dataset.times)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.cookRecipe) {
      const sTier = b.type === 'culinary_forge' ? 3 : b.type === 'hearth' ? 2 : 1;
      if (player.cookMeal(btn.dataset.cookRecipe, sTier)) {
        onCraft?.();
        lastMachHtml = '';
        sync();
        syncMachine(lastMachGrid);
      }
      return;
    }
    if (btn.dataset.wrenGive) { wrenGive = btn.dataset.wrenGive; if (wrenTake === wrenGive) wrenTake = LANDS.find((k) => k !== wrenGive); syncMachine(lastMachGrid); return; }
    if (btn.dataset.wrenTake) { wrenTake = btn.dataset.wrenTake; syncMachine(lastMachGrid); return; }
    if (btn.dataset.wren) { const [what, ...v] = btn.dataset.wren.split(':'); onWren?.(what, what === 'sign' ? document.getElementById('wren-name')?.value : v.join(':')); return; }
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
      onEnding?.(btn.dataset.victory);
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
      onEnding?.(btn.dataset.victory);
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
    if (btn.dataset.mirror) { const at = openMachine; onMachineClose?.(); onMirror?.(at, btn.dataset.mirror); return; }
    if (btn.dataset.voyage) { onMachineClose?.(); onVoyage?.(btn.dataset.voyage); return; }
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
      onEnding?.(btn.dataset.victory);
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
      onEnding?.(btn.dataset.victory);
      return;
    }
    if (btn.dataset.newWorld) {
      onNewWorld?.();
      return;
    }
    if (b.type === 'hub') {
      setSub('Orbital Research Milestones · E / Esc to close');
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
        return `<div class="craft-row" data-res-id="${r.id}"><div class="cr-ico">${r.icon}</div><div><div class="cr-name">${r.name}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    const st = ensureMachineState(b);
    if (btn.dataset.rec) {
      setRecipe(b, btn.dataset.rec);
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
      const parts = Object.entries(takeOut(st, player.addItem)).map(([id, n]) => `+${n} ${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id}`);
      if (parts.length) player.showLoot(parts.join(' · '));
      else player.setStatus('Inventory full!', 1.2);
      lastMachHtml = '';
      sync();
      syncMachine(lastMachGrid);
      onMachineChanged?.();
    }
  }

  // the Craft tab's recipes that are made at a station, for its own panel
  const makeRows = (at) => RECIPES.filter((r) => r.at === at && player.hasSeenAll(r.cost)).map((r) => {
    const out = ITEMS[r.out];
    const costs = Object.entries(r.cost).map(([id, need]) => {
      const have = player.countItem(id);
      return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon} ${have}/${need}</span>`;
    }).join('');
    const btn = (n, label, cls) => `<button class="m-btn ${cls}" data-make="${r.id}" data-times="${n}" ${player.hasIngredients(r.cost, n) ? '' : 'disabled'}>${label}</button>`;
    return `<div class="craft-row" data-make-id="${r.id}"><div class="cr-ico">${out.icon}</div><div><div class="cr-name">${out.name}${r.count > 1 ? ` ×${r.count}` : ''}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div><div class="cr-btns">${btn(1, 'Make', 'primary')}${btn(5, '×5', '')}</div></div>`;
  }).join('');

  const takeBtn = (n) => `<div class="m-row"><button class="m-btn primary" data-collect-all="1" ${n ? '' : 'disabled'}>Take Items</button></div>`;

  function syncMachine(grid) {
    if (!openMachine) return;
    lastMachGrid = grid || lastMachGrid;
    const b = openMachine;
    if (b.type === 'campfire' || b.type === 'hearth' || b.type === 'culinary_forge') {
      const sTier = b.type === 'culinary_forge' ? 3 : b.type === 'hearth' ? 2 : 1;
      machTitle.textContent = sTier === 3 ? '🍳 Arcane Culinary Forge (Tier 3)' : sTier === 2 ? '🍲 Iron Hearth & Cauldron (Tier 2)' : '🔥 Campfire (Tier 1)';
      setSub('Cook meals (Max-Stat buff) & infusions (Regen-Speed buff) — stack 1 Meal + 1 Drink!');
      const recs = COOKING_RECIPES.filter((r) => r.tier <= sTier);
      const rows = recs.map((r) => {
        const out = ITEMS[r.out];
        const can = player.hasIngredients(r.cost);
        const slotTag = out.buffSlot === 'meal' ? 'MAX STAT' : out.buffSlot === 'med' ? 'RESIST' : 'REGEN';
        const costHtml = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
        }).join(' ');
        return `<div class="craft-row" data-cook-id="${r.id}">
          <div class="cr-ico">${out.icon}</div>
          <div>
            <div class="cr-name">T${r.tier} · ${out.name} ×${r.count} <span class="m-chip" style="font-size:9.5px;padding:1px 5px">${slotTag}</span></div>
            <div class="cr-desc">${r.desc}</div>
            <div class="cr-cost">${costHtml}</div>
          </div>
          <button class="m-btn primary" data-cook-recipe="${r.id}" ${can ? '' : 'disabled'}>Cook</button>
        </div>`;
      }).join('');
      const nextHint = sTier === 1
        ? '<p class="inv-tip">Build a Tier-2 🍲 Iron Hearth to unlock hearty 3-ingredient stews & tonics.</p>'
        : sTier === 2
          ? '<p class="inv-tip">Build a Tier-3 🍳 Arcane Culinary Forge to unlock 4–5 ingredient cardinal feasts & elixirs.</p>'
          : '';
      const html = `<div style="display:flex;flex-direction:column;gap:7px;max-height:56vh;overflow-y:auto;padding-right:4px">${makeRows('fire')}${rows}</div>${nextHint}`;
      if (html !== lastMachHtml) { lastMachHtml = html; drawMach(html); }
      return;
    }
    if (b.type === 'victory') {
      const isTech = b.path === 'tech';
      const s = player.state;
      const bCount = (getBuildings?.() || []).length;
      machTitle.textContent = isTech ? '🚀 INTERSTELLAR STARSHIP LAUNCHED' : '✨ INTERPLANAR GATE CROSSED';
      setSub(isTech ? 'Tech Axis Victory (North Iron Dominion × South Solaris Lattice)' : 'Magic Axis Victory (West Obsidian Conclave × East Verdant Communion)');
      const bothDone = s.capstones.north && s.capstones.south && s.capstones.west && s.capstones.east;
      const html = `
        <div class="m-sec">
          <div style="font-size:13px;color:#e8fbff;line-height:1.55;padding:10px 12px;border-radius:8px;background:#082232;border:1px solid ${isTech ? '#fbbf2466' : '#c084fc66'}"><p style="font-style:italic">${PARTINGS[b.path]}</p></div>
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
          ${getBuildings?.().some((g) => g.type === SCENES[b.path].piece) ? `<button class="m-btn" data-victory="${b.path}">🎬 Watch Again</button>` : ''}
          <button class="m-btn primary" data-new-world="1">🌍 Begin a New World</button>
        </div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    if (b.type === 'codex') {
      machTitle.textContent = '📜 Lore Codex & Cultural Mastery';
      setSub(`${player.state.codex.length}/${LORE_ENTRIES.length} Archives Discovered · J / Esc to close`);
      const civCards = Object.values(CIV_META).map((c) => {
        const m = player.state.mastery[c.id] || 0, of = LORE_ENTRIES.filter((e) => e.civ === c.id).length;
        const pct = Math.min(100, Math.round((m / of) * 100));
        return `<div class="m-chip" style="border-color:${c.color}66"><span>${c.icon}</span><strong>${c.name} (${c.dir})</strong><span style="color:${c.color}">Mastery ${m}/${of} (${pct}%)</span></div>`;
      }).join('');
      const now = LORE_MAP[b.read], NOTE = 'color:#d7f3fa;margin-top:9px;line-height:1.5';
      const margin = (e) => (e.note ? `<p><em>In the margin: ${e.note}</em></p><p class="lore-find">${ITEMS[e.find].icon} <strong>${ITEMS[e.find].name}</strong>: ${e.where}</p>` : '');
      const lately = now ? `<div class="m-sec"><h4>Just Read</h4><div class="lore-now"><strong>${loreTitle(now)}</strong><p>${now.text}</p>${margin(now)}</div></div>` : '';
      const W = player.state.wren, cargo = W?.list ? `<div class="m-sec"><h4>The Cargo List</h4><div class="cr-desc" style="${NOTE}">${LANDS.map((k) => `${W.given.includes(k) ? '✅' : '◻️'} Out of ${GOODS[k].from}, ${ITEMS[GOODS[k].item].name}`).join('<br>')}<p class="wren-names">Signed: ${[...Object.values(SIGNERS).map((g) => g.who), ...(W.name ? ['Wren', W.name] : [])].map((n) => `<i>${n}</i>`).join(' ')}</p></div></div>` : '';
      const wren = pagesOf(player.state.goals), diary = wren.length ? `<div class="m-sec"><h4>Wren’s Diary</h4>${wren.map((p) => `<div class="cr-desc" style="${NOTE}"><strong>Day ${p.day}.</strong> ${p.text}</div>`).join('')}</div>` : '';
      const cut = carvings?.() || [], told = (q) => `<div class="cr-desc" style="${NOTE}">🪨 ${q.says}${q.have ? ` <strong class="lore-have">✓ ${q.have === 'built' ? 'Built' : 'You have the part'}</strong>` : ''}${q.have === 'built' ? '' : q.asks.map((a) => `<p><em>${a.says}</em></p><p class="lore-find">${ITEMS[a.item].icon} <strong>${ITEMS[a.item].name}</strong>: made with the ${PIECE_MAP[a.tool].name.replace(/ \(.*/, '')} of the ${CIV_META[a.civ].name}, ${CIV_WAY[a.civ]}</p>`).join('')}</div>`;
      const signers = Object.entries(SIGNERS).map(([civ, g]) => {
        const c = CIV_META[civ], all = PAGES.filter((p) => p.civ === civ), read = all.filter((p) => player.state.codex.includes(p.id)), next = all.find((p) => !read.includes(p));
        const where = next && (next.page === LAST_PAGE ? 'The last page lies in the capital' : next.ring > 1 ? `The next page lies in a ruin of the ${c.name}, in ring 2 or beyond` : `The next page lies in a ruin of the ${c.name}`);
        return `<div class="craft-row" style="grid-template-columns:32px 1fr"><div class="cr-ico">${c.icon}</div><div><div class="cr-name">${g.who}, ${g.of} <span style="color:${c.color};font-size:11px">(${read.length}/${all.length})</span></div>${read.map((p) => `<div class="cr-desc" style="${NOTE}"><strong>${p.title}.</strong> ${p.text}${margin(p)}</div>`).join('')}${where ? `<div class="cr-desc" style="margin-top:9px">🔒 ${where}</div>` : ''}${cut.filter((q) => q.civ === civ).map(told).join('')}</div></div>`;
      }).join('');
      const entries = LORE_ENTRIES.filter((e) => !e.page).map((e) => {
        const found = player.state.codex.includes(e.id);
        const c = CIV_META[e.civ] || { icon: '💀', name: 'Castaway Archipelago', dir: 'Isle', color: '#fde68a' };
        const tag = e.civ === 'castaway' ? 'Castaway Journal' : e.margin ? `${e.margin} War Zone` : `${c.dir} · Ring ${e.ring}`;
        if (!found) {
          return `<div class="craft-row" style="opacity:.5"><div class="cr-ico">🔒</div><div><div class="cr-name">Undiscovered ${e.civ === 'castaway' ? 'Journal Page' : 'Archive'} (${tag})</div><div class="cr-desc">${e.civ === 'castaway' ? 'Search Castaway Skeletons across the starting islands with [E]' : `Explore ${e.margin ? `the ${e.margin} diagonal war-zone margin` : `${c.name} (${c.dir}, Ring ${e.ring})`} and scan ruins with [E]`}</div></div></div>`;
        }
        return `<div class="craft-row" style="grid-template-columns:32px 1fr"><div class="cr-ico">${c.icon}</div><div><div class="cr-name">${e.title} <span style="color:${c.color};font-size:11px">(${tag})</span></div><div class="cr-desc" style="color:#d7f3fa;margin-top:3px;line-height:1.4">${e.text}</div></div></div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:9px;max-height:56vh;overflow-y:auto;padding-right:4px">${lately}${cargo}${diary}<div class="m-sec"><h4>Cultural Mastery</h4><div class="m-row">${civCards}</div></div><div class="m-sec"><h4>The Four Who Signed</h4><div style="display:flex;flex-direction:column;gap:7px">${signers}</div></div><div class="m-sec"><h4>Archives</h4><div style="display:flex;flex-direction:column;gap:7px">${entries}</div></div></div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    if (b.type === 'scrying_mirror') {
      machTitle.textContent = '🪞 Obsidian Scrying Mirror'; setSub('20 Mana to open, then 4 a second · moving, or a blow, ends it · E / Esc to close');
      const to = mirrorPlaces(b), icon = { harbor: '⚓', landmark: '🗿', isles: '🏝', bed: '🛏️', home: '🏝', forge: '🔨' };
      const html = to.length ? `<div style="display:flex;flex-direction:column;gap:7px;max-height:54vh;overflow-y:auto">${to.map((d) => `<button class="m-btn primary" data-mirror="${d.id}" style="text-align:left">${icon[d.kind] || '◆'} ${d.name} · ${d.dist < 1000 ? `${Math.round(d.dist)} m` : `${(d.dist / 1000).toFixed(1)} km`} ${d.way}</button>`).join('')}</div>` : '<div class="m-sec">It shows only places you have been to, and there are none far enough off yet.</div>';
      if (html !== lastMachHtml) { lastMachHtml = html; drawMach(html); }
      return;
    }
    if (b.type === 'wren') {
      const w = player.state.wren, s = player.state, line = (k) => ITEMS[GOODS[k].item], quote = (t) => `<p class="wren-says">“${t}”</p>`; machTitle.textContent = '⛵ Wren'; setSub('Of the boat Patience II · E / Esc to close');
      const ask = [pagesOf(s.goals).length && !w.said.includes('diary') && ['diary', 'I read your diary'], !w.said.includes('ship') && ['ship', 'What became of the ship?'], !w.list && ['list', 'What is that paper?'], w.said.includes('leave') && ['bye', 'Say goodbye']].filter(Boolean);
      const pick = (kind, on, k, more, off) => `<button class="m-btn${on === k ? ' active' : ''}" data-wren-${kind}="${k}" ${off ? 'disabled' : ''}>${line(k).icon} ${line(k).name} <small>${more}</small></button>`, most = Math.min(Math.floor(player.countItem(GOODS[wrenGive].item) / GIVE), Math.floor(w.stock[wrenTake] / TAKE));
      const names = w.name ? [...Object.values(SIGNERS).map((g) => g.who), 'Wren', w.name] : Object.values(SIGNERS).map((g) => g.who);
      const list = !w.list ? '' : `<div class="m-sec"><h4>The Cargo List</h4>${LANDS.map((k) => { const have = player.countItem(GOODS[k].item), done = w.given.includes(k); return `<div class="wren-row"><span>${done ? '✅' : line(k).icon} Out of ${GOODS[k].from}: ${LOAD} ${line(k).name}</span>${done ? '' : `<button class="m-btn primary" data-wren="load:${k}" ${have >= LOAD ? '' : 'disabled'}>Hand Over ${Math.min(have, LOAD)}/${LOAD}</button>`}</div>`; }).join('')}
        <p class="wren-names">Signed: ${names.map((n) => `<i>${n}</i>`).join(' ')}</p>${w.given.length === LANDS.length && !w.name ? '<div class="wren-row"><span>Wren signs under the four, and hands you the pen.</span></div><div class="wren-row"><input id="wren-name" type="text" maxlength="24" placeholder="a friend" autocomplete="off" aria-label="The name you sign"><button class="m-btn primary" data-wren="sign">Sign</button></div>' : ''}</div>`;
      const html = `<div class="wren-box">${quote(b.says)}${b.marked ? `<p class="wren-mark">🗺️ ${b.marked} is on your map</p>` : ''}${ask.length ? `<div class="m-row">${ask.map(([k, t]) => `<button class="m-btn" data-wren="ask:${k}">${t}</button>`).join('')}</div>` : ''}
        <div class="m-sec"><h4>Swap ${GIVE} for ${TAKE}</h4><div class="wren-pick"><b>You give</b>${LANDS.map((k) => pick('give', wrenGive, k, `you have ${player.countItem(GOODS[k].item)}`)).join('')}</div><div class="wren-pick"><b>You take</b>${LANDS.map((k) => pick('take', wrenTake, k, `${w.stock[k]} aboard`, k === wrenGive)).join('')}</div>
        <div class="m-row" style="justify-content:flex-end"><button class="m-btn primary" data-wren="swap:${wrenGive}:${wrenTake}:1" ${most > 0 ? '' : 'disabled'}>Swap ${GIVE} for ${TAKE}</button><button class="m-btn" data-wren="swap:${wrenGive}:${wrenTake}:99" ${most > 1 ? '' : 'disabled'}>${most > 1 ? `Swap ${most * GIVE} for ${most * TAKE}` : 'Swap All'}</button></div></div>${list}</div>`;
      if (html !== lastMachHtml) { lastMachHtml = html; drawMach(html); const f = document.getElementById('wren-name'); f?.addEventListener('keydown', (e) => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter') onWren?.('sign', f.value); }); }
      return;
    }
    if (b.type === 'harbor') {
      machTitle.textContent = `⚓ ${b.name}`;
      setSub('Harbour · E / Esc to close');
      const { boat, to } = voyages(b.id);
      const html = `<div style="font-size:12px;color:#bde9f5;margin-bottom:8px;line-height:1.45">Take passage to any harbour you have been to. Time goes by on the way. ${boat ? `Your <b>${boat}</b>, moored here, comes along.` : 'Moor a boat at the pier and it comes along.'}</div><div style="display:flex;flex-direction:column;gap:7px;max-height:54vh;overflow-y:auto">${
        to.map((d) => `<button class="m-btn primary" data-voyage="${d.id}" style="text-align:left">${d.id === 'home' ? '🏝' : '⚓'} ${d.name} · ${(d.dist / 1000).toFixed(1)} km ${d.way} · ${d.hours < 1 ? 'under an hour' : `${Math.round(d.hours)} h`}</button>`).join('')}</div>`;
      if (html !== lastMachHtml) { lastMachHtml = html; drawMach(html); }
      return;
    }
    if (b.type === 'sanctum_forge') {
      const sf = SANCTUM_FORGES[b.sanctumId] || { icon: '🏛', name: b.name || 'Sanctum Forge', desc: '' };
      machTitle.textContent = `${sf.icon} ${sf.name}`;
      setSub(`${b.civ.toUpperCase()} · Ring ${b.ring} Fixed Sanctum Forge · E / Esc to close`);
      const list = recipesForSanctum(b.civ, b.ring);
      const rows = list.map((r) => {
        const can = player.hasIngredients(r.cost);
        const it = ITEMS[r.out];
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}" title="${ITEMS[id]?.name || id}">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ${have}/${need}</span>`;
        }).join('');
        return `<div class="craft-row" data-sf-id="${r.id}"><div class="cr-ico">${it.icon}</div><div><div class="cr-name">${r.count > 1 ? `${r.count}× ` : ''}${it.name} <span style="opacity:.65;font-size:11px">R${r.ring}</span></div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div><button class="m-btn primary" data-sf-craft="${r.id}" ${can ? '' : 'disabled'}>Forge</button></div>`;
      }).join('');
      const html = `<div style="font-size:12px;color:#bde9f5;margin-bottom:8px;opacity:.9">${sf.desc}</div><div style="display:flex;flex-direction:column;gap:7px;max-height:54vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    const def = PIECE_MAP[b.type];
    machTitle.textContent = `${def.icon} ${def.name}`;
    if (b.type === 'workbench') {
      setSub('Gear, Forging & Permanent Upgrades · E / Esc to close');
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
        return `<div class="craft-row" data-wb-id="${r.id}"><div class="cr-ico">${ico}</div><div><div class="cr-name">${nm}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:7px;max-height:56vh;overflow-y:auto;padding-right:4px">${makeRows('bench')}${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    if (b.type === 'hub') {
      setSub('Orbital Research Milestones · E / Esc to close');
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
        return `<div class="craft-row" data-res-id="${r.id}"><div class="cr-ico">${r.icon}</div><div><div class="cr-name">${r.name}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div>${actBtn}</div>`;
      }).join('');
      const html = `<div style="display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow-y:auto;padding-right:4px">${rows}</div>`;
      if (html !== lastMachHtml) {
        lastMachHtml = html;
        drawMach(html);
      }
      return;
    }
    const st = ensureMachineState(b);
    const rec = getRecipe(b);
    const localGrid = unwired(b.type) ? null : grid?.nodeGrid?.get(b.id) || grid; // null: it needs no electricity
    const pct = localGrid ? Math.round(localGrid.eff * 100) : 0;
    setSub(localGrid ? `Network ⚡ ${localGrid.demand}/${localGrid.gen} W (${pct}%) · E / Esc to close` : `${b.type === 'alembic' ? 'Distil here, brew further down · ' : ''}E / Esc to close`);

    let html = '', brew = '';
    if (b.type === 'alembic') { // under what it distils
      const rows = ALCHEMY_RECIPES.map((r) => {
        const def = ITEMS[r.out];
        const can = player.hasIngredients(r.cost);
        const costs = Object.entries(r.cost).map(([id, need]) => {
          const have = player.countItem(id);
          return `<span class="${have >= need ? 'ok' : 'no'}">${ITEMS[id].icon}${have}/${need}</span>`;
        }).join('');
        return `<div class="craft-row" data-al-id="${r.id}"><div class="cr-ico">${def.icon}</div><div><div class="cr-name">${def.name} ×${r.count}</div><div class="cr-desc">${r.desc}</div><div class="cr-cost">${costs}</div></div><button class="m-btn primary" data-al-brew="${r.id}" ${can ? '' : 'disabled'}>Brew</button></div>`;
      }).join('');
      brew = `<div class="m-sec"><h4>Brew</h4><div style="display:flex;flex-direction:column;gap:6px">${rows}</div></div>`;
    }
    if (b.type === 'generator') {
      const sz = localGrid?.size || 1;
      const rated = player.state.research.t2 ? 60 : 40, outW = grid?.output?.generator ?? rated;
      html = `<div class="m-sec"><h4>Electrical Output</h4><div class="m-row"><span class="m-chip">⚡ Generating +${outW} W</span><span class="m-chip">🌬 Wind ${grid?.windMph ?? '–'} mph · averages ${rated} W</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'} (auto-links within 26 m)</span></div></div>`;
    } else if (b.type === 'fission') {
      const sz = localGrid?.size || 1;
      html = `<div class="m-sec"><h4>Nuclear Fission Output</h4><div class="m-row"><span class="m-chip" style="color:#fbbf24">☢️ Generating +220 W Heavy Industrial Power</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'} (auto-links ≤ 26 m)</span></div></div>`;
    } else if (b.type === 'turret') {
      html = `<div class="m-sec"><h4>Automated Gun Emplacement (-20 W)</h4><div class="m-row"><span class="m-chip">${localGrid && localGrid.eff > 0.2 ? '🎯 ARMED — Tracking predators within 28 m' : '⚠ OFFLINE — Connect ⚡ Power within 20 m'}</span></div></div>`;
    } else if (b.type === 'solar') {
      const sz = localGrid?.size || 1;
      const curW = grid?.output?.solar ?? 85, day = grid?.daylight ?? 1, clear = day > 0.01 ? Math.round(curW / 85 / day / 1.364 * 100) : null;
      html = `<div class="m-sec"><h4>Solaris Photovoltaic Array</h4><div class="m-row"><span class="m-chip" style="color:#38bdf8">☀️ Generating +${curW} W</span><span class="m-chip">${clear === null ? '🌙 No sun until morning' : `Daylight ${Math.round(day * 100)}% · ${clear}% gets through the cloud`}</span><span class="m-chip">🔌 ${sz} connected node${sz === 1 ? '' : 's'}</span></div></div>`;
    } else if (b.type === 'drone_hub') {
      const outs = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const outHtml = outs.map(([id, q]) => `<span class="m-chip" data-tip-item="${id}">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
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
      const chips = buf.map(([id, q]) => `<span class="m-chip" data-tip-item="${id}">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
      html = `<div class="m-sec"><h4>Conveyor Splitter (1 IN → 3 OUT Round-Robin)</h4><div class="m-row">${chips || '<span class="m-chip">Buffer empty — connect 1 IN belt &amp; up to 3 OUT belts</span>'}</div>${takeBtn(buf.length)}</div>`;
    } else if (b.type === 'conveyor') {
      const cap = Math.max(3, Math.floor((b.length || 3.0) / 0.95));
      const items = st.items.map((it) => `<span class="m-chip" data-tip-item="${it.id}">${ITEMS[it.id]?.icon || ''} ${ITEMS[it.id]?.name || it.id}</span>`).join('');
      html = `<div class="m-sec"><h4>Belt Cargo (${st.items.length}/${cap})</h4><div class="m-row">${items || '<span class="m-chip">Empty — transports items from OUT port to IN port</span>'}</div>${takeBtn(st.items.length)}</div>`;
    } else if (b.type === 'storage') {
      const stored = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const chips = stored.map(([id, q]) => `<span class="m-chip" data-tip-item="${id}">${ITEMS[id]?.icon || ''} ${ITEMS[id]?.name || id} ×${q}</span>`).join('');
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
            return `<span class="m-chip" data-tip-item="${id}">${ITEMS[id].icon} ${ITEMS[id].name}: ${inB} buffered (uses ${need}/craft)</span>` +
              (have > 0 ? `<button class="m-btn" data-dep="${id}">+ Deposit (${Math.min(have, 10)})</button>` : '');
          }).join('')
        : '<span class="m-chip">Automatic extraction (no input required)</span>';
      const outs = Object.entries(st.outBuf).filter(([, q]) => q > 0);
      const outHtml = outs.map(([id, q]) => `<span class="m-chip" data-tip-item="${id}">${ITEMS[id].icon} ${ITEMS[id].name} ×${q}</span>`).join('');
      html = `
        <div class="m-sec">
          <h4>Production Progress ${TOOLS[b.type]?.water && !atWater(b) ? `· THE WHEEL IS STILL (Build it within ${WHEEL_REACH} m of a stream, pool or lake)` : localGrid && localGrid.eff <= 0 ? '· NO ELECTRICITY (Connect ⚡ Generator or 🔌 Pole ≤ 20 m)' : st.overclocked ? '· ✦ +35% MANA OVERCLOCK' : ''}</h4>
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

    html += brew;
    if (html !== lastMachHtml) {
      lastMachHtml = html;
      drawMach(html);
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
  // a line of a capital's master. Each stands at least long enough to be read before the next takes its place
  const saysEl = document.getElementById('boss-says'), toSay = []; let saysT = 0;
  function speak(who, line, secs = 5.5, diary = false) { toSay.push([who, line, secs, diary]); if (!saysT) sayNext(); }
  function sayNext() {
    const q = toSay.shift(); saysT = 0; if (!q) { saysEl.classList.remove('show'); return; }
    saysEl.firstElementChild.textContent = q[0]; saysEl.lastElementChild.innerHTML = `“${q[1]}”`; saysEl.classList.toggle('diary', q[3]); saysEl.classList.add('show');
    const from = performance.now(), wait = () => { const t = performance.now() - from; if (t > q[2] * 1000 || (toSay.length && t > 2400)) sayNext(); else saysT = setTimeout(wait, 150); }; saysT = setTimeout(wait, 150);
  }
  // the goal of the moment: { line, how: [by key, by finger] }, or null
  const goalEl = document.getElementById('goal'); let goalWas = null;
  function syncGoal(q) { if (q === goalWas) return; goalWas = q; goalEl.hidden = !q; if (q) { goalEl.firstElementChild.textContent = q.line; goalEl.lastElementChild.textContent = q.how[+!!mob]; } }
  return { speak, syncGoal, sync, syncInventory, setInventoryOpen, setInvTab, setTarget, syncBuild, syncPower, syncResonance, syncActionHint, setMachineOpen, syncMachine, selectModeSlot, cycleModePage };
}
