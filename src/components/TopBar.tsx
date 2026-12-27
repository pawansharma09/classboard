import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Compass,
  Dices,
  Download,
  Flashlight,
  HelpCircle,
  Infinity as InfinityIcon,
  Keyboard,
  Layers,
  LayoutTemplate,
  LineChart,
  Moon,
  Play,
  Redo2,
  Ruler,
  Share2,
  Shuffle,
  Sparkles,
  StickyNote,
  Sun,
  Timer,
  Undo2,
  Video,
  Wrench,
} from 'lucide-react';
import type { BoardMode, ThemeMode } from '../types/board';

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  saveStatus: 'saved' | 'saving';
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  pageIndex: number;
  pageCount: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  slidePanelOpen: boolean;
  onToggleSlidePanel: () => void;
  boardMode: BoardMode;
  onModeChange: (mode: BoardMode) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  onPresent: () => void;
  onOpenShare: () => void;
  onOpenExport: () => void;
  onOpenShortcuts: () => void;
  toolsMenuOpen?: boolean;
  onToggleToolsMenu?: () => void;
  onOpenTemplates?: () => void;
  hasActiveInstrument?: boolean;
  notesOpen?: boolean;
  onToggleNotes?: () => void;
  splitOpen?: boolean;
  onToggleSplit?: () => void;
  onToggleInstrument?: (name: 'ruler' | 'protractor' | 'compass' | 'spotlight' | 'shade') => void;
  onOpenUtility?: (tab: 'timer' | 'picker' | 'dice' | 'calc' | 'graph') => void;
  onOpenHome?: () => void;
  onOpenRecord?: () => void;
  onOpenLive?: () => void;
  isLive?: boolean;
  aiOpen?: boolean;
  onToggleAi?: () => void;
}

