import { describe, expect, it } from 'vitest';
import { exportElementsToSvg } from '../utils/svgExport';
import { generateRoomCode, roomCodeToPeerId } from '../live/types';
import { createSampleBoard } from '../store/sampleBoard';

describe('SVG Export & Live Class Helpers', () => {
  it('generates clean 6-character uppercase room codes without ambiguous chars', () => {
    for (let i = 0; i < 25; i++) {
      const code = generateRoomCode();
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
      expect(roomCodeToPeerId(code)).toBe(`classboard-room-${code}`);
    }
  });

  it('exports sample board slide to valid standalone SVG markup', () => {
    const board = createSampleBoard();
    const svg = exportElementsToSvg(board.pages[0], 'light', '16:9');
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
    expect(svg).toContain('Solving Quadratic Equations');
  });

  it('supports transparent SVG export with selected elements subset', () => {
    const board = createSampleBoard();
    const subset = board.pages[0].elements.slice(0, 1);
    const svg = exportElementsToSvg(board.pages[0], 'chalkboard', '16:9', {
      elements: subset,
      transparent: true,
    });
    expect(svg).toContain('<svg');
    expect(svg).not.toContain('fill="#1d3c30"');
  });
});
