import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { PRACTICE_PROBLEMS, type PracticeProblem } from './calculusData';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import { DisplayEquation, KaTeXNode } from './components/MathRender';
import { StructuredMathField } from './components/StructuredMathEditor';
import { areExpressionsEquivalent, exprToLatex } from './mathEngine';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface PracticeWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface SubmissionRecord {
  checked: boolean;
  correct: boolean;
  feedback: string;
}

export const PracticeWorkspace: React.FC<PracticeWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const problem = PRACTICE_PROBLEMS[activeIdx];

  const [singleChoice, setSingleChoice] = useState<Record<string, string>>({});
  const [multiChoice, setMultiChoice] = useState<Record<string, string[]>>({});
  const [exprInputs, setExprInputs] = useState<Record<string, string>>({});
  const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
  const [stepInputs, setStepInputs] = useState<Record<string, [string, string]>>({
    'pr-5': ['(7 - 7) / h', ''],
  });
  const [errorLineSelection, setErrorLineSelection] = useState<Record<string, string>>({});

  const [hintVisible, setHintVisible] = useState<Record<string, boolean>>({});
  const [submissions, setSubmissions] = useState<Record<string, SubmissionRecord>>({});

  const currentSub = submissions[problem.id];

  const solvedCount = useMemo(
    () => Object.values(submissions).filter((s) => s.correct).length,
    [submissions]
  );

  const checkProblem = (p: PracticeProblem) => {
    let correct = false;
    let feedback = '';

    if (p.kind === 'single-choice') {
      const picked = singleChoice[p.id];
      if (!picked) {
        setSubmissions((prev) => ({
          ...prev,
          [p.id]: { checked: true, correct: false, feedback: 'Select one option before checking.' },
        }));
        return;
      }
      correct = picked === p.correctIds?.[0];
      feedback = correct
        ? p.explanation
        : 'Not quite. Re-check the exponent reduction on each term and try again.';
    } else if (p.kind === 'multi-select') {
      const picked = [...(multiChoice[p.id] || [])].sort();
      const target = [...(p.correctIds || [])].sort();
      correct =
        picked.length === target.length &&
        picked.every((id, idx) => id === target[idx]);
      feedback = correct
        ? p.explanation
        : 'Verify each statement individually using f′(x) = 2x + 3.';
    } else if (p.kind === 'expression-input') {
      const raw = exprInputs[p.id] || '';
      const res = areExpressionsEquivalent(raw, p.expectedExpr || '', { allowH: false });
      if (!res.valid) {
        feedback = res.error || 'Enter a valid mathematical expression in x.';
      } else {
        correct = res.equivalent;
        feedback = correct
          ? p.explanation
          : 'Your expression does not match the derivative across sample x values. Check coefficients and signs.';
      }
    } else if (p.kind === 'short-answer') {
      const rawNum = Number((numericInputs[p.id] || '').trim());
      if (!Number.isFinite(rawNum) || !(numericInputs[p.id] || '').trim()) {
        feedback = 'Enter a numeric value for the tangent slope.';
      } else {
        correct = Math.abs(rawNum - (p.expectedNumeric ?? 0)) < 1e-4;
        feedback = correct
          ? p.explanation
          : 'Re-evaluate g′(x) = 3x² - 2 at x = 2 carefully.';
      }
    } else if (p.kind === 'step-derivation') {
      const [s1, s2] = stepInputs[p.id] || ['', ''];
      const c1 = areExpressionsEquivalent(s1, p.expectedSteps?.[0] || '(7-7)/h', {
        allowH: true,
      });
      const c2 = areExpressionsEquivalent(s2, p.expectedSteps?.[1] || '0', {
        allowH: true,
      });
      correct = c1.valid && c1.equivalent && c2.valid && c2.equivalent;
      feedback = correct
        ? p.explanation
        : 'Step 1 should simplify (f(x+h)-f(x))/h for f(x)=7, and Step 2 should evaluate the simplified limit.';
    } else if (p.kind === 'error-identification') {
      const pickedLine = errorLineSelection[p.id];
      if (!pickedLine) {
        feedback = 'Click the line in the derivation where the error first occurs.';
      } else {
        correct = pickedLine === p.errorLineId;
        feedback = correct
          ? p.explanation
          : 'That line is algebraically sound. Look closely at how 5x was differentiated.';
      }
    }

    setSubmissions((prev) => ({
      ...prev,
      [p.id]: { checked: true, correct, feedback },
    }));
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="practice"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* Left Problem Index Rail */}
        <aside className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/72 dark:bg-[#0D0D11]/82 p-4 overflow-y-auto shrink-0">
          <div className="flex items-center justify-between text-xs pb-3 border-b border-stone-900/8 dark:border-white/[0.08]">
            <span className="font-medium text-stone-700 dark:text-zinc-300">
              P05 · Differentiation Bench
            </span>
            <span className="font-mono-tabular text-stone-500 dark:text-zinc-400">
              {solvedCount}/{PRACTICE_PROBLEMS.length}
            </span>
          </div>

          <div className="mt-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
            {PRACTICE_PROBLEMS.map((p, idx) => {
              const active = idx === activeIdx;
              const sub = submissions[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`text-left px-3 py-2.5 rounded-xl border transition-colors shrink-0 lg:shrink cursor-pointer ${
                    active
                      ? 'border-stone-900/28 dark:border-white/28 bg-white/90 dark:bg-white/[0.06]'
                      : 'border-transparent hover:bg-stone-900/[0.04] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-400 dark:text-zinc-500">
                    <span>
                      0{p.number} · {p.kindLabel}
                    </span>
                    {sub?.checked && (
                      <span
                        className={
                          sub.correct
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-red-700 dark:text-red-400'
                        }
                      >
                        {sub.correct ? 'Verified' : 'Revise'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs font-medium text-stone-900 dark:text-zinc-100 truncate">
                    {p.title}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Focused Assessment Workspace */}
        <main className="flex-1 overflow-y-auto px-6 sm:px-12 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <header className="space-y-2 pb-5 border-b border-stone-900/10 dark:border-white/[0.09]">
              <div className="text-xs font-mono-tabular text-[#B85435] dark:text-[#E28564]">
                Problem 0{problem.number} of 0{PRACTICE_PROBLEMS.length} · {problem.kindLabel}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1]">
                {problem.title}
              </h1>
              <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-300 leading-relaxed">
                {problem.prompt}
              </p>
            </header>

            {problem.promptTex && <DisplayEquation tex={problem.promptTex} />}

            {/* Exercise Interaction Surface per Kind */}
            <div className="space-y-4">
              {problem.kind === 'expression-input' && (
                <StructuredMathField
                  label="Your Derivative Expression f′(x)"
                  value={exprInputs[problem.id] || ''}
                  onChange={(next) =>
                    setExprInputs((prev) => ({ ...prev, [problem.id]: next }))
                  }
                  placeholder="Enter derivative (e.g. 6x - 2)"
                />
              )}

              {problem.kind === 'single-choice' && problem.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {problem.options.map((opt) => {
                    const selected = singleChoice[problem.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSingleChoice((prev) => ({ ...prev, [problem.id]: opt.id }))
                        }
                        className={`text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
                          selected
                            ? 'border-stone-950 dark:border-white bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                            : 'border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4]/80 dark:bg-[#111116]/85 text-stone-900 dark:text-zinc-100 hover:border-stone-900/30 dark:hover:border-white/30'
                        }`}
                      >
                        <span className="font-mono-tabular text-xs uppercase opacity-70">
                          {opt.id}.
                        </span>
                        <KaTeXNode tex={opt.tex} />
                      </button>
                    );
                  })}
                </div>
              )}

              {problem.kind === 'multi-select' && problem.options && (
                <div className="space-y-2.5">
                  {problem.options.map((opt) => {
                    const list = multiChoice[problem.id] || [];
                    const checked = list.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const next = checked
                            ? list.filter((i) => i !== opt.id)
                            : [...list, opt.id];
                          setMultiChoice((prev) => ({ ...prev, [problem.id]: next }));
                        }}
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                          checked
                            ? 'border-[#B85435] dark:border-[#E28564] bg-[#B85435]/[0.06] dark:bg-[#E28564]/[0.08]'
                            : 'border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4]/80 dark:bg-[#111116]/85'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                              checked
                                ? 'bg-[#B85435] dark:bg-[#E28564] border-transparent text-white dark:text-stone-950'
                                : 'border-stone-400 dark:border-zinc-500'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </span>
                          <KaTeXNode tex={opt.tex} />
                        </div>
                        {opt.label && (
                          <span className="text-xs text-stone-500 dark:text-zinc-400">
                            {opt.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {problem.kind === 'short-answer' && (
                <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4]/85 dark:bg-[#111116]/85 p-4 flex items-center gap-4">
                  <span className="text-sm text-stone-700 dark:text-zinc-300">
                    <KaTeXNode tex="g'(2) =" />
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={numericInputs[problem.id] || ''}
                    onChange={(e) =>
                      setNumericInputs((prev) => ({ ...prev, [problem.id]: e.target.value }))
                    }
                    placeholder="Enter exact integer or decimal"
                    aria-label="Numerical answer"
                    className="flex-1 bg-transparent font-mono-tabular text-lg text-stone-950 dark:text-white focus:outline-none"
                  />
                </div>
              )}

              {problem.kind === 'step-derivation' && (
                <div className="space-y-4">
                  {[0, 1].map((stepIdx) => {
                    const pair = stepInputs[problem.id] || ['', ''];
                    return (
                      <div key={stepIdx} className="space-y-1.5">
                        <div className="text-xs font-medium text-stone-600 dark:text-zinc-400">
                          {stepIdx === 0
                            ? 'Step 1 · Difference quotient before taking the limit'
                            : 'Step 2 · Simplified value as h → 0'}
                        </div>
                        <StructuredMathField
                          compact={true}
                          value={pair[stepIdx]}
                          onChange={(next) => {
                            const updated: [string, string] = [...pair] as [string, string];
                            updated[stepIdx] = next;
                            setStepInputs((prev) => ({ ...prev, [problem.id]: updated }));
                          }}
                          placeholder={stepIdx === 0 ? '(7 - 7) / h' : '0'}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {problem.kind === 'error-identification' && problem.derivationLines && (
                <div className="space-y-2">
                  {problem.derivationLines.map((line) => {
                    const picked = errorLineSelection[problem.id] === line.id;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() =>
                          setErrorLineSelection((prev) => ({
                            ...prev,
                            [problem.id]: line.id,
                          }))
                        }
                        className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors cursor-pointer flex flex-wrap items-center justify-between gap-3 ${
                          picked
                            ? 'border-[#B85435] dark:border-[#E28564] bg-[#B85435]/[0.07] dark:bg-[#E28564]/[0.1]'
                            : 'border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4]/80 dark:bg-[#111116]/85 hover:border-stone-900/28 dark:hover:border-white/28'
                        }`}
                      >
                        <div className="flex items-center gap-3 overflow-x-auto">
                          <span className="font-mono-tabular text-xs text-stone-400 dark:text-zinc-500">
                            Line {line.stepNum}
                          </span>
                          <KaTeXNode tex={line.tex} />
                        </div>
                        <span className="text-xs text-stone-500 dark:text-zinc-400">
                          {line.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action & Check Controls */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => checkProblem(problem)}
                  className="px-4 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 cursor-pointer"
                >
                  Check Answer
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHintVisible((prev) => ({ ...prev, [problem.id]: !prev[problem.id] }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium text-stone-700 dark:text-zinc-300 hover:border-stone-900/28 dark:hover:border-white/28 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{hintVisible[problem.id] ? 'Hide Hint' : 'Hint'}</span>
                </button>
                {currentSub?.checked && (
                  <button
                    type="button"
                    onClick={() =>
                      setSubmissions((prev) => {
                        const copy = { ...prev };
                        delete copy[problem.id];
                        return copy;
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeIdx < PRACTICE_PROBLEMS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200 hover:text-[#B85435] dark:hover:text-[#E28564] cursor-pointer"
                  >
                    <span>Next Problem</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('/calculus/review')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                  >
                    <span>Open Diagnostic Error Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {hintVisible[problem.id] && (
              <div className="rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-stone-900/[0.03] dark:bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                <span className="font-medium text-stone-900 dark:text-zinc-100 mr-1.5">
                  Hint:
                </span>
                {problem.hint}
              </div>
            )}

            {currentSub?.checked && (
              <div
                className={`rounded-xl border px-5 py-4 space-y-2 ${
                  currentSub.correct
                    ? 'border-emerald-700/30 dark:border-emerald-400/30 bg-emerald-500/[0.05]'
                    : 'border-red-600/30 dark:border-red-400/30 bg-red-500/[0.05]'
                }`}
              >
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    currentSub.correct
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-red-800 dark:text-red-300'
                  }`}
                >
                  {currentSub.correct ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>{currentSub.correct ? 'Mathematically Verified' : 'Needs Revision'}</span>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-stone-700 dark:text-zinc-200">
                  {currentSub.feedback}
                </p>
                {problem.kind === 'expression-input' && exprInputs[problem.id] && (
                  <div className="pt-1 text-xs text-stone-500 dark:text-zinc-400">
                    Your rendered form:{' '}
                    <KaTeXNode tex={exprToLatex(exprInputs[problem.id])} />
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
