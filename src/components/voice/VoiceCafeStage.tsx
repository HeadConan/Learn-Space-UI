import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Coffee,
  MicOff,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAFE_MENU_ITEMS,
  type VoicePhonemeCheck,
} from '../../data/voicePrototypeScenarios';
import type {
  ActiveVoiceCue,
  VoiceMode,
  VoiceScaffoldMode,
} from './useVoiceCompanion';

interface VoiceCafeStageProps {
  open: boolean;
  onClose: () => void;
  voiceMode: VoiceMode;
  liveOutputTranscript: string;
  activeCue: ActiveVoiceCue | null;
  phonemeCheck: VoicePhonemeCheck | null;
  cafeStepKey: 'opening' | 'attempt-gop' | 'attempt-mixed' | 'attempt-pass' | null;
  scaffoldMode: VoiceScaffoldMode;
  b1MasteryBelief: number;
  artifactSaved: boolean;
  onRunCafeTurn: (
    step: 'opening' | 'attempt-gop' | 'attempt-mixed' | 'attempt-pass'
  ) => void;
  onTriggerBackchannel: (token: '嗯' | '对' | 'ok') => void;
  onBargeIn: () => void;
  onSimulateSilence: () => void;
}

export const VoiceCafeStage: React.FC<VoiceCafeStageProps> = ({
  open,
  onClose,
  voiceMode,
  liveOutputTranscript,
  activeCue,
  phonemeCheck,
  cafeStepKey,
  b1MasteryBelief,
  artifactSaved,
  onRunCafeTurn,
  onTriggerBackchannel,
  onBargeIn,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.985 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-4 top-5 bottom-[96px] md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[min(760px,calc(100vw-110px))] z-30 rounded-[24px] bg-[#FAF7F0]/96 dark:bg-[#0D0D11]/96 backdrop-blur-2xl border border-stone-900/12 dark:border-white/[0.12] shadow-[0_28px_72px_-20px_rgba(20,20,19,0.32)] dark:shadow-[0_32px_84px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col overflow-hidden"
        >
          {/* Minimal Editorial Café Header */}
          <div className="px-6 py-4 border-b border-stone-900/10 dark:border-white/[0.08] bg-[#F3ECE0]/70 dark:bg-[#121217]/90 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#B85435]/12 dark:bg-[#E28564]/16 text-[#8A452A] dark:text-[#E89373] flex items-center justify-center shrink-0">
                <Coffee className="w-4 h-4" />
              </span>
              <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] truncate">
                Café español
              </h2>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono-tabular text-xs font-semibold text-stone-700 dark:text-zinc-300">
                {Math.round(b1MasteryBelief * 100)}%
              </span>
              {artifactSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  点单三句
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-[#F3F2EE] hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Two-Column Tactile Café Menu + Voice Turn Triggers */}
          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-stone-900/10 dark:divide-white/[0.08]">
            {/* Left: Madrid Café Menu Cards */}
            <div className="md:col-span-5 p-5 bg-[#F6F1E7]/55 dark:bg-[#09090C]/70 space-y-2.5">
              {CAFE_MENU_ITEMS.map((dish) => {
                const isCued = activeCue?.targetId === dish.id;
                return (
                  <div
                    key={dish.id}
                    className={`rounded-xl px-3.5 py-2.5 border transition-all duration-150 ${
                      isCued
                        ? 'bg-amber-50 dark:bg-[#E28564]/15 border-[#B85435] dark:border-[#E28564] shadow-[0_6px_18px_-8px_rgba(184,84,53,0.4)] dark:shadow-[0_10px_28px_-10px_rgba(226,133,100,0.4)] scale-[1.015]'
                        : 'bg-white/75 dark:bg-[#141419] border-stone-900/8 dark:border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-[15px] font-semibold text-stone-900 dark:text-[#F3F2EE]">
                        {dish.esName}
                      </span>
                      <span className="font-mono-tabular text-xs font-medium text-[#8A452A] dark:text-[#E89373]">
                        {dish.price}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                      {dish.zhName}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Spoken Turn Triggers + Minimal Phoneme Meter */}
            <div className="md:col-span-7 p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'opening', title: '侍者开场' },
                      { key: 'attempt-gop', title: 'Quiero un café' },
                      { key: 'attempt-mixed', title: '我想要 un café' },
                      { key: 'attempt-pass', title: 'Quiero un café, por favor' },
                    ] as const
                  ).map((btn) => {
                    const active = cafeStepKey === btn.key;
                    return (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => onRunCafeTurn(btn.key)}
                        className={`text-left rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-stone-900 dark:bg-[#F3F2EE] text-stone-50 dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE] shadow-sm'
                            : 'bg-white dark:bg-[#141419] hover:bg-stone-50 dark:hover:bg-[#1C1C23] text-stone-900 dark:text-zinc-200 border-stone-900/10 dark:border-white/[0.1]'
                        }`}
                      >
                        <span className="text-xs font-semibold truncate">
                          {btn.title}
                        </span>
                        <Volume2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-amber-300 dark:text-[#D97757]' : 'text-stone-400 dark:text-zinc-500'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Fallback Caption Only When Muted / Audio Unavailable */}
                {liveOutputTranscript && (
                  <div className="rounded-xl bg-white/85 dark:bg-[#141419] border border-stone-900/10 dark:border-white/[0.1] p-3 text-xs text-stone-800 dark:text-zinc-200 leading-relaxed">
                    {liveOutputTranscript}
                  </div>
                )}

                {/* Minimal Visual Phoneme Meter */}
                {phonemeCheck && (
                  <div
                    className={`rounded-xl p-3.5 border transition-colors ${
                      activeCue?.targetId === 'gop-phoneme-e'
                        ? 'bg-amber-50/90 dark:bg-[#E28564]/15 border-amber-700/40 dark:border-[#E28564]/45'
                        : phonemeCheck.status === 'pass'
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-700/25 dark:border-emerald-500/30'
                          : 'bg-stone-100/85 dark:bg-[#141419] border-stone-900/10 dark:border-white/[0.1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-mono-tabular text-xs font-semibold text-stone-900 dark:text-[#F3F2EE]">
                        <span>{phonemeCheck.word}</span>
                        <span className="text-stone-500 dark:text-zinc-400 font-normal">
                          {phonemeCheck.targetPhoneme}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-stone-900 dark:text-[#F3F2EE]">
                        {phonemeCheck.status === 'skipped-mixed'
                          ? '—'
                          : `${phonemeCheck.score}`}
                      </span>
                    </div>
                    {phonemeCheck.status !== 'skipped-mixed' && (
                      <div className="mt-2 h-1.5 w-full rounded-full bg-stone-900/10 dark:bg-white/[0.1] overflow-hidden">
                        <div
                          style={{ width: `${phonemeCheck.score}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${
                            phonemeCheck.status === 'pass'
                              ? 'bg-emerald-700 dark:bg-emerald-400'
                              : 'bg-[#B85435] dark:bg-[#E28564]'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Minimal Acoustic Turn-Taking Icon Strip */}
              <div className="pt-3 border-t border-stone-900/10 dark:border-white/[0.08] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onTriggerBackchannel('嗯')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#141419] border border-stone-900/12 dark:border-white/[0.1] hover:bg-stone-50 dark:hover:bg-[#1C1C23] text-xs font-medium text-stone-800 dark:text-zinc-200 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  嗯
                </button>

                <button
                  type="button"
                  onClick={onBargeIn}
                  disabled={voiceMode !== 'speaking' && voiceMode !== 'thinking'}
                  aria-label="打断"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#141419] border border-stone-900/12 dark:border-white/[0.1] hover:bg-stone-50 dark:hover:bg-[#1C1C23] disabled:opacity-45 text-xs font-medium text-stone-800 dark:text-zinc-200 cursor-pointer"
                >
                  <MicOff className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E89373]" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
