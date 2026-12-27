import React, { useEffect, useRef, useState } from 'react';
import { Plus, Stamp, Trash2 } from 'lucide-react';
import { compileMathExpression } from '../../geometry/mathExpression';

interface EquationRow {
  id: string;
  expr: string;
  color: string;
}

const CURVE_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c'];

interface GraphingPlotterProps {
  onStampGraph: (dataUrl: string, width: number, height: number) => void;
}

export const GraphingPlotter: React.FC<GraphingPlotterProps> = ({ onStampGraph }) => {
  const [rows, setRows] = useState<EquationRow[]>([
    { id: '1', expr: 'y = x^2 - 3x + 2', color: CURVE_COLORS[0] },
    { id: '2', expr: 'y = sin(x) * 2', color: CURVE_COLORS[1] },
  ]);
  const [xRange, setXRange] = useState(6);
  const [yRange, setYRange] = useState(6);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawGraph = (canvas: HTMLCanvasElement, scale = 1) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Clean crisp white graph surface
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const toPxX = (x: number) => ((x + xRange) / (xRange * 2)) * w;
    const toPxY = (y: number) => ((yRange - y) / (yRange * 2)) * h;

    // Minor grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1 * scale;
    const stepX = xRange <= 8 ? 1 : 2;
    const stepY = yRange <= 8 ? 1 : 2;
    ctx.beginPath();
    for (let x = -Math.floor(xRange); x <= Math.floor(xRange); x += stepX) {
      const px = toPxX(x);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    }
    for (let y = -Math.floor(yRange); y <= Math.floor(yRange); y += stepY) {
      const py = toPxY(y);
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
    }
    ctx.stroke();

    // Principal X & Y axes
    const ox = toPxX(0);
    const oy = toPxY(0);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(w, oy);
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, h);
    ctx.stroke();

    // Axis ticks & labels
    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(9 * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = -Math.floor(xRange) + 1; x <= Math.floor(xRange) - 1; x += stepX * 2) {
      if (x === 0) continue;
      ctx.fillText(String(x), toPxX(x), oy + 4 * scale);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = -Math.floor(yRange) + 1; y <= Math.floor(yRange) - 1; y += stepY * 2) {
      if (y === 0) continue;
      ctx.fillText(String(y), ox - 5 * scale, toPxY(y));
    }

    // Smooth curves
    rows.forEach((row) => {
      if (!row.expr.trim()) return;
      let fn: (vars?: Record<string, number>) => number;
      try {
        fn = compileMathExpression(row.expr);
      } catch {
        return;
      }
      ctx.strokeStyle = row.color;
      ctx.lineWidth = 2.6 * scale;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let started = false;
      const samples = Math.min(500, w);
      for (let i = 0; i <= samples; i++) {
        const x = -xRange + (i / samples) * (xRange * 2);
        let y: number;
        try {
          y = fn({ x });
        } catch {
          started = false;
          continue;
        }
        if (!Number.isFinite(y) || Math.abs(y) > yRange * 4) {
          started = false;
          continue;
        }
        const px = toPxX(x);
        const py = toPxY(y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    });

    // Subtle formula legend on stamped graph
    if (scale > 1.2) {
      ctx.font = `700 ${Math.round(11 * scale)}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      let ly = 10 * scale;
      rows.forEach((row) => {
        if (!row.expr.trim()) return;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillRect(8 * scale, ly - 2 * scale, ctx.measureText(row.expr).width + 10 * scale, 16 * scale);
        ctx.fillStyle = row.color;
        ctx.fillText(row.expr, 13 * scale, ly);
        ly += 18 * scale;
      });
    }
  };

  useEffect(() => {
    if (canvasRef.current) drawGraph(canvasRef.current, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, xRange, yRange]);

  const handleStamp = () => {
    const out = document.createElement('canvas');
    out.width = 760;
    out.height = 520;
    drawGraph(out, 2);
    onStampGraph(out.toDataURL('image/png'), 480, 328);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="overflow-hidden rounded-2xl border border-slate-300 shadow-inner">
        <canvas ref={canvasRef} width={280} height={192} className="block w-full" />
      </div>

      {/* Equation list */}
      <div className="flex flex-col gap-1.5">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: row.color }} />
            <input
              type="text"
              value={row.expr}
              onChange={(e) =>
                setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, expr: e.target.value } : r)))
              }
              placeholder="e.g. y = x^2 - 2"
              className="min-w-0 flex-1 rounded-lg border bg-transparent px-2 py-1 font-mono text-xs outline-none"
              style={{ borderColor: 'var(--cb-border-strong)' }}
            />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                className="cb-btn flex h-7 w-7 items-center justify-center rounded-lg text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        {rows.length < 5 && (
          <button
            type="button"
            onClick={() =>
              setRows((prev) => [
                ...prev,
                { id: String(Date.now()), expr: 'y = cos(x)', color: CURVE_COLORS[prev.length % CURVE_COLORS.length] },
              ])
            }
            className="cb-btn flex items-center justify-center gap-1 rounded-lg border border-dashed py-1 text-[11px] font-semibold"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            <Plus className="h-3 w-3" />
            Add curve
          </button>
        )}
      </div>

      {/* Bounds sliders */}
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <label className="flex flex-col gap-0.5">
          <span className="opacity-70">X Range: ±{xRange}</span>
          <input
            type="range"
            min={3}
            max={16}
            value={xRange}
            onChange={(e) => setXRange(Number(e.target.value))}
            className="cb-slider"
          />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="opacity-70">Y Range: ±{yRange}</span>
          <input
            type="range"
            min={3}
            max={16}
            value={yRange}
            onChange={(e) => setYRange(Number(e.target.value))}
            className="cb-slider"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={handleStamp}
        className="cb-btn-solid-accent flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
      >
        <Stamp className="h-4 w-4" />
        Place Graph on Board
      </button>
    </div>
  );
};
