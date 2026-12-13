import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Columns2,
  LayoutPanelLeft,
  MessageSquarePlus,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  TOEFL_READING_SETS,
  type AgentPresenceLevel,
  type ToeflQuestion,
} from './toeflReadingData';
import {
  AgentReadingContextRibbon,
  EditorialPassageSurface,
  LiquidReadingDock,
  ToeflQuestionCard,
  type PassageFontScale,
  type PassageInkColor,
  type PassageLayoutVariant,
  type SentenceAnnotationEntry,
} from './atoms/ReadingAtoms';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ReadingAssessmentWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ReadingAssessmentWorkspace: React.FC<
  ReadingAssessmentWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [passageIdx, setPassageIdx] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [presenceLevel, setPresenceLevel] =
    useState<AgentPresenceLevel>('subtle');
  const [layoutVariant, setLayoutVariant] =
    useState<PassageLayoutVariant>('editorial-vellum');
  const [fontScale, setFontScale] = useState<PassageFontScale>('md');
  const [highlightInk, setHighlightInk] = useState<PassageInkColor | null>(null);

  const [annotations, setAnnotations] = useState<
    Record<string, SentenceAnnotationEntry>
  >({
    'tp2-s1': {
      ink: 'amber',
      note: 'Core mechanism: ventral photophores match downwelling light intensity.',
    },
  });
  const [activeNoteTargetId, setActiveNoteTargetId] = useState<string | null>(
    null
  );
  const [noteDraft, setNoteDraft] = useState('');

  // Per-question interactive state keyed by question.id
  const [selectedOptionsByQ, setSelectedOptionsByQ] = useState<
    Record<string, string[]>
  >({});
  const [eliminatedByQ, setEliminatedByQ] = useState<Record<string, string[]>>(
    {}
  );
  const [insertSlotByQ, setInsertSlotByQ] = useState<
    Record<string, 'A' | 'B' | 'C' | 'D' | null>
  >({});
  const [checkedByQ, setCheckedByQ] = useState<Record<string, boolean>>({});
  const [evidenceFocusId, setEvidenceFocusId] = useState<string | null>(null);

  const activePassage = TOEFL_READING_SETS[passageIdx];
  const activeQuestion: ToeflQuestion =
    activePassage.questions[questionIdx] || activePassage.questions[0];

  const isInsertQuestion = activeQuestion.type === 'insert-text';
  const currentSelectedOptions = selectedOptionsByQ[activeQuestion.id] || [];
  const currentEliminated = eliminatedByQ[activeQuestion.id] || [];
  const currentInsertSlot = insertSlotByQ[activeQuestion.id] || null;
  const currentChecked = Boolean(checkedByQ[activeQuestion.id]);

  const completedCount = useMemo(
    () =>
      activePassage.questions.filter((q) => Boolean(checkedByQ[q.id])).length,
    [activePassage.questions, checkedByQ]
  );

  const correctCount = useMemo(
    () =>
      activePassage.questions.filter((q) => {
        if (!checkedByQ[q.id]) return false;
        if (q.type === 'insert-text') {
          const picked = insertSlotByQ[q.id] || selectedOptionsByQ[q.id]?.[0];
          return picked === q.correctSlot;
        }
        const picked = [...(selectedOptionsByQ[q.id] || [])].sort();
        const key = [...q.correctOptionIds].sort();
        return (
          picked.length === key.length &&
          picked.every((val, idx) => val === key[idx])
        );
      }).length,
    [activePassage.questions, checkedByQ, insertSlotByQ, selectedOptionsByQ]
  );

  const handleRegenerateSwitch = () => {
    const nextIdx = (passageIdx + 1) % TOEFL_READING_SETS.length;
    setPassageIdx(nextIdx);
    setQuestionIdx(0);
    setEvidenceFocusId(null);
    setActiveNoteTargetId(null);
  };

  const handleSelectOption = (optionId: string) => {
    if (currentChecked) return;

    if (isInsertQuestion) {
      const slot = optionId as 'A' | 'B' | 'C' | 'D';
      setInsertSlotByQ((prev) => ({ ...prev, [activeQuestion.id]: slot }));
      setSelectedOptionsByQ((prev) => ({
        ...prev,
        [activeQuestion.id]: [slot],
      }));
      return;
    }

    if (activeQuestion.type === 'prose-summary') {
      setSelectedOptionsByQ((prev) => {
        const cur = prev[activeQuestion.id] || [];
        if (cur.includes(optionId)) {
          return {
            ...prev,
            [activeQuestion.id]: cur.filter((id) => id !== optionId),
          };
        }
        if (cur.length >= 3) {
          return {
            ...prev,
            [activeQuestion.id]: [...cur.slice(1), optionId],
          };
        }
        return { ...prev, [activeQuestion.id]: [...cur, optionId] };
      });
      return;
    }

    setSelectedOptionsByQ((prev) => ({
      ...prev,
      [activeQuestion.id]: [optionId],
    }));
  };

  const handleToggleEliminate = (optionId: string) => {
    setEliminatedByQ((prev) => {
      const cur = prev[activeQuestion.id] || [];
      const next = cur.includes(optionId)
        ? cur.filter((id) => id !== optionId)
        : [...cur, optionId];
      return { ...prev, [activeQuestion.id]: next };
    });
  };

  const handleClickSentence = (sentenceId: string) => {
    if (highlightInk) {
      setAnnotations((prev) => {
        const existing = prev[sentenceId];
        if (existing && existing.ink === highlightInk && !existing.note) {
          const copy = { ...prev };
          delete copy[sentenceId];
          return copy;
        }
        return {
          ...prev,
          [sentenceId]: { ...existing, ink: highlightInk },
        };
      });
      return;
    }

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
        const copy = { ...prev };
        delete copy[activeNoteTargetId].note;
        return copy;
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

  const interactionBanner = highlightInk
    ? `Highlight ink active (${highlightInk}) · click sentence to mark`
    : isInsertQuestion
      ? 'Click [A]–[D] inside Paragraph 03 to preview sentence insertion'
      : 'Click any sentence to add a margin note';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F2EC] dark:bg-[#070709] text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="assessment"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Atom R3 — Agent Generation Context & Presence Ribbon */}
      <AgentReadingContextRibbon
        passage={activePassage}
        presenceLevel={presenceLevel}
        onChangePresence={setPresenceLevel}
        onRegeneratePassage={handleRegenerateSwitch}
      />

      {/* Secondary Editorial Control Bar */}
      <div className="px-4 sm:px-7 py-2 border-b border-stone-900/8 dark:border-white/[0.07] bg-[#FAF8F4]/72 dark:bg-[#0B0B0F]/75 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-zinc-400">
          {presenceLevel === 'active' ? (
            <span className="text-stone-700 dark:text-zinc-300">
              {activePassage.agentRationale}
            </span>
          ) : (
            <span>
              TOEFL Reading Studio · Built from modular UI/UX atoms
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Layout density variant switch */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-stone-900/[0.045] dark:bg-white/[0.045] border border-stone-900/8 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setLayoutVariant('editorial-vellum')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                layoutVariant === 'editorial-vellum'
                  ? 'bg-white dark:bg-[#1A1A22] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-zinc-400'
              }`}
            >
              <LayoutPanelLeft className="w-3 h-3" />
              <span>Editorial</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutVariant('compact-academic')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                layoutVariant === 'compact-academic'
                  ? 'bg-white dark:bg-[#1A1A22] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-zinc-400'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              <span>Compact</span>
            </button>
          </div>

          <a
            href="/preview"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/preview');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-900/10 dark:border-white/[0.1] text-[11px] font-medium text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3 h-3" />
            <span>Inspect Atoms (/preview)</span>
          </a>
        </div>
      </div>

      {/* Main Split Reading & Question Stage */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 relative">
        {/* LEFT PANE: Typeset Editorial Reading Passage (Atoms R1 + R2) */}
        <section
          aria-label="TOEFL Reading Passage"
          className="lg:col-span-7 h-full overflow-y-auto px-6 sm:px-12 py-8 pb-24 border-b lg:border-b-0 lg:border-r border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4] dark:bg-[#0C0C10]"
        >
          <EditorialPassageSurface
            passage={activePassage}
            layoutVariant={layoutVariant}
            fontScale={fontScale}
            annotations={annotations}
            targetVocabWord={activeQuestion.targetWord}
            evidenceFocusId={evidenceFocusId}
            insertModeActive={isInsertQuestion}
            selectedInsertSlot={currentInsertSlot}
            insertSentencePreview={activeQuestion.insertSentenceText}
            interactionBanner={interactionBanner}
            onClickSentence={handleClickSentence}
            onSelectInsertSlot={(slot) => {
              if (currentChecked) return;
              setInsertSlotByQ((prev) => ({
                ...prev,
                [activeQuestion.id]: slot,
              }));
              setSelectedOptionsByQ((prev) => ({
                ...prev,
                [activeQuestion.id]: [slot],
              }));
            }}
          />

          {/* Inline Margin Note Composer */}
          {activeNoteTargetId && (
            <div className="max-w-[64ch] mx-auto mt-6 rounded-xl border border-stone-900/14 dark:border-white/[0.14] bg-white dark:bg-[#14141B] p-4 shadow-lg space-y-2.5">
              <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-200">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                  <span>Margin Note ({activeNoteTargetId.toUpperCase()})</span>
                </span>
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
                placeholder="Capture a causal link or rhetorical transition..."
                className="w-full px-3 py-2 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-[#FAF8F4] dark:bg-[#0D0D11] text-xs text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-stone-900 dark:focus:border-white"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={saveMarginNote}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium cursor-pointer"
                >
                  Save Margin Note
                </button>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANE: Adaptive TOEFL Question Engine (Atom R4) */}
        <section
          aria-label="TOEFL Question Panel"
          className="lg:col-span-5 h-full overflow-y-auto px-6 sm:px-8 py-7 pb-24 flex flex-col justify-between gap-6 bg-[#F4F2EC] dark:bg-[#08080B]"
        >
          <div className="space-y-6">
            {/* Compact Question Progress Bar */}
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-900/8 dark:border-white/[0.08]">
              <div className="flex items-center gap-1.5">
                {activePassage.questions.map((q, idx) => {
                  const active = idx === questionIdx;
                  const done = Boolean(checkedByQ[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setQuestionIdx(idx);
                        setEvidenceFocusId(null);
                      }}
                      className={`w-8 h-8 rounded-lg font-mono-tabular text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : done
                            ? 'bg-emerald-600/12 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/30 dark:border-emerald-400/25'
                            : 'bg-white/75 dark:bg-white/[0.04] text-stone-600 dark:text-zinc-400 border-stone-900/12 dark:border-white/[0.1]'
                      }`}
                    >
                      {q.number}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono-tabular text-xs text-stone-500 dark:text-zinc-400">
                {completedCount}/{activePassage.questions.length} Checked
              </span>
            </div>

            {/* Atom R4 */}
            <ToeflQuestionCard
              question={activeQuestion}
              totalQuestions={activePassage.questions.length}
              selectedOptionIds={currentSelectedOptions}
              eliminatedOptionIds={currentEliminated}
              selectedInsertSlot={currentInsertSlot}
              checked={currentChecked}
              presenceLevel={presenceLevel}
              onSelectOption={handleSelectOption}
              onToggleEliminate={handleToggleEliminate}
              onCheckAnswer={() => {
                setCheckedByQ((prev) => ({
                  ...prev,
                  [activeQuestion.id]: true,
                }));
                setEvidenceFocusId(activeQuestion.evidenceSentenceId);
              }}
              onLocateEvidence={(sentId) => setEvidenceFocusId(sentId)}
            />

            {completedCount === activePassage.questions.length && (
              <div className="rounded-xl border border-[#B85435]/30 dark:border-[#E28564]/30 bg-[#B85435]/[0.06] dark:bg-[#E28564]/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                    <span>Reading Set Completed</span>
                  </span>
                  <span className="font-mono-tabular">
                    {correctCount} / {activePassage.questions.length} Correct
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-zinc-300 leading-relaxed">
                  Your elimination patterns and evidence anchors are ready to carry into diagnostic review.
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
        </section>

        {/* Floating Atom R5 — Liquid Glass Reading Dock */}
        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-20">
          <div className="pointer-events-auto">
            <LiquidReadingDock
              currentIndex={questionIdx}
              total={activePassage.questions.length}
              fontScale={fontScale}
              highlightInk={highlightInk}
              onStep={(delta) => {
                setQuestionIdx((prev) =>
                  Math.max(
                    0,
                    Math.min(activePassage.questions.length - 1, prev + delta)
                  )
                );
                setEvidenceFocusId(null);
              }}
              onChangeFontScale={setFontScale}
              onToggleInk={(ink) =>
                setHighlightInk((prev) => (prev === ink ? null : ink))
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};
