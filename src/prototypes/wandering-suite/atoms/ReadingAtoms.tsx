import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Highlighter,
  MessageSquarePlus,
  RefreshCw,
  Sparkles,
  Strikethrough,
  XCircle,
} from 'lucide-react';
import {
  type AgentPresenceLevel,
  type ToeflParagraph,
  type ToeflQuestion,
  type ToeflReadingPassageSet,
  type ToeflSentence,
} from '../toeflReadingData';
import { useLiquidJelly } from '../../../components/onboarding/useLiquidJelly';

export type PassageLayoutVariant = 'editorial-vellum' | 'compact-academic';
export type PassageInkColor = 'amber' | 'cobalt' | 'terracotta';
export type PassageFontScale = 'sm' | 'md' | 'lg';

const INK_STYLE_MAP: Record<
  PassageInkColor,
  { label: string; highlightClass: string; dotClass: string }
> = {
  amber: {
    label: 'Amber',
    highlightClass: 'bg-amber-300/42 dark:bg-amber-400/22 rounded-[3px] px-0.5',
    dotClass: 'bg-amber-400',
  },
  cobalt: {
    label: 'Cobalt',
    highlightClass: 'bg-sky-300/36 dark:bg-sky-400/22 rounded-[3px] px-0.5',
    dotClass: 'bg-sky-400',
  },
  terracotta: {
    label: 'Terracotta',
    highlightClass: 'bg-[#E28564]/28 dark:bg-[#E28564]/26 rounded-[3px] px-0.5',
    dotClass: 'bg-[#D97757]',
  },
};

/* ============================================================================
   ATOM R3 — AgentReadingContextRibbon
   Signals how the Agent assembled this TOEFL Reading workspace & presence level
   ============================================================================ */

interface AgentReadingContextRibbonProps {
  passage: ToeflReadingPassageSet;
  presenceLevel: AgentPresenceLevel;
  onChangePresence: (level: AgentPresenceLevel) => void;
  onRegeneratePassage?: () => void;
  compact?: boolean;
}

export const AgentReadingContextRibbon: React.FC<
  AgentReadingContextRibbonProps
