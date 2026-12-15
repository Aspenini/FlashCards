import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { FlashCardSet } from '../types';
import { validateImportedSet } from '../domain/import-validation';

interface LibraryDB extends DBSchema {
  sets: { key: string; value: FlashCardSet };
  backups: { key: string; value: FlashCardSet };
  records: { key: string; value: unknown };
}

type Database = IDBPDatabase<LibraryDB>;
const stores = ['records', 'sets', 'backups'] as const;
let connection: Promise<Database> | undefined;

async function openLibrary(name: string): Promise<Database> {
  // Open the existing version without trying to downgrade another localhost app's DB.
  const db = await openDB<LibraryDB>(name, undefined, {
    upgrade(db) {
      for (const store of stores) db.createObjectStore(store);
    },
    terminated() { connection = undefined; },
  });
  const compatible = stores.every((store) => db.objectStoreNames.contains(store)) &&
    stores.every((store) => db.transaction(store).store.keyPath === null);
  if (!compatible) {
    db.close();
    if (name === 'flashcards') return openLibrary('com.aspenini.flashcards.library');
    throw new DOMException('Incompatible library layout', 'NotFoundError');
  }
  db.onversionchange = () => {
    db.close();
    connection = undefined;
  };
  return db;
}

function database() {
  // One retry for a transient open failure, shared by all startup reads.
  return connection ??= openLibrary('flashcards')
    .catch(() => openLibrary('flashcards'))
    .catch((error) => {
      connection = undefined;
      throw error;
    });
}

export async function loadLibrary() {
  const db = await database();
  const tx = db.transaction(['sets', 'backups'], 'readonly');
  const sets = tx.objectStore('sets');
  const backups = tx.objectStore('backups');
  const [keys, entries, backupKeys, previous] = await Promise.all([
    sets.getAllKeys(), sets.getAll(), backups.getAllKeys(), backups.getAll(), tx.done,
  ]);

  let skipped = 0;
  const validBackups = new Map<string, FlashCardSet>();
  const user: FlashCardSet[] = [];
  for (const [i, key] of backupKeys.entries()) {
    const parsed = validateImportedSet(previous[i]);
    if (parsed.valid) validBackups.set(key, { ...parsed.data, id: key });
  }
  for (const [i, key] of keys.entries()) {
    const parsed = validateImportedSet(entries[i]);
    if (parsed.valid) user.push({ ...parsed.data, id: key });
    else {
      skipped++;
      const backup = validBackups.get(key);
      if (backup) user.push(backup);
    }
  }
  return { user, backups: [...validBackups.values()], skipped };
}

export async function getRecord<T>(key: string): Promise<T | undefined> {
  return (await database()).get('records', key) as Promise<T | undefined>;
}

export async function saveRecord(key: string, value: unknown) {
  const db = await database();
  if (value === undefined) await db.delete('records', key);
  else await db.put('records', value, key);
}

// Commit the new set, its previous version and draft removal atomically.
export async function commitSet(id: string, next?: FlashCardSet, draftId = id) {
  const db = await database();
  const tx = db.transaction(stores, 'readwrite');
  try {
    const sets = tx.objectStore('sets');
    const previous = await sets.get(id);
    if (previous && validateImportedSet(previous).valid) {
      await tx.objectStore('backups').put(previous, id);
    }
    if (next) await sets.put(next, id);
    else await sets.delete(id);
    await tx.objectStore('records').delete('draft:' + draftId);
    await tx.done;
    return previous;
  } catch (error) {
    try { tx.abort(); } catch { /* Already aborted. */ }
    await tx.done.catch(() => {});
    throw error;
  }
}
