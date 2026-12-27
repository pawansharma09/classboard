import type {
  ArrowHeadType,
  ConnectorElement,
  EquationElement,
  ShapeElement,
  StickyElement,
  TextElement,
  ThemeMode,
} from '../types/board';
import { getStickyInk, resolveBoardColor } from '../constants/palette';
import { getConnectorCurveControl, getConnectorElbowPoints } from '../geometry/bounds';
import { getLineDash } from './strokeRenderer';
import { computeAutoFitFontSize, drawRichText } from './richText';

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function traceShapePath(ctx: CanvasRenderingContext2D, el: ShapeElement): void {
  const w = Math.max(el.width, 1);
  const h = Math.max(el.height, 1);
  const cx = w / 2;
  const cy = h / 2;

  switch (el.shapeKind) {
    case 'rect':
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      break;
    case 'roundRect':
      traceRoundedRect(ctx, 0, 0, w, h, Math.min(22, Math.min(w, h) * 0.2));
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(w, cy);
      ctx.lineTo(cx, h);
      ctx.lineTo(0, cy);
      ctx.closePath();
      break;
    case 'hexagon': {
      const inset = w * 0.22;
      ctx.beginPath();
      ctx.moveTo(inset, 0);
      ctx.lineTo(w - inset, 0);
      ctx.lineTo(w, cy);
      ctx.lineTo(w - inset, h);
      ctx.lineTo(inset, h);
      ctx.lineTo(0, cy);
      ctx.closePath();
      break;
    }
    case 'star': {
      const outerRx = w / 2;
      const outerRy = h / 2;
      const innerRx = outerRx * 0.42;
      const innerRy = outerRy * 0.42;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const rx = i % 2 === 0 ? outerRx : innerRx;
        const ry = i % 2 === 0 ? outerRy : innerRy;
        const px = cx + Math.cos(angle) * rx;
        const py = cy + Math.sin(angle) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'callout': {
      const bodyH = h * 0.78;
      const r = Math.min(16, Math.min(w, bodyH) * 0.24);
      const tailX = w * 0.24;
      const tailW = Math.min(26, w * 0.2);
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(w - r, 0);
      ctx.quadraticCurveTo(w, 0, w, r);
      ctx.lineTo(w, bodyH - r);
      ctx.quadraticCurveTo(w, bodyH, w - r, bodyH);
      ctx.lineTo(tailX + tailW, bodyH);
      ctx.lineTo(tailX - tailW * 0.15, h);
      ctx.lineTo(tailX, bodyH);
      ctx.lineTo(r, bodyH);
      ctx.quadraticCurveTo(0, bodyH, 0, bodyH - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      break;
    }
  }
}

export function drawShapeElement(
  ctx: CanvasRenderingContext2D,
  el: ShapeElement,
  theme: ThemeMode,
  hideText = false
): void {
  const strokeColor = resolveBoardColor(el.strokeColor, theme);
  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  if (el.flipX || el.flipY) ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  ctx.translate(-el.width / 2, -el.height / 2);

  traceShapePath(ctx, el);
  if (el.fillColor && el.fillColor !== 'transparent') {
    ctx.fillStyle = el.fillColor;
    ctx.fill();
  }
  if (el.strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(getLineDash(el.lineStyle, el.strokeWidth));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Optional centered shape text label (drawn upright even if flipped)
  if (!hideText && el.textHtml && el.textHtml.trim()) {
    ctx.save();
    if (el.flipX || el.flipY) {
      ctx.translate(el.width / 2, el.height / 2);
      ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
      ctx.translate(-el.width / 2, -el.height / 2);
    }
    const padX = Math.max(10, el.width * 0.12);
    const padY = Math.max(8, el.height * 0.12);
    const usableH = el.shapeKind === 'callout' ? el.height * 0.78 - padY * 1.4 : el.height - padY * 2;
    const textInk =
      el.fillColor && el.fillColor !== 'transparent'
        ? el.textColor || '#1e293b'
        : resolveBoardColor(el.textColor || el.strokeColor, theme);

    drawRichText(ctx, el.textHtml, {
      x: padX,
      y: padY,
      width: Math.max(16, el.width - padX * 2),
      height: Math.max(16, usableH),
      fontSize: el.fontSize || 18,
      fontFamily: el.fontFamily || 'sans',
      color: textInk,
      align: el.textAlign || 'center',
      verticalAlign: 'middle',
      clip: true,
    });
    ctx.restore();
  }

  ctx.restore();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  type: ArrowHeadType,
  tipX: number,
  tipY: number,
  angle: number,
  strokeWidth: number,
  color: string
): void {
  if (type === 'none') return;
  const size = Math.max(10, strokeWidth * 3.8);
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(angle);
  ctx.setLineDash([]);

  if (type === 'arrow') {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.8, strokeWidth);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.48);
    ctx.lineTo(0, 0);
    ctx.lineTo(-size, size * 0.48);
    ctx.stroke();
  } else if (type === 'dot') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, strokeWidth * 1.4), 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'diamond') {
    const r = size * 0.55;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r, -r * 0.58);
    ctx.lineTo(-r * 2, 0);
    ctx.lineTo(-r, r * 0.58);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawConnectorElement(
  ctx: CanvasRenderingContext2D,
  el: ConnectorElement,
  theme: ThemeMode
): void {
  const color = resolveBoardColor(el.strokeColor, theme);
  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, el.strokeWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(getLineDash(el.lineStyle, el.strokeWidth));

  let startAngle = Math.atan2(el.startY - el.endY, el.startX - el.endX);
  let endAngle = Math.atan2(el.endY - el.startY, el.endX - el.startX);

  ctx.beginPath();
  if (el.routing === 'curved') {
    const cp = getConnectorCurveControl(el);
    ctx.moveTo(el.startX, el.startY);
    ctx.quadraticCurveTo(cp.x, cp.y, el.endX, el.endY);
    startAngle = Math.atan2(el.startY - cp.y, el.startX - cp.x);
    endAngle = Math.atan2(el.endY - cp.y, el.endX - cp.x);
  } else if (el.routing === 'elbow') {
    const pts = getConnectorElbowPoints(el);
    const radius = 12;
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      ctx.arcTo(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, radius);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    if (pts.length >= 2) {
      startAngle = Math.atan2(pts[0].y - pts[1].y, pts[0].x - pts[1].x);
      const prev = pts[pts.length - 2];
      endAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
    }
  } else {
    ctx.moveTo(el.startX, el.startY);
    ctx.lineTo(el.endX, el.endY);
  }
  ctx.stroke();

  drawArrowHead(ctx, el.startHead, el.startX, el.startY, startAngle, el.strokeWidth, color);
  drawArrowHead(ctx, el.endHead, el.endX, el.endY, endAngle, el.strokeWidth, color);

  ctx.restore();
}

