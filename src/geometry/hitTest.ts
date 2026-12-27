import type {
  BoardElement,
  Bounds,
  ConnectorElement,
  Point,
  ResizeHandle,
  ShapeElement,
  StrokeElement,
} from '../types/board';
import {
  boundsContainsPoint,
  boundsIntersect,
  dist,
  pointInPolygon,
  pointToPolylineDistance,
  pointToQuadraticDistance,
  pointToSegmentDistance,
  rotatePoint,
  worldToElementLocal,
} from './math';
import {
  getConnectorCurveControl,
  getConnectorElbowPoints,
  getElementUnrotatedBounds,
  getElementWorldBounds,
} from './bounds';

export interface HandlePosition {
  handle: ResizeHandle;
  point: Point;
  cursor: string;
}

export function getConnectorHandles(el: ConnectorElement): HandlePosition[] {
  const handles: HandlePosition[] = [
    { handle: 'start', point: { x: el.startX, y: el.startY }, cursor: 'crosshair' },
    { handle: 'end', point: { x: el.endX, y: el.endY }, cursor: 'crosshair' },
  ];
  if (el.routing === 'curved') {
    handles.push({
      handle: 'control',
      point: getConnectorCurveControl(el),
      cursor: 'grab',
    });
  }
  return handles;
}

export function getSelectionHandles(bounds: Bounds, rotation: number, zoom: number): HandlePosition[] {
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  const rotOffset = 28 / zoom;

  const raw: { handle: ResizeHandle; pt: Point; cursor: string }[] = [
    { handle: 'nw', pt: { x: bounds.x, y: bounds.y }, cursor: 'nwse-resize' },
    { handle: 'n', pt: { x: cx, y: bounds.y }, cursor: 'ns-resize' },
    { handle: 'ne', pt: { x: bounds.x + bounds.width, y: bounds.y }, cursor: 'nesw-resize' },
    { handle: 'e', pt: { x: bounds.x + bounds.width, y: cy }, cursor: 'ew-resize' },
    { handle: 'se', pt: { x: bounds.x + bounds.width, y: bounds.y + bounds.height }, cursor: 'nwse-resize' },
    { handle: 's', pt: { x: cx, y: bounds.y + bounds.height }, cursor: 'ns-resize' },
    { handle: 'sw', pt: { x: bounds.x, y: bounds.y + bounds.height }, cursor: 'nesw-resize' },
    { handle: 'w', pt: { x: bounds.x, y: cy }, cursor: 'ew-resize' },
    { handle: 'rotate', pt: { x: cx, y: bounds.y - rotOffset }, cursor: 'grab' },
  ];

  return raw.map((item) => ({
    handle: item.handle,
    point: rotation ? rotatePoint(item.pt, { x: cx, y: cy }, rotation) : item.pt,
    cursor: item.cursor,
  }));
}

export function hitTestHandles(
  worldPt: Point,
  selected: BoardElement[],
  zoom: number
): HandlePosition | null {
  if (selected.length === 0) return null;
  const hitRadius = 11 / zoom;

  if (selected.length === 1 && selected[0].type === 'connector') {
    const handles = getConnectorHandles(selected[0]);
    for (const h of handles) {
      if (dist(worldPt, h.point) <= hitRadius) return h;
    }
    return null;
  }

  let bounds: Bounds;
  let rotation = 0;
  if (selected.length === 1) {
    bounds = getElementUnrotatedBounds(selected[0]);
    rotation = selected[0].rotation;
  } else {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const el of selected) {
      const b = getElementWorldBounds(el);
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.width);
      maxY = Math.max(maxY, b.y + b.height);
    }
    bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  const handles = getSelectionHandles(bounds, rotation, zoom);
  for (const h of handles) {
    if (dist(worldPt, h.point) <= hitRadius) return h;
  }
  return null;
}

export function hitTestStroke(el: StrokeElement, worldPt: Point, tolerance: number): boolean {
  const local = worldToElementLocal(el, worldPt);
  const pad = Math.max(el.strokeWidth * 0.6, 5) + tolerance;
  if (local.x < -pad || local.y < -pad || local.x > el.width + pad || local.y > el.height + pad) {
    return false;
  }
  if (el.points.length === 1) {
    return dist(local, el.points[0]) <= pad;
  }
  const d = pointToPolylineDistance(local, el.points);
  return d <= pad;
}

