import React, { useMemo, useState } from 'react';
import {
  Crown,
  FilePlus2,
  ListChecks,
  Loader2,
  Lock,
  Send,
  Sparkles,
  StickyNote,
  Wand2,
  X,
} from 'lucide-react';
import type { BoardPage } from '../../types/board';
import { extractBoardContext } from '../../utils/boardTextExtractor';
import {
  FREE_DAILY_LIMIT,
  getRemainingFreeRequests,
  incrementAiUsage,
  type AiTier,
} from '../../store/aiAccess';

type AiActionMode = 'solve' | 'quiz' | 'summarize' | 'format' | 'chat';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  mode: AiActionMode;
  text: string;
}

interface AiHelperDrawerProps {
  open: boolean;
  page: BoardPage;
  selectedIds: string[];
  isPro: boolean;
  proCode: string;
  onClose: () => void;
  onOpenUpgrade: () => void;
  onLockPro: () => void;
  onInsertNoteCard: (text: string) => void;
  onInsertQuizSlide: (text: string) => void;
  onNotify: (msg: string) => void;
}

const TIER_OPTIONS: { id: AiTier; label: string; proOnly: boolean }[] = [
  { id: 'fast', label: 'Fast', proOnly: false },
  { id: 'smart', label: 'Smart', proOnly: true },
  { id: 'deep', label: 'Deep', proOnly: true },
];

