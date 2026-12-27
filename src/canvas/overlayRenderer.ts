import type {
  AlignGuide,
  BoardElement,
  Bounds,
  LaserTrailPoint,
  Point,
  ThemeMode,
} from '../types/board';
import { getElementUnrotatedBounds, getElementWorldBounds } from '../geometry/bounds';
import { getConnectorHandles, getSelectionHandles } from '../geometry/hitTest';
import { AnchorPoint } from '../geometry/anchors';

export interface OverlayState {
  selectedIds: Set<string>;
  hoveredId: string | null;
  marquee: Bounds | null;
  lasso: Point[];
  snapGuides: AlignGuide[];
  hoveredAnchors: AnchorPoint[];
  activeAnchor: AnchorPoint | null;
  laserPoints: LaserTrailPoint[];
  eraserCursor: { x: number; y: number; radius: number } | null;
  isPresenting: boolean;
}

export function drawSelectionOverlays(
  ctx: CanvasRenderingContext2D,
  elements: BoardElement[],
  overlay: OverlayState,
  zoom: number,
  theme: ThemeMode
): void {
  if (overlay.isPresenting) return;
  const accent = theme === 'chalkboard' ? '#f5c76e' : theme === 'dark' ? '#60a5fa' : '#2563eb';
  const handleFill = theme === 'dark' ? '#0f172a' : '#ffffff';
  const inv = 1 / Math.max(zoom, 0.15);

  const selected = elements.filter((el) => overlay.selectedIds.has(el.id));

  // Subtle hover outline for non-selected element
  if (overlay.hoveredId && !overlay.selectedIds.has(overlay.hoveredId)) {
    const hovered = elements.find((e) => e.id === overlay.hoveredId);
    if (hovered && hovered.type !== 'connector') {
      const b = getElementUnrotatedBounds(hovered);
      ctx.save();
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      ctx.translate(cx, cy);
      if (hovered.rotation) ctx.rotate(hovered.rotation);
      ctx.strokeStyle = hovered.locked ? 'rgba(148,163,184,0.6)' : `${accent}66`;
      ctx.lineWidth = 1.5 * inv;
      ctx.setLineDash([4 * inv, 3 * inv]);
      ctx.strokeRect(-b.width / 2 - 2 * inv, -b.height / 2 - 2 * inv, b.width + 4 * inv, b.height + 4 * inv);
      ctx.restore();
    }
  }

  // Smart alignment guides
  if (overlay.snapGuides.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.2 * inv;
    ctx.setLineDash([5 * inv, 4 * inv]);
    for (const g of overlay.snapGuides) {
      ctx.beginPath();
      if (g.axis === 'x') {
        ctx.moveTo(g.value, g.start);
        ctx.lineTo(g.value, g.end);
      } else {
        ctx.moveTo(g.start, g.value);
        ctx.lineTo(g.end, g.value);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Connector anchor indicators on nearby connectable shapes
  if (overlay.hoveredAnchors.length > 0) {
    ctx.save();
    for (const a of overlay.hoveredAnchors) {
      const isActive =
        overlay.activeAnchor &&
        overlay.activeAnchor.elementId === a.elementId &&
        overlay.activeAnchor.anchor === a.anchor;
      ctx.beginPath();
      ctx.arc(a.point.x, a.point.y, (isActive ? 7.5 : 5) * inv, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? accent : handleFill;
      ctx.fill();
      ctx.lineWidth = 2 * inv;
      ctx.strokeStyle = accent;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Individual selection frames when multi-selecting
  if (selected.length > 1) {
    ctx.save();
    ctx.strokeStyle = `${accent}70`;
    ctx.lineWidth = 1 * inv;
    for (const el of selected) {
      const b = getElementUnrotatedBounds(el);
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      ctx.save();
      ctx.translate(cx, cy);
      if (el.rotation && el.type !== 'connector') ctx.rotate(el.rotation);
      ctx.strokeRect(-b.width / 2, -b.height / 2, b.width, b.height);
      ctx.restore();
    }
    ctx.restore();
  }

  // Combined selection box & transform handles
  if (selected.length > 0) {
    const anyLocked = selected.some((e) => e.locked);
    if (selected.length === 1 && selected[0].type === 'connector') {
      const handles = getConnectorHandles(selected[0]);
      ctx.save();
      for (const h of handles) {
        ctx.beginPath();
        ctx.arc(h.point.x, h.point.y, (h.handle === 'control' ? 5.5 : 6) * inv, 0, Math.PI * 2);
        ctx.fillStyle = h.handle === 'control' ? accent : handleFill;
        ctx.fill();
        ctx.lineWidth = 2 * inv;
        ctx.strokeStyle = anyLocked ? '#94a3b8' : accent;
        ctx.stroke();
      }
      ctx.restore();
    } else {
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

      const cx = bounds.x + bounds.width / 2;
      const cy = bounds.y + bounds.height / 2;
      const pad = 2 * inv;

      ctx.save();
      ctx.translate(cx, cy);
      if (rotation) ctx.rotate(rotation);
      ctx.strokeStyle = anyLocked ? '#94a3b8' : accent;
      ctx.lineWidth = 1.6 * inv;
      if (anyLocked) ctx.setLineDash([5 * inv, 4 * inv]);
      ctx.strokeRect(
        -bounds.width / 2 - pad,
        -bounds.height / 2 - pad,
        bounds.width + pad * 2,
        bounds.height + pad * 2
      );
      ctx.setLineDash([]);

      // Rotate stalk line
      if (!anyLocked) {
        ctx.beginPath();
        ctx.moveTo(0, -bounds.height / 2 - pad);
        ctx.lineTo(0, -bounds.height / 2 - 28 * inv);
        ctx.stroke();
      }
      ctx.restore();

      // Handles
      if (!anyLocked) {
        const handles = getSelectionHandles(bounds, rotation, zoom);
        ctx.save();
        for (const h of handles) {
          if (h.handle === 'rotate') {
            ctx.beginPath();
            ctx.arc(h.point.x, h.point.y, 5.5 * inv, 0, Math.PI * 2);
            ctx.fillStyle = handleFill;
            ctx.fill();
            ctx.lineWidth = 1.8 * inv;
            ctx.strokeStyle = accent;
            ctx.stroke();
          } else {
            const s = (h.handle.length === 2 ? 8.5 : 7) * inv;
            ctx.fillStyle = handleFill;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.8 * inv;
            ctx.beginPath();
            ctx.roundRect(h.point.x - s / 2, h.point.y - s / 2, s, s, 2 * inv);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      } else {
        // Subtle lock pill at top-right of locked selection
        const lx = bounds.x + bounds.width;
        const ly = bounds.y - 12 * inv;
        ctx.save();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(lx, ly, 9 * inv, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5 * inv;
        ctx.strokeRect(lx - 3.5 * inv, ly - 1 * inv, 7 * inv, 5 * inv);
        ctx.beginPath();
        ctx.arc(lx, ly - 1 * inv, 2.5 * inv, Math.PI, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Box-select marquee
  if (overlay.marquee) {
    ctx.save();
    ctx.fillStyle = `${accent}1a`;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4 * inv;
    ctx.setLineDash([5 * inv, 4 * inv]);
    ctx.fillRect(overlay.marquee.x, overlay.marquee.y, overlay.marquee.width, overlay.marquee.height);
    ctx.strokeRect(overlay.marquee.x, overlay.marquee.y, overlay.marquee.width, overlay.marquee.height);
    ctx.restore();
  }

  // Lasso-select polygon
  if (overlay.lasso.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(overlay.lasso[0].x, overlay.lasso[0].y);
    for (let i = 1; i < overlay.lasso.length; i++) {
      ctx.lineTo(overlay.lasso[i].x, overlay.lasso[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = `${accent}1a`;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6 * inv;
    ctx.setLineDash([6 * inv, 4 * inv]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawLaserTrail(
  ctx: CanvasRenderingContext2D,
  points: LaserTrailPoint[],
  now: number,
  zoom: number
): void {
  if (points.length === 0) return;
  const inv = 1 / Math.max(zoom, 0.25);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (prev.strokeId !== curr.strokeId) continue;

    const isInk = curr.mode === 'ink';
    const holdMs = isInk ? (curr.holdMs ?? 3000) : 0;
    const fadeMs = isInk ? 650 : 1050;
    const age = now - curr.t;
    if (age > holdMs + fadeMs) continue;

    const life =
      isInk && age <= holdMs
        ? 1
        : Math.max(0, 1 - Math.max(0, age - holdMs) / fadeMs);

    // Outer neon halo
    ctx.strokeStyle = curr.color;
    ctx.globalAlpha = life * (isInk ? 0.34 : 0.28);
    ctx.lineWidth = (isInk ? 16 * (0.65 + life * 0.35) : 18 * life + 3) * inv;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();

    // Vivid mid beam
    ctx.globalAlpha = life * (isInk ? 0.92 : 0.78);
    ctx.lineWidth = (isInk ? 6.5 : 7 * life + 1.5) * inv;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();

    // White hot core
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = life * 0.95;
    ctx.lineWidth = (isInk ? 2.4 : 2.8 * life + 0.6) * inv;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();
  }

  // Glowing laser dot at tip
  const tip = points[points.length - 1];
  const tipAge = now - tip.t;
  if (tipAge < 220) {
    const alpha = Math.max(0, 1 - tipAge / 220);
    ctx.globalAlpha = alpha * 0.4;
    ctx.fillStyle = tip.color;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 14 * inv, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = tip.color;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 6 * inv, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 3 * inv, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawEraserCursor(
  ctx: CanvasRenderingContext2D,
  cursor: { x: number; y: number; radius: number } | null,
  zoom: number,
  theme: ThemeMode
): void {
  if (!cursor) return;
  const inv = 1 / Math.max(zoom, 0.25);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, cursor.radius, 0, Math.PI * 2);
  ctx.fillStyle = theme === 'light' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(248, 113, 113, 0.16)';
  ctx.fill();
  ctx.lineWidth = 1.6 * inv;
  ctx.strokeStyle = theme === 'light' ? 'rgba(220, 38, 38, 0.72)' : 'rgba(252, 165, 165, 0.85)';
  ctx.stroke();
  ctx.restore();
}
