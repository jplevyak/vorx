// ============================================================================
// The screen: how bright the picture is, and whether it fills the whole of it
// ============================================================================
import { keep, mob } from '../engine/quality.js';

export const BRIGHT = [60, 160]; // percent: as dark and as bright as it goes
export const brightOf = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(BRIGHT[1], Math.max(BRIGHT[0], n)) : 100; };
// the power the finished picture is raised to: dark places change the most, black stays black and white white
export const gammaOf = (percent) => 100 / (2.2 * percent);

// set(power) is told at once and at every change; slider and out are the menu's
export function initBrightness(slider, out, set) {
  let v = 100, t = 0;
  try { v = brightOf(localStorage.vorxBright); } catch {}
  const show = () => { out.textContent = v; set(gammaOf(v)); };
  [slider.min, slider.max] = BRIGHT; slider.value = v; show();
  slider.oninput = () => {
    v = brightOf(slider.value); keep('vorxBright', v); show();
    document.documentElement.classList.add('look'); clearTimeout(t); // the picture behind the menu is clear meanwhile
    t = setTimeout(() => document.documentElement.classList.remove('look'), 1500);
  };
}

// The choice is kept, but a page may only fill the screen at a click: enter() is for the Play button. off, on: the menu's buttons
export function initFullscreen(row, [off, on], doc = document, nav = navigator) {
  const root = doc.documentElement;
  if (!root.requestFullscreen || doc.fullscreenEnabled === false) { row.hidden = true; return { enter() {} }; } // iPhones cannot
  let want = mob;
  try { want = localStorage.vorxFull ? localStorage.vorxFull === '1' : mob; } catch {}
  const show = () => { off.className = want ? '' : 'on'; on.className = want ? 'on' : ''; };
  const choose = (w) => { want = w; keep('vorxFull', +w); show(); };
  const enter = async () => {
    if (!want || doc.fullscreenElement) return;
    try {
      await root.requestFullscreen({ navigationUI: 'hide' });
      if (mob) await screen.orientation.lock('landscape');
      else await nav.keyboard?.lock?.(['Escape']); // Esc then opens the menu or closes a panel, and only held down does it leave full screen
    } catch {}
  };
  on.onclick = () => { choose(true); enter(); };
  off.onclick = () => { choose(false); if (doc.fullscreenElement) doc.exitFullscreen().catch(() => 0); };
  // held Esc is a choice as well. Where every Esc leaves full screen it is not one, and Resume brings it back
  doc.addEventListener('fullscreenchange', () => { if (!doc.fullscreenElement && want && !mob && nav.keyboard?.lock) choose(false); });
  show();
  return { enter };
}
