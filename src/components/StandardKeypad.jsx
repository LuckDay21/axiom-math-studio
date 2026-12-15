import { Delete } from 'lucide-react';

export default function StandardKeypad({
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
  const memButtons = [
    { label: 'MC', onClick: onMemoryClear, disabled: memory === null, title: 'Memory Clear' },
    { label: 'MR', onClick: onMemoryRecall, disabled: memory === null, title: 'Memory Recall' },
    { label: 'M+', onClick: onMemoryAdd, title: 'Add to Memory' },
    { label: 'M−', onClick: onMemorySubtract, title: 'Subtract from Memory' },
    { label: 'MS', onClick: onMemoryStore, title: 'Store in Memory' },
  ];

  const utilRow = [
    { label: '(', onClick: () => onAppend('(', 'raw') },
    { label: ')', onClick: () => onAppend(')', 'raw') },
    { label: 'x²', onClick: () => onAppend('^2', 'raw') },
    { label: '√x', onClick: () => onAppend('sqrt(', 'raw') },
    { label: '1/x', onClick: () => onApplyUnary('1/(', ')') },
  ];

  const mainGrid = [
    { label: 'AC', variant: 'danger', onClick: onClear },
    { label: <Delete className="w-5 h-5" />, aria: 'Backspace', variant: 'action', onClick: onDelete },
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
    number: 'key-number text-lg font-mono',
    operator: 'key-operator text-xl font-mono',
    fn: 'key-fn font-mono',
    action: 'key-action',
    danger: 'key-danger font-mono text-sm tracking-wide',
    equals: 'key-equals text-xl font-mono',
  };

  return (
    <div className="space-y-2.5">
      {/* Memory Bar */}
      <div className="grid grid-cols-5 gap-1.5">
        {memButtons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            title={btn.title}
            disabled={btn.disabled}
            onClick={btn.onClick}
            className="key-btn h-8 text-xs font-mono text-zinc-500 dark:text-zinc-400
                       hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-lg"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Quick Utility Strip */}
      <div className="grid grid-cols-5 gap-2">
        {utilRow.map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={btn.onClick}
            className="key-btn key-fn h-10 text-xs sm:text-sm font-mono"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Main 4x5 Grid */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {mainGrid.map((btn, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={btn.aria || (typeof btn.label === 'string' ? btn.label : undefined)}
            onClick={btn.onClick}
            className={`key-btn h-14 sm:h-15 ${variantClass[btn.variant]}`}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
