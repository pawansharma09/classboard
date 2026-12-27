import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveTextEdit,
  AlignGuide,
  BoardElement,
  BoardMode,
  BoardPage,
  Bounds,
  Camera,
  ConnectorElement,
  EraserMode,
  LaserMode,
  LaserTrailPoint,
  Point,
  ResizeHandle,
  RulerState,
  SelectMode,
  ShapeElement,
  ShapeKind,
  StickyElement,
  StrokeElement,
  StrokePoint,
  TextElement,
  ThemeMode,
  ToolId,
  ToolStyle,
} from '../types/board';
import { PAGE_DIMENSIONS, getStickyInk } from '../constants/palette';
import {
  clamp,
  dist,
  normalizeBounds,
  normalizeStrokePoints,
  rotatePoint,
  snapAngle,
} from '../geometry/math';
import {
  getCombinedBounds,
  getElementUnrotatedBounds,
  getElementWorldBounds,
  syncConnectorBox,
} from '../geometry/bounds';
import {
  findNearestAnchor,
  getElementAnchors,
  type AnchorPoint,
} from '../geometry/anchors';
import {
  findTopElementAt,
  hitTestHandles,
  hitTestStroke,
  selectElementsInLasso,
  selectElementsInMarquee,
} from '../geometry/hitTest';
import { recognizeSmartInk } from '../geometry/shapeRecognizer';
import { applyAreaEraser } from '../geometry/strokeErasing';
import { renderScene } from '../canvas/renderer';
import { createId, hashSeed } from '../utils/id';
import { EquationOverlay } from './EquationOverlay';
import { MediaOverlay } from './MediaOverlay';
import { TextEditorOverlay } from './TextEditorOverlay';

interface WhiteboardStageProps {
  page: BoardPage;
  theme: ThemeMode;
  mode: BoardMode;
  camera: Camera;
  onCameraChange: React.Dispatch<React.SetStateAction<Camera>>;
  onSetZoom: (zoom: number, pivot?: Point, viewport?: { w: number; h: number }) => void;
  activeTool: ToolId;
  activeShapeKind: ShapeKind;
  eraserMode: EraserMode;
  selectMode: SelectMode;
  toolStyle: ToolStyle;
  selectedIds: string[];
  onSetSelection: (ids: string[]) => void;
  editingText: ActiveTextEdit | null;
  onSetEditingText: (edit: ActiveTextEdit | null) => void;
  spacePressed: boolean;
  isPresenting: boolean;
  onAddElement: (el: BoardElement, selectAfter?: boolean) => void;
  onPatchElements: (patches: Record<string, Partial<BoardElement>>, transient?: boolean) => void;
  onReplaceElements: (els: BoardElement[], transient?: boolean) => void;
  onBeginTransient: () => void;
  onEndTransient: () => void;
  onEditEquation: (elId: string) => void;
  onOpenNewEquation: (worldPt: Point) => void;
  onSwitchToSelect: () => void;
  onViewportChange?: (vp: { w: number; h: number }) => void;
  onNotify?: (msg: string) => void;
  rulerState?: RulerState;
  onDropFiles?: (files: FileList, worldPt: Point) => void;
  onCursorWorldMove?: (x: number, y: number) => void;
  onLaserBroadcast?: (pts: LaserTrailPoint[]) => void;
  remoteLaserPoints?: LaserTrailPoint[];
  readOnly?: boolean;
  laserMode?: LaserMode;
}

type DragState =
  | { kind: 'pan'; startScreen: Point; startCamera: Camera }
  | {
      kind: 'draw';
      brush: 'pen' | 'calligraphy' | 'pencil' | 'highlighter';
      points: StrokePoint[];
      id: string;
      seed: number;
      snapped: BoardElement | null;
      lastHoldPt: Point;
      holdTimer: number | null;
      rulerEdge?: { origin: Point; dir: Point };
    }
  | {
      kind: 'shape';
      shapeKind: ShapeKind;
      startWorld: Point;
      currentWorld: Point;
      id: string;
    }
  | {
      kind: 'connector';
      isArrow: boolean;
      startWorld: Point;
      currentWorld: Point;
      startAnchor: AnchorPoint | null;
      endAnchor: AnchorPoint | null;
      id: string;
    }
  | { kind: 'marquee'; startWorld: Point; currentWorld: Point }
  | { kind: 'lasso'; points: Point[] }
  | {
      kind: 'move';
      startWorld: Point;
      origElements: Map<string, BoardElement>;
      origBounds: Bounds;
    }
  | {
      kind: 'handle';
      handle: ResizeHandle;
      startWorld: Point;
      origElements: Map<string, BoardElement>;
      origBounds: Bounds;
      origRotation: number;
    }
  | { kind: 'eraseStroke'; markedIds: Set<string> }
  | { kind: 'eraseArea'; workingElements: BoardElement[]; changed: boolean }
  | { kind: 'laser'; strokeId: number };

const SMART_INK_HOLD_MS = 540;
const PALM_REJECTION_WINDOW_MS = 420;

