// ============================================================================
// in-game developer console (Backquote / F1) with autocomplete & history
// ============================================================================
import { ITEMS, RESEARCH_TIERS } from '../game/items.js';
import { AUGMENTS, AUG_SLOT_META } from '../game/augments.js';
import { SKILL_DEFS } from '../game/skills.js';
import { inOutcrop } from '../world/outcrops.js';
import { ringCentre } from '../world/terrain.js';

const CARDINALS = {
  N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0],
  NE: [0.7071, -0.7071], NW: [-0.7071, -0.7071],
  SE: [0.7071, 0.7071], SW: [-0.7071, 0.7071],
};

const COMMANDS = [
  'help', 'tp', 'fly', 'noclip', 'speed', 'creative', 'god', 'heal',
  'give', 'clearinv', 'time', 'wind', 'weather', 'lightning', 'burn', 'grow', 'birds', 'critter', 'research', 'upgrade', 'augment', 'skill', 'reveal', 'capstones', 'resonance',
  'debug', 'inspect', 'biome', 'spawn', 'raid', 'save', 'clearbuildings', 'resetworld', 'clear',
];

export const QUICK = ['god', 'fly', 'time 12', 'spawn swarm 0', 'debug']; // to tap, on a touch screen

export function createDevConsole(api) {
  const root = document.getElementById('dev-console');
  const logEl = document.getElementById('dev-log');
  const input = document.getElementById('dev-in');
  const hintEl = document.getElementById('dev-hint');
  const debugEl = document.getElementById('dev-debug');

  let open = false;
  const history = [];
  let histIdx = -1;

  function print(msg, cls = 'info') {
    const line = document.createElement('div');
    line.className = `dev-line ${cls}`;
    line.textContent = msg;
    logEl.appendChild(line);
    while (logEl.children.length > 80) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function setOpen(v) {
    open = Boolean(v);
    root.hidden = !open;
    if (open) {
      input.value = '';
      hintEl.textContent = api.touch ? 'Tap a command, or the line to type one · "help" lists them all' : 'Type "help" · Tab to autocomplete · Esc or ~ to close';
      if (!api.touch) setTimeout(() => input.focus(), 10); // there the keyboard would come up over it
    } else {
      input.blur();
    }
  }

  function exec(raw) {
    const line = raw.trim();
    if (!line) return;
    history.unshift(line);
    if (history.length > 50) history.pop();
    histIdx = -1;
    print(`> ${line}`, 'cmd');

    const parts = line.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    try {
      switch (cmd) {
        case 'help':
          print('Movement: tp <x> <z> [y] | tp <N|S|E|W|NE|NW|SE|SW> [0..3] | fly | noclip | speed <mult>');
          print('Creative: creative | god | heal | hunger <0..100> | thirst <0..100> | give <item|mats|all> [qty] | clearinv [all]');
          print('World:    time <0..24> | wind <deg> [0..1] | wind auto | raid | sea [drift|hulk|squall|raid] | weather [clear|fair|cloudy|overcast|rain|snow|storm|drystorm|fog|auto] | lightning [tree] | burn | grow [days] | birds <name> [metres] | critter <fox|fennec|rat|frog|owl|raccoon|roach|bat> [metres] | crate [broken|find] | wreck | outposts [take this many] | save | clearbuildings | resetworld [seed]');
          print('Progress: research <all|t1..t4|reset> | upgrade <all|tunic|satchel|amulet|glider|reset>');
          print('Debug:    debug [on|off] | inspect | biome | spawn <mob|spawner> [0..2] | clear');
          break;

        case 'biome':
          print(api.biomeInfo?.() || 'Biome info unavailable', 'info');
          break;

        case 'spawn': {
          const id = args[0] || 'goblin_grunt';
          const st = args[1] !== undefined ? parseInt(args[1], 10) : -1;
          const res = api.spawnMob?.(id, Number.isFinite(st) ? st : -1);
          if (res) print(res, 'ok');
          else print(`Unknown mob/spawner "${id}". Try: horse, elk, camel, swarm [0..3], goblin_grunt, goblin_slinger, goblin_brute, cinder_imp, brimstone_shaman, rootling, briar_brute, rivet_hound, scrap_jack, scout_skimmer, siege_walker, obsidian_golem, briar_warden, gloom_moth, arc_welder, mortar_crab, fission_husk, glass_mantis, corona_drone, hex_lantern, void_reaver, bramble_lynx, choir_bloom, junk_totem`, 'err');
          break;
        }

        case 'clear':
          logEl.innerHTML = '';
          break;

        case 'tpforge': {
          const dir = (parts[1] || 'W').toUpperCase();
          const ring = Math.max(1, Math.min(3, parseInt(parts[2] || '1', 10) || 1));
          const res = api.tpForge?.(dir, ring);
          print(res || 'No Sanctum Forge found for that direction/ring', res ? 'ok' : 'err');
          break;
        }
        case 'tp': {
          if (!args.length) { print('Usage: tp <x> <z> [y]  or  tp <N|S|E|W|NE|NW|SE|SW> [ring 0..3]  or  tp <port|landmark> <dir> [ring 1..3] [1|2]  or  tp isles [1=nearest..80]  or  tp city N  or  tp outpost [1..24]', 'err'); break; }
          if (args[0] === 'isles') { print(api.tpIsles(parseInt(args[1], 10) || 1) || 'None there', 'ok'); break; }
          if (args[0] === 'port' || args[0] === 'landmark') { print(api.tpPlace(args[0], (args[1] || 'N').toUpperCase(), parseInt(args[2], 10) || 1, args[3] === '2') || 'None there', 'ok'); break; }
          if (args[0] === 'outpost') { print(api.tpOutpost(parseInt(args[1], 10) || 1) || 'None there', 'ok'); break; }
          if (args[0] === 'city') { print(api.tpCity((args[1] || 'N').toUpperCase()) || 'None there yet', 'ok'); break; }
          const dir = args[0].toUpperCase();
          if (CARDINALS[dir]) {
            const ring = Math.max(0, Math.min(3, parseInt(args[1] ?? '1', 10) || 1));
            const [tx, tz] = ringCentre(...CARDINALS[dir], ring, (x, z) => inOutcrop(x, z, 6)); // the middle of the ring that way
            const pos = api.teleport(tx, tz, null);
            print(`Teleported to ${dir} Ring ${ring} → (${pos[0].toFixed(1)}, ${pos[1].toFixed(1)}, ${pos[2].toFixed(1)})`, 'ok');
          } else {
            const tx = Number(args[0]), tz = Number(args[1]);
            const ty = args[2] !== undefined ? Number(args[2]) : null;
            if (!Number.isFinite(tx) || !Number.isFinite(tz)) { print('Invalid coordinates', 'err'); break; }
            const pos = api.teleport(tx, tz, Number.isFinite(ty) ? ty : null);
            print(`Teleported to (${pos[0].toFixed(1)}, ${pos[1].toFixed(1)}, ${pos[2].toFixed(1)})`, 'ok');
          }
          break;
        }

        case 'fly':
          print(`Flight: ${api.toggleFlag('fly') ? 'ON (Space up / Q down)' : 'OFF'}`, 'ok');
          break;

        case 'noclip': {
          const on = api.toggleFlag('noclip');
          if (on && !api.getFlags().fly) api.toggleFlag('fly', true);
          print(`Noclip: ${on ? 'ON' : 'OFF'}`, 'ok');
          break;
        }

        case 'speed': {
          const v = Number(args[0]);
          if (!Number.isFinite(v) || v < 0.1 || v > 25) { print(`Current speed: ${api.getFlags().speed}× (use 0.1–25)`, 'info'); break; }
          api.setSpeed(v);
          print(`Speed multiplier set to ${v}×`, 'ok');
          break;
        }

        case 'creative': {
          const on = api.toggleFlag('creative');
          print(`Creative Mode: ${on ? 'ON (free build/craft, 24 m reach)' : 'OFF'}`, 'ok');
          break;
        }

        case 'god':
          print(`God Mode: ${api.toggleFlag('god') ? 'ON (invulnerable, infinite STA/MP/O2)' : 'OFF'}`, 'ok');
          break;

        case 'raid':
          print(api.raid(), 'ok');
          break;

        case 'heal':
          api.heal();
          print('Restored full HP, Stamina, Mana, Oxygen, and Food.', 'ok');
          break;

        case 'hunger': {
          const pct = Number(args[0]);
          if (!args.length || !(pct >= 0 && pct <= 100)) { print('Usage: hunger <0..100>  (how full you are)', 'err'); break; }
          api.setFed(pct); print(`Food at ${pct}%`, 'ok');
          break;
        }

        case 'thirst': {
          const pct = Number(args[0]);
          if (!args.length || !(pct >= 0 && pct <= 100)) { print('Usage: thirst <0..100>  (how much water is left in you)', 'err'); break; }
          api.setWet(pct); print(`Water at ${pct}%`, 'ok');
          break;
        }

        case 'give': {
          const id = (args[0] || '').toLowerCase();
          const qty = Math.max(1, parseInt(args[1] || '20', 10) || 20);
          if (!id) { print(`Usage: give <itemId|mats|all> [qty]. Items: ${Object.keys(ITEMS).join(', ')}`, 'err'); break; }
          if (id === 'mats' || id === 'all') {
            const n = api.giveBatch(id === 'all', qty);
            print(`Added ${n} item stacks (×${qty}) to inventory.`, 'ok');
          } else if (ITEMS[id]) {
            const got = api.giveItem(id, qty);
            const ico = ITEMS[id].icon.startsWith('<') ? '' : ITEMS[id].icon + ' ';
            print(`Added +${got} ${ico}${ITEMS[id].name}`, 'ok');
          } else if (AUGMENTS[id]) {
            const a = AUGMENTS[id];
            print(api.giveGear(id) ? `Equipped ${a.icon} ${a.name} (${AUG_SLOT_META.find((q) => q.id === a.slot)?.label || a.slot}).` : `Could not equip ${a.name}.`, 'ok');
          } else {
            const matches = [...Object.keys(ITEMS), ...Object.keys(AUGMENTS)].filter((k) => k.includes(id));
            print(`Unknown item "${id}".${matches.length ? ` Did you mean: ${matches.join(', ')}?` : ''}`, 'err');
          }
          break;
        }

        case 'clearinv':
          api.clearInv(args[0] === 'all');
          print(args[0] === 'all' ? 'Cleared entire inventory.' : 'Cleared backpack slots (kept hotbar).', 'ok');
          break;

        case 'time': {
          const hr = Number(args[0]);
          if (!Number.isFinite(hr)) { print('Usage: time <0..24> (e.g. 6=sunrise, 12=noon, 22=night)', 'err'); break; }
          api.setTime(hr);
          print(`Time set to ${String(((Math.floor(hr) % 24) + 24) % 24).padStart(2, '0')}:00`, 'ok');
          break;
        }

        case 'wind': {
          if (args[0] === 'auto') {
            api.setWind(null, null);
            print('Wind returned to dynamic auto cycle.', 'ok');
            break;
          }
          const deg = Number(args[0]);
          const str = args[1] !== undefined ? Number(args[1]) : 0.85;
          if (!Number.isFinite(deg)) { print('Usage: wind <deg 0..360> [strength 0..1]  or  wind auto', 'err'); break; }
          api.setWind(deg, Math.max(0, Math.min(1, Number.isFinite(str) ? str : 0.85)));
          print(`Wind locked to ${((deg % 360) + 360) % 360}° (${Math.round(str * 100)}% strength)`, 'ok');
          break;
        }

        case 'burn':
          print(api.burn() || 'Look at a tree or a wooden building within 12 m.', 'ok');
          break;

        case 'critter': {
          const n = api.critter(args[0] || 'fox', Math.max(1, Number(args[1]) || 10));
          if (n) print(`${n} ahead of you.`, 'ok'); else print('Usage: critter <fox|fennec|rat|frog|owl|raccoon|roach|bat> [metres ahead]  (needs clear ground there; an owl needs a pine near by)', 'err');
          break;
        }

        case 'birds': {
          const n = api.birds(args[0] || 'gull', Math.max(2, Number(args[1]) || 14));
          if (n) print(`${n} birds landed ahead of you.`, 'ok'); else print('Usage: birds <gull|sandpiper|ibis|dove|grouse|crow|raven> [metres ahead]  (needs clear ground there)', 'err');
          break;
        }

        case 'cave': {
          const near = api.caves().slice(0, 4);
          print(near.length ? near.map((c) => `Sea cave ${c.d.toFixed(0)} m ${c.way}, mouth at (${c.mouth[0].toFixed(0)}, ${c.mouth[1].toFixed(0)})${c.dive ? ', under water' : ''}`).join(' | ') : 'No sea cave within 1500 m.', 'ok');
          break;
        }

        case 'outposts': print(api.outposts(args.length ? parseInt(args[0], 10) : NaN), 'ok'); break;
        case 'wreck': {
          const near = api.wrecks().slice(0, 4);
          print(near.length ? near.map((w) => `Wreck ${w.d.toFixed(0)} m ${w.way} (${w.x.toFixed(0)}, ${w.z.toFixed(0)})`).join(' | ') : 'No wreck within 1500 m.', 'ok');
          break;
        }

        case 'sea':
          print(api.sea(args[0]), 'ok');
          break;

        case 'crate':
          if (args[0] === 'find') {
            const near = api.crates().slice(0, 5);
            print(near.length ? near.map((f) => `${f.whole ? 'Crate' : 'Broken crate'} ${f.d.toFixed(0)} m ${f.way} (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`).join(' | ') : 'None on the beaches near here.', 'ok');
            break;
          }
          api.crate(args[0] !== 'broken');
          print('A crate lies in front of you.', 'ok');
          break;

        case 'grow': {
          const days = args.length ? Number(args[0]) : 3;
          if (!(days > 0 && days <= 100)) { print('Usage: grow [days]  (time passes for planted and picked trees, and for what the sea washes up)', 'err'); break; }
          print(`${days} days pass for ${api.grow(days)} planted trees, and for picked ones`, 'ok');
          break;
        }

        case 'lightning':
          if (args[0] === 'tree') {
            const name = api.strikeTree();
            if (name) print(`Struck: ${name}`, 'ok'); else print('No tree ahead that lightning would take (it spares what stands within 14 m of you or 9 m of a building).', 'err');
            break;
          }
          api.strike();
          print('A bolt strikes ahead of you.', 'ok');
          break;

        case 'weather': {
          const arg = (args[0] || '').toLowerCase();
          if (!arg) { print(api.getWeather()); break; }
          if (!api.setWeather(arg === 'auto' ? null : arg)) { print('Usage: weather <clear|fair|cloudy|overcast|rain|snow|storm|drystorm|fog|auto>', 'err'); break; }
          print(arg === 'auto' ? 'Weather returned to its own course.' : `Weather held at: ${arg} (settles in within a few seconds)`, 'ok');
          break;
        }

        case 'research': {
          const arg = (args[0] || '').toLowerCase();
          if (!arg) { print(`Usage: research <all|reset|${RESEARCH_TIERS.map((r) => r.id).join('|')}>`, 'err'); break; }
          print(api.setResearch(arg), 'ok');
          break;
        }

        case 'upgrade': {
          const arg = (args[0] || '').toLowerCase();
          if (!arg) { print('Usage: upgrade <all|reset|tunic|satchel|amulet|glider>', 'err'); break; }
          print(api.setUpgrade(arg), 'ok');
          break;
        }

        case 'augment': {
          const slot = (args[0] || '').toLowerCase();
          const augId = (args[1] || '').toLowerCase();
          if (!slot || slot === 'list') {
            print(`Slots: ${AUG_SLOT_META.map((s) => s.id).join(', ')}`, 'info');
            print(`Augments: ${Object.keys(AUGMENTS).join(', ')}`, 'info');
            break;
          }
          print(api.setAugment(slot, augId || null), 'ok');
          break;
        }

        case 'debug': {
          const arg = (args[0] || '').toLowerCase();
          const on = api.toggleFlag('debug', arg === 'on' ? true : arg === 'off' ? false : undefined);
          print(`Debug telemetry strip: ${on ? 'ON' : 'OFF'}`, 'ok');
          break;
        }

        case 'inspect':
          for (const ln of api.inspect()) print(ln, 'info');
          break;

        case 'skill': {
          const sk = (args[0] || '').toLowerCase();
          const lv = Number(args[1]);
          if (!sk || !Number.isFinite(lv)) {
            print(`Usage: skill <all|${SKILL_DEFS.map((s) => s.id).join('|')}> <0..100>`, 'err');
            break;
          }
          print(api.setSkill(sk, lv), 'ok');
          break;
        }

        case 'reveal': {
          const arg = (args[0] || '400').toLowerCase();
          print(api.setFog(arg), 'ok');
          break;
        }

        case 'capstones': {
          const arg = (args[0] || 'all').toLowerCase();
          print(api.setCapstones(arg), 'ok');
          break;
        }

        case 'resonance':
          print(api.resonanceReport(), 'info');
          break;

        case 'save':
          api.save();
          print('Saved world to IndexedDB.', 'ok');
          break;

        case 'clearbuildings':
          print(`Removed ${api.clearBuildings()} placed buildings.`, 'ok');
          break;

        case 'resetworld':
          api.resetWorld(args[0] ? parseInt(args[0], 10) : null);
          break;

        default:
          print(`Unknown command "${cmd}". Type "help" for available commands.`, 'err');
      }
    } catch (err) {
      print(`Error: ${err?.message || err}`, 'err');
    }
  }

  function autocomplete() {
    const val = input.value;
    const parts = val.split(/\s+/);
    if (parts.length <= 1) {
      const p = (parts[0] || '').toLowerCase();
      const hits = COMMANDS.filter((c) => c.startsWith(p));
      if (hits.length === 1) input.value = `${hits[0]} `;
      else if (hits.length > 1) hintEl.textContent = hits.join(' · ');
    } else if (parts[0].toLowerCase() === 'give' && parts.length === 2) {
      const p = parts[1].toLowerCase();
      const pool = ['mats', 'all', ...Object.keys(ITEMS), ...Object.keys(AUGMENTS)];
      const hits = pool.filter((c) => c.startsWith(p));
      if (hits.length === 1) input.value = `give ${hits[0]} `;
      else if (hits.length > 1) hintEl.textContent = hits.slice(0, 12).join(' · ');
    } else if (parts[0].toLowerCase() === 'tp' && parts.length === 2) {
      const p = parts[1].toUpperCase();
      const hits = Object.keys(CARDINALS).filter((c) => c.startsWith(p));
      if (hits.length === 1) input.value = `tp ${hits[0]} `;
      else if (hits.length > 1) hintEl.textContent = hits.join(' · ');
    }
  }

  // The keyboard of a phone may not say which key was pressed, but it does send the form
  const send = () => { exec(input.value); input.value = ''; };
  document.getElementById('dev-row').addEventListener('submit', (e) => { e.preventDefault(); send(); });
  document.getElementById('dev-close').onclick = () => api.onClose();
  document.getElementById('dev-quick').append(...QUICK.map((line) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = line; b.onclick = () => exec(line); return b; }));

  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Enter' || e.key === 'Enter') {
      e.preventDefault();
      send();
    } else if (e.code === 'Escape' || (e.code === 'Backquote' && e.shiftKey) || e.key === '~') {
      e.preventDefault();
      api.onClose();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      autocomplete();
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      if (history.length) {
        histIdx = Math.min(history.length - 1, histIdx + 1);
        input.value = history[histIdx];
      }
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) {
        histIdx--;
        input.value = history[histIdx];
      } else {
        histIdx = -1;
        input.value = '';
      }
    }
  });

  // Always allow Esc / ~ to close console even if input lost focus, and clicking console refocuses input
  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.code === 'Escape' || (e.code === 'Backquote' && e.shiftKey) || e.key === '~') {
      e.preventDefault();
      e.stopPropagation();
      api.onClose();
    } else if (document.activeElement !== input && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      input.focus();
    }
  }, true);
  root.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    setTimeout(() => { if (open) input.focus(); }, 0);
  });

  print('Worx Developer Console ready. Type "help" for commands.', 'info');

  let lastDbg = '';
  function syncDebug(text) {
    if (!text) {
      if (!debugEl.hidden) debugEl.hidden = true;
      lastDbg = '';
      return;
    }
    debugEl.hidden = false;
    if (text !== lastDbg) {
      lastDbg = text;
      debugEl.textContent = text;
    }
  }

  return {
    isOpen: () => open,
    setOpen,
    exec,
    print,
    syncDebug,
  };
}
