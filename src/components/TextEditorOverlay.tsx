import React, { useEffect, useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Italic,
  List,
  ListOrdered,
  Minus,
  Plus,
  Strikethrough,
  Underline,
} from 'lucide-react';
import type {
  BoardElement,
  Camera,
  FontFamily,
  ShapeElement,
  StickyElement,
  TextAlign,
  TextElement,
  ThemeMode,
} from '../types/board';
import {
  FONT_LABELS,
  FONT_STACKS,
  INK_SWATCHES,
  getStickyInk,
  resolveBoardColor,
} from '../constants/palette';
import { computeAutoFitFontSize, measureRichTextHeight } from '../canvas/richText';

interface TextEditorOverlayProps {
  element: TextElement | StickyElement | ShapeElement;
  camera: Camera;
  viewport: { w: number; h: number };
  theme: ThemeMode;
  onPatch: (patch: Partial<BoardElement>, transient?: boolean) => void;
  onCommit: (html: string, measuredHeight?: number) => void;
  onCancel: () => void;
}

const FONT_OPTIONS: FontFamily[] = ['sans', 'serif', 'hand', 'mono'];

export const TextEditorOverlay: React.FC<TextEditorOverlayProps> = ({
  element,
  camera,
  viewport,
  theme,
  onPatch,
  onCommit,
  onCancel,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const committedRef = useRef(false);
  const measureCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = element.textHtml || '';
    el.focus();
    // Place caret at end for effortless editing
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, [element.id]);

  const finishEdit = () => {
    if (committedRef.current) return;
    committedRef.current = true;
    const html = editorRef.current?.innerHTML ?? element.textHtml ?? '';

    if (element.type === 'text') {
      if (!measureCtxRef.current) {
        measureCtxRef.current = document.createElement('canvas').getContext('2d');
      }
      const ctx = measureCtxRef.current;
      const measured = ctx
        ? measureRichTextHeight(
            ctx,
            html,
            Math.max(20, element.width - 8),
            element.fontSize,
            element.fontFamily,
            element.bold,
            element.italic
          ) + 12
        : element.height;
      onCommit(html, Math.max(element.fontSize * 1.45 + 10, measured));
    } else {
      onCommit(html);
    }
  };

  const exec = (cmd: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    try {
      document.execCommand(cmd, false, value);
    } catch {
      // Graceful no-op in unsupported environments
    }
    onPatch({ textHtml: editor.innerHTML }, true);
  };

  const cx = viewport.w / 2 + camera.x + (element.x + element.width / 2) * camera.zoom;
  const cy = viewport.h / 2 + camera.y + (element.y + element.height / 2) * camera.zoom;

  const isSticky = element.type === 'sticky';
  const isShape = element.type === 'shape';
  const fontFamily: FontFamily = element.fontFamily || 'sans';
  const textAlign: TextAlign = element.textAlign || (isShape ? 'center' : 'left');

  let baseFontSize = 20;
  let textColor = '#1e293b';
  if (element.type === 'text') {
    baseFontSize = element.fontSize;
    textColor = resolveBoardColor(element.color, theme);
  } else if (isSticky) {
    if (!measureCtxRef.current && typeof document !== 'undefined') {
      measureCtxRef.current = document.createElement('canvas').getContext('2d');
    }
    const ctx = measureCtxRef.current;
    baseFontSize = ctx
      ? computeAutoFitFontSize(
          ctx,
          element.textHtml || '',
          Math.max(24, element.width - 32),
          Math.max(24, element.height - 40),
          fontFamily
        )
      : 20;
    textColor = element.textColor || getStickyInk(element.color);
  } else {
    baseFontSize = element.fontSize || 18;
    textColor =
      element.fillColor && element.fillColor !== 'transparent'
        ? element.textColor || '#1e293b'
        : resolveBoardColor(element.textColor || element.strokeColor, theme);
  }

  const toolbarTop = Math.max(68, Math.min(viewport.h - 140, cy - (element.height * camera.zoom) / 2 - 58));
  const toolbarLeft = Math.max(76, Math.min(viewport.w - 300, cx));

  const paddingStyle: React.CSSProperties = isSticky
    ? { padding: '22px 16px 18px 16px' }
    : isShape
      ? {
          padding: `${Math.max(8, element.height * 0.12)}px ${Math.max(10, element.width * 0.12)}px ${
            element.shapeKind === 'callout' ? Math.max(10, element.height * 0.28) : Math.max(8, element.height * 0.12)
          }px`,
        }
      : { padding: '4px' };

  return (
    <div
      className="fixed inset-0 z-30"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) finishEdit();
      }}
    >
      {/* Floating Rich Text Formatting Strip */}
      <div
        className="cb-panel cb-animate-pop fixed z-40 flex flex-wrap items-center gap-1 rounded-xl px-2 py-1.5"
        style={{
          top: `${toolbarTop}px`,
          left: `${toolbarLeft}px`,
          transform: 'translateX(-50%)',
          maxWidth: 'min(92vw, 600px)',
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.preventDefault()}
      >
        {/* Font family */}
        <select
          value={fontFamily}
          onChange={(e) => onPatch({ fontFamily: e.target.value as FontFamily }, true)}
          className="h-7 rounded-lg border border-transparent bg-transparent px-1.5 text-xs font-medium outline-none hover:bg-black/5 dark:hover:bg-white/10"
          style={{ color: 'var(--cb-text)' }}
          aria-label="Font style"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f} value={f} style={{ color: '#0f172a', background: '#fff' }}>
              {FONT_LABELS[f]}
            </option>
          ))}
        </select>

        {/* Font size for text boxes and shape labels */}
        {!isSticky && (
          <div className="flex items-center gap-0.5 border-l border-r px-1" style={{ borderColor: 'var(--cb-border)' }}>
            <button
              type="button"
              onClick={() =>
                onPatch({ fontSize: Math.max(10, baseFontSize - 2) }, true)
              }
              className="cb-btn flex h-7 w-6 items-center justify-center rounded-md"
              title="Smaller text"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-7 text-center text-xs font-semibold tabular-nums">
              {baseFontSize}
            </span>
            <button
              type="button"
              onClick={() =>
                onPatch({ fontSize: Math.min(96, baseFontSize + 2) }, true)
              }
              className="cb-btn flex h-7 w-6 items-center justify-center rounded-md"
              title="Larger text"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => exec('bold')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('underline')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Underline"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('strikeThrough')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Strikethrough"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px" style={{ background: 'var(--cb-border)' }} />

        <button
          type="button"
          onClick={() => onPatch({ textAlign: 'left' }, true)}
          className={`cb-btn flex h-7 w-7 items-center justify-center rounded-lg ${textAlign === 'left' ? 'cb-btn-active' : ''}`}
          title="Align left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPatch({ textAlign: 'center' }, true)}
          className={`cb-btn flex h-7 w-7 items-center justify-center rounded-lg ${textAlign === 'center' ? 'cb-btn-active' : ''}`}
          title="Align center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onPatch({ textAlign: 'right' }, true)}
          className={`cb-btn flex h-7 w-7 items-center justify-center rounded-lg ${textAlign === 'right' ? 'cb-btn-active' : ''}`}
          title="Align right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px" style={{ background: 'var(--cb-border)' }} />

        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Bullet list"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertOrderedList')}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg"
          title="Numbered list"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 h-4 w-px" style={{ background: 'var(--cb-border)' }} />

        {/* Quick text color dots */}
        <div className="flex items-center gap-1 px-0.5">
          {INK_SWATCHES.slice(0, 6).map((sw) => (
            <button
              key={sw.id}
              type="button"
              onClick={() => {
                const sel = window.getSelection();
                const col = resolveBoardColor(sw.value, theme);
                if (sel && !sel.isCollapsed) {
                  exec('foreColor', col);
                } else if (element.type === 'text') {
                  onPatch({ color: sw.value }, true);
                } else {
                  onPatch({ textColor: sw.value === 'auto' ? undefined : col }, true);
                }
              }}
              className="h-4 w-4 rounded-full border border-black/15 transition-transform hover:scale-110"
              style={{ background: sw.preview[theme] }}
              title={sw.label}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={finishEdit}
          className="cb-btn-solid-accent ml-1 flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-semibold"
          title="Done editing"
        >
          <Check className="h-3.5 w-3.5" />
          Done
        </button>
      </div>

      {/* Camera-aligned inline editable surface */}
      <div
        className="absolute"
        style={{
          left: `${cx}px`,
          top: `${cy}px`,
          width: `${element.width}px`,
          minHeight: `${element.height}px`,
          transform: `translate(-50%, -50%) scale(${camera.zoom}) rotate(${element.rotation}rad)`,
          transformOrigin: 'center center',
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          className={`cb-richtext-editor w-full select-text break-words ${
            element.type === 'text' ? 'rounded-md ring-2 ring-blue-500/60' : ''
          }`}
          style={{
            minHeight: `${element.height}px`,
            fontFamily: FONT_STACKS[fontFamily],
            fontSize: `${baseFontSize}px`,
            lineHeight: fontFamily === 'hand' ? 1.22 : 1.38,
            color: textColor,
            textAlign,
            display: isSticky || isShape ? 'flex' : 'block',
            flexDirection: 'column',
            justifyContent: isSticky || isShape ? 'center' : 'flex-start',
            ...paddingStyle,
          }}
          onInput={(e) => {
            onPatch({ textHtml: (e.currentTarget as HTMLDivElement).innerHTML }, true);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              e.preventDefault();
              if (element.textHtml === '' && !editorRef.current?.innerText.trim()) {
                onCancel();
              } else {
                finishEdit();
              }
            } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              finishEdit();
            }
          }}
        />
      </div>
    </div>
  );
};
