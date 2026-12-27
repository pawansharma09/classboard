import type { BoardDocument } from '../types/board';
import { createId } from '../utils/id';
import { createSampleBoard } from './sampleBoard';
import { isValidBoardDocument, loadBoardFromHash, loadSavedBoard } from './persistence';

export interface BoardFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface BoardRecord {
  id: string;
  title: string;
  folderId: string | null;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  pageCount: number;
  thumbnailDataUrl?: string;
  doc: BoardDocument;
}

const DB_NAME = 'classboard_library_v1';
const DB_VERSION = 1;
const STORE_BOARDS = 'boards';
const STORE_FOLDERS = 'folders';

const DEFAULT_FOLDERS: Omit<BoardFolder, 'createdAt'>[] = [
  { id: 'fld_math', name: 'Math', color: '#2563eb' },
  { id: 'fld_physics', name: 'Physics', color: '#16a34a' },
  { id: 'fld_reasoning', name: 'Reasoning', color: '#9333ea' },
];

// Graceful in-memory fallback if browser blocks IndexedDB
const memBoards = new Map<string, BoardRecord>();
const memFolders = new Map<string, BoardFolder>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_BOARDS)) {
          const store = db.createObjectStore(STORE_BOARDS, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
          db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function idbGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

function idbPut<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listFolders(): Promise<BoardFolder[]> {
  const db = await openDb();
  if (!db) {
    if (memFolders.size === 0) {
      const now = Date.now();
      DEFAULT_FOLDERS.forEach((f) => memFolders.set(f.id, { ...f, createdAt: now }));
    }
    return Array.from(memFolders.values());
  }
  const existing = await idbGetAll<BoardFolder>(db, STORE_FOLDERS);
  if (existing.length === 0) {
    const now = Date.now();
    const seeded = DEFAULT_FOLDERS.map((f) => ({ ...f, createdAt: now }));
    for (const f of seeded) await idbPut(db, STORE_FOLDERS, f);
    return seeded;
  }
  return existing.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveFolder(folder: BoardFolder): Promise<void> {
  const db = await openDb();
  if (!db) {
    memFolders.set(folder.id, folder);
    return;
  }
  await idbPut(db, STORE_FOLDERS, folder);
}

export async function deleteFolder(folderId: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memFolders.delete(folderId);
    memBoards.forEach((b) => {
      if (b.folderId === folderId) memBoards.set(b.id, { ...b, folderId: null });
    });
    return;
  }
  await idbDelete(db, STORE_FOLDERS, folderId);
  const boards = await idbGetAll<BoardRecord>(db, STORE_BOARDS);
  for (const b of boards) {
    if (b.folderId === folderId) {
      await idbPut(db, STORE_BOARDS, { ...b, folderId: null });
    }
  }
}

export async function listBoards(): Promise<BoardRecord[]> {
  const db = await openDb();
  const rows = db ? await idbGetAll<BoardRecord>(db, STORE_BOARDS) : Array.from(memBoards.values());
  return rows.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export async function getBoardRecord(id: string): Promise<BoardRecord | null> {
  const db = await openDb();
  if (!db) return memBoards.get(id) || null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_BOARDS, 'readonly');
    const req = tx.objectStore(STORE_BOARDS).get(id);
    req.onsuccess = () => resolve((req.result as BoardRecord) || null);
    req.onerror = () => resolve(null);
  });
}

export async function saveBoardRecord(record: BoardRecord): Promise<boolean> {
  try {
    const db = await openDb();
    if (!db) {
      memBoards.set(record.id, record);
      return true;
    }
    await idbPut(db, STORE_BOARDS, record);
    return true;
  } catch {
    return false;
  }
}

export async function deleteBoardRecord(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memBoards.delete(id);
    return;
  }
  await idbDelete(db, STORE_BOARDS, id);
}

export async function duplicateBoardRecord(record: BoardRecord): Promise<BoardRecord> {
  const now = Date.now();
  const copyId = createId('brd');
  const clonedDoc: BoardDocument = {
    ...record.doc,
    id: copyId,
    title: `${record.title} Copy`,
    updatedAt: now,
  };
  const copy: BoardRecord = {
    ...record,
    id: copyId,
    title: clonedDoc.title,
    pinned: false,
    createdAt: now,
    updatedAt: now,
    doc: clonedDoc,
  };
  await saveBoardRecord(copy);
  return copy;
}

export function docToBoardRecord(
  doc: BoardDocument,
  meta: Partial<Pick<BoardRecord, 'folderId' | 'pinned' | 'createdAt' | 'thumbnailDataUrl'>> = {}
): BoardRecord {
  const now = Date.now();
  return {
    id: doc.id,
    title: doc.title,
    folderId: meta.folderId ?? null,
    pinned: meta.pinned ?? false,
    createdAt: meta.createdAt ?? now,
    updatedAt: doc.updatedAt || now,
    pageCount: doc.pages.length,
    thumbnailDataUrl: meta.thumbnailDataUrl,
    doc,
  };
}

/**
 * Bootstrap IndexedDB library on app startup:
 * - Honors `#board=` share links by importing them as a board.
 * - Migrates any existing legacy single-board save smoothly.
 * - Seeds the welcoming sample Quadratic Equations board for brand-new users.
 */
export async function bootstrapBoardLibrary(): Promise<{
  boards: BoardRecord[];
  folders: BoardFolder[];
  initialRecord: BoardRecord;
}> {
  const folders = await listFolders();
  let boards = await listBoards();
  const fromHash = loadBoardFromHash();

  if (fromHash && isValidBoardDocument(fromHash)) {
    const importedId = createId('brd');
    const rec = docToBoardRecord({ ...fromHash, id: importedId, updatedAt: Date.now() }, { folderId: null });
    await saveBoardRecord(rec);
    boards = await listBoards();
    return { boards, folders, initialRecord: rec };
  }

  if (boards.length === 0) {
    const existingDoc = loadSavedBoard() || createSampleBoard();
    const rec = docToBoardRecord(existingDoc, { folderId: 'fld_math', pinned: true });
    await saveBoardRecord(rec);
    boards = [rec];
    return { boards, folders, initialRecord: rec };
  }

  return { boards, folders, initialRecord: boards[0] };
}
