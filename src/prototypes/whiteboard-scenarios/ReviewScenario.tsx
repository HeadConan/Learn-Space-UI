import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, GitCompare, Sparkles } from 'lucide-react';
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
  REVIEW_BOARD_CASE,
  type BoardConnector,
  type BoardNodeFrame,
} from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ReviewScenarioProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const DIAGNOSTIC_FRAMES: Record<string, BoardNodeFrame> = {
  'node-attempt': { id: 'node-attempt', x: 24, y: 92, width: 350 },
  'node-diagnosis': { id: 'node-diagnosis', x: 420, y: 92, width: 390 },
  'node-repair': { id: 'node-repair', x: 420, y: 365, width: 390 },
  'node-geo-origin': { id: 'node-geo-origin', x: 24, y: 425, width: 350 },
  'concept-linear': { id: 'concept-linear', x: 865, y: 92, width: 300 },
  'concept-geo': { id: 'concept-geo', x: 865, y: 280, width: 300 },
  'concept-sum': { id: 'concept-sum', x: 865, y: 468, width: 300 },
};

const CONCEPT_CLUSTER_FRAMES: Record<string, BoardNodeFrame> = {
  'concept-linear': { id: 'concept-linear', x: 380, y: 92, width: 340 },
  'concept-geo': { id: 'concept-geo', x: 760, y: 92, width: 340 },
  'concept-sum': { id: 'concept-sum', x: 24, y: 92, width: 320 },
  'node-attempt': { id: 'node-attempt', x: 24, y: 315, width: 350 },
  'node-diagnosis': { id: 'node-diagnosis', x: 415, y: 315, width: 375 },
  'node-repair': { id: 'node-repair', x: 830, y: 315, width: 375 },
  'node-geo-origin': { id: 'node-geo-origin', x: 415, y: 555, width: 375 },
};

