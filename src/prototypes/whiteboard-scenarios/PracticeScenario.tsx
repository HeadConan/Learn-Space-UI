import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Focus,
  LayoutGrid,
  NotebookPen,
  RotateCcw,
} from 'lucide-react';
import {
  WhiteboardNodeCard,
  WhiteboardShell,
} from './components/WhiteboardShell';
import { StructuredMathField } from '../calculus-suite/components/StructuredMathEditor';
import { KaTeXNode } from '../calculus-suite/components/MathRender';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from '../calculus-suite/components/InteractiveMathGraph';
import { areExpressionsEquivalent } from '../calculus-suite/mathEngine';
import {
  PRACTICE_BOARD_TASKS,
  type BoardConnector,
  type BoardNodeFrame,
} from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface PracticeScenarioProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const FOCUSED_FRAMES: Record<string, BoardNodeFrame> = {
  'node-trail': { id: 'node-trail', x: 24, y: 92, width: 245 },
  'node-ref-sheet': { id: 'node-ref-sheet', x: 24, y: 345, width: 245 },
  'node-task-prompt': { id: 'node-task-prompt', x: 305, y: 92, width: 525 },
  'node-answer-box': { id: 'node-answer-box', x: 305, y: 272, width: 525 },
  'node-verify-aux': { id: 'node-verify-aux', x: 865, y: 92, width: 335 },
  'node-feedback': { id: 'node-feedback', x: 865, y: 395, width: 335 },
  'node-summary': { id: 'node-summary', x: 305, y: 555, width: 525 },
};

const FREEFORM_FRAMES: Record<string, BoardNodeFrame> = {
  'node-trail': { id: 'node-trail', x: 36, y: 105, width: 255 },
  'node-ref-sheet': { id: 'node-ref-sheet', x: 48, y: 405, width: 250 },
  'node-task-prompt': { id: 'node-task-prompt', x: 335, y: 90, width: 485 },
  'node-answer-box': { id: 'node-answer-box', x: 645, y: 255, width: 505 },
  'node-verify-aux': { id: 'node-verify-aux', x: 330, y: 390, width: 340 },
  'node-feedback': { id: 'node-feedback', x: 860, y: 92, width: 325 },
  'node-summary': { id: 'node-summary', x: 645, y: 550, width: 505 },
};