> = ({
  passage,
  presenceLevel,
  onChangePresence,
  onRegeneratePassage,
  compact = false,
}) => {
  return (
    <div
      className={`border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/88 dark:bg-[#0D0D12]/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 ${
        compact ? 'px-4 py-2.5' : 'px-4 sm:px-7 py-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#B85435] dark:text-[#E28564] whitespace-nowrap">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Agent-Generated Reading</span>
        </span>
        <span className="text-stone-300 dark:text-zinc-700" aria-hidden="true">
          ·
        </span>
        <span className="text-stone-600 dark:text-zinc-300 truncate">
          {passage.generationTag}
        </span>
        <span
          className="hidden xl:inline text-stone-300 dark:text-zinc-700"
          aria-hidden="true"
        >
          ·
        </span>
        <span className="hidden xl:inline font-mono-tabular text-stone-500 dark:text-zinc-400">
          {passage.discipline}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        {/* Agent Presence Level Selector */}
        <div
          className="flex items-center gap-1 p-0.5 rounded-lg bg-stone-900/[0.05] dark:bg-white/[0.05] border border-stone-900/8 dark:border-white/[0.08]"
          role="group"
          aria-label="Agent presence level"
        >
          {(
            [
              { id: 'quiet', label: 'Quiet' },
              { id: 'subtle', label: 'Subtle Hints' },
              { id: 'active', label: 'Active Scaffold' },
            ] as const
          ).map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => onChangePresence(lvl.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                presenceLevel === lvl.id
                  ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {onRegeneratePassage && (
          <button
            type="button"
            onClick={onRegeneratePassage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Switch Topic</span>
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM R2 — SentenceEvidenceSpan
   Sentence-level ink highlights, vocabulary spotlight, evidence anchor & [■] slot
   ============================================================================ */

export interface SentenceAnnotationEntry {
  ink: PassageInkColor;
  note?: string;
}

interface SentenceEvidenceSpanProps {
  sentence: ToeflSentence;
  annotation?: SentenceAnnotationEntry;
  targetVocabWord?: string;
  isEvidenceTarget?: boolean;
  isSelectedEvidence?: boolean;
  insertModeActive?: boolean;
  selectedInsertSlot?: 'A' | 'B' | 'C' | 'D' | null;
  insertSentencePreview?: string;
  onClickSentence: (sentenceId: string) => void;
  onSelectInsertSlot?: (slot: 'A' | 'B' | 'C' | 'D') => void;
}

export const SentenceEvidenceSpan: React.FC<SentenceEvidenceSpanProps> = ({
  sentence,
  annotation,
  targetVocabWord,
  isEvidenceTarget = false,
  isSelectedEvidence = false,
  insertModeActive = false,
  selectedInsertSlot = null,
  insertSentencePreview,
  onClickSentence,
  onSelectInsertSlot,
}) => {
  const renderSentenceText = () => {
    const word = targetVocabWord || sentence.highlightWord;
    if (!word) return sentence.text;

    const regex = new RegExp(`\\b(${word})\\b`, 'i');
    const parts = sentence.text.split(regex);
    if (parts.length === 1) return sentence.text;

    return parts.map((part, idx) =>
      part.toLowerCase() === word.toLowerCase() ? (
        <mark
          key={idx}
          className="bg-[#B85435]/18 dark:bg-[#E28564]/28 text-stone-950 dark:text-white font-semibold px-1 py-0.5 rounded border-b-2 border-[#B85435] dark:border-[#E28564]"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const slot = sentence.insertSlotBefore;
  const isThisSlotChosen = Boolean(slot && selectedInsertSlot === slot);

  return (
    <span className="inline">
      {insertModeActive && slot && (
        <span className="inline-flex items-center align-baseline mx-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectInsertSlot?.(slot);
            }}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-tabular text-[11px] font-semibold border transition-colors cursor-pointer ${
              isThisSlotChosen
                ? 'bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E] border-transparent'
                : 'bg-stone-900/[0.06] dark:bg-white/[0.08] text-stone-700 dark:text-zinc-200 border-stone-900/20 dark:border-white/20 hover:border-[#B85435] dark:hover:border-[#E28564]'
            }`}
          >
            [{slot}]
          </button>
          {isThisSlotChosen && insertSentencePreview && (
            <span className="mx-1.5 px-2 py-0.5 rounded bg-[#B85435]/12 dark:bg-[#E28564]/16 text-[#8A452A] dark:text-[#F2B59D] italic font-medium border border-[#B85435]/25 dark:border-[#E28564]/30">
              {insertSentencePreview}
            </span>
          )}
        </span>
      )}

      <span
        role="button"
        tabIndex={0}
        onClick={() => onClickSentence(sentence.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClickSentence(sentence.id);
          }
        }}
        className={`transition-colors cursor-pointer hover:bg-stone-900/[0.045] dark:hover:bg-white/[0.06] ${
          annotation ? INK_STYLE_MAP[annotation.ink].highlightClass : ''
        } ${
          isSelectedEvidence
            ? 'underline decoration-2 decoration-[#B85435] dark:decoration-[#E28564] underline-offset-4'
            : ''
        } ${
          isEvidenceTarget
            ? 'ring-2 ring-[#B85435]/55 dark:ring-[#E28564]/55 rounded px-1 bg-[#B85435]/[0.07] dark:bg-[#E28564]/[0.09]'
            : ''
        }`}
      >
        {renderSentenceText()}
      </span>{' '}

      {annotation?.note && (
        <span className="inline-flex items-center gap-1 mx-1 px-1.5 py-0.5 rounded bg-stone-900/[0.055] dark:bg-white/[0.08] text-[11px] text-stone-600 dark:text-zinc-300 align-baseline">
          <MessageSquarePlus className="w-3 h-3 text-[#B85435] dark:text-[#E28564] shrink-0" />
          <span>{annotation.note}</span>
        </span>
      )}
    </span>
  );
};

/* ============================================================================
   ATOM R1 — EditorialPassageSurface
   Typeset TOEFL passage pane with selectable Editorial Vellum vs Compact Academic
   ============================================================================ */

interface EditorialPassageSurfaceProps {
  passage: ToeflReadingPassageSet;
  layoutVariant?: PassageLayoutVariant;
  fontScale?: PassageFontScale;
  annotations: Record<string, SentenceAnnotationEntry>;
  targetVocabWord?: string;
  evidenceFocusId?: string | null;
  selectedEvidenceId?: string | null;
  insertModeActive?: boolean;
  selectedInsertSlot?: 'A' | 'B' | 'C' | 'D' | null;
  insertSentencePreview?: string;
  interactionBanner?: string;
  onClickSentence: (sentenceId: string) => void;
  onSelectInsertSlot?: (slot: 'A' | 'B' | 'C' | 'D') => void;
}

