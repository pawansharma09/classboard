import type { AnchorSide, BoardElement, ConnectorBinding, ConnectorElement, Point } from '../types/board';
import { dist, rotatePoint } from './math';
import { syncConnectorBox } from './bounds';

export interface AnchorPoint {
  elementId: string;
  anchor: AnchorSide;
  point: Point;
}

export function isConnectableElement(el: BoardElement): boolean {
  return (
    el.type === 'shape' ||
    el.type === 'sticky' ||
    el.type === 'text' ||
    el.type === 'equation' ||
    el.type === 'image'
  );
}

export function getElementAnchors(el: BoardElement): AnchorPoint[] {
  if (!isConnectableElement(el)) return [];
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const raw: { anchor: AnchorSide; point: Point }[] = [
    { anchor: 'top', point: { x: cx, y: el.y } },
    { anchor: 'right', point: { x: el.x + el.width, y: cy } },
    { anchor: 'bottom', point: { x: cx, y: el.y + el.height } },
    { anchor: 'left', point: { x: el.x, y: cy } },
  ];
  return raw.map((item) => ({
    elementId: el.id,
    anchor: item.anchor,
    point: el.rotation ? rotatePoint(item.point, { x: cx, y: cy }, el.rotation) : item.point,
  }));
}

export function getAnchorWorldPoint(el: BoardElement, anchor: AnchorSide): Point {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  if (anchor === 'center') return { x: cx, y: cy };
  let pt: Point = { x: cx, y: cy };
  if (anchor === 'top') pt = { x: cx, y: el.y };
  else if (anchor === 'right') pt = { x: el.x + el.width, y: cy };
  else if (anchor === 'bottom') pt = { x: cx, y: el.y + el.height };
  else if (anchor === 'left') pt = { x: el.x, y: cy };
  return el.rotation ? rotatePoint(pt, { x: cx, y: cy }, el.rotation) : pt;
}

export function findNearestAnchor(
  point: Point,
  elements: BoardElement[],
  snapRadius: number,
  excludeIds: Set<string> = new Set()
): AnchorPoint | null {
  let best: AnchorPoint | null = null;
  let bestDist = snapRadius;
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (excludeIds.has(el.id) || !isConnectableElement(el)) continue;
    const anchors = getElementAnchors(el);
    for (const a of anchors) {
      const d = dist(point, a.point);
      if (d <= bestDist) {
        bestDist = d;
        best = a;
      }
    }
  }
  return best;
}

/** Update connector endpoints dynamically when bound shapes move, resize, or rotate */
export function resolveBoundConnectors(elements: BoardElement[]): BoardElement[] {
  const byId = new Map<string, BoardElement>();
  for (const el of elements) byId.set(el.id, el);

  let changedAny = false;
  const next = elements.map((el) => {
    if (el.type !== 'connector') return el;
    let startX = el.startX;
    let startY = el.startY;
    let endX = el.endX;
    let endY = el.endY;
    let startBinding: ConnectorBinding | undefined = el.startBinding;
    let endBinding: ConnectorBinding | undefined = el.endBinding;
    let dirty = false;

    if (startBinding) {
      const target = byId.get(startBinding.elementId);
      if (target && isConnectableElement(target)) {
        const pt = getAnchorWorldPoint(target, startBinding.anchor);
        if (Math.abs(pt.x - startX) > 0.01 || Math.abs(pt.y - startY) > 0.01) {
          startX = pt.x;
          startY = pt.y;
          dirty = true;
        }
      } else {
        startBinding = undefined;
        dirty = true;
      }
    }

    if (endBinding) {
      const target = byId.get(endBinding.elementId);
      if (target && isConnectableElement(target)) {
        const pt = getAnchorWorldPoint(target, endBinding.anchor);
        if (Math.abs(pt.x - endX) > 0.01 || Math.abs(pt.y - endY) > 0.01) {
          endX = pt.x;
          endY = pt.y;
          dirty = true;
        }
      } else {
        endBinding = undefined;
        dirty = true;
      }
    }

    if (!dirty) return el;
    changedAny = true;
    const updated: ConnectorElement = {
      ...el,
      startX,
      startY,
      endX,
      endY,
      startBinding,
      endBinding,
    };
    return syncConnectorBox(updated);
  });

  return changedAny ? next : elements;
}
