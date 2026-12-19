import React from 'react';
import {
  Bookmark,
  Check,
  CircleDashed,
  Eye,
  EyeOff,
  Flame,
  Volume2,
  X,
} from 'lucide-react';
import { useLiquidJelly } from '../../../components/onboarding/useLiquidJelly';
import type { RecallMasteryStatus, RecallWordCard } from '../suiteData';

export const VOCAB_STATUS_CONFIG: Record<
  RecallMasteryStatus,
  { label: string; textClass: string; Icon: React.FC<{ className?: string }> }
> = {
  unrated: {
    label: 'New',
    textClass: 'text-stone-400 dark:text-zinc-500',
    Icon: CircleDashed,
  },
  known: {
    label: 'Known',
    textClass: 'text-emerald-700/85 dark:text-emerald-300/85',
    Icon: Check,
  },
  uncertain: {
    label: 'Uncertain',
    textClass: 'text-amber-700/90 dark:text-amber-300/90',
    Icon: CircleDashed,
  },
  practice: {
    label: 'Practice',
    textClass: 'text-[#B85435] dark:text-[#E28564]',
    Icon: Flame,
  },
};

/* ============================================================================
   ATOM V1 — RecallWordTile
   Ultra-minimal, Q-elastic Liquid Glass specimen tile with cursor Fresnel rim
   ============================================================================ */

interface RecallWordTileProps {
  card: RecallWordCard;
  isSelected?: boolean;
  isRevealed?: boolean;
  isStaged?: boolean;
  /** 'canvas' positions absolutely on the spatial field; 'static' renders inline for /wandering/components */
  placement?: 'canvas' | 'static';
  variant?: 'whisper' | 'gloss';
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: () => void;
  onSelectStatic?: () => void;
}