export const EditorialPassageSurface: React.FC<EditorialPassageSurfaceProps> = ({
  passage,
  layoutVariant = 'editorial-vellum',
  fontScale = 'md',
  annotations,
  targetVocabWord,
  evidenceFocusId = null,
  selectedEvidenceId = null,
  insertModeActive = false,
  selectedInsertSlot = null,
  insertSentencePreview,
  interactionBanner,
  onClickSentence,
  onSelectInsertSlot,
}) => {
  const isCompact = layoutVariant === 'compact-academic';
  const proseSizeClass =
    fontScale === 'sm'
      ? 'text-[14.5px] leading-[1.72]'
      : fontScale === 'lg'
        ? 'text-[17px] leading-[1.86]'
        : 'text-[15.5px] leading-[1.82]';

  return (
    <div
      className={`${
        isCompact ? 'max-w-[74ch] space-y-5' : 'max-w-[64ch] space-y-7'
      } mx-auto`}
    >
      <header className="space-y-2.5 pb-5 border-b border-stone-900/10 dark:border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
          <span>
            {passage.wordCount} words · {passage.estimatedMinutes} min read
          </span>
          {interactionBanner && (
            <span className="text-stone-600 dark:text-zinc-300">
              {interactionBanner}
            </span>
          )}
        </div>

        <h1
          className={`font-display font-semibold leading-tight text-stone-900 dark:text-[#F3F2EE] ${
            isCompact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[28px]'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {passage.title}
        </h1>

        {!isCompact && (
          <p className="text-sm leading-relaxed text-stone-600 dark:text-zinc-400">
            {passage.subtitle}
          </p>
        )}
      </header>

      <div className={isCompact ? 'space-y-4' : 'space-y-6'}>
        {passage.paragraphs.map((para: ToeflParagraph) => (
          <article key={para.id} className="space-y-1.5">
            <div className="flex items-baseline gap-3">
              <span className="font-mono-tabular text-xs font-medium text-stone-400 dark:text-zinc-500 select-none">
                {para.number}
              </span>
              {para.heading && (
                <h2 className="text-xs font-semibold tracking-wide text-stone-600 dark:text-zinc-300">
                  {para.heading}
                </h2>
              )}
            </div>

            <p
              className={`${proseSizeClass} text-stone-800 dark:text-zinc-200 ${
                isCompact ? 'pl-6' : 'pl-7'
              }`}
            >
              {para.sentences.map((sent) => (
                <SentenceEvidenceSpan
                  key={sent.id}
                  sentence={sent}
                  annotation={annotations[sent.id]}
                  targetVocabWord={targetVocabWord}
                  isEvidenceTarget={evidenceFocusId === sent.id}
                  isSelectedEvidence={selectedEvidenceId === sent.id}
                  insertModeActive={insertModeActive}
                  selectedInsertSlot={selectedInsertSlot}
                  insertSentencePreview={insertSentencePreview}
                  onClickSentence={onClickSentence}
                  onSelectInsertSlot={onSelectInsertSlot}
                />
              ))}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM R4 — ToeflQuestionCard
   Supports TOEFL Single-Choice + Strike-through Elimination, Insert-Text, & Prose Summary
   ============================================================================ */

interface ToeflQuestionCardProps {
  question: ToeflQuestion;
  totalQuestions: number;
  selectedOptionIds: string[];
  eliminatedOptionIds: string[];
  selectedInsertSlot?: 'A' | 'B' | 'C' | 'D' | null;
  checked: boolean;
  presenceLevel: AgentPresenceLevel;
  onSelectOption: (optionId: string) => void;
  onToggleEliminate: (optionId: string) => void;
  onCheckAnswer: () => void;
  onLocateEvidence: (sentenceId: string) => void;
}

export const ToeflQuestionCard: React.FC<ToeflQuestionCardProps> = ({
  question,
  totalQuestions,
  selectedOptionIds,
  eliminatedOptionIds,
  selectedInsertSlot = null,
  checked,
  presenceLevel,
  onSelectOption,
  onToggleEliminate,
  onCheckAnswer,
  onLocateEvidence,
}) => {
  const isSummary = question.type === 'prose-summary';
  const isInsert = question.type === 'insert-text';

  const hasValidSelection = isInsert
    ? Boolean(selectedInsertSlot || selectedOptionIds.length > 0)
    : isSummary
      ? selectedOptionIds.length === 3
      : selectedOptionIds.length > 0;

  const isCorrect = (() => {
    if (!checked) return false;
    if (isInsert) {
      const picked = selectedInsertSlot || selectedOptionIds[0];
      return picked === question.correctSlot;
    }
    const a = [...selectedOptionIds].sort();
    const b = [...question.correctOptionIds].sort();
    return a.length === b.length && a.every((v, i) => v === b[i]);
  })();

  return (
    <div className="space-y-5">
      {/* Unboxed Header Metadata */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
          <span>
            Q{question.number} / {totalQuestions} · {question.typeLabel}
          </span>
          <span>
            Paragraph {question.targetParagraph} · {question.skillFocus}
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold leading-snug text-stone-900 dark:text-[#F3F2EE]">
          {question.prompt}
        </h3>
      </div>

      {/* Insert Sentence Preview Box for Insert-Text Questions */}
      {isInsert && question.insertSentenceText && (
        <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-white dark:bg-[#14141B] p-4 space-y-1.5">
          <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
            Sentence to Insert {selectedInsertSlot ? `· Previewing in [${selectedInsertSlot}]` : '· Click [A]–[D] in passage or pick below'}
          </div>
          <p className="text-sm italic leading-relaxed text-stone-900 dark:text-zinc-100">
            “{question.insertSentenceText}”
          </p>
        </div>
      )}

      {/* Active Scaffold Hint (Only when Agent presence is 'active') */}
      {presenceLevel === 'active' && !checked && (
        <div className="rounded-xl border border-[#B85435]/25 dark:border-[#E28564]/25 bg-[#B85435]/[0.06] dark:bg-[#E28564]/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-stone-700 dark:text-zinc-300 flex items-start gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564] shrink-0 mt-0.5" />
          <span>{question.agentHint}</span>
        </div>
      )}

      {/* Subtle Hint Link when presence is 'subtle' */}
      {presenceLevel === 'subtle' && !checked && (
        <button
          type="button"
          onClick={() => onLocateEvidence(question.evidenceSentenceId)}
          className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-zinc-400 hover:text-[#B85435] dark:hover:text-[#E28564] transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Spotlight Paragraph {question.targetParagraph}</span>
        </button>
      )}

      {/* Options List with Strike-through Elimination */}
      {question.options && (
        <div className="space-y-2.5">
          {isSummary && (
            <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
              Selected {selectedOptionIds.length} / 3 summary statements
            </div>
          )}

          {question.options.map((opt) => {
            const activeSlotMatch = isInsert && selectedInsertSlot === opt.id;
            const selected =
              selectedOptionIds.includes(opt.id) || activeSlotMatch;
            const eliminated = eliminatedOptionIds.includes(opt.id);
            const isAnswerKey = question.correctOptionIds.includes(opt.id);

            return (
              <div
                key={opt.id}
                className={`group rounded-xl border transition-colors flex items-stretch ${
                  checked && isAnswerKey
                    ? 'border-emerald-600/55 bg-emerald-600/10 dark:bg-emerald-500/12'
                    : checked && selected && !isAnswerKey
                      ? 'border-[#B85435]/55 bg-[#B85435]/10 dark:bg-[#E28564]/12'
                      : selected
                        ? 'border-stone-900 dark:border-white bg-white dark:bg-[#16161D]'
                        : 'border-stone-900/10 dark:border-white/[0.09] bg-white/80 dark:bg-white/[0.03] hover:border-stone-900/24 dark:hover:border-white/24'
                }`}
              >
                <button
                  type="button"
                  disabled={checked}
                  onClick={() => onSelectOption(opt.id)}
                  className="flex-1 text-left px-3.5 py-3 flex items-start gap-3 cursor-pointer min-w-0"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center font-mono-tabular text-[11px] font-semibold shrink-0 ${
                      selected
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] border-stone-900 dark:border-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                        : 'border-stone-400/60 dark:border-zinc-600 text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    {opt.id}
                  </span>

                  <span
                    className={`text-sm leading-relaxed ${
                      eliminated
                        ? 'line-through text-stone-400 dark:text-zinc-600'
                        : 'text-stone-800 dark:text-zinc-200'
                    }`}
                  >
                    {opt.text}
                  </span>
                </button>

                {!checked && !isInsert && (
                  <button
                    type="button"
                    onClick={() => onToggleEliminate(opt.id)}
                    title={eliminated ? 'Restore option' : 'Strike out option'}
                    aria-label={eliminated ? 'Restore option' : 'Strike out option'}
                    className={`px-2.5 border-l border-stone-900/8 dark:border-white/[0.07] flex items-center justify-center transition-opacity cursor-pointer ${
                      eliminated
                        ? 'text-[#B85435] dark:text-[#E28564] opacity-100'
                        : 'text-stone-400 dark:text-zinc-500 opacity-50 group-hover:opacity-100'
                    }`}
                  >
                    <Strikethrough className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Check or Feedback State */}
      {!checked ? (
        <button
          type="button"
          disabled={!hasValidSelection}
          onClick={onCheckAnswer}
          className="w-full py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-semibold disabled:opacity-35 hover:opacity-90 transition-opacity cursor-pointer"
        >
          {isSummary && selectedOptionIds.length < 3
            ? `Select ${3 - selectedOptionIds.length} more choice(s) to check`
            : 'Check Answer & Ground Passage Evidence'}
        </button>
      ) : (
        <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.12] bg-white dark:bg-[#131319] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isCorrect
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-[#B85435] dark:text-[#E89373]'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              <span>{isCorrect ? 'Accurate Reasoning' : 'Review Reasoning'}</span>
            </span>

            <button
              type="button"
              onClick={() => onLocateEvidence(question.evidenceSentenceId)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-zinc-300 hover:underline cursor-pointer"
            >
              <Crosshair className="w-3 h-3" />
              <span>Locate Evidence</span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   ATOM R5 — LiquidReadingDock
   Q-elastic Liquid Glass floating bar for stepper, font size, & highlight ink
   ============================================================================ */

interface LiquidReadingDockProps {
  currentIndex: number;
  total: number;
  fontScale: PassageFontScale;
  highlightInk: PassageInkColor | null;
  onStep: (delta: -1 | 1) => void;
  onChangeFontScale: (scale: PassageFontScale) => void;
  onToggleInk: (ink: PassageInkColor) => void;
}

export const LiquidReadingDock: React.FC<LiquidReadingDockProps> = ({
  currentIndex,
  total,
  fontScale,
  highlightInk,
  onStep,
  onChangeFontScale,
  onToggleInk,
}) => {
  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 3.0,
    pressSquish: 0.036,
    tremorStrength: 0.024,
    applyTransform: true,
  });

  return (
    <div
      ref={jelly.ref}
      {...jelly.handlers}
      className="liquid-glass-surface jelly-optical-shell relative overflow-hidden inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 will-change-transform"
    >
      <span aria-hidden="true" className="jelly-fresnel-rim" />
      <span aria-hidden="true" className="jelly-chromatic-rim" />
      <span aria-hidden="true" className="jelly-caustic-sheen" />

      <div className="relative z-[1] flex items-center gap-0.5">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => {
            jelly.triggerPulse(0.75);
            onStep(-1);
          }}
          aria-label="Previous question"
          className="p-1 rounded-full text-stone-600 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="font-mono-tabular text-[11px] font-medium px-1.5 text-stone-700 dark:text-zinc-200">
          {currentIndex + 1}/{total}
        </span>
        <button
          type="button"
          disabled={currentIndex === total - 1}
          onClick={() => {
            jelly.triggerPulse(0.75);
            onStep(1);
          }}
          aria-label="Next question"
          className="p-1 rounded-full text-stone-600 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <span
        className="relative z-[1] h-3.5 w-px bg-stone-900/12 dark:bg-white/[0.12]"
        aria-hidden="true"
      />

      {/* Font scale */}
      <div className="relative z-[1] flex items-center gap-0.5">
        {(['sm', 'md', 'lg'] as PassageFontScale[]).map((sz) => (
          <button
            key={sz}
            type="button"
            onClick={() => {
              jelly.triggerPulse(0.65);
              onChangeFontScale(sz);
            }}
            className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-mono-tabular uppercase cursor-pointer ${
              fontScale === sz
                ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-semibold'
                : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            {sz}
          </button>
        ))}
      </div>

      <span
        className="relative z-[1] h-3.5 w-px bg-stone-900/12 dark:bg-white/[0.12]"
        aria-hidden="true"
      />

      {/* Ink selector */}
      <div className="relative z-[1] flex items-center gap-1 pr-0.5">
        <Highlighter className="w-3 h-3 text-stone-500 dark:text-zinc-400 mr-0.5" />
        {(['amber', 'cobalt', 'terracotta'] as PassageInkColor[]).map((ink) => {
          const active = highlightInk === ink;
          return (
            <button
              key={ink}
              type="button"
              onClick={() => {
                jelly.triggerPulse(0.7);
                onToggleInk(ink);
              }}
              title={`Toggle ${INK_STYLE_MAP[ink].label} highlighter`}
              className={`w-4 h-4 rounded-full flex items-center justify-center border transition-transform cursor-pointer ${
                active
                  ? 'border-stone-900 dark:border-white scale-115'
                  : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${INK_STYLE_MAP[ink].dotClass}`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface AtomicWorkbenchCatalogItem {
  id: string;
  family: 'A1 · Reading & Editorial' | 'A2 · Question & Reasoning' | 'A3 · Spatial Recall' | 'A4 · Voice & Acoustic' | 'A5 · Exam Discipline' | 'A6 · Review & Synthesis' | 'A7 · TOEFL Writing';
  name: string;
  status: 'implemented' | 'planned';
  routeTarget: string;
  summary: string;
  variants?: string[];
}

export const ATOMIC_WORKBENCH_CATALOG: AtomicWorkbenchCatalogItem[] = [
  {
    id: 'R1',
    family: 'A1 · Reading & Editorial',
    name: 'EditorialPassageSurface',
    status: 'implemented',
    routeTarget: '/toefl/reading',
    summary: 'Typeset reading surface with numbered paragraphs, comfortable measure, and layout density variants.',
    variants: ['Editorial Vellum (64ch)', 'Compact Academic (74ch)'],
  },
  {
    id: 'R2',
    family: 'A1 · Reading & Editorial',
    name: 'SentenceEvidenceSpan',
    status: 'implemented',
    routeTarget: '/toefl/reading',
    summary: 'Sentence-level ink highlighter, inline margin note anchor, target vocabulary spotlight, and [A]–[D] insertion slots.',
    variants: ['Default Reading', 'Vocab Spotlight', 'Insert [■] Mode', 'Evidence Focused'],
  },
  {
    id: 'R3',
    family: 'A1 · Reading & Editorial',
    name: 'AgentReadingContextRibbon',
    status: 'implemented',
    routeTarget: '/toefl/reading',
    summary: 'Zero-pill Agent generation banner controlling scaffolding presence (Quiet / Subtle Hints / Active Scaffold).',
    variants: ['Quiet', 'Subtle Hints', 'Active Scaffold'],
  },
  {
    id: 'R4',
    family: 'A2 · Question & Reasoning',
    name: 'ToeflQuestionCard',
    status: 'implemented',
    routeTarget: '/toefl/reading',
    summary: 'Adaptive TOEFL question engine supporting strike-through elimination, insertion preview, and 3-of-6 Prose Summary.',
    variants: ['Vocabulary', 'Negative Factual', 'Insert Text [■]', 'Prose Summary (3 of 6)'],
  },
  {
    id: 'R5',
    family: 'A2 · Question & Reasoning',
    name: 'LiquidReadingDock',
    status: 'implemented',
    routeTarget: '/toefl/reading',
    summary: 'Q-elastic liquid-glass dock with Fresnel edge and chromatic dispersion for step navigation, font scale, and ink switching.',
    variants: ['Obsidian Glass', 'Vellum Glass'],
  },
  {
    id: 'V1',
    family: 'A3 · Spatial Recall',
    name: 'RecallWordTile',
    status: 'implemented',
    routeTarget: '/toefl/vocabulary',
    summary: 'Q-elastic Liquid Glass specimen tile with cursor Fresnel sheen, chromatic lip, and 2-line minimal resting typography.',
    variants: ['Whisper (Word + IPA)', 'Gloss (Inline Meaning)'],
  },
  {
    id: 'V2',
    family: 'A3 · Spatial Recall',
    name: 'SpatialClusterZone',
    status: 'implemented',
    routeTarget: '/toefl/vocabulary',
    summary: 'Architectural 1px hairline zone headers organizing semantic or mastery groups without heavy tinted boxes.',
    variants: ['Semantic Domain', 'Mastery Status'],
  },
  {
    id: 'V3',
    family: 'A3 · Spatial Recall',
    name: 'VocabularySpecimenSheet',
    status: 'implemented',
    routeTarget: '/toefl/vocabulary',
    summary: 'Liquid Glass focal word inspector with optical blur recall veil, speech audio, context sentence, and keyboard triage.',
    variants: ['Optical Veil Masked', 'Meaning Revealed'],
  },
  {
    id: 'S1',
    family: 'A4 · Voice & Acoustic',
    name: 'AcousticWaveformStrip',
    status: 'planned',
    routeTarget: '/toefl/speaking',
    summary: 'Real-time speaking amplitude bar strip paired with click-to-scrub sentence transcript.',
  },
  {
    id: 'E1',
    family: 'A5 · Exam Discipline',
    name: 'ProctoredExamHeader',
    status: 'implemented',
    routeTarget: '/toefl/mock-exam',
    summary: 'Monochrome B&W Liquid Glass header with section state, countdown clock, Settings popover trigger, and submission gate.',
    variants: ['White Glass', 'Black Glass'],
  },
  {
    id: 'E2',
    family: 'A5 · Exam Discipline',
    name: 'ExamTypographySettingsPanel',
    status: 'implemented',
    routeTarget: '/toefl/mock-exam',
    summary: 'Liquid Glass settings panel switching reading typeface (Inter vs. Anthropic Serif), font scale, and B&W surface polarity.',
    variants: ['Inter', 'Anthropic Serif'],
  },
  {
    id: 'E3',
    family: 'A5 · Exam Discipline',
    name: 'MonochromeLiquidOptionCard',
    status: 'implemented',
    routeTarget: '/toefl/mock-exam',
    summary: 'Q-elastic monochrome Liquid Glass option card with crisp high-contrast Black/White active inversion.',
    variants: ['Unselected Glass', 'Selected Inversion'],
  },
  {
    id: 'E4',
    family: 'A5 · Exam Discipline',
    name: 'ExamLiquidStepperDock',
    status: 'implemented',
    routeTarget: '/toefl/mock-exam',
    summary: 'Floating Q-elastic monochrome glass capsule for Previous, Q1–Q6 review marks, and Next/Finish navigation.',
    variants: ['Standard Sequence', 'Marked Flags Active'],
  },
  {
    id: 'W1',
    family: 'A7 · TOEFL Writing',
    name: 'IntegratedSourceDeck',
    status: 'implemented',
    routeTarget: '/toefl/writing',
    summary: 'Monochrome Liquid Glass Task 1 deck combining reading claims, simulated lecture audio scrub, and synced point cues.',
    variants: ['Reading + Lecture Audio', 'Audio Notes Expanded'],
  },
  {
    id: 'W2',
    family: 'A7 · TOEFL Writing',
    name: 'AcademicDiscussionThread',
    status: 'implemented',
    routeTarget: '/toefl/writing',
    summary: '2023+ TOEFL Academic Discussion seminar prompt paired with two contrasting peer posts in monochrome glass.',
    variants: ['Seminar Prompt + 2 Peers'],
  },
  {
    id: 'W3',
    family: 'A7 · TOEFL Writing',
    name: 'MonochromeCbtEditor',
    status: 'implemented',
    routeTarget: '/toefl/writing',
    summary: 'Official CBT essay composer with functional Cut, Copy, Paste, Undo, Hide Word Count, and Inter/Anthropic Serif font inheritance.',
    variants: ['Task 1 (150–225 words)', 'Task 2 (100+ words)'],
  },
  {
    id: 'W4',
    family: 'A7 · TOEFL Writing',
    name: 'WritingEvaluationSheet',
    status: 'implemented',
    routeTarget: '/toefl/writing',
    summary: 'Post-submission structural check calculating word/sentence metrics, rubric coverage, and side-by-side reference comparison.',
    variants: ['Integrated Check', 'Reference Open'],
  },
  {
    id: 'D1',
    family: 'A6 · Review & Synthesis',
    name: 'SkillBottleneckRow',
    status: 'planned',
    routeTarget: '/toefl/report',
    summary: 'Editorial diagnostic row linking quantitative gaps directly into targeted Wandering scenes.',
  },
];
