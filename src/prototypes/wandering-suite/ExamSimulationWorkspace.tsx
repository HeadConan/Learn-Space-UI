import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid,
  Send,
} from 'lucide-react';
import {
  EXAM_QUESTIONS,
  EXAM_SIMULATION_INFO,
} from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExamSimulationWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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
  const [submitted, setSubmitted] = useState(false);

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

  const currentQuestion = EXAM_QUESTIONS[currentIdx];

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
      <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0B0C10] text-slate-900 dark:text-slate-100">
        <header className="px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="font-mono-tabular text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              {EXAM_SIMULATION_INFO.testCode}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-medium">Official Score Record</span>
          </div>
          <WanderingSceneChrome
            currentScene="simulation"
            onNavigate={onNavigate}
            theme={theme}
            onToggleTheme={onToggleTheme}
            minimalSimulationMode
          />
        </header>

        <main className="flex-1 overflow-y-auto px-6 py-12">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  SIMULATION COMPLETED
                </div>
                <h1 className="font-display text-3xl font-semibold mt-1">
                  {stats.correctCount} / {EXAM_QUESTIONS.length} Correct
                </h1>
              </div>
              <div className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                Time Elapsed: {formatClock(elapsed)} · Answered {stats.answeredCount}/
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
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] p-5 space-y-2"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {sec.title}
                    </div>
                    <div className="font-mono-tabular text-2xl font-semibold">
                      {secCorrect} / {secQs.length}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Itemized Outcome Table */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11131A] overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                Itemized Response Log
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {EXAM_QUESTIONS.map((q) => {
                  const picked = answers[q.id];
                  const isCorrect = picked === q.correctOptionId;
                  return (
                    <div
                      key={q.id}
                      className="px-5 py-3 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular font-semibold mr-2">
                          Q{q.number}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300 truncate">
                          {q.questionPrompt}
                        </span>
                      </div>
                      <div className="font-mono-tabular shrink-0 flex items-center gap-3">
                        <span className="text-slate-500 dark:text-slate-400">
                          Picked: {picked || '—'} · Key: {q.correctOptionId}
                        </span>
                        <span
                          className={
                            isCorrect
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-rose-700 dark:text-rose-400 font-semibold'
                          }
                        >
                          {isCorrect ? 'PASS' : 'MISS'}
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
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Retake Simulation
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/wandering/review')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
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
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-[#0A0B0F] text-slate-900 dark:text-slate-100">
      {/* Strict Proctored CBT Top Header (No Agent hints or study tools) */}
      <header className="px-5 py-2.5 bg-slate-900 dark:bg-[#12141C] text-slate-100 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-mono-tabular text-xs font-semibold tracking-wider text-slate-300 whitespace-nowrap">
            {EXAM_SIMULATION_INFO.testCode}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            |
          </span>
          <span className="text-xs text-slate-300 truncate">
            Section {currentQuestion.sectionIndex} of 2 · {currentQuestion.sectionTitle}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-1.5 font-mono-tabular text-xs px-2.5 py-1 rounded bg-slate-800 text-slate-100">
            <Clock className="w-3.5 h-3.5 text-slate-300" />
            <span>{formatClock(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => setReviewOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Review ({stats.answeredCount}/{EXAM_QUESTIONS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-white text-slate-950 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Exam</span>
          </button>

          <WanderingSceneChrome
            currentScene="simulation"
            onNavigate={onNavigate}
            theme={theme}
            onToggleTheme={onToggleTheme}
            minimalSimulationMode
          />
        </div>
      </header>

      {/* Secondary Action Bar: Question Count & Mark for Review */}
      <div className="px-6 py-2 bg-white dark:bg-[#11131A] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-slate-300">
          Question {currentQuestion.number} of {EXAM_QUESTIONS.length}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setMarked((prev) => ({
                ...prev,
                [currentQuestion.id]: !prev[currentQuestion.id],
              }))
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border text-xs font-medium transition-colors cursor-pointer ${
              marked[currentQuestion.id]
                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{marked[currentQuestion.id] ? 'Marked for Review' : 'Mark for Review'}</span>
          </button>
        </div>
      </div>

      {/* Main Split CBT Viewport */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Exam Passage Panel */}
        <div className="lg:col-span-6 h-full overflow-y-auto bg-white dark:bg-[#0F1117] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-8">
          <div className="max-w-[60ch] mx-auto space-y-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-200 dark:border-slate-800">
              {currentQuestion.passageTitle}
            </h2>
            {currentQuestion.passageExcerpt.map((para, idx) => (
              <p
                key={idx}
                className="text-[15px] leading-[1.8] text-slate-800 dark:text-slate-200"
              >
                {para}
              </p>
            ))}
          </div>
        </div>

        {/* Right: Single-Focus Exam Question Panel */}
        <div className="lg:col-span-6 h-full overflow-y-auto bg-slate-50 dark:bg-[#0A0B0F] p-8 flex flex-col justify-between">
          <div className="max-w-xl mx-auto w-full space-y-6">
            <h3 className="text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
              {currentQuestion.questionPrompt}
            </h3>

            <div className="space-y-3" role="radiogroup" aria-label="Exam options">
              {currentQuestion.options.map((opt) => {
                const selected = answers[currentQuestion.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: opt.id,
                      }))
                    }
                    className={`w-full text-left p-4 rounded border transition-colors flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'border-slate-900 dark:border-slate-100 bg-white dark:bg-[#171923]'
                        : 'border-slate-300 dark:border-slate-800 bg-white/80 dark:bg-[#11131A] hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center font-mono-tabular text-[11px] font-semibold shrink-0 ${
                        selected
                          ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-950'
                          : 'border-slate-400 dark:border-slate-600 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {opt.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom CBT Controls */}
          <div className="max-w-xl mx-auto w-full pt-8 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 mt-8">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#11131A] text-xs font-medium disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1.5">
              {EXAM_QUESTIONS.map((q, idx) => {
                const isAns = Boolean(answers[q.id]);
                const isFlag = Boolean(marked[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-7 h-7 rounded text-xs font-mono-tabular border cursor-pointer ${
                      idx === currentIdx
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 font-semibold'
                        : isFlag
                          ? 'border-amber-500 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30'
                          : isAns
                            ? 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                            : 'border-slate-300 dark:border-slate-800 text-slate-500 dark:text-slate-500'
                    }`}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>

            {currentIdx < EXAM_QUESTIONS.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <span>Finish</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Question Navigator Modal */}
      {reviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-lg bg-white dark:bg-[#12141C] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold">Exam Question Navigator</span>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {EXAM_QUESTIONS.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setReviewOpen(false);
                  }}
                  className="w-full px-5 py-3 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-mono-tabular font-semibold">
                      Q{q.number} · Section {q.sectionIndex}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {q.questionPrompt}
                    </div>
                  </div>
                  <div className="font-mono-tabular shrink-0 flex items-center gap-3">
                    {marked[q.id] && (
                      <span className="text-amber-600 dark:text-amber-400">Marked</span>
                    )}
                    <span
                      className={
                        answers[q.id]
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400'
                      }
                    >
                      {answers[q.id] ? `Answered (${answers[q.id]})` : 'Unanswered'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pre-Submission Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#12141C] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Submit Examination?</h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  You have answered{' '}
                  <span className="font-mono-tabular font-semibold">
                    {stats.answeredCount}
                  </span>{' '}
                  of {EXAM_QUESTIONS.length} questions (
                  <span className="font-mono-tabular font-semibold">
                    {stats.unansweredCount}
                  </span>{' '}
                  unanswered,{' '}
                  <span className="font-mono-tabular font-semibold">
                    {stats.markedCount}
                  </span>{' '}
                  marked for review). Once submitted, answers cannot be altered.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  setSubmitted(true);
                }}
                className="px-4 py-2 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
