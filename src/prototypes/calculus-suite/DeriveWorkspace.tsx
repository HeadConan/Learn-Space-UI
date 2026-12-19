import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitCompare,
  Lock,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { DERIVE_CHALLENGES } from './calculusData';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import {
  DisplayEquation,
  EquationComparison,
  KaTeXNode,
} from './components/MathRender';
import { StructuredMathField } from './components/StructuredMathEditor';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from './components/InteractiveMathGraph';
import { areExpressionsEquivalent, exprToLatex } from './mathEngine';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface DeriveWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface WorkspaceStep {
  id: string;
  expr: string;
  rule: string;
}

export const DeriveWorkspace: React.FC<DeriveWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [challengeIdx, setChallengeIdx] = useState(0);
  const challenge = DERIVE_CHALLENGES[challengeIdx];

  const [steps, setSteps] = useState<WorkspaceStep[]>(challenge.initialSteps);
  const [activeStepId, setActiveStepId] = useState<string>(
    challenge.initialSteps[challenge.initialSteps.length - 1].id
  );
  const [compareStepIdx, setCompareStepIdx] = useState<number | null>(null);

  // Shared Region state (modifiable by both Learner and Agent)
  const [sharedExpr, setSharedExpr] = useState<string>(challenge.sharedDefaultExpr);
  const [sharedAuthor, setSharedAuthor] = useState<'learner' | 'agent'>('agent');

  // Agent Region state
  const [hintIndex, setHintIndex] = useState<number>(0);

  // Interactive Region graph state
  const [probeX, setProbeX] = useState<number>(1.0);
  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 0.5,
    centerY: 2.0,
    pixelsPerUnit: 48,
  });

  const switchChallenge = (idx: number) => {
    const next = DERIVE_CHALLENGES[idx];
    setChallengeIdx(idx);
    setSteps(next.initialSteps);
    setActiveStepId(next.initialSteps[next.initialSteps.length - 1].id);
    setCompareStepIdx(null);
    setSharedExpr(next.sharedDefaultExpr);
    setSharedAuthor('agent');
    setHintIndex(0);
  };

  // Deterministic validation of each step against either the difference quotient (with h) or target derivative
  const stepValidations = useMemo(() => {
    const dqRef = challenge.initialSteps[0].expr;
    return steps.map((st) => {
      if (!st.expr.trim()) {
        return { state: 'empty' as const, message: 'Awaiting expression' };
      }
      const matchesTarget = areExpressionsEquivalent(
        st.expr,
        challenge.targetDerivExpr,
        { allowH: false }
      );
      if (!matchesTarget.valid) {
        return {
          state: 'error' as const,
          message: matchesTarget.error || 'Syntax error in expression',
        };
      }
      if (matchesTarget.equivalent) {
        return {
          state: 'complete' as const,
          message: 'Matches exact derivative f′(x)',
        };
      }
      const matchesQuotient = areExpressionsEquivalent(st.expr, dqRef, {
        allowH: true,
      });
      if (matchesQuotient.equivalent) {
        return {
          state: 'valid' as const,
          message: 'Algebraically equivalent intermediate step',
        };
      }
      return {
        state: 'warning' as const,
        message: 'Does not preserve equality with previous step — check coefficients or h terms',
      };
    });
  }, [steps, challenge]);

  const isDerivationComplete = stepValidations.some((v) => v.state === 'complete');

  const activeStep =
    steps.find((s) => s.id === activeStepId) ?? steps[steps.length - 1];

  const handleUpdateStep = (id: string, patch: Partial<WorkspaceStep>) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleAddStep = (preset?: { expr: string; rule: string }) => {
    const newId = `st-${Date.now()}`;
    const nextStep: WorkspaceStep = {
      id: newId,
      expr: preset?.expr ?? '',
      rule: preset?.rule ?? 'Algebraic simplification',
    };
    setSteps((prev) => [...prev, nextStep]);
    setActiveStepId(newId);
  };

  const handleRemoveStep = (id: string) => {
    if (steps.length <= 1) return;
    setSteps((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (activeStepId === id && filtered.length > 0) {
        setActiveStepId(filtered[filtered.length - 1].id);
      }
      return filtered;
    });
    setCompareStepIdx(null);
  };

  const handleAgentPopulateNext = () => {
    const nextSuggested = challenge.suggestedTransforms.find(
      (tr) => !steps.some((s) => areExpressionsEquivalent(s.expr, tr.expr, { allowH: true }).equivalent)
    );
    if (nextSuggested) {
      handleAddStep({ expr: nextSuggested.expr, rule: nextSuggested.rule });
      setSharedExpr(nextSuggested.expr);
      setSharedAuthor('agent');
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="derive"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
        <div className="max-w-[1380px] mx-auto space-y-5">
          {/* Top Challenge Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                P03 · Structured Mathematical IDE · 5 Region Types
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1] mt-0.5">
                {challenge.title}
              </h1>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/85 dark:bg-[#111116]/85">
              {DERIVE_CHALLENGES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchChallenge(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    challengeIdx === idx
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  {item.functionExpr}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS: Read-Only + Editable + Shared Regions */}
            <div className="lg:col-span-8 space-y-6">
              {/* REGION 1: READ-ONLY REGION */}
              <section
                aria-label="Read-only problem specification"
                className="rounded-xl bg-stone-900/[0.035] dark:bg-white/[0.03] px-5 py-4 space-y-3"
              >
                <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    <span>Read-Only Region · Given Conditions & Goal</span>
                  </span>
                  <span>Immutable Reference</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <DisplayEquation tex={challenge.functionTex} />
                  <DisplayEquation
                    tex={
                      isDerivationComplete
                        ? challenge.targetDerivTex
                        : "f'(x) = \\text{?}"
                    }
                  />
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-600 dark:text-zinc-400">
                  <span>{challenge.goalLabel}</span>
                  {challenge.readOnlyNotes.map((n, i) => (
                    <span key={i} className="font-mono-tabular text-[11px]">
                      · {n}
                    </span>
                  ))}
                </div>
              </section>

              {/* REGION 2: EDITABLE REGION (User's Step-by-Step Derivation) */}
              <section
                aria-label="Editable derivation steps"
                className="space-y-4 pt-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-900/10 dark:border-white/[0.09]">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-900 dark:text-zinc-100">
                    <PenLine className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                    <span>Editable Region · Your Step-by-Step Derivation</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {steps.length >= 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCompareStepIdx((prev) =>
                            prev === null ? Math.max(0, steps.length - 2) : null
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                          compareStepIdx !== null
                            ? 'border-sky-600/40 bg-sky-500/10 text-sky-800 dark:text-sky-200'
                            : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                        }`}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                        <span>
                          {compareStepIdx !== null ? 'Hide Step Diff' : 'Compare Consecutive Steps'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleAddStep()}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Step</span>
                    </button>
                  </div>
                </div>

                {/* Consecutive Step Comparison View */}
                {compareStepIdx !== null && steps[compareStepIdx + 1] && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                      <span>
                        Comparing Step {compareStepIdx + 1} → Step {compareStepIdx + 2}
                      </span>
                      <div className="flex items-center gap-1">
                        {steps.slice(0, -1).map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setCompareStepIdx(idx)}
                            className={`px-2 py-0.5 rounded font-mono-tabular text-[11px] cursor-pointer ${
                              compareStepIdx === idx
                                ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-950'
                                : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900'
                            }`}
                          >
                            {idx + 1}→{idx + 2}
                          </button>
                        ))}
                      </div>
                    </div>

                    <EquationComparison
                      leftLabel={`Step ${compareStepIdx + 1} · ${steps[compareStepIdx].rule}`}
                      leftTex={exprToLatex(steps[compareStepIdx].expr) || '\\text{empty}'}
                      rightLabel={`Step ${compareStepIdx + 2} · ${steps[compareStepIdx + 1].rule}`}
                      rightTex={exprToLatex(steps[compareStepIdx + 1].expr) || '\\text{empty}'}
                      status={
                        stepValidations[compareStepIdx + 1]?.state === 'warning' ||
                        stepValidations[compareStepIdx + 1]?.state === 'error'
                          ? 'diverges'
                          : 'transforms'
                      }
                      note={stepValidations[compareStepIdx + 1]?.message}
                    />
                  </div>
                )}

                {/* Derivation Step List */}
                <div className="space-y-2.5">
                  {steps.map((step, idx) => {
                    const validation = stepValidations[idx];
                    const isActive = activeStep?.id === step.id;
                    return (
                      <div
                        key={step.id}
                        onClick={() => setActiveStepId(step.id)}
                        className={`rounded-xl border px-4 py-3 transition-colors cursor-pointer ${
                          isActive
                            ? 'border-[#B85435]/50 dark:border-[#E28564]/50 bg-[#FAF8F4] dark:bg-[#121218]'
                            : 'border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4]/60 dark:bg-[#0E0E13]/65 hover:border-stone-900/22 dark:hover:border-white/22'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-xs">
                            <span className="font-mono-tabular text-stone-400 dark:text-zinc-500">
                              Step {idx + 1}
                            </span>
                            <span className="text-stone-700 dark:text-zinc-300 font-medium">
                              {step.rule}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                validation.state === 'complete' || validation.state === 'valid'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : validation.state === 'warning' || validation.state === 'error'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-stone-400 dark:text-zinc-500'
                              }`}
                            >
                              {validation.state === 'complete' || validation.state === 'valid' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : validation.state === 'warning' || validation.state === 'error' ? (
                                <AlertTriangle className="w-3.5 h-3.5" />
                              ) : null}
                              <span>
                                {validation.state === 'complete'
                                  ? 'Final Answer Verified'
                                  : validation.state === 'valid'
                                    ? 'Equivalent'
                                    : validation.state === 'empty'
                                      ? 'Editing'
                                      : 'Check Step'}
                              </span>
                            </span>

                            {steps.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveStep(step.id);
                                }}
                                aria-label={`Remove step ${idx + 1}`}
                                className="p-1 rounded text-stone-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 overflow-x-auto text-stone-950 dark:text-white">
                          {step.expr.trim() ? (
                            <KaTeXNode tex={exprToLatex(step.expr)} />
                          ) : (
                            <span className="text-xs italic text-stone-400 dark:text-zinc-500">
                              Use the formula editor below to enter this step
                            </span>
                          )}
                        </div>

                        {(validation.state === 'warning' || validation.state === 'error') && (
                          <p className="mt-2 text-xs text-red-700 dark:text-red-400">
                            {validation.message}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Active Step Structured Formula Editor */}
                {activeStep && (
                  <div className="pt-2 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-stone-700 dark:text-zinc-300">
                        Editing Step {steps.findIndex((s) => s.id === activeStep.id) + 1}
                      </span>
                      <input
                        type="text"
                        value={activeStep.rule}
                        onChange={(e) =>
                          handleUpdateStep(activeStep.id, { rule: e.target.value })
                        }
                        placeholder="Step justification (e.g. Cancel factor h)"
                        aria-label="Step transformation justification"
                        className="px-2.5 py-1 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-white/70 dark:bg-[#131319] text-xs text-stone-700 dark:text-zinc-200 w-64 focus:outline-none"
                      />
                    </div>

                    <StructuredMathField
                      value={activeStep.expr}
                      onChange={(next) =>
                        handleUpdateStep(activeStep.id, { expr: next })
                      }
                      quickTransforms={challenge.suggestedTransforms}
                      onApplyTransform={(expr, rule) => {
                        handleUpdateStep(activeStep.id, {
                          expr,
                          ...(rule ? { rule } : {}),
                        });
                      }}
                    />
                  </div>
                )}
              </section>

              {/* REGION 3: SHARED REGION (Collaborative Learner + Agent Scratchpad) */}
              <section
                aria-label="Shared collaborative scratchpad"
                className="rounded-xl border border-dashed border-sky-600/35 dark:border-sky-400/35 bg-sky-500/[0.03] px-5 py-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-sky-800 dark:text-sky-200">
                    <Users className="w-3.5 h-3.5" />
                    <span>Shared Region · Co-Editable Scratchpad</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400">
                      Last edited by: {sharedAuthor === 'agent' ? 'Agent' : 'Learner'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSharedExpr(challenge.targetDerivExpr);
                        setSharedAuthor('agent');
                      }}
                      className="px-2 py-1 rounded-md border border-sky-600/30 dark:border-sky-400/30 text-[11px] font-medium text-sky-800 dark:text-sky-200 hover:bg-sky-500/10 cursor-pointer"
                    >
                      Agent: Insert Target Form
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddStep({
                          expr: sharedExpr,
                          rule: 'Promoted from Shared Scratchpad',
                        })
                      }
                      className="px-2 py-1 rounded-md bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-[11px] font-medium cursor-pointer"
                    >
                      Promote to Steps ↑
                    </button>
                  </div>
                </div>

                <StructuredMathField
                  value={sharedExpr}
                  compact={true}
                  onChange={(next) => {
                    setSharedExpr(next);
                    setSharedAuthor('learner');
                  }}
                  placeholder="Test intermediate identities jointly with the Agent..."
                />
              </section>
            </div>

            {/* RIGHT 4 COLS: Interactive Region + Agent Region */}
            <div className="lg:col-span-4 space-y-5">
              {/* REGION 4: INTERACTIVE REGION */}
              <section
                aria-label="Interactive curve verification"
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    Interactive Region · Geometric Check
                  </span>
                  <span className="font-mono-tabular">
                    f′({probeX.toFixed(1)}) = {challenge.df(probeX).toFixed(2)}
                  </span>
                </div>

                <InteractiveMathGraph
                  fn={challenge.fn}
                  df={challenge.df}
                  primaryLabel={challenge.functionExpr}
                  x0={probeX}
                  onChangeX0={setProbeX}
                  showTangent={true}
                  viewport={viewport}
                  onChangeViewport={setViewport}
                  height={250}
                  compact={true}
                />
              </section>

              {/* REGION 5: AGENT REGION */}
              <section
                aria-label="Agent guidance and validation"
                className="rounded-2xl border border-[#B85435]/25 dark:border-[#E28564]/25 bg-[#B85435]/[0.04] dark:bg-[#E28564]/[0.05] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B85435] dark:text-[#E28564]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Agent Region · Contextual Guidance</span>
                  </span>
                  <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                    Hint {hintIndex + 1}/{challenge.agentHints.length}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-stone-700 dark:text-zinc-200">
                  {isDerivationComplete
                    ? `Well derived! Your final step matches ${challenge.targetDerivExpr} across all real x.`
                    : challenge.agentHints[hintIndex]}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setHintIndex((i) => (i + 1) % challenge.agentHints.length)
                    }
                    className="px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.14] text-xs font-medium text-stone-800 dark:text-zinc-200 hover:border-stone-900/30 dark:hover:border-white/30 cursor-pointer"
                  >
                    Next Hint
                  </button>

                  {!isDerivationComplete && (
                    <button
                      type="button"
                      onClick={handleAgentPopulateNext}
                      className="px-3 py-1.5 rounded-lg bg-[#B85435] dark:bg-[#D97757] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                      Agent: Add Next Step
                    </button>
                  )}
                </div>

                <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="text-stone-500 dark:text-zinc-400">
                    Want to tune coefficients live?
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/calculus/lab')}
                    className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-zinc-100 hover:text-[#B85435] dark:hover:text-[#E28564] cursor-pointer"
                  >
                    <span>Open Lab</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
