import { useState, useEffect, useCallback } from 'react';

const HISTORY_KEY = 'axiom_calc_history_v2';
const MAX_HISTORY = 100;

export function useHistory() {
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const addEntry = useCallback(({ expression, result, rawValue, mode = 'standard' }) => {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression,
      result,
      rawValue: rawValue ?? result,
      mode,
      pinned: false,
      timestamp: Date.now(),
    };

    setHistory((prev) => {
      // Avoid immediate duplicate back-to-back identical entries
      if (
        prev.length > 0 &&
        prev[0].expression === entry.expression &&
        prev[0].result === entry.result &&
        prev[0].mode === entry.mode
      ) {
        return prev;
      }
      const next = [entry, ...prev];
      // Preserve pinned items even if over MAX_HISTORY
      const pinned = next.filter((item) => item.pinned);
      const unpinned = next.filter((item) => !item.pinned).slice(0, Math.max(0, MAX_HISTORY - pinned.length));
      return [...pinned, ...unpinned].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.timestamp - a.timestamp;
      });
    });
  }, []);

  const togglePin = useCallback((id) => {
    setHistory((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.timestamp - a.timestamp;
        })
    );
  }, []);

  const removeEntry = useCallback((id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearUnpinned = useCallback(() => {
    setHistory((prev) => prev.filter((item) => item.pinned));
  }, []);

  const clearAll = useCallback(() => {
    setHistory([]);
  }, []);

  const exportHistory = useCallback(
    (format = 'json') => {
      if (history.length === 0) return;

      let content = '';
      let mime = 'application/json';
      let ext = 'json';

      if (format === 'csv') {
        const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const header = ['Timestamp', 'Mode', 'Pinned', 'Expression', 'Result'].join(',');
        const rows = history.map((item) =>
          [
            escapeCsv(new Date(item.timestamp).toISOString()),
            escapeCsv(item.mode),
            item.pinned ? 'true' : 'false',
            escapeCsv(item.expression),
            escapeCsv(item.result),
          ].join(',')
        );
        content = [header, ...rows].join('\n');
        mime = 'text/csv;charset=utf-8;';
        ext = 'csv';
      } else {
        content = JSON.stringify(history, null, 2);
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `axiom-history-${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    [history]
  );

  return {
    history,
    addEntry,
    togglePin,
    removeEntry,
    clearUnpinned,
    clearAll,
    exportHistory,
  };
}
