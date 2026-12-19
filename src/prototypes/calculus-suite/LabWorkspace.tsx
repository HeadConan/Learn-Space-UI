import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Sliders } from 'lucide-react';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from './components/InteractiveMathGraph';
import { DisplayEquation, InlineEquation } from './components/MathRender';
import {
  compileMathExpression,
  exprToLatex,
  formatQuadraticTex,
  numericDerivativeAt,
} from './mathEngine';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface LabWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type LabVisualizationMode = 'stacked' | 'overlay';

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [a, setA] = useState(0.5);
  const [b, setB] = useState(-1);
  const [c, setC] = useState(0.5);
  const [useCustomExpr, setUseCustomExpr] = useState(false);
  const [customExpr, setCustomExpr] = useState('0.5x^2 - x + 0.5');

  const [x0, setX0] = useState(1.5);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [vizMode, setVizMode] = useState<LabVisualizationMode>('stacked');

  const [viewportMain, setViewportMain] = useState<GraphViewportState>({
    centerX: 0.5,
    centerY: 0.8,
    pixelsPerUnit: 56,
  });
  const [viewportDeriv, setViewportDeriv] = useState<GraphViewportState>({
    centerX: 0.5,
    centerY: 0.4,
    pixelsPerUnit: 56,
  });

  const compiledCustom = useMemo(
    () => compileMathExpression(customExpr),
    [customExpr]
  );

  const activeFn = useMemo(() => {
    if (useCustomExpr && compiledCustom.fn) {
      const customRunner = compiledCustom.fn;
      return (x: number) => customRunner({ x });
    }
    return (x: number) => a * x * x + b * x + c;
  }, [useCustomExpr, compiledCustom, a, b, c]);

  const activeDf = useMemo(() => {
    if (useCustomExpr && compiledCustom.fn) {
      return (x: number) => numericDerivativeAt(activeFn, x);
    }
    return (x: number) => 2 * a * x + b;
  }, [useCustomExpr, compiledCustom, activeFn, a, b]);

  const quadTex = useMemo(() => formatQuadraticTex(a, b, c), [a, b, c]);
  const fx0 = activeFn(x0);
  const dfx0 = activeDf(x0);
  const criticalX = !useCustomExpr && Math.abs(a) > 1e-4 ? -b / (2 * a) : null;

  // Keep synchronized horizontal center when panning in stacked mode
  const handleMainViewportChange = (next: GraphViewportState) => {
    setViewportMain(next);
    setViewportDeriv((prev) => ({
      ...prev,
      centerX: next.centerX,
      pixelsPerUnit: next.pixelsPerUnit,
    }));
  };

  const handleDerivViewportChange = (next: GraphViewportState) => {
    setViewportDeriv(next);
    setViewportMain((prev) => ({
      ...prev,
      centerX: next.centerX,
      pixelsPerUnit: next.pixelsPerUnit,
    }));
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="lab"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 overflow-y-auto px-5 sm:px-8 py-5">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Synchronized Experiment Visualization Bench */}
          <section className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                  P04 · Function & Derivative Coupling
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1] mt-0.5">
                  Quadratic & Tangent Laboratory
                </h1>
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-xl border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/80 dark:bg-[#111116]/85"
                role="group"
                aria-label="Visualization mode"
              >
                <button
                  type="button"
                  onClick={() => setVizMode('stacked')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    vizMode === 'stacked'
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  Linked Dual Axes
                </button>
                <button
                  type="button"
                  onClick={() => setVizMode('overlay')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    vizMode === 'overlay'
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  Single Overlay
                </button>
              </div>
            </div>

            {vizMode === 'stacked' ? (
              <div className="space-y-3">
                <InteractiveMathGraph
                  fn={activeFn}
                  df={activeDf}
                  primaryLabel="f(x)"
                  x0={x0}
                  onChangeX0={setX0}
                  showTangent={true}
                  viewport={viewportMain}
                  onChangeViewport={handleMainViewportChange}
                  hoverX={hoverX}
                  onHoverXChange={setHoverX}
                  height={285}
                  compact={true}
                />
                <InteractiveMathGraph
                  fn={activeDf}
                  primaryLabel="f'(x) Derivative Slope"
                  x0={x0}
                  onChangeX0={setX0}
                  showTangent={false}
                  viewport={viewportDeriv}
                  onChangeViewport={handleDerivViewportChange}
                  hoverX={hoverX}
                  onHoverXChange={setHoverX}
                  height={215}
                  compact={true}
                />
              </div>
            ) : (
              <InteractiveMathGraph
                fn={activeFn}
                df={activeDf}
                secondaryFn={activeDf}
                primaryLabel="f(x)"
                secondaryLabel="f'(x)"
                x0={x0}
                onChangeX0={setX0}
                showTangent={true}
                viewport={viewportMain}
                onChangeViewport={handleMainViewportChange}
                hoverX={hoverX}
                onHoverXChange={setHoverX}
                height={512}
              />
            )}
          </section>

          {/* Right 4 cols: Parameter Controls, Editable Function & Readouts */}
          <aside className="lg:col-span-4 space-y-4">
            {/* Live Formulas */}
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/92 dark:bg-[#101015]/92 p-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-zinc-200">
                  <Sliders className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                  <span>Active Model Equations</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setA(0.5);
                    setB(-1);
                    setC(0.5);
                    setX0(1.5);
                    setUseCustomExpr(false);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] hover:text-stone-950 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <DisplayEquation
                tex={
                  useCustomExpr
                    ? `f(x) = ${exprToLatex(customExpr) || '0'}`
                    : quadTex.fnTex
                }
              />
              {!useCustomExpr && <DisplayEquation tex={quadTex.derivTex} />}

              {/* Editable Function Mode Toggle & Input */}
              <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 dark:text-zinc-400 font-medium">
                    Expression Mode
                  </span>
                  <button
                    type="button"
                    onClick={() => setUseCustomExpr((v) => !v)}
                    className="text-[#B85435] dark:text-[#E28564] font-medium hover:underline cursor-pointer"
                  >
                    {useCustomExpr ? 'Use a, b, c Sliders' : 'Edit Formula Directly'}
                  </button>
                </div>

                {useCustomExpr && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={customExpr}
                      onChange={(e) => setCustomExpr(e.target.value)}
                      placeholder="e.g. 0.3x^3 - 1.5x"
                      aria-label="Editable function expression"
                      className="w-full px-3 py-2 rounded-lg border border-stone-900/14 dark:border-white/[0.14] bg-white/85 dark:bg-[#15151B] font-mono-tabular text-sm text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-[#B85435] dark:focus:border-[#E28564]"
                    />
                    {compiledCustom.error && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        {compiledCustom.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Coefficient Sliders (a, b, c) & Probe x0 */}
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/92 dark:bg-[#101015]/92 p-5 space-y-4">
              {!useCustomExpr && (
                <div className="space-y-3">
                  {[
                    {
                      sym: 'a',
                      label: 'Curvature (x²)',
                      val: a,
                      min: -2,
                      max: 2,
                      step: 0.1,
                      set: setA,
                    },
                    {
                      sym: 'b',
                      label: 'Linear Tilt (x)',
                      val: b,
                      min: -4,
                      max: 4,
                      step: 0.2,
                      set: setB,
                    },
                    {
                      sym: 'c',
                      label: 'Vertical Shift',
                      val: c,
                      min: -3,
                      max: 3,
                      step: 0.25,
                      set: setC,
                    },
                  ].map((slider) => (
                    <div key={slider.sym} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-stone-600 dark:text-zinc-400">
                          <span className="font-mono-tabular font-semibold text-stone-900 dark:text-zinc-100 mr-1.5">
                            {slider.sym}
                          </span>
                          {slider.label}
                        </span>
                        <span className="font-mono-tabular font-semibold text-stone-900 dark:text-zinc-100">
                          {slider.val.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={slider.min}
                        max={slider.max}
                        step={slider.step}
                        value={slider.val}
                        onChange={(e) => slider.set(Number(e.target.value))}
                        aria-label={`Parameter ${slider.sym}`}
                        className="w-full accent-[#B85435] dark:accent-[#E28564] cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 dark:text-zinc-300">
                    Probe Coordinate x₀
                  </span>
                  <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-300">
                    x₀ = {x0.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-3.5}
                  max={3.5}
                  step={0.05}
                  value={x0}
                  onChange={(e) => setX0(Number(e.target.value))}
                  aria-label="Probe coordinate x0"
                  className="w-full accent-[#0284C7] dark:accent-[#60A5FA] cursor-pointer"
                />
              </div>

              {/* Instantaneous Telemetry */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] text-xs">
                <div>
                  <div className="text-stone-500 dark:text-zinc-400">
                    Value <InlineEquation tex="f(x_0)" />
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#B85435] dark:text-[#E28564]">
                    {fx0.toFixed(3)}
                  </div>
                </div>
                <div>
                  <div className="text-stone-500 dark:text-zinc-400">
                    Slope <InlineEquation tex="f'(x_0)" />
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-lg font-semibold text-[#0284C7] dark:text-[#60A5FA]">
                    {dfx0.toFixed(3)}
                  </div>
                </div>
              </div>

              {/* Observed Mathematical Relationship */}
              <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
                <p>
                  {Math.abs(dfx0) < 0.08
                    ? 'Notice: f′(x₀) ≈ 0 corresponds to a horizontal tangent at a local extremum.'
                    : dfx0 > 0
                      ? 'Because f′(x₀) > 0, the derivative curve sits above the x-axis and f(x) rises.'
                      : 'Because f′(x₀) < 0, the derivative curve sits below the x-axis and f(x) falls.'}
                </p>
                {criticalX !== null && (
                  <button
                    type="button"
                    onClick={() => setX0(Number(criticalX.toFixed(2)))}
                    className="text-xs font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                  >
                    Snap probe to vertex (x = {criticalX.toFixed(2)}) →
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('/calculus/practice')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200 hover:text-[#B85435] dark:hover:text-[#E28564] cursor-pointer"
                >
                  <span>Test Understanding in Practice</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
