export interface SummationTerm {
  index: number;
  value: number;
}

export interface SummationResult {
  total: number;
  count: number;
  sampleTerms: SummationTerm[];
}

type Token =
  | {type: 'number'; value: number}
  | {type: 'ident'; value: string}
  | {type: 'op'; value: string}
  | {type: 'paren'; value: '(' | ')'};

function tokenize(input: string): Token[] {
  const normalized = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt');

  const tokens: Token[] = [];
  let idx = 0;

  while (idx < normalized.length) {
    const ch = normalized[idx];
    if (/\s/.test(ch)) {
      idx += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (idx < normalized.length && /[0-9.]/.test(normalized[idx])) {
        if (normalized[idx] === '.') {
          dotCount += 1;
          if (dotCount > 1) {
            throw new Error('Invalid number format');
          }
        }
        numStr += normalized[idx];
        idx += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error('Invalid number');
      }
      tokens.push({type: 'number', value});
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (idx < normalized.length && /[a-zA-Z0-9_]/.test(normalized[idx])) {
        ident += normalized[idx];
        idx += 1;
      }
      tokens.push({type: 'ident', value: ident.toLowerCase()});
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({type: 'paren', value: ch});
      idx += 1;
      continue;
    }

    if ('+-*/^%'.includes(ch)) {
      tokens.push({type: 'op', value: ch});
      idx += 1;
      continue;
    }

    throw new Error(`Unsupported character: ${ch}`);
  }

  return tokens;
}

export function evaluateExpression(
  expression: string,
  variables: Record<string, number> = {},
): number {
  const trimmed = expression.trim();
  if (!trimmed) {
    throw new Error('Empty expression');
  }

  const tokens = tokenize(trimmed);
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()?.value === '+' || peek()?.value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      (peek()?.value === '*' || peek()?.value === '/' || peek()?.value === '%')
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') {
        left *= right;
      } else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Division by zero');
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()?.value === '^') {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    const next = peek();
    if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
      consume();
      const val = parseUnary();
      return next.value === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) {
      throw new Error('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      consume();
      // Support implicit multiplication like 2(3) or 2pi
      const after = peek();
      if (after && ((after.type === 'paren' && after.value === '(') || after.type === 'ident')) {
        return tok.value * parseUnary();
      }
      return tok.value;
    }

    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const inner = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== 'paren' || closing.value !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return inner;
    }

    if (tok.type === 'ident') {
      consume();
      const name = tok.value;

      if (peek()?.type === 'paren' && peek()?.value === '(') {
        consume();
        const arg = parseExpression();
        const closing = peek();
        if (!closing || closing.type !== 'paren' || closing.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        consume();

        switch (name) {
          case 'sqrt':
            if (arg < 0) throw new Error('Square root of negative number');
            return Math.sqrt(arg);
          case 'abs':
            return Math.abs(arg);
          case 'sin':
            return Math.sin(arg);
          case 'cos':
            return Math.cos(arg);
          case 'tan':
            return Math.tan(arg);
          case 'ln':
            if (arg <= 0) throw new Error('Logarithm domain error');
            return Math.log(arg);
          case 'log':
            if (arg <= 0) throw new Error('Logarithm domain error');
            return Math.log10(arg);
          default:
            throw new Error(`Unknown function: ${name}`);
        }
      }

      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (Object.prototype.hasOwnProperty.call(variables, name)) {
        return variables[name];
      }
      throw new Error(`Unknown symbol: ${name}`);
    }

    throw new Error('Invalid syntax');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing input');
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result out of range');
  }
  return result;
}

export function formatMathNumber(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  if (Object.is(value, -0)) return '0';
  const rounded = Number(value.toPrecision(12));
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toString();
}

export function computeSummation(
  startIndex: number,
  endIndex: number,
  termExpression: string,
): SummationResult {
  if (!Number.isInteger(startIndex) || !Number.isInteger(endIndex)) {
    throw new Error('Bounds must be whole integers');
  }
  if (endIndex < startIndex) {
    throw new Error('Upper bound must be >= lower bound');
  }
  const count = endIndex - startIndex + 1;
  if (count > 50_000) {
    throw new Error('Maximum summation range is 50,000 terms');
  }

  let total = 0;
  const sampleTerms: SummationTerm[] = [];

  for (let i = startIndex; i <= endIndex; i += 1) {
    const val = evaluateExpression(termExpression, {i, n: endIndex, x: i});
    total += val;
    if (sampleTerms.length < 12) {
      sampleTerms.push({index: i, value: val});
    }
  }

  return {total, count, sampleTerms};
}
