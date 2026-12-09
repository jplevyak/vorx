// ============================================================================
// client-side browser persistence via IndexedDB (with JSON export/import)
// ============================================================================
const DB_NAME = 'vorx-db';
const DB_VER = 1;
const STORE = 'saves';
const KEY = 'primary';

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
    console.warn('[vorx] IndexedDB load failed:', e);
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
      tx.onerror = () => reject(tx.error);
    });
    return record;
  } catch (e) {
    console.warn('[vorx] IndexedDB save failed:', e);
    return null;
  }
}

export async function clearSave() {
  harvestedSet.clear();
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn('[vorx] IndexedDB clear failed:', e);
  }
}
