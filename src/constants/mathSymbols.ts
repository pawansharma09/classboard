export interface MathSymbolItem {
  label: string;
  insert: string;
  title: string;
}

export interface MathSymbolGroup {
  name: string;
  items: MathSymbolItem[];
}

export const MATH_SYMBOL_GROUPS: MathSymbolGroup[] = [
  {
    name: 'Basics',
    items: [
      { label: 'a/b', insert: '\\frac{a}{b}', title: 'Fraction' },
      { label: '√x', insert: '\\sqrt{x}', title: 'Square root' },
      { label: 'ⁿ√x', insert: '\\sqrt[n]{x}', title: 'nth root' },
      { label: 'xⁿ', insert: 'x^{2}', title: 'Power / Superscript' },
      { label: 'xᵢ', insert: 'x_{1}', title: 'Subscript' },
      { label: '|x|', insert: '|x|', title: 'Absolute value' },
      { label: '±', insert: '\\pm ', title: 'Plus-minus' },
      { label: '×', insert: '\\times ', title: 'Multiply' },
      { label: '÷', insert: '\\div ', title: 'Divide' },
      { label: '≠', insert: '\\neq ', title: 'Not equal' },
      { label: '≤', insert: '\\leq ', title: 'Less than or equal' },
      { label: '≥', insert: '\\geq ', title: 'Greater than or equal' },
      { label: '≈', insert: '\\approx ', title: 'Approximately equal' },
      { label: '°', insert: '^{\\circ}', title: 'Degrees' },
      { label: '∞', insert: '\\infty', title: 'Infinity' },
    ],
  },
  {
    name: 'Calculus',
    items: [
      { label: '∫', insert: '\\int f(x)\\,dx', title: 'Integral' },
      { label: '∫ₐᵇ', insert: '\\int_{a}^{b} f(x)\\,dx', title: 'Definite integral' },
      { label: '∑', insert: '\\sum_{i=1}^{n} x_i', title: 'Summation' },
      { label: '∏', insert: '\\prod_{i=1}^{n} x_i', title: 'Product' },
      { label: 'lim', insert: '\\lim_{x \\to 0} ', title: 'Limit' },
      { label: 'dy/dx', insert: '\\frac{dy}{dx}', title: 'Derivative' },
      { label: '∂/∂x', insert: '\\frac{\\partial f}{\\partial x}', title: 'Partial derivative' },
      { label: '→', insert: '\\to ', title: 'Approaches' },
    ],
  },
  {
    name: 'Algebra & Matrices',
    items: [
      { label: '[2×2]', insert: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}', title: '2×2 Matrix' },
      { label: '[3×3]', insert: '\\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}', title: '3×3 Matrix' },
      { label: '(x)', insert: '\\left( \\frac{a}{b} \\right)', title: 'Auto parentheses' },
      { label: 'Quadratic', insert: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', title: 'Quadratic formula' },
      { label: 'Pythag.', insert: 'a^2 + b^2 = c^2', title: 'Pythagorean theorem' },
      { label: '→v', insert: '\\vec{v}', title: 'Vector' },
      { label: '∠', insert: '\\angle ABC', title: 'Angle' },
      { label: '△', insert: '\\triangle ABC', title: 'Triangle' },
      { label: '∥', insert: '\\parallel ', title: 'Parallel' },
      { label: '⊥', insert: '\\perp ', title: 'Perpendicular' },
    ],
  },
  {
    name: 'Greek',
    items: [
      { label: 'α', insert: '\\alpha ', title: 'Alpha' },
      { label: 'β', insert: '\\beta ', title: 'Beta' },
      { label: 'γ', insert: '\\gamma ', title: 'Gamma' },
      { label: 'Δ', insert: '\\Delta ', title: 'Delta' },
      { label: 'θ', insert: '\\theta ', title: 'Theta' },
      { label: 'λ', insert: '\\lambda ', title: 'Lambda' },
      { label: 'μ', insert: '\\mu ', title: 'Mu' },
      { label: 'π', insert: '\\pi ', title: 'Pi' },
      { label: 'σ', insert: '\\sigma ', title: 'Sigma' },
      { label: 'Ω', insert: '\\Omega ', title: 'Omega' },
    ],
  },
];

export const SAMPLE_EQUATIONS = [
  { label: 'Quadratic', latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Integral', latex: '\\int_{0}^{\\pi} \\sin(x)\\,dx = 2' },
  { label: 'Derivative', latex: 'f\'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}' },
  { label: 'Matrix', latex: '\\begin{bmatrix} 2 & 1 \\\\ 5 & 3 \\end{bmatrix}' },
];
