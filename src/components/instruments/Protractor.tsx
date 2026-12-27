import React, { useRef, useState } from 'react';
import { RotateCw, X } from 'lucide-react';

interface ProtractorProps {
  visible: boolean;
  onClose: () => void;
}

export const Protractor: React.FC<ProtractorProps> = ({ visible, onClose }) => {
  const [pos, setPos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 + 40 });
  const [rotation, setRotation] = useState(0);
  const [fullCircle, setFullCircle] = useState(false);
  const [measureDeg, setMeasureDeg] = useState(45);
  const dragRef = useRef<'move' | 'rotate' | 'ray' | null>(null);
  const startRef = useRef({ mx: 0, my: 0, x: 0, y: 0, rot: 0 });

  if (!visible) return null;

  const radius = 156;
  const cx = radius + 24;
  const cy = fullCircle ? radius + 24 : radius + 24;
  const svgW = (radius + 24) * 2;
  const svgH = fullCircle ? (radius + 24) * 2 : radius + 54;

  const startDrag = (mode: 'move' | 'rotate' | 'ray') => (e: React.PointerEvent) => {
    if (mode === 'move' && (e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = mode;
    const baseAngle = (Math.atan2(e.clientY - pos.y, e.clientX - pos.x) * 180) / Math.PI;
    startRef.current = { mx: e.clientX, my: e.clientY, x: pos.x, y: pos.y, rot: baseAngle - rotation };
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    if (dragRef.current === 'move') {
      setPos({
        x: startRef.current.x + (e.clientX - startRef.current.mx),
        y: startRef.current.y + (e.clientY - startRef.current.my),
      });
    } else if (dragRef.current === 'rotate') {
      let deg = (Math.atan2(e.clientY - pos.y, e.clientX - pos.x) * 180) / Math.PI - startRef.current.rot;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      setRotation(Math.round(deg));
    } else if (dragRef.current === 'ray') {
      const worldDeg = (-Math.atan2(e.clientY - pos.y, e.clientX - pos.x) * 180) / Math.PI;
      let rel = (worldDeg + rotation) % 360;
      if (rel < 0) rel += 360;
      if (!fullCircle && rel > 180) rel = rel > 270 ? 0 : 180;
      if (e.shiftKey) rel = Math.round(rel / 5) * 5;
      setMeasureDeg(Math.round(rel));
    }
  };

  const onUp = () => {
    dragRef.current = null;
  };

  const maxDeg = fullCircle ? 360 : 180;
  const rayRad = (-measureDeg * Math.PI) / 180;
  const rayEndX = cx + Math.cos(rayRad) * (radius - 10);
  const rayEndY = cy + Math.sin(rayRad) * (radius - 10);
  const arcR = 54;
  const arcEndX = cx + Math.cos(rayRad) * arcR;
  const arcEndY = cy + Math.sin(rayRad) * arcR;
  const largeArc = measureDeg > 180 ? 1 : 0;

  return (
    <div
      className="cb-print-hide fixed z-[15] select-none"
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${svgW}px`,
        height: `${svgH}px`,
        transform: `translate(-50%, ${fullCircle ? '-50%' : `-${cy}px`}) rotate(${rotation}deg)`,
        transformOrigin: `${cx}px ${cy}px`,
      }}
      onPointerDown={startDrag('move')}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <svg width={svgW} height={svgH} className="cursor-move drop-shadow-xl">
        {/* Acrylic base */}
        {fullCircle ? (
          <circle cx={cx} cy={cy} r={radius} fill="rgba(224,242,254,0.42)" stroke="rgba(15,23,42,0.5)" strokeWidth="2" />
        ) : (
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} L ${cx + radius} ${cy + 22} L ${cx - radius} ${cy + 22} Z`}
            fill="rgba(224,242,254,0.45)"
            stroke="rgba(15,23,42,0.5)"
            strokeWidth="2"
          />
        )}

        {/* Inner cutout for clarity */}
        {!fullCircle && (
          <path
            d={`M ${cx - radius * 0.62} ${cy} A ${radius * 0.62} ${radius * 0.62} 0 0 1 ${cx + radius * 0.62} ${cy} Z`}
            fill="rgba(255,255,255,0.18)"
            stroke="rgba(15,23,42,0.22)"
            strokeWidth="1"
          />
        )}

        {/* Degree ticks */}
        {Array.from({ length: maxDeg + 1 }).map((_, d) => {
          if (d === 360) return null;
          const isMajor = d % 10 === 0;
          const isMid = d % 5 === 0 && !isMajor;
          if (!isMajor && !isMid && d % 2 !== 0) return null;
          const rad = (-d * Math.PI) / 180;
          const rOuter = radius;
          const rInner = isMajor ? radius - 14 : isMid ? radius - 9 : radius - 5;
          const x1 = cx + Math.cos(rad) * rInner;
          const y1 = cy + Math.sin(rad) * rInner;
          const x2 = cx + Math.cos(rad) * rOuter;
          const y2 = cy + Math.sin(rad) * rOuter;
          const lx = cx + Math.cos(rad) * (radius - 26);
          const ly = cy + Math.sin(rad) * (radius - 26);
          return (
            <g key={d}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth={isMajor ? 1.4 : 0.8} />
              {isMajor && d % (fullCircle ? 30 : 20) === 0 && (
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#0f172a"
                  fontSize="10"
                  fontWeight="700"
                >
                  {d}°
                </text>
              )}
            </g>
          );
        })}

        {/* Baseline & center crosshair */}
        <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="#0f172a" strokeWidth="1.2" strokeDasharray="4 4" />
        <circle cx={cx} cy={cy} r={4} fill="#e11d48" />

        {/* Live Angle Measurement Helper Arc & Ray */}
        {measureDeg > 0 && (
          <path
            d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEndX} ${arcEndY} Z`}
            fill="rgba(225,29,72,0.18)"
            stroke="#e11d48"
            strokeWidth="2"
          />
        )}
        <line x1={cx} y1={cy} x2={rayEndX} y2={rayEndY} stroke="#e11d48" strokeWidth="2.5" strokeLinecap="round" />
        <circle
          cx={rayEndX}
          cy={rayEndY}
          r={10}
          fill="#e11d48"
          stroke="#ffffff"
          strokeWidth="2.5"
          className="cursor-grab"
          onPointerDown={startDrag('ray')}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
      </svg>

      {/* Compact pill readout */}
      <div
        className="pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-semibold text-white shadow"
        style={{ top: `${cy + (fullCircle ? radius - 34 : 26)}px` }}
      >
        <span className="tabular-nums text-rose-300">{measureDeg}°</span>
        <span className="h-3 w-px bg-white/25" />
        <button
          type="button"
          onClick={() => setFullCircle((v) => !v)}
          className="rounded px-1 hover:bg-white/15"
        >
          {fullCircle ? '360°' : '180°'}
        </button>
        <button
          type="button"
          onPointerDown={startDrag('rotate')}
          onPointerMove={onMove}
          onPointerUp={onUp}
          className="cursor-grab rounded p-0.5 hover:bg-white/15"
          title="Drag to rotate protractor"
        >
          <RotateCw className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-0.5 hover:bg-rose-500/80"
          title="Hide protractor"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
