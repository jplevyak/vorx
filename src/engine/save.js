// ============================================================================
// client-side browser persistence via IndexedDB (with JSON export/import)
// ============================================================================
import { keep } from './quality.js';

const DB_NAME = 'vorx-db'; // the game's first name. This and the vorx… keys of localStorage stay: another name would lose every saved world and setting
const DB_VER = 1;
const STORE = 'saves';
// Three worlds are kept side by side. The first is where the only one used to be
export const WORLDS = ['primary', 'world2', 'world3'];
const readSlot = () => { try { const n = +localStorage.vorxSlot; return WORLDS[n] ? n : 0; } catch { return 0; } };
export const SLOT = readSlot(); // the one being played: 0, 1 or 2. Fixed until the page loads again, so nothing is ever saved over another
export function chooseSlot(n) { keep('vorxSlot', n); return readSlot() === n; }
const KEY = WORLDS[SLOT];
const BACKUP_KEY = 'backup';

// land: the lie of the land now (LAND in rings.js); a save made on any other does not fit it
export function validateSaveData(data, land = data?.land) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'Save must be a JSON object' };
  }
  if (data.land !== land) return { ok: false, error: 'it was made in an older version of the world' };
  if (data.buildings !== undefined) {
    if (!Array.isArray(data.buildings)) return { ok: false, error: 'buildings must be an array' };
    for (let i = 0; i < data.buildings.length; i++) {
      const b = data.buildings[i];
      if (!b || typeof b !== 'object' || typeof b.type !== 'string' || !Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.z)) {
        return { ok: false, error: `Invalid building entry at index ${i}` };
      }
    }
  }
  if (data.explored !== undefined && !Array.isArray(data.explored)) {
    return { ok: false, error: 'explored must be an array' };
  }
  if (data.pos !== undefined) {
    if (!Array.isArray(data.pos) || data.pos.length !== 3 || !data.pos.every(Number.isFinite)) {
      return { ok: false, error: 'pos must be an array of 3 finite numbers' };
    }
  }
  if (data.harvested !== undefined && !Array.isArray(data.harvested)) {
    return { ok: false, error: 'harvested must be an array' };
  }
  if (data.picked !== undefined && !Array.isArray(data.picked)) return { ok: false, error: 'picked must be an array' };
  if (data.planted !== undefined && !Array.isArray(data.planted)) return { ok: false, error: 'planted must be an array' };
  if (data.flotsam !== undefined && !Array.isArray(data.flotsam?.got)) return { ok: false, error: 'flotsam must list what was searched' };
  if (data.burnt !== undefined && !Array.isArray(data.burnt)) return { ok: false, error: 'burnt must be an array' };
  return { ok: true };
}

let dbPromise = null;
const harvestedSet = new Set();

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export function isHarvested(nodeId) {
  return harvestedSet.has(nodeId);
}

export function markHarvested(nodeId) {
  harvestedSet.add(nodeId);
}

export function getHarvestedList() {
  return Array.from(harvestedSet);
}

export function setHarvestedList(arr) {
  harvestedSet.clear();
  if (Array.isArray(arr)) for (const id of arr) harvestedSet.add(id);
}

export async function loadSave() {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(KEY);
      req.onsuccess = () => {
        const data = req.result || null;
        if (data?.harvested) setHarvestedList(data.harvested);
        resolve(data);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn('[worx] IndexedDB load failed:', e);
    return null;
  }
}

export async function writeSave(payload) {
  try {
    const db = await openDB();
    const record = {
      ...payload,
      harvested: getHarvestedList(),
      savedAt: Date.now(),
      version: 1,
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(record, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error); // no room left ends in an abort
    });
    return record;
  } catch (e) {
    console.warn('[worx] IndexedDB save failed:', e);
    return null;
  }
}

// from: which world is copied, 0 to 2; the one being played if it is not said
export async function backupSave(key = BACKUP_KEY, from = SLOT) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const req = store.get(WORLDS[from]);
      req.onsuccess = () => {
        if (req.result) store.put({ ...req.result, backedUpAt: Date.now() }, key);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('[worx] IndexedDB backup failed:', e);
  }
}

// what is in each place: null, or { savedAt, buildings, seed, shores, land }
export async function listWorlds() {
  const db = await openDB();
  return Promise.all(WORLDS.map((key) => new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    req.onsuccess = () => { const s = req.result; resolve(s ? { savedAt: s.savedAt || 0, buildings: s.buildings?.length || 0, seed: s.seed, shores: s.shores || 0, land: s.land } : null); };
    req.onerror = () => reject(req.error);
  })));
}

export async function clearSave(n = SLOT) {
  if (n === SLOT) harvestedSet.clear();
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(WORLDS[n]);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('[worx] IndexedDB clear failed:', e);
  }
}
