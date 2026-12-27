import React, { useRef, useState } from 'react';
import {
  Calculator,
  Dices,
  GripHorizontal,
  LineChart,
  Shuffle,
  Timer,
  X,
} from 'lucide-react';
import { TimerUtility } from './TimerUtility';
import { StudentPicker } from './StudentPicker';
import { DiceRoller } from './DiceRoller';
import { CalculatorWidget } from './CalculatorWidget';
import { GraphingPlotter } from './GraphingPlotter';

export type UtilityTab = 'timer' | 'picker' | 'dice' | 'calc' | 'graph';

interface UtilitiesDrawerProps {
  open: boolean;
  activeTab: UtilityTab;
  onTabChange: (tab: UtilityTab) => void;
  onClose: () => void;
  onStampGraph: (dataUrl: string, width: number, height: number) => void;
}

const TABS: { id: UtilityTab; label: string; icon: React.ReactNode }[] = [
  { id: 'timer', label: 'Timer', icon: <Timer className="h-4 w-4" /> },
  { id: 'picker', label: 'Picker', icon: <Shuffle className="h-4 w-4" /> },
  { id: 'dice', label: 'Dice', icon: <Dices className="h-4 w-4" /> },
  { id: 'calc', label: 'Calc', icon: <Calculator className="h-4 w-4" /> },
  { id: 'graph', label: 'Graph', icon: <LineChart className="h-4 w-4" /> },
];

export const UtilitiesDrawer: React.FC<UtilitiesDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  onStampGraph,
}) => {
  const [pos, setPos] = useState({ x: Math.max(16, window.innerWidth - 332), y: 72 });
  const dragRef = useRef<{ mx: number; my: number; x: number; y: number } | null>(null);

  if (!open) return null;

  return (
    <div
      className="cb-print-hide cb-panel cb-animate-pop fixed z-30 flex w-[312px] flex-col overflow-hidden rounded-3xl"
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
    >
      {/* Draggable Header */}
      <div
        className="flex cursor-move items-center justify-between border-b px-3.5 py-2.5"
        style={{ borderColor: 'var(--cb-border)' }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = { mx: e.clientX, my: e.clientY, x: pos.x, y: pos.y };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          setPos({
            x: Math.max(8, Math.min(window.innerWidth - 320, dragRef.current.x + (e.clientX - dragRef.current.mx))),
            y: Math.max(58, Math.min(window.innerHeight - 160, dragRef.current.y + (e.clientY - dragRef.current.my))),
          });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <GripHorizontal className="h-4 w-4 opacity-45" />
          <span>Class Tools</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cb-btn flex h-7 w-7 items-center justify-center rounded-xl"
          title="Close tools"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tab strip */}
      <div className="grid grid-cols-5 gap-1 border-b px-2 py-1.5" style={{ borderColor: 'var(--cb-border)' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTabChange(t.id)}
            className={`cb-btn flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold ${
              activeTab === t.id ? 'cb-btn-active' : 'opacity-70'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Active Tool Content */}
      <div className="cb-scroll max-h-[68vh] overflow-y-auto p-3.5">
        {activeTab === 'timer' && <TimerUtility />}
        {activeTab === 'picker' && <StudentPicker />}
        {activeTab === 'dice' && <DiceRoller />}
        {activeTab === 'calc' && <CalculatorWidget />}
        {activeTab === 'graph' && <GraphingPlotter onStampGraph={onStampGraph} />}
      </div>
    </div>
  );
};
