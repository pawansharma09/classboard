import React, { useState } from 'react';
import { Crop, RotateCcw, X } from 'lucide-react';
import type { ImageElement } from '../../types/board';

interface ImageCropModalProps {
  image: ImageElement | null;
  onClose: () => void;
  onApplyCrop: (crop: { x: number; y: number; w: number; h: number } | undefined) => void;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({ image, onClose, onApplyCrop }) => {
  const [top, setTop] = useState(Math.round((image?.crop?.y ?? 0) * 100));
  const [left, setLeft] = useState(Math.round((image?.crop?.x ?? 0) * 100));
  const [bottom, setBottom] = useState(Math.round((1 - (image?.crop ? image.crop.y + image.crop.h : 1)) * 100));
  const [right, setRight] = useState(Math.round((1 - (image?.crop ? image.crop.x + image.crop.w : 1)) * 100));

  React.useEffect(() => {
    if (image) {
      setLeft(Math.round((image.crop?.x ?? 0) * 100));
      setTop(Math.round((image.crop?.y ?? 0) * 100));
      setRight(Math.round((1 - (image.crop ? image.crop.x + image.crop.w : 1)) * 100));
      setBottom(Math.round((1 - (image.crop ? image.crop.y + image.crop.h : 1)) * 100));
    }
  }, [image]);

  if (!image) return null;

  const wPct = Math.max(10, 100 - left - right);
  const hPct = Math.max(10, 100 - top - bottom);

  const apply = () => {
    if (left === 0 && top === 0 && right === 0 && bottom === 0) {
      onApplyCrop(undefined);
    } else {
      onApplyCrop({
        x: left / 100,
        y: top / 100,
        w: wPct / 100,
        h: hPct / 100,
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-lg flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 opacity-70" />
            <h2 className="text-base font-bold">Crop Picture</h2>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live crop preview */}
        <div className="relative mx-auto flex max-h-64 items-center justify-center overflow-hidden rounded-2xl bg-slate-900/10 p-2">
          <div className="relative inline-block overflow-hidden">
            <img src={image.src} alt={image.alt || 'Picture'} className="block max-h-60 w-auto opacity-35" />
            <div
              className="pointer-events-none absolute border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${wPct}%`,
                height: `${hPct}%`,
              }}
            />
          </div>
        </div>

        {/* Edge sliders */}
        <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
          <label className="flex flex-col gap-1">
            <span>Left: {left}%</span>
            <input type="range" min={0} max={Math.max(0, 90 - right)} value={left} onChange={(e) => setLeft(Number(e.target.value))} className="cb-slider" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Right: {right}%</span>
            <input type="range" min={0} max={Math.max(0, 90 - left)} value={right} onChange={(e) => setRight(Number(e.target.value))} className="cb-slider" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Top: {top}%</span>
            <input type="range" min={0} max={Math.max(0, 90 - bottom)} value={top} onChange={(e) => setTop(Number(e.target.value))} className="cb-slider" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Bottom: {bottom}%</span>
            <input type="range" min={0} max={Math.max(0, 90 - top)} value={bottom} onChange={(e) => setBottom(Number(e.target.value))} className="cb-slider" />
          </label>
        </div>

        <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--cb-border)' }}>
          <button
            type="button"
            onClick={() => {
              setLeft(0);
              setRight(0);
              setTop(0);
              setBottom(0);
            }}
            className="cb-btn flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="cb-btn rounded-xl px-3.5 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="button" onClick={apply} className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-bold">
              Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
