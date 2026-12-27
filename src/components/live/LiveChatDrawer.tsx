import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import type { LiveChatMessage } from '../../live/types';

interface LiveChatDrawerProps {
  open: boolean;
  messages: LiveChatMessage[];
  myPeerId: string;
  onSend: (text: string) => void;
  onClose: () => void;
}

export const LiveChatDrawer: React.FC<LiveChatDrawerProps> = ({
  open,
  messages,
  myPeerId,
  onSend,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  if (!open) return null;

  const submit = () => {
    if (!draft.trim()) return;
    onSend(draft);
    setDraft('');
  };

  return (
    <aside className="cb-print-hide cb-panel cb-animate-pop fixed bottom-16 right-3 top-[62px] z-30 flex w-[284px] flex-col overflow-hidden rounded-3xl">
      <div className="flex items-center justify-between border-b px-4 py-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <span className="text-xs font-bold">Class Chat &amp; Q&amp;A</span>
        <button type="button" onClick={onClose} className="cb-btn flex h-7 w-7 items-center justify-center rounded-xl">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="cb-scroll flex flex-1 flex-col gap-2 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <div className="my-auto text-center text-xs opacity-50">
            Questions and messages from the class appear here.
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === myPeerId;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="mb-0.5 px-1 text-[10px] font-semibold opacity-60">{m.senderName}</span>
                <div
                  className="max-w-[88%] rounded-2xl px-3 py-1.5 text-xs leading-snug"
                  style={{
                    background: mine ? 'var(--cb-accent)' : 'var(--cb-surface-muted)',
                    color: mine ? 'var(--cb-accent-text)' : 'var(--cb-text)',
                  }}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-1.5 border-t p-2.5" style={{ borderColor: 'var(--cb-border)' }}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask a question…"
          className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-1.5 text-xs outline-none"
          style={{ borderColor: 'var(--cb-border-strong)' }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
        />
        <button
          type="button"
          onClick={submit}
          className="cb-btn-solid-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          title="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
};
