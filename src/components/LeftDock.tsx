import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Diamond,
  Eraser,
  Feather,
  FileUp,
  Hand,
  Hexagon,
  Highlighter,
  ImagePlus,
  Lasso,
  LayoutTemplate,
  Link2,
  MessageSquare,
  Mic,
  Minus,
  MousePointer2,
  PenTool,
  Pencil,
  PlusSquare,
  Shapes,
  Sparkles,
  Square,
  Star,
  Sticker,
  StickyNote,
  Triangle,
  Type,
  Sigma,
  BoxSelect,
} from 'lucide-react';
import type { EraserMode, LaserMode, SelectMode, ShapeKind, ToolId } from '../types/board';

interface LeftDockProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  activeShapeKind: ShapeKind;
  onSelectShapeKind: (kind: ShapeKind) => void;
  eraserMode: EraserMode;
  onSelectEraserMode: (mode: EraserMode) => void;
  laserMode?: LaserMode;
  onSelectLaserMode?: (mode: LaserMode) => void;
  laserFadeSec?: 2 | 3 | 5;
  onSelectLaserFadeSec?: (sec: 2 | 3 | 5) => void;
  selectMode: SelectMode;
  onSelectSelectMode: (mode: SelectMode) => void;
  smartInk: boolean;
  onToggleSmartInk: () => void;
  slidePanelOffset: boolean;
  onOpenInsert?: (kind: 'templates' | 'stickers' | 'pdf' | 'image' | 'embed' | 'audio') => void;
}

