/**
 * Axiom Math Engine - Result & Number Formatting Utilities
 * Cleans IEEE-754 floating point noise (e.g. 0.1 + 0.2 -> 0.3) and formats display values.
 */

export function cleanPrecision(num, precision = 12) {
  if (!Number.isFinite(num)) return num;
  if (Math.abs(num) < 1e-13) return 0;
  return Number(num.toPrecision(precision));
}

export function formatResult(num, options = {}) {
  const { precision = 12, useGrouping = true } = options;

  if (typeof num !== 'number' || Number.isNaN(num)) return 'Error';
  if (num === Infinity) return '∞';
  if (num === -Infinity) return '-∞';

  const cleaned = cleanPrecision(num, precision);

  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);
  if (abs >= 1e12 || (abs < 1e-7 && abs > 0)) {
    return cleaned.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const str = cleaned.toString();
  if (!useGrouping) return str;

  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatRawNumber(num, precision = 12) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return '0';
  const cleaned = cleanPrecision(num, precision);
  return cleaned === 0 ? '0' : cleaned.toString();
}

export function prettifyExpression(expr) {
  return String(expr || '')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/\bpi\b/gi, 'π')
    .replace(/\btau\b/gi, 'τ')
    .replace(/\bphi\b/gi, 'φ');
}
