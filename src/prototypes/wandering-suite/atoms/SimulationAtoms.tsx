import React from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid,
  Moon,
  Send,
  Settings2,
  Sun,
  X,
} from 'lucide-react';
import { useLiquidJelly } from '../../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../../components/onboarding/LeftRail';
import type { ExamQuestionItem } from '../suiteData';

export type ExamFontFamily = 'inter' | 'anthropic-serif';
export type ExamFontSize = 'sm' | 'md' | 'lg';

export function formatExamClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getExamFontClass(fontFamily: ExamFontFamily): string {
  return fontFamily === 'anthropic-serif'
    ? 'sim-font-anthropic-serif'
    : 'sim-font-inter';
}

/* ============================================================================
   ATOM E1 — ProctoredExamHeader
   Monochrome Liquid Glass top bar: code, section, timer, settings, review, submit
   ============================================================================ */

interface ProctoredExamHeaderProps {
  testCode: string;
  sectionIndex: number;
  totalSections: number;
  sectionTitle: string;
  secondsLeft: number;
  answeredCount: number;
  totalQuestions: number;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onOpenReview: () => void;
  onOpenSubmit: () => void;
  sceneSwitcher?: React.ReactNode;
}

export const ProctoredExamHeader: React.FC<ProctoredExamHeaderProps> = ({
  testCode,
  sectionIndex,
  totalSections,
  sectionTitle,
  secondsLeft,
  answeredCount,
  totalQuestions,
  settingsOpen,
  onToggleSettings,
  onOpenReview,
  onOpenSubmit,
  sceneSwitcher,
}) => {
  const jelly = useLiquidJelly<HTMLElement>({
    maxTiltDeg: 0.75,
    pressSquish: 0.008,
    tremorStrength: 0.008,
    applyTransform: true,
  });

  return (
    <header
      ref={jelly.ref}
      {...jelly.handlers}
      className="sim-liquid-glass relative overflow-visible rounded-2xl px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 shrink-0 will-change-transform z-30"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      <div className="relative z-[1] flex items-center gap-3 min-w-0">
        <span className="font-mono-tabular text-xs font-semibold tracking-wider text-zinc-950 dark:text-white whitespace-nowrap shrink-0">
          {testCode}
        </span>
        <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
          |
        </span>
        <span className="text-xs text-zinc-600 dark:text-zinc-300 truncate">
          Section {sectionIndex} of {totalSections} · {sectionTitle}
        </span>
      </div>

      <div className="relative z-[1] flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div
          className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium px-2.5 py-1.5 rounded-xl bg-zinc-950/[0.05] dark:bg-white/[0.08] border border-zinc-950/10 dark:border-white/[0.12] text-zinc-950 dark:text-white whitespace-nowrap shrink-0"
          aria-label={`Time remaining ${formatExamClock(secondsLeft)}`}
        >
          <Clock className="w-3.5 h-3.5 opacity-80" />
          <span>{formatExamClock(secondsLeft)}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.65);
            onToggleSettings();
          }}
          aria-expanded={settingsOpen}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            settingsOpen
              ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
              : 'border-zinc-950/14 dark:border-white/[0.15] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.08]'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.65);
            onOpenReview();
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-zinc-950/14 dark:border-white/[0.15] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="font-mono-tabular">
            Review ({answeredCount}/{totalQuestions})
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.8);
            onOpenSubmit();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Submit Exam</span>
        </button>

        {sceneSwitcher}
      </div>
    </header>
  );
};

/* ============================================================================
   ATOM E2 — ExamTypographySettingsPopover
   Liquid Glass Settings panel for switching Inter / Anthropic Serif, size & B/W theme
   ============================================================================ */

interface ExamTypographySettingsPanelProps {
  fontFamily: ExamFontFamily;
  fontSize: ExamFontSize;
  theme: ThemeMode;
  onChangeFontFamily: (font: ExamFontFamily) => void;
  onChangeFontSize: (size: ExamFontSize) => void;
  onToggleTheme: () => void;
  onClose?: () => void;
}

