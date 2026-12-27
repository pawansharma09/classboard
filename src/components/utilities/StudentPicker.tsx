import React, { useMemo, useState } from 'react';
import { Shuffle, Sparkles } from 'lucide-react';
import { playGentleChime } from '../../utils/chime';

const WHEEL_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#ef4444', '#84cc16'];
const DEFAULT_STUDENTS = ['Aarav', 'Maya', 'Liam', 'Sophia', 'Noah', 'Priya', 'Lucas', 'Emma'];
const STORAGE_KEY = 'classboard_students_v1';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  color: string;
  rot: number;
}

export const StudentPicker: React.FC = () => {
  const [rawText, setRawText] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return DEFAULT_STUDENTS.join('\n');
  });
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const names = useMemo(
    () => rawText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
    [rawText]
  );

  const handleListChange = (next: string) => {
    setRawText(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const launchConfetti = () => {
    const pieces: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 90,
      y: 20 + Math.random() * 55,
      color: WHEEL_COLORS[i % WHEEL_COLORS.length],
      rot: Math.random() * 360,
    }));
    setConfetti(pieces);
    window.setTimeout(() => setConfetti([]), 1600);
  };

  const spin = () => {
    if (spinning || names.length === 0) return;
    setSpinning(true);
    setWinner(null);
    const chosenIdx = Math.floor(Math.random() * names.length);
    const sliceDeg = 360 / names.length;
    // Rotate so chosen slice aligns under top pointer (angle 0 deg = 12 o'clock)
    const targetSliceCenter = chosenIdx * sliceDeg + sliceDeg / 2;
    const extraSpins = 5 * 360;
    const nextAngle = wheelAngle + extraSpins + (360 - ((wheelAngle + targetSliceCenter) % 360));
    setWheelAngle(nextAngle);

    window.setTimeout(() => {
      setSpinning(false);
      setWinner(names[chosenIdx]);
      playGentleChime('celebrate');
      launchConfetti();
    }, 2600);
  };

  const size = 210;
  const r = 96;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className="relative flex flex-col items-center gap-3 overflow-hidden">
      {/* Confetti burst overlay */}
      {confetti.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {confetti.map((p) => (
            <span
              key={p.id}
              className="absolute h-2.5 w-1.5 rounded-sm transition-all duration-1000"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                background: p.color,
                transform: `rotate(${p.rot}deg)`,
                animation: 'cbPopIn 600ms ease-out',
              }}
            />
          ))}
        </div>
      )}

      {/* Spinning Wheel SVG */}
      <div className="relative flex items-center justify-center">
        {/* Top pointer */}
        <div
          className="absolute -top-1 z-10 h-0 w-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-rose-500 drop-shadow"
        />
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="rounded-full shadow-lg"
          style={{
            transform: `rotate(${wheelAngle}deg)`,
            transition: spinning ? 'transform 2.5s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
          }}
        >
          {names.length === 0 ? (
            <circle cx={cx} cy={cy} r={r} fill="#cbd5e1" />
          ) : names.length === 1 ? (
            <>
              <circle cx={cx} cy={cy} r={r} fill={WHEEL_COLORS[0]} />
              <text x={cx} y={cy} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">
                {names[0]}
              </text>
            </>
          ) : (
            names.map((name, i) => {
              const step = (Math.PI * 2) / names.length;
              const startA = -Math.PI / 2 + i * step;
              const endA = startA + step;
              const x1 = cx + Math.cos(startA) * r;
              const y1 = cy + Math.sin(startA) * r;
              const x2 = cx + Math.cos(endA) * r;
              const y2 = cy + Math.sin(endA) * r;
              const largeArc = step > Math.PI ? 1 : 0;
              const midA = startA + step / 2;
              const tx = cx + Math.cos(midA) * (r * 0.62);
              const ty = cy + Math.sin(midA) * (r * 0.62);
              const rotDeg = (midA * 180) / Math.PI;
              return (
                <g key={`${name}-${i}`}>
                  <path
                    d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#ffffff"
                    fontSize={names.length > 12 ? '9' : '11'}
                    fontWeight="700"
                    transform={`rotate(${rotDeg}, ${tx}, ${ty})`}
                  >
                    {name.slice(0, 10)}
                  </text>
                </g>
              );
            })
          )}
          <circle cx={cx} cy={cy} r={14} fill="#0f172a" stroke="#ffffff" strokeWidth="3" />
        </svg>
      </div>

      {/* Selected student celebration badge */}
      {winner && (
        <div className="cb-animate-pop flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-2 text-sm font-bold text-amber-700 dark:text-amber-300">
          <Sparkles className="h-4 w-4" />
          <span>{winner}</span>
        </div>
      )}

      <button
        type="button"
        disabled={spinning || names.length === 0}
        onClick={spin}
        className="cb-btn-solid-accent flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
      >
        <Shuffle className="h-4 w-4" />
        {spinning ? 'Picking…' : 'Spin & Pick Student'}
      </button>

      {/* Editable names list */}
      <div className="w-full">
        <div className="mb-1 flex justify-between text-[11px] font-semibold opacity-65">
          <span>Student Names (one per line)</span>
          <span>{names.length} total</span>
        </div>
        <textarea
          rows={3}
          value={rawText}
          onChange={(e) => handleListChange(e.target.value)}
          className="w-full rounded-xl border bg-transparent px-2.5 py-1.5 text-xs outline-none"
          style={{ borderColor: 'var(--cb-border-strong)' }}
          placeholder="Add one name per line"
        />
      </div>
    </div>
  );
};
