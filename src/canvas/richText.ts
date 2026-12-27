import type { FontFamily, TextAlign, TextBlock, TextSpan } from '../types/board';
import { FONT_STACKS } from '../constants/palette';

interface InlineStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
}

/**
 * Convert plain text or safe inline HTML (from contentEditable) into structured blocks.
 * Uses pure DOMParser when available and falls back to plain-text splitting in non-DOM tests.
 */
export function parseRichTextHtml(html: string): TextBlock[] {
  if (!html || !html.trim()) return [{ spans: [{ text: '' }], listType: 'none' }];

  // Plain-text shortcut when there are no tags or entities
  if (!html.includes('<') && !html.includes('&')) {
    return html.split(/\r?\n/).map((line) => ({
      spans: [{ text: line }],
      listType: 'none',
    }));
  }

  if (typeof DOMParser === 'undefined') {
    const stripped = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li)>/gi, '\n')
      .replace(/<[^>]+>/g, '');
    return stripped.split(/\r?\n/).map((line) => ({
      spans: [{ text: line }],
      listType: 'none',
    }));
  }

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstChild as HTMLElement | null;
  if (!root) return [{ spans: [{ text: '' }], listType: 'none' }];

  const blocks: TextBlock[] = [];
  let current: TextBlock = { spans: [], listType: 'none' };

  const pushCurrent = (force = false) => {
    const hasContent = current.spans.some((s) => s.text.length > 0);
    if (hasContent || force || current.listType !== 'none') {
      blocks.push(current);
    }
    current = { spans: [], listType: 'none' };
  };

  const pushSpan = (text: string, style: InlineStyle) => {
    if (!text) return;
    const prev = current.spans[current.spans.length - 1];
    if (
      prev &&
      Boolean(prev.bold) === Boolean(style.bold) &&
      Boolean(prev.italic) === Boolean(style.italic) &&
      Boolean(prev.underline) === Boolean(style.underline) &&
      Boolean(prev.strikethrough) === Boolean(style.strikethrough) &&
      (prev.color || '') === (style.color || '')
    ) {
      prev.text += text;
    } else {
      current.spans.push({
        text,
        bold: style.bold,
        italic: style.italic,
        underline: style.underline,
        strikethrough: style.strikethrough,
        color: style.color,
      });
    }
  };

  const walk = (node: Node, style: InlineStyle) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = (node.textContent || '').replace(/\u00a0/g, ' ');
      const parts = value.split(/\r?\n/);
      parts.forEach((part, idx) => {
        if (idx > 0) pushCurrent(true);
        pushSpan(part, style);
      });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'br') {
      pushCurrent(true);
      return;
    }

    const nextStyle: InlineStyle = { ...style };
    if (tag === 'b' || tag === 'strong') nextStyle.bold = true;
    if (tag === 'i' || tag === 'em') nextStyle.italic = true;
    if (tag === 'u') nextStyle.underline = true;
    if (tag === 's' || tag === 'strike' || tag === 'del') nextStyle.strikethrough = true;

    const inlineColor = el.style?.color || el.getAttribute('color');
    if (inlineColor) nextStyle.color = inlineColor;
    const fw = el.style?.fontWeight;
    if (fw === 'bold' || Number(fw) >= 600) nextStyle.bold = true;
    if (el.style?.fontStyle === 'italic') nextStyle.italic = true;
    const td = el.style?.textDecoration || el.style?.textDecorationLine;
    if (td?.includes('underline')) nextStyle.underline = true;
    if (td?.includes('line-through')) nextStyle.strikethrough = true;

    if (tag === 'ul' || tag === 'ol') {
      if (current.spans.length > 0) pushCurrent(false);
      let idx = 1;
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).tagName.toLowerCase() === 'li') {
          current = {
            spans: [],
            listType: tag === 'ol' ? 'number' : 'bullet',
            listIndex: idx++,
          };
          for (const liChild of Array.from(child.childNodes)) {
            walk(liChild, nextStyle);
          }
          pushCurrent(true);
        } else {
          walk(child, nextStyle);
        }
      }
      return;
    }

    if (tag === 'p' || tag === 'div' || tag === 'li') {
      if (current.spans.length > 0) pushCurrent(false);
      for (const child of Array.from(el.childNodes)) {
        walk(child, nextStyle);
      }
      pushCurrent(true);
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child, nextStyle);
    }
  };

  for (const child of Array.from(root.childNodes)) {
    walk(child, {});
  }
  if (current.spans.length > 0) pushCurrent(false);
  return blocks.length > 0 ? blocks : [{ spans: [{ text: '' }], listType: 'none' }];
}

export function richTextToPlainText(html: string): string {
  return parseRichTextHtml(html)
    .map((b) => b.spans.map((s) => s.text).join(''))
    .join('\n');
}

