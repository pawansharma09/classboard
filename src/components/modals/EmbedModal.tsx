import React, { useState } from 'react';
import { Link2, Video, X } from 'lucide-react';
import type { EmbedElement } from '../../types/board';
import { createId } from '../../utils/id';

interface EmbedModalProps {
  open: boolean;
  onClose: () => void;
  onInsertEmbed: (el: EmbedElement) => void;
}

function parseYouTubeId(raw: string): string | null {
  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('/')[0] || null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/');
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export const EmbedModal: React.FC<EmbedModalProps> = ({ open, onClose, onInsertEmbed }) => {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');

  if (!open) return null;

  const videoId = url.trim() ? parseYouTubeId(url.trim()) : null;

  const submit = () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const now = Date.now();
    const isYt = Boolean(videoId);
    const card: EmbedElement = {
      id: createId('emb'),
      type: 'embed',
      embedKind: isYt ? 'youtube' : 'link',
      url: normalizedUrl,
      videoId: videoId || undefined,
      title: title.trim() || (isYt ? 'YouTube Video' : normalizedUrl.replace(/^https?:\/\//, '').split('/')[0]),
      subtitle: subtitle.trim() || (isYt ? undefined : 'Click card to open resource'),
      x: isYt ? -240 : -180,
      y: isYt ? -150 : -72,
      width: isYt ? 480 : 360,
      height: isYt ? 302 : 144,
      rotation: 0,
      opacity: 1,
      createdAt: now,
      updatedAt: now,
    };
    onInsertEmbed(card);
    setUrl('');
    setTitle('');
    setSubtitle('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-md flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Embed Video or Link Card</h2>
            <p className="text-xs opacity-65">Paste a YouTube link to play directly on the board</p>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <label className="flex flex-col gap-1 text-xs font-semibold">
            <span className="opacity-75">Link Address</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=… or any website"
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
              style={{ borderColor: 'var(--cb-border-strong)' }}
              autoFocus
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold">
            <span className="opacity-75">Card Title (optional)</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={videoId ? 'e.g. Photosynthesis Explainer' : 'e.g. Interactive Simulation'}
              className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
              style={{ borderColor: 'var(--cb-border-strong)' }}
            />
          </label>

          {!videoId && (
            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span className="opacity-75">Short Note (optional)</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Open this link for homework practice"
                className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                style={{ borderColor: 'var(--cb-border-strong)' }}
              />
            </label>
          )}
        </div>

        {/* Live detection pill */}
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"
          style={{ background: 'var(--cb-surface-muted)' }}
        >
          {videoId ? (
            <>
              <Video className="h-4 w-4 text-rose-500" />
              <span>Playable YouTube video card ready</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4 text-blue-500" />
              <span>Bookmark link card</span>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="cb-btn rounded-xl px-3.5 py-2 text-xs font-semibold">
            Cancel
          </button>
          <button
            type="button"
            disabled={!url.trim()}
            onClick={submit}
            className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-45"
          >
            Add to Board
          </button>
        </div>
      </div>
    </div>
  );
};
