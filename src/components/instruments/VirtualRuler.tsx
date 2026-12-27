import React, { useRef } from 'react';
import { RotateCw, X } from 'lucide-react';
import type { RulerState } from '../../types/board';

interface VirtualRulerProps {
  state: RulerState;
  onChange: (next: RulerState) => void;
  onClose: () => void;
}

export const VirtualRuler: React.FC<VirtualRulerProps> = ({ state, onChange, onClose }) => {
  const dragModeRef = useRef<'move' | 'rotate' | null>(null);
  const startRef = useRef({ mx: 0, my: 0, rx: 0, ry: 0, angle: 0 });

  if (!state.visible) return null;

  const pxPerCm = 38;
  const pxPerIn = 96;
  const majorPx = state.unit === 'cm' ? pxPerCm : pxPerIn;
  const minorDivs = state.unit === 'cm' ? 10 : 8;
  const totalMajors = Math.floor((state.length - 24) / majorPx);

  const onMoveStart = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragModeRef.current = 'move';
    startRef.current = { mx: e.clientX, my: e.clientY, rx: state.x, ry: state.y, angle: state.angleDeg };
  };

  const onRotateStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragModeRef.current = 'rotate';
    const startAngle = (Math.atan2(e.clientY - state.y, e.clientX - state.x) * 180) / Math.PI;
    startRef.current = { mx: e.clientX, my: e.clientY, rx: state.x, ry: state.y, angle: startAngle - state.angleDeg };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragModeRef.current) return;
    e.stopPropagation();
    if (dragModeRef.current === 'move') {
      onChange({
        ...state,
        x: startRef.current.rx + (e.clientX - startRef.current.mx),
        y: startRef.current.ry + (e.clientY - startRef.current.my),
      });
    } else if (dragModeRef.current === 'rotate') {
      let deg = (Math.atan2(e.clientY - state.y, e.clientX - state.x) * 180) / Math.PI - startRef.current.angle;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      else deg = Math.round(deg);
      deg = ((deg % 360) + 360) % 360;
      onChange({ ...state, angleDeg: deg });
    }
  };

  const onPointerUp = () => {
    dragModeRef.current = null;
  };

  const displayAngle = state.angleDeg > 180 ? state.angleDeg - 360 : state.angleDeg;

  return (
    <div
      className="cb-print-hide fixed z-[15] select-none"
      style={{
        left: `${state.x}px`,
        top: `${state.y}px`,
        width: `${state.length}px`,
        height: '76px',
        transform: `translate(-50%, -50%) rotate(${state.angleDeg}deg)`,
        transformOrigin: 'center center',
      }}
      onPointerDown={onMoveStart}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Translucent frosted acrylic ruler body */}
      <div className="relative h-full w-full cursor-move overflow-hidden rounded-lg border border-slate-700/40 bg-amber-50/85 shadow-xl backdrop-blur-md">
        {/* Top metric/inch ticks */}
        <svg className="pointer-events-none absolute inset-x-0 top-0 h-full w-full">
          {Array.from({ length: totalMajors + 1 }).map((_, m) => {
            const xBase = 14 + m * majorPx;
            return (
              <g key={m}>
                <line x1={xBase} y1={0} x2={xBase} y2={20} stroke="#1e293b" strokeWidth="1.5" />
                <text
                  x={xBase + 3}
                  y={31}
                  fill="#0f172a"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="ui-sans-serif, system-ui"
                >
                  {m}
                </text>
                {m < totalMajors &&
                  Array.from({ length: minorDivs - 1 }).map((__, sub) => {
                    const sx = xBase + ((sub + 1) * majorPx) / minorDivs;
                    const isHalf = sub + 1 === minorDivs / 2;
                    return (
                      <line
                        key={sub}
                        x1={sx}
                        y1={0}
                        x2={sx}
                        y2={isHalf ? 14 : 9}
                        stroke="#334155"
                        strokeWidth={isHalf ? 1.1 : 0.8}
                      />
                    );
                  })}
              </g>
            );
          })}
          {/* Bottom subtle ticks for snap symmetry */}
          {Array.from({ length: totalMajors + 1 }).map((_, m) => {
            const xBase = 14 + m * majorPx;
            return <line key={`b${m}`} x1={xBase} y1={66} x2={xBase} y2={76} stroke="#475569" strokeWidth="1.2" />;
          })}
        </svg>

        {/* Center controls & live angle readout */}
        <div className="pointer-events-auto absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
          <span className="tabular-nums text-amber-300">{displayAngle}°</span>
          <span className="h-3 w-px bg-white/25" />
          <button
            type="button"
            onClick={() => onChange({ ...state, unit: state.unit === 'cm' ? 'in' : 'cm' })}
            className="rounded px-1 hover:bg-white/15"
            title="Switch centimeters / inches"
          >
            {state.unit}
          </button>
          <span className="h-3 w-px bg-white/25" />
          <button
            type="button"
            onClick={() => onChange({ ...state, angleDeg: 0 })}
            className="rounded px-1 hover:bg-white/15"
            title="Level ruler flat"
          >
            0°
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-0.5 rounded-full p-0.5 hover:bg-rose-500/80"
            title="Hide ruler"
          >
            <X className="h-3 w-3" />
          </button>
        </div>

        {/* Left & Right drag-to-rotate handles */}
        <button
          type="button"
          onPointerDown={onRotateStart}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-grab items-center justify-center rounded-full bg-blue-600 text-white shadow hover:bg-blue-500"
          title="Drag to rotate (Shift snaps 15°)"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
