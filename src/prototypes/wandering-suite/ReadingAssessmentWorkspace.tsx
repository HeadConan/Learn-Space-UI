import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Highlighter,
  MessageSquarePlus,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  ASSESSMENT_PASSAGE,
  ASSESSMENT_QUESTIONS,
  ASSESSMENT_SOURCE_META,
  type AssessmentQuestion,
} from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ReadingAssessmentWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type HighlightInk = 'amber' | 'sky' | 'rose';

interface SentenceAnnotation {
  ink: HighlightInk;
  note?: string;
}

const INK_STYLES: Record<
  HighlightInk,
  { label: string; bgClass: string; swatchClass: string }
> = {
  amber: {
    label: 'Warm Amber',
    bgClass: 'bg-amber-300/40 dark:bg-amber-400/22 rounded px-0.5',
    swatchClass: 'bg-amber-400',
  },
  sky: {
    label: 'Cobalt Ink',
    bgClass: 'bg-sky-300/35 dark:bg-sky-400/22 rounded px-0.5',
    swatchClass: 'bg-sky-400',
  },
  rose: {
    label: 'Terracotta',
    bgClass: 'bg-rose-300/35 dark:bg-[#E28564]/28 rounded px-0.5',
    swatchClass: 'bg-[#E28564]',
  },
};

