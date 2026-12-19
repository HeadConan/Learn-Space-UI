import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Layers,
  Monitor,
  Moon,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
} from 'lucide-react';
import {
  ATOMIC_WORKBENCH_CATALOG,
  AgentReadingContextRibbon,
  EditorialPassageSurface,
  LiquidReadingDock,
  SentenceEvidenceSpan,
  ToeflQuestionCard,
  type PassageFontScale,
  type PassageInkColor,
  type PassageLayoutVariant,
} from './atoms/ReadingAtoms';
import {
  TOEFL_READING_SETS,
  type AgentPresenceLevel,
} from './toeflReadingData';
import {
  EXAM_QUESTIONS,
  EXAM_SIMULATION_INFO,
  INITIAL_RECALL_WORDS,
  type RecallMasteryStatus,
} from './suiteData';
import {
  ExamLiquidStepperDock,
  ExamTypographySettingsPanel,
  MonochromeLiquidOptionCard,
  ProctoredExamHeader,
  getExamFontClass,
  type ExamFontFamily,
  type ExamFontSize,
} from './atoms/SimulationAtoms';
import {
  AcademicDiscussionThread,
  IntegratedSourceDeck,
  MonochromeCbtEditor,
  WritingEvaluationSheet,
} from './atoms/WritingAtoms';
import {
  RecallWordTile,
  SpatialClusterZone,
  VocabularySpecimenSheet,
} from './atoms/VocabularyAtoms';
import {
  TOEFL_DISCUSSION_WRITING_TASK,
  TOEFL_INTEGRATED_WRITING_TASK,
} from './toeflWritingData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface AtomicPreviewWorkbenchProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type FrameWidthMode = 'full' | 'reading' | 'narrow';

