import React, { useState } from 'react';
import { Dices } from 'lucide-react';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

export const DiceRoller: React.FC = () => {
  const [count, setCount] = useState(2);
  const [values, setValues] = useState<number[]>([3, 5]);
  const [rolling, setRolling] = useState(false);

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    let ticks = 0;
    const id = window.setInterval(() => {
      setValues(Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6)));
      ticks++;
      if (ticks >= 8) {
        clearInterval(id);
        setRolling(false);
      }
    }, 60);
  };

  const changeCount = (n: number) => {
    setCount(n);
    setValues(Array.from({ length: n }, (_, i) => values[i] || 1 + Math.floor(Math.random() * 6)));
  };

  const total = values.reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between text-xs font-semibold">
        <span className="opacity-70">Number of Dice</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => changeCount(n)}
              className={`cb-btn h-7 w-7 rounded-lg border text-xs font-bold ${
                count === n ? 'cb-btn-active' : ''
              }`}
              style={{ borderColor: 'var(--cb-border)' }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[104px] flex-wrap items-center justify-center gap-3 py-2">
        {values.slice(0, count).map((val, i) => (
          <svg
            key={i}
            viewBox="0 0 100 100"
            className={`h-16 w-16 rounded-2xl border-2 border-slate-300 bg-white shadow-md transition-transform ${
              rolling ? 'rotate-12 scale-95' : ''
            }`}
          >
            {PIPS[val].map(([x, y], pi) => (
              <circle key={pi} cx={x} cy={y} r="9" fill="#0f172a" />
            ))}
          </svg>
        ))}
      </div>

      {count > 1 && (
        <div className="rounded-xl px-3 py-1 text-xs font-bold" style={{ background: 'var(--cb-surface-muted)' }}>
          Total: <span className="text-sm">{total}</span>
        </div>
      )}

      <button
        type="button"
        onClick={roll}
        disabled={rolling}
        className="cb-btn-solid-accent flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
      >
        <Dices className="h-4 w-4" />
        {rolling ? 'Rolling…' : 'Roll Dice'}
      </button>
    </div>
  );
};
