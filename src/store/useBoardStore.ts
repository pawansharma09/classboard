import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveTextEdit,
  AlignAction,
  BoardDocument,
  BoardElement,
  BoardMode,
  BoardPage,
  Camera,
  EraserMode,
  LaserMode,
  PageBackground,
  SelectMode,
  ShapeKind,
  ThemeMode,
  ToolId,
  ToolStyle,
  ZOrderAction,
} from '../types/board';
import { PAGE_DIMENSIONS } from '../constants/palette';
import { clamp } from '../geometry/math';
import { getCombinedBounds, getElementWorldBounds } from '../geometry/bounds';
import { resolveBoundConnectors } from '../geometry/anchors';
import { createId } from '../utils/id';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  replacePresent,
  undoHistory,
  type HistoryState,
} from './history';
import { loadSavedBoard, loadSavedTheme, saveBoardLocal, saveTheme } from './persistence';
import { createBlankPage } from './sampleBoard';

export const DEFAULT_TOOL_STYLE: ToolStyle = {
  strokeColor: 'auto',
  fillColor: 'transparent',
  opacity: 1,
  strokeWidth: 4,
  highlighterWidth: 26,
  eraserWidth: 22,
  lineStyle: 'solid',
  arrowRouting: 'straight',
  arrowStartHead: 'none',
  arrowEndHead: 'arrow',
  stickyColor: '#fef08a',
  fontFamily: 'sans',
  fontSize: 22,
  textAlign: 'left',
  smartInk: false,
  laserColor: '#ff2d55',
  laserFadeSec: 3,
};

