import { useState } from 'react';
import { Delete } from 'lucide-react';

export default function ScientificKeypad({
  memory,
  onMemoryClear,
  onMemoryRecall,
  onMemoryAdd,
  onMemorySubtract,
  onMemoryStore,
  onAppend,
  onToggleSign,
  onApplyUnary,
  onDelete,
  onClear,
  onEvaluate,
}) {
  const [secondFn, setSecondFn] = useState(false);

  const memButtons = [
    { label: 'MC', onClick: onMemoryClear, disabled: memory === null },
    { label: 'MR', onClick: onMemoryRecall, disabled: memory === null },
    { label: 'M+', onClick: onMemoryAdd },
    { label: 'M−', onClick: onMemorySubtract },
    { label: 'MS', onClick: onMemoryStore },
    { label: 'ANS', onClick: () => onAppend('ans', 'number') },
  ];

  // Scientific function column/panel keys (3x5 on desktop left, or compact rows on mobile)
  const sciKeys = [
    {
      label: '2nd',
      active: secondFn,
      onClick: () => setSecondFn((s) => !s),
    },
    {
      label: secondFn ? 'sin⁻¹' : 'sin',
      onClick: () => onAppend(secondFn ? 'asin(' : 'sin(', 'raw'),
    },
    {
      label: secondFn ? 'cos⁻¹' : 'cos',
      onClick: () => onAppend(secondFn ? 'acos(' : 'cos(', 'raw'),
    },
    {
      label: secondFn ? 'tan⁻¹' : 'tan',
      onClick: () => onAppend(secondFn ? 'atan(' : 'tan(', 'raw'),
    },
    {
      label: secondFn ? 'sinh' : 'π',
      onClick: () => onAppend(secondFn ? 'sinh(' : 'pi', secondFn ? 'raw' : 'number'),
    },
    {
      label: secondFn ? 'cosh' : 'e',
      onClick: () => onAppend(secondFn ? 'cosh(' : 'e', secondFn ? 'raw' : 'number'),
    },
    {
      label: secondFn ? 'x³' : 'x²',
      onClick: () => onAppend(secondFn ? '^3' : '^2', 'raw'),
    },
    {
      label: secondFn ? '∛x' : '√x',
      onClick: () => onAppend(secondFn ? 'cbrt(' : 'sqrt(', 'raw'),
    },
    {
      label: secondFn ? 'mod' : 'xʸ',
      onClick: () => onAppend(secondFn ? ' mod ' : '^', secondFn ? 'raw' : 'operator'),
    },
    {
      label: secondFn ? 'eˣ' : 'ln',
      onClick: () => onAppend(secondFn ? 'exp(' : 'ln(', 'raw'),
    },
    {
      label: secondFn ? '10ˣ' : 'log',
      onClick: () => onAppend(secondFn ? '10^' : 'log(', 'raw'),
    },
    {
      label: secondFn ? 'log₂' : 'n!',
      onClick: () => onAppend(secondFn ? 'log2(' : '!', 'raw'),
    },
    {
      label: '|x|',
      onClick: () => onAppend('abs(', 'raw'),
    },
    {
      label: '(',
      onClick: () => onAppend('(', 'raw'),
    },
    {
      label: ')',
      onClick: () => onAppend(')', 'raw'),
    },
  ];

  const numPad = [
    { label: 'AC', variant: 'danger', onClick: onClear },
    { label: <Delete className="w-4 h-4 sm:w-5 sm:h-5" />, aria: 'Backspace', variant: 'action', onClick: onDelete },
    { label: '%', variant: 'fn', onClick: () => onAppend('%', 'raw') },
    { label: '÷', variant: 'operator', onClick: () => onAppend('/', 'operator') },

    { label: '7', variant: 'number', onClick: () => onAppend('7', 'number') },
    { label: '8', variant: 'number', onClick: () => onAppend('8', 'number') },
    { label: '9', variant: 'number', onClick: () => onAppend('9', 'number') },
    { label: '×', variant: 'operator', onClick: () => onAppend('*', 'operator') },

    { label: '4', variant: 'number', onClick: () => onAppend('4', 'number') },
    { label: '5', variant: 'number', onClick: () => onAppend('5', 'number') },
    { label: '6', variant: 'number', onClick: () => onAppend('6', 'number') },
    { label: '−', variant: 'operator', onClick: () => onAppend('-', 'operator') },

    { label: '1', variant: 'number', onClick: () => onAppend('1', 'number') },
    { label: '2', variant: 'number', onClick: () => onAppend('2', 'number') },
    { label: '3', variant: 'number', onClick: () => onAppend('3', 'number') },
    { label: '+', variant: 'operator', onClick: () => onAppend('+', 'operator') },

    { label: '±', variant: 'fn', onClick: onToggleSign },
    { label: '0', variant: 'number', onClick: () => onAppend('0', 'number') },
    { label: '.', variant: 'number', onClick: () => onAppend('.', 'number') },
    { label: '=', variant: 'equals', onClick: onEvaluate },
  ];

  const variantClass = {
    number: 'key-number text-base sm:text-lg font-mono',
    operator: 'key-operator text-lg sm:text-xl font-mono',
    fn: 'key-fn font-mono',
    action: 'key-action',
    danger: 'key-danger font-mono text-xs sm:text-sm tracking-wide',
    equals: 'key-equals text-lg sm:text-xl font-mono',
  };

  return (
    <div className="space-y-2.5">
      {/* Memory & Utility Bar */}
      <div className="grid grid-cols-6 gap-1.5">
        {memButtons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            disabled={btn.disabled}
            onClick={btn.onClick}
            className="key-btn h-8 text-xs font-mono text-zinc-500 dark:text-zinc-400
                       hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-lg"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Split Layout on md+: Left Scientific Functions (3 cols) + Right Core Numpad (4 cols) */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
        {/* Scientific Functions */}
        <div className="md:col-span-3 grid grid-cols-5 md:grid-cols-3 gap-2">
          {sciKeys.map((btn, idx) => (
            <button
              key={idx}
              type="button"
              onClick={btn.onClick}
              className={`key-btn h-11 md:h-13 text-xs sm:text-sm font-mono ${
                btn.active
                  ? 'bg-orange-500 text-white border border-orange-500 shadow-sm'
                  : 'key-fn'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Core Numeric & Arithmetic Pad */}
        <div className="md:col-span-4 grid grid-cols-4 gap-2">
          {numPad.map((btn, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={btn.aria || (typeof btn.label === 'string' ? btn.label : undefined)}
              onClick={btn.onClick}
              className={`key-btn h-12 sm:h-13 ${variantClass[btn.variant]}`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Inverse / Quick Helpers */}
      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 dark:text-zinc-500 px-1 pt-0.5">
        <button
          type="button"
          onClick={() => onApplyUnary('1/(', ')')}
          className="hover:text-orange-500 transition-colors cursor-pointer"
        >
          1/x reciprocal
        </button>
        <button
          type="button"
          onClick={() => onAppend('ncr(', 'raw')}
          className="hover:text-orange-500 transition-colors cursor-pointer"
        >
          nCr(n, r)
        </button>
        <button
          type="button"
          onClick={() => onAppend('npr(', 'raw')}
          className="hover:text-orange-500 transition-colors cursor-pointer"
        >
          nPr(n, r)
        </button>
        <button
          type="button"
          onClick={() => onAppend('tau', 'number')}
          className="hover:text-orange-500 transition-colors cursor-pointer"
        >
          τ (2π)
        </button>
      </div>
    </div>
  );
}
