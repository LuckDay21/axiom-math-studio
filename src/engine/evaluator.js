/**
 * Axiom Math Engine - AST Evaluator & Identifier Inspector
 * Evaluates AST nodes safely with angle mode support, custom variables,
 * and floating-point precision cleanup.
 */

import { tokenize, CONSTANTS, BUILTIN_FUNCTIONS, MathSyntaxError } from './tokenizer.js';
import { parseTokens } from './parser.js';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EPSILON = 1e-12;

function cleanZero(val) {
  if (Math.abs(val) < EPSILON) return 0;
  return val;
}

function factorial(n) {
  if (!Number.isFinite(n) || n < 0) return NaN;
  if (!Number.isInteger(n)) {
    // Lanczos approximation for Gamma(n + 1)
    return gamma(n + 1);
  }
  if (n > 170) return Infinity;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

function gamma(z) {
  const p = [
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9.984369578019572e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  }
  z -= 1;
  let x = 0.9999999999998099;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (z + i + 1);
  }
  const t = z + p.length - 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

function combinations(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || n < 0 || r > n) {
    return NaN;
  }
  return Math.round(factorial(n) / (factorial(r) * factorial(n - r)));
}

function permutations(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || n < 0 || r > n) {
    return NaN;
  }
  return Math.round(factorial(n) / factorial(n - r));
}

function evalFunction(name, args, angleMode) {
  const toRad = (v) => (angleMode === 'DEG' ? v * DEG_TO_RAD : v);
  const fromRad = (v) => (angleMode === 'DEG' ? v * RAD_TO_DEG : v);

  const requireArgs = (min, max = min) => {
    if (args.length < min || args.length > max) {
      throw new MathSyntaxError(
        `${name}() expects ${min === max ? min : `${min}-${max}`} argument(s)`
      );
    }
  };

  switch (name) {
    case 'sin':
      requireArgs(1);
      return cleanZero(Math.sin(toRad(args[0])));
    case 'cos':
      requireArgs(1);
      return cleanZero(Math.cos(toRad(args[0])));
    case 'tan': {
      requireArgs(1);
      const rad = toRad(args[0]);
      if (Math.abs(Math.cos(rad)) < EPSILON) return NaN;
      return cleanZero(Math.tan(rad));
    }
    case 'asin':
      requireArgs(1);
      return cleanZero(fromRad(Math.asin(args[0])));
    case 'acos':
      requireArgs(1);
      return cleanZero(fromRad(Math.acos(args[0])));
    case 'atan':
      requireArgs(1);
      return cleanZero(fromRad(Math.atan(args[0])));
    case 'sinh':
      requireArgs(1);
      return Math.sinh(args[0]);
    case 'cosh':
      requireArgs(1);
      return Math.cosh(args[0]);
    case 'tanh':
      requireArgs(1);
      return Math.tanh(args[0]);
    case 'sqrt':
      requireArgs(1);
      return Math.sqrt(args[0]);
    case 'cbrt':
      requireArgs(1);
      return Math.cbrt(args[0]);
    case 'abs':
      requireArgs(1);
      return Math.abs(args[0]);
    case 'ln':
      requireArgs(1);
      return Math.log(args[0]);
    case 'log':
      requireArgs(1, 2);
      if (args.length === 2) {
        return Math.log(args[0]) / Math.log(args[1]);
      }
      return Math.log10(args[0]);
    case 'log2':
      requireArgs(1);
      return Math.log2(args[0]);
    case 'exp':
      requireArgs(1);
      return Math.exp(args[0]);
    case 'floor':
      requireArgs(1);
      return Math.floor(args[0]);
    case 'ceil':
      requireArgs(1);
      return Math.ceil(args[0]);
    case 'round':
      requireArgs(1);
      return Math.round(args[0]);
    case 'pow':
      requireArgs(2);
      return Math.pow(args[0], args[1]);
    case 'mod':
      requireArgs(2);
      return ((args[0] % args[1]) + args[1]) % args[1];
    case 'min':
      if (args.length === 0) throw new MathSyntaxError('min() requires at least 1 argument');
      return Math.min(...args);
    case 'max':
      if (args.length === 0) throw new MathSyntaxError('max() requires at least 1 argument');
      return Math.max(...args);
    case 'fact':
      requireArgs(1);
      return factorial(args[0]);
    case 'ncr':
      requireArgs(2);
      return combinations(args[0], args[1]);
    case 'npr':
      requireArgs(2);
      return permutations(args[0], args[1]);
    default:
      throw new MathSyntaxError(`Unknown function "${name}"`);
  }
}