const MODE_OPTIONS: { id: BoardMode; label: string; hint: string }[] = [
  { id: 'infinite', label: 'Infinite Board', hint: 'Unlimited open space' },
  { id: '16:9', label: '16:9 Slides', hint: 'Widescreen presentation deck' },
  { id: 'a4', label: 'A4 Pages', hint: 'Tall worksheet & handout layout' },
  { id: 'free', label: 'Free Pages', hint: 'Spacious multi-page board' },
];

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  saveStatus,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  pageIndex,
  pageCount,
  onPrevPage,
  onNextPage,
  slidePanelOpen,
  onToggleSlidePanel,
  boardMode,
  onModeChange,
  theme,
  onThemeChange,
  onPresent,
  onOpenShare,
  onOpenExport,
  onOpenShortcuts,
  onOpenTemplates,
  hasActiveInstrument,
  notesOpen,
  onToggleNotes,
  splitOpen,
  onToggleSplit,
  onToggleInstrument,
  onOpenUtility,
  onOpenHome,
  onOpenRecord,
  onOpenLive,
  isLive,
  aiOpen,
  onToggleAi,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const modeRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  useEffect(() => setDraftTitle(title), [title]);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) setModeMenuOpen(false);
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) setThemeMenuOpen(false);
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const currentModeLabel =
    boardMode === 'infinite' ? 'Infinite' : boardMode === '16:9' ? '16:9' : boardMode === 'a4' ? 'A4' : 'Free';

  return (
    <header className="cb-print-hide pointer-events-none fixed left-0 right-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-3">
      {/* Left: Home Logo + Board Title + Saved indicator */}
      <div className="cb-panel pointer-events-auto flex h-11 min-w-0 max-w-[34vw] items-center gap-2 rounded-2xl px-2.5 sm:max-w-xs">
        <button
          type="button"
          onClick={onOpenHome}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition hover:scale-105"
          style={{ background: '#1e3a2f', border: '1.5px solid #d9a85b' }}
          title="All Boards (Home Dashboard)"
          aria-label="Open boards dashboard"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
              d="M4 16C7 10 10 9 12.5 13C14.5 16 17 9.5 20 7.5"
              stroke="#FEF9C3"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="7.5" r="2" fill="#FDE047" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          {editingTitle ? (
            <input
              type="text"
              value={draftTitle}
              autoFocus
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={() => {
                setEditingTitle(false);
                onTitleChange(draftTitle);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setEditingTitle(false);
                  onTitleChange(draftTitle);
                } else if (e.key === 'Escape') {
                  setDraftTitle(title);
                  setEditingTitle(false);
                }
              }}
              className="w-full rounded-md bg-transparent px-1 text-sm font-semibold outline-none ring-1 ring-blue-500/60"
              style={{ color: 'var(--cb-text)' }}
              aria-label="Board title"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="block w-full truncate rounded px-1 text-left text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10"
              title="Click to rename board"
            >
              {title}
            </button>
          )}
          <div className="hidden items-center gap-1 px-1 text-[10px] leading-none sm:flex" style={{ color: 'var(--cb-text-muted)' }}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                saveStatus === 'saved' ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
            />
            {saveStatus === 'saved' ? 'Saved' : 'Saving…'}
          </div>
        </div>
      </div>

      {/* Center: Undo/Redo + Slide Switcher + Board Mode */}
      <div className="cb-panel pointer-events-auto flex h-11 items-center gap-1 rounded-2xl px-1.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-0.5 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

        {/* Slide Panel Toggle + Switcher */}
        <button
          type="button"
          onClick={onToggleSlidePanel}
          className={`cb-btn flex h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold ${
            slidePanelOpen ? 'cb-btn-active' : ''
          }`}
          title="Show or hide slides"
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Slides</span>
        </button>

        <div className="flex items-center">
          <button
            type="button"
            onClick={onPrevPage}
            disabled={pageIndex <= 0}
            className="cb-btn flex h-8 w-7 items-center justify-center rounded-lg"
            title="Previous slide (PgUp)"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[42px] text-center text-xs font-semibold tabular-nums">
            {pageIndex + 1} / {pageCount}
          </span>
          <button
            type="button"
            onClick={onNextPage}
            disabled={pageIndex >= pageCount - 1}
            className="cb-btn flex h-8 w-7 items-center justify-center rounded-lg"
            title="Next slide (PgDn)"
            aria-label="Next slide"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Mode dropdown */}
        <div ref={modeRef} className="relative hidden sm:block">
          <div className="flex items-center">
            <div className="mx-0.5 h-5 w-px" style={{ background: 'var(--cb-border)' }} />
            <button
              type="button"
              onClick={() => setModeMenuOpen((v) => !v)}
              className="cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold"
              title="Switch board layout"
            >
              {boardMode === 'infinite' && <InfinityIcon className="h-3.5 w-3.5" />}
              <span>{currentModeLabel}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
          </div>
          {modeMenuOpen && (
            <div className="cb-panel cb-animate-pop absolute left-1/2 top-11 z-50 w-56 -translate-x-1/2 rounded-2xl p-1.5">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onModeChange(opt.id);
                    setModeMenuOpen(false);
                  }}
                  className={`cb-btn flex w-full flex-col rounded-xl px-3 py-2 text-left ${
                    boardMode === opt.id ? 'cb-btn-active' : ''
                  }`}
                >
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <span className="text-[11px] opacity-70">{opt.hint}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Tools, Present, Share, Export, Theme, Shortcuts */}
      <div className="cb-panel pointer-events-auto flex h-11 items-center gap-1 rounded-2xl px-1.5">
        {onToggleAi && (
          <button
            type="button"
            onClick={onToggleAi}
            className={`cb-btn flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold ${
              aiOpen ? 'cb-btn-active' : ''
            }`}
            title="AI Helper"
            aria-label="Open AI Helper"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            <span className="hidden lg:inline">AI</span>
          </button>
        )}

        {onOpenTemplates && (
          <button
            type="button"
            onClick={onOpenTemplates}
            className="cb-btn hidden h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold md:flex"
            title="Classroom templates"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Templates</span>
          </button>
        )}

        {/* Teaching Tools & Utilities dropdown */}
        <div ref={toolsRef} className="relative">
          <button
            type="button"
            onClick={() => setToolsOpen((v) => !v)}
            className={`cb-btn relative flex h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold ${
              toolsOpen || hasActiveInstrument ? 'cb-btn-active' : ''
            }`}
            title="Ruler, compass, timer & class tools"
          >
            <Wrench className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Tools</span>
          </button>
          {toolsOpen && (
            <div className="cb-panel cb-animate-pop absolute right-0 top-11 z-50 w-64 rounded-2xl p-2">
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider opacity-50">
                Teaching Instruments
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleInstrument?.('ruler');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Ruler className="h-3.5 w-3.5 text-amber-500" />
                  Ruler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleInstrument?.('protractor');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Compass className="h-3.5 w-3.5 text-sky-500" />
                  Protractor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleInstrument?.('compass');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Compass className="h-3.5 w-3.5 text-blue-500" />
                  Compass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleInstrument?.('spotlight');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Flashlight className="h-3.5 w-3.5 text-amber-400" />
                  Spotlight
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleInstrument?.('shade');
                    setToolsOpen(false);
                  }}
                  className="cb-btn col-span-2 flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  Reveal Curtain / Shade
                </button>
              </div>

              <div className="my-2 h-px" style={{ background: 'var(--cb-border)' }} />
              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider opacity-50">
                Class Utilities
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenUtility?.('timer');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Timer className="h-3.5 w-3.5 text-emerald-500" />
                  Timer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenUtility?.('picker');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Shuffle className="h-3.5 w-3.5 text-violet-500" />
                  Picker Wheel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenUtility?.('dice');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Dices className="h-3.5 w-3.5 text-rose-500" />
                  Dice Roller
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenUtility?.('calc');
                    setToolsOpen(false);
                  }}
                  className="cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <Calculator className="h-3.5 w-3.5 text-blue-500" />
                  Calculator
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenUtility?.('graph');
                    setToolsOpen(false);
                  }}
                  className="cb-btn col-span-2 flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold"
                >
                  <LineChart className="h-3.5 w-3.5 text-indigo-500" />
                  Live Graph Plotter
                </button>
              </div>

              <div className="my-2 h-px" style={{ background: 'var(--cb-border)' }} />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleSplit?.();
                    setToolsOpen(false);
                  }}
                  className={`cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold ${
                    splitOpen ? 'cb-btn-active' : ''
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  {splitOpen ? 'Close Split View' : 'Split Screen Reference'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleNotes?.();
                    setToolsOpen(false);
                  }}
                  className={`cb-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold ${
                    notesOpen ? 'cb-btn-active' : ''
                  }`}
                >
                  <StickyNote className="h-3.5 w-3.5 text-amber-500" />
                  {notesOpen ? 'Hide Teacher Notes' : 'Teacher Notes'}
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onPresent}
          className="cb-btn-solid-accent flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition hover:brightness-105"
          title="Present full screen"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="hidden lg:inline">Present</span>
        </button>

        {onOpenRecord && (
          <button
            type="button"
            onClick={onOpenRecord}
            className="cb-btn hidden h-8 w-8 items-center justify-center rounded-xl text-rose-500 sm:flex"
            title="Record lesson video"
            aria-label="Record lesson"
          >
            <Video className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenLive || onOpenShare}
          className={`cb-btn relative flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold ${
            isLive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : ''
          }`}
          title="Live class & share"
        >
          {isLive && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />}
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">{isLive ? 'Live' : 'Live Class'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="cb-btn flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold"
          title="Export image or PDF"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Export</span>
        </button>

        <div className="mx-0.5 h-5 w-px" style={{ background: 'var(--cb-border)' }} />

        {/* Theme switcher */}
        <div ref={themeRef} className="relative">
          <button
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
            title="Switch board theme"
            aria-label="Theme"
          >
            {theme === 'light' && <Sun className="h-4 w-4" />}
            {theme === 'dark' && <Moon className="h-4 w-4" />}
            {theme === 'chalkboard' && (
              <span className="h-4 w-4 rounded-full border-2 border-[#d9a85b] bg-[#1d3c30]" />
            )}
          </button>
          {themeMenuOpen && (
            <div className="cb-panel cb-animate-pop absolute right-0 top-11 z-50 w-44 rounded-2xl p-1.5">
              {(
                [
                  { id: 'light', label: 'Light Board', dot: '#f8fafc', border: '#cbd5e1' },
                  { id: 'dark', label: 'Dark Board', dot: '#111827', border: '#475569' },
                  { id: 'chalkboard', label: 'Chalkboard Green', dot: '#1d3c30', border: '#d9a85b' },
                ] as { id: ThemeMode; label: string; dot: string; border: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onThemeChange(opt.id);
                    setThemeMenuOpen(false);
                  }}
                  className={`cb-btn flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold ${
                    theme === opt.id ? 'cb-btn-active' : ''
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border-2"
                    style={{ background: opt.dot, borderColor: opt.border }}
                  />
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenShortcuts}
          className="cb-btn hidden h-8 w-8 items-center justify-center rounded-xl sm:flex"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          {theme === 'light' ? <Keyboard className="h-4 w-4" /> : <HelpCircle className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};
