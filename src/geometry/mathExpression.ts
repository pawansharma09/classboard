/**
 * Safe recursive-descent math expression evaluator for the Graphing Plotter
 * and Scientific Calculator. Never uses eval() or Function().
 */

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  ln: Math.log,
  log: (x: number, base?: number) => (base !== undefined ? Math.log(x) / Math.log(base) : Math.log10(x)),
  log10: Math.log10,
  log2: Math.log2,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};

function tokenize(raw: string): Token[] {
  const s = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√/g, 'sqrt')
    .replace(/^\s*y\s*=\s*/i, '')
    .replace(/^\s*f\s*\(\s*x\s*\)\s*=\s*/i, '');

  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) numStr += s[i++];
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Zπ]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_π]/.test(s[i])) id += s[i++];
      tokens.push({ type: 'id', value: id.toLowerCase() });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unsupported symbol: ${ch}`);
  }

  // Insert implicit multiplication (e.g. 2x, 3sin(x), (x+1)(x-1), 2(x))
  const expanded: Token[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const curr = tokens[k];
    if (k > 0) {
      const prev = tokens[k - 1];
      const prevEndsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && !(prev.value in FUNCTIONS)) ||
        (prev.type === 'op' && prev.value === '!');
      const currStartsValue =
        curr.type === 'id' || curr.type === 'lparen' || curr.type === 'num';
      if (prevEndsValue && currStartsValue) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(curr);
  }
  return expanded;
}

function factorial(n: number): number {
  if (n < 0 || !Number.isFinite(n)) return NaN;
  if (n > 170) return Infinity;
  if (Math.floor(n) !== n) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function compileMathExpression(
  expr: string,
  opts: { degrees?: boolean } = {}
): (vars?: Record<string, number>) => number {
  const tokens = tokenize(expr);
  if (tokens.length === 0) throw new Error('Empty expression');

  const toRad = opts.degrees ? Math.PI / 180 : 1;
  const fromRad = opts.degrees ? 180 / Math.PI : 1;

  return (vars: Record<string, number> = {}) => {
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/%]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseUnary();
        left = op === '*' ? left * right : op === '/' ? left / right : left % right;
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op') {
        const val = (peek() as { type: 'op'; value: string }).value;
        if (val === '+') {
          consume();
          return parseUnary();
        }
        if (val === '-') {
          consume();
          return -parseUnary();
        }
      }
      return parsePower();
    };

    const parsePower = (): number => {
      let base = parsePostfix();
      if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
        consume();
        const exp = parseUnary();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '!') {
        consume();
        val = factorial(val);
      }
      return val;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'lparen') {
        consume();
        const inner = parseAddSub();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
        consume();
        return inner;
      }
      if (tok.type === 'id') {
        consume();
        if (tok.value in FUNCTIONS && peek()?.type === 'lparen') {
          consume();
          const args: number[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseAddSub());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseAddSub());
            }
          }
          if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
          consume();
          if (tok.value === 'sin' || tok.value === 'cos' || tok.value === 'tan') {
            return FUNCTIONS[tok.value](args[0] * toRad);
          }
          if (tok.value === 'asin' || tok.value === 'acos' || tok.value === 'atan') {
            return FUNCTIONS[tok.value](args[0]) * fromRad;
          }
          return FUNCTIONS[tok.value](...args);
        }
        if (tok.value in vars) return vars[tok.value];
        if (tok.value in CONSTANTS) return CONSTANTS[tok.value];
        throw new Error(`Unknown name: ${tok.value}`);
      }
      throw new Error('Unexpected token');
    };

    const result = parseAddSub();
    if (pos < tokens.length) throw new Error('Unexpected trailing input');
    return result;
  };
}

export function evaluateMath(expr: string, vars?: Record<string, number>, degrees = false): number {
  return compileMathExpression(expr, { degrees })(vars);
}
