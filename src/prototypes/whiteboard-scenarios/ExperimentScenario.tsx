import React, { useMemo, useState } from 'react';
import { Camera, Crosshair, FlaskConical, Sliders } from 'lucide-react';
import {
  WhiteboardNodeCard,
  WhiteboardShell,
} from './components/WhiteboardShell';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from '../calculus-suite/components/InteractiveMathGraph';
import { KaTeXNode } from '../calculus-suite/components/MathRender';
import { formatQuadraticTex } from '../calculus-suite/mathEngine';
import type { BoardConnector, BoardNodeFrame } from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExperimentScenarioProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface SnapshotCard {
  id: string;
  a: number;
  b: number;
  c: number;
  x0: number;
  note: string;
}

const INITIAL_FRAMES: Record<string, BoardNodeFrame> = {
  'node-console': { id: 'node-console', x: 24, y: 92, width: 295 },
  'node-fx-plot': { id: 'node-fx-plot', x: 355, y: 92, width: 470 },
  'node-dfx-plot': { id: 'node-dfx-plot', x: 860, y: 92, width: 470 },
  'node-hypothesis': { id: 'node-hypothesis', x: 24, y: 405, width: 295 },
  'snap-1': { id: 'snap-1', x: 355, y: 445, width: 295 },
  'snap-2': { id: 'snap-2', x: 685, y: 445, width: 295 },
  'snap-3': { id: 'snap-3', x: 1015, y: 445, width: 295 },
};