export function drawStickyElement(
  ctx: CanvasRenderingContext2D,
  el: StickyElement,
  _theme: ThemeMode,
  hideText = false
): void {
  const w = Math.max(el.width, 40);
  const h = Math.max(el.height, 40);
  const fold = Math.min(20, Math.min(w, h) * 0.14);

  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + w / 2;
  const cy = el.y + h / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  if (el.flipX || el.flipY) ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  ctx.translate(-w / 2, -h / 2);

  // Soft realistic paper shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8;

  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(0, 0, 6, 0);
  ctx.lineTo(w - 6, 0);
  ctx.quadraticCurveTo(w, 0, w, 6);
  ctx.lineTo(w, h - fold);
  ctx.lineTo(w - fold, h);
  ctx.lineTo(6, h);
  ctx.quadraticCurveTo(0, h, 0, h - 6);
  ctx.closePath();
  ctx.fillStyle = el.color;
  ctx.fill();
  ctx.restore();

  // Subtle top tape/accent band
  ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(0, 0, 6, 0);
  ctx.lineTo(w - 6, 0);
  ctx.quadraticCurveTo(w, 0, w, 6);
  ctx.lineTo(w, 12);
  ctx.lineTo(0, 12);
  ctx.closePath();
  ctx.fill();

  // Subtle folded corner triangle
  ctx.beginPath();
  ctx.moveTo(w - fold, h);
  ctx.lineTo(w - fold, h - fold + 2);
  ctx.quadraticCurveTo(w - fold, h - fold, w - fold + 2, h - fold);
  ctx.lineTo(w, h - fold);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.fill();

  // Subtle crisp edge border
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (!hideText && el.textHtml && el.textHtml.trim()) {
    ctx.save();
    if (el.flipX || el.flipY) {
      ctx.translate(w / 2, h / 2);
      ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
      ctx.translate(-w / 2, -h / 2);
    }
    const padX = 16;
    const padTop = 22;
    const padBottom = 18;
    const innerW = Math.max(24, w - padX * 2);
    const innerH = Math.max(24, h - padTop - padBottom);
    const fontSize = computeAutoFitFontSize(ctx, el.textHtml, innerW, innerH, el.fontFamily);
    drawRichText(ctx, el.textHtml, {
      x: padX,
      y: padTop,
      width: innerW,
      height: innerH,
      fontSize,
      fontFamily: el.fontFamily,
      color: el.textColor || getStickyInk(el.color),
      align: el.textAlign,
      verticalAlign: 'middle',
      clip: true,
    });
    ctx.restore();
  }

  ctx.restore();
}

