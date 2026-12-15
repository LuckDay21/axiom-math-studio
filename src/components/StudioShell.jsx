import { useState, useEffect, useCallback } from 'react';
import { motion as Motion } from 'framer-motion';
import {
  Calculator as CalcIcon,
  FlaskConical,
  TrendingUp,
  Binary,
  Sun,
  Moon,
  History as HistoryIcon,
  Keyboard,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme.js';
import { useHistory } from '../hooks/useHistory.js';
import { useCalculator } from '../hooks/useCalculator.js';
import CalcDisplay from './CalcDisplay.jsx';
import StandardKeypad from './StandardKeypad.jsx';
import ScientificKeypad from './ScientificKeypad.jsx';
import GraphingStudio from './GraphingStudio.jsx';
import ProgrammerView from './ProgrammerView.jsx';
import { HistoryContent, HistoryDrawer } from './HistoryPanel.jsx';
import ShortcutsModal from './ShortcutsModal.jsx';

const MODES = [
  { id: 'standard', label: 'Standard', icon: CalcIcon, shortcut: 'Alt+1' },
  { id: 'scientific', label: 'Scientific', icon: FlaskConical, shortcut: 'Alt+2' },
  { id: 'graphing', label: 'Graphing', icon: TrendingUp, shortcut: 'Alt+3' },
  { id: 'programmer', label: 'Programmer', icon: Binary, shortcut: 'Alt+4' },
];

export default function StudioShell() {
  const { isDark, toggleTheme } = useTheme();
  const [mode, setMode] = useState('scientific');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showDesktopHistory, setShowDesktopHistory] = useState(true);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const {
    history,
    addEntry,
    togglePin,
    removeEntry,
    clearUnpinned,
    exportHistory,
  } = useHistory();

  const calc = useCalculator({
    onRecordHistory: addEntry,
    mode: mode === 'standard' ? 'standard' : 'scientific',
  });

  // Load history item into calculator and switch back if in graphing/programmer
  const handleUseExpression = useCallback(
    (expr) => {
      if (mode === 'graphing' || mode === 'programmer') {
        setMode('scientific');
      }
      calc.loadFromHistory(expr);
      setIsDrawerOpen(false);
    },
    [mode, calc]
  );

  const handleUseResult = useCallback(
    (rawVal) => {
      if (mode === 'graphing' || mode === 'programmer') {
        setMode('scientific');
      }
      calc.appendToken(String(rawVal), 'number');
      setIsDrawerOpen(false);
    },
    [mode, calc]
  );

  // Global keyboard shortcuts for mode switching, help modal, and Standard/Scientific typing
  useEffect(() => {
    const onKeyDown = (e) => {
      // Alt+1..4 switches mode anywhere
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === '1') {
          e.preventDefault();
          setMode('standard');
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          setMode('scientific');
          return;
        }
        if (e.key === '3') {
          e.preventDefault();
          setMode('graphing');
          return;
        }
        if (e.key === '4') {
          e.preventDefault();
          setMode('programmer');
          return;
        }
      }

      if (e.key === 'Escape' && showShortcuts) {
        setShowShortcuts(false);
        return;
      }

      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      if (mode !== 'standard' && mode !== 'scientific') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        calc.appendToken(e.key, 'number');
      } else if (['+', '-', '*', '/', '^'].includes(e.key)) {
        e.preventDefault();
        calc.appendToken(e.key, 'operator');
      } else if (['(', ')', '%', '!'].includes(e.key)) {
        e.preventDefault();
        calc.appendToken(e.key, 'raw');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calc.evaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        calc.deleteLast();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        calc.clearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, showShortcuts, calc]);

  const workspaceWidthClass =
    mode === 'standard'
      ? showDesktopHistory
        ? 'max-w-4xl'
        : 'max-w-md'
      : showDesktopHistory
      ? 'max-w-6xl'
      : 'max-w-4xl';

  return (
    <div className="min-h-screen dot-grid-bg flex flex-col">
      {/* Top Studio Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-white/[0.07] bg-[#f4f4f0]/85 dark:bg-[#0b0d11]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-[#191d27] border border-zinc-700/60 dark:border-orange-500/30 flex items-center justify-center relative shadow-xs">
              <span className="font-mono font-bold text-sm text-white">A</span>
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 absolute top-1.5 right-1.5" />
            </div>
            <div className="leading-tight">
              <div className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-white flex items-center gap-1.5">
                AXIOM
                <span className="hidden sm:inline-block px-1.5 py-0.2 rounded text-[9px] font-mono uppercase tracking-wider bg-orange-500/12 text-orange-600 dark:text-orange-400">
                  Studio
                </span>
              </div>
              <div className="hidden sm:block text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                AST Math &amp; Graphing
              </div>
            </div>
          </div>

          {/* Center Mode Switcher (Desktop) */}
          <nav
            aria-label="Calculator modes"
            className="hidden md:flex items-center p-1 rounded-xl bg-zinc-200/65 dark:bg-[#141821] border border-zinc-300/60 dark:border-white/[0.06]"
          >
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  title={`${m.label} (${m.shortcut})`}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {active && (
                    <Motion.span
                      layoutId="activeModePill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#222836] shadow-xs border border-zinc-200/80 dark:border-white/[0.08]"
                    />
                  )}
                  <Icon
                    className={`w-3.5 h-3.5 relative z-10 ${
                      active ? 'text-orange-500' : ''
                    }`}
                  />
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowShortcuts(true)}
              title="Keyboard Shortcuts & Reference (?)"
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Desktop History Panel Toggle */}
            <button
              type="button"
              onClick={() => setShowDesktopHistory((v) => !v)}
              title={showDesktopHistory ? 'Hide History Panel' : 'Show History Panel'}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-zinc-200/60 dark:bg-[#191d27] hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-300/60 dark:border-white/[0.07] transition-colors cursor-pointer"
            >
              {showDesktopHistory ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
              <span>History</span>
            </button>

            {/* Mobile/Tablet History Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open history drawer"
              className="lg:hidden relative p-2 rounded-xl text-zinc-600 dark:text-zinc-300 bg-zinc-200/60 dark:bg-[#191d27] border border-zinc-300/60 dark:border-white/[0.07] cursor-pointer"
            >
              <HistoryIcon className="w-4 h-4" />
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                  {history.length > 99 ? '99+' : history.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Mode Switcher Row */}
        <div className="md:hidden px-4 pb-2.5">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-zinc-200/65 dark:bg-[#141821] border border-zinc-300/60 dark:border-white/[0.06]">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#222836] text-zinc-950 dark:text-white shadow-2xs'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-orange-500' : ''}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 w-full px-4 sm:px-6 py-5 sm:py-8">
        <div className={`${workspaceWidthClass} mx-auto transition-all duration-200`}>
          <div
            className={`grid grid-cols-1 gap-5 items-start ${
              showDesktopHistory ? 'lg:grid-cols-12' : ''
            }`}
          >
            {/* Primary Calculator / Graphing Card */}
            <section
              className={`studio-panel p-4 sm:p-6 ${
                showDesktopHistory ? 'lg:col-span-8' : 'w-full'
              }`}
            >
              {(mode === 'standard' || mode === 'scientific') && (
                <div className="space-y-4">
                  <CalcDisplay
                    mode={mode}
                    expression={calc.expression}
                    lastEquation={calc.lastEquation}
                    livePreview={calc.livePreview}
                    liveValid={calc.liveValid}
                    liveTokens={calc.liveTokens}
                    liveAst={calc.liveAst}
                    error={calc.error}
                    justEvaluated={calc.justEvaluated}
                    angleMode={calc.angleMode}
                    toggleAngleMode={calc.toggleAngleMode}
                    memory={calc.memory}
                    variables={calc.variables}
                    onSetVariable={calc.setVariable}
                    onDeleteVariable={calc.deleteVariable}
                    onInsertToken={calc.appendToken}
                    onExpressionChange={calc.setExpressionDirect}
                    onEvaluate={calc.evaluate}
                  />

                  {mode === 'standard' ? (
                    <StandardKeypad
                      memory={calc.memory}
                      onMemoryClear={calc.memoryClear}
                      onMemoryRecall={calc.memoryRecall}
                      onMemoryAdd={calc.memoryAdd}
                      onMemorySubtract={calc.memorySubtract}
                      onMemoryStore={calc.memoryStore}
                      onAppend={calc.appendToken}
                      onToggleSign={calc.toggleSign}
                      onApplyUnary={calc.applyUnaryWrapper}
                      onDelete={calc.deleteLast}
                      onClear={calc.clearAll}
                      onEvaluate={calc.evaluate}
                    />
                  ) : (
                    <ScientificKeypad
                      memory={calc.memory}
                      onMemoryClear={calc.memoryClear}
                      onMemoryRecall={calc.memoryRecall}
                      onMemoryAdd={calc.memoryAdd}
                      onMemorySubtract={calc.memorySubtract}
                      onMemoryStore={calc.memoryStore}
                      onAppend={calc.appendToken}
                      onToggleSign={calc.toggleSign}
                      onApplyUnary={calc.applyUnaryWrapper}
                      onDelete={calc.deleteLast}
                      onClear={calc.clearAll}
                      onEvaluate={calc.evaluate}
                    />
                  )}
                </div>
              )}

              {mode === 'graphing' && <GraphingStudio isDark={isDark} />}

              {mode === 'programmer' && <ProgrammerView onRecordHistory={addEntry} />}
            </section>

            {/* Desktop Integrated History Panel */}
            {showDesktopHistory && (
              <aside className="hidden lg:flex flex-col studio-panel p-5 lg:col-span-4 h-[620px] sticky top-22">
                <HistoryContent
                  history={history}
                  onUseExpression={handleUseExpression}
                  onUseResult={handleUseResult}
                  onTogglePin={togglePin}
                  onRemove={removeEntry}
                  onClearUnpinned={clearUnpinned}
                  onExport={exportHistory}
                />
              </aside>
            )}
          </div>
        </div>
      </main>

      {/* Subtle Studio Footer */}
      <footer className="py-4 px-4 text-center text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
        Axiom Math Studio · Custom Recursive-Descent AST Parser · Zero <code className="text-zinc-500 dark:text-zinc-400">eval()</code>
      </footer>

      {/* Mobile/Tablet History Drawer */}
      <HistoryDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        history={history}
        onUseExpression={handleUseExpression}
        onUseResult={handleUseResult}
        onTogglePin={togglePin}
        onRemove={removeEntry}
        onClearUnpinned={clearUnpinned}
        onExport={exportHistory}
      />

      {/* Keyboard Shortcuts & Engine Reference Modal */}
      <ShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </div>
  );
}
