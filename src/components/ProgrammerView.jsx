import { useState, useMemo, useEffect, useCallback } from 'react';
import { Copy, Check, Delete, Binary, Calculator as CalcIcon } from 'lucide-react';
import {
  WORD_SIZES,
  maskUnsigned,
  formatBase,
  toggleBit,
  getBitsArray,
  executeBitwiseOp,
} from '../engine/programmerMath.js';

const BASES = [
  { id: 16, label: 'HEX' },
  { id: 10, label: 'DEC' },
  { id: 8, label: 'OCT' },
  { id: 2, label: 'BIN' },
];

const BITWISE_OPS = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'LSH', 'RSH'];

export default function ProgrammerView({ onRecordHistory }) {
  const [wordKey, setWordKey] = useState('DWORD');
  const [activeBase, setActiveBase] = useState(10);
  const [signedDec, setSignedDec] = useState(true);
  const [value, setValue] = useState(0n);
  const [accumulator, setAccumulator] = useState(null);
  const [pendingOp, setPendingOp] = useState(null);
  const [freshInput, setFreshInput] = useState(true);
  const [copiedBase, setCopiedBase] = useState(null);
  const [showBitGrid, setShowBitGrid] = useState(true);

  const bits = WORD_SIZES[wordKey].bits;
  const maskedValue = useMemo(() => maskUnsigned(value, bits), [value, bits]);
  const bitsArray = useMemo(() => getBitsArray(maskedValue, bits), [maskedValue, bits]);

  const handleWordChange = (nextKey) => {
    setWordKey(nextKey);
    const nextBits = WORD_SIZES[nextKey].bits;
    setValue((prev) => maskUnsigned(prev, nextBits));
    if (accumulator !== null) {
      setAccumulator((prev) => maskUnsigned(prev, nextBits));
    }
  };

  const handleDigit = useCallback(
    (digitStr) => {
      const digitVal = BigInt(parseInt(digitStr, 16));
      if (digitVal >= BigInt(activeBase)) return;

      setValue((prev) => {
        const baseBig = BigInt(activeBase);
        const next = freshInput ? digitVal : prev * baseBig + digitVal;
        return maskUnsigned(next, bits);
      });
      setFreshInput(false);
    },
    [activeBase, freshInput, bits]
  );

  const handleBackspace = useCallback(() => {
    if (freshInput) return;
    setValue((prev) => {
      const unsigned = maskUnsigned(prev, bits);
      return unsigned / BigInt(activeBase);
    });
  }, [activeBase, bits, freshInput]);

  const handleClear = useCallback(() => {
    setValue(0n);
    setAccumulator(null);
    setPendingOp(null);
    setFreshInput(true);
  }, []);

  const handleNot = useCallback(() => {
    setValue((prev) => maskUnsigned(~maskUnsigned(prev, bits), bits));
    setFreshInput(true);
  }, [bits]);

  const handleNegate = useCallback(() => {
    setValue((prev) => maskUnsigned(-maskUnsigned(prev, bits), bits));
    setFreshInput(true);
  }, [bits]);

  const handleOperator = useCallback(
    (op) => {
      if (pendingOp && accumulator !== null && !freshInput) {
        const res = executeBitwiseOp(accumulator, maskedValue, pendingOp, bits);
        if (res !== null) {
          setAccumulator(res);
          setValue(res);
        }
      } else {
        setAccumulator(maskedValue);
      }
      setPendingOp(op);
      setFreshInput(true);
    },
    [pendingOp, accumulator, freshInput, maskedValue, bits]
  );

  const handleEquals = useCallback(() => {
    if (!pendingOp || accumulator === null) return;
    const res = executeBitwiseOp(accumulator, maskedValue, pendingOp, bits);
    if (res === null) {
      handleClear();
      return;
    }

    const baseLabel = BASES.find((b) => b.id === activeBase)?.label || 'DEC';
    const exprText = `${formatBase(accumulator, activeBase, bits, signedDec)} ${pendingOp} ${formatBase(
      maskedValue,
      activeBase,
      bits,
      signedDec
    )} (${baseLabel})`;
    const resText = formatBase(res, activeBase, bits, signedDec);

    setValue(res);
    setAccumulator(null);
    setPendingOp(null);
    setFreshInput(true);

    if (onRecordHistory) {
      onRecordHistory({
        expression: exprText,
        result: resText,
        rawValue: formatBase(res, 10, bits, signedDec).replace(/,/g, ''),
        mode: 'programmer',
      });
    }
  }, [pendingOp, accumulator, maskedValue, bits, activeBase, signedDec, onRecordHistory, handleClear]);

  // Keyboard support inside Programmer mode
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toUpperCase();
      if (/^[0-9A-F]$/.test(key)) {
        if (parseInt(key, 16) < activeBase) {
          e.preventDefault();
          handleDigit(key);
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        e.preventDefault();
        handleOperator(e.key);
      } else if (e.key === '&') {
        e.preventDefault();
        handleOperator('AND');
      } else if (e.key === '|') {
        e.preventDefault();
        handleOperator('OR');
      } else if (e.key === '^') {
        e.preventDefault();
        handleOperator('XOR');
      } else if (e.key === '~') {
        e.preventDefault();
        handleNot();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBase, handleDigit, handleBackspace, handleClear, handleEquals, handleOperator, handleNot]);

  const copyBaseVal = (baseId) => {
    const text = formatBase(maskedValue, baseId, bits, signedDec);
    navigator.clipboard?.writeText(text);
    setCopiedBase(baseId);
    setTimeout(() => setCopiedBase(null), 1500);
  };

  // Group bits into 4-bit nibbles from MSB to LSB
  const nibbles = useMemo(() => {
    const groups = [];
    for (let i = 0; i < bitsArray.length; i += 4) {
      groups.push({
        startBitIndex: bits - 1 - i,
        bits: bitsArray.slice(i, i + 4),
      });
    }
    return groups;
  }, [bitsArray, bits]);

  const isDigitDisabled = (ch) => parseInt(ch, 16) >= activeBase;

  return (
    <div className="space-y-4">
      {/* Top Controls: Word Size + Signed Toggle + Bit Grid Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/[0.07]">
          {Object.keys(WORD_SIZES).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleWordChange(key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                wordKey === key
                  ? 'bg-white dark:bg-zinc-800 text-orange-600 dark:text-orange-400 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {key}
              <span className="ml-1 opacity-50 text-[10px]">{WORD_SIZES[key].bits}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSignedDec((s) => !s)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-mono bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:border-orange-500/40 transition-colors cursor-pointer"
          >
            {signedDec ? 'Signed (2s)' : 'Unsigned'}
          </button>

          <button
            type="button"
            onClick={() => setShowBitGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
              showBitGrid
                ? 'bg-orange-500/12 border-orange-500/30 text-orange-600 dark:text-orange-400'
                : 'bg-zinc-100 dark:bg-[#161a24] border-zinc-200/80 dark:border-white/[0.07] text-zinc-600 dark:text-zinc-300'
            }`}
          >
            {showBitGrid ? <Binary className="w-3.5 h-3.5" /> : <CalcIcon className="w-3.5 h-3.5" />}
            Bit Toggle
          </button>
        </div>
      </div>

      {/* Multi-Base Display Matrix */}
      <div className="studio-inset p-3 sm:p-4 space-y-2">
        {pendingOp && accumulator !== null && (
          <div className="text-right font-mono text-xs text-orange-600 dark:text-orange-400 pb-1">
            {formatBase(accumulator, activeBase, bits, signedDec)} {pendingOp}
          </div>
        )}

        <div className="space-y-1">
          {BASES.map((b) => {
            const active = activeBase === b.id;
            const formatted = formatBase(maskedValue, b.id, bits, signedDec);
            return (
              <div
                key={b.id}
                onClick={() => setActiveBase(b.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveBase(b.id);
                }}
                className={`group flex items-center justify-between gap-3 px-3 py-2 rounded-xl transition-all cursor-pointer border ${
                  active
                    ? 'bg-white dark:bg-[#1c212c] border-orange-500/40 shadow-xs'
                    : 'border-transparent hover:bg-white/60 dark:hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`w-1 h-4 rounded-full transition-colors ${
                      active ? 'bg-orange-500' : 'bg-transparent'
                    }`}
                  />
                  <span
                    className={`text-xs font-mono font-bold tracking-wider w-8 ${
                      active ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {b.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                  <span
                    className={`font-mono text-right truncate ${
                      active
                        ? 'text-base sm:text-lg font-bold text-zinc-950 dark:text-white'
                        : 'text-xs sm:text-sm text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {formatted}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyBaseVal(b.id);
                    }}
                    title={`Copy ${b.label}`}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-zinc-400 hover:text-orange-500 transition-all cursor-pointer shrink-0"
                  >
                    {copiedBase === b.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Bit Toggle Grid */}
      {showBitGrid && (
        <div className="studio-inset p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Interactive Bit Register ({bits}-bit) — click any bit to flip
            </span>
            <button
              type="button"
              onClick={() => setValue(0n)}
              className="text-[11px] font-mono text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer"
            >
              Zero All
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2.5">
            {nibbles.map((nibble) => (
              <div key={nibble.startBitIndex} className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  {nibble.bits.map((bitVal, offset) => {
                    const bitPos = nibble.startBitIndex - offset;
                    return (
                      <button
                        key={bitPos}
                        type="button"
                        onClick={() => {
                          setValue((prev) => toggleBit(prev, bitPos, bits));
                          setFreshInput(false);
                        }}
                        title={`Bit ${bitPos} (2^${bitPos})`}
                        className={`flex-1 h-8 rounded-md font-mono text-xs font-bold transition-all cursor-pointer border ${
                          bitVal === 1
                            ? 'bg-orange-500 text-white border-orange-500 shadow-[0_2px_8px_-2px_rgba(249,115,22,0.5)]'
                            : 'bg-white dark:bg-[#1b202b] text-zinc-400 dark:text-zinc-500 border-zinc-200/80 dark:border-white/[0.06] hover:border-orange-500/40'
                        }`}
                      >
                        {bitVal}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[9px] font-mono text-zinc-400/70 px-0.5">
                  <span>{nibble.startBitIndex}</span>
                  <span>{nibble.startBitIndex - 3}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bitwise Operators Bar */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
        {BITWISE_OPS.map((op) => (
          <button
            key={op}
            type="button"
            onClick={() => handleOperator(op)}
            className={`key-btn h-9 text-xs font-mono ${
              pendingOp === op ? 'bg-orange-500 text-white border-orange-500' : 'key-fn'
            }`}
          >
            {op === 'LSH' ? '<<' : op === 'RSH' ? '>>' : op}
          </button>
        ))}
        <button
          type="button"
          onClick={handleNot}
          className="key-btn key-fn h-9 text-xs font-mono"
        >
          NOT (~)
        </button>
      </div>

      {/* Programmer Keypad (Hex A-F + 0-9 + Arithmetic) */}
      <div className="grid grid-cols-5 gap-2">
        {/* Row 1 */}
        <button type="button" disabled={isDigitDisabled('A')} onClick={() => handleDigit('A')} className="key-btn key-number h-12 font-mono">A</button>
        <button type="button" onClick={handleClear} className="key-btn key-danger h-12 font-mono text-sm">AC</button>
        <button type="button" onClick={handleBackspace} aria-label="Backspace" className="key-btn key-action h-12"><Delete className="w-4 h-4" /></button>
        <button type="button" onClick={() => handleOperator('MOD')} className="key-btn key-fn h-12 font-mono text-xs">MOD</button>
        <button type="button" onClick={() => handleOperator('/')} className="key-btn key-operator h-12 font-mono text-lg">÷</button>

        {/* Row 2 */}
        <button type="button" disabled={isDigitDisabled('B')} onClick={() => handleDigit('B')} className="key-btn key-number h-12 font-mono">B</button>
        <button type="button" disabled={isDigitDisabled('7')} onClick={() => handleDigit('7')} className="key-btn key-number h-12 font-mono text-base">7</button>
        <button type="button" disabled={isDigitDisabled('8')} onClick={() => handleDigit('8')} className="key-btn key-number h-12 font-mono text-base">8</button>
        <button type="button" disabled={isDigitDisabled('9')} onClick={() => handleDigit('9')} className="key-btn key-number h-12 font-mono text-base">9</button>
        <button type="button" onClick={() => handleOperator('*')} className="key-btn key-operator h-12 font-mono text-lg">×</button>

        {/* Row 3 */}
        <button type="button" disabled={isDigitDisabled('C')} onClick={() => handleDigit('C')} className="key-btn key-number h-12 font-mono">C</button>
        <button type="button" disabled={isDigitDisabled('4')} onClick={() => handleDigit('4')} className="key-btn key-number h-12 font-mono text-base">4</button>
        <button type="button" disabled={isDigitDisabled('5')} onClick={() => handleDigit('5')} className="key-btn key-number h-12 font-mono text-base">5</button>
        <button type="button" disabled={isDigitDisabled('6')} onClick={() => handleDigit('6')} className="key-btn key-number h-12 font-mono text-base">6</button>
        <button type="button" onClick={() => handleOperator('-')} className="key-btn key-operator h-12 font-mono text-lg">−</button>

        {/* Row 4 */}
        <button type="button" disabled={isDigitDisabled('D')} onClick={() => handleDigit('D')} className="key-btn key-number h-12 font-mono">D</button>
        <button type="button" disabled={isDigitDisabled('1')} onClick={() => handleDigit('1')} className="key-btn key-number h-12 font-mono text-base">1</button>
        <button type="button" disabled={isDigitDisabled('2')} onClick={() => handleDigit('2')} className="key-btn key-number h-12 font-mono text-base">2</button>
        <button type="button" disabled={isDigitDisabled('3')} onClick={() => handleDigit('3')} className="key-btn key-number h-12 font-mono text-base">3</button>
        <button type="button" onClick={() => handleOperator('+')} className="key-btn key-operator h-12 font-mono text-lg">+</button>

        {/* Row 5 */}
        <button type="button" disabled={isDigitDisabled('E')} onClick={() => handleDigit('E')} className="key-btn key-number h-12 font-mono">E</button>
        <button type="button" disabled={isDigitDisabled('F')} onClick={() => handleDigit('F')} className="key-btn key-number h-12 font-mono">F</button>
        <button type="button" onClick={() => handleDigit('0')} className="key-btn key-number h-12 font-mono text-base">0</button>
        <button type="button" onClick={handleNegate} className="key-btn key-fn h-12 font-mono">±</button>
        <button type="button" onClick={handleEquals} className="key-btn key-equals h-12 font-mono text-lg">=</button>
      </div>
    </div>
  );
}
