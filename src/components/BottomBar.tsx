import React, { useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
  ImagePlus,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type { BackgroundPattern, PageBackground } from '../types/board';
import { BACKGROUND_PATTERNS, BOARD_BG_SWATCHES } from '../constants/palette';
import { processBackgroundImage } from '../utils/exportUtils';

interface BottomBarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onSetZoom: (zoom: number) => void;
  onFitToScreen: () => void;
  minimapOpen: boolean;
  onToggleMinimap: () => void;
  background: PageBackground;
  onUpdateBackground: (patch: Partial<PageBackground>) => void;
  onNotify?: (msg: string) => void;
}

const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];

export const BottomBar: React.FC<BottomBarProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onSetZoom,
  onFitToScreen,
  minimapOpen,
  onToggleMinimap,
  background,
  onUpdateBackground,
  onNotify,
}) => {
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const [bgMenuOpen, setBgMenuOpen] = useState(false);
  const zoomRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (zoomRef.current && !zoomRef.current.contains(e.target as Node)) setZoomMenuOpen(false);
      if (bgRef.current && !bgRef.current.contains(e.target as Node)) setBgMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const dataUrl = await processBackgroundImage(file);
      onUpdateBackground({ imageUrl: dataUrl, imageOpacity: 0.9, imageFit: 'contain' });
      onNotify?.('Background picture added');
    } catch {
      onNotify?.('Could not open that picture');
    }
  };

  return (
    <div className="cb-print-hide fixed bottom-3 right-3 z-20 flex items-center gap-2">
      {/* Background & Minimap Panel */}
      <div className="cb-panel flex h-10 items-center gap-0.5 rounded-2xl px-1">
        {/* Background Grid Selector */}
        <div ref={bgRef} className="relative">
          <button
            type="button"
            onClick={() => setBgMenuOpen((v) => !v)}
            className={`cb-btn flex h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold ${
              bgMenuOpen ? 'cb-btn-active' : ''
            }`}
            title="Page background & grids"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Grid</span>
          </button>

          {bgMenuOpen && (
            <div className="cb-panel cb-animate-pop absolute bottom-12 right-0 z-50 flex w-72 flex-col gap-3 rounded-2xl p-3.5">
              <div>
                <div className="mb-1.5 text-xs font-semibold opacity-75">Page Pattern</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACKGROUND_PATTERNS.map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => onUpdateBackground({ pattern: pat.id as BackgroundPattern })}
                      className={`cb-btn flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold ${
                        background.pattern === pat.id ? 'cb-btn-active' : ''
                      }`}
                      style={{ borderColor: 'var(--cb-border)' }}
                    >
                      <PatternSwatch pattern={pat.id} />
                      <span>{pat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {background.pattern !== 'blank' && (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="opacity-75">Grid Spacing</span>
                    <span className="tabular-nums">{background.gridSpacing || 32}px</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={64}
                    value={background.gridSpacing || 32}
                    onChange={(e) => onUpdateBackground({ gridSpacing: Number(e.target.value) })}
                    className="cb-slider w-full"
                  />
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold opacity-75">Page Color</span>
                  <label className="cursor-pointer text-[11px] font-semibold underline opacity-75 hover:opacity-100">
                    Custom
                    <input
                      type="color"
                      value={background.color || '#ffffff'}
                      onChange={(e) => onUpdateBackground({ color: e.target.value })}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BOARD_BG_SWATCHES.map((sw) => (
                    <button
                      key={sw.label}
                      type="button"
                      onClick={() => onUpdateBackground({ color: sw.value })}
                      className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                        background.color === sw.value ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                      }`}
                      style={{
                        background:
                          sw.value ||
                          'conic-gradient(from 0deg, #fff 0 120deg, #111827 120deg 240deg, #1d3c30 240deg 360deg)',
                        borderColor: 'var(--cb-border-strong)',
                      }}
                      title={sw.label}
                    />
                  ))}
                </div>
              </div>

              <div className="border-t pt-2.5" style={{ borderColor: 'var(--cb-border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="cb-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold"
                    style={{ borderColor: 'var(--cb-border-strong)' }}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {background.imageUrl ? 'Replace Picture' : 'Upload Picture'}
                  </button>
                  {background.imageUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateBackground({ imageUrl: undefined })}
                      className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl text-rose-500"
                      title="Remove background picture"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleImageUpload}
                />
                {background.imageUrl && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="opacity-70">Picture Fading</span>
                      <span>{Math.round((background.imageOpacity ?? 0.9) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={Math.round((background.imageOpacity ?? 0.9) * 100)}
                      onChange={(e) => onUpdateBackground({ imageOpacity: Number(e.target.value) / 100 })}
                      className="cb-slider w-full"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Minimap Toggle */}
        <button
          type="button"
          onClick={onToggleMinimap}
          className={`cb-btn flex h-8 w-8 items-center justify-center rounded-xl ${
            minimapOpen ? 'cb-btn-active' : ''
          }`}
          title="Show or hide overview map"
          aria-label="Toggle overview map"
        >
          <MapIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Zoom Controls */}
      <div className="cb-panel flex h-10 items-center gap-0.5 rounded-2xl px-1">
        <button
          type="button"
          onClick={onZoomOut}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
          title="Zoom out (−)"
          aria-label="Zoom out"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <div ref={zoomRef} className="relative">
          <button
            type="button"
            onClick={() => setZoomMenuOpen((v) => !v)}
            className="cb-btn h-8 min-w-[52px] rounded-xl px-1.5 text-center text-xs font-semibold tabular-nums"
            title="Zoom level"
          >
            {Math.round(zoom * 100)}%
          </button>
          {zoomMenuOpen && (
            <div className="cb-panel cb-animate-pop absolute bottom-12 left-1/2 z-50 flex w-36 -translate-x-1/2 flex-col gap-0.5 rounded-2xl p-1.5">
              {ZOOM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onSetZoom(preset);
                    setZoomMenuOpen(false);
                  }}
                  className={`cb-btn rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold tabular-nums ${
                    Math.abs(zoom - preset) < 0.02 ? 'cb-btn-active' : ''
                  }`}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
              <div className="my-1 h-px" style={{ background: 'var(--cb-border)' }} />
              <button
                type="button"
                onClick={() => {
                  onFitToScreen();
                  setZoomMenuOpen(false);
                }}
                className="cb-btn rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold"
              >
                Fit to screen (0)
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onZoomIn}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
          title="Zoom in (+)"
          aria-label="Zoom in"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onFitToScreen}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
          title="Fit to screen (0)"
          aria-label="Fit to screen"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

const PatternSwatch: React.FC<{ pattern: BackgroundPattern }> = ({ pattern }) => {
  return (
    <svg viewBox="0 0 20 14" className="h-3.5 w-5 shrink-0 rounded-[3px] border border-black/10 opacity-80">
      {pattern === 'ruled' && (
        <>
          <line x1="0" y1="4" x2="20" y2="4" stroke="currentColor" strokeWidth="1" />
          <line x1="0" y1="8" x2="20" y2="8" stroke="currentColor" strokeWidth="1" />
          <line x1="0" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1" />
        </>
      )}
      {pattern === 'dotted' && (
        <>
          <circle cx="5" cy="4" r="1.1" fill="currentColor" />
          <circle cx="10" cy="4" r="1.1" fill="currentColor" />
          <circle cx="15" cy="4" r="1.1" fill="currentColor" />
          <circle cx="5" cy="10" r="1.1" fill="currentColor" />
          <circle cx="10" cy="10" r="1.1" fill="currentColor" />
          <circle cx="15" cy="10" r="1.1" fill="currentColor" />
        </>
      )}
      {pattern === 'grid' && (
        <>
          <line x1="7" y1="0" x2="7" y2="14" stroke="currentColor" strokeWidth="0.9" />
          <line x1="14" y1="0" x2="14" y2="14" stroke="currentColor" strokeWidth="0.9" />
          <line x1="0" y1="5" x2="20" y2="5" stroke="currentColor" strokeWidth="0.9" />
          <line x1="0" y1="10" x2="20" y2="10" stroke="currentColor" strokeWidth="0.9" />
        </>
      )}
      {pattern === 'isometric' && (
        <>
          <line x1="0" y1="14" x2="14" y2="0" stroke="currentColor" strokeWidth="0.9" />
          <line x1="6" y1="14" x2="20" y2="0" stroke="currentColor" strokeWidth="0.9" />
          <line x1="0" y1="0" x2="14" y2="14" stroke="currentColor" strokeWidth="0.9" />
          <line x1="6" y1="0" x2="20" y2="14" stroke="currentColor" strokeWidth="0.9" />
        </>
      )}
      {pattern === 'cartesian' && (
        <>
          <line x1="10" y1="1" x2="10" y2="13" stroke="currentColor" strokeWidth="1.4" />
          <line x1="1" y1="7" x2="19" y2="7" stroke="currentColor" strokeWidth="1.4" />
        </>
      )}
      {pattern === 'music' && (
        <>
          {[2, 4.5, 7, 9.5, 12].map((y) => (
            <line key={y} x1="0" y1={y} x2="20" y2={y} stroke="currentColor" strokeWidth="0.8" />
          ))}
        </>
      )}
    </svg>
  );
};
