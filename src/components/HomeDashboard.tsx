import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  FolderPlus,
  FolderOpen,
  Pin,
  Plus,
  Radio,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { BoardFolder, BoardRecord } from '../store/boardDb';

interface HomeDashboardProps {
  open: boolean;
  boards: BoardRecord[];
  folders: BoardFolder[];
  activeBoardId: string;
  onClose: () => void;
  onOpenBoard: (record: BoardRecord) => void;
  onCreateBoard: (folderId: string | null) => void;
  onDuplicateBoard: (record: BoardRecord) => void;
  onDeleteBoard: (id: string) => void;
  onRenameBoard: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onImportBackup: (file: File) => void;
  onOpenJoinLive: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  open,
  boards,
  folders,
  activeBoardId,
  onClose,
  onOpenBoard,
  onCreateBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onRenameBoard,
  onTogglePin,
  onCreateFolder,
  onDeleteFolder,
  onImportBackup,
  onOpenJoinLive,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<'all' | 'pinned' | string>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'name'>('recent');
  const [newFolderName, setNewFolderName] = useState('');
  const [addingFolder, setAddingFolder] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const visibleBoards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return boards
      .filter((b) => {
        if (selectedFolder === 'pinned' && !b.pinned) return false;
        if (selectedFolder !== 'all' && selectedFolder !== 'pinned' && b.folderId !== selectedFolder) return false;
        if (q && !b.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return sortBy === 'name' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt;
      });
  }, [boards, selectedFolder, query, sortBy]);

  if (!open) return null;

  const formatDate = (ts: number) => {
    const diffMin = Math.floor((Date.now() - ts) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH}h ago`;
    return new Date(ts).toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden" style={{ background: 'var(--cb-bg-desk)', color: 'var(--cb-text)' }}>
      {/* Top Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3.5" style={{ background: 'var(--cb-surface)', borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: '#1e3a2f', border: '1.5px solid #d9a85b' }}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path d="M4 16C7 10 10 9 12.5 13C14.5 16 17 9.5 20 7.5" stroke="#FEF9C3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="20" cy="7.5" r="2" fill="#FDE047" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-extrabold leading-tight">My ClassBoards</h1>
            <p className="text-[11px] opacity-60">All lessons auto-save safely on this device</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenJoinLive();
            }}
            className="cb-btn hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold sm:flex"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            <Radio className="h-3.5 w-3.5 text-emerald-500" />
            Join Live Class
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="cb-btn hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold md:flex"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Open Backup
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".classboard,.cb"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onImportBackup(f);
            }}
          />
          <button
            type="button"
            onClick={() =>
              onCreateBoard(
                selectedFolder !== 'all' && selectedFolder !== 'pinned' ? selectedFolder : null
              )
            }
            className="cb-btn-solid-accent flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            New Board
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cb-btn flex h-9 w-9 items-center justify-center rounded-xl"
            title="Return to current board"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Sidebar Subjects / Folders */}
        <aside className="cb-scroll hidden w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r p-3 sm:flex" style={{ background: 'var(--cb-surface)', borderColor: 'var(--cb-border)' }}>
          <button
            type="button"
            onClick={() => setSelectedFolder('all')}
            className={`cb-btn flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
              selectedFolder === 'all' ? 'cb-btn-active' : ''
            }`}
          >
            <span>All Boards</span>
            <span className="opacity-60">{boards.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedFolder('pinned')}
            className={`cb-btn flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
              selectedFolder === 'pinned' ? 'cb-btn-active' : ''
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Pin className="h-3.5 w-3.5" />
              Pinned
            </span>
            <span className="opacity-60">{boards.filter((b) => b.pinned).length}</span>
          </button>

          <div className="mb-1 mt-3 flex items-center justify-between px-2 text-[10px] font-bold uppercase tracking-wider opacity-50">
            <span>Subjects</span>
            <button
              type="button"
              onClick={() => setAddingFolder(true)}
              className="hover:opacity-100"
              title="New subject folder"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {addingFolder && (
            <div className="mb-1 flex gap-1">
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Subject name"
                className="min-w-0 flex-1 rounded-lg border bg-transparent px-2 py-1 text-xs outline-none"
                style={{ borderColor: 'var(--cb-border-strong)' }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newFolderName.trim()) {
                    onCreateFolder(newFolderName.trim());
                    setNewFolderName('');
                    setAddingFolder(false);
                  } else if (e.key === 'Escape') {
                    setAddingFolder(false);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (newFolderName.trim()) onCreateFolder(newFolderName.trim());
                  setNewFolderName('');
                  setAddingFolder(false);
                }}
                className="cb-btn-solid-accent rounded-lg px-2 text-[11px] font-bold"
              >
                Add
              </button>
            </div>
          )}

          {folders.map((fld) => {
            const count = boards.filter((b) => b.folderId === fld.id).length;
            return (
              <div key={fld.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedFolder(fld.id)}
                  className={`cb-btn flex min-w-0 flex-1 items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
                    selectedFolder === fld.id ? 'cb-btn-active' : ''
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: fld.color }} />
                    <span className="truncate">{fld.name}</span>
                  </span>
                  <span className="opacity-60">{count}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteFolder(fld.id)}
                  className="hidden h-7 w-7 items-center justify-center rounded-lg text-rose-500 opacity-70 hover:bg-rose-500/10 group-hover:flex"
                  title="Remove folder"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </aside>

        {/* Main Board Grid */}
        <main className="cb-scroll flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
          {/* Search & Sort row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-45" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search lessons…"
                className="cb-panel w-full rounded-xl py-2 pl-9 pr-3 text-xs outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'name')}
              className="cb-panel rounded-xl px-3 py-2 text-xs font-semibold outline-none"
            >
              <option value="recent" style={{ color: '#0f172a' }}>Recently edited</option>
              <option value="name" style={{ color: '#0f172a' }}>Name (A–Z)</option>
            </select>
          </div>

          {/* Cards */}
          <div className="grid auto-rows-max grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleBoards.map((board) => {
              const folder = folders.find((f) => f.id === board.folderId);
              const isCurrent = board.id === activeBoardId;
              return (
                <div
                  key={board.id}
                  className="cb-panel group relative flex shrink-0 flex-col overflow-hidden rounded-2xl transition hover:scale-[1.01]"
                  style={{ borderColor: isCurrent ? 'var(--cb-accent)' : 'var(--cb-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenBoard(board)}
                    className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-900"
                  >
                    {board.thumbnailDataUrl ? (
                      <img src={board.thumbnailDataUrl} alt={board.title} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-semibold opacity-40">
                        {board.pageCount} slide{board.pageCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {isCurrent && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                        Open
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {board.pageCount} slide{board.pageCount === 1 ? '' : 's'}
                    </span>
                  </button>

                  <div className="flex flex-col gap-1 p-3">
                    {renamingId === board.id ? (
                      <input
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onBlur={() => {
                          if (draftTitle.trim()) onRenameBoard(board.id, draftTitle.trim());
                          setRenamingId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            if (draftTitle.trim()) onRenameBoard(board.id, draftTitle.trim());
                            setRenamingId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingId(null);
                          }
                        }}
                        className="rounded border bg-transparent px-1.5 py-0.5 text-sm font-bold outline-none ring-1 ring-blue-500"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(board.id);
                          setDraftTitle(board.title);
                        }}
                        className="truncate text-left text-sm font-bold hover:underline"
                        title="Click to rename"
                      >
                        {board.title}
                      </button>
                    )}

                    <div className="flex items-center justify-between text-[11px] opacity-65">
                      <span className="flex items-center gap-1.5 truncate">
                        {folder && (
                          <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white" style={{ background: folder.color }}>
                            {folder.name}
                          </span>
                        )}
                        <span>{formatDate(board.updatedAt)}</span>
                      </span>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onTogglePin(board.id)}
                          className={`cb-btn flex h-6 w-6 items-center justify-center rounded-md ${
                            board.pinned ? 'text-amber-500' : ''
                          }`}
                          title={board.pinned ? 'Unpin' : 'Pin favorite'}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateBoard(board)}
                          className="cb-btn flex h-6 w-6 items-center justify-center rounded-md"
                          title="Duplicate board"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={boards.length <= 1}
                          onClick={() => setConfirmDeleteId(board.id)}
                          className="cb-btn flex h-6 w-6 items-center justify-center rounded-md text-rose-500 disabled:opacity-30"
                          title="Delete board"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleBoards.length === 0 && (
            <div className="py-16 text-center text-sm opacity-60">
              No lessons match your search. Click &ldquo;New Board&rdquo; to start one.
            </div>
          )}
        </main>
      </div>

      {/* Delete confirmation dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="cb-panel cb-animate-pop flex w-full max-w-xs flex-col gap-3 rounded-3xl p-5 text-center">
            <h3 className="text-base font-bold">Delete this board?</h3>
            <p className="text-xs opacity-70">This lesson will be permanently removed from this device.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="cb-btn flex-1 rounded-xl border py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--cb-border-strong)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteBoard(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
