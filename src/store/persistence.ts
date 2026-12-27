import type { BoardDocument, ThemeMode } from '../types/board';
import { createSampleBoard } from './sampleBoard';

const STORAGE_KEY = 'classboard_doc_v1';
const THEME_KEY = 'classboard_theme_v1';

export function isValidBoardDocument(data: unknown): data is BoardDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Partial<BoardDocument>;
  return (
    typeof doc.id === 'string' &&
    typeof doc.title === 'string' &&
    Array.isArray(doc.pages) &&
    doc.pages.length > 0 &&
    typeof doc.activePageId === 'string'
  );
}

export function loadSavedTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'chalkboard') return raw;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadBoardFromHash(): BoardDocument | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#board=')) return null;
    const encoded = decodeURIComponent(hash.slice('#board='.length));
    const json = decodeBase64Unicode(encoded);
    const parsed = JSON.parse(json);
    if (isValidBoardDocument(parsed)) {
      return parsed;
    }
  } catch {
    // Invalid or truncated link
  }
  return null;
}

export function loadSavedBoard(): BoardDocument {
  const fromHash = loadBoardFromHash();
  if (fromHash) return fromHash;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidBoardDocument(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt or unavailable storage
  }
  return createSampleBoard();
}

export function saveBoardLocal(doc: BoardDocument): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

function encodeBase64Unicode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Unicode(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/** Build a shareable link containing the current board when size fits comfortably in a URL */
export function buildShareLink(doc: BoardDocument): { url: string | null; tooLarge: boolean } {
  try {
    // Strip large uploaded background images if creating a link? Keep faithful; warn if too large
    const payload = JSON.stringify(doc);
    const encoded = encodeURIComponent(encodeBase64Unicode(payload));
    if (encoded.length > 24000) {
      return { url: null, tooLarge: true };
    }
    const base = `${window.location.origin}${window.location.pathname}`;
    return { url: `${base}#board=${encoded}`, tooLarge: false };
  } catch {
    return { url: null, tooLarge: true };
  }
}

export function downloadBoardFile(doc: BoardDocument): void {
  const safeName = (doc.title || 'ClassBoard Lesson')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase() || 'classboard-lesson';
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.classboard`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBoardFile(file: File): Promise<BoardDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!isValidBoardDocument(parsed)) {
          reject(new Error('This file does not appear to be a valid ClassBoard lesson.'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error('Could not open this board file. Please choose a saved .classboard file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsText(file);
  });
}
