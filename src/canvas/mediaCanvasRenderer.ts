import type { AudioElement, EmbedElement, ImageElement, ThemeMode } from '../types/board';
import { getOrLoadImage } from './backgroundRenderer';

export function drawImageElement(
  ctx: CanvasRenderingContext2D,
  el: ImageElement,
  _theme: ThemeMode,
  onAsyncLoad?: () => void
): void {
  const img = getOrLoadImage(el.src, onAsyncLoad);
  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  if (el.flipX || el.flipY) ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  ctx.translate(-el.width / 2, -el.height / 2);

  if (!img || !img.naturalWidth || !img.naturalHeight) {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.strokeRect(0, 0, el.width, el.height);
    ctx.restore();
    return;
  }

  if (el.crop) {
    const sx = el.crop.x * img.naturalWidth;
    const sy = el.crop.y * img.naturalHeight;
    const sw = Math.max(1, el.crop.w * img.naturalWidth);
    const sh = Math.max(1, el.crop.h * img.naturalHeight);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, el.width, el.height);
  } else {
    ctx.drawImage(img, 0, 0, el.width, el.height);
  }

  ctx.restore();
}

/** Tasteful card fallback for thumbnails / minimap / PNG export */
export function drawEmbedPlaceholder(
  ctx: CanvasRenderingContext2D,
  el: EmbedElement,
  _theme: ThemeMode,
  minimal = false
): void {
  if (!minimal) return;
  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
  if (el.rotation) ctx.rotate(el.rotation);
  ctx.translate(-el.width / 2, -el.height / 2);

  ctx.fillStyle = el.embedKind === 'youtube' ? '#0f172a' : '#f8fafc';
  ctx.strokeStyle = el.embedKind === 'youtube' ? '#ef4444' : '#3b82f6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, 0, el.width, el.height, 14);
  ctx.fill();
  ctx.stroke();

  if (el.embedKind === 'youtube') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(el.width / 2 - 28, el.height / 2 - 19, 56, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(el.width / 2 - 8, el.height / 2 - 10);
    ctx.lineTo(el.width / 2 + 12, el.height / 2);
    ctx.lineTo(el.width / 2 - 8, el.height / 2 + 10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.title.slice(0, 26), el.width / 2, el.height / 2);
  }
  ctx.restore();
}

export function drawAudioPlaceholder(
  ctx: CanvasRenderingContext2D,
  el: AudioElement,
  _theme: ThemeMode,
  minimal = false
): void {
  if (!minimal) return;
  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
  if (el.rotation) ctx.rotate(el.rotation);
  ctx.translate(-el.width / 2, -el.height / 2);

  ctx.fillStyle = el.color || '#2563eb';
  ctx.beginPath();
  ctx.roundRect(0, 0, el.width, el.height, el.height / 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`♪ ${el.label.slice(0, 18)}`, el.width / 2, el.height / 2);
  ctx.restore();
}
