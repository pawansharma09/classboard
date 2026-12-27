import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, Radio, Users, X } from 'lucide-react';
import type { LiveRole } from '../../live/types';

interface LiveClassModalProps {
  open: boolean;
  initialRoomCode?: string;
  role: LiveRole;
  status: 'idle' | 'connecting' | 'live' | 'error';
  errorMsg: string | null;
  roomCode: string;
  participantCount: number;
  onStartHost: (name: string) => void;
  onJoinGuest: (code: string, name: string) => void;
  onLeave: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const LiveClassModal: React.FC<LiveClassModalProps> = ({
  open,
  initialRoomCode = '',
  role,
  status,
  errorMsg,
  roomCode,
  participantCount,
  onStartHost,
  onJoinGuest,
  onLeave,
  onClose,
  onNotify,
}) => {
  const [tab, setTab] = useState<'host' | 'join'>(initialRoomCode ? 'join' : 'host');
  const [name, setName] = useState(initialRoomCode ? '' : 'Teacher');
  const [codeInput, setCodeInput] = useState(initialRoomCode);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialRoomCode) {
      setTab('join');
      setCodeInput(initialRoomCode);
    }
  }, [initialRoomCode]);

  if (!open) return null;

  const inviteUrl = roomCode ? `${window.location.origin}${window.location.pathname}?room=${roomCode}` : '';

  const copyText = async (val: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(val);
      if (kind === 'code') {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 1800);
        onNotify('Room code copied');
      } else {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
        onNotify('Invite link copied');
      }
    } catch {
      onNotify('Select and copy the text manually');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-md flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Live Class</h2>
              <p className="text-xs opacity-65">Teach together in real time — no sign-up needed</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Already Live State */}
        {status === 'live' && roomCode ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col items-center gap-1 rounded-2xl border p-4" style={{ borderColor: 'var(--cb-border)', background: 'var(--cb-surface-muted)' }}>
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">
                {role === 'host' ? 'Room Code — Share with students' : 'Connected to Class'}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-3xl font-extrabold tracking-[0.22em]">{roomCode}</span>
                <button
                  type="button"
                  onClick={() => copyText(roomCode, 'code')}
                  className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
                  title="Copy room code"
                >
                  {copiedCode ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Users className="h-3.5 w-3.5" />
                <span>{participantCount} in room</span>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                readOnly
                value={inviteUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--cb-border-strong)' }}
              />
              <button
                type="button"
                onClick={() => copyText(inviteUrl, 'link')}
                className="cb-btn-solid-accent flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={onLeave}
                className="cb-btn rounded-xl px-3 py-2 text-xs font-semibold text-rose-500"
              >
                {role === 'host' ? 'End Class' : 'Leave Class'}
              </button>
              <button type="button" onClick={onClose} className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-bold">
                Back to Board
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ background: 'var(--cb-surface-muted)' }}>
              <button
                type="button"
                onClick={() => setTab('host')}
                className={`rounded-xl py-2 text-xs font-bold ${tab === 'host' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
              >
                Start Live Class
              </button>
              <button
                type="button"
                onClick={() => setTab('join')}
                className={`rounded-xl py-2 text-xs font-bold ${tab === 'join' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
              >
                Join Class
              </button>
            </div>

            {tab === 'host' ? (
              <div className="flex flex-col gap-3">
                <p className="text-xs opacity-70">
                  Creates a 6-character Room Code and invite link. Students see every stroke, slide change, poll, and laser trail live.
                </p>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span className="opacity-75">Your Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Teacher"
                    className="rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                    style={{ borderColor: 'var(--cb-border-strong)' }}
                  />
                </label>
                {errorMsg && <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">{errorMsg}</div>}
                <button
                  type="button"
                  disabled={status === 'connecting'}
                  onClick={() => onStartHost(name || 'Teacher')}
                  className="cb-btn-solid-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold disabled:opacity-60"
                >
                  {status === 'connecting' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {status === 'connecting' ? 'Starting room…' : 'Start Live Session'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span className="opacity-75">Room Code</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="e.g. K7M9P2"
                    className="rounded-xl border bg-transparent px-3 py-2 font-mono text-lg font-bold tracking-[0.2em] uppercase outline-none"
                    style={{ borderColor: 'var(--cb-border-strong)' }}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span className="opacity-75">Your Display Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                    style={{ borderColor: 'var(--cb-border-strong)' }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && codeInput.length >= 4 && name.trim()) {
                        onJoinGuest(codeInput, name);
                      }
                    }}
                  />
                </label>
                {errorMsg && <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">{errorMsg}</div>}
                <button
                  type="button"
                  disabled={status === 'connecting' || codeInput.length < 4}
                  onClick={() => onJoinGuest(codeInput, name || 'Student')}
                  className="cb-btn-solid-accent flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold disabled:opacity-50"
                >
                  {status === 'connecting' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {status === 'connecting' ? 'Joining…' : 'Join Session'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
