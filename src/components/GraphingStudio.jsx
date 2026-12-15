import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Play,
  Pause,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { compileExpression, evaluateAST, formatResult } from '../engine/index.js';

const CURVE_COLORS = [
  '#f97316', // Orange
  '#0ea5e9', // Sky
  '#10b981', // Emerald
  '#a855f7', // Violet
  '#ec4899', // Pink
  '#eab308', // Amber
];

const PRESETS = [
  { label: 'Harmonic Wave', expr: 'a * sin(b * x)' },
  { label: 'Damped Oscillation', expr: '3 * e^(-0.15 * x^2) * cos(3 * x)' },
  { label: 'Cubic Curve', expr: '0.2 * x^3 - 2 * x' },
  { label: 'Asymptote 1/x', expr: '2 / x' },
  { label: 'Gaussian Bell', expr: '4 * e^(-x^2 / 4)' },
  { label: 'Tangent', expr: 'tan(x)' },
];

const INITIAL_VIEWPORT = {
  centerX: 0,
  centerY: 0,
  scale: 46, // pixels per mathematical unit
};

function getNiceStep(pixelsPerUnit, minPixelSpacing = 64) {
  const rawStep = minPixelSpacing / pixelsPerUnit;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / pow10;
  if (norm <= 1) return pow10;
  if (norm <= 2) return 2 * pow10;
  if (norm <= 5) return 5 * pow10;
  return 10 * pow10;
}

function formatTickLabel(val, trigGrid = false) {
  if (Math.abs(val) < 1e-10) return '0';
  if (trigGrid) {
    const ratio = val / Math.PI;
    const roundedHalf = Math.round(ratio * 2);
    if (Math.abs(ratio * 2 - roundedHalf) < 0.02) {
      if (roundedHalf === 0) return '0';
      if (roundedHalf === 2) return 'π';
      if (roundedHalf === -2) return '-π';
      if (roundedHalf % 2 === 0) return `${roundedHalf / 2}π`;
      if (roundedHalf === 1) return 'π/2';
      if (roundedHalf === -1) return '-π/2';
      return `${roundedHalf}π/2`;
    }
  }
  const abs = Math.abs(val);
  if (abs >= 10000 || (abs > 0 && abs < 0.001)) {
    return val.toExponential(1);
  }
  return Number(val.toPrecision(4)).toString();
}

