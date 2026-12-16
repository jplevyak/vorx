// ============================================================================
// quality level, chosen before anything is built
// ============================================================================
// LV: 0 High, 1 Medium, 2 Low.
export const mob = typeof matchMedia === 'function' ? matchMedia('(pointer:coarse)').matches : false;
const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory : undefined;

export const keep = (k, v) => {
  try {
    localStorage[k] = v;
  } catch {}
};

let sv = [];
let bad = '';
try {
  sv = (localStorage.vorx || '').split(',');
  bad = localStorage.vorxLoad || '';
} catch {}

let lv = (typeof self !== 'undefined' && typeof self.__VORX_LV === 'number')
  ? self.__VORX_LV
  : (sv[0] ? +sv[0] : mob ? (mem > 7 ? 1 : 2) : mem <= 4 ? 2 : 0);
if (bad && lv < 2) {
  sv = [++lv];
  keep('vorx', lv);
}

export const SV = sv;
export const LV = lv;
export const THIN = 1 << LV;
export const SHADOW = LV > 1 ? 1024 : 2048;
export const AA = LV > 1 ? 1 : 4;
export const WATER = LV > 1 ? 256 : 512;
export const RAYN = LV > 1 ? 12 : LV === 1 ? 20 : 28;
