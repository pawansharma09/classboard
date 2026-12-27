import React, { useRef, useState } from 'react';
import { CircleDot, X } from 'lucide-react';
import type { BoardElement, Camera, ShapeElement, StrokeElement, StrokePoint } from '../../types/board';
import { createId, hashSeed } from '../../utils/id';
import { normalizeStrokePoints } from '../../geometry/math';

interface CompassToolProps {
  visible: boolean;
  camera: Camera;
  strokeColor: string;
  strokeWidth: number;
  onStamp: (el: BoardElement) => void;
  onClose: () => void;
}

export const CompassTool: React.FC<CompassToolProps> = ({
  visible,
  camera,
  strokeColor,
  strokeWidth,
  onStamp,
  onClose,
}) => {
  const [center, setCenter] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [radiusPx, setRadiusPx] = useState(110);
  const [angleDeg, setAngleDeg] = useState(0);
  const [arcSpan, setArcSpan] = useState(360);
  const dragRef = useRef<'center' | 'pencil' | null>(null);
  const offsetRef = useRef({ dx: 0, dy: 0 });

  if (!visible) return null;

  const rad = (angleDeg * Math.PI) / 180;
  const tipX = center.x + Math.cos(rad) * radiusPx;
  const tipY = center.y + Math.sin(rad) * radiusPx;
  const cmVal = (radiusPx / 38).toFixed(1);

  const onCenterDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = 'center';
    offsetRef.current = { dx: e.clientX - center.x, dy: e.clientY - center.y };
  };

  const onPencilDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = 'pencil';
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    if (dragRef.current === 'center') {
      setCenter({ x: e.clientX - offsetRef.current.dx, y: e.clientY - offsetRef.current.dy });
    } else if (dragRef.current === 'pencil') {
      const dx = e.clientX - center.x;
      const dy = e.clientY - center.y;
      setRadiusPx(Math.max(24, Math.min(340, Math.round(Math.hypot(dx, dy)))));
      setAngleDeg(Math.round((Math.atan2(dy, dx) * 180) / Math.PI));
    }
  };

  const onUp = () => {
    dragRef.current = null;
  };

  const stampToBoard = () => {
    const vpW = window.innerWidth;
    const vpH = window.innerHeight;
    const worldCx = (center.x - vpW / 2 - camera.x) / camera.zoom;
    const worldCy = (center.y - vpH / 2 - camera.y) / camera.zoom;
    const worldR = radiusPx / camera.zoom;
    const now = Date.now();

    if (arcSpan >= 359) {
      const circle: ShapeElement = {
        id: createId('shp'),
        type: 'shape',
        shapeKind: 'ellipse',
        x: worldCx - worldR,
        y: worldCy - worldR,
        width: worldR * 2,
        height: worldR * 2,
        rotation: 0,
        opacity: 1,
        strokeColor,
        fillColor: 'transparent',
        strokeWidth: Math.max(2, strokeWidth),
        lineStyle: 'solid',
        createdAt: now,
        updatedAt: now,
      };
      onStamp(circle);
    } else {
      const steps = Math.max(24, Math.round(arcSpan / 4));
      const worldPts: StrokePoint[] = [];
      for (let i = 0; i <= steps; i++) {
        const a = ((angleDeg + (i / steps) * arcSpan) * Math.PI) / 180;
        worldPts.push({
          x: worldCx + Math.cos(a) * worldR,
          y: worldCy + Math.sin(a) * worldR,
          pressure: 0.65,
        });
      }
      const box = normalizeStrokePoints(worldPts);
      const id = createId('stk');
      const arc: StrokeElement = {
        id,
        type: 'stroke',
        brush: 'pen',
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        rotation: 0,
        opacity: 1,
        points: box.points,
        color: strokeColor,
        strokeWidth: Math.max(2, strokeWidth),
        lineStyle: 'solid',
        seed: hashSeed(id),
        createdAt: now,
        updatedAt: now,
      };
      onStamp(arc);
    }
  };

  // Preview arc path
  const startRad = rad;
  const endRad = ((angleDeg + arcSpan) * Math.PI) / 180;
  const sx = center.x + Math.cos(startRad) * radiusPx;
  const sy = center.y + Math.sin(startRad) * radiusPx;
  const ex = center.x + Math.cos(endRad) * radiusPx;
  const ey = center.y + Math.sin(endRad) * radiusPx;
  const largeArc = arcSpan > 180 ? 1 : 0;

  return (
    <div className="cb-print-hide pointer-events-none fixed inset-0 z-[15] select-none">
      <svg className="h-full w-full overflow-visible">
        {/* Preview circle or arc */}
        {arcSpan >= 359 ? (
          <circle
            cx={center.x}
            cy={center.y}
            r={radiusPx}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            strokeDasharray="6 5"
            opacity="0.7"
          />
        ) : (
          <path
            d={`M ${sx} ${sy} A ${radiusPx} ${radiusPx} 0 ${largeArc} 1 ${ex} ${ey}`}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            opacity="0.8"
          />
        )}

        {/* Drafting arm */}
        <line
          x1={center.x}
          y1={center.y}
          x2={tipX}
          y2={tipY}
          stroke="#1e293b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1={center.x}
          y1={center.y}
          x2={tipX}
          y2={tipY}
          stroke="#e2e8f0"
          strokeWidth="1.5"
          strokeDasharray="2 3"
        />

        {/* Center needle pivot (draggable) */}
        <circle
          cx={center.x}
          cy={center.y}
          r={11}
          fill="#1e293b"
          stroke="#ffffff"
          strokeWidth="2.5"
          className="pointer-events-auto cursor-move"
          onPointerDown={onCenterDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
        <circle cx={center.x} cy={center.y} r={3} fill="#facc15" />

        {/* Pencil arm knob (draggable radius & start angle) */}
        <circle
          cx={tipX}
          cy={tipY}
          r={12}
          fill="#2563eb"
          stroke="#ffffff"
          strokeWidth="2.5"
          className="pointer-events-auto cursor-grab"
          onPointerDown={onPencilDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
      </svg>

      {/* Floating Compass Control Pill */}
      <div
        className="pointer-events-auto fixed flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-white shadow-xl"
        style={{ left: `${center.x}px`, top: `${Math.max(76, center.y + radiusPx + 18)}px` }}
      >
        <span className="tabular-nums text-sky-300">r = {cmVal} cm</span>
        <span className="h-3.5 w-px bg-white/25" />
        <select
          value={arcSpan}
          onChange={(e) => setArcSpan(Number(e.target.value))}
          className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] outline-none"
          aria-label="Arc size"
        >
          <option value={360} style={{ color: '#0f172a' }}>Full Circle</option>
          <option value={180} style={{ color: '#0f172a' }}>180° Arc</option>
          <option value={90} style={{ color: '#0f172a' }}>90° Arc</option>
          <option value={60} style={{ color: '#0f172a' }}>60° Arc</option>
        </select>
        <button
          type="button"
          onClick={stampToBoard}
          className="flex items-center gap-1 rounded-full bg-blue-500 px-2.5 py-1 text-[11px] font-bold hover:bg-blue-400"
        >
          <CircleDot className="h-3 w-3" />
          Draw {arcSpan >= 359 ? 'Circle' : 'Arc'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-0.5 hover:bg-rose-500/80"
          title="Close compass"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
