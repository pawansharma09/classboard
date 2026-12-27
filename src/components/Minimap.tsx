import React, { useEffect, useRef } from 'react';
import type { BoardMode, BoardPage, Camera, ThemeMode } from '../types/board';
import { PAGE_DIMENSIONS, THEMES } from '../constants/palette';
import { getCombinedBounds } from '../geometry/bounds';
import { drawSingleElement } from '../canvas/renderer';

interface MinimapProps {
  open: boolean;
  page: BoardPage;
  camera: Camera;
  viewport: { w: number; h: number };
  theme: ThemeMode;
  mode: BoardMode;
  onPanToWorld: (worldX: number, worldY: number) => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  open,
  page,
  camera,
  viewport,
  theme,
  mode,
  onPanToWorld,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mapBoundsRef = useRef({ minX: -640, minY: -360, width: 1280, height: 720, scale: 0.14 });
  const draggingRef = useRef(false);

  const width = 188;
  const height = 116;

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims = PAGE_DIMENSIONS[mode];
    const elBounds = getCombinedBounds(page.elements);

    // Current viewport rectangle in world space
    const vpLeft = -(viewport.w / 2 + camera.x) / camera.zoom;
    const vpTop = -(viewport.h / 2 + camera.y) / camera.zoom;
    const vpW = viewport.w / camera.zoom;
    const vpH = viewport.h / camera.zoom;

    let minX = vpLeft;
    let minY = vpTop;
    let maxX = vpLeft + vpW;
    let maxY = vpTop + vpH;

    if (dims) {
      minX = Math.min(minX, -dims.width / 2);
      minY = Math.min(minY, -dims.height / 2);
      maxX = Math.max(maxX, dims.width / 2);
      maxY = Math.max(maxY, dims.height / 2);
    }
    if (elBounds) {
      minX = Math.min(minX, elBounds.x);
      minY = Math.min(minY, elBounds.y);
      maxX = Math.max(maxX, elBounds.x + elBounds.width);
      maxY = Math.max(maxY, elBounds.y + elBounds.height);
    }

    const pad = 120;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;
    const worldW = Math.max(400, maxX - minX);
    const worldH = Math.max(260, maxY - minY);
    const scale = Math.min(width / worldW, height / worldH);
    const ox = (width - worldW * scale) / 2;
    const oy = (height - worldH * scale) / 2;

    mapBoundsRef.current = { minX, minY, width: worldW, height: worldH, scale };

    const palette = THEMES[theme];
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.deskBg;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(ox - minX * scale, oy - minY * scale);
    ctx.scale(scale, scale);

    if (dims) {
      ctx.fillStyle = page.background.color || palette.boardBg;
      ctx.fillRect(-dims.width / 2, -dims.height / 2, dims.width, dims.height);
    }

    for (const el of page.elements) {
      drawSingleElement(ctx, el, theme, { showEquationFallback: true });
    }

    // Live viewport indicator box
    ctx.fillStyle = theme === 'chalkboard' ? 'rgba(229, 183, 105, 0.14)' : 'rgba(37, 99, 235, 0.12)';
    ctx.strokeStyle = theme === 'chalkboard' ? '#e5b769' : '#2563eb';
    ctx.lineWidth = Math.max(1.5 / scale, 2);
    ctx.fillRect(vpLeft, vpTop, vpW, vpH);
    ctx.strokeRect(vpLeft, vpTop, vpW, vpH);

    ctx.restore();
  }, [open, page, camera, viewport, theme, mode]);

  if (!open) return null;

  const panFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { minX, minY, width: worldW, height: worldH, scale } = mapBoundsRef.current;
    const ox = (width - worldW * scale) / 2;
    const oy = (height - worldH * scale) / 2;
    const wx = (sx - ox) / scale + minX;
    const wy = (sy - oy) / scale + minY;
    onPanToWorld(wx, wy);
  };

  return (
    <div className="cb-print-hide cb-panel cb-animate-pop fixed bottom-[60px] right-3 z-20 overflow-hidden rounded-2xl p-1.5">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block cursor-pointer rounded-xl"
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          panFromEvent(e);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) panFromEvent(e);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
      />
    </div>
  );
};
