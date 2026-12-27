import React, { useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { X } from 'lucide-react';
import { MATH_SYMBOL_GROUPS, SAMPLE_EQUATIONS } from '../../constants/mathSymbols';
import { INK_SWATCHES, resolveBoardColor } from '../../constants/palette';
import type { ThemeMode } from '../../types/board';

interface EquationModalProps {
  open: boolean;
  initialLatex?: string;
  initialColor?: string;
  initialSize?: number;
  isEditing?: boolean;
  theme: ThemeMode;
  onClose: () => void;
  onInsert: (latex: string, color: string, fontSize: number, width: number, height: number) => void;
}

export const EquationModal: React.FC<EquationModalProps> = ({
  open,
  initialLatex = 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
  initialColor = 'auto',
  initialSize = 30,
  isEditing = false,
  theme,
  onClose,
  onInsert,
}) => {
  const [latex, setLatex] = useState(initialLatex);
  const [color, setColor] = useState(initialColor);
  const [fontSize, setFontSize] = useState(initialSize);
  const [activeGroup, setActiveGroup] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setLatex(initialLatex);
      setColor(initialColor);
      setFontSize(initialSize);
    }
  }, [open, initialLatex, initialColor, initialSize]);

  const previewHtml = useMemo(() => {
    if (!latex.trim()) return '';
    try {
      return katex.renderToString(latex, {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex]);

  if (!open) return null;

  const insertSnippet = (snippet: string) => {
    const el = inputRef.current;
    if (!el) {
      setLatex((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? latex.length;
    const end = el.selectionEnd ?? latex.length;
    const next = latex.slice(0, start) + snippet + latex.slice(end);
    setLatex(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleConfirm = () => {
    const cleaned = latex.trim();
    if (!cleaned) return;
    // Measure natural rendered formula size so bounding box hugs the equation neatly
    let w = Math.max(160, Math.min(720, cleaned.length * (fontSize * 0.48) + 60));
    let h = Math.max(64, fontSize * 2.5);
    const previewEl = previewRef.current?.querySelector('.katex') as HTMLElement | null;
    if (previewEl) {
      const rect = previewEl.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        w = Math.ceil(rect.width + 32);
        h = Math.ceil(rect.height + 24);
      }
    }
    onInsert(cleaned, color, fontSize, w, h);
    onClose();
  };

  const displayColor = resolveBoardColor(color, theme);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-2xl flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">
              {isEditing ? 'Edit Math Formula' : 'Add Math Formula'}
            </h2>
            <p className="text-xs opacity-65">Tap symbols below or type directly to build your formula</p>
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

        {/* Live KaTeX Preview */}
        <div
          className="flex min-h-[112px] items-center justify-center overflow-x-auto rounded-2xl border px-6 py-4"
          style={{
            background: theme === 'light' ? '#f8fafc' : theme === 'dark' ? '#0f172a' : '#163026',
            borderColor: 'var(--cb-border)',
            color: displayColor,
            fontSize: `${fontSize}px`,
          }}
        >
          <div
            ref={previewRef}
            className="cb-katex"
            dangerouslySetInnerHTML={{
              __html: previewHtml || '<span style="opacity:0.4;font-size:16px">Preview appears here</span>',
            }}
          />
        </div>

        {/* Formula input */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold opacity-75">Formula text</label>
            <div className="flex flex-wrap gap-1">
              {SAMPLE_EQUATIONS.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setLatex(ex.latex)}
                  className="cb-btn rounded-lg border px-2 py-0.5 text-[11px] font-medium"
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            ref={inputRef}
            rows={2}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleConfirm();
              }
            }}
            placeholder="Example: \frac{a}{b} + \sqrt{x}"
            className="w-full rounded-xl border bg-transparent px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500/40"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          />
        </div>

        {/* Quick-Symbol Pad */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            {MATH_SYMBOL_GROUPS.map((g, i) => (
              <button
                key={g.name}
                type="button"
                onClick={() => setActiveGroup(i)}
                className={`cb-btn rounded-xl px-2.5 py-1 text-xs font-semibold ${
                  activeGroup === i ? 'cb-btn-active' : ''
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
            {MATH_SYMBOL_GROUPS[activeGroup].items.map((sym) => (
              <button
                key={sym.title}
                type="button"
                onClick={() => insertSnippet(sym.insert)}
                title={sym.title}
                className="cb-btn flex h-9 items-center justify-center rounded-xl border text-xs font-semibold"
                style={{ borderColor: 'var(--cb-border)' }}
              >
                {sym.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color & Size */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: 'var(--cb-border)' }}>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {INK_SWATCHES.slice(0, 7).map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setColor(sw.value)}
                  className={`h-6 w-6 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                    color === sw.value ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                  }`}
                  style={{ background: sw.preview[theme] }}
                  title={sw.label}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 pl-2">
              <span className="text-xs font-semibold opacity-70">Size</span>
              <input
                type="range"
                min={18}
                max={64}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="cb-slider w-24"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cb-btn rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {isEditing ? 'Save Formula' : 'Place on Board'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
