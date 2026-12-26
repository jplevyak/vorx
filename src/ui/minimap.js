// ============================================================================
// Biome Minimap, Full World Map (M) & Polar Wind-Efficiency Gauge
// ============================================================================
import { BY, iconOf, markBy, markName } from '../game/marks.js';
import { abs, ceil, clamp, cos, floor, mix, PI, round, sin, sstep, TAU } from '../engine/math.js';
import { mob } from '../engine/quality.js';
import { HALF, cityAt } from '../world/cities.js';
import { biomeAt, regionName, WORLD_SEED } from '../world/terrain.js';
import { isWet } from '../world/water.js';
import { RING_R, ringMid } from '../world/rings.js';
import { placeById } from '../world/places.js';

export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const num = (v) => (v < 0 ? '−' : '') + abs(round(v));
export const fmtClock = (t) => {
  const mins = floor(((t % 1) + 1) % 1 * 24 * 60);
  return `${String(floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
};

export function createMapHud({ getState, fogVis, sky, onMoveReveal }) {
  const $ = (id) => document.getElementById(id);
  const mmC = $('n'), mg = mmC.getContext('2d'), mmBox = $('nm'), mmTxt = $('nc'), MMR = 420;
  const wgC = $('wc'), wg = wgC.getContext('2d'), wgBox = $('wg'), wgTxt = $('wt');
  const bmC = $('bc'), bg = bmC.getContext('2d'), bmBox = $('bm');
  const ZOOM = [[650, 200], [2000, 500], [8000, 2000], [RING_R[3] * 1.06, 5000]]; let zoom = 1, [BMR, BMG] = ZOOM[1]; // how far the map reaches, and its grid

  let mmDirty = true, bmDirty = true;
  let wgPx = 0, wgT = 0;
  const mmOff = document.createElement('canvas');
  const mmF = ['', ''];
  let mmPx = 0, mmCx = 1e9, mmCz = 1e9, mmT = 0, mmRepaintT = 999;

  const bmOff = document.createElement('canvas');
  const bmF = ['', '', '', ''], gridL = [new Map(), new Map()];
  let bmPx = 0, bmCx = 1e9, bmCz = 1e9;
  // rain and storms over the map, and what is coming
  const RN = 44, rainC = document.createElement('canvas'), rainG = rainC.getContext('2d'), rainI = rainG.createImageData(rainC.width = rainC.height = RN, RN), rw = {};
  const AHEAD = [0, 2, 4, 6, 9, 12]; // hours
  const ICON = { Clear: '☀️', Fair: '🌤', Cloudy: '⛅', Overcast: '☁️', Rain: '🌧', Storm: '⛈', 'Dry Storm': '🌩', Snow: '🌨', Blizzard: '🌨', Fog: '🌫' };
  let skyT = -1e9, rows = [], rainX = 0, rainZ = 0;
  function readSky(st) {
    if (performance.now() - skyT < 1500) return;
    skyT = performance.now(); rainX = st.x; rainZ = st.z;
    rows = sky.forecast(AHEAD.map((h) => h / 24 * sky.day));
    for (let j = 0, o = 0; j < RN; j++) {
      for (let i = 0; i < RN; i++, o += 4) {
        const w = sky.at(st.x + ((i + 0.5) / RN * 2 - 1) * BMR, st.z + ((j + 0.5) / RN * 2 - 1) * BMR, rw), k = w.storm;
        rainI.data[o] = 70 + 110 * k; rainI.data[o + 1] = 150 - 50 * k; rainI.data[o + 2] = 255; rainI.data[o + 3] = 95 * sstep(0.04, 0.6, w.rain);
      }
    }
    rainG.putImageData(rainI, 0, 0);
  }
  function drawForecast(st, S, dp) {
    const lh = 17 * dp, w = 214 * dp, h = lh * (rows.length + 1) + 10 * dp, x = 12 * dp, y = S - h - 22 * dp;
    bg.fillStyle = '#031520d9'; bg.fillRect(x, y, w, h);
    bg.textAlign = 'left'; bg.textBaseline = 'middle';
    bg.font = bmF[3]; bg.fillStyle = '#7ff3ff'; bg.fillText('FORECAST HERE', x + 8 * dp, y + 5 * dp + lh / 2);
    bg.fillStyle = '#6ba8ff'; bg.fillText('■ rain', x + 118 * dp, y + 5 * dp + lh / 2); bg.fillStyle = '#b48cff'; bg.fillText('■ storm', x + 160 * dp, y + 5 * dp + lh / 2);
    rows.forEach((r, i) => {
      const ry = y + 5 * dp + lh * (i + 1.5);
      bg.fillStyle = i ? '#bfe6ef' : '#fff';
      bg.fillText(i ? fmtClock(st.dayTime + r.after / sky.day) : 'Now', x + 8 * dp, ry);
      bg.fillText(`${ICON[r.name]} ${r.name}`, x + 52 * dp, ry);
      bg.fillText(`${round(5 + r.str * 17)} mph`, x + 142 * dp, ry);
      bg.save(); bg.translate(x + 201 * dp, ry); bg.rotate(r.ang); // the way it blows
      bg.beginPath(); bg.moveTo(0, -6 * dp); bg.lineTo(4 * dp, 5 * dp); bg.lineTo(0, 2.5 * dp); bg.lineTo(-4 * dp, 5 * dp); bg.fill();
      bg.restore();
    });
  }
  const gridLabel = (axis, v) => {
    const m = gridL[axis];
    let t = m.get(v);
    if (t === undefined) m.set(v, t = (axis ? 'z ' : 'x ') + num(v));
    return t;
  };

  function paintBiomeMap(canvasEl, cx, cz, radius, res) {
    if (canvasEl.width !== res) { canvasEl.width = res; canvasEl.height = res; }
    const g = canvasEl.getContext('2d');
    const img = g.createImageData(res, res);
    const d = img.data;
    const span = radius * 2;
    for (let py = 0; py < res; py++) {
      const wz = cz - radius + (py + 0.5) / res * span;
      for (let px = 0; px < res; px++) {
        const wx = cx - radius + (px + 0.5) / res * span;
        const vis = fogVis(wx, wz);
        const o = (px + py * res) * 4;
        const fogR = 7 + ((px * 13 ^ py * 7) & 3);
        const fogG = 18 + ((px * 11 ^ py * 5) & 3);
        const fogB = 27 + ((px * 7 ^ py * 13) & 3);
        if (vis <= 0.01) {
          d[o] = fogR; d[o + 1] = fogG; d[o + 2] = fogB; d[o + 3] = 255;
          continue;
        }
        const b = biomeAt(wx, wz);
        const h = b.h;
        let r, gr, bl;
        if (h < 0) {
          const t = clamp(-h / 36, 0, 1);
          const sh = sstep(-5, 0, h);
          r = mix(10, 44, sh) * (1 - 0.35 * t);
          gr = mix(54, 178, sh) * (1 - 0.35 * t);
          bl = mix(78, 188, sh) * (1 - 0.25 * t);
          if (b.mystic > 0.5) { r = mix(r, 72, 0.35); bl = mix(bl, 145, 0.35); }
        } else if (isWet(wx, wz, 0.5)) {
          r = 52; gr = 138; bl = 196;
        } else if (h < 2.8) {
          r = 228; gr = 208; bl = 158;
        } else if (b.mystic > 0.52) {
          r = 74; gr = 86; bl = 152;
        } else if (h > 24.5) {
          r = 222; gr = 232; bl = 240;
        } else if (h > 15.5) {
          const t = clamp((h - 15.5) / 9, 0, 1);
          r = mix(116, 152, t); gr = mix(120, 154, t); bl = mix(118, 156, t);
        } else {
          r = mix(98, 48, b.moist);
          gr = mix(148, 118, b.moist);
          bl = mix(64, 58, b.moist);
        }
        d[o] = mix(fogR, r, vis);
        d[o + 1] = mix(fogG, gr, vis);
        d[o + 2] = mix(fogB, bl, vis);
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }

  function arrow(g, c, a, yaw) {
    g.setTransform(1, 0, 0, 1, c, c); g.rotate(yaw);
    g.beginPath(); g.moveTo(0, -9 * a); g.lineTo(6 * a, 7 * a); g.lineTo(0, 3.5 * a); g.lineTo(-6 * a, 7 * a); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5 * a; g.strokeStyle = '#03222d'; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function compass(g, t, x, y, dp, col) {
    g.beginPath(); g.arc(x, y, 15 * dp, 0, TAU); g.fillStyle = '#062c3ae6'; g.fill();
    g.lineWidth = dp; g.strokeStyle = '#7ff3ff80'; g.stroke(); g.fillStyle = col; g.fillText(t, x, y + dp);
  }

  function windGauge(dtr) {
    const st = getState();
    if (wgBox.hidden || st.menu) return;
    const S = (wgC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    if (S !== wgPx) { wgC.width = wgC.height = wgPx = S; }
    const c = S / 2, dp = S / 84, rOuter = c - 4 * dp, rInner = c - 11 * dp;
    wg.setTransform(1, 0, 0, 1, 0, 0);
    wg.clearRect(0, 0, S, S);

    wg.beginPath(); wg.arc(c, c, rOuter, 0, TAU);
    wg.fillStyle = '#051824d8'; wg.fill();
    wg.lineWidth = 1.5 * dp; wg.strokeStyle = '#7ff3ff44'; wg.stroke();

    const rRing = rOuter - 3.2 * dp;
    const NSEG = 48, stepA = TAU / NSEG;
    wg.lineWidth = 6.2 * dp;
    for (let k = 0; k < NSEG; k++) {
      const midH = (k + 0.5) * stepA;
      const wDot = cos(midH - st.windAngle);
      let col;
      if (wDot < -0.52) {
        col = '#02060a';
      } else {
        const eff = clamp((wDot + 0.52) / 1.52, 0, 1);
        const e2 = eff * eff * (0.45 + 0.55 * st.windStr);
        const r = round(mix(6, 18, eff) * (1 - 0.3 * e2));
        const g = round(mix(24, 225, e2));
        const b = round(mix(34, 195, eff * (0.5 + 0.5 * st.windStr)));
        col = `rgb(${r},${g},${b})`;
      }
      const a0 = k * stepA - PI * 0.5 - 0.015;
      const a1 = (k + 1) * stepA - PI * 0.5 + 0.015;
      wg.beginPath(); wg.arc(c, c, rRing, a0, a1); wg.strokeStyle = col; wg.stroke();
    }
    wg.beginPath(); wg.arc(c, c, rInner, 0, TAU);
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#7ff3ff38'; wg.stroke();

    wg.strokeStyle = '#7ff3ff55'; wg.lineWidth = 1.2 * dp;
    for (let k = 0; k < 8; k++) {
      const a = k * PI * 0.25;
      const len = k % 2 === 0 ? 5 * dp : 2.5 * dp;
      wg.beginPath();
      wg.moveTo(c + cos(a) * (rInner - len), c + sin(a) * (rInner - len));
      wg.lineTo(c + cos(a) * rInner, c + sin(a) * rInner);
      wg.stroke();
    }

    wg.save(); wg.translate(c, c); wg.rotate(st.windAngle);
    const aLen = rInner * (0.52 + 0.34 * st.windStr);
    wg.beginPath();
    wg.moveTo(0, -aLen); wg.lineTo(6.5 * dp, 2 * dp); wg.lineTo(2 * dp, 0);
    wg.lineTo(2 * dp, aLen * 0.62); wg.lineTo(-2 * dp, aLen * 0.62); wg.lineTo(-2 * dp, 0); wg.lineTo(-6.5 * dp, 2 * dp);
    wg.closePath(); wg.fillStyle = '#38bdf8'; wg.fill();
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#e0f7ff'; wg.stroke();
    wg.restore();

    const heading = st.sailingRaft ? (-st.sailingRaft.rot) : st.yaw;
    wg.save(); wg.translate(c, c); wg.rotate(heading);
    wg.beginPath();
    wg.moveTo(0, -(rOuter + 1.5 * dp)); wg.lineTo(4.8 * dp, -(rInner - 2 * dp)); wg.lineTo(-4.8 * dp, -(rInner - 2 * dp));
    wg.closePath(); wg.fillStyle = st.sailingRaft ? '#fbbf24' : '#ffffffcc'; wg.fill();
    wg.lineWidth = 1 * dp; wg.strokeStyle = '#031b26'; wg.stroke();
    wg.restore();

    if (st.sailingRaft) {
      const sLvl = st.sailingRaft.sail || 0;
      for (let i = 0; i < 3; i++) {
        wg.beginPath(); wg.arc(c + (i - 1) * 7 * dp, c + rInner - 5.5 * dp, 2.3 * dp, 0, TAU);
        wg.fillStyle = i < sLvl ? '#4ade80' : '#ffffff2e'; wg.fill();
      }
    }

    if ((wgT += dtr) > 200) {
      wgT = 0;
      const mph = round(5 + st.windStr * 17);
      const kph = round(mph * 1.609);
      if (st.sailingRaft) {
        const sTag = ['REEFED', 'LOW', 'HALF', 'FULL'][st.sailingRaft.sail || 0];
        wgTxt.textContent = `${mph} mph · ${kph} kph\n${sTag} · ${round(st.sailPowerPct * 100)}%`;
      } else {
        wgTxt.textContent = `${mph} mph · ${kph} kph`;
      }
    }
  }

  function minimap(dtr) {
    const st = getState();
    if (mmBox.hidden || st.menu) return;
    const S = (mmC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    const c = S / 2, dp = S / 160, s = (c - 14 * dp) / MMR;
    if (S !== mmPx) { mmC.width = mmC.height = mmPx = S; mmF[0] = `800 ${9 * dp}px system-ui, sans-serif`; mmF[1] = `900 ${12 * dp}px system-ui, sans-serif`; }
    const px = st.x, pz = st.z;
    onMoveReveal(px, pz);
    mmRepaintT += dtr;
    if ((mmDirty && mmRepaintT > 300) || abs(px - mmCx) > 28 || abs(pz - mmCz) > 28) {
      mmDirty = false;
      mmRepaintT = 0;
      mmCx = px; mmCz = pz;
      paintBiomeMap(mmOff, mmCx, mmCz, MMR + 60, 96);
    }
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, S, S);
    mg.save(); mg.beginPath(); mg.arc(c, c, c - dp, 0, TAU); mg.clip();
    const ox = (mmCx - px) * s, oz = (mmCz - pz) * s, half = (MMR + 60) * s;
    mg.drawImage(mmOff, c + ox - half, c + oz - half, half * 2, half * 2);
    mg.lineWidth = dp; mg.strokeStyle = '#7ff3ff26';
    for (let k = 200; k < MMR + 200; k += 200) { mg.beginPath(); mg.arc(c, c, k * s, 0, TAU); mg.stroke(); }
    mg.restore();
    mg.beginPath(); mg.arc(c, c, c - dp, 0, TAU); mg.lineWidth = 1.5 * dp; mg.strokeStyle = '#7ff3ffb3'; mg.stroke();
    mg.font = mmF[1]; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    const e = c - 8 * dp;
    mg.fillStyle = '#ff6b6b'; mg.fillText('N', c, c - e);
    mg.fillStyle = '#e8fbff'; mg.fillText('S', c, c + e); mg.fillText('E', c + e, c); mg.fillText('W', c - e, c);
    const last = st.marks[st.marks.length - 1], far = last ? Math.hypot(last.x - px, last.z - pz) : 0;
    if (st.marks.length) {
      mg.font = mmF[1]; mg.fillStyle = '#fff'; for (const m of st.marks) if (Math.hypot(m.x - px, m.z - pz) < MMR * 0.9) mg.fillText(iconOf(m), c + (m.x - px) * s, c + (m.z - pz) * s);
      if (far >= MMR * 0.9) { // the newest is shown at the rim when it lies further off
        const a = Math.atan2(last.x - px, pz - last.z); mg.save(); mg.translate(c, c); mg.rotate(a); mg.beginPath(); mg.moveTo(0, -(c - 2 * dp)); mg.lineTo(6 * dp, -(c - 13 * dp)); mg.lineTo(-6 * dp, -(c - 13 * dp)); mg.closePath(); mg.fillStyle = '#fde68a'; mg.fill(); mg.lineWidth = dp; mg.strokeStyle = '#03222d'; mg.stroke(); mg.restore();
      }
    }
    if (st.sea) { // the last thing met on the water: at the rim while it lies further off
      const dx = st.sea.x - px, dz = st.sea.z - pz, k = Math.min(1, MMR * 0.86 / (Math.hypot(dx, dz) || 1)); mg.font = mmF[1]; mg.fillStyle = '#fff'; mg.fillText({ drift: '🪵', hulk: '🚢', squall: '⛈️', raid: '🏴' }[st.sea.kind], c + dx * k * s, c + dz * k * s);
    }
    arrow(mg, c, dp, st.yaw);
    if ((mmT += dtr) > 250) {
      mmT = 0;
      let hd = (st.yaw * 180 / PI) % 360; if (hd < 0) hd += 360;
      const y = st.y;
      mmTxt.textContent = `${cityAt(px, pz)?.name || regionName(px, pz)} · ${fmtClock(st.dayTime)}\nx ${num(px)} z ${num(pz)} · ${y < 0 ? `${round(-y)}m deep` : `${y.toFixed(1)}m`} · ${COMPASS[round(hd / 45) % 8]}${far > BY ? `\n${iconOf(last)} ${markName(last)} · ${far < 1000 ? `${round(far)} m` : `${(far / 1000).toFixed(1)} km`} ${COMPASS[(round(Math.atan2(last.x - px, pz - last.z) / PI * 4) + 8) % 8]}` : ''}`;
    }
  }

  // what the Scrying Dish shows: { x, z, r, left, marks, raid, omen }
  function drawVision(v, st, c, dp, s, S) {
    const at = (x, z) => [c + (x - st.x) * s, c + (z - st.z) * s], [vx, vy] = at(v.x, v.z), near = BMR < 1000, tag = (text, x, y, col) => { const w = bg.measureText(text).width / 2 + 5 * dp; bg.fillStyle = '#031520cc'; bg.fillRect(x - w, y - 7 * dp, 2 * w, 14 * dp); bg.fillStyle = col; bg.fillText(text, x, y); };
    bg.strokeStyle = '#7dffc8aa'; bg.lineWidth = 1.5 * dp; bg.beginPath(); bg.arc(vx, vy, v.r * s, 0, TAU); bg.stroke();
    if (BMR < 5000) {
      const k = (near ? 9 : 4) * dp, on = v.marks.map((m) => [m, ...at(m.x, m.z)]).filter(([, x, y]) => x > 14 && x < S - 14 && y > 14 && y < S - 14), full = on.map(([, x, y]) => [x - k, y - k, x + k, y + k]);
      for (const [m, x, y] of on.slice().reverse()) {
        bg.fillStyle = m.foe ? '#4a1420e0' : '#0c3a2ae0'; bg.beginPath(); bg.arc(x, y, k, 0, TAU); bg.fill(); bg.strokeStyle = m.foe ? '#ff9c5a' : '#8ff5cf'; bg.lineWidth = dp; bg.stroke(); if (near) { bg.fillStyle = '#fff'; bg.fillText(m.icon, x, y); }
      }
      if (near) for (const [m, x, y] of on) { // a name wherever there is room for one
        const text = m.n > 1 ? `${m.name} ×${m.n}` : m.name, w = bg.measureText(text).width / 2 + 5 * dp;
        for (const ty of [y + 17 * dp, y - 17 * dp]) { const b = [x - w, ty - 7 * dp, x + w, ty + 7 * dp]; if (full.some((q) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue; full.push(b); tag(text, x, ty, m.foe ? '#ffc49a' : '#c9ffe8'); break; }
      }
    }
    if (v.raid) { const [ax, ay] = at(v.raid.sx, v.raid.sz), [bx, by] = at(v.raid.x, v.raid.z); bg.strokeStyle = '#ff5a5a'; bg.lineWidth = 3 * dp; bg.beginPath(); bg.moveTo(ax, ay); bg.lineTo(bx, by); bg.stroke(); bg.fillText('🥁', ax, ay); }
    const say = v.omen; tag(say, c, 46 * dp, v.raid ? '#ff9c9c' : '#c9ffe8'); tag(`The water clears again in ${v.left}${v.more ? ' · still looking…' : ''}`, c, 62 * dp, '#8ff5cf');
  }
  function bigMap() {
    const st = getState();
    if (bmBox.hidden || st.menu) return;
    const S = (bmC.clientWidth * devicePixelRatio) | 0; if (!S) return;
    const c = S / 2, dp = S / 600, s = S / (2 * BMR);
    if (S !== bmPx) {
      bmC.width = bmC.height = bmPx = S;
      bmF[0] = `800 ${12 * dp}px system-ui, sans-serif`; bmF[1] = `600 ${10 * dp}px ui-monospace, Consolas, monospace`;
      bmF[2] = `900 ${20 * dp}px system-ui, sans-serif`; bmF[3] = `800 ${11 * dp}px system-ui, sans-serif`;
    }
    const px = st.x, pz = st.z;
    onMoveReveal(px, pz);
    if (bmDirty || abs(px - bmCx) > BMR * 0.06 || abs(pz - bmCz) > BMR * 0.06) {
      bmDirty = false;
      bmCx = px; bmCz = pz;
      paintBiomeMap(bmOff, bmCx, bmCz, BMR * 1.1, 220);
    }
    bg.setTransform(1, 0, 0, 1, 0, 0);
    const ox = (bmCx - px) * s, oz = (bmCz - pz) * s, half = BMR * 1.1 * s;
    bg.drawImage(bmOff, c + ox - half, c + oz - half, half * 2, half * 2);
    readSky(st);
    bg.drawImage(rainC, c + (rainX - px) * s - S / 2, c + (rainZ - pz) * s - S / 2, S, S);
    bg.lineWidth = dp; bg.strokeStyle = '#ffffff22'; bg.fillStyle = '#e8fbffcc'; bg.font = bmF[1];
    bg.textAlign = 'left'; bg.textBaseline = 'bottom';
    for (let v = ceil((px - BMR) / BMG) * BMG; v <= px + BMR; v += BMG) { const x = c + (v - px) * s; bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, S); bg.stroke(); bg.fillText(gridLabel(0, v), x + 3 * dp, S - 3 * dp); }
    for (let v = ceil((pz - BMR) / BMG) * BMG; v <= pz + BMR; v += BMG) { const y = c + (v - pz) * s; bg.beginPath(); bg.moveTo(0, y); bg.lineTo(S, y); bg.stroke(); bg.fillText(gridLabel(1, v), 4 * dp, y - 2 * dp); }
    const ox0 = c + (0 - px) * s, oz0 = c + (0 - pz) * s;
    bg.save();
    bg.setLineDash([6 * dp, 5 * dp]);
    bg.lineWidth = 1.4 * dp;
    bg.strokeStyle = '#7ff3ff55';
    for (const rad of RING_R) {
      bg.beginPath(); bg.arc(ox0, oz0, rad * s, 0, TAU); bg.stroke();
    }
    bg.setLineDash([]);
    bg.font = bmF[0]; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    const m1 = ringMid(1), w1 = m1 * 0.7071, labels = [
      ['⚙ IRON DOMINION (N)', 0, -m1, '#fbbf24'],
      ['☀ SOLARIS LATTICE (S)', 0, m1, '#38bdf8'],
      ['🔮 OBSIDIAN CONCLAVE (W)', -m1, 0, '#c084fc'],
      ['🌿 VERDANT COMMUNION (E)', m1, 0, '#4ade80'],
      ['⚔ NE WAR ZONE', w1, -w1, '#fca5a5cc'],
      ['⚔ NW WAR ZONE', -w1, -w1, '#fca5a5cc'],
      ['⚔ SE WAR ZONE', w1, w1, '#fca5a5cc'],
      ['⚔ SW WAR ZONE', -w1, w1, '#fca5a5cc'],
    ];
    for (const [txt, lx, lz, col] of labels) {
      if (fogVis(lx, lz) < 0.25) continue;
      const sx = c + (lx - px) * s, sy = c + (lz - pz) * s;
      if (sx > 20 && sx < S - 20 && sy > 20 && sy < S - 20) {
        bg.fillStyle = '#031520b8'; bg.fillRect(sx - 74 * dp, sy - 9 * dp, 148 * dp, 18 * dp);
        bg.fillStyle = col; bg.fillText(txt, sx, sy);
      }
    }
    for (const id of [...(st.places || []), ...(st.charted || []).filter((q) => !st.places?.includes(q))]) {
      const p = placeById(id), been = st.places?.includes(id); if (!p) continue;
      const sx = c + (p.x - px) * s, sy = c + (p.z - pz) * s; if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      bg.fillStyle = '#031520d0'; bg.beginPath(); bg.arc(sx, sy, 8 * dp, 0, TAU); bg.fill();
      bg.fillStyle = !been ? '#8fb3bf' : p.type === 'harbor' ? '#ffd58a' : '#e8fbff'; bg.fillText(p.type === 'harbor' ? '⚓' : p.type === 'isles' ? '◆' : '▲', sx, sy);
      if (BMR < 5000) { bg.fillStyle = '#031520cc'; bg.fillRect(sx - 56 * dp, sy + 9 * dp, 112 * dp, 14 * dp); bg.fillStyle = '#e8fbff'; bg.fillText(p.name, sx, sy + 16 * dp); }
    }
    for (const q of st.cities || []) {
      const sx = c + (q.x - px) * s, sy = c + (q.z - pz) * s; if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      const k = Math.max(7 * dp, HALF * s); bg.fillStyle = '#031520a0'; bg.fillRect(sx - k, sy - k, 2 * k, 2 * k); bg.strokeStyle = '#ffd58a'; bg.lineWidth = 2 * dp; bg.strokeRect(sx - k, sy - k, 2 * k, 2 * k);
      bg.fillStyle = '#ffd58a'; bg.fillText('♜', sx, sy); bg.fillStyle = '#031520cc'; bg.fillRect(sx - 40 * dp, sy + k + 2 * dp, 80 * dp, 14 * dp); bg.fillStyle = '#ffd58a'; bg.fillText(q.name, sx, sy + k + 9 * dp);
      if (k > 60 * dp) for (const w of q.chart || []) { const wx = c + (w.x - px) * s, wy = c + (w.z - pz) * s; const t = w.name.replace(/^The /, ''), l = bg.measureText(t).width / 2 + 3 * dp; bg.fillStyle = '#031520cc'; bg.fillRect(wx - l, wy - 7 * dp, 2 * l, 14 * dp); bg.fillStyle = w.won ? '#8dffb0' : '#ffe3b0'; bg.fillText(t, wx, wy); } // its wards, from the charts of its outposts
    }
    for (const q of st.outposts || []) { // gold once they are yours
      const sx = c + (q.x - px) * s, sy = c + (q.z - pz) * s; if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      bg.fillStyle = '#031520d0'; bg.beginPath(); bg.arc(sx, sy, 8 * dp, 0, TAU); bg.fill(); bg.fillStyle = q.won ? '#ffd58a' : '#ff9d7a'; bg.fillText(q.won ? '⚑' : '⚐', sx, sy);
      if (BMR < 5000) { bg.fillStyle = '#031520cc'; bg.fillRect(sx - 50 * dp, sy + 9 * dp, 100 * dp, 14 * dp); bg.fillStyle = q.won ? '#ffd58a' : '#ffd0bf'; bg.fillText(q.name, sx, sy + 16 * dp); }
    }
    if (st.wren) { // a sail by the harbour where Wren lies
      const sx = c + (st.wren.x - px) * s, sy = c + (st.wren.z - pz) * s; if (sx > 14 && sx < S - 14 && sy > 14 && sy < S - 14) { bg.fillStyle = '#031520d0'; bg.beginPath(); bg.arc(sx + 17 * dp, sy - 9 * dp, 9 * dp, 0, TAU); bg.fill(); bg.fillStyle = '#fff'; bg.fillText('⛵', sx + 17 * dp, sy - 9 * dp); if (BMR < 5000) { bg.fillStyle = '#031520cc'; bg.fillRect(sx + 28 * dp, sy - 16 * dp, 40 * dp, 14 * dp); bg.fillStyle = '#ffe3b0'; bg.fillText('Wren', sx + 48 * dp, sy - 9 * dp); } }
    }
    for (const h of st.horses || []) { // yours, where you left them
      const sx = c + (h.x - px) * s, sy = c + (h.z - pz) * s; if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      bg.fillStyle = '#031520d0'; bg.beginPath(); bg.arc(sx, sy, 9 * dp, 0, TAU); bg.fill(); bg.fillStyle = '#fff'; bg.fillText({ elk: '🦌', camel: '🐪' }[h.sort] || '🐴', sx, sy);
      if (BMR < 5000) { bg.fillStyle = '#031520cc'; bg.fillRect(sx - 34 * dp, sy + 10 * dp, 68 * dp, 14 * dp); bg.fillStyle = '#ffe3b0'; bg.fillText(h.name, sx, sy + 17 * dp); }
    }
    const here = markBy(st.marks, px, pz);
    for (const m of st.marks) { // their own, the one they stand by lit up
      const sx = c + (m.x - px) * s, sy = c + (m.z - pz) * s; if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      bg.fillStyle = '#031520d0'; bg.beginPath(); bg.arc(sx, sy, 11 * dp, 0, TAU); bg.fill(); bg.lineWidth = 1.5 * dp; bg.strokeStyle = m === here ? '#fde68a' : '#7ff3ff80'; bg.stroke(); bg.fillStyle = '#fff'; bg.fillText(iconOf(m), sx, sy + dp);
      if (BMR < 5000) { bg.fillStyle = '#031520cc'; bg.fillRect(sx - 32 * dp, sy + 13 * dp, 64 * dp, 14 * dp); bg.fillStyle = m === here ? '#fde68a' : '#e8fbff'; bg.fillText(markName(m), sx, sy + 20 * dp); }
    }
    if (st.vision) drawVision(st.vision, st, c, dp, s, S);
    // Permanent pins for discovered Fixed Sanctum Forges
    const forges = st.discoveredForges || [];
    const civCol = { west: '#c084fc', east: '#4ade80', north: '#fbbf24', south: '#38bdf8' };
    for (const f of forges) {
      const sx = c + (f.x - px) * s, sy = c + (f.z - pz) * s;
      if (sx < 14 || sx > S - 14 || sy < 14 || sy > S - 14) continue;
      const col = civCol[f.civ] || '#fff';
      bg.fillStyle = col;
      bg.beginPath();
      bg.moveTo(sx, sy - 6 * dp); bg.lineTo(sx + 6 * dp, sy); bg.lineTo(sx, sy + 6 * dp); bg.lineTo(sx - 6 * dp, sy);
      bg.closePath(); bg.fill();
      bg.strokeStyle = '#031520'; bg.lineWidth = 1.5 * dp; bg.stroke();
      bg.fillStyle = '#031520cc'; bg.fillRect(sx - 56 * dp, sy + 8 * dp, 112 * dp, 14 * dp);
      bg.fillStyle = col; bg.fillText(`${f.name} (R${f.ring})`, sx, sy + 15 * dp);
    }
    bg.restore();
    bg.font = bmF[2]; bg.textAlign = 'center'; bg.textBaseline = 'middle';
    compass(bg, 'N', c, 20 * dp, dp, '#ff6b6b'); compass(bg, 'S', c, S - 34 * dp, dp, '#e8fbff');
    compass(bg, 'E', S - 20 * dp, c, dp, '#e8fbff'); compass(bg, 'W', 56 * dp, c, dp, '#e8fbff');
    bg.font = bmF[3]; bg.textAlign = 'left'; bg.textBaseline = 'top'; bg.fillStyle = '#fff';
    bg.fillText(`WORLD MAP (SEED ${WORLD_SEED}) · ${fmtClock(st.dayTime)}${mob ? '' : ' · WHEEL ZOOM · J CODEX · M CLOSE'}`, 12 * dp, 10 * dp);
    const bw = BMG * s, bx = S - 16 * dp - bw, by = S - 30 * dp;
    bg.fillStyle = '#e8fbff'; bg.fillRect(bx, by, bw, 2 * dp); bg.fillRect(bx, by - 4 * dp, dp, 6 * dp); bg.fillRect(bx + bw - dp, by - 4 * dp, dp, 6 * dp);
    bg.textAlign = 'center'; bg.textBaseline = 'bottom'; bg.fillText(BMG < 1000 ? `${BMG} m` : `${BMG / 1000} km`, bx + bw / 2, by - 4 * dp);
    drawForecast(st, S, dp);
    arrow(bg, c, 1.6 * dp, st.yaw);
  }

  return {
    mmBox, bmBox,
    markDirty: () => { mmDirty = true; bmDirty = true; },
    openNear: () => { bmBox.hidden = false; zoom = 0; [BMR, BMG] = ZOOM[0]; bmDirty = true; skyT = -1e9; },
    zoomBy: (d) => { const z = clamp(zoom + d, 0, ZOOM.length - 1); if (z !== zoom) { zoom = z; [BMR, BMG] = ZOOM[z]; bmDirty = true; skyT = -1e9; } },
    minimap, windGauge, bigMap,
  };
}