export default function GraphingStudio({ isDark }) {
  const [functions, setFunctions] = useState([
    { id: 'fn-1', expr: 'a * sin(b * x)', color: CURVE_COLORS[0], visible: true },
    { id: 'fn-2', expr: '0.2 * x^2 - 2.5', color: CURVE_COLORS[1], visible: true },
  ]);

  const [params, setParams] = useState({ a: 2, b: 1 });
  const [animatingParam, setAnimatingParam] = useState(null);
  const [viewport, setViewport] = useState(INITIAL_VIEWPORT);
  const [angleMode, setAngleMode] = useState('RAD');
  const [trigGrid, setTrigGrid] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 640, height: 420 });
  const [hoverPos, setHoverPos] = useState(null);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const dragRef = useRef(null);
  const animDirRef = useRef(1);

  // Compile all functions into ASTs once per expression change
  const compiledFunctions = useMemo(() => {
    return functions.map((fn) => ({
      ...fn,
      compiled: compileExpression(fn.expr),
    }));
  }, [functions]);

  // Discover all free parameters across visible functions (e.g., a, b, k)
  const detectedParams = useMemo(() => {
    const set = new Set();
    compiledFunctions.forEach((fn) => {
      fn.compiled.freeVariables.forEach((v) => set.add(v));
    });
    return Array.from(set);
  }, [compiledFunctions]);

  // Ensure every detected parameter has a default numeric value
  const activeParams = useMemo(() => {
    const merged = { ...params };
    detectedParams.forEach((name) => {
      if (typeof merged[name] !== 'number' || Number.isNaN(merged[name])) {
        merged[name] = 1;
      }
    });
    return merged;
  }, [params, detectedParams]);

  // Animate a parameter smoothly when user clicks Play on a slider
  useEffect(() => {
    if (!animatingParam || !detectedParams.includes(animatingParam)) return;
    let rafId;
    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      setParams((prev) => {
        const curr = prev[animatingParam] ?? 1;
        let next = curr + animDirRef.current * dt * 2.2;
        if (next >= 5) {
          next = 5;
          animDirRef.current = -1;
        } else if (next <= -5) {
          next = -5;
          animDirRef.current = 1;
        }
        return { ...prev, [animatingParam]: Number(next.toFixed(2)) };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [animatingParam, detectedParams]);

  // Observe container size for crisp High-DPI rendering
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, Math.floor(entry.contentRect.width));
        const h = Math.max(320, Math.floor(entry.contentRect.height));
        setCanvasSize({ width: w, height: h });
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Coordinate conversions
  const screenToMathX = useCallback(
    (sx) => viewport.centerX + (sx - canvasSize.width / 2) / viewport.scale,
    [viewport.centerX, viewport.scale, canvasSize.width]
  );

  const screenToMathY = useCallback(
    (sy) => viewport.centerY - (sy - canvasSize.height / 2) / viewport.scale,
    [viewport.centerY, viewport.scale, canvasSize.height]
  );

  const mathToScreenX = useCallback(
    (mx) => canvasSize.width / 2 + (mx - viewport.centerX) * viewport.scale,
    [viewport.centerX, viewport.scale, canvasSize.width]
  );

  const mathToScreenY = useCallback(
    (my) => canvasSize.height / 2 - (my - viewport.centerY) * viewport.scale,
    [viewport.centerY, viewport.scale, canvasSize.height]
  );

  // Evaluate curves at hovered X for live crosshair HUD
  const traceData = useMemo(() => {
    if (!hoverPos) return null;
    const xVal = screenToMathX(hoverPos.x);
    const samples = compiledFunctions
      .filter((fn) => fn.visible && fn.compiled.ast && !fn.compiled.error)
      .map((fn) => {
        try {
          const { value } = evaluateAST(fn.compiled.ast, {
            variables: { ...activeParams, x: xVal },
            angleMode,
          });
          return {
            id: fn.id,
            expr: fn.expr,
            color: fn.color,
            y: Number.isFinite(value) ? value : null,
            sy: Number.isFinite(value) ? mathToScreenY(value) : null,
          };
        } catch {
          return { id: fn.id, expr: fn.expr, color: fn.color, y: null, sy: null };
        }
      });

    return { x: xVal, sx: hoverPos.x, samples };
  }, [hoverPos, screenToMathX, mathToScreenY, compiledFunctions, activeParams, angleMode]);

  // Main Canvas Draw Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = canvasSize;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background fill
    ctx.fillStyle = isDark ? '#0e1117' : '#fafaf7';
    ctx.fillRect(0, 0, width, height);

    const xMin = screenToMathX(0);
    const xMax = screenToMathX(width);
    const yMin = screenToMathY(height);
    const yMax = screenToMathY(0);

    const xStep = trigGrid ? Math.PI / 2 : getNiceStep(viewport.scale, 68);
    const yStep = getNiceStep(viewport.scale, 64);

    // Minor grid lines
    const drawGridLines = (stepX, stepY, color, lineWidth) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();

      const startX = Math.floor(xMin / stepX) * stepX;
      for (let x = startX; x <= xMax + stepX; x += stepX) {
        const sx = mathToScreenX(x);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, height);
      }

      const startY = Math.floor(yMin / stepY) * stepY;
      for (let y = startY; y <= yMax + stepY; y += stepY) {
        const sy = mathToScreenY(y);
        ctx.moveTo(0, sy);
        ctx.lineTo(width, sy);
      }
      ctx.stroke();
    };

    drawGridLines(
      xStep / 2,
      yStep / 2,
      isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)',
      1
    );
    drawGridLines(
      xStep,
      yStep,
      isDark ? 'rgba(255,255,255,0.075)' : 'rgba(15,23,42,0.085)',
      1
    );

    // Primary Axes (X=0, Y=0)
    const originX = mathToScreenX(0);
    const originY = mathToScreenY(0);

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (originX >= 0 && originX <= width) {
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, height);
    }
    if (originY >= 0 && originY <= height) {
      ctx.moveTo(0, originY);
      ctx.lineTo(width, originY);
    }
    ctx.stroke();

    // Axis Tick Labels
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = isDark ? 'rgba(161,161,170,0.85)' : 'rgba(82,82,91,0.85)';

    const clampedAxisY = Math.min(Math.max(originY + 14, 16), height - 8);
    const startXTick = Math.floor(xMin / xStep) * xStep;
    ctx.textAlign = 'center';
    for (let x = startXTick; x <= xMax + xStep; x += xStep) {
      if (Math.abs(x) < xStep * 0.01) continue;
      const sx = mathToScreenX(x);
      if (sx < 18 || sx > width - 18) continue;
      ctx.fillText(formatTickLabel(x, trigGrid), sx, clampedAxisY);
    }

    const clampedAxisX = Math.min(Math.max(originX - 8, 28), width - 8);
    const startYTick = Math.floor(yMin / yStep) * yStep;
    ctx.textAlign = 'right';
    for (let y = startYTick; y <= yMax + yStep; y += yStep) {
      if (Math.abs(y) < yStep * 0.01) continue;
      const sy = mathToScreenY(y);
      if (sy < 14 || sy > height - 14) continue;
      ctx.fillText(formatTickLabel(y, false), clampedAxisX, sy + 3);
    }

    // Plot each visible function curve with asymptote break detection
    const sampleStep = 1.5;
    const maxJumpPx = height * 0.85;

    compiledFunctions.forEach((fn) => {
      if (!fn.visible || !fn.compiled.ast || fn.compiled.error) return;

      ctx.strokeStyle = fn.color;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      let penDown = false;
      let prevSy = null;

      for (let sx = 0; sx <= width; sx += sampleStep) {
        const mx = screenToMathX(sx);
        let my;
        try {
          const evalRes = evaluateAST(fn.compiled.ast, {
            variables: { ...activeParams, x: mx },
            angleMode,
          });
          my = evalRes.value;
        } catch {
          my = NaN;
        }

        if (!Number.isFinite(my)) {
          penDown = false;
          prevSy = null;
          continue;
        }

        const sy = mathToScreenY(my);

        // Guard against vertical asymptote spikes (e.g., tan(x) or 1/x)
        if (sy < -height * 2 || sy > height * 3) {
          penDown = false;
          prevSy = null;
          continue;
        }

        if (penDown && prevSy !== null && Math.abs(sy - prevSy) > maxJumpPx) {
          penDown = false;
        }

        if (!penDown) {
          ctx.moveTo(sx, sy);
          penDown = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevSy = sy;
      }

      ctx.stroke();
    });

    // Crosshair & snapped trace dots
    if (traceData) {
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(traceData.sx, 0);
      ctx.lineTo(traceData.sx, height);
      ctx.stroke();
      ctx.restore();

      traceData.samples.forEach((s) => {
        if (s.sy === null || s.sy < -10 || s.sy > height + 10) return;
        ctx.beginPath();
        ctx.arc(traceData.sx, s.sy, 5, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isDark ? '#0e1117' : '#ffffff';
        ctx.stroke();
      });
    }
  }, [
    canvasSize,
    isDark,
    viewport,
    trigGrid,
    compiledFunctions,
    activeParams,
    angleMode,
    screenToMathX,
    screenToMathY,
    mathToScreenX,
    mathToScreenY,
    traceData,
  ]);

  // Pointer Panning
  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      centerX: viewport.centerX,
      centerY: viewport.centerY,
    };
  };

  const handlePointerMove = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setHoverPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }

    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setViewport((prev) => ({
      ...prev,
      centerX: dragRef.current.centerX - dx / prev.scale,
      centerY: dragRef.current.centerY + dy / prev.scale,
    }));
  };

  const handlePointerUp = (e) => {
    if (dragRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragRef.current = null;
    }
  };

  // Smooth Wheel Zoom centered at pointer
  const handleWheel = (e) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;

    setViewport((prev) => {
      const nextScale = Math.min(Math.max(prev.scale * factor, 8), 400);
      const mathXBefore = prev.centerX + (pointerX - canvasSize.width / 2) / prev.scale;
      const mathYBefore = prev.centerY - (pointerY - canvasSize.height / 2) / prev.scale;

      const nextCenterX = mathXBefore - (pointerX - canvasSize.width / 2) / nextScale;
      const nextCenterY = mathYBefore + (pointerY - canvasSize.height / 2) / nextScale;

      return { centerX: nextCenterX, centerY: nextCenterY, scale: nextScale };
    });
  };

  const zoomBy = (factor) => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.min(Math.max(prev.scale * factor, 8), 400),
    }));
  };

  const addFunction = (expr = '') => {
    if (functions.length >= 6) return;
    const usedColors = new Set(functions.map((f) => f.color));
    const nextColor = CURVE_COLORS.find((c) => !usedColors.has(c)) || CURVE_COLORS[functions.length % CURVE_COLORS.length];
    setFunctions((prev) => [
      ...prev,
      { id: `fn-${Date.now()}`, expr, color: nextColor, visible: true },
    ]);
  };

  const updateFunction = (id, patch) => {
    setFunctions((prev) => prev.map((fn) => (fn.id === id ? { ...fn, ...patch } : fn)));
  };

  const removeFunction = (id) => {
    setFunctions((prev) => prev.filter((fn) => fn.id !== id));
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `axiom-graph-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="space-y-4">
      {/* Canvas Stage */}
      <div className="studio-inset overflow-hidden relative">
        {/* Top Floating Controls */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setAngleMode((m) => (m === 'RAD' ? 'DEG' : 'RAD'))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-orange-600 dark:text-orange-400 shadow-xs cursor-pointer"
            >
              {angleMode}
            </button>
            <button
              type="button"
              onClick={() => setTrigGrid((t) => !t)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold backdrop-blur-md border shadow-xs transition-colors cursor-pointer ${
                trigGrid
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-white/90 dark:bg-[#12151c]/90 border-zinc-200/80 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              π Grid
            </button>
          </div>

          <div className="flex items-center gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={() => zoomBy(1.25)}
              title="Zoom In"
              className="p-1.5 rounded-lg bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:text-orange-500 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomBy(0.8)}
              title="Zoom Out"
              className="p-1.5 rounded-lg bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:text-orange-500 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport(INITIAL_VIEWPORT)}
              title="Reset Viewport"
              className="p-1.5 rounded-lg bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:text-orange-500 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={exportPng}
              title="Export Graph as PNG"
              className="p-1.5 rounded-lg bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:text-orange-500 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Coordinate Plane */}
        <div
          ref={containerRef}
          className="w-full h-[340px] sm:h-[390px] relative touch-none select-none cursor-crosshair"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoverPos(null);
              dragRef.current = null;
            }}
            onWheel={handleWheel}
            className="w-full h-full block"
          />

          {/* Floating Crosshair Readout HUD */}
          {traceData && (
            <div className="absolute bottom-3 left-3 z-10 pointer-events-none px-3 py-2 rounded-xl bg-white/90 dark:bg-[#12151c]/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 shadow-sm font-mono text-[11px] space-y-1 max-w-[240px]">
              <div className="text-zinc-500 dark:text-zinc-400">
                x = <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{formatResult(traceData.x, { precision: 4 })}</span>
              </div>
              {traceData.samples.map((s, idx) => (
                <div key={s.id} className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-zinc-400">f{idx + 1}:</span>
                  <span className="text-zinc-800 dark:text-zinc-100 font-semibold truncate">
                    {s.y === null ? 'undef' : formatResult(s.y, { precision: 4 })}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Drag / Zoom Hint */}
          {!traceData && (
            <div className="absolute bottom-3 right-3 pointer-events-none text-[10px] font-mono text-zinc-400/80 dark:text-zinc-500 bg-white/70 dark:bg-[#12151c]/70 px-2 py-1 rounded-md backdrop-blur-xs">
              Drag to pan · Scroll to zoom · Hover to trace
            </div>
          )}
        </div>
      </div>

      {/* Equations Editor + Auto-Detected Parameter Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {/* Equations List */}
        <div className={`${detectedParams.length > 0 ? 'md:col-span-3' : 'md:col-span-5'} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Functions f(x)
            </span>
            <button
              type="button"
              onClick={() => addFunction('')}
              disabled={functions.length >= 6}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-orange-500/12 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Curve
            </button>
          </div>

          <div className="space-y-2">
            {compiledFunctions.map((fn, idx) => (
              <div
                key={fn.id}
                className="flex items-center gap-2 p-2 rounded-xl bg-zinc-100/80 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/[0.07]"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 ml-1"
                  style={{ backgroundColor: fn.color, opacity: fn.visible ? 1 : 0.3 }}
                />
                <span className="font-mono text-xs text-zinc-400 shrink-0">
                  f<sub>{idx + 1}</sub>(x) =
                </span>
                <input
                  type="text"
                  value={fn.expr}
                  onChange={(e) => updateFunction(fn.id, { expr: e.target.value })}
                  placeholder="e.g. sin(x) * x"
                  spellCheck={false}
                  className="flex-1 min-w-0 bg-transparent font-mono text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder:text-zinc-400"
                />
                {fn.compiled.error && fn.expr.trim() && (
                  <span title={fn.compiled.error} className="text-rose-500 shrink-0">
                    <AlertCircle className="w-4 h-4" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => updateFunction(fn.id, { visible: !fn.visible })}
                  aria-label="Toggle curve visibility"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {fn.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                {functions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeFunction(fn.id)}
                    aria-label="Remove curve"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Parameter Sliders */}
        {detectedParams.length > 0 && (
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Live Parameters
              </span>
              <span className="text-[10px] font-mono text-orange-500">Auto-detected</span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-100/80 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/[0.07] space-y-3">
              {detectedParams.map((param) => {
                const val = activeParams[param] ?? 1;
                const isPlaying = animatingParam === param;
                return (
                  <div key={param} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAnimatingParam(isPlaying ? null : param)}
                          title={isPlaying ? 'Pause animation' : 'Animate parameter'}
                          className={`p-1 rounded-md transition-colors cursor-pointer ${
                            isPlaying
                              ? 'bg-orange-500 text-white'
                              : 'bg-white dark:bg-zinc-800 text-zinc-500 hover:text-orange-500'
                          }`}
                        >
                          {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        </button>
                        <span className="font-semibold text-orange-600 dark:text-orange-400">{param}</span>
                      </div>
                      <span className="text-zinc-700 dark:text-zinc-300 font-semibold">{val.toFixed(2)}</span>
                    </div>

                    <input
                      type="range"
                      min="-5"
                      max="5"
                      step="0.05"
                      value={val}
                      onChange={(e) => {
                        setAnimatingParam(null);
                        setParams((prev) => ({ ...prev, [param]: Number(e.target.value) }));
                      }}
                      className="w-full studio-slider"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quick Presets Strip */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 mr-1">
          <Sparkles className="w-3 h-3 text-orange-500" />
          Presets:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setFunctions((prev) =>
                prev.map((fn, idx) => (idx === 0 ? { ...fn, expr: preset.expr, visible: true } : fn))
              );
            }}
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-zinc-100 dark:bg-[#191d27] border border-zinc-200/80 dark:border-white/[0.07]
                       text-zinc-600 dark:text-zinc-300 hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400 transition-colors cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