export const WhiteboardStage: React.FC<WhiteboardStageProps> = ({
  page,
  theme,
  mode,
  camera,
  onCameraChange,
  onSetZoom,
  activeTool,
  activeShapeKind,
  eraserMode,
  selectMode,
  toolStyle,
  selectedIds,
  onSetSelection,
  editingText,
  onSetEditingText,
  spacePressed,
  isPresenting,
  onAddElement,
  onPatchElements,
  onReplaceElements,
  onBeginTransient,
  onEndTransient,
  onEditEquation,
  onOpenNewEquation,
  onSwitchToSelect,
  onViewportChange,
  onNotify,
  rulerState,
  onDropFiles,
  onCursorWorldMove,
  onLaserBroadcast,
  remoteLaserPoints,
  readOnly,
  laserMode = 'dot',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });

  // High-frequency ephemeral visual state kept in refs for silky 60-120fps drawing
  const dragRef = useRef<DragState | null>(null);
  const previewElRef = useRef<BoardElement | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const hoveredAnchorsRef = useRef<AnchorPoint[]>([]);
  const activeAnchorRef = useRef<AnchorPoint | null>(null);
  const snapGuidesRef = useRef<AlignGuide[]>([]);
  const hoverEraseIdsRef = useRef<Set<string>>(new Set());
  const laserPointsRef = useRef<LaserTrailPoint[]>([]);
  const laserStrokeSeqRef = useRef(0);
  const eraserCursorRef = useRef<{ x: number; y: number; radius: number } | null>(null);
  const cursorStyleRef = useRef<string>('default');
  const [cursorStyle, setCursorStyle] = useState<string>('default');

  // Palm rejection & multi-touch pinch zoom refs
  const activePenIdRef = useRef<number | null>(null);
  const lastPenTimeRef = useRef<number>(0);
  const touchPointersRef = useRef<Map<number, Point>>(new Map());
  const pinchStateRef = useRef<{ dist: number; mid: Point; camera: Camera } | null>(null);

  const rafRef = useRef<number | null>(null);
  const latestPropsRef = useRef({
    page,
    theme,
    mode,
    camera,
    selectedIds,
    editingText,
    isPresenting,
    viewport,
  });
  latestPropsRef.current = {
    page,
    theme,
    mode,
    camera,
    selectedIds,
    editingText,
    isPresenting,
    viewport,
  };

  const updateCursor = useCallback((next: string) => {
    if (cursorStyleRef.current !== next) {
      cursorStyleRef.current = next;
      setCursorStyle(next);
    }
  }, []);

  const scheduleRender = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        page: curPage,
        theme: curTheme,
        mode: curMode,
        camera: curCam,
        selectedIds: curSel,
        editingText: curEdit,
        isPresenting: curPres,
        viewport: vp,
      } = latestPropsRef.current;

      const now = performance.now();
      const isAlive = (pt: LaserTrailPoint) => {
        const ttl = pt.mode === 'ink' ? (pt.holdMs ?? 3000) + 700 : 1050;
        return now - pt.t <= ttl;
      };
      // Trim expired laser & disappearing ink points
      const activeLaser = laserPointsRef.current.filter(isAlive);
      laserPointsRef.current = activeLaser;
      const mergedLaser = remoteLaserPoints?.length
        ? [...activeLaser, ...remoteLaserPoints.filter(isAlive)]
        : activeLaser;

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const drag = dragRef.current;

      const marquee =
        drag?.kind === 'marquee' ? normalizeBounds(drag.startWorld, drag.currentWorld) : null;
      const lasso = drag?.kind === 'lasso' ? drag.points : [];

      renderScene({
        ctx,
        width: vp.w,
        height: vp.h,
        dpr,
        page: curPage,
        camera: curCam,
        theme: curTheme,
        mode: curMode,
        previewElement: previewElRef.current,
        editingElementId: curEdit?.elementId || null,
        hoverEraseIds: hoverEraseIdsRef.current,
        overlay: {
          selectedIds: new Set(curSel),
          hoveredId: hoveredIdRef.current,
          marquee,
          lasso,
          snapGuides: snapGuidesRef.current,
          hoveredAnchors: hoveredAnchorsRef.current,
          activeAnchor: activeAnchorRef.current,
          laserPoints: mergedLaser,
          eraserCursor: eraserCursorRef.current,
          isPresenting: curPres,
        },
        now,
        onAsyncImageLoad: scheduleRender,
      });

      // Keep animating while laser or disappearing ink trail is visible
      if (mergedLaser.length > 0) {
        scheduleRender();
      }
    });
  }, []);

  // Re-render whenever React document / camera / selection changes
  useEffect(() => {
    scheduleRender();
  }, [page, theme, mode, camera, selectedIds, editingText, isPresenting, viewport, scheduleRender]);

  // Resize observer keeps canvas pixel-crisp without ever wiping unnecessarily
  const onViewportChangeRef = useRef(onViewportChange);
  onViewportChangeRef.current = onViewportChange;
  const lastSizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const prev = lastSizeRef.current;
      if (prev.w === w && prev.h === h && prev.dpr === dpr) return;
      lastSizeRef.current = { w, h, dpr };

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      latestPropsRef.current.viewport = { w, h };
      setViewport({ w, h });
      onViewportChangeRef.current?.({ w, h });
      scheduleRender();
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scheduleRender]);

  // Cleanup timers & RAF on unmount (must clear ref so remounts/StrictMode keep rendering!)
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (dragRef.current?.kind === 'draw' && dragRef.current.holdTimer) {
        clearTimeout(dragRef.current.holdTimer);
      }
    };
  }, []);

  // Sync cursor hint with active tool
  useEffect(() => {
    if (spacePressed || activeTool === 'hand') updateCursor('grab');
    else if (activeTool === 'select') updateCursor('default');
    else if (activeTool === 'text') updateCursor('text');
    else if (activeTool === 'eraser') updateCursor('none');
    else if (activeTool === 'laser') updateCursor('none');
    else updateCursor('crosshair');
    if (activeTool !== 'eraser') {
      eraserCursorRef.current = null;
      scheduleRender();
    }
  }, [activeTool, spacePressed, updateCursor, scheduleRender]);

  const screenToWorld = useCallback((clientX: number, clientY: number): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { camera: curCam, viewport: vp } = latestPropsRef.current;
    return {
      x: (sx - vp.w / 2 - curCam.x) / curCam.zoom,
      y: (sy - vp.h / 2 - curCam.y) / curCam.zoom,
    };
  }, []);

  const getLocalScreen = useCallback((clientX: number, clientY: number): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  const buildRecognizedElement = useCallback(
    (points: StrokePoint[], color: string, width: number, opacity: number, lineStyle: ToolStyle['lineStyle']): BoardElement | null => {
      const rec = recognizeSmartInk(points);
      if (!rec) return null;
      const now = Date.now();
      if (rec.kind === 'connector') {
        const con: ConnectorElement = {
          id: createId('con'),
          type: 'connector',
          x: Math.min(rec.startX, rec.endX),
          y: Math.min(rec.startY, rec.endY),
          width: Math.max(Math.abs(rec.endX - rec.startX), 1),
          height: Math.max(Math.abs(rec.endY - rec.startY), 1),
          rotation: 0,
          opacity,
          startX: rec.startX,
          startY: rec.startY,
          endX: rec.endX,
          endY: rec.endY,
          routing: 'straight',
          startHead: 'none',
          endHead: rec.endHead,
          strokeColor: color,
          strokeWidth: Math.max(2, width),
          lineStyle,
          createdAt: now,
          updatedAt: now,
        };
        return syncConnectorBox(con);
      }
      return {
        id: createId('shp'),
        type: 'shape',
        shapeKind: rec.shapeKind,
        x: rec.x,
        y: rec.y,
        width: rec.width,
        height: rec.height,
        rotation: 0,
        opacity,
        strokeColor: color,
        fillColor: toolStyle.fillColor,
        strokeWidth: Math.max(2, width),
        lineStyle,
        createdAt: now,
        updatedAt: now,
      } as ShapeElement;
    },
    [toolStyle.fillColor]
  );

  const buildStrokePreview = useCallback(
    (
      id: string,
      brush: 'pen' | 'calligraphy' | 'pencil' | 'highlighter',
      worldPoints: StrokePoint[],
      seed: number
    ): StrokeElement => {
      const box = normalizeStrokePoints(worldPoints);
      const now = Date.now();
      return {
        id,
        type: 'stroke',
        brush,
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        rotation: 0,
        opacity: brush === 'highlighter' ? 1 : toolStyle.opacity,
        points: box.points,
        color:
          brush === 'highlighter' && toolStyle.strokeColor === 'auto'
            ? '#fde047'
            : toolStyle.strokeColor,
        strokeWidth: brush === 'highlighter' ? toolStyle.highlighterWidth : toolStyle.strokeWidth,
        lineStyle: brush === 'highlighter' ? 'solid' : toolStyle.lineStyle,
        seed,
        createdAt: now,
        updatedAt: now,
      };
    },
    [toolStyle]
  );

  const buildShapePreview = useCallback(
    (id: string, kind: ShapeKind, a: Point, b: Point, shift: boolean): ShapeElement => {
      let endX = b.x;
      let endY = b.y;
      if (shift) {
        const dx = endX - a.x;
        const dy = endY - a.y;
        const s = Math.max(Math.abs(dx), Math.abs(dy));
        endX = a.x + Math.sign(dx || 1) * s;
        endY = a.y + Math.sign(dy || 1) * s;
      }
      const x = Math.min(a.x, endX);
      const y = Math.min(a.y, endY);
      const now = Date.now();
      return {
        id,
        type: 'shape',
        shapeKind: kind,
        x,
        y,
        width: Math.max(Math.abs(endX - a.x), 8),
        height: Math.max(Math.abs(endY - a.y), 8),
        rotation: 0,
        opacity: toolStyle.opacity,
        strokeColor: toolStyle.strokeColor,
        fillColor: toolStyle.fillColor,
        strokeWidth: Math.max(1, toolStyle.strokeWidth),
        lineStyle: toolStyle.lineStyle,
        createdAt: now,
        updatedAt: now,
      };
    },
    [toolStyle]
  );

  const buildConnectorPreview = useCallback(
    (
      id: string,
      isArrow: boolean,
      start: Point,
      end: Point,
      startAnchor: AnchorPoint | null,
      endAnchor: AnchorPoint | null
    ): ConnectorElement => {
      const now = Date.now();
      const sPt = startAnchor ? startAnchor.point : start;
      const ePt = endAnchor ? endAnchor.point : end;
      return syncConnectorBox({
        id,
        type: 'connector',
        x: Math.min(sPt.x, ePt.x),
        y: Math.min(sPt.y, ePt.y),
        width: Math.max(Math.abs(ePt.x - sPt.x), 1),
        height: Math.max(Math.abs(ePt.y - sPt.y), 1),
        rotation: 0,
        opacity: toolStyle.opacity,
        startX: sPt.x,
        startY: sPt.y,
        endX: ePt.x,
        endY: ePt.y,
        routing: toolStyle.arrowRouting,
        startHead: isArrow ? toolStyle.arrowStartHead : 'none',
        endHead: isArrow ? toolStyle.arrowEndHead : 'none',
        strokeColor: toolStyle.strokeColor,
        strokeWidth: Math.max(2, toolStyle.strokeWidth),
        lineStyle: toolStyle.lineStyle,
        startBinding: startAnchor ? { elementId: startAnchor.elementId, anchor: startAnchor.anchor } : undefined,
        endBinding: endAnchor ? { elementId: endAnchor.elementId, anchor: endAnchor.anchor } : undefined,
        createdAt: now,
        updatedAt: now,
      });
    },
    [toolStyle]
  );

  const isPalmRejected = (e: React.PointerEvent): boolean => {
    if (e.pointerType !== 'touch') return false;
    if (activePenIdRef.current !== null) return true;
    if (performance.now() - lastPenTimeRef.current < PALM_REJECTION_WINDOW_MS) return true;
    if ((e.width && e.width > 42) || (e.height && e.height > 42)) return true;
    return false;
  };

  // Compute smart snap alignment guides while dragging objects
  const computeMoveSnap = (
    movingIds: Set<string>,
    origBounds: Bounds,
    dx: number,
    dy: number
  ): { dx: number; dy: number; guides: AlignGuide[] } => {
    const { page: curPage, mode: curMode, camera: curCam } = latestPropsRef.current;
    const threshold = 6 / curCam.zoom;
    const movingLeft = origBounds.x + dx;
    const movingCx = movingLeft + origBounds.width / 2;
    const movingRight = movingLeft + origBounds.width;
    const movingTop = origBounds.y + dy;
    const movingCy = movingTop + origBounds.height / 2;
    const movingBottom = movingTop + origBounds.height;

    const targetX: number[] = [];
    const targetY: number[] = [];

    // Also snap to slide center in deck modes
    if (PAGE_DIMENSIONS[curMode]) {
      targetX.push(0);
      targetY.push(0);
    }

    for (const el of curPage.elements) {
      if (movingIds.has(el.id)) continue;
      const b = getElementWorldBounds(el);
      targetX.push(b.x, b.x + b.width / 2, b.x + b.width);
      targetY.push(b.y, b.y + b.height / 2, b.y + b.height);
    }

    let snapDx = dx;
    let snapDy = dy;
    let bestXDist = threshold;
    let bestYDist = threshold;
    let matchedX: number | null = null;
    let matchedY: number | null = null;

    for (const tx of targetX) {
      for (const mx of [movingLeft, movingCx, movingRight]) {
        const d = Math.abs(tx - mx);
        if (d < bestXDist) {
          bestXDist = d;
          snapDx = dx + (tx - mx);
          matchedX = tx;
        }
      }
    }
    for (const ty of targetY) {
      for (const my of [movingTop, movingCy, movingBottom]) {
        const d = Math.abs(ty - my);
        if (d < bestYDist) {
          bestYDist = d;
          snapDy = dy + (ty - my);
          matchedY = ty;
        }
      }
    }

    const guides: AlignGuide[] = [];
    if (matchedX !== null) {
      guides.push({ axis: 'x', value: matchedX, start: movingTop - 80, end: movingBottom + 80 });
    }
    if (matchedY !== null) {
      guides.push({ axis: 'y', value: matchedY, start: movingLeft - 80, end: movingRight + 80 });
    }
    return { dx: snapDx, dy: snapDy, guides };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (editingText) return;
    if (isPalmRejected(e)) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    if (e.pointerType === 'pen') {
      activePenIdRef.current = e.pointerId;
      lastPenTimeRef.current = performance.now();
    }

    // Track touch pointers for two-finger pan / pinch zoom
    if (e.pointerType === 'touch') {
      touchPointersRef.current.set(e.pointerId, getLocalScreen(e.clientX, e.clientY));
      if (touchPointersRef.current.size === 2) {
        // Cancel any in-progress single-finger draw cleanly
        if (dragRef.current?.kind === 'draw' && dragRef.current.holdTimer) {
          clearTimeout(dragRef.current.holdTimer);
        }
        dragRef.current = null;
        previewElRef.current = null;
        const pts = Array.from(touchPointersRef.current.values());
        pinchStateRef.current = {
          dist: Math.max(10, dist(pts[0], pts[1])),
          mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
          camera: latestPropsRef.current.camera,
        };
        return;
      }
    }

    const screenPt = getLocalScreen(e.clientX, e.clientY);
    const worldPt = screenToWorld(e.clientX, e.clientY);

    // Pan mode: Space held, middle mouse, or Hand tool
    if (spacePressed || e.button === 1 || activeTool === 'hand') {
      dragRef.current = {
        kind: 'pan',
        startScreen: screenPt,
        startCamera: latestPropsRef.current.camera,
      };
      updateCursor('grabbing');
      return;
    }

    if (e.button !== 0) return;

    // View-only permission check during a Live Class
    if (readOnly && activeTool !== 'laser') {
      onNotify?.('Viewing only — raise your hand to request drawing access');
      return;
    }

    // Laser pointer & Disappearing Ink Pen (ephemeral — never saved to history or exports)
    if (activeTool === 'laser') {
      laserStrokeSeqRef.current += 1;
      dragRef.current = { kind: 'laser', strokeId: laserStrokeSeqRef.current };
      const holdMs = laserMode === 'ink' ? toolStyle.laserFadeSec * 1000 : 0;
      const pt: LaserTrailPoint = {
        x: worldPt.x,
        y: worldPt.y,
        t: performance.now(),
        color: toolStyle.laserColor,
        strokeId: laserStrokeSeqRef.current,
        mode: laserMode,
        holdMs,
      };
      laserPointsRef.current.push(pt);
      onLaserBroadcast?.([pt]);
      scheduleRender();
      return;
    }

    // Ink tools
    if (
      activeTool === 'pen' ||
      activeTool === 'calligraphy' ||
      activeTool === 'pencil' ||
      activeTool === 'highlighter'
    ) {
      const id = createId('stk');
      const seed = hashSeed(id);
      const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.58;

      // Snap-to-edge detection when the Virtual Ruler is visible on screen
      let startWorldPt = worldPt;
      let rulerEdge: { origin: Point; dir: Point } | undefined;
      if (rulerState?.visible) {
        const rad = (rulerState.angleDeg * Math.PI) / 180;
        const ux = Math.cos(rad);
        const uy = Math.sin(rad);
        const nx = -uy;
        const ny = ux;
        const halfLen = rulerState.length / 2;
        const halfH = 38;
        const dx = screenPt.x - rulerState.x;
        const dy = screenPt.y - rulerState.y;
        const along = dx * ux + dy * uy;
        const perp = dx * nx + dy * ny;
        if (Math.abs(along) <= halfLen + 24) {
          const nearTop = Math.abs(perp + halfH) <= 28;
          const nearBottom = Math.abs(perp - halfH) <= 28;
          if (nearTop || nearBottom) {
            const side = nearTop ? -halfH - 2 : halfH + 2;
            const snappedScreen = {
              x: rulerState.x + ux * along + nx * side,
              y: rulerState.y + uy * along + ny * side,
            };
            const rect = canvas.getBoundingClientRect();
            const originWorld = screenToWorld(rect.left + rulerState.x + nx * side, rect.top + rulerState.y + ny * side);
            const unitWorld = screenToWorld(rect.left + rulerState.x + ux * 100 + nx * side, rect.top + rulerState.y + uy * 100 + ny * side);
            const dirLen = Math.hypot(unitWorld.x - originWorld.x, unitWorld.y - originWorld.y) || 1;
            rulerEdge = {
              origin: originWorld,
              dir: { x: (unitWorld.x - originWorld.x) / dirLen, y: (unitWorld.y - originWorld.y) / dirLen },
            };
            startWorldPt = screenToWorld(rect.left + snappedScreen.x, rect.top + snappedScreen.y);
            onNotify?.('Snapped to ruler edge');
          }
        }
      }

      const points: StrokePoint[] = [{ x: startWorldPt.x, y: startWorldPt.y, pressure, t: performance.now() }];
      dragRef.current = {
        kind: 'draw',
        brush: activeTool,
        points,
        id,
        seed,
        snapped: null,
        lastHoldPt: startWorldPt,
        holdTimer: null,
        rulerEdge,
      };
      previewElRef.current = buildStrokePreview(id, activeTool, points, seed);
      scheduleRender();
      return;
    }

    // Eraser tool
    if (activeTool === 'eraser') {
      const r = toolStyle.eraserWidth / camera.zoom;
      eraserCursorRef.current = { x: worldPt.x, y: worldPt.y, radius: r };
      if (eraserMode === 'stroke') {
        const marked = new Set<string>();
        for (const el of page.elements) {
          if (el.type === 'stroke' && !el.locked && hitTestStroke(el, worldPt, r)) {
            marked.add(el.id);
          }
        }
        hoverEraseIdsRef.current = marked;
        dragRef.current = { kind: 'eraseStroke', markedIds: marked };
      } else {
        onBeginTransient();
        const res = applyAreaEraser(page.elements, worldPt, r);
        dragRef.current = {
          kind: 'eraseArea',
          workingElements: res.elements,
          changed: res.changed,
        };
        if (res.changed) onReplaceElements(res.elements, true);
      }
      scheduleRender();
      return;
    }

    // Shapes
    if (activeTool === 'shape') {
      const id = createId('shp');
      dragRef.current = {
        kind: 'shape',
        shapeKind: activeShapeKind,
        startWorld: worldPt,
        currentWorld: worldPt,
        id,
      };
      previewElRef.current = buildShapePreview(id, activeShapeKind, worldPt, worldPt, e.shiftKey);
      scheduleRender();
      return;
    }

    // Line / Arrow connectors (with anchor snap!)
    if (activeTool === 'line' || activeTool === 'arrow') {
      const id = createId('con');
      const snapRadius = 24 / camera.zoom;
      const startAnchor = findNearestAnchor(worldPt, page.elements, snapRadius);
      activeAnchorRef.current = startAnchor;
      dragRef.current = {
        kind: 'connector',
        isArrow: activeTool === 'arrow',
        startWorld: worldPt,
        currentWorld: worldPt,
        startAnchor,
        endAnchor: null,
        id,
      };
      previewElRef.current = buildConnectorPreview(
        id,
        activeTool === 'arrow',
        worldPt,
        worldPt,
        startAnchor,
        null
      );
      scheduleRender();
      return;
    }

    // Text Box click creation
    if (activeTool === 'text') {
      const now = Date.now();
      const newText: TextElement = {
        id: createId('txt'),
        type: 'text',
        x: worldPt.x,
        y: worldPt.y - 16,
        width: 260,
        height: 44,
        rotation: 0,
        opacity: toolStyle.opacity,
        textHtml: '',
        color: toolStyle.strokeColor,
        fontSize: toolStyle.fontSize,
        fontFamily: toolStyle.fontFamily,
        textAlign: toolStyle.textAlign,
        createdAt: now,
        updatedAt: now,
      };
      onAddElement(newText, true);
      onSetEditingText({ elementId: newText.id, isNew: true });
      onSwitchToSelect();
      return;
    }

    // Sticky Note click creation
    if (activeTool === 'sticky') {
      const now = Date.now();
      const newSticky: StickyElement = {
        id: createId('stk'),
        type: 'sticky',
        x: worldPt.x - 105,
        y: worldPt.y - 95,
        width: 210,
        height: 190,
        rotation: (Math.random() - 0.5) * 0.04,
        opacity: toolStyle.opacity,
        color: toolStyle.stickyColor,
        textHtml: '',
        textColor: getStickyInk(toolStyle.stickyColor),
        fontFamily: 'hand',
        textAlign: 'center',
        createdAt: now,
        updatedAt: now,
      };
      onAddElement(newSticky, true);
      onSetEditingText({ elementId: newSticky.id, isNew: true });
      onSwitchToSelect();
      return;
    }

    // Equation click creation
    if (activeTool === 'equation') {
      onOpenNewEquation(worldPt);
      onSwitchToSelect();
      return;
    }

    // SELECT tool
    const selectedEls = page.elements.filter((el) => selectedIds.includes(el.id));
    const anyLocked = selectedEls.some((el) => el.locked);

    // 1) Check transform handles on current selection first
    if (!anyLocked && selectedEls.length > 0) {
      const hitHandle = hitTestHandles(worldPt, selectedEls, camera.zoom);
      if (hitHandle) {
        const origElements = new Map<string, BoardElement>();
        selectedEls.forEach((el) => origElements.set(el.id, { ...el }));
        const origBounds =
          selectedEls.length === 1
            ? getElementUnrotatedBounds(selectedEls[0])
            : getCombinedBounds(selectedEls) || { x: 0, y: 0, width: 1, height: 1 };
        onBeginTransient();
        dragRef.current = {
          kind: 'handle',
          handle: hitHandle.handle,
          startWorld: worldPt,
          origElements,
          origBounds,
          origRotation: selectedEls.length === 1 ? selectedEls[0].rotation : 0,
        };
        return;
      }
    }

    // 2) Hit test element under pointer
    const hitEl = findTopElementAt(page.elements, worldPt, camera.zoom, true);
    if (hitEl) {
      let nextSel: string[];
      if (e.shiftKey) {
        nextSel = selectedIds.includes(hitEl.id)
          ? selectedIds.filter((id) => id !== hitEl.id)
          : [...selectedIds, hitEl.id];
        onSetSelection(nextSel);
      } else if (selectedIds.includes(hitEl.id)) {
        nextSel = selectedIds;
      } else {
        onSetSelection([hitEl.id]);
        nextSel = [hitEl.id];
      }

      // Expand groups for dragging
      const groupIds = new Set<string>();
      for (const el of page.elements) {
        if (nextSel.includes(el.id) && el.groupId) groupIds.add(el.groupId);
      }
      const dragTargets = page.elements.filter(
        (el) => (nextSel.includes(el.id) || (el.groupId && groupIds.has(el.groupId))) && !el.locked
      );
      if (dragTargets.length > 0 && !hitEl.locked) {
        const origElements = new Map<string, BoardElement>();
        dragTargets.forEach((el) => origElements.set(el.id, { ...el }));
        const origBounds = getCombinedBounds(dragTargets) || { x: 0, y: 0, width: 1, height: 1 };
        onBeginTransient();
        dragRef.current = {
          kind: 'move',
          startWorld: worldPt,
          origElements,
          origBounds,
        };
      }
      return;
    }

    // 3) Clicked empty board -> deselect & start marquee or lasso
    if (!e.shiftKey) onSetSelection([]);
    if (selectMode === 'lasso') {
      dragRef.current = { kind: 'lasso', points: [worldPt] };
    } else {
      dragRef.current = { kind: 'marquee', startWorld: worldPt, currentWorld: worldPt };
    }
    scheduleRender();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPalmRejected(e)) return;

    // Two-finger pinch zoom / pan
    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, getLocalScreen(e.clientX, e.clientY));
      if (touchPointersRef.current.size === 2 && pinchStateRef.current) {
        const pts = Array.from(touchPointersRef.current.values());
        const curDist = Math.max(10, dist(pts[0], pts[1]));
        const curMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        const init = pinchStateRef.current;
        const scaleFactor = curDist / init.dist;
        const nextZoom = clamp(init.camera.zoom * scaleFactor, 0.1, 5.0);
        const vp = latestPropsRef.current.viewport;
        const worldAtInitMid = {
          x: (init.mid.x - vp.w / 2 - init.camera.x) / init.camera.zoom,
          y: (init.mid.y - vp.h / 2 - init.camera.y) / init.camera.zoom,
        };
        onCameraChange({
          zoom: nextZoom,
          x: curMid.x - vp.w / 2 - worldAtInitMid.x * nextZoom,
          y: curMid.y - vp.h / 2 - worldAtInitMid.y * nextZoom,
        });
        return;
      }
    }

    const screenPt = getLocalScreen(e.clientX, e.clientY);
    const worldPt = screenToWorld(e.clientX, e.clientY);
    onCursorWorldMove?.(worldPt.x, worldPt.y);
    const drag = dragRef.current;

    // Idle hover feedback (no active drag)
    if (!drag) {
      if (activeTool === 'eraser') {
        eraserCursorRef.current = { x: worldPt.x, y: worldPt.y, radius: toolStyle.eraserWidth / camera.zoom };
        scheduleRender();
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        const near = findNearestAnchor(worldPt, page.elements, 40 / camera.zoom);
        const target = near ? page.elements.find((el) => el.id === near.elementId) : null;
        hoveredAnchorsRef.current = target ? getElementAnchors(target) : [];
        activeAnchorRef.current = near && dist(worldPt, near.point) <= 24 / camera.zoom ? near : null;
        scheduleRender();
      } else if (activeTool === 'select' && !spacePressed) {
        const selectedEls = page.elements.filter((el) => selectedIds.includes(el.id));
        const handle =
          selectedEls.length > 0 && !selectedEls.some((el) => el.locked)
            ? hitTestHandles(worldPt, selectedEls, camera.zoom)
            : null;
        if (handle) {
          updateCursor(handle.cursor);
        } else {
          const hit = findTopElementAt(page.elements, worldPt, camera.zoom, true);
          hoveredIdRef.current = hit?.id || null;
          updateCursor(hit ? (hit.locked ? 'not-allowed' : 'move') : 'default');
          scheduleRender();
        }
      }
      return;
    }

    if (drag.kind === 'pan') {
      const dx = screenPt.x - drag.startScreen.x;
      const dy = screenPt.y - drag.startScreen.y;
      onCameraChange({
        ...drag.startCamera,
        x: drag.startCamera.x + dx,
        y: drag.startCamera.y + dy,
      });
      return;
    }

    if (drag.kind === 'laser') {
      const holdMs = laserMode === 'ink' ? toolStyle.laserFadeSec * 1000 : 0;
      laserPointsRef.current.push({
        x: worldPt.x,
        y: worldPt.y,
        t: performance.now(),
        color: toolStyle.laserColor,
        strokeId: drag.strokeId,
        mode: laserMode,
        holdMs,
      });
      onLaserBroadcast?.(laserPointsRef.current.slice(-4));
      scheduleRender();
      return;
    }

    if (drag.kind === 'draw') {
      // Collect coalesced events for buttery stylus accuracy
      const nativeEvent = e.nativeEvent as PointerEvent;
      const events =
        typeof nativeEvent.getCoalescedEvents === 'function'
          ? nativeEvent.getCoalescedEvents()
          : [nativeEvent];

      if (drag.rulerEdge) {
        // Project smoothly onto the ruler's edge for a razor-sharp straight line
        const { origin, dir } = drag.rulerEdge;
        const proj = (worldPt.x - origin.x) * dir.x + (worldPt.y - origin.y) * dir.y;
        const snapped = { x: origin.x + dir.x * proj, y: origin.y + dir.y * proj };
        drag.points = [drag.points[0], { x: snapped.x, y: snapped.y, pressure: 0.62, t: performance.now() }];
        previewElRef.current = buildStrokePreview(drag.id, drag.brush, drag.points, drag.seed);
        scheduleRender();
        return;
      }

      for (const ev of events) {
        const wp = screenToWorld(ev.clientX, ev.clientY);
        const last = drag.points[drag.points.length - 1];
        if (dist(last, wp) < 1.2) continue;
        let pressure = 0.56;
        if (ev.pointerType === 'pen' && ev.pressure > 0) {
          pressure = clamp(ev.pressure, 0.12, 1);
        } else {
          // Natural velocity-based pressure simulation for mouse & touch
          const speed = dist(last, wp) / Math.max(8, performance.now() - (last.t || performance.now() - 16));
          pressure = clamp(0.84 - speed * 0.28, 0.28, 0.88);
        }
        drag.points.push({ x: wp.x, y: wp.y, pressure, t: performance.now() });
      }

      if (drag.snapped) {
        // User continued moving after snap; stay in shape preview or revert if moved far
        if (dist(worldPt, drag.lastHoldPt) > 18) {
          drag.snapped = null;
        }
      }

      if (!drag.snapped) {
        previewElRef.current = buildStrokePreview(drag.id, drag.brush, drag.points, drag.seed);
      }

      // Hold-still-to-snap timer for Smart Ink (non-highlighter)
      if (drag.brush !== 'highlighter') {
        if (dist(worldPt, drag.lastHoldPt) > 7) {
          drag.lastHoldPt = worldPt;
          if (drag.holdTimer) clearTimeout(drag.holdTimer);
          drag.holdTimer = window.setTimeout(() => {
            if (dragRef.current !== drag) return;
            const snapped = buildRecognizedElement(
              drag.points,
              toolStyle.strokeColor,
              toolStyle.strokeWidth,
              toolStyle.opacity,
              toolStyle.lineStyle
            );
            if (snapped) {
              drag.snapped = snapped;
              previewElRef.current = snapped;
              onNotify?.('Shape snapped');
              scheduleRender();
            }
          }, SMART_INK_HOLD_MS);
        }
      }

      scheduleRender();
      return;
    }

    if (drag.kind === 'eraseStroke') {
      const r = toolStyle.eraserWidth / camera.zoom;
      eraserCursorRef.current = { x: worldPt.x, y: worldPt.y, radius: r };
      for (const el of page.elements) {
        if (el.type === 'stroke' && !el.locked && hitTestStroke(el, worldPt, r)) {
          drag.markedIds.add(el.id);
        }
      }
      hoverEraseIdsRef.current = new Set(drag.markedIds);
      scheduleRender();
      return;
    }

    if (drag.kind === 'eraseArea') {
      const r = toolStyle.eraserWidth / camera.zoom;
      eraserCursorRef.current = { x: worldPt.x, y: worldPt.y, radius: r };
      const res = applyAreaEraser(drag.workingElements, worldPt, r);
      if (res.changed) {
        drag.workingElements = res.elements;
        drag.changed = true;
        onReplaceElements(res.elements, true);
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'shape') {
      drag.currentWorld = worldPt;
      previewElRef.current = buildShapePreview(
        drag.id,
        drag.shapeKind,
        drag.startWorld,
        worldPt,
        e.shiftKey
      );
      scheduleRender();
      return;
    }

    if (drag.kind === 'connector') {
      let targetEnd = worldPt;
      if (e.shiftKey) {
        const angle = snapAngle(Math.atan2(worldPt.y - drag.startWorld.y, worldPt.x - drag.startWorld.x), 15);
        const len = dist(drag.startWorld, worldPt);
        targetEnd = {
          x: drag.startWorld.x + Math.cos(angle) * len,
          y: drag.startWorld.y + Math.sin(angle) * len,
        };
      }
      const near = findNearestAnchor(worldPt, page.elements, 26 / camera.zoom);
      drag.endAnchor = near;
      const host = near ? page.elements.find((el) => el.id === near.elementId) : null;
      hoveredAnchorsRef.current = host ? getElementAnchors(host) : [];
      activeAnchorRef.current = near;
      drag.currentWorld = targetEnd;
      previewElRef.current = buildConnectorPreview(
        drag.id,
        drag.isArrow,
        drag.startWorld,
        targetEnd,
        drag.startAnchor,
        near
      );
      scheduleRender();
      return;
    }

    if (drag.kind === 'marquee') {
      drag.currentWorld = worldPt;
      scheduleRender();
      return;
    }

    if (drag.kind === 'lasso') {
      const last = drag.points[drag.points.length - 1];
      if (dist(last, worldPt) > 4) {
        drag.points.push(worldPt);
        scheduleRender();
      }
      return;
    }

    if (drag.kind === 'move') {
      const rawDx = worldPt.x - drag.startWorld.x;
      const rawDy = worldPt.y - drag.startWorld.y;
      const snapped = computeMoveSnap(new Set(drag.origElements.keys()), drag.origBounds, rawDx, rawDy);
      snapGuidesRef.current = snapped.guides;

      const patches: Record<string, Partial<BoardElement>> = {};
      drag.origElements.forEach((orig, id) => {
        if (orig.type === 'connector') {
          patches[id] = {
            x: orig.x + snapped.dx,
            y: orig.y + snapped.dy,
            startX: orig.startX + snapped.dx,
            startY: orig.startY + snapped.dy,
            endX: orig.endX + snapped.dx,
            endY: orig.endY + snapped.dy,
            // Detach binding only if dragged solo without its host
            startBinding:
              orig.startBinding && drag.origElements.has(orig.startBinding.elementId)
                ? orig.startBinding
                : undefined,
            endBinding:
              orig.endBinding && drag.origElements.has(orig.endBinding.elementId)
                ? orig.endBinding
                : undefined,
          };
        } else {
          patches[id] = { x: orig.x + snapped.dx, y: orig.y + snapped.dy };
        }
      });
      onPatchElements(patches, true);
      scheduleRender();
      return;
    }

    if (drag.kind === 'handle') {
      applyHandleDrag(drag, worldPt, e.shiftKey, e.altKey);
      scheduleRender();
    }
  };

  const applyHandleDrag = (
    drag: Extract<DragState, { kind: 'handle' }>,
    worldPt: Point,
    shift: boolean,
    alt: boolean
  ) => {
    const ids = Array.from(drag.origElements.keys());
    if (ids.length === 0) return;

    // Special case: connector start / end / curve-control handles
    if (ids.length === 1) {
      const orig = drag.origElements.get(ids[0])!;
      if (orig.type === 'connector') {
        const exclude = new Set([orig.id]);
        if (drag.handle === 'start') {
          const snap = findNearestAnchor(worldPt, page.elements, 26 / camera.zoom, exclude);
          const host = snap ? page.elements.find((el) => el.id === snap.elementId) : null;
          hoveredAnchorsRef.current = host ? getElementAnchors(host) : [];
          activeAnchorRef.current = snap;
          const pt = snap ? snap.point : worldPt;
          const updated = syncConnectorBox({
            ...orig,
            startX: pt.x,
            startY: pt.y,
            startBinding: snap ? { elementId: snap.elementId, anchor: snap.anchor } : undefined,
          });
          onPatchElements({ [orig.id]: updated }, true);
          return;
        }
        if (drag.handle === 'end') {
          const snap = findNearestAnchor(worldPt, page.elements, 26 / camera.zoom, exclude);
          const host = snap ? page.elements.find((el) => el.id === snap.elementId) : null;
          hoveredAnchorsRef.current = host ? getElementAnchors(host) : [];
          activeAnchorRef.current = snap;
          const pt = snap ? snap.point : worldPt;
          const updated = syncConnectorBox({
            ...orig,
            endX: pt.x,
            endY: pt.y,
            endBinding: snap ? { elementId: snap.elementId, anchor: snap.anchor } : undefined,
          });
          onPatchElements({ [orig.id]: updated }, true);
          return;
        }
        if (drag.handle === 'control') {
          const midX = (orig.startX + orig.endX) / 2;
          const midY = (orig.startY + orig.endY) / 2;
          const updated = syncConnectorBox({
            ...orig,
            controlOffset: { x: worldPt.x - midX, y: worldPt.y - midY },
          });
          onPatchElements({ [orig.id]: updated }, true);
          return;
        }
      }
    }

    const ob = drag.origBounds;
    const ocx = ob.x + ob.width / 2;
    const ocy = ob.y + ob.height / 2;

    if (drag.handle === 'rotate') {
      const startAngle = Math.atan2(drag.startWorld.y - ocy, drag.startWorld.x - ocx);
      const curAngle = Math.atan2(worldPt.y - ocy, worldPt.x - ocx);
      let delta = curAngle - startAngle;
      if (ids.length === 1) {
        const finalAngle = shift ? snapAngle(drag.origRotation + delta, 15) : drag.origRotation + delta;
        onPatchElements({ [ids[0]]: { rotation: finalAngle } }, true);
      } else {
        if (shift) delta = snapAngle(delta, 15);
        const patches: Record<string, Partial<BoardElement>> = {};
        drag.origElements.forEach((orig, id) => {
          const ec = { x: orig.x + orig.width / 2, y: orig.y + orig.height / 2 };
          const nc = rotatePoint(ec, { x: ocx, y: ocy }, delta);
          if (orig.type === 'connector') {
            const ns = rotatePoint({ x: orig.startX, y: orig.startY }, { x: ocx, y: ocy }, delta);
            const ne = rotatePoint({ x: orig.endX, y: orig.endY }, { x: ocx, y: ocy }, delta);
            patches[id] = syncConnectorBox({ ...orig, startX: ns.x, startY: ns.y, endX: ne.x, endY: ne.y });
          } else {
            patches[id] = {
              x: nc.x - orig.width / 2,
              y: nc.y - orig.height / 2,
              rotation: orig.rotation + delta,
            };
          }
        });
        onPatchElements(patches, true);
      }
      return;
    }

    // Resize handle computation in box's unrotated local frame
    const localStart = drag.origRotation
      ? rotatePoint(drag.startWorld, { x: ocx, y: ocy }, -drag.origRotation)
      : drag.startWorld;
    const localCur = drag.origRotation
      ? rotatePoint(worldPt, { x: ocx, y: ocy }, -drag.origRotation)
      : worldPt;
    const dx = localCur.x - localStart.x;
    const dy = localCur.y - localStart.y;

    let nx = ob.x;
    let ny = ob.y;
    let nw = ob.width;
    let nh = ob.height;

    const hasW = drag.handle.includes('w');
    const hasE = drag.handle.includes('e');
    const hasN = drag.handle.includes('n');
    const hasS = drag.handle.includes('s');

    if (hasE) nw = ob.width + dx;
    if (hasW) {
      nx = ob.x + dx;
      nw = ob.width - dx;
    }
    if (hasS) nh = ob.height + dy;
    if (hasN) {
      ny = ob.y + dy;
      nh = ob.height - dy;
    }

    if (alt) {
      if (hasE || hasW) {
        nw = ob.width + (hasE ? dx : -dx) * 2;
        nx = ocx - nw / 2;
      }
      if (hasN || hasS) {
        nh = ob.height + (hasS ? dy : -dy) * 2;
        ny = ocy - nh / 2;
      }
    }

    // Keep aspect ratio on Shift (or corner resize for equations)
    const isEquation = ids.length === 1 && drag.origElements.get(ids[0])?.type === 'equation';
    if ((shift || isEquation) && (hasW || hasE) && (hasN || hasS)) {
      const ratio = ob.width / Math.max(ob.height, 1);
      if (Math.abs(nw / ob.width) >= Math.abs(nh / ob.height)) {
        const targetH = Math.abs(nw) / ratio;
        if (hasN) ny = ob.y + ob.height - targetH;
        nh = targetH;
      } else {
        const targetW = Math.abs(nh) * ratio;
        if (hasW) nx = ob.x + ob.width - targetW;
        nw = targetW;
      }
    }

    const minSize = 18;
    if (nw < minSize) {
      if (hasW) nx = ob.x + ob.width - minSize;
      nw = minSize;
    }
    if (nh < minSize) {
      if (hasN) ny = ob.y + ob.height - minSize;
      nh = minSize;
    }

    const scaleX = nw / Math.max(ob.width, 1);
    const scaleY = nh / Math.max(ob.height, 1);
    const patches: Record<string, Partial<BoardElement>> = {};

    // For a rotated single element, keep the opposite corner/edge pinned accurately in world space
    if (ids.length === 1 && drag.origRotation) {
      const orig = drag.origElements.get(ids[0])!;
      if (orig.type !== 'connector') {
        const localNewCenter = { x: nx + nw / 2, y: ny + nh / 2 };
        const worldNewCenter = rotatePoint(localNewCenter, { x: ocx, y: ocy }, drag.origRotation);
        const alignedX = worldNewCenter.x - nw / 2;
        const alignedY = worldNewCenter.y - nh / 2;
        if (orig.type === 'stroke') {
          patches[orig.id] = {
            x: alignedX,
            y: alignedY,
            width: nw,
            height: nh,
            points: orig.points.map((p) => ({
              ...p,
              x: p.x * scaleX,
              y: p.y * scaleY,
            })),
          };
        } else if (orig.type === 'equation') {
          const uni = Math.max(scaleX, scaleY);
          patches[orig.id] = {
            x: alignedX,
            y: alignedY,
            width: nw,
            height: nh,
            fontSize: clamp(Math.round(orig.fontSize * uni), 12, 96),
          };
        } else {
          patches[orig.id] = {
            x: alignedX,
            y: alignedY,
            width: nw,
            height: nh,
          };
        }
        onPatchElements(patches, true);
        return;
      }
    }

    drag.origElements.forEach((orig, id) => {
      if (orig.type === 'stroke') {
        patches[id] = {
          x: nx + (orig.x - ob.x) * scaleX,
          y: ny + (orig.y - ob.y) * scaleY,
          width: orig.width * scaleX,
          height: orig.height * scaleY,
          points: orig.points.map((p) => ({
            ...p,
            x: p.x * scaleX,
            y: p.y * scaleY,
          })),
        };
      } else if (orig.type === 'equation') {
        const uni = Math.max(scaleX, scaleY);
        patches[id] = {
          x: nx + (orig.x - ob.x) * scaleX,
          y: ny + (orig.y - ob.y) * scaleY,
          width: nw,
          height: nh,
          fontSize: clamp(Math.round(orig.fontSize * uni), 12, 96),
        };
      } else if (orig.type === 'connector') {
        patches[id] = syncConnectorBox({
          ...orig,
          startX: nx + (orig.startX - ob.x) * scaleX,
          startY: ny + (orig.startY - ob.y) * scaleY,
          endX: nx + (orig.endX - ob.x) * scaleX,
          endY: ny + (orig.endY - ob.y) * scaleY,
        });
      } else {
        patches[id] = {
          x: nx + (orig.x - ob.x) * scaleX,
          y: ny + (orig.y - ob.y) * scaleY,
          width: Math.max(minSize, orig.width * scaleX),
          height: Math.max(minSize, orig.height * scaleY),
        };
      }
    });

    onPatchElements(patches, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'pen') {
      lastPenTimeRef.current = performance.now();
      if (activePenIdRef.current === e.pointerId) activePenIdRef.current = null;
    }
    if (e.pointerType === 'touch') {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size < 2) pinchStateRef.current = null;
    }

    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;

    if (drag.kind === 'pan') {
      updateCursor(spacePressed || activeTool === 'hand' ? 'grab' : 'default');
      return;
    }

    if (drag.kind === 'draw') {
      if (drag.holdTimer) clearTimeout(drag.holdTimer);
      previewElRef.current = null;

      if (drag.snapped) {
        onAddElement(drag.snapped, false);
      } else if (toolStyle.smartInk && drag.brush !== 'highlighter') {
        const recognized = buildRecognizedElement(
          drag.points,
          toolStyle.strokeColor,
          toolStyle.strokeWidth,
          toolStyle.opacity,
          toolStyle.lineStyle
        );
        if (recognized) {
          onAddElement(recognized, false);
          onNotify?.('Shape snapped');
        } else {
          onAddElement(buildStrokePreview(drag.id, drag.brush, drag.points, drag.seed), false);
        }
      } else {
        onAddElement(buildStrokePreview(drag.id, drag.brush, drag.points, drag.seed), false);
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'eraseStroke') {
      if (drag.markedIds.size > 0) {
        onReplaceElements(page.elements.filter((el) => !drag.markedIds.has(el.id)));
      }
      hoverEraseIdsRef.current = new Set();
      scheduleRender();
      return;
    }

    if (drag.kind === 'eraseArea') {
      onEndTransient();
      scheduleRender();
      return;
    }

    if (drag.kind === 'shape') {
      const finalEl = previewElRef.current;
      previewElRef.current = null;
      if (finalEl && finalEl.width >= 10 && finalEl.height >= 10) {
        onAddElement(finalEl, true);
        onSwitchToSelect();
      } else if (finalEl) {
        // Click creates a nicely sized default shape
        onAddElement({ ...finalEl, width: 150, height: 110, x: finalEl.x - 75, y: finalEl.y - 55 }, true);
        onSwitchToSelect();
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'connector') {
      const finalEl = previewElRef.current as ConnectorElement | null;
      previewElRef.current = null;
      hoveredAnchorsRef.current = [];
      activeAnchorRef.current = null;
      if (finalEl && Math.hypot(finalEl.endX - finalEl.startX, finalEl.endY - finalEl.startY) >= 12) {
        onAddElement(finalEl, true);
        onSwitchToSelect();
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'marquee') {
      const box = normalizeBounds(drag.startWorld, drag.currentWorld);
      if (box.width > 4 || box.height > 4) {
        const hits = selectElementsInMarquee(page.elements, box).map((el) => el.id);
        onSetSelection(hits);
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'lasso') {
      if (drag.points.length >= 3) {
        const hits = selectElementsInLasso(page.elements, drag.points).map((el) => el.id);
        onSetSelection(hits);
      }
      scheduleRender();
      return;
    }

    if (drag.kind === 'move' || drag.kind === 'handle') {
      snapGuidesRef.current = [];
      hoveredAnchorsRef.current = [];
      activeAnchorRef.current = null;
      onEndTransient();
      scheduleRender();
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPresenting || activeTool === 'hand' || spacePressed) return;
    const worldPt = screenToWorld(e.clientX, e.clientY);
    const hit = findTopElementAt(page.elements, worldPt, camera.zoom, true);

    if (hit && !hit.locked) {
      if (hit.type === 'equation') {
        onEditEquation(hit.id);
        return;
      }
      if (hit.type === 'text' || hit.type === 'sticky' || hit.type === 'shape') {
        onSetSelection([hit.id]);
        onSetEditingText({ elementId: hit.id });
        return;
      }
    }

    // Double-click empty board in Select mode inserts a clean text box
    if (!hit && activeTool === 'select') {
      const now = Date.now();
      const newText: TextElement = {
        id: createId('txt'),
        type: 'text',
        x: worldPt.x,
        y: worldPt.y - 14,
        width: 260,
        height: 44,
        rotation: 0,
        opacity: toolStyle.opacity,
        textHtml: '',
        color: toolStyle.strokeColor,
        fontSize: toolStyle.fontSize,
        fontFamily: toolStyle.fontFamily,
        textAlign: toolStyle.textAlign,
        createdAt: now,
        updatedAt: now,
      };
      onAddElement(newText, true);
      onSetEditingText({ elementId: newText.id, isNew: true });
    }
  };

  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pivot = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      const smoothFactor = Math.abs(e.deltaY) < 40 ? (e.deltaY < 0 ? 1.04 : 1 / 1.04) : factor;
      onSetZoom(latestPropsRef.current.camera.zoom * smoothFactor, pivot, latestPropsRef.current.viewport);
    },
    [onSetZoom]
  );

  // Attach non-passive wheel listener for smooth zoom without page bounce
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const editingElement = editingText
    ? page.elements.find((el) => el.id === editingText.elementId)
    : undefined;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0 && onDropFiles) {
          e.preventDefault();
          const pt = screenToWorld(e.clientX, e.clientY);
          onDropFiles(e.dataTransfer.files, pt);
        }
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-none"
        style={{ cursor: cursorStyle }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          eraserCursorRef.current = null;
          scheduleRender();
        }}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Crisp camera-synced KaTeX math formula layer */}
      <EquationOverlay
        elements={page.elements}
        camera={camera}
        viewport={viewport}
        theme={theme}
        mode={mode}
        isPresenting={isPresenting}
      />

      {/* Playable YouTube embeds, bookmark cards, and pinned voice notes */}
      <MediaOverlay
        elements={page.elements}
        camera={camera}
        viewport={viewport}
        mode={mode}
        isPresenting={isPresenting}
        onSelectElement={(id) => onSetSelection([id])}
      />

      {/* Inline rich text editor overlay */}
      {editingElement &&
        (editingElement.type === 'text' ||
          editingElement.type === 'sticky' ||
          editingElement.type === 'shape') && (
          <TextEditorOverlay
            element={editingElement}
            camera={camera}
            viewport={viewport}
            theme={theme}
            onPatch={(patch, transient) =>
              onPatchElements({ [editingElement.id]: patch }, transient)
            }
            onCommit={(html, measuredHeight) => {
              const stripped = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
              if (editingElement.type === 'text' && !stripped && editingText?.isNew) {
                onReplaceElements(page.elements.filter((el) => el.id !== editingElement.id));
                onSetSelection([]);
              } else {
                const patch: Partial<BoardElement> = { textHtml: html };
                if (measuredHeight && editingElement.type === 'text') {
                  patch.height = measuredHeight;
                }
                onPatchElements({ [editingElement.id]: patch }, false);
              }
              onSetEditingText(null);
            }}
            onCancel={() => {
              if (editingText?.isNew && editingElement.type === 'text') {
                onReplaceElements(page.elements.filter((el) => el.id !== editingElement.id));
                onSetSelection([]);
              }
              onSetEditingText(null);
            }}
          />
        )}

      {/* Subtle empty hint on a brand-new blank slide */}
      {page.elements.length === 0 && !isPresenting && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div
            className="rounded-2xl px-6 py-4 text-center opacity-55"
            style={{ color: 'var(--cb-text-muted)' }}
          >
            <p className="text-base font-semibold">Start drawing, typing, or dropping shapes</p>
            <p className="mt-1 text-xs">Double-click anywhere to add text • Press ? for shortcuts</p>
          </div>
        </div>
      )}
    </div>
  );
};
