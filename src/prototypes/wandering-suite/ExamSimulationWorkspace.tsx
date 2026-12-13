import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  EXAM_QUESTIONS,
  EXAM_SIMULATION_INFO,
} from './suiteData';
import {
  ExamLiquidStepperDock,
  ExamNavigatorModal,
  ExamSubmitModal,
  ExamTypographySettingsPanel,
  MonochromeLiquidOptionCard,
  ProctoredExamHeader,
  formatExamClock,
  getExamFontClass,
  type ExamFontFamily,
  type ExamFontSize,
} from './atoms/SimulationAtoms';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExamSimulationWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ExamSimulationWorkspace: React.FC<
  ExamSimulationWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(
    EXAM_SIMULATION_INFO.totalTimeSeconds
  );
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Typography preferences: Inter vs Anthropic Serif + text scale
  const [fontFamily, setFontFamily] = useState<ExamFontFamily>(() => {
    try {
      const saved = window.localStorage.getItem('wandering_sim_font');
      return saved === 'inter' || saved === 'anthropic-serif'
        ? saved
        : 'anthropic-serif';
    } catch {
      return 'anthropic-serif';
    }
  });
  const [fontSize, setFontSize] = useState<ExamFontSize>(() => {
    try {
      const saved = window.localStorage.getItem('wandering_sim_font_size');
      return saved === 'sm' || saved === 'md' || saved === 'lg' ? saved : 'md';
    } catch {
      return 'md';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('wandering_sim_font', fontFamily);
    } catch {
      // ignore storage failure
    }
  }, [fontFamily]);

  useEffect(() => {
    try {
      window.localStorage.setItem('wandering_sim_font_size', fontSize);
    } catch {
      // ignore storage failure
    }
  }, [fontSize]);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen]);

  const passageGlass = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0.6,
    pressSquish: 0.004,
    tremorStrength: 0.004,
    applyTransform: false,
  });

  const questionGlass = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0.6,
    pressSquish: 0.004,
    tremorStrength: 0.004,
    applyTransform: false,
  });

  const currentQuestion = EXAM_QUESTIONS[currentIdx];
  const examFontClass = getExamFontClass(fontFamily);

  const passageProseSize =
    fontSize === 'sm'
      ? 'text-[14.5px] leading-[1.72]'
      : fontSize === 'lg'
        ? 'text-[17.5px] leading-[1.86]'
        : 'text-[15.5px] leading-[1.8]';

  const promptProseSize =
    fontSize === 'sm'
      ? 'text-[15px] leading-relaxed'
      : fontSize === 'lg'
        ? 'text-[18px] leading-relaxed'
        : 'text-[16.5px] leading-relaxed';

  const stats = useMemo(() => {
    const answeredCount = EXAM_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;
    const markedCount = EXAM_QUESTIONS.filter((q) => Boolean(marked[q.id])).length;
    const correctCount = EXAM_QUESTIONS.filter(
      (q) => answers[q.id] === q.correctOptionId
    ).length;
    return {
      answeredCount,
      unansweredCount: EXAM_QUESTIONS.length - answeredCount,
      markedCount,
      correctCount,
    };
  }, [answers, marked]);

  if (submitted) {
    const elapsed = EXAM_SIMULATION_INFO.totalTimeSeconds - secondsLeft;
    return (
      <div
        className={`h-screen w-screen flex flex-col overflow-hidden sim-monochrome-ambient text-zinc-950 dark:text-white p-3 sm:p-4 gap-3 ${examFontClass}`}
      >
        <header className="sim-liquid-glass relative overflow-visible rounded-2xl px-5 py-3 flex items-center justify-between gap-4 shrink-0 z-30">
          <span aria-hidden="true" className="sim-mono-fresnel" />
          <div className="relative z-[1] flex items-center gap-3 min-w-0">
            <span className="font-mono-tabular text-xs font-semibold tracking-wider text-zinc-950 dark:text-white whitespace-nowrap">
              {EXAM_SIMULATION_INFO.testCode}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 truncate">
              Official Monochrome Score Record
            </span>
          </div>

          <div className="relative z-[1] flex items-center gap-2 shrink-0">
            <WanderingSceneChrome
              currentScene="simulation"
              onNavigate={onNavigate}
              theme={theme}
              onToggleTheme={onToggleTheme}
              minimalSimulationMode
            />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="sim-liquid-glass relative overflow-hidden rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <span aria-hidden="true" className="sim-mono-fresnel" />
              <div className="relative z-[1]">
                <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                  Simulation Completed · {fontFamily === 'inter' ? 'Inter' : 'Anthropic Serif'}
                </div>
                <h1 className="text-3xl font-semibold mt-1 tracking-tight tabular-nums">
                  {stats.correctCount} / {EXAM_QUESTIONS.length} Correct
                </h1>
              </div>
              <div className="relative z-[1] font-mono-tabular text-xs text-zinc-600 dark:text-zinc-300">
                Elapsed {formatExamClock(elapsed)} · Answered {stats.answeredCount}/
                {EXAM_QUESTIONS.length}
              </div>
            </div>

            {/* Section Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {EXAM_SIMULATION_INFO.sections.map((sec) => {
                const secQs = EXAM_QUESTIONS.filter(
                  (q) => q.sectionIndex === sec.index
                );
                const secCorrect = secQs.filter(
                  (q) => answers[q.id] === q.correctOptionId
                ).length;
                return (
                  <div
                    key={sec.index}
                    className="sim-liquid-glass-card relative overflow-hidden rounded-2xl p-5 space-y-2"
                  >
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      {sec.title}
                    </div>
                    <div className="font-mono-tabular text-2xl font-semibold text-zinc-950 dark:text-white">
                      {secCorrect} / {secQs.length}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Itemized Monochrome Log */}
            <div className="sim-liquid-glass relative overflow-hidden rounded-2xl">
              <span aria-hidden="true" className="sim-mono-fresnel" />
              <div className="relative z-[1] px-5 py-3.5 border-b border-zinc-950/10 dark:border-white/[0.1] text-xs font-semibold">
                Itemized Response Log
              </div>
              <div className="relative z-[1] divide-y divide-zinc-950/8 dark:divide-white/[0.08]">
                {EXAM_QUESTIONS.map((q) => {
                  const picked = answers[q.id];
                  const isCorrect = picked === q.correctOptionId;
                  return (
                    <div
                      key={q.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular font-semibold mr-2">
                          Q{q.number}
                        </span>
                        <span className="text-zinc-600 dark:text-zinc-300 truncate">
                          {q.questionPrompt}
                        </span>
                      </div>
                      <div className="font-mono-tabular shrink-0 flex items-center gap-3">
                        <span className="text-zinc-500 dark:text-zinc-400">
                          Picked {picked || '—'} · Key {q.correctOptionId}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                            isCorrect
                              ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                              : 'border-dashed border-zinc-950/35 dark:border-white/35 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{isCorrect ? 'PASS' : 'MISS'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setMarked({});
                  setCurrentIdx(0);
                  setSecondsLeft(EXAM_SIMULATION_INFO.totalTimeSeconds);
                  setSubmitted(false);
                }}
                className="sim-liquid-glass-card px-4 py-2 rounded-xl text-xs font-medium text-zinc-900 dark:text-white cursor-pointer"
              >
                Retake Simulation
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/wandering/review')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Inspect Diagnostic Performance Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden sim-monochrome-ambient text-zinc-950 dark:text-white p-3 sm:p-4 gap-3 relative ${examFontClass}`}
    >
      {/* Atom E1 — Monochrome Liquid Glass Proctored Top Header */}
      <ProctoredExamHeader
        testCode={EXAM_SIMULATION_INFO.testCode}
        sectionIndex={currentQuestion.sectionIndex}
        totalSections={EXAM_SIMULATION_INFO.sections.length}
        sectionTitle={currentQuestion.sectionTitle}
        secondsLeft={secondsLeft}
        answeredCount={stats.answeredCount}
        totalQuestions={EXAM_QUESTIONS.length}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((v) => !v)}
        onOpenReview={() => setReviewOpen(true)}
        onOpenSubmit={() => setConfirmOpen(true)}
        sceneSwitcher={
          <WanderingSceneChrome
            currentScene="simulation"
            onNavigate={onNavigate}
            theme={theme}
            onToggleTheme={onToggleTheme}
            minimalSimulationMode
          />
        }
      />

      {/* Atom E2 — Floating Liquid Glass Settings Popover (Inter / Anthropic Serif) */}
      {settingsOpen && (
        <div className="fixed top-[68px] right-4 sm:right-6 z-40 w-[340px] max-w-[calc(100vw-2rem)]">
          <ExamTypographySettingsPanel
            fontFamily={fontFamily}
            fontSize={fontSize}
            theme={theme}
            onChangeFontFamily={setFontFamily}
            onChangeFontSize={setFontSize}
            onToggleTheme={onToggleTheme}
            onClose={() => setSettingsOpen(false)}
          />
        </div>
      )}

      {/* Main Split Monochrome Liquid Glass Exam Stage */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 relative">
        {/* Left: Liquid Glass Passage Surface */}
        <section
          ref={passageGlass.ref}
          {...passageGlass.handlers}
          aria-label="Exam Reading Passage"
          className="lg:col-span-6 h-full min-h-0 sim-liquid-glass relative overflow-hidden rounded-2xl flex flex-col"
        >
          <span aria-hidden="true" className="sim-mono-fresnel" />

          <div className="relative z-[1] px-6 sm:px-8 py-3 border-b border-zinc-950/8 dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
            <span className="font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200">
              Passage Excerpt · Section {currentQuestion.sectionIndex}
            </span>
            <span className="font-mono-tabular">
              {fontFamily === 'inter' ? 'Inter' : 'Anthropic Serif'}
            </span>
          </div>

          <div className="relative z-[1] flex-1 overflow-y-auto px-6 sm:px-10 py-8 pb-20">
            <div className="max-w-[58ch] mx-auto space-y-5">
              <h2
                className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white pb-3 border-b border-zinc-950/10 dark:border-white/[0.1]"
                style={{ textWrap: 'balance' }}
              >
                {currentQuestion.passageTitle}
              </h2>
              {currentQuestion.passageExcerpt.map((para, idx) => (
                <p
                  key={idx}
                  className={`${passageProseSize} text-zinc-800 dark:text-zinc-200`}
                >
                  {para}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Liquid Glass Question & Monochrome Option Cards */}
        <section
          ref={questionGlass.ref}
          {...questionGlass.handlers}
          aria-label="Exam Question Panel"
          className="lg:col-span-6 h-full min-h-0 sim-liquid-glass relative overflow-hidden rounded-2xl flex flex-col"
        >
          <span aria-hidden="true" className="sim-mono-fresnel" />

          {/* Secondary Question Count & Mark Bar */}
          <div className="relative z-[1] px-6 sm:px-8 py-3 border-b border-zinc-950/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
            <span className="font-mono-tabular text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Question {currentQuestion.number} of {EXAM_QUESTIONS.length}
            </span>

            <button
              type="button"
              onClick={() =>
                setMarked((prev) => ({
                  ...prev,
                  [currentQuestion.id]: !prev[currentQuestion.id],
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                marked[currentQuestion.id]
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                  : 'border-zinc-950/14 dark:border-white/[0.15] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.08]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  marked[currentQuestion.id] ? 'fill-current' : ''
                }`}
              />
              <span>
                {marked[currentQuestion.id]
                  ? 'Marked for Review'
                  : 'Mark for Review'}
              </span>
            </button>
          </div>

          <div className="relative z-[1] flex-1 overflow-y-auto px-6 sm:px-10 py-8 pb-24">
            <div className="max-w-xl mx-auto w-full space-y-6">
              <h3
                className={`${promptProseSize} font-medium text-zinc-950 dark:text-white`}
              >
                {currentQuestion.questionPrompt}
              </h3>

              <div
                className="space-y-3"
                role="radiogroup"
                aria-label="Exam options"
              >
                {currentQuestion.options.map((opt) => (
                  <MonochromeLiquidOptionCard
                    key={opt.id}
                    optionId={opt.id}
                    text={opt.text}
                    selected={answers[currentQuestion.id] === opt.id}
                    onSelect={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: opt.id,
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Atom E4 — Floating Liquid Glass Stepper Capsule */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <div className="pointer-events-auto">
            <ExamLiquidStepperDock
              questions={EXAM_QUESTIONS}
              currentIdx={currentIdx}
              answers={answers}
              marked={marked}
              onSelectIndex={setCurrentIdx}
              onFinish={() => setConfirmOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Question Navigator Modal */}
      {reviewOpen && (
        <ExamNavigatorModal
          questions={EXAM_QUESTIONS}
          answers={answers}
          marked={marked}
          onJump={(idx) => {
            setCurrentIdx(idx);
            setReviewOpen(false);
          }}
          onClose={() => setReviewOpen(false)}
        />
      )}

      {/* Pre-Submission Confirmation Modal */}
      {confirmOpen && (
        <ExamSubmitModal
          answeredCount={stats.answeredCount}
          unansweredCount={stats.unansweredCount}
          markedCount={stats.markedCount}
          totalQuestions={EXAM_QUESTIONS.length}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            setSubmitted(true);
          }}
        />
      )}
    </div>
  );
};