const SHAPE_ITEMS: { kind: ShapeKind; label: string; icon: React.ReactNode }[] = [
  { kind: 'rect', label: 'Rectangle (R)', icon: <Square className="h-4 w-4" /> },
  { kind: 'roundRect', label: 'Rounded Box', icon: <span className="h-4 w-4 rounded border-2 border-current" /> },
  { kind: 'ellipse', label: 'Circle / Ellipse (O)', icon: <Circle className="h-4 w-4" /> },
  { kind: 'triangle', label: 'Triangle', icon: <Triangle className="h-4 w-4" /> },
  { kind: 'diamond', label: 'Diamond', icon: <Diamond className="h-4 w-4" /> },
  { kind: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { kind: 'hexagon', label: 'Hexagon', icon: <Hexagon className="h-4 w-4" /> },
  { kind: 'callout', label: 'Speech Bubble', icon: <MessageSquare className="h-4 w-4" /> },
];

type OpenFlyout = 'select' | 'ink' | 'eraser' | 'laser' | 'shape' | 'connector' | 'insert' | null;

export const LeftDock: React.FC<LeftDockProps> = ({
  activeTool,
  onSelectTool,
  activeShapeKind,
  onSelectShapeKind,
  eraserMode,
  onSelectEraserMode,
  laserMode = 'dot',
  onSelectLaserMode,
  laserFadeSec = 3,
  onSelectLaserFadeSec,
  selectMode,
  onSelectSelectMode,
  smartInk,
  onToggleSmartInk,
  slidePanelOffset,
  onOpenInsert,
}) => {
  const [flyout, setFlyout] = useState<OpenFlyout>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) setFlyout(null);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const isInkActive =
    activeTool === 'pen' ||
    activeTool === 'calligraphy' ||
    activeTool === 'pencil' ||
    activeTool === 'highlighter';
  const isConnectorActive = activeTool === 'line' || activeTool === 'arrow';

  const activeInkIcon =
    activeTool === 'calligraphy' ? (
      <Feather className="h-4 w-4" />
    ) : activeTool === 'pencil' ? (
      <Pencil className="h-4 w-4" />
    ) : activeTool === 'highlighter' ? (
      <Highlighter className="h-4 w-4" />
    ) : (
      <PenTool className="h-4 w-4" />
    );

  const activeShapeMeta = SHAPE_ITEMS.find((s) => s.kind === activeShapeKind) || SHAPE_ITEMS[0];

  return (
    <aside
      ref={dockRef}
      className="cb-print-hide fixed top-1/2 z-20 -translate-y-1/2 transition-all duration-200"
      style={{ left: slidePanelOffset ? '248px' : '12px' }}
    >
      <div className="cb-panel flex flex-col items-center gap-1 rounded-2xl p-1.5">
        {/* Select (Box / Lasso) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (activeTool === 'select') setFlyout((f) => (f === 'select' ? null : 'select'));
              else {
                onSelectTool('select');
                setFlyout(null);
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              activeTool === 'select' ? 'cb-btn-active' : ''
            }`}
            title="Select & Move (V) — click again for Lasso"
            aria-label="Select"
          >
            {selectMode === 'lasso' ? <Lasso className="h-4 w-4" /> : <MousePointer2 className="h-4 w-4" />}
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'select' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 flex w-44 flex-col gap-0.5 rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectSelectMode('box');
                  onSelectTool('select');
                  setFlyout(null);
                }}
                className={`cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                  selectMode === 'box' ? 'cb-btn-active' : ''
                }`}
              >
                <BoxSelect className="h-4 w-4" />
                Box Select
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectSelectMode('lasso');
                  onSelectTool('select');
                  setFlyout(null);
                }}
                className={`cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                  selectMode === 'lasso' ? 'cb-btn-active' : ''
                }`}
              >
                <Lasso className="h-4 w-4" />
                Lasso Select
              </button>
            </div>
          )}
        </div>

        {/* Hand / Pan */}
        <button
          type="button"
          onClick={() => {
            onSelectTool('hand');
            setFlyout(null);
          }}
          className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
            activeTool === 'hand' ? 'cb-btn-active' : ''
          }`}
          title="Move board (Hold Space)"
          aria-label="Pan board"
        >
          <Hand className="h-4 w-4" />
        </button>

        <div className="my-0.5 h-px w-6" style={{ background: 'var(--cb-border)' }} />

        {/* Ink brushes flyout */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (isInkActive) setFlyout((f) => (f === 'ink' ? null : 'ink'));
              else {
                onSelectTool('pen');
                setFlyout('ink');
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              isInkActive ? 'cb-btn-active' : ''
            }`}
            title="Pens & Highlighter (P / H)"
            aria-label="Drawing pens"
          >
            {activeInkIcon}
            {smartInk && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400 ring-1 ring-white" />
            )}
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'ink' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 flex w-48 flex-col gap-0.5 rounded-2xl p-1.5">
              {(
                [
                  { id: 'pen', label: 'Smooth Pen', key: 'P', icon: <PenTool className="h-4 w-4" /> },
                  { id: 'calligraphy', label: 'Fountain Pen', key: '', icon: <Feather className="h-4 w-4" /> },
                  { id: 'pencil', label: 'Sketch Pencil', key: '', icon: <Pencil className="h-4 w-4" /> },
                  { id: 'highlighter', label: 'Highlighter', key: 'H', icon: <Highlighter className="h-4 w-4" /> },
                ] as { id: ToolId; label: string; key: string; icon: React.ReactNode }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTool(item.id);
                    setFlyout(null);
                  }}
                  className={`cb-btn flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold ${
                    activeTool === item.id ? 'cb-btn-active' : ''
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.key && <span className="text-[10px] opacity-55">{item.key}</span>}
                </button>
              ))}
              <div className="my-1 h-px" style={{ background: 'var(--cb-border)' }} />
              <button
                type="button"
                onClick={onToggleSmartInk}
                className={`cb-btn flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold ${
                  smartInk ? 'cb-btn-active' : ''
                }`}
                title="Automatically turn rough drawings into crisp shapes"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5" />
                  Smart Shapes
                </span>
                <span className="text-[10px] font-bold">{smartInk ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Eraser */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (activeTool === 'eraser') setFlyout((f) => (f === 'eraser' ? null : 'eraser'));
              else {
                onSelectTool('eraser');
                setFlyout('eraser');
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              activeTool === 'eraser' ? 'cb-btn-active' : ''
            }`}
            title="Eraser (E)"
            aria-label="Eraser"
          >
            <Eraser className="h-4 w-4" />
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'eraser' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 flex w-48 flex-col gap-0.5 rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectEraserMode('stroke');
                  onSelectTool('eraser');
                  setFlyout(null);
                }}
                className={`cb-btn flex flex-col rounded-xl px-2.5 py-2 text-left ${
                  eraserMode === 'stroke' ? 'cb-btn-active' : ''
                }`}
              >
                <span className="text-xs font-semibold">Stroke Eraser</span>
                <span className="text-[10px] opacity-65">Removes touched line</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectEraserMode('area');
                  onSelectTool('eraser');
                  setFlyout(null);
                }}
                className={`cb-btn flex flex-col rounded-xl px-2.5 py-2 text-left ${
                  eraserMode === 'area' ? 'cb-btn-active' : ''
                }`}
              >
                <span className="text-xs font-semibold">Area Eraser</span>
                <span className="text-[10px] opacity-65">Erases only the spot brushed</span>
              </button>
            </div>
          )}
        </div>

        {/* Laser Pointer & Disappearing Glowing Ink Pen */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (activeTool === 'laser') setFlyout((f) => (f === 'laser' ? null : 'laser'));
              else {
                onSelectTool('laser');
                setFlyout('laser');
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              activeTool === 'laser' ? 'cb-btn-active' : ''
            }`}
            title="Laser Pointer & Disappearing Ink (L)"
            aria-label="Laser pointer"
          >
            <span className="relative flex h-4 w-4 items-center justify-center">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  laserMode === 'ink'
                    ? 'bg-cyan-400 shadow-[0_0_9px_#22d3ee]'
                    : 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                }`}
              />
              <span
                className={`absolute inset-0 rounded-full border ${
                  laserMode === 'ink' ? 'border-cyan-400/70' : 'border-rose-500/50'
                }`}
              />
            </span>
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'laser' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 flex w-52 flex-col gap-1 rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectLaserMode?.('dot');
                  onSelectTool('laser');
                  setFlyout(null);
                }}
                className={`cb-btn flex flex-col rounded-xl px-2.5 py-2 text-left ${
                  laserMode === 'dot' ? 'cb-btn-active' : ''
                }`}
              >
                <span className="text-xs font-semibold">Laser Dot</span>
                <span className="text-[10px] opacity-65">Quick glowing trail (~1s fade)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectLaserMode?.('ink');
                  onSelectTool('laser');
                }}
                className={`cb-btn flex flex-col rounded-xl px-2.5 py-2 text-left ${
                  laserMode === 'ink' ? 'cb-btn-active' : ''
                }`}
              >
                <span className="text-xs font-semibold">Disappearing Ink Pen</span>
                <span className="text-[10px] opacity-65">Glows, holds &amp; fades away</span>
              </button>
              {laserMode === 'ink' && onSelectLaserFadeSec && (
                <div className="flex items-center justify-between gap-1 px-2 pt-1">
                  <span className="text-[10px] font-semibold opacity-65">Stay visible:</span>
                  <div className="flex gap-1">
                    {([2, 3, 5] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onSelectLaserFadeSec(sec)}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          laserFadeSec === sec ? 'cb-btn-solid-accent' : 'bg-black/5 hover:bg-black/10'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="my-0.5 h-px w-6" style={{ background: 'var(--cb-border)' }} />

        {/* Shapes */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (activeTool === 'shape') setFlyout((f) => (f === 'shape' ? null : 'shape'));
              else {
                onSelectTool('shape');
                setFlyout('shape');
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              activeTool === 'shape' ? 'cb-btn-active' : ''
            }`}
            title="Shapes (R Rect, O Circle)"
            aria-label="Shapes"
          >
            {activeTool === 'shape' ? activeShapeMeta.icon : <Shapes className="h-4 w-4" />}
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'shape' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 grid w-48 grid-cols-4 gap-1 rounded-2xl p-2">
              {SHAPE_ITEMS.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => {
                    onSelectShapeKind(item.kind);
                    onSelectTool('shape');
                    setFlyout(null);
                  }}
                  className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
                    activeTool === 'shape' && activeShapeKind === item.kind ? 'cb-btn-active' : ''
                  }`}
                  title={item.label}
                >
                  {item.icon}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Connector (Arrow / Line) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (isConnectorActive) setFlyout((f) => (f === 'connector' ? null : 'connector'));
              else {
                onSelectTool('arrow');
                setFlyout('connector');
              }
            }}
            className={`cb-btn relative flex h-10 w-10 items-center justify-center rounded-xl ${
              isConnectorActive ? 'cb-btn-active' : ''
            }`}
            title="Lines & Smart Arrows (A)"
            aria-label="Lines and arrows"
          >
            {activeTool === 'line' ? <Minus className="h-4 w-4 -rotate-45" /> : <ArrowRight className="h-4 w-4" />}
            <span className="absolute bottom-1 right-1 h-1 w-1 rounded-full opacity-50" style={{ background: 'currentColor' }} />
          </button>
          {flyout === 'connector' && (
            <div className="cb-panel cb-animate-pop absolute left-12 top-0 z-40 flex w-44 flex-col gap-0.5 rounded-2xl p-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectTool('arrow');
                  setFlyout(null);
                }}
                className={`cb-btn flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold ${
                  activeTool === 'arrow' ? 'cb-btn-active' : ''
                }`}
              >
                <span className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4" />
                  Arrow
                </span>
                <span className="text-[10px] opacity-55">A</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTool('line');
                  setFlyout(null);
                }}
                className={`cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                  activeTool === 'line' ? 'cb-btn-active' : ''
                }`}
              >
                <Minus className="h-4 w-4 -rotate-45" />
                Straight Line
              </button>
            </div>
          )}
        </div>

        {/* Text Box */}
        <button
          type="button"
          onClick={() => {
            onSelectTool('text');
            setFlyout(null);
          }}
          className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
            activeTool === 'text' ? 'cb-btn-active' : ''
          }`}
          title="Text Box (T)"
          aria-label="Text box"
        >
          <Type className="h-4 w-4" />
        </button>

        {/* Sticky Note */}
        <button
          type="button"
          onClick={() => {
            onSelectTool('sticky');
            setFlyout(null);
          }}
          className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
            activeTool === 'sticky' ? 'cb-btn-active' : ''
          }`}
          title="Sticky Note (S)"
          aria-label="Sticky note"
        >
          <StickyNote className="h-4 w-4" />
        </button>

        {/* Math Equation */}
        <button
          type="button"
          onClick={() => {
            onSelectTool('equation');
            setFlyout(null);
          }}
          className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
            activeTool === 'equation' ? 'cb-btn-active' : ''
          }`}
          title="Math Formula (M)"
          aria-label="Math equation"
        >
          <Sigma className="h-4 w-4" />
        </button>

        {/* Rich Media / Templates / PDF Insert Flyout */}
        {onOpenInsert && (
          <>
            <div className="my-0.5 h-px w-6" style={{ background: 'var(--cb-border)' }} />
            <div className="relative">
              <button
                type="button"
                onClick={() => setFlyout((f) => (f === 'insert' ? null : 'insert'))}
                className={`cb-btn flex h-10 w-10 items-center justify-center rounded-xl ${
                  flyout === 'insert' ? 'cb-btn-active' : ''
                }`}
                title="Insert PDF, picture, sticker, video, voice note or template"
                aria-label="Insert media and templates"
              >
                <PlusSquare className="h-4 w-4" />
              </button>
              {flyout === 'insert' && (
                <div className="cb-panel cb-animate-pop absolute bottom-0 left-12 z-40 flex w-52 flex-col gap-0.5 rounded-2xl p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('templates');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <LayoutTemplate className="h-4 w-4 text-blue-500" />
                    Templates
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('stickers');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <Sticker className="h-4 w-4 text-violet-500" />
                    Stickers &amp; Diagrams
                  </button>
                  <div className="my-1 h-px" style={{ background: 'var(--cb-border)' }} />
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('pdf');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <FileUp className="h-4 w-4 text-rose-500" />
                    Import PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('image');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <ImagePlus className="h-4 w-4 text-emerald-500" />
                    Add Picture
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('embed');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <Link2 className="h-4 w-4 text-sky-500" />
                    Video / Link Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInsert('audio');
                      setFlyout(null);
                    }}
                    className="cb-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
                  >
                    <Mic className="h-4 w-4 text-amber-500" />
                    Voice Note Pin
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
