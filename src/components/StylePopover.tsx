import React, { useState } from 'react';
import { Palette, Sparkles } from 'lucide-react';
import type {
  ArrowRouting,
  BoardElement,
  LaserMode,
  LineStyle,
  ThemeMode,
  ToolId,
  ToolStyle,
} from '../types/board';
import {
  FILL_SWATCHES,
  HIGHLIGHTER_SWATCHES,
  INK_SWATCHES,
  LASER_COLORS,
  STICKY_COLORS,
} from '../constants/palette';

interface StylePopoverProps {
  activeTool: ToolId;
  toolStyle: ToolStyle;
  onUpdateStyle: (patch: Partial<ToolStyle>) => void;
  selectedElements: BoardElement[];
  theme: ThemeMode;
  laserMode?: LaserMode;
  onSelectLaserMode?: (mode: LaserMode) => void;
}

export const StylePopover: React.FC<StylePopoverProps> = ({
  activeTool,
  toolStyle,
  onUpdateStyle,
  selectedElements,
  theme,
  laserMode = 'dot',
  onSelectLaserMode,
}) => {
  const [expanded, setExpanded] = useState(false);

  const isInk =
    activeTool === 'pen' ||
    activeTool === 'calligraphy' ||
    activeTool === 'pencil' ||
    activeTool === 'highlighter';
  const isEraser = activeTool === 'eraser';
  const isLaser = activeTool === 'laser';
  const isShapeTool = activeTool === 'shape';
  const isConnectorTool = activeTool === 'line' || activeTool === 'arrow';
  const isStickyTool = activeTool === 'sticky';

  const hasShapeSel = selectedElements.some((e) => e.type === 'shape');
  const hasConnectorSel = selectedElements.some((e) => e.type === 'connector');
  const hasStickySel = selectedElements.some((e) => e.type === 'sticky');
  const hasSelection = selectedElements.length > 0;

  if (!isInk && !isEraser && !isLaser && !isShapeTool && !isConnectorTool && !isStickyTool && !hasSelection) {
    return null;
  }

  // Eraser compact width control
  if (isEraser && !hasSelection) {
    return (
      <div className="cb-print-hide cb-panel cb-animate-pop fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-2">
        <span className="text-xs font-semibold opacity-75">Eraser Size</span>
        <input
          type="range"
          min={8}
          max={64}
          value={toolStyle.eraserWidth}
          onChange={(e) => onUpdateStyle({ eraserWidth: Number(e.target.value) })}
          className="cb-slider w-28"
        />
        <span className="w-8 text-right text-xs font-semibold tabular-nums">{toolStyle.eraserWidth}</span>
      </div>
    );
  }

  // Laser & Disappearing Ink selector
  if (isLaser && !hasSelection) {
    return (
      <div className="cb-print-hide cb-panel cb-animate-pop fixed inset-x-0 bottom-[60px] z-20 mx-auto flex w-fit flex-wrap items-center justify-center gap-2 rounded-2xl px-3 py-2 lg:bottom-3">
        {onSelectLaserMode && (
          <div className="flex items-center gap-0.5 rounded-xl p-0.5" style={{ background: 'var(--cb-surface-muted)' }}>
            <button
              type="button"
              onClick={() => onSelectLaserMode('dot')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${laserMode === 'dot' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
            >
              Dot
            </button>
            <button
              type="button"
              onClick={() => onSelectLaserMode('ink')}
              className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${laserMode === 'ink' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
            >
              Glow Ink
            </button>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          {LASER_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => onUpdateStyle({ laserColor: c.value })}
              className={`h-6 w-6 rounded-full transition-transform hover:scale-110 ${
                toolStyle.laserColor === c.value ? 'ring-2 ring-offset-2 ring-blue-500' : ''
              }`}
              style={{ background: c.value, boxShadow: `0 0 8px ${c.value}90` }}
              title={c.label}
            />
          ))}
        </div>
        {laserMode === 'ink' && (
          <div className="flex items-center gap-1 border-l pl-2" style={{ borderColor: 'var(--cb-border)' }}>
            <span className="text-[11px] font-semibold opacity-65">Fade</span>
            {([2, 3, 5] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdateStyle({ laserFadeSec: sec })}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                  toolStyle.laserFadeSec === sec ? 'cb-btn-active' : 'opacity-70'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Sticky note quick palette
  if ((isStickyTool || (hasStickySel && selectedElements.length === 1)) && !isInk) {
    const activeColor =
      selectedElements.length === 1 && selectedElements[0].type === 'sticky'
        ? selectedElements[0].color
        : toolStyle.stickyColor;
    return (
      <div className="cb-print-hide cb-panel cb-animate-pop fixed top-[62px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl px-3 py-1.5">
        <span className="text-[11px] font-semibold opacity-65">Note</span>
        {STICKY_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => onUpdateStyle({ stickyColor: c.value })}
            className={`h-6 w-6 rounded-lg border border-black/15 transition-transform hover:scale-110 ${
              activeColor === c.value ? 'ring-2 ring-blue-500 ring-offset-1' : ''
            }`}
            style={{ background: c.value }}
            title={c.label}
          />
        ))}
      </div>
    );
  }

  const isHighlighter = activeTool === 'highlighter';
  const showFill = isShapeTool || hasShapeSel;
  const showRouting = isConnectorTool || hasConnectorSel;
  const currentWidth = isHighlighter ? toolStyle.highlighterWidth : toolStyle.strokeWidth;
  const swatches = isHighlighter ? HIGHLIGHTER_SWATCHES : INK_SWATCHES;

  return (
    <div className="cb-print-hide fixed left-1/2 top-[62px] z-20 flex -translate-x-1/2 flex-col items-center gap-1.5">
      {/* Compact quick bar */}
      <div className="cb-panel cb-animate-pop flex flex-wrap items-center justify-center gap-1.5 rounded-2xl px-2.5 py-1.5">
        {/* Color swatches */}
        <div className="flex items-center gap-1">
          {swatches.slice(0, isHighlighter ? 6 : 7).map((sw) => {
            const bg = 'preview' in sw && sw.preview ? (sw.preview as Record<ThemeMode, string>)[theme] : sw.value;
            const active = toolStyle.strokeColor === sw.value;
            return (
              <button
                key={sw.id}
                type="button"
                onClick={() => onUpdateStyle({ strokeColor: sw.value })}
                className={`h-6 w-6 rounded-full border border-black/15 transition-transform hover:scale-110 ${
                  active ? 'scale-105 ring-2 ring-blue-500 ring-offset-1' : ''
                }`}
                style={{ background: bg }}
                title={sw.label}
              />
            );
          })}
          {/* Custom color picker */}
          <label
            className="cb-btn flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-dashed"
            style={{ borderColor: 'var(--cb-border-strong)' }}
            title="Custom color"
          >
            <Palette className="h-3.5 w-3.5 opacity-75" />
            <input
              type="color"
              value={toolStyle.strokeColor === 'auto' ? '#2563eb' : toolStyle.strokeColor}
              onChange={(e) => onUpdateStyle({ strokeColor: e.target.value })}
              className="sr-only"
            />
          </label>
        </div>

        <div className="h-5 w-px" style={{ background: 'var(--cb-border)' }} />

        {/* Quick stroke width slider */}
        <div className="flex items-center gap-1.5 px-1">
          <span
            className="rounded-full"
            style={{
              width: `${Math.min(18, Math.max(4, currentWidth * 0.65))}px`,
              height: `${Math.min(18, Math.max(4, currentWidth * 0.65))}px`,
              background: 'var(--cb-text)',
            }}
          />
          <input
            type="range"
            min={isHighlighter ? 12 : 1}
            max={isHighlighter ? 52 : 32}
            value={currentWidth}
            onChange={(e) =>
              onUpdateStyle(
                isHighlighter
                  ? { highlighterWidth: Number(e.target.value) }
                  : { strokeWidth: Number(e.target.value) }
              )
            }
            className="cb-slider w-20"
            aria-label="Stroke width"
          />
        </div>

        {/* Connector routing quick toggles */}
        {showRouting && (
          <>
            <div className="h-5 w-px" style={{ background: 'var(--cb-border)' }} />
            <div className="flex items-center gap-0.5">
              {(['straight', 'curved', 'elbow'] as ArrowRouting[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onUpdateStyle({ arrowRouting: r })}
                  className={`cb-btn rounded-lg px-2 py-1 text-[11px] font-semibold capitalize ${
                    toolStyle.arrowRouting === r ? 'cb-btn-active' : ''
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Smart Ink quick toggle for pen tools */}
        {isInk && !isHighlighter && (
          <>
            <div className="h-5 w-px" style={{ background: 'var(--cb-border)' }} />
            <button
              type="button"
              onClick={() => onUpdateStyle({ smartInk: !toolStyle.smartInk })}
              className={`cb-btn flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold ${
                toolStyle.smartInk ? 'cb-btn-active' : ''
              }`}
              title="Turn rough drawings into clean shapes automatically"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Smart Shapes</span>
            </button>
          </>
        )}

        <div className="h-5 w-px" style={{ background: 'var(--cb-border)' }} />

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`cb-btn rounded-xl px-2 py-1 text-[11px] font-semibold ${
            expanded ? 'cb-btn-active' : ''
          }`}
        >
          More
        </button>
      </div>

      {/* Expandable detailed style popover */}
      {expanded && (
        <div className="cb-panel cb-animate-pop flex w-[310px] flex-col gap-3 rounded-2xl p-3.5">
          {/* Custom Hex Input */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold opacity-75">Color Code</span>
            <input
              type="text"
              value={toolStyle.strokeColor === 'auto' ? '' : toolStyle.strokeColor}
              placeholder="e.g. #2563eb"
              onChange={(e) => {
                const v = e.target.value.trim();
                if (/^#[0-9a-fA-F]{6}$/.test(v) || /^#[0-9a-fA-F]{3}$/.test(v)) {
                  onUpdateStyle({ strokeColor: v });
                }
              }}
              className="w-28 rounded-lg border bg-transparent px-2 py-1 text-xs font-mono outline-none"
              style={{ borderColor: 'var(--cb-border-strong)' }}
            />
          </div>

          {/* Opacity slider */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="opacity-75">Opacity</span>
              <span className="tabular-nums">{Math.round(toolStyle.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              value={Math.round(toolStyle.opacity * 100)}
              onChange={(e) => onUpdateStyle({ opacity: Number(e.target.value) / 100 })}
              className="cb-slider w-full"
            />
          </div>

          {/* Line style */}
          {!isHighlighter && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold opacity-75">Line Style</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['solid', 'dashed', 'dotted'] as LineStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStyle({ lineStyle: st })}
                    className={`cb-btn flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-semibold capitalize ${
                      toolStyle.lineStyle === st ? 'cb-btn-active' : ''
                    }`}
                    style={{ borderColor: 'var(--cb-border)' }}
                  >
                    <svg viewBox="0 0 40 6" className="h-2 w-10">
                      <line
                        x1="2"
                        y1="3"
                        x2="38"
                        y2="3"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={st === 'dashed' ? '7 5' : st === 'dotted' ? '1 5' : undefined}
                      />
                    </svg>
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shape fill */}
          {showFill && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold opacity-75">Shape Fill</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {FILL_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    onClick={() => onUpdateStyle({ fillColor: sw.value })}
                    className={`h-6 w-6 rounded-lg border transition-transform hover:scale-110 ${
                      toolStyle.fillColor === sw.value ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                    }`}
                    style={{
                      background:
                        sw.value === 'transparent'
                          ? 'repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(148,163,184,0.45) 3px, rgba(148,163,184,0.45) 6px)'
                          : sw.value,
                      borderColor: 'var(--cb-border-strong)',
                    }}
                    title={sw.label}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
