import type { BoardElement, Bounds, ConnectorElement, Point } from '../types/board';
import { computePointsBounds, rotatePoint } from './math';

export function getConnectorCurveControl(el: ConnectorElement): Point {
  const midX = (el.startX + el.endX) / 2;
  const midY = (el.startY + el.endY) / 2;
  if (el.controlOffset) {
    return { x: midX + el.controlOffset.x, y: midY + el.controlOffset.y };
  }
  // Gentle perpendicular bend by default when curved
  const dx = el.endX - el.startX;
  const dy = el.endY - el.startY;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(60, len * 0.2);
  return {
    x: midX - (dy / len) * bend,
    y: midY + (dx / len) * bend,
  };
}

export function getConnectorElbowPoints(el: ConnectorElement): Point[] {
  const s: Point = { x: el.startX, y: el.startY };
  const e: Point = { x: el.endX, y: el.endY };
  const dx = e.x - s.x;
  const dy = e.y - s.y;
  const startSide = el.startBinding?.anchor;
  const endSide = el.endBinding?.anchor;

  const startVertical = startSide === 'top' || startSide === 'bottom';
  const endVertical = endSide === 'top' || endSide === 'bottom';
  const startHorizontal = startSide === 'left' || startSide === 'right';
  const endHorizontal = endSide === 'left' || endSide === 'right';

  if (startVertical && endHorizontal) {
    return [s, { x: s.x, y: e.y }, e];
  }
  if (startHorizontal && endVertical) {
    return [s, { x: e.x, y: s.y }, e];
  }
  if (startVertical || (!startHorizontal && Math.abs(dy) >= Math.abs(dx))) {
    const midY = s.y + dy / 2;
    return [s, { x: s.x, y: midY }, { x: e.x, y: midY }, e];
  }
  const midX = s.x + dx / 2;
  return [s, { x: midX, y: s.y }, { x: midX, y: e.y }, e];
}

export function getConnectorSamplePoints(el: ConnectorElement): Point[] {
  if (el.routing === 'elbow') return getConnectorElbowPoints(el);
  if (el.routing === 'curved') {
    const cp = getConnectorCurveControl(el);
    const pts: Point[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const mt = 1 - t;
      pts.push({
        x: mt * mt * el.startX + 2 * mt * t * cp.x + t * t * el.endX,
        y: mt * mt * el.startY + 2 * mt * t * cp.y + t * t * el.endY,
      });
    }
    return pts;
  }
  return [
    { x: el.startX, y: el.startY },
    { x: el.endX, y: el.endY },
  ];
}

export function getElementUnrotatedBounds(el: BoardElement): Bounds {
  if (el.type === 'connector') {
    const pts = getConnectorSamplePoints(el);
    const b = computePointsBounds(pts);
    const pad = Math.max(el.strokeWidth, 4) / 2;
    return {
      x: b.x - pad,
      y: b.y - pad,
      width: Math.max(b.width + pad * 2, 4),
      height: Math.max(b.height + pad * 2, 4),
    };
  }
  return {
    x: el.x,
    y: el.y,
    width: Math.max(el.width, 1),
    height: Math.max(el.height, 1),
  };
}

export function getElementCorners(el: BoardElement): Point[] {
  const b = getElementUnrotatedBounds(el);
  const corners = [
    { x: b.x, y: b.y },
    { x: b.x + b.width, y: b.y },
    { x: b.x + b.width, y: b.y + b.height },
    { x: b.x, y: b.y + b.height },
  ];
  if (!el.rotation || el.type === 'connector') return corners;
  const center = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  return corners.map((c) => rotatePoint(c, center, el.rotation));
}

export function getElementWorldBounds(el: BoardElement): Bounds {
  if (el.type === 'stroke') {
    const pad = Math.max(el.strokeWidth, 2) / 2 + (el.brush === 'highlighter' ? el.strokeWidth * 0.15 : 0);
    const corners = getElementCorners(el);
    const b = computePointsBounds(corners);
    return {
      x: b.x - pad,
      y: b.y - pad,
      width: b.width + pad * 2,
      height: b.height + pad * 2,
    };
  }
  const corners = getElementCorners(el);
  return computePointsBounds(corners);
}

export function getCombinedBounds(elements: BoardElement[]): Bounds | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    const b = getElementWorldBounds(el);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  if (!Number.isFinite(minX)) return null;
  return { x: minX, y: minY, width: Math.max(maxX - minX, 1), height: Math.max(maxY - minY, 1) };
}

export function syncConnectorBox(el: ConnectorElement): ConnectorElement {
  const b = computePointsBounds(getConnectorSamplePoints(el));
  return {
    ...el,
    x: b.x,
    y: b.y,
    width: Math.max(b.width, 1),
    height: Math.max(b.height, 1),
  };
}
