import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  CopyPlus,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  MoveDown,
  MoveUp,
  Sigma,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import type { AlignAction, BoardElement, ZOrderAction } from '../types/board';

interface SelectionBarProps {
  selectedElements: BoardElement[];
  onDuplicate: () => void;
  onCopy: () => void;
  onToggleGroup: () => void;
  onToggleLock: () => void;
  onFlip: (axis: 'x' | 'y') => void;
  onZOrder: (action: ZOrderAction) => void;
  onAlign: (action: AlignAction) => void;
  onDelete: () => void;
  onEditEquation: (id: string) => void;
  onCropImage?: (id: string) => void;
  onSetBackgroundImage?: (id: string) => void;
}

export const SelectionBar: React.FC<SelectionBarProps> = ({
  selectedElements,
  onDuplicate,
  onCopy,
  onToggleGroup,
  onToggleLock,
  onFlip,
  onZOrder,
  onAlign,
  onDelete,
  onEditEquation,
  onCropImage,
  onSetBackgroundImage,
}) => {
  const [openMenu, setOpenMenu] = useState<'layer' | 'align' | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  if (selectedElements.length === 0) return null;

  const allLocked = selectedElements.every((el) => el.locked);
  const firstGroup = selectedElements[0]?.groupId;
  const allGrouped =
    selectedElements.length > 1 &&
    Boolean(firstGroup) &&
    selectedElements.every((el) => el.groupId === firstGroup);
  const singleEq = selectedElements.length === 1 && selectedElements[0].type === 'equation' ? selectedElements[0] : null;
  const singleImg = selectedElements.length === 1 && selectedElements[0].type === 'image' ? selectedElements[0] : null;

  return (
    <div
      ref={barRef}
      className="cb-print-hide cb-panel cb-animate-pop fixed inset-x-0 bottom-[60px] z-20 mx-auto flex w-fit max-w-[94vw] flex-wrap items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 lg:bottom-3"
    >
      <span className="hidden px-1.5 text-[11px] font-semibold opacity-60 sm:inline">
        {selectedElements.length} selected
      </span>

      {singleEq && (
        <button
          type="button"
          onClick={() => onEditEquation(singleEq.id)}
          className="cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold"
          title="Edit formula"
        >
          <Sigma className="h-3.5 w-3.5" />
          Edit
        </button>
      )}

      {singleImg && onCropImage && (
        <button
          type="button"
          onClick={() => onCropImage(singleImg.id)}
          className="cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold"
          title="Crop picture"
        >
          <Crop className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Crop</span>
        </button>
      )}

      {singleImg && onSetBackgroundImage && (
        <button
          type="button"
          onClick={() => onSetBackgroundImage(singleImg.id)}
          className="cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold"
          title="Lock this picture behind everything on the slide"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Set Background</span>
        </button>
      )}

      <button
        type="button"
        onClick={onCopy}
        className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
        title="Copy (Ctrl+C)"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onDuplicate}
        className="cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold"
        title="Duplicate (Ctrl+D)"
        aria-label="Duplicate"
      >
        <CopyPlus className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Duplicate</span>
      </button>

      {selectedElements.length >= 2 && (
        <button
          type="button"
          onClick={onToggleGroup}
          className={`cb-btn flex h-8 w-8 items-center justify-center rounded-xl ${allGrouped ? 'cb-btn-active' : ''}`}
          title={allGrouped ? 'Ungroup (Ctrl+Shift+G)' : 'Group (Ctrl+G)'}
        >
          {allGrouped ? <Ungroup className="h-3.5 w-3.5" /> : <Group className="h-3.5 w-3.5" />}
        </button>
      )}

      <button
        type="button"
        onClick={onToggleLock}
        className={`cb-btn flex h-8 w-8 items-center justify-center rounded-xl ${allLocked ? 'cb-btn-active' : ''}`}
        title={allLocked ? 'Unlock item' : 'Lock in place'}
      >
        {allLocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
      </button>

      <div className="mx-0.5 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

      <button
        type="button"
        onClick={() => onFlip('x')}
        className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
        title="Flip horizontally"
      >
        <FlipHorizontal2 className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onFlip('y')}
        className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
        title="Flip vertically"
      >
        <FlipVertical2 className="h-3.5 w-3.5" />
      </button>

      {/* Z-order menu */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'layer' ? null : 'layer'))}
          className={`cb-btn flex h-8 w-8 items-center justify-center rounded-xl ${
            openMenu === 'layer' ? 'cb-btn-active' : ''
          }`}
          title="Layer order"
        >
          <Layers className="h-3.5 w-3.5" />
        </button>
        {openMenu === 'layer' && (
          <div className="cb-panel cb-animate-pop absolute bottom-10 left-1/2 z-50 flex w-44 -translate-x-1/2 flex-col gap-0.5 rounded-2xl p-1.5">
            {(
              [
                { id: 'front', label: 'Bring to Front', icon: <ArrowUpToLine className="h-3.5 w-3.5" /> },
                { id: 'forward', label: 'Bring Forward', icon: <MoveUp className="h-3.5 w-3.5" /> },
                { id: 'backward', label: 'Send Backward', icon: <MoveDown className="h-3.5 w-3.5" /> },
                { id: 'back', label: 'Send to Back', icon: <ArrowDownToLine className="h-3.5 w-3.5" /> },
              ] as { id: ZOrderAction; label: string; icon: React.ReactNode }[]
            ).map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  onZOrder(it.id);
                  setOpenMenu(null);
                }}
                className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold"
              >
                {it.icon}
                {it.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Align / Distribute menu */}
      {selectedElements.length >= 2 && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'align' ? null : 'align'))}
            className={`cb-btn flex h-8 w-8 items-center justify-center rounded-xl ${
              openMenu === 'align' ? 'cb-btn-active' : ''
            }`}
            title="Align & Distribute"
          >
            <AlignCenterHorizontal className="h-3.5 w-3.5" />
          </button>
          {openMenu === 'align' && (
            <div className="cb-panel cb-animate-pop absolute bottom-10 left-1/2 z-50 w-48 -translate-x-1/2 rounded-2xl p-2">
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => onAlign('left')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align left"
                >
                  <AlignStartVertical className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAlign('center')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align center horizontally"
                >
                  <AlignCenterVertical className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAlign('right')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align right"
                >
                  <AlignEndVertical className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAlign('top')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align top"
                >
                  <AlignStartHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAlign('middle')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align middle vertically"
                >
                  <AlignCenterHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAlign('bottom')}
                  className="cb-btn flex h-9 items-center justify-center rounded-xl"
                  title="Align bottom"
                >
                  <AlignEndHorizontal className="h-4 w-4" />
                </button>
              </div>
              {selectedElements.length >= 3 && (
                <div className="mt-1.5 flex flex-col gap-0.5 border-t pt-1.5" style={{ borderColor: 'var(--cb-border)' }}>
                  <button
                    type="button"
                    onClick={() => onAlign('distributeH')}
                    className="cb-btn rounded-xl px-2 py-1.5 text-left text-xs font-semibold"
                  >
                    Space evenly across
                  </button>
                  <button
                    type="button"
                    onClick={() => onAlign('distributeV')}
                    className="cb-btn rounded-xl px-2 py-1.5 text-left text-xs font-semibold"
                  >
                    Space evenly down
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mx-0.5 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

      <button
        type="button"
        onClick={onDelete}
        disabled={allLocked}
        className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10"
        title="Delete (Del)"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
