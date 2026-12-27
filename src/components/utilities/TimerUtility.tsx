import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Pause, Play, RotateCcw } from 'lucide-react';
import { playGentleChime } from '../../utils/chime';

const PRESETS = [
  { label: '1m', sec: 60 },
  { label: '2m', sec: 120 },
  { label: '5m', sec: 300 },
  { label: '10m', sec: 600 },
];

export const TimerUtility: React.FC = () => {
  const [mode, setMode] = useState<'timer' | 'stopwatch'>('timer');
  const [durationSec, setDurationSec] = useState(120);
  const [remainingMs, setRemainingMs] = useState(120_000);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [chimeOn, setChimeOn] = useState(true);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    lastTickRef.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;
      if (mode === 'timer') {
        setRemainingMs((prev) => {
          const next = Math.max(0, prev - dt);
          if (next === 0 && prev > 0) {
            setRunning(false);
            if (chimeOn) playGentleChime('timer');
          }
          return next;
        });
      } else {
        setElapsedMs((prev) => prev + dt);
      }
    }, 80);
    return () => clearInterval(id);
  }, [running, mode, chimeOn]);

  const activeMs = mode === 'timer' ? remainingMs : elapsedMs;
  const totalSec = Math.ceil(activeMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct = mode === 'timer' ? Math.max(0, Math.min(1, remainingMs / Math.max(1, durationSec * 1000))) : 1;
  const ringR = 54;
  const ringCirc = 2 * Math.PI * ringR;

  const setPreset = (sec: number) => {
    setRunning(false);
    setMode('timer');
    setDurationSec(sec);
    setRemainingMs(sec * 1000);
  };

  return (
    <div className="flex flex-col items-center gap-3 p-1">
      {/* Mode toggle */}
      <div className="flex w-full gap-1 rounded-xl p-1" style={{ background: 'var(--cb-surface-muted)' }}>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setMode('timer');
          }}
          className={`flex-1 rounded-lg py-1 text-xs font-semibold ${mode === 'timer' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
        >
          Countdown
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setMode('stopwatch');
          }}
          className={`flex-1 rounded-lg py-1 text-xs font-semibold ${mode === 'stopwatch' ? 'cb-btn-solid-accent' : 'opacity-70'}`}
        >
          Stopwatch
        </button>
      </div>

      {/* Ring readout */}
      <div className="relative flex h-32 w-32 items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
          <circle cx="64" cy="64" r={ringR} stroke="currentColor" strokeWidth="8" fill="none" opacity="0.12" />
          <circle
            cx="64"
            cy="64"
            r={ringR}
            stroke={mode === 'timer' && remainingMs === 0 ? '#ef4444' : 'var(--cb-accent)'}
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={ringCirc}
            strokeDashoffset={ringCirc * (1 - pct)}
            className="transition-all duration-100"
          />
        </svg>
        <span className="absolute text-3xl font-bold tabular-nums tracking-tight">{display}</span>
      </div>

      {/* Presets */}
      {mode === 'timer' && (
        <div className="flex w-full justify-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.sec}
              type="button"
              onClick={() => setPreset(p.sec)}
              className={`cb-btn flex-1 rounded-xl border py-1.5 text-xs font-semibold ${
                durationSec === p.sec ? 'cb-btn-active' : ''
              }`}
              style={{ borderColor: 'var(--cb-border)' }}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex w-full items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (mode === 'timer' && remainingMs === 0) setRemainingMs(durationSec * 1000);
            setRunning((r) => !r);
          }}
          className="cb-btn-solid-accent flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            if (mode === 'timer') setRemainingMs(durationSec * 1000);
            else setElapsedMs(0);
          }}
          className="cb-btn flex h-9 w-9 items-center justify-center rounded-xl border"
          style={{ borderColor: 'var(--cb-border)' }}
          title="Reset"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        {mode === 'timer' && (
          <button
            type="button"
            onClick={() => setChimeOn((v) => !v)}
            className={`cb-btn flex h-9 w-9 items-center justify-center rounded-xl border ${
              chimeOn ? 'cb-btn-active' : ''
            }`}
            style={{ borderColor: 'var(--cb-border)' }}
            title={chimeOn ? 'Chime sound on' : 'Chime sound off'}
          >
            {chimeOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};