interface PositionedSegment {
  text: string;
  x: number;
  width: number;
  font: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  color: string;
}

export interface LayoutLine {
  segments: PositionedSegment[];
  totalWidth: number;
  prefix?: string;
  prefixWidth: number;
  blockIndex: number;
}

function buildFontString(
  fontSize: number,
  fontFamily: FontFamily,
  bold?: boolean,
  italic?: boolean
): string {
  const style = italic ? 'italic' : 'normal';
  const weight = bold ? '700' : fontFamily === 'hand' ? '600' : '400';
  return `${style} ${weight} ${fontSize}px ${FONT_STACKS[fontFamily]}`;
}

interface StyledToken {
  text: string;
  isSpace: boolean;
  style: TextSpan;
}

function tokenizeBlock(block: TextBlock): StyledToken[] {
  const tokens: StyledToken[] = [];
  for (const span of block.spans) {
    if (!span.text) continue;
    const parts = span.text.match(/(\s+|\S+)/g) || [];
    for (const part of parts) {
      tokens.push({
        text: part,
        isSpace: /^\s+$/.test(part),
        style: span,
      });
    }
  }
  return tokens;
}

export function layoutRichText(
  ctx: CanvasRenderingContext2D,
  blocks: TextBlock[],
  maxWidth: number,
  fontSize: number,
  fontFamily: FontFamily,
  baseColor: string,
  baseBold = false,
  baseItalic = false,
  baseUnderline = false,
  baseStrike = false
): LayoutLine[] {
  const lines: LayoutLine[] = [];
  const safeMaxWidth = Math.max(maxWidth, 16);

  blocks.forEach((block, blockIndex) => {
    let prefix = '';
    if (block.listType === 'bullet') prefix = '• ';
    else if (block.listType === 'number') prefix = `${block.listIndex || 1}. `;

    const prefixFont = buildFontString(fontSize, fontFamily, baseBold, baseItalic);
    ctx.font = prefixFont;
    const prefixWidth = prefix ? ctx.measureText(prefix).width + 4 : 0;
    const availWidth = Math.max(safeMaxWidth - prefixWidth, 16);

    const tokens = tokenizeBlock(block);
    if (tokens.length === 0) {
      lines.push({
        segments: [],
        totalWidth: prefixWidth,
        prefix: prefix || undefined,
        prefixWidth,
        blockIndex,
      });
      return;
    }

    let currentSegments: PositionedSegment[] = [];
    let currentWidth = 0;
    let isFirstLineOfBlock = true;

    const flushLine = () => {
      // Trim trailing whitespace width for crisp alignment
      while (currentSegments.length > 0 && /^\s+$/.test(currentSegments[currentSegments.length - 1].text)) {
        const removed = currentSegments.pop()!;
        currentWidth -= removed.width;
      }
      lines.push({
        segments: currentSegments,
        totalWidth: currentWidth + (isFirstLineOfBlock ? prefixWidth : 0),
        prefix: isFirstLineOfBlock && prefix ? prefix : undefined,
        prefixWidth: isFirstLineOfBlock ? prefixWidth : 0,
        blockIndex,
      });
      currentSegments = [];
      currentWidth = 0;
      isFirstLineOfBlock = false;
    };

    const appendPiece = (text: string, width: number, font: string, style: TextSpan) => {
      currentSegments.push({
        text,
        x: currentWidth,
        width,
        font,
        bold: Boolean(style.bold || baseBold),
        italic: Boolean(style.italic || baseItalic),
        underline: Boolean(style.underline || baseUnderline),
        strikethrough: Boolean(style.strikethrough || baseStrike),
        color: style.color || baseColor,
      });
      currentWidth += width;
    };

    for (const token of tokens) {
      const font = buildFontString(
        fontSize,
        fontFamily,
        Boolean(token.style.bold || baseBold),
        Boolean(token.style.italic || baseItalic)
      );
      ctx.font = font;
      const w = ctx.measureText(token.text).width;

      if (token.isSpace && currentWidth === 0) continue;

      if (currentWidth + w <= availWidth || (currentWidth === 0 && w <= availWidth)) {
        appendPiece(token.text, w, font, token.style);
      } else if (!token.isSpace && w > availWidth) {
        // Hard-break a single long word gracefully
        if (currentWidth > 0) flushLine();
        let chunk = '';
        let chunkW = 0;
        for (const ch of token.text) {
          const cw = ctx.measureText(ch).width;
          if (chunkW + cw > availWidth && chunk.length > 0) {
            appendPiece(chunk, chunkW, font, token.style);
            flushLine();
            chunk = ch;
            chunkW = cw;
          } else {
            chunk += ch;
            chunkW += cw;
          }
        }
        if (chunk.length > 0) appendPiece(chunk, chunkW, font, token.style);
      } else {
        flushLine();
        if (!token.isSpace) appendPiece(token.text, w, font, token.style);
      }
    }

    flushLine();
  });

  return lines;
}

