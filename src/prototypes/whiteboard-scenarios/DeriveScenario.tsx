import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lightbulb, PlusCircle, Sparkles } from 'lucide-react';
import {
  WhiteboardNodeCard,
  WhiteboardShell,
} from './components/WhiteboardShell';
import { StructuredMathField } from '../calculus-suite/components/StructuredMathEditor';
import { KaTeXNode } from '../calculus-suite/components/MathRender';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from '../calculus-suite/components/InteractiveMathGraph';
import { areExpressionsEquivalent } from '../calculus-suite/mathEngine';
import {
  DERIVATION_CHALLENGE,
  type BoardConnector,
  type BoardNodeFrame,
} from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface DeriveScenarioProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const CHAIN_FRAMES: Record<string, BoardNodeFrame> = {
  'node-given': { id: 'node-given', x: 24, y: 100, width: 255 },
  'step-sub': { id: 'step-sub', x: 325, y: 80, width: 390 },
  'step-expand': { id: 'step-expand', x: 765, y: 80, width: 390 },
  'step-cancel': { id: 'step-cancel', x: 765, y: 385, width: 390 },
  'step-limit': { id: 'step-limit', x: 325, y: 385, width: 390 },
  'node-verify-plot': { id: 'node-verify-plot', x: 24, y: 345, width: 265 },
  'node-agent-hint': { id: 'node-agent-hint', x: 1195, y: 215, width: 265 },
  'node-scratch': { id: 'node-scratch', x: 1195, y: 420, width: 265 },
};

const STACK_FRAMES: Record<string, BoardNodeFrame> = {
  'node-given': { id: 'node-given', x: 60, y: 92, width: 300 },
  'node-verify-plot': { id: 'node-verify-plot', x: 60, y: 295, width: 300 },
  'step-sub': { id: 'step-sub', x: 405, y: 92, width: 470 },
  'step-expand': { id: 'step-expand', x: 405, y: 320, width: 470 },
  'step-cancel': { id: 'step-cancel', x: 405, y: 548, width: 470 },
  'step-limit': { id: 'step-limit', x: 405, y: 776, width: 470 },
  'node-agent-hint': { id: 'node-agent-hint', x: 920, y: 92, width: 280 },
  'node-scratch': { id: 'node-scratch', x: 920, y: 310, width: 280 },
};

