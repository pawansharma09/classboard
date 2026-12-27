import React, { useEffect, useState } from 'react';
import { FileDown, FolderOpen, Image, Loader2, Printer, X } from 'lucide-react';
import type { BoardDocument, BoardElement, BoardPage, ThemeMode } from '../../types/board';
import { downloadBoardPdf, downloadPagePng, renderPageToDataUrl } from '../../utils/exportUtils';
import { downloadSvgFile, exportElementsToSvg } from '../../utils/svgExport';
import { downloadBoardFile, parseBoardFile } from '../../store/persistence';

interface ExportModalProps {
  open: boolean;
  doc: BoardDocument;
  activePage: BoardPage;
  selectedElements: BoardElement[];
  theme: ThemeMode;
  onImportBackup: (doc: BoardDocument) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  doc,
  activePage,
  selectedElements,
  theme,
  onImportBackup,
  onClose,
  onNotify,
}) => {
  const [scope, setScope] = useState<'page' | 'selection'>('page');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [transparent, setTransparent] = useState(false);
  const [includeGrids, setIncludeGrids] = useState(true);
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const useSel = scope === 'selection' && selectedElements.length > 0;
    const targetPage: BoardPage = useSel
      ? { ...activePage, elements: selectedElements }
      : includeGrids
        ? activePage
        : { ...activePage, background: { ...activePage.background, pattern: 'blank' } };
    let cancelled = false;
    renderPageToDataUrl(targetPage, theme, useSel ? 'infinite' : doc.mode, {
      scale: 0.75,
      transparent,
    })
      .then((u) => { if (!cancelled) setPreviewUrl(u); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [open, scope, selectedElements, activePage, theme, doc.mode, transparent, includeGrids]);

  if (!open) return null;

  const hasSel = selectedElements.length > 0;
  const effectiveEls = scope === 'selection' && hasSel ? selectedElements : undefined;

  const runPng = async () => {
    setBusy(true);
    try {
      await downloadPagePng(doc.title, activePage, theme, doc.mode, {
        scale,
        transparent,
        elements: effectiveEls,
      });
      onNotify('PNG picture saved');
      onClose();
    } catch {
      onNotify('Could not export picture');
    } finally {
      setBusy(false);
    }
  };

  const runSvg = () => {
    const svg = exportElementsToSvg(activePage, theme, doc.mode, {
      elements: effectiveEls,
      transparent,
    });
    downloadSvgFile(`${doc.title}-${activePage.title}`, svg);
    onNotify('Vector SVG saved');
    onClose();
  };

  const runPdf = async () => {
    setBusy(true);
    try {
      await downloadBoardPdf(doc, theme, {
        includeGrids,
        includePageNumbers,
        includeNotes,
      });
      onNotify('PDF downloaded');
      onClose();
    } catch {
      onNotify('Could not create PDF');
    } finally {
      setBusy(false);
    }
  };

  const openBackup = async (file: File) => {
    try {
      const loaded = await parseBoardFile(file);
      onImportBackup(loaded);
      onNotify('Backup board opened');
      onClose();
    } catch {
      onNotify('Could not read that backup file');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="cb-panel cb-animate-pop flex max-h-[88vh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Export &amp; Backup</h2>
            <p className="text-xs opacity-65">Download sharp pictures, vector drawings, multi-page PDFs, or full backups</p>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Live Preview */}
          <div
            className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-2xl border p-2"
            style={{
              borderColor: 'var(--cb-border)',
              background: transparent
                ? 'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 16px 16px'
                : 'var(--cb-surface-muted)',
            }}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Export preview" className="max-h-full max-w-full rounded-lg object-contain shadow-sm" />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin opacity-50" />
            )}
          </div>

          {/* Picture & PDF Options */}
          <div className="flex flex-col gap-2.5 text-xs font-semibold">
            {hasSel && (
              <div className="grid grid-cols-2 gap-1 rounded-xl p-1" style={{ background: 'var(--cb-surface-muted)' }}>
                <button
                  type="button"
                  onClick={() => setScope('page')}
                  className={`rounded-lg py-1.5 ${scope === 'page' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
                >
                  Whole Slide
                </button>
                <button
                  type="button"
                  onClick={() => setScope('selection')}
                  className={`rounded-lg py-1.5 ${scope === 'selection' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
                >
                  Selected ({selectedElements.length})
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="opacity-75">Picture Quality</span>
              <div className="flex gap-1">
                {([1, 2, 3] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`cb-btn rounded-lg border px-2.5 py-1 ${scale === s ? 'cb-btn-active' : ''}`}
                    style={{ borderColor: 'var(--cb-border)' }}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="accent-blue-600" />
              Transparent background (PNG / SVG)
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={includeGrids} onChange={(e) => setIncludeGrids(e.target.checked)} className="accent-blue-600" />
              Include background grids in PDF
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={includePageNumbers} onChange={(e) => setIncludePageNumbers(e.target.checked)} className="accent-blue-600" />
              Include page numbers in PDF
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} className="accent-blue-600" />
              Include Teacher Notes in PDF
            </label>
          </div>
        </div>

        {/* Download buttons */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={runPng}
            className="cb-btn-solid-accent flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
          >
            <Image className="h-4 w-4" />
            Save PNG
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={runSvg}
            className="cb-btn flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            <Image className="h-4 w-4" />
            Save SVG
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={runPdf}
            className="cb-btn flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
            Save PDF ({doc.pages.length})
          </button>
        </div>

        {/* Backup / Restore section */}
        <div className="grid grid-cols-2 gap-2 border-t pt-3" style={{ borderColor: 'var(--cb-border)' }}>
          <button
            type="button"
            onClick={() => {
              downloadBoardFile(doc);
              onNotify('Backup file saved');
            }}
            className="cb-btn flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold"
            style={{ borderColor: 'var(--cb-border)' }}
          >
            <FileDown className="h-4 w-4" />
            Save Backup File
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="cb-btn flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold"
            style={{ borderColor: 'var(--cb-border)' }}
          >
            <FolderOpen className="h-4 w-4" />
            Open Backup File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".classboard,.cb"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) openBackup(f);
            }}
          />
        </div>
      </div>
    </div>
  );
};
