// ============================================================================
// Touch controls: a stick for the left thumb, looking about and buttons for the right. The buttons press the keys the game already knows
// ============================================================================
import { hypot, min } from '../engine/math.js';

const R = 52;            // px from the middle of the stick to a full walk; further out you sprint
const SPRINT = 1.4, DEAD = 0.15, SNAP = 0.26;
const HOLD = 450, SLIP = 12; // ms that make a long press, and px a finger may stray in one

// Where the thumb is from where it came down, as { f: forward, r: to the right, fast }. A little off straight counts as straight
export function stick(dx, dy) {
  const d = hypot(dx, dy), m = min(1, d / R); if (m < DEAD) return { f: 0, r: 0, fast: false };
  const f = -dy / d, r = dx / d;
  return { f: Math.abs(f) < SNAP ? 0 : f * m, r: Math.abs(r) < SNAP ? 0 : r * m, fast: d > R * SPRINT };
}

// Hints speak of keys: here of the buttons, and those that carry their own name need no key before it
const KEYS = /\[(R|X|Q|F|T|SPACE|Space|W\/S|A\/D)\] ?/g;
export const touchWords = (t) => t.replace('Press [T]', 'Tap Material').replace(/\[LMB\]/g, '[Use]').replace(/\[E\]/g, '[Act]').replace(KEYS, '').replace('[M] ', 'the ')
  .replace(/( · |^)(W\/S|A\/D|Space|R) (?=[A-Z])/g, '$1').replace(/ · E (?=[A-Z])/g, ' · [Act] ').replace(/\bLMB\b/g, '[Use]')
  .replace(/( · |^)[EJ] \/ Esc to close/, '').replace('Press X', 'Tap Let Go').replace(/\bclick\b/g, 'tap Use');

// What going on using holds good for: a swing or a shot, but not a bucket, a meal or a wall
export const goesOn = (def) => ['tool', 'gun', 'laser', 'wand', 'mana'].includes(def?.kind) && def.wclass !== 'bucket' && def.wclass !== 'glass';

// Throwing things out of the pack by finger: turn it on, then tap a thing twice. A stack goes all at once and does not come back
export function createBin() {
  let on = false, marked = '';
  return {
    get on() { return on; }, get marked() { return marked; },
    turn(to = !on) { on = to; marked = ''; },
    tap(id) { if (!on || !id || id === 'hands') { marked = ''; return false; } const twice = marked === id; marked = twice ? '' : id; return twice; }, // is it to go?
  };
}

// What still works while Info is on: finding your way about. Anything else that is tapped only tells about itself
export const letBy = (el) => !!el.closest('.info-btn, .inv-tab, .flt-btn, .hb-row-btn, #inv-close, #mach-close, input');

// Buttons in a list that is drawn anew work as the mouse goes down on them, or they may be gone before it comes up. A finger may be about to
// scroll, so for it they work as it is lifted, if it has not strayed. what(e): the thing pressed, if any; act(thing)
export function onPress(el, what, act) {
  let held = null;
  el.addEventListener('pointerdown', (e) => {
    held = null; if (e.button !== 0) return;
    const it = what(e); if (!it) return;
    if (e.pointerType === 'touch') held = { it, id: e.pointerId, x: e.clientX, y: e.clientY }; else act(it);
  });
  addEventListener('pointerup', (e) => { const h = held; if (h?.id !== e.pointerId) return; held = null; if (hypot(e.clientX - h.x, e.clientY - h.y) < SLIP) act(h.it); });
  addEventListener('pointercancel', () => { held = null; });
}

