import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clipboard,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useLiquidJelly } from '../../../components/onboarding/useLiquidJelly';
import type {
  AcademicDiscussionTask,
  IntegratedWritingTask,
} from '../toeflWritingData';
import { formatExamClock, type ExamFontSize } from './SimulationAtoms';

export function countEssayWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

const LECTURE_WAVEFORM = [
  0.28, 0.44, 0.62, 0.51, 0.78, 0.88, 0.64, 0.39, 0.54, 0.72, 0.84, 0.69,
  0.42, 0.31, 0.58, 0.76, 0.92, 0.74, 0.49, 0.63, 0.81, 0.57, 0.44, 0.69,
  0.86, 0.72, 0.48, 0.35, 0.61, 0.79, 0.65, 0.41, 0.52, 0.68, 0.46, 0.32,
];

/* ============================================================================
   ATOM W1 — IntegratedSourceDeck
   Reading passage + simulated professor lecture audio player & synced cues
   ============================================================================ */

interface IntegratedSourceDeckProps {
  task: IntegratedWritingTask;
  fontSize?: ExamFontSize;
  showTranscriptNotes?: boolean;
}

export const IntegratedSourceDeck: React.FC<IntegratedSourceDeckProps> = ({
  task,
  fontSize = 'md',
  showTranscriptNotes = true,
}) => {
  const [lecturePlaying, setLecturePlaying] = useState(false);
  const [lectureSecond, setLectureSecond] = useState(18);
  const [notesOpen, setNotesOpen] = useState(showTranscriptNotes);
  const [readingCollapsed, setReadingCollapsed] = useState(false);

  const deckGlass = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0.5,
    pressSquish: 0.004,
    tremorStrength: 0.004,
    applyTransform: false,
  });

  useEffect(() => {
    if (!lecturePlaying) return;
    const id = window.setInterval(() => {
      setLectureSecond((prev) => {
        if (prev + 1 >= task.lectureDurationSeconds) {
          setLecturePlaying(false);
          return task.lectureDurationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [lecturePlaying, task.lectureDurationSeconds]);

  const activePointIdx = useMemo(() => {
    let idx = -1;
    task.points.forEach((pt, i) => {
      if (lectureSecond >= pt.cueSecond) idx = i;
    });
    return idx;
  }, [lectureSecond, task.points]);

  const proseClass =
    fontSize === 'sm'
      ? 'text-[14px] leading-[1.7]'
      : fontSize === 'lg'
        ? 'text-[16.5px] leading-[1.82]'
        : 'text-[15px] leading-[1.76]';

  const progressRatio = Math.min(
    1,
    lectureSecond / Math.max(1, task.lectureDurationSeconds)
  );

  return (
    <div
      ref={deckGlass.ref}
      {...deckGlass.handlers}
      className="sim-liquid-glass relative overflow-hidden rounded-2xl h-full flex flex-col"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      {/* Header + Reading Visibility Toggle */}
      <div className="relative z-[1] px-6 py-3 border-b border-zinc-950/10 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
        <div className="text-xs font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200 truncate">
          Source Materials · {task.discipline}
        </div>
        <button
          type="button"
          onClick={() => setReadingCollapsed((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.07] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {readingCollapsed ? (
            <>
              <Eye className="w-3 h-3" />
              <span>Show Reading</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3 h-3" />
              <span>Hide Reading</span>
            </>
          )}
        </button>
      </div>

      <div className="relative z-[1] flex-1 overflow-y-auto px-6 sm:px-8 py-6 pb-20 space-y-6">
        {/* Simulated Monochrome Lecture Player */}
        <div className="sim-liquid-glass-card relative overflow-hidden rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (lectureSecond >= task.lectureDurationSeconds) {
                    setLectureSecond(0);
                  }
                  setLecturePlaying((v) => !v);
                }}
                aria-label={lecturePlaying ? 'Pause lecture' : 'Play lecture'}
                className="w-9 h-9 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
              >
                {lecturePlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-950 dark:text-white flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Lecture Audio Simulation</span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {task.lectureSpeaker}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-tabular text-xs text-zinc-800 dark:text-zinc-200">
                {formatExamClock(lectureSecond)} /{' '}
                {formatExamClock(task.lectureDurationSeconds)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setLecturePlaying(false);
                  setLectureSecond(0);
                }}
                title="Restart lecture"
                aria-label="Restart lecture"
                className="p-1.5 rounded-lg border border-zinc-950/12 dark:border-white/[0.14] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-950/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Interactive Waveform Scrub Bar */}
          <div
            className="flex items-center gap-1 h-8 cursor-pointer"
            role="slider"
            aria-label="Lecture playback progress"
            aria-valuemin={0}
            aria-valuemax={task.lectureDurationSeconds}
            aria-valuenow={lectureSecond}
            tabIndex={0}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
              );
              setLectureSecond(Math.round(ratio * task.lectureDurationSeconds));
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                setLectureSecond((s) =>
                  Math.min(task.lectureDurationSeconds, s + 5)
                );
              } else if (e.key === 'ArrowLeft') {
                setLectureSecond((s) => Math.max(0, s - 5));
              }
            }}
          >
            {LECTURE_WAVEFORM.map((peak, idx) => {
              const barRatio = (idx + 1) / LECTURE_WAVEFORM.length;
              const filled = barRatio <= progressRatio;
              return (
                <span
                  key={idx}
                  style={{ height: `${Math.round(peak * 28)}px` }}
                  className={`flex-1 rounded-full transition-colors ${
                    filled
                      ? 'bg-zinc-950 dark:bg-white'
                      : 'bg-zinc-950/16 dark:bg-white/18'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-zinc-950/8 dark:border-white/[0.08] text-[11px]">
            <span className="text-zinc-600 dark:text-zinc-300 truncate">
              {activePointIdx >= 0
                ? `Cueing ${task.points[activePointIdx].label}`
                : 'Opening Thesis · Listen to how claims are challenged'}
            </span>
            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              className="font-medium text-zinc-900 dark:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer ml-2"
            >
              {notesOpen ? 'Hide Audio Notes' : 'Show Audio Notes'}
            </button>
          </div>

          {notesOpen && (
            <div className="pt-2 space-y-2 border-t border-zinc-950/8 dark:border-white/[0.08]">
              <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                <span className="font-semibold text-zinc-950 dark:text-white">
                  Lecturer Thesis:{' '}
                </span>
                {task.lectureThesis}
              </p>
              <div className="space-y-1.5">
                {task.points.map((pt, idx) => {
                  const isActive = idx === activePointIdx;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setLectureSecond(pt.cueSecond)}
                      className={`w-full text-left rounded-xl p-2.5 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                          : 'bg-white/50 dark:bg-white/[0.03] border-zinc-950/10 dark:border-white/[0.1] text-zinc-800 dark:text-zinc-200 hover:border-zinc-950/30 dark:hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                        <span className="font-semibold">
                          {pt.lectureRebuttalTitle}
                        </span>
                        <span className="opacity-70">
                          {formatExamClock(pt.cueSecond)}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-xs leading-relaxed ${
                          isActive
                            ? 'text-zinc-200 dark:text-zinc-800'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {pt.lectureRebuttal}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Reading Passage */}
        {!readingCollapsed && (
          <div className="space-y-4 max-w-[58ch]">
            <div className="pb-3 border-b border-zinc-950/10 dark:border-white/[0.1]">
              <div className="text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
                Reading Passage · 3 Core Claims
              </div>
              <h2
                className="mt-1 text-lg font-semibold tracking-tight text-zinc-950 dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                {task.readingTitle}
              </h2>
            </div>

            <p className={`${proseClass} text-zinc-800 dark:text-zinc-200`}>
              {task.readingIntro}
            </p>

            {task.points.map((pt, idx) => (
              <div key={pt.id} className="space-y-1">
                <div className="text-[11px] font-mono-tabular font-medium text-zinc-500 dark:text-zinc-400">
                  0{idx + 1} · {pt.label}
                </div>
                <p className={`${proseClass} text-zinc-800 dark:text-zinc-200`}>
                  {pt.readingClaim}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM W2 — AcademicDiscussionThread
   2023+ TOEFL Academic Discussion seminar prompt & two student contributions
   ============================================================================ */

interface AcademicDiscussionThreadProps {
  task: AcademicDiscussionTask;
  fontSize?: ExamFontSize;
}

export const AcademicDiscussionThread: React.FC<
  AcademicDiscussionThreadProps
> = ({ task, fontSize = 'md' }) => {
  const threadGlass = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0.5,
    pressSquish: 0.004,
    tremorStrength: 0.004,
    applyTransform: false,
  });

  const proseClass =
    fontSize === 'sm'
      ? 'text-[14px] leading-[1.7]'
      : fontSize === 'lg'
        ? 'text-[16.5px] leading-[1.82]'
        : 'text-[15px] leading-[1.76]';

  return (
    <div
      ref={threadGlass.ref}
      {...threadGlass.handlers}
      className="sim-liquid-glass relative overflow-hidden rounded-2xl h-full flex flex-col"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      <div className="relative z-[1] px-6 py-3 border-b border-zinc-950/10 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs shrink-0">
        <span className="font-mono-tabular font-medium text-zinc-800 dark:text-zinc-200 truncate">
          {task.courseLabel}
        </span>
        <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
          10 min · 100+ words
        </span>
      </div>

      <div className="relative z-[1] flex-1 overflow-y-auto px-6 sm:px-8 py-6 pb-20 space-y-5">
        {/* Professor Prompt */}
        <div className="space-y-2.5 pb-4 border-b border-zinc-950/10 dark:border-white/[0.1]">
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="w-6 h-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-mono-tabular text-[11px] font-semibold flex items-center justify-center shrink-0">
              P
            </span>
            <span className="font-semibold text-zinc-950 dark:text-white">
              {task.professorName}
            </span>
            <span aria-hidden="true">·</span>
            <span>Seminar Prompt</span>
          </div>

          <p className={`${proseClass} text-zinc-900 dark:text-zinc-100`}>
            {task.professorPrompt}
          </p>
        </div>

        {/* Peer Discussion Cards */}
        <div className="space-y-3">
          {task.peers.map((peer) => (
            <article
              key={peer.id}
              className="sim-liquid-glass-card relative overflow-hidden rounded-2xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full border border-zinc-950/25 dark:border-white/25 text-zinc-900 dark:text-white font-mono-tabular text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {peer.initial}
                  </span>
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    {peer.author}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                  {peer.stanceLabel}
                </span>
              </div>

              <p className={`${proseClass} text-zinc-700 dark:text-zinc-300`}>
                {peer.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM W3 — MonochromeCbtEditor
   Authentic ETS-style essay composer with Cut/Copy/Paste/Undo & Hide Word Count
   ============================================================================ */

interface MonochromeCbtEditorProps {
  instruction: string;
  value: string;
  onChange: (next: string) => void;
  minWords: number;
  maxWords?: number;
  fontSize?: ExamFontSize;
  onLoadSample?: () => void;
  placeholder?: string;
}

export const MonochromeCbtEditor: React.FC<MonochromeCbtEditorProps> = ({
  instruction,
  value,
  onChange,
  minWords,
  maxWords,
  fontSize = 'md',
  onLoadSample,
  placeholder = 'Begin drafting your response here...',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [internalClipboard, setInternalClipboard] = useState<string>('');
  const [hideWordCount, setHideWordCount] = useState(false);

  const editorGlass = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0.45,
    pressSquish: 0.004,
    tremorStrength: 0.004,
    applyTransform: false,
  });

  const wordCount = useMemo(() => countEssayWords(value), [value]);

  const commitChange = (next: string) => {
    setHistory((prev) => [...prev.slice(-19), value]);
    onChange(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    onChange(prev);
  };

  const handleCopy = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = value.slice(start, end) || value;
    setInternalClipboard(selected);
    try {
      await navigator.clipboard?.writeText(selected);
    } catch {
      // internal clipboard remains active
    }
  };

  const handleCut = async () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start === end) return;
    const selected = value.slice(start, end);
    setInternalClipboard(selected);
    try {
      await navigator.clipboard?.writeText(selected);
    } catch {
      // ignore
    }
    const next = value.slice(0, start) + value.slice(end);
    commitChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start);
    });
  };

  const handlePaste = async () => {
    const el = textareaRef.current;
    if (!el) return;
    let clip = internalClipboard;
    try {
      const sys = await navigator.clipboard?.readText();
      if (sys) clip = sys;
    } catch {
      // use internalClipboard
    }
    if (!clip) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + clip + value.slice(end);
    commitChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + clip.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const textareaSizeClass =
    fontSize === 'sm'
      ? 'text-[14px] leading-[1.72]'
      : fontSize === 'lg'
        ? 'text-[17px] leading-[1.84]'
        : 'text-[15.5px] leading-[1.78]';

  const targetStatus =
    wordCount === 0
      ? 'Empty'
      : wordCount < minWords
        ? `${minWords - wordCount} to min`
        : maxWords && wordCount > maxWords
          ? 'Above recommended range'
          : 'Target Met';

  return (
    <div
      ref={editorGlass.ref}
      {...editorGlass.handlers}
      className="sim-liquid-glass relative overflow-hidden rounded-2xl h-full flex flex-col"
    >
      <span aria-hidden="true" className="sim-mono-fresnel" />

      {/* Prompt Direction Header */}
      <div className="relative z-[1] px-6 py-3.5 border-b border-zinc-950/10 dark:border-white/[0.08] space-y-2 shrink-0">
        <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          <span className="font-semibold text-zinc-950 dark:text-white">
            Directions:{' '}
          </span>
          {instruction}
        </p>

        {/* Official CBT Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCut}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Scissors className="w-3 h-3" />
              <span>Cut</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Clipboard className="w-3 h-3" />
              <span>Paste</span>
            </button>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
            {onLoadSample && (
              <button
                type="button"
                onClick={() => {
                  setHistory((prev) => [...prev.slice(-19), value]);
                  onLoadSample();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-950/14 dark:border-white/[0.15] text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <FileText className="w-3 h-3" />
                <span>Fill Sample Draft</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono-tabular">
            {!hideWordCount && (
              <span className="text-zinc-800 dark:text-zinc-200">
                Word Count:{' '}
                <strong className="font-semibold text-zinc-950 dark:text-white">
                  {wordCount}
                </strong>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {' '}
                  · {targetStatus}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setHideWordCount((v) => !v)}
              className="text-[11px] font-sans font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white underline-offset-2 hover:underline cursor-pointer"
            >
              {hideWordCount ? 'Show Word Count' : 'Hide Word Count'}
            </button>
          </div>
        </div>
      </div>

      {/* Distraction-Free Glass Writing Surface */}
      <div className="relative z-[1] flex-1 min-h-0 p-5 sm:p-7 pb-20">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => commitChange(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          aria-label="TOEFL essay response editor"
          className={`w-full h-full resize-none bg-transparent text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none ${textareaSizeClass}`}
        />
      </div>
    </div>
  );
};

/* ============================================================================
   ATOM W4 — WritingEvaluationSheet
   Post-submission monochrome rubric & coverage check computed from user draft
   ============================================================================ */

interface WritingEvaluationSheetProps {
  taskTitle: string;
  taskLabel: string;
  essayText: string;
  elapsedSeconds: number;
  minWords: number;
  coverageChecks: { id: string; label: string; matched: boolean }[];
  sampleEssay: string;
  onRevise: () => void;
  onNextTask?: () => void;
  nextTaskLabel?: string;
}

export const WritingEvaluationSheet: React.FC<WritingEvaluationSheetProps> = ({
  taskTitle,
  taskLabel,
  essayText,
  elapsedSeconds,
  minWords,
  coverageChecks,
  sampleEssay,
  onRevise,
  onNextTask,
  nextTaskLabel,
}) => {
  const [showModel, setShowModel] = useState(false);

  const metrics = useMemo(() => {
    const words = essayText.trim().split(/\s+/).filter(Boolean);
    const sentences = essayText
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const uniqueWords = new Set(
      words.map((w) => w.toLowerCase().replace(/[^a-z0-9'-]/g, ''))
    );
    const avgLen =
      sentences.length > 0 ? Math.round(words.length / sentences.length) : 0;
    const lexicalPct =
      words.length > 0 ? Math.round((uniqueWords.size / words.length) * 100) : 0;

    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      avgSentenceLen: avgLen,
      lexicalPct,
    };
  }, [essayText]);

  const coveredCount = coverageChecks.filter((c) => c.matched).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="sim-liquid-glass relative overflow-hidden rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <span aria-hidden="true" className="sim-mono-fresnel" />
        <div className="relative z-[1] space-y-1">
          <div className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
            {taskLabel} · Structural Check
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            {taskTitle}
          </h2>
        </div>
        <div className="relative z-[1] font-mono-tabular text-xs text-zinc-600 dark:text-zinc-300">
          Time {formatExamClock(elapsedSeconds)} · {coveredCount}/
          {coverageChecks.length} Criteria Addressed
        </div>
      </div>

      {/* Monochrome Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Word Count',
            val: `${metrics.wordCount}`,
            sub: `Target ${minWords}+`,
          },
          {
            label: 'Sentences',
            val: `${metrics.sentenceCount}`,
            sub: `Avg ${metrics.avgSentenceLen} words`,
          },
          {
            label: 'Lexical Variety',
            val: `${metrics.lexicalPct}%`,
            sub: 'Unique word ratio',
          },
          {
            label: 'Criteria Met',
            val: `${coveredCount} / ${coverageChecks.length}`,
            sub: 'Point & stance coverage',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="sim-liquid-glass-card rounded-2xl p-4 space-y-1"
          >
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {item.label}
            </div>
            <div className="font-mono-tabular text-xl font-semibold text-zinc-950 dark:text-white">
              {item.val}
            </div>
            <div className="text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
              {item.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Rubric Checklist */}
      <div className="sim-liquid-glass relative overflow-hidden rounded-2xl">
        <span aria-hidden="true" className="sim-mono-fresnel" />
        <div className="relative z-[1] px-5 py-3.5 border-b border-zinc-950/10 dark:border-white/[0.1] flex items-center justify-between text-xs font-semibold">
          <span>Rubric & Source Alignment Check</span>
          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{showModel ? 'Hide Reference Essay' : 'Compare Reference Essay'}</span>
          </button>
        </div>

        <div className="relative z-[1] divide-y divide-zinc-950/8 dark:divide-white/[0.08]">
          {coverageChecks.map((chk) => (
            <div
              key={chk.id}
              className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
            >
              <span className="text-zinc-800 dark:text-zinc-200">
                {chk.label}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono-tabular text-[11px] font-semibold shrink-0 ${
                  chk.matched
                    ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                    : 'border-dashed border-zinc-950/35 dark:border-white/35 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {chk.matched ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <XCircle className="w-3 h-3" />
                )}
                <span>{chk.matched ? 'ADDRESSED' : 'MISSING'}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Reference Comparison */}
      {showModel && (
        <div className="sim-liquid-glass relative overflow-hidden rounded-2xl p-6 space-y-3">
          <span aria-hidden="true" className="sim-mono-fresnel" />
          <div className="relative z-[1] text-xs font-mono-tabular font-semibold text-zinc-500 dark:text-zinc-400">
            High-Scoring Reference Model ({countEssayWords(sampleEssay)} words)
          </div>
          <div className="relative z-[1] space-y-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-line">
            {sampleEssay}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onRevise}
          className="sim-liquid-glass-card px-4 py-2 rounded-xl text-xs font-medium text-zinc-900 dark:text-white cursor-pointer"
        >
          Return & Revise Draft
        </button>

        {onNextTask && nextTaskLabel && (
          <button
            type="button"
            onClick={onNextTask}
            className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            {nextTaskLabel}
          </button>
        )}
      </div>
    </div>
  );
};
