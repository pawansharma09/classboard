import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function renderPdfPages(
  file: File,
  opts: { scale?: number; maxPages?: number; onProgress?: (done: number, total: number) => void } = {}
): Promise<RenderedPdfPage[]> {
  const scale = opts.scale ?? 1.5;
  const maxPages = opts.maxPages ?? 30;
  const buffer = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
  const total = Math.min(doc.numPages, maxPages);
  const pages: RenderedPdfPage[] = [];

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    // Keep image size reasonable for silky-smooth rendering & local storage
    const maxDim = 1600;
    const fitScale =
      viewport.width > maxDim || viewport.height > maxDim
        ? maxDim / Math.max(viewport.width, viewport.height)
        : 1;
    const finalVp = page.getViewport({ scale: scale * fitScale });

    canvas.width = Math.round(finalVp.width);
    canvas.height = Math.round(finalVp.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: finalVp }).promise;

    pages.push({
      pageNumber: pageNum,
      dataUrl: canvas.toDataURL('image/jpeg', 0.86),
      width: canvas.width,
      height: canvas.height,
    });
    opts.onProgress?.(pageNum, total);
  }

  return pages;
}
