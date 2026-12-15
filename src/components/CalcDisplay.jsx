import { useState, useRef } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, Code2, Plus, X, AlertCircle } from 'lucide-react';
import { formatResult, formatRawNumber } from '../engine/index.js';

function AstNodeView({ node, depth = 0 }) {
  if (!node) return null;

  const indent = depth * 12;

  if (node.type === 'NumberLiteral') {
    return (
      <div style={{ paddingLeft: indent }} className="text-emerald-600 dark:text-emerald-400">
        Num({node.value})
      </div>
    );
  }

  if (node.type === 'Identifier') {
    return (
      <div style={{ paddingLeft: indent }} className="text-sky-600 dark:text-sky-400">
        Var({node.name})
      </div>
    );
  }

  if (node.type === 'UnaryOp' || node.type === 'PostfixOp') {
    return (
      <div>
        <div style={{ paddingLeft: indent }} className="text-amber-600 dark:text-amber-400">
          {node.type}({node.operator})
        </div>
        <AstNodeView node={node.operand} depth={depth + 1} />
      </div>
    );
  }

  if (node.type === 'BinaryOp') {
    return (
      <div>
        <div style={{ paddingLeft: indent }} className="text-orange-600 dark:text-orange-400">
          BinaryOp(&quot;{node.operator}&quot;)
        </div>
        <AstNodeView node={node.left} depth={depth + 1} />
        <AstNodeView node={node.right} depth={depth + 1} />
      </div>
    );
  }

  if (node.type === 'FunctionCall') {
    return (
      <div>
        <div style={{ paddingLeft: indent }} className="text-violet-600 dark:text-violet-400">
          Call({node.name})
        </div>
        {node.args.map((arg, idx) => (
          <AstNodeView key={idx} node={arg} depth={depth + 1} />
        ))}
      </div>
    );
  }

  if (node.type === 'Assignment') {
    return (
      <div>
        <div style={{ paddingLeft: indent }} className="text-rose-600 dark:text-rose-400">
          Assign({node.name})
        </div>
        <AstNodeView node={node.value} depth={depth + 1} />
      </div>
    );
  }

  return null;
}

