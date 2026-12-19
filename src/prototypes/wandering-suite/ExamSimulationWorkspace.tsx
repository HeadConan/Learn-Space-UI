import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Send,
  XCircle,
} from 'lucide-react';
import {
  EXAM_QUESTIONS,
  EXAM_SIMULATION_INFO,
} from './suiteData';
import {
  TOEFL_DISCUSSION_WRITING_TASK,
  TOEFL_INTEGRATED_WRITING_TASK,
} from './toeflWritingData';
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
import {
  AcademicDiscussionThread,
  IntegratedSourceDeck,
  MonochromeCbtEditor,
  WritingEvaluationSheet,
  countEssayWords,
} from './atoms/WritingAtoms';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

export type SimulationTrackId = 'reading' | 'writing-1' | 'writing-2';

interface ExamSimulationWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  initialTrack?: SimulationTrackId;
}

export const ExamSimulationWorkspace: React.FC<
  ExamSimulationWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme, initialTrack = 'reading' }) => {
  const [activeTrack, setActiveTrack] =
    useState<SimulationTrackId>(initialTrack);

  // Reading track state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [readingSecondsLeft, setReadingSecondsLeft] = useState(
    EXAM_SIMULATION_INFO.totalTimeSeconds
  );
  const [readingSubmitted, setReadingSubmitted] = useState(false);

  // Writing tracks state (Task 1 Integrated + Task 2 Academic Discussion)
  const [integratedEssay, setIntegratedEssay] = useState('');
  const [discussionEssay, setDiscussionEssay] = useState('');
  const [writing1SecondsLeft, setWriting1SecondsLeft] = useState(
    TOEFL_INTEGRATED_WRITING_TASK.timeSeconds
  );
  const [writing2SecondsLeft, setWriting2SecondsLeft] = useState(
    TOEFL_DISCUSSION_WRITING_TASK.timeSeconds
  );
  const [writing1Submitted, setWriting1Submitted] = useState(false);
  const [writing2Submitted, setWriting2Submitted] = useState(false);

  // Shared modal & settings UI state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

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
    setActiveTrack(initialTrack);
  }, [initialTrack]);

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

  // Countdown tick for whichever active track isn't submitted
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (activeTrack === 'reading' && !readingSubmitted) {
        setReadingSecondsLeft((prev) => {
          if (prev <= 1) {
            setReadingSubmitted(true);
            return 0;
          }
          return prev - 1;
        });
      } else if (activeTrack === 'writing-1' && !writing1Submitted) {
        setWriting1SecondsLeft((prev) => {
          if (prev <= 1) {
            setWriting1Submitted(true);
            return 0;
          }
          return prev - 1;
        });
      } else if (activeTrack === 'writing-2' && !writing2Submitted) {
        setWriting2SecondsLeft((prev) => {
          if (prev <= 1) {
            setWriting2Submitted(true);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    activeTrack,
    readingSubmitted,
    writing1Submitted,
    writing2Submitted,
  ]);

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

  const readingStats = useMemo(() => {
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

  const writing1Checks = useMemo(() => {
    const lower = integratedEssay.toLowerCase();
    return TOEFL_INTEGRATED_WRITING_TASK.points.map((pt) => ({
      id: pt.id,
      label: `Addresses ${pt.label} (${pt.lectureRebuttalTitle})`,
      matched: pt.keywords.some((kw) => lower.includes(kw)),
    }));
  }, [integratedEssay]);

  const writing2Checks = useMemo(() => {
    const lower = discussionEssay.toLowerCase();
    return TOEFL_DISCUSSION_WRITING_TASK.rubricChecks.map((rc) => ({
      id: rc.id,
      label: rc.label,
      matched: rc.keywords.some((kw) => lower.includes(kw)),
    }));
  }, [discussionEssay]);

  const activeSecondsLeft =
    activeTrack === 'reading'
      ? readingSecondsLeft
      : activeTrack === 'writing-1'
        ? writing1SecondsLeft
        : writing2SecondsLeft;

  const activeSectionMeta =
    activeTrack === 'reading'
      ? {
          index: currentQuestion.sectionIndex,
          total: EXAM_SIMULATION_INFO.sections.length,
          title: currentQuestion.sectionTitle,
          answered: readingStats.answeredCount,
          totalItems: EXAM_QUESTIONS.length,
        }
      : activeTrack === 'writing-1'
        ? {
            index: 1,
            total: 2,
            title: TOEFL_INTEGRATED_WRITING_TASK.taskCode,
            answered: countEssayWords(integratedEssay) >= 150 ? 1 : 0,
            totalItems: 1,
          }
        : {
            index: 2,
            total: 2,
            title: TOEFL_DISCUSSION_WRITING_TASK.taskCode,
            answered: countEssayWords(discussionEssay) >= 100 ? 1 : 0,
            totalItems: 1,
          };

  const trackTabBar = (
    <div className="sim-liquid-glass relative overflow-hidden rounded-2xl px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
      <span aria-hidden="true" className="sim-mono-fresnel" />
      <div
        className="relative z-[1] flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Exam simulation sections"
      >
        {(
          [
            { id: 'reading', label: 'Reading CBT · 6 Qs' },
            { id: 'writing-1', label: 'Writing Task 1 · Integrated' },
            { id: 'writing-2', label: 'Writing Task 2 · Academic Discussion' },
          ] as const
        ).map((tab) => {
          const active = activeTrack === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTrack(tab.id);
                setReviewOpen(false);
                setConfirmOpen(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold'
                  : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.08]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="relative z-[1] text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
        {activeTrack === 'reading'
          ? 'Proctored MCQ Mode'
          : activeTrack === 'writing-1'
            ? '20:00 · 150–225 words recommended'
            : '10:00 · 100+ words minimum'}
      </div>
    </div>
  );

  // If current Reading track is submitted and active
  if (activeTrack === 'reading' && readingSubmitted) {
    const elapsed = EXAM_SIMULATION_INFO.totalTimeSeconds - readingSecondsLeft;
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
              currentScene={activeTrack === 'reading' ? 'mock-exam' : 'writing'}
              onNavigate={onNavigate}
              theme={theme}
              onToggleTheme={onToggleTheme}
              minimalSimulationMode
            />
          </div>
        </header>

        {trackTabBar}

        <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="sim-liquid-glass relative overflow-hidden rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <span aria-hidden="true" className="sim-mono-fresnel" />
              <div className="relative z-[1]">
                <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
                  Simulation Completed ·{' '}
                  {fontFamily === 'inter' ? 'Inter' : 'Anthropic Serif'}
                </div>
                <h1 className="text-3xl font-semibold mt-1 tracking-tight tabular-nums">
                  {readingStats.correctCount} / {EXAM_QUESTIONS.length} Correct
                </h1>
              </div>
              <div className="relative z-[1] font-mono-tabular text-xs text-zinc-600 dark:text-zinc-300">
                Elapsed {formatExamClock(elapsed)} · Answered{' '}
                {readingStats.answeredCount}/{EXAM_QUESTIONS.length}
              </div>
            </div>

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
                  setReadingSecondsLeft(EXAM_SIMULATION_INFO.totalTimeSeconds);
                  setReadingSubmitted(false);
                }}
                className="sim-liquid-glass-card px-4 py-2 rounded-xl text-xs font-medium text-zinc-900 dark:text-white cursor-pointer"
              >
                Retake Reading
              </button>

              <button
                type="button"
                onClick={() => setActiveTrack('writing-1')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Proceed to TOEFL Writing Task 1</span>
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
        sectionIndex={activeSectionMeta.index}
        totalSections={activeSectionMeta.total}
        sectionTitle={activeSectionMeta.title}
        secondsLeft={activeSecondsLeft}
        answeredCount={activeSectionMeta.answered}
        totalQuestions={activeSectionMeta.totalItems}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((v) => !v)}
        onOpenReview={() => {
          if (activeTrack === 'reading') {
            setReviewOpen(true);
          } else if (activeTrack === 'writing-1') {
            setWriting1Submitted(true);
          } else {
            setWriting2Submitted(true);
          }
        }}
        onOpenSubmit={() => setConfirmOpen(true)}
        sceneSwitcher={
          <WanderingSceneChrome
            currentScene={activeTrack === 'reading' ? 'mock-exam' : 'writing'}
            onNavigate={onNavigate}
            theme={theme}
            onToggleTheme={onToggleTheme}
            minimalSimulationMode
          />
        }
      />

      {/* Unified Track Switcher: Reading CBT | Writing Task 1 | Writing Task 2 */}
      {trackTabBar}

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

      {/* ACTIVE TRACK 1: READING CBT */}
      {activeTrack === 'reading' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 relative">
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

          <section
            ref={questionGlass.ref}
            {...questionGlass.handlers}
            aria-label="Exam Question Panel"
            className="lg:col-span-6 h-full min-h-0 sim-liquid-glass relative overflow-hidden rounded-2xl flex flex-col"
          >
            <span aria-hidden="true" className="sim-mono-fresnel" />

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
      )}

      {/* ACTIVE TRACK 2: TOEFL WRITING TASK 1 — INTEGRATED */}
      {activeTrack === 'writing-1' &&
        (writing1Submitted ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-2 py-4">
            <WritingEvaluationSheet
              taskTitle={TOEFL_INTEGRATED_WRITING_TASK.title}
              taskLabel={TOEFL_INTEGRATED_WRITING_TASK.taskCode}
              essayText={integratedEssay}
              elapsedSeconds={
                TOEFL_INTEGRATED_WRITING_TASK.timeSeconds - writing1SecondsLeft
              }
              minWords={TOEFL_INTEGRATED_WRITING_TASK.targetWords.min}
              coverageChecks={writing1Checks}
              sampleEssay={TOEFL_INTEGRATED_WRITING_TASK.sampleEssay}
              onRevise={() => setWriting1Submitted(false)}
              onNextTask={() => setActiveTrack('writing-2')}
              nextTaskLabel="Continue to Task 2 · Academic Discussion"
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 relative">
            <div className="lg:col-span-5 h-full min-h-0">
              <IntegratedSourceDeck
                task={TOEFL_INTEGRATED_WRITING_TASK}
                fontSize={fontSize}
              />
            </div>

            <div className="lg:col-span-7 h-full min-h-0">
              <MonochromeCbtEditor
                instruction={TOEFL_INTEGRATED_WRITING_TASK.instruction}
                value={integratedEssay}
                onChange={setIntegratedEssay}
                minWords={TOEFL_INTEGRATED_WRITING_TASK.targetWords.min}
                maxWords={TOEFL_INTEGRATED_WRITING_TASK.targetWords.max}
                fontSize={fontSize}
                onLoadSample={() =>
                  setIntegratedEssay(TOEFL_INTEGRATED_WRITING_TASK.sampleEssay)
                }
                placeholder="Synthesize how the lecturer challenges each point from the reading passage (150–225 words)..."
              />
            </div>

            <div className="pointer-events-none absolute bottom-4 right-6 z-20">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="pointer-events-auto sim-liquid-glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-zinc-950 dark:text-white hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <span>Evaluate Task 1 Draft</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

      {/* ACTIVE TRACK 3: TOEFL WRITING TASK 2 — ACADEMIC DISCUSSION */}
      {activeTrack === 'writing-2' &&
        (writing2Submitted ? (
          <div className="flex-1 min-h-0 overflow-y-auto px-2 py-4">
            <WritingEvaluationSheet
              taskTitle={TOEFL_DISCUSSION_WRITING_TASK.title}
              taskLabel={TOEFL_DISCUSSION_WRITING_TASK.taskCode}
              essayText={discussionEssay}
              elapsedSeconds={
                TOEFL_DISCUSSION_WRITING_TASK.timeSeconds - writing2SecondsLeft
              }
              minWords={TOEFL_DISCUSSION_WRITING_TASK.targetWords.min}
              coverageChecks={writing2Checks}
              sampleEssay={TOEFL_DISCUSSION_WRITING_TASK.sampleEssay}
              onRevise={() => setWriting2Submitted(false)}
              onNextTask={() => onNavigate('/toefl/report')}
              nextTaskLabel="Open Diagnostic Score Report"
            />
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 relative">
            <div className="lg:col-span-5 h-full min-h-0">
              <AcademicDiscussionThread
                task={TOEFL_DISCUSSION_WRITING_TASK}
                fontSize={fontSize}
              />
            </div>

            <div className="lg:col-span-7 h-full min-h-0">
              <MonochromeCbtEditor
                instruction={TOEFL_DISCUSSION_WRITING_TASK.instruction}
                value={discussionEssay}
                onChange={setDiscussionEssay}
                minWords={TOEFL_DISCUSSION_WRITING_TASK.targetWords.min}
                fontSize={fontSize}
                onLoadSample={() =>
                  setDiscussionEssay(TOEFL_DISCUSSION_WRITING_TASK.sampleEssay)
                }
                placeholder="Respond to Dr. Vance's question and engage Claire or Marcus's perspective (100+ words)..."
              />
            </div>

            <div className="pointer-events-none absolute bottom-4 right-6 z-20">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="pointer-events-auto sim-liquid-glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-zinc-950 dark:text-white hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <span>Evaluate Discussion Post</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

      {/* Question Navigator Modal (Reading CBT) */}
      {reviewOpen && activeTrack === 'reading' && (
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
      {confirmOpen &&
        (activeTrack === 'reading' ? (
          <ExamSubmitModal
            answeredCount={readingStats.answeredCount}
            unansweredCount={readingStats.unansweredCount}
            markedCount={readingStats.markedCount}
            totalQuestions={EXAM_QUESTIONS.length}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => {
              setConfirmOpen(false);
              setReadingSubmitted(true);
            }}
          />
        ) : (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="sim-liquid-glass relative overflow-hidden w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
              <span aria-hidden="true" className="sim-mono-fresnel" />
              <div className="relative z-[1] space-y-1.5">
                <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                  Submit{' '}
                  {activeTrack === 'writing-1'
                    ? 'Integrated Essay'
                    : 'Academic Discussion Post'}
                  ?
                </h3>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  Current length:{' '}
                  <span className="font-mono-tabular font-semibold text-zinc-950 dark:text-white">
                    {countEssayWords(
                      activeTrack === 'writing-1'
                        ? integratedEssay
                        : discussionEssay
                    )}{' '}
                    words
                  </span>
                  . Submitting opens your structural coverage check against reference points.
                </p>
              </div>
              <div className="relative z-[1] flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-950/18 dark:border-white/[0.18] text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer"
                >
                  Continue Writing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    if (activeTrack === 'writing-1') {
                      setWriting1Submitted(true);
                    } else {
                      setWriting2Submitted(true);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  Submit & Inspect
                </button>
              </div>
            </div>
          </div>
        ))}
    </div>
  );
};