// turned(): whether the page is drawn on its side, on a phone held upright; look(dx, dy): px; onStick({ f, r, fast }); onTouch(): at any touch
export function createTouch({ canvas, turned, look, onStick, onTouch }) {
  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = '<div id="t-stick"><i></i></div><div id="t-more"></div><button id="t-pack" type="button" aria-label="Pack">🎒</button>'
    + '<button id="t-act" type="button">Act</button><button id="t-jump" type="button">Jump</button><button id="t-block" type="button">Block</button><button id="t-dodge" type="button">Dodge</button><button id="t-use" type="button">Use</button>';
  document.body.appendChild(root); document.documentElement.classList.add('touch');
  const $ = (id) => document.getElementById(id), base = $('t-stick'), knob = base.firstChild, more = $('t-more');
  const at = (t) => (turned() ? [t.clientY, innerWidth - t.clientX] : [t.clientX, t.clientY]);
  const wide = () => (turned() ? innerHeight : innerWidth);
  const down = new Map();                 // code -> the button that holds it down
  let left = null, using = false, fresh = false; // left: { id, x, y } of the thumb on the stick
  const eyes = new Map();                 // fingers that look about: id -> [x, y]
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true }));
  const turn = (t) => { const p = at(t), q = eyes.get(t.identifier); if (q) look(p[0] - q[0], p[1] - q[1]); eyes.set(t.identifier, p); };
  const rest = () => { left = null; base.classList.remove('on', 'fast'); base.style.left = base.style.top = knob.style.transform = ''; };

  const listen = (el, fn) => { for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) el.addEventListener(n, fn, { passive: false }); };
  listen(canvas, (e) => {
    e.preventDefault(); onTouch();
    for (const t of e.changedTouches) {
      const p = at(t), id = t.identifier;
      if (e.type === 'touchstart') {
        if (!left && p[0] < wide() * 0.4) { left = { id, x: p[0], y: p[1] }; base.classList.add('on'); base.style.left = p[0] + 'px'; base.style.top = p[1] + 'px'; } else eyes.set(id, p);
      } else if (e.type === 'touchmove') {
        if (left?.id === id) {
          const dx = p[0] - left.x, dy = p[1] - left.y, d = hypot(dx, dy), k = min(1, R / (d || 1)), s = stick(dx, dy);
          knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; base.classList.toggle('fast', s.fast); onStick(s);
        } else if (eyes.has(id)) turn(t);
      } else if (left?.id === id) { rest(); onStick({ f: 0, r: 0, fast: false }); } else eyes.delete(id);
    }
  });
  // a button is held as long as the finger is, wherever it slides
  const hold = (el, code) => listen(el, (e) => {
    e.preventDefault(); const on = e.type === 'touchstart'; if (e.type === 'touchmove') return;
    if (on) { onTouch(); el.classList.add('on'); down.set(code, el); } else { el.classList.remove('on'); down.delete(code); }
    press(code, on);
  });
  hold($('t-act'), 'KeyE'); hold($('t-jump'), 'Space'); hold($('t-block'), 'KeyB'); hold($('t-dodge'), 'KeyC'); hold($('t-pack'), 'Tab');
  listen($('t-use'), (e) => { // the thumb that swings can turn you as well
    e.preventDefault(); const el = $('t-use');
    if (e.type === 'touchmove') { for (const t of e.changedTouches) turn(t); return; }
    for (const t of e.changedTouches) if (e.type === 'touchstart') eyes.set(t.identifier, at(t)); else eyes.delete(t.identifier);
    using = e.type === 'touchstart'; fresh ||= using; el.classList.toggle('on', using); if (using) onTouch();
  });
  // A tap with one finger is no click to the browser while another is on the stick
  const taps = new Map();
  for (const id of ['hud', 'o', 'nm', 'bm-marks']) listen($(id), (e) => {
    for (const t of e.changedTouches) {
      if (e.type === 'touchstart') { taps.set(t.identifier, [t.clientX, t.clientY]); continue; }
      const p = taps.get(t.identifier); if (!p || e.type === 'touchmove') continue;
      taps.delete(t.identifier); if (e.type === 'touchcancel' || hypot(t.clientX - p[0], t.clientY - p[1]) > SLIP * 2) continue;
      e.preventDefault();
      if (id === 'nm') { press('KeyM', true); press('KeyM', false); } else e.target.closest('button')?.click();
    }
  });
  // A long press on something in the pack is a right click. Nothing can be dragged there by finger, which would get in the way of it
  const bag = $('inv-modal'); let timer = 0, from = null, eaten = false;
  const stop = () => { clearTimeout(timer); timer = 0; };
  bag.addEventListener('touchstart', (e) => {
    stop(); eaten = false; if (e.touches.length > 1) return;
    const t = e.touches[0], el = e.target; from = [t.clientX, t.clientY];
    timer = setTimeout(() => { eaten = true; el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: from[0], clientY: from[1] })); }, HOLD);
  }, { passive: true });
  bag.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (hypot(t.clientX - from[0], t.clientY - from[1]) > SLIP) stop(); }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) bag.addEventListener(n, stop);
  bag.addEventListener('click', (e) => { if (eaten) { eaten = false; e.preventDefault(); e.stopPropagation(); } }, true);
  bag.addEventListener('contextmenu', (e) => { if (e.isTrusted && e.pointerType !== 'mouse') { e.preventDefault(); e.stopPropagation(); } }, true); // the browser's own, on some phones only
  bag.addEventListener('dragstart', (e) => { if (from) { e.preventDefault(); e.stopPropagation(); } }, true);

  const tips = ['Tap to put it on the hotbar · hold to eat or use it · hold a hotbar slot to clear it', 'Tap a piece to build it now · hold a slot to clear it'];
  document.querySelectorAll('.inv-tip').forEach((p, i) => { p.textContent = tips[i]; });

  let shown = '';
  return {
    // let go of everything, as when a panel opens
    reset() { rest(); eyes.clear(); using = fresh = false; for (const [code, el] of [...down]) { down.delete(code); el.classList.remove('on'); press(code, false); } $('t-use').classList.remove('on'); },
    // each frame: whether to use what is in the hand now
    use(def, ready) { if (fresh) { fresh = false; return true; } return using && ready && goesOn(def); },
    // the buttons that come and go: [[code, name], ...]
    offer(list) {
      const k = list.join('|'); if (k === shown) return; shown = k;
      for (const [code, el] of [...down]) if (more.contains(el)) { down.delete(code); press(code, false); }
      more.replaceChildren(...list.map(([code, name]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.key = code; hold(b, code); return b; }));
    },
  };
}
