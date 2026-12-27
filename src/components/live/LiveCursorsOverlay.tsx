import React from 'react';
import type { Camera } from '../../types/board';
import { REACTION_EMOJI, type FloatingReaction, type LiveParticipant } from '../../live/types';

interface LiveCursorsOverlayProps {
  participants: LiveParticipant[];
  myPeerId: string;
  activePageId: string;
  camera: Camera;
  viewport: { w: number; h: number };
  reactions: FloatingReaction[];
}

export const LiveCursorsOverlay: React.FC<LiveCursorsOverlayProps> = ({
  participants,
  myPeerId,
  activePageId,
  camera,
  viewport,
  reactions,
}) => {
  const now = Date.now();
  const visibleCursors = participants.filter(
    (p) =>
      p.peerId !== myPeerId &&
      p.cursor &&
      p.cursor.pageId === activePageId &&
      now - p.cursor.updatedAt < 4500
  );

  return (
    <>
      {/* Live Colored Participant Cursors */}
      {visibleCursors.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
          {visibleCursors.map((p) => {
            const c = p.cursor!;
            const sx = viewport.w / 2 + camera.x + c.x * camera.zoom;
            const sy = viewport.h / 2 + camera.y + c.y * camera.zoom;
            return (
              <div
                key={p.peerId}
                className="absolute left-0 top-0 transition-transform duration-75"
                style={{ transform: `translate(${sx}px, ${sy}px)` }}
              >
                <svg width="18" height="20" viewBox="0 0 18 20" fill="none" className="drop-shadow">
                  <path
                    d="M2 1L16 10L9.2 11.4L6.2 18L2 1Z"
                    fill={p.color}
                    stroke="#ffffff"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  className="ml-3 -mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
                  style={{ background: p.color }}
                >
                  {p.name}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Emoji Reactions */}
      {reactions.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
          {reactions.map((r) => (
            <div
              key={r.id}
              className="cb-float-reaction absolute bottom-16 flex flex-col items-center"
              style={{ left: `${r.leftPct}%` }}
            >
              <span className="text-4xl drop-shadow-md">{REACTION_EMOJI[r.kind]}</span>
              <span className="mt-0.5 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                {r.senderName}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
