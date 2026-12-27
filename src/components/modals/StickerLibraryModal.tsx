import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
  stickerToDataUrl,
  type StickerCategory,
  type StickerItem,
} from '../../data/stickers';

interface StickerLibraryModalProps {
  open: boolean;
  onClose: () => void;
  onPickSticker: (dataUrl: string, width: number, height: number, label: string) => void;
}

export const StickerLibraryModal: React.FC<StickerLibraryModalProps> = ({
  open,
  onClose,
  onPickSticker,
}) => {
  const [category, setCategory] = useState<StickerCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STICKER_LIBRARY.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
      );
    });
  }, [category, query]);

  if (!open) return null;

  const choose = (item: StickerItem) => {
    onPickSticker(stickerToDataUrl(item.svg), item.width, item.height, item.label);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex max-h-[84vh] w-full max-w-3xl flex-col gap-3.5 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Stickers &amp; Subject Diagrams</h2>
            <p className="text-xs opacity-65">Click any diagram or stamp to drop it cleanly on your board</p>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + category tabs */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-45" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cube, resistor, cell, benzene, exam tip…"
              className="w-full rounded-xl border bg-transparent py-2 pl-9 pr-3 text-xs outline-none"
              style={{ borderColor: 'var(--cb-border-strong)' }}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {STICKER_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`cb-btn rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                  category === c ? 'cb-btn-active' : ''
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="cb-scroll grid grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-5">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => choose(item)}
              className="cb-btn flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition hover:scale-[1.03]"
              style={{ borderColor: 'var(--cb-border)', background: 'rgba(255,255,255,0.75)' }}
            >
              <img
                src={stickerToDataUrl(item.svg)}
                alt={item.label}
                className="h-16 w-16 object-contain"
              />
              <span className="truncate text-[11px] font-semibold text-slate-800">{item.label}</span>
            </button>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="py-10 text-center text-xs opacity-60">No matching diagrams found.</div>
        )}
      </div>
    </div>
  );
};
