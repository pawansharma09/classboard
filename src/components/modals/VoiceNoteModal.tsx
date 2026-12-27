import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, X } from 'lucide-react';
import type { AudioElement } from '../../types/board';
import { createId } from '../../utils/id';

interface VoiceNoteModalProps {
  open: boolean;
  onClose: () => void;
  onPinAudio: (el: AudioElement) => void;
}

const PIN_COLORS = ['#2563eb', '#7c3aed', '#059669', '#e11d48', '#d97706'];

export const VoiceNoteModal: React.FC<VoiceNoteModalProps> = ({ open, onClose, onPinAudio }) => {
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [label, setLabel] = useState('Voice Note');
  const [color, setColor] = useState(PIN_COLORS[0]);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
      stopTracks();
      setRecording(false);
      setAudioUrl(null);
      setElapsedSec(0);
      setError(null);
    }
    return () => stopTracks();
  }, [open]);

  if (!open) return null;

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not available in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => setAudioUrl(String(reader.result));
        reader.readAsDataURL(blob);
        stopTracks();
      };

      rec.start();
      setRecording(true);
      setElapsedSec(0);
      setAudioUrl(null);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= 60) {
            rec.stop();
            setRecording(false);
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError('Microphone access was blocked. Allow microphone permission to record.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const pinToBoard = () => {
    if (!audioUrl) return;
    const now = Date.now();
    onPinAudio({
      id: createId('aud'),
      type: 'audio',
      audioUrl,
      durationSec: Math.max(1, elapsedSec),
      label: label.trim() || 'Voice Note',
      color,
      x: -115,
      y: -26,
      width: 230,
      height: 52,
      rotation: 0,
      opacity: 1,
      createdAt: now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex w-full max-w-sm flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Voice Note Pin</h2>
            <p className="text-xs opacity-65">Record up to 60 seconds and pin it anywhere</p>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-2xl border py-5" style={{ borderColor: 'var(--cb-border)', background: 'var(--cb-surface-muted)' }}>
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 ${
              recording ? 'animate-pulse bg-rose-500' : 'bg-blue-600'
            }`}
            title={recording ? 'Stop recording' : 'Start recording'}
          >
            {recording ? <Square className="h-6 w-6 fill-current" /> : <Mic className="h-7 w-7" />}
          </button>
          <span className="text-sm font-bold tabular-nums">
            {recording ? `Recording… 0:${String(elapsedSec).padStart(2, '0')}` : audioUrl ? `Recorded (0:${String(elapsedSec).padStart(2, '0')})` : 'Tap to record'}
          </span>
          {audioUrl && (
            <div className="flex w-full items-center gap-2 px-4">
              <audio src={audioUrl} controls className="h-9 flex-1" />
              <button
                type="button"
                onClick={() => {
                  setAudioUrl(null);
                  setElapsedSec(0);
                }}
                className="cb-btn flex h-8 w-8 items-center justify-center rounded-lg text-rose-500"
                title="Discard recording"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {error && <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">{error}</div>}

        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Note label (e.g. Hint for Problem 3)"
            className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs font-semibold outline-none"
            style={{ borderColor: 'var(--cb-border-strong)' }}
          />
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold opacity-65">Pill Color:</span>
            {PIN_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full ${color === c ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="cb-btn rounded-xl px-3.5 py-2 text-xs font-semibold">
            Cancel
          </button>
          <button
            type="button"
            disabled={!audioUrl}
            onClick={pinToBoard}
            className="cb-btn-solid-accent rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-45"
          >
            Pin to Board
          </button>
        </div>
      </div>
    </div>
  );
};
