import type { ArrowHeadType, Point, ShapeKind, StrokePoint } from '../types/board';
import {
  computePointsBounds,
  dist,
  pointToSegmentDistance,
  polygonArea,
  polylineLength,
  simplifyPoints,
} from './math';

export type RecognizedShape =
  | {
      kind: 'connector';
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      endHead: ArrowHeadType;
    }
  | {
      kind: 'shape';
      shapeKind: ShapeKind;
      x: number;
      y: number;
      width: number;
      height: number;
    };

function mergeCloseCorners(pts: Point[], minGap: number): Point[] {
  const out: Point[] = [];
  for (const p of pts) {
    if (out.length === 0 || dist(out[out.length - 1], p) > minGap) {
      out.push(p);
    }
  }
  if (out.length > 2 && dist(out[0], out[out.length - 1]) <= minGap) {
    out.pop();
  }
  return out;
}

function angleAt(prev: Point, curr: Point, next: Point): number {
  const ax = prev.x - curr.x;
  const ay = prev.y - curr.y;
  const bx = next.x - curr.x;
  const by = next.y - curr.y;
  const denom = Math.hypot(ax, ay) * Math.hypot(bx, by);
  if (denom < 1e-5) return Math.PI;
  const cos = Math.max(-1, Math.min(1, (ax * bx + ay * by) / denom));
  return Math.acos(cos);
}

