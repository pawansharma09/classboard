import { describe, expect, it } from 'vitest';
import { compileMathExpression, evaluateMath } from '../geometry/mathExpression';
import { BOARD_TEMPLATES } from '../data/templates';
import { STICKER_LIBRARY } from '../data/stickers';

describe('Safe Math Expression Evaluator', () => {
  it('evaluates implicit multiplication and polynomials', () => {
    const fn = compileMathExpression('y = x^2 - 3x + 2');
    expect(fn({ x: 0 })).toBe(2);
    expect(fn({ x: 1 })).toBe(0);
    expect(fn({ x: 2 })).toBe(0);
    expect(fn({ x: 3 })).toBe(2);
  });

  it('evaluates trig in both radians and degrees', () => {
    expect(evaluateMath('sin(pi / 2)', {}, false)).toBeCloseTo(1, 6);
    expect(evaluateMath('sin(90)', {}, true)).toBeCloseTo(1, 6);
    expect(evaluateMath('2cos(0) + 3', {}, true)).toBeCloseTo(5, 6);
  });

  it('evaluates sqrt, powers, and factorial', () => {
    expect(evaluateMath('sqrt(16) + 5!', {})).toBe(124);
    expect(evaluateMath('2^3^2', {})).toBe(512);
  });

  it('safely rejects unknown symbols', () => {
    expect(() => compileMathExpression('window.alert(1)')).toThrow();
  });
});

describe('Classroom Templates & Stickers Integrity', () => {
  it('builds valid elements for every classroom template', () => {
    expect(BOARD_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    for (const tpl of BOARD_TEMPLATES) {
      const els = tpl.build();
      expect(els.length).toBeGreaterThan(0);
    }
  });

  it('includes math, physics, chemistry, biology, and stamp stickers', () => {
    const cats = new Set(STICKER_LIBRARY.map((s) => s.category));
    expect(cats.has('Math')).toBe(true);
    expect(cats.has('Physics')).toBe(true);
    expect(cats.has('Chemistry')).toBe(true);
    expect(cats.has('Biology')).toBe(true);
    expect(cats.has('Stamps')).toBe(true);
  });
});
