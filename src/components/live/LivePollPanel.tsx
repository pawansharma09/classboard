import React, { useState } from 'react';
import { BarChart3, Stamp, X } from 'lucide-react';
import type { LivePoll, LiveRole } from '../../live/types';

interface LivePollPanelProps {
  open: boolean;
  role: LiveRole;
  myPeerId: string;
  poll: LivePoll | null;
  onLaunch: (question: string, options: string[]) => void;
  onVote: (optionId: string) => void;
  onClosePoll: () => void;
  onClearPoll: () => void;
  onStampResults: (dataUrl: string, width: number, height: number) => void;
  onClosePanel: () => void;
}

const BAR_COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#e11d48'];

export const LivePollPanel: React.FC<LivePollPanelProps> = ({
  open,
  role,
  myPeerId,
  poll,
  onLaunch,
  onVote,
  onClosePoll,
  onClearPoll,
  onStampResults,
  onClosePanel,
}) => {
  const [question, setQuestion] = useState('');
  const [opts, setOpts] = useState(['Option A', 'Option B', 'Option C', 'Option D']);

  if (!open) return null;

  const totalVotes = poll ? poll.options.reduce((sum, o) => sum + o.votes.length, 0) : 0;

  const stampChart = () => {
    if (!poll) return;
    const w = 480;
    const h = 110 + poll.options.length * 48;
    const c = document.createElement('canvas');
    c.width = w * 2;
    c.height = h * 2;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.scale(2, 2);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(poll.question, 22, 34);
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${totalVotes} response${totalVotes === 1 ? '' : 's'}`, 22, 56);

    poll.options.forEach((opt, i) => {
      const y = 78 + i * 48;
      const pct = totalVotes > 0 ? opt.votes.length / totalVotes : 0;
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(opt.label, 22, y + 12);
      ctx.textAlign = 'right';
      ctx.fillText(`${opt.votes.length} (${Math.round(pct * 100)}%)`, w - 22, y + 12);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(22, y + 20, w - 44, 14, 7);
      ctx.fill();

      if (pct > 0) {
        ctx.fillStyle = BAR_COLORS[i % BAR_COLORS.length];
        ctx.beginPath();
        ctx.roundRect(22, y + 20, Math.max(12, (w - 44) * pct), 14, 7);
        ctx.fill();
      }
    });

    onStampResults(c.toDataURL('image/png'), 400, Math.round((h / w) * 400));
  };

  return (
    <div className="cb-print-hide cb-panel cb-animate-pop fixed left-3 top-[68px] z-30 flex w-[300px] flex-col gap-3 rounded-3xl p-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <BarChart3 className="h-4 w-4 text-blue-500" />
          <span>Quick Live Poll</span>
        </div>
        <button type="button" onClick={onClosePanel} className="cb-btn flex h-7 w-7 items-center justify-center rounded-xl">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Host poll builder when no poll is active */}
      {!poll && role === 'host' && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onLaunch('Quick Check: Pick your answer', ['A', 'B', 'C', 'D'])}
            className="cb-btn rounded-xl border border-dashed py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          >
            Instant A / B / C / D Poll
          </button>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Your question…"
            className="rounded-xl border bg-transparent px-3 py-2 text-xs font-semibold outline-none"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          />
          {opts.map((opt, i) => (
            <input
              key={i}
              type="text"
              value={opt}
              onChange={(e) => setOpts((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
              placeholder={`Choice ${i + 1}`}
              className="rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none"
              style={{ borderColor: 'var(--cb-border)' }}
            />
          ))}
          <button
            type="button"
            onClick={() => onLaunch(question, opts)}
            className="cb-btn-solid-accent mt-1 rounded-xl py-2 text-xs font-bold"
          >
            Launch Poll
          </button>
        </div>
      )}

      {!poll && role !== 'host' && (
        <div className="py-4 text-center text-xs opacity-65">No active poll right now.</div>
      )}

      {/* Active or Closed Poll Results / Voting */}
      {poll && (
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-bold leading-snug">{poll.question}</div>
          <div className="flex flex-col gap-1.5">
            {poll.options.map((opt, i) => {
              const count = opt.votes.length;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const votedMine = opt.votes.includes(myPeerId);
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!poll.active}
                  onClick={() => onVote(opt.id)}
                  className={`relative overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    votedMine ? 'ring-2 ring-blue-500' : ''
                  }`}
                  style={{ borderColor: 'var(--cb-border-strong)' }}
                >
                  <div
                    className="absolute inset-y-0 left-0 opacity-25 transition-all duration-300"
                    style={{ width: `${pct}%`, background: BAR_COLORS[i % BAR_COLORS.length] }}
                  />
                  <div className="relative flex justify-between gap-2">
                    <span>{opt.label}</span>
                    <span className="tabular-nums opacity-80">
                      {count} ({pct}%)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-semibold opacity-60">
            {totalVotes} vote{totalVotes === 1 ? '' : 's'} • {poll.active ? 'Voting open' : 'Voting closed'}
          </div>

          {role === 'host' && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={stampChart}
                className="cb-btn-solid-accent flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold"
              >
                <Stamp className="h-3.5 w-3.5" />
                Stamp Results
              </button>
              {poll.active ? (
                <button
                  type="button"
                  onClick={onClosePoll}
                  className="cb-btn rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClearPoll}
                  className="cb-btn rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                  style={{ borderColor: 'var(--cb-border)' }}
                >
                  New
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