export const AtomicPreviewWorkbench: React.FC<AtomicPreviewWorkbenchProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [selectedAtomId, setSelectedAtomId] = useState<string>('R4');
  const [familyFilter, setFamilyFilter] = useState<'all' | 'implemented' | 'planned'>('all');
  const [frameWidth, setFrameWidth] = useState<FrameWidthMode>('reading');

  // Recorded variant selections per atom (design selection log)
  const [chosenVariants, setChosenVariants] = useState<Record<string, string>>({
    R1: 'Editorial Vellum (64ch)',
    R2: 'Vocab Spotlight',
    R3: 'Subtle Hints',
    R4: 'Negative Factual',
    R5: 'Obsidian Glass',
    V1: 'Whisper (Word + IPA)',
    V2: 'Semantic Domain',
    V3: 'Meaning Revealed',
    E1: 'Black Glass',
    E2: 'Anthropic Serif',
    E3: 'Selected Inversion',
    E4: 'Marked Flags Active',
    W1: 'Reading + Lecture Audio',
    W2: 'Seminar Prompt + 2 Peers',
    W3: 'Task 1 (150–225 words)',
    W4: 'Integrated Check',
  });

  // Live sandbox state for atoms R1–R5
  const [r1Variant, setR1Variant] = useState<PassageLayoutVariant>('editorial-vellum');
  const [r1Scale, setR1Scale] = useState<PassageFontScale>('md');

  const [r2Mode, setR2Mode] = useState<'default' | 'vocab' | 'insert' | 'evidence'>('vocab');
  const [r2Highlighted, setR2Highlighted] = useState(true);
  const [r2Slot, setR2Slot] = useState<'A' | 'B' | 'C' | 'D' | null>('B');

  const [r3Presence, setR3Presence] = useState<AgentPresenceLevel>('subtle');
  const [r3PassageIdx, setR3PassageIdx] = useState(0);

  const [r4QuestionIdx, setR4QuestionIdx] = useState(1); // default Negative Factual
  const [r4Selected, setR4Selected] = useState<string[]>([]);
  const [r4Eliminated, setR4Eliminated] = useState<string[]>(['A']);
  const [r4Checked, setR4Checked] = useState(false);

  const [r5Index, setR5Index] = useState(1);
  const [r5FontScale, setR5FontScale] = useState<PassageFontScale>('md');
  const [r5Ink, setR5Ink] = useState<PassageInkColor | null>('amber');

  // Live sandbox state for Simulation atoms E1–E4
  const [e2Font, setE2Font] = useState<ExamFontFamily>('anthropic-serif');
  const [e2Size, setE2Size] = useState<ExamFontSize>('md');
  const [e3Selected, setE3Selected] = useState<string>('B');
  const [e4Idx, setE4Idx] = useState<number>(1);
  const [w3Draft, setW3Draft] = useState<string>(
    'The reading passage contends that ancient Polynesian navigators intentionally brought sweet potatoes from South America, whereas the lecturer casts doubt on all three claims.'
  );

  // Live sandbox state for Vocabulary atoms V1–V3
  const [v1Variant, setV1Variant] = useState<'whisper' | 'gloss'>('whisper');
  const [v3Revealed, setV3Revealed] = useState<boolean>(true);
  const [v3Status, setV3Status] = useState<RecallMasteryStatus>('practice');
  const [v3Staged, setV3Staged] = useState<boolean>(true);

  const passage = TOEFL_READING_SETS[r3PassageIdx];
  const sampleQuestion =
    TOEFL_READING_SETS[0].questions[r4QuestionIdx] ||
    TOEFL_READING_SETS[0].questions[0];

  const filteredCatalog = useMemo(() => {
    if (familyFilter === 'all') return ATOMIC_WORKBENCH_CATALOG;
    return ATOMIC_WORKBENCH_CATALOG.filter((a) => a.status === familyFilter);
  }, [familyFilter]);

  const activeAtom = useMemo(
    () =>
      ATOMIC_WORKBENCH_CATALOG.find((a) => a.id === selectedAtomId) ||
      ATOMIC_WORKBENCH_CATALOG[0],
    [selectedAtomId]
  );

  const implementedCount = ATOMIC_WORKBENCH_CATALOG.filter(
    (a) => a.status === 'implemented'
  ).length;

  const frameClass =
    frameWidth === 'narrow'
      ? 'max-w-[420px]'
      : frameWidth === 'reading'
        ? 'max-w-[680px]'
        : 'max-w-full';

  const recordVariantChoice = (atomId: string, label: string) => {
    setChosenVariants((prev) => ({ ...prev, [atomId]: label }));
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F2EC] dark:bg-[#070709] text-stone-900 dark:text-[#F3F2EE]">
      {/* Top Workbench Bar */}
      <header className="px-5 py-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/90 dark:bg-[#0B0B0F]/92 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/toefl"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/toefl');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>TOEFL Hub</span>
          </a>
          <span className="text-stone-300 dark:text-zinc-700" aria-hidden="true">
            /
          </span>
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="font-display text-base font-semibold whitespace-nowrap">
              UI Component Library
            </h1>
            <span className="hidden sm:inline font-mono-tabular text-xs text-stone-500 dark:text-zinc-400">
              /toefl/components · {implementedCount}/{ATOMIC_WORKBENCH_CATALOG.length} Components Ready
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vellum Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Obsidian Dark</span>
              </>
            )}
          </button>

          <a
            href={activeAtom.routeTarget}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(activeAtom.routeTarget);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <span>
              {activeAtom.routeTarget === '/toefl/mock-exam'
                ? 'Open Mock Exam'
                : activeAtom.routeTarget === '/toefl/writing'
                  ? 'Open TOEFL Writing'
                  : 'Open TOEFL Reading'}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Main Split: Left Atomic Directory + Right Interactive Selector & Stage */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT RAIL: Master TODO Atomic Catalog */}
        <aside className="lg:col-span-4 xl:col-span-3 h-full overflow-y-auto border-b lg:border-b-0 lg:border-r border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4] dark:bg-[#0B0B0F] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-700 dark:text-zinc-200 inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
              <span>Component Inventory</span>
            </span>

            <div className="flex items-center gap-1 text-[11px]">
              {(['all', 'implemented', 'planned'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFamilyFilter(f)}
                  className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                    familyFilter === f
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium'
                      : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filteredCatalog.map((atom) => {
              const selected = atom.id === selectedAtomId;
              const chosen = chosenVariants[atom.id];
              return (
                <button
                  key={atom.id}
                  type="button"
                  onClick={() => setSelectedAtomId(atom.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors space-y-1.5 cursor-pointer ${
                    selected
                      ? 'border-stone-900 dark:border-white bg-white dark:bg-[#14141B]'
                      : 'border-stone-900/10 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.025] hover:border-stone-900/22 dark:hover:border-white/22'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="text-stone-500 dark:text-zinc-400">
                      {atom.id} · {atom.family}
                    </span>
                    <span
                      className={
                        atom.status === 'implemented'
                          ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                          : 'text-stone-400 dark:text-zinc-500'
                      }
                    >
                      {atom.status === 'implemented' ? 'Ready' : 'Queued'}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                    {atom.name}
                  </div>

                  <p className="text-xs text-stone-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {atom.summary}
                  </p>

                  {chosen && (
                    <div className="pt-1 text-[11px] text-[#B85435] dark:text-[#E89373] font-medium inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Selected: {chosen}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT STAGE: Interactive Component Preview + Variant Selection */}
        <main className="lg:col-span-8 xl:col-span-9 h-full overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* Selected Atom Header */}
          <div className="pb-5 border-b border-stone-900/10 dark:border-white/[0.08] flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>{activeAtom.id}</span>
                <span>·</span>
                <span>{activeAtom.family}</span>
                <span>·</span>
                <span>Target: {activeAtom.routeTarget}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-[#F3F2EE]">
                {activeAtom.name}
              </h2>
              <p className="text-sm text-stone-600 dark:text-zinc-400">
                {activeAtom.summary}
              </p>
            </div>

            {/* Preview Container Width Controls */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-900/[0.05] dark:bg-white/[0.05] border border-stone-900/8 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setFrameWidth('narrow')}
                title="Compact Rail (420px)"
                className={`p-1.5 rounded-md cursor-pointer ${
                  frameWidth === 'narrow'
                    ? 'bg-white dark:bg-[#1A1A22] text-stone-900 dark:text-white'
                    : 'text-stone-500 dark:text-zinc-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFrameWidth('reading')}
                title="Reading Pane (680px)"
                className={`p-1.5 rounded-md cursor-pointer ${
                  frameWidth === 'reading'
                    ? 'bg-white dark:bg-[#1A1A22] text-stone-900 dark:text-white'
                    : 'text-stone-500 dark:text-zinc-400'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFrameWidth('full')}
                title="Full Stage"
                className={`p-1.5 rounded-md cursor-pointer ${
                  frameWidth === 'full'
                    ? 'bg-white dark:bg-[#1A1A22] text-stone-900 dark:text-white'
                    : 'text-stone-500 dark:text-zinc-400'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Stage per Atom */}
          {activeAtom.status === 'planned' ? (
            <div className="rounded-2xl border border-dashed border-stone-900/18 dark:border-white/[0.16] bg-[#FAF8F4]/70 dark:bg-[#111116]/70 p-8 max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#B85435] dark:text-[#E28564]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Queued in Master TODO · Next Phase</span>
              </div>
              <h3 className="font-display text-lg font-semibold">
                {activeAtom.name} is scheduled in docs/wandering-uiux-master-todo.md
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                {activeAtom.summary} You can inspect the current prototype scene directly while we refine one atomic family at a time.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(activeAtom.routeTarget)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium cursor-pointer"
              >
                <span>Open Current {activeAtom.routeTarget}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Variant Selector Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-zinc-400 mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Select Variant / State:</span>
                </span>

                {selectedAtomId === 'R1' && (
                  <>
                    {(
                      [
                        { id: 'editorial-vellum', label: 'Editorial Vellum (64ch)' },
                        { id: 'compact-academic', label: 'Compact Academic (74ch)' },
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setR1Variant(v.id);
                          recordVariantChoice('R1', v.label);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          r1Variant === v.id
                            ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                            : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                    {(['sm', 'md', 'lg'] as PassageFontScale[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setR1Scale(sz)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular uppercase border cursor-pointer ${
                          r1Scale === sz
                            ? 'border-[#B85435] dark:border-[#E28564] text-[#B85435] dark:text-[#E89373]'
                            : 'border-stone-900/10 dark:border-white/[0.1] text-stone-500 dark:text-zinc-400'
                        }`}
                      >
                        Font {sz}
                      </button>
                    ))}
                  </>
                )}

                {selectedAtomId === 'R2' &&
                  (
                    [
                      { id: 'default', label: 'Default Reading' },
                      { id: 'vocab', label: 'Vocab Spotlight' },
                      { id: 'insert', label: 'Insert [■] Mode' },
                      { id: 'evidence', label: 'Evidence Focused' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setR2Mode(m.id);
                        recordVariantChoice('R2', m.label);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        r2Mode === m.id
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}

                {selectedAtomId === 'R3' &&
                  (
                    [
                      { id: 'quiet', label: 'Quiet' },
                      { id: 'subtle', label: 'Subtle Hints' },
                      { id: 'active', label: 'Active Scaffold' },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setR3Presence(lvl.id);
                        recordVariantChoice('R3', lvl.label);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        r3Presence === lvl.id
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}

                {selectedAtomId === 'R4' &&
                  TOEFL_READING_SETS[0].questions.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setR4QuestionIdx(idx);
                        setR4Selected([]);
                        setR4Checked(false);
                        recordVariantChoice('R4', q.typeLabel);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        r4QuestionIdx === idx
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                      }`}
                    >
                      {q.typeLabel}
                    </button>
                  ))}

                {selectedAtomId === 'R5' && (
                  <span className="text-xs text-stone-500 dark:text-zinc-400">
                    Hover & press the floating dock below to inspect Fresnel edge & Q-elastic squish.
                  </span>
                )}

                {selectedAtomId === 'E1' && (
                  <span className="text-xs text-stone-500 dark:text-zinc-400">
                    Click Settings inside the monochrome glass header or use the theme toggle to inspect White/Black Liquid Glass.
                  </span>
                )}

                {selectedAtomId === 'E2' &&
                  (
                    [
                      { id: 'inter', label: 'Inter' },
                      { id: 'anthropic-serif', label: 'Anthropic Serif' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setE2Font(f.id);
                        recordVariantChoice('E2', f.label);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        e2Font === f.id
                          ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                          : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}

                {selectedAtomId === 'E3' && (
                  <span className="text-xs text-stone-500 dark:text-zinc-400">
                    Click either monochrome liquid glass radio card to test selection inversion & Q-elastic recoil.
                  </span>
                )}

                {selectedAtomId === 'E4' && (
                  <span className="text-xs text-stone-500 dark:text-zinc-400">
                    Step through Q1–Q6 to inspect monochrome answered/marked indicators inside the glass capsule.
                  </span>
                )}

                {(selectedAtomId === 'W1' ||
                  selectedAtomId === 'W2' ||
                  selectedAtomId === 'W3' ||
                  selectedAtomId === 'W4') && (
                  <span className="text-xs text-stone-500 dark:text-zinc-400">
                    Rendered in Monochrome Liquid Glass · Typography follows E2 ({e2Font === 'inter' ? 'Inter' : 'Anthropic Serif'}).
                  </span>
                )}
              </div>

              {/* Isolated Live Preview Frame */}
              <div
                className={`${frameClass} transition-[max-width] duration-200 rounded-2xl border border-stone-900/12 dark:border-white/[0.1] bg-[#FAF8F4] dark:bg-[#0C0C10] p-6 sm:p-8 shadow-sm overflow-hidden`}
              >
                {selectedAtomId === 'R1' && (
                  <EditorialPassageSurface
                    passage={{
                      ...TOEFL_READING_SETS[0],
                      paragraphs: TOEFL_READING_SETS[0].paragraphs.slice(0, 2),
                    }}
                    layoutVariant={r1Variant}
                    fontScale={r1Scale}
                    annotations={{
                      'tp2-s1': {
                        ink: 'amber',
                        note: 'Counterillumination mechanism',
                      },
                    }}
                    targetVocabWord="betray"
                    onClickSentence={() => {}}
                  />
                )}

                {selectedAtomId === 'R2' && (
                  <div className="space-y-4">
                    <p className="text-base leading-[1.82] text-stone-800 dark:text-zinc-200">
                      <SentenceEvidenceSpan
                        sentence={{
                          id: 'preview-s1',
                          insertSlotBefore: 'B',
                          highlightWord: 'betray',
                          text: 'Because sunlight dims exponentially with depth and fluctuates under passing cloud cover, static light emission would betray the animal as either a glowing beacon or a dark silhouette.',
                        }}
                        annotation={
                          r2Highlighted
                            ? {
                                ink: 'amber',
                                note: 'Click sentence to toggle ink',
                              }
                            : undefined
                        }
                        targetVocabWord={r2Mode === 'vocab' ? 'betray' : undefined}
                        insertModeActive={r2Mode === 'insert'}
                        selectedInsertSlot={r2Slot}
                        insertSentencePreview="Many species cannot afford constant ventral glow."
                        isEvidenceTarget={r2Mode === 'evidence'}
                        onClickSentence={() => setR2Highlighted((v) => !v)}
                        onSelectInsertSlot={(slot) => setR2Slot(slot)}
                      />
                    </p>
                  </div>
                )}

                {selectedAtomId === 'R3' && (
                  <div className="-m-6 sm:-m-8">
                    <AgentReadingContextRibbon
                      passage={passage}
                      presenceLevel={r3Presence}
                      onChangePresence={(lvl) => {
                        setR3Presence(lvl);
                        recordVariantChoice('R3', lvl);
                      }}
                      onRegeneratePassage={() =>
                        setR3PassageIdx((i) => (i + 1) % TOEFL_READING_SETS.length)
                      }
                      compact
                    />
                  </div>
                )}

                {selectedAtomId === 'R4' && (
                  <ToeflQuestionCard
                    question={sampleQuestion}
                    totalQuestions={TOEFL_READING_SETS[0].questions.length}
                    selectedOptionIds={r4Selected}
                    eliminatedOptionIds={r4Eliminated}
                    selectedInsertSlot={
                      sampleQuestion.type === 'insert-text'
                        ? ((r4Selected[0] as 'A' | 'B' | 'C' | 'D') || null)
                        : null
                    }
                    checked={r4Checked}
                    presenceLevel="active"
                    onSelectOption={(optId) => {
                      if (sampleQuestion.type === 'prose-summary') {
                        setR4Selected((cur) =>
                          cur.includes(optId)
                            ? cur.filter((x) => x !== optId)
                            : cur.length >= 3
                              ? [...cur.slice(1), optId]
                              : [...cur, optId]
                        );
                      } else {
                        setR4Selected([optId]);
                      }
                    }}
                    onToggleEliminate={(optId) =>
                      setR4Eliminated((cur) =>
                        cur.includes(optId)
                          ? cur.filter((x) => x !== optId)
                          : [...cur, optId]
                      )
                    }
                    onCheckAnswer={() => setR4Checked(true)}
                    onLocateEvidence={() => {}}
                  />
                )}

                {selectedAtomId === 'R5' && (
                  <div className="py-10 flex items-center justify-center studio-ambient-bg rounded-xl">
                    <LiquidReadingDock
                      currentIndex={r5Index}
                      total={5}
                      fontScale={r5FontScale}
                      highlightInk={r5Ink}
                      onStep={(d) =>
                        setR5Index((i) => Math.max(0, Math.min(4, i + d)))
                      }
                      onChangeFontScale={setR5FontScale}
                      onToggleInk={(ink) =>
                        setR5Ink((cur) => (cur === ink ? null : ink))
                      }
                    />
                  </div>
                )}

                {selectedAtomId === 'E1' && (
                  <div className="sim-monochrome-ambient p-6 rounded-xl">
                    <ProctoredExamHeader
                      testCode={EXAM_SIMULATION_INFO.testCode}
                      sectionIndex={1}
                      totalSections={2}
                      sectionTitle="Section 1 · Academic Reading"
                      secondsLeft={1042}
                      answeredCount={2}
                      totalQuestions={6}
                      settingsOpen={false}
                      onToggleSettings={() => onToggleTheme()}
                      onOpenReview={() => {}}
                      onOpenSubmit={() => {}}
                    />
                  </div>
                )}

                {selectedAtomId === 'E2' && (
                  <div
                    className={`sim-monochrome-ambient p-8 rounded-xl flex flex-col md:flex-row items-start gap-6 justify-center ${getExamFontClass(e2Font)}`}
                  >
                    <ExamTypographySettingsPanel
                      fontFamily={e2Font}
                      fontSize={e2Size}
                      theme={theme}
                      onChangeFontFamily={(f) => {
                        setE2Font(f);
                        recordVariantChoice(
                          'E2',
                          f === 'inter' ? 'Inter' : 'Anthropic Serif'
                        );
                      }}
                      onChangeFontSize={setE2Size}
                      onToggleTheme={onToggleTheme}
                    />
                    <div className="sim-liquid-glass rounded-2xl p-5 flex-1 space-y-2 max-w-sm">
                      <div className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                        Live Specimen · {e2Font === 'inter' ? 'Inter' : 'Anthropic Serif'}
                      </div>
                      <p
                        className={`text-zinc-900 dark:text-zinc-100 ${
                          e2Size === 'sm'
                            ? 'text-sm leading-relaxed'
                            : e2Size === 'lg'
                              ? 'text-[17px] leading-[1.82]'
                              : 'text-[15.5px] leading-[1.78]'
                        }`}
                      >
                        Estuarine salt marshes maintain elevation against rising sea levels through a tight feedback loop between tidal inundation and halophytic cordgrass.
                      </p>
                    </div>
                  </div>
                )}

                {selectedAtomId === 'E3' && (
                  <div className="sim-monochrome-ambient p-8 rounded-xl space-y-3 sim-font-anthropic-serif">
                    {[
                      {
                        id: 'A',
                        text: 'By pumping fresh groundwater upward into intertidal sandbars',
                      },
                      {
                        id: 'B',
                        text: 'By slowing floodwaters so suspended mineral particles settle out of suspension',
                      },
                    ].map((opt) => (
                      <MonochromeLiquidOptionCard
                        key={opt.id}
                        optionId={opt.id}
                        text={opt.text}
                        selected={e3Selected === opt.id}
                        onSelect={() => {
                          setE3Selected(opt.id);
                          recordVariantChoice(
                            'E3',
                            opt.id === 'B' ? 'Selected Inversion' : 'Unselected Glass'
                          );
                        }}
                      />
                    ))}
                  </div>
                )}

                {selectedAtomId === 'E4' && (
                  <div className="sim-monochrome-ambient p-10 rounded-xl flex items-center justify-center">
                    <ExamLiquidStepperDock
                      questions={EXAM_QUESTIONS}
                      currentIdx={e4Idx}
                      answers={{ 'ex-1': 'B', 'ex-2': 'A' }}
                      marked={{ 'ex-2': true, 'ex-5': true }}
                      onSelectIndex={(idx) => {
                        setE4Idx(idx);
                        recordVariantChoice('E4', `Q${idx + 1} Active`);
                      }}
                      onFinish={() => {}}
                    />
                  </div>
                )}

                {selectedAtomId === 'W1' && (
                  <div
                    className={`sim-monochrome-ambient p-6 rounded-xl h-[540px] ${getExamFontClass(e2Font)}`}
                  >
                    <IntegratedSourceDeck
                      task={TOEFL_INTEGRATED_WRITING_TASK}
                      fontSize={e2Size}
                    />
                  </div>
                )}

                {selectedAtomId === 'W2' && (
                  <div
                    className={`sim-monochrome-ambient p-6 rounded-xl h-[500px] ${getExamFontClass(e2Font)}`}
                  >
                    <AcademicDiscussionThread
                      task={TOEFL_DISCUSSION_WRITING_TASK}
                      fontSize={e2Size}
                    />
                  </div>
                )}

                {selectedAtomId === 'W3' && (
                  <div
                    className={`sim-monochrome-ambient p-6 rounded-xl h-[440px] ${getExamFontClass(e2Font)}`}
                  >
                    <MonochromeCbtEditor
                      instruction={TOEFL_INTEGRATED_WRITING_TASK.instruction}
                      value={w3Draft}
                      onChange={setW3Draft}
                      minWords={150}
                      maxWords={225}
                      fontSize={e2Size}
                      onLoadSample={() =>
                        setW3Draft(TOEFL_INTEGRATED_WRITING_TASK.sampleEssay)
                      }
                    />
                  </div>
                )}

                {selectedAtomId === 'W4' && (
                  <div
                    className={`sim-monochrome-ambient p-6 rounded-xl ${getExamFontClass(e2Font)}`}
                  >
                    <WritingEvaluationSheet
                      taskTitle={TOEFL_INTEGRATED_WRITING_TASK.title}
                      taskLabel={TOEFL_INTEGRATED_WRITING_TASK.taskCode}
                      essayText={TOEFL_INTEGRATED_WRITING_TASK.sampleEssay}
                      elapsedSeconds={842}
                      minWords={150}
                      coverageChecks={TOEFL_INTEGRATED_WRITING_TASK.points.map(
                        (pt) => ({
                          id: pt.id,
                          label: `Addresses ${pt.label} (${pt.lectureRebuttalTitle})`,
                          matched: true,
                        })
                      )}
                      sampleEssay={TOEFL_INTEGRATED_WRITING_TASK.sampleEssay}
                      onRevise={() => {}}
                    />
                  </div>
                )}

                {selectedAtomId === 'V1' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: 'whisper', label: 'Whisper (Word + IPA)' },
                          { id: 'gloss', label: 'Gloss (Inline Meaning)' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setV1Variant(mode.id);
                            recordVariantChoice('V1', mode.label);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                            v1Variant === mode.id
                              ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                              : 'border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-300'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                    <div className="studio-ambient-bg p-10 rounded-xl flex flex-wrap items-center gap-6">
                      {INITIAL_RECALL_WORDS.slice(0, 3).map((word, idx) => (
                        <RecallWordTile
                          key={word.id}
                          card={word}
                          placement="static"
                          variant={v1Variant}
                          isSelected={idx === 1}
                          isStaged={idx === 1}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {selectedAtomId === 'V2' && (
                  <div className="studio-ambient-bg p-10 rounded-xl space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      <SpatialClusterZone
                        placement="static"
                        indexLabel="01"
                        title="Ecological & Urban Systems"
                        count={4}
                        width={280}
                      />
                      <SpatialClusterZone
                        placement="static"
                        indexLabel="02"
                        title="Empirical Reasoning"
                        count={4}
                        width={280}
                      />
                    </div>
                  </div>
                )}

                {selectedAtomId === 'V3' && (
                  <div className="studio-ambient-bg p-8 rounded-xl flex justify-center">
                    <VocabularySpecimenSheet
                      card={{
                        ...INITIAL_RECALL_WORDS[3],
                        status: v3Status,
                      }}
                      groupTitle="Ecological & Urban Systems"
                      isRevealed={v3Revealed}
                      isStaged={v3Staged}
                      onToggleReveal={() => {
                        const next = !v3Revealed;
                        setV3Revealed(next);
                        recordVariantChoice(
                          'V3',
                          next ? 'Meaning Revealed' : 'Optical Veil Masked'
                        );
                      }}
                      onSetStatus={setV3Status}
                      onToggleStage={() => setV3Staged((s) => !s)}
                      onSpeak={() => {}}
                      onClose={() => setV3Revealed((v) => !v)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
