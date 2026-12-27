export type AiTier = 'fast' | 'smart' | 'deep';

export const FREE_DAILY_LIMIT = 50;

const USAGE_KEY = 'classboard_ai_usage_v1';
const PRO_KEY = 'classboard_ai_pro_v1';

interface DailyUsage {
  date: string;
  count: number;
}

interface StoredProState {
  unlocked: boolean;
  code: string;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getAiUsageToday(): number {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as DailyUsage;
    if (parsed.date === todayKey() && typeof parsed.count === 'number') {
      return Math.max(0, parsed.count);
    }
  } catch {
    // ignore storage issues
  }
  return 0;
}

export function incrementAiUsage(): number {
  const next = getAiUsageToday() + 1;
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify({ date: todayKey(), count: next }));
  } catch {
    // ignore
  }
  return next;
}

export function getRemainingFreeRequests(): number {
  return Math.max(0, FREE_DAILY_LIMIT - getAiUsageToday());
}

export function loadStoredProState(): StoredProState {
  try {
    const raw = localStorage.getItem(PRO_KEY);
    if (!raw) return { unlocked: false, code: '' };
    const parsed = JSON.parse(raw) as Partial<StoredProState>;
    if (parsed.unlocked && typeof parsed.code === 'string' && parsed.code.trim()) {
      return { unlocked: true, code: parsed.code.trim() };
    }
  } catch {
    // ignore
  }
  return { unlocked: false, code: '' };
}

export function saveStoredProCode(code: string): void {
  try {
    localStorage.setItem(PRO_KEY, JSON.stringify({ unlocked: true, code: code.trim() }));
  } catch {
    // ignore
  }
}

export function clearStoredProState(): void {
  try {
    localStorage.removeItem(PRO_KEY);
  } catch {
    // ignore
  }
}
