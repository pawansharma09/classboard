import React from 'react';
import { StickyNote, X } from 'lucide-react';

interface TeacherNotesDrawerProps {
  open: boolean;
  pageTitle: string;
  notes: string;
  onChange: (notes: string) => void;
  onClose: () => void;
}

export const TeacherNotesDrawer: React.FC<TeacherNotesDrawerProps> = ({
  open,
  pageTitle,
  notes,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="cb-print-hide cb-panel cb-animate-pop fixed inset-x-0 bottom-14 z-30 mx-auto flex w-[min(92vw,600px)] flex-col overflow-hidden rounded-3xl">
      <div className="flex items-center justify-between border-b px-4 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-amber-500" />
          <span className="text-xs font-bold">Teacher Notes — {pageTitle}</span>
          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold opacity-60" style={{ background: 'var(--cb-surface-muted)' }}>
            Hidden on export
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-xl"
          title="Hide notes"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="p-3">
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Add talking points, example answers, or reminders just for you on this slide…"
          className="cb-scroll w-full resize-none rounded-2xl border bg-transparent p-3 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-blue-500/30"
          style={{ borderColor: 'var(--cb-border-strong)' }}
        />
      </div>
    </div>
  );
};
