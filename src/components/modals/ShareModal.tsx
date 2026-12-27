import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, FileDown, FolderOpen, PlusCircle, Printer, Trash2, X } from 'lucide-react';
import type { BoardDocument } from '../../types/board';
import { buildShareLink, downloadBoardFile, parseBoardFile } from '../../store/persistence';

interface ShareModalProps {
  open: boolean;
  doc: BoardDocument;
  onClose: () => void;
  onImportDoc: (doc: BoardDocument) => void;
  onNewBoard: () => void;
  onClearPage: () => void;
  onPrintAll: () => void;
  onNotify: (msg: string) => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  doc,
  onClose,
  onImportDoc,
  onNewBoard,
  onClearPage,
  onPrintAll,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const shareResult = useMemo(() => (open ? buildShareLink(doc) : { url: null, tooLarge: false }), [open, doc]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareResult.url) return;
    try {
      await navigator.clipboard.writeText(shareResult.url);
      setCopied(true);
      onNotify('Share link copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Select the link below and copy it');
    }
  };

  const handleFileOpen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const loaded = await parseBoardFile(file);
      onImportDoc(loaded);
      onNotify('Lesson board opened');
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not open that file');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-md flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Share & Save Lesson</h2>
            <p className="text-xs opacity-65">Your board stays auto-saved on this device</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shareable link */}
        <div className="flex flex-col gap-2 rounded-2xl border p-3.5" style={{ borderColor: 'var(--cb-border)' }}>
          <div className="text-xs font-bold">Send a Copy Link</div>
          {shareResult.url ? (
            <>
              <p className="text-[11px] opacity-70">
                Anyone with this link opens a ready-to-view copy of your current lesson.
              </p>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={shareResult.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border bg-transparent px-2.5 py-1.5 text-xs outline-none"
                  style={{ borderColor: 'var(--cb-border-strong)' }}
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="cb-btn-solid-accent flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </>
          ) : (
            <p className="text-[11px] opacity-75">
              This lesson has lots of drawings or pictures, so it is best shared as a lesson file below.
            </p>
          )}
        </div>

        {/* Save / Open file actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadBoardFile(doc);
              onNotify('Lesson file saved');
            }}
            className="cb-btn flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold"
            style={{ borderColor: 'var(--cb-border)' }}
          >
            <FileDown className="h-5 w-5 opacity-80" />
            Save Board File
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cb-btn flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold"
            style={{ borderColor: 'var(--cb-border)' }}
          >
            <FolderOpen className="h-5 w-5 opacity-80" />
            Open Board File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".classboard,.cb"
            className="sr-only"
            onChange={handleFileOpen}
          />
        </div>

        {/* Quick board helpers */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--cb-border)' }}>
          <button
            type="button"
            onClick={() => {
              onPrintAll();
              onClose();
            }}
            className="cb-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Slides
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onClearPage();
                onClose();
              }}
              className="cb-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Slide
            </button>
            <button
              type="button"
              onClick={() => {
                onNewBoard();
                onClose();
              }}
              className="cb-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