export function evaluateAST(node, options = {}) {
  const { variables = {}, angleMode = 'DEG' } = options;

  if (!node) return { value: 0, assigned: null };

  const evalNode = (n) => {
    switch (n.type) {
      case 'NumberLiteral':
        return n.value;

      case 'Identifier': {
        const lower = n.name.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(variables, n.name)) {
          return Number(variables[n.name]);
        }
        if (Object.prototype.hasOwnProperty.call(variables, lower)) {
          return Number(variables[lower]);
        }
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
          return CONSTANTS[lower];
        }
        throw new MathSyntaxError(`Undefined variable "${n.name}"`);
      }

      case 'UnaryOp': {
        const val = evalNode(n.operand);
        return n.operator === '-' ? -val : +val;
      }

      case 'PostfixOp': {
        const val = evalNode(n.operand);
        if (n.operator === '!') return factorial(val);
        if (n.operator === '%') return val / 100;
        throw new MathSyntaxError(`Unknown postfix operator "${n.operator}"`);
      }

      case 'BinaryOp': {
        const left = evalNode(n.left);
        const right = evalNode(n.right);

        switch (n.operator) {
          case '+':
            return left + right;
          case '-':
            return left - right;
          case '*':
            return left * right;
          case '/':
            if (right === 0) return NaN;
            return left / right;
          case 'mod':
            if (right === 0) return NaN;
            return ((left % right) + right) % right;
          case '^':
            return Math.pow(left, right);
          default:
            throw new MathSyntaxError(`Unknown operator "${n.operator}"`);
        }
      }

      case 'FunctionCall': {
        const evaluatedArgs = n.args.map(evalNode);
        return evalFunction(n.name, evaluatedArgs, angleMode);
      }

      case 'Assignment': {
        const lower = n.name.toLowerCase();
        if (BUILTIN_FUNCTIONS.has(lower) || Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
          throw new MathSyntaxError(`Cannot overwrite built-in "${n.name}"`);
        }
        return evalNode(n.value);
      }

      default:
        throw new MathSyntaxError(`Unsupported AST node "${n.type}"`);
    }
  };

  if (node.type === 'Assignment') {
    const val = evalNode(node);
    return {
      value: val,
      assigned: { name: node.name, value: val },
    };
  }

  return {
    value: evalNode(node),
    assigned: null,
  };
}

/**
 * Compile an expression once into an AST so it can be evaluated thousands of times
 * (e.g., for 60fps canvas graphing).
 */
export function compileExpression(expr) {
  const trimmed = String(expr || '').trim();
  if (!trimmed) {
    return { ast: null, tokens: [], error: null, freeVariables: [] };
  }

  try {
    const tokens = tokenize(trimmed);
    const ast = parseTokens(tokens);
    const freeVariables = extractIdentifiers(ast).filter((name) => {
      const lower = name.toLowerCase();
      return (
        lower !== 'x' &&
        !Object.prototype.hasOwnProperty.call(CONSTANTS, lower) &&
        !BUILTIN_FUNCTIONS.has(lower)
      );
    });

    return { ast, tokens, error: null, freeVariables };
  } catch (err) {
    return {
      ast: null,
      tokens: [],
      error: err.message || 'Syntax error',
      freeVariables: [],
    };
  }
}

/**
 * High-level expression evaluation entrypoint.
 */
export function evaluateExpression(expr, options = {}) {
  const trimmed = String(expr || '').trim();
  if (!trimmed) {
    return { ok: true, value: 0, assigned: null, ast: null, error: null };
  }

  try {
    const tokens = tokenize(trimmed);
    const ast = parseTokens(tokens);
    const { value, assigned } = evaluateAST(ast, options);

    if (typeof value !== 'number' || Number.isNaN(value)) {
      return { ok: false, value: NaN, assigned: null, ast, error: 'Math error' };
    }

    if (!Number.isFinite(value)) {
      return { ok: false, value, assigned: null, ast, error: value > 0 ? 'Infinity' : '-Infinity' };
    }

    return { ok: true, value, assigned, ast, error: null };
  } catch (err) {
    return {
      ok: false,
      value: NaN,
      assigned: null,
      ast: null,
      error: err.message || 'Invalid expression',
    };
  }
}

/**
 * Traverse an AST and return all unique Identifier names referenced.
 */
export function extractIdentifiers(node, set = new Set()) {
  if (!node) return Array.from(set);

  switch (node.type) {
    case 'Identifier':
      set.add(node.name);
      break;
    case 'UnaryOp':
    case 'PostfixOp':
      extractIdentifiers(node.operand, set);
      break;
    case 'BinaryOp':
      extractIdentifiers(node.left, set);
      extractIdentifiers(node.right, set);
      break;
    case 'FunctionCall':
      node.args.forEach((arg) => extractIdentifiers(arg, set));
      break;
    case 'Assignment':
      extractIdentifiers(node.value, set);
      break;
    default:
      break;
  }

  return Array.from(set);
}
