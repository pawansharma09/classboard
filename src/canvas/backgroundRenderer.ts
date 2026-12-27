import type { BoardMode, Camera, PageBackground, ThemeMode } from '../types/board';
import { PAGE_DIMENSIONS, THEMES } from '../constants/palette';
import { seededRandom } from '../geometry/math';

let cachedChalkPatternCanvas: HTMLCanvasElement | null = null;
const imageCache = new Map<string, { img: HTMLImageElement; loaded: boolean }>();

function getChalkNoiseCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedChalkPatternCanvas) return cachedChalkPatternCanvas;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const rng = seededRandom(1984);
  for (let i = 0; i < 900; i++) {
    const x = rng() * 160;
    const y = rng() * 160;
    const r = 0.5 + rng() * 1.4;
    const light = rng() > 0.4;
    ctx.fillStyle = light ? `rgba(250, 246, 232, ${0.015 + rng() * 0.025})` : `rgba(8, 22, 16, ${0.03 + rng() * 0.035})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  cachedChalkPatternCanvas = c;
  return c;
}

export function getOrLoadImage(url: string, onLoad?: () => void): HTMLImageElement | null {
  const existing = imageCache.get(url);
  if (existing) {
    return existing.loaded ? existing.img : null;
  }
  const img = new Image();
  const entry = { img, loaded: false };
  imageCache.set(url, entry);
  img.onload = () => {
    entry.loaded = true;
    onLoad?.();
  };
  img.src = url;
  return null;
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  bg: PageBackground,
  theme: ThemeMode,
  worldLeft: number,
  worldTop: number,
  worldRight: number,
  worldBottom: number,
  zoom: number
): void {
  if (bg.pattern === 'blank') return;
  const palette = THEMES[theme];
  const baseStep = Math.max(18, bg.gridSpacing || 32);

  // Adapt density lightly at very low zoom so patterns never turn into muddy blocks
  let step = baseStep;
  if (zoom < 0.3) step = baseStep * 4;
  else if (zoom < 0.55) step = baseStep * 2;

  ctx.save();

  if (bg.pattern === 'dotted') {
    const r = Math.max(1.1, Math.min(2.4, 1.65 / Math.sqrt(Math.max(zoom, 0.25))));
    const startX = Math.floor(worldLeft / step) * step;
    const startY = Math.floor(worldTop / step) * step;
    ctx.fillStyle = palette.gridDot;
    for (let x = startX; x <= worldRight; x += step) {
      for (let y = startY; y <= worldBottom; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bg.pattern === 'grid') {
    const startX = Math.floor(worldLeft / step) * step;
    const startY = Math.floor(worldTop / step) * step;
    const minorW = 1 / Math.max(zoom, 0.35);
    ctx.lineWidth = minorW;

    ctx.strokeStyle = palette.gridMinor;
    ctx.beginPath();
    for (let x = startX; x <= worldRight; x += step) {
      if (Math.round(x / step) % 4 === 0) continue;
      ctx.moveTo(x, worldTop);
      ctx.lineTo(x, worldBottom);
    }
    for (let y = startY; y <= worldBottom; y += step) {
      if (Math.round(y / step) % 4 === 0) continue;
      ctx.moveTo(worldLeft, y);
      ctx.lineTo(worldRight, y);
    }
    ctx.stroke();

    ctx.strokeStyle = palette.gridMajor;
    ctx.beginPath();
    for (let x = startX; x <= worldRight; x += step) {
      if (Math.round(x / step) % 4 !== 0) continue;
      ctx.moveTo(x, worldTop);
      ctx.lineTo(x, worldBottom);
    }
    for (let y = startY; y <= worldBottom; y += step) {
      if (Math.round(y / step) % 4 !== 0) continue;
      ctx.moveTo(worldLeft, y);
      ctx.lineTo(worldRight, y);
    }
    ctx.stroke();
  } else if (bg.pattern === 'ruled') {
    const lineGap = step * 1.15;
    const startY = Math.floor(worldTop / lineGap) * lineGap;
    ctx.strokeStyle = palette.gridMajor;
    ctx.lineWidth = 1 / Math.max(zoom, 0.35);
    ctx.beginPath();
    for (let y = startY; y <= worldBottom; y += lineGap) {
      ctx.moveTo(worldLeft, y);
      ctx.lineTo(worldRight, y);
    }
    ctx.stroke();

    // Subtle notebook margin line near x = 88
    if (worldLeft <= 88 && worldRight >= 88) {
      ctx.strokeStyle = palette.marginLine;
      ctx.lineWidth = 1.5 / Math.max(zoom, 0.35);
      ctx.beginPath();
      ctx.moveTo(88, worldTop);
      ctx.lineTo(88, worldBottom);
      ctx.stroke();
    }
  } else if (bg.pattern === 'isometric') {
    const dx = step * Math.sqrt(3);
    const dy = step;
    const span = (worldBottom - worldTop) / Math.sqrt(3) + dx * 2;
    ctx.strokeStyle = palette.gridMinor;
    ctx.lineWidth = 1 / Math.max(zoom, 0.35);
    ctx.beginPath();

    // Vertical lines
    const startX = Math.floor(worldLeft / (dx / 2)) * (dx / 2);
    for (let x = startX; x <= worldRight; x += dx / 2) {
      ctx.moveTo(x, worldTop);
      ctx.lineTo(x, worldBottom);
    }

    // Diagonal lines (+30 and -30 deg)
    const startK = Math.floor((worldTop - worldRight / Math.sqrt(3)) / dy) - 2;
    const endK = Math.ceil((worldBottom - worldLeft / Math.sqrt(3)) / dy) + 2;
    for (let k = startK; k <= endK; k++) {
      const y0 = k * dy;
      ctx.moveTo(worldLeft, y0 + worldLeft / Math.sqrt(3));
      ctx.lineTo(worldRight, y0 + worldRight / Math.sqrt(3));
    }
    const startK2 = Math.floor((worldTop + worldLeft / Math.sqrt(3)) / dy) - 2;
    const endK2 = Math.ceil((worldBottom + worldRight / Math.sqrt(3)) / dy) + 2;
    for (let k = startK2; k <= endK2; k++) {
      const y0 = k * dy;
      ctx.moveTo(worldLeft, y0 - worldLeft / Math.sqrt(3));
      ctx.lineTo(worldRight, y0 - worldRight / Math.sqrt(3));
    }
    void span;
    ctx.stroke();
  } else if (bg.pattern === 'cartesian') {
    const originX = Math.round((worldLeft + worldRight) / 2 / step) * step;
    const originY = Math.round((worldTop + worldBottom) / 2 / step) * step;
    const useOriginX = worldLeft < 0 && worldRight > 0 ? 0 : originX;
    const useOriginY = worldTop < 0 && worldBottom > 0 ? 0 : originY;

    // Minor grid
    const startX = Math.floor(worldLeft / step) * step;
    const startY = Math.floor(worldTop / step) * step;
    ctx.strokeStyle = palette.gridMinor;
    ctx.lineWidth = 1 / Math.max(zoom, 0.35);
    ctx.beginPath();
    for (let x = startX; x <= worldRight; x += step) {
      ctx.moveTo(x, worldTop);
      ctx.lineTo(x, worldBottom);
    }
    for (let y = startY; y <= worldBottom; y += step) {
      ctx.moveTo(worldLeft, y);
      ctx.lineTo(worldRight, y);
    }
    ctx.stroke();

    // Principal X and Y axes
    const axisW = Math.max(1.6, 2 / Math.max(zoom, 0.5));
    ctx.strokeStyle = palette.axisLine;
    ctx.lineWidth = axisW;
    ctx.beginPath();
    ctx.moveTo(worldLeft, useOriginY);
    ctx.lineTo(worldRight, useOriginY);
    ctx.moveTo(useOriginX, worldTop);
    ctx.lineTo(useOriginX, worldBottom);
    ctx.stroke();

    // Crisp axis ticks and numeric labels
    const labelStep = step * 2;
    const fontSize = Math.max(10, Math.min(13, 11.5 / Math.sqrt(Math.max(zoom, 0.35))));
    ctx.fillStyle = palette.axisText;
    ctx.font = `500 ${fontSize}px "Inter", ui-sans-serif, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const tickH = 4 / Math.max(zoom, 0.5);

    const xStart = Math.floor((worldLeft - useOriginX) / labelStep) * labelStep;
    const xEnd = Math.ceil((worldRight - useOriginX) / labelStep) * labelStep;
    for (let dx = xStart; dx <= xEnd; dx += labelStep) {
      if (dx === 0) continue;
      const x = useOriginX + dx;
      ctx.beginPath();
      ctx.moveTo(x, useOriginY - tickH);
      ctx.lineTo(x, useOriginY + tickH);
      ctx.stroke();
      ctx.fillText(String(Math.round(dx / step)), x, useOriginY + tickH + 3);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yStart = Math.floor((worldTop - useOriginY) / labelStep) * labelStep;
    const yEnd = Math.ceil((worldBottom - useOriginY) / labelStep) * labelStep;
    for (let dy = yStart; dy <= yEnd; dy += labelStep) {
      if (dy === 0) continue;
      const y = useOriginY + dy;
      ctx.beginPath();
      ctx.moveTo(useOriginX - tickH, y);
      ctx.lineTo(useOriginX + tickH, y);
      ctx.stroke();
      ctx.fillText(String(Math.round(-dy / step)), useOriginX - tickH - 5, y);
    }

    // Origin label & X/Y tags
    ctx.font = `600 ${fontSize + 1}px "Lora", Georgia, serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('0', useOriginX - 6, useOriginY + 5);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('x', worldRight - 10, useOriginY - 8);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('y', useOriginX + 8, worldTop + 8);
  } else if (bg.pattern === 'music') {
    const lineGap = Math.max(9, step * 0.34);
    const staffBlock = lineGap * 9.5;
    const startBlock = Math.floor(worldTop / staffBlock) * staffBlock;
    ctx.strokeStyle = palette.staffLine;
    ctx.lineWidth = Math.max(1, 1.15 / Math.max(zoom, 0.35));
    ctx.beginPath();
    for (let baseY = startBlock; baseY <= worldBottom; baseY += staffBlock) {
      for (let i = 0; i < 5; i++) {
        const y = baseY + i * lineGap + lineGap * 2;
        ctx.moveTo(worldLeft, y);
        ctx.lineTo(worldRight, y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawBackgroundImage(
  ctx: CanvasRenderingContext2D,
  bg: PageBackground,
  targetX: number,
  targetY: number,
  targetW: number,
  targetH: number,
  onAsyncLoad?: () => void
): void {
  if (!bg.imageUrl) return;
  const img = getOrLoadImage(bg.imageUrl, onAsyncLoad);
  if (!img || !img.naturalWidth || !img.naturalHeight) return;

  ctx.save();
  ctx.globalAlpha = bg.imageOpacity ?? 0.9;
  const fit = bg.imageFit || 'contain';
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = targetW / targetH;
  let drawW = targetW;
  let drawH = targetH;
  let drawX = targetX;
  let drawY = targetY;

  if (fit === 'contain') {
    if (imgRatio > boxRatio) {
      drawH = targetW / imgRatio;
      drawY = targetY + (targetH - drawH) / 2;
    } else {
      drawW = targetH * imgRatio;
      drawX = targetX + (targetW - drawW) / 2;
    }
  } else {
    if (imgRatio > boxRatio) {
      drawW = targetH * imgRatio;
      drawX = targetX + (targetW - drawW) / 2;
    } else {
      drawH = targetW / imgRatio;
      drawY = targetY + (targetH - drawH) / 2;
    }
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export function drawBoardBackground(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  camera: Camera,
  bg: PageBackground,
  theme: ThemeMode,
  mode: BoardMode,
  onAsyncImageLoad?: () => void
): void {
  const palette = THEMES[theme];
  const boardFill = bg.color || palette.boardBg;
  const pageDims = PAGE_DIMENSIONS[mode];

  if (!pageDims) {
    // Infinite canvas fills entire viewport
    ctx.fillStyle = boardFill;
    ctx.fillRect(0, 0, viewportW, viewportH);

    // Subtle chalk slate grain for Classic Chalkboard theme
    if (theme === 'chalkboard' && !bg.color) {
      const grain = getChalkNoiseCanvas();
      if (grain) {
        const pat = ctx.createPattern(grain, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, viewportW, viewportH);
        }
      }
    }

    ctx.save();
    ctx.translate(viewportW / 2 + camera.x, viewportH / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    const worldLeft = -(viewportW / 2 + camera.x) / camera.zoom;
    const worldTop = -(viewportH / 2 + camera.y) / camera.zoom;
    const worldRight = worldLeft + viewportW / camera.zoom;
    const worldBottom = worldTop + viewportH / camera.zoom;

    drawBackgroundImage(ctx, bg, -640, -360, 1280, 720, onAsyncImageLoad);
    drawPattern(ctx, bg, theme, worldLeft, worldTop, worldRight, worldBottom, camera.zoom);
    ctx.restore();
    return;
  }

  // Fixed Deck / Page modes (16:9, A4, Free)
  ctx.fillStyle = palette.deskBg;
  ctx.fillRect(0, 0, viewportW, viewportH);

  ctx.save();
  ctx.translate(viewportW / 2 + camera.x, viewportH / 2 + camera.y);
  ctx.scale(camera.zoom, camera.zoom);

  const px = -pageDims.width / 2;
  const py = -pageDims.height / 2;

  // Slide drop shadow
  ctx.save();
  ctx.shadowColor = theme === 'light' ? 'rgba(15, 23, 42, 0.16)' : 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = boardFill;
  ctx.fillRect(px, py, pageDims.width, pageDims.height);
  ctx.restore();

  // Clip patterns & image to slide sheet
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pageDims.width, pageDims.height);
  ctx.clip();

  if (theme === 'chalkboard' && !bg.color) {
    const grain = getChalkNoiseCanvas();
    if (grain) {
      const pat = ctx.createPattern(grain, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(px, py, pageDims.width, pageDims.height);
      }
    }
  }

  drawBackgroundImage(ctx, bg, px, py, pageDims.width, pageDims.height, onAsyncImageLoad);
  drawPattern(ctx, bg, theme, px, py, px + pageDims.width, py + pageDims.height, camera.zoom);
  ctx.restore();

  // Crisp subtle page frame border
  ctx.strokeStyle = palette.slideBorder;
  ctx.lineWidth = Math.max(1, (theme === 'chalkboard' ? 4 : 1.2) / Math.max(camera.zoom, 0.4));
  ctx.strokeRect(px, py, pageDims.width, pageDims.height);

  ctx.restore();
}