export function useBoardStore() {
  const [history, setHistory] = useState<HistoryState>(() => createHistory(loadSavedBoard()));
  const [theme, setThemeState] = useState<ThemeMode>(() => loadSavedTheme());
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, zoom: 1 });
  const [activeTool, setActiveTool] = useState<ToolId>('select');
  const [activeShapeKind, setActiveShapeKind] = useState<ShapeKind>('rect');
  const [eraserMode, setEraserMode] = useState<EraserMode>('stroke');
  const [laserMode, setLaserMode] = useState<LaserMode>('dot');
  const [selectMode, setSelectMode] = useState<SelectMode>('box');
  const [toolStyle, setToolStyle] = useState<ToolStyle>(DEFAULT_TOOL_STYLE);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingText, setEditingText] = useState<ActiveTextEdit | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  const clipboardRef = useRef<BoardElement[]>([]);
  const pasteOffsetRef = useRef(0);

  const doc = history.present;
  const activePage = useMemo<BoardPage>(() => {
    return doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
  }, [doc]);

  // Persist theme & apply attribute on root element
  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    saveTheme(next);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  // Debounced auto-save to device
  useEffect(() => {
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      saveBoardLocal(doc);
      setSaveStatus('saved');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [doc]);

  // Helper to commit a full undoable document mutation
  const commitDoc = useCallback((updater: (prev: BoardDocument) => BoardDocument) => {
    setHistory((prev) => {
      const next = updater(prev.present);
      if (next === prev.present) return prev;
      return pushHistory(prev, { ...next, updatedAt: Date.now() });
    });
  }, []);

  // Helper to update present frame live without pushing undo entries yet
  const previewDoc = useCallback((updater: (prev: BoardDocument) => BoardDocument) => {
    setHistory((prev) => {
      const next = updater(prev.present);
      if (next === prev.present) return prev;
      return replacePresent(prev, next);
    });
  }, []);

  // Snapshot before starting a live drag/resize/rotate
  const dragBaseRef = useRef<BoardDocument | null>(null);

  const beginTransientChange = useCallback(() => {
    dragBaseRef.current = history.present;
  }, [history.present]);

  const endTransientChange = useCallback(() => {
    const base = dragBaseRef.current;
    dragBaseRef.current = null;
    if (!base) return;
    setHistory((curr) => {
      if (curr.present === base) return curr;
      const committed = { ...curr.present, updatedAt: Date.now() };
      return pushHistory({ past: curr.past, present: base, future: curr.future }, committed);
    });
  }, []);

  // Update elements on active page cleanly (always resolves bound smart connectors!)
  const updateActivePageElements = useCallback(
    (updater: (elements: BoardElement[]) => BoardElement[], transient = false) => {
      const fn = transient ? previewDoc : commitDoc;
      fn((prev) => {
        const idx = prev.pages.findIndex((p) => p.id === prev.activePageId);
        if (idx === -1) return prev;
        const page = prev.pages[idx];
        const rawNext = updater(page.elements);
        if (rawNext === page.elements) return prev;
        const nextElements = resolveBoundConnectors(rawNext);
        const pages = prev.pages.slice();
        pages[idx] = { ...page, elements: nextElements };
        return { ...prev, pages };
      });
    },
    [commitDoc, previewDoc]
  );

  const addElement = useCallback(
    (el: BoardElement, selectAfter = false) => {
      updateActivePageElements((els) => [...els, el]);
      if (selectAfter) setSelectedIds([el.id]);
    },
    [updateActivePageElements]
  );

  const addElementsBatch = useCallback(
    (newEls: BoardElement[], backgroundPatch?: Partial<PageBackground>, createNewPageTitle?: string) => {
      if (newEls.length === 0) return;
      commitDoc((prev) => {
        if (createNewPageTitle) {
          const newPage: BoardPage = {
            id: createId('pg'),
            title: createNewPageTitle,
            elements: resolveBoundConnectors(newEls),
            background: { pattern: 'blank', color: '', gridSpacing: 32, ...(backgroundPatch || {}) },
          };
          return {
            ...prev,
            pages: [...prev.pages, newPage],
            activePageId: newPage.id,
          };
        }
        const idx = prev.pages.findIndex((p) => p.id === prev.activePageId);
        if (idx === -1) return prev;
        const page = prev.pages[idx];
        const pages = prev.pages.slice();
        pages[idx] = {
          ...page,
          elements: resolveBoundConnectors([...page.elements, ...newEls]),
          background: backgroundPatch ? { ...page.background, ...backgroundPatch } : page.background,
        };
        return { ...prev, pages };
      });
      setSelectedIds([]);
      setEditingText(null);
    },
    [commitDoc]
  );

  const addPagesBatch = useCallback(
    (newPages: BoardPage[], switchToFirst = true) => {
      if (newPages.length === 0) return;
      commitDoc((prev) => ({
        ...prev,
        pages: [...prev.pages, ...newPages],
        activePageId: switchToFirst ? newPages[0].id : prev.activePageId,
      }));
      setSelectedIds([]);
      setEditingText(null);
    },
    [commitDoc]
  );

  const updatePageNotes = useCallback(
    (notes: string) => {
      previewDoc((prev) => {
        const idx = prev.pages.findIndex((p) => p.id === prev.activePageId);
        if (idx === -1) return prev;
        const pages = prev.pages.slice();
        pages[idx] = { ...pages[idx], notes };
        return { ...prev, pages };
      });
    },
    [previewDoc]
  );

  const setImageAsLockedBackground = useCallback(
    (imageId: string) => {
      commitDoc((prev) => {
        const idx = prev.pages.findIndex((p) => p.id === prev.activePageId);
        if (idx === -1) return prev;
        const page = prev.pages[idx];
        const target = page.elements.find((e) => e.id === imageId && e.type === 'image');
        if (!target || target.type !== 'image') return prev;
        const pages = prev.pages.slice();
        pages[idx] = {
          ...page,
          elements: page.elements.filter((e) => e.id !== imageId),
          background: {
            ...page.background,
            imageUrl: target.src,
            imageOpacity: target.opacity,
            imageFit: 'contain',
          },
        };
        return { ...prev, pages };
      });
      setSelectedIds([]);
    },
    [commitDoc]
  );

  const replaceElementsBatch = useCallback(
    (nextElements: BoardElement[], transient = false) => {
      updateActivePageElements(() => nextElements, transient);
    },
    [updateActivePageElements]
  );

  const patchElements = useCallback(
    (patches: Record<string, Partial<BoardElement>>, transient = false) => {
      updateActivePageElements(
        (els) =>
          els.map((el) => {
            const p = patches[el.id];
            if (!p) return el;
            return { ...el, ...p, updatedAt: Date.now() } as BoardElement;
          }),
        transient
      );
    },
    [updateActivePageElements]
  );

  const undo = useCallback(() => {
    setEditingText(null);
    setHistory((prev) => undoHistory(prev));
    setSelectedIds([]);
  }, []);

  const redo = useCallback(() => {
    setEditingText(null);
    setHistory((prev) => redoHistory(prev));
    setSelectedIds([]);
  }, []);

  const setTitle = useCallback(
    (title: string) => {
      commitDoc((prev) => ({ ...prev, title: title.trim() || 'Untitled Board' }));
    },
    [commitDoc]
  );

  const setBoardMode = useCallback(
    (mode: BoardMode) => {
      commitDoc((prev) => ({ ...prev, mode }));
    },
    [commitDoc]
  );

  const loadDocument = useCallback((nextDoc: BoardDocument) => {
    setEditingText(null);
    setSelectedIds([]);
    setHistory(createHistory(nextDoc));
    setCamera({ x: 0, y: 0, zoom: 1 });
  }, []);

  const syncRemoteDocument = useCallback((nextDoc: BoardDocument) => {
    setHistory((prev) => replacePresent(prev, nextDoc));
  }, []);

  const createNewBoard = useCallback(() => {
    const page = createBlankPage('Slide 1');
    loadDocument({
      id: createId('brd'),
      title: 'Untitled Lesson',
      mode: doc.mode,
      pages: [page],
      activePageId: page.id,
      updatedAt: Date.now(),
    });
  }, [doc.mode, loadDocument]);

  // Page / Slide operations
  const setActivePage = useCallback(
    (pageId: string) => {
      if (pageId === doc.activePageId) return;
      setEditingText(null);
      setSelectedIds([]);
      setHistory((prev) => replacePresent(prev, { ...prev.present, activePageId: pageId }));
    },
    [doc.activePageId]
  );

  const stepPage = useCallback(
    (delta: number) => {
      const idx = doc.pages.findIndex((p) => p.id === doc.activePageId);
      const nextIdx = clamp(idx + delta, 0, doc.pages.length - 1);
      if (nextIdx !== idx) {
        setActivePage(doc.pages[nextIdx].id);
      }
    },
    [doc.pages, doc.activePageId, setActivePage]
  );

  const addPage = useCallback(() => {
    commitDoc((prev) => {
      const newPage: BoardPage = {
        ...createBlankPage(`Slide ${prev.pages.length + 1}`),
        background: { ...activePage.background },
      };
      return {
        ...prev,
        pages: [...prev.pages, newPage],
        activePageId: newPage.id,
      };
    });
    setSelectedIds([]);
    setEditingText(null);
  }, [commitDoc, activePage.background]);

  const duplicatePage = useCallback(
    (pageId: string) => {
      commitDoc((prev) => {
        const idx = prev.pages.findIndex((p) => p.id === pageId);
        if (idx === -1) return prev;
        const src = prev.pages[idx];
        const idMap = new Map<string, string>();
        src.elements.forEach((el) => idMap.set(el.id, createId(el.type.slice(0, 3))));
        const clonedElements = src.elements.map((el) => {
          const base = { ...el, id: idMap.get(el.id)!, updatedAt: Date.now() };
          if (base.type === 'connector') {
            return {
              ...base,
              startBinding: base.startBinding && idMap.has(base.startBinding.elementId)
                ? { ...base.startBinding, elementId: idMap.get(base.startBinding.elementId)! }
                : undefined,
              endBinding: base.endBinding && idMap.has(base.endBinding.elementId)
                ? { ...base.endBinding, elementId: idMap.get(base.endBinding.elementId)! }
                : undefined,
            };
          }
          return base;
        });
        const copy: BoardPage = {
          id: createId('pg'),
          title: `${src.title} Copy`,
          background: { ...src.background },
          elements: clonedElements,
        };
        const pages = prev.pages.slice();
        pages.splice(idx + 1, 0, copy);
        return { ...prev, pages, activePageId: copy.id };
      });
      setSelectedIds([]);
    },
    [commitDoc]
  );

  const deletePage = useCallback(
    (pageId: string) => {
      commitDoc((prev) => {
        if (prev.pages.length <= 1) return prev;
        const idx = prev.pages.findIndex((p) => p.id === pageId);
        if (idx === -1) return prev;
        const pages = prev.pages.filter((p) => p.id !== pageId);
        const activePageId =
          prev.activePageId === pageId
            ? pages[Math.min(idx, pages.length - 1)].id
            : prev.activePageId;
        return { ...prev, pages, activePageId };
      });
      setSelectedIds([]);
      setEditingText(null);
    },
    [commitDoc]
  );

  const reorderPages = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      commitDoc((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.pages.length ||
          toIndex >= prev.pages.length
        ) {
          return prev;
        }
        const pages = prev.pages.slice();
        const [moved] = pages.splice(fromIndex, 1);
        pages.splice(toIndex, 0, moved);
        return { ...prev, pages };
      });
    },
    [commitDoc]
  );

  const updateBackground = useCallback(
    (patch: Partial<PageBackground>) => {
      commitDoc((prev) => {
        const idx = prev.pages.findIndex((p) => p.id === prev.activePageId);
        if (idx === -1) return prev;
        const pages = prev.pages.slice();
        pages[idx] = {
          ...pages[idx],
          background: { ...pages[idx].background, ...patch },
        };
        return { ...prev, pages };
      });
    },
    [commitDoc]
  );

  const clearCurrentPage = useCallback(() => {
    if (activePage.elements.length === 0) return;
    updateActivePageElements(() => []);
    setSelectedIds([]);
    setEditingText(null);
  }, [activePage.elements.length, updateActivePageElements]);

  // Expand selection automatically to include group siblings
  const expandWithGroups = useCallback(
    (ids: string[]): string[] => {
      const groupIds = new Set<string>();
      for (const el of activePage.elements) {
        if (ids.includes(el.id) && el.groupId) groupIds.add(el.groupId);
      }
      if (groupIds.size === 0) return ids;
      const set = new Set(ids);
      for (const el of activePage.elements) {
        if (el.groupId && groupIds.has(el.groupId)) set.add(el.id);
      }
      return Array.from(set);
    },
    [activePage.elements]
  );

  const setSelection = useCallback(
    (ids: string[]) => {
      setSelectedIds(expandWithGroups(ids));
    },
    [expandWithGroups]
  );

  const deleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    updateActivePageElements((els) => els.filter((el) => !set.has(el.id) || Boolean(el.locked)));
    setSelectedIds([]);
    setEditingText(null);
  }, [selectedIds, updateActivePageElements]);

  const selectAll = useCallback(() => {
    setSelectedIds(activePage.elements.filter((el) => !el.locked).map((el) => el.id));
  }, [activePage.elements]);

  const copySelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    clipboardRef.current = activePage.elements
      .filter((el) => set.has(el.id))
      .map((el) => ({ ...el }));
    pasteOffsetRef.current = 0;
  }, [selectedIds, activePage.elements]);

  const cutSelected = useCallback(() => {
    copySelected();
    deleteSelected();
  }, [copySelected, deleteSelected]);

  const cloneElementsWithOffset = useCallback((source: BoardElement[], dx: number, dy: number) => {
    const idMap = new Map<string, string>();
    const groupMap = new Map<string, string>();
    source.forEach((el) => {
      idMap.set(el.id, createId(el.type.slice(0, 3)));
      if (el.groupId && !groupMap.has(el.groupId)) {
        groupMap.set(el.groupId, createId('grp'));
      }
    });
    return source.map((el) => {
      const base = {
        ...el,
        id: idMap.get(el.id)!,
        x: el.x + dx,
        y: el.y + dy,
        locked: false,
        groupId: el.groupId ? groupMap.get(el.groupId) : undefined,
        updatedAt: Date.now(),
      };
      if (base.type === 'connector') {
        return {
          ...base,
          startX: base.startX + dx,
          startY: base.startY + dy,
          endX: base.endX + dx,
          endY: base.endY + dy,
          startBinding:
            base.startBinding && idMap.has(base.startBinding.elementId)
              ? { ...base.startBinding, elementId: idMap.get(base.startBinding.elementId)! }
              : undefined,
          endBinding:
            base.endBinding && idMap.has(base.endBinding.elementId)
              ? { ...base.endBinding, elementId: idMap.get(base.endBinding.elementId)! }
              : undefined,
        };
      }
      return base;
    });
  }, []);

  const pasteClipboard = useCallback(() => {
    if (clipboardRef.current.length === 0) return;
    pasteOffsetRef.current += 28;
    const clones = cloneElementsWithOffset(
      clipboardRef.current,
      pasteOffsetRef.current,
      pasteOffsetRef.current
    );
    updateActivePageElements((els) => [...els, ...clones]);
    setSelectedIds(clones.map((c) => c.id));
  }, [cloneElementsWithOffset, updateActivePageElements]);

  const duplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    const src = activePage.elements.filter((el) => set.has(el.id));
    const clones = cloneElementsWithOffset(src, 26, 26);
    updateActivePageElements((els) => [...els, ...clones]);
    setSelectedIds(clones.map((c) => c.id));
  }, [selectedIds, activePage.elements, cloneElementsWithOffset, updateActivePageElements]);

  const toggleGroup = useCallback(() => {
    if (selectedIds.length < 2) return;
    const set = new Set(selectedIds);
    const selected = activePage.elements.filter((el) => set.has(el.id));
    const firstGroup = selected[0]?.groupId;
    const allSameGroup = Boolean(firstGroup) && selected.every((el) => el.groupId === firstGroup);
    if (allSameGroup) {
      updateActivePageElements((els) =>
        els.map((el) => (set.has(el.id) ? { ...el, groupId: undefined } : el))
      );
    } else {
      const grp = createId('grp');
      updateActivePageElements((els) =>
        els.map((el) => (set.has(el.id) ? { ...el, groupId: grp } : el))
      );
    }
  }, [selectedIds, activePage.elements, updateActivePageElements]);

  const toggleLock = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    const selected = activePage.elements.filter((el) => set.has(el.id));
    const shouldUnlock = selected.every((el) => el.locked);
    updateActivePageElements((els) =>
      els.map((el) => (set.has(el.id) ? { ...el, locked: !shouldUnlock } : el))
    );
  }, [selectedIds, activePage.elements, updateActivePageElements]);

  const flipSelected = useCallback(
    (axis: 'x' | 'y') => {
      if (selectedIds.length === 0) return;
      const set = new Set(selectedIds);
      updateActivePageElements((els) =>
        els.map((el) => {
          if (!set.has(el.id) || el.locked) return el;
          if (el.type === 'connector') {
            return axis === 'x'
              ? { ...el, startX: el.endX, endX: el.startX }
              : { ...el, startY: el.endY, endY: el.startY };
          }
          return axis === 'x' ? { ...el, flipX: !el.flipX } : { ...el, flipY: !el.flipY };
        })
      );
    },
    [selectedIds, updateActivePageElements]
  );

  const reorderZOrder = useCallback(
    (action: ZOrderAction) => {
      if (selectedIds.length === 0) return;
      const set = new Set(selectedIds);
      updateActivePageElements((els) => {
        const next = els.slice();
        if (action === 'front') {
          const rest = next.filter((el) => !set.has(el.id));
          const sel = next.filter((el) => set.has(el.id));
          return [...rest, ...sel];
        }
        if (action === 'back') {
          const sel = next.filter((el) => set.has(el.id));
          const rest = next.filter((el) => !set.has(el.id));
          return [...sel, ...rest];
        }
        if (action === 'forward') {
          for (let i = next.length - 2; i >= 0; i--) {
            if (set.has(next[i].id) && !set.has(next[i + 1].id)) {
              const tmp = next[i];
              next[i] = next[i + 1];
              next[i + 1] = tmp;
            }
          }
          return next;
        }
        for (let i = 1; i < next.length; i++) {
          if (set.has(next[i].id) && !set.has(next[i - 1].id)) {
            const tmp = next[i];
            next[i] = next[i - 1];
            next[i - 1] = tmp;
          }
        }
        return next;
      });
    },
    [selectedIds, updateActivePageElements]
  );

  const alignSelected = useCallback(
    (action: AlignAction) => {
      if (selectedIds.length < 2) return;
      const set = new Set(selectedIds);
      const selected = activePage.elements.filter((el) => set.has(el.id) && !el.locked);
      if (selected.length < 2) return;

      const items = selected.map((el) => ({ el, bounds: getElementWorldBounds(el) }));
      const total = getCombinedBounds(selected);
      if (!total) return;

      const deltas = new Map<string, { dx: number; dy: number }>();

      if (action === 'left') {
        items.forEach(({ el, bounds }) => deltas.set(el.id, { dx: total.x - bounds.x, dy: 0 }));
      } else if (action === 'center') {
        const cx = total.x + total.width / 2;
        items.forEach(({ el, bounds }) =>
          deltas.set(el.id, { dx: cx - (bounds.x + bounds.width / 2), dy: 0 })
        );
      } else if (action === 'right') {
        const r = total.x + total.width;
        items.forEach(({ el, bounds }) =>
          deltas.set(el.id, { dx: r - (bounds.x + bounds.width), dy: 0 })
        );
      } else if (action === 'top') {
        items.forEach(({ el, bounds }) => deltas.set(el.id, { dx: 0, dy: total.y - bounds.y }));
      } else if (action === 'middle') {
        const cy = total.y + total.height / 2;
        items.forEach(({ el, bounds }) =>
          deltas.set(el.id, { dx: 0, dy: cy - (bounds.y + bounds.height / 2) })
        );
      } else if (action === 'bottom') {
        const b = total.y + total.height;
        items.forEach(({ el, bounds }) =>
          deltas.set(el.id, { dx: 0, dy: b - (bounds.y + bounds.height) })
        );
      } else if (action === 'distributeH' && items.length >= 3) {
        const sorted = items.slice().sort((a, b) => a.bounds.x - b.bounds.x);
        const sumW = sorted.reduce((acc, it) => acc + it.bounds.width, 0);
        const gap = (total.width - sumW) / (sorted.length - 1);
        let cursorX = total.x;
        sorted.forEach(({ el, bounds }) => {
          deltas.set(el.id, { dx: cursorX - bounds.x, dy: 0 });
          cursorX += bounds.width + gap;
        });
      } else if (action === 'distributeV' && items.length >= 3) {
        const sorted = items.slice().sort((a, b) => a.bounds.y - b.bounds.y);
        const sumH = sorted.reduce((acc, it) => acc + it.bounds.height, 0);
        const gap = (total.height - sumH) / (sorted.length - 1);
        let cursorY = total.y;
        sorted.forEach(({ el, bounds }) => {
          deltas.set(el.id, { dx: 0, dy: cursorY - bounds.y });
          cursorY += bounds.height + gap;
        });
      }

      if (deltas.size === 0) return;
      updateActivePageElements((els) =>
        els.map((el) => {
          const d = deltas.get(el.id);
          if (!d || (d.dx === 0 && d.dy === 0)) return el;
          if (el.type === 'connector') {
            return {
              ...el,
              x: el.x + d.dx,
              y: el.y + d.dy,
              startX: el.startX + d.dx,
              startY: el.startY + d.dy,
              endX: el.endX + d.dx,
              endY: el.endY + d.dy,
            };
          }
          return { ...el, x: el.x + d.dx, y: el.y + d.dy };
        })
      );
    },
    [selectedIds, activePage.elements, updateActivePageElements]
  );

  const nudgeSelected = useCallback(
    (dx: number, dy: number) => {
      if (selectedIds.length === 0) return;
      const set = new Set(selectedIds);
      updateActivePageElements((els) =>
        els.map((el) => {
          if (!set.has(el.id) || el.locked) return el;
          if (el.type === 'connector') {
            return {
              ...el,
              x: el.x + dx,
              y: el.y + dy,
              startX: el.startX + dx,
              startY: el.startY + dy,
              endX: el.endX + dx,
              endY: el.endY + dy,
            };
          }
          return { ...el, x: el.x + dx, y: el.y + dy };
        })
      );
    },
    [selectedIds, updateActivePageElements]
  );

  // Camera zoom & fit controls
  const setZoom = useCallback((nextZoom: number, pivotScreen?: { x: number; y: number }, viewport?: { w: number; h: number }) => {
    setCamera((prev) => {
      const z = clamp(nextZoom, 0.1, 5.0);
      if (!pivotScreen || !viewport) return { ...prev, zoom: z };
      const worldX = (pivotScreen.x - viewport.w / 2 - prev.x) / prev.zoom;
      const worldY = (pivotScreen.y - viewport.h / 2 - prev.y) / prev.zoom;
      return {
        zoom: z,
        x: pivotScreen.x - viewport.w / 2 - worldX * z,
        y: pivotScreen.y - viewport.h / 2 - worldY * z,
      };
    });
  }, []);

  const fitToScreen = useCallback(
    (viewportW: number, viewportH: number, margin = 64) => {
      const dims = PAGE_DIMENSIONS[doc.mode];
      if (dims) {
        const scale = clamp(
          Math.min((viewportW - margin * 2) / dims.width, (viewportH - margin * 2) / dims.height),
          0.1,
          2.5
        );
        setCamera({ x: 0, y: 0, zoom: scale });
        return;
      }
      const b = getCombinedBounds(activePage.elements);
      if (!b) {
        setCamera({ x: 0, y: 0, zoom: 1 });
        return;
      }
      const scale = clamp(
        Math.min((viewportW - margin * 2) / (b.width + 40), (viewportH - margin * 2) / (b.height + 40)),
        0.1,
        2.5
      );
      setCamera({
        x: -(b.x + b.width / 2) * scale,
        y: -(b.y + b.height / 2) * scale,
        zoom: scale,
      });
    },
    [doc.mode, activePage.elements]
  );

  // Sync style updates into selected elements simultaneously
  const updateToolStyle = useCallback(
    (patch: Partial<ToolStyle>) => {
      setToolStyle((prev) => ({ ...prev, ...patch }));
      if (selectedIds.length === 0) return;
      const set = new Set(selectedIds);
      const anyEligible = activePage.elements.some((el) => set.has(el.id) && !el.locked);
      if (!anyEligible) return;

      updateActivePageElements((els) =>
        els.map((el) => {
          if (!set.has(el.id) || el.locked) return el;
          const next = { ...el } as BoardElement;
          if (patch.opacity !== undefined) next.opacity = patch.opacity;
          if (next.type === 'stroke') {
            if (patch.strokeColor !== undefined) next.color = patch.strokeColor;
            if (patch.strokeWidth !== undefined && next.brush !== 'highlighter') {
              next.strokeWidth = patch.strokeWidth;
            }
            if (patch.highlighterWidth !== undefined && next.brush === 'highlighter') {
              next.strokeWidth = patch.highlighterWidth;
            }
            if (patch.lineStyle !== undefined) next.lineStyle = patch.lineStyle;
          } else if (next.type === 'shape') {
            if (patch.strokeColor !== undefined) next.strokeColor = patch.strokeColor;
            if (patch.fillColor !== undefined) next.fillColor = patch.fillColor;
            if (patch.strokeWidth !== undefined) next.strokeWidth = patch.strokeWidth;
            if (patch.lineStyle !== undefined) next.lineStyle = patch.lineStyle;
            if (patch.fontFamily !== undefined) next.fontFamily = patch.fontFamily;
            if (patch.textAlign !== undefined) next.textAlign = patch.textAlign;
          } else if (next.type === 'connector') {
            if (patch.strokeColor !== undefined) next.strokeColor = patch.strokeColor;
            if (patch.strokeWidth !== undefined) next.strokeWidth = patch.strokeWidth;
            if (patch.lineStyle !== undefined) next.lineStyle = patch.lineStyle;
            if (patch.arrowRouting !== undefined) next.routing = patch.arrowRouting;
            if (patch.arrowStartHead !== undefined) next.startHead = patch.arrowStartHead;
            if (patch.arrowEndHead !== undefined) next.endHead = patch.arrowEndHead;
          } else if (next.type === 'sticky') {
            if (patch.stickyColor !== undefined) next.color = patch.stickyColor;
            if (patch.fontFamily !== undefined) next.fontFamily = patch.fontFamily;
            if (patch.textAlign !== undefined) next.textAlign = patch.textAlign;
          } else if (next.type === 'text') {
            if (patch.strokeColor !== undefined) next.color = patch.strokeColor;
            if (patch.fontFamily !== undefined) next.fontFamily = patch.fontFamily;
            if (patch.fontSize !== undefined) next.fontSize = patch.fontSize;
            if (patch.textAlign !== undefined) next.textAlign = patch.textAlign;
          } else if (next.type === 'equation') {
            if (patch.strokeColor !== undefined) next.color = patch.strokeColor;
            if (patch.fontSize !== undefined) next.fontSize = patch.fontSize;
          }
          next.updatedAt = Date.now();
          return next;
        })
      );
    },
    [selectedIds, activePage.elements, updateActivePageElements]
  );

  return {
    doc,
    activePage,
    theme,
    setTheme,
    camera,
    setCamera,
    setZoom,
    fitToScreen,
    activeTool,
    setActiveTool,
    activeShapeKind,
    setActiveShapeKind,
    eraserMode,
    setEraserMode,
    laserMode,
    setLaserMode,
    selectMode,
    setSelectMode,
    toolStyle,
    updateToolStyle,
    selectedIds,
    setSelectedIds,
    setSelection,
    editingText,
    setEditingText,
    saveStatus,
    canUndo: canUndo(history),
    canRedo: canRedo(history),
    undo,
    redo,
    setTitle,
    setBoardMode,
    loadDocument,
    syncRemoteDocument,
    createNewBoard,
    setActivePage,
    stepPage,
    addPage,
    duplicatePage,
    deletePage,
    reorderPages,
    updateBackground,
    clearCurrentPage,
    addElement,
    addElementsBatch,
    addPagesBatch,
    updatePageNotes,
    setImageAsLockedBackground,
    patchElements,
    replaceElementsBatch,
    beginTransientChange,
    endTransientChange,
    deleteSelected,
    selectAll,
    copySelected,
    cutSelected,
    pasteClipboard,
    duplicateSelected,
    toggleGroup,
    toggleLock,
    flipSelected,
    reorderZOrder,
    alignSelected,
    nudgeSelected,
  };
}
