import React, { useEffect, useRef, useState } from 'react';
import { Columns2, FileText, X } from 'lucide-react';
import type { BoardMode, BoardPage, ThemeMode } from '../types/board';
import { renderPageThumbnail } from '../canvas/renderer';

interface SplitViewPaneProps {
  open: boolean;
  pages: BoardPage[];
  activePageId: string;
  theme: ThemeMode;
  mode: BoardMode;
  onClose: () => void;
}

export const SplitViewPane: React.FC<SplitViewPaneProps> = ({
  open,
  pages,
  activePageId,
  theme,
  mode,
  onClose,
}) => {
  const [tab, setTab] = useState<'slide' | 'scratch'>('slide');
  const [refPageId, setRefPageId] = useState<string>(() => {
    const other = pages.find((p) => p.id !== activePageId);
    return other?.id || pages[0]?.id || '';
  });
  const [scratch, setScratch] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const refPage = pages.find((p) => p.id === refPageId) || pages[0];

  useEffect(() => {
    if (!open || tab !== 'slide' || !refPage || !canvasRef.current) return;
    renderPageThumbnail(canvasRef.current, refPage, theme, mode);
  }, [open, tab, refPage, theme, mode]);

  if (!open) return null;

  return (
    <aside className="cb-print-hide cb-panel cb-animate-pop flex h-full w-[38%] min-w-[260px] max-w-[520px] shrink-0 flex-col border-l" style={{ borderColor: 'var(--cb-border)' }}>
      <div className="flex items-center justify-between border-b px-3 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <Columns2 className="h-4 w-4 opacity-70" />
          <span>Reference View</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Close split view"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex gap-1 border-b p-2" style={{ borderColor: 'var(--cb-border)' }}>
        <button
          type="button"
          onClick={() => setTab('slide')}
          className={`cb-btn flex-1 rounded-xl py-1.5 text-xs font-semibold ${tab === 'slide' ? 'cb-btn-active' : ''}`}
        >
          Slide / PDF Page
        </button>
        <button
          type="button"
          onClick={() => setTab('scratch')}
          className={`cb-btn flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold ${tab === 'scratch' ? 'cb-btn-active' : ''}`}
        >
          <FileText className="h-3.5 w-3.5" />
          Quick Notes
        </button>
      </div>

      {tab === 'slide' ? (
        <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-3">
          <select
            value={refPage?.id || ''}
            onChange={(e) => setRefPageId(e.target.value)}
            className="w-full rounded-xl border bg-transparent px-2.5 py-2 text-xs font-semibold outline-none"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            {pages.map((p, idx) => (
              <option key={p.id} value={p.id} style={{ color: '#0f172a', background: '#fff' }}>
                {idx + 1}. {p.title}
              </option>
            ))}
          </select>

          <div className="flex flex-1 items-center justify-center overflow-auto rounded-2xl border p-2" style={{ borderColor: 'var(--cb-border)', background: 'var(--cb-surface-muted)' }}>
            <canvas
              ref={canvasRef}
              width={mode === 'a4' ? 560 : 768}
              height={mode === 'a4' ? 792 : 432}
              className="max-h-full max-w-full rounded-xl shadow-md"
            />
          </div>
          {refPage?.notes && (
            <div className="cb-scroll max-h-28 overflow-y-auto rounded-xl border p-2.5 text-xs opacity-85" style={{ borderColor: 'var(--cb-border)' }}>
              <div className="mb-1 text-[10px] font-bold uppercase opacity-55">Slide Notes</div>
              <p className="whitespace-pre-wrap">{refPage.notes}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col p-3">
          <textarea
            value={scratch}
            onChange={(e) => setScratch(e.target.value)}
            placeholder="Jot down questions, hints, answer keys, or pacing reminders while you solve on the main board…"
            className="cb-scroll h-full w-full resize-none rounded-2xl border bg-transparent p-3 text-sm leading-relaxed outline-none"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          />
        </div>
      )}
    </aside>
  );
};
