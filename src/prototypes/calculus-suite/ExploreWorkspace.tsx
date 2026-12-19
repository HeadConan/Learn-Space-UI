import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  EXPLORE_CURVES,
  INITIAL_EXPLORE_ANNOTATIONS,
  type ExploreAnnotationItem,
} from './calculusData';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from './components/InteractiveMathGraph';
import { DisplayEquation, InlineEquation, KaTeXNode } from './components/MathRender';
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExploreWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ExploreWorkspace: React.FC<ExploreWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [curveIdx, setCurveIdx] = useState(0);
  const curve = EXPLORE_CURVES[curveIdx];

  const [x0, setX0] = useState(curve.defaultX0);
  const [h, setH] = useState(curve.defaultH);
  const [showTangent, setShowTangent] = useState(true);
  const [showTriangle, setShowTriangle] = useState(true);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [animating, setAnimating] = useState(false);

  const [annotations, setAnnotations] = useState<ExploreAnnotationItem[]>(
    INITIAL_EXPLORE_ANNOTATIONS
  );
  const [selectedAnnId, setSelectedAnnId] = useState<string>('ann-secant');
  const [agentFocusPart, setAgentFocusPart] = useState<string>(
    'Secant vs. Tangent Convergence'
  );
  const [addedLimitNote, setAddedLimitNote] = useState(false);

  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 0.9,
    centerY: 1.6,
    pixelsPerUnit: 68,
  });

  const dockJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.2,
    pressSquish: 0.025,
    tremorStrength: 0.018,
    applyTransform: true,
  });

  // Smooth animation h -> 0
  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    const tick = () => {
      setH((prev) => {
        if (Math.abs(prev) <= 0.02) {
          setAnimating(false);
          return 0;
        }
        return Number((prev * 0.94).toFixed(3));
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [animating]);

  const y0 = curve.fn(x0);
  const y1 = curve.fn(x0 + h);
  const tangentSlope = curve.df(x0);
  const secantSlope = Math.abs(h) > 1e-4 ? (y1 - y0) / h : tangentSlope;
  const slopeError = Math.abs(secantSlope - tangentSlope);
  const isTangentAligned = Math.abs(h) < 0.04;

  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === selectedAnnId) ?? annotations[0],
    [annotations, selectedAnnId]
  );

  const switchCurve = (idx: number) => {
    const next = EXPLORE_CURVES[idx];
    setCurveIdx(idx);
    setX0(next.defaultX0);
    setH(next.defaultH);
    setAnimating(false);
  };

  const askAgentAboutPart = (part: 'secant' | 'limit' | 'pointP') => {
    if (part === 'secant') {
      setAgentFocusPart('Why Secant Slope Approaches Tangent');
      setSelectedAnnId('ann-secant');
    } else if (part === 'limit') {
      setAgentFocusPart('Avoiding 0 / 0 Division at h = 0');
      if (!addedLimitNote) {
        const limitAnn: ExploreAnnotationItem = {
          id: 'ann-agent-limit',
          anchor: 'limit',
          title: 'Agent Note · Removable Discontinuity',
          mathTeX: `\\frac{f(${x0.toFixed(1)}+h)-f(${x0.toFixed(1)})}{h} \\xrightarrow{h\\to 0} ${tangentSlope.toFixed(2)}`,
          explanation: `At x₀ = ${x0.toFixed(2)}, shrinking h cancels the denominator factor before h hits zero, locking onto exact slope ${tangentSlope.toFixed(2)}.`,
        };
        setAnnotations((prev) => [...prev, limitAnn]);
        setSelectedAnnId(limitAnn.id);
        setAddedLimitNote(true);
      } else {
        setSelectedAnnId('ann-agent-limit');
      }
    } else {
      setAgentFocusPart(`Local Behavior Around P(${x0.toFixed(2)}, ${y0.toFixed(2)})`);
      setSelectedAnnId('ann-tangent');
    }
    setShowAnnotations(true);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="explore"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 overflow-y-auto px-5 sm:px-8 py-5">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 cols: Interactive Mathematical Canvas */}
          <section className="lg:col-span-8 space-y-4">
            {/* Concise Canvas Header + Curve Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                  P01 · Geometric Meaning of the Derivative
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1] mt-0.5">
                  Secant-to-Tangent Convergence Canvas
                </h1>
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-xl border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/80 dark:bg-[#111116]/85"
                role="group"
                aria-label="Select function curve"
              >
                {EXPLORE_CURVES.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchCurve(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      curveIdx === idx
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive SVG Coordinate Stage */}
            <InteractiveMathGraph
              fn={curve.fn}
              df={curve.df}
              primaryLabel={curve.label}
              x0={x0}
              onChangeX0={setX0}
              h={h}
              onChangeH={(nextH) => {
                setAnimating(false);
                setH(nextH);
              }}
              showSecant={true}
              showTangent={showTangent}
              showTriangle={showTriangle}
              viewport={viewport}
              onChangeViewport={setViewport}
              annotations={showAnnotations ? annotations : []}
              selectedAnnotationId={selectedAnnId}
              onSelectAnnotation={setSelectedAnnId}
              height={460}
            />

            {/* Floating-Feel Liquid Glass Parameter Bar */}
            <div
              ref={dockJelly.ref}
              {...dockJelly.handlers}
              className="liquid-glass-surface jelly-optical-shell relative overflow-hidden rounded-2xl p-4 will-change-transform"
            >
              <span aria-hidden="true" className="jelly-fresnel-rim" />
              <span aria-hidden="true" className="jelly-chromatic-rim" />
              <span aria-hidden="true" className="jelly-caustic-sheen" />

              <div className="relative z-[1] grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700 dark:text-zinc-300">
                      Step Increment h
                    </span>
                    <span className="font-mono-tabular text-sky-700 dark:text-sky-300 font-semibold">
                      h = {h.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-2.4}
                    max={2.4}
                    step={0.02}
                    value={h}
                    onChange={(e) => {
                      setAnimating(false);
                      setH(Number(e.target.value));
                    }}
                    aria-label="Step increment h"
                    className="w-full accent-[#0284C7] dark:accent-[#60A5FA] cursor-pointer"
                  />
                </div>

                <div className="md:col-span-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700 dark:text-zinc-300">
                      Anchor x₀
                    </span>
                    <span className="font-mono-tabular text-[#B85435] dark:text-[#E28564] font-semibold">
                      x₀ = {x0.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-2.5}
                    max={2.5}
                    step={0.05}
                    value={x0}
                    onChange={(e) => setX0(Number(e.target.value))}
                    aria-label="Anchor point x0"
                    className="w-full accent-[#B85435] dark:accent-[#E28564] cursor-pointer"
                  />
                </div>

                <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      dockJelly.triggerPulse(0.7);
                      if (Math.abs(h) < 0.05) {
                        setH(1.4);
                        setAnimating(true);
                      } else {
                        setAnimating((a) => !a);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {animating ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>Limit h → 0</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTriangle((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      showTriangle
                        ? 'border-sky-600/35 text-sky-800 dark:text-sky-200 bg-sky-500/10'
                        : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-400'
                    }`}
                  >
                    Δy / h
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTangent((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      showTangent
                        ? 'border-emerald-700/35 text-emerald-800 dark:text-emerald-200 bg-emerald-500/10'
                        : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-400'
                    }`}
                  >
                    Tangent
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setX0(curve.defaultX0);
                      setH(curve.defaultH);
                      setAnimating(false);
                    }}
                    title="Reset points"
                    aria-label="Reset points"
                    className="p-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Right 4 cols: Mathematical Telemetry, Limit Representation & Agent Annotations */}
          <aside className="lg:col-span-4 space-y-4">
            {/* Live Rate-of-Change Readout */}
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/90 dark:bg-[#101015]/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-stone-600 dark:text-zinc-400">
                  Live Slope Convergence
                </span>
                <span
                  className={`font-mono-tabular font-medium ${
                    isTangentAligned
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {isTangentAligned ? 'Limit Reached' : `Gap Δ = ${slopeError.toFixed(3)}`}
                </span>
              </div>

              <DisplayEquation
                tex={
                  Math.abs(h) < 0.04
                    ? `\\lim_{h\\to 0}\\frac{f(${x0.toFixed(2)}+h)-f(${x0.toFixed(2)})}{h} = ${tangentSlope.toFixed(2)}`
                    : `\\frac{f(${(x0 + h).toFixed(2)}) - f(${x0.toFixed(2)})}{${h.toFixed(2)}} = ${secantSlope.toFixed(2)}`
                }
              />

              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div className="border-t border-stone-900/8 dark:border-white/[0.08] pt-2.5">
                  <div className="text-stone-500 dark:text-zinc-400">Secant Slope</div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#0284C7] dark:text-[#60A5FA]">
                    {secantSlope.toFixed(3)}
                  </div>
                </div>
                <div className="border-t border-stone-900/8 dark:border-white/[0.08] pt-2.5">
                  <div className="text-stone-500 dark:text-zinc-400">
                    Exact <InlineEquation tex={`f'(${x0.toFixed(1)})`} />
                  </div>
                  <div className="mt-1 font-mono-tabular text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                    {tangentSlope.toFixed(3)}
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
                {isTangentAligned
                  ? `As h approaches zero, points Q and P coincide and the secant line locks onto the tangent slope ${tangentSlope.toFixed(2)}.`
                  : `Drag blue point Q closer to terracotta P (or scrub h → 0) to watch ${(y1 - y0).toFixed(2)} / ${h.toFixed(2)} converge toward ${tangentSlope.toFixed(2)}.`}
              </p>
            </div>

            {/* Canvas Mathematical Annotations & Agent Inspector */}
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/90 dark:bg-[#101015]/90 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B85435] dark:text-[#E28564]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Agent Canvas Annotations</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAnnotations((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  {showAnnotations ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide Pins</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show Pins</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                {annotations.map((ann, idx) => {
                  const active = selectedAnnotation?.id === ann.id;
                  return (
                    <button
                      key={ann.id}
                      type="button"
                      onClick={() => setSelectedAnnId(ann.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-stone-900/30 dark:border-white/30 bg-white/80 dark:bg-white/[0.05]'
                          : 'border-stone-900/8 dark:border-white/[0.06] hover:border-stone-900/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-stone-900 dark:text-zinc-100">
                        <span>
                          <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 mr-2">
                            0{idx + 1}
                          </span>
                          {ann.title}
                        </span>
                      </div>
                      {active && (
                        <div className="mt-2 pt-2 border-t border-stone-900/8 dark:border-white/[0.07] space-y-2">
                          <div className="text-xs text-stone-900 dark:text-zinc-100 overflow-x-auto">
                            <KaTeXNode tex={ann.mathTeX} />
                          </div>
                          <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
                            {ann.explanation}
                          </p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Ask Agent to Explain / Add Annotation */}
              <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2">
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Ask Agent about: <span className="text-stone-800 dark:text-zinc-200 font-medium">{agentFocusPart}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => askAgentAboutPart('secant')}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-[11.5px] font-medium text-stone-700 dark:text-zinc-300 hover:border-stone-900/30 dark:hover:border-white/30 cursor-pointer"
                  >
                    Explain Secant Tilt
                  </button>
                  <button
                    type="button"
                    onClick={() => askAgentAboutPart('pointP')}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-[11.5px] font-medium text-stone-700 dark:text-zinc-300 hover:border-stone-900/30 dark:hover:border-white/30 cursor-pointer"
                  >
                    Explain Slope at P
                  </button>
                  <button
                    type="button"
                    onClick={() => askAgentAboutPart('limit')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#B85435]/10 dark:bg-[#E28564]/15 border border-[#B85435]/30 dark:border-[#E28564]/35 text-[11.5px] font-medium text-[#9A3412] dark:text-[#F5B99B] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{addedLimitNote ? 'Focus 0/0 Limit Pin' : 'Pin 0/0 Limit Note'}</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('/calculus/explain')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200 hover:text-[#B85435] dark:hover:text-[#E28564] cursor-pointer"
                >
                  <span>Read Formal Limit Definition</span>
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