export const ExamTypographySettingsPanel: React.FC<
  ExamTypographySettingsPanelProps
> = ({
  fontFamily,
  fontSize,
  theme,
  onChangeFontFamily,
  onChangeFontSize,
  onToggleTheme,
  onClose,
}) => {
  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 1.8,
    pressSquish: 0.015,
    tremorStrength: 0.014,
    applyTransform: true,
  });

  const fontOptions: {
    id: ExamFontFamily;
    label: string;
    subtitle: string;
    sample: string;
    previewClass: string;
  }[] = [
    {
      id: 'inter',
      label: 'Inter',
      subtitle: 'Neutral geometric sans · CBT precision',
      sample: 'Estuarine marshes maintain elevation.',
      previewClass: 'sim-font-inter',
    },
    {
      id: 'anthropic-serif',
      label: 'Anthropic Serif',
      subtitle: 'Editorial reading serif · Low eye fatigue',
      sample: 'Estuarine marshes maintain elevation.',
      previewClass: 'sim-font-anthropic-serif',
    },
  ];

  return (
    <div
      ref={jelly.ref}
      {...jelly.handlers}
      role="dialog"
      aria-label="Exam typography and display settings"
      className="sim-liquid-glass relative overflow-hidden w-full max-w-[340px] rounded-2xl p-4 space-y-4 will-change-transform"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      <div className="relative z-[1] flex items-center justify-between border-b border-zinc-950/10 dark:border-white/[0.1] pb-2.5">
        <div>
          <h3 className="text-xs font-semibold text-zinc-950 dark:text-white">
            Exam Surface Settings
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Monochrome Liquid Glass Preferences
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Typeface Selector: Inter vs Anthropic Serif */}
      <div className="relative z-[1] space-y-2">
        <div className="flex items-center justify-between text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
          <span>Reading Typeface</span>
          <span className="font-mono-tabular text-zinc-900 dark:text-zinc-200">
            {fontFamily === 'inter' ? 'Inter' : 'Anthropic Serif'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {fontOptions.map((opt) => {
            const active = fontFamily === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  jelly.triggerPulse(0.7);
                  onChangeFontFamily(opt.id);
                }}
                className={`w-full text-left rounded-xl p-3 border transition-colors cursor-pointer space-y-1 ${
                  active
                    ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                    : 'bg-white/55 dark:bg-white/[0.04] border-zinc-950/12 dark:border-white/[0.12] text-zinc-900 dark:text-zinc-100 hover:border-zinc-950/30 dark:hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${opt.previewClass}`}>
                    {opt.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </div>
                <div
                  className={`text-[11px] ${
                    active
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {opt.subtitle}
                </div>
                <div
                  className={`pt-0.5 text-xs ${opt.previewClass} ${
                    active
                      ? 'text-zinc-100 dark:text-zinc-800'
                      : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {opt.sample}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Scale */}
      <div className="relative z-[1] space-y-1.5">
        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
          Text Size
        </span>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-950/[0.05] dark:bg-white/[0.05] border border-zinc-950/10 dark:border-white/[0.1]">
          {(
            [
              { id: 'sm', label: 'Compact' },
              { id: 'md', label: 'Standard' },
              { id: 'lg', label: 'Large' },
            ] as const
          ).map((sz) => (
            <button
              key={sz.id}
              type="button"
              onClick={() => {
                jelly.triggerPulse(0.55);
                onChangeFontSize(sz.id);
              }}
              className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                fontSize === sz.id
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              {sz.label}
            </button>
          ))}
        </div>
      </div>

      {/* Monochrome Contrast Polarity */}
      <div className="relative z-[1] pt-1 border-t border-zinc-950/10 dark:border-white/[0.1] flex items-center justify-between gap-3">
        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
          Surface Polarity
        </span>
        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.7);
            onToggleTheme();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-950/14 dark:border-white/[0.16] bg-white/60 dark:bg-white/[0.06] text-[11px] font-medium text-zinc-900 dark:text-zinc-100 hover:border-zinc-950/35 dark:hover:border-white/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Moon className="w-3 h-3" />
              <span>Black Glass</span>
            </>
          ) : (
            <>
              <Sun className="w-3 h-3" />
              <span>White Glass</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM E3 — MonochromeLiquidOptionCard
   Q-elastic liquid glass radio option with high-contrast monochrome inversion
   ============================================================================ */

interface MonochromeLiquidOptionCardProps {
  optionId: string;
  text: string;
  selected: boolean;
  onSelect: () => void;
}

export const MonochromeLiquidOptionCard: React.FC<
  MonochromeLiquidOptionCardProps
> = ({ optionId, text, selected, onSelect }) => {
  const jelly = useLiquidJelly<HTMLButtonElement>({
    maxTiltDeg: 1.9,
    pressSquish: 0.018,
    tremorStrength: 0.016,
    applyTransform: true,
  });

  return (
    <button
      ref={jelly.ref}
      {...jelly.handlers}
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        jelly.triggerPulse(0.75);
        onSelect();
      }}
      className={`relative overflow-hidden w-full text-left p-4 rounded-2xl flex items-start gap-3.5 transition-colors cursor-pointer will-change-transform ${
        selected
          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-zinc-950 dark:border-white shadow-lg'
          : 'sim-liquid-glass-card text-zinc-900 dark:text-zinc-100'
      }`}
    >
      {!selected && <span aria-hidden="true" className="sim-mono-fresnel" />}

      <span
        className={`relative z-[1] mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center font-mono-tabular text-[11px] font-semibold shrink-0 transition-colors ${
          selected
            ? 'bg-white dark:bg-zinc-950 border-white dark:border-zinc-950 text-zinc-950 dark:text-white'
            : 'border-zinc-950/30 dark:border-white/30 text-zinc-600 dark:text-zinc-300'
        }`}
      >
        {optionId}
      </span>

      <span className="relative z-[1] text-sm leading-relaxed">{text}</span>
    </button>
  );
};

/* ============================================================================
   ATOM E4 — ExamLiquidStepperDock
   Floating Q-elastic monochrome glass stepper bar for Previous / Q1–Q6 / Next
   ============================================================================ */

interface ExamLiquidStepperDockProps {
  questions: ExamQuestionItem[];
  currentIdx: number;
  answers: Record<string, string>;
  marked: Record<string, boolean>;
  onSelectIndex: (idx: number) => void;
  onFinish: () => void;
}

export const ExamLiquidStepperDock: React.FC<ExamLiquidStepperDockProps> = ({
  questions,
  currentIdx,
  answers,
  marked,
  onSelectIndex,
  onFinish,
}) => {
  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.2,
    pressSquish: 0.025,
    tremorStrength: 0.018,
    applyTransform: true,
  });

  const isLast = currentIdx >= questions.length - 1;

  return (
    <div
      ref={jelly.ref}
      {...jelly.handlers}
      className="sim-liquid-glass relative overflow-hidden rounded-full px-3 py-1.5 flex items-center justify-between gap-3 will-change-transform"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      <button
        type="button"
        disabled={currentIdx === 0}
        onClick={() => {
          jelly.triggerPulse(0.7);
          onSelectIndex(Math.max(0, currentIdx - 1));
        }}
        className="relative z-[1] inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        <span>Previous</span>
      </button>

      <div className="relative z-[1] flex items-center gap-1">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIdx;
          const isAnswered = Boolean(answers[q.id]);
          const isMarked = Boolean(marked[q.id]);
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                jelly.triggerPulse(0.6);
                onSelectIndex(idx);
              }}
              aria-label={`Question ${q.number}${isAnswered ? ', answered' : ''}${isMarked ? ', marked' : ''}`}
              className={`relative w-7 h-7 rounded-full font-mono-tabular text-xs transition-colors cursor-pointer flex items-center justify-center ${
                isCurrent
                  ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold'
                  : isAnswered
                    ? 'bg-zinc-950/12 dark:bg-white/18 text-zinc-950 dark:text-white font-medium border border-zinc-950/25 dark:border-white/25'
                    : 'text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-950/20 dark:border-white/20 hover:border-zinc-950/45 dark:hover:border-white/45'
              }`}
            >
              {q.number}
              {isMarked && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border ${
                    isCurrent
                      ? 'bg-white dark:bg-zinc-950 border-zinc-950 dark:border-white'
                      : 'bg-zinc-950 dark:bg-white border-white dark:border-zinc-950'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {!isLast ? (
        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.7);
            onSelectIndex(Math.min(questions.length - 1, currentIdx + 1));
          }}
          className="relative z-[1] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            jelly.triggerPulse(0.8);
            onFinish();
          }}
          className="relative z-[1] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Finish</span>
          <Send className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