export const PracticeScenario: React.FC<PracticeScenarioProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [focusCorridor, setFocusCorridor] = useState(true);
  const [frames, setFrames] = useState<Record<string, BoardNodeFrame>>(FOCUSED_FRAMES);
  const [selectedId, setSelectedId] = useState<string>('node-answer-box');
  const [taskIdx, setTaskIdx] = useState(0);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [choiceMap, setChoiceMap] = useState<Record<string, string>>({});
  const [scratchMap, setScratchMap] = useState<Record<string, string>>({});
  const [attemptsMap, setAttemptsMap] = useState<Record<string, number>>({});
  const [results, setResults] = useState<Record<string, 'correct' | 'incorrect' | null>>({});
  const [hintOpenMap, setHintOpenMap] = useState<Record<string, boolean>>({});
  const [x0, setX0] = useState(-1);
  const [viewport, setViewport] = useState<GraphViewportState>({
    centerX: 0,
    centerY: 0,
    pixelsPerUnit: 44,
  });

  const task = PRACTICE_BOARD_TASKS[taskIdx] || PRACTICE_BOARD_TASKS[0];
  const currentResult = results[task.id] ?? null;
  const currentHintOpen = Boolean(hintOpenMap[task.id]);

  // Keep tangent probe aligned when jumping between slope-point problems
  useEffect(() => {
    if (task.kind === 'slope-point' && typeof task.targetPointX === 'number') {
      setX0(task.id === 'wb-p4' ? 0.6 : task.targetPointX);
    }
  }, [task.id, task.kind, task.targetPointX]);

  const moveCard = (id: string, x: number, y: number) => {
    setFrames((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }));
  };

  const handleSubmit = () => {
    if (task.kind === 'spot-flaw') {
      const picked = choiceMap[task.id];
      if (!picked) return;
      setAttemptsMap((prev) => ({ ...prev, [task.id]: (prev[task.id] || 0) + 1 }));
      setResults((prev) => ({
        ...prev,
        [task.id]: picked === task.correctChoiceId ? 'correct' : 'incorrect',
      }));
      return;
    }
    const raw = (answers[task.id] || '').trim();
    if (!raw || !task.expectedExpr) return;
    setAttemptsMap((prev) => ({ ...prev, [task.id]: (prev[task.id] || 0) + 1 }));
    const isOk = areExpressionsEquivalent(raw, task.expectedExpr).equivalent;
    setResults((prev) => ({
      ...prev,
      [task.id]: isOk ? 'correct' : 'incorrect',
    }));
  };

  const handleAdvanceNext = () => {
    if (taskIdx < PRACTICE_BOARD_TASKS.length - 1) {
      setTaskIdx((i) => i + 1);
      setSelectedId('node-answer-box');
    }
  };

  const handleRestartSet = () => {
    setAnswers({});
    setChoiceMap({});
    setScratchMap({});
    setAttemptsMap({});
    setResults({});
    setHintOpenMap({});
    setTaskIdx(0);
    setSelectedId('node-answer-box');
  };

  const solvedTasks = PRACTICE_BOARD_TASKS.filter((t) => results[t.id] === 'correct');
  const solvedCount = solvedTasks.length;
  const allSolved = solvedCount === PRACTICE_BOARD_TASKS.length;
  const firstTryCount = solvedTasks.filter((t) => (attemptsMap[t.id] || 1) === 1).length;

  const visibleFrames = useMemo(() => {
    const out: Record<string, BoardNodeFrame> = {
      'node-trail': frames['node-trail'],
      'node-ref-sheet': frames['node-ref-sheet'],
      'node-task-prompt': frames['node-task-prompt'],
      'node-answer-box': frames['node-answer-box'],
      'node-verify-aux': frames['node-verify-aux'],
    };
    if (currentResult || currentHintOpen) {
      out['node-feedback'] = frames['node-feedback'];
    }
    if (allSolved) {
      out['node-summary'] = frames['node-summary'];
    }
    return out;
  }, [frames, currentResult, currentHintOpen, allSolved]);

  const connectors: BoardConnector[] = useMemo(() => {
    const list: BoardConnector[] = [
      {
        id: 'p-prompt-answer',
        from: 'node-task-prompt',
        to: 'node-answer-box',
        label: 'solve',
        tone:
          currentResult === 'correct'
            ? 'emerald'
            : currentResult === 'incorrect'
              ? 'crimson'
              : 'neutral',
      },
      {
        id: 'p-answer-aux',
        from: 'node-answer-box',
        to: 'node-verify-aux',
        label: task.kind === 'slope-point' ? 'tangent check' : 'scratchpad',
        tone: 'cobalt',
        dashed: true,
      },
    ];
    if (currentResult || currentHintOpen) {
      list.push({
        id: 'p-answer-feedback',
        from: 'node-answer-box',
        to: 'node-feedback',
        label: currentResult === 'correct' ? 'verified' : 'hint',
        tone: currentResult === 'correct' ? 'emerald' : 'terracotta',
      });
    }
    if (allSolved) {
      list.push({
        id: 'p-answer-summary',
        from: 'node-answer-box',
        to: 'node-summary',
        label: 'completed',
        tone: 'emerald',
      });
    }
    return list;
  }, [currentResult, currentHintOpen, allSolved, task.kind]);

  const toggleAlignment = () => {
    const next = !focusCorridor;
    setFocusCorridor(next);
    setFrames(next ? FOCUSED_FRAMES : FREEFORM_FRAMES);
  };

  const canvasToolbar = (
    <div className="liquid-glass-surface rounded-2xl p-1 flex items-center gap-1 text-xs">
      {PRACTICE_BOARD_TASKS.map((t, i) => {
        const st = results[t.id];
        const active = taskIdx === i;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTaskIdx(i)}
            className={`px-2.5 py-1 rounded-xl font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              active
                ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                : 'text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white'
            }`}
          >
            <span className="font-mono-tabular">{t.code}</span>
            {st === 'correct' && (
              <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <WhiteboardShell
      scenarioId="practice"
      fontClassName="sim-font-anthropic-serif"
      onNavigate={onNavigate}
      theme={theme}
      onToggleTheme={onToggleTheme}
      frames={visibleFrames}
      connectors={connectors}
      onResetLayout={() => {
        setFocusCorridor(true);
        setFrames(FOCUSED_FRAMES);
      }}
      layoutModeLabel={focusCorridor ? 'Scatter Freeform' : 'Snap Focus Corridor'}
      onToggleLayoutMode={toggleAlignment}
      agentStatusLine={`Quiet Proctor · ${solvedCount}/${PRACTICE_BOARD_TASKS.length} Completed`}
      agentMessage={
        allSolved
          ? `All ${PRACTICE_BOARD_TASKS.length} problems solved (${firstTryCount} on your first attempt). Ready to inspect patterns on the Review board or run another round.`
          : currentResult === 'correct'
            ? `Problem ${task.code} verified cleanly. Continue straight to Problem ${PRACTICE_BOARD_TASKS[taskIdx + 1]?.code || ''} whenever you're ready.`
            : currentResult === 'incorrect'
              ? `Pause and inspect the pinned coaching slip—one small adjustment will align this step.`
              : `Working on Problem ${task.code} of ${PRACTICE_BOARD_TASKS.length}. I will stay quiet until you submit or ask for a hint.`
      }
      agentActions={[
        {
          id: 'act-hint',
          label: currentHintOpen ? 'Hide Hint Slip' : 'Request Hint Slip',
          onClick: () =>
            setHintOpenMap((prev) => ({ ...prev, [task.id]: !prev[task.id] })),
          active: currentHintOpen,
        },
        {
          id: 'act-focus-toggle',
          label: focusCorridor ? 'Un-dim Periphery' : 'Focus Corridor',
          onClick: toggleAlignment,
          active: focusCorridor,
        },
      ]}
      canvasToolbar={canvasToolbar}
    >
      {({ zoom }) => (
        <>
          {/* Left Peripheral Trail: Sequential Progress Slip */}
          <WhiteboardNodeCard
            id="node-trail"
            frame={frames['node-trail']}
            surface="paper"
            tone="neutral"
            label="Problem Sequence Trail"
            dimmed={focusCorridor && !allSolved}
            metaRight={
              <span className="font-mono-tabular text-[11px] text-stone-500">
                {solvedCount}/{PRACTICE_BOARD_TASKS.length}
              </span>
            }
            selected={selectedId === 'node-trail'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="space-y-1.5">
              {PRACTICE_BOARD_TASKS.map((t, idx) => {
                const st = results[t.id];
                const isCurr = idx === taskIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTaskIdx(idx)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isCurr
                        ? 'bg-stone-900/7 dark:bg-white/[0.08] text-stone-950 dark:text-white font-medium'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono-tabular mr-1.5 opacity-70">{t.code}</span>
                      {t.title}
                    </span>
                    {st === 'correct' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : st === 'incorrect' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                    ) : (
                      <span className="text-[10.5px] font-mono-tabular opacity-55 shrink-0">
                        {isCurr ? 'Active' : 'Next'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </WhiteboardNodeCard>

          {/* Left Peripheral Reference Sheet */}
          <WhiteboardNodeCard
            id="node-ref-sheet"
            frame={frames['node-ref-sheet']}
            surface="paper"
            tone="neutral"
            label="Reference Sheet (Periphery)"
            dimmed={focusCorridor}
            selected={selectedId === 'node-ref-sheet'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="space-y-2 text-xs text-stone-600 dark:text-zinc-400">
              <div className="font-medium text-stone-900 dark:text-zinc-200 flex items-center gap-1.5">
                {focusCorridor ? (
                  <Focus className="w-3.5 h-3.5" />
                ) : (
                  <LayoutGrid className="w-3.5 h-3.5" />
                )}
                <span>Differentiation Rules</span>
              </div>
              <div className="rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] p-2.5 text-stone-900 dark:text-zinc-100">
                <KaTeXNode tex={'\\frac{d}{dx}(x^n) = n x^{n-1}'} />
              </div>
              <div className="rounded-lg bg-stone-900/[0.03] dark:bg-white/[0.04] p-2.5 text-stone-900 dark:text-zinc-100">
                <KaTeXNode tex={'\\frac{d}{dx}(c) = 0, \\quad \\frac{d}{dx}(ax) = a'} />
              </div>
            </div>
          </WhiteboardNodeCard>

          {/* Center Focus Corridor: Active Problem Prompt */}
          <WhiteboardNodeCard
            id="node-task-prompt"
            frame={frames['node-task-prompt']}
            surface="paper"
            tone="terracotta"
            label={`Problem ${task.code} of 0${PRACTICE_BOARD_TASKS.length} · ${task.title}`}
            metaRight={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={taskIdx === 0}
                  onClick={() => setTaskIdx((i) => Math.max(0, i - 1))}
                  aria-label="Previous problem"
                  className="p-1 rounded hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={taskIdx === PRACTICE_BOARD_TASKS.length - 1}
                  onClick={() =>
                    setTaskIdx((i) => Math.min(PRACTICE_BOARD_TASKS.length - 1, i + 1))
                  }
                  aria-label="Next problem"
                  className="p-1 rounded hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            }
            selected={selectedId === 'node-task-prompt'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            <div className="rounded-xl bg-stone-900/[0.03] dark:bg-white/[0.04] px-4 py-3.5 text-lg text-stone-950 dark:text-white overflow-x-auto">
              <KaTeXNode tex={task.promptTex} />
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-stone-600 dark:text-zinc-300">
              {task.instructions}
            </p>
          </WhiteboardNodeCard>

          {/* Center Focus Corridor: Interactive Response Card */}
          <WhiteboardNodeCard
            id="node-answer-box"
            frame={frames['node-answer-box']}
            surface="liquid-glass"
            tone={
              currentResult === 'correct'
                ? 'emerald'
                : currentResult === 'incorrect'
                  ? 'crimson'
                  : 'neutral'
            }
            label="Your Solution"
            metaRight={
              currentResult === 'correct' ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              ) : null
            }
            selected={selectedId === 'node-answer-box'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            {task.kind === 'spot-flaw' && task.choices ? (
              <div className="space-y-2">
                {task.choices.map((ch) => {
                  const picked = choiceMap[task.id] === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setChoiceMap((prev) => ({ ...prev, [task.id]: ch.id }));
                        setResults((prev) => ({ ...prev, [task.id]: null }));
                      }}
                      className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                        picked
                          ? 'border-[#B85435] dark:border-[#E28564] bg-[#B85435]/[0.08] dark:bg-[#E28564]/[0.12]'
                          : 'border-stone-900/10 dark:border-white/[0.1] hover:border-stone-900/25 dark:hover:border-white/25'
                      }`}
                    >
                      <div className="text-[13px] font-medium text-stone-900 dark:text-zinc-100">
                        {ch.label}
                      </div>
                      <div className="mt-1 text-xs text-stone-600 dark:text-zinc-400">
                        <KaTeXNode tex={ch.tex} />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (currentResult === 'correct' && taskIdx < PRACTICE_BOARD_TASKS.length - 1) {
                      handleAdvanceNext();
                    } else {
                      handleSubmit();
                    }
                  }
                }}
              >
                <StructuredMathField
                  value={answers[task.id] || ''}
                  onChange={(val) => {
                    setAnswers((prev) => ({ ...prev, [task.id]: val }));
                    setResults((prev) => ({ ...prev, [task.id]: null }));
                  }}
                  placeholder={
                    task.graphPlaceholder
                      ? `Type expression (e.g. ${task.graphPlaceholder})`
                      : 'Enter mathematical expression'
                  }
                  compact={true}
                />
              </div>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  Check Answer
                </button>

                {currentResult === 'correct' &&
                  taskIdx < PRACTICE_BOARD_TASKS.length - 1 && (
                    <button
                      type="button"
                      onClick={handleAdvanceNext}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-92 cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        Next Problem ({PRACTICE_BOARD_TASKS[taskIdx + 1]?.code})
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
              </div>

              {taskIdx < PRACTICE_BOARD_TASKS.length - 1 && currentResult !== 'correct' && (
                <button
                  type="button"
                  onClick={handleAdvanceNext}
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
                >
                  <span>Skip for Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </WhiteboardNodeCard>

          {/* Right Auxiliary: Live Tangent Graph OR Per-Problem Scratchpad */}
          <WhiteboardNodeCard
            id="node-verify-aux"
            frame={frames['node-verify-aux']}
            surface="paper"
            tone="cobalt"
            label={
              task.kind === 'slope-point' && task.graphFn
                ? 'Geometric Tangent Probe'
                : `Scratchpad · Problem ${task.code}`
            }
            metaRight={
              task.kind !== 'slope-point' ? (
                <NotebookPen className="w-3.5 h-3.5 text-stone-400" />
              ) : null
            }
            selected={selectedId === 'node-verify-aux'}
            onSelect={setSelectedId}
            onMove={moveCard}
            zoom={zoom}
          >
            {task.kind === 'slope-point' && task.graphFn && task.graphDf ? (
              <div className="space-y-2">
                <InteractiveMathGraph
                  fn={task.graphFn}
                  df={task.graphDf}
                  x0={x0}
                  onChangeX0={setX0}
                  showSecant={false}
                  showTangent={true}
                  viewport={viewport}
                  onChangeViewport={setViewport}
                  height={205}
                  compact={true}
                />
                <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-300">
                  <span>x₀ = {x0.toFixed(2)}</span>
                  <span className="text-[#B85435] dark:text-[#E28564]">
                    f′(x₀) = {task.graphDf(x0).toFixed(2)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <textarea
                  value={scratchMap[task.id] || ''}
                  onChange={(e) =>
                    setScratchMap((prev) => ({ ...prev, [task.id]: e.target.value }))
                  }
                  rows={5}
                  placeholder="Work out intermediate steps here before locking your final answer..."
                  aria-label={`Scratchpad for problem ${task.code}`}
                  className="w-full rounded-xl bg-stone-900/[0.03] dark:bg-white/[0.04] p-3 text-[13px] leading-relaxed text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-600 focus:outline-none resize-none"
                />
                <p className="text-[11.5px] leading-relaxed text-stone-500 dark:text-zinc-400">
                  Algebraically equivalent forms (like <KaTeXNode tex={'-4 + 6x'} />) verify automatically.
                </p>
              </div>
            )}
          </WhiteboardNodeCard>

          {/* Conditional Feedback / Hint Slip */}
          {(currentResult || currentHintOpen) && (
            <WhiteboardNodeCard
              id="node-feedback"
              frame={frames['node-feedback']}
              surface="sticky"
              tone={
                currentResult === 'correct'
                  ? 'emerald'
                  : currentResult === 'incorrect'
                    ? 'crimson'
                    : 'terracotta'
              }
              label={
                currentResult === 'correct'
                  ? `Problem ${task.code} Verified`
                  : currentResult === 'incorrect'
                    ? 'Diagnostic Hint'
                    : 'Hint Slip'
              }
              metaRight={
                currentResult === 'correct' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : currentResult === 'incorrect' ? (
                  <AlertCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                )
              }
              selected={selectedId === 'node-feedback'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <p className="text-[13px] leading-relaxed text-stone-800 dark:text-zinc-200">
                {currentResult === 'correct'
                  ? task.kind === 'spot-flaw'
                    ? task.choices?.find((c) => c.id === task.correctChoiceId)?.explanation
                    : 'Confirmed algebraically across multiple evaluation points.'
                  : task.hint}
              </p>
            </WhiteboardNodeCard>
          )}

          {/* Session Summary Card upon finishing all 5 problems */}
          {allSolved && (
            <WhiteboardNodeCard
              id="node-summary"
              frame={frames['node-summary']}
              surface="paper"
              tone="emerald"
              label="Practice Set Complete"
              metaRight={
                <span className="font-mono-tabular text-[11px] text-emerald-700 dark:text-emerald-300">
                  5 / 5 Verified
                </span>
              }
              selected={selectedId === 'node-summary'}
              onSelect={setSelectedId}
              onMove={moveCard}
              zoom={zoom}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-stone-900 dark:text-[#F3F2EE]">
                    Completed all 5 sequential problems
                  </h3>
                  <p className="text-[13px] text-stone-600 dark:text-zinc-300">
                    Solved {firstTryCount} on your first try. Move to Reflection & Review to inspect any slips or restart for fluency.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRestartSet}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-900/12 dark:border-white/[0.14] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Practice Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/whiteboard/review')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Review Board</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </WhiteboardNodeCard>
          )}
        </>
      )}
    </WhiteboardShell>
  );
};
