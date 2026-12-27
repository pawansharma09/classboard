import type { LineStyle, StrokeElement, StrokePoint, ThemeMode } from '../types/board';
import { THEMES, resolveBoardColor } from '../constants/palette';
import { seededRandom } from '../geometry/math';

export function getLineDash(style: LineStyle, width: number): number[] {
  const w = Math.max(width, 1.5);
  if (style === 'dashed') return [w * 3.4, w * 2.2];
  if (style === 'dotted') return [Math.max(1, w * 0.25), w * 2.1];
  return [];
}

/** Build a smooth curve path using quadratic midpoint interpolation (Catmull-Rom smooth feel) */
export function traceSmoothCenterPath(ctx: CanvasRenderingContext2D, pts: StrokePoint[]): void {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[0].x + 0.01, pts[0].y);
    return;
  }
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/** Smoothly resample & interpolate control points using Catmull-Rom spline for ribbon strokes */
function resampleSmoothPoints(pts: StrokePoint[]): StrokePoint[] {
  if (pts.length < 3) return pts;
  const out: StrokePoint[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = segLen > 14 ? Math.min(6, Math.ceil(segLen / 7)) : segLen > 5 ? 2 : 1;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      // Uniform Catmull-Rom interpolation
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const pressure = p1.pressure + (p2.pressure - p1.pressure) * t;
      out.push({ x, y, pressure });
    }
  }
  return out;
}

/** Draw variable-width filled ribbon polygon with rounded start/end caps */
function drawVariableWidthRibbon(
  ctx: CanvasRenderingContext2D,
  pts: StrokePoint[],
  baseWidth: number,
  color: string,
  radiusFn: (p: StrokePoint, tx: number, ty: number, i: number) => number
): void {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    const r = Math.max(0.6, radiusFn(pts[0], 1, 0, 0));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const smooth = resampleSmoothPoints(pts);
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];

  for (let i = 0; i < smooth.length; i++) {
    const prev = smooth[Math.max(0, i - 1)];
    const next = smooth[Math.min(smooth.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty);
    if (len < 1e-4) {
      tx = 1;
      ty = 0;
    } else {
      tx /= len;
      ty /= len;
    }
    const nx = -ty;
    const ny = tx;
    const r = Math.max(0.45, Math.min(baseWidth * 1.4, radiusFn(smooth[i], tx, ty, i)));
    left.push({ x: smooth[i].x + nx * r, y: smooth[i].y + ny * r });
    right.push({ x: smooth[i].x - nx * r, y: smooth[i].y - ny * r });
  }

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i++) {
    const prev = left[i - 1];
    const curr = left[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
  }
  ctx.lineTo(left[left.length - 1].x, left[left.length - 1].y);

  // Rounded end cap
  const last = smooth[smooth.length - 1];
  const prevEnd = smooth[smooth.length - 2];
  const endAngle = Math.atan2(last.y - prevEnd.y, last.x - prevEnd.x);
  const endR = Math.hypot(left[left.length - 1].x - last.x, left[left.length - 1].y - last.y);
  ctx.arc(last.x, last.y, endR, endAngle + Math.PI / 2, endAngle - Math.PI / 2, true);

  for (let i = right.length - 2; i >= 0; i--) {
    const prev = right[i + 1];
    const curr = right[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
  }
  ctx.lineTo(right[0].x, right[0].y);

  // Rounded start cap
  const first = smooth[0];
  const second = smooth[1];
  const startAngle = Math.atan2(second.y - first.y, second.x - first.x);
  const startR = Math.hypot(left[0].x - first.x, left[0].y - first.y);
  ctx.arc(first.x, first.y, startR, startAngle - Math.PI / 2, startAngle + Math.PI / 2, true);

  ctx.closePath();
  ctx.fill();
}

export function drawStrokeElement(
  ctx: CanvasRenderingContext2D,
  el: StrokeElement,
  theme: ThemeMode,
  isHoverErase = false
): void {
  const pts = el.points;
  if (pts.length === 0) return;

  const palette = THEMES[theme];
  const color = isHoverErase
    ? '#ef4444'
    : el.brush === 'highlighter'
      ? el.color === 'auto'
        ? '#fde047'
        : el.color
      : resolveBoardColor(el.color, theme);

  ctx.save();
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  if (el.flipX || el.flipY) ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  ctx.translate(-el.width / 2, -el.height / 2);

  if (el.brush === 'highlighter') {
    ctx.globalCompositeOperation = isHoverErase ? 'source-over' : palette.highlighterBlend;
    ctx.globalAlpha = el.opacity * (isHoverErase ? 0.45 : palette.highlighterAlphaFactor);
    ctx.strokeStyle = color;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.setLineDash(getLineDash(el.lineStyle, el.strokeWidth * 0.6));
    ctx.beginPath();
    traceSmoothCenterPath(ctx, pts);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.globalAlpha = isHoverErase ? el.opacity * 0.45 : el.opacity;

  // Dashed or dotted lines use smooth center spline
  if (el.lineStyle !== 'solid') {
    ctx.strokeStyle = color;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(getLineDash(el.lineStyle, el.strokeWidth));
    ctx.beginPath();
    traceSmoothCenterPath(ctx, pts);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (el.brush === 'pen') {
    drawVariableWidthRibbon(ctx, pts, el.strokeWidth, color, (p) => {
      const pressure = Math.max(0.18, Math.min(1.0, p.pressure || 0.55));
      return el.strokeWidth * (0.34 + pressure * 0.62) * 0.5;
    });
  } else if (el.brush === 'calligraphy') {
    // Authentic slanted nib (36 deg): thick perpendicular to nib, thin along nib
    const nibAngle = (-36 * Math.PI) / 180;
    const nibX = Math.cos(nibAngle);
    const nibY = Math.sin(nibAngle);
    drawVariableWidthRibbon(ctx, pts, el.strokeWidth * 1.45, color, (p, tx, ty) => {
      // Cross product between tangent and nib axis determines stroke thickness
      const cross = Math.abs(tx * nibY - ty * nibX);
      const pressure = Math.max(0.25, Math.min(1.0, p.pressure || 0.6));
      return el.strokeWidth * (0.2 + cross * 1.05) * (0.55 + pressure * 0.45) * 0.52;
    });
  } else if (el.brush === 'pencil') {
    // Soft graphite multi-pass deterministic grain
    const rng = seededRandom(el.seed || 42);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const passes = 3;
    for (let pass = 0; pass < passes; pass++) {
      const alphaFactor = pass === 0 ? 0.62 : 0.28;
      ctx.globalAlpha = (isHoverErase ? el.opacity * 0.45 : el.opacity) * alphaFactor;
      ctx.lineWidth = Math.max(0.8, el.strokeWidth * (pass === 0 ? 0.85 : 0.55));
      const jitterScale = Math.max(0.7, el.strokeWidth * 0.22);
      const jittered: StrokePoint[] = pts.map((p) => ({
        x: p.x + (rng() - 0.5) * jitterScale,
        y: p.y + (rng() - 0.5) * jitterScale,
        pressure: p.pressure,
      }));
      ctx.beginPath();
      traceSmoothCenterPath(ctx, jittered);
      ctx.stroke();
    }
  }

  ctx.restore();
}
