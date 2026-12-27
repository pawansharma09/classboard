import { describe, expect, it } from 'vitest';
import { extractBoardContext } from '../utils/boardTextExtractor';
import { FREE_DAILY_LIMIT } from '../store/aiAccess';
import { createSampleBoard } from '../store/sampleBoard';

describe('AI Board Text Extractor', () => {
  it('extracts text boxes, formulas, shape labels, and sticky notes from active slide', () => {
    const board = createSampleBoard();
    const res = extractBoardContext(board.pages[0], []);
    expect(res.text).toContain('Solving Quadratic Equations');
    expect(res.text).toContain('Formula:');
    expect(res.text).toContain('Standard Form');
    expect(res.text).toContain('Warm-up');
    expect(res.sourceLabel).toContain('Quadratic Equations');
  });

  it('extracts only selected items when items are selected', () => {
    const board = createSampleBoard();
    const first = board.pages[0].elements[0];
    const res = extractBoardContext(board.pages[0], [first.id]);
    expect(res.text).toContain('Solving Quadratic Equations');
    expect(res.text).not.toContain('Warm-up');
    expect(res.sourceLabel).toBe('Using 1 selected item');
  });

  it('keeps free daily allowance set to 50 requests', () => {
    expect(FREE_DAILY_LIMIT).toBe(50);
  });
});
