import React from 'react';
import { ChevronLeft, ChevronRight, Highlighter, PenTool, X } from 'lucide-react';
import type { ToolId } from '../types/board';

interface PresentBarProps {
  pageIndex: number;
  pageCount: number;
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onExit: () => void;
}

export const PresentBar: React.FC<PresentBarProps> = ({
  pageIndex,
  pageCount,
  activeTool,
  onSelectTool,
  onPrevPage,
  onNextPage,
  onExit,
}) => {
  return (
    <div className="cb-print-hide cb-panel cb-animate-pop fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full px-3 py-1.5 opacity-95 transition-opacity hover:opacity-100">
      <button
        type="button"
        onClick={onPrevPage}
        disabled={pageIndex <= 0}
        className="cb-btn flex h-9 w-9 items-center justify-center rounded-full"
        title="Previous slide"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[46px] text-center text-xs font-bold tabular-nums">
        {pageIndex + 1} / {pageCount}
      </span>
      <button
        type="button"
        onClick={onNextPage}
        disabled={pageIndex >= pageCount - 1}
        className="cb-btn flex h-9 w-9 items-center justify-center rounded-full"
        title="Next slide"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="mx-1 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

      <button
        type="button"
        onClick={() => onSelectTool('laser')}
        className={`cb-btn flex h-9 w-9 items-center justify-center rounded-full ${
          activeTool === 'laser' ? 'cb-btn-active' : ''
        }`}
        title="Laser pointer (L)"
      >
        <span className="h-3 w-3 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
      </button>
      <button
        type="button"
        onClick={() => onSelectTool('pen')}
        className={`cb-btn flex h-9 w-9 items-center justify-center rounded-full ${
          activeTool === 'pen' ? 'cb-btn-active' : ''
        }`}
        title="Pen (P)"
      >
        <PenTool className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onSelectTool('highlighter')}
        className={`cb-btn flex h-9 w-9 items-center justify-center rounded-full ${
          activeTool === 'highlighter' ? 'cb-btn-active' : ''
        }`}
        title="Highlighter (H)"
      >
        <Highlighter className="h-4 w-4" />
      </button>

      <div className="mx-1 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

      <button
        type="button"
        onClick={onExit}
        className="cb-btn flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold"
        title="Exit presentation (Esc)"
      >
        <X className="h-4 w-4" />
        Exit
      </button>
    </div>
  );
};
