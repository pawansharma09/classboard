import React, { useMemo, useRef, useState } from 'react';
import { ExternalLink, GripHorizontal, Pause, Play, Volume2 } from 'lucide-react';
import type {
  AudioElement,
  BoardElement,
  BoardMode,
  Camera,
  EmbedElement,
} from '../types/board';
import { PAGE_DIMENSIONS } from '../constants/palette';

interface MediaOverlayProps {
  elements: BoardElement[];
  camera: Camera;
  viewport: { w: number; h: number };
  mode: BoardMode;
  isPresenting: boolean;
  onSelectElement: (id: string) => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const AudioPillItem: React.FC<{ el: AudioElement; onSelect: () => void }> = ({ el, onSelect }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  };

  return (
    <div
      className="pointer-events-auto absolute flex items-center gap-2 rounded-full px-2.5 text-white shadow-lg ring-1 ring-white/25 transition-transform hover:scale-[1.02]"
      style={{
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.width}px`,
        height: `${el.height}px`,
        transform: `rotate(${el.rotation}rad)`,
        transformOrigin: 'center center',
        opacity: el.opacity,
        background: el.color || '#2563eb',
      }}
      onPointerDown={(e) => {
        // Keep clicks on pill button interactive; selecting border allows moving
        if ((e.target as HTMLElement).closest('button')) e.stopPropagation();
        onSelect();
      }}
    >
      <audio
        ref={audioRef}
        src={el.audioUrl}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onTimeUpdate={() => {
          const a = audioRef.current;
          if (a && a.duration > 0) setProgress(a.currentTime / a.duration);
        }}
      />
      <button
        type="button"
        onClick={togglePlay}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
        title={playing ? 'Pause voice note' : 'Play voice note'}
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current pl-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 truncate text-[11px] font-bold">
          <Volume2 className="h-3 w-3 shrink-0 opacity-85" />
          <span className="truncate">{el.label}</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-white transition-all duration-100"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
      <span className="shrink-0 pr-1 text-[10px] font-semibold tabular-nums opacity-90">
        {formatDuration(el.durationSec)}
      </span>
    </div>
  );
};

const EmbedCardItem: React.FC<{ el: EmbedElement; onSelect: () => void }> = ({ el, onSelect }) => {
  const isYoutube = el.embedKind === 'youtube' && Boolean(el.videoId);

  return (
    <div
      className="pointer-events-auto absolute flex flex-col overflow-hidden rounded-2xl border border-slate-900/15 bg-white shadow-xl"
      style={{
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.width}px`,
        height: `${el.height}px`,
        transform: `rotate(${el.rotation}rad)`,
        transformOrigin: 'center center',
        opacity: el.opacity,
      }}
      onPointerDown={() => onSelect()}
    >
      {/* Top grab header lets teachers select & move the card easily */}
      <div className="flex h-8 shrink-0 items-center justify-between gap-2 bg-slate-900 px-3 text-white">
        <div className="flex min-w-0 items-center gap-1.5">
          <GripHorizontal className="h-3.5 w-3.5 shrink-0 opacity-60" />
          <span className="truncate text-[11px] font-semibold">{el.title}</span>
        </div>
        <a
          href={el.url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 opacity-75 hover:opacity-100"
          onPointerDown={(e) => e.stopPropagation()}
          title="Open in new tab"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {isYoutube ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${el.videoId}?rel=0`}
          title={el.title}
          className="h-full w-full flex-1 border-0 bg-black"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <a
          href={el.url}
          target="_blank"
          rel="noopener noreferrer"
          onPointerDown={(e) => e.stopPropagation()}
          className="flex flex-1 flex-col justify-center gap-1.5 bg-gradient-to-br from-slate-50 to-blue-50 px-5 py-4 text-slate-900 hover:from-blue-50"
        >
          <div className="line-clamp-2 text-base font-bold leading-snug">{el.title}</div>
          {el.subtitle && <div className="line-clamp-2 text-xs text-slate-600">{el.subtitle}</div>}
          <div className="mt-1 inline-flex items-center gap-1 truncate text-xs font-semibold text-blue-600">
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{el.url.replace(/^https?:\/\//, '')}</span>
          </div>
        </a>
      )}
    </div>
  );
};

export const MediaOverlay: React.FC<MediaOverlayProps> = ({
  elements,
  camera,
  viewport,
  mode,
  isPresenting,
  onSelectElement,
}) => {
  const media = useMemo(
    () =>
      elements.filter(
        (el): el is EmbedElement | AudioElement => el.type === 'embed' || el.type === 'audio'
      ),
    [elements]
  );

  if (media.length === 0) return null;

  const pageDims = PAGE_DIMENSIONS[mode];
  const worldTransform = `translate(${viewport.w / 2 + camera.x}px, ${viewport.h / 2 + camera.y}px) scale(${camera.zoom})`;

  const inner = media.map((el) =>
    el.type === 'embed' ? (
      <EmbedCardItem key={el.id} el={el} onSelect={() => onSelectElement(el.id)} />
    ) : (
      <AudioPillItem key={el.id} el={el} onSelect={() => onSelectElement(el.id)} />
    )
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-0 top-0" style={{ transform: worldTransform, transformOrigin: '0 0' }}>
        {pageDims && isPresenting ? (
          <div
            style={{
              position: 'absolute',
              left: `${-pageDims.width / 2}px`,
              top: `${-pageDims.height / 2}px`,
              width: `${pageDims.width}px`,
              height: `${pageDims.height}px`,
              overflow: 'hidden',
            }}
          >
            <div className="relative" style={{ left: `${pageDims.width / 2}px`, top: `${pageDims.height / 2}px` }}>
              {inner}
            </div>
          </div>
        ) : (
          inner
        )}
      </div>
    </div>
  );
};
