import React, { useEffect, useRef, useState } from 'react';
import { Circle, Mic, MicOff, Monitor, Pause, Play, Square, Video, VideoOff, X } from 'lucide-react';

interface LessonRecorderProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const LessonRecorder: React.FC<LessonRecorderProps> = ({ open, onClose, onNotify }) => {
  const [source, setSource] = useState<'board' | 'screen'>('board');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [camRound, setCamRound] = useState(true);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Draggable PiP webcam bubble position
  const [camPos, setCamPos] = useState({ x: Math.max(16, window.innerWidth - 190), y: Math.max(76, window.innerHeight - 250) });
  const camDragRef = useRef<{ mx: number; my: number; x: number; y: number } | null>(null);
  const camVideoRef = useRef<HTMLVideoElement>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamsRef = useRef<MediaStream[]>([]);
  const camStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const composeRafRef = useRef<number | null>(null);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopAllMedia = () => {
    stopTimer();
    if (composeRafRef.current) {
      cancelAnimationFrame(composeRafRef.current);
      composeRafRef.current = null;
    }
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
  };

  const stopCamPreview = () => {
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current = null;
    if (camVideoRef.current) camVideoRef.current.srcObject = null;
  };

  useEffect(() => {
    if (!camOn) {
      stopCamPreview();
      return;
    }
    let active = true;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 320, height: 320 }, audio: false })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = s;
        if (camVideoRef.current) camVideoRef.current.srcObject = s;
      })
      .catch(() => {
        setCamOn(false);
        setError('Camera permission was blocked.');
      });
    return () => {
      active = false;
      stopCamPreview();
    };
  }, [camOn]);

  useEffect(() => () => { stopAllMedia(); stopCamPreview(); }, []);

  const pickMimeType = (): string => {
    const candidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    for (const c of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c;
    }
    return '';
  };

  const startRecording = async () => {
    setError(null);
    if (typeof MediaRecorder === 'undefined') {
      setError('Lesson recording is not supported in this browser.');
      return;
    }
    try {
      const tracks: MediaStreamTrack[] = [];

      if (source === 'screen') {
        const display = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        streamsRef.current.push(display);
        tracks.push(...display.getVideoTracks());
        tracks.push(...display.getAudioTracks());
        display.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (recorderRef.current?.state !== 'inactive') stopRecording();
        });
      } else {
        const boardCanvas = document.querySelector('canvas') as HTMLCanvasElement | null;
        if (!boardCanvas) {
          setError('Could not locate the whiteboard surface.');
          return;
        }
        const comp = document.createElement('canvas');
        comp.width = Math.max(640, boardCanvas.width);
        comp.height = Math.max(360, boardCanvas.height);
        const ctx = comp.getContext('2d');
        const paintLoop = () => {
          if (ctx) {
            ctx.drawImage(boardCanvas, 0, 0, comp.width, comp.height);
            // Composite optional PiP webcam right into the corner of the recorded video
            if (camVideoRef.current && camVideoRef.current.readyState >= 2) {
              const size = Math.min(comp.width, comp.height) * 0.18;
              const pad = 24;
              const cx = comp.width - size - pad;
              const cy = comp.height - size - pad;
              ctx.save();
              ctx.beginPath();
              if (camRound) {
                ctx.arc(cx + size / 2, cy + size / 2, size / 2, 0, Math.PI * 2);
              } else {
                ctx.roundRect(cx, cy, size, size, 18);
              }
              ctx.clip();
              ctx.drawImage(camVideoRef.current, cx, cy, size, size);
              ctx.restore();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 4;
              ctx.beginPath();
              if (camRound) ctx.arc(cx + size / 2, cy + size / 2, size / 2, 0, Math.PI * 2);
              else ctx.roundRect(cx, cy, size, size, 18);
              ctx.stroke();
            }
          }
          composeRafRef.current = requestAnimationFrame(paintLoop);
        };
        paintLoop();
        const canvasStream = comp.captureStream(30);
        streamsRef.current.push(canvasStream);
        tracks.push(...canvasStream.getVideoTracks());
      }

      if (micOn) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsRef.current.push(micStream);
          tracks.push(...micStream.getAudioTracks());
        } catch {
          onNotify('Recording without microphone');
        }
      }

      const combined = new MediaStream(tracks);
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(combined, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `classboard-lesson-${new Date().toISOString().slice(0, 10)}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        stopAllMedia();
        setRecording(false);
        setPaused(false);
        setElapsedSec(0);
        onNotify('Lesson video saved to downloads');
      };

      recorder.start(500);
      setRecording(true);
      setPaused(false);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      setError('Recording was canceled or blocked by browser permissions.');
      stopAllMedia();
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      stopTimer();
      setPaused(true);
    } else if (rec.state === 'paused') {
      rec.resume();
      setPaused(false);
      timerRef.current = window.setInterval(() => setElapsedSec((p) => p + 1), 1000);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const fmt = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`;

  return (
    <>
      {/* Optional draggable Picture-in-Picture webcam bubble */}
      {camOn && (
        <div
          className="cb-print-hide fixed z-40 cursor-move overflow-hidden border-4 border-white shadow-2xl"
          style={{
            left: `${camPos.x}px`,
            top: `${camPos.y}px`,
            width: '148px',
            height: '148px',
            borderRadius: camRound ? '9999px' : '22px',
          }}
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            camDragRef.current = { mx: e.clientX, my: e.clientY, x: camPos.x, y: camPos.y };
          }}
          onPointerMove={(e) => {
            if (!camDragRef.current) return;
            setCamPos({
              x: Math.max(8, Math.min(window.innerWidth - 156, camDragRef.current.x + (e.clientX - camDragRef.current.mx))),
              y: Math.max(58, Math.min(window.innerHeight - 156, camDragRef.current.y + (e.clientY - camDragRef.current.my))),
            });
          }}
          onPointerUp={() => { camDragRef.current = null; }}
        >
          <video ref={camVideoRef} autoPlay muted playsInline className="h-full w-full scale-x-[-1] object-cover" />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCamRound((r) => !r);
            }}
            className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white"
            title="Switch circle / rounded square"
          >
            {camRound ? '□' : '○'}
          </button>
        </div>
      )}

      {/* Active Recording Minimal Floating Pill */}
      {recording && (
        <div className="cb-print-hide cb-panel cb-animate-pop fixed inset-x-0 top-[62px] z-40 mx-auto flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 shadow-xl">
          <span className={`h-2.5 w-2.5 rounded-full bg-rose-500 ${paused ? 'opacity-40' : 'animate-pulse'}`} />
          <span className="text-xs font-bold tabular-nums">{fmt}</span>
          <button
            type="button"
            onClick={togglePause}
            className="cb-btn flex h-7 w-7 items-center justify-center rounded-full"
            title={paused ? 'Resume recording' : 'Pause recording'}
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={stopRecording}
            className="flex h-7 items-center gap-1 rounded-full bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-500"
          >
            <Square className="h-3 w-3 fill-current" />
            Stop &amp; Save
          </button>
        </div>
      )}

      {/* Pre-Recording Setup Modal */}
      {open && !recording && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <div className="cb-panel cb-animate-pop flex w-full max-w-sm flex-col gap-4 rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Record Lesson</h2>
                <p className="text-xs opacity-65">Saves directly to your computer as a video</p>
              </div>
              <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSource('board')}
                className={`cb-btn flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold ${
                  source === 'board' ? 'cb-btn-active' : ''
                }`}
                style={{ borderColor: source === 'board' ? 'var(--cb-accent)' : 'var(--cb-border)' }}
              >
                <Circle className="h-5 w-5" />
                Board Only
              </button>
              <button
                type="button"
                onClick={() => setSource('screen')}
                className={`cb-btn flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-semibold ${
                  source === 'screen' ? 'cb-btn-active' : ''
                }`}
                style={{ borderColor: source === 'screen' ? 'var(--cb-accent)' : 'var(--cb-border)' }}
              >
                <Monitor className="h-5 w-5" />
                Full Screen / Tab
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMicOn((v) => !v)}
                className={`cb-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  micOn ? 'cb-btn-active' : 'opacity-65'
                }`}
                style={{ borderColor: 'var(--cb-border)' }}
              >
                {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                Mic {micOn ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => setCamOn((v) => !v)}
                className={`cb-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                  camOn ? 'cb-btn-active' : 'opacity-65'
                }`}
                style={{ borderColor: 'var(--cb-border)' }}
              >
                {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                Camera {camOn ? 'On' : 'Off'}
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                startRecording();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white shadow hover:bg-rose-500"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              Start Recording
            </button>
          </div>
        </div>
      )}
    </>
  );
};
