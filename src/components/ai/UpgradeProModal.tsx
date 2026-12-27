import React, { useState } from 'react';
import { Crown, ExternalLink, KeyRound, Loader2, Lock, X } from 'lucide-react';

interface UpgradeProModalProps {
  open: boolean;
  isPro: boolean;
  onUnlocked: (code: string) => void;
  onLockOut: () => void;
  onClose: () => void;
}

export const UpgradeProModal: React.FC<UpgradeProModalProps> = ({
  open,
  isPro,
  onUnlocked,
  onLockOut,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const verify = async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Please enter your Pro Access Code.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-code', accessCode: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.valid) {
        setSuccess('Pro access unlocked! Enjoy unlimited Smart & Deep AI.');
        onUnlocked(trimmed);
        setCode('');
        window.setTimeout(() => onClose(), 800);
      } else {
        setError(data.message || data.error || 'That code could not be verified. Please double-check it.');
      }
    } catch {
      setError('Could not verify your code right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade to Pro"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-md flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-500">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isPro ? 'Pro Access Active' : 'Upgrade to Pro'}
              </h2>
              <p className="text-xs opacity-65">Unlimited AI Helper + Smart &amp; Deep reasoning</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Highlights */}
        <ul className="flex flex-col gap-1.5 rounded-2xl border p-3.5 text-xs" style={{ borderColor: 'var(--cb-border)', background: 'var(--cb-surface-muted)' }}>
          <li className="font-semibold">• Unlimited daily AI teaching requests</li>
          <li className="font-semibold">• Unlock <strong>Smart</strong> &amp; <strong>Deep</strong> thinking modes</li>
          <li className="font-semibold">• Instant quiz generation, step-by-step math &amp; slide summaries</li>
        </ul>

        {isPro ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl bg-emerald-500/15 px-3 py-2 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Pro is unlocked on this device.
            </div>
            <button
              type="button"
              onClick={() => {
                onLockOut();
                onClose();
              }}
              className="cb-btn flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold text-rose-500"
              style={{ borderColor: 'var(--cb-border-strong)' }}
            >
              <Lock className="h-3.5 w-3.5" />
              Lock / Log Out of Pro
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold opacity-75">Enter Pro Access Code</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-45" />
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Enter access code"
                    className="w-full rounded-xl border bg-transparent py-2 pl-9 pr-3 text-sm outline-none"
                    style={{ borderColor: 'var(--cb-border-strong)' }}
                    onKeyDown={(e) => { if (e.key === 'Enter') verify(); }}
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={verify}
                  className="cb-btn-solid-accent flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Unlock
                </button>
              </div>
              {error && <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">{error}</div>}
              {success && <div className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">{success}</div>}
            </div>

            <div className="flex flex-col gap-2 border-t pt-3 text-center" style={{ borderColor: 'var(--cb-border)' }}>
              <p className="text-xs font-medium opacity-80">
                Message <strong>@yizaha09</strong> on Telegram to get your Pro Access Code.
              </p>
              <a
                href="https://t.me/yizaha09"
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#229ED9] py-2.5 text-xs font-bold text-white shadow transition hover:brightness-105"
              >
                <ExternalLink className="h-4 w-4" />
                Open Telegram (@yizaha09)
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
