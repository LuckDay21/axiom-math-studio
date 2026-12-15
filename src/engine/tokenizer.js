/**
 * Axiom Math Engine - Lexical Analyzer (Tokenizer)
 * Converts raw mathematical expressions into typed tokens with implicit multiplication support.
 */

export const TokenType = {
  NUMBER: 'NUMBER',
  IDENTIFIER: 'IDENTIFIER',
  OPERATOR: 'OPERATOR',
  LPAREN: 'LPAREN',
  RPAREN: 'RPAREN',
  COMMA: 'COMMA',
  ASSIGN: 'ASSIGN',
  EOF: 'EOF',
};

export const CONSTANTS = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  τ: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
  φ: (1 + Math.sqrt(5)) / 2,
};

export const BUILTIN_FUNCTIONS = new Set([
  'sin', 'cos', 'tan',
  'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh',
  'sqrt', 'cbrt', 'abs',
  'ln', 'log', 'log2', 'exp',
  'floor', 'ceil', 'round',
  'min', 'max', 'pow', 'mod',
  'fact', 'ncr', 'npr',
]);

export class MathSyntaxError extends Error {
  constructor(message, position = -1) {
    super(message);
    this.name = 'MathSyntaxError';
    this.position = position;
  }
}

/**
 * Normalize visual unicode symbols into canonical expression characters.
 */
export function normalizeExpression(input) {
  return String(input)
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√([0-9.]+|[a-zA-Zπτφ]+)/g, 'sqrt($1)')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau')
    .replace(/φ/g, 'phi');
}

/**
 * Tokenize raw expression string into a stream of tokens.
 * Automatically inserts implicit multiplication tokens where mathematically valid:
 *   e.g. `2pi` -> `2 * pi`, `3(4+5)` -> `3 * (4+5)`, `(2)(3)` -> `(2) * (3)`, `2sin(x)` -> `2 * sin(x)`
 */
export function tokenize(rawInput) {
  const input = normalizeExpression(rawInput);
  const rawTokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Numbers (integers, decimals, scientific notation like 1.5e-3)
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
      const start = i;
      let numStr = '';
      let hasDot = false;

      while (i < input.length && (/[0-9]/.test(input[i]) || input[i] === '.')) {
        if (input[i] === '.') {
          if (hasDot) {
            throw new MathSyntaxError('Unexpected decimal point', i);
          }
          hasDot = true;
        }
        numStr += input[i++];
      }

      // Optional scientific notation exponent (only if followed by digits or +/- digits)
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        const nextAfterSign = input[i + 2];
        const hasExponentDigits =
          /[0-9]/.test(next || '') ||
          ((next === '+' || next === '-') && /[0-9]/.test(nextAfterSign || ''));

        if (hasExponentDigits) {
          numStr += input[i++];
          if (input[i] === '+' || input[i] === '-') {
            numStr += input[i++];
          }
          while (i < input.length && /[0-9]/.test(input[i])) {
            numStr += input[i++];
          }
        }
      }

      const value = Number(numStr);
      if (Number.isNaN(value)) {
        throw new MathSyntaxError(`Invalid number "${numStr}"`, start);
      }

      rawTokens.push({
        type: TokenType.NUMBER,
        value,
        raw: numStr,
        position: start,
      });
      continue;
    }

    // Identifiers (functions, constants, variables)
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        ident += input[i++];
      }

      const lower = ident.toLowerCase();
      if (lower === 'mod') {
        rawTokens.push({
          type: TokenType.OPERATOR,
          value: 'mod',
          raw: ident,
          position: start,
        });
      } else {
        rawTokens.push({
          type: TokenType.IDENTIFIER,
          value: ident,
          raw: ident,
          position: start,
        });
      }
      continue;
    }

    // Operators
    if ('+-*/^!%'.includes(ch)) {
      rawTokens.push({
        type: TokenType.OPERATOR,
        value: ch,
        raw: ch,
        position: i,
      });
      i++;
      continue;
    }

    // Assignment '=' (for defining variables like `r = 5`)
    if (ch === '=') {
      rawTokens.push({
        type: TokenType.ASSIGN,
        value: '=',
        raw: '=',
        position: i,
      });
      i++;
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: TokenType.LPAREN, value: '(', raw: '(', position: i });
      i++;
      continue;
    }

    if (ch === ')') {
      rawTokens.push({ type: TokenType.RPAREN, value: ')', raw: ')', position: i });
      i++;
      continue;
    }

    if (ch === ',') {
      rawTokens.push({ type: TokenType.COMMA, value: ',', raw: ',', position: i });
      i++;
      continue;
    }

    throw new MathSyntaxError(`Unexpected character "${ch}"`, i);
  }

  // Insert implicit multiplication tokens where appropriate
  const tokens = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];

    if (prev && shouldInsertImplicitMultiply(prev, curr)) {
      tokens.push({
        type: TokenType.OPERATOR,
        value: '*',
        raw: '*',
        implicit: true,
        position: curr.position,
      });
    }

    tokens.push(curr);
  }

  tokens.push({ type: TokenType.EOF, value: null, raw: '', position: input.length });
  return tokens;
}

function shouldInsertImplicitMultiply(prev, curr) {
  const prevEndsValue =
    prev.type === TokenType.NUMBER ||
    prev.type === TokenType.RPAREN ||
    (prev.type === TokenType.OPERATOR && (prev.value === '!' || prev.value === '%')) ||
    (prev.type === TokenType.IDENTIFIER && !BUILTIN_FUNCTIONS.has(prev.value.toLowerCase()));

  const currStartsValue =
    curr.type === TokenType.LPAREN ||
    curr.type === TokenType.IDENTIFIER ||
    curr.type === TokenType.NUMBER;

  if (!prevEndsValue || !currStartsValue) {
    return false;
  }

  // `sin(x)` is a function call, not `sin * (x)`
  if (
    prev.type === TokenType.IDENTIFIER &&
    BUILTIN_FUNCTIONS.has(prev.value.toLowerCase()) &&
    curr.type === TokenType.LPAREN
  ) {
    return false;
  }

  return true;
}
