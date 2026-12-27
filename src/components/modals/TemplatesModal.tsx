import React, { useMemo, useState } from 'react';
import { LayoutTemplate, X } from 'lucide-react';
import {
  BOARD_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type BoardTemplate,
  type TemplateCategory,
} from '../../data/templates';

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  onApplyTemplate: (template: BoardTemplate, createNewPage: boolean) => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  open,
  onClose,
  onApplyTemplate,
}) => {
  const [category, setCategory] = useState<TemplateCategory>('All');
  const [addOnNewSlide, setAddOnNewSlide] = useState(true);

  const filtered = useMemo(() => {
    if (category === 'All') return BOARD_TEMPLATES;
    return BOARD_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cb-panel cb-animate-pop flex max-h-[86vh] w-full max-w-4xl flex-col gap-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Classroom Templates</h2>
              <p className="text-xs opacity-65">Ready-made lesson plans, organizers &amp; math sheets — every item stays editable</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="cb-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category filter + destination toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {TEMPLATE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`cb-btn rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  category === c ? 'cb-btn-active' : ''
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl p-1" style={{ background: 'var(--cb-surface-muted)' }}>
            <button
              type="button"
              onClick={() => setAddOnNewSlide(true)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                addOnNewSlide ? 'cb-btn-solid-accent' : 'opacity-70'
              }`}
            >
              New Slide
            </button>
            <button
              type="button"
              onClick={() => setAddOnNewSlide(false)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                !addOnNewSlide ? 'cb-btn-solid-accent' : 'opacity-70'
              }`}
            >
              Current Slide
            </button>
          </div>
        </div>

        {/* Template cards */}
        <div className="cb-scroll grid min-h-0 flex-1 auto-rows-max content-start gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                onApplyTemplate(tpl, addOnNewSlide);
                onClose();
              }}
              className="cb-btn group flex shrink-0 flex-col overflow-hidden rounded-2xl border text-left transition hover:scale-[1.015]"
              style={{ borderColor: 'var(--cb-border)' }}
            >
              {/* Crisp miniature layout preview */}
              <div
                className="relative flex h-28 w-full items-center justify-center p-3"
                style={{ background: `${tpl.accent}12` }}
              >
                <TemplatePreviewBadge id={tpl.id} accent={tpl.accent} />
                <span
                  className="absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: tpl.accent }}
                >
                  {tpl.category}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 p-3">
                <span className="text-sm font-bold">{tpl.name}</span>
                <span className="text-xs opacity-65">{tpl.description}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const TemplatePreviewBadge: React.FC<{ id: string; accent: string }> = ({ id, accent }) => {
  return (
    <svg viewBox="0 0 180 96" className="h-full w-full max-w-[190px] drop-shadow-sm">
      <rect x="2" y="2" width="176" height="92" rx="8" fill="#ffffff" stroke={accent} strokeOpacity="0.35" strokeWidth="1.5" />
      {id === 'lesson-plan' && (
        <>
          <rect x="12" y="12" width="74" height="24" rx="4" fill="#dbeafe" />
          <rect x="94" y="12" width="74" height="24" rx="4" fill="#dcfce7" />
          <rect x="12" y="42" width="156" height="22" rx="4" fill="#f3e8ff" />
          <rect x="12" y="70" width="74" height="16" rx="4" fill="#ffedd5" />
          <rect x="94" y="70" width="74" height="16" rx="4" fill="#e2e8f0" />
        </>
      )}
      {id === 'cornell-notes' && (
        <>
          <rect x="12" y="10" width="156" height="16" rx="3" fill="#e0f2fe" />
          <rect x="12" y="30" width="44" height="38" rx="3" fill="#f1f5f9" />
          <rect x="60" y="30" width="108" height="38" rx="3" fill="#f8fafc" stroke="#bae6fd" />
          <rect x="12" y="72" width="156" height="16" rx="3" fill="#e0f2fe" />
        </>
      )}
      {id === 'mind-map' && (
        <>
          <line x1="90" y1="48" x2="40" y2="24" stroke="#2563eb" strokeWidth="2" />
          <line x1="90" y1="48" x2="140" y2="24" stroke="#16a34a" strokeWidth="2" />
          <line x1="90" y1="48" x2="40" y2="72" stroke="#ea580c" strokeWidth="2" />
          <line x1="90" y1="48" x2="140" y2="72" stroke="#db2777" strokeWidth="2" />
          <ellipse cx="90" cy="48" rx="22" ry="14" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2" />
          <rect x="18" y="16" width="38" height="16" rx="5" fill="#dbeafe" />
          <rect x="124" y="16" width="38" height="16" rx="5" fill="#dcfce7" />
          <rect x="18" y="64" width="38" height="16" rx="5" fill="#ffedd5" />
          <rect x="124" y="64" width="38" height="16" rx="5" fill="#fce7f3" />
        </>
      )}
      {id === 'flowchart-starter' && (
        <>
          <rect x="12" y="38" width="32" height="18" rx="5" fill="#e0f2fe" stroke="#0284c7" />
          <rect x="54" y="38" width="32" height="18" rx="2" fill="#f1f5f9" stroke="#334155" />
          <polygon points="108,30 124,47 108,64 92,47" fill="#fef9c3" stroke="#ca8a04" />
          <rect x="136" y="18" width="32" height="16" rx="4" fill="#dcfce7" />
          <rect x="136" y="62" width="32" height="16" rx="4" fill="#fee2e2" />
        </>
      )}
      {id === 'venn-2' && (
        <>
          <circle cx="72" cy="48" r="30" fill="#3b82f6" fillOpacity="0.22" stroke="#2563eb" strokeWidth="2" />
          <circle cx="108" cy="48" r="30" fill="#22c55e" fillOpacity="0.22" stroke="#16a34a" strokeWidth="2" />
        </>
      )}
      {id === 'venn-3' && (
        <>
          <circle cx="90" cy="36" r="22" fill="#3b82f6" fillOpacity="0.22" stroke="#2563eb" strokeWidth="2" />
          <circle cx="74" cy="60" r="22" fill="#f97316" fillOpacity="0.22" stroke="#ea580c" strokeWidth="2" />
          <circle cx="106" cy="60" r="22" fill="#22c55e" fillOpacity="0.22" stroke="#16a34a" strokeWidth="2" />
        </>
      )}
      {id === 't-chart' && (
        <>
          <rect x="14" y="16" width="72" height="16" rx="4" fill="#dcfce7" />
          <rect x="94" y="16" width="72" height="16" rx="4" fill="#fee2e2" />
          <line x1="90" y1="36" x2="90" y2="82" stroke="#94a3b8" strokeWidth="2" />
        </>
      )}
      {id === 'kwl-chart' && (
        <>
          <rect x="12" y="16" width="48" height="68" rx="4" fill="#dbeafe" fillOpacity="0.55" />
          <rect x="66" y="16" width="48" height="68" rx="4" fill="#fef9c3" fillOpacity="0.7" />
          <rect x="120" y="16" width="48" height="68" rx="4" fill="#dcfce7" fillOpacity="0.6" />
        </>
      )}
      {id === 'kanban-board' && (
        <>
          <rect x="12" y="14" width="48" height="70" rx="5" fill="#f1f5f9" />
          <rect x="66" y="14" width="48" height="70" rx="5" fill="#dbeafe" fillOpacity="0.55" />
          <rect x="120" y="14" width="48" height="70" rx="5" fill="#dcfce7" fillOpacity="0.55" />
          <rect x="18" y="26" width="36" height="16" rx="3" fill="#fef08a" />
          <rect x="72" y="26" width="36" height="16" rx="3" fill="#bae6fd" />
          <rect x="126" y="26" width="36" height="16" rx="3" fill="#bbf7d0" />
        </>
      )}
      {id === 'timeline' && (
        <>
          <line x1="16" y1="48" x2="164" y2="48" stroke="#0284c7" strokeWidth="3" />
          <rect x="20" y="18" width="30" height="18" rx="4" fill="#e0f2fe" />
          <rect x="64" y="60" width="30" height="18" rx="4" fill="#f3e8ff" />
          <rect x="108" y="18" width="30" height="18" rx="4" fill="#dcfce7" />
          <circle cx="35" cy="48" r="4" fill="#0284c7" />
          <circle cx="79" cy="48" r="4" fill="#7c3aed" />
          <circle cx="123" cy="48" r="4" fill="#16a34a" />
        </>
      )}
      {id === 'swot-matrix' && (
        <>
          <rect x="14" y="14" width="72" height="32" rx="4" fill="#dcfce7" />
          <rect x="94" y="14" width="72" height="32" rx="4" fill="#fee2e2" />
          <rect x="14" y="52" width="72" height="32" rx="4" fill="#dbeafe" />
          <rect x="94" y="52" width="72" height="32" rx="4" fill="#ffedd5" />
        </>
      )}
      {id === 'unit-circle' && (
        <>
          <line x1="20" y1="48" x2="160" y2="48" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="90" y1="10" x2="90" y2="86" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="90" cy="48" r="28" fill="#dbeafe" fillOpacity="0.4" stroke="#2563eb" strokeWidth="2" />
          <line x1="90" y1="48" x2="110" y2="28" stroke="#dc2626" strokeWidth="2" />
        </>
      )}
      {id === 'exam-walkthrough' && (
        <>
          <rect x="12" y="10" width="156" height="16" rx="4" fill="#e2e8f0" />
          <rect x="12" y="30" width="52" height="20" rx="4" fill="#dbeafe" />
          <rect x="12" y="54" width="52" height="16" rx="4" fill="#f3e8ff" />
          <rect x="70" y="30" width="98" height="40" rx="4" fill="#e0f2fe" />
          <rect x="12" y="74" width="156" height="14" rx="4" fill="#dcfce7" />
        </>
      )}
    </svg>
  );
};