export const ReviewScenario: React.FC<ReviewScenarioProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [clusterByConcept, setClusterByConcept] = useState(false);
  const [frames, setFrames] = useState<Record<string, BoardNodeFrame>>(DIAGNOSTIC_FRAMES);
  const [selectedId, setSelectedId] = useState<string>('node-diagnosis');
  const [activeStepId, setActiveStepId] = useState<string>('rev-2');
  const [repairExpr, setRepairExpr] = useState<string>('3x^2 + 2x');
  const [reflectionText, setReflectionText] = useState(
    'Linear term 2x has exponent 1, so differentiating drops x to x⁰ = 1 and leaves slope +2.'
  );
  const [x0, setX0] = useState(0);
  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 0,
    centerY: 0,
    pixelsPerUnit: 52,
  });

  const moveCard = (id: string, x: number, y: number) => {
    setFrames((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  };

  const activeStep =
    REVIEW_BOARD_CASE.steps.find((s) => s.id === activeStepId) ||
    REVIEW_BOARD_CASE.steps[1];

  const isRepaired = areExpressionsEquivalent(
    repairExpr,
    REVIEW_BOARD_CASE.expectedFinalExpr
  ).equivalent;

  const connectors: BoardConnector[] = useMemo(
    () => [
      {
        id: 'r-attempt-diag',
        from: 'node-attempt',
        to: 'node-diagnosis',
        label: activeStep.isErrorOrigin ? 'error origin' : 'inspects',
        tone: activeStep.isErrorOrigin ? 'crimson' : 'neutral',
      },
      {
        id: 'r-diag-repair',
        from: 'node-diagnosis',
        to: 'node-repair',
        label: 'repair here',
        tone: isRepaired ? 'emerald' : 'terracotta',
      },
      {
        id: 'r-diag-concept',
        from: 'node-diagnosis',
        to: activeStep.linkedConceptId,
        label: 'grounded in',
        tone: 'cobalt',
        dashed: true,
      },
      {
        id: 'r-attempt-geo',
        from: 'node-attempt',
        to: 'node-geo-origin',
        label: 'check x = 0',
        tone: 'neutral',
        dashed: true,
      },
    ],
    [activeStep, isRepaired]
  );

  const toggleCluster = () => {
    const next = !clusterByConcept;
    setClusterByConcept(next);
    setFrames(next ? CONCEPT_CLUSTER_FRAMES : DIAGNOSTIC_FRAMES);
  };

  return (
    <WhiteboardShell
      scenarioId="review"
      onNavigate={onNavigate}
      theme={theme}
      onToggleTheme={onToggleTheme}
      frames={frames}
      connectors={connectors}
      onResetLayout={() => {
        setClusterByConcept(false);
        setFrames(DIAGNOSTIC_FRAMES);
        setRepairExpr('3x^2 + 2x');
      }}
      layoutModeLabel={
        clusterByConcept ? 'Diagnostic Flow' : 'Group by Concept Links'
      }
      onToggleLayoutMode={toggleCluster}
      agentStatusLine={
        isRepaired
          ? 'Diagnostic Synthesizer · Slip Repaired'
          : 'Diagnostic Synthesizer · Error Origin Isolated'
      }
      agentMessage={
        isRepaired
          ? 'Repaired expression 3x² + 2 matches the true derivative and restores f′(0) = 2.'
          : 'Click any step in your original attempt trace to trace how the Step 02 linear-term slip connects to the concept nodes.'
      }
      agentActions={[
        {
          id: 'act-apply-fix',
          label: isRepaired ? 'Repaired (3x² + 2)' : 'Apply Fix 3x² + 2',
          onClick: () => setRepairExpr('3x^2 + 2'),
          active: isRepaired,
        },
        {
          id: 'act-jump-origin',
          label: 'Inspect Slope at x₀ = 0',
          onClick: () => setX0(0),
        },
        {
          id: 'act-reorg',
          label: clusterByConcept ? 'Side-by-Side Flow' : 'Organize by Concepts',
          onClick: toggleCluster,
        },
      ]}
    >
      {({ zoom }) => (
        <>
          {/* Original Attempt Trace */}
          <WhiteboardNodeCard
            id="node-attempt"
            frame={frames['node-attempt']}
            surface="paper"
            tone="neutral"
            label="Completed Attempt Trace"
            metaRight={
              <span className="font-mono-tabular text-[11px] text-stone-500">
                3 Steps
              </span>
            }
            selected={selectedId === 'node-attempt'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="mb-2.5 text-xs text-stone-600 dark:text-zinc-400">
              Problem: <KaTeXNode tex={REVIEW_BOARD_CASE.problemTex} />
            </div>

            <div className="space-y-2">
              {REVIEW_BOARD_CASE.steps.map((st) => {
                const active = st.id === activeStep.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStepId(st.id)}
                    className={`w-full text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                      active
                        ? st.isErrorOrigin
                          ? 'border-[#B91C1C]/60 dark:border-[#F87171]/60 bg-[#B91C1C]/[0.06] dark:bg-[#F87171]/[0.08]'
                          : 'border-[#B85435]/55 dark:border-[#E28564]/55 bg-[#B85435]/[0.05] dark:bg-[#E28564]/[0.08]'
                        : 'border-stone-900/10 dark:border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-stone-900 dark:text-zinc-100">
                        {st.step}
                      </span>
                      {st.isErrorOrigin ? (
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Slip</span>
                        </span>
                      ) : (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                    <div className="mt-1 text-xs text-stone-700 dark:text-zinc-300 overflow-x-auto">
                      <KaTeXNode tex={st.learnerTex} />
                    </div>
                  </button>
                );
              })}
            </div>
          </WhiteboardNodeCard>

          {/* Diagnostic Comparison Card */}
          <WhiteboardNodeCard
            id="node-diagnosis"
            frame={frames['node-diagnosis']}
            surface="paper"
            tone={activeStep.isErrorOrigin ? 'crimson' : 'terracotta'}
            label={`Side-by-Side Comparison · ${activeStep.step}`}
            metaRight={<GitCompare className="w-3.5 h-3.5 text-stone-500" />}
            selected={selectedId === 'node-diagnosis'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-stone-900/10 dark:border-white/[0.1] p-3">
                <div className="text-[10.5px] font-mono-tabular text-stone-500 dark:text-zinc-400 mb-1">
                  Your Step
                </div>
                <div
                  className={`text-xs overflow-x-auto ${
                    activeStep.isErrorOrigin
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-stone-900 dark:text-zinc-100'
                  }`}
                >
                  <KaTeXNode tex={activeStep.learnerTex} />
                </div>
              </div>

              <div className="rounded-xl border border-emerald-700/25 dark:border-emerald-400/25 bg-emerald-600/[0.04] dark:bg-emerald-400/[0.06] p-3">
                <div className="text-[10.5px] font-mono-tabular text-emerald-700 dark:text-emerald-300 mb-1">
                  Validated Rule
                </div>
                <div className="text-xs text-emerald-900 dark:text-emerald-200 overflow-x-auto">
                  <KaTeXNode tex={activeStep.validTex} />
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
              {activeStep.note}
            </p>
          </WhiteboardNodeCard>

          {/* Inline Repair & Reflection Card */}
          <WhiteboardNodeCard
            id="node-repair"
            frame={frames['node-repair']}
            surface="liquid-glass"
            tone={isRepaired ? 'emerald' : 'terracotta'}
            label="Inline Repair & Personal Takeaway"
            metaRight={
              isRepaired ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Repaired</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#B85435] dark:text-[#E28564]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Edit Step</span>
                </span>
              )
            }
            selected={selectedId === 'node-repair'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <StructuredMathField
              value={repairExpr}
              onChange={setRepairExpr}
              compact={true}
              placeholder="Fix 3x^2 + 2x → 3x^2 + 2"
            />
            <textarea
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              rows={2}
              aria-label="Personal reflection note"
              className="mt-2.5 w-full rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] p-2.5 text-xs leading-relaxed text-stone-800 dark:text-zinc-200 focus:outline-none resize-none"
            />
          </WhiteboardNodeCard>

          {/* Geometric Origin Check */}
          <WhiteboardNodeCard
            id="node-geo-origin"
            frame={frames['node-geo-origin']}
            surface="paper"
            tone="cobalt"
            label="Geometric Sanity Check on f(x) = x³ + 2x"
            selected={selectedId === 'node-geo-origin'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <InteractiveMathGraph
              fn={(x) => x * x * x + 2 * x}
              df={(x) => 3 * x * x + 2}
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
                True Slope = {(3 * x0 * x0 + 2).toFixed(2)}
              </span>
            </div>
          </WhiteboardNodeCard>

          {/* Connected Concept Nodes */}
          {REVIEW_BOARD_CASE.concepts.map((concept) => {
            const linked = activeStep.linkedConceptId === concept.id;
            return (
              <WhiteboardNodeCard
                key={concept.id}
                id={concept.id}
                frame={frames[concept.id]}
                surface={linked ? 'sticky' : 'paper'}
                tone={linked ? 'cobalt' : 'neutral'}
                dimmed={!linked && !clusterByConcept}
                label="Connected Concept"
                selected={selectedId === concept.id}
                onSelect={setSelectedId}
                onMove={moveCard}
                zoom={zoom}
              >
                <h4 className="font-display text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
                  {concept.title}
                </h4>
                <div className="mt-1.5 text-xs text-stone-900 dark:text-zinc-100 overflow-x-auto">
                  <KaTeXNode tex={concept.tex} />
                </div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-600 dark:text-zinc-400">
                  {concept.summary}
                </p>
              </WhiteboardNodeCard>
            );
          })}
        </>
      )}
    </WhiteboardShell>
  );
};
