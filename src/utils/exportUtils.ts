import katex from 'katex';
import { jsPDF } from 'jspdf';
import type { BoardDocument, BoardElement, BoardMode, BoardPage, Camera, EquationElement, ThemeMode } from '../types/board';
import { PAGE_DIMENSIONS, THEMES, resolveBoardColor } from '../constants/palette';
import { getCombinedBounds } from '../geometry/bounds';
import { renderScene } from '../canvas/renderer';
import { drawEquationPlaceholder } from '../canvas/shapeRenderer';

/** Downscale uploaded background images smoothly so boards stay fast & auto-save reliably */
export function processBackgroundImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image.'));
    reader.onload = () => {
      const src = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxSide = 1600;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxSide || h > maxSide) {
          const scale = maxSide / Math.max(w, h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/** Attempt crisp KaTeX equation drawing onto an export canvas via inline SVG foreignObject */
async function drawEquationToExportCanvas(
  ctx: CanvasRenderingContext2D,
  el: EquationElement,
  theme: ThemeMode
): Promise<boolean> {
  try {
    const color = resolveBoardColor(el.color, theme);
    const html = katex.renderToString(el.latex, {
      displayMode: true,
      throwOnError: false,
      output: 'mathml',
    });
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(el.width)}" height="${Math.ceil(el.height)}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml"
               style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:${color};font-size:${el.fontSize}px;font-family:Cambria Math,STIX Two Math,Latin Modern Math,Georgia,serif;">
            ${html}
          </div>
        </foreignObject>
      </svg>
    `;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('svg render failed'));
      i.src = url;
    });

    ctx.save();
    ctx.globalAlpha = el.opacity;
    ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
    if (el.rotation) ctx.rotate(el.rotation);
    ctx.drawImage(img, -el.width / 2, -el.height / 2, el.width, el.height);
    ctx.restore();
    return true;
  } catch {
    return false;
  }
}

export async function renderPageToDataUrl(
  page: BoardPage,
  theme: ThemeMode,
  mode: BoardMode,
  opts: { scale?: number; transparent?: boolean; currentCamera?: Camera; viewport?: { w: number; h: number } } = {}
): Promise<string> {
  const scale = opts.scale ?? 2;
  const pageDims = PAGE_DIMENSIONS[mode];

  let outW = 1280;
  let outH = 720;
  let camera: Camera = { x: 0, y: 0, zoom: 1 };

  if (opts.currentCamera && opts.viewport) {
    outW = Math.max(320, opts.viewport.w);
    outH = Math.max(200, opts.viewport.h);
    camera = opts.currentCamera;
  } else if (pageDims) {
    outW = pageDims.width;
    outH = pageDims.height;
    camera = { x: 0, y: 0, zoom: 1 };
  } else {
    const b = getCombinedBounds(page.elements);
    if (b) {
      const pad = 64;
      outW = Math.max(640, Math.min(2800, b.width + pad * 2));
      outH = Math.max(400, Math.min(2200, b.height + pad * 2));
      camera = { x: -(b.x + b.width / 2), y: -(b.y + b.height / 2), zoom: 1 };
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(outW * scale);
  canvas.height = Math.round(outH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create export image.');

  // Pre-render scene without equation placeholders (we draw rich equations right after)
  renderScene({
    ctx,
    width: outW,
    height: outH,
    dpr: scale,
    page: opts.transparent
      ? { ...page, background: { pattern: 'blank', color: 'transparent' } }
      : page,
    camera,
    theme,
    mode: opts.transparent ? 'infinite' : mode,
    previewElement: null,
    editingElementId: null,
    hoverEraseIds: new Set(),
    overlay: {
      selectedIds: new Set(),
      hoveredId: null,
      marquee: null,
      lasso: [],
      snapGuides: [],
      hoveredAnchors: [],
      activeAnchor: null,
      laserPoints: [],
      eraserCursor: null,
      isPresenting: Boolean(pageDims && !opts.currentCamera),
    },
    now: Date.now(),
    showEquationFallback: false,
  });

  if (opts.transparent) {
    // Re-clear background and paint elements only for true transparency
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, outW, outH);
    renderScene({
      ctx,
      width: outW,
      height: outH,
      dpr: scale,
      page: { ...page, background: { pattern: 'blank', color: 'rgba(0,0,0,0)' } },
      camera,
      theme,
      mode: 'infinite',
      previewElement: null,
      editingElementId: null,
      hoverEraseIds: new Set(),
      overlay: {
        selectedIds: new Set(),
        hoveredId: null,
        marquee: null,
        lasso: [],
        snapGuides: [],
        hoveredAnchors: [],
        activeAnchor: null,
        laserPoints: [],
        eraserCursor: null,
        isPresenting: false,
      },
      now: Date.now(),
      showEquationFallback: false,
    });
  }

  // Draw equations onto canvas in world space
  const equations = page.elements.filter((e): e is EquationElement => e.type === 'equation');
  if (equations.length > 0) {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.translate(outW / 2 + camera.x, outH / 2 + camera.y);
    ctx.scale(camera.zoom, camera.zoom);
    for (const eq of equations) {
      const ok = await drawEquationToExportCanvas(ctx, eq, theme);
      if (!ok) {
        drawEquationPlaceholder(ctx, eq, theme, true);
      }
    }
    ctx.restore();
  }

  try {
    return canvas.toDataURL('image/png');
  } catch {
    // Fallback if a browser ever treats foreignObject MathML as tainted
    const safeCanvas = document.createElement('canvas');
    safeCanvas.width = Math.round(outW * scale);
    safeCanvas.height = Math.round(outH * scale);
    const sctx = safeCanvas.getContext('2d')!;
    renderScene({
      ctx: sctx,
      width: outW,
      height: outH,
      dpr: scale,
      page,
      camera,
      theme,
      mode,
      previewElement: null,
      editingElementId: null,
      hoverEraseIds: new Set(),
      overlay: {
        selectedIds: new Set(),
        hoveredId: null,
        marquee: null,
        lasso: [],
        snapGuides: [],
        hoveredAnchors: [],
        activeAnchor: null,
        laserPoints: [],
        eraserCursor: null,
        isPresenting: Boolean(pageDims && !opts.currentCamera),
      },
      now: Date.now(),
      showEquationFallback: true,
    });
    return safeCanvas.toDataURL('image/png');
  }
}

export async function downloadPagePng(
  title: string,
  page: BoardPage,
  theme: ThemeMode,
  mode: BoardMode,
  opts: {
    scale?: number;
    transparent?: boolean;
    currentCamera?: Camera;
    viewport?: { w: number; h: number };
    elements?: BoardElement[];
  } = {}
): Promise<void> {
  const targetPage = opts.elements ? { ...page, elements: opts.elements } : page;
  const targetMode = opts.elements ? 'infinite' : mode;
  const dataUrl = await renderPageToDataUrl(targetPage, theme, targetMode, opts);
  const safeName = `${title}-${page.title}`
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase() || 'classboard-slide';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/** Generate and instantly download a clean multi-page PDF via jsPDF */
export async function downloadBoardPdf(
  doc: BoardDocument,
  theme: ThemeMode,
  opts: { includeGrids?: boolean; includePageNumbers?: boolean; includeNotes?: boolean } = {}
): Promise<void> {
  const includeGrids = opts.includeGrids ?? true;
  const includePageNumbers = opts.includePageNumbers ?? true;
  const includeNotes = opts.includeNotes ?? false;

  const isPortrait = doc.mode === 'a4';
  const pdf = new jsPDF({
    orientation: isPortrait ? 'portrait' : 'landscape',
    unit: 'pt',
    format: isPortrait ? 'a4' : [1280, 720],
  });

  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const palette = THEMES[theme];

  for (let i = 0; i < doc.pages.length; i++) {
    if (i > 0) pdf.addPage();
    const rawPage = doc.pages[i];
    const renderPage: BoardPage = includeGrids
      ? rawPage
      : { ...rawPage, background: { ...rawPage.background, pattern: 'blank' } };

    const imgUrl = await renderPageToDataUrl(renderPage, theme, doc.mode, { scale: 2 });

    pdf.setFillColor(rawPage.background.color || palette.boardBg);
    pdf.rect(0, 0, pw, ph, 'F');

    const imgH = includeNotes && rawPage.notes?.trim() ? ph * 0.8 : ph;
    pdf.addImage(imgUrl, 'PNG', 0, 0, pw, imgH, undefined, 'FAST');

    if (includeNotes && rawPage.notes?.trim()) {
      pdf.setFillColor('#f8fafc');
      pdf.rect(24, ph * 0.82, pw - 48, ph * 0.14, 'F');
      pdf.setTextColor('#334155');
      pdf.setFontSize(12);
      const lines = pdf.splitTextToSize(`Notes: ${rawPage.notes.trim()}`, pw - 76);
      pdf.text(lines.slice(0, 5), 38, ph * 0.85);
    }

    if (includePageNumbers) {
      pdf.setTextColor(theme === 'light' ? '#64748b' : '#cbd5e1');
      pdf.setFontSize(11);
      pdf.text(`${i + 1} / ${doc.pages.length}`, pw - 48, ph - 18);
    }
  }

  const safeName =
    (doc.title || 'ClassBoard Lesson').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() ||
    'classboard-lesson';
  pdf.save(`${safeName}.pdf`);
}

/** Print-ready multi-page PDF generator using clean browser print dialog */
export async function printBoardAsPdf(
  doc: BoardDocument,
  theme: ThemeMode,
  opts: { includeNotes?: boolean } = {}
): Promise<void> {
  const win = window.open('', '_blank');
  if (!win) {
    window.print();
    return;
  }

  const images: string[] = [];
  for (const page of doc.pages) {
    const url = await renderPageToDataUrl(page, theme, doc.mode, { scale: 2 });
    images.push(url);
  }

  const palette = THEMES[theme];
  const isPortrait = doc.mode === 'a4';
  const showNotes = Boolean(opts.includeNotes);

  const html = `<!doctype html>
<html>
<head>
  <title>${escapeHtml(doc.title)}</title>
  <style>
    @page { size: ${isPortrait ? 'A4 portrait' : 'landscape'}; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: ${palette.boardBg}; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
    .slide {
      width: 100vw;
      height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      page-break-after: always;
      break-after: page;
      background: ${palette.boardBg};
      padding: ${showNotes ? '16px' : '0'};
    }
    .slide:last-child { page-break-after: auto; break-after: auto; }
    img { max-width: 100%; max-height: ${showNotes ? '78vh' : '100vh'}; object-fit: contain; display: block; }
    .notes {
      width: 92%;
      margin-top: 12px;
      padding: 12px 16px;
      border-radius: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      font-size: 13px;
      line-height: 1.5;
      white-space: pre-wrap;
    }
    .notes-title { font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin-bottom: 4px; }
  </style>
</head>
<body>
  ${images
    .map((src, i) => {
      const noteText = doc.pages[i]?.notes?.trim();
      return `<div class="slide">
        <img src="${src}" alt="Slide ${i + 1}" />
        ${showNotes && noteText ? `<div class="notes"><div class="notes-title">Teacher Notes — ${escapeHtml(doc.pages[i].title)}</div>${escapeHtml(noteText)}</div>` : ''}
      </div>`;
    })
    .join('')}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] || ch;
  });
}
