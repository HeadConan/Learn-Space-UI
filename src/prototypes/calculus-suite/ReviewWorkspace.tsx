import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { REVIEW_CASES } from './calculusData';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import {
  DisplayEquation,
  EquationComparison,
  KaTeXNode,
} from './components/MathRender';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ReviewWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ReviewWorkspace: React.FC<ReviewWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [caseIdx, setCaseIdx] = useState(0);
  const reviewCase = REVIEW_CASES[caseIdx];

  const defaultErrorStep =
    reviewCase.steps.find((s) => s.isErrorOrigin)?.stepIndex ?? 2;
  const [inspectedStep, setInspectedStep] = useState<number>(defaultErrorStep);

  const activeStep =
    reviewCase.steps.find((s) => s.stepIndex === inspectedStep) ??
    reviewCase.steps[0];

  const switchCase = (idx: number) => {
    const next = REVIEW_CASES[idx];
    setCaseIdx(idx);
    setInspectedStep(
      next.steps.find((s) => s.isErrorOrigin)?.stepIndex ?? 1
    );
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="review"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 overflow-y-auto px-6 sm:px-10 py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Header + Case Selector */}
          <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-stone-900/10 dark:border-white/[0.09]">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>P06 · Analytical Error Diagnosis</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#B85435] dark:text-[#E28564]">
                  {reviewCase.misconceptionTag}
                </span>
              </div>
              <h1
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1]"
                style={{ textWrap: 'balance' }}
              >
                {reviewCase.title}
              </h1>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                {reviewCase.headlineDiagnosis}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/85 dark:bg-[#111116]/85">
              {REVIEW_CASES.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => switchCase(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    caseIdx === idx
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  Case 0{idx + 1}
                </button>
              ))}
            </div>
          </header>

          {/* Original Problem vs Learner Submission vs Validated Derivative */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                Original Problem
              </div>
              <DisplayEquation tex={reviewCase.problemTex} />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-red-700 dark:text-red-400">
                Learner Submission
              </div>
              <DisplayEquation
                tex={reviewCase.learnerAnswerTex}
                className="!border-red-600/30 dark:!border-red-400/30 !bg-red-500/[0.04]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Validated Derivative
              </div>
              <DisplayEquation
                tex={reviewCase.correctAnswerTex}
                className="!border-emerald-700/30 dark:!border-emerald-400/30 !bg-emerald-500/[0.04]"
              />
            </div>
          </section>

          {/* Step-by-Step Reasoning Trace & Comparison */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="text-xs font-medium text-stone-600 dark:text-zinc-400 pb-1">
                Inspect Reasoning Step by Step
              </div>
              {reviewCase.steps.map((st) => {
                const selected = inspectedStep === st.stepIndex;
                return (
                  <button
                    key={st.stepIndex}
                    type="button"
                    onClick={() => setInspectedStep(st.stepIndex)}
                    className={`w-full text-left rounded-xl border px-4 py-3.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-stone-900/32 dark:border-white/32 bg-[#FAF8F4] dark:bg-[#14141A]'
                        : 'border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4]/65 dark:bg-[#0F0F14]/65 hover:border-stone-900/22 dark:hover:border-white/22'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-stone-900 dark:text-zinc-100">
                        <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 mr-2">
                          0{st.stepIndex}
                        </span>
                        {st.label}
                      </span>

                      {st.isErrorOrigin ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 dark:text-red-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Error Origin</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{st.stepIndex === 1 ? 'Valid' : 'Propagated'}</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-2 text-xs text-stone-600 dark:text-zinc-400 overflow-x-auto">
                      <KaTeXNode tex={st.learnerTex} />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#B85435] dark:text-[#E28564]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Step 0{activeStep.stepIndex} · {activeStep.ruleApplied}
                  </span>
                </span>
              </div>

              <EquationComparison
                leftLabel="Learner's Transformation"
                leftTex={activeStep.learnerTex}
                rightLabel="Correct Transformation"
                rightTex={activeStep.correctTex}
                status={activeStep.isErrorOrigin ? 'diverges' : 'aligned'}
                note={activeStep.diagnosticNote}
              />

              {/* Related Mathematical Concepts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {reviewCase.conceptLinks.map((cl) => (
                  <button
                    key={cl.name}
                    type="button"
                    onClick={() => onNavigate(`/calculus/${cl.route}`)}
                    className="text-left rounded-xl border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4]/75 dark:bg-[#101015]/75 p-4 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                      {cl.name}
                    </div>
                    <p className="mt-1 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {cl.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Suggested Follow-Up Actions */}
          <section className="pt-6 border-t border-stone-900/10 dark:border-white/[0.09] space-y-4">
            <h2 className="font-display text-lg font-semibold text-stone-950 dark:text-[#F6F5F1]">
              Suggested Follow-Up Environments
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviewCase.followUpDrills.map((drill) => (
                <div
                  key={drill.title}
                  className="rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/85 dark:bg-[#101015]/85 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                      {drill.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
                      {drill.detail}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(`/calculus/${drill.route}`)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer w-fit"
                  >
                    <span>{drill.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