export const AiHelperDrawer: React.FC<AiHelperDrawerProps> = ({
  open,
  page,
  selectedIds,
  isPro,
  proCode,
  onClose,
  onOpenUpgrade,
  onLockPro,
  onInsertNoteCard,
  onInsertQuizSlide,
  onNotify,
}) => {
  const [tier, setTier] = useState<AiTier>('fast');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number>(() => getRemainingFreeRequests());

  const boardCtx = useMemo(() => extractBoardContext(page, selectedIds), [page, selectedIds]);

  if (!open) return null;

  const activeTier: AiTier = isPro ? tier : 'fast';

  const runAi = async (mode: AiActionMode, customPrompt?: string) => {
    setError(null);
    if (!isPro && getRemainingFreeRequests() <= 0) {
      onOpenUpgrade();
      setError(`You have used all ${FREE_DAILY_LIMIT} free AI requests for today.`);
      return;
    }

    const userText = (customPrompt ?? prompt).trim();
    if (mode === 'chat' && !userText) return;

    const modeLabels: Record<AiActionMode, string> = {
      solve: 'Solve step-by-step',
      quiz: 'Generate 5-question quiz',
      summarize: 'Summarize this slide',
      format: 'Clean up & format notes',
      chat: userText,
    };

    const userMsg: AiMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      mode,
      text: userText || modeLabels[mode],
    };
    setMessages((prev) => [...prev, userMsg]);
    if (mode === 'chat') setPrompt('');
    setBusy(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          mode,
          prompt: userText,
          boardContext: boardCtx.text,
          tier: activeTier,
          accessCode: isPro ? proCode : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.requirePro) onOpenUpgrade();
        setError(data.error || 'AI Helper could not respond right now.');
        return;
      }

      if (!isPro) {
        incrementAiUsage();
        setRemaining(getRemainingFreeRequests());
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          mode,
          text: String(data.text || ''),
        },
      ]);
    } catch {
      setError('Could not reach the AI Helper right now. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside
      className="cb-print-hide cb-panel cb-animate-pop fixed bottom-16 right-3 top-[62px] z-30 flex w-[min(92vw,340px)] flex-col overflow-hidden rounded-3xl shadow-2xl"
      aria-label="AI Helper"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-bold">AI Helper</span>
          {isPro && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
              <Crown className="h-2.5 w-2.5" />
              Pro
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-xl"
          title="Close AI Helper"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Model Toggle Pill + Daily Allowance */}
      <div className="flex flex-col gap-2 border-b px-3.5 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 rounded-xl p-0.5" style={{ background: 'var(--cb-surface-muted)' }}>
            {TIER_OPTIONS.map((opt) => {
              const locked = opt.proOnly && !isPro;
              const selected = activeTier === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (locked) onOpenUpgrade();
                    else setTier(opt.id);
                  }}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    selected ? 'cb-btn-solid-accent' : 'opacity-70 hover:opacity-100'
                  }`}
                  title={locked ? 'Unlock with Pro Access' : `${opt.label} mode`}
                >
                  {locked && <Lock className="h-2.5 w-2.5" />}
                  {opt.label}
                </button>
              );
            })}
          </div>

          {isPro ? (
            <button
              type="button"
              onClick={onLockPro}
              className="text-[10px] font-semibold opacity-60 hover:opacity-100"
              title="Lock Pro access"
            >
              Log out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="flex items-center gap-1 text-[10px] font-bold text-amber-600 hover:underline dark:text-amber-400"
            >
              <Crown className="h-3 w-3" />
              Upgrade
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] font-semibold opacity-60">
          <span className="truncate">{boardCtx.sourceLabel}</span>
          <span className="shrink-0 pl-2 tabular-nums">
            {isPro ? 'Unlimited' : `${remaining}/${FREE_DAILY_LIMIT} left`}
          </span>
        </div>
      </div>

      {/* 1-Click Teaching Actions */}
      <div className="grid grid-cols-2 gap-1.5 border-b px-3 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <button
          type="button"
          disabled={busy}
          onClick={() => runAi('solve')}
          className="cb-btn flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold"
          style={{ borderColor: 'var(--cb-border)' }}
        >
          <Wand2 className="h-3.5 w-3.5 shrink-0 text-blue-500" />
          <span className="truncate">Solve Step-by-Step</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => runAi('quiz')}
          className="cb-btn flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold"
          style={{ borderColor: 'var(--cb-border)' }}
        >
          <ListChecks className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <span className="truncate">Generate Quiz</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => runAi('summarize')}
          className="cb-btn flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold"
          style={{ borderColor: 'var(--cb-border)' }}
        >
          <StickyNote className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span className="truncate">Summarize Slide</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => runAi('format')}
          className="cb-btn flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold"
          style={{ borderColor: 'var(--cb-border)' }}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-500" />
          <span className="truncate">Format Notes</span>
        </button>
      </div>

      {/* Conversation Feed */}
      <div className="cb-scroll flex flex-1 flex-col gap-2.5 overflow-y-auto p-3">
        {messages.length === 0 && (
          <div className="my-auto px-3 text-center text-xs opacity-60">
            Tap a quick action above or ask anything about this slide’s text, notes, or formulas.
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col gap-1 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className="max-w-[96%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-xs leading-relaxed"
              style={{
                background: m.role === 'user' ? 'var(--cb-accent)' : 'var(--cb-surface-muted)',
                color: m.role === 'user' ? 'var(--cb-accent-text)' : 'var(--cb-text)',
              }}
            >
              {m.text}
            </div>
            {m.role === 'assistant' && (
              <div className="flex flex-wrap gap-1 px-1">
                <button
                  type="button"
                  onClick={() => {
                    onInsertNoteCard(m.text);
                    onNotify('Added as note card');
                  }}
                  className="cb-btn inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold"
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  <StickyNote className="h-3 w-3" />
                  Insert Note
                </button>
                {m.mode === 'quiz' && (
                  <button
                    type="button"
                    onClick={() => {
                      onInsertQuizSlide(m.text);
                      onNotify('Quiz added to new slide');
                    }}
                    className="cb-btn inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
                    style={{ borderColor: 'var(--cb-border)' }}
                  >
                    <FilePlus2 className="h-3 w-3" />
                    New Quiz Slide
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 px-2 text-xs opacity-65">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Thinking…
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
            {error}
          </div>
        )}
      </div>

      {/* Prompt Input */}
      <div className="flex items-center gap-1.5 border-t p-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about this slide…"
          className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
          style={{ borderColor: 'var(--cb-border-strong)' }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !busy) runAi('chat'); }}
        />
        <button
          type="button"
          disabled={busy || !prompt.trim()}
          onClick={() => runAi('chat')}
          className="cb-btn-solid-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-xl disabled:opacity-45"
          title="Send question"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
