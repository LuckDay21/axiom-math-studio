import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  evaluateExpression,
  formatResult,
  formatRawNumber,
  prettifyExpression,
  tokenize,
  parseTokens,
} from '../engine/index.js';

const VARS_KEY = 'axiom_calc_variables_v2';
const MEMORY_KEY = 'axiom_calc_memory_v2';

const BINARY_OPS = new Set(['+', '-', '*', '/', '^', '×', '÷', '−']);

export function useCalculator({ onRecordHistory, mode = 'standard' } = {}) {
  const [expression, setExpression] = useState('');
  const [lastEquation, setLastEquation] = useState('');
  const [error, setError] = useState(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [angleMode, setAngleMode] = useState('DEG');

  const [memory, setMemory] = useState(() => {
    try {
      const saved = localStorage.getItem(MEMORY_KEY);
      if (saved === null) return null;
      const num = Number(saved);
      return Number.isFinite(num) ? num : null;
    } catch {
      return null;
    }
  });

  const [variables, setVariables] = useState(() => {
    try {
      const saved = localStorage.getItem(VARS_KEY);
      if (!saved) return { ans: 0 };
      const parsed = JSON.parse(saved);
      return typeof parsed === 'object' && parsed !== null ? { ans: 0, ...parsed } : { ans: 0 };
    } catch {
      return { ans: 0 };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(VARS_KEY, JSON.stringify(variables));
    } catch {
      // Ignore storage error
    }
  }, [variables]);

  useEffect(() => {
    try {
      if (memory === null) {
        localStorage.removeItem(MEMORY_KEY);
      } else {
        localStorage.setItem(MEMORY_KEY, String(memory));
      }
    } catch {
      // Ignore storage error
    }
  }, [memory]);

  // Live preview evaluation & AST snapshot for parser inspector
  const liveAnalysis = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed) {
      return { preview: '', rawValue: 0, valid: false, tokens: [], ast: null };
    }

    let tokens = [];
    let ast = null;
    try {
      tokens = tokenize(trimmed);
      ast = parseTokens(tokens);
    } catch {
      // Incomplete expression while typing — normal
    }

    const res = evaluateExpression(trimmed, { variables, angleMode });
    if (res.ok) {
      return {
        preview: formatResult(res.value),
        rawValue: res.value,
        valid: true,
        tokens,
        ast: res.ast || ast,
      };
    }

    return {
      preview: '',
      rawValue: NaN,
      valid: false,
      tokens,
      ast,
    };
  }, [expression, variables, angleMode]);

  const setExpressionDirect = useCallback((nextExpr) => {
    setError(null);
    setJustEvaluated(false);
    setExpression(nextExpr);
  }, []);

  const clearAll = useCallback(() => {
    setExpression('');
    setLastEquation('');
    setError(null);
    setJustEvaluated(false);
  }, []);

  const deleteLast = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setJustEvaluated(false);
    }
    setExpression((prev) => {
      if (!prev) return '';
      // Remove trailing function calls like "sin(" or "sqrt(" as a unit
      const fnMatch = prev.match(/([a-zA-Z0-9_]+\()$/);
      if (fnMatch) {
        return prev.slice(0, -fnMatch[1].length);
      }
      // Remove trailing " mod "
      if (prev.endsWith(' mod ')) {
        return prev.slice(0, -5);
      }
      return prev.slice(0, -1);
    });
  }, [justEvaluated]);

  const appendToken = useCallback(
    (token, kind = 'raw') => {
      setError(null);

      setExpression((prev) => {
        const trimmed = prev.trimEnd();
        const isBinaryOp = kind === 'operator' || BINARY_OPS.has(token.trim());

        // After pressing '=', typing a number/function starts a fresh expression,
        // whereas typing an operator chains from the previous result.
        if (justEvaluated) {
          if (isBinaryOp) {
            return `${prev}${token}`;
          }
          if (token === '.') {
            return '0.';
          }
          return token;
        }

        // Prevent multiple decimals inside the current numeric token
        if (token === '.') {
          const lastSegment = prev.split(/[^0-9.]/).pop() || '';
          if (lastSegment.includes('.')) return prev;
          if (lastSegment === '') return `${prev}0.`;
          return `${prev}.`;
        }

        // Replace consecutive binary operators gracefully (except unary minus after an operator)
        if (isBinaryOp) {
          if (!trimmed) {
            return token === '-' ? '-' : `0${token}`;
          }
          const lastChar = trimmed[trimmed.length - 1];
          if (BINARY_OPS.has(lastChar)) {
            if (token === '-' && lastChar !== '-' && lastChar !== '+') {
              return `${trimmed}-`;
            }
            return `${trimmed.slice(0, -1)}${token}`;
          }
        }

        // Prevent leading double zero like "00"
        if (prev === '0' && /^[0-9]$/.test(token)) {
          return token;
        }

        return `${prev}${token}`;
      });

      setJustEvaluated(false);
    },
    [justEvaluated]
  );

  const toggleSign = useCallback(() => {
    setError(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '-';
      // Toggle leading minus if entire expression is a single number
      if (/^-?[0-9.]+$/.test(prev)) {
        return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
      }
      // Toggle sign of trailing number
      const match = prev.match(/(\(-([0-9.]+)\)|([0-9.]+))$/);
      if (!match) return prev;
      if (match[2]) {
        return prev.slice(0, -match[0].length) + match[2];
      }
      return prev.slice(0, -match[0].length) + `(-${match[3]})`;
    });
  }, []);

  const applyUnaryWrapper = useCallback((fnPrefix, fnSuffix = ')') => {
    setError(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      const target = prev.trim();
      if (!target) return `${fnPrefix}`;
      return `${fnPrefix}${target}${fnSuffix}`;
    });
  }, []);

  const evaluate = useCallback(() => {
    const trimmed = expression.trim();
    if (!trimmed) return;

    const res = evaluateExpression(trimmed, { variables, angleMode });

    if (!res.ok) {
      setError(res.error || 'Invalid expression');
      return;
    }

    const formatted = formatResult(res.value);
    const raw = formatRawNumber(res.value);
    const prettyExpr = prettifyExpression(trimmed);

    setLastEquation(prettyExpr);
    setExpression(raw);
    setError(null);
    setJustEvaluated(true);

    setVariables((prev) => {
      const next = { ...prev, ans: res.value };
      if (res.assigned) {
        next[res.assigned.name] = res.assigned.value;
      }
      return next;
    });

    if (onRecordHistory) {
      onRecordHistory({
        expression: prettyExpr,
        result: formatted,
        rawValue: raw,
        mode,
      });
    }
  }, [expression, variables, angleMode, onRecordHistory, mode]);

  // Memory Operations (MC, MR, M+, M-, MS)
  const getCurrentNumericValue = useCallback(() => {
    if (liveAnalysis.valid) return liveAnalysis.rawValue;
    const parsed = Number(expression);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [liveAnalysis, expression]);

  const memoryClear = useCallback(() => setMemory(null), []);
  const memoryRecall = useCallback(() => {
    if (memory === null) return;
    appendToken(formatRawNumber(memory), 'number');
  }, [memory, appendToken]);
  const memoryStore = useCallback(() => {
    setMemory(getCurrentNumericValue());
  }, [getCurrentNumericValue]);
  const memoryAdd = useCallback(() => {
    const val = getCurrentNumericValue();
    setMemory((prev) => (prev ?? 0) + val);
  }, [getCurrentNumericValue]);
  const memorySubtract = useCallback(() => {
    const val = getCurrentNumericValue();
    setMemory((prev) => (prev ?? 0) - val);
  }, [getCurrentNumericValue]);

  // Variable management
  const setVariable = useCallback((name, value) => {
    const cleanName = String(name || '').trim();
    const num = Number(value);
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(cleanName) || !Number.isFinite(num)) return false;
    setVariables((prev) => ({ ...prev, [cleanName]: num }));
    return true;
  }, []);

  const deleteVariable = useCallback((name) => {
    if (name === 'ans') return;
    setVariables((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const loadFromHistory = useCallback((text) => {
    setError(null);
    setJustEvaluated(false);
    setExpression(String(text || ''));
  }, []);

  return {
    expression,
    prettyExpression: prettifyExpression(expression),
    lastEquation,
    error,
    justEvaluated,
    angleMode,
    setAngleMode,
    toggleAngleMode: () => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG')),
    livePreview: liveAnalysis.preview,
    liveValid: liveAnalysis.valid,
    liveTokens: liveAnalysis.tokens,
    liveAst: liveAnalysis.ast,
    memory,
    memoryClear,
    memoryRecall,
    memoryStore,
    memoryAdd,
    memorySubtract,
    variables,
    setVariable,
    deleteVariable,
    setExpressionDirect,
    appendToken,
    toggleSign,
    applyUnaryWrapper,
    deleteLast,
    clearAll,
    evaluate,
    loadFromHistory,
  };
}
