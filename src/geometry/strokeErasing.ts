import type { BoardElement, Point, StrokeElement, StrokePoint } from '../types/board';
import { dist, normalizeStrokePoints, worldToElementLocal } from './math';
import { createId } from '../utils/id';

/**
 * Splits a vector stroke wherever a circular eraser brush passes through it,
 * keeping surviving segments crisp, editable, and resolution-independent.
 */
export function eraseStrokeArea(
  el: StrokeElement,
  eraserCenter: Point,
  eraserRadius: number
): { modified: boolean; replacements: StrokeElement[] } {
  // Fast world bounding rejection
  const pad = eraserRadius + el.strokeWidth + 4;
  if (
    eraserCenter.x < el.x - pad ||
    eraserCenter.y < el.y - pad ||
    eraserCenter.x > el.x + el.width + pad ||
    eraserCenter.y > el.y + el.height + pad
  ) {
    return { modified: false, replacements: [el] };
  }

  const localEraser = worldToElementLocal(el, eraserCenter);
  const hitR = eraserRadius + el.strokeWidth * 0.4;

  // Subdivide long segments gently so area erasing cuts precisely instead of deleting wide spans
  const dense: StrokePoint[] = [];
  const pts = el.points;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i > 0) {
      const prev = pts[i - 1];
      const segLen = dist(prev, p);
      if (segLen > 4) {
        const steps = Math.min(24, Math.ceil(segLen / 4));
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          dense.push({
            x: prev.x + (p.x - prev.x) * t,
            y: prev.y + (p.y - prev.y) * t,
            pressure: prev.pressure + (p.pressure - prev.pressure) * t,
          });
        }
      }
    }
    dense.push(p);
  }

  let erasedAny = false;
  const survivingRuns: StrokePoint[][] = [];
  let currentRun: StrokePoint[] = [];

  for (const p of dense) {
    const inside = dist(p, localEraser) <= hitR;
    if (inside) {
      erasedAny = true;
      if (currentRun.length > 0) {
        survivingRuns.push(currentRun);
        currentRun = [];
      }
    } else {
      currentRun.push(p);
    }
  }
  if (currentRun.length > 0) {
    survivingRuns.push(currentRun);
  }

  if (!erasedAny) {
    return { modified: false, replacements: [el] };
  }

  // Convert surviving runs back to world coordinates, then re-normalize boxes
  const replacements: StrokeElement[] = [];
  const cos = el.rotation ? Math.cos(el.rotation) : 1;
  const sin = el.rotation ? Math.sin(el.rotation) : 0;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;

  for (let r = 0; r < survivingRuns.length; r++) {
    const run = survivingRuns[r];
    if (run.length < 2) continue;

    const worldRun: StrokePoint[] = run.map((p) => {
      const fx = el.flipX ? el.width - p.x : p.x;
      const fy = el.flipY ? el.height - p.y : p.y;
      const wx = el.x + fx;
      const wy = el.y + fy;
      if (!el.rotation) return { x: wx, y: wy, pressure: p.pressure };
      const dx = wx - cx;
      const dy = wy - cy;
      return {
        x: cx + dx * cos - dy * sin,
        y: cy + dx * sin + dy * cos,
        pressure: p.pressure,
      };
    });

    const box = normalizeStrokePoints(worldRun);
    replacements.push({
      ...el,
      id: r === 0 && survivingRuns.length === 1 ? el.id : createId('stk'),
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      points: box.points,
      rotation: 0,
      flipX: false,
      flipY: false,
      updatedAt: Date.now(),
    });
  }

  return { modified: true, replacements };
}

export function applyAreaEraser(
  elements: BoardElement[],
  eraserCenter: Point,
  eraserRadius: number
): { changed: boolean; elements: BoardElement[] } {
  let changed = false;
  const next: BoardElement[] = [];

  for (const el of elements) {
    if (el.type !== 'stroke' || el.locked) {
      next.push(el);
      continue;
    }
    const res = eraseStrokeArea(el, eraserCenter, eraserRadius);
    if (res.modified) {
      changed = true;
      next.push(...res.replacements);
    } else {
      next.push(el);
    }
  }

  return { changed, elements: changed ? next : elements };
}