export function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  theme: ThemeMode,
  hideText = false
): void {
  if (hideText) return;
  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  if (el.flipX || el.flipY) ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  ctx.translate(-el.width / 2, -el.height / 2);

  drawRichText(ctx, el.textHtml, {
    x: 4,
    y: 4,
    width: Math.max(20, el.width - 8),
    fontSize: el.fontSize,
    fontFamily: el.fontFamily,
    color: resolveBoardColor(el.color, theme),
    align: el.textAlign,
    bold: el.bold,
    italic: el.italic,
    underline: el.underline,
    strikethrough: el.strikethrough,
  });

  ctx.restore();
}

/** Fallback canvas representation for thumbnails & pure-canvas contexts */
export function drawEquationPlaceholder(
  ctx: CanvasRenderingContext2D,
  el: EquationElement,
  theme: ThemeMode,
  minimal = false
): void {
  const color = resolveBoardColor(el.color, theme);
  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  if (el.rotation) ctx.rotate(el.rotation);
  ctx.translate(-el.width / 2, -el.height / 2);

  if (minimal) {
    // Readable mathematical display hint inside tiny thumbnails & minimap
    ctx.strokeStyle = color;
    ctx.globalAlpha = el.opacity * 0.28;
    ctx.lineWidth = 1.5;
    traceRoundedRect(ctx, 2, 2, Math.max(10, el.width - 4), Math.max(10, el.height - 4), 8);
    ctx.stroke();

    ctx.globalAlpha = el.opacity * 0.9;
    ctx.fillStyle = color;
    ctx.font = `italic 600 ${Math.max(13, Math.min(26, el.height * 0.44))}px "Lora", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const preview = formatSimpleLatexFallback(el.latex);
    ctx.fillText(preview.slice(0, 18), el.width / 2, el.height / 2);
  }
  ctx.restore();
}

export function formatSimpleLatexFallback(latex: string): string {
  return latex
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\int_\{([^}]+)\}\^\{([^}]+)\}/g, '∫[$1..$2]')
    .replace(/\\int/g, '∫')
    .replace(/\\sum/g, '∑')
    .replace(/\\pi/g, 'π')
    .replace(/\\theta/g, 'θ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\pm/g, '±')
    .replace(/\\neq/g, '≠')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\infty/g, '∞')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\to/g, '→')
    .replace(/\\,/g, ' ')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '')
    .trim() || 'f(x)';
}
