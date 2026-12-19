import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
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
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../components/onboarding/LeftRail';
import {
  RecallWordTile,
  SpatialClusterZone,
  VocabularySpecimenSheet,
} from './atoms/VocabularyAtoms';

interface VocabularyRecallCanvasProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type AgentArrangeMode = 'domain' | 'mastery' | 'urgent';

const ZONE_COLUMN_X: Record<RecallGroupId, number> = {
  ecology: 48,
  evidence: 436,
  nuance: 824,
};

function buildDomainPositions(source: RecallWordCard[]): RecallWordCard[] {
  const counters: Record<RecallGroupId, number> = {
    ecology: 0,
    evidence: 0,
    nuance: 0,
  };
  return source.map((w) => {
    const idx = counters[w.group];
    counters[w.group] += 1;
    const colOffset = idx % 2 === 1 ? 116 : 0;
    return {
      ...w,
      x: ZONE_COLUMN_X[w.group] + colOffset,
      y: 108 + idx * 102,
    };
  });
}

export const VocabularyRecallCanvas: React.FC<VocabularyRecallCanvasProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [words, setWords] = useState<RecallWordCard[]>(() =>
    buildDomainPositions(INITIAL_RECALL_WORDS)
  );
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [stagedIds, setStagedIds] = useState<string[]>([
    'w-ubiquitous',
    'w-anomalous',
    'w-ephemeral',
  ]);
  const [arrangeMode, setArrangeMode] = useState<AgentArrangeMode>('domain');
  const [globalRevealed, setGlobalRevealed] = useState(false);
  const [addedBridgeWord, setAddedBridgeWord] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [whisperNotice, setWhisperNotice] = useState<string | null>(null);

  const dockJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.2,
    pressSquish: 0.024,
    tremorStrength: 0.018,
    applyTransform: true,
  });

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const knownCount = useMemo(
    () => words.filter((w) => w.status === 'known').length,
    [words]
  );

  const focusedCard = useMemo(
    () => words.find((w) => w.id === focusedId) ?? null,
    [words, focusedId]
  );

  const stagedWords = useMemo(
    () => words.filter((w) => stagedIds.includes(w.id)),
    [words, stagedIds]
  );

  // Fade out transient agent whispers cleanly
  useEffect(() => {
    if (!whisperNotice) return;
    const t = window.setTimeout(() => setWhisperNotice(null), 3600);
    return () => window.clearTimeout(t);
  }, [whisperNotice]);

  const speakWord = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore synthesis errors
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

  // Keyboard ergonomics when Specimen Sheet is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (trayOpen) setTrayOpen(false);
        else if (focusedId) setFocusedId(null);
        return;
      }

      if (!focusedId) return;

      if (e.key === ' ') {
        e.preventDefault();
        toggleReveal(focusedId);
      } else if (e.key === '1') {
        setWordStatus(focusedId, 'known');
      } else if (e.key === '2') {
        setWordStatus(focusedId, 'uncertain');
      } else if (e.key === '3') {
        setWordStatus(focusedId, 'practice');
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = words.findIndex((w) => w.id === focusedId);
        if (idx === -1) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % words.length
            : (idx - 1 + words.length) % words.length;
        setFocusedId(words[nextIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedId, trayOpen, words]);

  const applyAgentArrangement = (mode: AgentArrangeMode) => {
    setArrangeMode(mode);
    dockJelly.triggerPulse(0.65);

    if (mode === 'domain') {
      setWords((prev) => buildDomainPositions(prev));
      setWhisperNotice('Grouped into three semantic zones');
      return;
    }

    if (mode === 'mastery') {
      const colX: Record<RecallMasteryStatus, number> = {
        practice: 48,
        uncertain: 436,
        known: 824,
        unrated: 824,
      };
      const rowCounters: Record<string, number> = {};
      setWords((prev) =>
        prev.map((w) => {
          const idx = rowCounters[w.status] ?? 0;
          rowCounters[w.status] = idx + 1;
          return {
            ...w,
            x: colX[w.status] + (idx % 2 === 1 ? 116 : 0),
            y: 108 + idx * 94,
          };
        })
      );
      setWhisperNotice('Sorted by recall mastery');
      return;
    }

    if (mode === 'urgent') {
      const urgent = words.filter(
        (w) => w.status === 'practice' || w.status === 'uncertain'
      );
      let uIdx = 0;
      let kIdx = 0;
      setWords((prev) =>
        prev.map((w) => {
          const isUrgent = urgent.some((u) => u.id === w.id);
          if (isUrgent) {
            const col = uIdx % 2;
            const row = Math.floor(uIdx / 2);
            uIdx += 1;
            return { ...w, x: 48 + col * 244, y: 108 + row * 102 };
          }
          const col = kIdx % 2;
          const row = Math.floor(kIdx / 2);
          kIdx += 1;
          return { ...w, x: 700 + col * 240, y: 108 + row * 102 };
        })
      );
      setGlobalRevealed(false);
      setRevealedIds({});
      setWhisperNotice(`Masked ${urgent.length} priority cards for blind recall`);
    }
  };

  const handleAddBridgeWord = () => {
    if (addedBridgeWord) return;
    dockJelly.triggerPulse(0.8);
    const newWord: RecallWordCard = {
      id: 'w-attenuate',
      word: 'attenuate',
      phonetic: '/əˈten.ju.eɪt/',
      partOfSpeech: 'verb',
      definition: 'To weaken or reduce the force, effect, or value of something.',
      example:
        'Stepped wind corridors attenuate nocturnal heat accumulation across downtown blocks.',
      collocations: ['attenuate thermal spikes', 'attenuation factor'],
      agentNote:
        'Causal pair beside “mitigate” from your Urban Heat Islands reading.',
      relatedWords: ['mitigate', 'diminish', 'dampen'],
      group: 'ecology',
      status: 'practice',
      x: 224,
      y: 210,
    };
    setWords((prev) => [...prev, newWord]);
    setStagedIds((prev) => [...prev, newWord.id]);
    setRevealedIds((prev) => ({ ...prev, [newWord.id]: true }));
    setFocusedId(newWord.id);
    setAddedBridgeWord(true);
    setWhisperNotice('Added “attenuate” beside “mitigate”');
  };

  const handleToggleGlobalReveal = () => {
    const next = !globalRevealed;
    setGlobalRevealed(next);
    if (next) {
      const all: Record<string, boolean> = {};
      words.forEach((w) => {
        all[w.id] = true;
      });
      setRevealedIds(all);
    } else {
      setRevealedIds({});
    }
  };

  const handleReset = () => {
    dockJelly.triggerPulse(0.5);
    setWords(buildDomainPositions(INITIAL_RECALL_WORDS));
    setAddedBridgeWord(false);
    setArrangeMode('domain');
    setGlobalRevealed(false);
    setRevealedIds({});
    setFocusedId(null);
    setWhisperNotice('Layout restored');
  };

  const handlePointerDownCard = (
    e: React.PointerEvent<HTMLDivElement>,
    card: RecallWordCard
  ) => {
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
    if (!drag.moved) return;
    setWords((prev) =>
      prev.map((w) =>
        w.id === drag.id
          ? {
              ...w,
              x: Math.max(24, Math.min(1040, drag.origX + dx)),
              y: Math.max(40, Math.min(540, drag.origY + dy)),
            }
          : w
      )
    );
  };

  const handlePointerUpCard = (cardId: string) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && !drag.moved) {
      setFocusedId((prev) => (prev === cardId ? null : cardId));
    }
  };

  const groupCounts = useMemo(
    () => ({
      ecology: words.filter((w) => w.group === 'ecology').length,
      evidence: words.filter((w) => w.group === 'evidence').length,
      nuance: words.filter((w) => w.group === 'nuance').length,
      practice: words.filter((w) => w.status === 'practice').length,
      uncertain: words.filter((w) => w.status === 'uncertain').length,
      known: words.filter((w) => w.status === 'known').length,
    }),
    [words]
  );

  const focusedGroupTitle = focusedCard
    ? RECALL_GROUPS.find((g) => g.id === focusedCard.group)?.title ?? 'Lexicon'
    : '';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="vocabulary"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Vast, Quiet Spatial Canvas */}
      <main className="relative flex-1 overflow-auto">
        {/* Quiet top-left whisper telemetry */}
        <div className="sticky top-0 left-0 z-20 px-6 sm:px-10 pt-5 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2.5 text-xs text-stone-500 dark:text-zinc-400 font-mono-tabular">
            <span>{knownCount} / {words.length} known</span>
            {whisperNotice && (
              <>
                <span aria-hidden="true" className="text-stone-300 dark:text-zinc-700">
                  ·
                </span>
                <span className="font-sans text-stone-700 dark:text-zinc-200 transition-opacity">
                  {whisperNotice}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Spatial Coordinate Field */}
        <div className="relative min-w-[1200px] min-h-[620px] w-full h-full mx-auto max-w-[1320px]">
          {/* Hairline Zone Markers (No boxes, no background fills) */}
          {arrangeMode === 'domain' &&
            RECALL_GROUPS.map((group, idx) => (
              <SpatialClusterZone
                key={group.id}
                indexLabel={`0${idx + 1}`}
                title={group.title}
                count={groupCounts[group.id]}
                x={ZONE_COLUMN_X[group.id]}
                y={52}
                width={344}
              />
            ))}

          {arrangeMode === 'mastery' && (
            <>
              <SpatialClusterZone
                indexLabel="01"
                title="Need Practice"
                count={groupCounts.practice}
                x={48}
                y={52}
                width={344}
              />
              <SpatialClusterZone
                indexLabel="02"
                title="Uncertain"
                count={groupCounts.uncertain}
                x={436}
                y={52}
                width={344}
              />
              <SpatialClusterZone
                indexLabel="03"
                title="Known"
                count={groupCounts.known}
                x={824}
                y={52}
                width={344}
              />
            </>
          )}

          {arrangeMode === 'urgent' && (
            <>
              <SpatialClusterZone
                indexLabel="01"
                title="Active Blind Recall"
                count={groupCounts.practice + groupCounts.uncertain}
                x={48}
                y={52}
                width={480}
              />
              <SpatialClusterZone
                indexLabel="02"
                title="Retained"
                count={groupCounts.known}
                x={700}
                y={52}
                width={468}
              />
            </>
          )}

          {/* Minimal Tactile Liquid-Glass Word Tiles */}
          {words.map((card) => (
            <RecallWordTile
              key={card.id}
              card={card}
              isSelected={focusedId === card.id}
              isRevealed={globalRevealed}
              isStaged={stagedIds.includes(card.id)}
              variant={globalRevealed ? 'gloss' : 'whisper'}
              onPointerDown={(e) => handlePointerDownCard(e, card)}
              onPointerMove={handlePointerMoveCard}
              onPointerUp={() => handlePointerUpCard(card.id)}
            />
          ))}
        </div>

        {/* Focused Specimen Sheet (Single Dominant Anchor on Click) */}
        {focusedCard && (
          <div className="fixed right-6 top-20 bottom-24 z-30 flex items-center pointer-events-none">
            <VocabularySpecimenSheet
              card={focusedCard}
              groupTitle={focusedGroupTitle}
              isRevealed={Boolean(revealedIds[focusedCard.id]) || globalRevealed}
              isStaged={stagedIds.includes(focusedCard.id)}
              onToggleReveal={() => toggleReveal(focusedCard.id)}
              onSetStatus={(status) => setWordStatus(focusedCard.id, status)}
              onToggleStage={() => toggleStage(focusedCard.id)}
              onSpeak={() => speakWord(focusedCard.word)}
              onClose={() => setFocusedId(null)}
            />
          </div>
        )}

        {/* Single Floating Liquid Glass Capsule Dock */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-3">
          {/* Staged Review Popover (Hidden until opened) */}
          {trayOpen && (
            <div className="liquid-glass-surface rounded-2xl p-4 w-[320px] shadow-2xl">
              <div className="flex items-center justify-between pb-2.5 border-b border-stone-900/8 dark:border-white/[0.08]">
                <span className="text-xs font-medium text-stone-800 dark:text-zinc-200">
                  Focus Queue · {stagedWords.length}
                </span>
                <button
                  type="button"
                  onClick={() => setTrayOpen(false)}
                  aria-label="Close focus queue"
                  className="text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {stagedWords.length === 0 ? (
                <p className="py-4 text-xs text-stone-500 dark:text-zinc-400">
                  Bookmark any word inside its detail sheet to assemble a speaking drill.
                </p>
              ) : (
                <div className="py-2 space-y-1 max-h-48 overflow-y-auto">
                  {stagedWords.map((sw) => (
                    <div
                      key={sw.id}
                      className="flex items-center justify-between gap-2 py-1 px-1.5 rounded-lg hover:bg-stone-900/5 dark:hover:bg-white/[0.05]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFocusedId(sw.id);
                          setTrayOpen(false);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span className="font-display text-sm font-medium text-stone-900 dark:text-zinc-100">
                          {sw.word}
                        </span>
                        <span className="ml-2 font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500">
                          {sw.phonetic}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStage(sw.id)}
                        aria-label={`Remove ${sw.word}`}
                        className="text-stone-400 hover:text-stone-900 dark:hover:text-white p-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigate('/toefl/speaking')}
                className="mt-2 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Practice in Speaking Studio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Capsule Controls */}
          <div
            ref={dockJelly.ref}
            {...dockJelly.handlers}
            className="liquid-glass-surface jelly-optical-shell relative overflow-hidden rounded-full px-2 py-1.5 flex items-center gap-1.5 will-change-transform"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />
            <span aria-hidden="true" className="jelly-caustic-sheen" />

            {/* Segmented Arrangement Switcher */}
            <div
              className="relative z-[1] flex items-center gap-0.5 pr-1.5 border-r border-stone-900/10 dark:border-white/[0.1]"
              role="group"
              aria-label="Canvas arrangement"
            >
              {(
                [
                  { id: 'domain', label: 'Semantic' },
                  { id: 'mastery', label: 'Mastery' },
                  { id: 'urgent', label: 'Drill' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyAgentArrangement(preset.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    arrangeMode === preset.id
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Global Veil Toggle */}
            <button
              type="button"
              onClick={handleToggleGlobalReveal}
              className="relative z-[1] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {globalRevealed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Mask</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal</span>
                </>
              )}
            </button>

            {/* Agent Add Bridge Word */}
            <button
              type="button"
              onClick={handleAddBridgeWord}
              disabled={addedBridgeWord}
              className="relative z-[1] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addedBridgeWord ? 'Added' : 'Passage Word'}</span>
            </button>

            {/* Staged Focus Queue Popover Trigger */}
            <button
              type="button"
              onClick={() => setTrayOpen((v) => !v)}
              className={`relative z-[1] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                trayOpen
                  ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                  : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08]'
              }`}
            >
              <Bookmark className="w-3 h-3" />
              <span className="font-mono-tabular">{stagedWords.length}</span>
            </button>

            {/* Reset Positions */}
            <button
              type="button"
              onClick={handleReset}
              title="Reset canvas"
              aria-label="Reset canvas"
              className="relative z-[1] w-7 h-7 rounded-full flex items-center justify-center text-stone-500 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