export const ReadingAssessmentWorkspace: React.FC<
  ReadingAssessmentWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [highlightMode, setHighlightMode] = useState<HighlightInk | null>(null);
  const [annotations, setAnnotations] = useState<Record<string, SentenceAnnotation>>({
    'p1-s1': {
      ink: 'amber',
      note: 'Core paradox: sharpest disparity happens hours after sunset, not noon.',
    },
  });
  const [activeNoteTargetId, setActiveNoteTargetId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Reusable assessment answer store keyed by question id
  const [answers, setAnswers] = useState<
    Record<
      string,
      {
        selectedOptions?: string[];
        evidenceSentenceId?: string;
        matching?: Record<string, string>;
        textResponse?: string;
      }
    >
  >({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [focusedEvidenceId, setFocusedEvidenceId] = useState<string | null>(null);
  const [assessmentSubmitted, setAssessmentSubmitted] = useState(false);

  const currentQuestion: AssessmentQuestion = ASSESSMENT_QUESTIONS[currentIdx];
  const currentAnswer = answers[currentQuestion.id] || {};
  const isChecked = Boolean(checkedQuestions[currentQuestion.id]) || assessmentSubmitted;

  const isQuestionAnswered = (q: AssessmentQuestion) => {
    const a = answers[q.id];
    if (!a) return false;
    if (q.kind === 'single-choice' || q.kind === 'multi-select') {
      return (a.selectedOptions?.length ?? 0) > 0;
    }
    if (q.kind === 'evidence-highlight') {
      return Boolean(a.evidenceSentenceId);
    }
    if (q.kind === 'matching') {
      return (
        Object.keys(a.matching || {}).length === (q.matchingPairs?.length ?? 0)
      );
    }
    return Boolean(a.textResponse && a.textResponse.trim().length >= 8);
  };

  const evaluateQuestion = (
    q: AssessmentQuestion
  ): { correct: boolean; feedback: string } => {
    const a = answers[q.id] || {};
    if (q.kind === 'single-choice') {
      const picked = a.selectedOptions?.[0];
      const correct = picked === q.correctOptionIds?.[0];
      return {
        correct,
        feedback: correct ? 'Correct choice' : 'Review mechanism in passage',
      };
    }
    if (q.kind === 'multi-select') {
      const picked = [...(a.selectedOptions || [])].sort();
      const target = [...(q.correctOptionIds || [])].sort();
      const correct =
        picked.length === target.length &&
        picked.every((val, idx) => val === target[idx]);
      return {
        correct,
        feedback: correct
          ? 'Both required conditions identified'
          : `Expected ${target.length} conditions`,
      };
    }
    if (q.kind === 'evidence-highlight') {
      const correct = a.evidenceSentenceId === q.targetSentenceId;
      return {
        correct,
        feedback: correct
          ? 'Exact empirical proof sentence bound'
          : 'Bound sentence is background context rather than direct proof',
      };
    }
    if (q.kind === 'matching') {
      const pairs = q.matchingPairs || [];
      const allCorrect = pairs.every(
        (p) => a.matching?.[p.leftId] === p.correctRight
      );
      return {
        correct: allCorrect,
        feedback: allCorrect
          ? 'All structural mappings aligned'
          : 'One or more interventions mismatched',
      };
    }
    const text = (a.textResponse || '').toLowerCase();
    const keywords = q.rubricKeywords || [];
    const hits = keywords.filter((kw) => text.includes(kw.toLowerCase())).length;
    const minNeeded = q.kind === 'short-answer' ? 2 : 3;
    const correct = hits >= minNeeded;
    return {
      correct,
      feedback: `${hits}/${keywords.length} key reasoning anchors covered`,
    };
  };

  const answeredCount = useMemo(
    () => ASSESSMENT_QUESTIONS.filter(isQuestionAnswered).length,
    [answers]
  );

  const handleSentenceClick = (sentenceId: string) => {
    // Priority 1: If user is on an evidence-highlight question & not in highlight-only ink mode
    if (currentQuestion.kind === 'evidence-highlight' && !highlightMode && !isChecked) {
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: {
          ...prev[currentQuestion.id],
          evidenceSentenceId: sentenceId,
        },
      }));
      setFocusedEvidenceId(sentenceId);
      return;
    }

    // Priority 2: Highlight ink tool active
    if (highlightMode) {
      setAnnotations((prev) => {
        const existing = prev[sentenceId];
        if (existing && existing.ink === highlightMode && !existing.note) {
          const copy = { ...prev };
          delete copy[sentenceId];
          return copy;
        }
        return {
          ...prev,
          [sentenceId]: { ...existing, ink: highlightMode },
        };
      });
      return;
    }

    // Priority 3: Open inline margin note composer for that sentence
    setActiveNoteTargetId(sentenceId);
    setNoteDraft(annotations[sentenceId]?.note || '');
  };

  const saveMarginNote = () => {
    if (!activeNoteTargetId) return;
    const trimmed = noteDraft.trim();
    setAnnotations((prev) => {
      const existing = prev[activeNoteTargetId];
      if (!trimmed) {
        if (!existing) return prev;
        const next = { ...prev };
        delete next[activeNoteTargetId].note;
        return next;
      }
      return {
        ...prev,
        [activeNoteTargetId]: {
          ink: existing?.ink || 'amber',
          note: trimmed,
        },
      };
    });
    setActiveNoteTargetId(null);
    setNoteDraft('');
  };

  const wordCountForText = (text = '') =>
    text.trim() ? text.trim().split(/\s+/).length : 0;

  const currentEval = isChecked ? evaluateQuestion(currentQuestion) : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F5F3EE] dark:bg-[#09090C] text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="assessment"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Workspace Subheader */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/90 dark:bg-[#0E0E13]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
            {ASSESSMENT_SOURCE_META.frameworkLabel}
          </span>
          <span className="text-stone-300 dark:text-zinc-700" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-stone-600 dark:text-zinc-300 truncate">
            {ASSESSMENT_SOURCE_META.discipline}
          </span>
        </div>

        {/* Highlighting & Annotation Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-stone-500 dark:text-zinc-400 mr-1 hidden sm:inline">
            Passage Ink:
          </span>
          {(['amber', 'sky', 'rose'] as HighlightInk[]).map((ink) => {
            const active = highlightMode === ink;
            return (
              <button
                key={ink}
                type="button"
                onClick={() => setHighlightMode(active ? null : ink)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-stone-900 dark:border-white bg-stone-900/6 dark:bg-white/10 text-stone-950 dark:text-white font-medium'
                    : 'border-stone-900/10 dark:border-white/[0.1] text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${INK_STYLES[ink].swatchClass}`} />
                <span>{INK_STYLES[ink].label}</span>
              </button>
            );
          })}

          <div className="h-4 w-px bg-stone-900/10 dark:bg-white/10 mx-1" aria-hidden="true" />

          <span className="text-xs font-mono-tabular text-stone-600 dark:text-zinc-300">
            {answeredCount}/{ASSESSMENT_QUESTIONS.length} Answered
          </span>

          <button
            type="button"
            onClick={() => setAssessmentSubmitted(true)}
            className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            {assessmentSubmitted ? 'Submitted' : 'Finish & Review All'}
          </button>
        </div>
      </div>

      {/* Dual-Pane Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: Source Passage with Interactive Sentence Highlighting & Margin Notes */}
        <section
          aria-label="Reading Passage"
          className="lg:col-span-7 h-full overflow-y-auto px-6 sm:px-10 py-8 border-b lg:border-b-0 lg:border-r border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4] dark:bg-[#0D0D11]"
        >
          <div className="max-w-[66ch] mx-auto space-y-6">
            <header className="space-y-2 pb-5 border-b border-stone-900/10 dark:border-white/[0.08]">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>
                  {ASSESSMENT_SOURCE_META.wordCount} words ·{' '}
                  {ASSESSMENT_SOURCE_META.readingMinutes} min read
                </span>
                <span>
                  {currentQuestion.kind === 'evidence-highlight' && !highlightMode
                    ? 'Click any sentence to bind as Question 2 evidence'
                    : highlightMode
                      ? 'Click any sentence to toggle highlight'
                      : 'Click any sentence to add a margin note'}
                </span>
              </div>
              <h2
                className="font-display text-2xl sm:text-[26px] font-semibold leading-snug text-stone-900 dark:text-[#F3F2EE]"
                style={{ textWrap: 'balance' }}
              >
                {ASSESSMENT_SOURCE_META.title}
              </h2>
            </header>

            <div className="space-y-6">
              {ASSESSMENT_PASSAGE.map((para) => (
                <article key={para.id} className="space-y-2">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-tabular text-xs font-medium text-stone-400 dark:text-zinc-500 select-none">
                      {para.number}
                    </span>
                    {para.heading && (
                      <h3 className="text-xs font-semibold tracking-wide text-stone-600 dark:text-zinc-300">
                        {para.heading}
                      </h3>
                    )}
                  </div>

                  <p className="text-[15.5px] leading-[1.78] text-stone-800 dark:text-zinc-200 pl-7">
                    {para.sentences.map((sent) => {
                      const ann = annotations[sent.id];
                      const isBoundAsEvidence =
                        answers['aq-2']?.evidenceSentenceId === sent.id;
                      const isFocusedEvidence = focusedEvidenceId === sent.id;

                      return (
                        <span key={sent.id} className="inline">
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={() => handleSentenceClick(sent.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSentenceClick(sent.id);
                              }
                            }}
                            className={`transition-colors cursor-pointer hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.06] ${
                              ann ? INK_STYLES[ann.ink].bgClass : ''
                            } ${
                              isBoundAsEvidence
                                ? 'underline decoration-2 decoration-[#B85435] dark:decoration-[#E28564] underline-offset-4'
                                : ''
                            } ${
                              isFocusedEvidence
                                ? 'ring-2 ring-[#B85435]/50 dark:ring-[#E28564]/50 rounded px-1'
                                : ''
                            }`}
                          >
                            {sent.text}
                          </span>{' '}
                          {ann?.note && (
                            <span className="inline-flex items-center gap-1 mx-1 px-1.5 py-0.5 rounded bg-stone-900/[0.06] dark:bg-white/[0.08] text-[11px] text-stone-600 dark:text-zinc-300 align-baseline">
                              <MessageSquarePlus className="w-3 h-3 text-[#B85435] dark:text-[#E28564]" />
                              <span>{ann.note}</span>
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </p>
                </article>
              ))}
            </div>

            {/* Inline Margin Note Composer */}
            {activeNoteTargetId && (
              <div className="rounded-xl border border-stone-900/15 dark:border-white/[0.14] bg-white dark:bg-[#14141A] p-4 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-200">
                  <span>Margin Note ({activeNoteTargetId.toUpperCase()})</span>
                  <button
                    type="button"
                    onClick={() => setActiveNoteTargetId(null)}
                    className="text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Write a concise observation or causal anchor..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4] dark:bg-[#0D0D11] text-xs text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-900 dark:focus:border-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={saveMarginNote}
                    className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: Reusable Multi-Type Question & Feedback Engine */}
        <section
          aria-label="Question Workspace"
          className="lg:col-span-5 h-full overflow-y-auto px-6 py-6 flex flex-col justify-between gap-6 bg-[#F5F3EE] dark:bg-[#09090C]"
        >
          <div className="space-y-5">
            {/* Question Navigator Strip */}
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-900/8 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5 flex-wrap">
                {ASSESSMENT_QUESTIONS.map((q, idx) => {
                  const active = idx === currentIdx;
                  const answered = isQuestionAnswered(q);
                  const flagged = flaggedIds[q.id];
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`w-8 h-8 rounded-lg font-mono-tabular text-xs font-medium border transition-colors relative cursor-pointer ${
                        active
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : answered
                            ? 'bg-emerald-600/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-400/25'
                            : 'bg-white/80 dark:bg-white/[0.04] text-stone-600 dark:text-zinc-400 border-stone-900/12 dark:border-white/[0.1]'
                      }`}
                    >
                      {q.number}
                      {flagged && (
                        <span
                          className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#B85435] dark:bg-[#E28564]"
                          aria-label="Flagged"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setFlaggedIds((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                  flaggedIds[currentQuestion.id]
                    ? 'border-[#B85435] dark:border-[#E28564] text-[#B85435] dark:text-[#E89373] bg-[#B85435]/10 dark:bg-[#E28564]/15'
                    : 'border-stone-900/10 dark:border-white/[0.1] text-stone-500 dark:text-zinc-400'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                <span>{flaggedIds[currentQuestion.id] ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>

            {/* Item Metadata & Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>
                  Question {currentQuestion.number} of {ASSESSMENT_QUESTIONS.length} ·{' '}
                  {currentQuestion.kind.replace('-', ' ')}
                </span>
                <span>{currentQuestion.skillTag}</span>
              </div>

              <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] leading-snug">
                {currentQuestion.prompt}
              </h3>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                {currentQuestion.helperInstruction}
              </p>
            </div>

            {/* Dynamic Item Mechanic Renderer */}
            {currentQuestion.kind === 'single-choice' && (
              <div className="space-y-2.5">
                {currentQuestion.options?.map((opt, idx) => {
                  const selected = currentAnswer.selectedOptions?.includes(opt.id);
                  const isCorrectOpt = currentQuestion.correctOptionIds?.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isChecked}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: { selectedOptions: [opt.id] },
                        }))
                      }
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                        isChecked && isCorrectOpt
                          ? 'border-emerald-600/50 bg-emerald-600/10 dark:bg-emerald-500/12'
                          : isChecked && selected && !isCorrectOpt
                            ? 'border-[#B85435]/50 bg-[#B85435]/10 dark:bg-[#E28564]/12'
                            : selected
                              ? 'border-stone-900 dark:border-white bg-white dark:bg-[#16161D]'
                              : 'border-stone-900/10 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.03] hover:border-stone-900/25 dark:hover:border-white/25'
                      }`}
                    >
                      <span className="font-mono-tabular text-xs font-semibold text-stone-500 dark:text-zinc-400 mt-0.5">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="text-sm text-stone-800 dark:text-zinc-200 leading-relaxed">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion.kind === 'evidence-highlight' && (
              <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-white/85 dark:bg-[#131319] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 dark:text-zinc-200 inline-flex items-center gap-1.5">
                    <Highlighter className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                    Bound Passage Evidence
                  </span>
                  {highlightMode && (
                    <button
                      type="button"
                      onClick={() => setHighlightMode(null)}
                      className="text-[#B85435] dark:text-[#E28564] underline cursor-pointer"
                    >
                      Switch to Evidence Select Mode
                    </button>
                  )}
                </div>

                {currentAnswer.evidenceSentenceId ? (
                  <div className="p-3 rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.04] text-xs leading-relaxed text-stone-800 dark:text-zinc-200">
                    <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400 mb-1">
                      Bound Sentence ID: {currentAnswer.evidenceSentenceId.toUpperCase()}
                    </div>
                    “
                    {ASSESSMENT_PASSAGE.flatMap((p) => p.sentences).find(
                      (s) => s.id === currentAnswer.evidenceSentenceId
                    )?.text || ''}
                    ”
                  </div>
                ) : (
                  <div className="p-4 rounded-lg border border-dashed border-stone-900/15 dark:border-white/[0.14] text-xs text-stone-500 dark:text-zinc-400">
                    No sentence selected yet. Click directly on any sentence inside the passage pane on the left.
                  </div>
                )}
              </div>
            )}

            {currentQuestion.kind === 'multi-select' && (
              <div className="space-y-2.5">
                {currentQuestion.options?.map((opt) => {
                  const currentList = currentAnswer.selectedOptions || [];
                  const selected = currentList.includes(opt.id);
                  const isCorrectOpt = currentQuestion.correctOptionIds?.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isChecked}
                      onClick={() => {
                        const next = selected
                          ? currentList.filter((id) => id !== opt.id)
                          : [...currentList, opt.id].slice(-2);
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: { selectedOptions: next },
                        }));
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                        isChecked && isCorrectOpt
                          ? 'border-emerald-600/50 bg-emerald-600/10 dark:bg-emerald-500/12'
                          : selected
                            ? 'border-stone-900 dark:border-white bg-white dark:bg-[#16161D]'
                            : 'border-stone-900/10 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${
                          selected
                            ? 'bg-stone-900 dark:bg-[#F3F2EE] border-stone-900 dark:border-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                            : 'border-stone-400 dark:border-zinc-600'
                        }`}
                      >
                        {selected ? '✓' : ''}
                      </span>
                      <span className="text-sm text-stone-800 dark:text-zinc-200 leading-relaxed">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion.kind === 'matching' && (
              <div className="space-y-3">
                {currentQuestion.matchingPairs?.map((pair) => {
                  const chosen = currentAnswer.matching?.[pair.leftId] || '';
                  return (
                    <div
                      key={pair.leftId}
                      className="rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-white/80 dark:bg-white/[0.03] p-3.5 space-y-2"
                    >
                      <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                        {pair.leftLabel}
                      </div>
                      <select
                        disabled={isChecked}
                        value={chosen}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: {
                              matching: {
                                ...(prev[currentQuestion.id]?.matching || {}),
                                [pair.leftId]: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4] dark:bg-[#14141A] text-xs text-stone-800 dark:text-zinc-200"
                      >
                        <option value="">Select mechanism...</option>
                        {pair.rightOptions.map((ro) => (
                          <option key={ro} value={ro}>
                            {ro}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {(currentQuestion.kind === 'short-answer' ||
              currentQuestion.kind === 'long-response') && (
              <div className="space-y-2">
                <textarea
                  disabled={isChecked}
                  rows={currentQuestion.kind === 'long-response' ? 6 : 3}
                  value={currentAnswer.textResponse || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: { textResponse: e.target.value },
                    }))
                  }
                  placeholder={
                    currentQuestion.kind === 'short-answer'
                      ? 'Write 1–2 crisp sentences contrasting roofs vs. street canyons...'
                      : 'Structure your two-step policy recommendation grounded in P02–P04...'
                  }
                  className="w-full p-3.5 rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-white dark:bg-[#131319] text-sm text-stone-900 dark:text-zinc-100 leading-relaxed focus:outline-none focus:border-stone-900 dark:focus:border-white"
                />
                <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  <span>
                    {wordCountForText(currentAnswer.textResponse)} words written
                  </span>
                  {currentQuestion.rubricKeywords && (
                    <span>
                      Checks {currentQuestion.rubricKeywords.length} conceptual anchors
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Instant Check & Feedback Card */}
            {!isChecked ? (
              <button
                type="button"
                disabled={!isQuestionAnswered(currentQuestion)}
                onClick={() => {
                  setCheckedQuestions((prev) => ({
                    ...prev,
                    [currentQuestion.id]: true,
                  }));
                  setFocusedEvidenceId(currentQuestion.evidenceSentenceId);
                }}
                className="w-full py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium disabled:opacity-35 hover:opacity-90 transition-opacity cursor-pointer"
              >
                Check Answer & Ground Evidence
              </button>
            ) : (
              <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-white dark:bg-[#131319] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      currentEval?.correct
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-[#B85435] dark:text-[#E89373]'
                    }`}
                  >
                    {currentEval?.correct ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>{currentEval?.feedback}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setFocusedEvidenceId(currentQuestion.evidenceSentenceId)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-zinc-300 hover:underline cursor-pointer"
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>Locate P{currentQuestion.evidenceParagraph}</span>
                  </button>
                </div>

                <p className="text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
                  {currentQuestion.explanation}
                </p>

                {currentQuestion.modelAnswer && (
                  <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] text-xs text-stone-600 dark:text-zinc-400">
                    <span className="font-semibold text-stone-800 dark:text-zinc-200">
                      Reference Synthesis:{' '}
                    </span>
                    {currentQuestion.modelAnswer}
                  </div>
                )}
              </div>
            )}

            {/* Post-Submission Assessment Summary */}
            {assessmentSubmitted && (
              <div className="rounded-xl border border-[#B85435]/30 dark:border-[#E28564]/30 bg-[#B85435]/[0.06] dark:bg-[#E28564]/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-[#F3F2EE]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                    <span>Assessment Complete</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-semibold">
                    {
                      ASSESSMENT_QUESTIONS.filter((q) => evaluateQuestion(q).correct)
                        .length
                    }{' '}
                    / {ASSESSMENT_QUESTIONS.length} Anchored
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-zinc-300">
                  Your evidence highlights and reasoning responses are ready for diagnostic review.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/wandering/review')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                >
                  <span>Open Performance Review</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Question Stepper */}
          <div className="pt-4 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={currentIdx === ASSESSMENT_QUESTIONS.length - 1}
              onClick={() =>
                setCurrentIdx((i) =>
                  Math.min(ASSESSMENT_QUESTIONS.length - 1, i + 1)
                )
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium disabled:opacity-35 cursor-pointer"
            >
              <span>Next Question</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