/** Remove nearly collinear vertices from a closed polygon */
function pruneCollinear(poly: Point[], maxAngleDeg = 152): Point[] {
  const rad = (maxAngleDeg * Math.PI) / 180;
  let pts = poly.slice();
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      if (angleAt(prev, curr, next) > rad) {
        pts.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return pts;
}

/**
 * Recognizes rough hand-drawn lines, single-stroke arrows, circles/ellipses,
 * rectangles, and triangles into crisp geometric shapes.
 */
export function recognizeSmartInk(worldPoints: StrokePoint[]): RecognizedShape | null {
  if (worldPoints.length < 4) return null;
  const pts: Point[] = worldPoints.map((p) => ({ x: p.x, y: p.y }));
  const totalLen = polylineLength(pts);
  if (totalLen < 28) return null;

  const bbox = computePointsBounds(pts);
  const diag = Math.hypot(bbox.width, bbox.height);
  if (diag < 22) return null;

  const first = pts[0];
  const last = pts[pts.length - 1];
  const closeDist = dist(first, last);

  // 1) Check single-stroke arrow: straight shaft followed by a short reverse flick
  const arrowAttempt = detectSingleStrokeArrow(pts, totalLen);
  if (arrowAttempt) return arrowAttempt;

  // 2) Check straight line (open stroke with low perpendicular deviation)
  const chordLen = closeDist;
  if (chordLen > diag * 0.85 && totalLen < chordLen * 1.18) {
    let maxDev = 0;
    for (const p of pts) {
      const d = pointToSegmentDistance(p, first, last);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev <= Math.max(10, chordLen * 0.08)) {
      // Snap nearly horizontal/vertical lines cleanly
      let endX = last.x;
      let endY = last.y;
      if (Math.abs(endY - first.y) < chordLen * 0.06) endY = first.y;
      else if (Math.abs(endX - first.x) < chordLen * 0.06) endX = first.x;
      return {
        kind: 'connector',
        startX: first.x,
        startY: first.y,
        endX,
        endY,
        endHead: 'none',
      };
    }
  }

  // 3) Closed shapes: start and end relatively close compared to perimeter/diagonal
  const isClosed = closeDist <= Math.max(28, diag * 0.34, totalLen * 0.16);
  if (!isClosed || bbox.width < 18 || bbox.height < 18) return null;

  const area = polygonArea(pts);
  const boxArea = Math.max(bbox.width * bbox.height, 1);
  const fillRatio = area / boxArea;

  // Check ellipse / circle fit by measuring normalized radial distance variance
  const cx = bbox.x + bbox.width / 2;
  const cy = bbox.y + bbox.height / 2;
  const rx = bbox.width / 2;
  const ry = bbox.height / 2;
  let radialErrSum = 0;
  let maxRadialErr = 0;
  for (const p of pts) {
    const r = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
    const err = Math.abs(r - 1);
    radialErrSum += err;
    if (err > maxRadialErr) maxRadialErr = err;
  }
  const avgRadialErr = radialErrSum / pts.length;

  // Simplify closed stroke for polygon corner counting
  const closed = pts.concat([pts[0]]);
  const simplified = pruneCollinear(
    mergeCloseCorners(simplifyPoints(closed, diag * 0.065), diag * 0.11),
    148
  );

  // Rectangle check (4 corners & high rectangular fill ratio)
  if (simplified.length === 4 && fillRatio >= 0.72) {
    const aspect = Math.max(bbox.width / bbox.height, bbox.height / bbox.width);
    const isNearSquare = aspect < 1.15;
    if (isNearSquare) {
      const size = (bbox.width + bbox.height) / 2;
      return {
        kind: 'shape',
        shapeKind: 'rect',
        x: cx - size / 2,
        y: cy - size / 2,
        width: size,
        height: size,
      };
    }
    return {
      kind: 'shape',
      shapeKind: 'rect',
      x: bbox.x,
      y: bbox.y,
      width: bbox.width,
      height: bbox.height,
    };
  }

  // Triangle check (3 distinct corners, moderate fill ratio ~0.45-0.65)
  if (simplified.length === 3 && fillRatio >= 0.3 && fillRatio <= 0.72) {
    return {
      kind: 'shape',
      shapeKind: 'triangle',
      x: bbox.x,
      y: bbox.y,
      width: bbox.width,
      height: bbox.height,
    };
  }

  // Ellipse / Circle check
  if (avgRadialErr < 0.16 && maxRadialErr < 0.36 && fillRatio >= 0.62 && fillRatio <= 0.92) {
    const aspect = Math.max(bbox.width / bbox.height, bbox.height / bbox.width);
    if (aspect < 1.18) {
      const d = (bbox.width + bbox.height) / 2;
      return {
        kind: 'shape',
        shapeKind: 'ellipse',
        x: cx - d / 2,
        y: cy - d / 2,
        width: d,
        height: d,
      };
    }
    return {
      kind: 'shape',
      shapeKind: 'ellipse',
      x: bbox.x,
      y: bbox.y,
      width: bbox.width,
      height: bbox.height,
    };
  }

  // Fallback rectangle if very high box fill and 4-5 simplified corners
  if (fillRatio >= 0.8 && simplified.length >= 4 && simplified.length <= 5) {
    return {
      kind: 'shape',
      shapeKind: 'rect',
      x: bbox.x,
      y: bbox.y,
      width: bbox.width,
      height: bbox.height,
    };
  }

  return null;
}

function detectSingleStrokeArrow(pts: Point[], totalLen: number): RecognizedShape | null {
  // Look for a tip near 62%..92% of the stroke where the stroke reverses sharply
  if (pts.length < 8) return null;
  const start = pts[0];
  let tipIdx = -1;
  let maxDistFromStart = 0;
  for (let i = Math.floor(pts.length * 0.5); i < pts.length - 1; i++) {
    const d = dist(start, pts[i]);
    if (d > maxDistFromStart) {
      maxDistFromStart = d;
      tipIdx = i;
    }
  }
  if (tipIdx <= 2 || tipIdx >= pts.length - 2) return null;
  if (maxDistFromStart < 38) return null;

  const tip = pts[tipIdx];
  const shaft = pts.slice(0, tipIdx + 1);
  const tail = pts.slice(tipIdx);
  const tailLen = polylineLength(tail);

  if (tailLen < 10 || tailLen > maxDistFromStart * 0.45) return null;
  if (totalLen > maxDistFromStart * 1.55) return null;

  // Check shaft straightness
  let maxShaftDev = 0;
  for (const p of shaft) {
    const d = pointToSegmentDistance(p, start, tip);
    if (d > maxShaftDev) maxShaftDev = d;
  }
  if (maxShaftDev > Math.max(12, maxDistFromStart * 0.1)) return null;

  // Check that the tail folds back at an acute angle toward start
  const shaftVec = { x: start.x - tip.x, y: start.y - tip.y };
  const tailEnd = tail[tail.length - 1];
  const tailVec = { x: tailEnd.x - tip.x, y: tailEnd.y - tip.y };
  const denom = Math.hypot(shaftVec.x, shaftVec.y) * Math.hypot(tailVec.x, tailVec.y);
  if (denom < 1e-4) return null;
  const cos = (shaftVec.x * tailVec.x + shaftVec.y * tailVec.y) / denom;
  if (cos < 0.35) return null; // Must point back roughly within ~70 degrees of the shaft

  return {
    kind: 'connector',
    startX: start.x,
    startY: start.y,
    endX: tip.x,
    endY: tip.y,
    endHead: 'arrow',
  };
}