function hitTestShape(el: ShapeElement, worldPt: Point, tolerance: number): boolean {
  const local = worldToElementLocal(el, worldPt);
  const pad = Math.max(el.strokeWidth / 2, 4) + tolerance;
  const filled = el.fillColor !== 'transparent' && el.fillColor !== '';

  // Quick reject
  if (local.x < -pad || local.y < -pad || local.x > el.width + pad || local.y > el.height + pad) {
    return false;
  }
  // If filled or has label text, interior counts as hit
  if (filled || (el.textHtml && el.textHtml.trim().length > 0)) {
    return hitShapeInterior(el, local, pad);
  }
  // Otherwise allow clicking border OR lightly inside for comfortable classroom smartboard UX
  return hitShapeInterior(el, local, pad);
}

function hitShapeInterior(el: ShapeElement, local: Point, pad: number): boolean {
  const w = el.width;
  const h = el.height;
  const cx = w / 2;
  const cy = h / 2;

  if (el.shapeKind === 'ellipse') {
    const rx = Math.max(w / 2, 1) + pad;
    const ry = Math.max(h / 2, 1) + pad;
    const nx = (local.x - cx) / rx;
    const ny = (local.y - cy) / ry;
    return nx * nx + ny * ny <= 1;
  }
  if (el.shapeKind === 'diamond') {
    const nx = Math.abs(local.x - cx) / (Math.max(w / 2, 1) + pad);
    const ny = Math.abs(local.y - cy) / (Math.max(h / 2, 1) + pad);
    return nx + ny <= 1.04;
  }
  if (el.shapeKind === 'triangle') {
    const poly = [
      { x: cx, y: -pad },
      { x: w + pad, y: h + pad },
      { x: -pad, y: h + pad },
    ];
    return pointInPolygon(local, poly);
  }
  return local.x >= -pad && local.x <= w + pad && local.y >= -pad && local.y <= h + pad;
}

export function hitTestConnector(el: ConnectorElement, worldPt: Point, tolerance: number): boolean {
  const pad = Math.max(el.strokeWidth / 2, 6) + tolerance;
  const s = { x: el.startX, y: el.startY };
  const e = { x: el.endX, y: el.endY };
  if (el.routing === 'curved') {
    const cp = getConnectorCurveControl(el);
    return pointToQuadraticDistance(worldPt, s, cp, e) <= pad;
  }
  if (el.routing === 'elbow') {
    const pts = getConnectorElbowPoints(el);
    return pointToPolylineDistance(worldPt, pts) <= pad;
  }
  return pointToSegmentDistance(worldPt, s, e) <= pad;
}

export function hitTestElement(el: BoardElement, worldPt: Point, zoom: number): boolean {
  const tol = 5 / zoom;
  if (el.type === 'stroke') return hitTestStroke(el, worldPt, tol);
  if (el.type === 'connector') return hitTestConnector(el, worldPt, tol);
  if (el.type === 'shape') return hitTestShape(el, worldPt, tol);
  const local = worldToElementLocal(el, worldPt);
  return boundsContainsPoint({ x: 0, y: 0, width: el.width, height: el.height }, local, tol);
}

/** Return top-most hit element respecting Z-order */
export function findTopElementAt(
  elements: BoardElement[],
  worldPt: Point,
  zoom: number,
  includeLocked = true
): BoardElement | null {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (!includeLocked && el.locked) continue;
    if (hitTestElement(el, worldPt, zoom)) return el;
  }
  return null;
}

export function selectElementsInMarquee(elements: BoardElement[], marquee: Bounds): BoardElement[] {
  return elements.filter((el) => {
    if (el.locked) return false;
    return boundsIntersect(getElementWorldBounds(el), marquee);
  });
}

export function selectElementsInLasso(elements: BoardElement[], polygon: Point[]): BoardElement[] {
  if (polygon.length < 3) return [];
  return elements.filter((el) => {
    if (el.locked) return false;
    const b = getElementWorldBounds(el);
    const center = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    if (pointInPolygon(center, polygon)) return true;
    if (el.type === 'stroke') {
      const step = Math.max(1, Math.floor(el.points.length / 8));
      for (let i = 0; i < el.points.length; i += step) {
        const wp = { x: el.x + el.points[i].x, y: el.y + el.points[i].y };
        if (pointInPolygon(wp, polygon)) return true;
      }
      return false;
    }
    const corners = [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
      { x: b.x, y: b.y + b.height },
    ];
    return corners.some((c) => pointInPolygon(c, polygon));
  });
}
