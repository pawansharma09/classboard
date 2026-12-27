import React, { useRef, useState } from 'react';
import { Check, FileUp, Loader2, X } from 'lucide-react';
import { renderPdfPages, type RenderedPdfPage } from '../../utils/pdfImport';
import type { BoardElement, BoardPage, ImageElement } from '../../types/board';
import { createId } from '../../utils/id';

interface PdfImportModalProps {
  open: boolean;
  initialFile?: File | null;
  onClose: () => void;
  onImportAsSlides: (pages: BoardPage[]) => void;
  onInsertOnCurrent: (elements: BoardElement[]) => void;
  onNotify: (msg: string) => void;
}

export const PdfImportModal: React.FC<PdfImportModalProps> = ({
  open,
  initialFile,
  onClose,
  onImportAsSlides,
  onInsertOnCurrent,
  onNotify,
}) => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [pages, setPages] = useState<RenderedPdfPage[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadFile = async (file: File) => {
    setError(null);
    setLoading(true);
    setFileName(file.name.replace(/\.pdf$/i, ''));
    setPages([]);
    setProgress({ done: 0, total: 0 });
    try {
      const rendered = await renderPdfPages(file, {
        scale: 1.4,
        maxPages: 25,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      setPages(rendered);
      setSelected(new Set(rendered.map((p) => p.pageNumber)));
    } catch {
      setError('Could not read this PDF file. Please try another document.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (open && initialFile) {
      loadFile(initialFile);
    }
    if (!open) {
      setPages([]);
      setSelected(new Set());
      setError(null);
    }
  }, [open, initialFile]);

  if (!open) return null;

  const togglePage = (num: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const chosen = pages.filter((p) => selected.has(p.pageNumber));

  const importSlides = () => {
    if (chosen.length === 0) return;
    const now = Date.now();
    const newPages: BoardPage[] = chosen.map((p) => {
      const fitW = p.width > p.height ? 1200 : 760;
      const fitH = Math.round((p.height / p.width) * fitW);
      const lockedPdf: ImageElement = {
        id: createId('img'),
        type: 'image',
        x: -fitW / 2,
        y: -fitH / 2,
        width: fitW,
        height: fitH,
        rotation: 0,
        opacity: 1,
        locked: true,
        src: p.dataUrl,
        alt: `${fileName} Page ${p.pageNumber}`,
        createdAt: now,
        updatedAt: now,
      };
      return {
        id: createId('pg'),
        title: `${fileName || 'PDF'} — p.${p.pageNumber}`,
        background: { pattern: 'blank', color: '#ffffff' },
        elements: [lockedPdf],
      };
    });
    onImportAsSlides(newPages);
    onNotify(`Added ${newPages.length} PDF slide${newPages.length === 1 ? '' : 's'}`);
    onClose();
  };

  const insertOnCurrent = () => {
    if (chosen.length === 0) return;
    const now = Date.now();
    const els: BoardElement[] = chosen.map((p, idx) => {
      const w = 520;
      const h = Math.round((p.height / p.width) * w);
      return {
        id: createId('img'),
        type: 'image',
        x: -w / 2 + idx * 36,
        y: -h / 2 + idx * 24,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        src: p.dataUrl,
        alt: `${fileName} Page ${p.pageNumber}`,
        createdAt: now,
        updatedAt: now,
      } as ImageElement;
    });
    onInsertOnCurrent(els);
    onNotify(`Inserted ${els.length} page${els.length === 1 ? '' : 's'} onto slide`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex max-h-[86vh] w-full max-w-3xl flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Import PDF Document</h2>
            <p className="text-xs opacity-65">Everything opens right on your device — write &amp; highlight on top</p>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        {pages.length === 0 && !loading && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="cb-btn flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed py-14"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            <FileUp className="h-9 w-9 opacity-60" />
            <span className="text-sm font-bold">Choose a PDF file</span>
            <span className="text-xs opacity-60">Up to 25 pages per import</span>
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) loadFile(f);
          }}
        />

        {loading && (
          <div className="flex flex-col items-center justify-center gap-2 py-12">
            <Loader2 className="h-7 w-7 animate-spin opacity-70" />
            <span className="text-sm font-semibold">
              Preparing pages{progress.total ? ` (${progress.done} / ${progress.total})` : '…'}
            </span>
          </div>
        )}

        {error && <div className="rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-500">{error}</div>}

        {pages.length > 0 && (
          <>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{selected.size} of {pages.length} pages selected</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSelected(new Set(pages.map((p) => p.pageNumber)))} className="underline opacity-75 hover:opacity-100">
                  Select all
                </button>
                <button type="button" onClick={() => setSelected(new Set())} className="underline opacity-75 hover:opacity-100">
                  Clear
                </button>
              </div>
            </div>

            <div className="cb-scroll grid grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
              {pages.map((p) => {
                const isSel = selected.has(p.pageNumber);
                return (
                  <button
                    key={p.pageNumber}
                    type="button"
                    onClick={() => togglePage(p.pageNumber)}
                    className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-2 p-1.5 transition ${
                      isSel ? 'border-blue-500 bg-blue-500/10' : 'opacity-65 hover:opacity-100'
                    }`}
                    style={{ borderColor: isSel ? 'var(--cb-accent)' : 'var(--cb-border)' }}
                  >
                    <img src={p.dataUrl} alt={`Page ${p.pageNumber}`} className="aspect-[3/4] w-full rounded-lg object-contain bg-white" />
                    <span className="mt-1 text-[11px] font-bold">Page {p.pageNumber}</span>
                    {isSel && (
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--cb-border)' }}>
              <button
                type="button"
                disabled={chosen.length === 0}
                onClick={insertOnCurrent}
                className="cb-btn rounded-xl border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--cb-border-strong)' }}
              >
                Place on Current Slide
              </button>
              <button
                type="button"
                disabled={chosen.length === 0}
                onClick={importSlides}
                className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-bold"
              >
                Add as Locked Slides ({chosen.length})
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