export const DeriveScenario: React.FC<DeriveScenarioProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [layoutMode, setLayoutMode] = useState<'chain' | 'stack'>('chain');
  const [frames, setFrames] = useState<Record<string, BoardNodeFrame>>(CHAIN_FRAMES);
  const [selectedId, setSelectedId] = useState<string>('step-limit');
  const [stepValues, setStepValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    DERIVATION_CHALLENGE.steps.forEach((s) => {
      init[s.id] = s.initialExpr;
    });
    return init;
  });
  const [hintPinned, setHintPinned] = useState(true);
  const [scratchPinned, setScratchPinned] = useState(false);
  const [scratchText, setScratchText] = useState('(x + h)^2 = x^2 + 2xh + h^2');
  const [x0, setX0] = useState(1.0);
  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 0.6,
    centerY: 2.5,
    pixelsPerUnit: 40,
  });

  const moveCard = (id: string, x: number, y: number) => {
    setFrames((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  };

  const stepChecks = useMemo(() => {
    const out: Record<string, boolean> = {};
    DERIVATION_CHALLENGE.steps.forEach((step) => {
      const val = (stepValues[step.id] || '').trim();
      out[step.id] = val
        ? areExpressionsEquivalent(val, step.expectedExpr).equivalent
        : false;
    });
    return out;
  }, [stepValues]);

  const completedCount = Object.values(stepChecks).filter(Boolean).length;

  const activeStepMeta =
    DERIVATION_CHALLENGE.steps.find((s) => s.id === selectedId) ||
    DERIVATION_CHALLENGE.steps[3];

  const visibleFrames = useMemo(() => {
    const out: Record<string, BoardNodeFrame> = {
      'node-given': frames['node-given'],
      'step-sub': frames['step-sub'],
      'step-expand': frames['step-expand'],
      'step-cancel': frames['step-cancel'],
      'step-limit': frames['step-limit'],
      'node-verify-plot': frames['node-verify-plot'],
    };
    if (hintPinned) out['node-agent-hint'] = frames['node-agent-hint'];
    if (scratchPinned) out['node-scratch'] = frames['node-scratch'];
    return out;
  }, [frames, hintPinned, scratchPinned]);

  const connectors: BoardConnector[] = useMemo(() => {
    const base: BoardConnector[] = [
      {
        id: 'c-given-s1',
        from: 'node-given',
        to: 'step-sub',
        label: 'substitute',
        tone: 'neutral',
      },
      {
        id: 'c-s1-s2',
        from: 'step-sub',
        to: 'step-expand',
        label: 'expand',
        tone: stepChecks['step-sub'] ? 'emerald' : 'neutral',
      },
      {
        id: 'c-s2-s3',
        from: 'step-expand',
        to: 'step-cancel',
        label: 'factor h',
        tone: stepChecks['step-expand'] ? 'emerald' : 'neutral',
      },
      {
        id: 'c-s3-s4',
        from: 'step-cancel',
        to: 'step-limit',
        label: 'h → 0',
        tone: stepChecks['step-cancel'] ? 'emerald' : 'neutral',
      },
      {
        id: 'c-limit-plot',
        from: 'step-limit',
        to: 'node-verify-plot',
        label: 'verify slope',
        tone: stepChecks['step-limit'] ? 'terracotta' : 'neutral',
        dashed: true,
      },
    ];
    if (hintPinned) {
      base.push({
        id: 'c-hint-target',
        from: 'node-agent-hint',
        to: activeStepMeta.id,
        label: 'hint',
        tone: 'terracotta',
        dashed: true,
      });
    }
    return base;
  }, [stepChecks, hintPinned, activeStepMeta.id]);

  const toggleLayout = () => {
    const next = layoutMode === 'chain' ? 'stack' : 'chain';
    setLayoutMode(next);
    setFrames(next === 'chain' ? CHAIN_FRAMES : STACK_FRAMES);
  };

  return (
    <WhiteboardShell
      scenarioId="derive"
      onNavigate={onNavigate}
      theme={theme}
      onToggleTheme={onToggleTheme}
      frames={visibleFrames}
      connectors={connectors}
      onResetLayout={() => {
        setLayoutMode('chain');
        setFrames(CHAIN_FRAMES);
      }}
      layoutModeLabel={
        layoutMode === 'chain' ? 'Arrange as Stack' : 'Arrange as Proof Chain'
      }
      onToggleLayoutMode={toggleLayout}
      agentStatusLine={`Socratic Collaborator · ${completedCount}/4 Steps Verified`}
      agentMessage={
        completedCount === 4
          ? 'Every transformation from difference quotient to f′(x) = 2x + 3 is algebraically consistent. Drag x₀ on the verification graph to confirm slope 2x₀ + 3.'
          : `Focused on ${activeStepMeta.stepNumber}: ${activeStepMeta.ruleHint}`
      }
      agentActions={[
        {
          id: 'act-pin-hint',
          label: hintPinned ? 'Hide Hint Slip' : 'Pin Hint Beside Step',
          onClick: () => setHintPinned((v) => !v),
          active: hintPinned,
        },
        {
          id: 'act-scratch',
          label: scratchPinned ? 'Hide Scratchpad' : '+ Scratchpad Slip',
          onClick: () => setScratchPinned((v) => !v),
          active: scratchPinned,
        },
        {
          id: 'act-solve-active',
          label: `Fill ${activeStepMeta.stepNumber}`,
          onClick: () =>
            setStepValues((prev) => ({
              ...prev,
              [activeStepMeta.id]: activeStepMeta.expectedExpr,
            })),
        },
      ]}
    >
      {({ zoom }) => (
        <>
          {/* Given Anchor Card */}
          <WhiteboardNodeCard
            id="node-given"
            frame={frames['node-given']}
            surface="paper"
            tone="neutral"
            label="Given Problem"
            selected={selectedId === 'node-given'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <h3 className="font-display text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
              {DERIVATION_CHALLENGE.title}
            </h3>
            <div className="mt-2.5 rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs text-stone-950 dark:text-zinc-100">
              <KaTeXNode tex={DERIVATION_CHALLENGE.givenTex} />
            </div>
            <div className="mt-2 text-xs text-stone-600 dark:text-zinc-400">
              Goal: derive <KaTeXNode tex={DERIVATION_CHALLENGE.targetTex} /> without shortcut rules.
            </div>
          </WhiteboardNodeCard>

          {/* Geometric Verification Plot */}
          <WhiteboardNodeCard
            id="node-verify-plot"
            frame={frames['node-verify-plot']}
            surface="liquid-glass"
            tone="cobalt"
            label="Geometric Check"
            selected={selectedId === 'node-verify-plot'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <InteractiveMathGraph
              fn={(x) => x * x + 3 * x}
              df={(x) => 2 * x + 3}
              x0={x0}
              onChangeX0={setX0}
              showSecant={false}
              showTangent={true}
              viewport={viewport}
              onChangeViewport={setViewport}
              height={175}
              compact={true}
            />
            <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-300">
              <span>x₀ = {x0.toFixed(2)}</span>
              <span className="text-[#B85435] dark:text-[#E28564]">
                Slope = {(2 * x0 + 3).toFixed(2)}
              </span>
            </div>
          </WhiteboardNodeCard>

          {/* 4 Editable Equation Chain Cards */}
          {DERIVATION_CHALLENGE.steps.map((step) => {
            const val = stepValues[step.id] ?? '';
            const ok = stepChecks[step.id];
            return (
              <WhiteboardNodeCard
                key={step.id}
                id={step.id}
                frame={frames[step.id]}
                surface="paper"
                tone={ok ? 'emerald' : selectedId === step.id ? 'terracotta' : 'neutral'}
                label={`${step.stepNumber} · ${step.title}`}
                metaRight={
                  ok ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Equivalent</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono-tabular text-stone-400 dark:text-zinc-500">
                      Editable
                    </span>
                  )
                }
                selected={selectedId === step.id}
                onSelect={setSelectedId}
                onMove={moveCard}
                zoom={zoom}
              >
                <StructuredMathField
                  value={val}
                  onChange={(next) =>
                    setStepValues((prev) => ({ ...prev, [step.id]: next }))
                  }
                  placeholder={step.placeholder}
                  compact={true}
                  quickTransforms={step.quickTransforms}
                  onApplyTransform={(expr) =>
                    setStepValues((prev) => ({ ...prev, [step.id]: expr }))
                  }
                />
              </WhiteboardNodeCard>
            );
          })}

          {/* Agent Hint Slip */}
          {hintPinned && (
            <WhiteboardNodeCard
              id="node-agent-hint"
              frame={frames['node-agent-hint']}
              surface="sticky"
              tone="terracotta"
              label={`Agent Hint · ${activeStepMeta.stepNumber}`}
              metaRight={<Lightbulb className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />}
              selected={selectedId === 'node-agent-hint'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <p className="text-xs leading-relaxed text-stone-800 dark:text-zinc-200">
                {activeStepMeta.ruleHint}
              </p>
              <button
                type="button"
                onClick={() =>
                  setStepValues((prev) => ({
                    ...prev,
                    [activeStepMeta.id]: activeStepMeta.expectedExpr,
                  }))
                }
                className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Apply transformation to {activeStepMeta.stepNumber}</span>
              </button>
            </WhiteboardNodeCard>
          )}

          {/* Learner Algebraic Scratchpad Slip */}
          {scratchPinned && (
            <WhiteboardNodeCard
              id="node-scratch"
              frame={frames['node-scratch']}
              surface="paper"
              tone="neutral"
              label="Algebraic Scratchpad"
              metaRight={<PlusCircle className="w-3.5 h-3.5 text-stone-400" />}
              selected={selectedId === 'node-scratch'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <textarea
                value={scratchText}
                onChange={(e) => setScratchText(e.target.value)}
                rows={3}
                aria-label="Algebraic scratchpad"
                className="w-full rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] p-2.5 font-mono-tabular text-xs text-stone-900 dark:text-zinc-100 focus:outline-none resize-none"
              />
            </WhiteboardNodeCard>
          )}
        </>
      )}
    </WhiteboardShell>
  );
};
