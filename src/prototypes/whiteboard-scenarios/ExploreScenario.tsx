import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Layers, MessageSquarePlus, Play, Pause } from 'lucide-react';
import {
  WhiteboardNodeCard,
  WhiteboardShell,
} from './components/WhiteboardShell';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from '../calculus-suite/components/InteractiveMathGraph';
import { KaTeXNode } from '../calculus-suite/components/MathRender';
import { EXPLORE_CURVES } from '../calculus-suite/calculusData';
import type { BoardConnector, BoardNodeFrame } from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExploreScenarioProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const INITIAL_FRAMES: Record<string, BoardNodeFrame> = {
  'card-intuition': { id: 'card-intuition', x: 24, y: 92, width: 255 },
  'card-graph': { id: 'card-graph', x: 315, y: 92, width: 550 },
  'card-quotient': { id: 'card-quotient', x: 900, y: 92, width: 295 },
  'card-agent-note': { id: 'card-agent-note', x: 24, y: 345, width: 255 },
  'card-zoom-limit': { id: 'card-zoom-limit', x: 900, y: 345, width: 295 },
  'card-learner-note': { id: 'card-learner-note', x: 350, y: 545, width: 480 },
};

export const ExploreScenario: React.FC<ExploreScenarioProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [frames, setFrames] = useState<Record<string, BoardNodeFrame>>(INITIAL_FRAMES);
  const [selectedId, setSelectedId] = useState<string>('card-graph');
  const [curveIdx, setCurveIdx] = useState(0);
  const [x0, setX0] = useState(1.0);
  const [h, setH] = useState(1.3);
  const [revealLayer, setRevealLayer] = useState<1 | 2 | 3>(1);
  const [animatingH, setAnimatingH] = useState(false);
  const [learnerNote, setLearnerNote] = useState(
    'When h shrinks below 0.2, Δy and h both get tiny, yet Δy / h stays pinned near 2x₀.'
  );
  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 1.0,
    centerY: 1.8,
    pixelsPerUnit: 68,
  });

  const animRef = useRef<number | null>(null);
  const activeCurve = EXPLORE_CURVES[curveIdx] || EXPLORE_CURVES[0];

  const moveCard = (id: string, x: number, y: number) => {
    setFrames((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  };

  // Auto-unlock Layer 2 once learner brings Q close to P
  useEffect(() => {
    if (Math.abs(h) <= 0.35 && revealLayer < 2) {
      setRevealLayer(2);
    }
  }, [h, revealLayer]);

  useEffect(() => {
    if (!animatingH) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setH((prev) => {
        const sign = prev >= 0 ? 1 : -1;
        const nextMag = Math.abs(prev) - dt * 0.52;
        if (nextMag <= 0.05) {
          setAnimatingH(false);
          return sign * 0.05;
        }
        return Number((sign * nextMag).toFixed(3));
      });
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [animatingH]);

  const fx0 = activeCurve.fn(x0);
  const fxh = activeCurve.fn(x0 + h);
  const deltaY = fxh - fx0;
  const secantSlope = Math.abs(h) > 0.0005 ? deltaY / h : activeCurve.df(x0);
  const tangentSlope = activeCurve.df(x0);
  const slopeGap = Math.abs(secantSlope - tangentSlope);

  const visibleFrames = useMemo(() => {
    const out: Record<string, BoardNodeFrame> = {
      'card-intuition': frames['card-intuition'],
      'card-graph': frames['card-graph'],
      'card-quotient': frames['card-quotient'],
    };
    if (revealLayer >= 2) {
      out['card-agent-note'] = frames['card-agent-note'];
      out['card-zoom-limit'] = frames['card-zoom-limit'];
    }
    if (revealLayer >= 3) {
      out['card-learner-note'] = frames['card-learner-note'];
    }
    return out;
  }, [frames, revealLayer]);

  const connectors: BoardConnector[] = useMemo(() => {
    const list: BoardConnector[] = [
      {
        id: 'e-intuition-graph',
        from: 'card-intuition',
        to: 'card-graph',
        label: 'motivates',
        tone: 'neutral',
        dashed: true,
      },
      {
        id: 'e-graph-quotient',
        from: 'card-graph',
        to: 'card-quotient',
        label: 'computes',
        tone: 'cobalt',
      },
    ];
    if (revealLayer >= 2) {
      list.push(
        {
          id: 'e-agent-graph',
          from: 'card-agent-note',
          to: 'card-graph',
          label: 'observes',
          tone: 'terracotta',
          dashed: true,
        },
        {
          id: 'e-quotient-zoom',
          from: 'card-quotient',
          to: 'card-zoom-limit',
          label: 'explains',
          tone: 'emerald',
        }
      );
    }
    if (revealLayer >= 3) {
      list.push({
        id: 'e-graph-learner',
        from: 'card-graph',
        to: 'card-learner-note',
        label: 'reflection',
        tone: 'terracotta',
        dashed: true,
      });
    }
    return list;
  }, [revealLayer]);

  const canvasToolbar = (
    <div className="liquid-glass-surface rounded-2xl p-1 flex items-center gap-1 text-xs">
      {([1, 2, 3] as const).map((layer) => (
        <button
          key={layer}
          type="button"
          onClick={() => setRevealLayer(layer)}
          className={`px-2.5 py-1 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
            revealLayer === layer
              ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
              : 'text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white'
          }`}
        >
          Layer {layer}/3
        </button>
      ))}
    </div>
  );

  return (
    <WhiteboardShell
      scenarioId="explore"
      onNavigate={onNavigate}
      theme={theme}
      onToggleTheme={onToggleTheme}
      frames={visibleFrames}
      connectors={connectors}
      onResetLayout={() => {
        setFrames(INITIAL_FRAMES);
        setX0(1.0);
        setH(1.3);
        setRevealLayer(1);
      }}
      agentStatusLine={`Co-Explorer · Layer ${revealLayer} of 3`}
      agentMessage={
        slopeGap < 0.25
          ? `Notice the secant slope (${secantSlope.toFixed(3)}) is nearly indistinguishable from the tangent (${tangentSlope.toFixed(3)}). That stability as h → 0 is the derivative.`
          : `Drag Q closer to P on the curve—or press Animate h → 0—to watch how the blue secant rotates toward the terracotta tangent.`
      }
      agentActions={[
        {
          id: 'act-next-layer',
          label:
            revealLayer < 3 ? `Reveal Layer ${revealLayer + 1}` : 'All Layers Visible',
          onClick: () =>
            setRevealLayer((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 3)),
          active: revealLayer === 3,
        },
        {
          id: 'act-animate-h',
          label: animatingH ? 'Pause h → 0' : 'Shrink h → 0',
          onClick: () => {
            if (!animatingH && Math.abs(h) < 0.12) setH(1.4);
            setAnimatingH((v) => !v);
          },
        },
        {
          id: 'act-note',
          label: 'Pin Learner Note',
          onClick: () => setRevealLayer(3),
        },
      ]}
      canvasToolbar={canvasToolbar}
    >
      {({ zoom }) => (
        <>
          {/* Intuition Anchor Card */}
          <WhiteboardNodeCard
            id="card-intuition"
            frame={frames['card-intuition']}
            surface="paper"
            tone="neutral"
            label="01 · Guiding Question"
            selected={selectedId === 'card-intuition'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <h3 className="font-display text-base font-semibold text-stone-900 dark:text-[#F3F2EE]">
              Can speed exist at a single instant?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
              Measuring slope normally requires two separated points:
            </p>
            <div className="my-2.5 rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs text-stone-900 dark:text-zinc-100">
              <KaTeXNode tex={'\\text{slope} = \\frac{f(x_0+h) - f(x_0)}{h}'} />
            </div>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
              If you set <KaTeXNode tex={'h = 0'} /> immediately, you get{' '}
              <KaTeXNode tex={'0/0'} />. Instead, watch what happens just before{' '}
              <KaTeXNode tex={'h'} /> vanishes.
            </p>
          </WhiteboardNodeCard>

          {/* Centerpiece Interactive Graph Card */}
          <WhiteboardNodeCard
            id="card-graph"
            frame={frames['card-graph']}
            surface="liquid-glass"
            tone="terracotta"
            label="02 · Interactive Curve Canvas (Drag P & Q)"
            metaRight={
              <div className="flex items-center gap-1">
                {EXPLORE_CURVES.slice(0, 2).map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCurveIdx(idx);
                      setX0(c.defaultX0);
                      setH(c.defaultH);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono-tabular cursor-pointer transition-colors ${
                      curveIdx === idx
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            }
            selected={selectedId === 'card-graph'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <InteractiveMathGraph
              fn={activeCurve.fn}
              df={activeCurve.df}
              x0={x0}
              onChangeX0={setX0}
              h={h}
              onChangeH={setH}
              showSecant={true}
              showTangent={true}
              showTriangle={true}
              viewport={viewport}
              onChangeViewport={setViewport}
              height={325}
              compact={true}
            />

            <div className="mt-3 pt-3 border-t border-stone-900/8 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                <label className="text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-300 shrink-0">
                  Step h = {h >= 0 ? `+${h.toFixed(2)}` : h.toFixed(2)}
                </label>
                <input
                  type="range"
                  min={-1.8}
                  max={2.2}
                  step={0.02}
                  value={h}
                  onChange={(e) => {
                    setAnimatingH(false);
                    const next = parseFloat(e.target.value);
                    setH(Math.abs(next) < 0.03 ? (next >= 0 ? 0.03 : -0.03) : next);
                  }}
                  className="flex-1 accent-[#B85435] dark:accent-[#E28564] cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!animatingH && Math.abs(h) < 0.12) setH(1.4);
                  setAnimatingH((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-[11px] font-medium cursor-pointer"
              >
                {animatingH ? (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Animate h → 0</span>
                  </>
                )}
              </button>
            </div>
          </WhiteboardNodeCard>

          {/* Live Difference Quotient Readout Card */}
          <WhiteboardNodeCard
            id="card-quotient"
            frame={frames['card-quotient']}
            surface="paper"
            tone="cobalt"
            label="03 · Live Slope Convergence"
            selected={selectedId === 'card-quotient'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="text-xs text-stone-600 dark:text-zinc-400">
              Anchor at <span className="font-mono-tabular font-semibold text-stone-900 dark:text-zinc-100">x₀ = {x0.toFixed(2)}</span>
            </div>

            <div className="mt-2.5 rounded-xl border border-[#0284C7]/25 dark:border-[#60A5FA]/25 bg-[#0284C7]/[0.04] dark:bg-[#60A5FA]/[0.06] p-3 space-y-1">
              <div className="text-[11px] font-medium text-[#0284C7] dark:text-[#60A5FA]">
                Secant Slope (Average over h)
              </div>
              <div className="text-sm text-stone-950 dark:text-white overflow-x-auto">
                <KaTeXNode
                  tex={`\\frac{${deltaY.toFixed(3)}}{${h.toFixed(2)}} = ${secantSlope.toFixed(3)}`}
                />
              </div>
            </div>

            <div className="mt-2.5 rounded-xl border border-[#B85435]/28 dark:border-[#E28564]/30 bg-[#B85435]/[0.04] dark:bg-[#E28564]/[0.06] p-3 space-y-1">
              <div className="text-[11px] font-medium text-[#B85435] dark:text-[#E28564]">
                Tangent Slope f′(x₀)
              </div>
              <div className="text-sm text-stone-950 dark:text-white overflow-x-auto">
                <KaTeXNode tex={`f'(${x0.toFixed(2)}) = ${tangentSlope.toFixed(3)}`} />
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
              <span>Residual |m_sec − f′|</span>
              <span
                className={
                  slopeGap < 0.25
                    ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                    : ''
                }
              >
                {slopeGap.toFixed(4)}
              </span>
            </div>
          </WhiteboardNodeCard>

          {/* Layer 2: Agent Observation Note */}
          {revealLayer >= 2 && (
            <WhiteboardNodeCard
              id="card-agent-note"
              frame={frames['card-agent-note']}
              surface="sticky"
              tone="terracotta"
              label="Agent Margin Note"
              metaRight={<Eye className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />}
              selected={selectedId === 'card-agent-note'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <h4 className="font-display text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
                Why doesn’t the ratio explode?
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
                Both the rise <KaTeXNode tex={'\\Delta y'} /> and the run{' '}
                <KaTeXNode tex={'h'} /> shrink toward zero proportionally, so their triangle keeps the same tilt as the tangent line at <KaTeXNode tex={'P'} />.
              </p>
            </WhiteboardNodeCard>
          )}

          {/* Layer 2: Algebraic Cancellation Bridge */}
          {revealLayer >= 2 && (
            <WhiteboardNodeCard
              id="card-zoom-limit"
              frame={frames['card-zoom-limit']}
              surface="paper"
              tone="emerald"
              label="04 · Algebraic Bridge"
              metaRight={<Layers className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />}
              selected={selectedId === 'card-zoom-limit'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <div className="text-xs text-stone-600 dark:text-zinc-400">
                Expanding around <KaTeXNode tex={'x_0'} /> reveals why <KaTeXNode tex={'h'} /> cancels cleanly:
              </div>
              <div className="mt-2 rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] px-3 py-2.5 text-xs text-stone-900 dark:text-zinc-100 overflow-x-auto">
                <KaTeXNode tex={'\\frac{(x_0+h)^2 - x_0^2}{h} = 2x_0 + h \\xrightarrow{h\\to 0} 2x_0'} />
              </div>
            </WhiteboardNodeCard>
          )}

          {/* Layer 3: Editable Learner Reflection Sticky */}
          {revealLayer >= 3 && (
            <WhiteboardNodeCard
              id="card-learner-note"
              frame={frames['card-learner-note']}
              surface="sticky"
              tone="neutral"
              label="Learner Whiteboard Note"
              metaRight={<MessageSquarePlus className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400" />}
              selected={selectedId === 'card-learner-note'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <textarea
                value={learnerNote}
                onChange={(e) => setLearnerNote(e.target.value)}
                rows={2}
                aria-label="Learner exploration note"
                className="w-full bg-transparent text-xs leading-relaxed text-stone-900 dark:text-zinc-100 focus:outline-none resize-none"
              />
            </WhiteboardNodeCard>
          )}
        </>
      )}
    </WhiteboardShell>
  );
};
