import { motion as Motion, AnimatePresence } from 'framer-motion';
import { X, Keyboard, FunctionSquare } from 'lucide-react';

const SHORTCUT_GROUPS = [
  {
    title: 'Mode Navigation',
    items: [
      { keys: ['Alt', '1'], desc: 'Standard Mode' },
      { keys: ['Alt', '2'], desc: 'Scientific Mode' },
      { keys: ['Alt', '3'], desc: '2D Graphing Studio' },
      { keys: ['Alt', '4'], desc: 'Programmer Mode' },
      { keys: ['?'], desc: 'Open this reference' },
    ],
  },
  {
    title: 'Calculator Controls',
    items: [
      { keys: ['Enter', '='], desc: 'Evaluate expression' },
      { keys: ['Backspace'], desc: 'Delete last token / function' },
      { keys: ['Esc'], desc: 'Clear expression' },
      { keys: ['^', '!'], desc: 'Exponentiation & Factorial' },
      { keys: ['( )'], desc: 'Nested grouping (PEMDAS)' },
    ],
  },
];

const SYNTAX_EXAMPLES = [
  { expr: '2pi * 5', note: 'Implicit multiplication' },
  { expr: 'r = 7', note: 'Assign custom variable' },
  { expr: 'pi * r^2', note: 'Use variable in formula' },
  { expr: 'ncr(10, 3)', note: 'Combinations / npr(n, r)' },
  { expr: 'a * sin(b * x)', note: 'Auto-sliders in Graphing' },
];

export default function ShortcutsModal({ isOpen, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
          />

          <Motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-lg studio-panel p-5 sm:p-6 z-10 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-orange-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Shortcuts &amp; Engine Reference
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SHORTCUT_GROUPS.map((group) => (
                  <div key={group.title} className="space-y-2">
                    <h3 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                      {group.title}
                    </h3>
                    <div className="space-y-1.5">
                      {group.items.map((item) => (
                        <div
                          key={item.desc}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-zinc-600 dark:text-zinc-300">{item.desc}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {item.keys.map((k) => (
                              <kbd
                                key={k}
                                className="px-1.5 py-0.5 rounded-md font-mono text-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-300/80 dark:border-white/10 text-zinc-700 dark:text-zinc-200"
                              >
                                {k}
                              </kbd>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-200/80 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  <FunctionSquare className="w-3.5 h-3.5 text-orange-500" />
                  Parser Capabilities (Zero eval)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SYNTAX_EXAMPLES.map((ex) => (
                    <div
                      key={ex.expr}
                      className="p-2 rounded-lg bg-zinc-100/80 dark:bg-[#161a24] border border-zinc-200/70 dark:border-white/[0.06]"
                    >
                      <div className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {ex.expr}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {ex.note}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
