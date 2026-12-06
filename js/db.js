// Prosta warstwa danych: IndexedDB + kopia w pamięci (dane są małe).
export const SCHEMA_VERSION = 1;
export const STORES = [
  'routines', 'routineLogs', 'habits', 'habitLogs', 'tasks', 'taskLogs', 'events', 'people',
  'obligations', 'obligationRecords', 'medications', 'medLogs', 'meters', 'meterReadings',
  'cars', 'mileage', 'wasteFractions', 'settings',
];
const DB_NAME = 'zycko';
let db;
export const mem = {};

function req(r) { return new Promise((ok, err) => { r.onsuccess = () => ok(r.result); r.onerror = () => err(r.error); }); }

export async function openDB() {
  db = await new Promise((ok, err) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => err(r.error);
  });
  for (const s of STORES) {
    const rows = await req(db.transaction(s).objectStore(s).getAll());
    mem[s] = new Map(rows.map(x => [x.id, x]));
  }
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

export function all(s) { return [...mem[s].values()]; }
export function get(s, id) { return mem[s].get(id); }

export function put(s, obj) {
  const now = new Date().toISOString();
  if (!obj.id) obj.id = uid();
  if (!obj.createdAt) obj.createdAt = now;
  obj.updatedAt = now;
  mem[s].set(obj.id, obj);
  db.transaction(s, 'readwrite').objectStore(s).put(obj);
  return obj;
}

export function del(s, id) {
  mem[s].delete(id);
  db.transaction(s, 'readwrite').objectStore(s).delete(id);
}

export async function clearAll() {
  const tx = db.transaction(STORES, 'readwrite');
  for (const s of STORES) { tx.objectStore(s).clear(); mem[s] = new Map(); }
  await new Promise(ok => { tx.oncomplete = ok; });
}

export function exportAll() {
  const data = {};
  for (const s of STORES) data[s] = all(s);
  return { app: 'zycko', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
}

// mode: 'replace' albo 'merge' (nowszy updatedAt wygrywa)
export async function importAll(json, mode) {
  if (!json || json.app !== 'zycko' || !json.data) throw new Error('To nie jest plik kopii Żyćka.');
  if (mode === 'replace') await clearAll();
  const tx = db.transaction(STORES, 'readwrite');
  let n = 0;
  for (const s of STORES) {
    const rows = json.data[s] || [];
    for (const r of rows) {
      if (!r || !r.id) continue;
      const cur = mem[s].get(r.id);
      if (mode === 'merge' && cur && (cur.updatedAt || '') >= (r.updatedAt || '')) continue;
      mem[s].set(r.id, r);
      tx.objectStore(s).put(r);
      n++;
    }
  }
  await new Promise((ok, err) => { tx.oncomplete = ok; tx.onerror = () => err(tx.error); });
  return n;
}