export function drawRichText(
  ctx: CanvasRenderingContext2D,
  html: string,
  opts: {
    x: number;
    y: number;
    width: number;
    height?: number;
    fontSize: number;
    fontFamily: FontFamily;
    color: string;
    align: TextAlign;
    verticalAlign?: 'top' | 'middle';
    lineHeight?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
    clip?: boolean;
  }
): { totalHeight: number; lineCount: number } {
  const blocks = parseRichTextHtml(html);
  const lineHeightFactor = opts.lineHeight ?? (opts.fontFamily === 'hand' ? 1.22 : 1.38);
  const lineH = opts.fontSize * lineHeightFactor;
  const lines = layoutRichText(
    ctx,
    blocks,
    opts.width,
    opts.fontSize,
    opts.fontFamily,
    opts.color,
    opts.bold,
    opts.italic,
    opts.underline,
    opts.strikethrough
  );
  const totalHeight = lines.length * lineH;

  let startY = opts.y;
  if (opts.verticalAlign === 'middle' && opts.height !== undefined) {
    startY = opts.y + (opts.height - totalHeight) / 2;
  }

  ctx.save();
  if (opts.clip && opts.height !== undefined) {
    ctx.beginPath();
    ctx.rect(opts.x - 2, opts.y - 2, opts.width + 4, opts.height + 4);
    ctx.clip();
  }

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  lines.forEach((line, idx) => {
    const lineCenterY = startY + idx * lineH + lineH / 2;
    let baseX = opts.x;
    if (opts.align === 'center') {
      baseX = opts.x + (opts.width - line.totalWidth) / 2;
    } else if (opts.align === 'right') {
      baseX = opts.x + (opts.width - line.totalWidth);
    }

    if (line.prefix) {
      ctx.font = buildFontString(opts.fontSize, opts.fontFamily, opts.bold, opts.italic);
      ctx.fillStyle = opts.color;
      ctx.fillText(line.prefix, baseX, lineCenterY);
    }

    const segOriginX = baseX + line.prefixWidth;
    for (const seg of line.segments) {
      ctx.font = seg.font;
      ctx.fillStyle = seg.color;
      ctx.fillText(seg.text, segOriginX + seg.x, lineCenterY);

      if (seg.underline || seg.strikethrough) {
        const strokeThickness = Math.max(1, opts.fontSize * 0.065);
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = strokeThickness;
        if (seg.underline) {
          const uy = lineCenterY + opts.fontSize * 0.36;
          ctx.beginPath();
          ctx.moveTo(segOriginX + seg.x, uy);
          ctx.lineTo(segOriginX + seg.x + seg.width, uy);
          ctx.stroke();
        }
        if (seg.strikethrough) {
          const sy = lineCenterY + opts.fontSize * 0.02;
          ctx.beginPath();
          ctx.moveTo(segOriginX + seg.x, sy);
          ctx.lineTo(segOriginX + seg.x + seg.width, sy);
          ctx.stroke();
        }
      }
    }
  });

  ctx.restore();
  return { totalHeight, lineCount: lines.length };
}

/** Auto-scale font size so sticky notes always feel balanced and legible */
export function computeAutoFitFontSize(
  ctx: CanvasRenderingContext2D,
  html: string,
  width: number,
  height: number,
  fontFamily: FontFamily
): number {
  const blocks = parseRichTextHtml(html);
  const plainLen = blocks.reduce((acc, b) => acc + b.spans.reduce((a, s) => a + s.text.length, 0), 0);
  const minSize = 11;
  const maxSize = Math.min(34, Math.max(18, Math.floor(Math.min(width, height) * 0.16)));
  if (plainLen === 0) return Math.min(22, maxSize);

  const lineHFactor = fontFamily === 'hand' ? 1.2 : 1.32;
  for (let size = maxSize; size >= minSize; size -= 1) {
    const lines = layoutRichText(ctx, blocks, width, size, fontFamily, '#000');
    const neededH = lines.length * size * lineHFactor;
    if (neededH <= height) return size;
  }
  return minSize;
}

export function measureRichTextHeight(
  ctx: CanvasRenderingContext2D,
  html: string,
  width: number,
  fontSize: number,
  fontFamily: FontFamily,
  bold = false,
  italic = false
): number {
  const blocks = parseRichTextHtml(html);
  const lines = layoutRichText(ctx, blocks, width, fontSize, fontFamily, '#000', bold, italic);
  const lineHFactor = fontFamily === 'hand' ? 1.22 : 1.38;
  return Math.max(fontSize * lineHFactor, lines.length * fontSize * lineHFactor);
}
