/**
 * Axiom Math Engine - 64-bit BigInt Programmer Arithmetic & Bitwise Operations
 * Supports BYTE (8), WORD (16), DWORD (32), and QWORD (64) two's complement math.
 */

export const WORD_SIZES = {
  BYTE: { label: 'BYTE', bits: 8 },
  WORD: { label: 'WORD', bits: 16 },
  DWORD: { label: 'DWORD', bits: 32 },
  QWORD: { label: 'QWORD', bits: 64 },
};

export function getBitMask(bits) {
  return (1n << BigInt(bits)) - 1n;
}

/**
 * Wrap any BigInt into an unsigned value of the given bit width.
 */
export function maskUnsigned(value, bits) {
  const mask = getBitMask(bits);
  return BigInt(value) & mask;
}

/**
 * Interpret an unsigned bit pattern as signed two's complement of width `bits`.
 */
export function toSigned(value, bits) {
  const unsigned = maskUnsigned(value, bits);
  const signBit = 1n << BigInt(bits - 1);
  if ((unsigned & signBit) !== 0n) {
    return unsigned - (1n << BigInt(bits));
  }
  return unsigned;
}

export function formatBase(value, base, bits, signedDec = true) {
  const unsigned = maskUnsigned(value, bits);

  if (base === 10) {
    const num = signedDec ? toSigned(unsigned, bits) : unsigned;
    const str = num.toString(10);
    const isNeg = str.startsWith('-');
    const digits = isNeg ? str.slice(1) : str;
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return isNeg ? `-${grouped}` : grouped;
  }

  if (base === 16) {
    const raw = unsigned.toString(16).toUpperCase();
    return raw.replace(/\B(?=(\w{4})+(?!\w))/g, ' ');
  }

  if (base === 8) {
    const raw = unsigned.toString(8);
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  if (base === 2) {
    const raw = unsigned.toString(2);
    const padLen = Math.max(4, Math.ceil(raw.length / 4) * 4);
    const padded = raw.padStart(padLen, '0');
    return padded.replace(/(.{4})(?=.)/g, '$1 ');
  }

  return unsigned.toString(base);
}

export function parseBaseString(str, base, bits) {
  const cleaned = String(str || '').replace(/[\s,_]/g, '').trim();
  if (!cleaned || cleaned === '-') return 0n;

  const isNeg = base === 10 && cleaned.startsWith('-');
  const digits = isNeg ? cleaned.slice(1) : cleaned;
  if (!digits) return 0n;

  let val = 0n;
  const radix = BigInt(base);
  for (const ch of digits.toUpperCase()) {
    const digit = parseInt(ch, base);
    if (Number.isNaN(digit)) {
      throw new Error(`Invalid base-${base} digit "${ch}"`);
    }
    val = val * radix + BigInt(digit);
  }

  if (isNeg) val = -val;
  return maskUnsigned(val, bits);
}

export function toggleBit(value, bitIndex, bits) {
  const unsigned = maskUnsigned(value, bits);
  const toggled = unsigned ^ (1n << BigInt(bitIndex));
  return maskUnsigned(toggled, bits);
}

export function getBitsArray(value, bits) {
  const unsigned = maskUnsigned(value, bits);
  const arr = [];
  for (let i = bits - 1; i >= 0; i--) {
    arr.push(Number((unsigned >> BigInt(i)) & 1n));
  }
  return arr;
}

export function executeBitwiseOp(a, b, op, bits) {
  const ua = maskUnsigned(a, bits);
  const ub = maskUnsigned(b, bits);
  const sa = toSigned(ua, bits);
  const sb = toSigned(ub, bits);

  switch (op) {
    case '+':
      return maskUnsigned(sa + sb, bits);
    case '-':
      return maskUnsigned(sa - sb, bits);
    case '*':
      return maskUnsigned(sa * sb, bits);
    case '/':
      if (sb === 0n) return null;
      return maskUnsigned(sa / sb, bits);
    case 'MOD':
      if (sb === 0n) return null;
      return maskUnsigned(sa % sb, bits);
    case 'AND':
      return maskUnsigned(ua & ub, bits);
    case 'OR':
      return maskUnsigned(ua | ub, bits);
    case 'XOR':
      return maskUnsigned(ua ^ ub, bits);
    case 'NAND':
      return maskUnsigned(~(ua & ub), bits);
    case 'NOR':
      return maskUnsigned(~(ua | ub), bits);
    case 'LSH':
      return maskUnsigned(ua << (ub % BigInt(bits)), bits);
    case 'RSH':
      return maskUnsigned(sa >> (ub % BigInt(bits)), bits);
    default:
      return ua;
  }
}