export const ExperimentScenario: React.FC<ExperimentScenarioProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [frames, setFrames] = useState<Record<string, BoardNodeFrame>>(INITIAL_FRAMES);
  const [selectedId, setSelectedId] = useState<string>('node-fx-plot');

  const [a, setA] = useState(1.0);
  const [b, setB] = useState(-2.0);
  const [c, setC] = useState(1.2);
  const [x0, setX0] = useState(1.0);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const [snapshots, setSnapshots] = useState<SnapshotCard[]>([
    {
      id: 'snap-1',
      a: 1.0,
      b: -2.0,
      c: 1.2,
      x0: 1.0,
      note: 'Vertex at x = 1.00 matches f′(1) = 0.',
    },
  ]);

  const [fxViewport, setFxViewport] = useState<GraphViewportState>({
    centerX: 0.5,
    centerY: 1.5,
    pixelsPerUnit: 46,
  });
  const [dfViewport, setDfViewport] = useState<GraphViewportState>({
    centerX: 0.5,
    centerY: 0,
    pixelsPerUnit: 46,
  });

  const moveCard = (id: string, x: number, y: number) => {
    setFrames((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  };

  const fn = (x: number) => a * x * x + b * x + c;
  const df = (x: number) => 2 * a * x + b;

  const yAtX0 = fn(x0);
  const slopeAtX0 = df(x0);
  const hasVertex = Math.abs(a) > 0.05;
  const vertexX = hasVertex ? -b / (2 * a) : null;

  const { fnTex: fxTex, derivTex: dfTex } = formatQuadraticTex(a, b, c);

  const captureSnapshot = () => {
    const slotNum = snapshots.length + 1;
    const id = slotNum <= 3 ? `snap-${slotNum}` : `snap-${Date.now()}`;
    if (!frames[id]) {
      setFrames((prev) => ({
        ...prev,
        [id]: {
          id,
          x: 355 + ((slotNum - 1) % 3) * 330,
          y: 445 + Math.floor((slotNum - 1) / 3) * 175,
          width: 295,
        },
      }));
    }
    const summary =
      Math.abs(slopeAtX0) < 0.08
        ? `Critical extremum near x₀ = ${x0.toFixed(2)} where f′ = 0.`
        : `At x₀ = ${x0.toFixed(2)}, slope = ${slopeAtX0.toFixed(2)} (${a >= 0 ? 'convex' : 'concave'}).`;
    setSnapshots((prev) => [
      ...prev.slice(-2),
      { id: prev.length < 3 ? `snap-${prev.length + 1}` : 'snap-3', a, b, c, x0, note: summary },
    ]);
  };

  const visibleFrames = useMemo(() => {
    const out: Record<string, BoardNodeFrame> = {
      'node-console': frames['node-console'],
      'node-fx-plot': frames['node-fx-plot'],
      'node-dfx-plot': frames['node-dfx-plot'],
      'node-hypothesis': frames['node-hypothesis'],
    };
    snapshots.forEach((s) => {
      if (frames[s.id]) out[s.id] = frames[s.id];
    });
    return out;
  }, [frames, snapshots]);

  const connectors: BoardConnector[] = useMemo(() => {
    const list: BoardConnector[] = [
      {
        id: 'exp-console-fx',
        from: 'node-console',
        to: 'node-fx-plot',
        label: 'shapes f(x)',
        tone: 'terracotta',
      },
      {
        id: 'exp-fx-dfx',
        from: 'node-fx-plot',
        to: 'node-dfx-plot',
        label: 'synced probe x₀',
        tone: 'cobalt',
      },
      {
        id: 'exp-console-hyp',
        from: 'node-console',
        to: 'node-hypothesis',
        label: 'tests',
        tone: 'neutral',
        dashed: true,
      },
    ];
    snapshots.forEach((s) => {
      list.push({
        id: `exp-snap-${s.id}`,
        from: 'node-fx-plot',
        to: s.id,
        tone: 'emerald',
        dashed: true,
      });
    });
    return list;
  }, [snapshots]);

  const agentObservation = useMemo(() => {
    if (Math.abs(a) < 0.05) {
      return `With a ≈ 0, the quadratic term vanishes—f(x) flattens into a straight line and f′(x) becomes a horizontal constant (${b.toFixed(2)}).`;
    }
    if (Math.abs(slopeAtX0) < 0.1) {
      return `Probe x₀ = ${x0.toFixed(2)} sits right on the vertex: f′(x₀) crosses zero while f(x) reaches its ${a > 0 ? 'minimum' : 'maximum'}.`;
    }
    if (a < 0) {
      return `Negative a = ${a.toFixed(2)} inverted f(x) to open downward and flipped the derivative line f′(x) to slope downward.`;
    }
    return `Notice changing constant c shifts f(x) vertically without moving the derivative line f′(x) at all.`;
  }, [a, b, slopeAtX0, x0]);

  return (
    <WhiteboardShell
      scenarioId="experiment"
      onNavigate={onNavigate}
      theme={theme}
      onToggleTheme={onToggleTheme}
      frames={visibleFrames}
      connectors={connectors}
      onResetLayout={() => {
        setFrames(INITIAL_FRAMES);
        setA(1.0);
        setB(-2.0);
        setC(1.2);
        setX0(1.0);
      }}
      agentStatusLine="Lab Partner · Live Regime Observer"
      agentMessage={agentObservation}
      agentActions={[
        {
          id: 'act-snap-vertex',
          label: hasVertex ? 'Snap to f′(x₀) = 0' : 'Restore a = 1',
          onClick: () => {
            if (vertexX !== null) setX0(Number(vertexX.toFixed(2)));
            else setA(1.0);
          },
        },
        {
          id: 'act-flip-a',
          label: 'Invert a → −a',
          onClick: () => setA((prev) => Number((-prev || -1).toFixed(2))),
        },
        {
          id: 'act-capture',
          label: 'Capture Snapshot',
          onClick: captureSnapshot,
        },
      ]}
    >
      {({ zoom }) => (
        <>
          {/* Liquid Glass Parameter Console */}
          <WhiteboardNodeCard
            id="node-console"
            frame={frames['node-console']}
            surface="liquid-glass"
            tone="terracotta"
            label="Parameter Console"
            metaRight={<Sliders className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />}
            selected={selectedId === 'node-console'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="space-y-3">
              <div className="rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.05] px-3 py-2 text-xs overflow-x-auto">
                <KaTeXNode tex={fxTex} />
              </div>

              {[
                { label: 'a (Curvature)', val: a, set: setA, min: -2, max: 2, step: 0.1 },
                { label: 'b (Linear Tilt)', val: b, set: setB, min: -4, max: 4, step: 0.2 },
                { label: 'c (Vertical Shift)', val: c, set: setC, min: -3, max: 3, step: 0.2 },
                { label: 'Probe x₀', val: x0, set: setX0, min: -3.5, max: 3.5, step: 0.05 },
              ].map((ctrl) => (
                <div key={ctrl.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-700 dark:text-zinc-300">
                    <span>{ctrl.label}</span>
                    <span>{ctrl.val.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={ctrl.val}
                    onChange={(e) => ctrl.set(parseFloat(e.target.value))}
                    className="w-full accent-[#B85435] dark:accent-[#E28564] cursor-pointer"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={captureSnapshot}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Pin Snapshot to Whiteboard</span>
              </button>
            </div>
          </WhiteboardNodeCard>

          {/* Primary f(x) Plot */}
          <WhiteboardNodeCard
            id="node-fx-plot"
            frame={frames['node-fx-plot']}
            surface="paper"
            tone="terracotta"
            label="Specimen A · Position Curve f(x)"
            metaRight={
              <span className="font-mono-tabular text-[11px] text-[#B85435] dark:text-[#E28564]">
                f({x0.toFixed(2)}) = {yAtX0.toFixed(2)}
              </span>
            }
            selected={selectedId === 'node-fx-plot'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <InteractiveMathGraph
              fn={fn}
              df={df}
              x0={x0}
              onChangeX0={setX0}
              showSecant={false}
              showTangent={true}
              viewport={fxViewport}
              onChangeViewport={setFxViewport}
              hoverX={hoverX}
              onHoverXChange={setHoverX}
              height={255}
              compact={true}
            />
          </WhiteboardNodeCard>

          {/* Synchronized f'(x) Plot */}
          <WhiteboardNodeCard
            id="node-dfx-plot"
            frame={frames['node-dfx-plot']}
            surface="paper"
            tone="cobalt"
            label="Specimen B · Derivative Curve f′(x)"
            metaRight={
              <span className="font-mono-tabular text-[11px] text-[#0284C7] dark:text-[#60A5FA]">
                f′({x0.toFixed(2)}) = {slopeAtX0.toFixed(2)}
              </span>
            }
            selected={selectedId === 'node-dfx-plot'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <InteractiveMathGraph
              fn={df}
              df={() => 2 * a}
              x0={x0}
              onChangeX0={setX0}
              showSecant={false}
              showTangent={false}
              viewport={dfViewport}
              onChangeViewport={setDfViewport}
              hoverX={hoverX}
              onHoverXChange={setHoverX}
              height={255}
              compact={true}
            />
          </WhiteboardNodeCard>

          {/* Mini-Hypothesis Prompt Card */}
          <WhiteboardNodeCard
            id="node-hypothesis"
            frame={frames['node-hypothesis']}
            surface="sticky"
            tone="neutral"
            label="Guided Hypothesis"
            metaRight={<FlaskConical className="w-3.5 h-3.5 text-stone-500" />}
            selected={selectedId === 'node-hypothesis'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="text-xs leading-relaxed text-stone-800 dark:text-zinc-200 space-y-2">
              <div className="overflow-x-auto">
                <KaTeXNode tex={dfTex} />
              </div>
              <p>
                Slide <span className="font-mono-tabular font-semibold">c</span> up and down. Notice why vertical translation changes <KaTeXNode tex={'f(x)'} /> while leaving <KaTeXNode tex={"f'(x)"} /> untouched.
              </p>
              {vertexX !== null && (
                <button
                  type="button"
                  onClick={() => setX0(Number(vertexX.toFixed(2)))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Jump to zero-slope vertex ({vertexX.toFixed(2)})</span>
                </button>
              )}
            </div>
          </WhiteboardNodeCard>

          {/* Captured Experiment Snapshots */}
          {snapshots.map((snap, idx) => {
            const tex = formatQuadraticTex(snap.a, snap.b, snap.c);
            return (
              <WhiteboardNodeCard
                key={snap.id}
                id={snap.id}
                frame={frames[snap.id]}
                surface="paper"
                tone="emerald"
                label={`Snapshot 0${idx + 1} · Trial Record`}
                metaRight={
                  <span className="font-mono-tabular text-[10.5px] text-stone-500">
                    a={snap.a.toFixed(1)} b={snap.b.toFixed(1)} c={snap.c.toFixed(1)}
                  </span>
                }
                selected={selectedId === snap.id}
                onSelect={setSelectedId}
                onMove={moveCard}
                zoom={zoom}
              >
                <div className="text-xs text-stone-900 dark:text-zinc-100 overflow-x-auto">
                  <KaTeXNode tex={tex.fnTex} />
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-600 dark:text-zinc-400">
                  {snap.note}
                </p>
              </WhiteboardNodeCard>
            );
          })}
        </>
      )}
    </WhiteboardShell>
  );
};
