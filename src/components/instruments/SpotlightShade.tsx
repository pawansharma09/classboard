import React, { useRef, useState } from 'react';
import { Circle, GripHorizontal, MoveHorizontal, MoveVertical, Square, X } from 'lucide-react';

interface SpotlightShadeProps {
  spotlightOpen: boolean;
  onCloseSpotlight: () => void;
  shadeOpen: boolean;
  onCloseShade: () => void;
}

export const SpotlightShade: React.FC<SpotlightShadeProps> = ({
  spotlightOpen,
  onCloseSpotlight,
  shadeOpen,
  onCloseShade,
}) => {
  // Spotlight state
  const [spot, setSpot] = useState({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    w: 320,
    h: 220,
    shape: 'circle' as 'circle' | 'rect',
    dim: 0.78,
  });
  const spotDragRef = useRef<'move' | 'resize' | null>(null);
  const spotStartRef = useRef({ mx: 0, my: 0, x: 0, y: 0, w: 0, h: 0 });

  // Screen Shade / Curtain state
  const [shadeAxis, setShadeAxis] = useState<'vertical' | 'horizontal'>('vertical');
  const [shadePos, setShadePos] = useState(0.5);
  const shadeDragRef = useRef(false);

  return (
    <>
      {/* SPOTLIGHT FOCUS BEAM */}
      {spotlightOpen && (
        <div className="cb-print-hide fixed inset-0 z-[25] pointer-events-none select-none">
          <svg className="h-full w-full">
            <defs>
              <mask id="cb-spotlight-mask">
                <rect width="100%" height="100%" fill="white" />
                {spot.shape === 'circle' ? (
                  <ellipse cx={spot.x} cy={spot.y} rx={spot.w / 2} ry={spot.h / 2} fill="black" />
                ) : (
                  <rect
                    x={spot.x - spot.w / 2}
                    y={spot.y - spot.h / 2}
                    width={spot.w}
                    height={spot.h}
                    rx="18"
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`rgba(2, 6, 23, ${spot.dim})`}
              mask="url(#cb-spotlight-mask)"
            />
          </svg>

          {/* Draggable ring border */}
          <div
            className="pointer-events-auto absolute cursor-move border-2 border-amber-300/90 shadow-[0_0_24px_rgba(251,191,36,0.4)]"
            style={{
              left: `${spot.x - spot.w / 2}px`,
              top: `${spot.y - spot.h / 2}px`,
              width: `${spot.w}px`,
              height: `${spot.h}px`,
              borderRadius: spot.shape === 'circle' ? '9999px' : '18px',
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              spotDragRef.current = 'move';
              spotStartRef.current = { mx: e.clientX, my: e.clientY, x: spot.x, y: spot.y, w: spot.w, h: spot.h };
            }}
            onPointerMove={(e) => {
              if (spotDragRef.current === 'move') {
                setSpot((s) => ({
                  ...s,
                  x: spotStartRef.current.x + (e.clientX - spotStartRef.current.mx),
                  y: spotStartRef.current.y + (e.clientY - spotStartRef.current.my),
                }));
              } else if (spotDragRef.current === 'resize') {
                setSpot((s) => ({
                  ...s,
                  w: Math.max(90, spotStartRef.current.w + (e.clientX - spotStartRef.current.mx) * 2),
                  h: Math.max(90, spotStartRef.current.h + (e.clientY - spotStartRef.current.my) * 2),
                }));
              }
            }}
            onPointerUp={() => {
              spotDragRef.current = null;
            }}
          >
            {/* Corner resize handle */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                spotDragRef.current = 'resize';
                spotStartRef.current = { mx: e.clientX, my: e.clientY, x: spot.x, y: spot.y, w: spot.w, h: spot.h };
              }}
              onPointerMove={(e) => {
                if (spotDragRef.current !== 'resize') return;
                e.stopPropagation();
                setSpot((s) => ({
                  ...s,
                  w: Math.max(90, spotStartRef.current.w + (e.clientX - spotStartRef.current.mx) * 2),
                  h: Math.max(90, spotStartRef.current.h + (e.clientY - spotStartRef.current.my) * 2),
                }));
              }}
              onPointerUp={() => {
                spotDragRef.current = null;
              }}
              className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full border-2 border-white bg-amber-400 shadow"
              title="Drag to resize beam"
            />
          </div>

          {/* Spotlight controls pill */}
          <div className="pointer-events-auto fixed bottom-16 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xl">
            <button
              type="button"
              onClick={() => setSpot((s) => ({ ...s, shape: 'circle' }))}
              className={`rounded-full p-1.5 ${spot.shape === 'circle' ? 'bg-amber-400 text-slate-900' : 'hover:bg-white/15'}`}
              title="Round beam"
            >
              <Circle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSpot((s) => ({ ...s, shape: 'rect' }))}
              className={`rounded-full p-1.5 ${spot.shape === 'rect' ? 'bg-amber-400 text-slate-900' : 'hover:bg-white/15'}`}
              title="Box beam"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min={40}
              max={95}
              value={Math.round(spot.dim * 100)}
              onChange={(e) => setSpot((s) => ({ ...s, dim: Number(e.target.value) / 100 }))}
              className="w-20 accent-amber-400"
              title="Screen dimness"
            />
            <button
              type="button"
              onClick={onCloseSpotlight}
              className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 hover:bg-rose-500"
            >
              <X className="h-3.5 w-3.5" />
              Off
            </button>
          </div>
        </div>
      )}

      {/* SCREEN SHADE / REVEAL CURTAIN */}
      {shadeOpen && (
        <div
          className="cb-print-hide fixed z-[26] select-none bg-slate-800/95 shadow-2xl backdrop-blur-sm"
          style={
            shadeAxis === 'vertical'
              ? {
                  left: 0,
                  right: 0,
                  bottom: 0,
                  top: `${Math.round(shadePos * 100)}%`,
                }
              : {
                  top: 0,
                  bottom: 0,
                  right: 0,
                  left: `${Math.round(shadePos * 100)}%`,
                }
          }
        >
          {/* Draggable curtain handle bar */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              shadeDragRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!shadeDragRef.current) return;
              const next =
                shadeAxis === 'vertical'
                  ? Math.max(0.08, Math.min(0.92, e.clientY / window.innerHeight))
                  : Math.max(0.08, Math.min(0.92, e.clientX / window.innerWidth));
              setShadePos(next);
            }}
            onPointerUp={() => {
              shadeDragRef.current = false;
            }}
            className={`flex items-center justify-center bg-amber-400/90 text-slate-900 shadow ${
              shadeAxis === 'vertical'
                ? 'h-5 w-full cursor-ns-resize'
                : 'h-full w-5 cursor-ew-resize'
            }`}
            title="Drag curtain to reveal answers"
          >
            <GripHorizontal className={`h-4 w-4 ${shadeAxis === 'horizontal' ? 'rotate-90' : ''}`} />
          </div>

          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-slate-200">
            <p className="text-sm font-semibold opacity-75">
              Drag the gold edge to reveal the board
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShadeAxis((a) => (a === 'vertical' ? 'horizontal' : 'vertical'));
                  setShadePos(0.5);
                }}
                className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
              >
                {shadeAxis === 'vertical' ? (
                  <>
                    <MoveHorizontal className="h-3.5 w-3.5" />
                    Side Curtain
                  </>
                ) : (
                  <>
                    <MoveVertical className="h-3.5 w-3.5" />
                    Top Curtain
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onCloseShade}
                className="flex items-center gap-1.5 rounded-full bg-rose-500/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                <X className="h-3.5 w-3.5" />
                Remove Shade
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
