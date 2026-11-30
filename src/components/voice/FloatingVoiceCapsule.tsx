import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Mic,
  Volume2,
  VolumeX,
  Radio,
  X,
  Loader2,
  Sparkles,
  AlertCircle,
  Quote,
  RotateCcw,
} from 'lucide-react';
import type { AgentTone } from '../onboarding/LeftRail';
import { ANNOTATION_PALETTE, type PdfAnnotationColor } from '../../data/onboardingItems';
import {
  useVoiceCompanion,
  type BoundPdfExcerpt,
} from './useVoiceCompanion';

interface FloatingVoiceCapsuleProps {
  enabled: boolean;
  isWorkspaceOpen: boolean;
  workspaceSplitMode: 'split' | 'pdf-focus' | 'agent-focus';
  rightDrawerOpen?: boolean;
  agentTone: AgentTone;
  topicTitle: string;
  documentExcerpt: string;
  boundExcerpt: BoundPdfExcerpt | null;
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
}

export const FloatingVoiceCapsule: React.FC<FloatingVoiceCapsuleProps> = ({
  enabled,
  isWorkspaceOpen,
  workspaceSplitMode,
  rightDrawerOpen = false,
  agentTone,
  topicTitle,
  documentExcerpt,
  boundExcerpt,
  onClearBoundExcerpt,
  onConsumeBoundExcerpt,
  onVoiceTurnComplete,
  onAutoCrystallize,
  onUndoCrystallize,
}) => {
  const {
    mode,
    triggerStyle,
    muted,
    liveInputTranscript,
    liveOutputTranscript,
    waveBars,
    error,
    hint,
    recentCrystallized,
    clearError,
    undoRecentCrystallized,
    startPushToTalk,
    stopPushToTalk,
    toggleHandsFree,
    cancelCurrentTurn,
    toggleMute,
  } = useVoiceCompanion({
    enabled,
    agentTone,
    topicTitle,
    documentExcerpt,
    boundExcerpt,
    onConsumeBoundExcerpt,
    onVoiceTurnComplete,
    onAutoCrystallize,
    onUndoCrystallize,
  });

  if (!enabled) return null;

  // Smart positioning that never occludes Global Agent drawer/composer, [In] chip, or Desktop corners
  const positionClass = isWorkspaceOpen
    ? workspaceSplitMode === 'pdf-focus'
      ? 'bottom-5 left-1/2 -translate-x-1/2 items-center'
      : 'bottom-[136px] right-7 items-end'
    : rightDrawerOpen
      ? 'bottom-6 left-1/2 -translate-x-1/2 md:left-[calc(50%-220px)] items-center'
      : 'bottom-6 left-1/2 -translate-x-1/2 items-center';

  const isExpanded =
    mode === 'listening' || mode === 'speaking' || mode === 'thinking';

  return (
    <div
      className={`pointer-events-none fixed md:absolute z-40 flex flex-col gap-2 max-w-[min(460px,calc(100vw-36px))] ${positionClass}`}
    >
      {/* Error Feedback Banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="pointer-events-auto rounded-2xl bg-red-50/95 backdrop-blur-md border border-red-900/15 px-3.5 py-2 shadow-lg flex items-center gap-2 text-xs text-red-900"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="flex-1 leading-snug">{error}</span>
            <button
              type="button"
              onClick={() => {
                clearError();
                startPushToTalk();
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-900/10 hover:bg-red-900/18 font-medium whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              重试
            </button>
            <button
              type="button"
              onClick={clearError}
              className="p-0.5 text-red-700 hover:text-red-950"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-Crystallized Undoable Micro-Banner */}
      <AnimatePresence>
        {recentCrystallized && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            className="pointer-events-auto liquid-glass-surface rounded-full px-3 py-1.5 shadow-lg flex items-center gap-2 text-[11px] text-stone-800"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor:
                  ANNOTATION_PALETTE[recentCrystallized.color].ring,
              }}
            />
            <Sparkles className="w-3 h-3 text-amber-700 shrink-0" />
            <span className="truncate max-w-[230px]">
              已沉淀桌面碎片「{recentCrystallized.title}」
            </span>
            <button
              type="button"
              onClick={undoRecentCrystallized}
              className="text-[11px] font-semibold text-stone-900 hover:underline whitespace-nowrap shrink-0"
            >
              撤销
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bound PDF Text-Selection Context Chip */}
      <AnimatePresence>
        {boundExcerpt && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            className="pointer-events-auto liquid-glass-surface rounded-full px-3 py-1.5 shadow-md flex items-center gap-2 text-[11px] text-stone-800"
          >
            <Quote className="w-3 h-3 text-amber-700 shrink-0" />
            <span className="truncate max-w-[260px]">
              已附带 p.{boundExcerpt.pageNumber} 选区：“{boundExcerpt.text}” · 直接开口提问
            </span>
            <button
              type="button"
              onClick={onClearBoundExcerpt}
              aria-label="移除附带选区"
              className="p-0.5 rounded-full text-stone-500 hover:text-stone-900"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Short Hold Hint */}
      <AnimatePresence>
        {hint && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="px-3 py-1 rounded-full bg-stone-900 text-white text-[11px] shadow-md"
          >
            {hint}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Morphing Liquid Glass Acoustic Capsule */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className={`pointer-events-auto liquid-glass-surface overflow-hidden transition-shadow duration-200 ${
          isExpanded
            ? 'rounded-[24px] px-4 py-3 shadow-2xl min-w-[330px] sm:min-w-[390px]'
            : 'rounded-full px-2.5 py-1.5 shadow-xl'
        }`}
      >
        {/* State 1: Idle Compact Pill */}
        {mode === 'idle' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                startPushToTalk();
              }}
              onPointerUp={() => stopPushToTalk()}
              onPointerLeave={() => stopPushToTalk()}
              onPointerCancel={() => stopPushToTalk()}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 hover:bg-stone-800 active:scale-[0.97] text-xs font-medium transition-all select-none whitespace-nowrap shrink-0"
              title="按住说话，或长按键盘空格键"
            >
              <Mic className="w-3.5 h-3.5 text-amber-300" />
              <span>按住说话</span>
              <span className="text-[10px] text-stone-400 font-mono-tabular hidden sm:inline">
                · 空格
              </span>
            </button>

            <button
              type="button"
              onClick={toggleHandsFree}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-stone-700 hover:bg-stone-900/8 transition-colors whitespace-nowrap shrink-0"
              title="切换至免提连续对话模式"
            >
              <Radio className="w-3.5 h-3.5 text-stone-600" />
              <span>免提</span>
            </button>
          </div>
        )}

        {/* State 5: Hands-Free Parked Strip */}
        {mode === 'handsfree' && (
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-2 py-1 text-xs font-medium text-stone-900 whitespace-nowrap shrink-0">
              <Mic className="w-3.5 h-3.5 text-amber-700" />
              <span>免提对话中</span>
            </div>

            {/* Subtle live ambient equalizer */}
            <div className="flex items-center gap-[3px] h-4 px-1" aria-hidden="true">
              {waveBars.slice(0, 7).map((v, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.max(4, Math.round(v * 15))}px` }}
                  className="w-[2.5px] rounded-full bg-stone-800/65 transition-[height] duration-75"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-900/8 transition-colors"
              title={muted ? '取消静音' : '静音 AI 播报（保留字幕）'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleHandsFree}
              className="px-2.5 py-1 rounded-full bg-stone-900/8 hover:bg-stone-900/14 text-[11px] font-medium text-stone-800 whitespace-nowrap shrink-0"
            >
              切回按住
            </button>
          </div>
        )}

        {/* State 2: Listening (Live Input Waveform + Streaming Input Transcript) */}
        {mode === 'listening' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-600/15 text-amber-800 flex items-center justify-center shrink-0">
                  <Mic className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-semibold text-stone-900">
                  正在聆听
                </span>
              </div>

              <div className="flex items-center gap-[3px] h-5" aria-hidden="true">
                {waveBars.map((v, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(v * 20))}px` }}
                    className="w-[3px] rounded-full bg-amber-700/85 transition-[height] duration-75"
                  />
                ))}
              </div>

              {triggerStyle === 'push-to-talk' ? (
                <button
                  type="button"
                  onPointerUp={() => stopPushToTalk()}
                  onClick={() => stopPushToTalk()}
                  className="px-2.5 py-1 rounded-full bg-stone-900 text-white text-[11px] font-medium whitespace-nowrap shrink-0"
                >
                  松开结束
                </button>
              ) : (
                <button
                  type="button"
                  onClick={toggleHandsFree}
                  className="px-2.5 py-1 rounded-full bg-stone-900/8 text-[11px] font-medium text-stone-700 whitespace-nowrap shrink-0"
                >
                  停止免提
                </button>
              )}
            </div>

            {liveInputTranscript && (
              <p className="text-xs text-stone-700 leading-relaxed line-clamp-2 pt-1 border-t border-stone-900/8">
                {liveInputTranscript}
              </p>
            )}
          </div>
        )}

        {/* State 3: Thinking */}
        {mode === 'thinking' && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Loader2 className="w-4 h-4 animate-spin text-stone-700 shrink-0" />
              <span className="text-xs font-medium text-stone-800 truncate">
                正在结合当前语境思考…
              </span>
            </div>

            <div className="flex items-center gap-[3px] h-4" aria-hidden="true">
              {waveBars.slice(0, 7).map((v, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.max(4, Math.round(v * 14))}px` }}
                  className="w-[2.5px] rounded-full bg-stone-500/70 transition-[height] duration-100"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={cancelCurrentTurn}
              className="px-2.5 py-1 rounded-full bg-stone-900/8 hover:bg-stone-900/14 text-[11px] font-medium text-stone-700 whitespace-nowrap shrink-0"
            >
              取消
            </button>
          </div>
        )}

        {/* State 4: Speaking (24kHz Output Waveform + Live 2-Line Subtitle Stream) */}
        {mode === 'speaking' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-[3px] h-5" aria-hidden="true">
                  {waveBars.map((v, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${Math.max(4, Math.round(v * 18))}px` }}
                      className="w-[2.5px] rounded-full bg-stone-900/80 transition-[height] duration-75"
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium text-stone-600">
                  同伴正在回应
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-stone-900/8 text-[11px] text-stone-700 whitespace-nowrap"
                >
                  {muted ? (
                    <>
                      <VolumeX className="w-3 h-3" />
                      仅看字幕
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      静音
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={cancelCurrentTurn}
                  className="px-2 py-1 rounded-full bg-stone-900/8 hover:bg-stone-900/14 text-[11px] font-medium text-stone-800 whitespace-nowrap"
                >
                  打断
                </button>
              </div>
            </div>

            {liveOutputTranscript && (
              <p className="text-[12.5px] text-stone-900 leading-relaxed line-clamp-2 pt-1.5 border-t border-stone-900/8">
                {liveOutputTranscript}
              </p>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