export const RecallWordTile: React.FC<RecallWordTileProps> = ({
  card,
  isSelected = false,
  isRevealed = false,
  isStaged = false,
  placement = 'canvas',
  variant = 'whisper',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onSelectStatic,
}) => {
  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 5.2,
    pressSquish: 0.044,
    tremorStrength: 0.032,
    applyTransform: true,
  });

  const statusMeta = VOCAB_STATUS_CONFIG[card.status];
  const StatusIcon = statusMeta.Icon;
  const showGloss = variant === 'gloss' || isRevealed;

  const innerContent = (
    <div
      ref={jelly.ref}
      {...jelly.handlers}
      onClick={placement === 'static' ? onSelectStatic : undefined}
      className={`liquid-glass-surface jelly-optical-shell relative overflow-hidden rounded-2xl px-4 py-3.5 select-none transition-shadow duration-200 ${
        placement === 'canvas'
          ? 'w-[216px] cursor-grab active:cursor-grabbing'
          : 'w-[248px] cursor-pointer'
      } ${
        isSelected
          ? 'ring-1 ring-stone-900/40 dark:ring-white/45 shadow-[0_24px_48px_-14px_rgba(24,23,21,0.22)] dark:shadow-[0_26px_54px_-12px_rgba(0,0,0,0.86)]'
          : ''
      }`}
    >
      <span aria-hidden="true" className="jelly-fresnel-rim" />
      <span aria-hidden="true" className="jelly-chromatic-rim" />
      <span aria-hidden="true" className="jelly-caustic-sheen" />

      <div className="relative z-[1] jelly-parallax-slow">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-[19px] font-semibold tracking-[-0.015em] text-stone-900 dark:text-[#F4F3EF] leading-none truncate">
            {card.word}
          </span>
          {isStaged && (
            <Bookmark
              aria-label="Staged for review"
              className="w-3 h-3 text-[#B85435] dark:text-[#E28564] fill-current shrink-0 translate-y-[1px]"
            />
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] leading-none">
          <span className="font-mono-tabular text-stone-500/85 dark:text-zinc-400/85 truncate">
            {card.phonetic}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 ${statusMeta.textClass}`}
          >
            <StatusIcon className="w-2.5 h-2.5" />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        {showGloss && (
          <p className="mt-2 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] text-[11.5px] leading-snug text-stone-600 dark:text-zinc-300 line-clamp-1">
            {card.definition}
          </p>
        )}
      </div>
    </div>
  );

  if (placement === 'static') {
    return innerContent;
  }

  return (
    <div
      onPointerDown={(e) => {
        jelly.handlers.onPointerDown(e);
        onPointerDown?.(e);
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => {
        jelly.handlers.onPointerUp();
        onPointerUp?.();
      }}
      onPointerCancel={jelly.handlers.onPointerCancel}
      style={{
        transform: `translate3d(${card.x}px, ${card.y}px, 0)`,
        zIndex: isSelected ? 28 : 10,
      }}
      className="absolute top-0 left-0 will-change-transform"
    >
      {innerContent}
    </div>
  );
};

/* ============================================================================
   ATOM V2 — SpatialClusterZone
   Architectural hairline marker on the canvas (zero boxes, zero tints)
   ============================================================================ */

interface SpatialClusterZoneProps {
  indexLabel: string;
  title: string;
  count: number;
  x?: number;
  y?: number;
  width?: number;
  placement?: 'canvas' | 'static';
}

export const SpatialClusterZone: React.FC<SpatialClusterZoneProps> = ({
  indexLabel,
  title,
  count,
  x = 0,
  y = 0,
  width = 360,
  placement = 'canvas',
}) => {
  const content = (
    <div
      style={{ width }}
      className="border-t border-stone-900/12 dark:border-white/[0.1] pt-2.5 flex items-baseline justify-between gap-4 pointer-events-none select-none"
    >
      <div className="flex items-baseline gap-2 min-w-0">
        <span className="font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500">
          {indexLabel}
        </span>
        <h2 className="font-display text-[13.5px] font-medium tracking-[-0.01em] text-stone-700 dark:text-zinc-300 truncate">
          {title}
        </h2>
      </div>
      <span className="font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500 shrink-0">
        {count}
      </span>
    </div>
  );

  if (placement === 'static') {
    return content;
  }

  return (
    <div
      style={{ transform: `translate3d(${x}px, ${y}px, 0)` }}
      className="absolute top-0 left-0 pointer-events-none"
    >
      {content}
    </div>
  );
};

/* ============================================================================
   ATOM V3 — VocabularySpecimenSheet
   Calm Liquid Glass focal inspector with optical recall veil & keyboard triage
   ============================================================================ */

interface VocabularySpecimenSheetProps {
  card: RecallWordCard;
  groupTitle: string;
  isRevealed: boolean;
  isStaged: boolean;
  onToggleReveal: () => void;
  onSetStatus: (status: RecallMasteryStatus) => void;
  onToggleStage: () => void;
  onSpeak: () => void;
  onClose: () => void;
}

export const VocabularySpecimenSheet: React.FC<VocabularySpecimenSheetProps> = ({
  card,
  groupTitle,
  isRevealed,
  isStaged,
  onToggleReveal,
  onSetStatus,
  onToggleStage,
  onSpeak,
  onClose,
}) => {
  const sheetJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 1.8,
    pressSquish: 0.014,
    tremorStrength: 0.012,
    applyTransform: true,
  });

  // Highlight target word subtly inside example prose
  const highlightWordInSentence = (sentence: string, word: string) => {
    const regex = new RegExp(`\\b(${word}[a-z]*)\\b`, 'i');
    const parts = sentence.split(regex);
    if (parts.length === 1) return sentence;
    return parts.map((part, idx) =>
      regex.test(part) ? (
        <span
          key={idx}
          className="underline decoration-[#B85435]/55 dark:decoration-[#E28564]/55 decoration-[1.5px] underline-offset-4 text-stone-950 dark:text-white font-medium"
        >
          {part}
        </span>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  return (
    <aside
      aria-label={`Vocabulary detail for ${card.word}`}
      className="w-full max-w-[390px] pointer-events-auto"
    >
      <div
        ref={sheetJelly.ref}
        {...sheetJelly.handlers}
        className="liquid-glass-surface jelly-optical-shell relative overflow-hidden rounded-[22px] p-6 will-change-transform"
      >
        <span aria-hidden="true" className="jelly-fresnel-rim" />
        <span aria-hidden="true" className="jelly-chromatic-rim" />
        <span aria-hidden="true" className="jelly-caustic-sheen" />

        <div className="relative z-[1]">
          {/* Whispered metadata + Close */}
          <div className="flex items-center justify-between gap-3 text-[11.5px] text-stone-500 dark:text-zinc-400">
            <span className="truncate">
              {groupTitle} · {card.partOfSpeech}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close word detail"
              className="w-7 h-7 -mr-1.5 rounded-lg flex items-center justify-center text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Primary Word & Audio */}
          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[32px] font-semibold tracking-[-0.02em] text-stone-950 dark:text-[#F6F5F1] leading-none">
                {card.word}
              </h3>
              <div className="mt-2 font-mono-tabular text-xs text-stone-500 dark:text-zinc-400">
                {card.phonetic}
              </div>
            </div>

            <div className="flex items-center gap-1 pt-0.5">
              <button
                type="button"
                onClick={onSpeak}
                title="Pronounce word"
                aria-label="Pronounce word"
                className="w-8 h-8 rounded-xl border border-stone-900/10 dark:border-white/[0.1] flex items-center justify-center text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sheetJelly.triggerPulse(0.75);
                  onToggleStage();
                }}
                title={isStaged ? 'Remove from staging tray' : 'Stage for speaking drill'}
                aria-label={isStaged ? 'Remove from staging tray' : 'Stage for speaking drill'}
                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  isStaged
                    ? 'border-[#B85435]/40 dark:border-[#E28564]/45 text-[#B85435] dark:text-[#E28564] bg-[#B85435]/[0.06] dark:bg-[#E28564]/[0.08]'
                    : 'border-stone-900/10 dark:border-white/[0.1] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isStaged ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Optical Recall Veil */}
          <div className="mt-5 pt-5 border-t border-stone-900/8 dark:border-white/[0.08] relative">
            <div
              className={`transition-all duration-200 space-y-4 ${
                isRevealed
                  ? 'opacity-100 blur-0'
                  : 'opacity-25 blur-[7px] select-none pointer-events-none'
              }`}
            >
              <p className="text-[15px] leading-relaxed text-stone-800 dark:text-zinc-100">
                {card.definition}
              </p>

              <p className="text-[13.5px] leading-relaxed text-stone-600 dark:text-zinc-300 font-display italic">
                “{highlightWordInSentence(card.example, card.word)}”
              </p>

              <div className="pt-3 border-t border-stone-900/7 dark:border-white/[0.07] space-y-1.5 text-xs text-stone-500 dark:text-zinc-400">
                <div>
                  <span className="text-stone-700 dark:text-zinc-200 font-medium">
                    Collocations
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{card.collocations.join(' / ')}</span>
                </div>
                <div>
                  <span className="text-stone-700 dark:text-zinc-200 font-medium">
                    Related
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{card.relatedWords.join(', ')}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
                {card.agentNote}
              </p>
            </div>

            {!isRevealed && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    sheetJelly.triggerPulse(0.85);
                    onToggleReveal();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-900/15 dark:border-white/[0.16] bg-[#FAF8F4]/92 dark:bg-[#141419]/92 text-xs font-medium text-stone-900 dark:text-zinc-100 shadow-sm hover:border-stone-900/35 dark:hover:border-white/35 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal Meaning</span>
                </button>
              </div>
            )}
          </div>

          {/* Triage Footer */}
          <div className="mt-5 pt-4 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="group" aria-label="Self assessment">
              {(
                [
                  { id: 'known', label: 'Known', Icon: Check },
                  { id: 'uncertain', label: 'Uncertain', Icon: CircleDashed },
                  { id: 'practice', label: 'Practice', Icon: Flame },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = card.status === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      sheetJelly.triggerPulse(0.6);
                      onSetStatus(id);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleReveal}
              title={isRevealed ? 'Veil meaning' : 'Reveal meaning'}
              aria-label={isRevealed ? 'Veil meaning' : 'Reveal meaning'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