export default function CalcDisplay({
  mode,
  expression,
  lastEquation,
  livePreview,
  liveValid,
  liveTokens,
  liveAst,
  error,
  justEvaluated,
  angleMode,
  toggleAngleMode,
  memory,
  variables,
  onSetVariable,
  onDeleteVariable,
  onInsertToken,
  onExpressionChange,
  onEvaluate,
}) {
  const [copied, setCopied] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [addingVar, setAddingVar] = useState(false);
  const [varName, setVarName] = useState('');
  const [varVal, setVarVal] = useState('');
  const inputRef = useRef(null);

  const copyValue = () => {
    const text = liveValid ? livePreview : expression || '0';
    navigator.clipboard?.writeText(text.replace(/,/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleAddVarSubmit = (e) => {
    e.preventDefault();
    if (onSetVariable(varName, varVal)) {
      setVarName('');
      setVarVal('');
      setAddingVar(false);
    }
  };

  const varEntries = Object.entries(variables || {});

  return (
    <div className="space-y-3">
      {/* Main Instrument Display */}
      <div className="studio-inset p-4 sm:p-5 relative overflow-hidden">
        {/* Top Meta Bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {mode === 'scientific' && (
              <button
                type="button"
                onClick={toggleAngleMode}
                title="Toggle Degrees / Radians"
                className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold tracking-wider
                           bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25
                           hover:bg-orange-500/20 transition-colors cursor-pointer"
              >
                {angleMode}
              </button>
            )}

            {memory !== null && (
              <span
                title={`Memory Register: ${formatResult(memory)}`}
                className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium
                           bg-sky-500/12 text-sky-600 dark:text-sky-400 border border-sky-500/25"
              >
                M = {formatResult(memory)}
              </span>
            )}

            {mode === 'standard' && memory === null && (
              <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                PEMDAS Engine
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowInspector((v) => !v)}
              title="Toggle Live Lexer & AST Parser Inspector"
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                showInspector
                  ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30'
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AST</span>
            </button>

            <button
              type="button"
              onClick={copyValue}
              title="Copy result"
              className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Previous Equation Breadcrumb */}
        <div className="min-h-[20px] text-right font-mono text-xs sm:text-sm text-zinc-400 dark:text-zinc-500 truncate mb-1">
          {lastEquation ? `${lastEquation} =` : ''}
        </div>

        {/* Editable Formula Input */}
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={expression}
            onChange={(e) => onExpressionChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onEvaluate();
              }
            }}
            placeholder="0"
            aria-label="Mathematical expression input"
            spellCheck={false}
            autoComplete="off"
            className={`w-full bg-transparent text-right font-mono font-semibold tracking-tight outline-none transition-all
              placeholder:text-zinc-300 dark:placeholder:text-zinc-600
              ${
                expression.length > 22
                  ? 'text-xl sm:text-2xl'
                  : expression.length > 14
                  ? 'text-2xl sm:text-3xl'
                  : 'text-3xl sm:text-4xl'
              }
              ${
                justEvaluated
                  ? 'text-zinc-950 dark:text-white'
                  : 'text-zinc-800 dark:text-zinc-100'
              }`}
          />
        </div>

        {/* Live Preview or Error Strip */}
        <div className="min-h-[28px] mt-2 flex items-center justify-end">
          {error ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-500/12 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-mono">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : liveValid && !justEvaluated && expression.trim() !== livePreview.replace(/,/g, '') ? (
            <div className="font-mono text-base sm:text-lg text-zinc-500 dark:text-zinc-400 truncate">
              = <span className="text-orange-600 dark:text-orange-400 font-medium">{livePreview}</span>
            </div>
          ) : (
            <div className="text-[11px] font-mono text-zinc-400/70 dark:text-zinc-600">
              {mode === 'scientific' ? 'Tip: type formulas or define variables like r = 7' : 'Enter to evaluate'}
            </div>
          )}
        </div>

        {/* Optional Live Lexer & AST Inspector */}
        <AnimatePresence>
          {showInspector && (
            <Motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 pt-3 border-t border-zinc-200/80 dark:border-white/[0.07] space-y-2.5 text-left">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                    Token Stream (Lexer)
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {liveTokens && liveTokens.filter((t) => t.type !== 'EOF').length > 0 ? (
                      liveTokens
                        .filter((t) => t.type !== 'EOF')
                        .map((tok, i) => (
                          <span
                            key={i}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                              tok.implicit
                                ? 'bg-orange-500/10 border-orange-500/30 text-orange-600 dark:text-orange-400'
                                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            <span className="opacity-50">{tok.type.slice(0, 3)}:</span>
                            {tok.raw}
                            {tok.implicit ? ' (imp)' : ''}
                          </span>
                        ))
                    ) : (
                      <span className="text-[11px] font-mono text-zinc-400">Type an expression to inspect tokens…</span>
                    )}
                  </div>
                </div>

                {liveAst && (
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                      Recursive Descent AST
                    </div>
                    <div className="p-2.5 rounded-lg bg-white/80 dark:bg-black/30 border border-zinc-200/70 dark:border-white/[0.06] font-mono text-[11px] leading-relaxed max-h-36 overflow-y-auto">
                      <AstNodeView node={liveAst} />
                    </div>
                  </div>
                )}
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Variables Chip Bar (Scientific Mode) */}
      {mode === 'scientific' && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1">
            Vars:
          </span>
          {varEntries.map(([name, val]) => (
            <div
              key={name}
              className="inline-flex items-center rounded-lg bg-zinc-100 dark:bg-[#191d27] border border-zinc-200/80 dark:border-white/[0.08] text-xs font-mono overflow-hidden"
            >
              <button
                type="button"
                onClick={() => onInsertToken(name, 'number')}
                title={`Insert ${name} (${formatRawNumber(val)})`}
                className="px-2 py-1 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <span className="text-orange-600 dark:text-orange-400 font-semibold">{name}</span>
                <span className="text-zinc-400 mx-1">=</span>
                <span className="text-zinc-700 dark:text-zinc-300">{formatResult(val, { precision: 6 })}</span>
              </button>
              {name !== 'ans' && (
                <button
                  type="button"
                  onClick={() => onDeleteVariable(name)}
                  aria-label={`Delete variable ${name}`}
                  className="px-1.5 py-1 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          {!addingVar ? (
            <button
              type="button"
              onClick={() => setAddingVar(true)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-mono text-zinc-500 dark:text-zinc-400
                         border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-orange-500/50 hover:text-orange-500 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              var
            </button>
          ) : (
            <form onSubmit={handleAddVarSubmit} className="inline-flex items-center gap-1">
              <input
                type="text"
                value={varName}
                onChange={(e) => setVarName(e.target.value)}
                placeholder="name"
                className="w-14 px-2 py-0.5 text-xs font-mono rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 outline-none focus:border-orange-500"
                autoFocus
              />
              <span className="text-xs font-mono text-zinc-400">=</span>
              <input
                type="number"
                step="any"
                value={varVal}
                onChange={(e) => setVarVal(e.target.value)}
                placeholder="val"
                className="w-16 px-2 py-0.5 text-xs font-mono rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                className="px-2 py-0.5 text-xs font-mono rounded-md bg-orange-500 text-white hover:bg-orange-600 cursor-pointer"
              >
                Set
              </button>
              <button
                type="button"
                onClick={() => setAddingVar(false)}
                className="p-0.5 text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
