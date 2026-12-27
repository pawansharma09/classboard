import type { BoardElement, BoardMode, BoardPage, ConnectorElement, ShapeElement, ThemeMode } from '../types/board';
import { PAGE_DIMENSIONS, THEMES, getStickyInk, resolveBoardColor } from '../constants/palette';
import { getCombinedBounds, getConnectorCurveControl, getConnectorElbowPoints } from '../geometry/bounds';
import { richTextToPlainText } from '../canvas/richText';
import { getLineDash } from '../canvas/strokeRenderer';
import { formatSimpleLatexFallback } from '../canvas/shapeRenderer';

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function dashAttr(style: 'solid' | 'dashed' | 'dotted', width: number): string {
  const d = getLineDash(style, width);
  return d.length ? ` stroke-dasharray="${d.join(' ')}"` : '';
}

function shapePathD(el: ShapeElement): string {
  const w = el.width;
  const h = el.height;
  const cx = w / 2;
  const cy = h / 2;
  switch (el.shapeKind) {
    case 'rect':
      return `M0,0 H${w} V${h} H0 Z`;
    case 'roundRect': {
      const r = Math.min(22, Math.min(w, h) * 0.2);
      return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
    }
    case 'ellipse':
      return `M${cx},0 A${w / 2},${h / 2} 0 1,0 ${cx},${h} A${w / 2},${h / 2} 0 1,0 ${cx},0 Z`;
    case 'triangle':
      return `M${cx},0 L${w},${h} L0,${h} Z`;
    case 'diamond':
      return `M${cx},0 L${w},${cy} L${cx},${h} L0,${cy} Z`;
    case 'hexagon': {
      const ins = w * 0.22;
      return `M${ins},0 L${w - ins},0 L${w},${cy} L${w - ins},${h} L${ins},${h} L0,${cy} Z`;
    }
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rx = i % 2 === 0 ? w / 2 : w * 0.21;
        const ry = i % 2 === 0 ? h / 2 : h * 0.21;
        pts.push(`${(cx + Math.cos(a) * rx).toFixed(1)},${(cy + Math.sin(a) * ry).toFixed(1)}`);
      }
      return `M${pts.join(' L')} Z`;
    }
    case 'callout': {
      const bh = h * 0.78;
      const r = Math.min(16, Math.min(w, bh) * 0.24);
      const tx = w * 0.24;
      const tw = Math.min(26, w * 0.2);
      return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${bh - r} Q${w},${bh} ${w - r},${bh} H${tx + tw} L${tx - tw * 0.15},${h} L${tx},${bh} H${r} Q0,${bh} 0,${bh - r} V${r} Q0,0 ${r},0 Z`;
    }
  }
}

function elementToSvg(el: BoardElement, theme: ThemeMode): string {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const deg = (el.rotation * 180) / Math.PI;
  const transform =
    el.type === 'connector'
      ? ''
      : ` transform="translate(${cx} ${cy}) rotate(${deg}) scale(${el.flipX ? -1 : 1} ${el.flipY ? -1 : 1}) translate(${-el.width / 2} ${-el.height / 2})"`;

  if (el.type === 'stroke') {
    const color = el.brush === 'highlighter' ? (el.color === 'auto' ? '#fde047' : el.color) : resolveBoardColor(el.color, theme);
    const d = el.points
      .map((p, i) => (i === 0 ? `M${p.x.toFixed(1)},${p.y.toFixed(1)}` : `L${p.x.toFixed(1)},${p.y.toFixed(1)}`))
      .join(' ');
    const alpha = el.brush === 'highlighter' ? el.opacity * 0.42 : el.opacity;
    return `<path d="${d}" fill="none" stroke="${esc(color)}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${alpha}"${dashAttr(el.lineStyle, el.strokeWidth)}${transform}/>`;
  }

  if (el.type === 'shape') {
    const stroke = resolveBoardColor(el.strokeColor, theme);
    const fill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : 'none';
    const text = el.textHtml ? richTextToPlainText(el.textHtml) : '';
    const textSvg = text
      ? `<text x="${el.width / 2}" y="${el.height / 2}" text-anchor="middle" dominant-baseline="middle" fill="${esc(el.textColor || stroke)}" font-family="sans-serif" font-size="${el.fontSize || 18}">${esc(text)}</text>`
      : '';
    return `<g opacity="${el.opacity}"${transform}><path d="${shapePathD(el)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${el.strokeWidth}"${dashAttr(el.lineStyle, el.strokeWidth)}/>${textSvg}</g>`;
  }

  if (el.type === 'connector') {
    const con = el as ConnectorElement;
    const stroke = resolveBoardColor(con.strokeColor, theme);
    let d = `M${con.startX},${con.startY} L${con.endX},${con.endY}`;
    let angle = Math.atan2(con.endY - con.startY, con.endX - con.startX);
    if (con.routing === 'curved') {
      const cp = getConnectorCurveControl(con);
      d = `M${con.startX},${con.startY} Q${cp.x},${cp.y} ${con.endX},${con.endY}`;
      angle = Math.atan2(con.endY - cp.y, con.endX - cp.x);
    } else if (con.routing === 'elbow') {
      const pts = getConnectorElbowPoints(con);
      d = pts.map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`)).join(' ');
      if (pts.length >= 2) {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        angle = Math.atan2(last.y - prev.y, last.x - prev.x);
      }
    }
    const sz = Math.max(10, con.strokeWidth * 3.6);
    const arrowSvg =
      con.endHead === 'arrow'
        ? `<polyline points="${-sz},${-sz * 0.45} 0,0 ${-sz},${sz * 0.45}" fill="none" stroke="${esc(stroke)}" stroke-width="${con.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${con.endX} ${con.endY}) rotate(${(angle * 180) / Math.PI})"/>`
        : '';
    return `<g opacity="${con.opacity}"><path d="${d}" fill="none" stroke="${esc(stroke)}" stroke-width="${con.strokeWidth}" stroke-linecap="round"${dashAttr(con.lineStyle, con.strokeWidth)}/>${arrowSvg}</g>`;
  }

  if (el.type === 'sticky') {
    const ink = el.textColor || getStickyInk(el.color);
    const lines = richTextToPlainText(el.textHtml).split('\n');
    const textNodes = lines
      .map(
        (ln, i) =>
          `<text x="${el.width / 2}" y="${el.height / 2 + (i - (lines.length - 1) / 2) * 22}" text-anchor="middle" dominant-baseline="middle" fill="${esc(ink)}" font-family="sans-serif" font-size="16">${esc(ln)}</text>`
      )
      .join('');
    return `<g opacity="${el.opacity}"${transform}><rect width="${el.width}" height="${el.height}" rx="8" fill="${esc(el.color)}" stroke="rgba(0,0,0,0.08)"/>${textNodes}</g>`;
  }

  if (el.type === 'text') {
    const color = resolveBoardColor(el.color, theme);
    const lines = richTextToPlainText(el.textHtml).split('\n');
    const anchor = el.textAlign === 'center' ? 'middle' : el.textAlign === 'right' ? 'end' : 'start';
    const tx = el.textAlign === 'center' ? el.width / 2 : el.textAlign === 'right' ? el.width - 4 : 4;
    const textNodes = lines
      .map(
        (ln, i) =>
          `<text x="${tx}" y="${el.fontSize * (i + 0.9) * 1.32}" text-anchor="${anchor}" fill="${esc(color)}" font-family="sans-serif" font-size="${el.fontSize}">${esc(ln)}</text>`
      )
      .join('');
    return `<g opacity="${el.opacity}"${transform}>${textNodes}</g>`;
  }

  if (el.type === 'equation') {
    const color = resolveBoardColor(el.color, theme);
    return `<g opacity="${el.opacity}"${transform}><text x="${el.width / 2}" y="${el.height / 2}" text-anchor="middle" dominant-baseline="middle" fill="${esc(color)}" font-family="Georgia,serif" font-style="italic" font-size="${el.fontSize}">${esc(formatSimpleLatexFallback(el.latex))}</text></g>`;
  }

  if (el.type === 'image') {
    return `<image href="${esc(el.src)}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid meet" opacity="${el.opacity}"${transform}/>`;
  }

  if (el.type === 'embed') {
    return `<g opacity="${el.opacity}"${transform}><rect width="${el.width}" height="${el.height}" rx="12" fill="#0f172a"/><text x="${el.width / 2}" y="${el.height / 2}" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="sans-serif" font-size="16">${esc(el.title)}</text></g>`;
  }

  if (el.type === 'audio') {
    return `<g opacity="${el.opacity}"${transform}><rect width="${el.width}" height="${el.height}" rx="${el.height / 2}" fill="${esc(el.color)}"/><text x="${el.width / 2}" y="${el.height / 2}" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="sans-serif" font-size="14">♪ ${esc(el.label)}</text></g>`;
  }

  return '';
}

export function exportElementsToSvg(
  page: BoardPage,
  theme: ThemeMode,
  mode: BoardMode,
  opts: { elements?: BoardElement[]; transparent?: boolean } = {}
): string {
  const els = opts.elements ?? page.elements;
  const dims = !opts.elements ? PAGE_DIMENSIONS[mode] : null;
  let vx = -640;
  let vy = -360;
  let vw = 1280;
  let vh = 720;

  if (dims) {
    vx = -dims.width / 2;
    vy = -dims.height / 2;
    vw = dims.width;
    vh = dims.height;
  } else {
    const b = getCombinedBounds(els);
    if (b) {
      const pad = 32;
      vx = b.x - pad;
      vy = b.y - pad;
      vw = b.width + pad * 2;
      vh = b.height + pad * 2;
    }
  }

  const bgFill = opts.transparent ? '' : `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${esc(page.background.color || THEMES[theme].boardBg)}"/>`;
  const body = els.map((el) => elementToSvg(el, theme)).join('\n  ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${Math.ceil(vw)}" height="${Math.ceil(vh)}">
  ${bgFill}
  ${body}
</svg>`;
}

export function downloadSvgFile(title: string, svgString: string): void {
  const safeName = (title || 'classboard-export').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'classboard-export';
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
