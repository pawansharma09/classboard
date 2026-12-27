import { describe, expect, it } from 'vitest';
import { recognizeSmartInk } from '../geometry/shapeRecognizer';
import { eraseStrokeArea } from '../geometry/strokeErasing';
import { resolveBoundConnectors } from '../geometry/anchors';
import { createHistory, pushHistory, redoHistory, undoHistory } from '../store/history';
import { parseRichTextHtml } from '../canvas/richText';
import type { BoardDocument, ConnectorElement, ShapeElement, StrokeElement, StrokePoint } from '../types/board';

function makeCirclePoints(cx: number, cy: number, rx: number, ry: number, steps = 40): StrokePoint[] {
  const pts: StrokePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, pressure: 0.6 });
  }
  return pts;
}

function makeRectPoints(x: number, y: number, w: number, h: number): StrokePoint[] {
  const pts: StrokePoint[] = [];
  const pushEdge = (ax: number, ay: number, bx: number, by: number) => {
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      pts.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, pressure: 0.6 });
    }
  };
  pushEdge(x, y, x + w, y);
  pushEdge(x + w, y, x + w, y + h);
  pushEdge(x + w, y + h, x, y + h);
  pushEdge(x, y + h, x, y);
  pts.push({ x, y, pressure: 0.6 });
  return pts;
}

describe('Smart Ink Shape Recognition', () => {
  it('recognizes a hand-drawn straight line', () => {
    const pts: StrokePoint[] = Array.from({ length: 12 }, (_, i) => ({
      x: i * 15,
      y: 20 + (i % 2 === 0 ? 1 : -1),
      pressure: 0.5,
    }));
    const result = recognizeSmartInk(pts);
    expect(result?.kind).toBe('connector');
    if (result?.kind === 'connector') {
      expect(result.endHead).toBe('none');
    }
  });

  it('recognizes a rough circle', () => {
    const result = recognizeSmartInk(makeCirclePoints(100, 100, 50, 48));
    expect(result?.kind).toBe('shape');
    if (result?.kind === 'shape') {
      expect(result.shapeKind).toBe('ellipse');
    }
  });

  it('recognizes a rough rectangle', () => {
    const result = recognizeSmartInk(makeRectPoints(10, 20, 140, 80));
    expect(result?.kind).toBe('shape');
    if (result?.kind === 'shape') {
      expect(result.shapeKind).toBe('rect');
    }
  });

  it('recognizes a rough triangle', () => {
    const pts: StrokePoint[] = [];
    const edge = (ax: number, ay: number, bx: number, by: number) => {
      for (let i = 0; i < 10; i++) {
        const t = i / 10;
        pts.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, pressure: 0.5 });
      }
    };
    edge(80, 0, 160, 120);
    edge(160, 120, 0, 120);
    edge(0, 120, 80, 0);
    pts.push({ x: 80, y: 0, pressure: 0.5 });
    const result = recognizeSmartInk(pts);
    expect(result?.kind).toBe('shape');
    if (result?.kind === 'shape') {
      expect(result.shapeKind).toBe('triangle');
    }
  });
});

describe('Precision Vector Area Eraser', () => {
  it('splits a horizontal stroke cleanly into two parts around eraser circle', () => {
    const stroke: StrokeElement = {
      id: 'stk_1',
      type: 'stroke',
      brush: 'pen',
      x: 0,
      y: 0,
      width: 200,
      height: 10,
      rotation: 0,
      opacity: 1,
      color: 'auto',
      strokeWidth: 4,
      lineStyle: 'solid',
      seed: 1,
      points: Array.from({ length: 21 }, (_, i) => ({ x: i * 10, y: 5, pressure: 0.6 })),
      createdAt: 0,
      updatedAt: 0,
    };
    const res = eraseStrokeArea(stroke, { x: 100, y: 5 }, 18);
    expect(res.modified).toBe(true);
    expect(res.replacements.length).toBe(2);
    expect(res.replacements[0].x).toBeLessThan(100);
    expect(res.replacements[1].x).toBeGreaterThan(100);
  });
});

describe('Smart Connector Binding Resolution', () => {
  it('moves arrow endpoints dynamically when connected shapes move', () => {
    const boxA: ShapeElement = {
      id: 'a',
      type: 'shape',
      shapeKind: 'rect',
      x: 100,
      y: 200,
      width: 100,
      height: 60,
      rotation: 0,
      opacity: 1,
      strokeColor: '#000',
      fillColor: 'transparent',
      strokeWidth: 2,
      lineStyle: 'solid',
      createdAt: 0,
      updatedAt: 0,
    };
    const boxB: ShapeElement = {
      ...boxA,
      id: 'b',
      x: 400,
      y: 200,
    };
    const con: ConnectorElement = {
      id: 'c',
      type: 'connector',
      x: 0,
      y: 0,
      width: 100,
      height: 10,
      rotation: 0,
      opacity: 1,
      startX: 0,
      startY: 0,
      endX: 100,
      endY: 0,
      routing: 'straight',
      startHead: 'none',
      endHead: 'arrow',
      strokeColor: '#000',
      strokeWidth: 2,
      lineStyle: 'solid',
      startBinding: { elementId: 'a', anchor: 'right' },
      endBinding: { elementId: 'b', anchor: 'left' },
      createdAt: 0,
      updatedAt: 0,
    };
    const resolved = resolveBoundConnectors([boxA, boxB, con]);
    const updatedCon = resolved[2] as ConnectorElement;
    expect(updatedCon.startX).toBe(200);
    expect(updatedCon.startY).toBe(230);
    expect(updatedCon.endX).toBe(400);
    expect(updatedCon.endY).toBe(230);
  });
});

describe('History Stack & Rich Text Parser', () => {
  it('supports undo and redo accurately', () => {
    const doc1: BoardDocument = {
      id: 'b',
      title: 'Step 1',
      mode: '16:9',
      pages: [{ id: 'p', title: 'S1', elements: [], background: { pattern: 'blank', color: '' } }],
      activePageId: 'p',
      updatedAt: 1,
    };
    const doc2 = { ...doc1, title: 'Step 2', updatedAt: 2 };
    let h = createHistory(doc1);
    h = pushHistory(h, doc2);
    expect(h.present.title).toBe('Step 2');
    h = undoHistory(h);
    expect(h.present.title).toBe('Step 1');
    h = redoHistory(h);
    expect(h.present.title).toBe('Step 2');
  });

  it('parses plain multi-line text cleanly', () => {
    const blocks = parseRichTextHtml('Line one\nLine two');
    expect(blocks.length).toBe(2);
    expect(blocks[0].spans[0].text).toBe('Line one');
    expect(blocks[1].spans[0].text).toBe('Line two');
  });
});
