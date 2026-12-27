import type { Bounds, Point, StrokePoint } from '../types/board';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function distSq(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return dx * dx + dy * dy;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function rotatePoint(point: Point, center: Point, angleRad: number): Point {
  if (!angleRad) return point;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function snapAngle(angleRad: number, stepDeg = 15): number {
  const step = (stepDeg * Math.PI) / 180;
  return Math.round(angleRad / step) * step;
}

export function pointToSegmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(p, a);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function pointToPolylineDistance(p: Point, pts: Point[]): number {
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return dist(p, pts[0]);
  let min = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pointToSegmentDistance(p, pts[i], pts[i + 1]);
    if (d < min) min = d;
  }
  return min;
}

export function quadraticAt(p0: Point, p1: Point, p2: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

export function pointToQuadraticDistance(p: Point, p0: Point, cp: Point, p2: Point, samples = 24): number {
  let prev = p0;
  let min = dist(p, p0);
  for (let i = 1; i <= samples; i++) {
    const curr = quadraticAt(p0, cp, p2, i / samples);
    const d = pointToSegmentDistance(p, prev, curr);
    if (d < min) min = d;
    prev = curr;
  }
  return min;
}

export function polylineLength(pts: Point[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += dist(pts[i - 1], pts[i]);
  }
  return total;
}

export function polygonArea(pts: Point[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersects =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function boundsIntersect(a: Bounds, b: Bounds): boolean {
  return !(
    a.x + a.width < b.x ||
    b.x + b.width < a.x ||
    a.y + a.height < b.y ||
    b.y + b.height < a.y
  );
}

export function boundsContainsPoint(b: Bounds, p: Point, pad = 0): boolean {
  return (
    p.x >= b.x - pad &&
    p.x <= b.x + b.width + pad &&
    p.y >= b.y - pad &&
    p.y <= b.y + b.height + pad
  );
}

export function normalizeBounds(a: Point, b: Point): Bounds {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

export function simplifyPoints(pts: Point[], epsilon: number): Point[] {
  if (pts.length <= 2) return pts.slice();
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = pointToSegmentDistance(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyPoints(pts.slice(0, index + 1), epsilon);
    const right = simplifyPoints(pts.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [pts[0], pts[end]];
}

export function computePointsBounds(pts: Point[]): Bounds {
  if (pts.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = pts[0].x;
  let minY = pts[0].y;
  let maxX = pts[0].x;
  let maxY = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Deterministic pseudo-random helper for non-flickering pencil grain */
export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Re-box world stroke points into local coordinates relative to top-left */
export function normalizeStrokePoints(worldPoints: StrokePoint[]): {
  x: number;
  y: number;
  width: number;
  height: number;
  points: StrokePoint[];
} {
  const b = computePointsBounds(worldPoints);
  const points = worldPoints.map((p) => ({
    x: p.x - b.x,
    y: p.y - b.y,
    pressure: p.pressure,
    t: p.t,
  }));
  return {
    x: b.x,
    y: b.y,
    width: Math.max(b.width, 1),
    height: Math.max(b.height, 1),
    points,
  };
}

/** Map a point inside a bounding box (x, y, width, height) to world space after flip & rotation */
export function elementPointToWorld(
  el: { x: number; y: number; width: number; height: number; rotation: number; flipX?: boolean; flipY?: boolean },
  localX: number,
  localY: number
): Point {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const fx = el.flipX ? el.width - localX : localX;
  const fy = el.flipY ? el.height - localY : localY;
  const world = { x: el.x + fx, y: el.y + fy };
  return el.rotation ? rotatePoint(world, { x: cx, y: cy }, el.rotation) : world;
}

/** Map a world point back into unrotated, unflipped local element coordinates */
export function worldToElementLocal(
  el: { x: number; y: number; width: number; height: number; rotation: number; flipX?: boolean; flipY?: boolean },
  worldPt: Point
): Point {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const unrot = el.rotation ? rotatePoint(worldPt, { x: cx, y: cy }, -el.rotation) : worldPt;
  const lx = unrot.x - el.x;
  const ly = unrot.y - el.y;
  return {
    x: el.flipX ? el.width - lx : lx,
    y: el.flipY ? el.height - ly : ly,
  };
}
