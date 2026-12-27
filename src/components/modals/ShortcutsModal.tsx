import React from 'react';
import { X } from 'lucide-react';
import { SHORTCUT_GROUPS } from '../../constants/shortcuts';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex max-h-[85vh] w-full max-w-3xl flex-col rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Keyboard Shortcuts</h2>
            <p className="text-xs opacity-65">Speed up teaching with quick single-key tools</p>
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

        <div className="cb-scroll grid gap-5 overflow-y-auto pr-1 sm:grid-cols-3">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-col gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-55">
                {group.title}
              </h3>
              <div className="flex flex-col gap-1.5">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5"
                    style={{ background: 'var(--cb-surface-muted)' }}
                  >
                    <span className="text-xs font-medium opacity-90">{item.label}</span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border px-1.5 py-0.5 text-[10px] font-bold shadow-sm"
                          style={{
                            background: 'var(--cb-surface-solid)',
                            borderColor: 'var(--cb-border-strong)',
                          }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
