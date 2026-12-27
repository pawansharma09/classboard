import React, { useEffect, useRef, useState } from 'react';
import { Copy, GripVertical, Plus, Trash2, X } from 'lucide-react';
import type { BoardMode, BoardPage, ThemeMode } from '../types/board';
import { renderPageThumbnail } from '../canvas/renderer';

interface SlideSidebarProps {
  open: boolean;
  onClose: () => void;
  pages: BoardPage[];
  activePageId: string;
  theme: ThemeMode;
  mode: BoardMode;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onReorderPages: (from: number, to: number) => void;
}

const SlideThumb: React.FC<{ page: BoardPage; theme: ThemeMode; mode: BoardMode }> = ({
  page,
  theme,
  mode,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const t = window.setTimeout(() => {
      renderPageThumbnail(canvas, page, theme, mode);
    }, 60);
    return () => window.clearTimeout(t);
  }, [page, theme, mode]);

  return (
    <canvas
      ref={ref}
      width={mode === 'a4' ? 140 : 192}
      height={mode === 'a4' ? 198 : 108}
      className="block h-full w-full rounded-lg object-contain"
    />
  );
};

export const SlideSidebar: React.FC<SlideSidebarProps> = ({
  open,
  onClose,
  pages,
  activePageId,
  theme,
  mode,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onReorderPages,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  if (!open) return null;

  return (
    <aside className="cb-print-hide cb-panel cb-animate-pop fixed bottom-3 left-3 top-[62px] z-20 flex w-[224px] flex-col rounded-2xl">
      <div className="flex items-center justify-between border-b px-3 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <span className="text-xs font-bold tracking-wide opacity-80">
          Lesson Slides ({pages.length})
        </span>
        <button
          type="button"
          onClick={onClose}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          aria-label="Close slides panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="cb-scroll flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const isDropHere = dropTarget === index && dragIndex !== null && dragIndex !== index;
          return (
            <div
              key={page.id}
              draggable
              onDragStart={(e) => {
                setDragIndex(index);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(index));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dropTarget !== index) setDropTarget(index);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== index) {
                  onReorderPages(dragIndex, index);
                }
                setDragIndex(null);
                setDropTarget(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropTarget(null);
              }}
              className={`group relative flex flex-col gap-1 rounded-xl border p-1.5 transition ${
                isDropHere ? 'ring-2 ring-blue-500' : ''
              } ${dragIndex === index ? 'opacity-45' : ''}`}
              style={{
                borderColor: isActive ? 'var(--cb-accent)' : 'var(--cb-border)',
                background: isActive ? 'var(--cb-accent-soft)' : 'transparent',
              }}
            >
              <button
                type="button"
                onClick={() => onSelectPage(page.id)}
                className={`relative w-full overflow-hidden rounded-lg border border-black/10 ${
                  mode === 'a4' ? 'aspect-[210/297]' : 'aspect-[16/9]'
                }`}
              >
                <SlideThumb page={page} theme={theme} mode={mode} />
              </button>

              <div className="flex items-center justify-between gap-1 px-0.5">
                <div className="flex min-w-0 items-center gap-1">
                  <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab opacity-40 group-hover:opacity-80" />
                  <span
                    className="flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded px-1 text-[10px] font-bold"
                    style={{
                      background: isActive ? 'var(--cb-accent)' : 'var(--cb-surface-hover)',
                      color: isActive ? 'var(--cb-accent-text)' : 'var(--cb-text)',
                    }}
                  >
                    {index + 1}
                  </span>
                  <span className="truncate text-[11px] font-semibold">{page.title}</span>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onDuplicatePage(page.id)}
                    className="cb-btn flex h-6 w-6 items-center justify-center rounded-md"
                    title="Duplicate slide"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={pages.length <= 1}
                    onClick={() => onDeletePage(page.id)}
                    className="cb-btn flex h-6 w-6 items-center justify-center rounded-md text-rose-500"
                    title="Delete slide"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t p-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <button
          type="button"
          onClick={onAddPage}
          className="cb-btn-solid-accent flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          New Slide
        </button>
      </div>
    </aside>
  );
};
