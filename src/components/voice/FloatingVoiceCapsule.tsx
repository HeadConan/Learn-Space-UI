import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BellOff,
  ChevronDown,
  ChevronUp,
  Coffee,
  Eye,
  Loader2,
  MessageCircleQuestion,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AgentTone } from '../onboarding/LeftRail';
import type { LearnSpaceView } from '../onboarding/ViewSwitchCapsule';
import type { GridOrientation } from '../../data/gridContent';
import { ANNOTATION_PALETTE, type PdfAnnotationColor } from '../../data/onboardingItems';
import {
  CANVAS_QUICK_ACTIONS,
  GRID_QUICK_ACTIONS,
  WANDERING_QUICK_ACTIONS,
} from '../../data/voicePrototypeScenarios';
import {
  useVoiceCompanion,
  type ActiveVoiceCue,
  type BoundPdfExcerpt,
  type VoiceCanvasContextSnapshot,
} from './useVoiceCompanion';
import { VoiceCafeStage } from './VoiceCafeStage';
import { useLiquidJelly } from '../onboarding/useLiquidJelly';

interface FloatingVoiceCapsuleProps {
  enabled: boolean;
  activeView: LearnSpaceView;
  gridOrientation: GridOrientation;
  isWorkspaceOpen: boolean;
  workspaceSplitMode: 'split' | 'pdf-focus' | 'agent-focus';
  rightDrawerOpen?: boolean;
  agentTone: AgentTone;
  topicTitle: string;
  documentExcerpt: string;
  boundExcerpt: BoundPdfExcerpt | null;
  canvasContext: VoiceCanvasContextSnapshot;
  cafeStageOpen: boolean;
  onChangeCafeStageOpen: (open: boolean) => void;
  onActiveCueChange?: (cue: ActiveVoiceCue | null) => void;
  onClearBoundExcerpt: () => void;
  onConsumeBoundExcerpt: (excerpt: BoundPdfExcerpt) => void;
  onVoiceTurnComplete: (turn: {
    userText: string;
    assistantText: string;
    excerpt?: BoundPdfExcerpt;
  }) => void;
  onAutoCrystallize: (payload: {
    title: string;
    detail: string;
    color: PdfAnnotationColor;
    excerpt?: BoundPdfExcerpt;
  }) => string;
  onUndoCrystallize: (cardId: string) => void;
  onCreateWanderingThread?: (title: string, subtitle?: string) => string;
  onCreateGridGoalOrThread?: (
    kind: 'create-goal' | 'open-cafe',
    userText: string
  ) => void;
  onUpdateGridCapacityCue?: (cueText: string) => void;
  onFocusCanvasTarget?: (nodeId: string, edgeId?: string) => void;
}

