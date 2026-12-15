import { useState, useMemo } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Pin,
  Copy,
  Check,
  Trash2,
  Download,
  History as HistoryIcon,
  X,
  ArrowUpLeft,
} from 'lucide-react';

const MODE_BADGE = {
  standard: { label: 'STD', cls: 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400' },
  scientific: { label: 'SCI', cls: 'bg-orange-500/12 text-orange-600 dark:text-orange-400' },
  programmer: { label: 'PRG', cls: 'bg-sky-500/12 text-sky-600 dark:text-sky-400' },
};

function formatTime(ts) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryContent({
  history,
  onUseExpression,
  onUseResult,
  onTogglePin,
  onRemove,
  onClearUnpinned,
  onExport,
  onClose,
  isDrawer = false,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pinned'
  const [copiedId, setCopiedId] = useState(null);

  const pinnedCount = useMemo(() => history.filter((h) => h.pinned).length, [history]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (filter === 'pinned' && !item.pinned) return false;
      if (!q) return true;
      return (
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q) ||
        item.mode.toLowerCase().includes(q)
      );
    });
  }, [history, query, filter]);

  const copyItem = (text, id) => {
    navigator.clipboard?.writeText(String(text).replace(/,/g, ''));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div className="flex items-center gap-2">
          <HistoryIcon className="w-4 h-4 text-orange-500" />
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            History
          </h2>
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
            {history.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <div className="inline-flex p-0.5 rounded-lg bg-zinc-100 dark:bg-[#191d27] border border-zinc-200/70 dark:border-white/[0.06] text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('pinned')}
              className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                filter === 'pinned'
                  ? 'bg-white dark:bg-zinc-800 text-orange-600 dark:text-orange-400 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              Pinned{pinnedCount > 0 ? ` (${pinnedCount})` : ''}
            </button>
          </div>

          {isDrawer && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative my-3">
        <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter history..."
          className="w-full pl-8 pr-7 py-1.5 rounded-xl text-xs font-mono bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/[0.07] text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 outline-none focus:border-orange-500/50"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-0">
        {filtered.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-center text-zinc-400 dark:text-zinc-500 px-4">
            <HistoryIcon className="w-7 h-7 opacity-25 mb-2" />
            <p className="text-xs font-medium">
              {history.length === 0
                ? 'No calculations yet'
                : filter === 'pinned'
                ? 'No pinned entries'
                : 'No matching entries'}
            </p>
            <p className="text-[11px] opacity-70 mt-1">
              {history.length === 0
                ? 'Evaluate an expression to save it here.'
                : 'Try adjusting your search or filter.'}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const badge = MODE_BADGE[item.mode] || MODE_BADGE.standard;
            return (
              <div
                key={item.id}
                className={`group p-3 rounded-xl border transition-all ${
                  item.pinned
                    ? 'bg-orange-500/[0.04] dark:bg-orange-500/[0.06] border-orange-500/25'
                    : 'bg-zinc-50/80 dark:bg-[#161a24]/80 border-zinc-200/70 dark:border-white/[0.06] hover:border-zinc-300 dark:hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {formatTime(item.timestamp)}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id)}
                      title={item.pinned ? 'Unpin' : 'Pin entry'}
                      className={`p-1 rounded-md transition-colors cursor-pointer ${
                        item.pinned
                          ? 'text-orange-500'
                          : 'text-zinc-400 hover:text-orange-500 hover:bg-orange-500/10'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyItem(item.result, item.id)}
                      title="Copy result"
                      className="p-1 rounded-md text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      title="Delete entry"
                      className="p-1 rounded-md text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Clickable Expression */}
                <button
                  type="button"
                  onClick={() => onUseExpression(item.expression)}
                  title="Load expression into calculator"
                  className="w-full text-left font-mono text-xs text-zinc-500 dark:text-zinc-400 hover:text-orange-600 dark:hover:text-orange-400 truncate flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ArrowUpLeft className="w-3 h-3 opacity-0 group-hover:opacity-70 shrink-0 transition-opacity" />
                  <span className="truncate">{item.expression} =</span>
                </button>

                {/* Clickable Result */}
                <button
                  type="button"
                  onClick={() => onUseResult(item.rawValue)}
                  title="Use result in calculator"
                  className="w-full text-right font-mono text-base font-bold text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400 truncate mt-0.5 transition-colors cursor-pointer"
                >
                  {item.result}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Export & Clear Actions */}
      {history.length > 0 && (
        <div className="pt-3 mt-3 border-t border-zinc-200/80 dark:border-white/[0.07] space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onExport('csv')}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-mono bg-zinc-100 dark:bg-[#191d27] border border-zinc-200/80 dark:border-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => onExport('json')}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-mono bg-zinc-100 dark:bg-[#191d27] border border-zinc-200/80 dark:border-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Export JSON
            </button>
          </div>

          <button
            type="button"
            onClick={onClearUnpinned}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-500/8 hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {pinnedCount > 0 ? 'Clear Unpinned' : 'Clear History'}
          </button>
        </div>
      )}
    </div>
  );
}

export function HistoryDrawer({ isOpen, onClose, ...props }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
          />
          <Motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-[#12151c] border-l border-zinc-200 dark:border-white/10 z-50 p-5 shadow-2xl lg:hidden"
          >
            <HistoryContent {...props} onClose={onClose} isDrawer />
          </Motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
