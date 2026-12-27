import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StickyNote } from 'lucide-react';
import type { BoardDocument, EquationElement, ImageElement, LaserTrailPoint, Point, RulerState } from './types/board';
import { useBoardStore } from './store/useBoardStore';
import {
  bootstrapBoardLibrary,
  deleteBoardRecord,
  deleteFolder,
  docToBoardRecord,
  duplicateBoardRecord,
  listBoards,
  listFolders,
  saveBoardRecord,
  saveFolder,
  type BoardFolder,
  type BoardRecord,
} from './store/boardDb';
import { parseBoardFile } from './store/persistence';
import { clearStoredProState, loadStoredProState, saveStoredProCode } from './store/aiAccess';
import { createBlankPage } from './store/sampleBoard';
import { renderPageThumbnail } from './canvas/renderer';
import { createId } from './utils/id';
import { downloadBoardPdf, processBackgroundImage } from './utils/exportUtils';
import { useLiveClass } from './live/useLiveClass';
import { WhiteboardStage } from './components/WhiteboardStage';
import { TopBar } from './components/TopBar';
import { LeftDock } from './components/LeftDock';
import { StylePopover } from './components/StylePopover';
import { SelectionBar } from './components/SelectionBar';
import { BottomBar } from './components/BottomBar';
import { SlideSidebar } from './components/SlideSidebar';
import { Minimap } from './components/Minimap';
import { PresentBar } from './components/PresentBar';
import { SplitViewPane } from './components/SplitViewPane';
import { TeacherNotesDrawer } from './components/TeacherNotesDrawer';
import { HomeDashboard } from './components/HomeDashboard';
import { LessonRecorder } from './components/LessonRecorder';
import { LiveClassModal } from './components/live/LiveClassModal';
import { LiveCursorsOverlay } from './components/live/LiveCursorsOverlay';
import { LiveHudBar } from './components/live/LiveHudBar';
import { LiveChatDrawer } from './components/live/LiveChatDrawer';
import { LivePollPanel } from './components/live/LivePollPanel';
import { VirtualRuler } from './components/instruments/VirtualRuler';
import { Protractor } from './components/instruments/Protractor';
import { CompassTool } from './components/instruments/CompassTool';
import { SpotlightShade } from './components/instruments/SpotlightShade';
import { UtilitiesDrawer, type UtilityTab } from './components/utilities/UtilitiesDrawer';
import { EquationModal } from './components/modals/EquationModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { ShareModal } from './components/modals/ShareModal';
import { ExportModal } from './components/modals/ExportModal';
import { PdfImportModal } from './components/modals/PdfImportModal';
import { StickerLibraryModal } from './components/modals/StickerLibraryModal';
import { EmbedModal } from './components/modals/EmbedModal';
import { VoiceNoteModal } from './components/modals/VoiceNoteModal';
import { ImageCropModal } from './components/modals/ImageCropModal';
import { TemplatesModal } from './components/modals/TemplatesModal';
import { AiHelperDrawer } from './components/ai/AiHelperDrawer';
import { UpgradeProModal } from './components/ai/UpgradeProModal';

const FOLDER_COLORS = ['#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#e11d48'];