export const FloatingVoiceCapsule: React.FC<FloatingVoiceCapsuleProps> = ({
  enabled,
  activeView,
  gridOrientation,
  isWorkspaceOpen,
  workspaceSplitMode,
  rightDrawerOpen = false,
  agentTone,
  topicTitle,
  documentExcerpt,
  boundExcerpt,
  canvasContext,
  cafeStageOpen,
  onChangeCafeStageOpen,
  onActiveCueChange,
  onClearBoundExcerpt,
  onConsumeBoundExcerpt,
  onVoiceTurnComplete,
  onAutoCrystallize,
  onUndoCrystallize,
  onCreateWanderingThread,
  onCreateGridGoalOrThread,
  onUpdateGridCapacityCue,
  onFocusCanvasTarget,
}) => {
  const [panelOpen, setPanelOpen] = useState(false);
  const voiceJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 4.8,
    pressSquish: 0.052,
    tremorStrength: 0.036,
    applyTransform: true,
  });
  const trayJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.8,
    pressSquish: 0.025,
    tremorStrength: 0.02,
    applyTransform: true,
  });

  const {
    mode,
    micHot,
    triggerStyle,
    muted,
    liveOutputTranscript,
    waveBars,
    error,
    recentCrystallized,
    quietMode,
    scaffoldMode,
    whyOpen,
    toggleQuietMode,
    toggleScaffoldMode,
    triggerReframe,
    toggleWhyOpen,
    activeCue,
    degradedNotice,
    pendingTop2,
    latestTrace,
    cafePhonemeCheck,
    cafeStepKey,
    b1MasteryBelief,
    cafeArtifactSaved,
    clearError,
    undoRecentCrystallized,
    startPushToTalk,
    stopPushToTalk,
    toggleHandsFree,
    bargeInInterrupt,
    toggleMute,
    runQuickAction,
    runCafeTurn,
    confirmTop2Option,
    dismissTop2,
    triggerBackchannel,
    simulateSilenceFallback,
  } = useVoiceCompanion({
    enabled,
    activeView,
    gridOrientation,
    agentTone,
    topicTitle,
    documentExcerpt,
    boundExcerpt,
    canvasContext,
    onConsumeBoundExcerpt,
    onVoiceTurnComplete,
    onAutoCrystallize,
    onUndoCrystallize,
    onCreateWanderingThread,
    onCreateGridGoalOrThread,
    onUpdateGridCapacityCue,
    onFocusCanvasTarget,
    onOpenCafeStage: () => onChangeCafeStageOpen(true),
  });

  useEffect(() => {
    onActiveCueChange?.(activeCue);
  }, [activeCue, onActiveCueChange]);

  const { triggerPulse: triggerVoicePulse } = voiceJelly;

  useEffect(() => {
    triggerVoicePulse(mode === 'idle' ? 0.72 : 1.0);
  }, [mode, triggerVoicePulse]);

  const viewQuickActions = useMemo(() => {
    if (activeView === 'grid') {
      const filtered = GRID_QUICK_ACTIONS.filter(
        (a) => !a.orientations || a.orientations.includes(gridOrientation)
      );
      return filtered.length > 0 ? filtered : GRID_QUICK_ACTIONS.slice(0, 2);
    }
    if (activeView === 'canvas') {
      return CANVAS_QUICK_ACTIONS;
    }
    return WANDERING_QUICK_ACTIONS;
  }, [activeView, gridOrientation]);

  useEffect(() => {
    const onVoiceToggle = () => {
      toggleHandsFree();
      setPanelOpen((v) => (mode === 'idle' ? true : !v));
    };
    window.addEventListener('learnspace:voice-toggle', onVoiceToggle);
    return () => window.removeEventListener('learnspace:voice-toggle', onVoiceToggle);
  }, [toggleHandsFree, mode]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('learnspace:voice-state', {
        detail: { active: mode !== 'idle' },
      })
    );
  }, [mode]);

  if (!enabled) return null;

  const isDockedInAgent =
    rightDrawerOpen || (isWorkspaceOpen && workspaceSplitMode !== 'pdf-focus');

  // When docked inside the Agent composer, keep the floating pill hidden while idle
  // so it never overlaps recent conversations or the composer.
  const hideFloatingChrome =
    isDockedInAgent &&
    mode === 'idle' &&
    !panelOpen &&
    !error &&
    !recentCrystallized &&
    !pendingTop2;

  const positionClass = isWorkspaceOpen
    ? workspaceSplitMode === 'pdf-focus'
      ? 'bottom-5 left-1/2 -translate-x-1/2 items-center'
      : workspaceSplitMode === 'split'
        ? 'bottom-5 left-1/4 -translate-x-1/2 items-center'
        : 'bottom-5 left-1/2 -translate-x-1/2 items-center'
    : rightDrawerOpen
      ? 'bottom-5 left-1/2 -translate-x-1/2 md:left-[calc(50%-220px)] items-center'
      : 'bottom-5 left-1/2 -translate-x-1/2 items-center';

  // Only show minimal caption fallback if muted or audio synthesis failed
  const showFallbackSubtitle =
    Boolean(liveOutputTranscript) && (muted || Boolean(degradedNotice));

  const showFloatingTray =
    panelOpen ||
    Boolean(pendingTop2) ||
    showFallbackSubtitle ||
    (whyOpen && Boolean(latestTrace));

  if (hideFloatingChrome) return null;

  return (
    <>
      {/* Wandering Café español Immersive Roleplay & GOP Pronunciation Stage */}
      {activeView === 'wandering' && !isWorkspaceOpen && (
        <VoiceCafeStage
          open={cafeStageOpen}
          onClose={() => onChangeCafeStageOpen(false)}
          voiceMode={mode}
          liveOutputTranscript={muted || degradedNotice ? liveOutputTranscript : ''}
          activeCue={activeCue}
          phonemeCheck={cafePhonemeCheck}
          cafeStepKey={cafeStepKey}
          scaffoldMode={scaffoldMode}
          b1MasteryBelief={b1MasteryBelief}
          artifactSaved={cafeArtifactSaved}
          onRunCafeTurn={runCafeTurn}
          onTriggerBackchannel={triggerBackchannel}
          onBargeIn={bargeInInterrupt}
          onSimulateSilence={simulateSilenceFallback}
        />
      )}

      <div
        className={`pointer-events-none fixed md:absolute z-40 flex flex-col gap-2 max-w-[min(440px,calc(100vw-32px))] ${positionClass}`}
      >
        {/* Minimal Error Chip */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="pointer-events-auto rounded-full bg-[#FAF7F0]/95 dark:bg-[#141419]/95 backdrop-blur-xl border border-amber-800/20 dark:border-[#E28564]/35 px-3 py-1.5 shadow-lg dark:shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85)] flex items-center gap-2 text-[11px] text-stone-900 dark:text-zinc-100"
            >
              <AlertCircle className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E89373] shrink-0" />
              <span className="truncate max-w-[240px]">{error}</span>
              <button
                type="button"
                onClick={clearError}
                className="p-0.5 text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] cursor-pointer"
                aria-label="关闭提示"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Auto-Crystallized Undo Chip */}
        <AnimatePresence>
          {recentCrystallized && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              className="pointer-events-auto liquid-glass-surface rounded-full px-3 py-1.5 shadow-lg flex items-center gap-2 text-[11px] text-stone-800 dark:text-zinc-200"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    ANNOTATION_PALETTE[recentCrystallized.color].ring,
                }}
              />
              <Sparkles className="w-3 h-3 text-amber-700 dark:text-[#E28564] shrink-0" />
              <span className="truncate max-w-[200px]">
                {recentCrystallized.title}
              </span>
              <button
                type="button"
                onClick={undoRecentCrystallized}
                className="text-[11px] font-semibold text-stone-900 dark:text-[#F3F2EE] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                撤销
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bound PDF Context Indicator */}
        <AnimatePresence>
          {boundExcerpt && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              className="pointer-events-auto liquid-glass-surface rounded-full px-2.5 py-1 shadow-md flex items-center gap-1.5 text-[11px] text-stone-800 dark:text-zinc-200"
            >
              <span className="font-mono-tabular text-amber-800 dark:text-[#E89373] font-medium">
                p.{boundExcerpt.pageNumber}
              </span>
              <button
                type="button"
                onClick={onClearBoundExcerpt}
                aria-label="移除选区"
                className="p-0.5 rounded-full text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Minimal Floating Action / Fallback Tray (No verbose prose) */}
        <AnimatePresence>
          {showFloatingTray && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto"
            >
              <div
                ref={trayJelly.ref}
                {...trayJelly.handlers}
                className="jelly-optical-shell relative overflow-hidden rounded-2xl bg-[#FAF7F0]/95 dark:bg-[#111116]/95 backdrop-blur-2xl border border-stone-900/12 dark:border-white/[0.12] shadow-[0_18px_44px_-16px_rgba(20,20,19,0.24)] dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.05)] p-2.5 space-y-2 max-w-[380px] will-change-transform"
              >
                <span aria-hidden="true" className="jelly-fresnel-rim" />
                <span aria-hidden="true" className="jelly-chromatic-rim" />
              {/* Fallback Subtitle Only When Muted / Audio Unavailable */}
              {showFallbackSubtitle && (
                <p className="text-xs text-stone-800 dark:text-zinc-200 leading-relaxed px-1">
                  {liveOutputTranscript}
                </p>
              )}

              {/* Top-2 Disambiguation */}
              {pendingTop2 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => confirmTop2Option('A')}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-[11px] font-medium hover:bg-stone-800 dark:hover:bg-white cursor-pointer"
                  >
                    {pendingTop2.optionA.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmTop2Option('B')}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#191920] border border-stone-900/15 dark:border-white/[0.12] text-stone-900 dark:text-zinc-200 text-[11px] font-medium hover:bg-stone-50 dark:hover:bg-[#22222B] cursor-pointer"
                  >
                    {pendingTop2.optionB.label}
                  </button>
                  <button
                    type="button"
                    onClick={dismissTop2}
                    className="p-1 text-stone-400 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-[#F3F2EE] cursor-pointer"
                    aria-label="取消"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Compact Quick Voice Prompts */}
              {panelOpen && (
                <div className="flex flex-wrap gap-1.5">
                  {viewQuickActions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => runQuickAction(act)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#18181F] hover:bg-stone-50 dark:hover:bg-[#22222B] border border-stone-900/10 dark:border-white/[0.1] text-[11.5px] font-medium text-stone-800 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}

              {/* 4 Session-Scoped Icon Controls (No global sliders) */}
              {panelOpen && (
                <div className="pt-1.5 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleQuietMode}
                      title="别打扰（仅当前片段）"
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        quietMode
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                          : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <BellOff className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleScaffoldMode}
                      title={scaffoldMode === 'direct' ? '切换：让我想' : '切换：直接讲'}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        scaffoldMode === 'socratic'
                          ? 'bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E]'
                          : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <MessageCircleQuestion className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={triggerReframe}
                      title="换一种讲法"
                      className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleWhyOpen}
                      title="为什么这样"
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        whyOpen
                          ? 'bg-[#1F3A5F] dark:bg-sky-500 text-white dark:text-[#0B0B0E]'
                          : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {mode === 'speaking' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => triggerBackchannel('嗯')}
                        title="附和（不触发新回合）"
                        className="px-2 py-1 rounded-lg bg-stone-900/6 dark:bg-white/[0.08] hover:bg-stone-900/12 dark:hover:bg-white/[0.14] text-[11px] font-medium text-stone-700 dark:text-zinc-200 cursor-pointer"
                      >
                        嗯
                      </button>
                      <button
                        type="button"
                        onClick={bargeInInterrupt}
                        title="打断"
                        className="p-1.5 rounded-lg bg-[#B85435]/14 dark:bg-[#E28564]/20 text-[#8A452A] dark:text-[#E89373] hover:bg-[#B85435]/22 dark:hover:bg-[#E28564]/30 cursor-pointer"
                      >
                        <MicOff className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Compact Provenance Readout Only When User Taps Eye Icon */}
              {whyOpen && latestTrace && (
                <div className="rounded-xl bg-[#F3ECE0] dark:bg-[#17171D] dark:border dark:border-white/[0.08] px-2.5 py-2 text-[11px] text-stone-700 dark:text-zinc-300 space-y-0.5">
                  <div>{latestTrace.decisionNode}</div>
                  <div className="text-stone-500 dark:text-zinc-400">{latestTrace.dataMutation}</div>
                </div>
              )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Primary Icon-Only Liquid Glass Acoustic Capsule (Zero Resting Text) */}
        <div
          ref={voiceJelly.ref}
          {...voiceJelly.handlers}
          className="pointer-events-auto jelly-optical-shell inline-flex rounded-full will-change-transform"
        >
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="liquid-glass-surface relative overflow-hidden rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1.5"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />
            <span aria-hidden="true" className="jelly-caustic-sheen" />
          {/* Push-to-Talk Mic Button */}
          {mode === 'idle' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                startPushToTalk();
              }}
              onPointerUp={() => stopPushToTalk()}
              onPointerLeave={() => stopPushToTalk()}
              onPointerCancel={() => stopPushToTalk()}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all select-none shrink-0 cursor-pointer ${
                micHot
                  ? 'bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E]'
                  : 'bg-stone-900 dark:bg-[#F3F2EE] text-amber-300 dark:text-[#D97757] hover:bg-stone-800 dark:hover:bg-white active:scale-95'
              }`}
              title="按住说话（或长按空格）"
              aria-label="按住说话"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}

          {/* Listening Acoustic Waveform */}
          {mode === 'listening' && (
            <div className="flex items-center gap-2 px-1">
              <span className="w-7 h-7 rounded-full bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E] flex items-center justify-center shrink-0">
                <Mic className="w-3.5 h-3.5" />
              </span>
              <div className="flex items-center gap-[3px] h-4" aria-hidden="true">
                {waveBars.slice(0, 7).map((v, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(v * 16))}px` }}
                    className="w-[2.5px] rounded-full bg-[#B85435] dark:bg-[#E28564] transition-[height] duration-75"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerStyle === 'push-to-talk'
                    ? stopPushToTalk()
                    : toggleHandsFree()
                }
                className="w-7 h-7 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] flex items-center justify-center cursor-pointer"
                aria-label="结束说话"
                title="结束说话"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Thinking Spinner */}
          {mode === 'thinking' && (
            <div className="flex items-center gap-1.5 px-1">
              <span className="w-7 h-7 rounded-full bg-stone-900/8 dark:bg-white/[0.08] flex items-center justify-center">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-stone-700 dark:text-[#E28564]" />
              </span>
              <button
                type="button"
                onClick={bargeInInterrupt}
                className="w-7 h-7 rounded-full bg-stone-900/10 dark:bg-white/[0.1] text-stone-800 dark:text-zinc-200 flex items-center justify-center cursor-pointer"
                aria-label="取消"
                title="取消"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Speaking Acoustic Waveform + Barge-in Icon */}
          {mode === 'speaking' && (
            <div className="flex items-center gap-2 px-1">
              <div className="flex items-center gap-[3px] h-4 px-1" aria-hidden="true">
                {waveBars.slice(0, 9).map((v, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(v * 17))}px` }}
                    className="w-[2.5px] rounded-full bg-stone-900 dark:bg-[#F3F2EE] transition-[height] duration-75"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={bargeInInterrupt}
                className="w-7 h-7 rounded-full bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E] flex items-center justify-center cursor-pointer"
                aria-label="打断"
                title="打断"
              >
                <MicOff className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Hands-Free Mode Icon Strip */}
          {mode === 'handsfree' && (
            <div className="flex items-center gap-1.5 px-1">
              <span className="w-7 h-7 rounded-full bg-[#B85435]/15 dark:bg-[#E28564]/20 text-[#B85435] dark:text-[#E89373] flex items-center justify-center">
                <Radio className="w-3.5 h-3.5" />
              </span>
              <div className="flex items-center gap-[3px] h-4" aria-hidden="true">
                {waveBars.slice(0, 6).map((v, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(v * 14))}px` }}
                    className="w-[2.5px] rounded-full bg-stone-800/70 dark:bg-zinc-200/80 transition-[height] duration-75"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={toggleHandsFree}
                className="w-7 h-7 rounded-full bg-stone-900/10 dark:bg-white/[0.1] text-stone-800 dark:text-zinc-200 flex items-center justify-center cursor-pointer"
                aria-label="退出免提"
                title="退出免提"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Café español Stage Icon (Wandering Desktop only) */}
          {activeView === 'wandering' && !isWorkspaceOpen && mode === 'idle' && (
            <button
              type="button"
              onClick={() => {
                const next = !cafeStageOpen;
                onChangeCafeStageOpen(next);
                if (next && !cafeStepKey) {
                  runCafeTurn('opening');
                }
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                cafeStageOpen
                  ? 'bg-[#B85435] dark:bg-[#E28564] text-white dark:text-[#0B0B0E]'
                  : 'text-[#8A452A] dark:text-[#E89373] hover:bg-[#B85435]/10 dark:hover:bg-[#E28564]/15'
              }`}
              title="Café español 语音对话演练"
              aria-label="Café español 语音对话演练"
            >
              <Coffee className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Hands-Free Toggle Icon (Wandering only) */}
          {activeView === 'wandering' && mode === 'idle' && (
            <button
              type="button"
              onClick={toggleHandsFree}
              className="w-8 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] hover:bg-stone-900/8 dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
              title="免提连续对话"
              aria-label="免提连续对话"
            >
              <Radio className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Mute / Audio Toggle Icon */}
          <button
            type="button"
            onClick={toggleMute}
            className="w-8 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] hover:bg-stone-900/8 dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
            title={muted ? '开启声音' : '静音'}
            aria-label={muted ? '开启声音' : '静音'}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E89373]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Expand / Collapse Controls & Quick Prompts Icon */}
          <button
            type="button"
            onClick={() => {
              triggerVoicePulse(0.75);
              setPanelOpen((v) => !v);
            }}
            className={`relative z-[1] w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              panelOpen
                ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
            }`}
            title="语音情景与片段控制"
            aria-label="语音情景与片段控制"
          >
            {panelOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          </motion.div>
        </div>
      </div>
    </>
  );
};
