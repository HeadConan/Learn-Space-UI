import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  Eye,
  FolderOpen,
  Pause,
  Target,
} from 'lucide-react';
import type { GridOrientation } from '../../data/gridContent';
import {
  GRID_ORIENTATION_META,
  type GridOnboardingRecommendation,
} from './gridOrientationRecommender';

const AUTO_ENTER_MS = 3200;

const ORIENTATION_LIST: {
  id: GridOrientation;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'goal', icon: Target },
  { id: 'explore', icon: Compass },
  { id: 'reflect', icon: Eye },
  { id: 'files', icon: FolderOpen },
];

interface GridOrientationOnboardingProps {
  open: boolean;
  nonce: number;
  recommendation: GridOnboardingRecommendation;
  selectedOrientation: GridOrientation;
  onSelectOrientation: (next: GridOrientation) => void;
  onEnter: () => void;
}

export const GridOrientationOnboarding: React.FC<
  GridOrientationOnboardingProps
> = ({
  open,
  nonce,
  recommendation,
  selectedOrientation,
  onSelectOrientation,
  onEnter,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manuallySwitched, setManuallySwitched] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const lastTickRef = useRef<number | null>(null);
  const hasEnteredRef = useRef(false);

  const isPaused = hovered || focused || manuallySwitched;
  const meta = GRID_ORIENTATION_META[selectedOrientation];
  const isRecommended = selectedOrientation === recommendation.recommended;
  const remainingSec = Math.max(0, Math.ceil((AUTO_ENTER_MS - elapsedMs) / 1000));
  const progress = Math.min(1, Math.max(0, elapsedMs / AUTO_ENTER_MS));

  // Reset state cleanly on every fresh entry into Grid Mode
  useEffect(() => {
    if (!open) return;
    setHovered(false);
    setFocused(false);
    setManuallySwitched(false);
    setElapsedMs(0);
    lastTickRef.current = null;
    hasEnteredRef.current = false;
  }, [open, nonce]);

  const handleConfirm = useCallback(() => {
    if (hasEnteredRef.current) return;
    hasEnteredRef.current = true;
    onEnter();
  }, [onEnter]);

  // Smooth auto-enter timer that freezes cleanly while paused
  useEffect(() => {
    if (!open || isPaused) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= AUTO_ENTER_MS) {
          window.setTimeout(handleConfirm, 0);
          return AUTO_ENTER_MS;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isPaused, handleConfirm]);

  const handlePickOrientation = useCallback(
    (next: GridOrientation) => {
      setManuallySwitched(true);
      onSelectOrientation(next);
    },
    [onSelectOrientation]
  );

  // Keyboard shortcuts: Enter/Esc enter, 1-4 or ArrowLeft/ArrowRight switch mode
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        handleConfirm();
        return;
      }

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        const target = ORIENTATION_LIST[Number(e.key) - 1];
        if (target) handlePickOrientation(target.id);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const curIdx = ORIENTATION_LIST.findIndex(
          (item) => item.id === selectedOrientation
        );
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          (curIdx + dir + ORIENTATION_LIST.length) % ORIENTATION_LIST.length;
        handlePickOrientation(ORIENTATION_LIST[nextIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, selectedOrientation, handleConfirm, handlePickOrientation]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={`grid-onboarding-${nonce}`}
          role="dialog"
          aria-modal="true"
          aria-label="Grid 空间导向引导"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.14 : 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 z-40 flex items-center justify-center p-5 sm:p-8 bg-[#F5F2EC]/68 dark:bg-[#0D0D10]/70 backdrop-blur-2xl"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleConfirm();
            }
          }}
        >
          {/* Orientation-tinted ambient optical halo */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] max-w-[92vw] h-[420px] rounded-full blur-3xl transition-colors duration-500 ${meta.haloClass}`}
          />

          {/* Single-elevation floating optical glass surface */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -8, scale: 0.985 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.14 : 0.26,
              ease: [0.16, 1, 0.3, 1],
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setFocused(false);
              }
            }}
            className="relative z-10 w-full max-w-[640px] rounded-[28px] overflow-hidden border border-stone-900/10 dark:border-white/[0.12] bg-white/88 dark:bg-[#17181C]/90 backdrop-blur-2xl shadow-[0_32px_80px_-28px_rgba(28,25,23,0.22)] dark:shadow-[0_36px_90px_-24px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.08)] px-6 sm:px-9 pt-8 pb-7"
          >
            {/* Quiet unboxed top context line */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] text-stone-500 dark:text-white/50">
              <span>{recommendation.sourceLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={meta.accentTextClass}>
                {isRecommended ? '本次推荐视角' : '已切换预览'}
              </span>
              {recommendation.contextHint && isRecommended && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[200px] text-stone-600 dark:text-white/62">
                    {recommendation.contextHint}
                  </span>
                </>
              )}
            </div>

            {/* Dominant Display Headline */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedOrientation}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                }
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4 text-center"
              >
                <h2
                  className="text-[28px] sm:text-[34px] font-medium tracking-[-0.025em] leading-[1.2] text-stone-950 dark:text-[#F6F5F1]"
                  style={{ textWrap: 'balance' }}
                >
                  {meta.headline}
                </h2>
                <p className="mt-3 mx-auto max-w-[460px] text-[14.5px] leading-[1.65] text-stone-600 dark:text-white/68">
                  {isRecommended ? recommendation.reason : meta.summary}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Interactive 4-Orientation Segmented Switcher */}
            <div
              role="tablist"
              aria-label="切换 Grid 导向"
              className="mt-7 flex items-center justify-center"
            >
              <div className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1 rounded-2xl bg-stone-900/[0.05] dark:bg-white/[0.05] border border-stone-900/[0.07] dark:border-white/[0.08]">
                {ORIENTATION_LIST.map(({ id, icon: Icon }) => {
                  const active = selectedOrientation === id;
                  const itemMeta = GRID_ORIENTATION_META[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handlePickOrientation(id)}
                      className={`relative px-3.5 py-2 rounded-xl text-[12.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400/60 dark:focus-visible:ring-white/30 ${
                        active
                          ? 'text-stone-950 dark:text-[#F6F5F1]'
                          : 'text-stone-500 dark:text-white/50 hover:text-stone-900 dark:hover:text-white/85'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="grid-onboarding-tab"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xl bg-white dark:bg-[#272930] shadow-sm border border-stone-900/[0.06] dark:border-white/[0.1]"
                        />
                      )}
                      <Icon
                        className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                          active ? itemMeta.accentTextClass : 'opacity-75'
                        }`}
                      />
                      <span className="relative z-10">{itemMeta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Action Row: Quiet Timer Note + Immediate Enter CTA */}
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-[12px] text-stone-500 dark:text-white/48 tabular-nums whitespace-nowrap">
                {isPaused ? (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span>
                      {manuallySwitched ? '已切换视角 · 等待确认' : '已暂停倒计时'}
                    </span>
                  </>
                ) : (
                  <span>{remainingSec} 秒后自动进入</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-stone-900 dark:bg-[#F5F4F0] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#141416] text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/30 dark:focus-visible:ring-white/40"
              >
                <span>{manuallySwitched ? '进入此视角' : '立即进入'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Subtle Compositor-Only Auto-Enter Progress Hairline */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-stone-900/[0.06] dark:bg-white/[0.06]"
            >
              <div
                className={`h-full origin-left ${meta.progressClass}`}
                style={{
                  transform: `scaleX(${manuallySwitched ? 1 : 1 - progress})`,
                  opacity: isPaused && !manuallySwitched ? 0.55 : 0.95,
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