export default function App() {
  const store = useBoardStore();
  const [slidePanelOpen, setSlidePanelOpen] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });

  // Multi-board IndexedDB Home Dashboard state
  const [homeOpen, setHomeOpen] = useState(false);
  const [libraryReady, setLibraryReady] = useState(false);
  const [boards, setBoards] = useState<BoardRecord[]>([]);
  const [folders, setFolders] = useState<BoardFolder[]>([]);
  const [boardMetaMap, setBoardMetaMap] = useState<Map<string, { folderId: string | null; pinned: boolean; createdAt: number }>>(new Map());
  const thumbCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live Classroom state
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [urlRoomCode, setUrlRoomCode] = useState('');
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [livePollOpen, setLivePollOpen] = useState(false);
  const [remoteLaserPoints, setRemoteLaserPoints] = useState<LaserTrailPoint[]>([]);

  // Lesson Recorder
  const [recordOpen, setRecordOpen] = useState(false);

  // AI Helper & Pro Access
  const [aiOpen, setAiOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [proState, setProState] = useState(() => loadStoredProState());

  // Phase 2 teaching instruments & workspace overlays
  const [ruler, setRuler] = useState<RulerState>({
    visible: false,
    x: window.innerWidth / 2,
    y: window.innerHeight / 2 + 40,
    angleDeg: 0,
    length: 460,
    unit: 'cm',
  });
  const [protractorOpen, setProtractorOpen] = useState(false);
  const [compassOpen, setCompassOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [shadeOpen, setShadeOpen] = useState(false);
  const [utilitiesOpen, setUtilitiesOpen] = useState(false);
  const [utilityTab, setUtilityTab] = useState<UtilityTab>('timer');
  const [splitOpen, setSplitOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  // Modals
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [pdfModal, setPdfModal] = useState<{ open: boolean; file: File | null }>({ open: false, file: null });
  const [cropImageId, setCropImageId] = useState<string | null>(null);
  const [eqModal, setEqModal] = useState<{ open: boolean; editId?: string; insertPos: Point }>({
    open: false,
    insertPos: { x: 0, y: 0 },
  });

  const imagePickerRef = useRef<HTMLInputElement>(null);

  // Toast notifications
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // Live Class peer sync hook
  const live = useLiveClass({
    doc: store.doc,
    camera: store.camera,
    onRemoteDoc: (remoteDoc) => {
      store.syncRemoteDocument(remoteDoc);
    },
    onRemoteCamera: (pageId, cam) => {
      if (pageId && pageId !== store.doc.activePageId) {
        store.setActivePage(pageId);
      }
      store.setCamera(cam);
    },
    onRemoteLaser: (pts) => {
      const now = performance.now();
      const stamped = pts.map((p) => ({ ...p, t: now }));
      const isAlive = (p: LaserTrailPoint) =>
        now - p.t < (p.mode === 'ink' ? (p.holdMs ?? 3000) + 700 : 1050);
      setRemoteLaserPoints((prev) => [...prev.filter(isAlive), ...stamped]);
    },
    onNotify: notify,
  });

  // Automatically open Poll panel for students when a new active poll starts
  const lastPollIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (live.poll && live.poll.active && live.poll.id !== lastPollIdRef.current) {
      lastPollIdRef.current = live.poll.id;
      setLivePollOpen(true);
    }
  }, [live.poll]);

  // Bootstrap IndexedDB multi-board library & check `?room=XXXXXX` invite link
  useEffect(() => {
    bootstrapBoardLibrary().then(({ boards: b, folders: f, initialRecord }) => {
      setBoards(b);
      setFolders(f);
      const map = new Map<string, { folderId: string | null; pinned: boolean; createdAt: number }>();
      b.forEach((rec) => map.set(rec.id, { folderId: rec.folderId, pinned: rec.pinned, createdAt: rec.createdAt }));
      setBoardMetaMap(map);
      store.loadDocument(initialRecord.doc);
      setLibraryReady(true);
    });

    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      setUrlRoomCode(room.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
      setLiveModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build crisp miniature thumbnail and auto-save current board to IndexedDB
  const generateThumb = useCallback((doc: BoardDocument): string | undefined => {
    if (typeof document === 'undefined') return undefined;
    if (!thumbCanvasRef.current) {
      thumbCanvasRef.current = document.createElement('canvas');
      thumbCanvasRef.current.width = 288;
      thumbCanvasRef.current.height = 180;
    }
    const page = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
    if (!page) return undefined;
    renderPageThumbnail(thumbCanvasRef.current, page, store.theme, doc.mode);
    try {
      return thumbCanvasRef.current.toDataURL('image/jpeg', 0.72);
    } catch {
      return undefined;
    }
  }, [store.theme]);

  useEffect(() => {
    if (!libraryReady) return;
    const t = window.setTimeout(async () => {
      const meta = boardMetaMap.get(store.doc.id) || { folderId: null, pinned: false, createdAt: Date.now() };
      const record = docToBoardRecord(store.doc, {
        folderId: meta.folderId,
        pinned: meta.pinned,
        createdAt: meta.createdAt,
        thumbnailDataUrl: generateThumb(store.doc),
      });
      await saveBoardRecord(record);
      const latest = await listBoards();
      setBoards(latest);
    }, 650);
    return () => window.clearTimeout(t);
  }, [store.doc, libraryReady, boardMetaMap, generateThumb]);

  const initialFitDoneRef = useRef(false);
  const fitToScreenRef = useRef(store.fitToScreen);
  fitToScreenRef.current = store.fitToScreen;

  const handleViewportChange = useCallback((vp: { w: number; h: number }) => {
    setViewport((prev) => (prev.w === vp.w && prev.h === vp.h ? prev : vp));
    if (!initialFitDoneRef.current && vp.w > 100 && vp.h > 100) {
      initialFitDoneRef.current = true;
      fitToScreenRef.current(vp.w, vp.h, 88);
    }
  }, []);

  useEffect(() => {
    const pad = isPresenting ? 24 : 88;
    store.fitToScreen(viewport.w, viewport.h, pad);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresenting, store.doc.mode]);

  const pageIndex = useMemo(
    () => Math.max(0, store.doc.pages.findIndex((p) => p.id === store.doc.activePageId)),
    [store.doc.pages, store.doc.activePageId]
  );

  const selectedElements = useMemo(
    () => store.activePage.elements.filter((el) => store.selectedIds.includes(el.id)),
    [store.activePage.elements, store.selectedIds]
  );

  // Dashboard Actions
  const createBoardInDashboard = async (folderId: string | null) => {
    const page = createBlankPage('Slide 1');
    const newDoc: BoardDocument = {
      id: createId('brd'),
      title: 'Untitled Lesson',
      mode: '16:9',
      pages: [page],
      activePageId: page.id,
      updatedAt: Date.now(),
    };
    const rec = docToBoardRecord(newDoc, { folderId, pinned: false, createdAt: Date.now() });
    await saveBoardRecord(rec);
    setBoardMetaMap((prev) => new Map(prev).set(rec.id, { folderId, pinned: false, createdAt: rec.createdAt }));
    setBoards(await listBoards());
    store.loadDocument(newDoc);
    setHomeOpen(false);
    notify('New board created');
  };

  const openBoardFromDashboard = (rec: BoardRecord) => {
    store.loadDocument(rec.doc);
    setHomeOpen(false);
    setTimeout(() => store.fitToScreen(viewport.w, viewport.h, 88), 40);
  };

  const duplicateBoardInDashboard = async (rec: BoardRecord) => {
    const copy = await duplicateBoardRecord(rec);
    setBoardMetaMap((prev) => new Map(prev).set(copy.id, { folderId: copy.folderId, pinned: false, createdAt: copy.createdAt }));
    setBoards(await listBoards());
    notify('Board duplicated');
  };

  const deleteBoardInDashboard = async (id: string) => {
    await deleteBoardRecord(id);
    const next = await listBoards();
    setBoards(next);
    if (store.doc.id === id && next[0]) store.loadDocument(next[0].doc);
    notify('Board deleted');
  };

  const renameBoardInDashboard = async (id: string, title: string) => {
    const target = boards.find((b) => b.id === id);
    if (!target) return;
    const updated: BoardRecord = { ...target, title, updatedAt: Date.now(), doc: { ...target.doc, title, updatedAt: Date.now() } };
    await saveBoardRecord(updated);
    setBoards(await listBoards());
    if (store.doc.id === id) store.setTitle(title);
  };

  const togglePinInDashboard = async (id: string) => {
    const target = boards.find((b) => b.id === id);
    if (!target) return;
    const pinned = !target.pinned;
    await saveBoardRecord({ ...target, pinned });
    setBoardMetaMap((prev) => new Map(prev).set(id, { folderId: target.folderId, pinned, createdAt: target.createdAt }));
    setBoards(await listBoards());
  };

  const createFolderInDashboard = async (name: string) => {
    const f: BoardFolder = {
      id: createId('fld'),
      name,
      color: FOLDER_COLORS[folders.length % FOLDER_COLORS.length],
      createdAt: Date.now(),
    };
    await saveFolder(f);
    setFolders(await listFolders());
  };

  const deleteFolderInDashboard = async (id: string) => {
    await deleteFolder(id);
    setFolders(await listFolders());
    setBoards(await listBoards());
  };

  const importBackupDoc = async (loaded: BoardDocument) => {
    const importedId = createId('brd');
    const rec = docToBoardRecord({ ...loaded, id: importedId, updatedAt: Date.now() }, { folderId: null, pinned: false });
    await saveBoardRecord(rec);
    setBoardMetaMap((prev) => new Map(prev).set(rec.id, { folderId: null, pinned: false, createdAt: rec.createdAt }));
    setBoards(await listBoards());
    store.loadDocument(rec.doc);
    setHomeOpen(false);
  };

  // Picture import helpers
  const insertImageFile = useCallback(
    async (file: File, worldCenter?: Point) => {
      try {
        const dataUrl = await processBackgroundImage(file);
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej();
          img.src = dataUrl;
        });
        const maxW = 540;
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const w = Math.max(80, Math.round(img.naturalWidth * scale));
        const h = Math.max(60, Math.round(img.naturalHeight * scale));
        const cx = worldCenter ? worldCenter.x : -store.camera.x / store.camera.zoom;
        const cy = worldCenter ? worldCenter.y : -store.camera.y / store.camera.zoom;
        const now = Date.now();
        store.addElement(
          {
            id: createId('img'),
            type: 'image',
            src: dataUrl,
            alt: file.name || 'Picture',
            x: cx - w / 2,
            y: cy - h / 2,
            width: w,
            height: h,
            rotation: 0,
            opacity: 1,
            createdAt: now,
            updatedAt: now,
          },
          true
        );
        store.setActiveTool('select');
        notify('Picture added');
      } catch {
        notify('Could not open that picture');
      }
    },
    [store, notify]
  );

  const handleDropFiles = useCallback(
    (files: FileList, worldPt: Point) => {
      for (const file of Array.from(files)) {
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          setPdfModal({ open: true, file });
          return;
        }
        if (file.type.startsWith('image/')) insertImageFile(file, worldPt);
      }
    },
    [insertImageFile]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            insertImageFile(blob);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [insertImageFile]);

  const enterPresent = useCallback(() => {
    setIsPresenting(true);
    setSlidePanelOpen(false);
    setSplitOpen(false);
    store.setSelectedIds([]);
    store.setEditingText(null);
    store.setActiveTool('laser');
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* ignore */ }
  }, [store]);

  const exitPresent = useCallback(() => {
    setIsPresenting(false);
    store.setActiveTool('select');
    try { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch { /* ignore */ }
  }, [store]);

  const toggleInstrument = useCallback((name: 'ruler' | 'protractor' | 'compass' | 'spotlight' | 'shade') => {
    if (name === 'ruler') setRuler((r) => ({ ...r, visible: !r.visible }));
    else if (name === 'protractor') setProtractorOpen((v) => !v);
    else if (name === 'compass') setCompassOpen((v) => !v);
    else if (name === 'spotlight') setSpotlightOpen((v) => !v);
    else if (name === 'shade') setShadeOpen((v) => !v);
  }, []);

  const openUtility = useCallback((tab: UtilityTab) => {
    setUtilityTab(tab);
    setUtilitiesOpen(true);
  }, []);

  const anyModalOpen =
    homeOpen ||
    liveModalOpen ||
    recordOpen ||
    upgradeOpen ||
    eqModal.open ||
    shortcutsOpen ||
    shareOpen ||
    exportOpen ||
    templatesOpen ||
    stickersOpen ||
    embedOpen ||
    voiceOpen ||
    pdfModal.open ||
    Boolean(cropImageId);

  // Global keyboard shortcuts (Escape cleanly closes every modal/drawer)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target) && !anyModalOpen) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }
      if (e.key === 'Escape') {
        if (upgradeOpen) return setUpgradeOpen(false);
        if (homeOpen) return setHomeOpen(false);
        if (liveModalOpen) return setLiveModalOpen(false);
        if (recordOpen) return setRecordOpen(false);
        if (aiOpen) return setAiOpen(false);
        if (eqModal.open) return setEqModal({ open: false, insertPos: { x: 0, y: 0 } });
        if (shortcutsOpen) return setShortcutsOpen(false);
        if (shareOpen) return setShareOpen(false);
        if (exportOpen) return setExportOpen(false);
        if (templatesOpen) return setTemplatesOpen(false);
        if (stickersOpen) return setStickersOpen(false);
        if (embedOpen) return setEmbedOpen(false);
        if (voiceOpen) return setVoiceOpen(false);
        if (pdfModal.open) return setPdfModal({ open: false, file: null });
        if (cropImageId) return setCropImageId(null);
        if (liveChatOpen) return setLiveChatOpen(false);
        if (livePollOpen) return setLivePollOpen(false);
        if (notesOpen) return setNotesOpen(false);
        if (spotlightOpen) return setSpotlightOpen(false);
        if (shadeOpen) return setShadeOpen(false);
        if (isPresenting) return exitPresent();
        store.setSelectedIds([]);
        store.setActiveTool('select');
        return;
      }

      if (isTypingTarget(e.target) || anyModalOpen) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (mod && key === 'y') { e.preventDefault(); store.redo(); return; }
      if (mod && key === 'c') { e.preventDefault(); store.copySelected(); if (store.selectedIds.length > 0) notify('Copied'); return; }
      if (mod && key === 'x') { e.preventDefault(); store.cutSelected(); return; }
      if (mod && key === 'v') { store.pasteClipboard(); return; }
      if (mod && key === 'd') { e.preventDefault(); store.duplicateSelected(); return; }
      if (mod && key === 'a') { e.preventDefault(); store.selectAll(); return; }
      if (mod && key === 'g') { e.preventDefault(); store.toggleGroup(); return; }
      if (mod && e.key === ']') { e.preventDefault(); store.reorderZOrder(e.shiftKey ? 'front' : 'forward'); return; }
      if (mod && e.key === '[') { e.preventDefault(); store.reorderZOrder(e.shiftKey ? 'back' : 'backward'); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); store.deleteSelected(); return; }
      if (e.key === 'PageUp') { e.preventDefault(); store.stepPage(-1); return; }
      if (e.key === 'PageDown') { e.preventDefault(); store.stepPage(1); return; }

      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        if (isPresenting) {
          if (e.key === 'ArrowRight') store.stepPage(1);
          if (e.key === 'ArrowLeft') store.stepPage(-1);
          return;
        }
        if (store.selectedIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          store.nudgeSelected(
            e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
            e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
          );
        }
        return;
      }
      if (mod) return;

      switch (key) {
        case 'v': store.setActiveTool('select'); break;
        case 'p': store.setActiveTool('pen'); break;
        case 'h': store.setActiveTool('highlighter'); break;
        case 'e': store.setActiveTool('eraser'); break;
        case 'l': store.setActiveTool('laser'); break;
        case 't': store.setActiveTool('text'); break;
        case 's': store.setActiveTool('sticky'); break;
        case 'r': store.setActiveShapeKind('rect'); store.setActiveTool('shape'); break;
        case 'o': store.setActiveShapeKind('ellipse'); store.setActiveTool('shape'); break;
        case 'a': store.setActiveTool('arrow'); break;
        case 'm':
          setEqModal({
            open: true,
            insertPos: { x: -store.camera.x / store.camera.zoom, y: -store.camera.y / store.camera.zoom },
          });
          break;
        case '+':
        case '=': store.setZoom(store.camera.zoom * 1.15); break;
        case '-': store.setZoom(store.camera.zoom / 1.15); break;
        case '0': store.fitToScreen(viewport.w, viewport.h, isPresenting ? 24 : 88); break;
        case '1': store.setZoom(1); break;
        case '?': setShortcutsOpen((v) => !v); break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => { if (e.code === 'Space') setSpacePressed(false); };
    const onBlur = () => setSpacePressed(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    store,
    viewport,
    isPresenting,
    anyModalOpen,
    homeOpen,
    liveModalOpen,
    recordOpen,
    upgradeOpen,
    aiOpen,
    eqModal.open,
    voiceOpen,
    shortcutsOpen,
    shareOpen,
    exportOpen,
    templatesOpen,
    stickersOpen,
    embedOpen,
    pdfModal.open,
    cropImageId,
    liveChatOpen,
    livePollOpen,
    notesOpen,
    spotlightOpen,
    shadeOpen,
    exitPresent,
    notify,
  ]);

  const editingEq = eqModal.editId
    ? (store.activePage.elements.find((el) => el.id === eqModal.editId && el.type === 'equation') as EquationElement | undefined)
    : undefined;

  const cropImageEl = cropImageId
    ? ((store.activePage.elements.find((el) => el.id === cropImageId && el.type === 'image') as ImageElement | undefined) || null)
    : null;

  const hasActiveInstrument =
    ruler.visible || protractorOpen || compassOpen || spotlightOpen || shadeOpen || utilitiesOpen || splitOpen || notesOpen;

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: 'var(--cb-bg-desk)' }}>
      {/* Main board area */}
      <div className="relative h-full min-w-0 flex-1 overflow-hidden">
        <WhiteboardStage
          page={store.activePage}
          theme={store.theme}
          mode={store.doc.mode}
          camera={store.camera}
          onCameraChange={store.setCamera}
          onSetZoom={store.setZoom}
          activeTool={store.activeTool}
          activeShapeKind={store.activeShapeKind}
          eraserMode={store.eraserMode}
          selectMode={store.selectMode}
          toolStyle={store.toolStyle}
          selectedIds={store.selectedIds}
          onSetSelection={store.setSelection}
          editingText={store.editingText}
          onSetEditingText={store.setEditingText}
          spacePressed={spacePressed}
          isPresenting={isPresenting}
          onAddElement={store.addElement}
          onPatchElements={store.patchElements}
          onReplaceElements={store.replaceElementsBatch}
          onBeginTransient={store.beginTransientChange}
          onEndTransient={store.endTransientChange}
          onEditEquation={(editId) => setEqModal({ open: true, editId, insertPos: { x: 0, y: 0 } })}
          onOpenNewEquation={(pt) => setEqModal({ open: true, insertPos: pt })}
          onSwitchToSelect={() => store.setActiveTool('select')}
          onViewportChange={handleViewportChange}
          onNotify={notify}
          rulerState={ruler}
          onDropFiles={handleDropFiles}
          onCursorWorldMove={live.status === 'live' ? live.sendCursor : undefined}
          onLaserBroadcast={live.status === 'live' ? live.sendLaser : undefined}
          remoteLaserPoints={remoteLaserPoints}
          readOnly={live.status === 'live' && !live.canIDraw}
          laserMode={store.laserMode}
        />

        {/* Live Colored Cursors & Floating Emoji Reactions */}
        <LiveCursorsOverlay
          participants={live.participants}
          myPeerId={live.myPeerId}
          activePageId={store.doc.activePageId}
          camera={store.camera}
          viewport={viewport}
          reactions={live.reactions}
        />

        {/* Floating Interactive Teaching Instruments */}
        <VirtualRuler state={ruler} onChange={setRuler} onClose={() => setRuler((r) => ({ ...r, visible: false }))} />
        <Protractor visible={protractorOpen} onClose={() => setProtractorOpen(false)} />
        <CompassTool
          visible={compassOpen}
          camera={store.camera}
          strokeColor={store.toolStyle.strokeColor}
          strokeWidth={store.toolStyle.strokeWidth}
          onStamp={(el) => {
            store.addElement(el, false);
            notify(el.type === 'shape' ? 'Circle drawn' : 'Arc drawn');
          }}
          onClose={() => setCompassOpen(false)}
        />
        <SpotlightShade
          spotlightOpen={spotlightOpen}
          onCloseSpotlight={() => setSpotlightOpen(false)}
          shadeOpen={shadeOpen}
          onCloseShade={() => setShadeOpen(false)}
        />

        {/* Classroom Utilities Drawer */}
        <UtilitiesDrawer
          open={utilitiesOpen}
          activeTab={utilityTab}
          onTabChange={setUtilityTab}
          onClose={() => setUtilitiesOpen(false)}
          onStampGraph={(dataUrl, w, h) => {
            const now = Date.now();
            store.addElement(
              {
                id: createId('img'),
                type: 'image',
                src: dataUrl,
                alt: 'Plotted Graph',
                x: -store.camera.x / store.camera.zoom - w / 2,
                y: -store.camera.y / store.camera.zoom - h / 2,
                width: w,
                height: h,
                rotation: 0,
                opacity: 1,
                createdAt: now,
                updatedAt: now,
              },
              true
            );
            store.setActiveTool('select');
            notify('Graph placed on board');
          }}
        />
      </div>

      {/* Optional Split-Screen Reference Pane */}
      {!isPresenting && (
        <SplitViewPane
          open={splitOpen}
          pages={store.doc.pages}
          activePageId={store.doc.activePageId}
          theme={store.theme}
          mode={store.doc.mode}
          onClose={() => setSplitOpen(false)}
        />
      )}

      {/* Hidden file picker for Insert -> Picture */}
      <input
        ref={imagePickerRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) insertImageFile(f);
        }}
      />

      {/* Editing chrome hidden in Presentation mode */}
      {!isPresenting && (
        <>
          <TopBar
            title={store.doc.title}
            onTitleChange={store.setTitle}
            saveStatus={store.saveStatus}
            canUndo={store.canUndo}
            canRedo={store.canRedo}
            onUndo={store.undo}
            onRedo={store.redo}
            pageIndex={pageIndex}
            pageCount={store.doc.pages.length}
            onPrevPage={() => store.stepPage(-1)}
            onNextPage={() => store.stepPage(1)}
            slidePanelOpen={slidePanelOpen}
            onToggleSlidePanel={() => setSlidePanelOpen((v) => !v)}
            boardMode={store.doc.mode}
            onModeChange={store.setBoardMode}
            theme={store.theme}
            onThemeChange={store.setTheme}
            onPresent={enterPresent}
            onOpenShare={() => setShareOpen(true)}
            onOpenExport={() => setExportOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenTemplates={() => setTemplatesOpen(true)}
            hasActiveInstrument={hasActiveInstrument}
            notesOpen={notesOpen}
            onToggleNotes={() => setNotesOpen((v) => !v)}
            splitOpen={splitOpen}
            onToggleSplit={() => setSplitOpen((v) => !v)}
            onToggleInstrument={toggleInstrument}
            onOpenUtility={openUtility}
            onOpenHome={() => setHomeOpen(true)}
            onOpenRecord={() => setRecordOpen(true)}
            onOpenLive={() => setLiveModalOpen(true)}
            isLive={live.status === 'live'}
            aiOpen={aiOpen}
            onToggleAi={() => setAiOpen((v) => !v)}
          />

          <SlideSidebar
            open={slidePanelOpen}
            onClose={() => setSlidePanelOpen(false)}
            pages={store.doc.pages}
            activePageId={store.doc.activePageId}
            theme={store.theme}
            mode={store.doc.mode}
            onSelectPage={(id) => store.setActivePage(id)}
            onAddPage={store.addPage}
            onDuplicatePage={store.duplicatePage}
            onDeletePage={store.deletePage}
            onReorderPages={store.reorderPages}
          />

          <LeftDock
            activeTool={store.activeTool}
            onSelectTool={(tool) => {
              if (tool === 'equation') {
                setEqModal({
                  open: true,
                  insertPos: { x: -store.camera.x / store.camera.zoom, y: -store.camera.y / store.camera.zoom },
                });
                return;
              }
              store.setActiveTool(tool);
            }}
            activeShapeKind={store.activeShapeKind}
            onSelectShapeKind={store.setActiveShapeKind}
            eraserMode={store.eraserMode}
            onSelectEraserMode={store.setEraserMode}
            laserMode={store.laserMode}
            onSelectLaserMode={store.setLaserMode}
            laserFadeSec={store.toolStyle.laserFadeSec}
            onSelectLaserFadeSec={(sec) => store.updateToolStyle({ laserFadeSec: sec })}
            selectMode={store.selectMode}
            onSelectSelectMode={store.setSelectMode}
            smartInk={store.toolStyle.smartInk}
            onToggleSmartInk={() => store.updateToolStyle({ smartInk: !store.toolStyle.smartInk })}
            slidePanelOffset={slidePanelOpen}
            onOpenInsert={(kind) => {
              if (kind === 'templates') setTemplatesOpen(true);
              else if (kind === 'stickers') setStickersOpen(true);
              else if (kind === 'pdf') setPdfModal({ open: true, file: null });
              else if (kind === 'image') imagePickerRef.current?.click();
              else if (kind === 'embed') setEmbedOpen(true);
              else if (kind === 'audio') setVoiceOpen(true);
            }}
          />

          {!store.editingText && (
            <StylePopover
              activeTool={store.activeTool}
              toolStyle={store.toolStyle}
              onUpdateStyle={store.updateToolStyle}
              selectedElements={selectedElements}
              theme={store.theme}
              laserMode={store.laserMode}
              onSelectLaserMode={store.setLaserMode}
            />
          )}

          {!store.editingText && selectedElements.length > 0 && live.status !== 'live' && (
            <SelectionBar
              selectedElements={selectedElements}
              onDuplicate={store.duplicateSelected}
              onCopy={() => { store.copySelected(); notify('Copied'); }}
              onToggleGroup={store.toggleGroup}
              onToggleLock={store.toggleLock}
              onFlip={store.flipSelected}
              onZOrder={store.reorderZOrder}
              onAlign={store.alignSelected}
              onDelete={store.deleteSelected}
              onEditEquation={(id) => setEqModal({ open: true, editId: id, insertPos: { x: 0, y: 0 } })}
              onCropImage={(id) => setCropImageId(id)}
              onSetBackgroundImage={(id) => {
                store.setImageAsLockedBackground(id);
                notify('Locked as slide background');
              }}
            />
          )}

          {!slidePanelOpen && (
            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              className={`cb-print-hide cb-panel fixed bottom-3 left-3 z-20 flex h-10 items-center gap-1.5 rounded-2xl px-3 text-xs font-semibold transition ${
                notesOpen ? 'cb-btn-active' : ''
              }`}
              title="Open slide-up Teacher Notes"
            >
              <StickyNote className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">Notes</span>
              {store.activePage.notes?.trim() && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
            </button>
          )}

          <Minimap
            open={minimapOpen}
            page={store.activePage}
            camera={store.camera}
            viewport={viewport}
            theme={store.theme}
            mode={store.doc.mode}
            onPanToWorld={(wx, wy) => store.setCamera((prev) => ({ ...prev, x: -wx * prev.zoom, y: -wy * prev.zoom }))}
          />

          <BottomBar
            zoom={store.camera.zoom}
            onZoomIn={() => store.setZoom(store.camera.zoom * 1.15)}
            onZoomOut={() => store.setZoom(store.camera.zoom / 1.15)}
            onSetZoom={(z) => store.setZoom(z)}
            onFitToScreen={() => store.fitToScreen(viewport.w, viewport.h, 88)}
            minimapOpen={minimapOpen}
            onToggleMinimap={() => setMinimapOpen((v) => !v)}
            background={store.activePage.background}
            onUpdateBackground={store.updateBackground}
            onNotify={notify}
          />
        </>
      )}

      {/* Live Classroom Floating Controls, Chat & Poll */}
      {live.status === 'live' && (
        <>
          <LiveHudBar
            role={live.role}
            roomCode={live.roomCode}
            participants={live.participants}
            followMe={live.followMe}
            everyoneCanDraw={live.everyoneCanDraw}
            myHandRaised={live.myHandRaised}
            chatCount={live.chat.length}
            pollOpen={livePollOpen}
            chatOpen={liveChatOpen}
            onToggleFollowMe={live.toggleFollowMe}
            onToggleEveryoneCanDraw={live.toggleEveryoneCanDraw}
            onSetStudentCanDraw={live.setStudentCanDraw}
            onDismissHand={live.dismissHand}
            onToggleMyHand={live.toggleMyHand}
            onReaction={live.sendReaction}
            onTogglePoll={() => setLivePollOpen((v) => !v)}
            onToggleChat={() => setLiveChatOpen((v) => !v)}
            onOpenRoomModal={() => setLiveModalOpen(true)}
            onLeave={live.leaveSession}
          />
          <LiveChatDrawer
            open={liveChatOpen}
            messages={live.chat}
            myPeerId={live.myPeerId}
            onSend={live.sendChat}
            onClose={() => setLiveChatOpen(false)}
          />
          <LivePollPanel
            open={livePollOpen}
            role={live.role}
            myPeerId={live.myPeerId}
            poll={live.poll}
            onLaunch={live.launchPoll}
            onVote={live.votePoll}
            onClosePoll={live.closePoll}
            onClearPoll={live.clearPoll}
            onStampResults={(dataUrl, w, h) => {
              const now = Date.now();
              store.addElement(
                {
                  id: createId('img'),
                  type: 'image',
                  src: dataUrl,
                  alt: 'Poll Results',
                  x: -store.camera.x / store.camera.zoom - w / 2,
                  y: -store.camera.y / store.camera.zoom - h / 2,
                  width: w,
                  height: h,
                  rotation: 0,
                  opacity: 1,
                  createdAt: now,
                  updatedAt: now,
                },
                true
              );
              notify('Poll results stamped on board');
            }}
            onClosePanel={() => setLivePollOpen(false)}
          />
        </>
      )}

      {/* Slide-up Teacher Notes Drawer */}
      <TeacherNotesDrawer
        open={notesOpen}
        pageTitle={store.activePage.title}
        notes={store.activePage.notes || ''}
        onChange={store.updatePageNotes}
        onClose={() => setNotesOpen(false)}
      />

      {/* AI Helper Side Drawer & Upgrade to Pro Modal */}
      <AiHelperDrawer
        open={aiOpen}
        page={store.activePage}
        selectedIds={store.selectedIds}
        isPro={proState.unlocked}
        proCode={proState.code}
        onClose={() => setAiOpen(false)}
        onOpenUpgrade={() => setUpgradeOpen(true)}
        onLockPro={() => {
          clearStoredProState();
          setProState({ unlocked: false, code: '' });
          notify('Pro access locked');
        }}
        onInsertNoteCard={(text) => {
          const now = Date.now();
          store.addElement(
            {
              id: createId('stk'),
              type: 'sticky',
              color: '#fef08a',
              textHtml: text.replace(/\n/g, '<br>'),
              fontFamily: 'sans',
              textAlign: 'left',
              x: -store.camera.x / store.camera.zoom - 180,
              y: -store.camera.y / store.camera.zoom - 130,
              width: 360,
              height: 260,
              rotation: 0,
              opacity: 1,
              createdAt: now,
              updatedAt: now,
            },
            true
          );
        }}
        onInsertQuizSlide={(text) => {
          const now = Date.now();
          store.addElementsBatch(
            [
              {
                id: createId('txt'),
                type: 'text',
                x: -540,
                y: -300,
                width: 1080,
                height: 44,
                rotation: 0,
                opacity: 1,
                textHtml: '<b>Quick Quiz &amp; Answer Key</b>',
                color: 'auto',
                fontSize: 28,
                fontFamily: 'sans',
                textAlign: 'left',
                createdAt: now,
                updatedAt: now,
              },
              {
                id: createId('txt'),
                type: 'text',
                x: -540,
                y: -236,
                width: 1080,
                height: 500,
                rotation: 0,
                opacity: 1,
                textHtml: text.replace(/\n/g, '<br>'),
                color: 'auto',
                fontSize: 16,
                fontFamily: 'sans',
                textAlign: 'left',
                createdAt: now,
                updatedAt: now,
              },
            ],
            { pattern: 'ruled' },
            'Generated Quiz'
          );
        }}
        onNotify={notify}
      />

      <UpgradeProModal
        open={upgradeOpen}
        isPro={proState.unlocked}
        onUnlocked={(code) => {
          saveStoredProCode(code);
          setProState({ unlocked: true, code });
          notify('Pro access unlocked!');
        }}
        onLockOut={() => {
          clearStoredProState();
          setProState({ unlocked: false, code: '' });
          notify('Pro access locked');
        }}
        onClose={() => setUpgradeOpen(false)}
      />

      {/* Lesson Recorder & PiP Webcam */}
      <LessonRecorder open={recordOpen} onClose={() => setRecordOpen(false)} onNotify={notify} />

      {/* Presentation Mode floating controller */}
      {isPresenting && (
        <PresentBar
          pageIndex={pageIndex}
          pageCount={store.doc.pages.length}
          activeTool={store.activeTool}
          onSelectTool={store.setActiveTool}
          onPrevPage={() => store.stepPage(-1)}
          onNextPage={() => store.stepPage(1)}
          onExit={exitPresent}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div className="cb-panel cb-animate-pop pointer-events-none fixed inset-x-0 top-16 z-[60] mx-auto w-fit rounded-full px-4 py-1.5 text-xs font-semibold" role="status">
          {toast}
        </div>
      )}

      {/* Multi-Board Home Dashboard */}
      <HomeDashboard
        open={homeOpen}
        boards={boards}
        folders={folders}
        activeBoardId={store.doc.id}
        onClose={() => setHomeOpen(false)}
        onOpenBoard={openBoardFromDashboard}
        onCreateBoard={createBoardInDashboard}
        onDuplicateBoard={duplicateBoardInDashboard}
        onDeleteBoard={deleteBoardInDashboard}
        onRenameBoard={renameBoardInDashboard}
        onTogglePin={togglePinInDashboard}
        onCreateFolder={createFolderInDashboard}
        onDeleteFolder={deleteFolderInDashboard}
        onImportBackup={async (file) => {
          try {
            const loaded = await parseBoardFile(file);
            await importBackupDoc(loaded);
            notify('Backup board opened');
          } catch {
            notify('Could not open that backup file');
          }
        }}
        onOpenJoinLive={() => setLiveModalOpen(true)}
      />

      {/* Live Class Setup / Invite Modal */}
      <LiveClassModal
        open={liveModalOpen}
        initialRoomCode={urlRoomCode}
        role={live.role}
        status={live.status}
        errorMsg={live.errorMsg}
        roomCode={live.roomCode}
        participantCount={live.participants.length}
        onStartHost={live.startHostSession}
        onJoinGuest={live.joinSession}
        onLeave={live.leaveSession}
        onClose={() => setLiveModalOpen(false)}
        onNotify={notify}
      />

      {/* Modals */}
      <EquationModal
        open={eqModal.open}
        initialLatex={editingEq?.latex}
        initialColor={editingEq?.color ?? store.toolStyle.strokeColor}
        initialSize={editingEq?.fontSize ?? 30}
        isEditing={Boolean(editingEq)}
        theme={store.theme}
        onClose={() => setEqModal({ open: false, insertPos: { x: 0, y: 0 } })}
        onInsert={(latex, color, fontSize, w, h) => {
          if (editingEq) {
            store.patchElements({ [editingEq.id]: { latex, color, fontSize, width: w, height: h } });
            notify('Formula updated');
          } else {
            const now = Date.now();
            store.addElement(
              {
                id: createId('eq'),
                type: 'equation',
                x: eqModal.insertPos.x - w / 2,
                y: eqModal.insertPos.y - h / 2,
                width: w,
                height: h,
                rotation: 0,
                opacity: 1,
                latex,
                color,
                fontSize,
                createdAt: now,
                updatedAt: now,
              },
              true
            );
            notify('Formula added');
          }
        }}
      />

      <TemplatesModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onApplyTemplate={(tpl, createNewPage) => {
          store.addElementsBatch(tpl.build(), tpl.background, createNewPage ? tpl.name : undefined);
          notify(`${tpl.name} added`);
        }}
      />

      <StickerLibraryModal
        open={stickersOpen}
        onClose={() => setStickersOpen(false)}
        onPickSticker={(dataUrl, w, h, label) => {
          const now = Date.now();
          store.addElement(
            {
              id: createId('img'),
              type: 'image',
              src: dataUrl,
              alt: label,
              x: -store.camera.x / store.camera.zoom - w / 2,
              y: -store.camera.y / store.camera.zoom - h / 2,
              width: w,
              height: h,
              rotation: 0,
              opacity: 1,
              createdAt: now,
              updatedAt: now,
            },
            true
          );
          store.setActiveTool('select');
          notify(`${label} added`);
        }}
      />

      <PdfImportModal
        open={pdfModal.open}
        initialFile={pdfModal.file}
        onClose={() => setPdfModal({ open: false, file: null })}
        onImportAsSlides={(pages) => store.addPagesBatch(pages, true)}
        onInsertOnCurrent={(els) => store.addElementsBatch(els)}
        onNotify={notify}
      />

      <EmbedModal
        open={embedOpen}
        onClose={() => setEmbedOpen(false)}
        onInsertEmbed={(el) => {
          store.addElement(el, true);
          notify(el.embedKind === 'youtube' ? 'Video card added' : 'Link card added');
        }}
      />

      <VoiceNoteModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onPinAudio={(el) => {
          store.addElement(el, true);
          notify('Voice note pinned');
        }}
      />

      <ImageCropModal
        image={cropImageEl}
        onClose={() => setCropImageId(null)}
        onApplyCrop={(crop) => {
          if (!cropImageEl) return;
          store.patchElements({ [cropImageEl.id]: { crop } });
          notify('Picture cropped');
        }}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <ShareModal
        open={shareOpen}
        doc={store.doc}
        onClose={() => setShareOpen(false)}
        onImportDoc={importBackupDoc}
        onNewBoard={() => createBoardInDashboard(null)}
        onClearPage={() => {
          store.clearCurrentPage();
          notify('Slide cleared');
        }}
        onPrintAll={() => downloadBoardPdf(store.doc, store.theme, { includeGrids: true, includePageNumbers: true })}
        onNotify={notify}
      />

      <ExportModal
        open={exportOpen}
        doc={store.doc}
        activePage={store.activePage}
        selectedElements={selectedElements}
        theme={store.theme}
        onImportBackup={importBackupDoc}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />
    </div>
  );
}
