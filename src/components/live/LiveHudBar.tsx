import React, { useState } from 'react';
import {
  BarChart3,
  Check,
  Eye,
  Hand,
  LogOut,
  MessageSquare,
  PenTool,
  ShieldCheck,
  SmilePlus,
  Users,
  X,
} from 'lucide-react';
import { REACTION_EMOJI, type LiveParticipant, type LiveRole, type ReactionKind } from '../../live/types';

interface LiveHudBarProps {
  role: LiveRole;
  roomCode: string;
  participants: LiveParticipant[];
  followMe: boolean;
  everyoneCanDraw: boolean;
  myHandRaised: boolean;
  chatCount: number;
  pollOpen: boolean;
  chatOpen: boolean;
  onToggleFollowMe: () => void;
  onToggleEveryoneCanDraw: () => void;
  onSetStudentCanDraw: (peerId: string, allowed: boolean) => void;
  onDismissHand: (peerId: string) => void;
  onToggleMyHand: () => void;
  onReaction: (kind: ReactionKind) => void;
  onTogglePoll: () => void;
  onToggleChat: () => void;
  onOpenRoomModal: () => void;
  onLeave: () => void;
}

export const LiveHudBar: React.FC<LiveHudBarProps> = ({
  role,
  roomCode,
  participants,
  followMe,
  everyoneCanDraw,
  myHandRaised,
  chatCount,
  pollOpen,
  chatOpen,
  onToggleFollowMe,
  onToggleEveryoneCanDraw,
  onSetStudentCanDraw,
  onDismissHand,
  onToggleMyHand,
  onReaction,
  onTogglePoll,
  onToggleChat,
  onOpenRoomModal,
  onLeave,
}) => {
  const [hostMenuOpen, setHostMenuOpen] = useState(false);
  const [reactOpen, setReactOpen] = useState(false);

  if (role === 'none') return null;

  const raisedHands = participants.filter((p) => p.handRaised && !p.isHost);

  return (
    <div className="cb-print-hide fixed inset-x-0 bottom-3 z-30 mx-auto flex w-fit max-w-[94vw] items-center gap-1">
      <div className="cb-panel cb-animate-pop flex items-center gap-1 rounded-full px-2.5 py-1.5 shadow-xl">
        {/* Live status badge */}
        <button
          type="button"
          onClick={onOpenRoomModal}
          className="cb-btn flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400"
          title="View room code & invite link"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          <span className="font-mono">{roomCode}</span>
          <span className="flex items-center gap-0.5 pl-1 opacity-85">
            <Users className="h-3 w-3" />
            {participants.length}
          </span>
        </button>

        {/* Emoji Reactions */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setReactOpen((v) => !v);
              setHostMenuOpen(false);
            }}
            className="cb-btn flex h-8 w-8 items-center justify-center rounded-full"
            title="Send quick reaction"
          >
            <SmilePlus className="h-4 w-4" />
          </button>
          {reactOpen && (
            <div className="cb-panel cb-animate-pop absolute bottom-11 left-1/2 flex -translate-x-1/2 gap-1 rounded-full px-2 py-1.5 shadow-xl">
              {(['clap', 'thumbs', 'confused', 'bulb'] as ReactionKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    onReaction(kind);
                    setReactOpen(false);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:scale-125 hover:bg-black/5"
                >
                  {REACTION_EMOJI[kind]}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Raise Hand (Student) */}
        {role === 'guest' && (
          <button
            type="button"
            onClick={onToggleMyHand}
            className={`cb-btn flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ${
              myHandRaised ? 'bg-amber-400 text-slate-900' : ''
            }`}
            title={myHandRaised ? 'Lower hand' : 'Raise hand'}
          >
            <Hand className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{myHandRaised ? 'Hand Raised' : 'Raise Hand'}</span>
          </button>
        )}

        {/* Quick Poll */}
        <button
          type="button"
          onClick={onTogglePoll}
          className={`cb-btn flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ${
            pollOpen ? 'cb-btn-active' : ''
          }`}
          title="Live Poll"
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Poll</span>
        </button>

        {/* Class Chat */}
        <button
          type="button"
          onClick={onToggleChat}
          className={`cb-btn relative flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ${
            chatOpen ? 'cb-btn-active' : ''
          }`}
          title="Class chat & Q&A"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {chatCount > 0 && <span className="text-[10px] font-bold">{chatCount}</span>}
        </button>

        {/* Host Teacher Controls */}
        {role === 'host' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setHostMenuOpen((v) => !v);
                setReactOpen(false);
              }}
              className={`cb-btn relative flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold ${
                hostMenuOpen ? 'cb-btn-active' : ''
              }`}
              title="Teacher controls"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
              <span className="hidden sm:inline">Host</span>
              {raisedHands.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {raisedHands.length}
                </span>
              )}
            </button>
            {hostMenuOpen && (
              <div className="cb-panel cb-animate-pop absolute bottom-11 right-0 z-50 flex w-72 flex-col gap-2.5 rounded-2xl p-3 shadow-2xl">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                  Teacher Controls
                </div>
                <button
                  type="button"
                  onClick={onToggleFollowMe}
                  className={`cb-btn flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${
                    followMe ? 'cb-btn-active' : ''
                  }`}
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  <span className="flex items-center gap-2">
                    <Eye className="h-3.5 w-3.5" />
                    Follow My View
                  </span>
                  <span className="font-bold">{followMe ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleEveryoneCanDraw}
                  className={`cb-btn flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${
                    everyoneCanDraw ? 'cb-btn-active' : ''
                  }`}
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  <span className="flex items-center gap-2">
                    <PenTool className="h-3.5 w-3.5" />
                    {everyoneCanDraw ? 'Everyone can draw' : 'Teacher only'}
                  </span>
                  <span className="text-[10px] opacity-70">Switch</span>
                </button>

                {raisedHands.length > 0 && (
                  <div className="border-t pt-2" style={{ borderColor: 'var(--cb-border)' }}>
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Raised Hands ({raisedHands.length})
                    </div>
                    <div className="flex flex-col gap-1">
                      {raisedHands.map((p) => (
                        <div
                          key={p.peerId}
                          className="flex items-center justify-between rounded-xl px-2 py-1.5 text-xs"
                          style={{ background: 'var(--cb-surface-muted)' }}
                        >
                          <span className="flex items-center gap-1.5 font-semibold">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                            {p.name}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onSetStudentCanDraw(p.peerId, true)}
                              className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                              title="Allow drawing"
                            >
                              <Check className="inline h-3 w-3" /> Draw
                            </button>
                            <button
                              type="button"
                              onClick={() => onDismissHand(p.peerId)}
                              className="rounded-lg p-0.5 hover:bg-black/10"
                              title="Dismiss"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mx-0.5 h-4 w-px" style={{ background: 'var(--cb-border)' }} />
        <button
          type="button"
          onClick={onLeave}
          className="cb-btn flex h-8 w-8 items-center justify-center rounded-full text-rose-500"
          title={role === 'host' ? 'End live class' : 'Leave live class'}
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
