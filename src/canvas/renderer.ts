import type {
  BoardElement,
  BoardMode,
  BoardPage,
  Camera,
  ThemeMode,
} from '../types/board';
import { PAGE_DIMENSIONS, THEMES } from '../constants/palette';
import { getCombinedBounds } from '../geometry/bounds';
import { drawBoardBackground } from './backgroundRenderer';
import { drawStrokeElement } from './strokeRenderer';
import {
  drawConnectorElement,
  drawEquationPlaceholder,
  drawShapeElement,
  drawStickyElement,
  drawTextElement,
} from './shapeRenderer';
import {
  drawEraserCursor,
  drawLaserTrail,
  drawSelectionOverlays,
  type OverlayState,
} from './overlayRenderer';
import {
  drawAudioPlaceholder,
  drawEmbedPlaceholder,
  drawImageElement,
} from './mediaCanvasRenderer';

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  page: BoardPage;
  camera: Camera;
  theme: ThemeMode;
  mode: BoardMode;
  previewElement: BoardElement | null;
  editingElementId: string | null;
  hoverEraseIds: Set<string>;
  overlay: OverlayState;
  now: number;
  onAsyncImageLoad?: () => void;
  showEquationFallback?: boolean;
}

export function drawSingleElement(
  ctx: CanvasRenderingContext2D,
  el: BoardElement,
  theme: ThemeMode,
  opts: {
    hideText?: boolean;
    isHoverErase?: boolean;
    showEquationFallback?: boolean;
    onAsyncImageLoad?: () => void;
  } = {}
): void {
  switch (el.type) {
    case 'stroke':
      drawStrokeElement(ctx, el, theme, opts.isHoverErase);
      break;
    case 'shape':
      drawShapeElement(ctx, el, theme, opts.hideText);
      break;
    case 'connector':
      drawConnectorElement(ctx, el, theme);
      break;
    case 'sticky':
      drawStickyElement(ctx, el, theme, opts.hideText);
      break;
    case 'text':
      drawTextElement(ctx, el, theme, opts.hideText);
      break;
    case 'equation':
      drawEquationPlaceholder(ctx, el, theme, Boolean(opts.showEquationFallback));
      break;
    case 'image':
      drawImageElement(ctx, el, theme, opts.onAsyncImageLoad);
      break;
    case 'embed':
      drawEmbedPlaceholder(ctx, el, theme, Boolean(opts.showEquationFallback));
      break;
    case 'audio':
      drawAudioPlaceholder(ctx, el, theme, Boolean(opts.showEquationFallback));
      break;
  }
}

export function renderScene(opts: RenderFrameOptions): void {
  const {
    ctx,
    width,
    height,
    dpr,
    page,
    camera,
    theme,
    mode,
    previewElement,
    editingElementId,
    hoverEraseIds,
    overlay,
    now,
    onAsyncImageLoad,
    showEquationFallback,
  } = opts;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1) Desk / Board background + patterns + image
  drawBoardBackground(ctx, width, height, camera, page.background, theme, mode, onAsyncImageLoad);

  // 2) World transform
  ctx.save();
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
  ctx.scale(camera.zoom, camera.zoom);

  // Clip elements cleanly to page bounds only when presenting in fixed Deck mode
  const pageDims = PAGE_DIMENSIONS[mode];
  if (pageDims && overlay.isPresenting) {
    ctx.beginPath();
    ctx.rect(-pageDims.width / 2, -pageDims.height / 2, pageDims.width, pageDims.height);
    ctx.clip();
  }

  for (const el of page.elements) {
    drawSingleElement(ctx, el, theme, {
      hideText: el.id === editingElementId,
      isHoverErase: hoverEraseIds.has(el.id),
      showEquationFallback,
      onAsyncImageLoad,
    });
  }

  if (previewElement) {
    drawSingleElement(ctx, previewElement, theme, {
      showEquationFallback: true,
    });
  }

  // 3) Interactive selection / lasso / marquee / anchor / laser / eraser overlays
  drawSelectionOverlays(ctx, page.elements, overlay, camera.zoom, theme);
  drawLaserTrail(ctx, overlay.laserPoints, now, camera.zoom);
  drawEraserCursor(ctx, overlay.eraserCursor, camera.zoom, theme);

  ctx.restore();
  ctx.restore();
}

/** Fast thumbnail renderer for slide sidebar & minimap */
export function renderPageThumbnail(
  canvas: HTMLCanvasElement,
  page: BoardPage,
  theme: ThemeMode,
  mode: BoardMode
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const palette = THEMES[theme];
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = page.background.color || palette.boardBg;
  ctx.fillRect(0, 0, w, h);

  const pageDims = PAGE_DIMENSIONS[mode];
  let camera: Camera = { x: 0, y: 0, zoom: 1 };
  if (pageDims) {
    const scale = Math.min(w / pageDims.width, h / pageDims.height);
    camera = { x: 0, y: 0, zoom: scale };
  } else {
    const b = getCombinedBounds(page.elements);
    if (b) {
      const pad = 40;
      const scale = Math.min(w / (b.width + pad * 2), h / (b.height + pad * 2), 0.35);
      camera = {
        x: -(b.x + b.width / 2) * scale,
        y: -(b.y + b.height / 2) * scale,
        zoom: Math.max(0.05, scale),
      };
    } else {
      camera = { x: 0, y: 0, zoom: 0.14 };
    }
  }

  ctx.save();
  ctx.translate(w / 2 + camera.x, h / 2 + camera.y);
  ctx.scale(camera.zoom, camera.zoom);

  // Hint coordinate axes or music/ruled lines subtly in thumbnails
  if (page.background.pattern === 'cartesian') {
    const spanX = pageDims ? pageDims.width / 2 : 900;
    const spanY = pageDims ? pageDims.height / 2 : 600;
    ctx.strokeStyle = palette.axisLine;
    ctx.lineWidth = Math.max(1.5, 1.5 / camera.zoom);
    ctx.beginPath();
    ctx.moveTo(-spanX, 0);
    ctx.lineTo(spanX, 0);
    ctx.moveTo(0, -spanY);
    ctx.lineTo(0, spanY);
    ctx.stroke();
  }

  for (const el of page.elements) {
    drawSingleElement(ctx, el, theme, { showEquationFallback: true });
  }
  ctx.restore();
  ctx.restore();
}
