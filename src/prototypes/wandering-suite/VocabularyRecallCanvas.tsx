import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Pin,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  INITIAL_RECALL_WORDS,
  RECALL_GROUPS,
  type RecallGroupId,
  type RecallMasteryStatus,
  type RecallWordCard,
} from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface VocabularyRecallCanvasProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type AgentArrangeMode = 'domain' | 'mastery' | 'urgent';

const STATUS_META: Record<
  RecallMasteryStatus,
  { label: string; badgeClass: string }
> = {
  unrated: {
    label: 'Unrated',
    badgeClass: 'text-stone-500 dark:text-zinc-400',
  },
  known: {
    label: 'Known',
    badgeClass: 'text-emerald-700 dark:text-emerald-300',
  },
  uncertain: {
    label: 'Uncertain',
    badgeClass: 'text-amber-700 dark:text-amber-300',
  },
  practice: {
    label: 'Need Practice',
    badgeClass: 'text-[#B85435] dark:text-[#E89373]',
  },
};

export const VocabularyRecallCanvas: React.FC<VocabularyRecallCanvasProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [words, setWords] = useState<RecallWordCard[]>(INITIAL_RECALL_WORDS);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({
    'w-ubiquitous': true,
    'w-corroborate': true,
  });
  const [expandedId, setExpandedId] = useState<string | null>('w-ubiquitous');
  const [stagedIds, setStagedIds] = useState<string[]>([
    'w-ubiquitous',
    'w-anomalous',
    'w-ephemeral',
  ]);
  const [arrangeMode, setArrangeMode] = useState<AgentArrangeMode>('domain');
  const [globalHideDefinitions, setGlobalHideDefinitions] = useState(false);
  const [agentBanner, setAgentBanner] = useState<string>(
    'Grouped 12 high-yield TOEFL words by rhetorical function. Drag any card freely or click an Agent action to reorganize.'
  );
  const [addedSynthesisWord, setAddedSynthesisWord] = useState(false);

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);

  const counts = useMemo(() => {
    const known = words.filter((w) => w.status === 'known').length;
    const uncertain = words.filter((w) => w.status === 'uncertain').length;
    const practice = words.filter((w) => w.status === 'practice').length;
    return { known, uncertain, practice, total: words.length };
  }, [words]);

  const speakWord = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setWordStatus = (id: string, status: RecallMasteryStatus) => {
    setWords((prev) =>
      prev.map((w) => (w.id === id ? { ...w, status } : w))
    );
    if (status === 'practice' || status === 'uncertain') {
      setStagedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  const toggleStage = (id: string) => {
    setStagedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyAgentArrangement = (mode: AgentArrangeMode) => {
    setArrangeMode(mode);
    if (mode === 'domain') {
      setWords((prev) =>
        prev.map((w) => {
          const initial = INITIAL_RECALL_WORDS.find((orig) => orig.id === w.id);
          return initial ? { ...w, x: initial.x, y: initial.y } : w;
        })
      );
      setAgentBanner(
        'Agent arranged cards into three semantic zones: Ecological Systems, Empirical Reasoning, and Argumentative Nuance.'
      );
      return;
    }

    if (mode === 'mastery') {
      const colX: Record<RecallMasteryStatus, number> = {
        practice: 62,
        uncertain: 482,
        known: 902,
        unrated: 902,
      };
      const rowCounters: Record<string, number> = {};
      setWords((prev) =>
        prev.map((w) => {
          const idx = rowCounters[w.status] ?? 0;
          rowCounters[w.status] = idx + 1;
          return {
            ...w,
            x: colX[w.status] + (idx % 2) * 186,
            y: 118 + Math.floor(idx / 2) * 150,
          };
        })
      );
      setAgentBanner(
        'Agent regrouped cards by self-assessment: Need Practice (left), Uncertain (center), Known (right).'
      );
      return;
    }

    if (mode === 'urgent') {
      const urgent = words.filter(
        (w) => w.status === 'practice' || w.status === 'uncertain'
      );
      const known = words.filter(
        (w) => w.status !== 'practice' && w.status !== 'uncertain'
      );
      let uIdx = 0;
      let kIdx = 0;
      setWords((prev) =>
        prev.map((w) => {
          const isUrgent = urgent.some((u) => u.id === w.id);
          if (isUrgent) {
            const col = uIdx % 3;
            const row = Math.floor(uIdx / 3);
            uIdx += 1;
            return { ...w, x: 64 + col * 244, y: 112 + row * 158 };
          }
          const col = kIdx % 2;
          const row = Math.floor(kIdx / 2);
          kIdx += 1;
          return { ...w, x: 856 + col * 204, y: 118 + row * 144 };
        })
      );
      setGlobalHideDefinitions(true);
      setRevealedIds({});
      setAgentBanner(
        `Agent surfaced ${urgent.length} uncertain/practice cards into the active recall cluster and masked definitions for blind testing.`
      );
    }
  };

  const handleAgentAddBridgeWord = () => {
    if (addedSynthesisWord) return;
    const newWord: RecallWordCard = {
      id: 'w-attenuate',
      word: 'attenuate',
      phonetic: '/əˈten.ju.eɪt/',
      partOfSpeech: 'verb',
      definition: 'To weaken or reduce the force, effect, or value of something.',
      example: 'Stepped wind corridors attenuate nocturnal heat accumulation across downtown blocks.',
      collocations: ['attenuate thermal spikes', 'attenuation factor'],
      agentNote: 'Added by Agent as a causal pair alongside “mitigate” from Reading P04.',
      relatedWords: ['mitigate', 'diminish', 'dampen'],
      group: 'ecology' as RecallGroupId,
      status: 'practice',
      x: 248,
      y: 344,
    };
    setWords((prev) => [...prev, newWord]);
    setStagedIds((prev) => [...prev, newWord.id]);
    setRevealedIds((prev) => ({ ...prev, [newWord.id]: true }));
    setExpandedId(newWord.id);
    setAddedSynthesisWord(true);
    setAgentBanner(
      'Agent generated “attenuate” from your Urban Heat Islands passage and placed it beside “mitigate”.'
    );
  };

  const handlePointerDownCard = (
    e: React.PointerEvent<HTMLDivElement>,
    card: RecallWordCard
  ) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: card.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
      moved: false,
    };
  };

  const handlePointerMoveCard = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
    setWords((prev) =>
      prev.map((w) =>
        w.id === drag.id
          ? {
              ...w,
              x: Math.max(20, Math.min(1140, drag.origX + dx)),
              y: Math.max(30, Math.min(470, drag.origY + dy)),
            }
          : w
      )
    );
  };

  const handlePointerUpCard = (cardId: string) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && !drag.moved) {
      setExpandedId((prev) => (prev === cardId ? null : cardId));
    }
  };

  const stagedWords = words.filter((w) => stagedIds.includes(w.id));

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="recall"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Compact Scene Action & Agent Control Strip */}
      <div className="px-4 sm:px-6 py-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/70 dark:bg-[#0E0E13]/75 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE]">
              Vocabulary Recall Canvas
            </h1>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              {agentBanner}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Progress readout */}
          <div className="hidden lg:flex items-center gap-3 pr-3 mr-1 border-r border-stone-900/10 dark:border-white/[0.1] text-xs font-mono-tabular">
            <span className="text-emerald-700 dark:text-emerald-300">
              {counts.known} Known
            </span>
            <span className="text-amber-700 dark:text-amber-300">
              {counts.uncertain} Uncertain
            </span>
            <span className="text-[#B85435] dark:text-[#E89373]">
              {counts.practice} Practice
            </span>
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-stone-900/5 dark:bg-white/[0.05] border border-stone-900/8 dark:border-white/[0.08]"
            role="group"
            aria-label="Agent layout presets"
          >
            {(
              [
                { id: 'domain', label: 'Semantic Groups' },
                { id: 'mastery', label: 'By Mastery' },
                { id: 'urgent', label: 'Blind Urgent Drill' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyAgentArrangement(preset.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  arrangeMode === preset.id
                    ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !globalHideDefinitions;
              setGlobalHideDefinitions(next);
              if (next) {
                setRevealedIds({});
              } else {
                const all: Record<string, boolean> = {};
                words.forEach((w) => {
                  all[w.id] = true;
                });
                setRevealedIds(all);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {globalHideDefinitions ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Reveal All</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Mask Definitions</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleAgentAddBridgeWord}
            disabled={addedSynthesisWord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B85435] dark:bg-[#D97757] text-white text-xs font-medium hover:opacity-90 disabled:opacity-45 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{addedSynthesisWord ? 'Bridge Word Added' : 'Agent: Add Passage Word'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWords(INITIAL_RECALL_WORDS);
              setAddedSynthesisWord(false);
              setArrangeMode('domain');
              setGlobalHideDefinitions(false);
              setAgentBanner('Canvas reset to original semantic layout.');
            }}
            title="Reset spatial positions"
            className="p-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Freeform Spatial Canvas */}
      <div
        ref={canvasScrollRef}
        className="relative flex-1 overflow-auto"
      >
        <div className="relative min-w-[1320px] min-h-[630px] w-full h-full p-4">
          {/* Spatial Group Zones (Visible in domain mode, subtle labels in mastery mode) */}
          {arrangeMode === 'domain' &&
            RECALL_GROUPS.map((group) => (
              <div
                key={group.id}
                style={{
                  left: group.x,
                  top: group.y,
                  width: group.w,
                  height: group.h,
                  backgroundColor: group.tint,
                }}
                className="absolute rounded-2xl border border-stone-900/8 dark:border-white/[0.08] p-4 pointer-events-none"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-stone-900 dark:text-zinc-100">
                    {group.title}
                  </h2>
                  <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                    {words.filter((w) => w.group === group.id).length} cards
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5">
                  {group.subtitle}
                </p>
              </div>
            ))}

          {arrangeMode === 'mastery' && (
            <>
              {[
                { label: 'Need Practice', x: 62, tone: 'text-[#B85435] dark:text-[#E89373]' },
                { label: 'Uncertain', x: 482, tone: 'text-amber-700 dark:text-amber-300' },
                { label: 'Known', x: 902, tone: 'text-emerald-700 dark:text-emerald-300' },
              ].map((col) => (
                <div
                  key={col.label}
                  style={{ left: col.x, top: 44, width: 378, height: 520 }}
                  className="absolute rounded-2xl border border-dashed border-stone-900/12 dark:border-white/[0.1] p-4 pointer-events-none"
                >
                  <div className={`text-xs font-semibold ${col.tone}`}>
                    {col.label}
                  </div>
                </div>
              ))}
            </>
          )}

          {arrangeMode === 'urgent' && (
            <div
              style={{ left: 48, top: 44, width: 760, height: 520 }}
              className="absolute rounded-2xl border border-[#B85435]/25 dark:border-[#E28564]/25 bg-[#B85435]/[0.04] dark:bg-[#E28564]/[0.04] p-4 pointer-events-none"
            >
              <div className="text-xs font-semibold text-[#B85435] dark:text-[#E89373]">
                Active Blind Recall Cluster · Click any card to reveal meaning
              </div>
            </div>
          )}

          {/* Draggable Vocabulary Cards */}
          {words.map((card) => {
            const isRevealed = Boolean(revealedIds[card.id]);
            const isExpanded = expandedId === card.id;
            const isStaged = stagedIds.includes(card.id);
            const statusInfo = STATUS_META[card.status];

            return (
              <div
                key={card.id}
                onPointerDown={(e) => handlePointerDownCard(e, card)}
                onPointerMove={handlePointerMoveCard}
                onPointerUp={() => handlePointerUpCard(card.id)}
                style={{
                  left: card.x,
                  top: card.y,
                  width: isExpanded ? 310 : 178,
                  zIndex: isExpanded ? 25 : 10,
                }}
                className={`absolute rounded-xl border transition-[width,box-shadow] duration-200 select-none cursor-grab active:cursor-grabbing ${
                  isExpanded
                    ? 'bg-[#FAF8F4] dark:bg-[#14141A] border-stone-900/22 dark:border-white/22 shadow-2xl'
                    : 'bg-[#FAF8F4]/95 dark:bg-[#121217]/95 border-stone-900/12 dark:border-white/[0.1] shadow-sm hover:border-stone-900/24 dark:hover:border-white/24'
                } p-3`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-base font-semibold text-stone-900 dark:text-[#F3F2EE] leading-tight">
                      {card.word}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400 mt-0.5">
                      {card.phonetic} · {card.partOfSpeech}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakWord(card.word)}
                      title="Pronounce word"
                      className="p-1 rounded hover:bg-stone-900/8 dark:hover:bg-white/[0.08] text-stone-500 dark:text-zinc-400 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStage(card.id)}
                      title={isStaged ? 'Remove from Review Tray' : 'Pin to Review Tray'}
                      className={`p-1 rounded hover:bg-stone-900/8 dark:hover:bg-white/[0.08] cursor-pointer ${
                        isStaged
                          ? 'text-[#B85435] dark:text-[#E28564]'
                          : 'text-stone-400 dark:text-zinc-500'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Meaning reveal / mask toggle */}
                <div className="mt-2.5">
                  {isRevealed ? (
                    <div className="space-y-1.5">
                      <p className="text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
                        {card.definition}
                      </p>
                      {isExpanded && (
                        <div className="pt-2 mt-2 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2">
                          <p className="text-xs italic text-stone-600 dark:text-zinc-300 leading-relaxed">
                            “{card.example}”
                          </p>
                          <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                            <span className="font-medium text-stone-700 dark:text-zinc-200">
                              Collocations:
                            </span>{' '}
                            {card.collocations.join(' · ')}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                            <span className="font-medium text-stone-700 dark:text-zinc-200">
                              Related:
                            </span>{' '}
                            {card.relatedWords.join(', ')}
                          </div>
                          <div className="rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.04] px-2.5 py-2 text-[11px] text-stone-600 dark:text-zinc-300">
                            {card.agentNote}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleReveal(card.id)}
                      className="w-full py-2 px-2.5 rounded-lg border border-dashed border-stone-900/15 dark:border-white/[0.14] text-[11px] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:border-stone-900/30 dark:hover:border-white/30 transition-colors text-center cursor-pointer"
                    >
                      Tap to reveal meaning
                    </button>
                  )}
                </div>

                {/* Footer self-assessment controls */}
                <div className="mt-2.5 pt-2 border-t border-stone-900/8 dark:border-white/[0.07] flex items-center justify-between gap-1">
                  <span className={`text-[10.5px] font-medium ${statusInfo.badgeClass}`}>
                    {statusInfo.label}
                  </span>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setWordStatus(card.id, 'known')}
                      title="Mark Known"
                      className={`p-1 rounded text-[10px] cursor-pointer ${
                        card.status === 'known'
                          ? 'bg-emerald-600 text-white'
                          : 'text-stone-500 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWordStatus(card.id, 'uncertain')}
                      title="Mark Uncertain"
                      className={`p-1 rounded text-[10px] cursor-pointer ${
                        card.status === 'uncertain'
                          ? 'bg-amber-600 text-white'
                          : 'text-stone-500 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <HelpCircle className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWordStatus(card.id, 'practice')}
                      title="Mark Need Practice"
                      className={`p-1 rounded text-[10px] cursor-pointer ${
                        card.status === 'practice'
                          ? 'bg-[#B85435] text-white'
                          : 'text-stone-500 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <Plus className="w-3 h-3 rotate-45" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReveal(card.id)}
                      title={isRevealed ? 'Hide meaning' : 'Show meaning'}
                      className="p-1 rounded text-stone-500 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08] cursor-pointer"
                    >
                      {isRevealed ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Collection & Organization Staging Tray */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/92 dark:bg-[#0D0D11]/94 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 overflow-x-auto py-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-zinc-300 whitespace-nowrap shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
            <span>Focus Collection ({stagedWords.length})</span>
          </div>

          {stagedWords.length === 0 ? (
            <span className="text-xs text-stone-500 dark:text-zinc-500">
              Pin any uncertain card to assemble a speaking or reading sprint list.
            </span>
          ) : (
            <div className="flex items-center gap-1.5">
              {stagedWords.map((sw) => (
                <div
                  key={sw.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-900/[0.06] dark:bg-white/[0.06] border border-stone-900/10 dark:border-white/[0.1] text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedId(sw.id);
                      setRevealedIds((prev) => ({ ...prev, [sw.id]: true }));
                    }}
                    className="font-medium text-stone-900 dark:text-zinc-100 hover:underline cursor-pointer"
                  >
                    {sw.word}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStage(sw.id)}
                    aria-label={`Remove ${sw.word} from collection`}
                    className="text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/wandering/production')}
          className="px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          Use in Speaking Studio →
        </button>
      </div>
    </div>
  );
};