/* ============================================================================
   ATOM E5 — Monochrome Exam Navigator & Submit Gate Modals
   ============================================================================ */

interface ExamNavigatorModalProps {
  questions: ExamQuestionItem[];
  answers: Record<string, string>;
  marked: Record<string, boolean>;
  onJump: (idx: number) => void;
  onClose: () => void;
}

export const ExamNavigatorModal: React.FC<ExamNavigatorModalProps> = ({
  questions,
  answers,
  marked,
  onJump,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="sim-liquid-glass relative overflow-hidden w-full max-w-xl rounded-2xl shadow-2xl">
        <span aria-hidden="true" className="sim-mono-fresnel" />
        <div className="relative z-[1] px-5 py-4 border-b border-zinc-950/10 dark:border-white/[0.1] flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-950 dark:text-white">
            Exam Question Navigator
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="relative z-[1] divide-y divide-zinc-950/10 dark:divide-white/[0.08] max-h-96 overflow-y-auto">
          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const isMarked = Boolean(marked[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onJump(idx)}
                className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-zinc-950/[0.04] dark:hover:bg-white/[0.05] text-xs cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-mono-tabular font-semibold text-zinc-950 dark:text-white">
                    Q{q.number} · Section {q.sectionIndex}
                  </div>
                  <div className="text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {q.questionPrompt}
                  </div>
                </div>
                <div className="font-mono-tabular shrink-0 flex items-center gap-2.5">
                  {isMarked && (
                    <span className="inline-flex items-center gap-1 text-zinc-900 dark:text-white font-medium">
                      <Bookmark className="w-3 h-3 fill-current" />
                      <span>Marked</span>
                    </span>
                  )}
                  <span
                    className={
                      picked
                        ? 'text-zinc-950 dark:text-white font-semibold'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }
                  >
                    {picked ? `Answered (${picked})` : 'Unanswered'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ExamSubmitModalProps {
  answeredCount: number;
  unansweredCount: number;
  markedCount: number;
  totalQuestions: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ExamSubmitModal: React.FC<ExamSubmitModalProps> = ({
  answeredCount,
  unansweredCount,
  markedCount,
  totalQuestions,
  onCancel,
  onConfirm,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="sim-liquid-glass relative overflow-hidden w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
        <span aria-hidden="true" className="sim-mono-fresnel" />
        <div className="relative z-[1] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-zinc-950 dark:text-white shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
              Submit Examination?
            </h3>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              You have answered{' '}
              <span className="font-mono-tabular font-semibold text-zinc-950 dark:text-white">
                {answeredCount}
              </span>{' '}
              of {totalQuestions} questions (
              <span className="font-mono-tabular font-semibold text-zinc-950 dark:text-white">
                {unansweredCount}
              </span>{' '}
              unanswered,{' '}
              <span className="font-mono-tabular font-semibold text-zinc-950 dark:text-white">
                {markedCount}
              </span>{' '}
              marked for review). Once submitted, answers cannot be altered.
            </p>
          </div>
        </div>

        <div className="relative z-[1] flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-zinc-950/18 dark:border-white/[0.18] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/5 dark:hover:bg-white/10 cursor-pointer"
          >
            Return to Exam
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            Confirm Submit
          </button>
        </div>
      </div>
    </div>
  );
};
